'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IoCheckmark, IoClose, IoOptionsOutline } from 'react-icons/io5';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { FLOW_FILTERS, TX_FILTERS } from '@/lib/money-flow/history/categories';
import type { FlowFilter, TxFilter } from '@/lib/money-flow/history/categories';
import { FILTER_ICONS } from './transaction-icons';

interface WalletFiltersProps {
  flow: FlowFilter;
  type: TxFilter;
  onFlowChange: (flow: FlowFilter) => void;
  onTypeChange: (type: TxFilter) => void;
}

function Chip({ label, pressed, onClick }: { label: string; pressed: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`cursor-pointer rounded-[18px] border px-3 py-[7px] text-[12.5px] font-semibold ${
        pressed ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600'
      }`}
    >
      {label}
    </button>
  );
}

/**
 * The wallet history's filters, like the phone app's: chips for All / Money in / Money out, a round button that
 * opens the "Filter by type" sheet, and under the chips a pill naming the chosen type that removes it when
 * pressed. It only shows and reports the choices; useHistoryFilters keeps them and does the filtering.
 */
export function WalletFilters({ flow, type, onFlowChange, onTypeChange }: WalletFiltersProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const typeChosen = type !== 'all';
  const activeType = TX_FILTERS.find((option) => option.key === type) ?? TX_FILTERS[0];

  return (
    <>
      <div className="flex items-center gap-2 pb-1">
        {FLOW_FILTERS.map((option) => (
          <Chip
            key={option.key}
            label={t(option.labelKey)}
            pressed={option.key === flow}
            onClick={() => onFlowChange(option.key)}
          />
        ))}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={t('wallet.filter.title')}
          onClick={() => setOpen(true)}
          className={`ml-auto flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full border ${
            typeChosen ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          <IoOptionsOutline size={17} aria-hidden="true" />
        </button>
      </div>

      {typeChosen && activeType !== undefined && (
        <div className="flex pt-1.5 pb-0.5">
          <button
            type="button"
            aria-label={t('wallet.filter.removeType', { name: t(activeType.labelKey) })}
            onClick={() => onTypeChange('all')}
            className="flex max-w-full cursor-pointer items-center gap-1.5 rounded-2xl bg-slate-100 px-3 py-1.5"
          >
            <span className="truncate text-xs font-semibold text-slate-700">{t(activeType.labelKey)}</span>
            <IoClose size={13} className="shrink-0 text-slate-600" aria-hidden="true" />
          </button>
        </div>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" showCloseButton={false} aria-describedby={undefined} className="rounded-t-[22px] border-0 bg-white">
          <div className="mx-auto w-full max-w-[480px] px-5 pb-9">
            <div className="mx-auto mt-2.5 mb-4 h-1 w-9 rounded-sm bg-slate-200" />
            <SheetTitle className="mb-1.5 text-[15px] font-bold text-slate-900">{t('wallet.filter.title')}</SheetTitle>
            <div role="radiogroup" aria-label={t('wallet.filter.title')}>
              {TX_FILTERS.map((option) => {
                const selected = option.key === type;
                const Icon = FILTER_ICONS[option.iconKey];
                return (
                  <button
                    key={option.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      onTypeChange(option.key);
                      setOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 py-[13px] text-left"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-slate-100">
                      <Icon size={16} color="#475569" aria-hidden="true" />
                    </span>
                    <span className={`flex-1 text-[13.5px] ${selected ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                      {t(option.labelKey)}
                    </span>
                    {selected && <IoCheckmark size={18} color="#16a34a" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
