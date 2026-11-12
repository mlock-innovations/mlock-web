import type { BookingGate } from './booking-gate';

export type GateAction = 'view-booking' | 'view-charges' | 'retry' | null;

/**
 * What a "you cannot book yet" dialog says. These are text keys, not sentences, so the dialog is written in the
 * language the person has chosen. The English is the phone app's wording word for word.
 */
export interface GateMessage {
  readonly titleKey: string;
  readonly messageKey: string;
  /** What the extra button does, or null when the dialog only says OK. */
  readonly action: GateAction;
  /** The text key of the label on that extra button, or null when there is no extra button. */
  readonly actionLabelKey: string | null;
}

/** The reason a booking cannot start, as text keys. "ok" has none. */
export function gateMessage(gate: BookingGate): GateMessage | null {
  switch (gate.kind) {
    case 'ok':
      return null;
    case 'maintenance':
      return { titleKey: 'bookingGate.maintenanceTitle', messageKey: 'bookingGate.maintenanceBody', action: null, actionLabelKey: null };
    case 'inactive':
      return { titleKey: 'bookingGate.inactiveTitle', messageKey: 'bookingGate.inactiveBody', action: null, actionLabelKey: null };
    case 'closed':
      return { titleKey: 'bookingGate.closedTitle', messageKey: 'bookingGate.closedBody', action: null, actionLabelKey: null };
    case 'active-booking':
      return {
        titleKey: 'bookingGate.activeBookingTitle',
        messageKey: 'bookingGate.activeBookingBody',
        action: 'view-booking',
        actionLabelKey: 'bookingGate.activeBookingAction',
      };
    case 'pending-due':
      return {
        titleKey: 'bookingGate.pendingDueTitle',
        messageKey: 'bookingGate.pendingDueBody',
        action: 'view-charges',
        actionLabelKey: 'bookingGate.pendingDueAction',
      };
    case 'unverified':
      return {
        titleKey: 'bookingGate.unverifiedTitle',
        messageKey: 'bookingGate.unverifiedBody',
        action: 'retry',
        actionLabelKey: 'bookingGate.unverifiedAction',
      };
  }
}
