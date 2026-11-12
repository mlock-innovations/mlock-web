import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { IoKeypadOutline, IoShieldCheckmarkOutline, IoWalletOutline } from 'react-icons/io5';
import { PHONE_MIN_BALANCE_PAISE } from '@/lib/money-flow/constants';
import { formatPaise } from '@/lib/money-flow/format-paise';

function Note({ icon: Icon, title, body }: { icon: IconType; title: string; body: string }) {
  return (
    <li className="flex items-start gap-3 py-3.5">
      <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[11px] bg-slate-100">
        <Icon size={17} color="#475569" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-[13.5px] font-bold text-slate-900">{title}</h3>
        <p className="mt-[3px] text-[12.5px] leading-[18px] text-slate-500">{body}</p>
      </div>
    </li>
  );
}

/** The thin line between two notes. It starts under the text, not under the icon. */
function Divider() {
  return <li role="separator" className="ml-[46px] h-px bg-slate-100" />;
}

/** The three short explanations: why we ask, the wallet minimum, and the PIN. */
export function PhoneStorageNotes() {
  const { t } = useTranslation();
  return (
    <ul className="px-5 pt-1.5">
      <Note icon={IoShieldCheckmarkOutline} title={t('phoneStorage.whyTitle')} body={t('phoneStorage.whyBody')} />
      <Divider />
      <Note
        icon={IoWalletOutline}
        title={t('phoneStorage.minTitle', { amount: formatPaise(PHONE_MIN_BALANCE_PAISE) })}
        body={t('phoneStorage.minBody')}
      />
      <Divider />
      <Note icon={IoKeypadOutline} title={t('phoneStorage.pinTitle')} body={t('phoneStorage.pinBody')} />
    </ul>
  );
}
