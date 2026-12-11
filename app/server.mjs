import crypto from 'node:crypto';
import http from 'node:http';

const PORT = Number(process.env.PORT || 4200);
const HOST = process.env.HOST || '127.0.0.1';

const activeSessions = new Map();
let nextOrderId = 101;
const orders = [
  { id: 100, name: 'Seed Baseline Order', total: 240.0, status: 'Pending' },
];

const INVOICES_PAYLOAD = {
  account: 'Acme Logistics',
  invoices: [
    {
      id: 'INV-2041',
      customer: 'Carla Mendes',
      total: 1450.5,
      dueDate: '2026-11-10',
      status: 'Open',
    },
    {
      id: 'INV-2042',
      customer: 'Diego Ferreira',
      total: 890.0,
      dueDate: '2026-11-18',
      status: 'Paid',
    },
  ],
};

function parseCookies(header = '') {
  return Object.fromEntries(
    header
      .split(';')
      .map((pair) => pair.trim())
      .filter(Boolean)
      .map((pair) => {
        const idx = pair.indexOf('=');
        return idx > -1 ? [pair.slice(0, idx), decodeURIComponent(pair.slice(idx + 1))] : [pair, ''];
      })
  );
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve(null);
      }
    });
    req.on('error', () => resolve(null));
  });
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function getSession(req) {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies.workshop_sid;
  return sid && activeSessions.has(sid) ? activeSessions.get(sid) : null;
}

