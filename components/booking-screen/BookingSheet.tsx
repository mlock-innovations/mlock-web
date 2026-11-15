'use client';

import { useEffect, useRef, useState } from 'react';
import type { PointerEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { clampSheetHeight, settleSheet, snapHeights, toggleSnap } from '@/lib/bookings/sheet-snap';
import type { SheetSnap } from '@/lib/bookings/sheet-snap';
import { collapseProgress } from '@/lib/bookings/header-collapse';
import { SheetScrollContext } from './sheet-scroll';
import { useMediaQuery, WIDE_PANEL_QUERY, WIDE_PANEL_WIDTH_PX } from '@/lib/use-media-query';

/** A finger that moved less than this (pixels) between touching and lifting was a tap, not a drag. */
const TAP_SLOP_PX = 4;
/** Speed of the drag is measured over the last stretch of this many milliseconds. */
const VELOCITY_WINDOW_MS = 120;

interface Drag {
  readonly pointerId: number;
  readonly startY: number;
  readonly startHeight: number;
  moved: boolean;
  lastHeight: number;
  samples: { t: number; h: number }[];
}

/** The scrolling area of the sheet. It tells whatever is inside how far it has been scrolled (0 to 1). The browser's own scroll anchoring is off: it would fight the top block folding away and undo the scroll. */
function ScrollBody({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(0);
  return (
    <SheetScrollContext.Provider value={progress}>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [overflow-anchor:none]" onScroll={(event) => setProgress(collapseProgress(event.currentTarget.scrollTop))}>
        {children}
      </div>
    </SheetScrollContext.Provider>
  );
}

interface BookingSheetProps {
  children: ReactNode;
  /** Told the resting height (not the height during a drag), so the map can keep its view clear of the sheet. */
  onRestHeightChange?: (heightPx: number) => void;
}

/**
 * The white sheet over the map. On wide screens it becomes a full-height panel on the right instead.
 * On a phone it rests at 40% or 65% of the space it sits in (the page area above the tab
 * bar). Drag or flick the handle, or tap it, to switch. Its content scrolls inside it.
 */
export function BookingSheet({ children, onRestHeightChange }: BookingSheetProps) {
  const { t } = useTranslation();
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const ignoreClickRef = useRef(false);
  const [containerPx, setContainerPx] = useState(0);
  const [snap, setSnap] = useState<SheetSnap>('collapsed');
  const [dragHeight, setDragHeight] = useState<number | null>(null);

  const wide = useMediaQuery(WIDE_PANEL_QUERY);
  const restHeight = snapHeights(containerPx)[snap];

  useEffect(() => {
    const parent = sheetRef.current?.parentElement;
    if (parent === null || parent === undefined) return undefined;
    const measure = (): void => setContainerPx(parent.clientHeight);
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(parent);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (restHeight > 0) onRestHeightChange?.(restHeight);
  }, [restHeight, onRestHeightChange]);

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>): void => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: restHeight,
      moved: false,
      lastHeight: restHeight,
      samples: [{ t: event.timeStamp, h: restHeight }],
    };
    ignoreClickRef.current = false;
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>): void => {
    const drag = dragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;
    const delta = drag.startY - event.clientY;
    if (Math.abs(delta) > TAP_SLOP_PX) drag.moved = true;
    if (!drag.moved) return;
    const height = clampSheetHeight(drag.startHeight + delta, containerPx);
    drag.lastHeight = height;
    drag.samples.push({ t: event.timeStamp, h: height });
    setDragHeight(height);
  };

  const finishDrag = (event: PointerEvent<HTMLButtonElement>): void => {
    const drag = dragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (!drag.moved) return;
    ignoreClickRef.current = true;
    const last = drag.samples[drag.samples.length - 1];
    const first = drag.samples.find((sample) => last !== undefined && sample.t >= last.t - VELOCITY_WINDOW_MS);
    const seconds = last !== undefined && first !== undefined ? (last.t - first.t) / 1000 : 0;
    const velocity = last !== undefined && first !== undefined && seconds > 0 ? (last.h - first.h) / seconds : 0;
    setSnap(settleSheet(drag.lastHeight, containerPx, velocity));
    setDragHeight(null);
  };

  const onClick = (): void => {
    if (ignoreClickRef.current) {
      ignoreClickRef.current = false;
      return;
    }
    setSnap((current) => toggleSnap(current));
  };

  if (wide) {
    return (
      <div
        ref={sheetRef}
        style={{ width: `${WIDE_PANEL_WIDTH_PX}px` }}
        className="absolute inset-y-0 right-0 z-10 flex flex-col border-l border-slate-200 bg-white"
      >
        <ScrollBody>{children}</ScrollBody>
      </div>
    );
  }

  const style = { height: containerPx === 0 ? '40%' : `${dragHeight ?? restHeight}px` };

  return (
    <div
      ref={sheetRef}
      style={style}
      className={`absolute inset-x-0 bottom-0 z-10 mx-auto flex w-full max-w-[480px] flex-col rounded-t-3xl bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.08)] ${
        dragHeight === null ? 'transition-[height] duration-200 ease-out' : ''
      }`}
    >
      <button
        type="button"
        aria-label={t('bookings.sheetToggle')}
        aria-expanded={snap === 'expanded'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClick={onClick}
        className="flex w-full shrink-0 cursor-grab touch-none justify-center pb-1.5 pt-2.5 active:cursor-grabbing"
      >
        <span className="h-1 w-10 rounded-full bg-slate-300" aria-hidden="true" />
      </button>
      <ScrollBody>{children}</ScrollBody>
    </div>
  );
}
