'use client';
import { useState } from 'react';
import {
  COLUMNS, RECS, REC_TEXT, REC_TONE, TONE_BG, TONE_FG, TONE_LABEL, WEIGHTS,
  fmtDate, reasons, type ReadinessRow, type Tone,
} from '@/lib/readiness';

const cell = (t: Tone): React.CSSProperties => ({ background: TONE_BG[t], color: TONE_FG[t], textAlign: 'center', whiteSpace: 'nowrap' });

export default function ReadinessReport({ rows, mockTitle, generatedAt }: {
  rows: ReadinessRow[]; mockTitle: string; generatedAt: string;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const asOf = fmtDate(new Date(generatedAt));
  const byRec = (rec: string) => rows.filter((r) => r.recommendation === rec);

  async function downloadWord() {
    setBusy(true); setErr('');
    try {
      const { buildReadinessDocx } = await import('./wordReport');
      const blob = await buildReadinessDocx(rows, { asOf, mockTitle });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `CFPS_Readiness_Report_${new Date(generatedAt).toISOString().slice(0, 10)}.docx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) {
      setErr(`Could not build the Word file: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    setBusy(false);
  }

  return (
    <>
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h3 style={{ margin: 0 }}>Exam sponsorship readiness report</h3>
            <p className="sub" style={{ margin: '4px 0 0' }}>
              {rows.length} participants · data as of {asOf} · practice counted up to the moment each participant started the {mockTitle}
            </p>
          </div>
          <button className="btn" onClick={downloadWord} disabled={busy}>{busy ? 'Building…' : 'Download Word report'}</button>
        </div>
        {err && <div className="err">{err}</div>}
        <div className="row" style={{ gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
          {RECS.map((rec) => (
            <div key={rec} style={{ ...cell(REC_TONE[rec]), padding: '10px 14px', borderRadius: 8, flex: '1 1 160px' }}>
              <div style={{ fontSize: 26, fontWeight: 700 }}>{byRec(rec).length}</div>
              <div style={{ fontWeight: 600 }}>{rec}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 1. Facts */}
      <div className="card" style={{ marginTop: 16, overflowX: 'auto' }}>
        <h3 style={{ marginTop: 0 }}>1. Facts by participant</h3>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', marginBottom: 10, fontSize: 13 }}>
          {(['good', 'warn', 'bad', 'none'] as Tone[]).map((t) => (
            <span key={t} style={{ ...cell(t), padding: '2px 10px', borderRadius: 4 }}>{TONE_LABEL[t]}</span>
          ))}
          <span className="sub">Hover a column title for its rule.</span>
        </div>
        <table className="t" style={{ minWidth: 1250, fontSize: 13 }}>
          <thead>
            <tr>
              <th>#</th><th>Participant</th>
              {COLUMNS.map((c) => <th key={c.key} title={c.hint} style={{ textAlign: 'center' }}>{c.head}</th>)}
              <th>Recommendation</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.roster_id}>
                <td>{i + 1}</td>
                <td style={{ minWidth: 170 }}>{r.full_name}<div className="sub" style={{ fontSize: 11, margin: 0 }}>{r.company ?? ''}</div></td>
                {COLUMNS.map((c) => <td key={c.key} style={cell(c.tone(r))}>{c.text(r)}</td>)}
                <td style={{ ...cell(REC_TONE[r.recommendation]), fontWeight: 600 }}>{r.recommendation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 2. Concerns */}
      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>2. Concerns by participant</h3>
        <p className="sub">Red facts from the table, plus anything unusual in how the mock exam was answered.</p>
        {rows.filter((r) => reasons(r).concerns.length).map((r) => (
          <div key={r.roster_id} style={{ marginBottom: 10 }}>
            <strong>{r.full_name}</strong>
            <ul style={{ margin: '4px 0 0', lineHeight: 1.5 }}>
              {reasons(r).concerns.map((c, k) => <li key={k}>{c}</li>)}
            </ul>
          </div>
        ))}
      </div>

      {/* 3. Recommendation */}
      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>3. Recommendation</h3>
        {RECS.map((rec) => (
          <div key={rec} style={{ marginBottom: 14 }}>
            <h4 style={{ ...cell(REC_TONE[rec]), textAlign: 'left', padding: '6px 10px', borderRadius: 4, margin: '0 0 6px' }}>
              {rec} ({byRec(rec).length})
            </h4>
            <p className="sub" style={{ margin: '0 0 6px' }}>{REC_TEXT[rec]}</p>
            <ul style={{ margin: 0, lineHeight: 1.6 }}>
              {byRec(rec).map((r) => {
                const { concerns, strengths } = reasons(r);
                const why = rec === 'Pay for the exam' ? strengths.slice(0, 3) : concerns.slice(0, 3);
                return <li key={r.roster_id}><strong>{r.full_name}</strong> (index {r.idx}){why.length ? ` — ${why.join('; ')}` : ''}</li>;
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* 4. Method */}
      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>4. How the readiness index works</h3>
        <p className="sub">
          The index puts most weight on steady study and first-try accuracy. The mock exam counts for only 10 points, because every participant
          had already seen most of the question bank and its answers.
        </p>
        <table className="t" style={{ maxWidth: 820 }}>
          <thead><tr><th>Component</th><th>Points</th><th>Rule</th></tr></thead>
          <tbody>
            {WEIGHTS.map((w) => <tr key={w.key}><td>{w.label}</td><td>{w.max}</td><td>{w.rule}</td></tr>)}
          </tbody>
        </table>
        <p className="sub" style={{ marginTop: 10 }}>
          <strong>Pay for the exam:</strong> index ≥ 75, first-try accuracy ≥ 75%, at least 80% of the bank practised.
          {' '}<strong>Supervised retest first:</strong> index ≥ 60 and first-try accuracy ≥ 65%.
          {' '}<strong>Not ready yet:</strong> everyone else.
        </p>
      </div>
    </>
  );
}
