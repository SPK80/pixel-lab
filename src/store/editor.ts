/* UI-состояние: проекция императивного ядра (editorState/runtimeState) для React-компонентов. */
import { create } from 'zustand';
import { editorState, runtimeState } from '../core/state';
import { storage } from '../core/storage';
import { actions } from '../core/actions';
import { canvas } from '../core/canvas';
import { colors } from '../core/colors';
import { frames } from '../core/frames';
import { history } from '../core/history';
import { selection as Sel } from '../core/selection';
import { tools } from '../core/tools';
import { audio } from '../core/feedback';
import { sheet } from '../core/sheet';
import { util } from '../core/utils';
import { notifyUI } from '../core/ui-signal';
import type { SheetImportResult, SheetMode, SheetSlice } from '../core/sheet';
import type {
  Cell,
  PaletteId,
  Rect,
  SaveStatus,
  ToolId
} from '../core/types';

export interface EditorState {
  tool: ToolId;
  primary: string;
  secondary: string;
  recent: string[];
  palette: PaletteId;
  brush: number;
  zoom: number;
  grid: boolean;
  checker: boolean;
  mirrorX: boolean;
  mirrorY: boolean;
  shapeFill: boolean;
  fps: number;
  onion: boolean;
  sound: boolean;
  scale: number;
  w: number;
  h: number;
  frameIndex: number;
  framesCount: number;
  playing: boolean;
  spaceHeld: boolean;
  panning: boolean;
  canUndo: boolean;
  canRedo: boolean;
  coords: Cell | null;
  selection: Rect | null;
  saveStatus: SaveStatus;
  savedAt: number;
  helpOpen: boolean;
  sheetOpen: boolean;
}

/* Состояние, которым владеет только React-слой. */
let helpOpen = false;
let sheetOpen = false;

function project(): EditorState {
  return {
    tool: editorState.tool,
    primary: editorState.primary,
    secondary: editorState.secondary,
    recent: [...editorState.recent],
    palette: editorState.palette,
    brush: editorState.brush,
    zoom: editorState.zoom,
    grid: editorState.grid,
    checker: editorState.checker,
    mirrorX: editorState.mirrorX,
    mirrorY: editorState.mirrorY,
    shapeFill: editorState.shapeFill,
    fps: editorState.fps,
    onion: editorState.onion,
    sound: editorState.sound,
    scale: editorState.scale,
    w: editorState.w,
    h: editorState.h,
    frameIndex: editorState.frameIndex,
    framesCount: editorState.frames.length,
    playing: runtimeState.playing,
    spaceHeld: runtimeState.spaceHeld,
    panning: runtimeState.drag?.mode === 'pan',
    canUndo: runtimeState.undoStack.length > 0,
    canRedo: runtimeState.redoStack.length > 0,
    coords: runtimeState.coords ? ([runtimeState.coords[0], runtimeState.coords[1]] as Cell) : null,
    selection: Sel.bounds(runtimeState.selection),
    saveStatus: storage.status,
    savedAt: storage.savedAt,
    helpOpen,
    sheetOpen
  };
}

export const useEditor = create<EditorState>(() => project());

/** Синхронизировать React-слой с текущими editorState/runtimeState. */
export function syncEditor(): void {
  useEditor.setState(project());
}

type BoolKey = 'grid' | 'checker' | 'mirrorX' | 'mirrorY' | 'shapeFill' | 'onion';

/** Зафиксировать плавающее выделение перед операцией, которая меняет холст/кадры. */
function commitSelection(): void {
  if (runtimeState.float) Sel.commitFloat();
}

function resizeCanvas(nw: number, nh: number): void {
  const w = util.clamp(Math.round(nw) || editorState.w, 4, 64);
  const h = util.clamp(Math.round(nh) || editorState.h, 4, 64);
  if (w === editorState.w && h === editorState.h) {
    syncEditor();
    return;
  }
  commitSelection();
  frames.pause();
  history.push();
  frames.resizeAll(w, h);
  canvas.rebuild();
  canvas.computeFit();
  canvas.render();
  audio.toggle();
  syncEditor();
}

