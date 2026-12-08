// Teste de performance da API de eCommerce (ecommerce_performance_lab_api)
//
// Executar (a partir da raiz do repositório, com a API rodando em http://localhost:3000):
//   k6 run test/k6/main.test.js                       -> modelo fechado + modelo aberto
//   k6 run -e TEST_TYPE=closed test/k6/main.test.js   -> só modelo fechado (VUs)
//   k6 run -e TEST_TYPE=open   test/k6/main.test.js   -> só modelo aberto (throughput)
//
// Este arquivo apenas orquestra: opções, setup e cenários. A lógica fica nos módulos
// (config/, lib/, requests/, flows/) -> MODULARIZAÇÃO.

import { fail } from 'k6';
import { ENV } from './config/env.js';
import { buildCategoryName } from './lib/data-factory.js';
import { json } from './lib/http-client.js';
import { buildSummary } from './lib/summary.js';
import { getStatus, login } from './requests/auth.requests.js';
import { createCategory } from './requests/catalog.requests.js';
import { adminCatalogFlow } from './flows/admin-catalog.flow.js';
import { browseCatalogFlow } from './flows/browse-catalog.flow.js';
import { customerAccountFlow } from './flows/customer-account.flow.js';
import { purchaseFlow } from './flows/purchase.flow.js';

export { options } from './config/options.js';

// SETUP: executa UMA única vez antes da carga.
// Valida que a API está no ar, autentica o administrador e cria uma categoria
// (com nome único) que será usada pelos VUs no cadastro de produtos.
// O objeto retornado é entregue como parâmetro para as funções dos cenários.
export function setup() {
  if (getStatus().status !== 200) fail(`API indisponível em ${ENV.BASE_URL}`);

  const adminToken = login(ENV.ADMIN_EMAIL, ENV.ADMIN_PASSWORD);
  if (!adminToken) fail('Não foi possível autenticar o administrador');

  const categoryRes = createCategory(adminToken, buildCategoryName());
  const categoryId = json(categoryRes, 'id');
  if (!categoryId) fail('Não foi possível criar a categoria do teste');

  return { adminToken, categoryId };
}

// Mix de comportamento dos usuários (cada iteração executa uma jornada).
function userJourney(setupData) {
  const dice = Math.random();
  if (dice < 0.4) browseCatalogFlow(); // 40% navegam no catálogo
  else if (dice < 0.65) customerAccountFlow(); // 25% acessam a conta
  else if (dice < 0.9) purchaseFlow(); // 25% compram
  else adminCatalogFlow(setupData); // 10% administram o catálogo
}

// Função executada pelo cenário de MODELO FECHADO (ramping-vus)
export function closedModel(setupData) {
  userJourney(setupData);
}

// Função executada pelo cenário de MODELO ABERTO (ramping-arrival-rate)
export function openModel(setupData) {
  userJourney(setupData);
}

export function handleSummary(data) {
  return buildSummary(data);
}
