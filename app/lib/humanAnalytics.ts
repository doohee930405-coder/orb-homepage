export interface HumanProof {
  verified: true;
  dwellMs: number;
  interactions: number;
  trigger: string;
  viewportW: number;
  viewportH: number;
}

const BOT_UA_PATTERN =
  /bot|crawler|spider|headless|googlebot|bingbot|yeti|gptbot|claudebot|anthropic|perplexity|bytespider|ccbot|petalbot|semrush|ahrefs|mj12bot|dotbot|facebookexternalhit|twitterbot|kakaotalk-scrap|slackbot|discordbot|whatsapp|telegrambot|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|statuscake|curl|wget|python-requests|httpclient|axios|node-fetch|puppeteer|playwright|selenium|phantom|scrapy|applebot|amazonbot|meta-externalagent|oai-searchbot|chatgpt-user/i;

export function isAdminOrOptOut(): boolean {
  try {
    return (
      localStorage.getItem('orb_admin_authenticated') === '135700' ||
      localStorage.getItem('orb_ignore_analytics') === 'true' ||
      document.cookie.includes('orb_admin_token') ||
      document.cookie.includes('orb_admin_authenticated=135700')
    );
  } catch {
    return false;
  }
}

export function isAutomatedClient(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true;

  const win = window as unknown as Record<string, unknown>;
  const ua = navigator.userAgent || '';

  if (
    navigator.webdriver ||
    Boolean(win._phantom) ||
    Boolean(win.__nightmare) ||
    Boolean(win.callPhantom) ||
    Boolean(win.domAutomation) ||
    Boolean(win.domAutomationController) ||
    Boolean(win.__playwright) ||
    Boolean(win.__pw_manual) ||
    ua.length < 15 ||
    BOT_UA_PATTERN.test(ua)
  ) {
    return true;
  }

  if (window.innerWidth <= 0 || window.innerHeight <= 0) {
    return true;
  }

  return false;
}

export function getOrCreateVisitorIds(): { visitorId: string; sessionId: string } {
  let visitorId = '';
  try {
    visitorId = localStorage.getItem('orb_vid') || '';
    if (!visitorId) {
      const cookieMatch = document.cookie.match(/(?:^|;\s*)orb_vid=([^;]+)/);
      if (cookieMatch) visitorId = decodeURIComponent(cookieMatch[1]);
    }
    if (!visitorId) {
      visitorId = `vid_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 10)}`;
      localStorage.setItem('orb_vid', visitorId);
      document.cookie = `orb_vid=${encodeURIComponent(visitorId)}; path=/; max-age=31536000; SameSite=Lax`;
    }
  } catch {
    if (!visitorId) {
      visitorId = `vid_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 10)}`;
    }
  }

  let sessionId = '';
  try {
    sessionId = sessionStorage.getItem('orb_visitor_session_id') || '';
    if (!sessionId) {
      sessionId = `sess_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 9)}`;
      sessionStorage.setItem('orb_visitor_session_id', sessionId);
    }
  } catch {
    sessionId = `sess_${Date.now()}`;
  }

  return { visitorId, sessionId };
}

export function sendAnalyticsPayload(payload: string): void {
  fetch('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: true,
  }).catch(() => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon('/api/analytics/track', blob);
      }
    } catch {}
  });
}

interface ScheduleHumanTrackOptions {
  minDwellMs?: number;
  onVerified: (proof: HumanProof) => void;
}

/**
 * Fires `onVerified` only after proving a real human visitor:
 * 1. Not an admin/opt-out user and not a detectable automated browser
 * 2. Page has been actively visible (`visibilityState === 'visible'`) for >= `minDwellMs`
 * 3. At least one genuine browser-trusted user interaction (`event.isTrusted === true`) occurred
 */
