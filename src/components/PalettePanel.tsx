/* Секция палитры: выбор набора и квадраты цветов. */
import { config } from '../core/config';
import { audio } from '../core/feedback';
import { editorActions, useEditor } from '../store/editor';
import type { PaletteId } from '../core/types';
import { cn } from '../lib/cn';
import { FieldLabel } from './ui/FieldLabel';
import { Panel } from './ui/Panel';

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
        {colors.map((color) => {
          const isPrimary = color === primary;
          const isSecondary = color === secondary;
          return (
            <button
              key={color}
              type="button"
              title={`${color} · ПКМ — вторичный`}
              onClick={() => {
                editorActions.setPrimary(color, true);
                audio.pick();
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                editorActions.setSecondary(color);
                audio.pick();
              }}
              className={cn(
                'relative aspect-square border-2 transition-transform duration-100',
                'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.35)] hover:z-[2] hover:scale-[1.14] hover:border-white/60',
                isPrimary
                  ? 'border-white shadow-[0_0_10px_rgba(255,255,255,0.35),inset_0_0_0_1px_rgba(0,0,0,0.4)]'
                  : 'border-white/[0.13]'
              )}
              style={{ background: color }}
            >
              {isSecondary && (
                <span className="pointer-events-none absolute right-px bottom-px h-1.5 w-1.5 border border-black bg-amber" />
              )}
            </button>
          );
        })}
      </div>

      <FieldLabel className="mt-[9px]">
        Клик — основной · ПКМ — вторичный
      </FieldLabel>
    </Panel>
  );
}
