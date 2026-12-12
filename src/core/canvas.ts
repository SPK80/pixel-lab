/* Рендер холста, вписывание/масштаб, оверлей (сетка, симметрия, кисть) и превью. */
import { editorState, runtimeState } from './state';
import { pixels as P } from './pixels';
import { util as U } from './utils';
import { frames } from './frames';
import { queueSave } from './storage';
import { notifyUI } from './ui-signal';
import type { CanvasRefs, FloatState, Frame, MaskSelection, Rect } from './types';

let refs: CanvasRefs | null = null;
let artCtx: CanvasRenderingContext2D | null = null;
let ovCtx: CanvasRenderingContext2D | null = null;
let pvCtx: CanvasRenderingContext2D | null = null;
let floatBuf: Frame | null = null;

/** Подключить канвасы, созданные React-компонентами. */
export function attach(next: CanvasRefs): void {
  refs = next;
  artCtx = next.art.getContext('2d');
  ovCtx = next.ov.getContext('2d');
}

/** Превью живёт в отдельной панели и подключается независимо. */
export function attachPreview(cv: HTMLCanvasElement | null): void {
  pvCtx = cv ? cv.getContext('2d') : null;
  if (cv) drawPreview();
}

export function detach(): void {
  refs = null;
  artCtx = null;
  ovCtx = null;
  pvCtx = null;
}

export function rebuild(): void {
  if (!refs) return;
  refs.art.width = editorState.w;
  refs.art.height = editorState.h;
  editorState.img = new ImageData(editorState.px, editorState.w, editorState.h);
}

/** Собрать кадр с плавающим слоем: дырка на месте подъёма + блок на новом месте. */
function composeFloat(f: FloatState): ImageData {
  const w = editorState.w;
  const h = editorState.h;
  const size = w * h * 4;
  if (!floatBuf || floatBuf.length !== size) floatBuf = new Uint8ClampedArray(size);
  const buf = floatBuf;
  buf.set(editorState.px);

  if (!f.copy) {
    if (f.mask) {
      const mw = f.origin.w;
      for (let ry = 0; ry < f.origin.h; ry++) {
        const ty = f.origin.y + ry;
        if (ty < 0 || ty >= h) continue;
        for (let rx = 0; rx < mw; rx++) {
          if (!f.mask[ry * mw + rx]) continue;
          const tx = f.origin.x + rx;
          if (tx < 0 || tx >= w) continue;
          const ti = (ty * w + tx) * 4;
          buf.fill(0, ti, ti + 4);
        }
      }
    } else {
      const x0 = Math.max(0, f.origin.x);
      const x1 = Math.min(w, f.origin.x + f.origin.w);
      for (let y = Math.max(0, f.origin.y); y < Math.min(h, f.origin.y + f.origin.h); y++) {
        if (x1 <= x0) break;
        const from = (y * w + x0) * 4;
        buf.fill(0, from, from + (x1 - x0) * 4);
      }
    }
  }

  const mw = f.origin.w;
  for (let ry = 0; ry < f.rect.h; ry++) {
    const ty = f.rect.y + ry;
    if (ty < 0 || ty >= h) continue;
    for (let rx = 0; rx < f.rect.w; rx++) {
      if (f.mask && !f.mask[ry * mw + rx]) continue;
      const tx = f.rect.x + rx;
      if (tx < 0 || tx >= w) continue;
      const si = (ry * f.rect.w + rx) * 4;
      if (f.mask && f.data[si + 3] === 0) continue;
      const ti = (ty * w + tx) * 4;
      buf[ti] = f.data[si];
      buf[ti + 1] = f.data[si + 1];
      buf[ti + 2] = f.data[si + 2];
      buf[ti + 3] = f.data[si + 3];
    }
  }
  return new ImageData(buf, w, h);
}

export function render(): void {
  if (!refs || !artCtx || !editorState.img) return;
  const f = runtimeState.float;
  artCtx.putImageData(f ? composeFloat(f) : editorState.img, 0, 0);
  drawPreview();
  frames.paintActiveThumb();
  /* Пока слой плавает, рисунок не менялся — сохранять нечего. */
  if (!f) queueSave();
}

export function computeFit(): void {
  if (!refs) return;
  const aw = Math.max(40, refs.vp.clientWidth - 56);
  const ah = Math.max(40, refs.vp.clientHeight - 56);
  editorState.fitCell = Math.max(1, Math.floor(Math.min(aw / editorState.w, ah / editorState.h)));
  applyCell();
}

export function applyCell(): void {
  if (!refs) return;
  editorState.cell = Math.max(1, Math.round(editorState.fitCell * editorState.zoom));
  const cw = editorState.w * editorState.cell;
  const ch = editorState.h * editorState.cell;

  refs.wrap.style.setProperty('--cell', editorState.cell + 'px');
  refs.wrap.style.width = cw + 'px';
  refs.wrap.style.height = ch + 'px';
  refs.art.style.width = cw + 'px';
  refs.art.style.height = ch + 'px';

  runtimeState.ovDpr = Math.min(window.devicePixelRatio || 1, 2, 4096 / cw, 4096 / ch);
  refs.ov.width = Math.max(1, Math.round(cw * runtimeState.ovDpr));
  refs.ov.height = Math.max(1, Math.round(ch * runtimeState.ovDpr));
  refs.ov.style.width = cw + 'px';
  refs.ov.style.height = ch + 'px';

  drawOverlay();
}

