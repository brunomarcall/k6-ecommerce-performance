// Gera dados únicos (email, nome de produto e de categoria não podem repetir na API).
// O sufixo junta timestamp + VU + iteração + caracteres aleatórios.

const FIRST_NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Felipe', 'Gabriela', 'Hugo', 'Isabela', 'João'];
const LAST_NAMES = ['Silva', 'Souza', 'Oliveira', 'Santos', 'Pereira', 'Lima', 'Costa', 'Ribeiro', 'Almeida', 'Gomes'];
const ADJECTIVES = ['Ultra', 'Pro', 'Max', 'Lite', 'Plus', 'Prime', 'Turbo', 'Smart'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const randomChars = (size) =>
  Array.from({ length: size }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');

export function uniqueSuffix() {
  // no setup() __VU e __ITER não existem
  const vu = typeof __VU !== 'undefined' ? __VU : 0;
  const iter = typeof __ITER !== 'undefined' ? __ITER : 0;
  return `${Date.now().toString(36)}${vu}x${iter}${randomChars(6)}`;
}

export function buildUser() {
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  const suffix = uniqueSuffix();
  return {
    name: `${first} ${last}`,
    email: `${first}.${last}.${suffix}@k6test.local`.toLowerCase(),
    password: `Pwd@${randomChars(8)}`,
  };
}

export function buildProduct(categoryId) {
  return {
    name: `Produto ${pick(ADJECTIVES)} ${uniqueSuffix()}`,
    description: 'Produto cadastrado pelo teste de performance k6',
    categoryId,
    price: Number((10 + Math.random() * 990).toFixed(2)),
    stock: 50 + Math.floor(Math.random() * 450),
  };
}

export function buildCategoryName() {
  return `Categoria k6 ${uniqueSuffix()}`;
}
