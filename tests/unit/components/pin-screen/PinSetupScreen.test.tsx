import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { PinSetupScreen } from '@/components/pin-screen/PinSetupScreen';
import { ApiError } from '@/lib/api-error';
import { useSavePin } from '@/lib/pin/use-save-pin';

vi.mock('@/lib/pin/use-save-pin', () => ({ useSavePin: vi.fn() }));

const T = en.pin;
const mutateAsync = vi.fn();
const onBack = vi.fn();
const onDone = vi.fn();

function show(mode: 'create' | 'change' = 'create', isPending = false) {
  vi.mocked(useSavePin).mockReturnValue({ mutateAsync, isPending } as unknown as ReturnType<typeof useSavePin>);
  return render(<PinSetupScreen mode={mode} onBack={onBack} onDone={onDone} />);
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function fillBoth(pin = '123456', confirm = pin) {
  type(T.enterLabel, pin);
  type(T.confirmLabel, confirm);
}

const saveButton = () => screen.getByRole('button', { name: T.save });

async function pressSave() {
  await act(async () => {
    fireEvent.click(saveButton());
  });
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  mutateAsync.mockReset();
  onBack.mockReset();
  onDone.mockReset();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('PinSetupScreen: what it shows', () => {
  it('explains why a PIN is needed when creating one', () => {
    show('create');
    expect(screen.getByText(T.screenTitleCreate)).toBeTruthy();
    expect(screen.getByText(T.heroTitleCreate)).toBeTruthy();
    expect(screen.getByText(T.heroBodyCreate)).toBeTruthy();
  });

  it('explains that the old PIN is replaced when changing one', () => {
    show('change');
    expect(screen.getByText(T.screenTitleChange)).toBeTruthy();
    expect(screen.getByText(T.heroTitleChange)).toBeTruthy();
    expect(screen.getByText(T.heroBodyChange)).toBeTruthy();
  });

  it('has the two PIN fields and the reminder that a forgotten PIN cannot be recovered', () => {
    show();
    expect(screen.getByLabelText(T.enterLabel)).toBeTruthy();
    expect(screen.getByLabelText(T.confirmLabel)).toBeTruthy();
    expect(screen.getByText(T.note)).toBeTruthy();
  });

  it('has a back arrow that calls onBack', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: en.common.back }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('PinSetupScreen: when Save is allowed', () => {
  it('is off to begin with', () => {
    show();
    expect((saveButton() as HTMLButtonElement).disabled).toBe(true);
  });

  it('stays off while only one PIN is typed, or the PIN is too short', () => {
    show();
    type(T.enterLabel, '123456');
    expect((saveButton() as HTMLButtonElement).disabled).toBe(true);
    type(T.confirmLabel, '12345');
    expect((saveButton() as HTMLButtonElement).disabled).toBe(true);
  });

  it('stays off, and says so, when the two PINs differ', () => {
    show();
    fillBoth('123456', '123450');
    expect((saveButton() as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(T.mismatch)).toBeTruthy();
  });

  it('turns on when both PINs are six digits and the same, with no mismatch message', () => {
    show();
    fillBoth('123456');
    expect((saveButton() as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByText(T.mismatch)).toBeNull();
  });

  it('is off while a save is already in progress', () => {
    show('create', true);
    fillBoth('123456');
    expect((screen.getByRole('button', { name: en.common.loading }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('PinSetupScreen: saving', () => {
  it('sends the PIN, shows PIN Saved, and moves on after 900 ms, once', async () => {
    mutateAsync.mockResolvedValue(undefined);
    show();
    fillBoth('123456');
    await pressSave();
    expect(mutateAsync).toHaveBeenCalledWith('123456');
    expect(screen.getByRole('button', { name: T.saved })).toBeTruthy();
    wait(899);
    expect(onDone).not.toHaveBeenCalled();
    wait(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    wait(5000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('cannot be saved a second time after it worked', async () => {
    mutateAsync.mockResolvedValue(undefined);
    show();
    fillBoth('123456');
    await pressSave();
    expect((screen.getByRole('button', { name: T.saved }) as HTMLButtonElement).disabled).toBe(true);
    expect(mutateAsync).toHaveBeenCalledTimes(1);
  });

  it('shows the message the server gave when it refuses, and lets the person try again', async () => {
    mutateAsync.mockRejectedValue(new ApiError(400, 'That PIN is too easy to guess'));
    show();
    fillBoth('123456');
    await pressSave();
    expect(screen.getByText('That PIN is too easy to guess')).toBeTruthy();
    expect((saveButton() as HTMLButtonElement).disabled).toBe(false);
    wait(5000);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('shows a plain sentence for any other failure', async () => {
    mutateAsync.mockRejectedValue(new Error('socket hang up'));
    show();
    fillBoth('123456');
    await pressSave();
    expect(screen.getByText(T.genericError)).toBeTruthy();
    expect(screen.queryByText('socket hang up')).toBeNull();
  });

  it('removes the error as soon as the person types again', async () => {
    mutateAsync.mockRejectedValue(new ApiError(400, 'That PIN is too easy to guess'));
    show();
    fillBoth('123456');
    await pressSave();
    type(T.confirmLabel, '12345');
    expect(screen.queryByText('That PIN is too easy to guess')).toBeNull();
  });
});

describe('PinSetupScreen: leaving early', () => {
  it('never moves on if the person leaves during the 900 ms pause', async () => {
    mutateAsync.mockResolvedValue(undefined);
    const view = show();
    fillBoth('123456');
    await pressSave();
    view.unmount();
    wait(5000);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('never moves on if the save finishes after the person has left', async () => {
    let finish: () => void = () => undefined;
    mutateAsync.mockReturnValue(new Promise<void>((resolve) => { finish = resolve; }));
    const view = show();
    fillBoth('123456');
    await pressSave();
    view.unmount();
    await act(async () => {
      finish();
    });
    wait(5000);
    expect(onDone).not.toHaveBeenCalled();
  });
});
