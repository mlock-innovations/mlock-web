import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DurationSection } from '@/components/booking-flow/duration/DurationSection';
import type { DurationView } from '@/lib/booking-flow/duration/duration-view';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage('en');
});

/** Monday 2 November 2026, 8:43 pm: the evening the page offered a length the server refused. */
const NOW = new Date(2026, 10, 2, 20, 43);
const SHOWING_30: DurationView = { selected: 30, shown: 30, uncommitted: false };
const NOTHING: DurationView = { selected: null, shown: null, uncommitted: false };

interface Options {
  options?: readonly number[];
  view?: DurationView;
  latestEnd?: string | null;
}

function renderSection({ options = [30], view = SHOWING_30, latestEnd = '09:30 pm' }: Options = {}) {
  render(
    <DurationSection
      options={options}
      view={view}
      latestEnd={latestEnd}
      minMinutes={30}
      accent="#2563eb"
      now={NOW}
      onMove={vi.fn()}
      onCommit={vi.fn()}
    />,
  );
}

describe('DurationSection: the latest end time', () => {
  it('names the latest time a booking may end, so the person knows the limit before paying', () => {
    renderSection();
    expect(screen.getByText('Booking must end by 09:30 pm')).toBeTruthy();
  });

  it('shows no limit for a station that is open all day', () => {
    renderSection({ latestEnd: null });
    expect(screen.queryByText(/must end by/i)).toBeNull();
  });

  it('still names the limit when no length fits, next to the closing-soon message', () => {
    renderSection({ options: [], view: NOTHING });
    expect(screen.getByText(en.duration.closed)).toBeTruthy();
    expect(screen.getByText('Booking must end by 09:30 pm')).toBeTruthy();
  });

  it('reads in Hindi', async () => {
    await i18n.changeLanguage('hi');
    renderSection();
    expect(screen.getByText(hi.duration.latestEnd.replace('{{time}}', '09:30 pm'))).toBeTruthy();
  });
});

describe('DurationSection: only the lengths that fit', () => {
  it('offers just 30 minutes when that is all that fits, with no 1 hour shortcut', () => {
    renderSection({ options: [30] });
    expect(screen.getAllByText('30 min').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: '1 hr' })).toBeNull();
  });

  it('offers the 1 hour shortcut when 1 hour fits', () => {
    renderSection({ options: [30, 60], view: { selected: 60, shown: 60, uncommitted: false } });
    expect(screen.getByRole('button', { name: '1 hr' })).toBeTruthy();
  });
});
