import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TreatmentDetail from '../../../components/TreatmentDetail';
import { SITE_URL, clinic, getTreatment } from '../../../lib/clinic';

const SLUG = 'autonomic-qeeg';

export const metadata: Metadata = {
  title: `Autonomic System · QEEG | ${clinic.nameEn}`,
  description: 'Multichannel wet quantitative EEG (qEEG) and HRV testing for dysautonomia, brain fog, and chronic fatigue.',
  alternates: {
    canonical: `${SITE_URL}/en/treatments/${SLUG}`,
    languages: {
      ko: `${SITE_URL}/treatments/${SLUG}`,
      en: `${SITE_URL}/en/treatments/${SLUG}`,
    },
  },
  openGraph: {
    title: `Autonomic System · QEEG | ${clinic.nameEn}`,
    description: 'Multichannel wet quantitative EEG (qEEG) and HRV testing for dysautonomia, brain fog, and chronic fatigue.',
    url: `${SITE_URL}/en/treatments/${SLUG}`,
    siteName: clinic.nameEn,
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/images/clinic/brain-3d-rotating-v2.gif`,
        width: 1200,
        height: 630,
        alt: 'Autonomic System · QEEG',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Autonomic System · QEEG | ${clinic.nameEn}`,
    description: 'Multichannel wet quantitative EEG (qEEG) and HRV testing for dysautonomia, brain fog, and chronic fatigue.',
    images: [`${SITE_URL}/images/clinic/brain-3d-rotating-v2.gif`],
  },
};

export default function EnglishAutonomicQeegPage() {
  const treatment = getTreatment(SLUG);
  if (!treatment) notFound();
  return <TreatmentDetail treatment={treatment} locale="en" />;
}
