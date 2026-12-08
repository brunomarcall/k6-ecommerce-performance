# Relatório de SLO por endpoint

SLO: duração média <= 400 ms | taxa de erros <= 1%

| Endpoint | Requests | Média (ms) | p(95) (ms) | Erros (%) | Latência | Erros |
|---|---:|---:|---:|---:|:---:|:---:|
| POST /auth/register | 10 | 27.35 | 28.50 | 0.00 | OK | OK |
| POST /auth/login | 87 | 5.72 | 21.94 | 0.00 | OK | OK |
| GET /auth/me | 76 | 0.86 | 1.38 | 0.00 | OK | OK |
| GET /users/me | 76 | 0.54 | 0.65 | 0.00 | OK | OK |
| GET /categories | 131 | 0.34 | 0.47 | 0.00 | OK | OK |
| GET /products | 131 | 51.93 | 52.59 | 0.00 | OK | OK |
| GET /products/:id | 131 | 0.64 | 1.04 | 0.00 | OK | OK |
| GET /products/:id/stock | 165 | 0.62 | 1.70 | 0.00 | OK | OK |
| POST /products | 34 | 0.80 | 1.27 | 0.00 | OK | OK |
| PATCH /products/:id | 34 | 1.36 | 1.75 | 0.00 | OK | OK |
| GET /search/products | 234 | 54.94 | 56.46 | 0.00 | OK | OK |
| GET /cart | 103 | 0.58 | 0.66 | 0.00 | OK | OK |
| POST /cart/items | 103 | 1.06 | 1.69 | 0.00 | OK | OK |
| DELETE /cart | 82 | 0.57 | 0.79 | 0.00 | OK | OK |
| POST /orders | 103 | 52.15 | 53.13 | 79.61 | OK | VIOLADO |
| GET /orders | 76 | 51.96 | 52.83 | 0.00 | OK | OK |
| GET /orders/:id | 21 | 0.71 | 0.93 | 0.00 | OK | OK |
| PATCH /orders/:id/status | 21 | 0.68 | 0.85 | 0.00 | OK | OK |

**Endpoints fora do SLO:** POST /orders
