/* Спрайт-лист: раскладка кадров в сетку, JSON-разметка и нарезка PNG обратно на кадры. */
import { editorState } from './state';
import { config } from './config';
import { util as U } from './utils';
import { history as H } from './history';
import { canvas as C } from './canvas';
import { frames as F } from './frames';
import { audio as A, toast } from './feedback';
import { notifyUI } from './ui-signal';
import type { Frame } from './types';

const MAX_SIDE = 8192;
const MAX_CELLS = 2000;

/** Быстрые значения зазора между кадрами и размера клетки для диалога импорта. */
export const SHEET_GAPS = [0, 1, 2, 4] as const;
export const SHEET_CELLS = [8, 16, 24, 32, 48, 64] as const;

export interface SheetSlice {
  cellW: number;
  cellH: number;
  offsetX: number;
  offsetY: number;
  gapX: number;
  gapY: number;
}

export interface SheetRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SheetGrid {
  cols: number;
  rows: number;
  rects: SheetRect[];
  error: string | null;
}

export interface SheetLayout {
  count: number;
  cols: number;
  rows: number;
  gap: number;
  scale: number;
  width: number;
  height: number;
}

export interface SheetBuild extends SheetLayout {
  canvas: HTMLCanvasElement;
}

export type SheetMode = 'replace' | 'append';

export interface SheetImportResult {
  ok: boolean;
  error?: string;
  count?: number;
  total?: number;
}

function list(): Frame[] {
  return editorState.frames && editorState.frames.length ? editorState.frames : [editorState.px];
}

/** Геометрия листа без его отрисовки — для подписей и проверок в интерфейсе. */
export function sheetLayout(columns: number, gap: number, scale = 1): SheetLayout {
  const count = list().length;
  const cols = U.clamp(Math.round(columns) || count, 1, Math.max(1, count));
  const rows = Math.max(1, Math.ceil(count / cols));
  const g = U.clamp(Math.round(gap) || 0, 0, 16);
  const want = U.clamp(Math.round(scale) || 1, 1, 16);

  const maxW = Math.floor((MAX_SIDE - g * (cols - 1)) / (editorState.w * cols));
  const maxH = Math.floor((MAX_SIDE - g * (rows - 1)) / (editorState.h * rows));
  const fitted = Math.max(1, Math.min(want, maxW, maxH));

  return {
    count,
    cols,
    rows,
    gap: g,
    scale: fitted,
    width: editorState.w * cols * fitted + g * (cols - 1),
    height: editorState.h * rows * fitted + g * (rows - 1)
  };
}

/** Нарисовать все кадры текущей анимации в PNG-лист. */
export function buildSheet(columns: number, gap: number, scale = 1): SheetBuild {
  const info = sheetLayout(columns, gap, scale);
  const c = document.createElement('canvas');
  c.width = info.width;
  c.height = info.height;

  const ctx = c.getContext('2d');
  const cell = document.createElement('canvas');
  cell.width = editorState.w;
  cell.height = editorState.h;
  const cellCtx = cell.getContext('2d');

  if (ctx && cellCtx) {
    ctx.imageSmoothingEnabled = false;
    const fw = editorState.w * info.scale;
    const fh = editorState.h * info.scale;

    list().forEach((px, i) => {
      cellCtx.putImageData(new ImageData(px, editorState.w, editorState.h), 0, 0);
      const x = (i % info.cols) * (fw + info.gap);
      const y = Math.floor(i / info.cols) * (fh + info.gap);
      ctx.drawImage(cell, x, y, fw, fh);
    });
  }

  return { ...info, canvas: c };
}

/** Одно имя файла для PNG и JSON, чтобы их было легко сопоставить. */
export function sheetFilename(
  info: Pick<SheetLayout, 'count' | 'scale'>,
  ext = 'png'
): string {
  return `pixel-lab_sheet_${info.count}f_${editorState.w}x${editorState.h}_x${info.scale}.${ext}`;
}

