import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Home page spacing above the tab bar', () => {
  const source = readFileSync(resolve(process.cwd(), 'app/(app)/dashboard/page.tsx'), 'utf8');

  it('no longer leaves room for the old floating tab bar', () => {
    expect(source).not.toMatch(/bottom-24/);
  });

  it('keeps the station cards just above the tab bar', () => {
    expect(source).toMatch(/className="bottom-3 md:bottom-2"/);
  });
});
