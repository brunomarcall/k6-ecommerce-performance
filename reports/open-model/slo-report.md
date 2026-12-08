# Relatório de SLO por endpoint

SLO: duração média <= 400 ms | taxa de erros <= 1%

| Endpoint | Requests | Média (ms) | p(95) (ms) | Erros (%) | Latência | Erros |
|---|---:|---:|---:|---:|:---:|:---:|
| POST /auth/register | 64 | 27.22 | 30.77 | 0.00 | OK | OK |
| POST /auth/login | 405 | 6.70 | 22.19 | 0.00 | OK | OK |
| GET /auth/me | 340 | 0.63 | 1.18 | 0.00 | OK | OK |
| GET /users/me | 340 | 0.61 | 0.64 | 0.00 | OK | OK |
| GET /categories | 510 | 0.42 | 0.82 | 0.00 | OK | OK |
| GET /products | 510 | 509.68 | 802.58 | 0.00 | VIOLADO | OK |
| GET /products/:id | 510 | 0.70 | 1.84 | 0.00 | OK | OK |
| GET /products/:id/stock | 647 | 0.46 | 1.13 | 0.00 | OK | OK |
| POST /products | 137 | 0.77 | 1.26 | 0.00 | OK | OK |
| PATCH /products/:id | 137 | 1.20 | 1.73 | 0.00 | OK | OK |
| GET /search/products | 874 | 1054.04 | 2005.83 | 0.00 | VIOLADO | OK |
| GET /cart | 364 | 0.57 | 0.62 | 0.00 | OK | OK |
| POST /cart/items | 364 | 1.21 | 2.37 | 0.00 | OK | OK |
| DELETE /cart | 327 | 0.56 | 0.93 | 0.00 | OK | OK |
| POST /orders | 364 | 51.98 | 53.32 | 89.84 | OK | VIOLADO |
| GET /orders | 340 | 51.93 | 53.99 | 23.53 | OK | VIOLADO |
| GET /orders/:id | 37 | 0.54 | 0.78 | 0.00 | OK | OK |
| PATCH /orders/:id/status | 37 | 1.18 | 1.16 | 0.00 | OK | OK |

**Endpoints fora do SLO:** GET /products, GET /search/products, POST /orders, GET /orders
