export interface ParsedFaqItem {
  question: string;
  answer: string;
}

export const STANDARD_CLINIC_HOURS =
  '평일 10:30~20:20 (휴게시간 14:10~15:00) / 토요일 13:00~18:00 (점심시간 없이 진료) / 일요일·공휴일 휴진';

/**
 * Sanitizes exaggerated medical claims (Medical Law Article 56) outside markdown links/images
 * and normalizes clinic hours mentions to the standard schedule.
 */
export function sanitizeMedicalLawAndHours(text: string): string {
  if (!text) return '';

  const rules: [RegExp, string][] = [
    [/근본\s*치료/g, '원인 중심 치료'],
    [/완벽히\s*막을\s*수\s*있습니다/g, '효과적으로 억제하는 데 도움이 됩니다'],
    [/완벽히\s*제어합니다/g, '효과적으로 조율합니다'],
    [/완벽히\s*통제하므로/g, '안정적으로 낮추므로'],
    [/완벽한\s*약력학적/g, '조화로운 약력학적'],
    [/완벽하게\s*일치하는/g, '긴밀하게 동기화되는'],
    [/완벽(?:하|히|한|하게)?\s*(해결|치료|호전|회복|개선|교정)/g, '체계적인 $1'],
    [/결코\s*완치될\s*수\s*없습니다/g, '단순 대증 치료만으로는 충분한 호전을 기대하기 어렵습니다'],
    [/확실한\s*치료/g, '체계적인 치료'],
    [/강력하고\s*확실한/g, '체계적이고 일관된'],
    [/반드시\s+(낫|완치|해결|효과|성공|호전|회복|치료되)/g, '안정적인 $1에 도움'],
    [/100%\s*(?!완치를\s*보장하지)(완치|해결|치료|효과|성공|개선)/g, '체계적인 $1에 도움'],
    [/무조건\s*(낫|완치|해결|효과|성공|호전|빠지)/g, '개인별 상태에 맞춘 $1'],
  ];

  const parts = text.split(/(!?\[[^\]]*\]\([^)]*\))/g);
  const sanitized = parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part;
      let out = part;
      for (const [re, replacement] of rules) {
        out = out.replace(re, replacement);
      }
      return out;
    })
    .join('');

  return sanitized.replace(
    /^([ \t]*(?:\*{0,2})?진료\s*시간(?:\*{0,2})?\s*[:：]\s*)[^\n\r]*(?:평일|토요일|오전|오후|\d{1,2}:\d{2})[^\n\r]*$/gim,
    `$1${STANDARD_CLINIC_HOURS}`
  );
}

/**
 * Generates a category-matched markdown comparison table when no table exists in the article.
 */
export function getCategoryComparisonTable(category: string): string {
  switch (category) {
    case '통증':
      return [
        '## 증상 감별 및 통합 치료 비교',
        '',
        '| 구분 항목 | 일반 대증 물리치료·진통제 | 오브한의원 상향식 추나·신경근 재활 |',
        '| :--- | :--- | :--- |',
        '| 평가 기준 | 국소 통증 부위 및 영상 소견 중심 | 척추 정렬·근막 장력·자율신경 과민도 입체 평가 |',
        '| 접근 방식 | 일시적 통증 신호 차단 및 근육 이완 | 상부경추·흉곽 감압과 맞춤 한약·약침 병행 |',
        '| 기대 목표 | 단기 통증 경감 | 구조적 부담 완화 및 재발 예방을 위한 자생력 회복 |',
      ].join('\n');
    case '다이어트':
      return [
        '## 감량 방식별 대사·자율신경 비교',
        '',
        '| 구분 항목 | 단순 절식·식욕 억제 중심 감량 | 오브한의원 대사·자율신경 맞춤 감량 |',
        '| :--- | :--- | :--- |',
        '| 체중 변화 | 수분·근손실 동반 및 요요 위험 상승 | 제지방 보존 및 대사 기준점(Set-point) 안정화 |',
        '| 자율신경 반응 | 교감신경 항진·두근거림·수면 저하 유발 가능 | HRV·뇌파 기반 자극 최소화 및 부교감 균형 유지 |',
        '| 유지 관리 | 단약 후 반동 식욕 발생 우려 | 2~4주 간격 단계별 감량(Tapering) 조율 |',
      ].join('\n');
    case '열대사장애':
      return [
        '## 열대사 불균형 유형 감별 비교',
        '',
        '| 구분 항목 | 상열하한·교감 항진형 | 말초 순환 저하·냉증형 |',
        '| :--- | :--- | :--- |',
        '| 주요 증상 | 안면 상열감, 흉부 답답함, 수족냉증 동반 | 전신 냉감, 만성 피로, 소화 기능 저하 |',
        '| 핵심 평가 | HRV 교감 활성도 및 QEEG 고베타파 확인 | 말초 혈관운동 반응 및 체온 중립대 평가 |',
        '| 치료 방향 | 중추 과각성 진정 및 상체 열 압력 분산 | 말초 미세순환 개선 및 에너지 대사 보충 |',
      ].join('\n');
    default:
      return [
        '## 신경계 정밀 평가 및 통합 치료 비교',
        '',
        '| 구분 항목 | 일반 구조 검사 (MRI·혈액검사) | 오브한의원 기능 검사 (QEEG·HRV) |',
        '| :--- | :--- | :--- |',
        '| 주요 평가 영역 | 장기·혈관·뼈의 구조적 병변 유무 | 중추신경 과각성 및 말초 자율신경 조절력 |',
        '| 확인 지표 | 염증 수치, 디스크, 기질적 이상 여부 | 뇌파(고베타파·서파) 및 심박변이도(교감·부교감) |',
        '| 임상 활용 | 기질적 질환 배제 및 응급 감별 | 기능적 신경 불균형 진단 및 1:1 맞춤 처방 설계 |',
      ].join('\n');
  }
}

