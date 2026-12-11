import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 4200);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const BROWSER = process.env.WORKSHOP_BROWSER || 'electron';

const TOOL_PACKAGES = {
  cypress: 'cypress',
  dpdm: 'dpdm',
  eslint: 'eslint',
  'e2e-mutants': 'e2e-mutants',
  tsc: 'typescript',
};

class InfraError extends Error {}

const LAB_SLUGS = {
  '01': '01-guardrails',
  '02': '02-auth-and-data',
  '03': '03-flakes-and-waits',
  '04': '04-ci-triage',
  '05': '05-mutation-gates',
  '06': '06-ai-maintenance',
};

function toolBin(tool) {
  const pkgDir = path.join(ROOT, 'node_modules', TOOL_PACKAGES[tool]);
  const { bin } = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
  return path.join(pkgDir, typeof bin === 'string' ? bin : bin[tool]);
}

function posixRelative(absPath) {
  return path.relative(ROOT, absPath).split(path.sep).join('/');
}

function runCmd(tool, args, opts = {}) {
  const env = { ...process.env, ...opts.env };
  // VS Code and Electron-based IDE terminals set ELECTRON_RUN_AS_NODE=1, which
  // forces Cypress's bundled Electron binary to boot as plain Node and crash.
  delete env.ELECTRON_RUN_AS_NODE;
  const res = spawnSync(process.execPath, [toolBin(tool), ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: opts.quiet ? 'pipe' : 'inherit',
    env,
  });
  const infraExit = res.status !== 0 && opts.labFailCodes && !opts.labFailCodes.includes(res.status);
  if (res.error || res.status === null || infraExit) {
    const reason = res.error ?? (res.status === null ? `killed by ${res.signal}` : `exit code ${res.status}`);
    throw new InfraError(
      `${tool} did not produce a lab result (${reason}). This is an infrastructure error, not a lab failure.${
        opts.quiet ? `\n${res.stdout ?? ''}${res.stderr ?? ''}` : ''
      }`
    );
  }
  return res;
}

async function withServer(fn) {
  const server = spawn(process.execPath, [path.join(ROOT, 'app/server.mjs')], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'pipe',
  });
  let output = '';
  server.stdout.on('data', (chunk) => (output += chunk));
  server.stderr.on('data', (chunk) => (output += chunk));
  let running = true;
  const exited = new Promise((resolve) => server.once('exit', resolve)).then(() => {
    running = false;
  });

  try {
    let ready = false;
    const deadline = Date.now() + 10_000;
    while (!ready && running && Date.now() < deadline) {
      if (output.includes('listening')) {
        try {
          const res = await fetch(`${BASE_URL}/api/health`, { signal: AbortSignal.timeout(500) });
          ready = res.ok;
        } catch {
          // Server still booting
        }
      }
      if (!ready) await new Promise((r) => setTimeout(r, 100));
    }
    if (!ready) {
      throw new InfraError(
        `Port ${PORT} is busy or the workshop app did not start (is another app or npm run app:start running?).\n${output}`
      );
    }
    return await fn();
  } finally {
    server.kill('SIGTERM');
    await exited;
  }
}

function runCypress(specRelPath, extraArgs = []) {
  const res = runCmd(
    'cypress',
    ['run', '--headless', '--browser', BROWSER, '--spec', specRelPath, ...extraArgs],
    { quiet: true, env: process.stdout.isTTY ? { FORCE_COLOR: '1' } : {} }
  );
  process.stdout.write(res.stdout);
  process.stderr.write(res.stderr);
  if (!res.stdout.includes('Run Finished')) {
    throw new InfraError(
      `cypress exited (code ${res.status}) without printing its results table. This is an infrastructure error, not a lab failure.`
    );
  }
  return res;
}

