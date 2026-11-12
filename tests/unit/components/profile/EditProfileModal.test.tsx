import '@/lib/i18n';
import type { ComponentProps } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditProfileModal } from '@/components/profile/EditProfileModal';
import { ApiError } from '@/lib/api-error';
import { AVATAR_PRESETS } from '@/lib/avatar/presets';

const { patch, show } = vi.hoisted(() => ({ patch: vi.fn(), show: vi.fn() }));

vi.mock('@/lib/api', () => ({ api: { patch } }));
vi.mock('@/components/dialogs/AppDialog', () => ({ useAppDialog: () => ({ show }) }));

type Props = ComponentProps<typeof EditProfileModal>;

function makeProps(overrides: Partial<Props> = {}): Props {
  return {
    open: true,
    currentName: 'Asha',
    currentEmail: 'asha@example.com',
    token: 'tok',
    avatarIndex: 3,
    onAvatarChange: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  };
}

function setup(overrides: Partial<Props> = {}) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const props = makeProps(overrides);
  const wrap = (p: Props) => (
    <QueryClientProvider client={client}>
      <EditProfileModal {...p} />
    </QueryClientProvider>
  );
  const view = render(wrap(props));
  return {
    props,
    invalidate,
    rerenderWith: (next: Partial<Props>) => view.rerender(wrap({ ...props, ...next })),
  };
}

const nameBox = () => screen.getByLabelText('Full Name') as HTMLInputElement;
const emailBox = () => screen.getByLabelText('Email Address') as HTMLInputElement;
const type = (box: HTMLInputElement, value: string) => fireEvent.change(box, { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

beforeEach(() => {
  patch.mockReset();
  show.mockReset();
  patch.mockResolvedValue({});
});

describe('EditProfileModal', () => {
  it('shows nothing while closed', () => {
    setup({ open: false });
    expect(screen.queryByText('Edit Profile')).toBeNull();
  });

  it('opens as a dialog with the saved name and email filled in', () => {
    setup();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Edit Profile')).toBeTruthy();
    expect(nameBox().value).toBe('Asha');
    expect(emailBox().value).toBe('asha@example.com');
  });

  it('offers every avatar and marks the chosen one', () => {
    setup({ avatarIndex: 3 });
    expect(screen.getByText('Choose Avatar')).toBeTruthy();
    for (let i = 0; i < AVATAR_PRESETS.length; i += 1) {
      const option = screen.getByTestId('avatar-option-' + i);
      expect(option.getAttribute('aria-pressed')).toBe(i === 3 ? 'true' : 'false');
    }
  });

  it('tells the page which avatar was picked', () => {
    const { props } = setup();
    fireEvent.click(screen.getByTestId('avatar-option-7'));
    expect(props.onAvatarChange).toHaveBeenCalledWith(7);
  });

  it('closes without calling the server when nothing changed', () => {
    const { props } = setup();
    save();
    expect(patch).not.toHaveBeenCalled();
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('sends only the name when only the name changed', async () => {
    setup();
    type(nameBox(), '  Asha Rao ');
    save();
    await waitFor(() => expect(patch).toHaveBeenCalledTimes(1));
    expect(patch).toHaveBeenCalledWith('/api/v1/users/me', { fullName: 'Asha Rao' }, 'tok');
  });

  it('sends only the email when only the email changed', async () => {
    setup();
    type(emailBox(), 'new@example.com');
    save();
    await waitFor(() => expect(patch).toHaveBeenCalledTimes(1));
    expect(patch).toHaveBeenCalledWith('/api/v1/users/me', { email: 'new@example.com' }, 'tok');
  });

  it('does not send an empty name', () => {
    const { props } = setup();
    type(nameBox(), '   ');
    save();
    expect(patch).not.toHaveBeenCalled();
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('blocks an invalid email and says why', () => {
    const { props } = setup();
    type(emailBox(), 'not-an-email');
    save();
    expect(screen.getByText('Please enter a valid email address.')).toBeTruthy();
    expect(patch).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('shows the server message inside the window and stays open when the server says no', async () => {
    patch.mockRejectedValue(new ApiError(409, 'That email is already in use'));
    const { props } = setup();
    type(emailBox(), 'taken@example.com');
    save();
    expect(await screen.findByText('That email is already in use')).toBeTruthy();
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('shows a general message for an unexpected failure', async () => {
    patch.mockRejectedValue(new Error('boom'));
    setup();
    type(nameBox(), 'Asha Rao');
    save();
    expect(await screen.findByText("We couldn't save your profile. Please try again.")).toBeTruthy();
  });

  it('closes after a successful save', async () => {
    const { props } = setup();
    type(nameBox(), 'Asha Rao');
    save();
    await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1));
  });

  it('refreshes the saved profile after a successful save', async () => {
    const { invalidate } = setup();
    type(nameBox(), 'Asha Rao');
    save();
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['user-profile'] }));
  });

  it('announces "Profile Updated" after a successful save', async () => {
    setup();
    type(nameBox(), 'Asha Rao');
    save();
    await waitFor(() => expect(show).toHaveBeenCalledTimes(1));
    expect(show).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Profile Updated', message: 'Your profile has been updated.' }),
    );
  });

  it('disables the button and says "Saving..." while the server is working', async () => {
    patch.mockReturnValue(new Promise(() => undefined));
    setup();
    type(nameBox(), 'Asha Rao');
    save();
    const busy = await screen.findByRole('button', { name: 'Saving...' });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
  });

  it('keeps what you typed when the profile refreshes in the background', () => {
    const { rerenderWith } = setup();
    type(nameBox(), 'Asha Rao');
    rerenderWith({ currentName: 'Asha K' });
    expect(nameBox().value).toBe('Asha Rao');
  });

  it('compares against the values from when the window opened, not the refreshed ones', () => {
    const { props, rerenderWith } = setup();
    rerenderWith({ currentName: 'Asha K' });
    save();
    expect(patch).not.toHaveBeenCalled();
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('starts fresh each time it is opened', () => {
    const { rerenderWith } = setup();
    type(nameBox(), 'Something half typed');
    rerenderWith({ open: false });
    rerenderWith({ open: true, currentName: 'Asha K' });
    expect(nameBox().value).toBe('Asha K');
  });

  it('closes from the close button', () => {
    const { props } = setup();
    fireEvent.click(screen.getByTestId('modal-close'));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});
