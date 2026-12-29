import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getAllSlugs, getPost } from '@/lib/blog';
import { Section } from '@/components/section';
import BoulderClimateDashboard from '../_components/boulder-climate-dashboard-client';

const SITE_URL = 'https://www.lighthousehlth.com';

const markdownComponents = {
  h1: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h1
      className="mt-10 mb-4 font-display text-h3 font-medium text-forest"
      {...props}
    />
  ),
  h2: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2
      className="mt-10 mb-3 font-display text-h4 font-medium text-forest"
      {...props}
    />
  ),
  h3: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3
      className="mt-8 mb-2 font-display text-h5 font-medium text-forest"
      {...props}
    />
  ),
  p: (props: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p className="mb-5 text-body leading-relaxed text-slate" {...props} />
  ),
  ul: (props: React.HTMLAttributes<HTMLUListElement>) => (
    <ul
      className="mb-5 ml-6 list-disc space-y-2 text-body text-slate"
      {...props}
    />
  ),
  ol: (props: React.HTMLAttributes<HTMLOListElement>) => (
    <ol
      className="mb-5 ml-6 list-decimal space-y-2 text-body text-slate"
      {...props}
    />
  ),
  li: (props: React.HTMLAttributes<HTMLLIElement>) => (
    <li className="leading-relaxed" {...props} />
  ),
  blockquote: (props: React.HTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className="my-6 border-l-4 border-aspen pl-5 italic text-stone"
      {...props}
    />
  ),
  a: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a
      className="text-forest underline decoration-aspen decoration-2 underline-offset-4 hover:decoration-forest"
      {...props}
    />
  ),
  hr: () => <hr className="my-10 border-0 border-t border-line" />,
  strong: (props: React.HTMLAttributes<HTMLElement>) => (
    <strong className="font-semibold text-forest" {...props} />
  ),
  em: (props: React.HTMLAttributes<HTMLElement>) => (
    <em className="italic" {...props} />
  ),
};

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};

  const description = post.description ?? post.excerpt;
  const url = post.canonical ?? `${SITE_URL}/blog/${post.slug}`;

  const openGraph: Metadata['openGraph'] = {
    title: post.title,
    description,
    url,
    siteName: 'Lighthouse HLTH',
    type: 'article',
    publishedTime: post.date,
    authors: post.author ? [post.author] : undefined,
  };
  if (post.ogImage) {
    openGraph.images = [
      { url: post.ogImage, width: 1200, height: 630, alt: post.title },
    ];
  }

  const twitter: Metadata['twitter'] = {
    card: 'summary_large_image',
    title: post.title,
    description,
  };
  if (post.ogImage) {
    twitter.images = [post.ogImage];
  }

  return {
    title: post.title,
    description,
    keywords: post.keywords,
    authors: post.author ? [{ name: post.author }] : undefined,
    alternates: { canonical: url },
    openGraph,
    twitter,
  };
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  return (
    <Section className="bg-canvas">
      <article className="mx-auto max-w-3xl">
        <div className="mb-8 border-b border-line pb-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-stone">
            {post.tags?.[0] ?? 'Editorial'} · {post.date}
            {post.readTime ? ` · ${post.readTime}` : ''}
          </div>
          <h1 className="mt-3 font-display text-h2 font-medium text-forest">
            {post.title}
          </h1>
          <p className="mt-4 text-body-lg text-stone">{post.excerpt}</p>
          {post.author && (
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-stone">
              By {post.author}
            </p>
          )}
        </div>

        {post.dashboard === 'boulder-climate' && (
          <div className="-mx-6 mb-12 md:mx-0">
            <BoulderClimateDashboard />
          </div>
        )}

        <div className="prose prose-lg max-w-none">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={markdownComponents}
          >
            {post.content}
          </ReactMarkdown>
        </div>
      </article>
    </Section>
  );
}
