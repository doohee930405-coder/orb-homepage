import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import MedicalJsonLd from '../components/MedicalJsonLd';
import {
  CLINIC_ID,
  DOCTOR_PROFILE_URL,
  PHYSICIAN_ID,
  SITE_URL,
  clinic,
  doctorProfile,
} from '../lib/clinic';

const pageTitle = '전두희 대표원장 프로필 | 오브한의원 마곡점 한의사';
const pageDescription =
  '오브한의원 마곡점 대표원장 전두희 한의사의 학력·경력과 진료 철학, 소속 학회, 중점 진료를 소개합니다. 원광대학교 한의학과를 졸업하고 양구 공중보건의사 한의과 대표, 여의도 본라인한의원, 예영한방병원을 거쳐 현재 오브한의원 마곡점 대표원장으로 진료하고 있습니다.';

export const metadata: Metadata = {
  title: { absolute: pageTitle },
  description: pageDescription,
  alternates: {
    canonical: DOCTOR_PROFILE_URL,
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: DOCTOR_PROFILE_URL,
    siteName: '오브한의원 마곡점',
    locale: 'ko_KR',
    type: 'profile',
  },
};

const profileJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ProfilePage',
      '@id': `${DOCTOR_PROFILE_URL}#profilepage`,
      url: DOCTOR_PROFILE_URL,
      name: pageTitle,
      description: pageDescription,
      inLanguage: 'ko-KR',
      isPartOf: {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: '오브한의원 마곡점',
      },
      about: { '@id': PHYSICIAN_ID },
      mainEntity: { '@id': PHYSICIAN_ID },
    },
    {
      '@type': 'Physician',
      '@id': PHYSICIAN_ID,
      name: doctorProfile.name,
      jobTitle: doctorProfile.jobTitle,
      description:
        '오브한의원 마곡점 대표원장 전두희 한의사. 원광대학교 한의학과 졸업, 양구 공중보건의사 한의과 대표, 여의도 본라인한의원, 예영한방병원을 거쳐 현재 오브한의원 마곡점 대표원장으로 진료하고 있습니다.',
      url: DOCTOR_PROFILE_URL,
      alumniOf: {
        '@type': 'CollegeOrUniversity',
        name: '원광대학교',
      },
      worksFor: { '@id': CLINIC_ID },
      memberOf: doctorProfile.societies.map((name) => ({
        '@type': 'Organization',
        name,
      })),
      medicalSpecialty: [
        'Korean Medicine',
        'Autonomic Nervous System Disorders',
        'Musculoskeletal Pain',
        'Obesity and Metabolic Medicine',
      ],
    },
  ],
};

const focusAreas = [
  {
    href: '/qeeg/',
    title: '자율신경실조증 · 정량화 뇌파(QEEG)·HRV 검사',
    body: '수면, 피로, 집중력, 신체 증상을 문진하고 정량화 뇌파(QEEG)와 심박변이도(HRV) 검사 결과를 함께 살펴 진료 방향을 설명합니다.',
  },
  {
    href: '/pain/',
    title: '통증 · 추나',
    body: '목·허리 통증과 자세·움직임의 문제를 진찰하고 추나와 침 치료의 필요 여부와 과정을 안내합니다.',
  },
  {
    href: '/heat-metabolism/',
    title: '열대사장애',
    body: '상열하한, 수족냉증처럼 체온 분포와 순환의 불편을 호소하는 경우 증상 패턴을 확인해 진료합니다.',
  },
  {
    href: '/diet/',
    title: '다이어트',
    body: '체질과 생활 패턴, 자율신경과 대사 상태를 함께 확인해 체중 관리 계획을 상담합니다.',
  },
];

const principles = [
  {
    title: '증상의 배경과 패턴 확인',
    body: '불편이 시작된 배경과 반복되는 패턴, 수면과 생활 리듬을 함께 확인합니다.',
  },
  {
    title: '검사 결과와 증상을 함께 해석',
    body: '정량화 뇌파(QEEG)와 심박변이도(HRV) 같은 검사 수치를 단독으로 단정하지 않고, 문진과 진찰 소견과 함께 해석합니다.',
  },
  {
    title: '과정과 한계를 설명하는 진료',
    body: '치료 과정과 예상 경과, 주의가 필요한 부분을 설명하고, 다른 진료가 필요한 신호가 있으면 그 방향도 안내합니다.',
  },
];

