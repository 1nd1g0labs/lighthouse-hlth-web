import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const contentType = 'image/png';
export const size = { width: 1200, height: 630 };
export const alt = 'Lighthouse HLTH editorial';

const POSTS: Record<string, { title: string; subtitle: string }> = {
  'front-range-climate-whiplash': {
    title: 'Twenty Years of Whiplash',
    subtitle:
      'Front Range climate, 2005–2025. Wettest year on record handing the baton to driest year on record.',
  },
  'climate-and-health': {
    title: 'Climate and Health: Healthcare Systems',
    subtitle: 'How climate factors affect patient care and hospital efficiency.',
  },
  'cutting-emissions': {
    title: 'Cutting Emissions in Healthcare',
    subtitle: 'Methods to reduce emissions while enhancing care quality.',
  },
  'data-integration': {
    title: 'Data Integration for Sustainable Healthcare',
    subtitle: 'Integrating environmental data with operational systems.',
  },
};

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = POSTS[slug] ?? {
    title: 'Lighthouse HLTH',
    subtitle: 'Healthcare carbon accounting, built for operators.',
  };

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#EFE9DC',
          display: 'flex',
          flexDirection: 'column',
          padding: '64px',
          color: '#2A2E2A',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            paddingBottom: 16,
            borderBottom: '1px solid #D7CFBD',
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              background: '#1F3A2E',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 14,
            }}
          >
            <div style={{ width: 12, height: 12, background: '#D4A84A' }} />
          </div>
          <div
            style={{
              fontSize: 16,
              letterSpacing: 4,
              color: '#6B6F66',
              textTransform: 'uppercase',
            }}
          >
            Lighthouse HLTH
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            marginTop: 60,
          }}
        >
          <div
            style={{
              fontSize: 72,
              lineHeight: 1.05,
              color: '#1F3A2E',
              fontWeight: 700,
              letterSpacing: -1.5,
            }}
          >
            {meta.title}
          </div>
          <div
            style={{
              marginTop: 24,
              fontSize: 26,
              lineHeight: 1.4,
              color: '#6B6F66',
            }}
          >
            {meta.subtitle}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 'auto',
            paddingTop: 24,
            borderTop: '1px solid #2A2E2A',
            fontSize: 16,
            color: '#6B6F66',
            letterSpacing: 3,
            textTransform: 'uppercase',
          }}
        >
          <div>lighthousehlth.com</div>
          <div>Healthcare carbon · Field notes</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