/** Разметка листа: кадры в координатах PNG плюс одна анимация «вся лента». */
export function buildSheetJSON(build: SheetBuild, image: string): Record<string, unknown> {
  const fw = editorState.w * build.scale;
  const fh = editorState.h * build.scale;
  const names = Array.from({ length: build.count }, (_, i) => `frame_${i}`);

  return {
    image,
    size: { w: build.width, h: build.height },
    frames: names.map((name, i) => ({
      name,
      x: (i % build.cols) * (fw + build.gap),
      y: Math.floor(i / build.cols) * (fh + build.gap),
      w: fw,
      h: fh
    })),
    animations: {
      play: {
        frames: names,
        fps: editorState.fps,
        mode: 'loop'
      }
    },
    meta: {
      app: 'Pixel Lab',
      version: 1,
      scale: build.scale,
      columns: build.cols,
      rows: build.rows,
      gap: build.gap,
      frame: { w: editorState.w, h: editorState.h }
    }
  };
}

/**
 * Подобрать сетку для загруженного PNG: сначала горизонтальная полоса,
 * затем целый лист как один кадр, затем квадратная клетка.
 */
export function suggestSlice(imageW: number, imageH: number): SheetSlice {
  const base = { offsetX: 0, offsetY: 0, gapX: 0, gapY: 0 };

  if (
    imageH >= 4 &&
    imageH <= 64 &&
    imageW % imageH === 0 &&
    imageW / imageH <= config.MAX_FRAMES
  ) {
    return { ...base, cellW: imageH, cellH: imageH };
  }

  if (imageW >= 4 && imageW <= 64 && imageH >= 4 && imageH <= 64) {
    return { ...base, cellW: imageW, cellH: imageH };
  }

  const square = [64, 48, 32, 24, 16, 8, 4].find(
    (v) => imageW % v === 0 && imageH % v === 0
  );
  if (square) return { ...base, cellW: square, cellH: square };

  const side = U.clamp(Math.min(imageW, imageH), 1, 64);
  return { ...base, cellW: side, cellH: side };
}

/** Клетки сетки в координатах исходного изображения. */
export function sliceGrid(imageW: number, imageH: number, slice: SheetSlice): SheetGrid {
  const empty: SheetGrid = { cols: 0, rows: 0, rects: [], error: null };
  if (!imageW || !imageH) return { ...empty, error: 'Нет изображения' };

  const cw = Math.max(1, Math.round(slice.cellW) || 0);
  const ch = Math.max(1, Math.round(slice.cellH) || 0);
  const ox = Math.max(0, Math.round(slice.offsetX) || 0);
  const oy = Math.max(0, Math.round(slice.offsetY) || 0);
  const gx = Math.max(0, Math.round(slice.gapX) || 0);
  const gy = Math.max(0, Math.round(slice.gapY) || 0);

  const cols = Math.floor((imageW - ox + gx) / (cw + gx));
  const rows = Math.floor((imageH - oy + gy) / (ch + gy));

  if (ox + cw > imageW || oy + ch > imageH || cols < 1 || rows < 1) {
    return { ...empty, error: 'Сетка не помещается в лист' };
  }
  if (cols * rows > MAX_CELLS) {
    return {
      ...empty,
      cols,
      rows,
      error: `Слишком много клеток: ${cols * rows} (макс. ${MAX_CELLS})`
    };
  }

  const rects: SheetRect[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      rects.push({ x: ox + col * (cw + gx), y: oy + row * (ch + gy), w: cw, h: ch });
    }
  }
  return { cols, rows, rects, error: null };
}

/** Размер холста pixel-lab для клетки: крупные клетки уменьшаются до 64 px. */
export function targetSize(
  cellW: number,
  cellH: number
): { w: number; h: number; scaled: boolean } {
  const cw = Math.max(1, Math.round(cellW) || 1);
  const ch = Math.max(1, Math.round(cellH) || 1);
  const k = Math.min(1, 64 / cw, 64 / ch);
  const w = U.clamp(Math.round(cw * k), 4, 64);
  const h = U.clamp(Math.round(ch * k), 4, 64);
  return { w, h, scaled: w !== cw || h !== ch };
}

