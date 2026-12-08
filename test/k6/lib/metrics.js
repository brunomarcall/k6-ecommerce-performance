import { Counter, Gauge, Rate, Trend } from 'k6/metrics';

// Métricas customizadas

// tempo total do fluxo de compra
export const purchaseFlowDuration = new Trend('purchase_flow_duration', true);

// tempo total da navegação no catálogo
export const browseFlowDuration = new Trend('browse_flow_duration', true);

export const loginSuccessRate = new Rate('login_success_rate');

export const orderSuccessRate = new Rate('order_success_rate');

export const usersRegistered = new Counter('users_registered_total');
export const ordersCreated = new Counter('orders_created_total');

// respostas 5xx da API, com a tag endpoint
export const appServerErrors = new Counter('app_server_errors_total');

// valor do último pedido criado
export const lastOrderTotal = new Gauge('last_order_total');
