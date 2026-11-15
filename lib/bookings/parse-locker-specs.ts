import { invalidResponse, isRecord, readText } from '@/lib/money-flow/read-helpers';

/** The locker as the booking detail page shows it: its name and number, its size, its place in the station, its state. */
export interface LockerSpecs {
  readonly lockerNumber: string;
  readonly displayName: string;
  readonly size: string;
  /** null for each number the server did not send as a real, non-negative number: shown as unknown, never as 0. */
  readonly heightCm: number | null;
  readonly widthCm: number | null;
  readonly depthCm: number | null;
  readonly maxWeightKg: number | null;
  readonly rowPosition: number | null;
  readonly columnPosition: number | null;
  readonly status: string;
}

function measure(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

function place(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}

/** Reads the answer for one locker ({ locker }). Everything in it is only shown, so what is missing is empty or unknown. */
export function parseLockerSpecs(data: unknown): LockerSpecs {
  const locker = isRecord(data) ? data['locker'] : null;
  if (!isRecord(locker)) throw invalidResponse();
  return {
    lockerNumber: readText(locker['lockerNumber']),
    displayName: readText(locker['displayName']),
    size: readText(locker['size']),
    heightCm: measure(locker['heightCm']),
    widthCm: measure(locker['widthCm']),
    depthCm: measure(locker['depthCm']),
    maxWeightKg: measure(locker['maxWeightKg']),
    rowPosition: place(locker['rowPosition']),
    columnPosition: place(locker['columnPosition']),
    status: readText(locker['status']),
  };
}
