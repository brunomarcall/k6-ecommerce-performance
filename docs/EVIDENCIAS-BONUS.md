# Evidências — endpoints da API de eCommerce fora do SLO

**Sistema testado:** [ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api) rodando localmente (`http://localhost:3000`)
**Ferramenta:** k6 v2.4.0 — script [`test/k6/main.test.js`](../test/k6/main.test.js)
**Data da execução:** 08/12/2026

**SLO esperado para todos os endpoints:**

- duração média das requests ≤ **400 ms**;
- taxa de erros da aplicação ≤ **1%**.

---

## 1. Resumo do que foi encontrado

Foram identificados **4 endpoints** que violam o SLO quando a API recebe carga:

| # | Endpoint | Problema | Carga baixa (modelo fechado, ~13 req/s) | Carga alta (modelo aberto, ~52 req/s) |
|---|---|---|---|---|
| 1 | `GET /search/products` | **Latência** | média **54,94 ms** ✅ | média **1.054 ms**, p(95) **2.005 ms** ❌ |
| 2 | `GET /products` | **Latência** | média **51,93 ms** ✅ | média **509,68 ms**, p(95) **802 ms** ❌ |
| 3 | `POST /orders` | **Erros (HTTP 503)** | **79,61%** de erros ❌ | **89,84%** de erros ❌ |
| 4 | `GET /orders` | **Erros (HTTP 503)** | **0%** de erros ✅ | **23,53%** de erros ❌ |

Todos os outros 14 endpoints testados ficaram dentro do SLO nas duas cargas (média abaixo de
30 ms e 0% de erros), o que mostra que o problema é específico desses endpoints e não do
ambiente ou do gerador de carga.

