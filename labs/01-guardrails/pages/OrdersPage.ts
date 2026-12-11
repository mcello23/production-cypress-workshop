import { FiltersPanel } from './FiltersPanel';

export class OrdersPage {
  static readonly DEFAULT_STATUS = 'Pending';
  readonly filters = new FiltersPanel(this);

  open() {
    return '/orders';
  }

  applyDefaultFilter() {
    return this.filters.selectStatus();
  }
}
