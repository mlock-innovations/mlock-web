import { useTranslation } from 'react-i18next';
import { IoMoonOutline, IoTimeOutline } from 'react-icons/io5';
import type { DurationView } from '@/lib/booking-flow/duration/duration-view';
import { endTimeLabel, formatDuration, quickPicks } from '@/lib/money-flow/pricing/duration-options';
import { cn } from '@/lib/utils';
import { DurationSlider } from './DurationSlider';

interface DurationSectionProps {
  options: readonly number[];
  view: DurationView;
  /** The clock time a booking has to end by today, for example "09:30 pm". Null for a station open all day. */
  latestEnd: string | null;
  minMinutes: number;
  accent: string;
  now: Date;
  onMove: (minutes: number) => void;
  onCommit: (minutes: number) => void;
}

/** "How long?": the latest-end tag, the length in big type, the slider, and the 1, 2, 4 and 8 hour shortcuts. */
export function DurationSection({ options, view, latestEnd, minMinutes, accent, now, onMove, onCommit }: DurationSectionProps) {
  const { t } = useTranslation();
  const { shown, selected } = view;

  return (
    <section className="border-t border-slate-100 px-5 py-[18px]">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900">{t('duration.title')}</h2>
        {latestEnd !== null && (
          <span className="flex items-center gap-1 rounded-[10px] bg-[#fef9c3] px-2 py-[3px] text-[10.5px] font-bold text-[#854d0e]">
            <IoTimeOutline size={11} aria-hidden="true" />
            {t('duration.latestEnd', { time: latestEnd })}
          </span>
        )}
      </div>

      {shown === null ? (
        <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-3.5" role="status">
          <IoMoonOutline size={20} color="#64748b" aria-hidden="true" />
          <p className="flex-1 text-[13px] text-slate-500">{t('duration.closed')}</p>
        </div>
      ) : (
        <div>
          <div className="flex items-baseline justify-between">
            <p className="text-[30px] font-extrabold tracking-[-0.8px]" style={{ color: accent }}>
              {formatDuration(shown)}
            </p>
            <p className="text-[12.5px] font-medium text-slate-400">
              {t('duration.until', { time: endTimeLabel(shown, now) })}
            </p>
          </div>

          <DurationSlider
            options={options}
            value={shown}
            accent={accent}
            label={t('duration.sliderLabel')}
            onMove={onMove}
            onCommit={onCommit}
          />

          <div className="-mt-1.5 mb-3.5 flex justify-between text-[11px] font-medium text-slate-400">
            <span>{formatDuration(options[0] ?? minMinutes)}</span>
            <span>{formatDuration(options[options.length - 1] ?? minMinutes)}</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {quickPicks(options).map((minutes) => {
              const active = selected === minutes;
              return (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => onCommit(minutes)}
                  aria-pressed={active}
                  className={cn(
                    'cursor-pointer rounded-[18px] border px-3.5 py-[7px] text-xs font-semibold',
                    active ? 'border-transparent text-white' : 'border-slate-200 bg-white text-slate-500',
                  )}
                  style={active ? { backgroundColor: accent, borderColor: accent } : undefined}
                >
                  {formatDuration(minutes)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
