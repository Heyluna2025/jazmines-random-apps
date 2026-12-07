import Link from 'next/link';
import { login } from '@/app/actions';
import { Flash } from '@/components/ui';

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = sp.next ?? '/';
  return (
    <main className="wrap" style={{ maxWidth: 420, padding: '60px 20px' }}>
      <h1 style={{ fontSize: '2.2rem' }}>Welcome back</h1>
      <Flash sp={sp} />
      <form action={login} className="card pad">
        <input type="hidden" name="next" value={next} />
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        <button className="btn accent block big">Sign in</button>
      </form>
      <p className="center muted" style={{ marginTop: 16 }}>
        New here? <Link href={`/register?next=${encodeURIComponent(next)}`} style={{ color: 'var(--accent)' }}>Create an account</Link>
      </p>
    </main>
  );
}
