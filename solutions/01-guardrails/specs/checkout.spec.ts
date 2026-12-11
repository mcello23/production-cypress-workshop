import { OrdersPage } from '../pages/OrdersPage';

describe('Checkout guardrails', () => {
  it('opens orders with default filter', () => {
    const orders = new OrdersPage();
    expect(orders.open()).to.equal('/orders');
  });
});
