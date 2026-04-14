'use client';

import { useEffect, useRef } from 'react';
import { useAnalytics } from '../hooks';

interface ScrollDepthTrackerProps {
  thresholds?: number[];
  eventName: string;
}

export function ScrollDepthTracker({
  thresholds = [25, 50, 75, 100],
  eventName,
}: ScrollDepthTrackerProps) {
  const { track } = useAnalytics();
  const firedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    function handleScroll() {
      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollHeight <= 0) return;

      const percent = Math.round((window.scrollY / scrollHeight) * 100);

      for (const threshold of thresholds) {
        if (percent >= threshold && !firedRef.current.has(threshold)) {
          firedRef.current.add(threshold);
          track(eventName, { depth: threshold });
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [thresholds, eventName, track]);

  return null;
}
