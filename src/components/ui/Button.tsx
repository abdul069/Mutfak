import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
type Size = 'sm' | 'md' | 'lg' | 'xl';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-terracotta-500 hover:bg-terracotta-400 active:bg-terracotta-600 text-white shadow-glow border border-terracotta-400/40',
  secondary:
    'bg-espresso-700 hover:bg-espresso-600 text-sand-50 border border-espresso-600/70 shadow-card',
  ghost: 'bg-transparent hover:bg-espresso-700/60 text-sand-100 border border-transparent',
  danger: 'bg-urgent hover:brightness-110 text-white border border-red-400/30 shadow-card',
  gold: 'bg-gold-400 hover:bg-gold-300 text-espresso-900 font-semibold border border-gold-300/50 shadow-card',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm rounded-lg gap-1.5',
  md: 'h-11 px-4 text-base rounded-xl gap-2',
  lg: 'h-14 px-6 text-kiosk-base rounded-xl gap-2.5',
  xl: 'h-16 px-8 text-kiosk-lg rounded-2xl gap-3',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150',
        'disabled:opacity-50 disabled:pointer-events-none select-none touch-manipulation',
        'active:scale-[0.98]',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
});
