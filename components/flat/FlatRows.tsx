import { Children } from 'react';
import type { ReactNode } from 'react';

// Lays rows out with a hairline between each one (nothing after the last). Rows switched off with
// `condition && <FlatRow />` are skipped, so no stray hairline is left behind.
export function FlatRows({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);
  return (
    <div>
      {items.map((child, index) => (
        <div key={index}>
          {index > 0 && <div aria-hidden="true" className="h-px bg-slate-100" />}
          {child}
        </div>
      ))}
    </div>
  );
}
