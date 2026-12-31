import type { Metadata } from 'next';
import { DecarbAudit } from './_components/decarb-audit';

export const metadata: Metadata = {
  title: 'Vital Signs — A Colorado Hospital Climate Audit',
  description:
    'A pragmatic, clinically-aware decarbonization audit for Colorado hospitals. Built for sustainability officers, facilities leaders, and executive sponsors — with a bias toward levers that actually move tons of CO₂e.',
  openGraph: {
    title: 'Vital Signs — A Colorado Hospital Climate Audit',
    description:
      'Score your facility across five dimensions and get a prioritized, Colorado-specific decarbonization roadmap.',
    type: 'website',
  },
  alternates: { canonical: 'https://www.lighthousehlth.com/audit' },
};

export default function AuditPage() {
  return <DecarbAudit />;
}
