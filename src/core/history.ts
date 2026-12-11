/* История правок: undo/redo. Снимок хранит все кадры. */
import { editorState, runtimeState } from './state';
import { canvas as C } from './canvas';
import { audio as A } from './feedback';
import { frames } from './frames';
import { cancelFloat } from './selection';
import { notifyUI } from './ui-signal';
import type { Snapshot } from './types';

const snap = (): Snapshot => ({
  w: editorState.w,
  h: editorState.h,
  index: editorState.frameIndex,
  frames: (editorState.frames && editorState.frames.length ? editorState.frames : [editorState.px]).map((f) => f.slice())
});

export function push(): void {
  runtimeState.undoStack.push(snap());
  if (runtimeState.undoStack.length > 100) runtimeState.undoStack.shift();
  runtimeState.redoStack.length = 0;
  notifyUI();
}

export function applySnap(s: Snapshot): void {
  /* Снимок не хранит выделение: после undo/redo рамка не должна висеть над старым местом. */
  runtimeState.float = null;
  runtimeState.selection = null;

  editorState.w = s.w;
  editorState.h = s.h;
  editorState.frames = s.frames;
  editorState.frameIndex = Math.min(s.index || 0, editorState.frames.length - 1);
  editorState.px = editorState.frames[editorState.frameIndex];

  C.rebuild();
  C.computeFit();
  C.render();
  frames.paintAll();
  notifyUI();
}

export function undo(): void {
  if (runtimeState.drag) return;
  /* Незафиксированный перенос отменяется первым и не трогает холст. */
  if (cancelFloat()) return;
  if (!runtimeState.undoStack.length) return;
  frames.pause();
  runtimeState.redoStack.push(snap());
  applySnap(runtimeState.undoStack.pop() as Snapshot);
  A.undo();
}

export function redo(): void {
  if (runtimeState.drag) return;
  if (cancelFloat()) return;
  if (!runtimeState.redoStack.length) return;
  frames.pause();
  runtimeState.undoStack.push(snap());
  applySnap(runtimeState.redoStack.pop() as Snapshot);
  A.redo();
}

export const history = { snap, push, applySnap, undo, redo };
