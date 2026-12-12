/* Выделение области: рамка, объект по прозрачности, перенос, копирование, удаление и буфер. */
import { editorState, runtimeState } from './state';
import { canvas as C } from './canvas';
import { history as H } from './history';
import { frames } from './frames';
import { audio as A, toast } from './feedback';
import { actions } from './actions';
import { tools } from './tools';
import { util as U } from './utils';
import { notifyUI } from './ui-signal';
import type { Cell, Frame, MaskSelection, Rect, RectSelection, Selection } from './types';

/** Нормализовать прямоугольник по двум клеткам (обе включительно). */
export function normalizeRect(a: Cell, b: Cell): RectSelection {
  return {
    kind: 'rect',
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

/** Обрезать выделение по границам холста (маска пересобирается при сдвиге). */
function clipSelection(s: Selection): Selection | null {
  if (s.kind === 'rect') {
    const c = clipRect(s);
    if (!c) return null;
    if (c.x === s.x && c.y === s.y && c.w === s.w && c.h === s.h) return s;
    return { kind: 'rect', ...c };
  }

  const x = Math.max(0, s.x);
  const y = Math.max(0, s.y);
  const x2 = Math.min(editorState.w, s.x + s.w);
  const y2 = Math.min(editorState.h, s.y + s.h);
  if (x2 <= x || y2 <= y) return null;
  if (x === s.x && y === s.y && x2 === s.x + s.w && y2 === s.y + s.h) return s;

  const w = x2 - x;
  const h = y2 - y;
  const mask = new Uint8Array(w * h);
  for (let yy = 0; yy < h; yy++) {
    const from = (y + yy - s.y) * s.w + (x - s.x);
    mask.set(s.mask.subarray(from, from + w), yy * w);
  }
  return { kind: 'mask', x, y, w, h, mask };
}

/** Текущее выделение с поправкой на границы холста (обновляет состояние). */
export function current(): Selection | null {
  const s = runtimeState.selection;
  if (!s) return null;
  const c = clipSelection(s);
  if (!c) {
    runtimeState.selection = null;
    return null;
  }
  if (c !== s) runtimeState.selection = c;
  return c;
}

/** Границы выделения (для статусбара); null — если выделения нет. */
export function bounds(s: Selection | null): Rect | null {
  if (!s) return null;
  return { x: s.x, y: s.y, w: s.w, h: s.h };
}

/** Попадает ли клетка в выделение (для маски — только выбранные клетки). */
export function contains(s: Selection | null, cell: Cell): boolean {
  if (!s) return false;
  const [x, y] = cell;
  if (x < s.x || y < s.y || x >= s.x + s.w || y >= s.y + s.h) return false;
  return s.kind === 'rect' || s.mask[(y - s.y) * s.w + (x - s.x)] === 1;
}

/** Количество выбранных клеток. */
export function count(s: Selection | null): number {
  if (!s) return 0;
  if (s.kind === 'rect') return s.w * s.h;
  let n = 0;
  for (let i = 0; i < s.mask.length; i++) if (s.mask[i]) n++;
  return n;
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

/** Скопировать пиксели маски; всё вне маски остаётся прозрачным. */
export function copyMasked(s: MaskSelection): Frame {
  const data = new Uint8ClampedArray(s.w * s.h * 4) as Frame;
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) {
      if (!s.mask[y * s.w + x]) continue;
      const from = rowIndex(s.x + x, s.y + y);
      const to = (y * s.w + x) * 4;
      data[to] = editorState.px[from];
      data[to + 1] = editorState.px[from + 1];
      data[to + 2] = editorState.px[from + 2];
      data[to + 3] = editorState.px[from + 3];
    }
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

/** Вписать маску: клетки вне маски и прозрачные пиксели не трогают холст. */
export function stampMasked(
  target: Frame,
  data: Frame,
  dataW: number,
  dataH: number,
  x: number,
  y: number,
  mask: Uint8Array
): void {
  for (let ry = 0; ry < dataH; ry++) {
    const ty = y + ry;
    if (ty < 0 || ty >= editorState.h) continue;
    for (let rx = 0; rx < dataW; rx++) {
      if (!mask[ry * dataW + rx]) continue;
      const tx = x + rx;
      if (tx < 0 || tx >= editorState.w) continue;
      const si = (ry * dataW + rx) * 4;
      if (data[si + 3] === 0) continue;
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

/** Обнулить пиксели маски в произвольном буфере размера холста. */
export function eraseMask(target: Frame, r: Rect, mask: Uint8Array): void {
  for (let ry = 0; ry < r.h; ry++) {
    const y = r.y + ry;
    if (y < 0 || y >= editorState.h) continue;
    for (let rx = 0; rx < r.w; rx++) {
      if (!mask[ry * r.w + rx]) continue;
      const x = r.x + rx;
      if (x < 0 || x >= editorState.w) continue;
      target.fill(0, rowIndex(x, y), rowIndex(x, y) + 4);
    }
  }
}

interface MaskBox {
  x: number;
  y: number;
  w: number;
  h: number;
  mask: Uint8Array;
}

/** Привести выделение к маске (рамка разворачивается в прямоугольник единиц). */
function toMaskBox(s: Selection): MaskBox {
  if (s.kind === 'mask') return { x: s.x, y: s.y, w: s.w, h: s.h, mask: s.mask };
  const mask = new Uint8Array(s.w * s.h);
  mask.fill(1);
  return { x: s.x, y: s.y, w: s.w, h: s.h, mask };
}

/** Убрать пустые поля маски; null — если в маске нет выбранных клеток. */
function fromMask(box: MaskBox): MaskSelection | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < box.h; y++) {
    for (let x = 0; x < box.w; x++) {
      if (!box.mask[y * box.w + x]) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return null;
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  if (minX === 0 && minY === 0 && w === box.w && h === box.h) {
    return { kind: 'mask', x: box.x, y: box.y, w, h, mask: box.mask };
  }
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const from = (minY + y) * box.w + minX;
    mask.set(box.mask.subarray(from, from + w), y * w);
  }
  return { kind: 'mask', x: box.x + minX, y: box.y + minY, w, h, mask };
}

/** Замкнуть выделение объекта в границах холста. */
function maskSelection(x: number, y: number, w: number, h: number, mask: Uint8Array): MaskSelection {
  return { kind: 'mask', x, y, w, h, mask };
}

export type SelectMode = 'replace' | 'add' | 'subtract';

/**
 * Выделить связную непрозрачную область (8-связность) — «объект» на прозрачном фоне.
 * replace заменяет выделение, add и subtract объединяют/вычитают с текущим.
 */
export function selectObject(sx: number, sy: number, mode: SelectMode = 'replace'): boolean {
  if (runtimeState.drag) return false;
  const w = editorState.w;
  const h = editorState.h;
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return false;

  /* Клик по прозрачному фону снимает выделение и ничего не выбирает. */
  if (editorState.px[(sy * w + sx) * 4 + 3] === 0) {
    if (mode === 'replace') {
      runtimeState.selection = null;
      C.drawOverlay();
      notifyUI();
      toast('Прозрачная клетка — выделять нечего', 'info');
    }
    A.tick();
    return false;
  }

  if (runtimeState.float) commitFloat();

  const region = new Uint8Array(w * h);
  const stack: number[] = [sy * w + sx];
  region[stack[0]] = 1;
  let minX = sx;
  let maxX = sx;
  let minY = sy;
  let maxY = sy;
  let total = 0;

  while (stack.length) {
    const i = stack.pop() as number;
    const x = i % w;
    const y = (i / w) | 0;
    total++;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (region[j]) continue;
        if (editorState.px[j * 4 + 3] === 0) continue;
        region[j] = 1;
        stack.push(j);
      }
    }
  }

  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  const regionMask = new Uint8Array(boxW * boxH);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (region[y * w + x]) regionMask[(y - minY) * boxW + (x - minX)] = 1;
    }
  }

  const base = mode === 'replace' ? null : runtimeState.selection;
  if (!base) {
    runtimeState.selection = maskSelection(minX, minY, boxW, boxH, regionMask);
  } else {
    const b = toMaskBox(base);
    const ux = Math.min(b.x, minX);
    const uy = Math.min(b.y, minY);
    const ux2 = Math.max(b.x + b.w, minX + boxW);
    const uy2 = Math.max(b.y + b.h, minY + boxH);
    const uw = ux2 - ux;
    const uh = uy2 - uy;
    const out = new Uint8Array(uw * uh);
    for (let y = 0; y < b.h; y++) {
      const from = y * b.w;
      out.set(b.mask.subarray(from, from + b.w), (b.y - uy + y) * uw + (b.x - ux));
    }
    for (let y = 0; y < boxH; y++) {
      for (let x = 0; x < boxW; x++) {
        if (!regionMask[y * boxW + x]) continue;
        out[(minY - uy + y) * uw + (minX - ux + x)] = mode === 'add' ? 1 : 0;
      }
    }
    runtimeState.selection = fromMask({ x: ux, y: uy, w: uw, h: uh, mask: out });
  }

  C.drawOverlay();
  notifyUI();
  A.blip(560, 0.04, 'square', 0.5);
  if (mode !== 'replace' && total > 0) {
    const n = count(runtimeState.selection);
    if (mode === 'add') toast(`Добавлено ${total} px · всего ${n} px`, 'success');
    else if (!runtimeState.selection) toast('Выделение пусто', 'info');
    else toast(`Вычтено ${total} px · осталось ${n} px`, 'success');
  }
  return true;
}

/**
 * Поднять выделение в плавающий слой. Пиксели холста не меняются — перенос
 * виден только на канвасе отрисовки до фиксации.
 */
export function beginFloat(sel: Selection, copy: boolean): void {
  const s = clipSelection(sel);
  if (!s) return;
  runtimeState.float = {
    frameIndex: editorState.frameIndex,
    origin: { x: s.x, y: s.y, w: s.w, h: s.h },
    rect: { x: s.x, y: s.y, w: s.w, h: s.h },
    data: s.kind === 'mask' ? copyMasked(s) : copyRegion(s),
    copy,
    mask: s.kind === 'mask' ? s.mask.slice() : null
  };
  runtimeState.selection = s.kind === 'mask' ? maskSelection(s.x, s.y, s.w, s.h, s.mask.slice()) : { kind: 'rect', x: s.x, y: s.y, w: s.w, h: s.h };
  notifyUI();
}

/** Выделение, соответствующее плавающему слою. */
function floatSelection(f: { rect: Rect; mask: Uint8Array | null }): Selection {
  return f.mask
    ? maskSelection(f.rect.x, f.rect.y, f.rect.w, f.rect.h, f.mask)
    : { kind: 'rect', x: f.rect.x, y: f.rect.y, w: f.rect.w, h: f.rect.h };
}

/**
 * Плавающий слой как выделение, включая часть за холстом: с ним перенос
 * продолжается с текущей позиции, а не с обрезанной по границам рамки.
 */
export function floatingSelection(): Selection | null {
  const f = runtimeState.float;
  return f ? floatSelection(f) : null;
}

/** Передвинуть плавающий слой (без изменения пикселей холста). */
export function moveFloat(x: number, y: number): void {
  const f = runtimeState.float;
  if (!f) return;
  f.rect = { x, y, w: f.origin.w, h: f.origin.h };
  runtimeState.selection = floatSelection(f);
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
    runtimeState.selection = floatSelection(f);
    C.render();
    C.drawOverlay();
    notifyUI();
    return false;
  }

  frames.pause();
  H.push();
  if (!f.copy) {
    if (f.mask) eraseMask(editorState.px, f.origin, f.mask);
    else eraseRegion(editorState.px, f.origin);
  }
  if (f.mask) {
    stampMasked(editorState.px, f.data, f.rect.w, f.rect.h, f.rect.x, f.rect.y, f.mask);
  } else {
    stampRegion(editorState.px, f.data, f.rect.w, f.rect.h, f.rect.x, f.rect.y);
  }
  /* За холстом пиксели обрезаются — рамка тоже остаётся только в его границах. */
  runtimeState.selection = clipSelection(floatSelection(f));
  C.render();
  C.drawOverlay();
  if (!f.copy && !runtimeState.selection) toast('Фрагмент вне холста · Ctrl+Z — вернуть', 'warn');
  notifyUI();
  return true;
}

