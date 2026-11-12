import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { FlowHeader } from '@/components/booking-flow/FlowHeader';

afterEach(cleanup);

describe('FlowHeader', () => {
  it('shows the title and a working back button, and no timer', () => {
    const onBack = vi.fn();
    render(<FlowHeader title="Choose duration" onBack={onBack} />);
    expect(screen.getByRole('heading', { name: 'Choose duration' })).toBeTruthy();
    expect(screen.queryByRole('timer')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