export function setZoom(z: number, cx?: number, cy?: number): void {
  z = U.clamp(z, 0.25, 4);
  if (!refs) {
    editorState.zoom = z;
    notifyUI();
    return;
  }
  const r = refs.vp.getBoundingClientRect();
  const ax = cx == null ? r.width / 2 : cx - r.left;
  const ay = cy == null ? r.height / 2 : cy - r.top;
  const fx = (refs.vp.scrollLeft + ax) / Math.max(1, refs.vp.scrollWidth);
  const fy = (refs.vp.scrollTop + ay) / Math.max(1, refs.vp.scrollHeight);

  editorState.zoom = z;
  applyCell();
  refs.vp.scrollLeft = fx * refs.vp.scrollWidth - ax;
  refs.vp.scrollTop = fy * refs.vp.scrollHeight - ay;

  queueSave();
  notifyUI();
}

/** Рамка: тёмная подложка + светлый пунктир (в клетках холста). */
function strokeRectMarquee(c: CanvasRenderingContext2D, r: Rect): void {
  const mx = r.x * editorState.cell + 0.5;
  const my = r.y * editorState.cell + 0.5;
  const mw = r.w * editorState.cell - 1;
  const mh = r.h * editorState.cell - 1;
  c.lineWidth = 3;
  c.strokeStyle = 'rgba(13,14,26,.8)';
  c.strokeRect(mx, my, mw, mh);
  c.setLineDash([4, 3]);
  c.lineWidth = 1;
  c.strokeStyle = 'rgba(244,244,255,.95)';
  c.strokeRect(mx, my, mw, mh);
  c.setLineDash([]);
}

/** Контур маски: обводим только внешние рёбра выбранных клеток. */
function strokeMaskMarquee(c: CanvasRenderingContext2D, s: MaskSelection): void {
  const cell = editorState.cell;
  c.beginPath();
  for (let yy = 0; yy < s.h; yy++) {
    for (let xx = 0; xx < s.w; xx++) {
      if (!s.mask[yy * s.w + xx]) continue;
      const l = (s.x + xx) * cell + 0.5;
      const t = (s.y + yy) * cell + 0.5;
      const r = (s.x + xx + 1) * cell - 0.5;
      const b = (s.y + yy + 1) * cell - 0.5;
      if (xx === 0 || !s.mask[yy * s.w + xx - 1]) {
        c.moveTo(l, t);
        c.lineTo(l, b);
      }
      if (xx === s.w - 1 || !s.mask[yy * s.w + xx + 1]) {
        c.moveTo(r, t);
        c.lineTo(r, b);
      }
      if (yy === 0 || !s.mask[(yy - 1) * s.w + xx]) {
        c.moveTo(l, t);
        c.lineTo(r, t);
      }
      if (yy === s.h - 1 || !s.mask[(yy + 1) * s.w + xx]) {
        c.moveTo(l, b);
        c.lineTo(r, b);
      }
    }
  }
  c.lineWidth = 3;
  c.strokeStyle = 'rgba(13,14,26,.8)';
  c.stroke();
  c.setLineDash([4, 3]);
  c.lineWidth = 1;
  c.strokeStyle = 'rgba(244,244,255,.95)';
  c.stroke();
  c.setLineDash([]);
}

