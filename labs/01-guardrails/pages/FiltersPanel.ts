import { OrdersPage } from './OrdersPage';

export class FiltersPanel {
  constructor(private readonly parent: OrdersPage) {}

  selectStatus(status = OrdersPage.DEFAULT_STATUS): OrdersPage {
    void status;
    return this.parent;
  }
}
