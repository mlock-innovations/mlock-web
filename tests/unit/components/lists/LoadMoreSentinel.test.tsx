import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LoadMoreSentinel } from '@/components/lists/LoadMoreSentinel';

type ObserverCallback = (entries: IntersectionObserverEntry[], observer: IntersectionObserver) => void;

// A stand-in for the browser's IntersectionObserver that the test can fire by hand.
class FakeObserver {
  static instances: FakeObserver[] = [];
  readonly callback: ObserverCallback;
  observed: Element[] = [];
  disconnected = false;

  constructor(callback: ObserverCallback) {
    this.callback = callback;
    FakeObserver.instances.push(this);
  }

  observe(node: Element): void {
    this.observed.push(node);
  }

  disconnect(): void {
    this.disconnected = true;
  }

  fire(isIntersecting: boolean): void {
    this.callback([{ isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
}

beforeEach(() => {
  FakeObserver.instances = [];
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('LoadMoreSentinel', () => {
  it('watches the end of the list and reports when it comes into view', () => {
    const onVisible = vi.fn();
    render(<LoadMoreSentinel active onVisible={onVisible} resetKey={1} />);
    expect(FakeObserver.instances).toHaveLength(1);
    expect(FakeObserver.instances[0]?.observed).toHaveLength(1);
    FakeObserver.instances[0]?.fire(true);
    expect(onVisible).toHaveBeenCalledTimes(1);
  });

  it('does not report when it leaves the view', () => {
    const onVisible = vi.fn();
    render(<LoadMoreSentinel active onVisible={onVisible} resetKey={1} />);
    FakeObserver.instances[0]?.fire(false);
    expect(onVisible).not.toHaveBeenCalled();
  });

  it('does not watch at all while it is switched off', () => {
    render(<LoadMoreSentinel active={false} onVisible={vi.fn()} resetKey={1} />);
    expect(FakeObserver.instances).toHaveLength(0);
  });

  it('starts watching again when the list changes, so a still-visible end keeps loading', () => {
    const onVisible = vi.fn();
    const view = render(<LoadMoreSentinel active onVisible={onVisible} resetKey={20} />);
    view.rerender(<LoadMoreSentinel active onVisible={onVisible} resetKey={40} />);
    expect(FakeObserver.instances).toHaveLength(2);
    expect(FakeObserver.instances[0]?.disconnected).toBe(true);
    FakeObserver.instances[1]?.fire(true);
    expect(onVisible).toHaveBeenCalledTimes(1);
  });

  it('stops watching when it is switched off or removed', () => {
    const view = render(<LoadMoreSentinel active onVisible={vi.fn()} resetKey={1} />);
    view.rerender(<LoadMoreSentinel active={false} onVisible={vi.fn()} resetKey={1} />);
    expect(FakeObserver.instances[0]?.disconnected).toBe(true);
    view.unmount();
    expect(FakeObserver.instances).toHaveLength(1);
  });

  it('calls the latest handler without starting to watch again', () => {
    const first = vi.fn();
    const second = vi.fn();
    const view = render(<LoadMoreSentinel active onVisible={first} resetKey={1} />);
    view.rerender(<LoadMoreSentinel active onVisible={second} resetKey={1} />);
    expect(FakeObserver.instances).toHaveLength(1);
    FakeObserver.instances[0]?.fire(true);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('does nothing, and does not crash, in a browser without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    expect(() => render(<LoadMoreSentinel active onVisible={vi.fn()} resetKey={1} />)).not.toThrow();
  });
});
