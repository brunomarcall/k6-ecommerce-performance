import exec from 'k6/execution';
import { group } from 'k6';
import { getAuthMe, login } from '../requests/auth.requests.js';
import { listOrders } from '../requests/orders.requests.js';
import { getMyProfile } from '../requests/users.requests.js';
import { customers } from '../lib/test-data.js';
import { thinkTime } from '../lib/think-time.js';

const ORDER_STATUS = [undefined, 'PENDING', 'DELIVERED'];

// Cliente existente acessando a própria conta.
// DATA DRIVEN: cada iteração usa um cliente diferente do arquivo customers.json (SharedArray).
export function customerAccountFlow() {
  group('Conta do cliente', () => {
    const customer = customers[exec.scenario.iterationInTest % customers.length];

    const token = login(customer.email, customer.password);
    if (!token) return;
    thinkTime();

    // O token obtido no login é reaproveitado em todas as requests abaixo
    getAuthMe(token);
    getMyProfile(token, customer.email);
    thinkTime();

    listOrders(token, ORDER_STATUS[Math.floor(Math.random() * ORDER_STATUS.length)]);
  });
}
