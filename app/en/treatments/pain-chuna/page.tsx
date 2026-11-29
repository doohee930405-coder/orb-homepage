import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TreatmentDetail from '../../../components/TreatmentDetail';
import { SITE_URL, clinic, getTreatment } from '../../../lib/clinic';

const SLUG = 'pain-chuna';

export const metadata: Metadata = {
  title: `Pain · Chuna | ${clinic.nameEn}`,
  description: 'Upper cervical and neuro-structural Chuna therapy to relieve nerve entrapment, spinal misalignment, and restore biomechanical balance.',
  alternates: {
    canonical: `${SITE_URL}/en/treatments/${SLUG}`,
    languages: {
      ko: `${SITE_URL}/treatments/${SLUG}`,
      en: `${SITE_URL}/en/treatments/${SLUG}`,
    },
  },
  openGraph: {
    title: `Pain · Chuna | ${clinic.nameEn}`,
    description: 'Upper cervical and neuro-structural Chuna therapy by licensed Korean Medicine doctor.',
    url: `${SITE_URL}/en/treatments/${SLUG}`,
    siteName: clinic.nameEn,
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/images/clinic/naver-consultation.webp`,
        width: 1200,
        height: 630,
        alt: 'Pain · Chuna',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Pain · Chuna | ${clinic.nameEn}`,
    description: 'Upper cervical and neuro-structural Chuna therapy by licensed Korean Medicine doctor.',
    images: [`${SITE_URL}/images/clinic/naver-consultation.webp`],
  },
};

export default function EnglishPainChunaPage() {
  const treatment = getTreatment(SLUG);
  if (!treatment) notFound();
  return <TreatmentDetail treatment={treatment} locale="en" />;
}
