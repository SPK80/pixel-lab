/* Команды холста: заливка, очистка, случайный спрайт, экспорт PNG. */
import { editorState, runtimeState } from './state';
import { pixels as P } from './pixels';
import { canvas as C } from './canvas';
import { history as H } from './history';
import { util as U } from './utils';
import { audio as A, toast } from './feedback';
import { colors } from './colors';
import { frames } from './frames';
import { config } from './config';

export function fill(x: number, y: number, hex: string): void {
  if (!P.inside(x, y)) return;
  const c = U.hexRgba(hex);
  const seeds = P.mirrorPts(x, y);
  const will = seeds.some(([sx, sy]) => {
    if (!P.inside(sx, sy)) return false;
    const t = P.getPx(sx, sy);
    return t[0] !== c[0] || t[1] !== c[1] || t[2] !== c[2] || t[3] !== c[3];
  });
  if (!will) return;

  H.push();
  for (const [sx, sy] of seeds) {
    if (P.inside(sx, sy)) P.fillRegion(sx, sy, c);
  }
  colors.recentPush(hex);
  C.render();
  C.drawOverlay();
  A.blip(520, 0.07, 'triangle', 0.8);
}

export function clear(): void {
  if (runtimeState.drag) return;
  frames.pause();
  if (!editorState.px.some((v) => v !== 0)) {
    toast('Кадр уже пуст', 'info');
    return;
  }
  H.push();
  editorState.px.fill(0);
  C.render();
  C.drawOverlay();
  const many = editorState.frames && editorState.frames.length > 1;
  toast(
    (many ? 'Кадр очищен' : 'Холст очищен') + ' · Ctrl+Z — вернуть',
    'warn'
  );
  A.clear();
}

function genSprite(): number {
  const cols = config.PALETTES[editorState.palette].colors.filter((c) => {
    const [r, g, b] = U.hexRgb(c);
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const l = (mx + mn) / 2;
    return mx - mn > 50 && l > 55 && l < 205;
  });
  const bodyHex = cols.length
    ? cols[Math.floor(Math.random() * cols.length)]
    : '#a7f070';
  const body = U.hexRgba(bodyHex);
  const shade = U.hexRgba(U.darken(bodyHex, 0.6));
  const outc = U.hexRgba(U.darken(bodyHex, 0.3));
  const white = U.hexRgba('#f4f4f4');
  const pupil = U.hexRgba('#1a1c2c');

  const w = editorState.w;
  const h = editorState.h;
  editorState.px.fill(0);

  const mx = Math.max(1, Math.round(w * 0.16));
  const my = Math.max(1, Math.round(h * 0.16));
  const iw = w - 2 * mx;
  const ih = h - 2 * my;
  const half = Math.ceil(iw / 2);
  let count = 0;

  for (let yy = 0; yy < ih; yy++) {
    const rowP = 0.4 + 0.28 * Math.sin((Math.PI * (yy + 0.5)) / ih);
    for (let xx = 0; xx < half; xx++) {
      const p = xx >= half - 2 ? 0.72 : rowP;
      if (Math.random() < p) {
        const X = mx + xx;
        const Y = my + yy;
        P.setRaw(X, Y, body);
        P.setRaw(w - 1 - X, Y, body);
        count++;
      }
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (editorState.px[i + 3] > 0 && y >= my + ih * 0.62 && Math.random() < 0.6) {
        editorState.px[i] = shade[0];
        editorState.px[i + 1] = shade[1];
        editorState.px[i + 2] = shade[2];
      }
    }
  }

  const outline: [number, number][] = [];
  const bodyAt = (x: number, y: number): boolean =>
    P.inside(x, y) && editorState.px[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (editorState.px[(y * w + x) * 4 + 3] > 0) continue;
      if (
        bodyAt(x - 1, y) ||
        bodyAt(x + 1, y) ||
        bodyAt(x, y - 1) ||
        bodyAt(x, y + 1)
      ) {
        outline.push([x, y]);
      }
    }
  }
  for (const [x, y] of outline) P.setRaw(x, y, outc);

  const cx = Math.floor(w / 2);
  const off = Math.max(1, Math.round(iw * 0.18));
  const ex = cx - off;
  const eyBase = my + Math.max(1, Math.round(ih * 0.3));

  outer: for (const dy of [0, -1, 1, -2, 2, 3]) {
    for (const dx of [0, -1, 1, -2, 2]) {
      const X = ex + dx;
      const Y = eyBase + dy;
      if (bodyAt(X, Y)) {
        P.setRaw(X, Y, white);
        P.setRaw(w - 1 - X, Y, white);
        if (iw >= 14 && X + 1 < cx) {
          P.setRaw(X + 1, Y, pupil);
          P.setRaw(w - 2 - X, Y, pupil);
        }
        break outer;
      }
    }
  }
  return count;
}

