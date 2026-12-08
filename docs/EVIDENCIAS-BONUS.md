# Bônus: endpoints fora do SLO

API testada: ecommerce_performance_lab_api, rodando local em http://localhost:3000
Ferramenta: k6 v2.4.0, script `test/k6/main.test.js`
Data: 08/12/2026

SLO do desafio, valendo pra todos os endpoints:

- duração média das requests de até 400ms;
- até 1% de erros da aplicação.

## Resumo

Encontrei 4 endpoints que não atendem o SLO:

| Endpoint | Problema | Carga baixa (fechado, ~13 req/s) | Carga alta (aberto, ~52 req/s) |
|---|---|---|---|
| GET /search/products | latência | média 54,94 ms | média 1054 ms, p(95) 2005 ms |
| GET /products | latência | média 51,93 ms | média 509,68 ms, p(95) 802 ms |
| POST /orders | erros 503 | 79,61% de erro | 89,84% de erro |
| GET /orders | erros 503 | 0% de erro | 23,53% de erro |

Os outros 14 endpoints testados ficaram abaixo de 30ms de média e sem erro nas duas execuções.
Isso mostra que o problema é desses endpoints e não da máquina ou do k6.

Os erros contados aqui são erros da própria API: HTTP 503 com o corpo
`{"error":"Falha temporária ao processar a solicitação"}`. Não são erros de request mal montada
pelo teste. No mesmo fluxo, com os mesmos dados e o mesmo token, as outras requests retornam 2xx,
e a mesma chamada de `POST /orders` retorna 201 quando a API está sem carga (ver a parte de
reprodução com curl no final).

## Como foi executado

Rodei o mesmo script duas vezes, mudando só o modelo de carga:

```bash
# carga baixa: modelo fechado, 0 -> 10 VUs (30s), 10 VUs (1m), 10 -> 0 (30s)
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/closed-model/dashboard.html \
  k6 run -e TEST_TYPE=closed -e REPORT_DIR=reports/closed-model test/k6/main.test.js

# carga alta: modelo aberto, 1 -> 15 iterações/s (30s), 15 it/s (1m), 15 -> 0 (30s)
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/open-model/dashboard.html \
  k6 run -e TEST_TYPE=open -e REPORT_DIR=reports/open-model test/k6/main.test.js
```

| | Fechado | Aberto |
|---|---:|---:|
| Requests | 1620 | 6309 |
| Throughput médio | 13,3 req/s | 51,9 req/s (pico perto de 70) |
| VUs máximos | 10 | 64 |
| Duração média geral | 18,8 ms | 194,1 ms |
| Respostas 5xx (app_server_errors_total) | 82 | 407 |

Os relatórios completos de cada execução (dashboard, summary.json, slo-report.md e log) estão em
`reports/closed-model/` e `reports/open-model/`.

Pra conseguir separar as métricas por endpoint, toda request leva a tag `endpoint`
(`test/k6/lib/http-client.js`):

```js
const res = http.request(
  method,
  `${ENV.BASE_URL}${path}${qs}`,
  body === undefined ? null : JSON.stringify(body),
  { headers, tags: { endpoint, name: endpoint } },
);

// conta os erros 5xx por endpoint
if (res.status >= 500) appServerErrors.add(1, { endpoint, status: String(res.status) });
```

E em `test/k6/config/options.js` cada endpoint ganha seus thresholds com o SLO:

```js
LOAD_ENDPOINTS.forEach((endpoint) => {
  thresholds[`http_req_duration{endpoint:${endpoint}}`] = [avg];    // avg<400
  thresholds[`http_req_failed{endpoint:${endpoint}}`] = [errors];   // rate<0.01
});
```

Assim o próprio k6 marca com ✗ os endpoints que estouram o SLO, e o `handleSummary` gera a
tabela `slo-report.md`.

## 1. GET /search/products (latência)

Request feita pelo teste (`requests/catalog.requests.js`), com termo e preço do `data/searches.json`:

```http
GET /search/products?q=Notebook&minPrice=100&maxPrice=3000&limit=20
Accept: application/json
```

```js
export function searchProducts(query) {
  const res = request('GET', '/search/products', { endpoint: ENDPOINTS.SEARCH, query });
  check(res, {
    'search: 200': (r) => r.status === 200,
    'search: retorna itens': (r) => Array.isArray(json(r, 'items')),
  });
  return res;
}
```

