import {
  forwardRef,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Card                                                                        */
/* -------------------------------------------------------------------------- */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('surface rounded-2xl', className)} {...props} />;
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex items-center justify-between gap-3 px-5 pt-5 pb-3', className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn('text-lg font-semibold text-sand-50', className)} {...props} />;
}

/* -------------------------------------------------------------------------- */
/* Badge                                                                       */
/* -------------------------------------------------------------------------- */
type BadgeTone = 'urgent' | 'amber' | 'neutral' | 'success' | 'info' | 'gold';

const badgeTones: Record<BadgeTone, string> = {
  urgent: 'bg-urgent/15 text-red-200 border-urgent/40',
  amber: 'bg-amber-400/15 text-amber-200 border-amber-400/40',
  neutral: 'bg-espresso-600/40 text-sand-200 border-espresso-500/50',
  success: 'bg-success/15 text-green-200 border-success/40',
  info: 'bg-info/15 text-sky-200 border-info/40',
  gold: 'bg-gold-400/15 text-gold-300 border-gold-400/40',
};

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Input / Textarea / Select                                                   */
/* -------------------------------------------------------------------------- */
const fieldBase =
  'w-full rounded-xl bg-espresso-900/70 border border-espresso-600/70 px-4 text-sand-50 ' +
  'placeholder:text-sand-500 transition-colors focus:border-gold-400/60 focus:bg-espresso-900';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(fieldBase, 'h-12', className)} {...props} />;
  },
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(fieldBase, 'py-3 min-h-[5rem]', className)} {...props} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select ref={ref} className={cn(fieldBase, 'h-12 appearance-none pr-10', className)} {...props}>
        {children}
      </select>
    );
  },
);

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('block text-sm font-medium text-sand-200 mb-1.5', className)}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Spinner + empty/error states                                                */
/* -------------------------------------------------------------------------- */
export function Spinner({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'h-6 w-6 animate-spin rounded-full border-2 border-espresso-600 border-t-terracotta-400',
        className,
      )}
      role="status"
      aria-label="Laden"
    />
  );
}

export function EmptyState({
  icon,
  title,
  hint,
}: {
  icon?: ReactNode;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      {icon && <div className="text-sand-500 opacity-70">{icon}</div>}
      <p className="text-lg font-medium text-sand-200">{title}</p>
      {hint && <p className="max-w-sm text-sm text-sand-500">{hint}</p>}
    </div>
  );
}
