/* Автосохранение в localStorage и восстановление состояния (кадры + настройки). */
import { config } from './config';
import { S, rt } from './state';
import { util } from './utils';
import { notifyUI } from './ui-signal';
import type { Frame, SaveStatus } from './types';

const KEY = config.LSKEY;
const V = 2;

interface SnapshotData {
  v?: number;
  w?: number;
  h?: number;
  frames?: unknown;
  frameIndex?: number;
  data?: string;
  fps?: number;
  onion?: boolean;
  tool?: string;
  primary?: string;
  secondary?: string;
  brush?: number;
  grid?: boolean;
  checker?: boolean;
  mirrorX?: boolean;
  mirrorY?: boolean;
  shapeFill?: boolean;
  sound?: boolean;
  scale?: number;
  palette?: string;
  recent?: unknown;
}

function frameList(): Frame[] {
  return S.frames && S.frames.length ? S.frames : [S.px];
}

function doSave(): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        v: V,
        w: S.w,
        h: S.h,
        frames: frameList().map((f) => util.b64(f)),
        frameIndex: S.frameIndex,
        fps: S.fps,
        onion: S.onion,
        tool: S.tool,
        primary: S.primary,
        secondary: S.secondary,
        brush: S.brush,
        grid: S.grid,
        checker: S.checker,
        mirrorX: S.mirrorX,
        mirrorY: S.mirrorY,
        shapeFill: S.shapeFill,
        sound: S.sound,
        scale: S.scale,
        palette: S.palette,
        recent: S.recent
      })
    );
    storage.status = 'saved';
    storage.savedAt = performance.now();
    notifyUI();
  } catch {
    /* приватный режим или переполнение — молча пропускаем */
  }
}

export function queueSave(): void {
  clearTimeout(rt.saveTimer);
  rt.saveTimer = window.setTimeout(doSave, 500);
  if (storage.status === 'saved' || storage.status === 'idle') {
    storage.status = 'saving';
    notifyUI();
  }
}

export function loadState(): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const d = JSON.parse(raw) as SnapshotData;
    if (
      (d.v !== 1 && d.v !== 2) ||
      !Number.isInteger(d.w) ||
      !Number.isInteger(d.h) ||
      (d.w as number) < 4 ||
      (d.w as number) > 64 ||
      (d.h as number) < 4 ||
      (d.h as number) > 64
    ) {
      return false;
    }

    const w = d.w as number;
    const h = d.h as number;
    let frames: Frame[] | null = null;
    let index = 0;

    if (d.v === 2 && Array.isArray(d.frames) && d.frames.length) {
      if (d.frames.length > config.MAX_FRAMES) return false;
      frames = [];
      for (const item of d.frames) {
        if (typeof item !== 'string') return false;
        const px = util.unb64(item);
        if (px.length !== w * h * 4) return false;
        frames.push(px);
      }
      index = util.clamp(d.frameIndex ?? 0, 0, frames.length - 1);
    } else {
      const px = util.unb64(d.data ?? '');
      if (px.length !== w * h * 4) return false;
      frames = [px];
    }

    S.w = w;
    S.h = h;
    S.frames = frames;
    S.frameIndex = index;
    S.px = frames[index];
    S.fps = util.clamp(Math.round(d.fps ?? 8) || 8, 1, 24);
    S.onion = !!d.onion;
    if (d.palette && config.PALETTES[d.palette as keyof typeof config.PALETTES]) {
      S.palette = d.palette as typeof S.palette;
    }
    if (typeof d.primary === 'string' && /^#[0-9a-f]{6}$/.test(d.primary)) S.primary = d.primary;
    if (typeof d.secondary === 'string' && /^#[0-9a-f]{6}$/.test(d.secondary)) S.secondary = d.secondary;
    if (typeof d.tool === 'string' && config.TOOLS.some((t) => t.id === d.tool)) {
      S.tool = d.tool as typeof S.tool;
    }
    S.brush = util.clamp(d.brush || 1, 1, 4);
    S.grid = d.grid !== false;
    S.checker = d.checker !== false;
    S.mirrorX = !!d.mirrorX;
    S.mirrorY = !!d.mirrorY;
    S.shapeFill = !!d.shapeFill;
    S.sound = d.sound !== false;
    S.scale = [1, 4, 8, 16].includes(d.scale as number) ? (d.scale as number) : 8;
    if (Array.isArray(d.recent)) {
      S.recent = d.recent
        .filter((c): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/.test(c))
        .slice(0, 10);
    }
    return true;
  } catch {
    return false;
  }
}

/* Статус сохранения читает React-слой, методы вызывает UI. */
export const storage = {
  status: 'idle' as SaveStatus,
  savedAt: 0,
  save: doSave,
  queue: queueSave,
  load: loadState
};
