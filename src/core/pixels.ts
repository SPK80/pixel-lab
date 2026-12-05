/* Пиксельные примитивы: буфер, кисть, симметрия, фигуры, спрей, заливка. */
import { editorState } from './state';
import type { Cell, RGBA, ToolId } from './types';

export const inside = (x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < editorState.w && y < editorState.h;

export function setRaw(x: number, y: number, c: RGBA): void {
  if (!inside(x, y)) return;
  const i = (y * editorState.w + x) * 4;
  editorState.px[i] = c[0];
  editorState.px[i + 1] = c[1];
  editorState.px[i + 2] = c[2];
  editorState.px[i + 3] = c[3];
}

export function getPx(x: number, y: number): RGBA {
  const i = (y * editorState.w + x) * 4;
  return [editorState.px[i], editorState.px[i + 1], editorState.px[i + 2], editorState.px[i + 3]];
}

export function brushOffs(): number[] {
  const n = editorState.brush;
  const s = -Math.floor((n - 1) / 2);
  const o: number[] = [];
  for (let i = 0; i < n; i++) o.push(s + i);
  return o;
}

export function mirrorPts(x: number, y: number): Cell[] {
  const p: Cell[] = [[x, y]];
  if (editorState.mirrorX) p.push([editorState.w - 1 - x, y]);
  if (editorState.mirrorY) p.push([x, editorState.h - 1 - y]);
  if (editorState.mirrorX && editorState.mirrorY) p.push([editorState.w - 1 - x, editorState.h - 1 - y]);
  return p;
}

export function plotBrush(x: number, y: number, c: RGBA): void {
  const o = brushOffs();
  for (const dy of o) {
    for (const dx of o) {
      for (const [mx, my] of mirrorPts(x + dx, y + dy)) setRaw(mx, my, c);
    }
  }
}

export function lineCells(
  x0: number,
  y0: number,
  x1: number,
  y1: number
): Cell[] {
  const pts: Cell[] = [];
  let dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    pts.push([x0, y0]);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
  return pts;
}

export function rectCells(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  filled: boolean
): Cell[] {
  const a = Math.min(x0, x1);
  const b = Math.max(x0, x1);
  const c = Math.min(y0, y1);
  const d = Math.max(y0, y1);
  const out: Cell[] = [];
  for (let y = c; y <= d; y++) {
    for (let x = a; x <= b; x++) {
      if (filled || x === a || x === b || y === c || y === d) out.push([x, y]);
    }
  }
  return out;
}

export function ellipseCells(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  filled: boolean
): Cell[] {
  const a = Math.min(x0, x1);
  const b = Math.max(x0, x1);
  const c = Math.min(y0, y1);
  const d = Math.max(y0, y1);
  if (a === b || c === d) return lineCells(x0, y0, x1, y1);

  const cx = (a + b) / 2;
  const cy = (c + d) / 2;
  const rx = (b - a) / 2 + 0.25;
  const ry = (d - c) / 2 + 0.25;
  const ins = (x: number, y: number): boolean => {
    const u = (x - cx) / rx;
    const v = (y - cy) / ry;
    return u * u + v * v <= 1;
  };

  const out: Cell[] = [];
  for (let y = c; y <= d; y++) {
    for (let x = a; x <= b; x++) {
      if (!ins(x, y)) continue;
      if (
        filled ||
        !ins(x - 1, y) ||
        !ins(x + 1, y) ||
        !ins(x, y - 1) ||
        !ins(x, y + 1)
      ) {
        out.push([x, y]);
      }
    }
  }
  return out;
}

export function shapeCells(type: ToolId, s: Cell, e: Cell): Cell[] {
  if (type === 'line') return lineCells(s[0], s[1], e[0], e[1]);
  if (type === 'rect') return rectCells(s[0], s[1], e[0], e[1], editorState.shapeFill);
  return ellipseCells(s[0], s[1], e[0], e[1], editorState.shapeFill);
}

export function expandCells(cells: Cell[]): Cell[] {
  const out: Cell[] = [];
  const seen = new Set<number>();
  const o = brushOffs();
  for (const [x, y] of cells) {
    for (const dy of o) {
      for (const dx of o) {
        for (const [mx, my] of mirrorPts(x + dx, y + dy)) {
          if (!inside(mx, my)) continue;
          const k = my * editorState.w + mx;
          if (seen.has(k)) continue;
          seen.add(k);
          out.push([mx, my]);
        }
      }
    }
  }
  return out;
}

export function sprayAt(x: number, y: number, c: RGBA): void {
  const r = editorState.brush + 1;
  const n = editorState.brush * 4;
  for (let i = 0; i < n; i++) {
    const dx = Math.floor(Math.random() * (2 * r + 1)) - r;
    const dy = Math.floor(Math.random() * (2 * r + 1)) - r;
    if (dx * dx + dy * dy <= r * r && Math.random() < 0.6) {
      for (const [mx, my] of mirrorPts(x + dx, y + dy)) setRaw(mx, my, c);
    }
  }
}

export function fillRegion(sx: number, sy: number, c: RGBA): boolean {
  const w = editorState.w;
  const h = editorState.h;
  const px = editorState.px;
  const si = (sy * w + sx) * 4;
  const tr = px[si];
  const tg = px[si + 1];
  const tb = px[si + 2];
  const ta = px[si + 3];
  if (tr === c[0] && tg === c[1] && tb === c[2] && ta === c[3]) return false;

  const st: number[] = [sx, sy];
  while (st.length) {
    const y = st.pop() as number;
    const x = st.pop() as number;
    const i = (y * w + x) * 4;
    if (px[i] !== tr || px[i + 1] !== tg || px[i + 2] !== tb || px[i + 3] !== ta) {
      continue;
    }
    px[i] = c[0];
    px[i + 1] = c[1];
    px[i + 2] = c[2];
    px[i + 3] = c[3];
    if (x > 0) st.push(x - 1, y);
    if (x < w - 1) st.push(x + 1, y);
    if (y > 0) st.push(x, y - 1);
    if (y < h - 1) st.push(x, y + 1);
  }
  return true;
}

export const pixels = {
  inside,
  setRaw,
  getPx,
  brushOffs,
  mirrorPts,
  plotBrush,
  lineCells,
  rectCells,
  ellipseCells,
  shapeCells,
  expandCells,
  sprayAt,
  fillRegion
};
