import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  /** Shown at the right end of the bar (for example "Mark all read"). */
  action?: ReactNode;
  /** Shown before the title (the back button on sub-pages). */
  leading?: ReactNode;
  /** Width of the content column the title sits in. The bar itself always spans the full width. */
  maxWidth?: number;
}

/** The title bar every page uses: pinned to the top, full width, with the title in the same column as the page content. */
export function PageHeader({ title, action, leading, maxWidth = 640 }: PageHeaderProps) {
  return (
    <div style={{ position: 'sticky', top: 0, zIndex: 20, background: '#fff', padding: '20px 0 16px', borderBottom: '1px solid #f1f5f9' }}>
      <div style={{ maxWidth, margin: '0 auto', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        {leading}
        <h1
          style={{
            flex: 1,
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontSize: 22,
            fontWeight: 700,
            color: '#0f172a',
          }}
        >
          {title}
        </h1>
        {action}
      </div>
    </div>
  );
}
