/* Секция холста: размер, чипы, масштаб вида и тумблеры сетки. */
import { editorActions, useEditor } from '../store/editor';
import { cn } from '../lib/cn';
import { IconButton } from './ui/Button';
import { FieldLabel } from './ui/FieldLabel';
import { Panel } from './ui/Panel';
import { Readout } from './ui/Readout';
import { Slider } from './ui/Slider';
import { Stepper } from './ui/Stepper';
import { Toggle } from './ui/Toggle';

const CHIPS = [8, 16, 32, 48, 64];

export function CanvasPanel() {
  const w = useEditor((s) => s.w);
  const h = useEditor((s) => s.h);
  const zoom = useEditor((s) => s.zoom);
  const grid = useEditor((s) => s.grid);
  const checker = useEditor((s) => s.checker);

  const percent = Math.min(400, Math.max(25, Math.round(zoom * 100)));

  return (
    <Panel title="ХОЛСТ" accent="var(--color-violet)" index={5}>
      <FieldLabel className="mb-[5px]">Размер, px</FieldLabel>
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

      <FieldLabel className="mt-[9px] mb-[5px]">Масштаб вида</FieldLabel>
      <div className="flex items-center gap-2">
        <IconButton
          label="Отдалить"
          title="Отдалить (−)"
          size="sm"
          icon="minus"
          onClick={() => editorActions.zoomOut()}
        />
        <Slider
          label="Масштаб"
          value={percent}
          min={25}
          max={400}
          step={5}
          onChange={(value) => editorActions.setZoom(value / 100)}
        />
        <IconButton
          label="Приблизить"
          title="Приблизить (+)"
          size="sm"
          icon="plus"
          onClick={() => editorActions.zoomIn()}
        />
        <IconButton
          label="Вписать"
          title="Вписать (0)"
          size="sm"
          icon="fit"
          onClick={() => editorActions.zoomFit()}
        />
      </div>
      <div className="mt-0.5 flex justify-end">
        <Readout>{percent}%</Readout>
      </div>

      <div className="mt-1 grid grid-cols-2 gap-x-3.5">
        <Toggle label="Сетка" checked={grid} onChange={() => editorActions.toggle('grid')} />
        <Toggle label="Шахматка" checked={checker} onChange={() => editorActions.toggle('checker')} />
      </div>
    </Panel>
  );
}
