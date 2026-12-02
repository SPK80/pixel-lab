/* Рендер холста, вписывание/масштаб, оверлей (сетка, симметрия, кисть) и превью. */
import { S, rt } from './state';
import { pixels as P } from './pixels';
import { util as U } from './utils';
import { frames } from './frames';
import { queueSave } from './storage';
import { notifyUI } from './ui-signal';
import type { CanvasRefs } from './types';

let refs: CanvasRefs | null = null;
let artCtx: CanvasRenderingContext2D | null = null;
let ovCtx: CanvasRenderingContext2D | null = null;
let pvCtx: CanvasRenderingContext2D | null = null;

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
  refs.art.width = S.w;
  refs.art.height = S.h;
  S.img = new ImageData(S.px, S.w, S.h);
}

export function render(): void {
  if (!refs || !artCtx || !S.img) return;
  artCtx.putImageData(S.img, 0, 0);
  drawPreview();
  frames.paintActiveThumb();
  queueSave();
}

export function computeFit(): void {
  if (!refs) return;
  const aw = Math.max(40, refs.vp.clientWidth - 56);
  const ah = Math.max(40, refs.vp.clientHeight - 56);
  S.fitCell = Math.max(1, Math.floor(Math.min(aw / S.w, ah / S.h)));
  applyCell();
}

export function applyCell(): void {
  if (!refs) return;
  S.cell = Math.max(1, Math.round(S.fitCell * S.zoom));
  const cw = S.w * S.cell;
  const ch = S.h * S.cell;

  refs.wrap.style.setProperty('--cell', S.cell + 'px');
  refs.wrap.style.width = cw + 'px';
  refs.wrap.style.height = ch + 'px';
  refs.art.style.width = cw + 'px';
  refs.art.style.height = ch + 'px';

  rt.ovDpr = Math.min(window.devicePixelRatio || 1, 2, 4096 / cw, 4096 / ch);
  refs.ov.width = Math.max(1, Math.round(cw * rt.ovDpr));
  refs.ov.height = Math.max(1, Math.round(ch * rt.ovDpr));
  refs.ov.style.width = cw + 'px';
  refs.ov.style.height = ch + 'px';

  drawOverlay();
}

export function setZoom(z: number, cx?: number, cy?: number): void {
  z = U.clamp(z, 0.25, 4);
  if (!refs) {
    S.zoom = z;
    notifyUI();
    return;
  }
  const r = refs.vp.getBoundingClientRect();
  const ax = cx == null ? r.width / 2 : cx - r.left;
  const ay = cy == null ? r.height / 2 : cy - r.top;
  const fx = (refs.vp.scrollLeft + ax) / Math.max(1, refs.vp.scrollWidth);
  const fy = (refs.vp.scrollTop + ay) / Math.max(1, refs.vp.scrollHeight);

  S.zoom = z;
  applyCell();
  refs.vp.scrollLeft = fx * refs.vp.scrollWidth - ax;
  refs.vp.scrollTop = fy * refs.vp.scrollHeight - ay;

  queueSave();
  notifyUI();
}

export function drawOverlay(): void {
  if (!refs || !ovCtx) return;
  const c = ovCtx;
  const W = S.w * S.cell;
  const H = S.h * S.cell;

  c.setTransform(rt.ovDpr, 0, 0, rt.ovDpr, 0, 0);
  c.clearRect(0, 0, W, H);
  frames.drawOnion(c, W, H);

  if (S.grid && S.cell >= 4) {
    c.lineWidth = 1;
    c.strokeStyle = 'rgba(148,176,194,.11)';
    c.beginPath();
    for (let x = 1; x < S.w; x++) {
      if (x % 8 === 0) continue;
      const p = x * S.cell + 0.5;
      c.moveTo(p, 0);
      c.lineTo(p, H);
    }
    for (let y = 1; y < S.h; y++) {
      if (y % 8 === 0) continue;
      const p = y * S.cell + 0.5;
      c.moveTo(0, p);
      c.lineTo(W, p);
    }
    c.stroke();

    c.strokeStyle = 'rgba(148,176,194,.24)';
    c.beginPath();
    for (let x = 8; x < S.w; x += 8) {
      const p = x * S.cell + 0.5;
      c.moveTo(p, 0);
      c.lineTo(p, H);
    }
    for (let y = 8; y < S.h; y += 8) {
      const p = y * S.cell + 0.5;
      c.moveTo(0, p);
      c.lineTo(W, p);
    }
    c.stroke();
  }

  c.setLineDash([5, 4]);
  c.lineWidth = 1;
  if (S.mirrorX) {
    c.strokeStyle = 'rgba(255,77,157,.75)';
    c.beginPath();
    const p = Math.round(W / 2) + 0.5;
    c.moveTo(p, 0);
    c.lineTo(p, H);
    c.stroke();
  }
  if (S.mirrorY) {
    c.strokeStyle = 'rgba(82,229,255,.75)';
    c.beginPath();
    const p = Math.round(H / 2) + 0.5;
    c.moveTo(0, p);
    c.lineTo(W, p);
    c.stroke();
  }
  c.setLineDash([]);

  if (rt.drag && rt.drag.mode === 'shape') {
    const cells = P.expandCells(P.shapeCells(S.tool, rt.drag.start, rt.drag.end));
    const col = rt.drag.button === 2 ? S.secondary : S.primary;
    c.globalAlpha = 0.55;
    c.fillStyle = col;
    for (const [x, y] of cells) c.fillRect(x * S.cell, y * S.cell, S.cell, S.cell);
    c.globalAlpha = 1;
    return;
  }

  if (rt.hover && !rt.spaceHeld && (!rt.drag || rt.drag.mode === 'draw')) {
    const [hx, hy] = rt.hover;
    let x0 = hx;
    let y0 = hy;
    let n = 1;
    if (S.tool === 'pencil' || S.tool === 'eraser') {
      const o = P.brushOffs();
      x0 = hx + o[0];
      y0 = hy + o[0];
      n = S.brush;
    } else if (S.tool === 'spray') {
      const r = S.brush + 1;
      x0 = hx - r;
      y0 = hy - r;
      n = 2 * r + 1;
    }

    const rx = x0 * S.cell + 0.5;
    const ry = y0 * S.cell + 0.5;
    const rw = n * S.cell - 1;
    const rh = n * S.cell - 1;

    if (S.tool === 'eraser') {
      c.fillStyle = 'rgba(255,90,110,.16)';
      c.strokeStyle = 'rgba(255,90,110,.9)';
    } else if (S.tool === 'picker') {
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
  const f = Math.max(1, Math.floor(96 / Math.max(S.w, S.h)));
  pvCtx.imageSmoothingEnabled = false;
  pvCtx.clearRect(0, 0, 96, 96);
  pvCtx.drawImage(refs.art, (96 - S.w * f) / 2, (96 - S.h * f) / 2, S.w * f, S.h * f);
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
