import { sleep } from 'k6';
import { ENV } from '../config/env.js';

// pausa aleatória entre as ações do usuário
export function thinkTime(min = ENV.THINK_MIN, max = ENV.THINK_MAX) {
  sleep(min + Math.random() * (max - min));
}
