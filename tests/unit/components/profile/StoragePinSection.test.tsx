import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { StoragePinSection } from '@/components/profile/StoragePinSection';

afterEach(cleanup);

describe('StoragePinSection', () => {
  it('shows nothing while the PIN status is not known yet', () => {
    const { container } = render(<StoragePinSection status={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('offers to set a PIN when there is none', () => {
    render(<StoragePinSection status={{ hasPin: false, isTemporary: false }} />);
    expect(screen.getByText(en.pin.securityTitle)).toBeTruthy();
    expect(screen.getByText(en.pin.rowSet)).toBeTruthy();
    expect(screen.getByText(en.pin.rowSubNotSet)).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/profile/pin?mode=create');
  });

  it('offers to change a PIN that is set', () => {
    render(<StoragePinSection status={{ hasPin: true, isTemporary: false }} />);
    expect(screen.getByText(en.pin.rowChange)).toBeTruthy();
    expect(screen.getByText(en.pin.rowSubSet)).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/profile/pin?mode=change');
  });

  it('says a temporary PIN should be changed before storing a phone', () => {
    render(<StoragePinSection status={{ hasPin: true, isTemporary: true }} />);
    expect(screen.getByText(en.pin.rowChange)).toBeTruthy();
    expect(screen.getByText(en.pin.rowSubTemporary)).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/profile/pin?mode=change');
  });
});
