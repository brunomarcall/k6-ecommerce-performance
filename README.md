# Testes de Performance com k6 — API de eCommerce

Projeto de teste de carga com [k6](https://k6.io) para a API
[ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api),
desenvolvido para o **Desafio de Testes de Performance com K6**.

O teste simula quatro perfis de usuário (visitante navegando no catálogo, cliente acessando a
conta, comprador e administrador) e aplica carga com **modelo fechado** (usuários virtuais) e
**modelo aberto** (throughput), validando o SLO da API (duração média ≤ 400 ms e erros ≤ 1%)
em cada endpoint.

---

## Sumário

- [Pré-requisitos](#pré-requisitos)
- [Como executar](#como-executar)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Onde cada conceito foi aplicado](#onde-cada-conceito-foi-aplicado)
- [Relatórios gerados](#relatórios-gerados)
- [Bônus — endpoints fora do SLO](#bônus--endpoints-fora-do-slo)

---

## Pré-requisitos

- [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) (testado com a versão v2.4.0)
- Node.js 18+ (somente para subir a API)
- Acesso à internet na primeira execução (o `handleSummary` importa o `textSummary` de `jslib.k6.io`)

## Como executar

**1. Subir a API de eCommerce** (em outro terminal):

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api
npm install
npm start          # http://localhost:3000
```

**2. Rodar o teste** (na raiz deste repositório):

```bash
# Modelo fechado + modelo aberto (sequenciais, ~4min30s)
k6 run test/k6/main.test.js

# Somente modelo fechado (VUs) ou somente modelo aberto (throughput)
k6 run -e TEST_TYPE=closed test/k6/main.test.js
k6 run -e TEST_TYPE=open test/k6/main.test.js

# Smoke test rápido (~20s) para validar o ambiente
k6 run -e TEST_TYPE=closed -e VUS=2 -e RAMP_UP=5s -e PLATEAU=10s -e RAMP_DOWN=5s test/k6/main.test.js
```

**3. Gerar o web dashboard em HTML:**

```bash
# macOS / Linux
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html k6 run test/k6/main.test.js
```

```powershell
# Windows (PowerShell)
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="reports/dashboard.html"; k6 run test/k6/main.test.js
```

Durante a execução o dashboard fica disponível em <http://localhost:5665>; ao final, o HTML é
salvo em `reports/dashboard.html`.

Também há atalhos no `package.json` (`npm test`, `npm run test:closed`, `npm run test:open`,
`npm run test:smoke`, `npm run test:dashboard`).

> **Importante:** a API propositalmente degrada com carga alta, então é **esperado** que alguns
> thresholds falhem (o k6 termina com código de saída `99`). Isso é o próprio resultado do
> teste: os endpoints que violam o SLO estão descritos na seção [Bônus](#bônus--endpoints-fora-do-slo).

## Variáveis de ambiente

Todas são opcionais (possuem valor padrão) e são lidas em [`test/k6/config/env.js`](test/k6/config/env.js).
Passe-as com `-e NOME=valor`.

| Variável | Padrão | Descrição |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | URL da API |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@ecommerce.local` / `123456` | Credenciais usadas no `setup()` |
| `TEST_TYPE` | `all` | `closed`, `open` ou `all` (os dois em sequência) |
| `VUS` | `10` | Pico de usuários virtuais do modelo fechado |
| `RATE` | `15` | Pico de iterações/segundo do modelo aberto |
| `PRE_ALLOCATED_VUS` / `MAX_VUS` | `50` / `300` | VUs disponíveis para o modelo aberto |
| `RAMP_UP` / `PLATEAU` / `RAMP_DOWN` | `30s` / `1m` / `30s` | Duração das fases (stages) |
| `THINK_MIN` / `THINK_MAX` | `0.5` / `1.5` | Think time aleatório (segundos) |
| `SLO_AVG_MS` / `SLO_ERROR_RATE` | `400` / `0.01` | SLO usado nos thresholds |
| `REPORT_DIR` | `reports` | Pasta dos relatórios do `handleSummary` |

## Estrutura do projeto

```
.
├── README.md
├── package.json                  # atalhos npm para os comandos do k6
├── docs/
│   ├── EVIDENCIAS-BONUS.md       # evidências dos endpoints fora do SLO
│   └── img/                      # prints do web dashboard
├── reports/                      # relatórios das execuções (dashboard HTML, resumo, SLO)
│   ├── dashboard.html            # web dashboard da execução completa
│   ├── closed-model/
│   └── open-model/
└── test/
    └── k6/
        ├── main.test.js          # ponto de entrada: options, setup, cenários, handleSummary
        ├── config/
        │   ├── env.js            # variáveis de ambiente
        │   ├── endpoints.js      # nome/tag de cada endpoint
        │   └── options.js        # cenários (modelo fechado/aberto), stages e thresholds
        ├── data/                 # massa de dados (Data Driven Test)
        │   ├── customers.json
        │   ├── searches.json
        │   └── categories.json
        ├── lib/
        │   ├── http-client.js    # wrapper HTTP (URL, headers, token, tags)
        │   ├── data-factory.js   # geração de dados únicos
        │   ├── test-data.js      # SharedArray
        │   ├── metrics.js        # métricas customizadas
        │   ├── think-time.js     # sleep aleatório
        │   └── summary.js        # handleSummary + relatório de SLO por endpoint
        ├── requests/             # uma função por endpoint, com seus checks
        │   ├── auth.requests.js
        │   ├── users.requests.js
        │   ├── catalog.requests.js
        │   ├── cart.requests.js
        │   └── orders.requests.js
        └── flows/                # jornadas de usuário que combinam as requests
            ├── browse-catalog.flow.js
            ├── customer-account.flow.js
            ├── purchase.flow.js
            └── admin-catalog.flow.js
```

Cada iteração sorteia uma jornada (em [`main.test.js`](test/k6/main.test.js)):

| Jornada | Peso | Endpoints |
|---|---:|---|
| Navegar no catálogo | 40% | `GET /categories`, `GET /products`, `GET /search/products`, `GET /products/:id`, `GET /products/:id/stock` |
| Conta do cliente | 25% | `POST /auth/login`, `GET /auth/me`, `GET /users/me`, `GET /orders` |
| Compra | 25% | `POST /auth/register`, `POST /auth/login`, `GET /search/products`, `POST /cart/items`, `GET /cart`, `POST /orders`, `GET /orders/:id`, `PATCH /orders/:id/status` (ou `DELETE /cart` se o pedido falhar) |
| Administração do catálogo | 10% | `POST /products`, `GET /products/:id/stock`, `PATCH /products/:id` |

---

## Onde cada conceito foi aplicado

### 1. Rampup e Rampdown (stages)

Arquivo: [`test/k6/config/options.js`](test/k6/config/options.js) — função `stages()`.

```js
function stages(target) {
  return [
    { duration: ENV.RAMP_UP, target },        // rampup
    { duration: ENV.PLATEAU, target },        // platô (carga sustentada)
    { duration: ENV.RAMP_DOWN, target: 0 },   // rampdown
  ];
}
```

Os dois cenários usam esses stages: no modelo fechado (`ramping-vus`) o `target` é a quantidade
de VUs (0 → 10 → 10 → 0); no modelo aberto (`ramping-arrival-rate`) o `target` é a taxa de
iterações por segundo (1 → 15 → 15 → 0). Assim a carga sobe gradualmente, fica estável e desce
gradualmente, nos dois modelos.

### 2. Think Time (sleep)

Arquivo: [`test/k6/lib/think-time.js`](test/k6/lib/think-time.js).

```js
export function thinkTime(min = ENV.THINK_MIN, max = ENV.THINK_MAX) {
  sleep(min + Math.random() * (max - min));
}
```

`thinkTime()` é chamado entre as ações de todas as jornadas em `test/k6/flows/` (por exemplo,
depois de listar categorias e antes de buscar produtos em `browse-catalog.flow.js`), simulando o
tempo que um usuário real leva para ler a página antes da próxima ação. O valor é aleatório entre
`THINK_MIN` e `THINK_MAX` para não sincronizar os VUs.

### 3. Checks

Arquivos: [`test/k6/requests/*.requests.js`](test/k6/requests/).

Toda request tem checks de status HTTP **e** de conteúdo da resposta. Exemplo em
`auth.requests.js`:

```js
const ok = check(res, {
  'login: 200': (r) => r.status === 200,
  'login: retorna token': () => typeof token === 'string' && token.length > 0,
});
```

Outros exemplos: `'order create: status PENDING'`, `'cart add: produto no carrinho'`,
`'product create: nome único salvo'`, `'users/me: e-mail do usuário logado'`. A taxa de checks
aprovados também é um threshold (`checks: ['rate>0.95']`).

### 4. Thresholds

Arquivo: [`test/k6/config/options.js`](test/k6/config/options.js) — função `buildThresholds()`.

- **SLO global:** `http_req_duration: ['avg<400', 'p(95)<1000']` e `http_req_failed: ['rate<0.01']`.
- **Checks:** `checks: ['rate>0.95']`.
- **SLO por endpoint:** para cada endpoint é criado um threshold usando a tag `endpoint`, por
  exemplo `http_req_duration{endpoint:GET /products}: ['avg<400']` e
  `http_req_failed{endpoint:POST /orders}: ['rate<0.01']`. É isso que permite apontar
  exatamente quais endpoints violam o SLO.
- **Métricas customizadas:** `purchase_flow_duration: ['p(95)<4000']`,
  `login_success_rate: ['rate>0.99']`, `order_success_rate: ['rate>0.99']`,
  `orders_created_total: ['count>0']`, `app_server_errors_total: ['count<1']`.

### 5. Geração dinâmica de dados únicos

Arquivo: [`test/k6/lib/data-factory.js`](test/k6/lib/data-factory.js).

```js
export function uniqueSuffix() {
  const vu = typeof __VU !== 'undefined' ? __VU : 0;
  const iter = typeof __ITER !== 'undefined' ? __ITER : 0;
  return `${Date.now().toString(36)}${vu}x${iter}${randomChars(6)}`;
}
```

O sufixo combina timestamp + número do VU + iteração + 6 caracteres aleatórios, portanto não se
repete entre VUs, iterações ou execuções diferentes do teste. Ele é usado em:

- `buildUser()` → e-mail único para `POST /auth/register` (a API retorna `409` se o e-mail repetir)
  — usado em `purchase.flow.js`;
- `buildProduct()` → nome único de produto para `POST /products` — usado em `admin-catalog.flow.js`;
- `buildCategoryName()` → nome único de categoria para `POST /categories` — usado no `setup()`.

### 6. Reaproveitamento de dados de outra request

- **Token de autenticação:** `login()` em `auth.requests.js` extrai o `token` da resposta de
  `POST /auth/login` e ele é enviado no header `Authorization: Bearer <token>` (montado em
  `lib/http-client.js`) em todas as requests protegidas (`/auth/me`, `/users/me`, `/cart`,
  `/orders`...).
- **Sessão do comprador:** em `purchase.flow.js`, cada VU cadastra um usuário único, faz login
  e guarda o token na variável `session`, reaproveitando-o nas iterações seguintes.
- **Id do produto:** o `id` de um produto retornado por `GET /search/products` é usado em
  `POST /cart/items` (`purchase.flow.js`) e em `GET /products/:id` / `GET /products/:id/stock`
  (`browse-catalog.flow.js`).
- **Id do pedido:** o `id` retornado por `POST /orders` é usado em `GET /orders/:id` e
  `PATCH /orders/:id/status`.
- **Dados do setup:** o token do administrador e o `categoryId` criados no `setup()` são usados
  em `POST /products` e `PATCH /products/:id` (`admin-catalog.flow.js`).

### 7. Variáveis de ambiente

Arquivo: [`test/k6/config/env.js`](test/k6/config/env.js). Lê `__ENV` com valores padrão
(`BASE_URL`, `TEST_TYPE`, `VUS`, `RATE`, `RAMP_UP`, `THINK_MIN`, `SLO_AVG_MS`...). Esses
valores são usados em `options.js` (cenários e thresholds), `http-client.js` (URL base),
`think-time.js` e `main.test.js` (credenciais do admin). Veja a
[tabela de variáveis](#variáveis-de-ambiente).

### 8. Massa de dados externa com SharedArray (Data Driven Test)

Arquivos: [`test/k6/lib/test-data.js`](test/k6/lib/test-data.js) e
[`test/k6/data/`](test/k6/data/).

```js
export const customers = new SharedArray('customers', () => JSON.parse(open('../data/customers.json')));
export const searches = new SharedArray('searches', () => JSON.parse(open('../data/searches.json')));
export const categories = new SharedArray('categories', () => JSON.parse(open('../data/categories.json')));
```

- `customers.json` — 99 clientes existentes na API; em `customer-account.flow.js` cada iteração
  faz login com um cliente diferente (`customers[exec.scenario.iterationInTest % customers.length]`).
- `searches.json` — termos de busca e faixas de preço usados em `GET /search/products`.
- `categories.json` — categorias usadas no filtro de `GET /products?category=`.

O `SharedArray` carrega o arquivo uma única vez e compartilha a mesma cópia em memória entre
todos os VUs.

### 9. Função `setup`

Arquivo: [`test/k6/main.test.js`](test/k6/main.test.js).

```js
export function setup() {
  if (getStatus().status !== 200) fail(`API indisponível em ${ENV.BASE_URL}`);
  const adminToken = login(ENV.ADMIN_EMAIL, ENV.ADMIN_PASSWORD);
  ...
  const categoryRes = createCategory(adminToken, buildCategoryName());
  return { adminToken, categoryId };
}
```

Executa uma única vez antes da carga: verifica se a API está no ar (`GET /status`), autentica o
administrador e cria uma categoria com nome único. O objeto retornado chega como parâmetro
(`setupData`) em `closedModel(setupData)` / `openModel(setupData)` e é usado pela jornada de
administração.

### 10. Métricas customizadas

Arquivo: [`test/k6/lib/metrics.js`](test/k6/lib/metrics.js).

| Métrica | Tipo | Onde é alimentada |
|---|---|---|
| `purchase_flow_duration` | Trend | `purchase.flow.js` — tempo total da jornada de compra |
| `browse_flow_duration` | Trend | `browse-catalog.flow.js` — tempo total da navegação |
| `login_success_rate` | Rate | `auth.requests.js` — logins bem-sucedidos |
| `order_success_rate` | Rate | `purchase.flow.js` — pedidos criados com sucesso |
| `users_registered_total` | Counter | `auth.requests.js` — usuários cadastrados |
| `orders_created_total` | Counter | `purchase.flow.js` — pedidos criados |
| `app_server_errors_total` | Counter | `http-client.js` — respostas 5xx, com tag `endpoint` |
| `last_order_total` | Gauge | `purchase.flow.js` — valor do último pedido |

### 11. Carga com modelo fechado (quantidade de VUs)

Arquivo: [`test/k6/config/options.js`](test/k6/config/options.js) — cenário `closed_model`.

```js
const closedModel = {
  executor: 'ramping-vus',
  exec: 'closedModel',
  startVUs: 0,
  stages: stages(ENV.VUS),
  gracefulRampDown: '10s',
};
```

A carga é definida pela quantidade de usuários virtuais (até `VUS`, padrão 10). Cada VU só
inicia uma nova iteração quando termina a anterior; por isso, se a API ficar lenta, o
throughput cai junto.

### 12. Carga com modelo aberto (throughput)

Arquivo: [`test/k6/config/options.js`](test/k6/config/options.js) — cenário `open_model`.

```js
const openModel = {
  executor: 'ramping-arrival-rate',
  exec: 'openModel',
  startRate: 1,
  timeUnit: '1s',
  preAllocatedVUs: ENV.PRE_ALLOCATED_VUS,
  maxVUs: ENV.MAX_VUS,
  stages: stages(ENV.RATE),
};
```

A carga é definida pela taxa de chegada: até `RATE` (padrão 15) novas iterações **por segundo**,
independentemente do tempo de resposta. O k6 aloca VUs conforme necessário (até `MAX_VUS`) para
manter o throughput. Com `TEST_TYPE=all` o modelo aberto começa depois do fechado (`startTime`).

### 13. Modularização

O arquivo principal [`main.test.js`](test/k6/main.test.js) apenas orquestra; o resto é dividido
em camadas reutilizáveis:

- `config/` — configuração (variáveis de ambiente, endpoints, cenários e thresholds);
- `lib/` — utilitários (cliente HTTP, geração de dados, SharedArray, métricas, think time, resumo);
- `requests/` — uma função por endpoint, com seus checks (agrupadas por recurso da API);
- `flows/` — jornadas de usuário que combinam as requests.

Os módulos são importados com `import`/`export` (ES Modules) — por exemplo, `purchase.flow.js`
importa `register`/`login` de `requests/auth.requests.js` e `buildUser` de `lib/data-factory.js`.

---

## Relatórios gerados

Cada execução grava em `reports/`:

| Arquivo | Conteúdo |
|---|---|
| `dashboard.html` | Web dashboard do k6 (quando executado com `K6_WEB_DASHBOARD_EXPORT`) |
| `summary.json` | Todas as métricas da execução (gerado pelo `handleSummary`) |
| `slo-report.md` | Tabela de SLO por endpoint (média, p95, % de erros, OK/VIOLADO) |

A pasta já contém os relatórios das execuções usadas na entrega:

- `reports/dashboard.html` — **web dashboard da execução completa** (modelo fechado + aberto, `TEST_TYPE=all`);
- `reports/closed-model/` — execução apenas com o modelo fechado (carga baixa);
- `reports/open-model/` — execução apenas com o modelo aberto (carga alta).

## Bônus — endpoints fora do SLO

O teste identificou **4 endpoints** que violam o SLO (média ≤ 400 ms e erros ≤ 1%). Resultado
da execução com o modelo aberto (`reports/open-model/slo-report.md`):

| Endpoint | Média | p(95) | Erros | Violação |
|---|---:|---:|---:|---|
| `GET /search/products` | **1.054 ms** | 2.005 ms | 0% | Latência |
| `GET /products` | **509,68 ms** | 802 ms | 0% | Latência |
| `POST /orders` | 51,98 ms | 53 ms | **89,84%** (HTTP 503) | Erros |
| `GET /orders` | 51,93 ms | 54 ms | **23,53%** (HTTP 503) | Erros |

Os outros 14 endpoints ficaram dentro do SLO. O documento completo, com as requests realizadas,
trechos do código, métricas do k6, comparação carga baixa × carga alta, prints do dashboard e
reprodução com curl está em **[`docs/EVIDENCIAS-BONUS.md`](docs/EVIDENCIAS-BONUS.md)**.
