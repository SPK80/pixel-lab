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

/* Шеврон фоном: у нативной стрелки нет отступа от рамки и padding его не двигает. */
const ARROW =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%238f97c4' stroke-width='1.5'/%3E%3C/svg%3E\")";

export function Select({ label, value, options, onChange, className }: SelectProps) {
  return (
    <select
      value={value}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
      style={{
        backgroundImage: ARROW,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 8px center'
      }}
      className={cn(
        'h-8 w-full cursor-pointer appearance-none border border-line2 bg-bg1 pl-2 pr-6 text-[12.5px] font-medium text-ink transition hover:border-cyan focus-visible:border-cyan focus-visible:outline-none',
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