/** Отменить плавающий слой (undo/redo): холст остаётся нетронутым. */
export function cancelFloat(): boolean {
  const f = runtimeState.float;
  if (!f) return false;
  runtimeState.float = null;
  runtimeState.selection = floatSelection({ rect: f.origin, mask: f.mask });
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
  runtimeState.selection = { kind: 'rect', x: 0, y: 0, w: editorState.w, h: editorState.h };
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
      if (f.mask) eraseMask(editorState.px, f.origin, f.mask);
      else eraseRegion(editorState.px, f.origin);
    }
    runtimeState.float = null;
    runtimeState.selection = clipSelection(floatSelection(f));
    C.render();
    C.drawOverlay();
    A.clear();
    toast('Выделение удалено · Ctrl+Z — вернуть', 'warn');
    notifyUI();
    return true;
  }

  const s = current();
  if (!s) return false;
  frames.pause();
  H.push();
  if (s.kind === 'mask') eraseMask(editorState.px, s, s.mask);
  else eraseRegion(editorState.px, s);
  C.render();
  C.drawOverlay();
  A.clear();
  toast('Выделение удалено · Ctrl+Z — вернуть', 'warn');
  notifyUI();
  return true;
}

/** Положить выделение во внутренний буфер; возвращает снимок пикселей. */
function grab(s: Selection): Frame {
  const mask = s.kind === 'mask' ? s.mask.slice() : null;
  const data = s.kind === 'mask' ? copyMasked(s) : copyRegion(s);
  runtimeState.clipboard = { x: s.x, y: s.y, w: s.w, h: s.h, data, mask };
  return data;
}

