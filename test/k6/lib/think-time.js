import { sleep } from 'k6';
import { ENV } from '../config/env.js';

// THINK TIME: simula o tempo que um usuário real leva entre uma ação e outra
// (ler a página, escolher um produto...). Valor aleatório entre THINK_MIN e THINK_MAX.
export function thinkTime(min = ENV.THINK_MIN, max = ENV.THINK_MAX) {
  sleep(min + Math.random() * (max - min));
}
