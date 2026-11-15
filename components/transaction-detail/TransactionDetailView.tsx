'use client';

import { IoCheckmarkCircle, IoCloseCircle } from 'react-icons/io5';
import { FlatRow } from '@/components/flat/FlatRow';
import { FlatRows } from '@/components/flat/FlatRows';
import { FlatSection } from '@/components/flat/FlatSection';
import { SectionBand } from '@/components/flat/SectionBand';
import { TRANSACTION_ICONS } from '@/components/wallet-screen/transaction-icons';
import { useLanguage } from '@/lib/i18n/use-language';
import { useResolveText } from '@/lib/i18n/use-resolve-text';
import { formatDetailDate } from '@/lib/money-flow/detail/format-detail-value';
import { signedAmount } from '@/lib/money-flow/detail/view-helpers';
import type { DetailRow, DetailView } from '@/lib/money-flow/detail/view-types';
import { cn } from '@/lib/utils';
import { TONE_STYLES } from './tone-styles';

interface StatusLineProps {
  label: string;
  text: string;
  note: string | null;
  state: 'ok' | 'failed';
}

/** A status row: a green tick or a red cross in front of the words, then the short explanation. */
function StatusLine({ label, text, note, state }: StatusLineProps) {
  const ok = state === 'ok';
  const Icon = ok ? IoCheckmarkCircle : IoCloseCircle;
  return (
    <div className="flex items-center justify-between py-[11px]">
      <span className="max-w-[45%] shrink-0 text-[13px] font-medium text-slate-500">{label}</span>
      <div data-state={state} className="ml-4 flex min-w-0 flex-1 items-center justify-end gap-[6px]">
        <Icon size={16} className={cn('shrink-0', ok ? 'text-green-600' : 'text-red-600')} aria-hidden="true" />
        <p className="break-words text-right text-[13px] font-semibold text-slate-900">
          <span>{text}</span>
          {note !== null && <span className="font-medium text-slate-500">{` · ${note}`}</span>}
        </p>
      </div>
    </div>
  );
}

/** Draws one transaction exactly as the builders describe it: the hero, then the sections in order. */
export function TransactionDetailView({ view }: { view: DetailView }) {
  const resolve = useResolveText();
  const { language } = useLanguage();
  const { hero } = view;
  const tone = TONE_STYLES[hero.tone];
  const HeroIcon = TRANSACTION_ICONS[hero.iconKey];

  function valueText(row: DetailRow): string {
    return row.value.kind === 'text' ? resolve(row.value.text) : formatDetailDate(row.value, language);
  }

  return (
    <div className="pb-8">
      <div className="flex flex-col items-center bg-white px-5 pb-6 pt-7">
        <div className={cn('flex size-16 items-center justify-center rounded-full', tone.bg)}>
          <HeroIcon size={30} className={tone.text} aria-hidden="true" />
        </div>
        <p className={cn('mt-4 text-[32px] leading-[38px] font-extrabold tracking-[-0.5px]', tone.text)}>
          {signedAmount(hero.direction, hero.amountPaise)}
        </p>
        <p className="mt-1 text-[15px] font-bold text-slate-900">{resolve(hero.label)}</p>
        <p className="mt-1 text-[13px] text-slate-500">
          {formatDetailDate({ kind: 'date', iso: hero.iso, style: 'longDate' }, language)}
        </p>
        <span className={cn('mt-3 rounded-full px-3 py-1 text-[12px] font-bold', tone.bg, tone.text)}>
          {resolve(hero.badge)}
        </span>
      </div>

      {view.sections.map((section) => (
        <div key={section.id}>
          <SectionBand />
          <FlatSection title={resolve(section.title)}>
            <FlatRows>
              {section.rows.map((row) =>
                row.state !== undefined && row.value.kind === 'text' ? (
                  <StatusLine
                    key={row.id}
                    label={resolve(row.label)}
                    text={valueText(row)}
                    note={row.note === undefined ? null : resolve(row.note)}
                    state={row.state}
                  />
                ) : (
                  <FlatRow key={row.id} label={resolve(row.label)} value={valueText(row)} />
                ),
              )}
            </FlatRows>
          </FlatSection>
        </div>
      ))}
    </div>
  );
}
