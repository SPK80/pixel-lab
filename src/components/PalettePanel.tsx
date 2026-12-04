/* Секция палитры: выбор набора и квадраты цветов. */
import { config } from '../core/config';
import { editorActions, useEditor } from '../store/editor';
import type { PaletteId } from '../core/types';
import { FieldLabel } from './ui/FieldLabel';
import { Panel } from './ui/Panel';
import { Swatch } from './ui/Swatch';

const PALETTE_IDS = Object.keys(config.PALETTES) as PaletteId[];

export function PalettePanel() {
  const palette = useEditor((s) => s.palette);
  const primary = useEditor((s) => s.primary);
  const secondary = useEditor((s) => s.secondary);
  const colors = config.PALETTES[palette].colors;

  return (
    <Panel title="ПАЛИТРА" accent="var(--color-cyan)" index={1}>
      <select
        value={palette}
        aria-label="Палитра"
        onChange={(e) => editorActions.setPalette(e.target.value as PaletteId)}
        className="h-8 w-full cursor-pointer border border-line2 bg-bg1 px-2 text-[12.5px] font-medium text-ink transition hover:border-cyan"
      >
        {PALETTE_IDS.map((id) => (
          <option key={id} value={id}>
            {config.PALETTES[id].name}
          </option>
        ))}
      </select>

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
