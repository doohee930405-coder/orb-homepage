'use client';

import { useEffect, useRef } from 'react';
import {
  getOrCreateVisitorIds,
  scheduleHumanVerifiedTrack,
  sendAnalyticsPayload,
} from '../lib/humanAnalytics';

export default function SitePageViewTracker() {
  const activeCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const trackCurrentPage = () => {
      try {
        if (activeCleanupRef.current) {
          activeCleanupRef.current();
          activeCleanupRef.current = null;
        }

        const path = window.location.pathname || '/';

        // 1. Exclude admin dashboard and internal API endpoints
        if (path.startsWith('/admin') || path.startsWith('/api')) return;

        // 2. Exclude individual column article pages (tracked with full metadata by ColumnViewTracker)
        if (path.startsWith('/columns/') && path !== '/columns' && path !== '/columns/') {
          return;
        }

        // 3. Schedule human-verified tracking (requires visible dwell >= 3s + real interaction)
        activeCleanupRef.current = scheduleHumanVerifiedTrack({
          minDwellMs: 3000,
          onVerified: (humanProof) => {
            try {
              const currentPath = window.location.pathname || '/';
              if (currentPath !== path) return;

              // Cooldown: 15 seconds per path in sessionStorage to prevent rapid F5 / reload spam
              const cooldownKey = `orb_site_pv_${path}`;
              const lastTime = parseInt(sessionStorage.getItem(cooldownKey) || '0', 10);
              const now = Date.now();
              if (now - lastTime < 15000) {
                return;
              }
              sessionStorage.setItem(cooldownKey, now.toString());

              const { visitorId, sessionId } = getOrCreateVisitorIds();

              const payload = JSON.stringify({
                path,
                title: document.title || '오브한의원 마곡점',
                visitorId,
                sessionId,
                referrer: document.referrer || '',
                type: 'site',
                humanProof,
              });

              sendAnalyticsPayload(payload);
            } catch {
              // Silent fail to ensure visitor UX is never disrupted
            }
          },
        });
      } catch {
        // Silent fail to ensure visitor UX is never disrupted
      }
    };

    // Track on initial page mount
    trackCurrentPage();

    // Listen for client-side navigation (e.g. browser back/forward)
    window.addEventListener('popstate', trackCurrentPage);
    return () => {
      window.removeEventListener('popstate', trackCurrentPage);
      if (activeCleanupRef.current) {
        activeCleanupRef.current();
        activeCleanupRef.current = null;
      }
    };
  }, []);

  return null;
}
