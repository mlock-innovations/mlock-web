import '@/lib/i18n';
import { fireEvent, render, screen } from '@testing-library/react';
import i18n from 'i18next';
import type { ComponentProps } from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { SheetScrollContext } from '@/components/booking-screen/sheet-scroll';
import { StickyTop } from '@/components/booking-screen/StickyTop';
import type { DoorButton } from '@/lib/bookings/door-button';
import type { Hero } from '@/lib/money-flow/overtime/booking-clock';

type Props = Omit<ComponentProps<typeof StickyTop>, 'children'>;

const COUNTDOWN: Hero = { kind: 'countdown', tone: 'normal', value: '25:00', label: null, note: null, compactLabel: null };
const FREE_TIME: Hero = { kind: 'free-time', tone: 'warning', value: '00:42', label: 'x', note: 'x', compactLabel: 'x' };
const FREE_TIME_UNREADABLE: Hero = { kind: 'free-time', tone: 'warning', value: '--:--', label: 'x', note: 'x', compactLabel: 'x' };
const EXTRA_TIME: Hero = { kind: 'extra-time', tone: 'overtime', value: '01:10', label: 'x', note: 'x', compactLabel: 'x' };

const CHECK_OUT: DoorButton = { kind: 'check-out' };
const OPEN_DOOR: DoorButton = { kind: 'open-door' };
const DOOR_OPEN: DoorButton = { kind: 'door-open' };
const IN_PROGRESS_DOOR_CLOSED: DoorButton = { kind: 'checkout-in-progress', canOpenDoor: true };
const IN_PROGRESS_DOOR_OPEN: DoorButton = { kind: 'checkout-in-progress', canOpenDoor: false };

function show(overrides: Partial<Props> = {}) {
  const props: Props = {
    hero: COUNTDOWN,
    status: 'active',
    button: CHECK_OUT,
    doorOpen: false,
    method: 'wallet',
    amountPaise: 5000,
    durationMinutes: 30,
    isOpeningDoor: false,
    isCheckingOut: false,
    isRefreshing: false,
    onRefresh: vi.fn(),
    onOpenDoor: vi.fn(),
    onCheckout: vi.fn(),
    ...overrides,
  };
  render(
    <SheetScrollContext.Provider value={1}>
      <StickyTop {...props}>
        <div data-testid="big-block" />
      </StickyTop>
    </SheetScrollContext.Provider>,
  );
  return props;
}

/** The box around a piece of text. */
function boxAround(text: string): HTMLElement {
  const box = screen.getByText(text).closest('div');
  if (box === null) throw new Error('No box around: ' + text);
  return box;
}

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('StickyTop compact row: door state words', () => {
  it('says "Door closed" when the door is closed, as the phone app does', () => {
    show({ doorOpen: false });
    expect(screen.getByText('Door closed')).toBeTruthy();
  });

  it('says "Door open" when the door is open, as the phone app does', () => {
    show({ doorOpen: true, button: DOOR_OPEN });
    expect(screen.getByText('Door open')).toBeTruthy();
  });

  it('shows the amount and the payment method line', () => {
    show();
    expect(screen.getByText(/₹50/)).toBeTruthy();
  });
});

describe('StickyTop compact row: after checkout was asked for', () => {
  it('shows the free time left to close the door, without a leading zero', () => {
    show({ hero: FREE_TIME, button: IN_PROGRESS_DOOR_OPEN, doorOpen: true });
    expect(screen.getByText('Close door · 0:42')).toBeTruthy();
  });

  it('says "Close door now" once the free time is over', () => {
    show({ hero: EXTRA_TIME, button: IN_PROGRESS_DOOR_OPEN, doorOpen: true });
    expect(screen.getByText('Close door now')).toBeTruthy();
  });

  it('says "Close the door" without a time when the time cannot be read', () => {
    show({ hero: FREE_TIME_UNREADABLE, button: IN_PROGRESS_DOOR_OPEN, doorOpen: true });
    expect(screen.getByText('Close the door')).toBeTruthy();
  });

  it('shows the notice as an amber box at least 132px wide, like the phone app', () => {
    show({ hero: FREE_TIME, button: IN_PROGRESS_DOOR_OPEN, doorOpen: true });
    const box = boxAround('Close door · 0:42');
    expect(box.classList.contains('bg-amber-50')).toBe(true);
    expect(box.classList.contains('border-amber-200')).toBe(true);
    expect(box.classList.contains('min-w-[132px]')).toBe(true);
  });

  it('offers no Open Door button in the compact row, even when the door is closed again', () => {
    show({ hero: FREE_TIME, button: IN_PROGRESS_DOOR_CLOSED, doorOpen: false });
    expect(screen.queryByRole('button', { name: 'Open Door' })).toBeNull();
    expect(screen.getByText('Close door · 0:42')).toBeTruthy();
  });
});

