import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { LockerPickerBody } from '@/components/stations/locker-picker/LockerPickerBody';

const mocked = vi.hoisted(() => {
  const make = (id: string, lockerNumber: string, columnPosition: number) => ({
    id,
    lockerNumber,
    rowPosition: 1,
    columnPosition,
    status: 'available' as const,
    size: 'small',
    displayName: 'Small',
    heightCm: null,
    widthCm: null,
    depthCm: null,
    maxWeightKg: null,
  });
  return { lockers: [make('l-1', 'A1', 1), make('l-2', 'A2', 2)] };
});

vi.mock('@/lib/stations/use-lockers', () => ({
  useLockers: () => ({ data: mocked.lockers, isError: false, refetch: () => undefined }),
}));

afterEach(cleanup);

const pick = (number: string) => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${number},`) }));

describe('LockerPickerBody', () => {
  it('shows no warning before or after a locker is chosen when nothing went wrong', () => {
    render(<LockerPickerBody stationId="s-1" onContinue={() => undefined} />);
    expect(screen.queryByRole('alert')).toBeNull();
    pick('A1');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('lets Continue through with the chosen locker', () => {
    const onContinue = vi.fn();
    render(<LockerPickerBody stationId="s-1" onContinue={onContinue} />);
    pick('A2');
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onContinue.mock.calls[0]?.[0]).toMatchObject({ id: 'l-2' });
  });
});
