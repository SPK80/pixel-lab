/* Общие типы приложения. */

export type ToolId =
  | 'pencil'
  | 'eraser'
  | 'spray'
  | 'fill'
  | 'picker'
  | 'line'
  | 'rect'
  | 'ellipse';

export type PaletteId = 'sweetie' | 'pico8' | 'gameboy' | 'neon';

export type Cell = [number, number];
export type RGBA = [number, number, number, number];
export type Frame = Uint8ClampedArray<ArrayBuffer>;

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
  | { mode: 'draw'; pid: number; last: Cell; color: RGBA };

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
