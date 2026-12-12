/* Общие типы приложения. */

export type ToolId =
  | 'pencil'
  | 'eraser'
  | 'spray'
  | 'fill'
  | 'picker'
  | 'select'
  | 'wand'
  | 'line'
  | 'rect'
  | 'ellipse';

export type PaletteId = 'sweetie' | 'pico8' | 'gameboy' | 'neon';

export type Cell = [number, number];
export type RGBA = [number, number, number, number];
export type Frame = Uint8ClampedArray<ArrayBuffer>;

/** Прямоугольная область в клетках холста; x/y — левый верхний угол. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Рамка: прямоугольное выделение. */
export interface RectSelection extends Rect {
  kind: 'rect';
}

/** Выделение объекта: маска w*h по границам клеток (1 — выбрано). */
export interface MaskSelection extends Rect {
  kind: 'mask';
  mask: Uint8Array;
}

export type Selection = RectSelection | MaskSelection;

export interface Tool {
  id: ToolId;
  code: string;
  key: string;
  name: string;
  hint: string;
}

export interface Palette {
  name: string;
  colors: string[];
}

export interface Snapshot {
  w: number;
  h: number;
  index: number;
  frames: Frame[];
}

export type DragState =
  | { mode: 'pan'; pid: number; sx: number; sy: number; sl: number; st: number }
  | { mode: 'pick'; pid: number }
  | { mode: 'shape'; pid: number; start: Cell; end: Cell; button: number }
  | { mode: 'draw'; pid: number; last: Cell; color: RGBA }
  | { mode: 'select'; pid: number; start: Cell; end: Cell }
  | {
      mode: 'select-move';
      pid: number;
      start: Cell;
      origin: Selection;
      copy: boolean;
      dx: number;
      dy: number;
    };

/** Плавающее выделение: пиксели подняты с холста, но ещё не зафиксированы. */
export interface FloatState {
  frameIndex: number;
  origin: Rect;
  rect: Rect;
  data: Frame;
  copy: boolean;
  /** Маска объекта относительно origin (null — прямоугольное выделение). */
  mask: Uint8Array | null;
}

export type ToastKind = 'success' | 'warn' | 'danger' | 'info';

export interface ToastItem {
  id: number;
  msg: string;
  type: ToastKind;
}

export type SaveStatus = 'idle' | 'saving' | 'saved';

export interface CanvasRefs {
  art: HTMLCanvasElement;
  ov: HTMLCanvasElement;
  vp: HTMLDivElement;
  wrap: HTMLDivElement;
}
