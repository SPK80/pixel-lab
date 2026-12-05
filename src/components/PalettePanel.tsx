/* Секция палитры: выбор набора и квадраты цветов. */
import { config } from '../core/config';
import { editorActions, useEditor } from '../store/editor';
import type { PaletteId } from '../core/types';
import { FieldLabel } from './ui/FieldLabel';
import { Panel } from './ui/Panel';
import { Select } from './ui/Select';
import { Swatch } from './ui/Swatch';

const PALETTE_OPTIONS = (Object.keys(config.PALETTES) as PaletteId[]).map((id) => ({
  value: id,
  label: config.PALETTES[id].name
}));

export function PalettePanel() {
  const palette = useEditor((s) => s.palette);
  const primary = useEditor((s) => s.primary);
  const secondary = useEditor((s) => s.secondary);
  const colors = config.PALETTES[palette].colors;

  return (
    <Panel title="ПАЛИТРА" accent="var(--color-cyan)" index={1}>
      <Select
        label="Палитра"
        value={palette}
        options={PALETTE_OPTIONS}
        onChange={(value) => editorActions.setPalette(value as PaletteId)}
      />

      <div className="mt-2.5 grid grid-cols-8 gap-1.5">
        {colors.map((color) => (
          <Swatch
            key={color}
            color={color}
            primary={color === primary}
            secondary={color === secondary}
            onPick={editorActions.pickColor}
          />
        ))}
      </div>

      <FieldLabel className="mt-[9px]">
        Клик — основной · ПКМ — вторичный
      </FieldLabel>
    </Panel>
  );
}
