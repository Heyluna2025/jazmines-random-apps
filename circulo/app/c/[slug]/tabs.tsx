'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Tabs({ slug, member, owner }: { slug: string; member: boolean; owner: boolean }) {
  const path = usePathname();
  const base = `/c/${slug}`;
  const tabs = [
    ...(member
      ? [
          { href: `${base}/feed`, label: 'Community' },
          { href: `${base}/classroom`, label: 'Classroom' },
          { href: `${base}/calendar`, label: 'Calendar' },
          { href: `${base}/members`, label: 'Members' },
          { href: `${base}/leaderboards`, label: 'Leaderboards' },
        ]
      : []),
    { href: base, label: 'About' },
    ...(owner ? [{ href: `${base}/manage`, label: 'Settings' }] : []),
  ];
  return (
    <nav className="tabs">
      {tabs.map((t) => {
        const on = t.href === base ? path === base : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={on ? 'on' : ''}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
