import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TreatmentDetail from '../../../components/TreatmentDetail';
import { SITE_URL, clinic, getTreatment } from '../../../lib/clinic';

const SLUG = 'diet';

export const metadata: Metadata = {
  title: `Weight & Metabolism | ${clinic.nameEn}`,
  description: 'Dual contouring and metabolic reset with Quantum-Fit microwave lifting and Acurex Line pharmacopuncture.',
  alternates: {
    canonical: `${SITE_URL}/en/treatments/${SLUG}`,
    languages: {
      ko: `${SITE_URL}/treatments/${SLUG}`,
      en: `${SITE_URL}/en/treatments/${SLUG}`,
    },
  },
  openGraph: {
    title: `Weight & Metabolism | ${clinic.nameEn}`,
    description: 'Dual contouring and metabolic reset with Quantum-Fit microwave lifting and Acurex Line pharmacopuncture.',
    url: `${SITE_URL}/en/treatments/${SLUG}`,
    siteName: clinic.nameEn,
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/images/clinic/diet-acurex-line.png`,
        width: 1200,
        height: 630,
        alt: 'Weight & Metabolism',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Weight & Metabolism | ${clinic.nameEn}`,
    description: 'Dual contouring and metabolic reset with Quantum-Fit microwave lifting and Acurex Line pharmacopuncture.',
    images: [`${SITE_URL}/images/clinic/diet-acurex-line.png`],
  },
};

export default function EnglishDietPage() {
  const treatment = getTreatment(SLUG);
  if (!treatment) notFound();
  return <TreatmentDetail treatment={treatment} locale="en" />;
}