export function randomSprite(): void {
  if (runtimeState.drag) return;
  frames.pause();
  H.push();
  let n = 0;
  let tries = 0;
  do {
    n = genSprite();
    tries++;
  } while (n < Math.max(8, editorState.w * editorState.h * 0.05) && tries < 6);
  C.render();
  C.drawOverlay();
  toast('Случайный спрайт готов ✦', 'success');
  A.rand();
}

function makeExportCanvas(): HTMLCanvasElement {
  const base = document.createElement('canvas');
  base.width = editorState.w;
  base.height = editorState.h;
  base.getContext('2d')?.putImageData(new ImageData(editorState.px, editorState.w, editorState.h), 0, 0);

  const c = document.createElement('canvas');
  c.width = editorState.w * editorState.scale;
  c.height = editorState.h * editorState.scale;
  const x = c.getContext('2d');
  if (x) {
    x.imageSmoothingEnabled = false;
    x.drawImage(base, 0, 0, c.width, c.height);
  }
  return c;
}

function makeSheetCanvas(): {
  c: HTMLCanvasElement;
  scale: number;
  n: number;
} {
  const framesList = editorState.frames && editorState.frames.length ? editorState.frames : [editorState.px];
  const n = framesList.length;
  const scale = Math.max(1, Math.min(editorState.scale, Math.floor(8192 / (editorState.w * n)) || 1));

  const c = document.createElement('canvas');
  c.width = editorState.w * n * scale;
  c.height = editorState.h * scale;
  const x = c.getContext('2d');
  const tmp = document.createElement('canvas');
  tmp.width = editorState.w;
  tmp.height = editorState.h;
  const tx = tmp.getContext('2d');

  if (!x || !tx) return { c, scale, n };
  x.imageSmoothingEnabled = false;
  framesList.forEach((px, i) => {
    tx.putImageData(new ImageData(px, editorState.w, editorState.h), 0, 0);
    x.drawImage(tmp, i * editorState.w * scale, 0, editorState.w * scale, editorState.h * scale);
  });
  return { c, scale, n };
}

function downloadCanvas(c: HTMLCanvasElement, name: string, msg: string): void {
  const save = (url: string): void => {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast(msg, 'success');
    A.ok();
  };

  c.toBlob((b) => {
    if (!b) {
      save(c.toDataURL('image/png'));
      return;
    }
    const u = URL.createObjectURL(b);
    save(u);
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }, 'image/png');
}

export function exportPNG(): void {
  const c = makeExportCanvas();
  const name = 'pixel-lab_' + editorState.w + 'x' + editorState.h + '_x' + editorState.scale + '.png';
  downloadCanvas(c, name, 'PNG ' + c.width + '×' + c.height + ' сохранён');
}

export function exportSheet(): void {
  const { c, scale, n } = makeSheetCanvas();
  const name = 'pixel-lab_sheet_' + n + 'f_' + editorState.w + 'x' + editorState.h + '_x' + scale + '.png';
  downloadCanvas(c, name, 'Спрайт-лист ' + n + ' кадр(ов) сохранён');
}

export async function copy(): Promise<void> {
  try {
    if (!navigator.clipboard || !window.ClipboardItem) throw new Error('no');
    const c = makeExportCanvas();
    const b = await new Promise<Blob | null>((resolve) =>
      c.toBlob(resolve, 'image/png')
    );
    if (!b) throw new Error('blob');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]);
    toast('PNG скопирован в буфер', 'success');
    A.ok();
  } catch {
    toast('Буфер недоступен — используйте «Скачать PNG»', 'warn');
    A.err();
  }
}

export const actions = {
  fill,
  clear,
  randomSprite,
  exportPNG,
  exportSheet,
  copy
};
