'use client';

import type { AnchorHTMLAttributes, ReactNode } from 'react';

export type AnalyticsEvent =
  | 'booking_click'
  | 'phone_click'
  | 'map_click'
  | 'quick_dock_click'
  | 'mobile_quickbar_click'
  | 'self_check_start'
  | 'self_check_complete'
  | 'self_check_copy'
  | 'self_check_booking_click'
  | 'self_check_talk_click'
  | 'self_check_kakao_click'
  | 'column_cta_click';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackSiteEvent(
  eventName: AnalyticsEvent,
  params?: Record<string, string | number | boolean | undefined>
) {
  if (typeof window === 'undefined') return;
  window.gtag?.('event', eventName, params || {});
}

type TrackedLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  eventName: AnalyticsEvent;
  children: ReactNode;
  eventLabel?: string;
};

export default function TrackedLink({
  eventName,
  eventLabel,
  children,
  href,
  onClick,
  ...props
}: TrackedLinkProps) {
  return (
    <a
      {...props}
      href={href}
      onClick={(e) => {
        trackSiteEvent(eventName, {
          link_url: href,
          link_text: eventLabel,
        });
        onClick?.(e);
      }}
    >
      {children}
    </a>
  );
}
