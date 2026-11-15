interface FlatRowProps {
  label: string;
  value: string;
  highlight?: boolean;
  valueColor?: string;
}

// One "label on the left, value on the right" line. A highlighted value is amber; an explicit
// valueColor overrides both the default and the highlight, as in the phone app.
export function FlatRow({ label, value, highlight, valueColor }: FlatRowProps) {
  const valueColourClass = highlight ? 'text-amber-600' : 'text-slate-900';
  return (
    <div className="flex items-center justify-between py-[11px]">
      <span className="max-w-[45%] shrink-0 text-[13px] font-medium text-slate-500">{label}</span>
      <div className="ml-4 min-w-0 flex-1">
        <p
          className={`break-words text-right text-[13px] font-semibold ${valueColourClass}`}
          style={valueColor !== undefined ? { color: valueColor } : undefined}
        >
          {value}
        </p>
      </div>
    </div>
  );
}
