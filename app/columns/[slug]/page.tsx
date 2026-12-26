import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import MarkdownView from '../../components/MarkdownView';
import SafeImage from '../../components/SafeImage';
import SiteHeader from '../../components/SiteHeader';
import SiteFooter from '../../components/SiteFooter';
import TrackedLink from '../../components/TrackedLink';
import ColumnViewTracker from '../../components/ColumnViewTracker';
import HspSelfChecklist from '../../components/HspSelfChecklist';
import SymptomSelfCheck from '../../components/SymptomSelfCheck';
import { clinic, DOCTOR_PROFILE_PATH, DOCTOR_PROFILE_URL, SITE_URL } from '../../lib/clinic';
import { getAllColumns, getColumnBySlug } from '../../lib/columns';

export function generateStaticParams() {
  const columns = getAllColumns();
  return columns.map((c) => ({ slug: c.slug }));
}


// Helper: Extract clean text for meta description and Schema.org description (approx. 150 chars, no emojis)
export function extractColumnCleanDescription(c: { summary?: string; content?: string }): string {
  let raw = '';
  // 1. If summary exists and is substantive, use it
  if (c.summary && c.summary.trim().length >= 20) {
    raw = c.summary.trim();
  }
  // 2. Otherwise look for top callout in the first 1500 chars of content
  if (!raw && c.content) {
    const topChunk = c.content.slice(0, 1500);
    const calloutMatch = topChunk.match(/^>\s*(?:💡\s*|\[!NOTE\]\s*|\*{0,2}(?:임상\s*핵심\s*요약|핵심\s*요약|Medical\s*Summary))([\s\S]*?)(?=\n\n|\n(?!>)|$)/m);
    if (calloutMatch && calloutMatch[0]) {
      raw = calloutMatch[0].replace(/^>\s?/gm, '').trim();
    }
  }
  // 3. Fallback to first body paragraph
  if (!raw && c.content) {
    const paras = c.content.split(/\n\s*\n/);
    for (const p of paras) {
      const cleanP = p.trim();
      if (cleanP && !cleanP.startsWith('#') && !cleanP.startsWith('!') && !cleanP.startsWith('---') && !cleanP.startsWith('>')) {
        raw = cleanP;
        break;
      }
    }
  }

  let clean = (raw || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}]/gu, '')
    .replace(/💡|📌|👉|🔗|■|▶|•/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/^[>\s#\-*:]+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();

  clean = clean.replace(/^(?:임상\s*핵심\s*요약(?:\s*\(Medical\s*Summary\))?|핵심\s*요약|Medical\s*Summary|요약)\s*[:：]?\s*/i, '').trim();

  if (clean.length > 150) {
    return clean.slice(0, 147) + '...';
  }
  return clean;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const resolvedParams = await Promise.resolve(params);
  const slug = resolvedParams?.slug || '';
  let decodedSlug = slug;
  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {}
  let doubleDecodedSlug = decodedSlug;
  try {
    doubleDecodedSlug = decodeURIComponent(decodedSlug);
  } catch {}
  const column =
    getColumnBySlug(slug) ||
    getColumnBySlug(decodedSlug) ||
    getColumnBySlug(doubleDecodedSlug);
  if (!column) return {};

  const pageUrl = `${SITE_URL}/columns/${encodeURIComponent(column.slug)}`;
  const imageUrl = column.thumbnail.startsWith('http')
    ? column.thumbnail
    : `${SITE_URL}${column.thumbnail}`;

  const authorName = column.author || '오브한의원 마곡점 대표원장 전두희';
  const cleanDescription = extractColumnCleanDescription(column);

  return {
    title: {
      absolute: `${column.title} | 오브한의원 마곡점 전두희 원장`,
    },
    description: cleanDescription,
    keywords: column.tags,
    authors: [{ name: authorName }],
    alternates: {
      canonical: pageUrl,
      languages: {
        ko: pageUrl,
      },
    },
    openGraph: {
      title: `${column.title} | 오브한의원 마곡점 전두희 원장`,
      description: cleanDescription,
      url: pageUrl,
      siteName: '오브한의원 마곡점',
      locale: 'ko_KR',
      type: 'article',
      publishedTime: column.date,
      modifiedTime: column.updatedAt || column.date,
      authors: [authorName],
      tags: column.tags,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: column.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${column.title} | 오브한의원 마곡점 전두희 원장`,
      description: cleanDescription,
      images: [imageUrl],
    },
    other: {
      'article:published_time': column.date,
      'article:modified_time': column.updatedAt || column.date,
      'article:author': authorName,
      'article:section': column.category,
      'article:tag': column.tags.join(', '),
      'datePublished': column.date,
      'dateModified': column.updatedAt || column.date,
      'author': authorName,
    },
  };
}

// Helper: Extract academic citations like [1], [2] from text
function extractCitations(content: string): string[] {
  const citations: string[] = [];
  const regex = /(?:^|\n)\s*(?:[-*]\s*)?\[(\d+)\]\s*([^\n\r]+)/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    const text = match[2].replace(/[*_#]/g, '').trim();
    if (text.length > 5) {
      citations.push(`[${match[1]}] ${text}`);
    }
  }
  return citations;
}

// Helper: Deduplicate FAQs by normalized question text
function deduplicateFaqs(faqs: { question: string; answer: string }[]): { question: string; answer: string }[] {
  const seen = new Set<string>();
  const out: { question: string; answer: string }[] = [];
  for (const f of faqs) {
    const key = f.question.replace(/[\s\?\!\.\,·]/g, '').toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(f);
  }
  return out;
}

// Helper: Extract actual FAQ Q&A from column.faqs or FAQ headings in content
function extractFaqs(
  content: string,
  existingFaqs?: { question: string; answer: string }[]
): { question: string; answer: string }[] {
  const isReferenceOrCitation = (q: string) =>
    q.startsWith('[학술 논문 출처]') ||
    q.startsWith('학술 논문 출처') ||
    q.startsWith('[학술논문 출처]') ||
    q.startsWith('[학술 논문]') ||
    q.startsWith('참고문헌') ||
    q.startsWith('참고 문헌') ||
    q.startsWith('[참고문헌]') ||
    q.includes('학술 논문 출처') ||
    q.includes('학술논문') ||
    q.includes('참고문헌') ||
    q.includes('References');

  if (existingFaqs && existingFaqs.length > 0) {
    return deduplicateFaqs(existingFaqs.filter((f) => !isReferenceOrCitation(f.question)));
  }

  const faqs: { question: string; answer: string }[] = [];
  const sections = content.split(/\n(?=##\s+)/);
  let inFaqSection = false;

  for (const section of sections) {
    const match = section.match(/^##\s+([^\n\r]+)/);
    if (!match) continue;

    const rawQuestion = match[1].replace(/[*_#]/g, '').trim();
    if (/자주\s*묻는\s*질문|\bFAQ\b/i.test(rawQuestion)) {
      inFaqSection = true;
      continue;
    }

    if (
      isReferenceOrCitation(rawQuestion) ||
      rawQuestion.includes('오브한의원') ||
      rawQuestion.includes('안내') ||
      rawQuestion.includes('의료법') ||
      rawQuestion.length < 5
    ) {
      continue;
    }

    const isQuestionHeading =
      inFaqSection ||
      /^Q\d*[\.\s:：]/i.test(rawQuestion) ||
      rawQuestion.endsWith('?') ||
      rawQuestion.endsWith('？');

    if (!isQuestionHeading) continue;

    // Get body after heading and locate the first substantive paragraph
    const bodyAfterHeading = section.replace(/^##\s+[^\n\r]+/, '').trim();
    const paragraphs = bodyAfterHeading.split(/\n\s*\n/);
    let answer = '';
    for (const p of paragraphs) {
      const cleanP = p.trim();
      if (
        cleanP &&
        !cleanP.startsWith('!') &&
        !cleanP.startsWith('>') &&
        !cleanP.startsWith('#') &&
        !cleanP.startsWith('---') &&
        !cleanP.startsWith('* [')
      ) {
        answer = cleanP
          .replace(/[*_#]/g, '')
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          .trim();
        break;
      }
    }

    if (rawQuestion && answer && answer.length >= 20) {
      faqs.push({
        question: rawQuestion,
        answer: answer.length > 300 ? answer.slice(0, 297) + '...' : answer,
      });
    }
  }

  return deduplicateFaqs(faqs);
}

// Helper: Category-matched clinic shortcut banner data
function getCategoryClinicBanner(category: string): {
  badge: string;
  title: string;
  desc: string;
  href: string;
  cta: string;
} {
  switch (category) {
    case '통증':
      return {
        badge: 'PAIN & CHUNA CLINIC',
        title: '통증·척추 추나 클리닉 바로가기',
        desc: '상부경추·흉곽 정렬과 신경근 재활을 결합해 만성 통증의 구조적 원인을 다각도로 평가하고 치료합니다.',
        href: '/pain/',
        cta: '통증·추나 클리닉 안내',
      };
    case '다이어트':
      return {
        badge: 'METABOLIC DIET CLINIC',
        title: '대사·체형 다이어트 클리닉 바로가기',
        desc: '자율신경과 대사 기준점(Set-point)을 함께 조율해 요요 부담을 줄이는 1:1 맞춤 감량을 설계합니다.',
        href: '/diet/',
        cta: '다이어트 클리닉 안내',
      };
    case '열대사장애':
      return {
        badge: 'THERMOREGULATION CLINIC',
        title: '열대사·수족냉증 클리닉 바로가기',
        desc: '시상하부 체온중립대와 말초 미세순환의 균형을 살려 상열하한과 냉증 증상 개선에 도움을 드립니다.',
        href: '/heat-metabolism/',
        cta: '열대사 클리닉 안내',
      };
    default:
      return {
        badge: 'AUTONOMIC & QEEG CLINIC',
        title: '자율신경·습식 정량뇌파(QEEG) 클리닉 바로가기',
        desc: '습식 정량화 뇌파(QEEG)와 HRV 검사로 과각성된 뇌와 자율신경 불균형을 객관적으로 평가해 맞춤 치료합니다.',
        href: '/qeeg/',
        cta: '자율신경·뇌파 클리닉 안내',
      };
  }
}

// Helper: Fallback 3-question patient FAQ when a column has no existing FAQ
function getFallbackCategoryFaqs(category: string): { question: string; answer: string }[] {
  switch (category) {
    case '통증':
      return [
        {
          question: 'Q1. 영상 검사에서 큰 이상이 없는데도 통증이 반복되는 이유는 무엇인가요?',
          answer:
            '뼈나 디스크의 구조적 손상 외에도 척추 정렬 불균형과 근막·자율신경 과긴장이 누적되면 통증 신호가 증폭될 수 있습니다. 정밀 진찰을 통해 구조적 긴장과 신경계 과민도를 함께 평가하는 것이 중요합니다.',
        },
        {
          question: 'Q2. 추나요법과 약침·한약 치료는 어떻게 병행되나요?',
          answer:
            '추나요법으로 경직된 관절과 흉곽·척추의 가동성을 부드럽게 회복한 뒤, 개인 상태에 맞춘 약침과 한약 처방으로 신경염증과 긴장도를 낮추는 데 도움을 줍니다. 건강보험 적용 항목과 비급여 항목은 내원 시 투명하게 안내해 드립니다.',
        },
        {
          question: 'Q3. 초진 시 어떤 검사와 상담이 진행되나요?',
          answer:
            '체형·관절 가동성 진찰과 함께 필요시 자율신경균형검사(HRV) 및 습식 정량화 뇌파(QEEG) 검사를 병행하여 통증의 원인을 다각도로 확인합니다. 검사 결과에 따라 내원 주기와 단계별 관리 계획을 수립합니다.',
        },
      ];
    case '다이어트':
      return [
        {
          question: 'Q1. 식사량을 줄여도 체중이 잘 빠지지 않고 쉽게 피로한 이유는 무엇인가요?',
          answer:
            '반복된 절식은 기초대사량 저하와 교감신경·코르티솔 불균형을 유발해 오히려 지방을 저장하려는 방어 반응을 키울 수 있습니다. 신경계와 대사 유연성을 함께 점검해야 건강한 감량에 도움이 됩니다.',
        },
        {
          question: 'Q2. 맞춤 다이어트 한약은 기존 한약과 어떤 점이 다른가요?',
          answer:
            '식욕 억제에만 치우치지 않고 개인의 대사율, 수면 상태, 자율신경 반응에 맞춰 배합을 설계하며 GMP 인증 의약품용 한약재만을 사용합니다. 감량 이후에도 체중 기준점(Set-point)이 안정되도록 단계별로 조율합니다.',
        },
        {
          question: 'Q3. 평소 두근거림이나 불면이 있어도 다이어트 한약을 복용할 수 있나요?',
          answer:
            '초진 시 자율신경균형검사(HRV)와 정량화 뇌파(QEEG) 등을 통해 교감신경 항진 여부를 먼저 확인한 뒤 자극이 과하지 않은 방향으로 처방합니다. 복용 중인 약물이 있다면 진료 시 함께 알려주시면 안전하게 조율합니다.',
        },
      ];
    case '열대사장애':
      return [
        {
          question: 'Q1. 손발은 차가운데 얼굴과 상체로만 열이 오르는 이유는 무엇인가요?',
          answer:
            '자율신경의 말초 혈관 수축·이완 조절이 무너지면 체내 열이 전신으로 순환하지 못하고 상체로 몰리는 상열하한 현상이 나타날 수 있습니다. 단순 혈액순환제보다 체온 조절 중추와 말초 순환을 함께 살피는 평가가 필요합니다.',
        },
        {
          question: 'Q2. 열대사 불균형은 어떤 검사로 확인할 수 있나요?',
          answer:
            '자율신경균형검사(HRV)로 교감·부교감 균형과 말초 혈류 조절력을 확인하고, 습식 정량화 뇌파(QEEG)로 중추신경의 과각성 여부를 교차 분석합니다. 객관적인 생체 신호를 바탕으로 개인별 열 분포 유형을 구분합니다.',
        },
        {
          question: 'Q3. 치료 기간과 생활 관리 병행은 어떻게 이루어지나요?',
          answer:
            '초기 4~8주 집중 조절 기간 동안 1:1 맞춤 한약과 상향식 추나·침구 치료를 병행하며, 회복 경과에 따라 2~4주 간격으로 처방을 재설계합니다. 체온 중립대를 지키는 수면·호흡 습관도 함께 안내해 드립니다.',
        },
      ];
    default:
      return [
        {
          question: 'Q1. 병원 정밀검사에서 정상이라는데 왜 증상이 계속되나요?',
          answer:
            'MRI나 혈액검사는 구조적·기질적 병변을 확인하는 데 강점이 있는 반면, 자율신경의 미세한 조절 장애나 뇌 신경망의 과각성 같은 기능적 이상은 포착하기 어렵습니다. 습식 정량화 뇌파(QEEG)와 HRV 검사를 통해 보이지 않는 신경계 기능 지표를 확인할 수 있습니다.',
        },
        {
          question: 'Q2. 정신과 약물(수면제·항불안제 등)을 복용 중이어도 치료를 병행할 수 있나요?',
          answer:
            '기존에 복용 중인 약물을 임의로 중단하지 않고도 한약 및 추나 치료를 안전하게 병행할 수 있습니다. 경과 호전이 확인되면 기존 처방의와 상의하여 단계적으로 조절할 수 있도록 협조합니다.',
        },
        {
          question: 'Q3. 오브한의원 마곡점 진료 예약과 진료시간은 어떻게 되나요?',
          answer:
            '평일 10:30~20:20(휴게시간 14:00~15:00), 토요일 13:00~18:00(점심시간 없이 진료) 운영하며 일요일·공휴일은 휴진입니다. 네이버 예약, 네이버 톡톡, 카카오톡 또는 전화(02-6959-5982)로 편하게 문의하실 수 있습니다.',
        },
      ];
  }
}

// Helper: Map clinical category to schema medical specialties
function getMedicalSpecialty(category: string): string[] {
  const base = ['KoreanMedicine', 'FunctionalMedicine', 'Neuroscience'];
  switch (category) {
    case '자율신경실조증':
      return [...base, 'AutonomicNervousSystem', 'Dysautonomia', 'NeurovegetativeDisorders'];
    case '브레인포그':
      return [...base, 'CognitiveDisorders', 'Neuroinflammation', 'BrainFog'];
    case '초민감자(HSP)':
      return [...base, 'SensoryProcessingSensitivity', 'Neuropsychiatry'];
    case 'ADHD':
      return [...base, 'AttentionDeficitDisorder', 'Neurodevelopmental'];
    case '열대사장애':
      return [...base, 'ThermoregulationDisorders', 'Microcirculation', 'AutonomicThermogenesis'];
    case '다이어트':
      return [...base, 'MetabolicSyndrome', 'ObesityMedicine', 'RadiofrequencyTherapy'];
    case '위장관':
      return [...base, 'Gastroenterology', 'BrainGutAxis', 'FunctionalGastrointestinalDisorders'];
    case '갑상선':
      return [...base, 'Endocrinology', 'ThyroidDisorders'];
    case '정량화뇌파검사':
      return [...base, 'QuantitativeEEG', 'ClinicalNeurophysiology', 'BrainMapping'];
    case '통증':
      return [...base, 'PainMedicine', 'Musculoskeletal', 'PhysicalTherapy', 'Orthopedics'];
    default:
      return base;
  }
}




// Helper: Smart recommendation algorithm for high-relevance internal linking & topic clustering
function getRecommendedColumns(current: any, all: any[], count: number = 3): any[] {
  const candidates = all.filter((c) => c.slug !== current.slug);
  if (candidates.length === 0) return [];

  // Extract keywords (length >= 2) from current title to match topical focus
  const currentTitleWords = (current.title || '')
    .replace(/[\[\]\(\)\·\-\,\?\!\:\;\"\'\/\~]/g, ' ')
    .split(/\s+/)
    .map((w: string) => w.trim())
    .filter((w: string) => w.length >= 2);

  const currentTags = new Set(
    (current.tags || []).map((t: string) => t.toLowerCase().trim())
  );

  const scored = candidates.map((cand) => {
    let score = 0;

    // 1. Same category match (+12 points)
    if (cand.category === current.category) {
      score += 12;
    }

    // 2. Shared tags (+4 points each)
    if (cand.tags && Array.isArray(cand.tags)) {
      for (const t of cand.tags) {
        if (currentTags.has(t.toLowerCase().trim())) {
          score += 4;
        }
      }
    }

    // 3. Shared title keywords (+3 points each match)
    for (const kw of currentTitleWords) {
      if (cand.title && cand.title.includes(kw)) {
        score += 3;
      }
    }

    // 4. Clinical affinity: 자율신경실조증, 브레인포그, 초민감자(HSP), 정량화뇌파검사 share high clinical synergy
    const neuroCluster = ['자율신경실조증', '브레인포그', '초민감자(HSP)', '정량화뇌파검사'];
    if (neuroCluster.includes(current.category) && neuroCluster.includes(cand.category)) {
      score += 5;
    }

    return { col: cand, score };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.col.date || '').localeCompare(a.col.date || '');
  });

  return scored.slice(0, count).map((s) => s.col);
}

function cleanDisplayText(text: string): string {
  if (!text) return '';
  return text
    .replace(/&middot;/g, '·')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&hellip;/g, '…')
    .replace(/&nbsp;/g, ' ');
}

export default async function ColumnDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await Promise.resolve(params);
  const slug = resolvedParams?.slug || '';
  let decodedSlug = slug;
  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {}
  let doubleDecodedSlug = decodedSlug;
  try {
    doubleDecodedSlug = decodeURIComponent(decodedSlug);
  } catch {}
  const column =
    getColumnBySlug(slug) ||
    getColumnBySlug(decodedSlug) ||
    getColumnBySlug(doubleDecodedSlug);

  if (!column) {
    notFound();
  }

  const allColumns = getAllColumns();

  // Related columns: Smart recommendation based on category, shared tags, and clinical keywords
  const relatedColumns = getRecommendedColumns(column, allColumns, 3);

  const pageUrl = `${SITE_URL}/columns/${encodeURIComponent(column.slug)}`;
  const imageUrl = column.thumbnail.startsWith('http')
    ? column.thumbnail
    : `${SITE_URL}${column.thumbnail}`;

  const citations = extractCitations(column.content);
  const extractedFaqs = extractFaqs(column.content, column.faqs);
  const hasExistingFaqInContent = /(?:^|\n)\s*#{1,4}\s*(?:[\d\.\s]*)?(?:자주\s*묻는\s*질문|\bFAQ\b|Q1\.)/i.test(column.content);
  const hasExistingFaq = extractedFaqs.length > 0 || hasExistingFaqInContent;
  const faqs = extractedFaqs.length > 0 ? extractedFaqs : getFallbackCategoryFaqs(column.category);
  const hasMedicalDisclaimerInContent = /의료법\s*제\s*56조|의학\s*학술\s*레퍼런스\s*및\s*의료법\s*고지/.test(column.content);
  const clinicBanner = getCategoryClinicBanner(column.category);
  const cleanDescription = extractColumnCleanDescription(column);
  const medicalSpecialties = getMedicalSpecialty(column.category);

  // Advanced Schema.org Graph for Google Medical SEO & AI Search Engines (AEO / GEO)
  const schemaGraph: any[] = [
    {
      '@type': ['MedicalWebPage', 'Article'],
      '@id': `${pageUrl}#article`,
      isPartOf: {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: '오브한의원 마곡점',
        url: SITE_URL,
      },
      headline: column.title,
      description: cleanDescription,
      inLanguage: 'ko-KR',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': pageUrl,
      },
      datePublished: column.date,
      dateModified: column.updatedAt || column.date,
      image: [imageUrl],
      keywords: column.tags.join(', '),
      articleSection: column.category,
      medicalSpecialty: medicalSpecialties,
      citation: citations.length > 0 ? citations : undefined,
      relatedLink: relatedColumns.map((c) => `${SITE_URL}/columns/${c.slug}`),
      author: {
        '@type': 'Physician',
        '@id': `${SITE_URL}/#physician`,
        name: '전두희',
        jobTitle: '한의사 / 대표원장',
        description: '오브한의원 마곡점 대표원장 전두희',
        url: DOCTOR_PROFILE_URL,
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: '원광대학교',
        },
        worksFor: {
          '@type': 'MedicalClinic',
          '@id': `${SITE_URL}/#clinic`,
          name: '오브한의원 마곡점',
          url: SITE_URL,
          telephone: '+82-2-6959-5982',
          address: {
            '@type': 'PostalAddress',
            streetAddress: '마곡중앙로 111, 롯데캐슬 르웨스트 104동 2층 238호·239호',
            addressLocality: '강서구',
            addressRegion: '서울특별시',
            postalCode: '07797',
            addressCountry: 'KR',
          },
        },
        memberOf: [
          { '@type': 'Organization', name: '대한한의사협회' },
          { '@type': 'Organization', name: '척추신경추나의학회' },
          { '@type': 'Organization', name: '대한뇌파한의학회' },
          { '@type': 'Organization', name: '대한통합암학회' },
          { '@type': 'Organization', name: '대한한방비만학회' },
          { '@type': 'Organization', name: '대한한의학회' },
          { '@type': 'Organization', name: '한의정보협동조합' },
        ],
      },
      publisher: {
        '@type': 'MedicalClinic',
        '@id': `${SITE_URL}/#clinic`,
        name: '오브한의원 마곡점',
        url: SITE_URL,
        telephone: '+82-2-6959-5982',
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/logo.png`,
        },
        address: {
          '@type': 'PostalAddress',
          streetAddress: '마곡중앙로 111, 롯데캐슬 르웨스트 104동 2층 238호·239호',
          addressLocality: '강서구',
          addressRegion: '서울특별시',
          postalCode: '07797',
          addressCountry: 'KR',
        },
      },
      about: column.tags.map((tag) => ({
        '@type': 'MedicalCondition',
        name: tag,
      })),
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['.article-title', '.geo-summary-box', '.article-authority-box'],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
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
          name: '칼럼 아카이브',
          item: `${SITE_URL}/columns/`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: column.category,
          item: `${SITE_URL}/columns/?category=${encodeURIComponent(column.category)}`,
        },
        {
          '@type': 'ListItem',
          position: 4,
          name: column.title,
          item: pageUrl,
        },
      ],
    },
  ];

  // Inject FAQPage Schema (guaranteed at most 1 FAQPage per page)
  const hasFaqSchema = schemaGraph.some((node) => node['@type'] === 'FAQPage');
  if (faqs.length > 0 && !hasFaqSchema) {
    schemaGraph.push({
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': schemaGraph,
  };

  const isQeegGuide = column.slug === 'qeeg-guide';
  const isHspColumn =
    column.category === '초민감자(HSP)' ||
    column.tags?.some((t) => /hsp|초민감|감각처리|고감각|예민/i.test(t)) ||
    /초민감|hsp|감각처리민감성/i.test(column.title);

  return (
    <main className="site-shell column-detail-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader locale="ko" compact />
      <ColumnViewTracker slug={column.slug} />

      {/* Article Header */}
      <article className="article-container" itemScope itemType="https://schema.org/Article">
        <meta itemProp="mainEntityOfPage" content={pageUrl} />
        <meta itemProp="dateModified" content={column.updatedAt || column.date} />
        {imageUrl && <meta itemProp="image" content={imageUrl} />}
        <header className="article-header">
          {/* 4-Step Semantic Breadcrumb Navigation */}
          <nav className="article-breadcrumb-nav" aria-label="브레드크럼 위치">
            <ol className="breadcrumb-ol">
              <li className="breadcrumb-li">
                <a href="/">홈</a>
                <span className="breadcrumb-sep" aria-hidden="true">›</span>
              </li>
              <li className="breadcrumb-li">
                <a href="/columns/">칼럼 아카이브</a>
                <span className="breadcrumb-sep" aria-hidden="true">›</span>
              </li>
              <li className="breadcrumb-li">
                <a href={`/columns/?category=${encodeURIComponent(column.category)}`}>
                  {column.category}
                </a>
                <span className="breadcrumb-sep" aria-hidden="true">›</span>
              </li>
              <li className="breadcrumb-li current" aria-current="page">
                <span>{column.title}</span>
              </li>
            </ol>
          </nav>

          <div className="article-header-meta">
            <span className="column-badge" itemProp="articleSection">{column.category}</span>
            <time dateTime={column.date} itemProp="datePublished">{column.date}</time>
            <span className="article-author" itemProp="author" itemScope itemType="https://schema.org/Person">
              <meta itemProp="jobTitle" content="대표원장" />
              <a href={DOCTOR_PROFILE_PATH} itemProp="url">
                <span itemProp="name">전두희 원장</span>
              </a>
            </span>
          </div>

          <h1 className="article-title" itemProp="headline">{column.title}</h1>
        </header>

        {/* AI & GEO / AEO Summary Box (Answer Engine Optimized) */}
        {column.summary && (
          <section className="geo-summary-box" aria-label="Summary">
            <div className="geo-summary-title">
              <strong>Summary</strong>
            </div>
            <p>{column.summary}</p>
          </section>
        )}

        {/* Category-Matched Clinic Shortcut Banner */}
        <aside className="column-clinic-banner" aria-label="관련 진료 클리닉 안내">
          <div className="column-clinic-banner-copy">
            <span className="column-clinic-banner-badge">{clinicBanner.badge}</span>
            <strong className="column-clinic-banner-title">{clinicBanner.title}</strong>
            <p className="column-clinic-banner-desc">{clinicBanner.desc}</p>
          </div>
          <a href={clinicBanner.href} className="column-clinic-banner-cta">
            <span>{clinicBanner.cta}</span>
            <span aria-hidden="true">→</span>
          </a>
        </aside>

        {/* Semantic Web & LLM Extraction: HSP Autonomic Dysregulation Self-Check */}
        {isHspColumn && <HspSelfChecklist headingLevel="h3" />}

        {/* Article Cover Image: Only displayed if the markdown body does not already contain inline images */}
        {column.thumbnail && !column.content.includes('![') && (
          <figure className="article-figure">
            <SafeImage
              src={column.thumbnail}
              alt={column.title}
            />
          </figure>
        )}

                {/* Article Body (Markdown with Table, Callouts & Action Links) */}
        <section className="article-content-wrapper">
          <MarkdownView content={column.content} summary={column.summary} />
        </section>

        {/* Interactive Symptom Self-Check & Reservation Funnel */}
        <section aria-label="증상별 자율신경·뇌파 자가체크" style={{ margin: '36px 0' }}>
          <SymptomSelfCheck variant="compact" sourceLabel={`column:${column.slug}`} />
        </section>

        {/* 함께 읽어보면 좋은 자율신경 칼럼 (Internal Link & Recommendation Component) */}
        {relatedColumns.length > 0 && (
          <nav
            className="recommended-columns-box"
            aria-labelledby="recommended-columns-heading"
          >
            <div className="recommended-columns-header">
              <div className="recommended-header-top">
                <span className="recommended-badge" aria-hidden="true">
                  <span className="recommended-dot" />
                  CLINICAL RECOMMENDATION
                </span>
                <span className="recommended-count">연관 칼럼 {relatedColumns.length}선</span>
              </div>
              <h3 id="recommended-columns-heading" className="recommended-title">
                함께 읽으면 좋은 {column.category} 칼럼 3선
              </h3>
              <p className="recommended-desc">
                오브한의원 마곡점 전두희 대표원장이 직접 집필한 연관 증상 및 질환별 심층 임상 칼럼입니다. 증상이 겹치거나 원인이 연결되는 의학 정보를 이어서 확인해 보세요.
              </p>
            </div>

            <ul className="recommended-articles-list">
              {relatedColumns.map((col, idx) => (
                <li key={col.slug} className="recommended-article-item">
                  <a
                    href={`/columns/${col.slug}`}
                    className="recommended-article-anchor"
                    title={`${cleanDisplayText(col.title)} - 칼럼 전문 읽기`}
                  >
                    <div className="recommended-item-lead">
                      <span className="recommended-index" aria-hidden="true">
                        0{idx + 1}
                      </span>
                      <div className="recommended-text-group">
                        <div className="recommended-tag-row">
                          <span className="recommended-cat-label">[{col.category}]</span>
                          {col.tags.slice(0, 2).map((t: string) => (
                            <span key={t} className="recommended-subtag">
                              #{t}
                            </span>
                          ))}
                        </div>
                        <strong className="recommended-item-title">
                          {cleanDisplayText(col.title)}
                        </strong>
                        {col.summary && (
                          <p className="recommended-item-summary">
                            {cleanDisplayText(col.summary)}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="recommended-item-cta" aria-hidden="true">
                      <span>칼럼 읽기</span>
                      <span className="recommended-arrow">→</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>

            {/* 검색엔진 크롤러 & AI 로봇을 위한 내부 순환 링크 (화면 UI 비노출, HTML/DOM 검색 로봇 수집 전용) */}
            <div className="sr-only" aria-label="오브한의원 마곡점 내부 순환 탐색 링크">
              <a href="/" title="오브한의원 마곡점 메인 홈페이지">오브한의원 마곡점 홈</a>
              <a href="/qeeg/" title="마곡 자율신경실조증 치료·뇌파검사 클리닉">자율신경·뇌파검사 클리닉</a>
              <a href={`/columns/?category=${encodeURIComponent(column.category)}`} title={`오브한의원 마곡점 ${column.category} 칼럼 전체 모아보기`}>
                ${column.category} 칼럼 아카이브
              </a>
              <a href="/columns/" title="오브한의원 마곡점 전체 의학 칼럼 아카이브">전체 칼럼 목록</a>
            </div>
          </nav>
        )}

        {/* Topic Cluster: Fixed QEEG Diagnostic Guide Internal Link Banner */}
        {!isQeegGuide && (
          <aside className="qeeg-internal-guide-banner" aria-label="핵심 진단 가이드">
            <div className="qeeg-guide-banner-inner">
              <div className="qeeg-guide-banner-badge">
                <span>DIAGNOSTIC PROTOCOL</span>
                <strong>핵심 진단 가이드</strong>
              </div>
              <div className="qeeg-guide-banner-text">
                <h4>각종 검사상 &lsquo;이상 없음&rsquo;에도 지속되는 고통, 원인을 규명합니다</h4>
                <p>
                  습식 정량화 뇌파(QEEG)와 정밀 자율신경 검사로 뇌 신경망 피로도와 불균형을 객관적 데이터로 분석하는 오브한의원 마곡점의 진단 프로토콜을 확인해 보세요.
                </p>
              </div>
              <a href="/columns/qeeg-guide" className="qeeg-guide-banner-link">
                <span>습식 정량화 뇌파(QEEG) 원리 보러가기</span>
                <span aria-hidden="true">→</span>
              </a>
            </div>
          </aside>
        )}

        {/* Article Tags */}
        {column.tags.length > 0 && (
          <footer className="article-tags-section">
            <span className="tags-label">관련 전문 태그:</span>
            <div className="tags-list">
              {column.tags.map((tag) => (
                <a key={tag} href={`/columns/?tag=${encodeURIComponent(tag)}`} className="tag-pill">
                  #{tag}
                </a>
              ))}
            </div>
          </footer>
        )}

        {/* E-E-A-T Medical Review Authority Box (Bottom Closure) */}
        <section className="article-authority-box bottom" aria-label="의학적 검증 및 진료 고지">
          <div className="authority-details">
            <div className="authority-text-block">
              <p className="authority-writer">
                <strong>의학적 집필 및 감수:</strong> 오브한의원 마곡점 대표원장{' '}
                <a href={DOCTOR_PROFILE_PATH}>
                  <strong>전두희</strong>
                </a>
              </p>
              <p className="authority-standard">
                <strong>진단 기준:</strong> 자율신경검사(HRV) 및 습식 정량화 뇌파(QEEG), 기능 의학
              </p>
              <p className="authority-note">
                오브한의원 마곡점은 과학적이고 정량화된 뇌파 및 자율신경 데이터에 근거하여 개인별 원인 치료를 진행합니다.
              </p>
            </div>
          </div>
        </section>

        {/* Conditional FAQ Section (only rendered when no FAQ exists in body/data) */}
        {!hasExistingFaq && faqs.length > 0 && (
          <section className="column-fallback-faq" aria-label="자주 묻는 질문">
            <h2 className="column-fallback-faq-title">자주 묻는 질문 (FAQ)</h2>
            <div className="column-fallback-faq-list">
              {faqs.map((faq) => (
                <div key={faq.question} className="column-fallback-faq-item">
                  <h3>{faq.question}</h3>
                  <p>{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Medical Disclaimer (conditional: avoid duplicate if already in article body) */}
        {!hasMedicalDisclaimerInContent && (
          <div className="medical-disclaimer-box">
            <strong>[의료법 안내 및 진료 고지]</strong>
            <p>
              본 칼럼은 국민건강 증진과 올바른 의료 정보 전달을 목적으로 의료법 제56조 제1항을 준수하여 작성되었습니다.
              개인의 체질과 건강 상태에 따라 진단 및 치료 효과는 상이할 수 있으며, 정확한 치료 계획은 내원 후 의료진의 정밀 진찰을 통해 결정됩니다.
            </p>
          </div>
        )}

        {/* Back Link */}
        <div className="article-back-bar">
          <a href="/columns/" className="button button-ghost">
            ← 전체 칼럼 목록으로 돌아가기
          </a>
        </div>
      </article>

      {/* Reservation CTA & Standard NAP Card Section */}
      <section className="contact-section" id="contact">
        <p className="contact-slogan">“다시 건강의 궤도(ORBit) 위로”</p>
        <p className="eyebrow">RESERVATION &amp; CLINIC INFO</p>
        <h2>진료 예약과 문의</h2>
        <p>네이버톡톡/ 카카오톡 으로 언제든 문의주세요</p>
        <a className="contact-phone" href={clinic.phoneHref}>
          {clinic.phoneDisplay}
        </a>
        <div className="clinic-nap-card" aria-label="오브한의원 마곡점 진료 안내">
          <div className="clinic-nap-row">
            <strong>상호</strong>
            <span>오브한의원 마곡점</span>
          </div>
          <div className="clinic-nap-row">
            <strong>주소</strong>
            <span>서울 강서구 마곡중앙로 111, 마곡 롯데캐슬 르웨스트 104동 2층 238·239호 (마곡나루역 5번 출구 도보 1분)</span>
          </div>
          <div className="clinic-nap-row">
            <strong>전화</strong>
            <span>02-6959-5982</span>
          </div>
          <div className="clinic-nap-row">
            <strong>진료시간</strong>
            <span>평일 10:30~20:20 (휴게시간 14:00~15:00) / 토요일 13:00~18:00 (점심시간 없이 진료) / 일요일·공휴일 휴진</span>
          </div>
        </div>
      </section>

      {/* Topic Cluster: Related Category Columns */}
      {relatedColumns.length > 0 && (
        <section className="related-columns-section">
          <div className="related-columns-inner">
            <div className="section-heading">
              <p className="eyebrow">TOPIC CLUSTER · {column.category}</p>
              <h2>{column.category} 관련 추천 임상 칼럼</h2>
            </div>
            <div className="column-grid">
              {relatedColumns.map((col) => (
                <article key={col.slug} className="column-card">
                  <a href={`/columns/${col.slug}`} className="column-card-link">
                    <div className="column-card-thumb">
                      <div className="column-card-fallback" aria-hidden="true">
                        <div className="fallback-orb-mark">
                          <span className="fallback-orb-icon">ORB</span>
                          <span className="fallback-orb-sub">CLINICAL COLUMN</span>
                        </div>
                      </div>
                      {col.thumbnail && (
                        <SafeImage
                          src={col.thumbnail}
                          alt={col.title}
                          loading="lazy"
                        />
                      )}
                      <span className="column-badge">{col.category}</span>
                    </div>
                    <div className="column-card-copy">
                      <div className="column-meta">
                        <time dateTime={col.date}>{col.date}</time>
                      </div>
                      <h3 className="column-card-title">{cleanDisplayText(col.title)}</h3>
                      <p className="column-card-summary">{cleanDisplayText(col.summary)}</p>
                      <div className="column-card-footer">
                        <div className="column-tags">
                          {col.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="tag-pill">#{tag}</span>
                          ))}
                        </div>
                        <span className="column-read-more" aria-hidden="true">
                          읽기 →
                        </span>
                      </div>
                    </div>
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <SiteFooter />
    </main>
  );
}
