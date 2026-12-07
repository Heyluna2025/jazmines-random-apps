import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="wrap narrow center" style={{ padding: '90px 20px' }}>
      <h1>This circle doesn&apos;t exist.</h1>
      <Link href="/" className="btn accent">Explore circles</Link>
    </main>
  );
}
