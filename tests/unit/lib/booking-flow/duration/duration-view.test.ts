import { describe, expect, it } from 'vitest';
import { durationView } from '@/lib/booking-flow/duration/duration-view';

const OPTIONS = [30, 60, 90, 120, 150];

describe('durationView', () => {
  it('starts on one hour when it is on offer', () => {
    expect(durationView(OPTIONS, null, null)).toEqual({ selected: 60, shown: 60, uncommitted: false });
  });
  it('starts on the shortest length when one hour is not on offer', () => {
    expect(durationView([30], null, null).selected).toBe(30);
    expect(durationView([90, 120], null, null).selected).toBe(90);
  });
  it('has nothing to show when nothing is on offer', () => {
    expect(durationView([], null, null)).toEqual({ selected: null, shown: null, uncommitted: false });
    expect(durationView([], 60, 90)).toEqual({ selected: null, shown: null, uncommitted: false });
  });
  it('keeps the length the person chose while it is still on offer', () => {
    expect(durationView(OPTIONS, 120, null)).toEqual({ selected: 120, shown: 120, uncommitted: false });
  });
  it('moves a chosen length that is no longer on offer to the longest one that still is', () => {
    expect(durationView([30, 60, 90], 150, null).selected).toBe(90);
    expect(durationView([30], 120, null).selected).toBe(30);
  });
  it('moves a chosen length that is shorter than everything on offer to the shortest', () => {
    expect(durationView([60, 90], 30, null).selected).toBe(60);
  });
  it('shows the live position of the thumb while it is being dragged, and says it is not yet chosen', () => {
    expect(durationView(OPTIONS, 60, 120)).toEqual({ selected: 60, shown: 120, uncommitted: true });
  });
  it('ignores a dragged position that is not on offer', () => {
    expect(durationView(OPTIONS, 60, 45)).toEqual({ selected: 60, shown: 60, uncommitted: false });
  });
  it('is not "uncommitted" when the thumb is dragged back to where it started', () => {
    expect(durationView(OPTIONS, 60, 60).uncommitted).toBe(false);
  });
});
