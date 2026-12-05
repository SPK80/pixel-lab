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
    <select
      value={value}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'h-8 w-full cursor-pointer border border-line2 bg-bg1 pl-2 pr-3 text-[12.5px] font-medium text-ink transition hover:border-cyan focus-visible:border-cyan focus-visible:outline-none',
        className
      )}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