export function scheduleHumanVerifiedTrack({
  minDwellMs = 3000,
  onVerified,
}: ScheduleHumanTrackOptions): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  if (isAdminOrOptOut() || isAutomatedClient()) {
    return () => {};
  }

  let fired = false;
  let interactions = 0;
  let trigger = '';
  let accumulatedVisibleMs = 0;
  let visibleSince: number | null = document.visibilityState === 'visible' ? Date.now() : null;
  let dwellTimer: ReturnType<typeof setTimeout> | null = null;
  let lastPointerPos: { x: number; y: number } | null = null;
  let pointerDistance = 0;

  const getVisibleDwellMs = () => {
    if (visibleSince === null) return accumulatedVisibleMs;
    return accumulatedVisibleMs + Math.max(0, Date.now() - visibleSince);
  };

  const clearDwellTimer = () => {
    if (dwellTimer !== null) {
      clearTimeout(dwellTimer);
      dwellTimer = null;
    }
  };

  const cleanup = () => {
    clearDwellTimer();
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('scroll', handleDirectInteraction, true);
    window.removeEventListener('wheel', handleDirectInteraction, true);
    window.removeEventListener('touchstart', handleDirectInteraction, true);
    window.removeEventListener('touchmove', handleDirectInteraction, true);
    window.removeEventListener('pointerdown', handleDirectInteraction, true);
    window.removeEventListener('keydown', handleDirectInteraction, true);
    window.removeEventListener('pointermove', handlePointerMove, true);
  };

  const maybeFire = () => {
    if (fired) return;
    if (document.visibilityState !== 'visible') return;
    if (interactions < 1) return;

    const currentDwell = getVisibleDwellMs();
    if (currentDwell < minDwellMs) return;

    if (isAdminOrOptOut() || isAutomatedClient()) {
      fired = true;
      cleanup();
      return;
    }

    fired = true;
    cleanup();
    onVerified({
      verified: true,
      dwellMs: Math.round(currentDwell),
      interactions,
      trigger: trigger || 'interaction',
      viewportW: window.innerWidth,
      viewportH: window.innerHeight,
    });
  };

  const armDwellTimer = () => {
    clearDwellTimer();
    if (fired || document.visibilityState !== 'visible') return;
    const remaining = Math.max(0, minDwellMs - getVisibleDwellMs());
    dwellTimer = setTimeout(() => {
      dwellTimer = null;
      maybeFire();
    }, remaining + 30);
  };

  const recordInteraction = (type: string) => {
    if (fired || document.visibilityState !== 'visible') return;
    interactions += 1;
    if (!trigger) trigger = type;
    maybeFire();
  };

  const handleDirectInteraction = (event: Event) => {
    if (!event.isTrusted) return;
    recordInteraction(event.type);
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (!event.isTrusted) return;
    const x = event.clientX;
    const y = event.clientY;
    if (lastPointerPos) {
      pointerDistance += Math.hypot(x - lastPointerPos.x, y - lastPointerPos.y);
      if (pointerDistance >= 24) {
        recordInteraction('pointermove');
      }
    }
    lastPointerPos = { x, y };
  };

  const handleVisibilityChange = () => {
    if (fired) return;
    if (document.visibilityState === 'visible') {
      if (visibleSince === null) {
        visibleSince = Date.now();
      }
      armDwellTimer();
      maybeFire();
    } else {
      if (visibleSince !== null) {
        accumulatedVisibleMs += Math.max(0, Date.now() - visibleSince);
        visibleSince = null;
      }
      clearDwellTimer();
    }
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('scroll', handleDirectInteraction, { passive: true, capture: true });
  window.addEventListener('wheel', handleDirectInteraction, { passive: true, capture: true });
  window.addEventListener('touchstart', handleDirectInteraction, { passive: true, capture: true });
  window.addEventListener('touchmove', handleDirectInteraction, { passive: true, capture: true });
  window.addEventListener('pointerdown', handleDirectInteraction, { passive: true, capture: true });
  window.addEventListener('keydown', handleDirectInteraction, { passive: true, capture: true });
  window.addEventListener('pointermove', handlePointerMove, { passive: true, capture: true });

  armDwellTimer();

  return cleanup;
}
