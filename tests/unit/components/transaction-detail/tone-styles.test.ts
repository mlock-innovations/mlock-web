import { describe, expect, it } from 'vitest';
import { TONE_STYLES } from '@/components/transaction-detail/tone-styles';

describe('TONE_STYLES', () => {
  it('uses the same colours as the phone app for every tone', () => {
    expect(TONE_STYLES).toEqual({
      green: { text: 'text-green-600', bg: 'bg-green-50' }, // #16a34a on #f0fdf4
      blue: { text: 'text-blue-600', bg: 'bg-blue-50' }, // #2563eb on #eff6ff
      purple: { text: 'text-violet-600', bg: 'bg-violet-50' }, // #7c3aed on #f5f3ff
      cyan: { text: 'text-cyan-600', bg: 'bg-cyan-50' }, // #0891b2 on #ecfeff
      red: { text: 'text-red-600', bg: 'bg-red-50' }, // #dc2626 on #fef2f2
      orange: { text: 'text-orange-700', bg: 'bg-orange-50' }, // #c2410c on #fff7ed
      slate: { text: 'text-slate-500', bg: 'bg-slate-50' }, // #64748b on #f8fafc
    });
  });
});
