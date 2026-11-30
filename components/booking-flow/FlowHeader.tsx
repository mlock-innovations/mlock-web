import { useTranslation } from 'react-i18next';
import { IoChevronBack } from 'react-icons/io5';

interface FlowHeaderProps {
  title: string;
  onBack: () => void;
}

/** The top bar of every booking step: a soft grey back button on the left and the step's title in the middle. */
export function FlowHeader({ title, onBack }: FlowHeaderProps) {
  const { t } = useTranslation();
  return (
    <header className="relative flex items-center justify-between border-b border-slate-100 bg-white px-4 pb-3 pt-4">
      <button
        type="button"
        onClick={onBack}
        aria-label={t('common.back')}
        className="flex size-9 cursor-pointer items-center justify-center rounded-[10px] bg-slate-50"
      >
        <IoChevronBack size={22} color="#0f172a" aria-hidden="true" />
      </button>
      <h1 className="text-base font-bold text-slate-900">{title}</h1>
      <span className="w-9" aria-hidden="true" />
    </header>
  );
}
