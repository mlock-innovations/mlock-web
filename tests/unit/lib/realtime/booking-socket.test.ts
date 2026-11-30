import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBookingSocket, PING_EVERY_MS } from '@/lib/realtime/booking-socket';
import type { RealtimeConnection, SocketHandlers, SocketLike } from '@/lib/realtime/booking-socket';

class FakeSocket implements SocketLike {
  readyState = 0;
  sent: string[] = [];
  closeCalls = 0;
  private handlers: SocketHandlers | null = null;
  constructor(readonly url: string) {}
  listen(handlers: SocketHandlers): void {
    this.handlers = handlers;
  }
  send(data: string): void {
    this.sent.push(data);
  }
  close(): void {
    this.closeCalls += 1;
  }
  open(): void {
    this.readyState = 1;
    this.handlers?.onopen();
  }
  receive(message: unknown): void {
    this.handlers?.onmessage(typeof message === 'string' ? message : JSON.stringify(message));
  }
  serverClose(code: number): void {
    this.readyState = 3;
    this.handlers?.onclose(code);
  }
}

function setup(token: string | null = 'tok') {
  const sockets: FakeSocket[] = [];
  const states: RealtimeConnection[] = [];
  const spies = { onRefresh: vi.fn(), onDoorChanged: vi.fn(), onBookingChanged: vi.fn() };
  const manager = createBookingSocket({
    url: 'ws://host/ws',
    bookingId: 'b-1',
    getToken: () => token,
    createSocket: (url) => {
      const socket = new FakeSocket(url);
      sockets.push(socket);
      return socket;
    },
    onConnection: (state) => states.push(state),
    random: () => 0,
    ...spies,
  });
  return { manager, sockets, states, ...spies };
}

function socketAt(sockets: FakeSocket[], index: number): FakeSocket {
  const socket = sockets[index];
  if (socket === undefined) throw new Error(`no socket ${index}`);
  return socket;
}

/** Connects and gets the server's "ready", as a healthy connection does. */
function goLive(sockets: FakeSocket[], index = 0): FakeSocket {
  const socket = socketAt(sockets, index);
  socket.open();
  socket.receive({ type: 'ready' });
  return socket;
}

