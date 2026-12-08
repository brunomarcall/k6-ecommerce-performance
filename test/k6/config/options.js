import { ENV } from './env.js';
import { LOAD_ENDPOINTS } from './endpoints.js';

// '1m30s' -> 90 (pra calcular o startTime do cenário aberto)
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

// rampup, platô e rampdown
function stages(target) {
  return [
    { duration: ENV.RAMP_UP, target },
    { duration: ENV.PLATEAU, target },
    { duration: ENV.RAMP_DOWN, target: 0 },
  ];
}

// Modelo fechado: carga por quantidade de VUs
const closedModel = {
  executor: 'ramping-vus',
  exec: 'closedModel',
  startVUs: 0,
  stages: stages(ENV.VUS),
  gracefulRampDown: '10s',
  tags: { load_model: 'closed' },
};

// Modelo aberto: carga por throughput (iterações/s), não espera a API responder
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

  // all: roda o fechado e depois o aberto
  const closedDuration =
    toSeconds(ENV.RAMP_UP) + toSeconds(ENV.PLATEAU) + toSeconds(ENV.RAMP_DOWN) + 15;
  return {
    closed_model: closedModel,
    open_model: { ...openModel, startTime: `${closedDuration}s` },
  };
}

function buildThresholds() {
  const avg = `avg<${ENV.SLO_AVG_MS}`;
  const errors = `rate<${ENV.SLO_ERROR_RATE}`;

  const thresholds = {
    http_req_duration: [avg, 'p(95)<1000'],
    http_req_failed: [errors],
    checks: ['rate>0.95'],

    // métricas customizadas
    purchase_flow_duration: ['p(95)<4000'],
    login_success_rate: ['rate>0.99'],
    order_success_rate: ['rate>0.99'],
    orders_created_total: ['count>0'],
    app_server_errors_total: ['count<1'],
  };

  // SLO por endpoint (média <= 400ms e erros <= 1%)
  LOAD_ENDPOINTS.forEach((endpoint) => {
    thresholds[`http_req_duration{endpoint:${endpoint}}`] = [avg];
    thresholds[`http_req_failed{endpoint:${endpoint}}`] = [errors];
    thresholds[`http_reqs{endpoint:${endpoint}}`] = ['count>=0']; // só pra aparecer no resumo
  });

  return thresholds;
}

export const options = {
  scenarios: buildScenarios(),
  thresholds: buildThresholds(),
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
};
