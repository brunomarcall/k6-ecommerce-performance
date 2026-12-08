import { Counter, Gauge, Rate, Trend } from 'k6/metrics';

// MÉTRICAS CUSTOMIZADAS
// Elas aparecem no resumo do k6, no web dashboard e podem receber thresholds.

// Trend: tempo total do fluxo de compra (busca -> carrinho -> pedido -> consulta).
export const purchaseFlowDuration = new Trend('purchase_flow_duration', true);

// Trend: tempo total do fluxo de navegação no catálogo.
export const browseFlowDuration = new Trend('browse_flow_duration', true);

// Rate: percentual de logins bem-sucedidos.
export const loginSuccessRate = new Rate('login_success_rate');

// Rate: percentual de pedidos (POST /orders) criados com sucesso.
export const orderSuccessRate = new Rate('order_success_rate');

// Counter: quantidade de usuários cadastrados e pedidos criados durante o teste.
export const usersRegistered = new Counter('users_registered_total');
export const ordersCreated = new Counter('orders_created_total');

// Counter: quantidade de respostas 5xx (erros da aplicação), com a tag "endpoint".
export const appServerErrors = new Counter('app_server_errors_total');

// Gauge: valor total (R$) do último pedido criado.
export const lastOrderTotal = new Gauge('last_order_total');
