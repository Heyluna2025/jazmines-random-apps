import Link from 'next/link';
import { register } from '@/app/actions';
import { Flash } from '@/components/ui';

export default async function Register({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = sp.next ?? '/';
  return (
    <main className="wrap" style={{ maxWidth: 420, padding: '60px 20px' }}>
      <h1 style={{ fontSize: '2.2rem' }}>Join Circulo</h1>
      <p className="muted">One account to join circles and to run your own.</p>
      <Flash sp={sp} />
      <form action={register} className="card pad">
        <input type="hidden" name="next" value={next} />
        <div className="field">
          <label htmlFor="name">Full name</label>
          <input id="name" name="name" required autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" />
          <div className="hint">At least 8 characters.</div>
        </div>
        <button className="btn accent block big">Create account</button>
      </form>
      <p className="center muted" style={{ marginTop: 16 }}>
        Have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} style={{ color: 'var(--accent)' }}>Sign in</Link>
      </p>
    </main>
  );
}
