import { buildChargeView } from './build-charge-view';
import { buildRazorpayView } from './build-razorpay-view';
import { buildWalletView } from './build-wallet-view';
import type { TransactionDetail } from './types';
import type { DetailView } from './view-types';

/**
 * Everything the detail screen draws for a loaded transaction. There is deliberately no default branch: if a new
 * kind of transaction is ever added, this file stops compiling until it is handled here.
 */
export function buildDetailView(detail: TransactionDetail): DetailView {
  switch (detail.source) {
    case 'wallet':
      return buildWalletView(detail.data);
    case 'razorpay':
      return buildRazorpayView(detail.data);
    case 'charge':
      return buildChargeView(detail.data);
  }
}
