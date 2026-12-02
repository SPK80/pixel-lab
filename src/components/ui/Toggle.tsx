/* Переключатель в стиле пиксельного тумблера. */
import { cn } from '../../lib/cn';

interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  className?: string;
}

export function Toggle({ label, checked, onChange, className }: ToggleProps) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center justify-between gap-2.5 py-[5px]',
        'text-[12.5px] text-muted transition-colors hover:text-ink',
        checked && 'text-ink',
        className
      )}
    >
      <span>{label}</span>
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        className={cn(
          'relative h-[19px] w-9 flex-none border transition',
          'peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cyan',
          checked ? 'border-lime bg-lime/20' : 'border-line2 bg-bg1'
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-[13px] w-[13px] transition-all',
            checked
              ? 'left-[19px] bg-lime shadow-[0_0_8px_rgba(167,240,112,0.7)]'
              : 'left-0.5 bg-dim'
          )}
        />
      </span>
    </label>
  );
}