const SPA_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Production Cypress Workshop App</title>
    <style>
      body { font-family: system-ui, sans-serif; margin: 2rem auto; max-width: 760px; padding: 0 1rem; color: #141821; background: #f5f7fb; }
      header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; border-bottom: 1px solid #d5dbe7; padding-bottom: 0.75rem; }
      nav a { margin-right: 1rem; color: #1f4fd0; font-weight: 600; text-decoration: none; }
      .card { background: #fff; border: 1px solid #d5dbe7; border-radius: 10px; padding: 1rem 1.25rem; margin-bottom: 1rem; }
      label { display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.25rem; }
      input { padding: 0.45rem 0.6rem; border: 1px solid #b9c3d6; border-radius: 6px; margin-bottom: 0.75rem; width: 100%; box-sizing: border-box; }
      button { padding: 0.5rem 0.9rem; border-radius: 6px; border: none; background: #1f4fd0; color: #fff; font-weight: 600; cursor: pointer; }
      button.secondary { background: #475467; }
      table { width: 100%; border-collapse: collapse; margin-top: 0.5rem; }
      th, td { text-align: left; padding: 0.5rem; border-bottom: 1px solid #e5e9f2; }
      .error { color: #b42318; font-weight: 600; }
      .overlay { position: fixed; inset: 0; background: rgba(12, 15, 22, 0.78); display: grid; place-items: center; z-index: 9999; }
      .overlay-card { background: #fff; padding: 1.5rem; border-radius: 10px; max-width: 360px; text-align: center; }
    </style>
  </head>
  <body>
    <header>
      <strong>Workshop App</strong>
      <nav>
        <a href="/orders">Orders</a>
        <a href="/invoices">Invoices</a>
        <a href="/login">Login</a>
      </nav>
    </header>
    <main id="app"></main>
    <script>
      const app = document.getElementById('app');
      const path = window.location.pathname;
      const params = new URLSearchParams(window.location.search);

      const fmtMoney = (n) => (typeof n === 'number' && Number.isFinite(n)
        ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
        : '—');
      const htmlEscape = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
      const fmtDate = (iso) => {
        if (typeof iso !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(iso)) return '—';
        const [y, m, d] = iso.split('-').map(Number);
        return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
          .format(new Date(Date.UTC(y, m - 1, d)));
      };

      async function renderLogin() {
        app.innerHTML = \`
          <section class="card">
            <h1>Sign in</h1>
            <form id="login-form">
              <label for="email">Email</label>
              <input id="email" name="email" type="email" value="qa@workshop.local" required />
              <label for="password">Password</label>
              <input id="password" name="password" type="password" value="workshop-pass" required />
              <button type="submit" data-testid="login-submit">Sign in</button>
              <p id="login-error" class="error"></p>
            </form>
          </section>\`;
        document.getElementById('login-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: document.getElementById('email').value,
              password: document.getElementById('password').value,
            }),
          });
          if (res.ok) {
            window.location.assign('/orders');
          } else {
            document.getElementById('login-error').textContent = 'Invalid credentials';
          }
        });
      }

      async function renderOrders() {
        const meRes = await fetch('/api/auth/me');
        if (!meRes.ok) {
          window.location.assign('/login');
          return;
        }
        const me = await meRes.json();
        app.innerHTML = \`
          <section class="card">
            <h1>Orders</h1>
            <p data-testid="user-greeting">Signed in as \${htmlEscape(me.user.name)} (\${htmlEscape(me.user.email)})</p>
            <form id="order-form">
              <label for="order-name">Order name</label>
              <input id="order-name" data-testid="order-name" required />
              <label for="order-total">Total</label>
              <input id="order-total" data-testid="order-total" type="number" step="0.01" value="125.00" required />
              <button type="submit" data-testid="create-order">Create order</button>
              <button type="button" class="secondary" data-testid="refresh-orders">Refresh orders</button>
              <p id="order-error" class="error" data-testid="order-error"></p>
            </form>
          </section>
          <section class="card" data-testid="orders-list">
            <h2>Recent orders</h2>
            <table>
              <thead><tr><th>ID</th><th>Name</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
              <tbody id="orders-tbody"></tbody>
            </table>
          </section>\`;

        async function loadOrders() {
          const res = await fetch('/api/orders');
          if (!res.ok) return;
          const { orders } = await res.json();
          const tbody = document.getElementById('orders-tbody');
          tbody.innerHTML = orders.map((o) => \`
            <tr data-testid="order-row" data-order-id="\${o.id}">
              <td>#\${o.id}</td>
              <td data-testid="order-row-name">\${htmlEscape(o.name)}</td>
              <td>\${fmtMoney(o.total)}</td>
              <td data-testid="order-row-status">\${o.status}</td>
              <td><button type="button" data-testid="approve-btn" data-approve-id="\${o.id}">Approve</button></td>
            </tr>\`).join('');
          tbody.querySelectorAll('[data-approve-id]').forEach((btn) => {
            btn.addEventListener('click', async () => {
              await fetch(\`/api/orders/\${btn.dataset.approveId}/approve\`, { method: 'POST' });
              await loadOrders();
            });
          });
        }

        document.getElementById('order-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const errEl = document.getElementById('order-error');
          errEl.textContent = '';
          const res = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: document.getElementById('order-name').value.trim(),
              total: Number(document.getElementById('order-total').value),
            }),
          });
          if (!res.ok) {
            const payload = await res.json().catch(() => ({}));
            errEl.textContent = payload.error || 'Could not create order';
            return;
          }
          document.getElementById('order-name').value = '';
          await loadOrders();
        });

        document.querySelector('[data-testid="refresh-orders"]').addEventListener('click', loadOrders);
        await loadOrders();

        if (params.get('overlay') === '1') {
          const portal = document.createElement('div');
          portal.className = 'overlay';
          portal.dataset.testid = 'promo-overlay';
          portal.innerHTML = \`
            <div class="overlay-card">
              <h2>Scheduled Maintenance Notice</h2>
              <p>Dismiss this notice before approving orders.</p>
              <button type="button" data-testid="dismiss-overlay">Got it</button>
            </div>\`;
          portal.querySelector('[data-testid="dismiss-overlay"]').addEventListener('click', () => {
            portal.remove();
          });
          document.body.appendChild(portal);
        }
      }

      async function renderInvoices() {
        const res = await fetch('/api/invoices');
        const data = await res.json();
        const list = Array.isArray(data.invoices) ? data.invoices : [];
        app.innerHTML = \`
          <section class="card">
            <h1>Invoices</h1>
            <p data-testid="account-name">\${data.account ?? '—'}</p>
            <table>
              <thead><tr><th>ID</th><th>Customer</th><th>Total</th><th>Due Date</th><th>Status</th></tr></thead>
              <tbody>
                \${list.map((inv) => \`
                  <tr data-testid="invoice-row">
                    <td data-testid="invoice-id">\${inv?.id ?? '—'}</td>
                    <td data-testid="invoice-customer">\${inv?.customer ?? '—'}</td>
                    <td data-testid="invoice-total">\${fmtMoney(inv?.total)}</td>
                    <td data-testid="invoice-due">\${fmtDate(inv?.dueDate)}</td>
                    <td data-testid="invoice-status">\${inv?.status ?? '—'}</td>
                  </tr>\`).join('')}
              </tbody>
            </table>
          </section>\`;
      }

      if (path === '/login') {
        renderLogin();
      } else if (path === '/invoices') {
        renderInvoices();
      } else {
        renderOrders();
      }
    </script>
  </body>
</html>`;

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${HOST}:${PORT}`);
    const { pathname } = url;

    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      if (!body) return sendJson(res, 400, { error: 'invalid_json' });
      if (body.email !== 'qa@workshop.local' || body.password !== 'workshop-pass') {
        return sendJson(res, 401, { error: 'invalid_credentials' });
      }
      const sid = `sess_${crypto.randomBytes(12).toString('hex')}`;
      const user = { email: body.email, name: 'Ana Silva', role: 'Lead QA' };
      activeSessions.set(sid, user);
      return sendJson(
        res,
        200,
        { ok: true, user },
        { 'Set-Cookie': `workshop_sid=${sid}; HttpOnly; Path=/; SameSite=Lax` }
      );
    }

    if (req.method === 'POST' && pathname === '/api/auth/expire') {
      activeSessions.clear();
      return sendJson(res, 200, { ok: true, cleared: true });
    }

    if (req.method === 'GET' && pathname === '/api/auth/me') {
      const user = getSession(req);
      if (!user) return sendJson(res, 401, { authenticated: false, error: 'session_expired' });
      return sendJson(res, 200, { authenticated: true, user });
    }

    if (req.method === 'GET' && pathname === '/api/orders') {
      const user = getSession(req);
      if (!user) return sendJson(res, 401, { error: 'unauthorized' });
      return sendJson(res, 200, { orders });
    }

    if (req.method === 'POST' && pathname === '/api/orders') {
      const user = getSession(req);
      if (!user) return sendJson(res, 401, { error: 'unauthorized' });
      const body = await readJsonBody(req);
      if (!body) return sendJson(res, 400, { error: 'invalid_json' });
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'name_required' });
      if (orders.some((o) => o.name.toLowerCase() === name.toLowerCase())) {
        return sendJson(res, 409, { error: `Order "${name}" already exists` });
      }
      const order = {
        id: nextOrderId++,
        name,
        total: Number(body.total) || 0,
        status: 'Pending',
      };
      orders.push(order);
      return sendJson(res, 201, { order });
    }

    if (req.method === 'DELETE' && pathname === '/api/orders') {
      const user = getSession(req);
      if (!user) return sendJson(res, 401, { error: 'unauthorized' });
      const prefix = url.searchParams.get('prefix') || '';
      if (!prefix) return sendJson(res, 400, { error: 'prefix_required' });
      let removed = 0;
      for (let i = orders.length - 1; i >= 0; i -= 1) {
        if (orders[i].name.startsWith(prefix)) {
          orders.splice(i, 1);
          removed += 1;
        }
      }
      return sendJson(res, 200, { removed });
    }

    const approveMatch = req.method === 'POST' && pathname.match(/^\/api\/orders\/(\d+)\/approve$/);
    if (approveMatch) {
      const user = getSession(req);
      if (!user) return sendJson(res, 401, { error: 'unauthorized' });
      const id = Number(approveMatch[1]);
      const order = orders.find((o) => o.id === id);
      if (!order) return sendJson(res, 404, { error: 'not_found' });
      order.status = 'Approved';
      return sendJson(res, 200, { order });
    }

    if (req.method === 'GET' && pathname === '/api/invoices') {
      return sendJson(res, 200, INVOICES_PAYLOAD);
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'not_found' });
    }

    // Standard SPA catch-all: returns 200 text/html for any non-API path
    // (including /connect/userinfo, reproducing the cy.session() relative-URL trap).
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(SPA_HTML);
  });
}

const server = createServer();
server.listen(PORT, HOST, () => {
  console.log(`Workshop app listening at http://${HOST}:${PORT}`);
});