function cutFrames(
  image: HTMLImageElement,
  rects: SheetRect[],
  slice: SheetSlice,
  target: { w: number; h: number }
): Frame[] {
  const cw = Math.max(1, Math.round(slice.cellW));
  const ch = Math.max(1, Math.round(slice.cellH));

  const src = document.createElement('canvas');
  src.width = cw;
  src.height = ch;
  const srcCtx = src.getContext('2d', { willReadFrequently: true });

  const dst = document.createElement('canvas');
  dst.width = target.w;
  dst.height = target.h;
  const dstCtx = dst.getContext('2d', { willReadFrequently: true });

  if (!srcCtx || !dstCtx) return [];
  srcCtx.imageSmoothingEnabled = false;
  dstCtx.imageSmoothingEnabled = false;

  const same = cw === target.w && ch === target.h;
  const out: Frame[] = [];

  for (const r of rects) {
    srcCtx.clearRect(0, 0, cw, ch);
    srcCtx.drawImage(image, r.x, r.y, r.w, r.h, 0, 0, cw, ch);

    let data: ImageData;
    if (same) {
      data = srcCtx.getImageData(0, 0, cw, ch);
    } else {
      dstCtx.clearRect(0, 0, target.w, target.h);
      dstCtx.drawImage(src, 0, 0, cw, ch, 0, 0, target.w, target.h);
      data = dstCtx.getImageData(0, 0, target.w, target.h);
    }
    out.push(data.data as Frame);
  }
  return out;
}

/** Прочитать выбранный файл изображения без привязки к React. */
export function readImageFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    img.src = url;
  });
}

/** Нарезать лист на кадры и заменить (или дополнить) текущую анимацию. */
export function importSheet(
  image: HTMLImageElement,
  slice: SheetSlice,
  mode: SheetMode
): SheetImportResult {
  const grid = sliceGrid(image.width, image.height, slice);
  if (grid.error) return { ok: false, error: grid.error };

  const target = targetSize(slice.cellW, slice.cellH);
  const existing = mode === 'append' ? editorState.frames.length : 0;

  if (mode === 'append' && (target.w !== editorState.w || target.h !== editorState.h)) {
    return {
      ok: false,
      error: `Клетка ${target.w}×${target.h} не совпадает с холстом ${editorState.w}×${editorState.h}`
    };
  }
  if (existing >= config.MAX_FRAMES) {
    return { ok: false, error: `Достигнут лимит: ${config.MAX_FRAMES} кадров` };
  }

  const room = config.MAX_FRAMES - existing;
  const take = Math.min(grid.rects.length, room);
  if (take < 1) return { ok: false, error: 'Нет клеток для импорта' };

  const made = cutFrames(image, grid.rects.slice(0, take), slice, target);
  if (!made.length) return { ok: false, error: 'Не удалось прочитать клетки листа' };

  F.pause();
  H.push();

  if (mode === 'append') {
    editorState.frames.push(...made);
    editorState.frameIndex = existing;
    editorState.px = made[0];
    C.rebuild();
    C.render();
  } else {
    editorState.w = target.w;
    editorState.h = target.h;
    editorState.frames = made;
    editorState.frameIndex = 0;
    editorState.px = made[0];
    C.rebuild();
    C.computeFit();
    C.render();
  }

  F.paintAll();
  A.ok();
  notifyUI();

  const limited = grid.rects.length > take;
  const extra = limited ? ` из ${grid.rects.length}` : '';
  toast(
    (mode === 'append' ? 'Добавлено кадров: ' : 'Импортировано кадров: ') +
      take +
      extra +
      (mode === 'replace' ? ' · Ctrl+Z — вернуть' : ''),
    limited ? 'warn' : 'success'
  );

  return { ok: true, count: take, total: grid.rects.length };
}

export const sheet = {
  gaps: SHEET_GAPS,
  cells: SHEET_CELLS,
  layout: sheetLayout,
  build: buildSheet,
  filename: sheetFilename,
  json: buildSheetJSON,
  suggestSlice,
  sliceGrid,
  targetSize,
  readImageFile,
  importSheet
};
