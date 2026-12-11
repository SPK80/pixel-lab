/* Глобальные горячие клавиши (физические клавиши, не зависят от раскладки). */
import { useEffect } from 'react';
import { editorState, runtimeState } from '../core/state';
import { config } from '../core/config';
import { canvas } from '../core/canvas';
import { audio } from '../core/feedback';
import { util } from '../core/utils';
import { editorActions, useEditor } from '../store/editor';

export function useHotkeys(): void {
  useEffect(() => {
    const isTyping = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      return !!el?.closest?.('input,select,textarea');
    };

    const onKeyDown = (e: KeyboardEvent): void => {
      if (isTyping(e.target)) {
        if (e.key === 'Escape') (e.target as HTMLElement).blur();
        return;
      }

      if (e.key === 'Escape' && useEditor.getState().helpOpen) {
        editorActions.closeHelp();
        return;
      }

      /* Нативный <dialog> сам закрывается по Esc — остальные шорткаты под ним не нужны. */
      if (useEditor.getState().sheetOpen) return;

      const selecting =
        !!runtimeState.selection ||
        !!runtimeState.float ||
        runtimeState.drag?.mode === 'select' ||
        runtimeState.drag?.mode === 'select-move';
      if (e.key === 'Escape' && selecting) {
        editorActions.deselect();
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        if (e.code === 'KeyZ') {
          e.preventDefault();
          e.shiftKey ? editorActions.redo() : editorActions.undo();
        } else if (e.code === 'KeyY') {
          e.preventDefault();
          editorActions.redo();
        } else if (e.code === 'KeyS') {
          e.preventDefault();
          editorActions.exportPNG();
        } else if (e.code === 'KeyC') {
          e.preventDefault();
          editorActions.copySelection();
        } else if (e.code === 'KeyX') {
          e.preventDefault();
          editorActions.cutSelection();
        } else if (e.code === 'KeyV') {
          e.preventDefault();
          editorActions.pasteSelection();
        } else if (e.code === 'KeyA') {
          e.preventDefault();
          editorActions.selectAll();
        }
        return;
      }

      if (runtimeState.drag) return;

      /* Enter завершает перенос так же, как клик вне выделения. */
      if (e.key === 'Enter' && runtimeState.float && !useEditor.getState().helpOpen) {
        e.preventDefault();
        editorActions.finishSelection();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (!runtimeState.spaceHeld) {
          runtimeState.spaceHeld = true;
          canvas.drawOverlay();
          editorActions.sync();
        }
        return;
      }

      if (e.key === '?') {
        editorActions.openHelp();
        return;
      }

      const tool = config.TOOLS.find((t) => t.code === e.code);
      if (tool) {
        editorActions.setTool(tool.id, true);
        return;
      }

      const FK = config.FRAME_KEYS;
      if (e.code === FK.play) {
        editorActions.togglePlay();
        return;
      }
      if (e.code === FK.prev) {
        editorActions.stepFrame(-1);
        return;
      }
      if (e.code === FK.next) {
        editorActions.stepFrame(1);
        return;
      }
      if (e.code === FK.add) {
        editorActions.addFrame(e.shiftKey);
        return;
      }

      switch (e.code) {
        case 'KeyX':
          editorActions.swapColors();
          break;
        case 'KeyM':
          editorActions.toggle('mirrorX');
          break;
        case 'BracketLeft':
          editorActions.setBrush(util.clamp(editorState.brush - 1, 1, 4));
          audio.toggle();
          break;
        case 'BracketRight':
          editorActions.setBrush(util.clamp(editorState.brush + 1, 1, 4));
          audio.toggle();
          break;
        case 'Delete':
          if (!editorActions.deleteSelection()) editorActions.clear();
          break;
        case 'Equal':
        case 'NumpadAdd':
          canvas.setZoom(editorState.zoom * 1.25);
          break;
        case 'Minus':
        case 'NumpadSubtract':
          canvas.setZoom(editorState.zoom / 1.25);
          break;
        case 'Digit0':
        case 'Numpad0':
          canvas.setZoom(1);
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent): void => {
      if (e.code === 'Space' && runtimeState.spaceHeld) {
        runtimeState.spaceHeld = false;
        canvas.drawOverlay();
        editorActions.sync();
      }
    };

    const onBlur = (): void => {
      if (runtimeState.spaceHeld) {
        runtimeState.spaceHeld = false;
        canvas.drawOverlay();
        editorActions.sync();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);
}
