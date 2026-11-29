import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TreatmentDetail from '../../components/TreatmentDetail';
import { SITE_URL, getTreatment } from '../../lib/clinic';

const SLUG = 'pain-chuna';

export const metadata: Metadata = {
  title: '통증 · 추나 | 오브한의원 마곡점',
  description: '목·허리 디스크, 협착증, 일자목 등 급·만성 척추·관절 통증은 단순 근육 문제를 넘어 뇌혈류와 자율신경 전달 통로를 압박합니다. 두개골-경추-골반 정렬을 바로잡는 상부경추·뇌신경 추나요법, 유착된 조직을 박리하는 심부 근막 도침치료, 신경 과흥분과 부종을 가라앉히는 염증 제어 약침치료를 결합해 통증의 구조적·기능적 근본 원인을 해소합니다.',
  alternates: {
    canonical: `${SITE_URL}/treatments/${SLUG}`,
    languages: {
      ko: `${SITE_URL}/treatments/${SLUG}`,
      en: `${SITE_URL}/en/treatments/${SLUG}`,
    },
  },
  openGraph: {
    title: '통증 · 추나 | 오브한의원 마곡점',
    description: '목·허리 디스크, 협착증 한의사 1:1 수기 뇌신경 추나요법과 소염진통 약침치료.',
    url: `${SITE_URL}/treatments/${SLUG}`,
    siteName: '오브한의원 마곡점',
    locale: 'ko_KR',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/images/clinic/naver-consultation.webp`,
        width: 1200,
        height: 630,
        alt: '통증 · 추나',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '통증 · 추나 | 오브한의원 마곡점',
    description: '목·허리 디스크, 협착증 한의사 1:1 수기 뇌신경 추나요법과 소염진통 약침치료.',
    images: [`${SITE_URL}/images/clinic/naver-consultation.webp`],
  },
};

export default function PainChunaPage() {
  const treatment = getTreatment(SLUG);
  if (!treatment) notFound();
  return <TreatmentDetail treatment={treatment} locale="ko" />;
}
