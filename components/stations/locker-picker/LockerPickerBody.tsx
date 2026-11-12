'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IoCloudOfflineOutline } from 'react-icons/io5';
import { availableLockerCount, reconcileSelection, toggleLockerSelection } from '@/lib/stations/locker-layout';
import type { Locker } from '@/lib/stations/types';
import { useLockers } from '@/lib/stations/use-lockers';
import { LockerCabinet } from './LockerCabinet';
import { PickerMeta } from './PickerMeta';
import { SelectionBar } from './SelectionBar';
import { SizeDetailsList } from './SizeDetailsList';

interface LockerPickerBodyProps {
  stationId: string;
  onContinue: (locker: Locker) => void;
}

/**
 * Everything inside the picker below its title. It only exists while the picker is open, so every opening
 * starts with nothing chosen and the size list closed, and asks the server for the layout fresh.
 */
export function LockerPickerBody({ stationId, onContinue }: LockerPickerBodyProps) {
  const { t } = useTranslation();
  const query = useLockers(stationId);
  const [chosenId, setChosenId] = useState<string | null>(null);

  const lockers: readonly Locker[] = query.data ?? [];
  // A refresh can show that the chosen locker was taken. It is then no longer chosen, and the person is told.
  const selectedId = reconcileSelection(chosenId, lockers);
  const selectionLost = chosenId !== null && selectedId === null;
  const selected = lockers.find((locker) => locker.id === selectedId) ?? null;

  const showLoading = query.data === undefined && !query.isError;
  const showError = query.data === undefined && query.isError;

  return (
    <>
      {!showLoading && !showError && lockers.length > 0 && (
        <PickerMeta available={availableLockerCount(lockers)} total={lockers.length} />
      )}

      <div className="max-h-[52vh] overflow-y-auto px-4 pb-2">
        {showLoading && (
          <div className="flex flex-col items-center gap-3.5 py-12" role="status">
            <span className="size-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-green-500 motion-reduce:animate-none" />
            <p className="text-[15px] font-medium text-slate-400">{t('lockerPicker.loading')}</p>
          </div>
        )}

        {showError && (
          <div className="flex flex-col items-center gap-3.5 py-12" role="alert">
            <IoCloudOfflineOutline size={32} color="#94a3b8" aria-hidden="true" />
            <p className="text-[15px] font-medium text-slate-400">{t('lockerPicker.loadError')}</p>
            <button
              type="button"
              onClick={() => {
                void query.refetch();
              }}
              className="cursor-pointer px-1 py-3 text-[13px] font-bold text-slate-900"
            >
              {t('common.retry')}
            </button>
          </div>
        )}

        {!showLoading && !showError && lockers.length === 0 && (
          <p className="py-12 text-center text-sm font-medium text-slate-400">{t('lockerPicker.empty')}</p>
        )}

        {!showLoading && !showError && lockers.length > 0 && (
          <LockerCabinet
            lockers={lockers}
            selectedId={selectedId}
            onTap={(locker) => setChosenId(toggleLockerSelection(selectedId, locker))}
          />
        )}

        {selectionLost && (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700" role="alert">
            {t('lockerPicker.selectionLost')}
          </p>
        )}

        {lockers.length > 0 && <SizeDetailsList lockers={lockers} />}
      </div>

      <SelectionBar selected={selected} onContinue={onContinue} />
    </>
  );
}
