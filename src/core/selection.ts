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

/**
 * Поднять выделение в плавающий слой. Пиксели холста не меняются — перенос
 * виден только на канвасе отрисовки до фиксации.
 */
export function beginFloat(r: Rect, copy: boolean): void {
  const c = clipRect(r);
  if (!c) return;
  runtimeState.float = {
    frameIndex: editorState.frameIndex,
    origin: { ...c },
    rect: { ...c },
    data: copyRegion(c),
    copy
  };
  runtimeState.selection = { ...c };
  notifyUI();
}

/** Передвинуть плавающий слой (без изменения пикселей холста). */
export function moveFloat(x: number, y: number): void {
  const f = runtimeState.float;
  if (!f) return;
  f.rect = { x, y, w: f.origin.w, h: f.origin.h };
  runtimeState.selection = { ...f.rect };
  notifyUI();
}

/** Зафиксировать плавающий слой на холсте одним шагом истории. */
export function commitFloat(): boolean {
  const f = runtimeState.float;
  if (!f) return false;
  runtimeState.float = null;

  /* Кадр сменился или слой вернулся на место — холст трогать не нужно. */
  const same = f.rect.x === f.origin.x && f.rect.y === f.origin.y;
  if (f.frameIndex !== editorState.frameIndex || same) {
    runtimeState.selection = { ...f.origin };
    C.render();
    C.drawOverlay();
    notifyUI();
    return false;
  }

  frames.pause();
  H.push();
  if (!f.copy) eraseRegion(editorState.px, f.origin);
  stampRegion(editorState.px, f.data, f.rect.w, f.rect.h, f.rect.x, f.rect.y);
  runtimeState.selection = { ...f.rect };
  C.render();
  C.drawOverlay();
  notifyUI();
  return true;
}

/** Отменить плавающий слой (undo/redo): холст остаётся нетронутым. */
export function cancelFloat(): boolean {
  const f = runtimeState.float;
  if (!f) return false;
  runtimeState.float = null;
  runtimeState.selection = { ...f.origin };
  C.render();
  C.drawOverlay();
  notifyUI();
  return true;
}

export function selectAll(): void {
  if (runtimeState.drag) return;
  if (runtimeState.float) commitFloat();
  frames.pause();
  tools.selectTool('select', true);
  runtimeState.selection = { x: 0, y: 0, w: editorState.w, h: editorState.h };
  C.drawOverlay();
  notifyUI();
}

/**
 * Снять выделение (Esc): незафиксированный перенос отбрасывается, поэтому холст
 * остаётся таким, каким был до выделения.
 */
export function deselect(): void {
  /* Esc во время протяжки рамки или переноса тоже завершает жест. */
  if (runtimeState.drag?.mode === 'select' || runtimeState.drag?.mode === 'select-move') {
    runtimeState.drag = null;
  }
  const floating = runtimeState.float !== null;
  runtimeState.float = null;
  runtimeState.selection = null;
  if (floating) C.render();
  C.drawOverlay();
  notifyUI();
}

/** Завершить перенос (Enter): зафиксировать слой и снять рамку — как клик вне выделения. */
export function finish(): boolean {
  if (runtimeState.drag || !runtimeState.float) return false;
  const committed = commitFloat();
  runtimeState.selection = null;
  C.drawOverlay();
  notifyUI();
  return committed;
}

/** Стереть пиксели выделения; false — если выделения нет. */
export function deleteSelected(): boolean {
  if (runtimeState.drag) return false;

  /* Плавающий слой удаляется вместе со своим источником — без второй записи истории. */
  const f = runtimeState.float;
  if (f) {
    /* Копия ещё не легла на холст — удаляем только слой, шаг истории не нужен. */
    if (!f.copy) {
      frames.pause();
      H.push();
      eraseRegion(editorState.px, f.origin);
    }
    runtimeState.float = null;
    runtimeState.selection = { ...f.rect };
    C.render();
    C.drawOverlay();
    A.clear();
    toast('Выделение удалено · Ctrl+Z — вернуть', 'warn');
    notifyUI();
    return true;
  }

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

function grabFloat(f: { rect: Rect; data: Frame }): void {
  runtimeState.clipboard = { x: f.rect.x, y: f.rect.y, w: f.rect.w, h: f.rect.h, data: f.data.slice() };
}

function dataCanvas(data: Frame, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) ctx.putImageData(new ImageData(data, w, h), 0, 0);
  return c;
}

/** Положить область в системный буфер как PNG (нативное разрешение). */
async function writeClipboard(r: Rect, announce: boolean, data?: Frame): Promise<void> {
  try {
    if (!navigator.clipboard || !window.ClipboardItem) throw new Error('no');
    const blob = await new Promise<Blob | null>((resolve) =>
      dataCanvas(data ?? copyRegion(r), r.w, r.h).toBlob(resolve, 'image/png')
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

  /* Плавающий слой копируется как есть, не фиксируясь на холсте. */
  const f = runtimeState.float;
  if (f) {
    grabFloat(f);
    A.blip(680, 0.05, 'square', 0.55);
    void writeClipboard(f.rect, true, f.data);
    notifyUI();
    return;
  }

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

  /* Вырезание плавающего слоя: в буфер уходит содержимое, источник стирается. */
  const f = runtimeState.float;
  if (f) {
    grabFloat(f);
    void writeClipboard(f.rect, false, f.data);
    /* Копию достаточно убрать из буфера плавания — холст она не меняла. */
    if (!f.copy) {
      frames.pause();
      H.push();
      eraseRegion(editorState.px, f.origin);
    }
    runtimeState.float = null;
    runtimeState.selection = { ...f.rect };
    C.render();
    C.drawOverlay();
    A.blip(420, 0.09, 'sawtooth', 0.5);
    toast('Выделение вырезано · Ctrl+V — вставить', 'warn');
    notifyUI();
    return;
  }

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
  if (runtimeState.float) commitFloat();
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
  beginFloat,
  moveFloat,
  commitFloat,
  cancelFloat,
  finish,
  selectAll,
  deselect,
  deleteSelected,
  cut,
  copy,
  paste
};
