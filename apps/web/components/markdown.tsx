import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// The element styles every article on the site renders with.
export const markdownComponents = {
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

// For text that sits under a page's own h2: every heading moves down one level.
const nestedComponents = {
  ...markdownComponents,
  h1: markdownComponents.h2,
  h2: markdownComponents.h3,
  h3: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h4
      className="mt-6 mb-2 font-display text-h5 font-medium text-forest"
      {...props}
    />
  ),
};

export function Markdown({
  children,
  nested = false,
}: {
  children: string;
  nested?: boolean;
}) {
  return (
    <div className="prose prose-lg max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={nested ? nestedComponents : markdownComponents}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
