import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@1nd1g0labs/lighthouse-hlth-ui'],
  // The print version was one page at first. Its first address still leads to it.
  async redirects() {
    return [
      { source: '/colorado-health-insurance-one-page.pdf', destination: '/colorado-health-insurance-print.pdf', permanent: true },
    ];
  },
};

export default nextConfig;