export const editorActions = {
  setTool(id: ToolId, sound = true): void {
    tools.selectTool(id, sound);
  },

  setPrimary(hex: string, remember = false): void {
    colors.setPrimary(hex);
    if (remember) colors.recentPush(hex);
  },

  setSecondary(hex: string): void {
    colors.setSecondary(hex);
  },

  swapColors(): void {
    colors.swapColors();
  },

  pushRecent(hex: string): void {
    colors.recentPush(hex);
  },

  /** Выбрать цвет из палитры или «Недавних»: ПКМ — вторичный. */
  pickColor(hex: string, secondary = false): void {
    if (secondary) {
      colors.setSecondary(hex);
    } else {
      colors.setPrimary(hex);
      colors.recentPush(hex);
    }
    audio.pick();
  },

  setPalette(id: PaletteId): void {
    editorState.palette = id;
    audio.toggle();
    storage.queue();
    syncEditor();
  },

  setBrush(n: number): void {
    editorState.brush = util.clamp(Math.round(n), 1, 4);
    canvas.drawOverlay();
    storage.queue();
    syncEditor();
  },

  setZoom(z: number, cx?: number, cy?: number): void {
    canvas.setZoom(z, cx, cy);
  },

  zoomIn(): void {
    canvas.setZoom(editorState.zoom * 1.25);
    audio.toggle();
  },

  zoomOut(): void {
    canvas.setZoom(editorState.zoom / 1.25);
    audio.toggle();
  },

  zoomFit(): void {
    canvas.setZoom(1);
    audio.toggle();
  },

  toggle(key: BoolKey): void {
    editorState[key] = !editorState[key];
    if (key === 'grid' || key === 'mirrorX' || key === 'mirrorY' || key === 'onion') {
      canvas.drawOverlay();
    }
    audio.toggle();
    storage.queue();
    syncEditor();
  },

  setOnion(value: boolean): void {
    editorState.onion = value;
    canvas.drawOverlay();
    audio.toggle();
    storage.queue();
    syncEditor();
  },

  setSound(value: boolean): void {
    editorState.sound = value;
    if (value) audio.toggle();
    storage.queue();
    syncEditor();
  },

  setScale(value: number): void {
    editorState.scale = value;
    audio.toggle();
    storage.queue();
    syncEditor();
  },

  setFps(value: number): void {
    frames.setFps(value);
    storage.queue();
  },

  resize: resizeCanvas,

  undo(): void {
    history.undo();
  },

  redo(): void {
    history.redo();
  },

  selectFrame(index: number): void {
    commitSelection();
    frames.select(index, true);
  },

  stepFrame(delta: number): void {
    commitSelection();
    frames.step(delta);
  },

  addFrame(copy = false): void {
    commitSelection();
    frames.add(copy);
  },

  addFrameFromImage(image: HTMLImageElement): boolean {
    commitSelection();
    return frames.addFromImage(image);
  },

  interpolateFrames(count = 1): void {
    commitSelection();
    frames.interpolate(count);
  },

  removeFrame(): void {
    commitSelection();
    frames.remove();
  },

  togglePlay(): void {
    commitSelection();
    frames.toggle();
  },

  /** Очистить кадр вместе с выделением и плавающим слоем. */
  clear(): void {
    commitSelection();
    actions.clear();
    Sel.deselect();
  },

  selectAll(): void {
    Sel.selectAll();
  },

  deselect(): void {
    Sel.deselect();
  },

  /** Завершить перенос (Enter): зафиксировать слой и снять рамку. */
  finishSelection(): void {
    Sel.finish();
  },

  /** Удалить пиксели выделения; false — если выделения нет (тогда Delete чистит кадр). */
  deleteSelection(): boolean {
    return Sel.deleteSelected();
  },

  cutSelection(): void {
    Sel.cut();
  },

  copySelection(): void {
    Sel.copy();
  },

  pasteSelection(): void {
    Sel.paste();
  },

  randomSprite(): void {
    commitSelection();
    actions.randomSprite();
  },

  exportPNG(): void {
    commitSelection();
    actions.exportPNG();
  },

  exportSheet(columns: number, gap: number, scale: number): void {
    commitSelection();
    actions.exportSheet(columns, gap, scale);
  },

  exportSheetJSON(columns: number, gap: number, scale: number): void {
    commitSelection();
    actions.exportSheetJSON(columns, gap, scale);
  },

  openSheet(): void {
    sheetOpen = true;
    syncEditor();
  },

  closeSheet(): void {
    sheetOpen = false;
    syncEditor();
  },

  importSheet(image: HTMLImageElement, slice: SheetSlice, mode: SheetMode): SheetImportResult {
    commitSelection();
    return sheet.importSheet(image, slice, mode);
  },

  copy(): void {
    void actions.copy();
  },

  openHelp(): void {
    helpOpen = true;
    syncEditor();
  },

  closeHelp(): void {
    helpOpen = false;
    syncEditor();
  },

  toggleHelp(): void {
    helpOpen = !helpOpen;
    syncEditor();
  },

  /** Обновить React-слой после ручных изменений editorState/runtimeState. */
  sync(): void {
    syncEditor();
  },

  /** Уведомить подписчиков (используется хуками указателя и клавиатуры). */
  notify(): void {
    notifyUI();
  }
};
