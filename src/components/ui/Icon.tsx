/* Иконка из SVG-спрайта в index.html. */
/* Имена совпадают с <symbol id="i-…"> — при добавлении символа дополните список. */
import { cn } from '../../lib/cn';

export type IconName =
  | 'pencil'
  | 'eraser'
  | 'spray'
  | 'fill'
  | 'picker'
  | 'select'
  | 'wand'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'undo'
  | 'redo'
  | 'trash'
  | 'dice'
  | 'down'
  | 'copy'
  | 'snd'
  | 'mute'
  | 'help'
  | 'swap'
  | 'fit'
  | 'plus'
  | 'minus'
  | 'check'
  | 'alert'
  | 'info'
  | 'x'
  | 'play'
  | 'pause'
  | 'chevL'
  | 'chevR'
  | 'tween'
  | 'sheet'
  | 'upload';

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
}

export function Icon({ name, size = 20, className }: IconProps) {
  return (
    <svg
      className={cn('icon', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <use href={`#i-${name}`} />
    </svg>
  );
}
