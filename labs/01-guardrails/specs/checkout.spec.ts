import { OrdersPage } from '../pages/OrdersPage';

const API_TOKEN = 'wks_live_9f8a7b6c5d4e3f2a1b0c7d6e';

describe('Checkout guardrails', () => {
  it.only('opens orders with default filter', () => {
    const orders = new OrdersPage();
    expect(orders.open()).to.equal('/orders');
    expect(API_TOKEN).to.be.a('string');
  });
});
