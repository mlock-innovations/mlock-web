import type { ReactNode } from 'react';
import type { IconType } from 'react-icons';
import { cn } from '@/lib/utils';

interface MethodRowProps {
  icon: IconType;
  iconColor: string;
  iconBg: string;
  title: string;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
  /** The line under the title. */
  children: ReactNode;
}

/** One way of paying: an icon, a title, a line of detail, and a round button on the right showing the choice. */
export function MethodRow({ icon: Icon, iconColor, iconBg, title, selected, disabled, onSelect, children }: MethodRowProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn('flex w-full items-center gap-3 px-5 py-3.5 text-left', selected ? 'bg-green-50' : 'bg-white', disabled ? 'cursor-default' : 'cursor-pointer')}
    >
      <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[11px]" style={{ backgroundColor: iconBg }}>
        <Icon size={20} color={iconColor} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-bold text-slate-900">{title}</span>
        <span className="mt-0.5 block text-xs font-medium text-slate-400">{children}</span>
      </span>
      <span
        aria-hidden="true"
        className={cn('flex size-5 shrink-0 items-center justify-center rounded-full border-2', selected ? 'border-green-500' : 'border-slate-300')}
      >
        {selected && <span className="size-2.5 rounded-full bg-green-500" />}
      </span>
    </button>
  );
}
