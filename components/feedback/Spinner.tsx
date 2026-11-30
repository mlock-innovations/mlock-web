import { cn } from '@/lib/utils';

interface SpinnerProps {
  /** Spoken to screen readers. Without a label the spinner is purely decorative. */
  label?: string;
  className?: string;
}

// A small turning ring. It takes the colour of the text around it, so it is white inside a navy
// button and dark on a white page.
export function Spinner({ label, className }: SpinnerProps) {
  return (
    <span
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        'inline-block size-5 animate-spin rounded-full border-2 border-current border-t-transparent',
        className,
      )}
    />
  );
}
