import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TreatmentDetail from '../../../components/TreatmentDetail';
import { SITE_URL, clinic, getTreatment } from '../../../lib/clinic';

const SLUG = 'heat-metabolism';

export const metadata: Metadata = {
  title: `Heat Metabolism | ${clinic.nameEn}`,
  description: 'Digital Infrared Thermal Imaging (DITI) and restorative herbal formulas to resolve thermal dysregulation and microcirculatory imbalances.',
  alternates: {
    canonical: `${SITE_URL}/en/treatments/${SLUG}`,
    languages: {
      ko: `${SITE_URL}/treatments/${SLUG}`,
      en: `${SITE_URL}/en/treatments/${SLUG}`,
    },
  },
  openGraph: {
    title: `Heat Metabolism | ${clinic.nameEn}`,
    description: 'Digital Infrared Thermal Imaging (DITI) and restorative herbal formulas to resolve thermal dysregulation and microcirculatory imbalances.',
    url: `${SITE_URL}/en/treatments/${SLUG}`,
    siteName: clinic.nameEn,
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/images/clinic/heat-metabolism-diti.png`,
        width: 1200,
        height: 630,
        alt: 'Heat Metabolism',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Heat Metabolism | ${clinic.nameEn}`,
    description: 'Digital Infrared Thermal Imaging (DITI) and restorative herbal formulas to resolve thermal dysregulation and microcirculatory imbalances.',
    images: [`${SITE_URL}/images/clinic/heat-metabolism-diti.png`],
  },
};

export default function EnglishHeatMetabolismPage() {
  const treatment = getTreatment(SLUG);
  if (!treatment) notFound();
  return <TreatmentDetail treatment={treatment} locale="en" />;
}
