/* Секция холста: размер, чипы, масштаб вида и тумблеры сетки. */
import { editorActions, useEditor } from '../store/editor';
import { cn } from '../lib/cn';
import { Icon } from './ui/Icon';
import { Panel } from './ui/Panel';
import { Slider } from './ui/Slider';
import { Stepper } from './ui/Stepper';
import { Toggle } from './ui/Toggle';

const CHIPS = [8, 16, 32, 48, 64];
const ZOOM_BTN =
  'flex h-[29px] w-[29px] flex-none items-center justify-center border border-line2 bg-surface2 text-muted shadow-[0_3px_0_var(--color-shadow)] transition duration-100 hover:-translate-y-px hover:text-ink hover:shadow-[0_4px_0_var(--color-shadow)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-shadow)]';

export function CanvasPanel() {
  const w = useEditor((s) => s.w);
  const h = useEditor((s) => s.h);
  const zoom = useEditor((s) => s.zoom);
  const grid = useEditor((s) => s.grid);
  const checker = useEditor((s) => s.checker);

  const percent = Math.min(400, Math.max(25, Math.round(zoom * 100)));

  return (
    <Panel title="ХОЛСТ" accent="var(--color-violet)" index={5}>
      <div className="mb-[5px] text-[11px] tracking-[0.3px] text-dim">Размер, px</div>
      <div className="flex items-center gap-2">
        <Stepper
          label="Ширина"
          value={w}
          min={4}
          max={64}
          onChange={(value) => editorActions.resize(value, h)}
        />
        <span className="flex-none font-mono text-xs font-semibold text-dim">×</span>
        <Stepper
          label="Высота"
          value={h}
          min={4}
          max={64}
          onChange={(value) => editorActions.resize(w, value)}
        />
      </div>

      <div className="mt-[9px] flex flex-wrap gap-1.5">
        {CHIPS.map((n) => (
          <button
            key={n}
            type="button"
            title={`${n}×${n}`}
            onClick={() => editorActions.resize(n, n)}
            className={cn(
              'border px-2 py-[7px] font-px text-[7px] transition duration-100',
              w === n && h === n
                ? 'border-cyan/60 bg-cyan/10 text-cyan'
                : 'border-line bg-bg1 text-muted hover:border-line2 hover:text-ink'
            )}
          >
            {n}
          </button>
        ))}
      </div>

      <div className="mt-[9px] mb-[5px] text-[11px] tracking-[0.3px] text-dim">Масштаб вида</div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          title="Отдалить (−)"
          aria-label="Отдалить"
          onClick={() => editorActions.zoomOut()}
          className={ZOOM_BTN}
        >
          <Icon name="minus" size={16} />
        </button>
        <Slider
          label="Масштаб"
          value={percent}
          min={25}
          max={400}
          step={5}
          onChange={(value) => editorActions.setZoom(value / 100)}
        />
        <button
          type="button"
          title="Приблизить (+)"
          aria-label="Приблизить"
          onClick={() => editorActions.zoomIn()}
          className={ZOOM_BTN}
        >
          <Icon name="plus" size={16} />
        </button>
        <button
          type="button"
          title="Вписать (0)"
          aria-label="Вписать"
          onClick={() => editorActions.zoomFit()}
          className={ZOOM_BTN}
        >
          <Icon name="fit" size={16} />
        </button>
      </div>
      <div className="mt-0.5 flex justify-end">
        <span className="min-w-[42px] flex-none text-right font-mono text-[11.5px] font-semibold text-cyan">
          {percent}%
        </span>
      </div>

      <div className="mt-1 grid grid-cols-2 gap-x-3.5">
        <Toggle label="Сетка" checked={grid} onChange={() => editorActions.toggle('grid')} />
        <Toggle label="Шахматка" checked={checker} onChange={() => editorActions.toggle('checker')} />
      </div>
    </Panel>
  );
}
