/* Выделение области: рамка, перенос, копирование, удаление и внутренний буфер. */
import { editorState, runtimeState } from './state';
import { canvas as C } from './canvas';
import { history as H } from './history';
import { frames } from './frames';
import { audio as A, toast } from './feedback';
import { actions } from './actions';
import { tools } from './tools';
import { util as U } from './utils';
import { notifyUI } from './ui-signal';
import type { Cell, Frame, Rect } from './types';

/** Нормализовать прямоугольник по двум клеткам (обе включительно). */
export function normalizeRect(a: Cell, b: Cell): Rect {
  return {
    x: Math.min(a[0], b[0]),
    y: Math.min(a[1], b[1]),
    w: Math.abs(a[0] - b[0]) + 1,
    h: Math.abs(a[1] - b[1]) + 1
  };
}

/** Обрезать прямоугольник по границам холста; null — если он целиком снаружи. */
export function clipRect(r: Rect): Rect | null {
  const x = Math.max(0, r.x);
  const y = Math.max(0, r.y);
  const x2 = Math.min(editorState.w, r.x + r.w);
  const y2 = Math.min(editorState.h, r.y + r.h);
  if (x2 <= x || y2 <= y) return null;
  return { x, y, w: x2 - x, h: y2 - y };
}

/** Текущее выделение с поправкой на границы холста (обновляет состояние). */
export function current(): Rect | null {
  const s = runtimeState.selection;
  if (!s) return null;
  const c = clipRect(s);
  if (!c) {
    runtimeState.selection = null;
    return null;
  }
  if (c.x !== s.x || c.y !== s.y || c.w !== s.w || c.h !== s.h) runtimeState.selection = c;
  return c;
}

const rowIndex = (x: number, y: number): number => (y * editorState.w + x) * 4;

/** Скопировать пиксели прямоугольника в новый буфер (строки по w). */
export function copyRegion(r: Rect): Frame {
  const data = new Uint8ClampedArray(r.w * r.h * 4) as Frame;
  for (let y = 0; y < r.h; y++) {
    const from = rowIndex(r.x, r.y + y);
    data.set(editorState.px.subarray(from, from + r.w * 4), y * r.w * 4);
  }
  return data;
}

/** Вписать буфер dataW×dataH в target с левым верхним углом x,y (лишнее обрезается). */
export function stampRegion(
  target: Frame,
  data: Frame,
  dataW: number,
  dataH: number,
  x: number,
  y: number
): void {
  for (let ry = 0; ry < dataH; ry++) {
    const ty = y + ry;
    if (ty < 0 || ty >= editorState.h) continue;
    for (let rx = 0; rx < dataW; rx++) {
      const tx = x + rx;
      if (tx < 0 || tx >= editorState.w) continue;
      const si = (ry * dataW + rx) * 4;
      const ti = (ty * editorState.w + tx) * 4;
      target[ti] = data[si];
      target[ti + 1] = data[si + 1];
      target[ti + 2] = data[si + 2];
      target[ti + 3] = data[si + 3];
    }
  }
}

/** Обнулить пиксели прямоугольника в произвольном буфере размера холста. */
export function eraseRegion(target: Frame, r: Rect): void {
  const x = Math.max(0, r.x);
  const x2 = Math.min(editorState.w, r.x + r.w);
  const len = x2 - x;
  if (len <= 0) return;
  for (let y = Math.max(0, r.y); y < Math.min(editorState.h, r.y + r.h); y++) {
    const from = rowIndex(x, y);
    target.fill(0, from, from + len * 4);
  }
}

export function selectAll(): void {
  if (runtimeState.drag) return;
  frames.pause();
  tools.selectTool('select', true);
  runtimeState.selection = { x: 0, y: 0, w: editorState.w, h: editorState.h };
  C.drawOverlay();
  notifyUI();
}

export function deselect(): void {
  if (!runtimeState.selection) return;
  runtimeState.selection = null;
  C.drawOverlay();
  notifyUI();
}

/** Стереть пиксели выделения; false — если выделения нет. */
export function deleteSelected(): boolean {
  if (runtimeState.drag) return false;
  const r = current();
  if (!r) return false;
  frames.pause();
  H.push();
  eraseRegion(editorState.px, r);
  C.render();
  C.drawOverlay();
  A.clear();
  toast('Выделение удалено · Ctrl+Z — вернуть', 'warn');
  notifyUI();
  return true;
}

function grab(r: Rect): void {
  runtimeState.clipboard = { x: r.x, y: r.y, w: r.w, h: r.h, data: copyRegion(r) };
}

function regionCanvas(r: Rect): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = r.w;
  c.height = r.h;
  const ctx = c.getContext('2d');
  if (ctx) ctx.putImageData(new ImageData(copyRegion(r), r.w, r.h), 0, 0);
  return c;
}

/** Положить область в системный буфер как PNG (нативное разрешение). */
async function writeClipboard(r: Rect, announce: boolean): Promise<void> {
  try {
    if (!navigator.clipboard || !window.ClipboardItem) throw new Error('no');
    const blob = await new Promise<Blob | null>((resolve) =>
      regionCanvas(r).toBlob(resolve, 'image/png')
    );
    if (!blob) throw new Error('blob');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    if (announce) toast(`Выделение ${r.w}×${r.h} скопировано в буфер`, 'success');
  } catch {
    if (announce) toast('Системный буфер недоступен — копия внутри редактора', 'warn');
  }
}

export function copy(): void {
  if (runtimeState.drag) return;
  const r = current();
  if (!r) {
    /* Без выделения Ctrl+C ведёт себя как кнопка «Копировать» — PNG всего кадра. */
    void actions.copy();
    return;
  }
  grab(r);
  A.blip(680, 0.05, 'square', 0.55);
  void writeClipboard(r, true);
}

export function cut(): void {
  if (runtimeState.drag) return;
  const r = current();
  if (!r) {
    toast('Сначала выделите область инструментом «Выделение» (V)', 'info');
    return;
  }
  grab(r);
  void writeClipboard(r, false);
  frames.pause();
  H.push();
  eraseRegion(editorState.px, r);
  C.render();
  C.drawOverlay();
  A.blip(420, 0.09, 'sawtooth', 0.5);
  toast('Выделение вырезано · Ctrl+V — вставить', 'warn');
  notifyUI();
}

export function paste(): void {
  if (runtimeState.drag) return;
  const clip = runtimeState.clipboard;
  if (!clip) {
    toast('Буфер пуст — скопируйте выделение (Ctrl+C)', 'info');
    A.err();
    return;
  }

  frames.pause();
  tools.selectTool('select');
  H.push();

  /* Вставляем в угол текущего выделения, иначе — на исходное место копии. */
  const cur = runtimeState.selection;
  const x = U.clamp(cur ? cur.x : clip.x, 0, Math.max(0, editorState.w - clip.w));
  const y = U.clamp(cur ? cur.y : clip.y, 0, Math.max(0, editorState.h - clip.h));

  stampRegion(editorState.px, clip.data, clip.w, clip.h, x, y);
  const visible = clipRect({ x, y, w: clip.w, h: clip.h }) ?? { x: 0, y: 0, w: 1, h: 1 };
  runtimeState.selection = visible;

  C.render();
  C.drawOverlay();
  A.blip(620, 0.06, 'triangle', 0.7);
  toast(`Вставлено ${visible.w}×${visible.h} · Ctrl+Z — отменить`, 'success');
  notifyUI();
}

export const selection = {
  normalizeRect,
  copyRegion,
  stampRegion,
  eraseRegion,
  current,
  selectAll,
  deselect,
  deleteSelected,
  cut,
  copy,
  paste
};
