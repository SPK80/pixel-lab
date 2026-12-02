/* Иконка из SVG-спрайта в index.html. */
import { cn } from '../../lib/cn';

interface IconProps {
  name: string;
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
