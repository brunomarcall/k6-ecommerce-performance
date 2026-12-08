# k6-ecommerce-performance

Trabalho do desafio de testes de performance com k6. Os testes foram feitos na API de eCommerce
disponibilizada no curso: https://github.com/tiagotaq/ecommerce_performance_lab_api

O script simula quatro tipos de usuário (visitante navegando no catálogo, cliente acessando a
conta, comprador e admin cadastrando produto) e roda em dois cenários: um com modelo fechado
(quantidade de VUs) e outro com modelo aberto (iterações por segundo). Todos os endpoints são
validados contra o SLO pedido no desafio (média até 400ms e no máximo 1% de erro).

## Como rodar

Precisa ter o k6 instalado (usei a versão 2.4.0) e Node 18+ pra subir a API.

Primeiro sobe a API em outro terminal:

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api
npm install
npm start
```

Depois, na raiz deste repositório:

```bash
k6 run test/k6/main.test.js
```

Isso roda o modelo fechado e em seguida o modelo aberto (uns 4min30s no total). Pra rodar só um deles:

```bash
k6 run -e TEST_TYPE=closed test/k6/main.test.js
k6 run -e TEST_TYPE=open test/k6/main.test.js
```

Pra gerar o web dashboard em HTML:

```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html k6 run test/k6/main.test.js
```

No Windows (PowerShell):

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="reports/dashboard.html"; k6 run test/k6/main.test.js
```

Os mesmos comandos estão como scripts no `package.json` (`npm test`, `npm run test:closed`,
`npm run test:open`, `npm run test:smoke`, `npm run test:dashboard`).

Obs: o teste termina com alguns thresholds reprovados (exit code 99). Isso é esperado, porque a API
fica lenta e começa a dar erro com carga. Os detalhes estão na parte do bônus no final.

Obs 2: o `handleSummary` importa o `textSummary` do jslib.k6.io, então precisa de internet.

## Estrutura

```
test/k6/
  main.test.js       arquivo principal (options, setup, cenários e handleSummary)
  config/            variáveis de ambiente, nomes dos endpoints, cenários e thresholds
  data/              massa de dados em JSON
  lib/               cliente http, geração de dados, SharedArray, métricas, think time, resumo
  requests/          uma função por endpoint, já com os checks
  flows/             as jornadas de usuário
reports/             dashboard e relatórios das execuções
docs/                documento do bônus
```

Cada iteração sorteia uma jornada: 40% navegação no catálogo, 25% conta do cliente, 25% compra e
10% admin.

## Onde cada conceito foi aplicado

### Rampup e rampdown (stages)

Em `test/k6/config/options.js`, a função `stages()` monta as três fases que os dois cenários
usam: sobe a carga, mantém e desce.

```js
function stages(target) {
  return [
    { duration: ENV.RAMP_UP, target },
    { duration: ENV.PLATEAU, target },
    { duration: ENV.RAMP_DOWN, target: 0 },
  ];
}
```

No cenário fechado o target é a quantidade de VUs (0 até 10, mantém, volta pra 0). No aberto é a
quantidade de iterações por segundo (1 até 15, mantém, volta pra 0).

### Think time (sleep)

Em `test/k6/lib/think-time.js`. É um `sleep` com valor aleatório entre `THINK_MIN` e `THINK_MAX`
(0,5s e 1,5s por padrão), pra simular o usuário lendo a página entre uma ação e outra:

```js
export function thinkTime(min = ENV.THINK_MIN, max = ENV.THINK_MAX) {
  sleep(min + Math.random() * (max - min));
}
```

É chamado entre os passos dos fluxos em `test/k6/flows/`.

### Checks

Cada função em `test/k6/requests/` valida o status e alguma coisa do corpo da resposta. Ex. no
login (`auth.requests.js`):

```js
const ok = check(res, {
  'login: 200': (r) => r.status === 200,
  'login: retorna token': () => typeof token === 'string' && token.length > 0,
});
```

