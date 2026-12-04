/* Цветовой образец: клик — основной цвет, ПКМ — вторичный. */
import type { MouseEvent } from 'react';
import { cn } from '../../lib/cn';

type SwatchSize = 'sm' | 'md';

interface SwatchSizeStyle {
  box: string;
  idle: string;
  active: string;
}

const SIZES: Record<SwatchSize, SwatchSizeStyle> = {
  sm: {
    box: 'h-[22px] w-[22px] border',
    idle: 'border-white/20 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.35)]',
    active: 'border-white shadow-[inset_0_0_0_1px_rgba(0,0,0,0.35)]'
  },
  md: {
    box: 'aspect-square border-2',
    idle: 'border-white/[0.13] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.35)]',
    active:
      'border-white shadow-[0_0_10px_rgba(255,255,255,0.35),inset_0_0_0_1px_rgba(0,0,0,0.4)]'
  }
};

interface SwatchProps {
  color: string;
  size?: SwatchSize;
  primary?: boolean;
  secondary?: boolean;
  onPick: (color: string, secondary: boolean) => void;
}

export function Swatch({
  color,
  size = 'md',
  primary = false,
  secondary = false,
  onPick
}: SwatchProps) {
  const style = SIZES[size];

  const contextMenu = (e: MouseEvent): void => {
    e.preventDefault();
    onPick(color, true);
  };

  return (
    <button
      type="button"
      title={`${color} · ПКМ — вторичный`}
      aria-label={color}
      aria-pressed={primary}
      onClick={() => onPick(color, false)}
      onContextMenu={contextMenu}
      className={cn(
        'relative transition-transform duration-100',
        'hover:z-[2] hover:scale-[1.14] hover:border-white/60',
        style.box,
        primary ? style.active : style.idle
      )}
      style={{ background: color }}
    >
      {secondary && (
        <span className="pointer-events-none absolute right-px bottom-px h-1.5 w-1.5 border border-black bg-amber" />
      )}
    </button>
  );
}