Saída do k6 no modelo aberto:

```
✗ http_req_duration
  ✗ { endpoint:GET /search/products }.......: avg=1.05s  min=51.01ms  med=2s  max=2.02s  p(90)=2s  p(95)=2s
```

| Carga | Requests | Média | Mediana | p(95) | Erros |
|---|---:|---:|---:|---:|---:|
| baixa | 234 | 54,94 ms | - | 56,46 ms | 0% |
| alta | 874 | 1054,04 ms | 2000 ms | 2005,83 ms | 0% |

Com pouca carga a busca responde em ~50ms. Quando a API passa de mais ou menos 60 req/s ela pula
direto pra ~2s, sem valores no meio. A mediana de 2s mostra que mais da metade das buscas do
modelo aberto demorou 2 segundos. A média ficou 2,6x acima do SLO.

## 2. GET /products (latência)

Request (categoria do `data/categories.json`):

```http
GET /products?category=Computers&page=2&limit=10
Accept: application/json
```

Saída do k6 no modelo aberto:

```
✗ http_req_duration
  ✗ { endpoint:GET /products }..............: avg=509.67ms  min=50.37ms  med=800.14ms  max=2.5s  p(90)=802.09ms  p(95)=802.58ms
```

| Carga | Requests | Média | Mediana | p(95) | Máx | Erros |
|---|---:|---:|---:|---:|---:|---:|
| baixa | 131 | 51,93 ms | - | 52,59 ms | - | 0% |
| alta | 510 | 509,68 ms | 800,14 ms | 802,58 ms | 2,5 s | 0% |

Aqui a latência vai subindo junto com a carga: ~50ms com pouca carga, mediana de ~800ms no
modelo aberto e picos de 2,5s. A média (510ms) ficou abaixo da mediana porque as requests do
começo e do fim do teste, com menos carga, ainda foram rápidas. É a listagem do catálogo, que
num eCommerce costuma ser uma das páginas mais acessadas.

## 3. POST /orders (erros)

Esse foi o pior. A request é feita depois de cadastrar um usuário, fazer login e colocar um item
no carrinho (`flows/purchase.flow.js`):

```http
POST /orders
Authorization: Bearer <token do POST /auth/login>
Content-Type: application/json
```

Resposta de erro:

```http
HTTP/1.1 503 Service Unavailable
{"error":"Falha temporária ao processar a solicitação"}
```

Saída do k6 no modelo aberto:

```
✗ http_req_failed
  ✗ { endpoint:POST /orders }...............: 89.83%  ✓ 327  ✗ 37
✗ order_success_rate........................: 10.16%  ✓ 37   ✗ 327
✗ order create: 201
   ↳  10% — ✓ 37 / ✗ 327
```

| Carga | Requests | Erros 503 | Taxa de erro | Pedidos criados |
|---|---:|---:|---:|---:|
| baixa | 103 | 82 | 79,61% | 21 |
| alta | 364 | 327 | 89,84% | 37 |

Mesmo com só 10 VUs (~13 req/s na API) quase 80% dos pedidos falharam, e com mais carga chegou
a ~90%. Não é erro do teste: no mesmo fluxo o `POST /cart/items` e o `GET /cart` funcionam com o
mesmo token (0% de erro), o check `cart: possui itens` passou em 100% das vezes e, quando o
pedido é criado, o `GET /orders/:id` e o `PATCH /orders/:id/status` funcionam normalmente.

Na prática só 10% das compras foram finalizadas (métrica `order_success_rate`), e é justamente o
checkout.

## 4. GET /orders (erros)

Request (cliente do `data/customers.json`, com filtro de status opcional):

```http
GET /orders?status=PENDING
Authorization: Bearer <token do POST /auth/login>
```

Saída do k6 no modelo aberto:

```
✗ http_req_failed
  ✗ { endpoint:GET /orders }................: 23.52%  ✓ 80  ✗ 260
✗ orders: 200
   ↳  76% — ✓ 260 / ✗ 80
```

| Carga | Requests | Erros 503 | Taxa de erro |
|---|---:|---:|---:|
| baixa | 76 | 0 | 0% |
| alta | 340 | 80 | 23,53% |

