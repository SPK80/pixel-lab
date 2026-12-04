/* Секция инструмента: размер кисти и тумблеры симметрии/заливки. */
import { editorActions, useEditor } from '../store/editor';
import { FieldLabel } from './ui/FieldLabel';
import { Panel } from './ui/Panel';
import { Readout } from './ui/Readout';
import { Slider } from './ui/Slider';
import { Toggle } from './ui/Toggle';

export function BrushPanel() {
  const brush = useEditor((s) => s.brush);
  const shapeFill = useEditor((s) => s.shapeFill);
  const mirrorX = useEditor((s) => s.mirrorX);
  const mirrorY = useEditor((s) => s.mirrorY);

  return (
    <Panel title="ИНСТРУМЕНТ" accent="var(--color-amber)" index={4}>
      <FieldLabel className="mb-[5px]">Размер кисти</FieldLabel>
      <div className="flex items-center gap-2">
        <Slider
          label="Размер кисти"
          value={brush}
          min={1}
          max={4}
          onChange={(v) => editorActions.setBrush(v)}
        />
        <Readout>{brush} px</Readout>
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
