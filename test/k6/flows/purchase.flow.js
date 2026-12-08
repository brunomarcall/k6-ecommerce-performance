import { group } from 'k6';
import { buildUser } from '../lib/data-factory.js';
import { json } from '../lib/http-client.js';
import { lastOrderTotal, ordersCreated, orderSuccessRate, purchaseFlowDuration } from '../lib/metrics.js';
import { randomItem, searches } from '../lib/test-data.js';
import { thinkTime } from '../lib/think-time.js';
import { login, register } from '../requests/auth.requests.js';
import { addCartItem, clearCart, getCart } from '../requests/cart.requests.js';
import { searchProducts } from '../requests/catalog.requests.js';
import { createOrder, getOrder, updateOrderStatus } from '../requests/orders.requests.js';

// Cada VU cria o próprio usuário uma vez e guarda o token.
// Se os VUs usassem o mesmo usuário, um ia mexer no carrinho do outro.
let session = null;

function ensureSession() {
  if (session) return session;
  const user = buildUser();
  const res = register(user);
  if (res.status !== 201) return null;
  const token = login(user.email, user.password);
  if (!token) return null;
  session = { user, token };
  return session;
}

// busca, carrinho, pedido e consulta do pedido
export function purchaseFlow() {
  group('Compra', () => {
    const start = Date.now();
    const current = ensureSession();
    if (!current) return;
    const { token } = current;
    thinkTime();

    const search = randomItem(searches);
    const searchRes = searchProducts({ q: search.term, limit: 50 });
    const inStock = (json(searchRes, 'items') || []).filter((p) => p.stock > 0);
    const productId = inStock.length ? randomItem(inStock).id : 1 + Math.floor(Math.random() * 5000);
    thinkTime();

    addCartItem(token, productId, 1);
    getCart(token);
    thinkTime();

    const orderRes = createOrder(token);
    const created = orderRes.status === 201;
    orderSuccessRate.add(created);

    if (created) {
      const orderId = json(orderRes, 'id');
      ordersCreated.add(1);
      lastOrderTotal.add(json(orderRes, 'total') || 0);
      getOrder(token, orderId);
      updateOrderStatus(token, orderId, 'PAID');
    } else {
      // se o pedido falhou limpa o carrinho pra próxima iteração
      clearCart(token);
    }

    purchaseFlowDuration.add(Date.now() - start);
  });
}
