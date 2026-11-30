import { defaultDuration, resolveSelectedMinutes } from '@/lib/money-flow/pricing/duration-options';

export interface DurationView {
  /** The length the price is asked for and the booking is made with. Null when nothing is on offer. */
  readonly selected: number | null;
  /** The length written on screen: the live thumb position while dragging, otherwise the selected length. */
  readonly shown: number | null;
  /** True while the thumb is somewhere other than the selected length, so the price on screen is not for it yet. */
  readonly uncommitted: boolean;
}

/**
 * Works out the two lengths the page needs from what the person did.
 * - chosen: the length they committed to (null until they pick one).
 * - dragging: where the thumb is right now while it is being moved (null otherwise).
 * The selected length is always one that is on offer, even when time passes and the station gets closer to
 * closing, so a price is never asked for a length the server would refuse.
 */
export function durationView(options: readonly number[], chosen: number | null, dragging: number | null): DurationView {
  const selected = chosen === null ? defaultDuration(options) : resolveSelectedMinutes(chosen, options);
  if (selected === null) return { selected: null, shown: null, uncommitted: false };
  const shown = dragging !== null && options.includes(dragging) ? dragging : selected;
  return { selected, shown, uncommitted: shown !== selected };
}
