'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

export type FullMock = {
  id: number; title: string; question_count: number;
  attempts: number; best_pct: number | null; last_pct: number | null; in_progress: string | null;
};

export default function FullMocks({ exams }: { exams: FullMock[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState('');
  if (!exams.length) return null;

  async function start(id: number) {
    setBusy(id); setErr('');
    const { data, error } = await supabaseBrowser().rpc('cfps_fullmock_start', { p_exam: id });
    if (error || !data) { setBusy(null); return setErr(error?.message ?? 'Could not start the exam. Try again.'); }
    router.push(`/attempt/${data}`);
  }

  return (
    <div className="card" style={{ maxWidth: 720, marginBottom: 16, borderLeft: '4px solid #F8984D' }}>
      <h3 style={{ marginTop: 0 }}>🏁 Full mock exams</h3>
      <p className="sub">
        Fixed 100-question exams with the real CFPS domain distribution and 3 hours on the clock.
        These questions are not in the practice bank. You can retake an exam; the question order changes each time.
      </p>
      <table className="t">
        <thead><tr><th>Exam</th><th>Attempts</th><th>Last</th><th>Best</th><th></th></tr></thead>
        <tbody>
          {exams.map((e) => (
            <tr key={e.id}>
              <td>{e.title}<div className="sub" style={{ margin: 0 }}>{e.question_count} questions · 3 hours</div></td>
              <td>{e.attempts}</td>
              <td>{e.last_pct == null ? '—' : `${e.last_pct}%`}</td>
              <td>{e.best_pct == null ? '—' : `${e.best_pct}%`}</td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                {e.in_progress
                  ? <button className="btn" onClick={() => router.push(`/attempt/${e.in_progress}`)}>Resume →</button>
                  : <button className="btn" disabled={busy !== null} onClick={() => start(e.id)}>
                      {busy === e.id ? 'Preparing…' : e.attempts ? 'Retake' : 'Start'}
                    </button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {err && <div className="err">{err}</div>}
    </div>
  );
}
