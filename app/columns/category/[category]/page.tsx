import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ColumnListClient from '../../../components/ColumnListClient';
import SiteHeader from '../../../components/SiteHeader';
import SiteFooter from '../../../components/SiteFooter';
import { clinic, SITE_URL } from '../../../lib/clinic';
import { getAllCategories, getAllColumnSummaries } from '../../../lib/columns';
import {
  CATEGORY_DEFINITIONS,
  getAllCategorySlugs,
  getCategoryNameBySlug,
  getCategorySlug,
} from '../../../lib/columnCategories';

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

export function generateStaticParams() {
  return getAllCategorySlugs().map((slug) => ({ category: slug }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const categoryName = getCategoryNameBySlug(category);
  if (!categoryName) {
    return { title: '칼럼' };
  }

  const def = CATEGORY_DEFINITIONS[categoryName];
  const slug = getCategorySlug(categoryName);
  const canonicalUrl = `${SITE_URL}/columns/category/${slug}/`;
  const title = `${categoryName} 칼럼`;
  const description =
    def?.description ||
    `오브한의원 마곡점 대표원장이 직접 집필하는 ${categoryName} 전문 의료 칼럼 모음입니다.`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        ko: canonicalUrl,
      },
    },
    openGraph: {
      title: `${title} | 오브한의원 마곡점`,
      description,
      url: canonicalUrl,
      siteName: '오브한의원 마곡점',
      locale: 'ko_KR',
      type: 'website',
      images: [
        {
          url: `${SITE_URL}/images/clinic/hero-lobby-wide.webp`,
          width: 1200,
          height: 630,
          alt: `오브한의원 마곡점 ${categoryName} 칼럼`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | 오브한의원 마곡점`,
      description,
      images: [`${SITE_URL}/images/clinic/hero-lobby-wide.webp`],
    },
  };
}

export default async function ColumnCategoryPage({ params }: CategoryPageProps) {
  const { category } = await params;
  const categoryName = getCategoryNameBySlug(category);
  if (!categoryName) {
    notFound();
  }

  const allColumns = getAllColumnSummaries();
  const categoryColumns = allColumns.filter((col) => col.category === categoryName);
  const categories = getAllCategories();
  const def = CATEGORY_DEFINITIONS[categoryName];
  const slug = getCategorySlug(categoryName);
  const canonicalUrl = `${SITE_URL}/columns/category/${slug}/`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': canonicalUrl,
        url: canonicalUrl,
        name: `오브한의원 마곡점 ${categoryName} 칼럼`,
        description: def?.description || `${categoryName} 전문 의료 칼럼 아카이브`,
        publisher: {
          '@type': 'MedicalClinic',
          name: clinic.nameKo,
          url: SITE_URL,
          telephone: clinic.phoneDisplay,
          address: {
            '@type': 'PostalAddress',
            streetAddress: clinic.addressKo,
            addressLocality: '강서구',
            addressRegion: '서울',
            addressCountry: 'KR',
          },
        },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: categoryColumns.length,
          itemListElement: categoryColumns.map((col, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: `${SITE_URL}/columns/${col.slug}`,
            name: col.title,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: '홈',
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: '칼럼',
            item: `${SITE_URL}/columns/`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: categoryName,
            item: canonicalUrl,
          },
        ],
      },
    ],
  };

  return (
    <main className="site-shell column-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader locale="ko" compact />

      {/* Hero Header */}
      <section className="column-hero-banner">
        <div className="column-hero-inner">
          <nav className="breadcrumbs" aria-label="현재 위치">
            <a href="/">홈</a>
            <span>/</span>
            <a href="/columns/">칼럼</a>
            <span>/</span>
            <span>{categoryName}</span>
          </nav>
          <h1>{categoryName} 칼럼</h1>
          <p className="column-hero-lede">
            {def?.subtitle || '오브한의원 마곡점 대표원장이 직접 임상 경험과 의학적 근거를 바탕으로 집필합니다.'}
          </p>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="column-content-section">
        <ColumnListClient
          initialColumns={categoryColumns}
          categories={categories}
          initialCategory={categoryName}
          totalCount={allColumns.length}
        />
      </section>

      {/* Reservation CTA Section */}
      <section className="contact-section" id="contact">
        <p className="contact-slogan">“다시 건강의 궤도(ORBit) 위로”</p>
        <p className="eyebrow">RESERVATION</p>
        <h2>진료 예약과 문의</h2>
        <p>네이버톡톡/ 카카오톡 으로 언제든 문의주세요</p>
        <a className="contact-phone" href={clinic.phoneHref}>
          {clinic.phoneDisplay}
        </a>
      </section>

      <SiteFooter />
    </main>
  );
}
