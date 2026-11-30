import type { DoorStatus } from '@/lib/bookings/types';

export type RealtimeConnection = 'connecting' | 'live' | 'reconnecting' | 'closed';

/** What the manager needs from a socket. The browser's WebSocket is wrapped to fit; tests use a fake. */
export interface SocketHandlers {
  onopen(): void;
  onmessage(data: unknown): void;
  onclose(code: number): void;
}

export interface SocketLike {
  readonly readyState: number;
  send(data: string): void;
  close(): void;
  listen(handlers: SocketHandlers): void;
}

export interface BookingSocketOptions {
  readonly url: string;
  /** The booking being watched. Reports about any other booking are ignored. */
  readonly bookingId: string;
  /** The session token, or null when there is none. Asked again before every connection. */
  readonly getToken: () => string | null;
  readonly createSocket: (url: string) => SocketLike;
  readonly onConnection: (state: RealtimeConnection) => void;
  /** The connection is ready again, or the page came back: anything may have changed meanwhile, so look again. */
  readonly onRefresh: () => void;
  readonly onDoorChanged: (change: { readonly doorStatus: DoorStatus; readonly doorEverOpened: boolean }) => void;
  readonly onBookingChanged: (reason: string | undefined) => void;
  /** For tests: a fixed jitter instead of Math.random. */
  readonly random?: () => number;
}

export interface BookingSocket {
  start(): void;
  /** The page came back to the foreground or the network returned. */
  wake(): void;
  stop(): void;
}

/** Close codes the server uses to say "do not retry": the session is not valid, or too many connections. */
const CLOSE_UNAUTHORIZED = 4401;
const CLOSE_TOO_MANY = 4429;
const SOCKET_OPEN = 1;

export const PING_EVERY_MS = 20_000;
export const SILENCE_LIMIT_MS = 45_000;
export const BACKOFF_BASE_MS = 1_000;
export const BACKOFF_MAX_MS = 15_000;
const JITTER_MS = 500;

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/**
 * The live connection to the server for one booking, following the phone app. After connecting it sends the token
 * as its first message (never in the address), then listens for door and booking changes. It pings every 20 s and
 * drops a connection that has been silent for 45 s. A lost connection is retried after 1 s, 2 s, 4 s ... up to
 * 15 s (plus a little jitter); closes with the server's "do not retry" codes stop it for good.
 *
 * Messages are only hints that something changed sooner than the next poll: the screen's own copy of the booking
 * (from the REST answer) stays the truth, and `onRefresh` makes it look again whenever the connection could have
 * missed something.
 */
export function createBookingSocket(options: BookingSocketOptions): BookingSocket {
  const random = options.random ?? Math.random;
  let socket: SocketLike | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let attempts = 0;
  let lastMessageAt = 0;
  let started = false;
  let disposed = false;
  let gaveUp = false;
  let state: RealtimeConnection | null = null;

  const setState = (next: RealtimeConnection): void => {
    if (state === next) return;
    state = next;
    options.onConnection(next);
  };

  const stopPing = (): void => {
    if (pingTimer !== null) clearInterval(pingTimer);
    pingTimer = null;
  };

  const clearRetry = (): void => {
    if (retryTimer !== null) clearTimeout(retryTimer);
    retryTimer = null;
  };

  const handleMessage = (raw: unknown): void => {
    lastMessageAt = Date.now();
    if (typeof raw !== 'string') return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }
    const message = asRecord(parsed);
    if (message === null) return;

    if (message['type'] === 'ready') {
      attempts = 0;
      setState('live');
      options.onRefresh();
      return;
    }
    if (message['bookingId'] !== options.bookingId) return;

    if (message['type'] === 'booking.door_changed') {
      const doorStatus = message['doorStatus'];
      const doorEverOpened = message['doorEverOpened'];
      if ((doorStatus !== 'open' && doorStatus !== 'closed') || typeof doorEverOpened !== 'boolean') return;
      options.onDoorChanged({ doorStatus, doorEverOpened });
      return;
    }
    if (message['type'] === 'booking.changed') {
      options.onBookingChanged(typeof message['reason'] === 'string' ? message['reason'] : undefined);
    }
  };

  const scheduleReconnect = (): void => {
    if (disposed || gaveUp) return;
    const delay = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** attempts);
    attempts += 1;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connect();
    }, delay + Math.floor(random() * JITTER_MS));
  };

  function connect(): void {
    if (disposed || gaveUp) return;
    const token = options.getToken();
    if (token === null || token === '') {
      setState('closed');
      return;
    }
    setState(attempts === 0 ? 'connecting' : 'reconnecting');

    const ws = options.createSocket(options.url);
    socket = ws;
    lastMessageAt = Date.now();

    ws.listen({
      onopen: () => {
        if (socket !== ws) return;
        ws.send(JSON.stringify({ type: 'auth', token }));
        stopPing();
        pingTimer = setInterval(() => {
          if (Date.now() - lastMessageAt > SILENCE_LIMIT_MS) {
            // Silent for too long (for example Wi-Fi dropped without a close): drop it so it reconnects.
            ws.close();
            return;
          }
          if (ws.readyState === SOCKET_OPEN) ws.send(JSON.stringify({ type: 'ping' }));
        }, PING_EVERY_MS);
      },
      onmessage: (data) => {
        if (socket !== ws) return;
        handleMessage(data);
      },
      onclose: (code) => {
        // Reports from a connection that has already been replaced or stopped mean nothing.
        if (socket !== ws) return;
        socket = null;
        stopPing();
        if (disposed) return;
        if (code === CLOSE_UNAUTHORIZED || code === CLOSE_TOO_MANY) {
          gaveUp = true;
          setState('closed');
          return;
        }
        setState('reconnecting');
        scheduleReconnect();
      },
    });
  }

  return {
    start() {
      if (started || disposed) return;
      started = true;
      connect();
    },
    wake() {
      if (!started || disposed || gaveUp) return;
      if (socket !== null) {
        // Already connected: look again in case something was missed. Still connecting: leave it be.
        if (socket.readyState === SOCKET_OPEN) options.onRefresh();
        return;
      }
      // Waiting to retry: do it now, as if it were the first try.
      clearRetry();
      attempts = 0;
      connect();
    },
    stop() {
      disposed = true;
      clearRetry();
      stopPing();
      const current = socket;
      socket = null;
      current?.close();
    },
  };
}