function grabFloat(f: { rect: Rect; data: Frame; mask: Uint8Array | null }): Frame {
  runtimeState.clipboard = {
    x: f.rect.x,
    y: f.rect.y,
    w: f.rect.w,
    h: f.rect.h,
    data: f.data.slice(),
    mask: f.mask ? f.mask.slice() : null
  };
  return f.data;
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
    const data = grabFloat(f);
    A.blip(680, 0.05, 'square', 0.55);
    void writeClipboard(f.rect, true, data);
    notifyUI();
    return;
  }

  const s = current();
  if (!s) {
    /* Без выделения Ctrl+C ведёт себя как кнопка «Копировать» — PNG всего кадра. */
    void actions.copy();
    return;
  }
  const data = grab(s);
  A.blip(680, 0.05, 'square', 0.55);
  void writeClipboard(s, true, data);
}

export function cut(): void {
  if (runtimeState.drag) return;

  /* Вырезание плавающего слоя: в буфер уходит содержимое, источник стирается. */
  const f = runtimeState.float;
  if (f) {
    const data = grabFloat(f);
    void writeClipboard(f.rect, false, data);
    /* Копию достаточно убрать из буфера плавания — холст она не меняла. */
    if (!f.copy) {
      frames.pause();
      H.push();
      if (f.mask) eraseMask(editorState.px, f.origin, f.mask);
      else eraseRegion(editorState.px, f.origin);
    }
    runtimeState.float = null;
    runtimeState.selection = clipSelection(floatSelection(f));
    C.render();
    C.drawOverlay();
    A.blip(420, 0.09, 'sawtooth', 0.5);
    toast('Выделение вырезано · Ctrl+V — вставить', 'warn');
    notifyUI();
    return;
  }

  const s = current();
  if (!s) {
    toast('Сначала выделите область инструментом «Выделение» (V)', 'info');
    return;
  }
  const data = grab(s);
  void writeClipboard(s, false, data);
  frames.pause();
  H.push();
  if (s.kind === 'mask') eraseMask(editorState.px, s, s.mask);
  else eraseRegion(editorState.px, s);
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

  if (clip.mask) {
    stampMasked(editorState.px, clip.data, clip.w, clip.h, x, y, clip.mask);
  } else {
    stampRegion(editorState.px, clip.data, clip.w, clip.h, x, y);
  }

  const visible = clipRect({ x, y, w: clip.w, h: clip.h }) ?? { x: 0, y: 0, w: 1, h: 1 };
  if (clip.mask) {
    const mask = new Uint8Array(visible.w * visible.h);
    for (let yy = 0; yy < visible.h; yy++) {
      for (let xx = 0; xx < visible.w; xx++) {
        const sx = visible.x + xx - x;
        const sy = visible.y + yy - y;
        if (sx < 0 || sy < 0 || sx >= clip.w || sy >= clip.h) continue;
        if (clip.mask[sy * clip.w + sx]) mask[yy * visible.w + xx] = 1;
      }
    }
    runtimeState.selection = fromMask({ x: visible.x, y: visible.y, w: visible.w, h: visible.h, mask });
  } else {
    runtimeState.selection = { kind: 'rect', ...visible };
  }

  C.render();
  C.drawOverlay();
  A.blip(620, 0.06, 'triangle', 0.7);
  toast(`Вставлено ${visible.w}×${visible.h} · Ctrl+Z — отменить`, 'success');
  notifyUI();
}

export const selection = {
  normalizeRect,
  clipRect,
  copyRegion,
  copyMasked,
  stampRegion,
  stampMasked,
  eraseRegion,
  eraseMask,
  current,
  bounds,
  contains,
  count,
  selectObject,
  beginFloat,
  moveFloat,
  commitFloat,
  cancelFloat,
  floatingSelection,
  finish,
  selectAll,
  deselect,
  deleteSelected,
  cut,
  copy,
  paste
};
