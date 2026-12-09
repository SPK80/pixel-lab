/* Статусбар: инструмент, кадр, координаты, размер и масштаб. */
import { config } from '../core/config';
import { useEditor } from '../store/editor';
import { Kbd } from './ui/Kbd';

export function StatusBar() {
  const tool = useEditor((s) => s.tool);
  const frameIndex = useEditor((s) => s.frameIndex);
  const framesCount = useEditor((s) => s.framesCount);
  const coords = useEditor((s) => s.coords);
  const selection = useEditor((s) => s.selection);
  const w = useEditor((s) => s.w);
  const h = useEditor((s) => s.h);
  const zoom = useEditor((s) => s.zoom);

  const toolName = config.TOOLS.find((t) => t.id === tool)?.name ?? '';
  const inside = !!coords && coords[0] >= 0 && coords[1] >= 0 && coords[0] < w && coords[1] < h;
  const coordsText = inside
    ? `X ${String(coords[0]).padStart(2, '0')} · Y ${String(coords[1]).padStart(2, '0')}`
    : 'X — · Y —';
  const percent = Math.round(zoom * 100);

  return (
    <footer className="flex h-[30px] flex-none items-center justify-between gap-3.5 overflow-hidden border-t border-line bg-bg0/85 px-[13px] font-mono text-[11px] whitespace-nowrap text-dim">
      <span className="overflow-hidden text-ellipsis">
        <b className="font-semibold text-cyan">{toolName}</b>
        {' · '}
        <span>
          кадр {frameIndex + 1}/{framesCount}
        </span>
        {' · '}
        <span>{coordsText}</span>
        {selection && (
          <>
            {' · '}
            <span className="text-mag">
              выделение {selection.w}×{selection.h}
            </span>
          </>
        )}
      </span>

      <span className="hidden min-[1151px]:block">
        ПКМ — второй цвет · <Kbd size="sm">Alt</Kbd>+клик — пипетка · колесо — зум ·{' '}
        <Kbd size="sm">Space</Kbd>+drag — рука
      </span>

      <span>
        <span>
          {w}×{h}
        </span>
        {' · '}
        <b className="font-semibold text-cyan">{percent}%</b>
      </span>
    </footer>
  );
}
