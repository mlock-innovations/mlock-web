import { useTranslation } from 'react-i18next';
import { IoLockOpen, IoLockOpenOutline, IoLogOutOutline } from 'react-icons/io5';
import type { DoorButton } from '@/lib/bookings/door-button';

interface DoorActionProps {
  button: DoorButton;
  isOpeningDoor: boolean;
  isCheckingOut: boolean;
  onOpenDoor: () => void;
  onCheckout: () => void;
}

const BIG_BUTTON =
  'flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-slate-900 py-[18px] text-base font-extrabold text-white disabled:cursor-not-allowed disabled:bg-slate-400';

function Spinner() {
  return <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />;
}

/** The one thing to do with the door right now. Which of the four things it is comes from `doorButton`, i.e. from the server. */
export function DoorAction({ button, isOpeningDoor, isCheckingOut, onOpenDoor, onCheckout }: DoorActionProps) {
  const { t } = useTranslation();

  if (button.kind === 'door-open') {
    return (
      <div className="flex items-center gap-3.5 rounded-2xl border-[1.5px] border-amber-200 bg-amber-50 px-[18px] py-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-amber-100">
          <IoLockOpen size={20} color="#d97706" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-extrabold text-amber-800">{t('bookings.doorIsOpen')}</p>
          <p className="mt-0.5 text-[12.5px] font-semibold text-amber-700">{t('bookings.closeDoorToContinue')}</p>
        </div>
      </div>
    );
  }

  if (button.kind === 'check-out') {
    return (
      <button type="button" className={BIG_BUTTON} onClick={onCheckout} disabled={isCheckingOut} aria-busy={isCheckingOut}>
        {isCheckingOut ? (
          <Spinner />
        ) : (
          <>
            <IoLogOutOutline size={20} aria-hidden="true" />
            {t('bookings.checkout')}
          </>
        )}
      </button>
    );
  }

  if (button.kind === 'checkout-in-progress' && !button.canOpenDoor) return null;

  return (
    <button
      type="button"
      className={`${BIG_BUTTON} ${button.kind === 'checkout-in-progress' ? 'mt-2.5' : ''}`}
      onClick={onOpenDoor}
      disabled={isOpeningDoor}
      aria-busy={isOpeningDoor}
    >
      {isOpeningDoor ? (
        <Spinner />
      ) : (
        <>
          <IoLockOpenOutline size={20} aria-hidden="true" />
          {t('bookings.openDoor')}
        </>
      )}
    </button>
  );
}
