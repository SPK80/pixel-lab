/* Кадры и анимация: таймлайн, переключение, воспроизведение и призрачный кадр. */
import { S, rt } from './state';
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
  return new Uint8ClampedArray(S.w * S.h * 4);
}

function ensure(): void {
  const size = S.w * S.h * 4;
  let list = Array.isArray(S.frames)
    ? S.frames.filter((f) => f && f.length === size)
    : [];
  if (!list.length) {
    list = [S.px && S.px.length === size ? S.px : new Uint8ClampedArray(size)];
  }
  if (list.length > MAX) list = list.slice(0, MAX);
  S.frames = list;
  S.frameIndex = U.clamp(S.frameIndex | 0, 0, list.length - 1);
  S.px = S.frames[S.frameIndex];
  S.fps = U.clamp(Math.round(S.fps) || 8, 1, 24);
  S.onion = !!S.onion;
}

function paintThumb(i: number): void {
  const cv = thumbs.get(i);
  if (!cv) return;
  if (cv.width !== S.w || cv.height !== S.h) {
    cv.width = S.w;
    cv.height = S.h;
  }
  const px = S.frames[i];
  if (!px || px.length !== S.w * S.h * 4) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  ctx.putImageData(new ImageData(px, S.w, S.h), 0, 0);
}

export function registerThumb(i: number, cv: HTMLCanvasElement): void {
  thumbs.set(i, cv);
  paintThumb(i);
}

export function unregisterThumb(i: number, cv: HTMLCanvasElement): void {
  if (thumbs.get(i) === cv) thumbs.delete(i);
}

export function paintAll(): void {
  for (let i = 0; i < S.frames.length; i++) paintThumb(i);
}

export function paintActiveThumb(): void {
  paintThumb(S.frameIndex);
}

function show(i: number): void {
  S.frameIndex = i;
  S.px = S.frames[i];
  C.rebuild();
  C.render();
  notifyUI();
}

export function select(i: number, sound = false): void {
  pause();
  ensure();
  i = U.clamp(i | 0, 0, S.frames.length - 1);
  if (i === S.frameIndex) {
    notifyUI();
    return;
  }
  show(i);
  if (sound) A.tick();
}

export function step(d: number): void {
  select((S.frameIndex + d + S.frames.length) % S.frames.length, true);
}

export function add(copy: boolean): void {
  pause();
  ensure();
  if (S.frames.length >= MAX) {
    toast('Максимум ' + MAX + ' кадров', 'warn');
    A.err();
    return;
  }
  H.push();
  const src = copy ? S.frames[S.frameIndex].slice() : blank();
  S.frames.splice(S.frameIndex + 1, 0, src);
  S.frameIndex++;
  S.px = src;
  C.rebuild();
  C.render();
  paintAll();
  A.blip(560, 0.05, 'square', 0.7);
  toast(copy ? 'Кадр дублирован' : 'Кадр добавлен', 'success');
  notifyUI();
}

export function remove(): void {
  pause();
  ensure();
  if (S.frames.length <= 1) {
    toast('Нельзя удалить единственный кадр', 'warn');
    A.err();
    return;
  }
  H.push();
  S.frames.splice(S.frameIndex, 1);
  S.frameIndex = Math.min(S.frameIndex, S.frames.length - 1);
  S.px = S.frames[S.frameIndex];
  C.rebuild();
  C.render();
  paintAll();
  A.blip(260, 0.07, 'square', 0.6);
  toast('Кадр удалён · Ctrl+Z — вернуть', 'warn');
  notifyUI();
}

function startTimer(): void {
  clearInterval(rt.playTimer);
  rt.playTimer = window.setInterval(() => {
    if (!rt.playing) return;
    show((S.frameIndex + 1) % S.frames.length);
  }, 1000 / S.fps);
}

export function play(): void {
  if (rt.playing) return;
  ensure();
  if (S.frames.length < 2) {
    toast('Для анимации нужно минимум 2 кадра', 'info');
    A.err();
    return;
  }
  rt.playing = true;
  startTimer();
  C.drawOverlay();
  A.blip(660, 0.06, 'square', 0.7);
  notifyUI();
}

export function pause(): void {
  if (!rt.playing) return;
  rt.playing = false;
  clearInterval(rt.playTimer);
  rt.playTimer = 0;
  C.drawOverlay();
  notifyUI();
}

export function toggle(): void {
  rt.playing ? pause() : play();
}

export function setFps(fps: number): void {
  S.fps = U.clamp(Math.round(fps) || 8, 1, 24);
  if (rt.playing) startTimer();
  notifyUI();
}

export function resizeAll(nw: number, nh: number): void {
  ensure();
  if (nw === S.w && nh === S.h) return;

  const ow = S.w;
  const oh = S.h;
  const ox = Math.floor((nw - ow) / 2);
  const oy = Math.floor((nh - oh) / 2);

  S.frames = S.frames.map((src) => {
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

  S.w = nw;
  S.h = nh;
  S.px = S.frames[S.frameIndex];
  notifyUI();
}

export function drawOnion(c: CanvasRenderingContext2D, W: number, H: number): void {
  if (!S.onion || rt.playing || S.frames.length < 2) return;
  const n = S.frames.length;
  const prev = S.frames[(S.frameIndex - 1 + n) % n];
  if (!prev) return;

  if (!onionCanvas) {
    onionCanvas = document.createElement('canvas');
    onionCtx = onionCanvas.getContext('2d');
  }
  if (!onionCtx) return;
  if (onionCanvas.width !== S.w || onionCanvas.height !== S.h) {
    onionCanvas.width = S.w;
    onionCanvas.height = S.h;
  }

  onionCtx.clearRect(0, 0, S.w, S.h);
  onionCtx.putImageData(new ImageData(prev, S.w, S.h), 0, 0);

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