Outros exemplos: `order create: status PENDING`, `cart add: produto no carrinho`,
`users/me: e-mail do usuário logado`.

### Thresholds

Em `test/k6/config/options.js`, função `buildThresholds()`:

- geral: `http_req_duration` com `avg<400` e `p(95)<1000`, `http_req_failed` com `rate<0.01` e
  `checks` com `rate>0.95`;
- por endpoint: usando a tag `endpoint` que coloquei em todas as requests, por exemplo
  `http_req_duration{endpoint:GET /products}: ['avg<400']` e
  `http_req_failed{endpoint:POST /orders}: ['rate<0.01']`. Foi assim que deu pra ver exatamente
  quais endpoints estão fora do SLO;
- nas métricas customizadas: `purchase_flow_duration`, `login_success_rate`,
  `order_success_rate`, `orders_created_total` e `app_server_errors_total`.

### Geração dinâmica de dados únicos

Em `test/k6/lib/data-factory.js`. A API não aceita e-mail repetido no cadastro (retorna 409), então
o e-mail leva um sufixo com timestamp, número do VU, iteração e alguns caracteres aleatórios:

```js
export function uniqueSuffix() {
  // no setup() __VU e __ITER não existem
  const vu = typeof __VU !== 'undefined' ? __VU : 0;
  const iter = typeof __ITER !== 'undefined' ? __ITER : 0;
  return `${Date.now().toString(36)}${vu}x${iter}${randomChars(6)}`;
}
```

O mesmo sufixo é usado no nome dos produtos (`buildProduct`) e da categoria criada no setup
(`buildCategoryName`). Os usuários são criados no `purchase.flow.js` e os produtos no
`admin-catalog.flow.js`.

### Reaproveitamento de dados de outra request

- o token retornado no `POST /auth/login` (função `login` em `auth.requests.js`) vai no header
  `Authorization: Bearer` das requests autenticadas (`http-client.js`);
- no `purchase.flow.js` cada VU cria o seu usuário uma vez e guarda o token na variável `session`
  pra usar nas próximas iterações;
- o id de um produto que voltou no `GET /search/products` é usado no `POST /cart/items` e no
  `GET /products/:id`;
- o id do pedido criado no `POST /orders` é usado no `GET /orders/:id` e no
  `PATCH /orders/:id/status`;
- o token do admin e o id da categoria criados no `setup()` são usados no cadastro de produtos.

### Variáveis de ambiente

Ficam todas em `test/k6/config/env.js`, lidas do `__ENV` e com valor padrão. As principais:

| Variável | Padrão | Pra que serve |
|---|---|---|
| BASE_URL | http://localhost:3000 | URL da API |
| TEST_TYPE | all | closed, open ou all |
| VUS | 10 | pico de VUs no modelo fechado |
| RATE | 15 | pico de iterações/s no modelo aberto |
| RAMP_UP / PLATEAU / RAMP_DOWN | 30s / 1m / 30s | duração dos stages |
| THINK_MIN / THINK_MAX | 0.5 / 1.5 | think time em segundos |
| ADMIN_EMAIL / ADMIN_PASSWORD | admin@ecommerce.local / 123456 | login do admin no setup |
| SLO_AVG_MS / SLO_ERROR_RATE | 400 / 0.01 | valores usados nos thresholds |

Também tem `PRE_ALLOCATED_VUS`, `MAX_VUS` e `REPORT_DIR`. Uso: `k6 run -e VUS=20 test/k6/main.test.js`.

### Massa de dados com SharedArray (data driven)

Os arquivos ficam em `test/k6/data/` e são carregados em `test/k6/lib/test-data.js`:

```js
export const customers = new SharedArray('customers', () => JSON.parse(open('../data/customers.json')));
export const searches = new SharedArray('searches', () => JSON.parse(open('../data/searches.json')));
export const categories = new SharedArray('categories', () => JSON.parse(open('../data/categories.json')));
```

- `customers.json` tem os 99 clientes que já existem na API. No `customer-account.flow.js` cada
  iteração faz login com um cliente diferente;
