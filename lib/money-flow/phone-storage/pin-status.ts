import type { Api } from '@/lib/create-api';
import { invalidResponse, isRecord } from '../read-helpers';
import type { ApiEnvelope } from '../types';

export interface PinStatus {
  readonly hasPin: boolean;
  /** A temporary PIN, set by support, which must be changed before use. */
  readonly isTemporary: boolean;
}

/** Reads the PIN status. `hasPin` must be a real true/false; anything else refuses the answer. */
export function parsePinStatus(data: unknown): PinStatus {
  const root = isRecord(data) ? data : null;
  const hasPin = root?.['hasPin'];
  if (typeof hasPin !== 'boolean') throw invalidResponse();
  return { hasPin, isTemporary: root?.['isTemporary'] === true };
}

/** Asks the server whether this person has a storage PIN. Always ask fresh: support can set a temporary one at any time. */
export async function fetchPinStatus(api: Pick<Api, 'get'>, token: string): Promise<PinStatus> {
  const response = await api.get<ApiEnvelope<unknown>>('/api/v1/users/me/pin-status', token);
  return parsePinStatus(response?.data);
}