Com carga baixa não deu nenhum erro. Com carga alta quase 1 em cada 4 consultas voltou 503. O
`GET /auth/me` e o `GET /users/me`, chamados no mesmo fluxo e com o mesmo token, tiveram 0% de
erro, então o token e a request estão certos.

## Prints do dashboard

Modelo aberto (carga alta):

![Dashboard do modelo aberto](img/dashboard-open-overview.png)

No gráfico "HTTP Performance overview", quando o request rate passa de ~60 req/s (por volta de
10:41:10) o p(95) da duração vai de ~50ms pra 2s e fica assim o platô inteiro, só voltando no
rampdown (10:42:15). A taxa de falha fica entre 4% e 8% o tempo todo. A média geral continua
baixa porque os outros endpoints seguem rápidos, por isso precisei olhar por endpoint.

Modelo fechado (carga baixa):

![Dashboard do modelo fechado](img/dashboard-closed-overview.png)

Com 10 VUs a duração fica em torno de 50ms. As falhas que aparecem são quase todas do
`POST /orders` (82 respostas 503).

Os dashboards completos estão em `reports/open-model/dashboard.html` e
`reports/closed-model/dashboard.html`.

## Reprodução com curl

Sem carga, o pedido é criado normalmente:

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"cliente50@ecommerce.local","password":"123456"}' | jq -r .token)

curl -s -X POST http://localhost:3000/cart/items -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"productId":10,"quantity":1}'

curl -s -w '\nHTTP %{http_code} em %{time_total}s\n' -X POST http://localhost:3000/orders \
  -H "Authorization: Bearer $TOKEN"
```

```
{"id":122,"userId":51,"items":[{"productId":10,"name":"Running Shoes 1","quantity":1,"unitPrice":386.77}],"total":386.77,"status":"PENDING","createdAt":"2026-12-08T14:42:57.791Z"}
HTTP 201 em 0.051678s
```

Mandando 30 requests em paralelo, 23 voltaram 503:

```bash
for i in $(seq 1 30); do
  curl -s -o /dev/null -w '%{http_code}\n' -X POST http://localhost:3000/orders -H "Authorization: Bearer $TOKEN" &
done; wait
```

```
400 x7   carrinho vazio (esperado, o primeiro pedido já tinha esvaziado o carrinho)
503 x23  {"error":"Falha temporária ao processar a solicitação"}
```

As 7 primeiras ainda chegaram na validação do carrinho (400, regra de negócio). Depois que a API
passou de 10 req/s, o endpoint começou a responder 503 antes de validar qualquer coisa.

## Conclusão

| Endpoint | SLO violado | Medido | Esperado | Comportamento |
|---|---|---:|---:|---|
| GET /search/products | latência | 1054 ms (p95 2005 ms) | até 400 ms | piora de uma vez acima de ~60 req/s |
| GET /products | latência | 509,68 ms (p95 802 ms, máx 2,5 s) | até 400 ms | piora aos poucos com a carga |
| POST /orders | erros | 89,84% (79,61% com 10 VUs) | até 1% | 503 a partir de ~10 req/s |
| GET /orders | erros | 23,53% | até 1% | erros aumentam com a carga |

Depois de achar os endpoints pelo teste, fui olhar o código da API pra confirmar. Esses quatro
são exatamente os que chamam a função `applyProfile()` (`src/utils/performance.js`), que coloca
atraso ou erro 503 de acordo com as requisições por segundo:

| Endpoint | Perfil em src/app.js | Regra (req/s) |
|---|---|---|
| GET /products | gradual-latency | até 30: 50ms, até 60: 200ms, até 100: 800ms, acima: 2500ms |
| GET /search/products | abrupt-latency | até 60: 50ms, acima: 2000ms |
| POST /orders | abrupt-errors | até 10: 0%, acima: 90% de 503 |
| GET /orders | gradual-errors | até 30: 0%, até 60: 15%, até 100: 30%, acima: 80% de 503 |

Os números do k6 batem com essas regras (busca em ~2s, listagem em ~800ms com pico de 2,5s, ~90%
de falha no pedido e 15 a 30% na consulta de pedidos). O mais crítico é o `POST /orders`, porque
impede a maioria das compras mesmo com pouco tráfego.