- `searches.json` tem os termos e faixas de preço da busca;
- `categories.json` tem as categorias usadas no filtro do `GET /products`.

### Função setup

Em `test/k6/main.test.js`. Roda uma vez antes da carga: confere se a API está no ar
(`GET /status`), faz login com o admin e cria uma categoria. Retorna `{ adminToken, categoryId }`,
que chega como parâmetro nas funções dos cenários e é usado pelo fluxo de admin.

```js
export function setup() {
  if (getStatus().status !== 200) fail(`API indisponível em ${ENV.BASE_URL}`);
  const adminToken = login(ENV.ADMIN_EMAIL, ENV.ADMIN_PASSWORD);
  ...
  return { adminToken, categoryId };
}
```

### Métricas customizadas

Definidas em `test/k6/lib/metrics.js`:

- `purchase_flow_duration` (Trend): tempo do fluxo de compra inteiro, em `purchase.flow.js`;
- `browse_flow_duration` (Trend): tempo da navegação no catálogo, em `browse-catalog.flow.js`;
- `login_success_rate` (Rate): logins com sucesso, em `auth.requests.js`;
- `order_success_rate` (Rate): pedidos criados com sucesso, em `purchase.flow.js`;
- `users_registered_total` e `orders_created_total` (Counter);
- `app_server_errors_total` (Counter): respostas 5xx com a tag do endpoint, em `http-client.js`;
- `last_order_total` (Gauge): valor do último pedido.

### Modelo fechado

Cenário `closed_model` em `test/k6/config/options.js`, com executor `ramping-vus`. A carga é a
quantidade de usuários virtuais (até 10). Cada VU só começa outra iteração quando termina a
anterior.

```js
const closedModel = {
  executor: 'ramping-vus',
  exec: 'closedModel',
  startVUs: 0,
  stages: stages(ENV.VUS),
  gracefulRampDown: '10s',
};
```

### Modelo aberto

Cenário `open_model` no mesmo arquivo, com executor `ramping-arrival-rate`. Aqui a carga é a
taxa de chegada (até 15 iterações por segundo), e o k6 vai alocando VUs pra manter essa taxa mesmo
se a API demorar pra responder.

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

Quando `TEST_TYPE=all`, o aberto começa depois que o fechado termina (`startTime`).

### Modularização

O `main.test.js` só junta as peças. O resto foi separado por responsabilidade (`config/`, `lib/`,
`requests/` e `flows/`) e importado com `import`/`export`. Por exemplo, o `purchase.flow.js`
importa `register` e `login` de `requests/auth.requests.js` e `buildUser` de
`lib/data-factory.js`. As requests ficam separadas dos fluxos, então dá pra montar um fluxo novo
reaproveitando as mesmas funções.

## Relatórios

Na pasta `reports/`:

- `dashboard.html`: web dashboard da execução completa (fechado + aberto). É o arquivo da entrega;
- `closed-model/` e `open-model/`: execuções separadas de cada modelo, usadas no bônus;
- em cada uma tem também o `summary.json`, o `slo-report.md` (tabela por endpoint, gerada no
  `handleSummary`) e o log do terminal.

## Bônus

Encontrei 4 endpoints fora do SLO. Números da execução com o modelo aberto
(`reports/open-model/slo-report.md`):

| Endpoint | Média | p(95) | Erros |
|---|---:|---:|---:|
| GET /search/products | 1054 ms | 2005 ms | 0% |
| GET /products | 509 ms | 802 ms | 0% |
| POST /orders | 52 ms | 53 ms | 89,8% |
| GET /orders | 52 ms | 54 ms | 23,5% |

Os dois primeiros passam do limite de latência e os dois últimos passam do limite de erros (a API
responde 503). Os outros 14 endpoints ficaram dentro do SLO.

As evidências (requests, código, métricas, prints do dashboard e reprodução com curl) estão em
[docs/EVIDENCIAS-BONUS.md](docs/EVIDENCIAS-BONUS.md).
