import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';
import { ENV } from '../config/env.js';
import { LOAD_ENDPOINTS } from '../config/endpoints.js';

const fmt = (n, digits = 2) => (typeof n === 'number' ? n.toFixed(digits) : '-');

// Monta uma tabela com o SLO de cada endpoint (duração média e taxa de erros).
function sloReport(data) {
  const rows = LOAD_ENDPOINTS.map((endpoint) => {
    const duration = data.metrics[`http_req_duration{endpoint:${endpoint}}`];
    const failed = data.metrics[`http_req_failed{endpoint:${endpoint}}`];
    const reqs = data.metrics[`http_reqs{endpoint:${endpoint}}`];
    const count = reqs ? reqs.values.count : 0;
    if (!count) return null;
    const avg = duration.values.avg;
    const p95 = duration.values['p(95)'];
    const errorRate = failed.values.rate;
    const latencyOk = avg <= ENV.SLO_AVG_MS;
    const errorsOk = errorRate <= ENV.SLO_ERROR_RATE;
    return { endpoint, count, avg, p95, errorRate, latencyOk, errorsOk };
  }).filter(Boolean);

  const lines = [
    '# Relatório de SLO por endpoint',
    '',
    `SLO: duração média <= ${ENV.SLO_AVG_MS} ms | taxa de erros <= ${ENV.SLO_ERROR_RATE * 100}%`,
    '',
    '| Endpoint | Requests | Média (ms) | p(95) (ms) | Erros (%) | Latência | Erros |',
    '|---|---:|---:|---:|---:|:---:|:---:|',
    ...rows.map(
      (r) =>
        `| ${r.endpoint} | ${r.count} | ${fmt(r.avg)} | ${fmt(r.p95)} | ${fmt(r.errorRate * 100)} | ${
          r.latencyOk ? 'OK' : 'VIOLADO'
        } | ${r.errorsOk ? 'OK' : 'VIOLADO'} |`,
    ),
    '',
  ];

  const violated = rows.filter((r) => !r.latencyOk || !r.errorsOk);
  lines.push(
    violated.length
      ? `**Endpoints fora do SLO:** ${violated.map((r) => r.endpoint).join(', ')}`
      : '**Todos os endpoints dentro do SLO.**',
    '',
  );
  return lines.join('\n');
}

// handleSummary: imprime o resumo padrão no terminal e grava relatórios em arquivo.
export function buildSummary(data) {
  const slo = sloReport(data);
  return {
    stdout: `${textSummary(data, { indent: ' ', enableColors: !__ENV.NO_COLOR })}\n\n${slo}\n`,
    [`${ENV.REPORT_DIR}/summary.json`]: JSON.stringify(data, null, 2),
    [`${ENV.REPORT_DIR}/slo-report.md`]: slo,
  };
}
