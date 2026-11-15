import type { ReactNode } from 'react';

interface FlatSectionProps {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
}

// A full-width white block with an optional title row. The phone app's "flat" look has no floating
// cards: sections run edge to edge and are separated by a SectionBand.
export function FlatSection({ title, right, children }: FlatSectionProps) {
  return (
    <section className="bg-white px-5 py-4">
      {title !== undefined && (
        <div className="mb-[10px] flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-slate-900">{title}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}
