/* Указатель: рисование, фигуры, пипетка, панорамирование, зум колесом. */
import { useEffect } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { S, rt } from '../core/state';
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
  if (S.tool === 'eraser') return [0, 0, 0, 0];
  return U.hexRgba(button === 2 ? S.secondary : S.primary);
}

export function useCanvasPointer(
  ovRef: RefObject<HTMLCanvasElement | null>,
  vpRef: RefObject<HTMLDivElement | null>
) {
  function evCell(e: { clientX: number; clientY: number }): Cell {
    const r = ovRef.current?.getBoundingClientRect();
    if (!r) return [0, 0];
    return [
      Math.floor((e.clientX - r.left) / S.cell),
      Math.floor((e.clientY - r.top) / S.cell)
    ];
  }

  function updCoords(c: Cell | null): void {
    const prev = rt.coords;
    if (c && prev && prev[0] === c[0] && prev[1] === c[1]) return;
    if (!c && !prev) return;
    rt.coords = c;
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
      if (rt.drag) return;
      canvas.setZoom(S.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX, e.clientY);
    };

    vp.addEventListener('contextmenu', onContextMenu);
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      vp.removeEventListener('contextmenu', onContextMenu);
      vp.removeEventListener('wheel', onWheel);
    };
  }, [vpRef]);

  function onPointerDown(e: ReactPointerEvent<HTMLCanvasElement>): void {
    if (rt.drag) return;
    frames.pause();
    A.actx();

    if (e.button === 1 || rt.spaceHeld) {
      e.preventDefault();
      rt.drag = {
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
    rt.hover = cell;
    updCoords(cell);

    if (e.altKey || S.tool === 'picker') {
      pickAt(cell, e.button);
      rt.drag = { mode: 'pick', pid: e.pointerId };
      canvas.drawOverlay();
      return;
    }

    if (S.tool === 'fill') {
      Act.fill(cell[0], cell[1], e.button === 2 ? S.secondary : S.primary);
      rt.drag = { mode: 'pick', pid: e.pointerId };
      return;
    }

    if (S.tool === 'line' || S.tool === 'rect' || S.tool === 'ellipse') {
      rt.drag = {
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
    rt.drag = {
      mode: 'draw',
      pid: e.pointerId,
      last: cell,
      color: resolveColor(e.button)
    };
    if (S.tool === 'spray') P.sprayAt(cell[0], cell[1], rt.drag.color);
    else P.plotBrush(cell[0], cell[1], rt.drag.color);
    if (S.tool !== 'eraser') {
      Col.recentPush(e.button === 2 ? S.secondary : S.primary);
    }
    canvas.render();
    canvas.drawOverlay();
    A.tick();
  }

  function onPointerMove(e: ReactPointerEvent<HTMLCanvasElement>): void {
    const cell = evCell(e);
    rt.hover = cell;
    updCoords(cell);
    if (!rt.drag) {
      canvas.drawOverlay();
      return;
    }
    if (e.pointerId !== rt.drag.pid) return;

    if (rt.drag.mode === 'pan') {
      const vp = vpRef.current;
      if (vp) {
        vp.scrollLeft = rt.drag.sl - (e.clientX - rt.drag.sx);
        vp.scrollTop = rt.drag.st - (e.clientY - rt.drag.sy);
      }
      return;
    }

    if (rt.drag.mode === 'draw') {
      if (S.tool === 'spray') {
        P.sprayAt(cell[0], cell[1], rt.drag.color);
      } else {
        for (const [x, y] of P.lineCells(
          rt.drag.last[0],
          rt.drag.last[1],
          cell[0],
          cell[1]
        )) {
          P.plotBrush(x, y, rt.drag.color);
        }
      }
      rt.drag.last = cell;
      canvas.render();
    } else if (rt.drag.mode === 'shape') {
      rt.drag.end = cell;
    }
    canvas.drawOverlay();
  }

  function endPointer(e: ReactPointerEvent<HTMLCanvasElement>): void {
    if (!rt.drag || e.pointerId !== rt.drag.pid) return;

    if (rt.drag.mode === 'shape') {
      history.push();
      const hex = rt.drag.button === 2 ? S.secondary : S.primary;
      const col = U.hexRgba(hex);
      for (const [x, y] of P.expandCells(
        P.shapeCells(S.tool, rt.drag.start, rt.drag.end)
      )) {
        P.setRaw(x, y, col);
      }
      Col.recentPush(hex);
      canvas.render();
      A.blip(660, 0.05, 'square', 0.6);
    }

    rt.drag = null;
    canvas.drawOverlay();
    editorActions.sync();
  }

  function onPointerCancel(e: ReactPointerEvent<HTMLCanvasElement>): void {
    if (rt.drag && e.pointerId === rt.drag.pid) {
      rt.drag = null;
      canvas.drawOverlay();
      editorActions.sync();
    }
  }

  function onPointerLeave(): void {
    if (!rt.drag) {
      rt.hover = null;
      updCoords(null);
      canvas.drawOverlay();
    }
  }

  return { onPointerDown, onPointerMove, endPointer, onPointerCancel, onPointerLeave };
}