/**
 * Generates 3 concise patient-facing FAQ items (<= 2 sentences each) when no FAQ exists.
 */
export function getCategoryFallbackFaqs(category: string): ParsedFaqItem[] {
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
            '평일 10:30~20:20(휴게시간 14:10~15:00), 토요일 13:00~18:00(점심시간 없이 진료) 운영하며 일요일·공휴일은 휴진입니다. 네이버 예약, 네이버 톡톡, 카카오톡 또는 전화(02-6959-5982)로 편하게 문의하실 수 있습니다.',
        },
      ];
  }
}

/**
 * Extracts existing FAQ Q&As from markdown content if present.
 */
export function parseExistingFaqsFromMarkdown(markdown: string): ParsedFaqItem[] {
  const faqs: ParsedFaqItem[] = [];
  const seen = new Set<string>();
  const sections = markdown.split(/\n(?=##\s+)/);
  let inFaqSection = false;

  for (const section of sections) {
    const match = section.match(/^##\s+([^\n\r]+)/);
    if (!match) continue;
    const rawQ = match[1].replace(/[*_#]/g, '').trim();

    if (/자주\s*묻는\s*질문|\bFAQ\b/i.test(rawQ)) {
      inFaqSection = true;
      continue;
    }
    if (/학술|참고\s*문헌|의료법|오브한의원|안내|References/i.test(rawQ)) continue;

    const isFaqHeading = inFaqSection || /^Q\d*[\.\s:：]/i.test(rawQ);
    if (!isFaqHeading) continue;

    const body = section.replace(/^##\s+[^\n\r]+/, '').trim();
    const firstPara = body
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .find((p) => p && !p.startsWith('!') && !p.startsWith('>') && !p.startsWith('#') && !p.startsWith('---'));

    if (!firstPara) continue;
    const cleanA = firstPara
      .replace(/[*_#]/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .trim();
    const key = rawQ.replace(/[\s\?\!\.\,·]/g, '').toLowerCase();
    if (cleanA.length >= 15 && !seen.has(key)) {
      seen.add(key);
      faqs.push({
        question: rawQ,
        answer: cleanA.length > 300 ? `${cleanA.slice(0, 297)}...` : cleanA,
      });
    }
  }
  return faqs;
}

/**
 * Applies SEO/AEO/GEO post-processing to imported Naver blog markdown:
 * 1) Medical law & clinic hours normalization
 * 2) Auto-insert 1 comparison table if none exists
 * 3) Parse existing FAQs or append 3 fallback FAQs if none exist
 */
export function postProcessImportedColumn(
  markdown: string,
  category: string,
  existingFaqs: ParsedFaqItem[] = []
): { content: string; faqs: ParsedFaqItem[] } {
  let out = sanitizeMedicalLawAndHours(markdown);

  const insertBeforeFooter = (doc: string, block: string): string => {
    const markers = [
      /\n---\s*\n+###\s*📚\s*의학\s*학술\s*레퍼런스/,
      /\n본\s*게시물은\s*의료법\s*제\s*56조/,
      /\n---\s*\n+📌\s*\[정식\s*웹\s*아카이브\s*안내\]/,
    ];
    for (const m of markers) {
      const idx = doc.search(m);
      if (idx !== -1) {
        return `${doc.slice(0, idx).trimEnd()}\n\n${block}\n\n${doc.slice(idx).trimStart()}`;
      }
    }
    return `${doc.trimEnd()}\n\n${block}`;
  };

  // Insert 1 comparison table only if no markdown table exists
  if (!/\|[\s:-]*---[\s:-]*\|/.test(out)) {
    out = insertBeforeFooter(out, getCategoryComparisonTable(category));
  }

  // Parse existing FAQs or append 3 fallback FAQs if none exist
  let finalFaqs = existingFaqs.length > 0 ? existingFaqs : parseExistingFaqsFromMarkdown(out);
  const hasFaqHeading = /(?:^|\n)\s*#{1,4}\s*(?:[\d\.\s]*)?(?:자주\s*묻는\s*질문|\bFAQ\b|Q1\.)/i.test(out);

  if (finalFaqs.length === 0 && !hasFaqHeading) {
    finalFaqs = getCategoryFallbackFaqs(category);
    const faqBlock = [
      '## 자주 묻는 질문 (FAQ)',
      '',
      ...finalFaqs.flatMap((f) => [`## ${f.question}`, '', f.answer, '']),
    ]
      .join('\n')
      .trim();
    out = insertBeforeFooter(out, faqBlock);
  }

  return {
    content: out.replace(/\n{3,}/g, '\n\n').trim(),
    faqs: finalFaqs,
  };
}
