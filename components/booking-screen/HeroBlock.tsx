import { useTranslation } from 'react-i18next';
import { heroText } from '@/lib/bookings/hero-text';
import type { Hero } from '@/lib/money-flow/overtime/booking-clock';

const TONE_CLASS = { normal: 'text-slate-900', warning: 'text-amber-600', overtime: 'text-red-600' } as const;

interface HeroBlockProps {
  hero: Hero;
  doorOpen: boolean;
}

/** The big number in the middle of the sheet: the booking countdown, or after checkout the time left to close the door. */
export function HeroBlock({ hero, doorOpen }: HeroBlockProps) {
  const { t } = useTranslation();
  const words = heroText(hero, doorOpen);
  return (
    <div className="mb-1 flex flex-col items-center">
      <p className="mb-1 text-[11.5px] font-semibold uppercase tracking-[0.5px] text-slate-500">{t(words.labelKey)}</p>
      <p
        role="timer"
        className={`text-[38px] font-black leading-tight tracking-[-1.5px] tabular-nums ${TONE_CLASS[hero.tone]}`}
      >
        {hero.value}
      </p>
      {words.noteKey !== null && (
        <p className="mt-1.5 px-3 text-center text-[12.5px] font-medium leading-[18px] text-slate-500">{t(words.noteKey)}</p>
      )}
    </div>
  );
}
