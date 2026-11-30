'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { paymentMethodOf, stationAddress } from '@/lib/bookings/screen-facts';
import { useMediaQuery, WIDE_PANEL_QUERY, WIDE_PANEL_WIDTH_PX } from '@/lib/use-media-query';
import { BookingMap } from './BookingMap';
import { BookingSheet } from './BookingSheet';
import { CompletingOverlay } from './CompletingOverlay';
import { DetailsCard } from './DetailsCard';
import { DoorAction } from './DoorAction';
import { HeroBlock } from './HeroBlock';
import { NoActiveBooking } from './NoActiveBooking';
import { OvertimeSheet } from './OvertimeSheet';
import { ReceiptSection } from './ReceiptSection';
import { StationLockerSection } from './StationLockerSection';
import { StatusChips } from './StatusChips';
import { StickyTop } from './StickyTop';
import { TimelineSection } from './TimelineSection';
import { useBookingScreen } from './useBookingScreen';

interface BookingsScreenProps {
  /** Where "Book a Locker" goes when there is no active booking (the home screen with the map). */
  bookHref: string;
}

function Band() {
  return <div className="h-2.5 bg-slate-100" aria-hidden="true" />;
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-6 text-center">{children}</div>;
}

/** The Bookings page: the active booking over a map, or the list of past bookings when there is none. */
export function BookingsScreen({ bookHref }: BookingsScreenProps) {
  const { t } = useTranslation();
  const screen = useBookingScreen();
  const [sheetPx, setSheetPx] = useState(0);
  const wide = useMediaQuery(WIDE_PANEL_QUERY);
  const { booking, hero, button, receipt } = screen;

  if (screen.phase === 'loading') {
    return (
      <Centered>
        <span className="size-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-slate-900" role="status" aria-label={t('common.loading')} />
      </Centered>
    );
  }

  if (screen.phase === 'error') {
    return (
      <Centered>
        <p className="text-sm font-semibold text-slate-600">{t('errorState.genericMessage')}</p>
        <button type="button" onClick={screen.refresh} className="cursor-pointer rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">
          {t('common.retry')}
        </button>
      </Centered>
    );
  }

  if (booking === null || hero === null || button === null || receipt === null) return <NoActiveBooking bookHref={bookHref} />;

  const address = screen.stationAddressParts === null ? '' : stationAddress(screen.stationAddressParts);

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <div className="absolute inset-y-0 left-0" style={{ right: wide ? `${WIDE_PANEL_WIDTH_PX}px` : 0 }}>
        <BookingMap station={screen.stationPosition} bottomInsetPx={wide ? 0 : sheetPx} />
      </div>

      <BookingSheet onRestHeightChange={setSheetPx}>
        <StickyTop
          hero={hero}
          status={booking.status}
          button={button}
          doorOpen={booking.doorStatus === 'open'}
          method={paymentMethodOf(booking.paymentGateway)}
          amountPaise={booking.finalAmountPaise}
          durationMinutes={booking.durationMinutes}
          isOpeningDoor={screen.isOpeningDoor}
          isCheckingOut={screen.isCheckingOut}
          isRefreshing={screen.isRefreshing}
          onRefresh={screen.refresh}
          onOpenDoor={screen.openDoor}
          onCheckout={screen.checkOut}
        >
          <HeroBlock hero={hero} doorOpen={booking.doorStatus === 'open'} />
          <StatusChips doorOpen={booking.doorStatus === 'open'} method={paymentMethodOf(booking.paymentGateway)} phoneStored={booking.phoneStored} />
          <DoorAction
            button={button}
            isOpeningDoor={screen.isOpeningDoor}
            isCheckingOut={screen.isCheckingOut}
            onOpenDoor={screen.openDoor}
            onCheckout={screen.checkOut}
          />
          <DetailsCard amountPaise={booking.finalAmountPaise} durationMinutes={booking.durationMinutes} invoiceNumber={booking.invoiceNumber} />
        </StickyTop>
        {/* Always a little taller than the visible area, so folding the top block can never shorten the scroll range under the finger. */}
        <div className="min-h-[calc(100%+60px)] bg-white">
        <Band />
        <StationLockerSection stationName={screen.stationName} address={address} lockerTitle={screen.lockerTitle} sizeLabel={screen.lockerSize} />
        <Band />
        <ReceiptSection lockerChargePaise={booking.finalAmountPaise} overtimePaise={receipt.overtimePaise} totalPaise={receipt.totalPaise} />
        <Band />
        <TimelineSection events={screen.events} />
        </div>
      </BookingSheet>

      <OvertimeSheet
        open={screen.overtime.open}
        amountPaise={screen.overtime.amountPaise}
        processing={screen.overtime.processing}
        onClose={screen.closeOvertime}
        onPayWallet={screen.payOvertimeWallet}
        onPayCard={screen.payOvertimeCard}
      />
      {screen.overtime.confirming && <CompletingOverlay />}
    </div>
  );
}
