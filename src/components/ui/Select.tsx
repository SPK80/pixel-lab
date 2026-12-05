/* Выпадающий список в стиле панелей. */
import { cn } from '../../lib/cn';

export interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps {
  label: string;
  value: string | number;
  options: SelectOption[];
  onChange: (value: string) => void;
  className?: string;
}

export function Select({ label, value, options, onChange, className }: SelectProps) {
  return (
    <span className={cn('relative block', className)}>
      <select
        value={value}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        className={
          'peer h-8 w-full cursor-pointer appearance-none border border-line2 bg-bg1 pl-2 pr-6 ' +
          'text-[12.5px] font-medium text-ink transition hover:border-cyan ' +
          'focus-visible:border-cyan focus-visible:outline-none'
        }
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {/* Шеврон переворачивается, пока список открыт. */}
      <svg
        viewBox="0 0 10 6"
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute right-2 top-1/2 h-1.5 w-2.5 -translate-y-1/2',
          'text-muted transition-transform peer-open:rotate-180'
        )}
      >
        <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </span>
  );
}