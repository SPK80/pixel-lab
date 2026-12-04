/* Числовое значение поля, выровненное вправо. */
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface ReadoutProps {
  children: ReactNode;
  className?: string;
}

export function Readout({ children, className }: ReadoutProps) {
  return (
    <span
      className={cn(
        'min-w-[42px] flex-none text-right font-mono text-[11.5px] font-semibold text-cyan',
        className
      )}
    >
      {children}
    </span>
  );
}
