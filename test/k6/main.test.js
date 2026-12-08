// k6 run test/k6/main.test.js
// k6 run -e TEST_TYPE=closed test/k6/main.test.js
// k6 run -e TEST_TYPE=open test/k6/main.test.js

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

// roda uma vez antes do teste: checa a API, loga o admin e cria uma categoria pros produtos
export function setup() {
  if (getStatus().status !== 200) fail(`API indisponível em ${ENV.BASE_URL}`);

  const adminToken = login(ENV.ADMIN_EMAIL, ENV.ADMIN_PASSWORD);
  if (!adminToken) fail('Não foi possível autenticar o administrador');

  const categoryRes = createCategory(adminToken, buildCategoryName());
  const categoryId = json(categoryRes, 'id');
  if (!categoryId) fail('Não foi possível criar a categoria do teste');

  return { adminToken, categoryId };
}

// cada iteração sorteia uma jornada
function userJourney(setupData) {
  const dice = Math.random();
  if (dice < 0.4) browseCatalogFlow(); // 40%
  else if (dice < 0.65) customerAccountFlow(); // 25%
  else if (dice < 0.9) purchaseFlow(); // 25%
  else adminCatalogFlow(setupData); // 10%
}

// cenário closed_model
export function closedModel(setupData) {
  userJourney(setupData);
}

// cenário open_model
export function openModel(setupData) {
  userJourney(setupData);
}

export function handleSummary(data) {
  return buildSummary(data);
}
