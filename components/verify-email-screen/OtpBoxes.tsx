'use client';

import { CODE_LENGTH } from '@/lib/email-verification/use-email-verification';

export interface OtpBoxesProps {
  /** The digits typed so far. */
  readonly code: string;
  readonly onChange: (text: string) => void;
  /** The accessible name of the input (the boxes themselves are only a drawing). */
  readonly label: string;
  readonly disabled?: boolean;
}

type BoxState = 'filled' | 'active' | 'empty';

const BOX_STYLES: Readonly<Record<BoxState, string>> = {
  empty: 'border-transparent bg-slate-100',
  active: 'border-green-500 bg-white',
  filled: 'border-transparent bg-green-50',
};

function boxState(index: number, typed: number): BoxState {
  if (index < typed) return 'filled';
  return index === typed ? 'active' : 'empty';
}

/**
 * Six boxes for the emailed code. One real input sits invisibly on top of them, so tapping a box,
 * pasting, the number keypad and the phone's "use code from email" suggestion all work.
 */
export function OtpBoxes({ code, onChange, label, disabled = false }: OtpBoxesProps) {
  return (
    <div className="relative">
      <div className="flex gap-2.5" aria-hidden="true">
        {Array.from({ length: CODE_LENGTH }, (_, index) => {
          const state = boxState(index, code.length);
          return (
            <div
              key={index}
              data-testid="otp-box"
              data-state={state}
              className={`relative flex h-14 flex-1 items-center justify-center rounded-xl border-2 text-[21px] font-extrabold text-slate-900 ${BOX_STYLES[state]}`}
            >
              {code[index] ?? ''}
              {state === 'active' && <span data-testid="otp-cursor" className="absolute bottom-2.5 h-5 w-0.5 rounded-[1px] bg-green-500" />}
            </div>
          );
        })}
      </div>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={CODE_LENGTH}
        aria-label={label}
        value={code}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        autoFocus
        className="absolute inset-0 size-full cursor-text bg-transparent text-transparent opacity-0 caret-transparent"
      />
    </div>
  );
}
