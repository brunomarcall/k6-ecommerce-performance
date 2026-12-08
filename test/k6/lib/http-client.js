import http from 'k6/http';
import { ENV } from '../config/env.js';
import { appServerErrors } from './metrics.js';

// Todas as requests passam por aqui (url, headers, token e tags)
export function request(method, path, { endpoint, body, token, query } = {}) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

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

  // conta os erros 5xx por endpoint
  if (res.status >= 500) appServerErrors.add(1, { endpoint, status: String(res.status) });

  return res;
}

// res.json() quebra se o corpo não for JSON (ex: erro), então trata aqui
export function json(res, selector) {
  try {
    return selector ? res.json(selector) : res.json();
  } catch (_) {
    return undefined;
  }
}
