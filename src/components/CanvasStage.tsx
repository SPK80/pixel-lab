/* Сцена: панель действий, вьюпорт и три канваса (арт, оверлей, превью). */
import { useLayoutEffect, useRef } from 'react';
import { config } from '../core/config';
import { canvas } from '../core/canvas';
import { useCanvasPointer } from '../hooks/useCanvasPointer';
import { editorActions, useEditor } from '../store/editor';
import { cn } from '../lib/cn';
import { Button, IconButton } from './ui/Button';
import { Icon } from './ui/Icon';

export function CanvasStage() {
  const artRef = useRef<HTMLCanvasElement>(null);
  const ovRef = useRef<HTMLCanvasElement>(null);
  const vpRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const canUndo = useEditor((s) => s.canUndo);
  const canRedo = useEditor((s) => s.canRedo);
  const tool = useEditor((s) => s.tool);
  const checker = useEditor((s) => s.checker);
  const spaceHeld = useEditor((s) => s.spaceHeld);
  const panning = useEditor((s) => s.panning);

  const pointer = useCanvasPointer(ovRef, vpRef);
  const hint = config.TOOLS.find((t) => t.id === tool)?.hint ?? '';

  useLayoutEffect(() => {
    const art = artRef.current;
    const ov = ovRef.current;
    const vp = vpRef.current;
    const wrap = wrapRef.current;
    if (!art || !ov || !vp || !wrap) return;

    canvas.attach({ art, ov, vp, wrap });
    canvas.rebuild();
    canvas.computeFit();
    canvas.render();
    editorActions.sync();

    const ro = new ResizeObserver(() => canvas.computeFit());
    ro.observe(vp);
    const onResize = (): void => canvas.computeFit();
    window.addEventListener('resize', onResize);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      canvas.detach();
    };
  }, []);

  return (
    <section className="flex min-h-0 min-w-0 flex-col max-[920px]:h-[min(60vh,540px)] max-[920px]:min-h-[330px] max-[920px]:flex-none">
      <div className="anim-fade flex h-12 flex-none items-center gap-2 border-b border-line bg-bg1/60 px-3 [animation-delay:150ms]">
        <IconButton
          label="Отменить (Ctrl+Z)"
          disabled={!canUndo}
          onClick={() => editorActions.undo()}
        >
          <Icon name="undo" />
        </IconButton>
        <IconButton
          label="Повторить (Ctrl+Y)"
          disabled={!canRedo}
          onClick={() => editorActions.redo()}
        >
          <Icon name="redo" />
        </IconButton>

        <span className="mx-[3px] h-[22px] w-px flex-none bg-line2" />

        <Button
          variant="danger"
          onClick={() => editorActions.clear()}
          title="Очистить холст (Delete)"
        >
          <Icon name="trash" size={16} />
          <span className="hidden sm:inline">Очистить</span>
        </Button>

        <div className="hidden min-w-0 flex-1 overflow-hidden px-2 text-center text-[11.5px] text-ellipsis whitespace-nowrap text-dim min-[1151px]:block">
          {hint}
        </div>

        <Button
          variant="violet"
          onClick={() => editorActions.randomSprite()}
          title="Сгенерировать случайный симметричный спрайт"
        >
          <Icon name="dice" size={16} />
          <span className="hidden sm:inline">Случайный спрайт</span>
        </Button>
      </div>

      <div
        ref={vpRef}
        className={cn(
          'anim-fade relative flex min-h-0 flex-1 overflow-auto p-7 [animation-delay:200ms] max-[640px]:p-[18px]',
          spaceHeld && 'cursor-grab'
        )}
      >
        <div
          ref={wrapRef}
          className={cn(
            'artwrap checker-bg relative m-auto flex-none shadow-[0_0_0_1px_var(--color-line2),0_14px_44px_rgba(0,0,0,0.55),0_0_70px_rgba(82,229,255,0.06)]',
            !checker && 'solid'
          )}
          style={{ width: 32 * 12, height: 32 * 12 }}
        >
          <canvas ref={artRef} className="pixelated block" />
          <canvas
            ref={ovRef}
            className={cn(
              'absolute inset-0 touch-none',
              panning ? 'cursor-grabbing' : spaceHeld ? 'cursor-grab' : 'cursor-crosshair'
            )}
            onPointerDown={pointer.onPointerDown}
            onPointerMove={pointer.onPointerMove}
            onPointerUp={pointer.endPointer}
            onPointerCancel={pointer.onPointerCancel}
            onPointerLeave={pointer.onPointerLeave}
          />
        </div>
      </div>
    </section>
  );
}
