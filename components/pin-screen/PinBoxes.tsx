'use client';

import { useState } from 'react';
import { digitsOnly, PIN_LENGTH } from '@/lib/pin/pin-rules';

interface PinBoxesProps {
  readonly value: string;
  readonly onChange: (digits: string) => void;
  /** Names the field for screen readers, for example "Enter a 6-digit PIN". */
  readonly label: string;
  /** The two PINs do not match: every box turns red. */
  readonly invalid?: boolean;
}

/**
 * Six boxes that only draw the PIN as dots, laid over one real number field that holds the value and the
 * keyboard. The field is invisible but covers the boxes, so a click anywhere lands in it. It hides what is typed
 * (so a screen reader does not read the PIN aloud) and lets through digits only.
 */
export function PinBoxes({ value, onChange, label, invalid = false }: PinBoxesProps) {
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, PIN_LENGTH - 1);

  return (
    <div className="relative">
      <div className="flex gap-2.5" aria-hidden="true">
        {Array.from({ length: PIN_LENGTH }, (_, index) => {
          const active = focused && index === activeIndex;
          const look = invalid ? 'border-red-200 bg-red-50' : active ? 'border-slate-900 bg-white' : 'border-slate-200 bg-slate-50';
          return (
            <div
              key={index}
              data-testid="pin-box"
              data-filled={index < value.length}
              data-active={active}
              data-invalid={invalid}
              className={`flex h-[54px] flex-1 items-center justify-center rounded-xl border-[1.5px] ${look}`}
            >
              {index < value.length && <span className="size-[11px] rounded-full bg-slate-900" />}
            </div>
          );
        })}
      </div>
      <input
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={PIN_LENGTH}
        aria-label={label}
        aria-invalid={invalid}
        value={value}
        onChange={(event) => onChange(digitsOnly(event.target.value))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="absolute inset-0 size-full cursor-text opacity-0"
      />
    </div>
  );
}
