import { describe, expect, it } from 'vitest';
import { overtimeQuoteReaction } from '@/lib/bookings/quote-reaction';

describe('overtimeQuoteReaction', () => {
  it('keeps the sheet as it is when the amount has not moved', () => {
    expect(overtimeQuoteReaction(2600, { kind: 'quote', amountPaise: 2600 })).toEqual({ kind: 'keep' });
  });

  it('shows the new amount when the overtime has grown', () => {
    expect(overtimeQuoteReaction(2600, { kind: 'quote', amountPaise: 2800 })).toEqual({ kind: 'update', amountPaise: 2800 });
  });

  it('shows the new amount when it has gone down, for example after the grace time was changed', () => {
    expect(overtimeQuoteReaction(2600, { kind: 'quote', amountPaise: 2400 })).toEqual({ kind: 'update', amountPaise: 2400 });
  });

  it('closes the sheet when nothing is owed any more', () => {
    expect(overtimeQuoteReaction(2600, { kind: 'quote', amountPaise: 0 })).toEqual({ kind: 'close' });
  });

  it('keeps the last amount when the server could not be asked', () => {
    expect(overtimeQuoteReaction(2600, { kind: 'unavailable' })).toEqual({ kind: 'keep' });
  });
});
