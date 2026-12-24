import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { getContext, supabaseServer } from '@/lib/supabase/server';
import ReviewList from '@/app/attempt/[id]/review/ReviewList';
import { PASS_MARK, type Domain, type ReviewQ } from '@/lib/types';
import type { MockMyResult } from '@/lib/mock';

export const dynamic = 'force-dynamic';

export default async function MockReviewPage({ params }: { params: { id: string } }) {
  const ctx = await getContext();
  if (!ctx) redirect('/login');
  if (!ctx.isStudent) redirect('/');
  const sb = supabaseServer();

  const [{ data: res }, { data: rv }, { data: doms }] = await Promise.all([
    sb.rpc('cfps_mock_my_result'),
    sb.rpc('cfps_mock_review', { p_sitting: params.id }),
    sb.from('cfps_domains').select('*').order('sort'),
  ]);
  const r = res as MockMyResult | null;
  const items = (rv ?? []) as ReviewQ[];
  if (!r || r.sitting_id !== params.id || items.length === 0) notFound();

  const pct = r.pct ?? 0;
  const domains = (doms ?? []) as Domain[];
  const bd = r.domains ?? {};

  return (
    <>
      <div className="hero">
        <h1>{r.title}: {pct}% · {r.score} / {r.question_count}</h1>
        <p>{pct >= PASS_MARK ? 'Above the 70% pass mark.' : 'Below the 70% pass mark.'} Review every question below with the correct answer, explanation and FPH page.</p>
      </div>
      <div className="card" style={{ marginBottom: 14 }}>
        <h3>Results by domain</h3>
        <table className="t">
          <thead><tr><th>Domain</th><th>Score</th><th style={{ width: '40%' }}></th></tr></thead>
          <tbody>
            {domains.filter((d) => bd[d.code]).map((d) => {
              const x = bd[d.code]; const p = Math.round((x.correct / x.total) * 100);
              return (
                <tr key={d.code}>
                  <td>{d.code}. {d.name}</td><td>{x.correct} / {x.total} ({p}%)</td>
                  <td><div className={`bar ${p >= PASS_MARK ? 'good' : ''}`}><div style={{ width: `${p}%` }} /></div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="row" style={{ marginTop: 12 }}>
          <Link className="btn ghost" href="/">Home</Link>
          <Link className="btn ghost" href="/practice">Practice</Link>
        </div>
      </div>
      <ReviewList items={items} />
    </>
  );
}