describe('createBookingSocket', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('connects to the address and sends the token as the first message, never in the address', () => {
    const { manager, sockets, states } = setup();
    manager.start();
    expect(sockets).toHaveLength(1);
    expect(socketAt(sockets, 0).url).toBe('ws://host/ws');
    expect(socketAt(sockets, 0).sent).toEqual([]);
    socketAt(sockets, 0).open();
    expect(socketAt(sockets, 0).sent).toEqual([JSON.stringify({ type: 'auth', token: 'tok' })]);
    expect(states).toEqual(['connecting']);
  });

  it('goes live, and asks the screen to look again, when the server says ready', () => {
    const { manager, sockets, states, onRefresh } = setup();
    manager.start();
    goLive(sockets);
    expect(states).toEqual(['connecting', 'live']);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('opens nothing, and says closed, when there is no token', () => {
    const { manager, sockets, states } = setup(null);
    manager.start();
    expect(sockets).toHaveLength(0);
    expect(states).toEqual(['closed']);
  });

  it('passes on a door change for this booking', () => {
    const { manager, sockets, onDoorChanged } = setup();
    manager.start();
    goLive(sockets).receive({ type: 'booking.door_changed', bookingId: 'b-1', doorStatus: 'open', doorEverOpened: true });
    expect(onDoorChanged).toHaveBeenCalledWith({ doorStatus: 'open', doorEverOpened: true });
  });

  it('ignores a door change for another booking, or one it cannot read', () => {
    const { manager, sockets, onDoorChanged } = setup();
    manager.start();
    const socket = goLive(sockets);
    socket.receive({ type: 'booking.door_changed', bookingId: 'other', doorStatus: 'open', doorEverOpened: true });
    socket.receive({ type: 'booking.door_changed', bookingId: 'b-1', doorStatus: 'ajar', doorEverOpened: true });
    socket.receive({ type: 'booking.door_changed', bookingId: 'b-1', doorStatus: 'open', doorEverOpened: 'yes' });
    socket.receive({ type: 'booking.door_changed', bookingId: 'b-1', doorStatus: 'open' });
    expect(onDoorChanged).not.toHaveBeenCalled();
  });

  it('passes on a booking change for this booking, with its reason', () => {
    const { manager, sockets, onBookingChanged } = setup();
    manager.start();
    const socket = goLive(sockets);
    socket.receive({ type: 'booking.changed', bookingId: 'b-1', reason: 'unlock_failed' });
    socket.receive({ type: 'booking.changed', bookingId: 'b-1' });
    socket.receive({ type: 'booking.changed', bookingId: 'other', reason: 'x' });
    expect(onBookingChanged.mock.calls).toEqual([['unlock_failed'], [undefined]]);
  });

  it('ignores messages that are not readable JSON objects', () => {
    const { manager, sockets, onDoorChanged, onBookingChanged } = setup();
    manager.start();
    const socket = goLive(sockets);
    socket.receive('not json');
    socket.receive('[1,2]');
    socket.receive('"text"');
    expect(onDoorChanged).not.toHaveBeenCalled();
    expect(onBookingChanged).not.toHaveBeenCalled();
  });

  it('pings every 20 seconds while the connection is open', () => {
    const { manager, sockets } = setup();
    manager.start();
    const socket = goLive(sockets);
    socket.receive({ type: 'pong' });
    vi.advanceTimersByTime(PING_EVERY_MS);
    expect(socket.sent.filter((m) => m === JSON.stringify({ type: 'ping' }))).toHaveLength(1);
  });

  it('drops a connection that has been silent for more than 45 seconds, and keeps one that is talking', () => {
    const { manager, sockets } = setup();
    manager.start();
    const socket = goLive(sockets);
    vi.advanceTimersByTime(30_000);
    socket.receive({ type: 'pong' });
    vi.advanceTimersByTime(30_000);
    expect(socket.closeCalls).toBe(0);
    vi.advanceTimersByTime(20_000);
    expect(socket.closeCalls).toBe(1);
  });

  it('reconnects after a lost connection with growing waits, capped at 15 seconds', () => {
    const { manager, sockets, states } = setup();
    manager.start();
    socketAt(sockets, 0).open();
    socketAt(sockets, 0).serverClose(1006);
    expect(states[states.length - 1]).toBe('reconnecting');
    const waits = [1000, 2000, 4000, 8000, 15000, 15000];
    waits.forEach((wait, index) => {
      vi.advanceTimersByTime(wait - 1);
      expect(sockets).toHaveLength(index + 1);
      vi.advanceTimersByTime(1);
      expect(sockets).toHaveLength(index + 2);
      socketAt(sockets, index + 1).serverClose(1006);
    });
  });

  it('starts the waits from the beginning once a connection is ready again', () => {
    const { manager, sockets } = setup();
    manager.start();
    socketAt(sockets, 0).serverClose(1006);
    vi.advanceTimersByTime(1000);
    socketAt(sockets, 1).serverClose(1006);
    vi.advanceTimersByTime(2000);
    goLive(sockets, 2).serverClose(1006);
    vi.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(4);
  });

  it.each([4401, 4429])('does not retry after close code %i', (code) => {
    const { manager, sockets, states } = setup();
    manager.start();
    socketAt(sockets, 0).open();
    socketAt(sockets, 0).serverClose(code);
    vi.advanceTimersByTime(60_000);
    expect(sockets).toHaveLength(1);
    expect(states[states.length - 1]).toBe('closed');
    manager.wake();
    expect(sockets).toHaveLength(1);
  });

  it('retries after an authentication timeout (4408)', () => {
    const { manager, sockets } = setup();
    manager.start();
    socketAt(sockets, 0).serverClose(4408);
    vi.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(2);
  });

  it('stop closes the connection, and nothing happens afterwards', () => {
    const { manager, sockets, states, onDoorChanged } = setup();
    manager.start();
    const socket = goLive(sockets);
    const statesBefore = states.length;
    manager.stop();
    expect(socket.closeCalls).toBe(1);
    socket.receive({ type: 'booking.door_changed', bookingId: 'b-1', doorStatus: 'open', doorEverOpened: true });
    socket.serverClose(1006);
    vi.advanceTimersByTime(60_000);
    expect(onDoorChanged).not.toHaveBeenCalled();
    expect(sockets).toHaveLength(1);
    expect(states).toHaveLength(statesBefore);
  });

  it('stop cancels a retry that was waiting', () => {
    const { manager, sockets } = setup();
    manager.start();
    socketAt(sockets, 0).serverClose(1006);
    manager.stop();
    vi.advanceTimersByTime(60_000);
    expect(sockets).toHaveLength(1);
  });

  it('ignores anything a replaced connection says', () => {
    const { manager, sockets, onDoorChanged } = setup();
    manager.start();
    socketAt(sockets, 0).serverClose(1006);
    vi.advanceTimersByTime(1000);
    socketAt(sockets, 0).receive({ type: 'booking.door_changed', bookingId: 'b-1', doorStatus: 'open', doorEverOpened: true });
    expect(onDoorChanged).not.toHaveBeenCalled();
  });

  describe('wake (the page came back)', () => {
    it('asks the screen to look again when the connection is open', () => {
      const { manager, sockets, onRefresh } = setup();
      manager.start();
      goLive(sockets);
      manager.wake();
      expect(onRefresh).toHaveBeenCalledTimes(2);
    });

    it('does not open a second connection while the first is still connecting', () => {
      const { manager, sockets } = setup();
      manager.start();
      manager.wake();
      expect(sockets).toHaveLength(1);
    });

    it('reconnects at once, and from the shortest wait, when a retry was waiting', () => {
      const { manager, sockets } = setup();
      manager.start();
      socketAt(sockets, 0).serverClose(1006);
      vi.advanceTimersByTime(1000);
      socketAt(sockets, 1).serverClose(1006);
      manager.wake();
      expect(sockets).toHaveLength(3);
      socketAt(sockets, 2).serverClose(1006);
      vi.advanceTimersByTime(1000);
      expect(sockets).toHaveLength(4);
    });

    it('does nothing before start or after stop', () => {
      const { manager, sockets } = setup();
      manager.wake();
      expect(sockets).toHaveLength(0);
      manager.start();
      manager.stop();
      manager.wake();
      expect(sockets).toHaveLength(1);
    });
  });
});
