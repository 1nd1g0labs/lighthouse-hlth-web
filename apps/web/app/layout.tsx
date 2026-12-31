import type { Metadata } from 'next';
import { Fraunces, JetBrains_Mono } from 'next/font/google';
import { GeistSans } from 'geist/font/sans';
import { Nav } from '@/components/nav';
import { Footer } from '@/components/footer';
import { getOrganizationJsonLd } from '@/lib/metadata';
import './globals.css';

// Alpine Scientific type stack:
//   --font-display → Fraunces (h1–h3 only)
//   --font-body    → Geist (everything else)
//   --font-mono    → JetBrains Mono (metrics, eyebrows, citations)
//
// CSS var names match the design system tokens in packages/ui.

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
});

// Geist (npm `geist/font/sans`) exposes `--font-geist-sans`. We re-alias it to
// `--font-body` via inline style on <html> below so consumers reference the
// design-system var name. Note: `GeistSans.variable` is the className that
// declares `--font-geist-sans`; we add a CSS rule to mirror it as `--font-body`.

export const metadata: Metadata = {
  title: {
    default: 'Lighthouse HLTH | Healthcare Carbon Intelligence',
    template: '%s | Lighthouse HLTH',
  },
  description:
    '1,413 audit-ready healthcare emission factors from 11 EPA datasets. Built by the team behind 100+ hospital deployments in EU and Canada. CliniCarbon is live — full platform coming.',
  metadataBase: new URL('https://www.lighthousehlth.com'),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'Lighthouse HLTH',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = getOrganizationJsonLd();

  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${GeistSans.variable} ${jetbrainsMono.variable}`}
      // Re-alias the next/font CSS variables onto the design-system names.
      // The /audit page also references the next/font names directly
      // (--font-fraunces, --font-geist-sans, --font-jetbrains-mono); both
      // namespaces resolve so cross-cutting CSS keeps working during the
      // Alpine token migration.
      style={{
        ['--font-body' as string]: 'var(--font-geist-sans)',
        ['--font-fraunces' as string]: 'var(--font-display)',
        ['--font-jetbrains-mono' as string]: 'var(--font-mono)',
      }}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <Nav />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
