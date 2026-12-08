// Nome lógico de cada endpoint exercitado pelo teste.
// Ele é usado como tag "endpoint" (e "name") em todas as requests, o que permite:
//  - agrupar URLs dinâmicas (/products/123 -> GET /products/:id);
//  - criar thresholds por endpoint e medir o SLO de cada um isoladamente.
export const ENDPOINTS = {
  STATUS: 'GET /status',
  REGISTER: 'POST /auth/register',
  LOGIN: 'POST /auth/login',
  AUTH_ME: 'GET /auth/me',
  USERS_ME: 'GET /users/me',
  CATEGORIES_LIST: 'GET /categories',
  CATEGORIES_CREATE: 'POST /categories',
  PRODUCTS_LIST: 'GET /products',
  PRODUCTS_GET: 'GET /products/:id',
  PRODUCTS_STOCK: 'GET /products/:id/stock',
  PRODUCTS_CREATE: 'POST /products',
  PRODUCTS_UPDATE: 'PATCH /products/:id',
  SEARCH: 'GET /search/products',
  CART_GET: 'GET /cart',
  CART_ADD: 'POST /cart/items',
  CART_CLEAR: 'DELETE /cart',
  ORDERS_CREATE: 'POST /orders',
  ORDERS_LIST: 'GET /orders',
  ORDERS_GET: 'GET /orders/:id',
  ORDERS_STATUS: 'PATCH /orders/:id/status',
};

// Endpoints exercitados durante a carga (os de setup ficam de fora dos thresholds por endpoint)
export const LOAD_ENDPOINTS = Object.values(ENDPOINTS).filter(
  (e) => e !== ENDPOINTS.STATUS && e !== ENDPOINTS.CATEGORIES_CREATE,
);
