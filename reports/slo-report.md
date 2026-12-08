# Relatório de SLO por endpoint

SLO: duração média <= 400 ms | taxa de erros <= 1%

| Endpoint | Requests | Média (ms) | p(95) (ms) | Erros (%) | Latência | Erros |
|---|---:|---:|---:|---:|:---:|:---:|
| POST /auth/register | 63 | 26.75 | 29.86 | 0.00 | OK | OK |
| POST /auth/login | 475 | 6.03 | 21.32 | 0.00 | OK | OK |
| GET /auth/me | 411 | 1.02 | 1.76 | 0.00 | OK | OK |
| GET /users/me | 411 | 0.64 | 0.80 | 0.00 | OK | OK |
| GET /categories | 668 | 0.41 | 0.70 | 0.00 | OK | OK |
| GET /products | 668 | 431.29 | 802.30 | 0.00 | VIOLADO | OK |
| GET /products/:id | 668 | 0.71 | 1.23 | 0.00 | OK | OK |
| GET /products/:id/stock | 845 | 0.57 | 1.30 | 0.00 | OK | OK |
| POST /products | 177 | 0.75 | 1.23 | 0.00 | OK | OK |
| PATCH /products/:id | 177 | 1.25 | 1.67 | 0.00 | OK | OK |
| GET /search/products | 1107 | 885.92 | 2005.66 | 0.00 | VIOLADO | OK |
| GET /cart | 439 | 0.54 | 0.73 | 0.00 | OK | OK |
| POST /cart/items | 439 | 1.07 | 1.85 | 0.00 | OK | OK |
| DELETE /cart | 383 | 0.54 | 0.94 | 0.00 | OK | OK |
| POST /orders | 439 | 52.20 | 53.70 | 87.24 | OK | VIOLADO |
| GET /orders | 411 | 52.29 | 54.65 | 17.27 | OK | VIOLADO |
| GET /orders/:id | 56 | 0.90 | 1.65 | 0.00 | OK | OK |
| PATCH /orders/:id/status | 56 | 0.59 | 0.88 | 0.00 | OK | OK |

**Endpoints fora do SLO:** GET /products, GET /search/products, POST /orders, GET /orders
