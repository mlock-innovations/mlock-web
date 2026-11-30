import { useTranslation } from 'react-i18next';
import { IoArrowBack } from 'react-icons/io5';
import { cn } from '@/lib/utils';

interface StationFloatingHeaderProps {
  title: string;
  visible: boolean;
  onBack: () => void;
}

/** A slim bar with the back button and station name, shown once the photo has scrolled away. */
export function StationFloatingHeader({ title, visible, onBack }: StationFloatingHeaderProps) {
  const { t } = useTranslation();
  return (
    <div
      aria-hidden={!visible}
      className={cn(
        'fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3 shadow-sm transition-opacity md:pl-[276px]',
        visible ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
    >
      <button
        type="button"
        onClick={onBack}
        tabIndex={visible ? 0 : -1}
        aria-label={t('common.back')}
        className="flex size-9 cursor-pointer items-center justify-center rounded-[10px] bg-slate-50"
      >
        <IoArrowBack size={20} color="#0f172a" aria-hidden="true" />
      </button>
      <span className="mx-2 flex-1 truncate text-center text-[15px] font-bold text-slate-900">{title}</span>
      <span className="w-9" />
    </div>
  );
}
