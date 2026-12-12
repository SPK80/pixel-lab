/* Состояние приложения и рантайм (стек истории, указатель, кэш DPR). */
import type {
  Cell,
  DragState,
  FloatState,
  Frame,
  PaletteId,
  Selection,
  Snapshot,
  ToolId
} from './types';

export const editorState = {
  w: 32,
  h: 32,
  px: new Uint8ClampedArray(32 * 32 * 4) as Frame,
  img: null as ImageData | null,

  frames: [] as Frame[],
  frameIndex: 0,
  fps: 8,
  onion: false,

  tool: 'pencil' as ToolId,
  primary: '#73eff7',
  secondary: '#1a1c2c',
  brush: 1,
  zoom: 1,
  grid: true,
  checker: true,
  mirrorX: false,
  mirrorY: false,
  shapeFill: false,
  sound: true,
  scale: 8,
  palette: 'sweetie' as PaletteId,

  recent: ['#73eff7', '#a7f070', '#ffcd75', '#b13e53', '#41a6f6'] as string[],

  fitCell: 12,
  cell: 12
};

export const runtimeState = {
  undoStack: [] as Snapshot[],
  redoStack: [] as Snapshot[],
  drag: null as DragState | null,
  hover: null as Cell | null,
  spaceHeld: false,
  playing: false,
  playTimer: 0,
  ovDpr: 1,
  saveTimer: 0,
  coords: null as Cell | null,

  /* Выделение и внутренний буфер живут только в сессии. */
  selection: null as Selection | null,
  float: null as FloatState | null,
  clipboard: null as
    | { x: number; y: number; w: number; h: number; data: Frame; mask: Uint8Array | null }
    | null
};
