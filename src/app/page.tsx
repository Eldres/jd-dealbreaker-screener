'use client';

import { useState } from 'react';
import type { DealbreakerReport, Flag, ScreeningReport } from '@/lib/types';

type SubmitState = 'idle' | 'loading' | 'error';

const FLAG_LABELS: Record<keyof DealbreakerReport, string> = {
  stackMismatch: 'Stack mismatch',
  interviewFormatMismatch: 'Interview format mismatch',
  salaryFloor: 'Salary floor',
  seniorityMismatch: 'Seniority mismatch',
};

const FLAG_STYLES: Record<Flag, { background: string; color: string; label: string }> = {
  pass: { background: '#1f6f3f', color: '#eafff0', label: 'Pass' },
  fail: { background: '#8f1f1f', color: '#ffecec', label: 'Fail' },
  'needs-review': { background: '#8a6d1f', color: '#fff8e6', label: 'Needs review' },
};

function FlagBadge({ flag }: { flag: Flag }) {
  const style = FLAG_STYLES[flag];
  return (
    <span
      style={{
        backgroundColor: style.background,
        color: style.color,
        borderRadius: 4,
        padding: '2px 10px',
        fontSize: 13,
        fontWeight: 600,
      }}
    >
      {style.label}
    </span>
  );
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [state, setState] = useState<SubmitState>('idle');
  const [report, setReport] = useState<ScreeningReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState('loading');
    setErrorMessage(null);
    setReport(null);

    try {
      const res = await fetch('/api/screen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error ?? 'Request failed');
        setState('error');
        return;
      }

      setReport(data as ScreeningReport);
      setState('idle');
    } catch {
      setErrorMessage('Network error while contacting the server');
      setState('error');
    }
  }

  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: 32, fontFamily: 'system-ui, sans-serif' }}>
      <h1>JD Dealbreaker Screener</h1>
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, marginTop: 24 }}>
        <input
          type="url"
          required
          placeholder="https://example.com/job-posting"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          style={{ flex: 1, padding: 8, fontSize: 14 }}
        />
        <button type="submit" disabled={state === 'loading'} style={{ padding: '8px 16px' }}>
          {state === 'loading' ? 'Screening...' : 'Screen'}
        </button>
      </form>

      {state === 'error' && errorMessage && (
        <p style={{ color: '#b00020', marginTop: 16 }}>{errorMessage}</p>
      )}

      {report && (
        <section style={{ marginTop: 24 }}>
          {report.status === 'fetch-failed' && (
            <p style={{ color: '#b00020' }}>Could not fetch this posting (fetch-failed).</p>
          )}
          {report.status === 'extraction-failed' && (
            <p style={{ color: '#b00020' }}>Could not extract fields from this posting (extraction-failed).</p>
          )}
          {report.dealbreakers && (
            <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {Object.entries(report.dealbreakers).map(([key, flag]) => (
                <li key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{FLAG_LABELS[key as keyof DealbreakerReport]}</span>
                  <FlagBadge flag={flag as Flag} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
