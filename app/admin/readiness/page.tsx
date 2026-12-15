import { redirect } from 'next/navigation';
import { getContext, supabaseServer } from '@/lib/supabase/server';
import AdminTabs from '@/components/AdminTabs';
import ReadinessReport from './ReadinessReport';
import type { ReadinessRow } from '@/lib/readiness';

export const dynamic = 'force-dynamic';

export default async function AdminReadinessPage() {
  const ctx = await getContext();
  if (!ctx) redirect('/login');
  const sb = supabaseServer();

  const [{ data, error }, { data: exams }] = await Promise.all([
    sb.rpc('cfps_readiness_report', { p_exam: null }),
    sb.from('cfps_mock_exams').select('title, opens_at').order('opens_at', { ascending: false }).limit(1),
  ]);

  return (
    <>
      <AdminTabs active="readiness" />
      {error
        ? <div className="card"><div className="err">{error.message}</div></div>
        : <ReadinessReport
            rows={(data ?? []) as ReadinessRow[]}
            mockTitle={exams?.[0]?.title ?? 'Mock exam'}
            generatedAt={new Date().toISOString()}
          />}
    </>
  );
}
