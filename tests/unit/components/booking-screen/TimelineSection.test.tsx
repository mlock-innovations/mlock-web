import '@/lib/i18n';
import { cleanup, render, screen } from '@testing-library/react';
import type { IconType } from 'react-icons';
import {
  IoCardOutline,
  IoCheckmarkCircleOutline,
  IoCloseCircleOutline,
  IoEllipseOutline,
  IoLockClosedOutline,
  IoLockOpenOutline,
  IoLogInOutline,
  IoLogOutOutline,
  IoTimeOutline,
  IoTimerOutline,
} from 'react-icons/io5';
import { describe, expect, it } from 'vitest';
import { TimelineSection } from '@/components/booking-screen/TimelineSection';
import type { BookingEvent } from '@/lib/bookings/types';

const event = (id: string, eventType: string): BookingEvent => ({
  id,
  eventType,
  fromStatus: null,
  toStatus: null,
  triggeredBy: 'system',
  metadata: null,
  createdAt: '2026-11-03T10:00:00.000Z',
});

/** What an icon draws inside its SVG, so two icons can be compared without guessing how the library draws them. */
function drawingOf(Icon: IconType): string {
  const view = render(<Icon size={12} />);
  const drawing = view.container.querySelector('svg')?.innerHTML ?? '';
  cleanup();
  return drawing;
}

function dotDrawing(): string {
  const svg = document.querySelector('span.size-\\[22px\\] svg');
  return svg === null ? '' : svg.innerHTML;
}

describe('TimelineSection: icons are the outline icons the phone app uses', () => {
  it.each<[string, IconType]>([
    ['booking_confirmed', IoCheckmarkCircleOutline],
    ['booking_checked_in', IoLogInOutline],
    ['booking_checked_out', IoLogOutOutline],
    ['booking_cancelled', IoCloseCircleOutline],
    ['booking_expired', IoTimerOutline],
    ['payment_succeeded', IoCardOutline],
    ['payment_failed', IoCardOutline],
    ['overtime_payment_succeeded', IoTimeOutline],
    ['door_opened', IoLockOpenOutline],
    ['door_closed', IoLockClosedOutline],
    ['locker_held', IoLockClosedOutline],
    ['some_new_event', IoEllipseOutline],
  ])('%s', (eventType, expected) => {
    const expectedDrawing = drawingOf(expected);
    expect(expectedDrawing).not.toBe('');
    render(<TimelineSection events={[event('e-1', eventType)]} />);
    expect(dotDrawing()).toBe(expectedDrawing);
  });
});

describe('TimelineSection: the rest of the layout', () => {
  it('says so when nothing has happened yet', () => {
    render(<TimelineSection events={[]} />);
    expect(screen.getByText('No activity recorded yet')).toBeTruthy();
  });

  it('colours only the newest event title with its own colour', () => {
    render(<TimelineSection events={[event('e-1', 'booking_confirmed'), event('e-2', 'door_opened')]} />);
    const first = screen.getByText('Booking Confirmed');
    const last = screen.getByText('Locker Opened');
    expect(first.getAttribute('style')).toBeNull();
    expect(last.getAttribute('style')).toContain('color');
  });
});
