import { describe, expect, it } from 'vitest';
import { clampSheetHeight, settleSheet, snapHeights, toggleSnap } from '@/lib/bookings/sheet-snap';

describe('snapHeights: the two resting heights are 40% and 65% of the space, as in the phone app', () => {
  it('works them out from the height of the area', () => {
    expect(snapHeights(800)).toEqual({ collapsed: 320, expanded: 520 });
  });
  it('rounds to whole pixels', () => {
    expect(snapHeights(701)).toEqual({ collapsed: 280, expanded: 456 });
  });
  it('gives zeros for an area that is not measured yet or not a real number', () => {
    expect(snapHeights(0)).toEqual({ collapsed: 0, expanded: 0 });
    expect(snapHeights(Number.NaN)).toEqual({ collapsed: 0, expanded: 0 });
    expect(snapHeights(-5)).toEqual({ collapsed: 0, expanded: 0 });
  });
});

describe('clampSheetHeight: the sheet cannot be dragged smaller than 40% or bigger than 65%', () => {
  it('keeps a height inside the range', () => {
    expect(clampSheetHeight(400, 800)).toBe(400);
  });
  it('stops at the ends', () => {
    expect(clampSheetHeight(100, 800)).toBe(320);
    expect(clampSheetHeight(700, 800)).toBe(520);
  });
  it('falls back to the collapsed height for a height that is not a number', () => {
    expect(clampSheetHeight(Number.NaN, 800)).toBe(320);
  });
});

describe('settleSheet: where the sheet comes to rest after a drag', () => {
  it('goes to the nearer height when let go slowly', () => {
    expect(settleSheet(350, 800, 0)).toBe('collapsed');
    expect(settleSheet(500, 800, 0)).toBe('expanded');
  });
  it('treats exactly halfway as collapsed, the safer resting place', () => {
    expect(settleSheet(420, 800, 0)).toBe('collapsed');
  });
  it('a fast flick up opens it, wherever the finger let go', () => {
    expect(settleSheet(340, 800, 900)).toBe('expanded');
  });
  it('a fast flick down closes it', () => {
    expect(settleSheet(510, 800, -900)).toBe('collapsed');
  });
  it('a slow drag does not count as a flick', () => {
    expect(settleSheet(350, 800, 200)).toBe('collapsed');
  });
  it('rests collapsed when the area is not measured', () => {
    expect(settleSheet(500, 0, 0)).toBe('collapsed');
  });
});

describe('toggleSnap', () => {
  it('switches between the two', () => {
    expect(toggleSnap('collapsed')).toBe('expanded');
    expect(toggleSnap('expanded')).toBe('collapsed');
  });
});
