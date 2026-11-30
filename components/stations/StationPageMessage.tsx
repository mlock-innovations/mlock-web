import type { IconType } from 'react-icons';

interface StationPageMessageProps {
  icon: IconType;
  iconColor: string;
  text: string;
  /** When given, a Retry button is shown. */
  retryLabel?: string;
  onRetry?: () => void;
}

/** A full-page message in the middle of the screen: loading, a failure with a Retry button, or "not found". */
export function StationPageMessage({ icon: Icon, iconColor, text, retryLabel, onRetry }: StationPageMessageProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center">
      <Icon size={40} color={iconColor} aria-hidden="true" />
      <p className="text-base font-medium text-slate-500" role="status">
        {text}
      </p>
      {onRetry && retryLabel && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 cursor-pointer rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}
