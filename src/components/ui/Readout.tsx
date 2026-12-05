/* Числовое значение поля. */
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type ReadoutAlign = 'left' | 'right';

const ALIGN: Record<ReadoutAlign, string> = {
  left: 'text-left',
  right: 'text-right'
};

interface ReadoutProps {
  children: ReactNode;
  align?: ReadoutAlign;
  className?: string;
}

export function Readout({ children, align = 'right', className }: ReadoutProps) {
  return (
    <span
      className={cn(
        'min-w-[42px] flex-none font-mono text-[11.5px] font-semibold text-cyan',
        ALIGN[align],
        className
      )}
    >
      {children}
    </span>
  );
}
