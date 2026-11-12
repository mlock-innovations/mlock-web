import { describe, expect, it, vi } from 'vitest';
import { createSingleFlight } from '@/lib/bookings/single-flight';

function gate(): { promise: Promise<void>; open: () => void } {
  let open: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { promise, open };
}

describe('createSingleFlight: a second tap while the first is still running does nothing', () => {
  it('runs the task and hands back its result', async () => {
    const flight = createSingleFlight();
    expect(await flight.run(async () => 42)).toEqual({ ran: true, value: 42 });
  });

  it('refuses a second task while the first is running, without starting it', async () => {
    const flight = createSingleFlight();
    const first = gate();
    const slow = vi.fn(async () => first.promise);
    const second = vi.fn(async () => undefined);

    const running = flight.run(slow);
    expect(flight.isRunning()).toBe(true);
    expect(await flight.run(second)).toEqual({ ran: false });
    expect(second).not.toHaveBeenCalled();

    first.open();
    await running;
    expect(flight.isRunning()).toBe(false);
  });

  it('allows the next task once the first has finished', async () => {
    const flight = createSingleFlight();
    await flight.run(async () => 1);
    expect(await flight.run(async () => 2)).toEqual({ ran: true, value: 2 });
  });

  it('lets go after a task fails, so the person can try again, and passes the failure on', async () => {
    const flight = createSingleFlight();
    await expect(flight.run(async () => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    expect(flight.isRunning()).toBe(false);
    expect(await flight.run(async () => 'again')).toEqual({ ran: true, value: 'again' });
  });

  it('holds the lock from the moment run is called, even for a task that starts later', async () => {
    const flight = createSingleFlight();
    const first = gate();
    const running = flight.run(async () => first.promise);
    expect(flight.isRunning()).toBe(true);
    first.open();
    await running;
  });
});
