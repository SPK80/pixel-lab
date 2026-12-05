/* Группа кнопок-чипов для быстрого выбора значения. */
import { cn } from '../../lib/cn';

interface ChipsProps<T extends string | number> {
  options: readonly T[];
  isActive: (option: T) => boolean;
  onSelect: (option: T) => void;
  getLabel?: (option: T) => string;
  getTitle?: (option: T) => string;
  className?: string;
}

export function Chips<T extends string | number>({
  options,
  isActive,
  onSelect,
  getLabel = String,
  getTitle,
  className,
}: ChipsProps<T>) {
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          title={getTitle?.(option)}
          onClick={() => onSelect(option)}
          className={cn(
            'border px-2 py-[7px] font-px text-[7px] transition duration-100',
            isActive(option)
              ? 'border-cyan/60 bg-cyan/10 text-cyan'
              : 'border-line bg-bg1 text-muted hover:border-line2 hover:text-ink'
          )}
        >
          {getLabel(option)}
        </button>
      ))}
    </div>
  );
}
