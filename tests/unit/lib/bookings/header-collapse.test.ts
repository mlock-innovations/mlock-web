import { describe, expect, it } from 'vitest';
import {
  bigBlockStyle,
  COLLAPSE_DISTANCE_PX,
  COMPACT_ROW_PX,
  collapseProgress,
  compactRowStyle,
} from '@/lib/bookings/header-collapse';

describe('collapseProgress: how far the top block has shrunk, 0 (full) to 1 (compact)', () => {
  it('is 0 at the top, 1 after the full distance, and linear in between', () => {
    expect(collapseProgress(0)).toBe(0);
    expect(collapseProgress(COLLAPSE_DISTANCE_PX / 2)).toBe(0.5);
    expect(collapseProgress(COLLAPSE_DISTANCE_PX)).toBe(1);
  });

  it('stays at 1 however far down the person scrolls', () => {
    expect(collapseProgress(COLLAPSE_DISTANCE_PX + 1)).toBe(1);
    expect(collapseProgress(100_000)).toBe(1);
  });

  it('treats the rubber-band pull above the top (negative) as 0', () => {
    expect(collapseProgress(-25)).toBe(0);
  });

  it('answers 0 for a broken number rather than letting NaN reach the layout', () => {
    expect(collapseProgress(Number.NaN)).toBe(0);
    expect(collapseProgress(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('uses the same 60 pixels as the phone app', () => {
    expect(COLLAPSE_DISTANCE_PX).toBe(60);
    expect(COMPACT_ROW_PX).toBe(78);
  });
});

describe('bigBlockStyle: the full block fades and folds away', () => {
  it('is fully visible and not clipped at rest, even before it has been measured', () => {
    expect(bigBlockStyle(0, 0)).toEqual({ opacity: 1, maxHeight: undefined, marginBottom: 4 });
    expect(bigBlockStyle(0, 300)).toEqual({ opacity: 1, maxHeight: undefined, marginBottom: 4 });
  });

  it('shrinks its height from the measured height down to 0 as the progress goes up', () => {
    expect(bigBlockStyle(0.5, 300)).toEqual({ opacity: 0.5, maxHeight: 150, marginBottom: 2 });
    expect(bigBlockStyle(1, 300)).toEqual({ opacity: 0, maxHeight: 0, marginBottom: 0 });
  });

  it('does not clip while the height is unknown, so nothing is ever cut off by a guess', () => {
    expect(bigBlockStyle(0.5, 0).maxHeight).toBeUndefined();
    expect(bigBlockStyle(1, Number.NaN).maxHeight).toBeUndefined();
  });
});

describe('compactRowStyle: the small row grows in as the block above folds away', () => {
  it('is invisible and 0 high at rest, and 78 high and fully visible when collapsed', () => {
    expect(compactRowStyle(0)).toEqual({ opacity: 0, height: 0 });
    expect(compactRowStyle(0.5)).toEqual({ opacity: 0.5, height: 39 });
    expect(compactRowStyle(1)).toEqual({ opacity: 1, height: COMPACT_ROW_PX });
  });
});
