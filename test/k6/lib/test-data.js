import { SharedArray } from 'k6/data';

// Massa de dados lida com SharedArray (carrega uma vez e compartilha entre os VUs)

// clientes que já existem na API (cliente1 a cliente99)
export const customers = new SharedArray('customers', () => JSON.parse(open('../data/customers.json')));

// termos de busca e faixa de preço
export const searches = new SharedArray('searches', () => JSON.parse(open('../data/searches.json')));

// categorias pro filtro de /products
export const categories = new SharedArray('categories', () => JSON.parse(open('../data/categories.json')));

export const randomItem = (list) => list[Math.floor(Math.random() * list.length)];