Os erros contabilizados são **erros da própria aplicação** (HTTP `503 Service Unavailable` com o
corpo `{"error":"Falha temporária ao processar a solicitação"}`) e não erros causados por
requisições inválidas do teste: todas as outras requests do mesmo fluxo, com os mesmos dados e o
mesmo token, retornam 2xx, e a mesma request para `POST /orders` retorna `201` quando a API está
sem carga (ver [seção 5](#5-reprodução-manual-com-curl)).

---

## 2. Como o teste foi executado

O mesmo script foi executado duas vezes, mudando apenas o modelo de carga (variável `TEST_TYPE`):

```bash
# Carga baixa — modelo fechado: 0 → 10 VUs (30s), 10 VUs (1m), 10 → 0 (30s)
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/closed-model/dashboard.html \
  k6 run -e TEST_TYPE=closed -e REPORT_DIR=reports/closed-model test/k6/main.test.js

# Carga alta — modelo aberto: 1 → 15 iterações/s (30s), 15 it/s (1m), 15 → 0 (30s)
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/open-model/dashboard.html \
  k6 run -e TEST_TYPE=open -e REPORT_DIR=reports/open-model test/k6/main.test.js
```

| | Modelo fechado | Modelo aberto |
|---|---:|---:|
| Requests totais | 1.620 | 6.309 |
| Throughput médio | 13,3 req/s | 51,9 req/s (pico ≈ 70 req/s) |
| VUs máximos | 10 | 64 |
| Duração média global | 18,8 ms | 194,1 ms |
| Erros 5xx (`app_server_errors_total`) | 82 | 407 |

Relatórios completos de cada execução (dashboard HTML, `summary.json`, `slo-report.md` e log do
terminal):

- [`reports/closed-model/`](../reports/closed-model/)
- [`reports/open-model/`](../reports/open-model/)

### Como o problema foi isolado por endpoint

Toda request recebe a tag `endpoint` (ex.: `GET /products/:id`) em
[`test/k6/lib/http-client.js`](../test/k6/lib/http-client.js):

```js
const res = http.request(
  method,
  `${ENV.BASE_URL}${path}${qs}`,
  body === undefined ? null : JSON.stringify(body),
  { headers, tags: { endpoint, name: endpoint } },
);

// Erros da aplicação (5xx) são contabilizados em uma métrica customizada por endpoint.
if (res.status >= 500) appServerErrors.add(1, { endpoint, status: String(res.status) });
```

E em [`test/k6/config/options.js`](../test/k6/config/options.js) é criado um threshold do SLO
para cada endpoint:

```js
LOAD_ENDPOINTS.forEach((endpoint) => {
  thresholds[`http_req_duration{endpoint:${endpoint}}`] = [`avg<${ENV.SLO_AVG_MS}`]; // avg<400
  thresholds[`http_req_failed{endpoint:${endpoint}}`] = [`rate<${ENV.SLO_ERROR_RATE}`]; // rate<0.01
});
```

Assim o próprio k6 marca com ✗ cada endpoint que viola o SLO, e o `handleSummary`
([`test/k6/lib/summary.js`](../test/k6/lib/summary.js)) gera a tabela `slo-report.md`.

---

## 3. Evidências por endpoint

### 3.1 `GET /search/products` — latência média de 1.054 ms (SLO: 400 ms)

**Request realizada** ([`requests/catalog.requests.js`](../test/k6/requests/catalog.requests.js)),
com termo e faixa de preço vindos de `data/searches.json`:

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

**Métricas (saída do k6, modelo aberto):**

```
✗ http_req_duration
  ✗ { endpoint:GET /search/products }.......: avg=1.05s  min=51.01ms  med=2s  max=2.02s  p(90)=2s  p(95)=2s
```

| Carga | Requests | Média | Mediana | p(95) | Erros |
|---|---:|---:|---:|---:|---:|
| Baixa (fechado) | 234 | 54,94 ms | — | 56,46 ms | 0% |
| Alta (aberto) | 874 | **1.054,04 ms** | **2.000 ms** | **2.005,83 ms** | 0% |

**Análise:** a latência é estável em ~50 ms com pouca carga e **salta abruptamente para ~2 s**
quando a API passa de ~60 req/s — a mediana de 2 s mostra que mais da metade das buscas do
modelo aberto levou 2 segundos. É uma **degradação abrupta**: não há valores intermediários
entre ~50 ms e ~2 s. O endpoint fica 2,6× acima do SLO (média) e 5× acima no p(95).

### 3.2 `GET /products` — latência média de 509,68 ms (SLO: 400 ms)

**Request realizada** (categoria vinda de `data/categories.json`):

```http
GET /products?category=Computers&page=2&limit=10
Accept: application/json
```

**Métricas (saída do k6, modelo aberto):**

```
✗ http_req_duration
  ✗ { endpoint:GET /products }..............: avg=509.67ms  min=50.37ms  med=800.14ms  max=2.5s  p(90)=802.09ms  p(95)=802.58ms
```

| Carga | Requests | Média | Mediana | p(95) | Máx. | Erros |
|---|---:|---:|---:|---:|---:|---:|
| Baixa (fechado) | 131 | 51,93 ms | — | 52,59 ms | — | 0% |
| Alta (aberto) | 510 | **509,68 ms** | **800,14 ms** | **802,58 ms** | **2,5 s** | 0% |

**Análise:** a latência aumenta conforme o throughput sobe: ~50 ms com carga baixa, mediana de
~800 ms no modelo aberto e picos de 2,5 s nos momentos de maior tráfego. Diferente da busca, a
média (510 ms) fica abaixo da mediana (800 ms) porque parte das requests do rampup/rampdown ainda
foi rápida — a degradação acompanha a carga. O endpoint de listagem do catálogo (o mais acessado
de um eCommerce) ultrapassa o SLO de 400 ms.

### 3.3 `POST /orders` — 89,84% de erros (SLO: 1%)

**Request realizada** (depois de cadastrar um usuário único, fazer login e adicionar um item ao
carrinho — ver [`flows/purchase.flow.js`](../test/k6/flows/purchase.flow.js)):

```http
POST /orders
Authorization: Bearer <token obtido em POST /auth/login>
Content-Type: application/json
```

**Resposta de erro recebida:**

```http
HTTP/1.1 503 Service Unavailable
{"error":"Falha temporária ao processar a solicitação"}
```

**Métricas (saída do k6, modelo aberto):**

```
✗ http_req_failed
  ✗ { endpoint:POST /orders }...............: 89.83%  ✓ 327  ✗ 37
✗ order_success_rate........................: 10.16%  ✓ 37   ✗ 327
✗ order create: 201
   ↳  10% — ✓ 37 / ✗ 327
```

| Carga | Requests | Erros 503 | Taxa de erros | Pedidos criados |
|---|---:|---:|---:|---:|
| Baixa (fechado) | 103 | 82 | **79,61%** | 21 |
| Alta (aberto) | 364 | 327 | **89,84%** | 37 |

**Análise:** é o problema mais grave encontrado. Mesmo com apenas 10 usuários (≈13 req/s na API)
quase 80% das tentativas de finalizar a compra falham, e com mais carga a falha chega a ~90%.
O erro **não é causado pelo teste**: no mesmo fluxo, `POST /cart/items` e `GET /cart` retornam
sucesso (0% de erros) com o mesmo token, o carrinho contém o item (check
`cart: possui itens` 100% aprovado) e, quando o pedido é criado, `GET /orders/:id` e
`PATCH /orders/:id/status` funcionam normalmente. O endpoint falha **abruptamente** assim que o
tráfego da API passa de ~10 req/s.

**Impacto de negócio:** o checkout é a etapa que gera receita; a métrica customizada
`order_success_rate` mostra que só **10%** das compras foram concluídas.

### 3.4 `GET /orders` — 23,53% de erros (SLO: 1%)

**Request realizada** (cliente de `data/customers.json`, status opcional):

```http
GET /orders?status=PENDING
Authorization: Bearer <token obtido em POST /auth/login>
```

**Métricas (saída do k6, modelo aberto):**

```
✗ http_req_failed
  ✗ { endpoint:GET /orders }................: 23.52%  ✓ 80  ✗ 260
✗ orders: 200
   ↳  76% — ✓ 260 / ✗ 80
```

| Carga | Requests | Erros 503 | Taxa de erros |
|---|---:|---:|---:|
| Baixa (fechado) | 76 | 0 | **0%** ✅ |
| Alta (aberto) | 340 | 80 | **23,53%** ❌ |

**Análise:** com carga baixa o endpoint não apresentou nenhum erro; com carga alta, quase 1 em
cada 4 consultas de pedidos retornou `503`. Os demais endpoints autenticados chamados no mesmo
fluxo, com o mesmo token (`GET /auth/me`, `GET /users/me`), tiveram 0% de erros, então o token e
a request estão corretos. O aumento de erros é **gradual** e acompanha o throughput.

---

## 4. Prints do web dashboard

### Carga alta (modelo aberto)

![Dashboard do modelo aberto](img/dashboard-open-overview.png)

No gráfico **HTTP Performance overview**, quando o *Request Rate* sobe acima de ~60 req/s
(10:41:10), o *Request Duration p(95)* salta de ~50 ms para **2 s** e fica nesse patamar
durante todo o platô, voltando ao normal apenas no rampdown (10:42:15). O *Request Failed* fica
entre 4% e 8% durante o teste inteiro (SLO: 1%). Em **HTTP Request Duration** o p(90) oscila
entre 800 ms e 2 s, enquanto a média global fica baixa porque os outros 14 endpoints continuam
rápidos — por isso a análise por endpoint é necessária.

### Carga baixa (modelo fechado)

![Dashboard do modelo fechado](img/dashboard-closed-overview.png)

Com 10 VUs as durações ficam em torno de 50 ms (dentro do SLO); as falhas que aparecem são
quase todas do `POST /orders` (82 respostas 503).

Os dashboards interativos completos estão em
[`reports/open-model/dashboard.html`](../reports/open-model/dashboard.html) e
[`reports/closed-model/dashboard.html`](../reports/closed-model/dashboard.html).

---

## 5. Reprodução manual com curl

Com a API parada (sem carga), a criação do pedido funciona:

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

Disparando 30 requests em paralelo (mais de 10 req/s), **23 de 30** retornaram `503`:

```bash
for i in $(seq 1 30); do
  curl -s -o /dev/null -w '%{http_code}\n' -X POST http://localhost:3000/orders -H "Authorization: Bearer $TOKEN" &
done; wait
```

```
400 ×7   (carrinho vazio — esperado, o primeiro pedido já consumiu o carrinho)
503 ×23  {"error":"Falha temporária ao processar a solicitação"}
```

Note que as 7 primeiras chegaram a validar o carrinho (regra de negócio, `400`), mas a partir
do momento em que a API passou de 10 req/s **o endpoint passou a recusar a request com 503
antes de qualquer validação** — mesmo para uma request que, sem carga, seria processada.

---

## 6. Conclusão

| Endpoint | SLO violado | Valor medido | Esperado | Comportamento |
|---|---|---:|---:|---|
| `GET /search/products` | Latência | 1.054 ms (p95 2.005 ms) | ≤ 400 ms | Degradação **abrupta** acima de ~60 req/s |
| `GET /products` | Latência | 509,68 ms (p95 802 ms, máx 2,5 s) | ≤ 400 ms | Degradação **gradual** com o throughput |
| `POST /orders` | Erros | 89,84% (79,61% com só 10 VUs) | ≤ 1% | Falha **abrupta** (503) acima de ~10 req/s |
| `GET /orders` | Erros | 23,53% | ≤ 1% | Falha **gradual** (503) com o throughput |

### Confirmação no código da API

Depois de localizar os endpoints pelo teste de carga, o código-fonte da API confirma o
comportamento observado: exatamente esses quatro endpoints chamam `applyProfile()`
(`src/utils/performance.js`), que aplica atraso ou erro `503` de acordo com as requisições por
segundo recebidas pela API:

| Endpoint | Perfil em `src/app.js` | Regra (req/s na API) |
|---|---|---|
| `GET /products` | `gradual-latency` | ≤30: 50 ms · ≤60: 200 ms · ≤100: 800 ms · >100: 2.500 ms |
| `GET /search/products` | `abrupt-latency` | ≤60: 50 ms · >60: 2.000 ms |
| `POST /orders` | `abrupt-errors` | ≤10: 0% · >10: 90% de 503 |
| `GET /orders` | `gradual-errors` | ≤30: 0% · ≤60: 15% · ≤100: 30% · >100: 80% de 503 |

Os valores medidos pelo k6 batem com essas regras (busca em ~2 s, listagem em ~800 ms com pico
de 2,5 s, ~90% de falhas no pedido e ~15–30% na consulta de pedidos), o que comprova que os
problemas foram corretamente identificados pelo teste. O `POST /orders` é o mais crítico para o
negócio, pois impede a conclusão de ~90% das compras já com tráfego baixo.
