import { redirect } from 'next/navigation';
import { getContext, supabaseServer } from '@/lib/supabase/server';
import MockLobby from './MockLobby';
import type { MockMyResult, MockStatus } from '@/lib/mock';

export const dynamic = 'force-dynamic';

export default async function MockPage({ searchParams }: { searchParams: { done?: string } }) {
  const ctx = await getContext();
  if (!ctx) redirect('/login');
  if (!ctx.isStudent) redirect('/');

  const sb = supabaseServer();
  const [{ data, error }, { data: mine }] = await Promise.all([sb.rpc('cfps_mock_status'), sb.rpc('cfps_mock_my_result')]);
  if (error) return <div className="card" style={{ marginTop: 20 }}><div className="err">{error.message}</div></div>;
  if (!data) {
    return (
      <>
        <div className="hero"><h1>Mock exam</h1><p>No mock exam is scheduled at the moment.</p></div>
      </>
    );
  }
  return <MockLobby status={data as MockStatus} justSubmitted={searchParams?.done === '1'} result={(mine ?? null) as MockMyResult | null} />;
}
