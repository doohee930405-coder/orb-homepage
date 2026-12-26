import type { Metadata } from 'next';
import FloatingCtaBar from './components/FloatingCtaBar';
import AdminShortcutListener from './components/AdminShortcutListener';
import SitePageViewTracker from './components/SitePageViewTracker';
import './globals.css';

const googleAnalyticsId =
  process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID?.trim() || 'G-GQX6CVFZ7X';
const hasGoogleAnalyticsId = Boolean(
  googleAnalyticsId && /^G-[A-Z0-9]+$/.test(googleAnalyticsId),
);

export const metadata: Metadata = {
  metadataBase: new URL('https://www.orbmed.co.kr'),
  title: {
    default: '오브한의원 마곡점 | 마곡역·마곡나루역 뇌파검사·자율신경·뇌기능 클리닉',
    template: '%s | 오브한의원 마곡점',
  },
  description:
    '마곡나루역 5번 출구 도보 1분·마곡역 도보 5분, 강서구 마곡동에 위치한 뇌파검사·자율신경·통증 특화 마곡역·마곡나루 한의원 오브한의원 마곡점입니다. 뇌 기능과 자율신경계 불균형을 정밀 분석하여 1:1 맞춤 치료를 제시합니다.',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: '/',
    languages: {
      ko: '/',
      en: '/en/',
      'x-default': '/',
    },
  },
  verification: {
    other: {
      'naver-site-verification': 'b19d9d8ee27b50ae5638467a973184ef2e7be5c0',
      'msvalidate.01': '6CF1DF202B7427F0C2F8CD31227BC282',
    },
  },
  openGraph: {
    title: '오브한의원 마곡점 | 마곡역·마곡나루역 뇌파검사·자율신경·뇌기능 클리닉',
    description:
      '습식 정량화 뇌파(QEEG)로 뇌와 자율신경의 연결고리를 정밀 진단하는 오브한의원 마곡점입니다.',
    url: '/',
    siteName: '오브한의원 마곡점',
    locale: 'ko_KR',
    type: 'website',
    images: [
      {
        url: '/images/clinic/naver-qeeg-wide.webp',
        width: 1200,
        height: 630,
        alt: '오브한의원 마곡점 습식 정량화 뇌파(QEEG) 및 자율신경 검사',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '오브한의원 마곡점 | 마곡역·마곡나루역 뇌파검사·자율신경·뇌기능 클리닉',
    description:
      '습식 정량화 뇌파(QEEG)로 뇌와 자율신경의 연결고리를 정밀 진단하는 오브한의원 마곡점입니다.',
    images: ['/images/clinic/naver-qeeg-wide.webp'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

const exactOfficialOrgAndPhysicianJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "MedicalClinic",
      "@id": "https://www.orbmed.co.kr/#clinic",
      "name": "오브한의원 마곡점",
      "legalName": "오브한의원",
      "alternateName": [
        "오브한의원",
        "오브한의원 마곡점",
        "ORB Korean Medicine Clinic"
      ],
      "identifier": {
        "@type": "PropertyValue",
        "name": "건강보험심사평가원 요양기관기호",
        "value": "12971804"
      },
      "url": "https://www.orbmed.co.kr",
      "telephone": "+82-2-6959-5982",
      "description": "서울 강서구 마곡동 마곡나루역 인근 한의원. 습식 정량화뇌파(QEEG), 자율신경계 검사, 적외선체열진단을 기반으로 자율신경실조증, 감각처리과민, 만성통증, 추나요법, 신경대사 다이어트를 진료합니다.",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "마곡중앙로 111, 마곡 롯데캐슬 르웨스트 104동 2층 238, 239호",
        "addressLocality": "강서구",
        "addressRegion": "서울특별시",
        "postalCode": "07797",
        "addressCountry": "KR"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": 37.563518,
        "longitude": 126.827202
      },
      "medicalSpecialty": [
        "Korean Medicine",
        "Autonomic Nervous System Disorders",
        "Musculoskeletal Pain",
        "Obesity and Metabolic Medicine"
      ],
      "availableService": [
        { "@type": "MedicalTest", "name": "습식 정량화뇌파검사 (QEEG-32FX)" },
        { "@type": "MedicalTest", "name": "자율신경계 맥파검사" },
        { "@type": "MedicalTest", "name": "적외선체열진단검사" },
        { "@type": "MedicalTherapy", "name": "추나요법 및 도침치료" },
        { "@type": "MedicalTherapy", "name": "자동차보험 한방진료" }
      ],
      "openingHoursSpecification": [
        { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "opens": "10:30", "closes": "14:00" },
        { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "opens": "15:00", "closes": "20:20" },
        { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Saturday"], "opens": "13:00", "closes": "18:00" },
        { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Sunday", "PublicHolidays"], "opens": "00:00", "closes": "00:00" }
      ],
      "sameAs": [
        "https://map.naver.com/p/entry/place/2005324011",
        "https://blog.naver.com/orbmed",
        "https://g.page/r/CTiAUeCrQkuREBM"
      ],
      "founder": {
        "@id": "https://www.orbmed.co.kr/#physician"
      }
    },
    {
      "@type": "Physician",
      "@id": "https://www.orbmed.co.kr/#physician",
      "name": "전두희",
      "jobTitle": "대표원장 · 한의사",
      "url": "https://www.orbmed.co.kr/doctor/",
      "alumniOf": {
        "@type": "CollegeOrUniversity",
        "name": "원광대학교"
      },
      "worksFor": {
        "@id": "https://www.orbmed.co.kr/#clinic"
      },
      "memberOf": [
        { "@type": "Organization", "name": "대한한의사협회" },
        { "@type": "Organization", "name": "척추신경추나의학회" },
        { "@type": "Organization", "name": "대한뇌파한의학회" },
        { "@type": "Organization", "name": "대한한방비만학회" }
      ]
    }
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(exactOfficialOrgAndPhysicianJsonLd, null, 2),
          }}
        />
        {/* Google tag (gtag.js) */}
        <script
          async
          src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
        />
        <script
          id="google-analytics"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${googleAnalyticsId}');
            `,
          }}
        />
        <meta
          name="naver-site-verification"
          content="b19d9d8ee27b50ae5638467a973184ef2e7be5c0"
        />
        <meta
          name="msvalidate.01"
          content="6CF1DF202B7427F0C2F8CD31227BC282"
        />
      </head>
      <body className="antialiased">
        <SitePageViewTracker />
        {children}
        <FloatingCtaBar />
        <AdminShortcutListener />
      </body>
    </html>
  );
}
