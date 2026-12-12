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
import { selection as Sel } from '../core/selection';
import { editorActions } from '../store/editor';
import type { Cell, DragState, RGBA } from '../core/types';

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

  type SelectMove = Extract<DragState, { mode: 'select-move' }>;

  /* Перенос плавающего выделения: холст не меняется до фиксации слоя. */
  function applySelectMove(d: SelectMove, cell: Cell, shift: boolean): void {
    /* Слой можно увести за край холста целиком: при фиксации лишнее просто обрежется. */
    let dx = U.clamp(cell[0] - d.start[0], -d.origin.x - d.origin.w, editorState.w - d.origin.x);
    let dy = U.clamp(cell[1] - d.start[1], -d.origin.y - d.origin.h, editorState.h - d.origin.y);
    if (shift) {
      if (Math.abs(dx) >= Math.abs(dy)) dy = 0;
      else dx = 0;
    }
    if (dx === d.dx && dy === d.dy) return;
    d.dx = dx;
    d.dy = dy;
    if (!runtimeState.float) Sel.beginFloat(d.origin, d.copy);
    Sel.moveFloat(d.origin.x + dx, d.origin.y + dy);
    canvas.render();
    canvas.drawOverlay();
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

    if (editorState.tool === 'wand') {
      /* Клик внутри готового выделения начинает перенос, как у «Выделения» (V). */
      const sel = Sel.current();
      if (sel && Sel.contains(sel, cell) && !e.altKey && !e.shiftKey && e.button === 0) {
        runtimeState.drag = {
          mode: 'select-move',
          pid: e.pointerId,
          start: cell,
          origin: Sel.floatingSelection() ?? { ...sel },
          copy: false,
          dx: 0,
          dy: 0
        };
        canvas.drawOverlay();
        editorActions.sync();
        return;
      }
      const mode = e.altKey || e.button === 2 ? 'subtract' : e.shiftKey ? 'add' : 'replace';
      Sel.selectObject(cell[0], cell[1], mode);
      editorActions.sync();
      return;
    }

    if (editorState.tool === 'select') {
      /* Клик вне плавающего слоя завершает перенос и начинает новую рамку. */
      const float = runtimeState.float;
      if (float && !Sel.contains(runtimeState.selection, cell)) {
        Sel.commitFloat();
        runtimeState.selection = null;
      }

      const sel = Sel.current();
      if (sel && Sel.contains(sel, cell)) {
        runtimeState.drag = {
          mode: 'select-move',
          pid: e.pointerId,
          start: cell,
          origin: Sel.floatingSelection() ?? { ...sel },
          copy: e.altKey,
          dx: 0,
          dy: 0
        };
      } else {
        runtimeState.selection = null;
        runtimeState.drag = { mode: 'select', pid: e.pointerId, start: cell, end: cell };
      }
      A.tick();
      canvas.drawOverlay();
      editorActions.sync();
      return;
    }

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

    if (runtimeState.drag.mode === 'select') {
      runtimeState.drag.end = [
        U.clamp(cell[0], 0, editorState.w - 1),
        U.clamp(cell[1], 0, editorState.h - 1)
      ];
    } else if (runtimeState.drag.mode === 'select-move') {
      applySelectMove(runtimeState.drag, cell, e.shiftKey);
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

    if (runtimeState.drag.mode === 'select') {
      const cell = evCell(e);
      const end: Cell = [
        U.clamp(cell[0], 0, editorState.w - 1),
        U.clamp(cell[1], 0, editorState.h - 1)
      ];
      const moved = end[0] !== runtimeState.drag.start[0] || end[1] !== runtimeState.drag.start[1];
      runtimeState.selection = moved ? Sel.normalizeRect(runtimeState.drag.start, end) : null;
      A.blip(moved ? 560 : 300, 0.04, 'square', 0.5);
    } else if (runtimeState.drag.mode === 'select-move') {
      const d = runtimeState.drag;
      applySelectMove(d, evCell(e), e.shiftKey);
      if (runtimeState.float && (d.dx !== 0 || d.dy !== 0)) {
        A.blip(runtimeState.float.copy ? 700 : 520, 0.05, 'triangle', 0.6);
      }
    }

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
      const d = runtimeState.drag;
      if (d.mode === 'select-move') {
        /* Жест отменён — возвращаем слой к позиции до нажатия. */
        if (runtimeState.float) {
          Sel.moveFloat(d.origin.x, d.origin.y);
          canvas.render();
        }
      }
      if (d.mode === 'select') runtimeState.selection = null;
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
