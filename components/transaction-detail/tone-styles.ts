import type { DetailTone } from '@/lib/money-flow/detail/view-types';

/**
 * The colours of each tone, the same shades as the phone app. The class names are written out in full on
 * purpose: Tailwind only creates a class when its whole name appears in the source. Because this is a Record
 * over every tone, adding a tone to the builders will not compile until it gets a colour here.
 */
export const TONE_STYLES: Readonly<Record<DetailTone, { readonly text: string; readonly bg: string }>> = {
  green: { text: 'text-green-600', bg: 'bg-green-50' },
  blue: { text: 'text-blue-600', bg: 'bg-blue-50' },
  purple: { text: 'text-violet-600', bg: 'bg-violet-50' },
  cyan: { text: 'text-cyan-600', bg: 'bg-cyan-50' },
  red: { text: 'text-red-600', bg: 'bg-red-50' },
  orange: { text: 'text-orange-700', bg: 'bg-orange-50' },
  slate: { text: 'text-slate-500', bg: 'bg-slate-50' },
};
