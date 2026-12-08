import { check } from 'k6';
import { ENDPOINTS } from '../config/endpoints.js';
import { json, request } from '../lib/http-client.js';

export function getMyProfile(token, expectedEmail) {
  const res = request('GET', '/users/me', { endpoint: ENDPOINTS.USERS_ME, token });
  check(res, {
    'users/me: 200': (r) => r.status === 200,
    'users/me: e-mail do usuário logado': (r) => !expectedEmail || json(r, 'email') === expectedEmail,
  });
  return res;
}
