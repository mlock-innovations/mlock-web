import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'app/globals.css'), 'utf8');

// The exact colours the phone app uses. Tailwind 4 ships slightly different shades under the same
// names, so these are set explicitly to keep the web app identical to the phone app.
const MOBILE_PALETTE: Record<string, string> = {
  'slate-50': '#f8fafc',
  'slate-100': '#f1f5f9',
  'slate-200': '#e2e8f0',
  'slate-300': '#cbd5e1',
  'slate-400': '#94a3b8',
  'slate-500': '#64748b',
  'slate-600': '#475569',
  'slate-700': '#334155',
  'slate-900': '#0f172a',
  'green-50': '#f0fdf4',
  'green-300': '#86efac',
  'green-400': '#4ade80',
  'green-500': '#22c55e',
  'green-600': '#16a34a',
  'red-50': '#fef2f2',
  'red-200': '#fecaca',
  'red-300': '#fca5a5',
  'red-400': '#f87171',
  'red-600': '#dc2626',
  'amber-50': '#fffbeb',
  'amber-300': '#fcd34d',
  'amber-400': '#fbbf24',
  'amber-600': '#d97706',
  'amber-700': '#b45309',
  'blue-50': '#eff6ff',
  'blue-600': '#2563eb',
  'violet-600': '#7c3aed',
  'cyan-600': '#0891b2',
  'orange-700': '#c2410c',
};

describe('mobile palette in app/globals.css', () => {
  it('defines every phone-app colour at its exact value', () => {
    const wrong = Object.entries(MOBILE_PALETTE)
      .filter(([name, hex]) => !new RegExp(`--color-${name}:\\s*${hex}\\b`, 'i').test(css))
      .map(([name, hex]) => `${name} should be ${hex}`);
    expect(wrong).toEqual([]);
  });
});
