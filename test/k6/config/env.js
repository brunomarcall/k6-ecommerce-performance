// Centraliza a leitura das VARIÁVEIS DE AMBIENTE (__ENV).
// Todas possuem um valor padrão, então o teste roda sem nenhuma configuração extra.
// Exemplo: k6 run -e BASE_URL=http://localhost:3000 -e VUS=20 test/k6/main.test.js

const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const ENV = {
  // API alvo
  BASE_URL: (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/$/, ''),

  // Credenciais do usuário administrador (usadas na função setup)
  ADMIN_EMAIL: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  ADMIN_PASSWORD: __ENV.ADMIN_PASSWORD || '123456',

  // Qual modelo de carga executar: closed | open | all
  TEST_TYPE: (__ENV.TEST_TYPE || 'all').toLowerCase(),

  // Modelo FECHADO (quantidade de usuários virtuais)
  VUS: num(__ENV.VUS, 10),

  // Modelo ABERTO (throughput: iterações iniciadas por segundo)
  RATE: num(__ENV.RATE, 15),
  PRE_ALLOCATED_VUS: num(__ENV.PRE_ALLOCATED_VUS, 50),
  MAX_VUS: num(__ENV.MAX_VUS, 300),

  // Duração das fases (rampup / platô / rampdown) usadas nos stages
  RAMP_UP: __ENV.RAMP_UP || '30s',
  PLATEAU: __ENV.PLATEAU || '1m',
  RAMP_DOWN: __ENV.RAMP_DOWN || '30s',

  // Think time (segundos) entre as ações do usuário
  THINK_MIN: num(__ENV.THINK_MIN, 0.5),
  THINK_MAX: num(__ENV.THINK_MAX, 1.5),

  // SLO definido no desafio
  SLO_AVG_MS: num(__ENV.SLO_AVG_MS, 400),
  SLO_ERROR_RATE: num(__ENV.SLO_ERROR_RATE, 0.01),

  // Pasta onde o handleSummary grava os relatórios
  REPORT_DIR: __ENV.REPORT_DIR || 'reports',
};
