'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { IconType } from 'react-icons';
import { useTranslation } from 'react-i18next';
import { ModalCard, ModalDescription, ModalTitle } from '@/components/dialogs/ModalCard';
import { cn } from '@/lib/utils';

export interface DialogButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface DialogOptions {
  title: string;
  message?: string;
  buttons?: DialogButton[];
  icon?: IconType;
  iconColor?: string;
  iconBg?: string;
  /**
   * When set, a text box appears and the destructive button stays disabled until its value matches this
   * word exactly. Used for "type DELETE to confirm" steps.
   */
  requireTypedConfirmation?: string;
}

interface DialogContextValue {
  show: (options: DialogOptions) => void;
}

const DialogContext = createContext<DialogContextValue | null>(null);

const BUTTON_STYLES = {
  default: 'bg-slate-900 text-white',
  cancel: 'bg-slate-100 text-slate-700',
  destructive: 'bg-red-600 text-white',
} as const;

// A branded replacement for the browser's plain confirm()/alert() boxes. Call sites use the same
// title / message / buttons shape as the phone app's AppDialog, so a screen ported from the phone
// app keeps the same calls.
export function AppDialogProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [options, setOptions] = useState<DialogOptions | null>(null);
  const [typedValue, setTypedValue] = useState('');

  const show = useCallback((next: DialogOptions) => {
    setTypedValue('');
    setOptions(next);
  }, []);
  const close = useCallback(() => setOptions(null), []);
  const value = useMemo(() => ({ show }), [show]);

  const buttons: DialogButton[] = options?.buttons?.length
    ? options.buttons
    : [{ text: t('common.ok'), style: 'default' }];
  const confirmWord = options?.requireTypedConfirmation;
  const confirmLocked = Boolean(confirmWord) && typedValue !== confirmWord;
  const stacked = buttons.length > 2;
  const Icon = options?.icon;

  return (
    <DialogContext.Provider value={value}>
      {children}
      <ModalCard
        open={options !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        hasDescription={Boolean(options?.message)}
      >
        {Icon && options && (
          <div
            className={cn(
              'mx-auto mb-4 flex size-14 items-center justify-center rounded-full',
              options.iconBg === undefined && 'bg-red-50',
              options.iconColor === undefined && 'text-red-600',
            )}
            style={{ backgroundColor: options.iconBg, color: options.iconColor }}
          >
            <Icon size={28} aria-hidden="true" />
          </div>
        )}
        <ModalTitle>{options?.title}</ModalTitle>
        {options?.message && <ModalDescription>{options.message}</ModalDescription>}

        {confirmWord && (
          <input
            type="text"
            value={typedValue}
            onChange={(event) => setTypedValue(event.target.value)}
            placeholder={t('dialog.typePlaceholder', { word: confirmWord })}
            aria-label={t('dialog.typePlaceholder', { word: confirmWord })}
            autoCapitalize="characters"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            className="mb-5 w-full rounded-[14px] border-[1.5px] border-slate-200 bg-slate-50 px-4 py-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-slate-400"
          />
        )}

        <div className={cn('flex gap-[10px]', stacked && 'flex-col')}>
          {buttons.map((button, index) => {
            const disabled = button.style === 'destructive' && confirmLocked;
            return (
              <button
                key={index}
                type="button"
                disabled={disabled}
                onClick={() => {
                  close();
                  button.onPress?.();
                }}
                className={cn(
                  'cursor-pointer rounded-[14px] py-[14px] text-[15px] font-bold',
                  stacked ? 'w-full' : 'flex-1',
                  BUTTON_STYLES[button.style ?? 'default'],
                  disabled && 'cursor-not-allowed opacity-40',
                )}
              >
                {button.text}
              </button>
            );
          })}
        </div>
      </ModalCard>
    </DialogContext.Provider>
  );
}

export function useAppDialog(): DialogContextValue {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error('useAppDialog must be used within an AppDialogProvider');
  }
  return context;
}
