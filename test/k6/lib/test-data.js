import { SharedArray } from 'k6/data';

// DATA DRIVEN TEST com SHARED ARRAY
// Os arquivos JSON são lidos uma única vez (no init) e compartilhados entre todos
// os VUs em memória, em vez de cada VU carregar sua própria cópia.
// Caminhos relativos a este arquivo.

// Clientes já existentes na API (cliente1..cliente99@ecommerce.local) -> fluxo de conta
export const customers = new SharedArray('customers', () => JSON.parse(open('../data/customers.json')));

// Termos de busca e faixas de preço -> GET /search/products
export const searches = new SharedArray('searches', () => JSON.parse(open('../data/searches.json')));

// Categorias usadas para filtrar a listagem -> GET /products?category=
export const categories = new SharedArray('categories', () => JSON.parse(open('../data/categories.json')));

export const randomItem = (list) => list[Math.floor(Math.random() * list.length)];
