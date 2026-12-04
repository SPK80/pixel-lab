/* Кнопки в пиксельной стилистике. */
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';
import { Icon } from './Icon';

type Variant = 'primary' | 'ghost' | 'violet' | 'danger';

const BASE =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap border px-3 py-2 ' +
  'text-[13px] font-semibold text-ink transition-[transform,box-shadow,background,filter] duration-100 ' +
  'shadow-[0_3px_0_var(--color-shadow)] hover:-translate-y-px hover:shadow-[0_4px_0_var(--color-shadow)] ' +
  'active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-shadow)] ' +
  'disabled:pointer-events-none disabled:opacity-35';

const VARIANTS: Record<Variant, string> = {
  primary:
    'border-[#ff9dbd] text-[#210a18] font-bold ' +
    'bg-[linear-gradient(120deg,var(--color-mag),#ff8a5c_55%,var(--color-amber))] ' +
    'shadow-[0_3px_0_#7a1f4d] hover:shadow-[0_4px_0_#7a1f4d,0_0_18px_rgba(255,77,157,0.35)] ' +
    'active:shadow-[0_1px_0_#7a1f4d] hover:brightness-110',
  ghost: 'border-line bg-transparent hover:bg-surface2',
  violet:
    'border-[#5a48a8] text-[#cabaff] hover:bg-violet/15 ' +
    'hover:shadow-[0_4px_0_var(--color-shadow),0_0_14px_rgba(123,92,255,0.25)]',
  danger:
    'border-line bg-transparent text-ink hover:border-danger hover:bg-danger/10 hover:text-danger'
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  /** Иконка перед текстом кнопки. */
  icon?: string;
  iconSize?: number;
}

export function Button({
  variant = 'ghost',
  icon,
  iconSize = 16,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(BASE, VARIANTS[variant], className)}
      {...rest}
    >
      {icon && <Icon name={icon} size={iconSize} />}
      {children}
    </button>
  );
}

interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  active?: boolean;
  icon: string;
  iconSize?: number;
  label: string;
}

export function IconButton({
  active,
  icon,
  iconSize = 20,
  label,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn(
        'inline-flex h-[34px] w-[34px] flex-none items-center justify-center border',
        'shadow-[0_3px_0_var(--color-shadow)] transition duration-100',
        'hover:-translate-y-px hover:text-ink hover:shadow-[0_4px_0_var(--color-shadow)]',
        'active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-shadow)]',
        'disabled:pointer-events-none disabled:opacity-35',
        active
          ? 'border-lime/50 text-lime'
          : 'border-line2 bg-surface2 text-muted',
        className
      )}
      {...rest}
    >
      <Icon name={icon} size={iconSize} />
    </button>
  );
}