describe('StickyTop compact row: before checkout', () => {
  it('shows the Open Door button before the door was ever opened, and it opens the door', () => {
    const props = show({ button: OPEN_DOOR });
    fireEvent.click(screen.getByRole('button', { name: 'Open Door' }));
    expect(props.onOpenDoor).toHaveBeenCalledTimes(1);
  });

  it('shows the Check Out button once the door was opened and closed again, and it checks out', () => {
    const props = show({ button: CHECK_OUT });
    fireEvent.click(screen.getByRole('button', { name: 'Check Out' }));
    expect(props.onCheckout).toHaveBeenCalledTimes(1);
  });

  it('gives both buttons the phone app size: 132px wide at least, with 14px corners', () => {
    show({ button: OPEN_DOOR });
    const button = screen.getByRole('button', { name: 'Open Door' });
    expect(button.classList.contains('min-w-[132px]')).toBe(true);
    expect(button.classList.contains('rounded-[14px]')).toBe(true);
    expect(button.classList.contains('px-5')).toBe(true);
    expect(button.classList.contains('py-[13px]')).toBe(true);
  });

  it('while the door is open shows the same amber box with "Close door"', () => {
    show({ button: DOOR_OPEN, doorOpen: true });
    const box = boxAround('Close door');
    expect(box.classList.contains('bg-amber-50')).toBe(true);
    expect(box.classList.contains('border-amber-200')).toBe(true);
    expect(box.classList.contains('min-w-[132px]')).toBe(true);
  });

  it('cannot be pressed twice while the door is opening', () => {
    show({ button: OPEN_DOOR, isOpeningDoor: true });
    const buttons = screen.getAllByRole('button').filter((button) => button.getAttribute('aria-busy') === 'true');
    expect(buttons.length).toBe(1);
    expect((buttons[0] as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('StickyTop compact row in Hindi', () => {
  it('shows the countdown notice and the door state in Hindi', async () => {
    await i18n.changeLanguage('hi');
    try {
      const notice = i18n.t('bookings.hero.closeDoorTimer', { time: '0:42' });
      const doorClosed = i18n.t('bookings.doorClosedShort');
      expect(notice).not.toBe('Close door · 0:42');
      expect(doorClosed).not.toBe('Door closed');
      show({ hero: FREE_TIME, button: IN_PROGRESS_DOOR_OPEN, doorOpen: false });
      expect(screen.getByText(notice)).toBeTruthy();
      expect(screen.getByText(doorClosed)).toBeTruthy();
    } finally {
      await i18n.changeLanguage('en');
    }
  });
});

/** The small coloured dot just before a label. */
function dotBefore(label: HTMLElement): HTMLElement {
  const dot = label.previousElementSibling;
  if (dot === null) throw new Error('No dot before the label');
  return dot as HTMLElement;
}

describe('StickyTop header: booking status', () => {
  it('writes Active in small grey text with a green dot, as the phone app does', () => {
    show({ status: 'active' });
    const label = screen.getByText('Active');
    expect(label.classList.contains('text-[12.5px]')).toBe(true);
    expect(label.classList.contains('font-bold')).toBe(true);
    expect(label.classList.contains('text-slate-600')).toBe(true);
    const dot = dotBefore(label);
    expect(dot.classList.contains('size-[7px]')).toBe(true);
    expect(dot.classList.contains('bg-green-600')).toBe(true);
  });

  it('writes Confirmed with a blue dot before the door was ever opened', () => {
    show({ status: 'confirmed', button: OPEN_DOOR });
    const label = screen.getByText('Confirmed');
    expect(dotBefore(label).classList.contains('bg-blue-600')).toBe(true);
    expect(screen.queryByText('Active')).toBeNull();
  });

  it('shows no label and no dot for a status it does not know, rather than a wrong word', () => {
    show({ status: 'something-new' });
    expect(screen.queryByText('Active')).toBeNull();
    expect(screen.queryByText('Confirmed')).toBeNull();
  });

  it('writes the status in Hindi', async () => {
    await i18n.changeLanguage('hi');
    try {
      const active = i18n.t('bookings.status.active');
      const confirmed = i18n.t('bookings.status.confirmed');
      expect(active).not.toBe('Active');
      expect(confirmed).not.toBe('Confirmed');
      show({ status: 'confirmed', button: OPEN_DOOR });
      expect(screen.getByText(confirmed)).toBeTruthy();
      expect(screen.queryByText(active)).toBeNull();
    } finally {
      await i18n.changeLanguage('en');
    }
  });
});

describe('StickyTop header: refresh button', () => {
  it('is a 30px round button with the light grey fill and a thin border, as the phone app has', () => {
    show();
    const button = screen.getByRole('button', { name: 'Refresh' });
    expect(button.classList.contains('size-[30px]')).toBe(true);
    expect(button.classList.contains('rounded-full')).toBe(true);
    expect(button.classList.contains('bg-slate-50')).toBe(true);
    expect(button.classList.contains('border')).toBe(true);
    expect(button.classList.contains('border-slate-200')).toBe(true);
  });

  it('asks for a refresh when pressed', () => {
    const props = show();
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(props.onRefresh).toHaveBeenCalledTimes(1);
  });

  it('shows a small spinner and cannot be pressed again while refreshing', () => {
    const props = show({ isRefreshing: true });
    const button = screen.getByRole('button', { name: 'Refresh' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.querySelector('.animate-spin')).not.toBeNull();
    fireEvent.click(button);
    expect(props.onRefresh).toHaveBeenCalledTimes(0);
  });
});
