import { invalidResponse, isRecord, readText } from '@/lib/money-flow/read-helpers';

/** The locker as the booking screen shows it: the number on the door, its name and its size. */
export interface LockerDetail {
  readonly lockerNumber: string;
  readonly displayName: string;
  readonly size: string;
}

/** Reads the answer for one locker ({ locker }). Its details are only shown, so a missing one is empty text. */
export function parseLockerDetail(data: unknown): LockerDetail {
  const locker = isRecord(data) ? data['locker'] : null;
  if (!isRecord(locker)) throw invalidResponse();
  return {
    lockerNumber: readText(locker['lockerNumber']),
    displayName: readText(locker['displayName']),
    size: readText(locker['size']),
  };
}
