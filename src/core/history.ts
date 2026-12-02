/* История правок: undo/redo. Снимок хранит все кадры. */
import { S, rt } from './state';
import { canvas as C } from './canvas';
import { audio as A } from './feedback';
import { frames } from './frames';
import { notifyUI } from './ui-signal';
import type { Snapshot } from './types';

const snap = (): Snapshot => ({
  w: S.w,
  h: S.h,
  index: S.frameIndex,
  frames: (S.frames && S.frames.length ? S.frames : [S.px]).map((f) => f.slice())
});

export function push(): void {
  rt.undoStack.push(snap());
  if (rt.undoStack.length > 100) rt.undoStack.shift();
  rt.redoStack.length = 0;
  notifyUI();
}

export function applySnap(s: Snapshot): void {
  S.w = s.w;
  S.h = s.h;
  S.frames = s.frames;
  S.frameIndex = Math.min(s.index || 0, S.frames.length - 1);
  S.px = S.frames[S.frameIndex];

  C.rebuild();
  C.computeFit();
  C.render();
  frames.paintAll();
  notifyUI();
}

export function undo(): void {
  if (rt.drag || !rt.undoStack.length) return;
  frames.pause();
  rt.redoStack.push(snap());
  applySnap(rt.undoStack.pop() as Snapshot);
  A.undo();
}

export function redo(): void {
  if (rt.drag || !rt.redoStack.length) return;
  frames.pause();
  rt.undoStack.push(snap());
  applySnap(rt.redoStack.pop() as Snapshot);
  A.redo();
}

export const history = { snap, push, applySnap, undo, redo };
