import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  notifySessionRejected,
  setSessionRejectedHandler,
  type SessionRejectedEvent,
} from '@/lib/auth/session-events';

// A shared mailbox between the API client (created when the page loads) and the auth controller
// (created later, inside React).

const cleanups: Array<() => void> = [];

function listen(handler: (event: SessionRejectedEvent) => void): () => void {
  const unregister = setSessionRejectedHandler(handler);
  cleanups.push(unregister);
  return unregister;
}

afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => {
    cleanup();
  });
});

describe('notifySessionRejected', () => {
  it('does nothing, and does not throw, when nobody is listening', () => {
    expect(() => {
      notifySessionRejected({ token: 'tok' });
    }).not.toThrow();
  });

  it('passes the event to the handler', () => {
    const handler = vi.fn<(event: SessionRejectedEvent) => void>();
    listen(handler);

    notifySessionRejected({ token: 'tok-1' });

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith({ token: 'tok-1' });
  });

  it('only tells the newest handler', () => {
    const older = vi.fn<(event: SessionRejectedEvent) => void>();
    const newer = vi.fn<(event: SessionRejectedEvent) => void>();
    listen(older);
    listen(newer);

    notifySessionRejected({ token: 'tok' });

    expect(older).not.toHaveBeenCalled();
    expect(newer).toHaveBeenCalledTimes(1);
  });

  it('stops telling a handler once it is unregistered', () => {
    const handler = vi.fn<(event: SessionRejectedEvent) => void>();
    const unregister = listen(handler);

    unregister();
    notifySessionRejected({ token: 'tok' });

    expect(handler).not.toHaveBeenCalled();
  });

  it('keeps a newer handler when an older registration is unregistered late', () => {
    const older = vi.fn<(event: SessionRejectedEvent) => void>();
    const newer = vi.fn<(event: SessionRejectedEvent) => void>();
    const unregisterOlder = listen(older);
    listen(newer);

    unregisterOlder();
    notifySessionRejected({ token: 'tok' });

    expect(newer).toHaveBeenCalledTimes(1);
  });

  it('never lets a failing handler reach the caller', () => {
    listen(() => {
      throw new Error('handler failed');
    });

    expect(() => {
      notifySessionRejected({ token: 'tok' });
    }).not.toThrow();
  });
});