function checkLab01(dir) {
  const errors = [];
  let reason;

  const tsFiles = ['pages', 'specs'].flatMap((sub) =>
    fs
      .readdirSync(path.join(dir, sub))
      .filter((f) => f.endsWith('.ts'))
      .map((f) => path.relative(ROOT, path.join(dir, sub, f)))
  );
  const tsc = runCmd(
    'tsc',
    [
      '--noEmit',
      '--strict',
      '--target',
      'ES2022',
      '--module',
      'ESNext',
      '--moduleResolution',
      'Bundler',
      '--types',
      'cypress,node',
      ...tsFiles,
    ],
    { quiet: true }
  );
  if (tsc.status !== 0) {
    errors.push(`TypeScript typecheck failed:\n${tsc.stdout}${tsc.stderr}`);
    reason ??= 'types';
  }

  // 1. Circular import check via dpdm (--transform erases type-only imports)
  const entryRel = posixRelative(path.join(dir, 'pages/OrdersPage.ts'));
  const dpdm = runCmd(
    'dpdm',
    ['--transform', '--circular', '--exit-code', 'circular:1', entryRel],
    { quiet: true }
  );
  if (dpdm.status !== 0) {
    errors.push(`Circular dependency detected by dpdm:\n${dpdm.stdout}${dpdm.stderr}`);
    reason ??= dpdm.stdout.includes('• Circular Dependencies') ? 'cycle' : 'dpdm';
  }

  // 2. Stray .only check
  const specPath = path.join(dir, 'specs/checkout.spec.ts');
  const specText = fs.readFileSync(specPath, 'utf8');
  if (/\b(?:it|describe|context)\.only\s*\(/.test(specText)) {
    errors.push(`Stray .only found in ${path.relative(ROOT, specPath)}`);
    reason ??= 'only';
  }

  // 3. Value-fingerprint secret gate
  const secretPatterns = [
    /\bwks_live_[A-Za-z0-9]{16,}/,
    /sk_live_[A-Za-z0-9]{20,}/,
    /AKIA[0-9A-Z]{16}/,
    /ghp_[A-Za-z0-9]{20,}/,
    /Bearer\s+[A-Za-z0-9._-]{20,}/,
  ];
  for (const rx of secretPatterns) {
    if (rx.test(specText)) {
      errors.push(`Hardcoded secret fingerprint (${rx}) found in ${path.relative(ROOT, specPath)}`);
      reason ??= 'secret';
    }
  }

  if (errors.length > 0) {
    console.error(`\n❌ Lab 01 failed:\n- ${errors.join('\n- ')}`);
    return reason;
  }
  console.log('\n✅ Lab 01 passed: 0 type errors, 0 circular imports, 0 .only calls, 0 leaked secret fingerprints.');
  return 'pass';
}

async function checkLab02(dir) {
  const spec = posixRelative(path.join(dir, 'auth-data.cy.ts'));
  return withServer(async () => {
    console.log(`\n▶ Lab 02 — Run 1 (${spec})`);
    const run1 = runCypress(spec);
    if (run1.status !== 0) {
      console.error('❌ Lab 02 failed on Run 1.');
      const out = stripVTControlCharacters(run1.stdout);
      if (out.includes('error preparing this test file')) return 'compile';
      const onlySessionFailed = /\b1 passing\b/.test(out) && out.includes('recovers cleanly when the server expired the cached session:');
      return onlySessionFailed ? 'session' : 'run1';
    }
    console.log(`\n▶ Lab 02 — Run 2 (verifying rerunnability against same live server)`);
    const run2 = runCypress(spec);
    if (run2.status !== 0) {
      console.error('❌ Lab 02 failed on Run 2 (leftover state or broken session recovery).');
      return 'rerun';
    }
    console.log('\n✅ Lab 02 passed: session expiry caught cleanly and rerun succeeded.');
    return 'pass';
  });
}

async function checkLab03(dir) {
  const specFile = path.join(dir, 'flakes-waits.cy.ts');
  const eslintConfig = path.join(ROOT, 'labs/03-flakes-and-waits/eslint.config.mjs');
  const lint = runCmd('eslint', ['--no-config-lookup', '-c', eslintConfig, specFile], {
    quiet: true,
    labFailCodes: [1],
  });
  if (lint.status !== 0) {
    console.error(`\n❌ Lab 03 ESLint guardrail failed:\n${lint.stdout}${lint.stderr}`);
    return lint.stdout.includes('Parsing error') ? 'parse' : 'lint';
  }

  const spec = posixRelative(specFile);
  return withServer(async () => {
    const res = runCypress(spec);
    if (res.status !== 0) {
      console.error('❌ Lab 03 Cypress spec failed.');
      return 'spec';
    }
    console.log('\n✅ Lab 03 passed: 0 fixed cy.wait(ms) calls, intercept ordered, overlay handled.');
    return 'pass';
  });
}

async function checkLab04(dir) {
  const reportsDir = path.join(ROOT, 'cypress/reports');
  fs.rmSync(reportsDir, { recursive: true, force: true });

  const spec = posixRelative(path.join(dir, 'triage.cy.ts'));
  return withServer(async () => {
    const res = runCypress(spec);
    if (res.status !== 0) {
      console.error('❌ Lab 04 Cypress spec failed.');
      return 'spec';
    }

    const htmlPath = path.join(reportsDir, 'workshop-triage.html');
    if (!fs.existsSync(htmlPath)) {
      console.error('❌ Lab 04 failed: cypress-neo-reporter HTML report was not written.');
      return 'report';
    }

    const jsonFiles = fs
      .readdirSync(reportsDir)
      .filter((f) => f.startsWith('workshop-triage') && f.endsWith('.json'));
    if (jsonFiles.length === 0) {
      console.error('❌ Lab 04 failed: cypress-neo-reporter JSON report was not written.');
      return 'report';
    }

    const report = JSON.parse(fs.readFileSync(path.join(reportsDir, jsonFiles[0]), 'utf8'));
    if (!report.totalPassed) {
      console.error('❌ Lab 04 failed: no test ran to completion, so there were no steps to record.');
      return 'tests';
    }
    const allTests = (report.specs || report.results || []).flatMap((s) => s.tests || []);
    const recordedSteps = allTests.flatMap((t) => t.steps || []);
    const businessGoals = allTests.map((t) => t.businessGoal).filter(Boolean);

    if (recordedSteps.length < 3) {
      console.error(
        `❌ Lab 04 failed: expected at least 3 recorded cy.step() entries in Neo Reporter JSON, found ${recordedSteps.length}.`
      );
      return 'steps';
    }
    if (businessGoals.length < 1) {
      console.error('❌ Lab 04 failed: expected at least 1 cy.businessGoal() recorded.');
      return 'goal';
    }

    console.log(
      `\n✅ Lab 04 passed: cypress-neo-reporter wrote ${path.relative(ROOT, htmlPath)} with ${recordedSteps.length} recorded steps.`
    );
    return 'pass';
  });
}

async function checkLab05(dir) {
  const spec = posixRelative(path.join(dir, 'invoices.cy.ts'));
  const outDir = path.join(ROOT, 'reports/e2e-mutants-lab05');
  fs.rmSync(outDir, { recursive: true, force: true });

  return withServer(async () => {
    const res = runCmd(
      'e2e-mutants',
      [
        'run',
        '--spec',
        spec,
        '--budget',
        '6',
        '--seed',
        '1',
        '--baselines',
        '2',
        '--min-score',
        '0.5',
        '--out',
        outDir,
      ],
      { labFailCodes: [1] }
    );
    if (res.status !== 0) {
      const { summary } = JSON.parse(fs.readFileSync(path.join(outDir, 'e2e-mutants.json'), 'utf8'));
      if (summary.score === null) {
        console.error('❌ Lab 05 failed: the spec did not pass its unmutated baseline runs, so e2e-mutants had nothing to score.');
        return 'baseline';
      }
      console.error('❌ Lab 05 failed: e2e-mutants score is below 50% (--min-score 0.5).');
      return 'score';
    }
    console.log(
      `\n✅ Lab 05 passed: e2e-mutants met --min-score 0.5 (report at ${path.relative(ROOT, path.join(outDir, 'e2e-mutants.html'))}).`
    );
    return 'pass';
  });
}

async function checkLab06(dir) {
  const errors = [];
  const agentsPath = path.join(dir, 'AGENTS.md');
  const skillPath = path.join(dir, 'skills/migrate-cypress-env/SKILL.md');
  const specPath = path.join(dir, 'legacy.cy.ts');

  const agents = fs.readFileSync(agentsPath, 'utf8');
  if (!/Cypress\.expose/i.test(agents) || !/cy\.env/i.test(agents)) {
    errors.push('AGENTS.md must document the Cypress.expose() vs cy.env() rule.');
  }
  if (!/npm run|npx cypress|verify/i.test(agents)) {
    errors.push('AGENTS.md must include an explicit verification command.');
  }

  const skill = fs.readFileSync(skillPath, 'utf8');
  const descMatch = skill.match(/^description:\s*(.+)$/m);
  if (!descMatch || !/Cypress\.env|migrate|deprecat/i.test(descMatch[1])) {
    errors.push(
      'SKILL.md description must include concrete trigger terms developers actually type (e.g. "migrate Cypress.env() deprecations").'
    );
  }
  if (!/Cypress\.expose/i.test(skill) || !/cy\.env/i.test(skill)) {
    errors.push('SKILL.md must classify public config (Cypress.expose) vs secrets (cy.env).');
  }

  const specText = fs.readFileSync(specPath, 'utf8');
  if (/\bCypress\.env\s*\(/.test(specText)) {
    errors.push('legacy.cy.ts still calls deprecated Cypress.env().');
  }
  if (!/\bCypress\.expose\s*\(/.test(specText)) {
    errors.push('legacy.cy.ts should read public config (apiUrl) via Cypress.expose().');
  }
  if (!/\bcy\.env\s*\(/.test(specText)) {
    errors.push('legacy.cy.ts should read sensitive values (apiSecret) via cy.env().');
  }
  if (/expect\(\s*apiSecret\s*\)/.test(specText)) {
    errors.push('legacy.cy.ts passes apiSecret to expect(), which prints it in the Command Log. Assert a boolean instead.');
  }

  if (errors.length > 0) {
    console.error(`\n❌ Lab 06 failed static checks:\n- ${errors.join('\n- ')}`);
    return 'static';
  }

  const spec = posixRelative(specPath);
  return withServer(async () => {
    const res = runCypress(spec);
    if (res.status !== 0) {
      console.error('❌ Lab 06 failed when executing legacy.cy.ts under Cypress 16.');
      return 'spec';
    }
    console.log(
      '\n✅ Lab 06 passed: AGENTS.md + SKILL.md guardrailed, Cypress.env() removed, spec passes under Cypress 16.'
    );
    return 'pass';
  });
}

const CHECKERS = {
  '01': checkLab01,
  '02': checkLab02,
  '03': checkLab03,
  '04': checkLab04,
  '05': checkLab05,
  '06': checkLab06,
};

const EXPECTED_FAILURES = {
  '01': 'cycle',
  '02': 'session',
  '03': 'lint',
  '04': 'steps',
  '05': 'score',
  '06': 'static',
};

async function main() {
  const args = process.argv.slice(2);
  const target = args[0] || 'all';
  const useSolution = args.includes('--solution');
  const expectFail = args.includes('--expect-fail');

  const ids = target === 'all' ? Object.keys(LAB_SLUGS) : [target.padStart(2, '0')];
  const baseDir = useSolution ? 'solutions' : 'labs';

  let ok = true;
  for (const id of ids) {
    const slug = LAB_SLUGS[id];
    const checker = CHECKERS[id];
    if (!slug || !checker) {
      console.error(`Unknown lab "${id}". Valid labs: ${Object.keys(LAB_SLUGS).join(', ')}, all`);
      process.exit(2);
    }

    const dir = path.join(ROOT, baseDir, slug);
    console.log(`\n═══════════════════════════════════════════════════════════`);
    console.log(`Checking ${baseDir}/${slug}`);
    console.log(`═══════════════════════════════════════════════════════════`);
    const reason = await checker(dir);

    if (expectFail) {
      if (reason === 'pass') {
        console.error(`❌ Expected broken lab ${slug} to FAIL, but it passed!`);
        ok = false;
      } else if (reason !== EXPECTED_FAILURES[id]) {
        throw new InfraError(
          `Broken lab ${slug} failed with reason "${reason}" instead of "${EXPECTED_FAILURES[id]}". This is an infrastructure error, not the intended lab failure.`
        );
      } else {
        console.log(`✅ Confirmed broken lab ${slug} fails as intended (${reason}).`);
      }
    } else if (reason !== 'pass') {
      ok = false;
    }
  }

  process.exit(ok ? 0 : 1);
}

main().catch((err) => {
  console.error(err instanceof InfraError ? `\n❌ ${err.message}` : err);
  process.exit(2);
});
