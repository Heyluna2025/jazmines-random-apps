import { requireUser } from '@/lib/auth';
import { createCommunity } from '@/app/actions';
import { Flash } from '@/components/ui';
import { CommunityFields } from '@/components/CommunityForm';

export default async function Create({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser('/create');
  const sp = await searchParams;
  return (
    <main className="wrap narrow" style={{ padding: '44px 20px' }}>
      <h1 style={{ fontSize: '2.4rem' }}>Start your circle</h1>
      <p className="muted">You can change all of this later. Free to start.</p>
      <Flash sp={sp} />
      <form action={createCommunity} className="card pad">
        <CommunityFields />
        <button className="btn accent big block">Create circle</button>
      </form>
    </main>
  );
}
