import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WalletFilters } from '@/components/wallet-screen/WalletFilters';
import i18n from '@/lib/i18n';
import type { FlowFilter, TxFilter } from '@/lib/money-flow/history/categories';

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage('en');
});

function renderFilters(flow: FlowFilter = 'all', type: TxFilter = 'all') {
  const onFlowChange = vi.fn();
  const onTypeChange = vi.fn();
  render(<WalletFilters flow={flow} type={type} onFlowChange={onFlowChange} onTypeChange={onTypeChange} />);
  return { onFlowChange, onTypeChange };
}

const TYPE_LABELS = [
  'All types',
  'Money added',
  'Booking payments',
  'Outstanding charges',
  'Refunds & cashback',
  'Admin adjustments',
];

describe('WalletFilters: the money in / money out chips', () => {
  it('shows All, Money in and Money out, with the current one marked as pressed', () => {
    renderFilters('in');
    expect(screen.getByRole('button', { name: 'All' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'Money in' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Money out' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('reports each choice, and only the money choice', () => {
    const { onFlowChange, onTypeChange } = renderFilters();
    fireEvent.click(screen.getByRole('button', { name: 'Money out' }));
    expect(onFlowChange).toHaveBeenLastCalledWith('out');
    fireEvent.click(screen.getByRole('button', { name: 'Money in' }));
    expect(onFlowChange).toHaveBeenLastCalledWith('in');
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(onFlowChange).toHaveBeenLastCalledWith('all');
    expect(onTypeChange).not.toHaveBeenCalled();
  });
});

describe('WalletFilters: the type sheet', () => {
  it('is closed at first and opens from the round button with its six choices in order', () => {
    renderFilters();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Filter by type' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Filter by type')).toBeTruthy();
    expect(screen.getAllByRole('radio').map((option) => option.textContent)).toEqual(TYPE_LABELS);
  });

  it('marks the current type as the selected choice', () => {
    renderFilters('all', 'refunds');
    fireEvent.click(screen.getByRole('button', { name: 'Filter by type' }));
    expect(screen.getByRole('radio', { name: 'Refunds & cashback' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'All types' }).getAttribute('aria-checked')).toBe('false');
  });

  it('reports the chosen type, closes, and leaves the money choice alone', async () => {
    const { onFlowChange, onTypeChange } = renderFilters();
    fireEvent.click(screen.getByRole('button', { name: 'Filter by type' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Booking payments' }));
    expect(onTypeChange).toHaveBeenCalledTimes(1);
    expect(onTypeChange).toHaveBeenLastCalledWith('booking');
    expect(onFlowChange).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('WalletFilters: the chosen-type pill', () => {
  it('is not shown while the type is All types', () => {
    renderFilters();
    expect(screen.queryByRole('button', { name: /Remove filter/ })).toBeNull();
  });

  it('names the chosen type and goes back to All types when pressed', () => {
    const { onTypeChange } = renderFilters('all', 'topups');
    const pill = screen.getByRole('button', { name: 'Remove filter: Money added' });
    expect(pill.textContent).toContain('Money added');
    fireEvent.click(pill);
    expect(onTypeChange).toHaveBeenLastCalledWith('all');
  });
});

describe('WalletFilters: Hindi', () => {
  it('shows every word in Hindi', async () => {
    await i18n.changeLanguage('hi');
    renderFilters('all', 'topups');
    expect(screen.getByRole('button', { name: 'सभी' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'आया पैसा' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'गया पैसा' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'फ़िल्टर हटाएँ: जोड़े गए पैसे' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'प्रकार के अनुसार फ़िल्टर करें' }));
    expect(screen.getByText('प्रकार के अनुसार फ़िल्टर करें')).toBeTruthy();
    expect(screen.getAllByRole('radio')[0]?.textContent).toBe('सभी प्रकार');
  });
});
