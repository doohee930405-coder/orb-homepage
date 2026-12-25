import type { Metadata } from 'next';
import TreatmentDetail from '../components/TreatmentDetail';
import { SITE_URL, getTreatment } from '../lib/clinic';

export const metadata: Metadata = {
  title: { absolute: '마곡 상열하한·수족냉증 한의원 | 열대사장애 진료 - 오브한의원 마곡점' },
  description: '체온 조절 중추와 미세 순환의 불균형으로 발생하는 다양한 체열 이상 증상을 다룹니다. 가슴·안면의 열감과 등의 화끈거림, 사지 말단의 냉증을 적외선 체열검사(DITI)로 정밀 측정하여, 전신의 온열 균형을 맞추는 맞춤 한약과 순환 치료를 시행합니다.',
  alternates: {
    canonical: `${SITE_URL}/heat-metabolism/`,
  },
  openGraph: {
    title: '마곡 상열하한·수족냉증 한의원 | 열대사장애 진료 - 오브한의원 마곡점',
    description: '체온 조절 중추와 미세 순환의 불균형. 적외선 체열검사(DITI)와 온열 균형 맞춤 한약.',
    url: `${SITE_URL}/heat-metabolism/`,
    siteName: '오브한의원 마곡점',
    locale: 'ko_KR',
    type: 'website',
    images: [`${SITE_URL}/images/clinic/heat-metabolism-diti.png`],
  },
  twitter: {
    card: 'summary_large_image',
    title: '마곡 상열하한·수족냉증 한의원 | 열대사장애 진료 - 오브한의원 마곡점',
    description: '체온 조절 중추와 미세 순환의 불균형. 적외선 체열검사(DITI)와 온열 균형 맞춤 한약.',
    images: [`${SITE_URL}/images/clinic/heat-metabolism-diti.png`],
  },
};

export default function HeatMetabolismAliasPage() {
  const treatment = getTreatment('heat-metabolism');
  if (!treatment) return null;
  return <TreatmentDetail treatment={treatment} locale="ko" />;
}
