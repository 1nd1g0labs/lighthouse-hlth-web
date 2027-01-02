import { SOURCES } from '@/lib/insurance/sources';
import type { SourceKey } from '@/lib/insurance/sources';

const site = (address: string) => new URL(address).hostname.replace(/^www\./, '');

/** A source link in small type, placed at the end of the line it supports. */
export function Cite({ k }: { k: SourceKey }) {
  const href = SOURCES[k];
  return (
    <span className="whitespace-nowrap text-body-sm text-stone">
      (Source:{' '}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="underline decoration-line underline-offset-2 hover:text-forest hover:decoration-forest"
      >
        {site(href)}
      </a>
      )
    </span>
  );
}
