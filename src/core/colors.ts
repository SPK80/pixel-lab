/* Основной и вторичный цвет и недавние цвета. */
import { S } from './state';
import { queueSave } from './storage';
import { audio as A } from './feedback';
import { notifyUI } from './ui-signal';

export function setPrimary(hex: string): void {
  S.primary = hex;
  queueSave();
  notifyUI();
}

export function setSecondary(hex: string): void {
  S.secondary = hex;
  queueSave();
  notifyUI();
}

export function swapColors(): void {
  const a = S.primary;
  setPrimary(S.secondary);
  setSecondary(a);
  A.toggle();
}

export function recentPush(hex: string): void {
  const i = S.recent.indexOf(hex);
  if (i === 0) return;
  if (i > 0) S.recent.splice(i, 1);
  S.recent.unshift(hex);
  if (S.recent.length > 10) S.recent.pop();
  queueSave();
  notifyUI();
}

export const colors = { setPrimary, setSecondary, swapColors, recentPush };
