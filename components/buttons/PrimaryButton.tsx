import type { ButtonHTMLAttributes } from 'react';
import { Spinner } from '@/components/feedback/Spinner';
import { cn } from '@/lib/utils';

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Shows a spinner in place of the label and blocks presses. The label stays for screen readers. */
  busy?: boolean;
}

// The navy button used across the phone app. The phone app varies its roundness and padding a little
// from screen to screen, so className can adjust them (conflicting classes are merged, not stacked).
export function PrimaryButton({
  busy = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: PrimaryButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-slate-900 px-6 py-[14px] text-[15px] font-bold text-white transition-opacity active:opacity-85 disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
      {...rest}
    >
      {busy && <Spinner />}
      <span className={busy ? 'sr-only' : 'inline-flex items-center gap-2'}>{children}</span>
    </button>
  );
}
