import type { IconType } from 'react-icons';

interface StatusTagProps {
  label: string;
  icon: IconType;
  color: string;
  bg: string;
}

// A small rounded pill with an icon and a label, such as "Completed" or "Cancelled".
export function StatusTag({ label, icon: Icon, color, bg }: StatusTagProps) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-[12px] px-[10px] py-1"
      style={{ backgroundColor: bg, color }}
    >
      <Icon size={13} aria-hidden="true" />
      <span className="text-[11.5px] font-bold">{label}</span>
    </span>
  );
}
