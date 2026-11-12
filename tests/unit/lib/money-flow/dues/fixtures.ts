export function rawDue(overrides: Record<string, unknown> = {}) {
  return {
    id: 'd1',
    booking_id: 'b1',
    invoice_number: 'INV-1',
    total_due_paise: 3000,
    amount_paid_paise: 1000,
    reason: 'Overtime charge',
    status: 'pending',
    created_at: '2026-11-02T10:00:00Z',
    cleared_at: null,
    payments: [] as unknown[],
    ...overrides,
  };
}

export function rawHistory(dues: unknown[] = [rawDue()], extra: Record<string, unknown> = {}) {
  return { success: true, data: { dues, pending_total_paise: 2000, wallet_charges: [], ...extra } };
}
