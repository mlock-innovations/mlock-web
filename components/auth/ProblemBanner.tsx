interface ProblemBannerProps {
  readonly message: string | null;
}

/** A short red message above a form: what went wrong and what to do. Renders nothing when there is none. */
export function ProblemBanner({ message }: ProblemBannerProps) {
  if (message === null) return null;
  return (
    <div
      role="alert"
      style={{
        fontSize: '13px',
        color: '#e5484d',
        background: 'rgba(229,72,77,0.06)',
        padding: '10px 14px',
        borderRadius: '8px',
        marginBottom: '16px',
        lineHeight: 1.5,
      }}
    >
      {message}
    </div>
  );
}
