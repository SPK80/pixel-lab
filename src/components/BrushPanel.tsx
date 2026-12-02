/* Секция инструмента: размер кисти и тумблеры симметрии/заливки. */
import { editorActions, useEditor } from '../store/editor';
import { Panel } from './ui/Panel';
import { Slider } from './ui/Slider';
import { Toggle } from './ui/Toggle';

export function BrushPanel() {
  const brush = useEditor((s) => s.brush);
  const shapeFill = useEditor((s) => s.shapeFill);
  const mirrorX = useEditor((s) => s.mirrorX);
  const mirrorY = useEditor((s) => s.mirrorY);

  return (
    <Panel title="ИНСТРУМЕНТ" accent="var(--color-amber)" index={4}>
      <div className="mb-[5px] text-[11px] tracking-[0.3px] text-dim">Размер кисти</div>
      <div className="flex items-center gap-2">
        <Slider
          label="Размер кисти"
          value={brush}
          min={1}
          max={4}
          onChange={(v) => editorActions.setBrush(v)}
        />
        <span className="min-w-[42px] flex-none text-right font-mono text-[11.5px] font-semibold text-cyan">
          {brush} px
        </span>
      </div>

      <Toggle
        label="Заливка фигур"
        checked={shapeFill}
        onChange={() => editorActions.toggle('shapeFill')}
      />
      <Toggle
        label="Симметрия X"
        checked={mirrorX}
        onChange={() => editorActions.toggle('mirrorX')}
      />
      <Toggle
        label="Симметрия Y"
        checked={mirrorY}
        onChange={() => editorActions.toggle('mirrorY')}
      />
    </Panel>
  );
}
