/* Кадры и анимация: таймлайн, переключение, воспроизведение и призрачный кадр. */
import { editorState, runtimeState } from './state';
import { canvas as C } from './canvas';
import { history as H } from './history';
import { util as U } from './utils';
import { audio as A, toast } from './feedback';
import { config } from './config';
import { notifyUI } from './ui-signal';
import type { Frame } from './types';

const MAX = config.MAX_FRAMES || 32;

const thumbs = new Map<number, HTMLCanvasElement>();
let onionCanvas: HTMLCanvasElement | null = null;
let onionCtx: CanvasRenderingContext2D | null = null;

function blank(): Frame {
  return new Uint8ClampedArray(editorState.w * editorState.h * 4);
}

/** Изображение → RGBA-кадр текущего холста: вписывание по центру без сглаживания. */
function fromImage(image: HTMLImageElement): Frame | null {
  const w = editorState.w;
  const h = editorState.h;
  const iw = Math.max(1, image.naturalWidth || image.width);
  const ih = Math.max(1, image.naturalHeight || image.height);

  const dst = document.createElement('canvas');
  dst.width = w;
  dst.height = h;
  const dctx = dst.getContext('2d', { willReadFrequently: true });
  if (!dctx) return null;
  dctx.imageSmoothingEnabled = false;

  /* Увеличение — только целым множителем, чтобы пиксели оставались ровными. */
  let k = Math.min(w / iw, h / ih);
  if (k >= 1) k = Math.max(1, Math.floor(k));
  const dw = Math.max(1, Math.round(iw * k));
  const dh = Math.max(1, Math.round(ih * k));
  dctx.drawImage(
    image,
    0,
    0,
    iw,
    ih,
    Math.floor((w - dw) / 2),
    Math.floor((h - dh) / 2),
    dw,
    dh
  );

  return dctx.getImageData(0, 0, w, h).data as Frame;
}

function ensure(): void {
  const size = editorState.w * editorState.h * 4;
  let list = Array.isArray(editorState.frames)
    ? editorState.frames.filter((f) => f && f.length === size)
    : [];
  if (!list.length) {
    list = [editorState.px && editorState.px.length === size ? editorState.px : new Uint8ClampedArray(size)];
  }
  if (list.length > MAX) list = list.slice(0, MAX);
  editorState.frames = list;
  editorState.frameIndex = U.clamp(editorState.frameIndex | 0, 0, list.length - 1);
  editorState.px = editorState.frames[editorState.frameIndex];
  editorState.fps = U.clamp(Math.round(editorState.fps) || 8, 1, 24);
  editorState.onion = !!editorState.onion;
}

function paintThumb(i: number): void {
  const cv = thumbs.get(i);
  if (!cv) return;
  if (cv.width !== editorState.w || cv.height !== editorState.h) {
    cv.width = editorState.w;
    cv.height = editorState.h;
  }
  const px = editorState.frames[i];
  if (!px || px.length !== editorState.w * editorState.h * 4) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  ctx.putImageData(new ImageData(px, editorState.w, editorState.h), 0, 0);
}

export function registerThumb(i: number, cv: HTMLCanvasElement): void {
  thumbs.set(i, cv);
  paintThumb(i);
}

export function unregisterThumb(i: number, cv: HTMLCanvasElement): void {
  if (thumbs.get(i) === cv) thumbs.delete(i);
}

export function paintAll(): void {
  for (let i = 0; i < editorState.frames.length; i++) paintThumb(i);
}

export function paintActiveThumb(): void {
  paintThumb(editorState.frameIndex);
}

function show(i: number): void {
  editorState.frameIndex = i;
  editorState.px = editorState.frames[i];
  C.rebuild();
  C.render();
  notifyUI();
}

export function select(i: number, sound = false): void {
  pause();
  ensure();
  i = U.clamp(i | 0, 0, editorState.frames.length - 1);
  if (i === editorState.frameIndex) {
    notifyUI();
    return;
  }
  show(i);
  if (sound) A.tick();
}

