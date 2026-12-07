import type { Metadata } from 'next';
import './globals.css';
import { stripe } from '@/lib/stripe';

export const metadata: Metadata = {
  title: 'Circulo — Communities & courses',
  description: 'Build a paid community and course for your people. Payments by Stripe.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {!stripe() ? (
          <div className="demo-bar">Demo mode: no Stripe key set, so payments are simulated.</div>
        ) : null}
        {children}
        <footer className="footer">
          <div className="wrap row between wrap-row">
            <span className="brand" style={{ fontSize: 16 }}>
              <span className="brand-mark" style={{ width: 18, height: 18, borderWidth: 3 }} /> circulo
            </span>
            <span>Payments processed securely by Stripe.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
