import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { createAuthController, type AuthController } from '@/lib/auth/auth-controller';
import type { SignInFlow, SignInFlowState } from '@/lib/auth/sign-in-flow';
import { useSignIn } from '@/lib/auth/use-sign-in';

const { createBrowserSignIn } = vi.hoisted(() => ({ createBrowserSignIn: vi.fn() }));

vi.mock('@/lib/auth/browser-sign-in', () => ({ createBrowserSignIn }));

const INITIAL: SignInFlowState = { step: 'phone', phone: '', code: '', busy: false, problem: null };

function makeFakeFlow() {
  let state: SignInFlowState = INITIAL;
  const listeners = new Set<() => void>();
  const flow: SignInFlow = {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setPhone: vi.fn(),
    setCode: vi.fn(),
    sendCode: vi.fn(() => Promise.resolve()),
    resendCode: vi.fn(() => Promise.resolve()),
    verify: vi.fn(() => Promise.resolve()),
    goBack: vi.fn(),
  };
  return {
    flow,
    dispose: vi.fn(),
    change(next: SignInFlowState) {
      state = next;
      listeners.forEach((listener) => {
        listener();
      });
    },
  };
}

function makeController(): AuthController {
  return createAuthController({
    storage: { read: () => null, write: () => true, clear: () => undefined, onChange: () => () => undefined },
    firebaseSignOut: () => Promise.resolve(),
    onSessionEnded: () => undefined,
  });
}

function wrapperFor(controller: AuthController) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <AuthProvider controller={controller}>{children}</AuthProvider>;
  };
}

describe('useSignIn', () => {
  it('hands the auth controller to the sign-in wiring and returns its flow and state', () => {
    const fake = makeFakeFlow();
    createBrowserSignIn.mockReset();
    createBrowserSignIn.mockReturnValue({ flow: fake.flow, dispose: fake.dispose });
    const controller = makeController();
    const { result } = renderHook(() => useSignIn(), { wrapper: wrapperFor(controller) });
    expect(createBrowserSignIn).toHaveBeenCalledWith(controller);
    expect(result.current.flow).toBe(fake.flow);
    expect(result.current.state).toBe(INITIAL);
  });

  it('re-renders when the flow state changes', () => {
    const fake = makeFakeFlow();
    createBrowserSignIn.mockReset();
    createBrowserSignIn.mockReturnValue({ flow: fake.flow, dispose: fake.dispose });
    const { result } = renderHook(() => useSignIn(), { wrapper: wrapperFor(makeController()) });
    act(() => {
      fake.change({ ...INITIAL, step: 'otp', phone: '9876543210' });
    });
    expect(result.current.state.step).toBe('otp');
    expect(result.current.state.phone).toBe('9876543210');
  });

  it('creates the sign-in wiring only once, however often it re-renders', () => {
    const fake = makeFakeFlow();
    createBrowserSignIn.mockReset();
    createBrowserSignIn.mockReturnValue({ flow: fake.flow, dispose: fake.dispose });
    const { rerender } = renderHook(() => useSignIn(), { wrapper: wrapperFor(makeController()) });
    rerender();
    rerender();
    expect(createBrowserSignIn).toHaveBeenCalledTimes(1);
  });

  it('cleans up the wiring when the screen goes away', () => {
    const fake = makeFakeFlow();
    createBrowserSignIn.mockReset();
    createBrowserSignIn.mockReturnValue({ flow: fake.flow, dispose: fake.dispose });
    const { unmount } = renderHook(() => useSignIn(), { wrapper: wrapperFor(makeController()) });
    expect(fake.dispose).not.toHaveBeenCalled();
    unmount();
    expect(fake.dispose).toHaveBeenCalledTimes(1);
  });

  it('throws a clear error when used outside the provider', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderHook(() => useSignIn())).toThrow('useAuthController must be used inside <AuthProvider>');
    quiet.mockRestore();
  });
});
