import type { ReactNode } from 'react';
import type { IconType } from 'react-icons';

/** A small rounded tag with an icon, such as "Indoor" or "CCTV". */
export function InfoPill({ icon: Icon, children }: { icon: IconType; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-[5px] rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-500">
      <Icon size={13} aria-hidden="true" />
      {children}
    </span>
  );
}
