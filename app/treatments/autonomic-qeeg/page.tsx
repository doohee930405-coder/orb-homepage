import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TreatmentDetail from '../../components/TreatmentDetail';
import { SITE_URL, getTreatment } from '../../lib/clinic';

const SLUG = 'autonomic-qeeg';

export const metadata: Metadata = {
  title: {
    absolute: '마곡 자율신경실조증 치료·뇌파검사 클리닉 - 오브한의원 마곡점',
  },
  description:
    '오브한의원 마곡점의 습식 정량화 뇌파(QEEG) 및 자율신경 진단 시스템. 만성피로, 수면장애, 브레인포그, 가슴 두근거림 등 자율신경실조증의 근본 원인을 파악하고 맞춤 한약과 추나로 치료합니다.',
  alternates: {
    canonical: `${SITE_URL}/treatments/${SLUG}`,
    languages: {
      ko: `${SITE_URL}/treatments/${SLUG}`,
      en: `${SITE_URL}/en/treatments/${SLUG}`,
    },
  },
  openGraph: {
    title: '마곡 자율신경실조증 치료·뇌파검사 클리닉 - 오브한의원 마곡점',
    description:
      '오브한의원 마곡점의 습식 정량화 뇌파(QEEG) 및 자율신경 진단 시스템. 만성피로, 수면장애, 브레인포그, 가슴 두근거림 등 자율신경실조증의 근본 원인을 파악하고 맞춤 한약과 추나로 치료합니다.',
    url: `${SITE_URL}/treatments/${SLUG}`,
    siteName: '오브한의원 마곡점',
    locale: 'ko_KR',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/images/clinic/brain-3d-rotating-v2.gif`,
        width: 1200,
        height: 630,
        alt: '자율신경실조증 · QEEG 뇌파검사',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '마곡 자율신경실조증 치료·뇌파검사 클리닉 - 오브한의원 마곡점',
    description:
      '오브한의원 마곡점의 습식 정량화 뇌파(QEEG) 및 자율신경 진단 시스템. 만성피로, 수면장애, 브레인포그, 가슴 두근거림 등 자율신경실조증의 근본 원인을 파악하고 맞춤 한약과 추나로 치료합니다.',
    images: [`${SITE_URL}/images/clinic/brain-3d-rotating-v2.gif`],
  },
};

export default function AutonomicQeegPage() {
  const treatment = getTreatment(SLUG);
  if (!treatment) notFound();
  return <TreatmentDetail treatment={treatment} locale="ko" />;
}
