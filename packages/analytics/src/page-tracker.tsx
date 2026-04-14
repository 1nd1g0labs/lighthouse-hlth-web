'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAnalytics } from './hooks';
import { getUtmParams } from './utm';

export function PageTracker() {
  const pathname = usePathname();
  const { page } = useAnalytics();
  const lastPathRef = useRef<string>('');

  useEffect(() => {
    if (pathname === lastPathRef.current) return;
    lastPathRef.current = pathname;

    page(pathname, {
      title: document.title,
      ...getUtmParams(),
    });
  }, [pathname, page]);

  return null;
}
