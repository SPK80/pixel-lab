/* Выбор инструмента. */
import { editorState, runtimeState } from './state';
import { canvas as C } from './canvas';
import { commitFloat } from './selection';
import { queueSave } from './storage';
import { audio as A } from './feedback';
import { config } from './config';
import { notifyUI } from './ui-signal';
import type { ToolId } from './types';

export function selectTool(id: ToolId, sound = false): void {
  /* Выделение живёт только вместе с инструментами выделения: перенос фиксируем. */
  if (id !== 'select' && id !== 'wand') {
    if (runtimeState.float) commitFloat();
    runtimeState.selection = null;
  }
  editorState.tool = id;
  const t = config.TOOLS.find((tool) => tool.id === id);
  C.drawOverlay();
  queueSave();
  notifyUI();
  if (sound && t) A.blip(300 + config.TOOLS.indexOf(t) * 60, 0.05, 'square', 0.6);
}

export const tools = { selectTool };
