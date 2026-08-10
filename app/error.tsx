'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log to console in development — replace with Sentry in production
    console.error('Unhandled error:', error);
  }, [error]);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--gray-light)',
      padding: '24px',
      gap: '16px',
    }}>
      <div style={{
        width: '48px',
        height: '48px',
        background: 'rgba(229,72,77,0.1)',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <span style={{ fontSize: '22px' }}>⚠️</span>
      </div>
      <h1 style={{
        fontSize: '20px',
        fontWeight: 600,
        color: 'var(--black)',
        margin: 0,
      }}>
        Something went wrong
      </h1>
      <p style={{
        fontSize: '14px',
        color: 'var(--gray)',
        margin: 0,
        textAlign: 'center',
        maxWidth: '320px',
        lineHeight: 1.5,
      }}>
        An unexpected error occurred. Please try again.
      </p>
      <button
        onClick={reset}
        style={{
          padding: '10px 24px',
          background: 'var(--blue)',
          color: '#fff',
          border: 'none',
          borderRadius: '980px',
          fontSize: '14px',
          fontWeight: 500,
          cursor: 'pointer',
        }}
      >
        Try again
      </button>
    </div>
  );
}
