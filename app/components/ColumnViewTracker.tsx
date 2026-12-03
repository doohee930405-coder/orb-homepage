'use client';

import { useEffect, useRef } from 'react';
import {
  getOrCreateVisitorIds,
  scheduleHumanVerifiedTrack,
  sendAnalyticsPayload,
} from '../lib/humanAnalytics';

interface ColumnViewTrackerProps {
  slug: string;
}

export default function ColumnViewTracker({ slug }: ColumnViewTrackerProps) {
  const trackedSlugRef = useRef<string>('');

  useEffect(() => {
    if (!slug || trackedSlugRef.current === slug || typeof window === 'undefined') return;

    const cleanup = scheduleHumanVerifiedTrack({
      minDwellMs: 3500,
      onVerified: (humanProof) => {
        if (trackedSlugRef.current === slug) return;

        // Cooldown check for the same article (avoid double-counting rapid reload/re-render within 15s)
        try {
          const lastViewKey = `orb_last_view_${slug}`;
          const lastViewTime = parseInt(sessionStorage.getItem(lastViewKey) || '0', 10);
          const now = Date.now();
          if (now - lastViewTime < 15000) {
            trackedSlugRef.current = slug;
            return;
          }
          sessionStorage.setItem(lastViewKey, now.toString());
        } catch {}

        trackedSlugRef.current = slug;
        const { visitorId, sessionId } = getOrCreateVisitorIds();

        const payload = JSON.stringify({
          slug,
          path: `/columns/${slug}`,
          title: document.title || '오브한의원 의학 칼럼',
          referrer: document.referrer || '',
          visitorId,
          sessionId,
          type: 'column',
          humanProof,
        });

        sendAnalyticsPayload(payload);
      },
    });

    return cleanup;
  }, [slug]);

  return null;
}
