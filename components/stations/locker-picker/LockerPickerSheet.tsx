'use client';

import { useTranslation } from 'react-i18next';
import { IoClose } from 'react-icons/io5';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import type { Locker } from '@/lib/stations/types';
import { LockerPickerBody } from './LockerPickerBody';

interface LockerPickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stationId: string;
  stationName: string;
  /** Called with the chosen locker when the person presses Continue. */
  onSelect: (locker: Locker) => void;
}

/** The bottom sheet where a customer picks a locker. */
export function LockerPickerSheet({ open, onOpenChange, stationId, stationName, onSelect }: LockerPickerSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        aria-describedby={undefined}
        className="max-h-[90vh] rounded-t-[28px] border-0 bg-white"
      >
        <div className="mx-auto flex max-h-[90vh] w-full max-w-[480px] flex-col">
          <div className="mx-auto mt-3 h-1 w-10 rounded-sm bg-slate-200" />
          <div className="flex items-start gap-3 px-5 pb-1.5 pt-3.5">
            <div className="min-w-0 flex-1">
              <SheetTitle className="text-xl font-extrabold tracking-[-0.4px] text-slate-900">
                {t('lockerPicker.title')}
              </SheetTitle>
              <p className="mt-0.5 truncate text-[13px] text-slate-400">{stationName}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label={t('lockerPicker.close')}
              className="mt-0.5 flex size-8 cursor-pointer items-center justify-center rounded-[10px] border border-slate-200 bg-slate-50"
            >
              <IoClose size={18} color="#64748b" aria-hidden="true" />
            </button>
          </div>
          {open && <LockerPickerBody stationId={stationId} onContinue={onSelect} />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
