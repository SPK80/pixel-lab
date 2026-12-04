/* Подпись поля в панели. */
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface FieldLabelProps {
  children: ReactNode;
  className?: string;
}

export function FieldLabel({ children, className }: FieldLabelProps) {
  return (
    <div className={cn('text-[11px] tracking-[0.3px] text-dim', className)}>
      {children}
    </div>
  );
}
