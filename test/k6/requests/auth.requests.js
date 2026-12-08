import { check } from 'k6';
import { ENDPOINTS } from '../config/endpoints.js';
import { json, request } from '../lib/http-client.js';
import { loginSuccessRate, usersRegistered } from '../lib/metrics.js';

export function getStatus() {
  const res = request('GET', '/status', { endpoint: ENDPOINTS.STATUS });
  check(res, {
    'status: 200': (r) => r.status === 200,
    'status: api ok': (r) => json(r, 'status') === 'ok',
  });
  return res;
}

export function register(user) {
  const res = request('POST', '/auth/register', { endpoint: ENDPOINTS.REGISTER, body: user });
  const ok = check(res, {
    'register: 201': (r) => r.status === 201,
    'register: e-mail cadastrado': (r) => json(r, 'user.email') === user.email,
  });
  if (ok) usersRegistered.add(1);
  return res;
}

// Retorna o token JWT para ser REAPROVEITADO nas próximas requests autenticadas.
export function login(email, password) {
  const res = request('POST', '/auth/login', { endpoint: ENDPOINTS.LOGIN, body: { email, password } });
  const token = json(res, 'token');
  const ok = check(res, {
    'login: 200': (r) => r.status === 200,
    'login: retorna token': () => typeof token === 'string' && token.length > 0,
  });
  loginSuccessRate.add(ok);
  return ok ? token : null;
}

export function getAuthMe(token) {
  const res = request('GET', '/auth/me', { endpoint: ENDPOINTS.AUTH_ME, token });
  check(res, {
    'auth/me: 200': (r) => r.status === 200,
    'auth/me: retorna usuário': (r) => json(r, 'user.id') !== undefined,
  });
  return res;
}