export function drawOverlay(): void {
  if (!refs || !ovCtx) return;
  const c = ovCtx;
  const W = editorState.w * editorState.cell;
  const H = editorState.h * editorState.cell;

  c.setTransform(runtimeState.ovDpr, 0, 0, runtimeState.ovDpr, 0, 0);
  c.clearRect(0, 0, W, H);
  frames.drawOnion(c, W, H);

  if (editorState.grid && editorState.cell >= 4) {
    c.lineWidth = 1;
    c.strokeStyle = 'rgba(148,176,194,.11)';
    c.beginPath();
    for (let x = 1; x < editorState.w; x++) {
      if (x % 8 === 0) continue;
      const p = x * editorState.cell + 0.5;
      c.moveTo(p, 0);
      c.lineTo(p, H);
    }
    for (let y = 1; y < editorState.h; y++) {
      if (y % 8 === 0) continue;
      const p = y * editorState.cell + 0.5;
      c.moveTo(0, p);
      c.lineTo(W, p);
    }
    c.stroke();

    c.strokeStyle = 'rgba(148,176,194,.24)';
    c.beginPath();
    for (let x = 8; x < editorState.w; x += 8) {
      const p = x * editorState.cell + 0.5;
      c.moveTo(p, 0);
      c.lineTo(p, H);
    }
    for (let y = 8; y < editorState.h; y += 8) {
      const p = y * editorState.cell + 0.5;
      c.moveTo(0, p);
      c.lineTo(W, p);
    }
    c.stroke();
  }

  c.setLineDash([5, 4]);
  c.lineWidth = 1;
  if (editorState.mirrorX) {
    c.strokeStyle = 'rgba(255,77,157,.75)';
    c.beginPath();
    const p = Math.round(W / 2) + 0.5;
    c.moveTo(p, 0);
    c.lineTo(p, H);
    c.stroke();
  }
  if (editorState.mirrorY) {
    c.strokeStyle = 'rgba(82,229,255,.75)';
    c.beginPath();
    const p = Math.round(H / 2) + 0.5;
    c.moveTo(0, p);
    c.lineTo(W, p);
    c.stroke();
  }
  c.setLineDash([]);

  /* Рамка выделения: тёмный контур + светлый пунктир, видна поверх сетки. */
  const drag = runtimeState.drag;
  const selection = runtimeState.selection;
  if (drag && drag.mode === 'select') {
    strokeRectMarquee(c, {
      x: Math.min(drag.start[0], drag.end[0]),
      y: Math.min(drag.start[1], drag.end[1]),
      w: Math.abs(drag.start[0] - drag.end[0]) + 1,
      h: Math.abs(drag.start[1] - drag.end[1]) + 1
    });
  } else if (selection) {
    if (selection.kind === 'mask') strokeMaskMarquee(c, selection);
    else strokeRectMarquee(c, selection);
  }

  /* Курсор «Объекта»: подсветка клетки под указателем. */
  if (editorState.tool === 'wand' && runtimeState.hover && !runtimeState.spaceHeld && !drag) {
    const [hx, hy] = runtimeState.hover;
    if (hx >= 0 && hy >= 0 && hx < editorState.w && hy < editorState.h) {
      const cs = editorState.cell;
      c.fillStyle = 'rgba(82,229,255,.14)';
      c.fillRect(hx * cs, hy * cs, cs, cs);
      c.lineWidth = 1.5;
      c.strokeStyle = 'rgba(244,244,255,.92)';
      c.strokeRect(hx * cs + 0.5, hy * cs + 0.5, cs - 1, cs - 1);
    }
  }

  if (runtimeState.drag && runtimeState.drag.mode === 'shape') {
    const cells = P.expandCells(P.shapeCells(editorState.tool, runtimeState.drag.start, runtimeState.drag.end));
    const col = runtimeState.drag.button === 2 ? editorState.secondary : editorState.primary;
    c.globalAlpha = 0.55;
    c.fillStyle = col;
    for (const [x, y] of cells) c.fillRect(x * editorState.cell, y * editorState.cell, editorState.cell, editorState.cell);
    c.globalAlpha = 1;
    return;
  }

  if (
    runtimeState.hover &&
    !runtimeState.spaceHeld &&
    editorState.tool !== 'select' &&
    editorState.tool !== 'wand' &&
    (!runtimeState.drag || runtimeState.drag.mode === 'draw')
  ) {
    const [hx, hy] = runtimeState.hover;
    let x0 = hx;
    let y0 = hy;
    let n = 1;
    if (editorState.tool === 'pencil' || editorState.tool === 'eraser') {
      const o = P.brushOffs();
      x0 = hx + o[0];
      y0 = hy + o[0];
      n = editorState.brush;
    } else if (editorState.tool === 'spray') {
      const r = editorState.brush + 1;
      x0 = hx - r;
      y0 = hy - r;
      n = 2 * r + 1;
    }

    const rx = x0 * editorState.cell + 0.5;
    const ry = y0 * editorState.cell + 0.5;
    const rw = n * editorState.cell - 1;
    const rh = n * editorState.cell - 1;

    if (editorState.tool === 'eraser') {
      c.fillStyle = 'rgba(255,90,110,.16)';
      c.strokeStyle = 'rgba(255,90,110,.9)';
    } else if (editorState.tool === 'picker') {
      c.fillStyle = 'rgba(255,205,117,.15)';
      c.strokeStyle = 'rgba(255,205,117,.95)';
    } else {
      c.fillStyle = 'rgba(82,229,255,.13)';
      c.strokeStyle = 'rgba(244,244,255,.9)';
    }
    c.fillRect(rx, ry, rw, rh);
    c.lineWidth = 1.5;
    c.strokeRect(rx, ry, rw, rh);
  }
}

export function drawPreview(): void {
  if (!refs || !pvCtx) return;
  const f = Math.max(1, Math.floor(96 / Math.max(editorState.w, editorState.h)));
  pvCtx.imageSmoothingEnabled = false;
  pvCtx.clearRect(0, 0, 96, 96);
  pvCtx.drawImage(refs.art, (96 - editorState.w * f) / 2, (96 - editorState.h * f) / 2, editorState.w * f, editorState.h * f);
}

export const canvas = {
  attach,
  attachPreview,
  detach,
  rebuild,
  render,
  computeFit,
  applyCell,
  setZoom,
  drawOverlay,
  drawPreview
};
