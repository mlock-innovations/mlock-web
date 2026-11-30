import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SESSION_TOKEN_KEY,
  SESSION_USER_KEY,
  clearStoredSession,
  onStoredSessionChange,
  readStoredSession,
  writeStoredSession,
  type StorageLike,
} from '@/lib/auth/session-storage';

// The one place that stores who is signed in. The two key names are the ones the app already uses, so
// people who are signed in stay signed in.

function makeStorage(failOnKey?: string): { storage: StorageLike; store: Map<string, string> } {
  const store = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      if (key === failOnKey) throw new Error('storage is full');
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
  return { storage, store };
}

const brokenStorage: StorageLike = {
  getItem: () => {
    throw new Error('storage blocked');
  },
  setItem: () => {
    throw new Error('storage blocked');
  },
  removeItem: () => {
    throw new Error('storage blocked');
  },
};

beforeEach(() => {
  window.localStorage.clear();
});

describe('the key names', () => {
  it('are the ones the app already uses', () => {
    expect(SESSION_TOKEN_KEY).toBe('mlock_token');
    expect(SESSION_USER_KEY).toBe('mlock_uid');
  });
});

describe('readStoredSession', () => {
  it('returns null when nothing is stored', () => {
    expect(readStoredSession(makeStorage().storage)).toBeNull();
  });

  it('returns the token and the user id', () => {
    const { storage } = makeStorage();
    storage.setItem(SESSION_TOKEN_KEY, 'tok');
    storage.setItem(SESSION_USER_KEY, 'user-1');
    expect(readStoredSession(storage)).toEqual({ token: 'tok', userId: 'user-1' });
  });

  it('returns a null user id when only the token is stored', () => {
    const { storage } = makeStorage();
    storage.setItem(SESSION_TOKEN_KEY, 'tok');
    expect(readStoredSession(storage)).toEqual({ token: 'tok', userId: null });
  });

  it('treats an empty token as signed out', () => {
    const { storage } = makeStorage();
    storage.setItem(SESSION_TOKEN_KEY, '');
    storage.setItem(SESSION_USER_KEY, 'user-1');
    expect(readStoredSession(storage)).toBeNull();
  });

  it('returns null instead of throwing when storage is blocked', () => {
    expect(readStoredSession(brokenStorage)).toBeNull();
  });

  it('uses the browser storage when none is given', () => {
    window.localStorage.setItem(SESSION_TOKEN_KEY, 'tok');
    expect(readStoredSession()).toEqual({ token: 'tok', userId: null });
  });
});

describe('writeStoredSession', () => {
  it('stores both values under the existing keys', () => {
    const { storage, store } = makeStorage();
    expect(writeStoredSession({ token: 'tok', userId: 'user-1' }, storage)).toBe(true);
    expect(store.get('mlock_token')).toBe('tok');
    expect(store.get('mlock_uid')).toBe('user-1');
  });

  it('replaces an earlier session', () => {
    const { storage } = makeStorage();
    writeStoredSession({ token: 'old', userId: 'u1' }, storage);
    writeStoredSession({ token: 'new', userId: 'u2' }, storage);
    expect(readStoredSession(storage)).toEqual({ token: 'new', userId: 'u2' });
  });

  it('returns false and leaves nothing half-saved when storage refuses the second value', () => {
    const { storage, store } = makeStorage(SESSION_USER_KEY);
    expect(writeStoredSession({ token: 'tok', userId: 'user-1' }, storage)).toBe(false);
    expect(store.size).toBe(0);
  });

  it('returns false when storage is blocked', () => {
    expect(writeStoredSession({ token: 'tok', userId: 'user-1' }, brokenStorage)).toBe(false);
  });
});

describe('clearStoredSession', () => {
  it('removes both values', () => {
    const { storage, store } = makeStorage();
    writeStoredSession({ token: 'tok', userId: 'user-1' }, storage);
    clearStoredSession(storage);
    expect(store.size).toBe(0);
  });

  it('does not throw when storage is blocked', () => {
    expect(() => clearStoredSession(brokenStorage)).not.toThrow();
  });
});

describe('onStoredSessionChange (another tab signs in or out)', () => {
  let listener: ReturnType<typeof vi.fn<() => void>>;
  let stop: () => void;

  beforeEach(() => {
    listener = vi.fn<() => void>();
    stop = onStoredSessionChange(listener);
  });

  afterEach(() => {
    stop();
  });

  it('tells the listener when the token changes', () => {
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_TOKEN_KEY }));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('tells the listener when the user id changes', () => {
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_USER_KEY }));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('tells the listener when all storage is cleared', () => {
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('ignores unrelated keys such as the sidebar setting', () => {
    window.dispatchEvent(new StorageEvent('storage', { key: 'mlock_sidebar_collapsed' }));
    expect(listener).not.toHaveBeenCalled();
  });

  it('stops telling the listener after it is removed', () => {
    stop();
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_TOKEN_KEY }));
    expect(listener).not.toHaveBeenCalled();
  });
});
