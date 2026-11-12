import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WalletDetailPage from '@/app/(app)/wallet/[id]/page';

const mocks = vi.hoisted(() => ({
  useParams: vi.fn(),
  useSearchParams: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useParams: mocks.useParams,
  useSearchParams: mocks.useSearchParams,
}));
vi.mock('@/components/transaction-detail/TransactionDetailScreen', () => ({
  TransactionDetailScreen: (props: { id: string; source: string | null }) => (
    <div data-testid="screen" data-id={props.id} data-source={props.source ?? 'none'} />
  ),
}));

afterEach(cleanup);

beforeEach(() => {
  mocks.useParams.mockReturnValue({ id: 'abc' });
  mocks.useSearchParams.mockReturnValue(new URLSearchParams(''));
});

function props() {
  const screenElement = screen.getByTestId('screen');
  return { id: screenElement.getAttribute('data-id'), source: screenElement.getAttribute('data-source') };
}

describe('wallet detail page', () => {
  it('passes the id from the route and the source from the link to the screen', () => {
    mocks.useParams.mockReturnValue({ id: '3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b' });
    mocks.useSearchParams.mockReturnValue(new URLSearchParams('source=charge'));
    render(<WalletDetailPage />);
    expect(props()).toEqual({ id: '3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b', source: 'charge' });
  });

  it('passes no source when the link has none', () => {
    render(<WalletDetailPage />);
    expect(props().source).toBe('none');
  });

  it('passes no source when the link carries one it does not know', () => {
    mocks.useSearchParams.mockReturnValue(new URLSearchParams('source=bogus'));
    render(<WalletDetailPage />);
    expect(props().source).toBe('none');
  });

  it('takes the first id when the route gives a list', () => {
    mocks.useParams.mockReturnValue({ id: ['first', 'second'] });
    render(<WalletDetailPage />);
    expect(props().id).toBe('first');
  });

  it('passes an empty id when the route has none', () => {
    mocks.useParams.mockReturnValue({});
    render(<WalletDetailPage />);
    expect(props().id).toBe('');
  });
});
