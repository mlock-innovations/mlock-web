'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { IoAlertCircleOutline, IoConstructOutline, IoTimeOutline } from 'react-icons/io5';
import { useAppDialog } from '@/components/dialogs/AppDialog';
import { bookingGate } from '@/lib/money-flow/booking-gates/booking-gate';
import type { BookingGate } from '@/lib/money-flow/booking-gates/booking-gate';
import { gateMessage } from '@/lib/money-flow/booking-gates/gate-messages';
import { gateActionHref } from './gate-routes';
import type { StationDetail } from './types';
import { useGateChecks } from './use-gate-checks';

const GATE_ICONS: ReadonlyMap<BookingGate['kind'], IconType> = new Map<BookingGate['kind'], IconType>([
  ['maintenance', IoConstructOutline],
  ['inactive', IoAlertCircleOutline],
  ['closed', IoTimeOutline],
  ['active-booking', IoTimeOutline],
  ['pending-due', IoAlertCircleOutline],
  ['unverified', IoAlertCircleOutline],
]);

/**
 * What happens when Book Now is pressed. If anything stops the booking (station under maintenance, closed, a
 * booking already running, an unpaid charge, or a check that could not be completed) a dialog says why, with a
 * button to fix it where there is one. If nothing stops it, the locker picker opens.
 */
export function useBookNow(station: StationDetail | undefined, now: Date) {
  const router = useRouter();
  const { t } = useTranslation();
  const { show } = useAppDialog();
  const checks = useGateChecks();
  const [pickerOpen, setPickerOpen] = useState(false);

  const onBookNow = useCallback(() => {
    if (station === undefined) return;
    const gate = bookingGate({
      station: { status: station.status, operatingHours: station.operatingHours },
      activeBooking: checks.activeBooking,
      pendingDue: checks.pendingDue,
      now,
    });
    const message = gateMessage(gate);
    if (message === null) {
      setPickerOpen(true);
      return;
    }
    const { action } = message;
    show({
      title: t(message.titleKey),
      message: t(message.messageKey),
      icon: GATE_ICONS.get(gate.kind),
      buttons:
        action === null
          ? undefined
          : [
              {
                text: message.actionLabelKey === null ? t('common.ok') : t(message.actionLabelKey),
                onPress: () => {
                  if (action === 'retry') void checks.recheck();
                  else router.push(gateActionHref(action));
                },
              },
              { text: t('common.cancel'), style: 'cancel' },
            ],
    });
  }, [station, checks, now, show, router, t]);

  return { pickerOpen, setPickerOpen, onBookNow };
}
