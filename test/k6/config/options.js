import { ENV } from './env.js';
import { LOAD_ENDPOINTS } from './endpoints.js';

// Converte '30s', '1m', '1m30s' em segundos (usado para encadear os cenários).
function toSeconds(duration) {
  let total = 0;
  const re = /(\d+(?:\.\d+)?)(ms|s|m|h)/g;
  let match;
  while ((match = re.exec(duration)) !== null) {
    const value = Number(match[1]);
    total += { ms: value / 1000, s: value, m: value * 60, h: value * 3600 }[match[2]];
  }
  return total;
}

// ---------------------------------------------------------------------------
// RAMPUP E RAMPDOWN (stages): sobe a carga, mantém um platô e desce a carga.
// ---------------------------------------------------------------------------
function stages(target) {
  return [
    { duration: ENV.RAMP_UP, target }, // rampup
    { duration: ENV.PLATEAU, target }, // platô (carga sustentada)
    { duration: ENV.RAMP_DOWN, target: 0 }, // rampdown
  ];
}

// MODELO FECHADO: a carga é definida pela QUANTIDADE DE USUÁRIOS VIRTUAIS.
// Um novo ciclo só começa quando o VU termina o anterior, então o throughput
// cai sozinho quando a API fica lenta.
const closedModel = {
  executor: 'ramping-vus',
  exec: 'closedModel',
  startVUs: 0,
  stages: stages(ENV.VUS),
  gracefulRampDown: '10s',
  tags: { load_model: 'closed' },
};

// MODELO ABERTO: a carga é definida por THROUGHPUT (iterações por segundo).
// O k6 inicia novas iterações no ritmo configurado, independentemente de a API
// estar respondendo rápido ou devagar.
const openModel = {
  executor: 'ramping-arrival-rate',
  exec: 'openModel',
  startRate: 1,
  timeUnit: '1s',
  preAllocatedVUs: ENV.PRE_ALLOCATED_VUS,
  maxVUs: ENV.MAX_VUS,
  stages: stages(ENV.RATE),
  tags: { load_model: 'open' },
};

function buildScenarios() {
  if (ENV.TEST_TYPE === 'closed') return { closed_model: closedModel };
  if (ENV.TEST_TYPE === 'open') return { open_model: openModel };

  // 'all': roda o modelo fechado e, em seguida, o modelo aberto.
  const closedDuration =
    toSeconds(ENV.RAMP_UP) + toSeconds(ENV.PLATEAU) + toSeconds(ENV.RAMP_DOWN) + 15;
  return {
    closed_model: closedModel,
    open_model: { ...openModel, startTime: `${closedDuration}s` },
  };
}

// ---------------------------------------------------------------------------
// THRESHOLDS: critérios de aprovação/reprovação do teste.
// ---------------------------------------------------------------------------
function buildThresholds() {
  const avg = `avg<${ENV.SLO_AVG_MS}`;
  const errors = `rate<${ENV.SLO_ERROR_RATE}`;

  const thresholds = {
    // SLO global
    http_req_duration: [avg, 'p(95)<1000'],
    http_req_failed: [errors],
    checks: ['rate>0.95'],

    // Thresholds sobre as MÉTRICAS CUSTOMIZADAS
    purchase_flow_duration: ['p(95)<4000'],
    login_success_rate: ['rate>0.99'],
    order_success_rate: ['rate>0.99'],
    orders_created_total: ['count>0'],
    app_server_errors_total: ['count<1'],
  };

  // SLO por endpoint: duração média <= 400 ms e taxa de erros <= 1%.
  // Além de validar o SLO, isso faz o k6 exibir as métricas de cada endpoint no resumo.
  LOAD_ENDPOINTS.forEach((endpoint) => {
    thresholds[`http_req_duration{endpoint:${endpoint}}`] = [avg];
    thresholds[`http_req_failed{endpoint:${endpoint}}`] = [errors];
    thresholds[`http_reqs{endpoint:${endpoint}}`] = ['count>=0']; // apenas para exibir o volume no resumo
  });

  return thresholds;
}

export const options = {
  scenarios: buildScenarios(),
  thresholds: buildThresholds(),
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
};
