/* Указатель: рисование, фигуры, пипетка, панорамирование, зум колесом. */
import { useEffect } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { editorState, runtimeState } from '../core/state';
import { pixels as P } from '../core/pixels';
import { canvas } from '../core/canvas';
import { history } from '../core/history';
import { colors as Col } from '../core/colors';
import { actions as Act } from '../core/actions';
import { util as U } from '../core/utils';
import { audio as A, toast } from '../core/feedback';
import { frames } from '../core/frames';
import { editorActions } from '../store/editor';
import type { Cell, RGBA } from '../core/types';

function resolveColor(button: number): RGBA {
  if (editorState.tool === 'eraser') return [0, 0, 0, 0];
  return U.hexRgba(button === 2 ? editorState.secondary : editorState.primary);
}

export function useCanvasPointer(
  ovRef: RefObject<HTMLCanvasElement | null>,
  vpRef: RefObject<HTMLDivElement | null>
) {
  function evCell(e: { clientX: number; clientY: number }): Cell {
    const r = ovRef.current?.getBoundingClientRect();
    if (!r) return [0, 0];
    return [
      Math.floor((e.clientX - r.left) / editorState.cell),
      Math.floor((e.clientY - r.top) / editorState.cell)
    ];
  }

  function updCoords(c: Cell | null): void {
    const prev = runtimeState.coords;
    if (c && prev && prev[0] === c[0] && prev[1] === c[1]) return;
    if (!c && !prev) return;
    runtimeState.coords = c;
    editorActions.sync();
  }

  function pickAt(cell: Cell, button: number): void {
    const [x, y] = cell;
    if (!P.inside(x, y)) return;
    const p = P.getPx(x, y);
    if (p[3] === 0) {
      toast('Прозрачная клетка — цвет не изменён', 'info');
      A.err();
      return;
    }
    const hex = U.rgbHex(p[0], p[1], p[2]);
    if (button === 2) Col.setSecondary(hex);
    else Col.setPrimary(hex);
    Col.recentPush(hex);
    A.pick();
  }

  /* колесо и контекстное меню слушаем нативно: нужен passive: false */
  useEffect(() => {
    const vp = vpRef.current;
    if (!vp) return;

    const onContextMenu = (e: Event): void => e.preventDefault();
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      if (runtimeState.drag) return;
      canvas.setZoom(editorState.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX, e.clientY);
    };

    vp.addEventListener('contextmenu', onContextMenu);
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      vp.removeEventListener('contextmenu', onContextMenu);
      vp.removeEventListener('wheel', onWheel);
    };
  }, [vpRef]);

  function onPointerDown(e: ReactPointerEvent<HTMLCanvasElement>): void {
    if (runtimeState.drag) return;
    frames.pause();
    A.actx();

    if (e.button === 1 || runtimeState.spaceHeld) {
      e.preventDefault();
      runtimeState.drag = {
        mode: 'pan',
        pid: e.pointerId,
        sx: e.clientX,
        sy: e.clientY,
        sl: vpRef.current?.scrollLeft ?? 0,
        st: vpRef.current?.scrollTop ?? 0
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      editorActions.sync();
      return;
    }

    if (e.button !== 0 && e.button !== 2) return;

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const cell = evCell(e);
    runtimeState.hover = cell;
    updCoords(cell);

    if (e.altKey || editorState.tool === 'picker') {
      pickAt(cell, e.button);
      runtimeState.drag = { mode: 'pick', pid: e.pointerId };
      canvas.drawOverlay();
      return;
    }

    if (editorState.tool === 'fill') {
      Act.fill(cell[0], cell[1], e.button === 2 ? editorState.secondary : editorState.primary);
      runtimeState.drag = { mode: 'pick', pid: e.pointerId };
      return;
    }

    if (editorState.tool === 'line' || editorState.tool === 'rect' || editorState.tool === 'ellipse') {
      runtimeState.drag = {
        mode: 'shape',
        pid: e.pointerId,
        start: cell,
        end: cell,
        button: e.button
      };
      A.tick();
      canvas.drawOverlay();
      return;
    }

    history.push();
    runtimeState.drag = {
      mode: 'draw',
      pid: e.pointerId,
      last: cell,
      color: resolveColor(e.button)
    };
    if (editorState.tool === 'spray') P.sprayAt(cell[0], cell[1], runtimeState.drag.color);
    else P.plotBrush(cell[0], cell[1], runtimeState.drag.color);
    if (editorState.tool !== 'eraser') {
      Col.recentPush(e.button === 2 ? editorState.secondary : editorState.primary);
    }
    canvas.render();
    canvas.drawOverlay();
    A.tick();
  }

  function onPointerMove(e: ReactPointerEvent<HTMLCanvasElement>): void {
    const cell = evCell(e);
    runtimeState.hover = cell;
    updCoords(cell);
    if (!runtimeState.drag) {
      canvas.drawOverlay();
      return;
    }
    if (e.pointerId !== runtimeState.drag.pid) return;

    if (runtimeState.drag.mode === 'pan') {
      const vp = vpRef.current;
      if (vp) {
        vp.scrollLeft = runtimeState.drag.sl - (e.clientX - runtimeState.drag.sx);
        vp.scrollTop = runtimeState.drag.st - (e.clientY - runtimeState.drag.sy);
      }
      return;
    }

    if (runtimeState.drag.mode === 'draw') {
      if (editorState.tool === 'spray') {
        P.sprayAt(cell[0], cell[1], runtimeState.drag.color);
      } else {
        for (const [x, y] of P.lineCells(
          runtimeState.drag.last[0],
          runtimeState.drag.last[1],
          cell[0],
          cell[1]
        )) {
          P.plotBrush(x, y, runtimeState.drag.color);
        }
      }
      runtimeState.drag.last = cell;
      canvas.render();
    } else if (runtimeState.drag.mode === 'shape') {
      runtimeState.drag.end = cell;
    }
    canvas.drawOverlay();
  }

  function endPointer(e: ReactPointerEvent<HTMLCanvasElement>): void {
    if (!runtimeState.drag || e.pointerId !== runtimeState.drag.pid) return;

    if (runtimeState.drag.mode === 'shape') {
      history.push();
      const hex = runtimeState.drag.button === 2 ? editorState.secondary : editorState.primary;
      const col = U.hexRgba(hex);
      for (const [x, y] of P.expandCells(
        P.shapeCells(editorState.tool, runtimeState.drag.start, runtimeState.drag.end)
      )) {
        P.setRaw(x, y, col);
      }
      Col.recentPush(hex);
      canvas.render();
      A.blip(660, 0.05, 'square', 0.6);
    }

    runtimeState.drag = null;
    canvas.drawOverlay();
    editorActions.sync();
  }

  function onPointerCancel(e: ReactPointerEvent<HTMLCanvasElement>): void {
    if (runtimeState.drag && e.pointerId === runtimeState.drag.pid) {
      runtimeState.drag = null;
      canvas.drawOverlay();
      editorActions.sync();
    }
  }

  function onPointerLeave(): void {
    if (!runtimeState.drag) {
      runtimeState.hover = null;
      updCoords(null);
      canvas.drawOverlay();
    }
  }

  return { onPointerDown, onPointerMove, endPointer, onPointerCancel, onPointerLeave };
}
