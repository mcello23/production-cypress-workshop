import type { OrdersPage } from './OrdersPage';

export class FiltersPanel {
  constructor(private readonly parent: OrdersPage) {}

  selectStatus(status: string): OrdersPage {
    void status;
    return this.parent;
  }
}
