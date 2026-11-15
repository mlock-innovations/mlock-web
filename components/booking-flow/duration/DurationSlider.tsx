'use client';

import { useEffect, useRef } from 'react';

interface DurationSliderProps {
  options: readonly number[];
  /** The length the thumb sits on. */
  value: number;
  accent: string;
  label: string;
  /** Called on every step while the thumb moves. Only the picture changes; no price is asked for. */
  onMove: (minutes: number) => void;
  /** Called when the person lets go (or leaves the slider). This is the length the price is asked for. */
  onCommit: (minutes: number) => void;
}

/**
 * The length slider. Moving the thumb only changes what is written on screen; the price is asked for once,
 * when the person lets go. The browser's own "change" event is used for that because it fires for a mouse, a
 * finger and the keyboard alike, and leaving the slider commits what is shown, so the screen can never be
 * left showing one length with the price of another.
 */
export function DurationSlider({ options, value, accent, label, onMove, onCommit }: DurationSliderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const latest = useRef({ options, onCommit });

  useEffect(() => {
    latest.current = { options, onCommit };
  });

  useEffect(() => {
    const input = inputRef.current;
    if (input === null) return undefined;
    const commit = (): void => {
      const minutes = latest.current.options[input.valueAsNumber];
      if (minutes !== undefined) latest.current.onCommit(minutes);
    };
    input.addEventListener('change', commit);
    input.addEventListener('blur', commit);
    return () => {
      input.removeEventListener('change', commit);
      input.removeEventListener('blur', commit);
    };
  }, []);

  const index = Math.max(options.indexOf(value), 0);
  return (
    <input
      ref={inputRef}
      type="range"
      min={0}
      max={Math.max(options.length - 1, 0)}
      step={1}
      value={index}
      aria-label={label}
      onChange={(event) => {
        const minutes = options[Number(event.target.value)];
        if (minutes !== undefined) onMove(minutes);
      }}
      className="mt-1 block h-9 w-full cursor-pointer"
      style={{ accentColor: accent }}
    />
  );
}
