/* Кнопка инструмента в рельсе: иконка, хоткей и активное состояние. */
import type { Tool } from '../core/types';
import { cn } from '../lib/cn';
import { Icon } from './ui/Icon';

interface ToolButtonProps {
  tool: Tool;
  active: boolean;
  onSelect: (id: Tool['id']) => void;
  animationDelay: string;
}

export function ToolButton({ tool, active, onSelect, animationDelay }: ToolButtonProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(tool.id)}
      title={`${tool.name} (${tool.key})`}
      aria-label={tool.name}
      aria-pressed={active}
      className={cn(
        'anim-pop relative flex h-[46px] w-[46px] flex-none items-center justify-center border transition duration-[130ms]',
        'hover:border-line2 hover:bg-surface2 hover:text-ink hover:shadow-[0_3px_0_var(--color-shadow)]',
        active
          ? 'border-cyan/55 bg-[linear-gradient(160deg,rgba(82,229,255,0.15),rgba(123,92,255,0.12))] text-cyan shadow-[0_3px_0_var(--color-shadow),0_0_14px_rgba(82,229,255,0.2)]'
          : 'border-transparent text-muted'
      )}
      style={{ animationDelay }}
    >
      <Icon name={tool.id} size={22} />
      <span
        className={cn(
          'pointer-events-none absolute right-[3px] bottom-[2px] font-px text-[7px]',
          active ? 'text-cyan' : 'text-dim'
        )}
      >
        {tool.key}
      </span>
    </button>
  );
}
