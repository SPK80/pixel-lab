/* Секция превью: маленький холст и метаданные. */
import { useLayoutEffect, useRef } from 'react';
import { canvas } from '../core/canvas';
import { useEditor } from '../store/editor';
import { Panel } from './ui/Panel';

export function PreviewPanel() {
  const pvRef = useRef<HTMLCanvasElement>(null);
  const w = useEditor((s) => s.w);
  const h = useEditor((s) => s.h);
  const factor = Math.max(1, Math.floor(96 / Math.max(w, h)));

  useLayoutEffect(() => {
    const cv = pvRef.current;
    if (!cv) return;
    canvas.attachPreview(cv);
    return () => canvas.attachPreview(null);
  }, []);

  return (
    <Panel title="ПРЕВЬЮ" accent="var(--color-lime)" index={2}>
      <div className="flex items-center gap-3">
        <div
          className="h-24 w-24 flex-none border border-line2 shadow-[0_3px_0_var(--color-shadow)]"
          style={{
            background:
              'repeating-conic-gradient(var(--color-chk1) 0% 25%, var(--color-chk2) 0% 50%) 0 0 / 16px 16px'
          }}
        >
          <canvas ref={pvRef} width={96} height={96} className="pixelated block h-24 w-24" />
        </div>
        <div className="font-mono text-[11px] leading-[1.8] text-dim">
          масштаб <b className="font-semibold text-lime">×{factor}</b>
          <br />
          холст{' '}
          <b className="font-semibold text-lime">
            {w}×{h}
          </b>
          <br />
          <span className="text-dim">обновляется вживую</span>
        </div>
      </div>
    </Panel>
  );
}
