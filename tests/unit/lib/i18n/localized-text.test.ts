import { describe, expect, it, vi } from 'vitest';
import { joinedText, localizedKey, plainText, resolveText, textKeys } from '@/lib/i18n/localized-text';
import type { Translate } from '@/lib/i18n/localized-text';

/** A translator that shows what it was asked, so the tests can see exactly what was passed. */
const echo: Translate = (key, values) => (values === undefined ? `<${key}>` : `<${key}:${JSON.stringify(values)}>`);

describe('resolveText', () => {
  it('translates a dictionary key', () => {
    expect(resolveText(localizedKey('wallet.tx.title.moneyAdded'), echo)).toBe('<wallet.tx.title.moneyAdded>');
  });

  it('passes the values to fill in along with the key', () => {
    const translate = vi.fn<Translate>().mockReturnValue('Booking #AB12');
    expect(resolveText(localizedKey('wallet.tx.bookingRef', { id: 'AB12' }), translate)).toBe('Booking #AB12');
    expect(translate).toHaveBeenCalledWith('wallet.tx.bookingRef', { id: 'AB12' });
  });

  it('shows plain text exactly as it is, without asking the translator', () => {
    const translate = vi.fn<Translate>();
    expect(resolveText(plainText('Paid at the front desk'), translate)).toBe('Paid at the front desk');
    expect(translate).not.toHaveBeenCalled();
  });

  it('joins parts with a middle dot', () => {
    const text = joinedText([localizedKey('dues.reason.overtime_shortfall'), plainText('INV-9')]);
    expect(resolveText(text, echo)).toBe('<dues.reason.overtime_shortfall> · INV-9');
  });

  it('leaves out parts that come out empty, so no stray dots appear', () => {
    expect(resolveText(joinedText([plainText(''), plainText('INV-9'), plainText('')]), echo)).toBe('INV-9');
    expect(resolveText(joinedText([plainText(''), plainText('')]), echo)).toBe('');
    expect(resolveText(joinedText([]), echo)).toBe('');
  });

  it('works through joined parts inside joined parts', () => {
    const text = joinedText([plainText('A'), joinedText([plainText('B'), plainText('C')])]);
    expect(resolveText(text, echo)).toBe('A · B · C');
  });
});

describe('textKeys', () => {
  it('lists the key of a dictionary text', () => {
    expect(textKeys(localizedKey('wallet.tx.title.refund'))).toEqual(['wallet.tx.title.refund']);
  });

  it('lists nothing for plain text', () => {
    expect(textKeys(plainText('INV-9'))).toEqual([]);
  });

  it('lists every key used inside joined parts, including nested ones', () => {
    const text = joinedText([
      localizedKey('a.one'),
      plainText('x'),
      joinedText([localizedKey('b.two'), localizedKey('c.three', { n: 1 })]),
    ]);
    expect(textKeys(text)).toEqual(['a.one', 'b.two', 'c.three']);
  });
});
