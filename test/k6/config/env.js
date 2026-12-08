// Variáveis de ambiente. Todas têm valor padrão, então dá pra rodar sem passar nada.
// ex: k6 run -e BASE_URL=http://localhost:3000 -e VUS=20 test/k6/main.test.js

const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const ENV = {
  BASE_URL: (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/$/, ''),

  // admin usado no setup
  ADMIN_EMAIL: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  ADMIN_PASSWORD: __ENV.ADMIN_PASSWORD || '123456',

  // closed | open | all
  TEST_TYPE: (__ENV.TEST_TYPE || 'all').toLowerCase(),

  // modelo fechado
  VUS: num(__ENV.VUS, 10),

  // modelo aberto (iterações por segundo)
  RATE: num(__ENV.RATE, 15),
  PRE_ALLOCATED_VUS: num(__ENV.PRE_ALLOCATED_VUS, 50),
  MAX_VUS: num(__ENV.MAX_VUS, 300),

  // duração dos stages
  RAMP_UP: __ENV.RAMP_UP || '30s',
  PLATEAU: __ENV.PLATEAU || '1m',
  RAMP_DOWN: __ENV.RAMP_DOWN || '30s',

  // think time em segundos
  THINK_MIN: num(__ENV.THINK_MIN, 0.5),
  THINK_MAX: num(__ENV.THINK_MAX, 1.5),

  // SLO do desafio
  SLO_AVG_MS: num(__ENV.SLO_AVG_MS, 400),
  SLO_ERROR_RATE: num(__ENV.SLO_ERROR_RATE, 0.01),

  REPORT_DIR: __ENV.REPORT_DIR || 'reports',
};
