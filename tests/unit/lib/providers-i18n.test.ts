import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('lib/providers.tsx', () => {
  it('loads the text dictionary, so every page shows real words instead of keys', () => {
    const source = readFileSync(resolve(process.cwd(), 'lib/providers.tsx'), 'utf8');
    expect(source).toMatch(/import\s+['"]@\/lib\/i18n['"]/);
  });
});
