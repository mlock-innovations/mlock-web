import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOTS = ['app', 'components', 'lib'];

function sourceFiles(dir: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) found.push(...sourceFiles(path));
    else if (/\.(ts|tsx)$/.test(name)) found.push(path);
  }
  return found;
}

// Turning paise into rupees and rounding to whole rupees: ₹20.50 would be written as ₹21 (or ₹20).
const WHOLE_RUPEE_ROUNDING = /\/\s*100\s*\)\s*\.toFixed\(\s*0\s*\)/;

describe('money on screen', () => {
  it('is always written by the shared formatter, never by a local copy that rounds to whole rupees', () => {
    const offenders = ROOTS.flatMap(sourceFiles)
      .filter((file) => WHOLE_RUPEE_ROUNDING.test(readFileSync(file, 'utf8')))
      .map((file) => relative(process.cwd(), file))
      .sort();
    expect(offenders).toEqual([]);
  });
});
