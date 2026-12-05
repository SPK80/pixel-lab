/* Автосохранение в localStorage и восстановление состояния (кадры + настройки). */
import { config } from './config';
import { editorState, runtimeState } from './state';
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
  return editorState.frames && editorState.frames.length ? editorState.frames : [editorState.px];
}

function doSave(): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        v: V,
        w: editorState.w,
        h: editorState.h,
        frames: frameList().map((f) => util.b64(f)),
        frameIndex: editorState.frameIndex,
        fps: editorState.fps,
        onion: editorState.onion,
        tool: editorState.tool,
        primary: editorState.primary,
        secondary: editorState.secondary,
        brush: editorState.brush,
        grid: editorState.grid,
        checker: editorState.checker,
        mirrorX: editorState.mirrorX,
        mirrorY: editorState.mirrorY,
        shapeFill: editorState.shapeFill,
        sound: editorState.sound,
        scale: editorState.scale,
        palette: editorState.palette,
        recent: editorState.recent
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
  clearTimeout(runtimeState.saveTimer);
  runtimeState.saveTimer = window.setTimeout(doSave, 500);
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

    editorState.w = w;
    editorState.h = h;
    editorState.frames = frames;
    editorState.frameIndex = index;
    editorState.px = frames[index];
    editorState.fps = util.clamp(Math.round(d.fps ?? 8) || 8, 1, 24);
    editorState.onion = !!d.onion;
    if (d.palette && config.PALETTES[d.palette as keyof typeof config.PALETTES]) {
      editorState.palette = d.palette as typeof editorState.palette;
    }
    if (typeof d.primary === 'string' && /^#[0-9a-f]{6}$/.test(d.primary)) editorState.primary = d.primary;
    if (typeof d.secondary === 'string' && /^#[0-9a-f]{6}$/.test(d.secondary)) editorState.secondary = d.secondary;
    if (typeof d.tool === 'string' && config.TOOLS.some((t) => t.id === d.tool)) {
      editorState.tool = d.tool as typeof editorState.tool;
    }
    editorState.brush = util.clamp(d.brush || 1, 1, 4);
    editorState.grid = d.grid !== false;
    editorState.checker = d.checker !== false;
    editorState.mirrorX = !!d.mirrorX;
    editorState.mirrorY = !!d.mirrorY;
    editorState.shapeFill = !!d.shapeFill;
    editorState.sound = d.sound !== false;
    editorState.scale = [1, 4, 8, 16].includes(d.scale as number) ? (d.scale as number) : 8;
    if (Array.isArray(d.recent)) {
      editorState.recent = d.recent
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
