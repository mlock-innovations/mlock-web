import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FlatRow } from '@/components/flat/FlatRow';
import { FlatRows } from '@/components/flat/FlatRows';

afterEach(cleanup);

function hairlines(container: HTMLElement): number {
  return container.querySelectorAll('div[aria-hidden="true"].h-px').length;
}

describe('FlatRows', () => {
  it('puts a hairline between rows but not after the last one', () => {
    const { container } = render(
      <FlatRows>
        <FlatRow label="A" value="1" />
        <FlatRow label="B" value="2" />
        <FlatRow label="C" value="3" />
      </FlatRows>,
    );
    expect(hairlines(container)).toBe(2);
  });

  it('skips rows that are switched off with a false condition', () => {
    const showMiddle = false;
    const { container } = render(
      <FlatRows>
        <FlatRow label="A" value="1" />
        {showMiddle && <FlatRow label="B" value="2" />}
        <FlatRow label="C" value="3" />
      </FlatRows>,
    );
    expect(hairlines(container)).toBe(1);
    expect(container.textContent).not.toContain('B');
  });

  it('has no hairline at all for a single row', () => {
    const { container } = render(
      <FlatRows>
        <FlatRow label="A" value="1" />
      </FlatRows>,
    );
    expect(hairlines(container)).toBe(0);
  });
});