export default function DoctorPage() {
  return (
    <main className="site-shell detail-page locale-ko doctor-profile-page">
      <MedicalJsonLd
        pageUrl={DOCTOR_PROFILE_URL}
        pageTitle={pageTitle}
        pageDescription={pageDescription}
        breadcrumbs={[
          { name: '홈', url: SITE_URL },
          { name: '원장 프로필', url: DOCTOR_PROFILE_URL },
        ]}
        locale="ko"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileJsonLd) }}
      />
      <SiteHeader locale="ko" compact />

      <section className="doctor-profile-hero">
        <div className="doctor-profile-container">
          <nav className="breadcrumbs" aria-label="현재 위치">
            <a href="/">홈</a>
            <span>/</span>
            <span>원장 프로필</span>
          </nav>
          <p className="eyebrow">DIRECTOR PROFILE</p>
          <h1>전두희 대표원장 · 한의사</h1>
          <p className="doctor-profile-lead">
            오브한의원 마곡점 대표원장 전두희입니다. 원광대학교 한의학과를 졸업하고
            양구 공중보건의사 한의과 대표, 여의도 본라인한의원, 예영한방병원을 거쳐
            현재 오브한의원 마곡점에서 자율신경실조증과 뇌파검사, 통증·추나,
            열대사장애, 다이어트를 중점으로 진료하고 있습니다.
          </p>
          <div className="doctor-profile-actions">
            <a href={clinic.naverBookingUrl} target="_blank" rel="noreferrer">
              네이버 예약
            </a>
            <Link href="/location/">오시는 길·진료시간</Link>
            <Link href="/columns/">의학 칼럼 보기</Link>
          </div>
        </div>
      </section>

      <section className="doctor-profile-section">
        <div className="doctor-profile-container doctor-profile-grid">
          <article className="doctor-profile-card">
            <h2>학력</h2>
            <ul>
              {doctorProfile.education.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>

          <article className="doctor-profile-card">
            <h2>경력</h2>
            <ul>
              {doctorProfile.career.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>

          <article className="doctor-profile-card">
            <h2>소속 학회</h2>
            <ul>
              {doctorProfile.societies.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      <section className="doctor-profile-section doctor-profile-section--muted">
        <div className="doctor-profile-container">
          <p className="eyebrow">OUR APPROACH</p>
          <h2>진료 철학</h2>
          <p className="doctor-profile-body">
            검사에서 이상이 없다는 말을 들었는데도 불편이 이어지는 경우, 증상을
            주관적 호소로만 두지 않고 수면과 생활 패턴, 신체 신호를 함께 확인하는
            것에서 진료를 시작합니다. 오브한의원 마곡점은 정량화 뇌파(QEEG)와
            심박변이도(HRV) 검사를 진료 판단의 참고 자료로 활용하고, 검사 결과와
            문진·진찰 소견을 함께 설명합니다.
          </p>
          <div className="doctor-profile-grid">
            {principles.map((principle) => (
              <article className="doctor-profile-card" key={principle.title}>
                <h3>{principle.title}</h3>
                <p>{principle.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="doctor-profile-section">
        <div className="doctor-profile-container">
          <p className="eyebrow">CLINICAL FOCUS</p>
          <h2>중점 진료</h2>
          <div className="doctor-profile-grid doctor-profile-grid--two">
            {focusAreas.map((area) => (
              <article className="doctor-profile-card" key={area.href}>
                <h3>
                  <Link href={area.href}>{area.title}</Link>
                </h3>
                <p>{area.body}</p>
                <Link className="doctor-profile-card-link" href={area.href}>
                  진료 안내 보기 →
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="doctor-profile-section doctor-profile-section--muted">
        <div className="doctor-profile-container">
          <p className="eyebrow">MEDICAL COLUMNS</p>
          <h2>의학 칼럼</h2>
          <p className="doctor-profile-body">
            자율신경실조증, 브레인포그, 수면과 피로, 통증 등 진료실에서 자주 받는
            질문을 칼럼으로 정리하고 있습니다. 칼럼은 전두희 대표원장이 집필하며,
            개인의 상태에 따라 적용이 달라질 수 있어 내원 상담을 대신하지는 않습니다.
          </p>
          <div className="doctor-profile-actions">
            <Link href="/columns/">전체 칼럼 아카이브</Link>
            <Link href="/self-check/">증상 자가진단</Link>
            <a href={clinic.phoneHref}>전화 문의 {clinic.phoneDisplay}</a>
          </div>
        </div>
      </section>

      <SiteFooter isEnglish={false} />
    </main>
  );
}