export function step(d: number): void {
  select((editorState.frameIndex + d + editorState.frames.length) % editorState.frames.length, true);
}

export function add(copy: boolean): void {
  pause();
  ensure();
  if (editorState.frames.length >= MAX) {
    toast('Максимум ' + MAX + ' кадров', 'warn');
    A.err();
    return;
  }
  H.push();
  const src = copy ? editorState.frames[editorState.frameIndex].slice() : blank();
  editorState.frames.splice(editorState.frameIndex + 1, 0, src);
  editorState.frameIndex++;
  editorState.px = src;
  C.rebuild();
  C.render();
  paintAll();
  A.blip(560, 0.05, 'square', 0.7);
  toast(copy ? 'Кадр дублирован' : 'Кадр добавлен', 'success');
  notifyUI();
}

/** Добавить кадр из изображения после текущего — вместо пустого холста. */
export function addFromImage(image: HTMLImageElement): boolean {
  pause();
  ensure();
  if (editorState.frames.length >= MAX) {
    toast('Максимум ' + MAX + ' кадров', 'warn');
    A.err();
    return false;
  }

  const src = fromImage(image);
  if (!src) {
    toast('Не удалось прочитать изображение', 'danger');
    A.err();
    return false;
  }

  H.push();
  editorState.frames.splice(editorState.frameIndex + 1, 0, src);
  editorState.frameIndex++;
  editorState.px = src;
  C.rebuild();
  C.render();
  paintAll();
  A.blip(620, 0.06, 'square', 0.7);
  toast('Кадр добавлен из файла', 'success');
  notifyUI();
  return true;
}

export function interpolate(count: number): void {
  pause();
  ensure();
  if (editorState.frames.length < 2) {
    toast('Нужно минимум 2 кадра для интерполяции', 'warn');
    A.err();
    return;
  }
  const room = MAX - editorState.frames.length;
  if (room <= 0) {
    toast('Максимум ' + MAX + ' кадров', 'warn');
    A.err();
    return;
  }
  count = U.clamp(Math.round(count) || 1, 1, room);
  H.push();

  const a = editorState.frames[editorState.frameIndex];
  const bIndex = (editorState.frameIndex + 1) % editorState.frames.length;
  const b = editorState.frames[bIndex];
  const mids: Frame[] = [];

  for (let k = 1; k <= count; k++) {
    const t = k / (count + 1);
    const out = new Uint8ClampedArray(a.length);
    for (let i = 0; i < out.length; i += 4) {
      const aa = a[i + 3] / 255;
      const ba = b[i + 3] / 255;
      const oa = aa + (ba - aa) * t;
      if (oa <= 0.001) {
        out[i + 3] = 0;
        continue;
      }
      const ar = a[i] * aa;
      const ag = a[i + 1] * aa;
      const ab = a[i + 2] * aa;
      const br = b[i] * ba;
      const bgc = b[i + 1] * ba;
      const bb = b[i + 2] * ba;
      out[i] = Math.round(U.clamp((ar + (br - ar) * t) / oa, 0, 255));
      out[i + 1] = Math.round(U.clamp((ag + (bgc - ag) * t) / oa, 0, 255));
      out[i + 2] = Math.round(U.clamp((ab + (bb - ab) * t) / oa, 0, 255));
      out[i + 3] = Math.round(U.clamp(oa * 255, 0, 255));
    }
    mids.push(out);
  }

  editorState.frames.splice(editorState.frameIndex + 1, 0, ...mids);
  editorState.frameIndex = editorState.frameIndex + 1;
  editorState.px = editorState.frames[editorState.frameIndex];
  C.rebuild();
  C.render();
  paintAll();
  A.blip(520, 0.06, 'triangle', 0.7);
  A.blip(780, 0.06, 'triangle', 0.5, 0.05);
  toast('Добавлено промежуточных кадров: ' + count, 'success');
  notifyUI();
}

