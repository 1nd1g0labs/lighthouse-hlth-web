'use client';

import dynamic from 'next/dynamic';

const Dashboard = dynamic(() => import('./boulder-climate-dashboard'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: 600,
        background: 'var(--color-paper, #F7F3E8)',
        border: '1px solid var(--color-line, #D7CFBD)',
        margin: '32px 0',
      }}
    />
  ),
});

export default function BoulderClimateDashboardClient() {
  return <Dashboard />;
}
