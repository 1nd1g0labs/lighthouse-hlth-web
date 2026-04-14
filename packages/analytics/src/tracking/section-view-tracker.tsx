'use client';

import { useEffect, useRef } from 'react';
import { useAnalytics } from '../hooks';

interface SectionViewTrackerProps {
  sectionId: string;
  eventName: string;
  properties?: Record<string, unknown>;
  threshold?: number;
}

export function SectionViewTracker({
  sectionId,
  eventName,
  properties,
  threshold = 0.5,
}: SectionViewTrackerProps) {
  const { track } = useAnalytics();
  const firedRef = useRef(false);

  useEffect(() => {
    const element = document.getElementById(sectionId);
    if (!element || firedRef.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !firedRef.current) {
          firedRef.current = true;
          track(eventName, { source_section: sectionId, ...properties });
          observer.disconnect();
        }
      },
      { threshold },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [sectionId, eventName, properties, threshold, track]);

  return null;
}
