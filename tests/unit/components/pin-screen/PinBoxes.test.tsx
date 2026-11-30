import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PinBoxes } from '@/components/pin-screen/PinBoxes';

function boxes(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('[data-testid="pin-box"]'));
}

describe('PinBoxes', () => {
  it('draws six boxes', () => {
    const { container } = render(<PinBoxes value="" onChange={vi.fn()} label="PIN" />);
    expect(boxes(container)).toHaveLength(6);
  });

  it('fills one box for each digit typed, and never shows the digits themselves', () => {
    const { container } = render(<PinBoxes value="123" onChange={vi.fn()} label="PIN" />);
    const filled = boxes(container).map((box) => box.getAttribute('data-filled'));
    expect(filled).toEqual(['true', 'true', 'true', 'false', 'false', 'false']);
    expect(container.textContent).toBe('');
  });

  it('has one real field, labelled, numeric, six long, that hides what is typed', () => {
    render(<PinBoxes value="" onChange={vi.fn()} label="Enter a 6-digit PIN" />);
    const input = screen.getByLabelText('Enter a 6-digit PIN');
    expect(input.getAttribute('type')).toBe('password');
    expect(input.getAttribute('inputmode')).toBe('numeric');
    expect(input.getAttribute('maxlength')).toBe('6');
    expect(input.getAttribute('autocomplete')).toBe('off');
  });

  it('passes on only the digits when something else is typed or pasted', () => {
    const onChange = vi.fn();
    render(<PinBoxes value="" onChange={onChange} label="PIN" />);
    fireEvent.change(screen.getByLabelText('PIN'), { target: { value: 'ab12' } });
    expect(onChange).toHaveBeenCalledWith('12');
  });

  it('marks the box being typed into once the field is focused, and none before', () => {
    const { container } = render(<PinBoxes value="12" onChange={vi.fn()} label="PIN" />);
    expect(boxes(container).map((box) => box.getAttribute('data-active'))).toEqual(['false', 'false', 'false', 'false', 'false', 'false']);
    fireEvent.focus(screen.getByLabelText('PIN'));
    expect(boxes(container).map((box) => box.getAttribute('data-active'))).toEqual(['false', 'false', 'true', 'false', 'false', 'false']);
  });

  it('keeps the last box marked when all six are filled', () => {
    const { container } = render(<PinBoxes value="123456" onChange={vi.fn()} label="PIN" />);
    fireEvent.focus(screen.getByLabelText('PIN'));
    expect(boxes(container)[5]?.getAttribute('data-active')).toBe('true');
  });

  it('stops marking a box when the field loses focus', () => {
    const { container } = render(<PinBoxes value="12" onChange={vi.fn()} label="PIN" />);
    const input = screen.getByLabelText('PIN');
    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(boxes(container).every((box) => box.getAttribute('data-active') === 'false')).toBe(true);
  });

  it('marks every box, and the field, when the two PINs do not match', () => {
    const { container } = render(<PinBoxes value="123456" onChange={vi.fn()} label="PIN" invalid />);
    expect(boxes(container).every((box) => box.getAttribute('data-invalid') === 'true')).toBe(true);
    expect(screen.getByLabelText('PIN').getAttribute('aria-invalid')).toBe('true');
  });
});
