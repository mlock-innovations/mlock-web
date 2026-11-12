import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OtpBoxes } from '@/components/verify-email-screen/OtpBoxes';

afterEach(cleanup);

const boxes = () => screen.getAllByTestId('otp-box');

describe('OtpBoxes', () => {
  it('draws six boxes and shows each typed digit in order', () => {
    render(<OtpBoxes code="1203" onChange={vi.fn()} label="Verification code" />);
    expect(boxes()).toHaveLength(6);
    expect(boxes().map((box) => box.textContent)).toEqual(['1', '2', '0', '3', '', '']);
  });

  it('marks typed boxes as filled and the next empty box as the active one', () => {
    render(<OtpBoxes code="12" onChange={vi.fn()} label="Verification code" />);
    expect(boxes().map((box) => box.getAttribute('data-state'))).toEqual(['filled', 'filled', 'active', 'empty', 'empty', 'empty']);
  });

  it('starts with the first box active when nothing is typed', () => {
    render(<OtpBoxes code="" onChange={vi.fn()} label="Verification code" />);
    expect(boxes().map((box) => box.getAttribute('data-state'))).toEqual(['active', 'empty', 'empty', 'empty', 'empty', 'empty']);
  });

  it('has no active box once all six digits are in', () => {
    render(<OtpBoxes code="123456" onChange={vi.fn()} label="Verification code" />);
    expect(boxes().every((box) => box.getAttribute('data-state') === 'filled')).toBe(true);
  });

  it('shows the cursor bar only in the active box', () => {
    const { rerender } = render(<OtpBoxes code="12" onChange={vi.fn()} label="Verification code" />);
    expect(screen.getAllByTestId('otp-cursor')).toHaveLength(1);
    expect(boxes()[2]?.querySelector('[data-testid="otp-cursor"]')).not.toBeNull();
    rerender(<OtpBoxes code="123456" onChange={vi.fn()} label="Verification code" />);
    expect(screen.queryByTestId('otp-cursor')).toBeNull();
  });

  it('has one real input that is labelled, numeric and shows what is typed', () => {
    render(<OtpBoxes code="12" onChange={vi.fn()} label="Verification code" />);
    const input = screen.getByLabelText('Verification code') as HTMLInputElement;
    expect(input.value).toBe('12');
    expect(input.getAttribute('inputmode')).toBe('numeric');
    expect(input.getAttribute('autocomplete')).toBe('one-time-code');
    expect(input.getAttribute('maxlength')).toBe('6');
  });

  it('hands what the person types to onChange', () => {
    const onChange = vi.fn();
    render(<OtpBoxes code="" onChange={onChange} label="Verification code" />);
    fireEvent.change(screen.getByLabelText('Verification code'), { target: { value: '1234' } });
    expect(onChange).toHaveBeenCalledWith('1234');
  });

  it('puts the cursor in the input as soon as it appears', () => {
    render(<OtpBoxes code="" onChange={vi.fn()} label="Verification code" />);
    expect(document.activeElement).toBe(screen.getByLabelText('Verification code'));
  });

  it('turns the input off while disabled', () => {
    render(<OtpBoxes code="" onChange={vi.fn()} label="Verification code" disabled />);
    expect((screen.getByLabelText('Verification code') as HTMLInputElement).disabled).toBe(true);
  });
});
