import { check } from 'k6';
import { ENDPOINTS } from '../config/endpoints.js';
import { json, request } from '../lib/http-client.js';

// ---------- Categorias ----------
export function listCategories() {
  const res = request('GET', '/categories', { endpoint: ENDPOINTS.CATEGORIES_LIST });
  check(res, {
    'categories: 200': (r) => r.status === 200,
    'categories: lista não vazia': (r) => (json(r, 'items') || []).length > 0,
  });
  return res;
}

export function createCategory(token, name) {
  const res = request('POST', '/categories', { endpoint: ENDPOINTS.CATEGORIES_CREATE, token, body: { name } });
  check(res, {
    'categories create: 201': (r) => r.status === 201,
    'categories create: retorna id': (r) => json(r, 'id') !== undefined,
  });
  return res;
}

// ---------- Produtos ----------
export function listProducts(query) {
  const res = request('GET', '/products', { endpoint: ENDPOINTS.PRODUCTS_LIST, query });
  check(res, {
    'products: 200': (r) => r.status === 200,
    'products: resposta paginada': (r) => Array.isArray(json(r, 'items')) && json(r, 'page') !== undefined,
  });
  return res;
}

export function getProduct(id) {
  const res = request('GET', `/products/${id}`, { endpoint: ENDPOINTS.PRODUCTS_GET });
  check(res, {
    'product: 200': (r) => r.status === 200,
    'product: id correto': (r) => json(r, 'id') === id,
  });
  return res;
}

export function getProductStock(id) {
  const res = request('GET', `/products/${id}/stock`, { endpoint: ENDPOINTS.PRODUCTS_STOCK });
  check(res, {
    'stock: 200': (r) => r.status === 200,
    'stock: valor numérico': (r) => typeof json(r, 'stock') === 'number',
  });
  return res;
}

export function createProduct(token, product) {
  const res = request('POST', '/products', { endpoint: ENDPOINTS.PRODUCTS_CREATE, token, body: product });
  check(res, {
    'product create: 201': (r) => r.status === 201,
    'product create: nome único salvo': (r) => json(r, 'name') === product.name,
  });
  return res;
}

export function updateProduct(token, id, changes) {
  const res = request('PATCH', `/products/${id}`, { endpoint: ENDPOINTS.PRODUCTS_UPDATE, token, body: changes });
  check(res, {
    'product update: 200': (r) => r.status === 200,
    'product update: preço atualizado': (r) => changes.price === undefined || json(r, 'price') === changes.price,
  });
  return res;
}

// ---------- Busca ----------
export function searchProducts(query) {
  const res = request('GET', '/search/products', { endpoint: ENDPOINTS.SEARCH, query });
  check(res, {
    'search: 200': (r) => r.status === 200,
    'search: retorna itens': (r) => Array.isArray(json(r, 'items')),
  });
  return res;
}
