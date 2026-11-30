import { useTranslation } from 'react-i18next';
import { IoAlertCircle, IoCheckmarkCircle } from 'react-icons/io5';
import type { PhoneNote } from '@/lib/booking-flow/payment/payment-check';
import { formatPaise } from '@/lib/money-flow/format-paise';
import { cn } from '@/lib/utils';

/** The note about the wallet minimum for storing a phone: green when met, red when short or not known. */
export function PhoneBalanceNote({ note }: { note: PhoneNote }) {
  const { t } = useTranslation();
  const good = note.kind === 'met';
  const Icon = good ? IoCheckmarkCircle : IoAlertCircle;
  const required = formatPaise(note.requiredPaise);
  let text = t('payment.phoneMet', { amount: required });
  if (note.kind === 'short') text = t('payment.phoneShort', { amount: required, short: formatPaise(note.shortfallPaise) });
  if (note.kind === 'unknown') text = t('payment.phoneUnknown', { amount: required });
  return (
    <div className={cn('mt-2 flex items-start gap-2.5 px-5 py-3.5', good ? 'bg-green-50' : 'bg-red-50')} role={good ? 'status' : 'alert'}>
      <Icon size={18} color={good ? '#16a34a' : '#dc2626'} aria-hidden="true" className="shrink-0" />
      <p className={cn('flex-1 text-[12.5px] leading-[18px]', good ? 'text-green-700' : 'text-red-600')}>{text}</p>
    </div>
  );
}
