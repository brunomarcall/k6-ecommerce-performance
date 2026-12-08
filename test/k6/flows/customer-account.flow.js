import exec from 'k6/execution';
import { group } from 'k6';
import { getAuthMe, login } from '../requests/auth.requests.js';
import { listOrders } from '../requests/orders.requests.js';
import { getMyProfile } from '../requests/users.requests.js';
import { customers } from '../lib/test-data.js';
import { thinkTime } from '../lib/think-time.js';

const ORDER_STATUS = [undefined, 'PENDING', 'DELIVERED'];

// cliente já cadastrado acessando a conta (um cliente do customers.json por iteração)
export function customerAccountFlow() {
  group('Conta do cliente', () => {
    const customer = customers[exec.scenario.iterationInTest % customers.length];

    const token = login(customer.email, customer.password);
    if (!token) return;
    thinkTime();

    getAuthMe(token);
    getMyProfile(token, customer.email);
    thinkTime();

    listOrders(token, ORDER_STATUS[Math.floor(Math.random() * ORDER_STATUS.length)]);
  });
}
