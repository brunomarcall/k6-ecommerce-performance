import { check } from 'k6';
import { ENDPOINTS } from '../config/endpoints.js';
import { json, request } from '../lib/http-client.js';

export function createOrder(token) {
  const res = request('POST', '/orders', { endpoint: ENDPOINTS.ORDERS_CREATE, token });
  check(res, {
    'order create: 201': (r) => r.status === 201,
    'order create: status PENDING': (r) => json(r, 'status') === 'PENDING',
  });
  return res;
}

export function listOrders(token, status) {
  const res = request('GET', '/orders', { endpoint: ENDPOINTS.ORDERS_LIST, token, query: { status } });
  check(res, {
    'orders: 200': (r) => r.status === 200,
    'orders: lista de pedidos': (r) => Array.isArray(json(r, 'items')),
  });
  return res;
}

export function getOrder(token, id) {
  const res = request('GET', `/orders/${id}`, { endpoint: ENDPOINTS.ORDERS_GET, token });
  check(res, {
    'order: 200': (r) => r.status === 200,
    'order: id correto': (r) => json(r, 'id') === id,
  });
  return res;
}

export function updateOrderStatus(token, id, status) {
  const res = request('PATCH', `/orders/${id}/status`, { endpoint: ENDPOINTS.ORDERS_STATUS, token, body: { status } });
  check(res, {
    'order status: 200': (r) => r.status === 200,
    'order status: atualizado': (r) => json(r, 'status') === status,
  });
  return res;
}