export function remove(): void {
  pause();
  ensure();
  if (editorState.frames.length <= 1) {
    toast('Нельзя удалить единственный кадр', 'warn');
    A.err();
    return;
  }
  H.push();
  editorState.frames.splice(editorState.frameIndex, 1);
  editorState.frameIndex = Math.min(editorState.frameIndex, editorState.frames.length - 1);
  editorState.px = editorState.frames[editorState.frameIndex];
  C.rebuild();
  C.render();
  paintAll();
  A.blip(260, 0.07, 'square', 0.6);
  toast('Кадр удалён · Ctrl+Z — вернуть', 'warn');
  notifyUI();
}

function startTimer(): void {
  clearInterval(runtimeState.playTimer);
  runtimeState.playTimer = window.setInterval(() => {
    if (!runtimeState.playing) return;
    show((editorState.frameIndex + 1) % editorState.frames.length);
  }, 1000 / editorState.fps);
}

export function play(): void {
  if (runtimeState.playing) return;
  ensure();
  if (editorState.frames.length < 2) {
    toast('Для анимации нужно минимум 2 кадра', 'info');
    A.err();
    return;
  }
  runtimeState.playing = true;
  startTimer();
  C.drawOverlay();
  A.blip(660, 0.06, 'square', 0.7);
  notifyUI();
}

export function pause(): void {
  if (!runtimeState.playing) return;
  runtimeState.playing = false;
  clearInterval(runtimeState.playTimer);
  runtimeState.playTimer = 0;
  C.drawOverlay();
  notifyUI();
}

export function toggle(): void {
  runtimeState.playing ? pause() : play();
}

export function setFps(fps: number): void {
  editorState.fps = U.clamp(Math.round(fps) || 8, 1, 24);
  if (runtimeState.playing) startTimer();
  notifyUI();
}

export function resizeAll(nw: number, nh: number): void {
  ensure();
  if (nw === editorState.w && nh === editorState.h) return;

  const ow = editorState.w;
  const oh = editorState.h;
  const ox = Math.floor((nw - ow) / 2);
  const oy = Math.floor((nh - oh) / 2);

  editorState.frames = editorState.frames.map((src) => {
    const np = new Uint8ClampedArray(nw * nh * 4);
    for (let y = 0; y < oh; y++) {
      const ty = y + oy;
      if (ty < 0 || ty >= nh) continue;
      for (let x = 0; x < ow; x++) {
        const tx = x + ox;
        if (tx < 0 || tx >= nw) continue;
        const si = (y * ow + x) * 4;
        const ti = (ty * nw + tx) * 4;
        np[ti] = src[si];
        np[ti + 1] = src[si + 1];
        np[ti + 2] = src[si + 2];
        np[ti + 3] = src[si + 3];
      }
    }
    return np;
  });

  editorState.w = nw;
  editorState.h = nh;
  editorState.px = editorState.frames[editorState.frameIndex];
  notifyUI();
}

export function drawOnion(c: CanvasRenderingContext2D, W: number, H: number): void {
  if (!editorState.onion || runtimeState.playing || editorState.frames.length < 2) return;
  const n = editorState.frames.length;
  const prev = editorState.frames[(editorState.frameIndex - 1 + n) % n];
  if (!prev) return;

  if (!onionCanvas) {
    onionCanvas = document.createElement('canvas');
    onionCtx = onionCanvas.getContext('2d');
  }
  if (!onionCtx) return;
  if (onionCanvas.width !== editorState.w || onionCanvas.height !== editorState.h) {
    onionCanvas.width = editorState.w;
    onionCanvas.height = editorState.h;
  }

  onionCtx.clearRect(0, 0, editorState.w, editorState.h);
  onionCtx.putImageData(new ImageData(prev, editorState.w, editorState.h), 0, 0);

  c.save();
  c.globalAlpha = 0.32;
  c.imageSmoothingEnabled = false;
  c.drawImage(onionCanvas, 0, 0, W, H);
  c.restore();
}

export const frames = {
  ensure,
  select,
  step,
  add,
  addFromImage,
  interpolate,
  remove,
  play,
  pause,
  toggle,
  setFps,
  resizeAll,
  drawOnion,
  registerThumb,
  unregisterThumb,
  paintAll,
  paintActiveThumb
};
