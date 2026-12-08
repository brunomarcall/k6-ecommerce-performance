// Nome de cada endpoint, usado na tag "endpoint" das requests.
// Serve pra agrupar URLs com id (/products/123 vira GET /products/:id) e pra ter threshold por endpoint.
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

// status e criação de categoria só rodam no setup, então ficam fora dos thresholds
export const LOAD_ENDPOINTS = Object.values(ENDPOINTS).filter(
  (e) => e !== ENDPOINTS.STATUS && e !== ENDPOINTS.CATEGORIES_CREATE,
);
