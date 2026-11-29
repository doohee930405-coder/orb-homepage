import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TreatmentDetail from '../../components/TreatmentDetail';
import { SITE_URL, getTreatment } from '../../lib/clinic';

const SLUG = 'heat-metabolism';

export const metadata: Metadata = {
  title: '열대사장애 | 오브한의원 마곡점',
  description: '체온 조절 중추와 미세 순환의 불균형으로 발생하는 다양한 체열 이상 증상을 다룹니다. 가슴·안면의 열감과 등의 화끈거림, 사지 말단의 냉증을 적외선 체열검사(DITI)로 정밀 측정하여, 전신의 온열 균형을 맞추는 맞춤 한약과 순환 치료를 시행합니다.',
  alternates: {
    canonical: `${SITE_URL}/treatments/${SLUG}`,
    languages: {
      ko: `${SITE_URL}/treatments/${SLUG}`,
      en: `${SITE_URL}/en/treatments/${SLUG}`,
    },
  },
  openGraph: {
    title: '열대사장애 | 오브한의원 마곡점',
    description: '체온 조절 중추와 미세 순환의 불균형으로 발생하는 다양한 체열 이상 증상을 다룹니다. 적외선 체열검사(DITI)와 온열 균형 맞춤 한약.',
    url: `${SITE_URL}/treatments/${SLUG}`,
    siteName: '오브한의원 마곡점',
    locale: 'ko_KR',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/images/clinic/heat-metabolism-diti.png`,
        width: 1200,
        height: 630,
        alt: '열대사장애',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '열대사장애 | 오브한의원 마곡점',
    description: '체온 조절 중추와 미세 순환의 불균형으로 발생하는 다양한 체열 이상 증상을 다룹니다. 적외선 체열검사(DITI)와 온열 균형 맞춤 한약.',
    images: [`${SITE_URL}/images/clinic/heat-metabolism-diti.png`],
  },
};

export default function HeatMetabolismPage() {
  const treatment = getTreatment(SLUG);
  if (!treatment) notFound();
  return <TreatmentDetail treatment={treatment} locale="ko" />;
}
