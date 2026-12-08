import http from 'k6/http';
import { ENV } from '../config/env.js';
import { appServerErrors } from './metrics.js';

// Cliente HTTP base: monta URL, cabeçalhos JSON, token Bearer e tags.
// Todas as requests do projeto passam por aqui.
export function request(method, path, { endpoint, body, token, query } = {}) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`; // reaproveita o token gerado no login

  const qs = query
    ? '?' +
      Object.keys(query)
        .filter((k) => query[k] !== undefined && query[k] !== null)
        .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(query[k])}`)
        .join('&')
    : '';

  const res = http.request(
    method,
    `${ENV.BASE_URL}${path}${qs}`,
    body === undefined ? null : JSON.stringify(body),
    { headers, tags: { endpoint, name: endpoint } },
  );

  // Erros da aplicação (5xx) são contabilizados em uma métrica customizada por endpoint.
  if (res.status >= 500) appServerErrors.add(1, { endpoint, status: String(res.status) });

  return res;
}

// Faz o parse do corpo sem quebrar o teste quando a resposta não é JSON.
export function json(res, selector) {
  try {
    return selector ? res.json(selector) : res.json();
  } catch (_) {
    return undefined;
  }
}
