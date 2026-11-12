'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IoCheckmark, IoLockClosedOutline } from 'react-icons/io5';
import { SubPageHeader } from '@/components/layout/SubPageHeader';
import { ApiError } from '@/lib/api-error';
import type { PinSetupMode } from '@/lib/booking-flow/routes';
import { pinEntryState } from '@/lib/pin/pin-rules';
import { useSavePin } from '@/lib/pin/use-save-pin';
import { PinBoxes } from './PinBoxes';

/** How long "PIN Saved" stays on the button before the screen moves on. */
const SAVED_PAUSE_MS = 900;

interface PinSetupScreenProps {
  readonly mode: PinSetupMode;
  /** The back arrow. The page decides where it goes. */
  readonly onBack: () => void;
  /** Called once, a moment after the PIN is saved. The page decides where to go next. */
  readonly onDone: () => void;
}

function Spinner({ label }: { label: string }) {
  return <span role="status" aria-label={label} className="inline-block size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />;
}

/** Create or change the storage PIN: type a 6-digit PIN twice, then save it. */
export function PinSetupScreen({ mode, onBack, onDone }: PinSetupScreenProps) {
  const { t } = useTranslation();
  const { mutateAsync, isPending } = useSavePin();
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const mounted = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, []);

  const entry = pinEntryState(pin, confirm);
  const busy = isPending || saved;
  const change = mode === 'change';

  const typed = (setter: (digits: string) => void) => (digits: string) => {
    setter(digits);
    setProblem(null);
  };

  async function save() {
    if (entry.canSave === false || busy) return;
    setProblem(null);
    try {
      await mutateAsync(pin);
    } catch (err) {
      if (mounted.current === false) return;
      setProblem(err instanceof ApiError ? err.message : t('pin.genericError'));
      return;
    }
    if (mounted.current === false) return;
    setSaved(true);
    timer.current = setTimeout(onDone, SAVED_PAUSE_MS);
  }

  const buttonColour = saved ? 'bg-green-600' : 'bg-slate-900 disabled:bg-slate-300';

  return (
    <div className="flex flex-1 flex-col">
      <SubPageHeader title={t(change ? 'pin.screenTitleChange' : 'pin.screenTitleCreate')} onBack={onBack} />
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col bg-white">
        <div className="relative flex h-[120px] shrink-0 items-center justify-center overflow-hidden bg-green-50" aria-hidden="true">
          <span className="absolute size-[190px] rounded-full border border-green-500/10" />
          <span className="absolute size-[110px] rounded-full border border-green-500/15" />
          <span className="flex size-16 items-center justify-center rounded-[20px] bg-white">
            {saved ? <IoCheckmark size={34} color="#16a34a" /> : <IoLockClosedOutline size={30} color="#16a34a" />}
          </span>
        </div>

        <div className="flex-1 px-6 pt-6">
          <h2 className="mb-2 text-2xl leading-[30px] font-extrabold tracking-tight text-slate-900">
            {t(change ? 'pin.heroTitleChange' : 'pin.heroTitleCreate')}
          </h2>
          <p className="mb-6 text-sm leading-[21px] text-slate-500">{t(change ? 'pin.heroBodyChange' : 'pin.heroBodyCreate')}</p>

          <p className="mb-2 text-[13px] font-bold text-slate-900">{t('pin.enterLabel')}</p>
          <div className="mb-5">
            <PinBoxes value={pin} onChange={typed(setPin)} label={t('pin.enterLabel')} />
          </div>

          <p className="mb-2 text-[13px] font-bold text-slate-900">{t('pin.confirmLabel')}</p>
          <div className="mb-3">
            <PinBoxes value={confirm} onChange={typed(setConfirm)} label={t('pin.confirmLabel')} invalid={entry.mismatch} />
          </div>

          {entry.mismatch && (
            <p role="alert" className="mb-3 text-[13px] font-semibold text-red-600">
              {t('pin.mismatch')}
            </p>
          )}
          {problem !== null && (
            <p role="alert" className="mb-3 text-[13px] font-semibold text-red-600">
              {problem}
            </p>
          )}
          <p className="text-xs leading-[18px] text-slate-400">{t('pin.note')}</p>
        </div>

        <div className="sticky bottom-0 border-t border-slate-100 bg-white px-6 pt-3.5 pb-6">
          <button
            type="button"
            disabled={entry.canSave === false || busy}
            onClick={() => void save()}
            className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] py-[15px] text-[15px] font-bold text-white disabled:cursor-default ${buttonColour}`}
          >
            {isPending ? <Spinner label={t('common.loading')} /> : saved ? t('pin.saved') : t('pin.save')}
          </button>
        </div>
      </div>
    </div>
  );
}
