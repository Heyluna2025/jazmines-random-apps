import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { currentUser } from '@/lib/auth';
import { logout } from './actions';
import { Avatar } from '@/components/ui';
import { stripe } from '@/lib/stripe';

export const metadata: Metadata = {
  title: 'Circulo — Teach. Grow. Earn.',
  description: 'Build a paid community and course for your people. Payments by Stripe.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const demo = !stripe();
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <div className="wrap">
            <Link href="/" className="brand">
              <span className="brand-mark" /> CIRCULO
            </Link>
            <div className="nav-links">
              <Link href="/#explore">Explore</Link>
              {user ? <Link href="/dashboard">My circles</Link> : null}
              <Link href="/create">Start a circle</Link>
            </div>
            <div className="grow" />
            {user ? (
              <div className="row">
                <Link href="/dashboard" className="row" title={user.email}>
                  <Avatar name={user.name} color={user.color} size="sm" />
                </Link>
                <form action={logout}>
                  <button className="linkbtn small">Sign out</button>
                </form>
              </div>
            ) : (
              <div className="row">
                <Link href="/login" className="btn ghost">Sign in</Link>
                <Link href="/register" className="btn accent">Get started</Link>
              </div>
            )}
          </div>
        </nav>
        {demo ? (
          <div className="center small" style={{ background: '#1b1a22', color: '#fff', padding: '6px 10px' }}>
            Demo mode — no Stripe key set, so payments are simulated. Add STRIPE_SECRET_KEY to take real payments.
          </div>
        ) : null}
        {children}
        <footer className="footer">
          <div className="wrap row between wrap-row">
            <span className="brand" style={{ fontSize: 16 }}>
              <span className="brand-mark" style={{ width: 18, height: 18, borderWidth: 3 }} /> CIRCULO
            </span>
            <span>Payments processed securely by Stripe.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
