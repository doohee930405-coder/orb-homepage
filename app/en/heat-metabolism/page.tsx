import type { Metadata } from 'next';
import TreatmentDetail from '../../components/TreatmentDetail';
import { SITE_URL, clinic, getTreatment } from '../../lib/clinic';

export const metadata: Metadata = {
  title: `Heat Metabolism | ${clinic.nameEn}`,
  description: 'Digital Infrared Thermal Imaging (DITI) and restorative herbal formulas to resolve thermal dysregulation and microcirculatory imbalances.',
  alternates: {
    canonical: `${SITE_URL}/en/treatments/heat-metabolism/`,
  },
  openGraph: {
    title: `Heat Metabolism | ${clinic.nameEn}`,
    description: 'Digital Infrared Thermal Imaging (DITI) and restorative herbal formulas to resolve thermal dysregulation and microcirculatory imbalances.',
    url: `${SITE_URL}/en/treatments/heat-metabolism/`,
    siteName: clinic.nameEn,
    locale: 'en_US',
    type: 'website',
    images: [`${SITE_URL}/images/clinic/heat-metabolism-diti.png`],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Heat Metabolism | ${clinic.nameEn}`,
    description: 'Digital Infrared Thermal Imaging (DITI) and restorative herbal formulas to resolve thermal dysregulation and microcirculatory imbalances.',
    images: [`${SITE_URL}/images/clinic/heat-metabolism-diti.png`],
  },
};

export default function EnglishHeatMetabolismAliasPage() {
  const treatment = getTreatment('heat-metabolism');
  if (!treatment) return null;
  return <TreatmentDetail treatment={treatment} locale="en" />;
}
