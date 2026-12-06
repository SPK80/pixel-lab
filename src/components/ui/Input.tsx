/* Текстовое поле ввода. */
import type { ComponentPropsWithRef } from 'react';
import { cn } from '../../lib/cn';

type InputProps = ComponentPropsWithRef<'input'>;

export function Input({ className, ...rest }: InputProps) {
  return <input {...rest} className={cn('min-w-0 focus:outline-none', className)} />;
}