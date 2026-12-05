/* Основной и вторичный цвет и недавние цвета. */
import { editorState } from './state';
import { queueSave } from './storage';
import { audio as A } from './feedback';
import { notifyUI } from './ui-signal';

export function setPrimary(hex: string): void {
  editorState.primary = hex;
  queueSave();
  notifyUI();
}

export function setSecondary(hex: string): void {
  editorState.secondary = hex;
  queueSave();
  notifyUI();
}

export function swapColors(): void {
  const a = editorState.primary;
  setPrimary(editorState.secondary);
  setSecondary(a);
  A.toggle();
}

export function recentPush(hex: string): void {
  const i = editorState.recent.indexOf(hex);
  if (i === 0) return;
  if (i > 0) editorState.recent.splice(i, 1);
  editorState.recent.unshift(hex);
  if (editorState.recent.length > 10) editorState.recent.pop();
  queueSave();
  notifyUI();
}

export const colors = { setPrimary, setSecondary, swapColors, recentPush };
