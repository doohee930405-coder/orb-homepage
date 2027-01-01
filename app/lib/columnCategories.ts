export interface CategoryDefinition {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  keywords: string[];
}

export const CATEGORY_DEFINITIONS: Record<string, CategoryDefinition> = {
  '자율신경실조증': {
    slug: 'dysautonomia',
    title: '자율신경실조증 (Dysautonomia)',
    subtitle: '교감신경·부교감신경 불균형 및 신체화 증후군',
    description:
      '각종 검사상 이상이 없음에도 지속되는 두통, 어지럼, 가슴 두근거림, 만성 피로, 수면 장애 등 교감신경과 부교감신경의 불균형을 습식 정량화 뇌파(QEEG)와 심박변이도(HRV)로 객관화하여 신경계 과각성을 안정화합니다.',
    keywords: ['교감신경항진', '미주신경활성', 'HRV자율신경검사', 'QEEG정량뇌파', '신경계피로회복'],
  },
  '브레인포그': {
    slug: 'brain-fog',
    title: '브레인포그 (Brain Fog)',
    subtitle: '뇌 피질 신경 신호 지연 및 신경염증성 인지 저하',
    description:
      '머리에 안개가 낀 듯한 멍함, 집중력 저하, 기억력 감퇴를 단순 피로가 아닌 뇌 피질의 신경 신호 전달 지연 및 신경염증 관점에서 정밀 진단하고 회복합니다.',
    keywords: ['인지기능저하', '서파증가', '전두엽활성도', '만성피로증후군', '뇌신경회복'],
  },
  '초민감자(HSP)': {
    slug: 'hsp',
    title: '초민감자 / 감각처리민감성 (Highly Sensitive Person, SPS)',
    subtitle: '외부 자극을 걸러내는 뇌 필터 기능 저하 및 신경계 과흥분 완화',
    description:
      '빛, 소리, 주변 분위기, 스트레스 등 외부 자극에 뇌신경계가 과민하게 반응하는 감각처리민감성(SPS)을 뇌파 분석을 통해 안정화하는 오브한의원 마곡점 특화 진료입니다.',
    keywords: ['감각처리민감성', 'SPS', '알로스타틱부하', '경계억제', '신경과민완화'],
  },
  'ADHD': {
    slug: 'adhd',
    title: '성인 및 청소년 ADHD (Attention Deficit Disorder)',
    subtitle: '전두엽 세타/베타 비율 불균형 및 신경망 조절',
    description:
      '주의력 결핍, 잦은 충동성, 실행기능 저하의 배후에 있는 전두엽 세타파/베타파 비율(Theta/Beta Ratio) 불균형을 객관적으로 분석하여 맞춤 뇌신경 치료를 진행합니다.',
    keywords: ['세타베타비율', '전두엽기능', '실행기능개선', '주의집중력', '신경가소성'],
  },
  '열대사장애': {
    slug: 'heat-metabolism',
    title: '열대사장애 및 상열하한증 (Heat Metabolism & Thermal Dysregulation)',
    subtitle: '시상하부 체온조절 중추 교란 & 자율신경성 미세혈류 순환 부전',
    description:
      '머리와 얼굴로는 열이 치솟고(상열감, 안면홍조) 손발과 하체는 얼음장처럼 차가운(수족냉증, 하복냉증) 체열 불균형을 적외선 체열진단(DITI)으로 정밀 평가하고, 수승화강 맞춤 한약과 신경 순환 약침으로 전신 온열 균형을 복원합니다.',
    keywords: ['상열하한', '수족냉증', '안면홍조', 'DITI체열검사', '수승화강', '열대사장애'],
  },
  '다이어트': {
    slug: 'diet',
    title: '대사 자율신경 다이어트 & 퀀텀핏 (Metabolic Diet)',
    subtitle: '시상하부 식욕 중추 조절 & 온다 리프팅 기술 퀀텀핏 심부 열대사',
    description:
      '반복되는 요요와 정체기를 뇌 시상하부 식욕 중추와 대사 자율신경의 관점에서 접근하며, 온다(ONDA) 리프팅과 동일한 심부 열대사 기술인 퀀텀핏 고주파와 체질 맞춤 한약으로 치료합니다.',
    keywords: ['퀀텀핏', '온다리프팅기술', '심부열대사', '식욕중추조절', '체질맞춤한약'],
  },
  '위장관': {
    slug: 'gut',
    title: '기능성 위장관 질환 (Brain-Gut Axis & GI Disorders)',
    subtitle: '뇌-장 축(Brain-Gut Axis) 및 미주신경 기능 이상',
    description:
      '위내시경이나 복부 CT상 이상이 없음에도 지속되는 담적병, 과민대장증후군, 기능성 소화불량을 뇌-장 축(Brain-Gut Axis)과 미주신경 기능 평가를 통해 원인 중심 치료를 시행합니다.',
    keywords: ['뇌장축', '미주신경조절', '담적병', '과민대장증후군', '역류성식도염'],
  },
  '갑상선': {
    slug: 'thyroid',
    title: '갑상선 및 내분비 대사 질환 (Thyroid & Neuroendocrine)',
    subtitle: '시상하부-뇌하수체-갑상선(HPT) 축 및 자율신경 대사 회복',
    description:
      '갑상선 기능 항진/저하 및 만성 대사 저하, 추위/더위 민감증을 자율신경계 및 내분비 피질 축의 균형 회복을 통해 다각도로 다스립니다.',
    keywords: ['HPT축', '대사저하', '만성냉증', '자율신경내분비', '면역기능강화'],
  },
  '통증': {
    slug: 'pain',
    title: '근골격계 통증 및 척추·관절 질환 (Pain & Musculoskeletal)',
    subtitle: '상부경추·골반 교정 추나요법 & 심부 약침 치료',
    description:
      '만성 목·어깨 통증, 허리 디스크, 협착증, 일자목/거북목, 관절염 등 척추·골반의 구조적 부정렬과 신경 압박을 정밀 추나요법 및 특화 약침으로 교정 치료를 시행합니다.',
    keywords: ['추나요법', '목허리디스크', '척추관절', '체형교정', '마곡통증한의원'],
  },
  '정량화뇌파검사': {
    slug: 'qeeg',
    title: '습식 정량화 뇌파검사 (Quantitative EEG, QEEG)',
    subtitle: '국제 10-20 표준 전극 시스템 & 뇌 기능 3D 지형도 분석',
    description:
      '국제 10-20 표준 전극 시스템과 정밀 겔 센서를 통해 뇌 전 영역의 주파수 파워, 좌우 비대칭도, 신경망 연결성을 수치화하여 보이지 않는 신경 피로를 시각화하는 핵심 진단 장비입니다.',
    keywords: ['QEEG', '국제10-20시스템', '뇌파3D지형도', '습식센서', '정밀임피던스제어'],
  },
  '기타': {
    slug: 'etc',
    title: '기타 임상 및 신경-근골격 질환 (Other Clinical Cases)',
    subtitle: '뇌신경 추나요법 & 관절·근막 정렬 및 신경-근육 재활',
    description:
      '단순 근육통 및 이석증, 만성 척추·관절 질환, 디스크, 신경 압박성 방사통, 체형 불균형을 뇌신경 추나요법과 신경-근골격 정렬, 맞춤 약침 및 재활 치료를 통해 구조적·기능적 원인 중심 치료를 시행합니다.',
    keywords: ['뇌신경추나요법', '체형교정', '척추관절재활', '신경근골격치료', '임상치료'],
  },
};

export function getCategorySlug(categoryName: string): string {
  return CATEGORY_DEFINITIONS[categoryName]?.slug || encodeURIComponent(categoryName);
}

export function getCategoryNameBySlug(slug: string): string | null {
  const decoded = decodeURIComponent(slug).trim().toLowerCase();
  for (const [name, def] of Object.entries(CATEGORY_DEFINITIONS)) {
    if (def.slug === decoded || name.toLowerCase() === decoded) {
      return name;
    }
  }
  return null;
}

export function getAllCategorySlugs(): string[] {
  return Object.values(CATEGORY_DEFINITIONS).map((def) => def.slug);
}
