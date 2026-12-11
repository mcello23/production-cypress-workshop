import { FiltersPanel } from './FiltersPanel';

export class OrdersPage {
  readonly filters = new FiltersPanel(this);

  open() {
    return '/orders';
  }

  applyDefaultFilter() {
    return this.filters.selectStatus('Pending');
  }
}
