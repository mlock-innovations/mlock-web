import type { GateAction } from '../money-flow/booking-gates/gate-messages';

export type GateNavigation = Exclude<GateAction, 'retry' | null>;

const ROUTES: Readonly<Record<GateNavigation, string>> = {
  'view-booking': '/bookings',
  'view-charges': '/outstanding-charges',
};

/** Where the extra button of a "you cannot book yet" dialog leads. Both addresses live here, in one place. */
export function gateActionHref(action: GateNavigation): string {
  return ROUTES[action];
}
