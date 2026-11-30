import type { Api } from '@/lib/create-api';
import { digitsOnly, PIN_LENGTH } from './pin-rules';

/**
 * Saves the storage PIN: a new one, or a replacement for the old one. Anything that is not exactly six digits is
 * refused here, before any request leaves the browser. A refusal from the server is not caught: it reaches the
 * caller as it is, so the screen can show the server's own words.
 */
export async function savePin(api: Pick<Api, 'post'>, token: string, pin: string): Promise<void> {
  const valid = pin.length === PIN_LENGTH && digitsOnly(pin) === pin;
  if (valid === false) throw new Error(`A PIN must be exactly ${PIN_LENGTH} digits`);
  await api.post('/api/v1/users/me/pin', { pin }, token);
}
