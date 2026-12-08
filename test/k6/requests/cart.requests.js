import { check } from 'k6';
import { ENDPOINTS } from '../config/endpoints.js';
import { json, request } from '../lib/http-client.js';

export function addCartItem(token, productId, quantity = 1) {
  const res = request('POST', '/cart/items', {
    endpoint: ENDPOINTS.CART_ADD,
    token,
    body: { productId, quantity },
  });
  check(res, {
    'cart add: 201': (r) => r.status === 201,
    'cart add: produto no carrinho': (r) => (json(r, 'items') || []).some((i) => i.productId === productId),
  });
  return res;
}

export function getCart(token) {
  const res = request('GET', '/cart', { endpoint: ENDPOINTS.CART_GET, token });
  check(res, {
    'cart: 200': (r) => r.status === 200,
    'cart: possui itens': (r) => (json(r, 'items') || []).length > 0,
  });
  return res;
}

export function clearCart(token) {
  const res = request('DELETE', '/cart', { endpoint: ENDPOINTS.CART_CLEAR, token });
  check(res, { 'cart clear: 204': (r) => r.status === 204 });
  return res;
}
