'use client';

import type { ComponentProps, ReactNode } from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

interface ModalCardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Escape closes the card unless this is false (for example while a payment is being confirmed). */
  closeOnEscape?: boolean;
  /** Tells screen readers whether to look for a description. Pass false when the card has none. */
  hasDescription: boolean;
  className?: string;
  overlayClassName?: string;
  children: ReactNode;
}

const FADE =
  'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0';

// The dark backdrop and centred white card behind every pop-up in the phone app. As in the phone app,
// pressing outside the card does not close it; Escape (the phone's back button) does, unless switched off.
export function ModalCard({
  open,
  onOpenChange,
  closeOnEscape = true,
  hasDescription,
  className,
  overlayClassName,
  children,
}: ModalCardProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn('fixed inset-0 z-[60] bg-slate-900/50', FADE, overlayClassName)}
        />
        <DialogPrimitive.Content
          {...(hasDescription ? {} : { 'aria-describedby': undefined })}
          onEscapeKeyDown={closeOnEscape ? undefined : (event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          className={cn(
            'fixed top-1/2 left-1/2 z-[60] w-[calc(100%-48px)] max-w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-[24px] bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,0.15)] outline-none',
            FADE,
            className,
          )}
        >
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function ModalTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn('mb-2 text-center text-[18px] font-extrabold tracking-[-0.3px] text-slate-900', className)}
      {...props}
    />
  );
}

export function ModalDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn('mb-5 text-center text-[14px] leading-[21px] text-slate-500', className)}
      {...props}
    />
  );
}
