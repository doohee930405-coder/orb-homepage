'use client';

import React, { useMemo, useState } from 'react';
import { clinic } from '../lib/clinic';
import TrackedLink, { trackSiteEvent } from './TrackedLink';

export type SymptomDomain = 'brainfog' | 'autonomic' | 'sleep' | 'hsp';

interface SymptomQuestion {
  id: string;
  domain: SymptomDomain;
  label: string;
  shortTag: string;
}

const DOMAIN_META: Record<
  SymptomDomain,
  {
    title: string;
    badge: string;
    patternName: string;
    summary: string;
    recommendation: string;
    columns: { title: string; slug: string }[];
  }
> = {
  brainfog: {
    title: '브레인포그·인지피로',
    badge: 'BRAIN FATIGUE',
    patternName: '뇌 신경망 과부하 · 브레인포그 의심 패턴',
    summary:
      'CT·MRI 등 구조적 검사에서는 이상이 없더라도 대뇌 피질의 미세 과열(고주파 베타파 항진)이나 뇌 혈류·신경염증 부담이 누적되면 머리가 멍하고 집중력이 급격히 떨어질 수 있습니다.',
    recommendation:
      '습식 정량화 뇌파(QEEG)로 전두엽·측두엽 활성도를 3D로 평가하고, 신경 피로 회복 한약 및 상부경추 추나요법의 다각적 병행을 권장합니다.',
    columns: [
      {
        title: '검사 정상인데 머릿속에 안개가 꼈어요: 브레인포그의 진짜 원인',
        slug: '검사-정상인데-머릿속에-안개가-꼈어요-브레인포그의-진짜-원인-179565',
      },
      {
        title: '습식 정량화 뇌파(QEEG) 정밀 진단 가이드',
        slug: 'qeeg-guide',
      },
    ],
  },
  autonomic: {
    title: '교감과항진·불안/두근거림',
    badge: 'AUTONOMIC IMBALANCE',
    patternName: '교감신경 과항진 · 자율신경 실조 의심 패턴',
    summary:
      '뚜렷한 심장·내과적 이상이 없는데도 가슴 두근거림, 숨 막힘, 소화 불량, 긴장감이 반복된다면 교감신경의 브레이크가 작동하지 않는 기능적 불균형 신호일 수 있습니다.',
    recommendation:
      '습식 QEEG 뇌파검사와 심박변이도(HRV) 자율신경 균형 검사를 교차 분석해 과각성 정도를 수치로 확인하는 정밀 평가를 권장합니다.',
    columns: [
      {
        title: '가슴 두근거림과 불안, 한약은 어떻게 뇌 신경을 안정시킬까',
        slug: '가슴-두근거림과-불안-한약은-어떻게-뇌-신경을-안정시킬까-자율신-948640',
      },
      {
        title: '습식 정량화 뇌파(QEEG) 정밀 진단 가이드',
        slug: 'qeeg-guide',
      },
    ],
  },
  sleep: {
    title: '수면장애·만성피로',
    badge: 'SLEEP & RECOVERY',
    patternName: '수면-각성 리듬 저하 · 회복 탄력성 감소 패턴',
    summary:
      '잠들기 어렵거나 새벽에 자주 깨고, 자고 일어나도 개운하지 않다면 야간에도 뇌의 각성 신호가 꺼지지 않아 부교감신경 회복이 충분히 이루어지지 않는 상태일 가능성이 높습니다.',
    recommendation:
      '야간 신경 과각성 패턴을 확인하는 QEEG·HRV 정밀 검사와 함께 개인 체질·증상에 맞춘 원인 중심 치료 계획을 세우는 것이 도움이 됩니다.',
    columns: [
      {
        title: '브레인포그·수면 회복 임상 가이드',
        slug: 'brainfog-recovery',
      },
      {
        title: '습식 정량화 뇌파(QEEG) 정밀 진단 가이드',
        slug: 'qeeg-guide',
      },
    ],
  },
  hsp: {
    title: '감각과민·HSP 기질',
    badge: 'SENSORY SENSITIVITY',
    patternName: 'HSP 감각처리민감성 · 알로스타틱 부하 패턴',
    summary:
      '소리·빛·냄새나 주변 분위기에 에너지가 빠르게 소진된다면 감각 필터링 역치가 낮아져 신경계 피로가 누적되었을 가능성이 있습니다.',
    recommendation:
      '감각 과부하로 인한 뇌신경 피로도를 QEEG로 객관적으로 점검하고, 예민한 신경 반응을 안정시키는 단계별 관리를 권장합니다.',
    columns: [
      {
        title: 'HSP(초민감자) 치료법, 예민한 기질도 병원 진료가 필요할까?',
        slug: 'hsp초민감자-치료법-예민한-기질도-병원-진료가-필요할까-hsp-429400',
      },
      {
        title: '습식 정량화 뇌파(QEEG) 정밀 진단 가이드',
        slug: 'qeeg-guide',
      },
    ],
  },
};

const QUESTIONS: SymptomQuestion[] = [
  {
    id: 'bf-1',
    domain: 'brainfog',
    label: '머리에 안개가 낀 듯 멍하고 집중력·기억력이 예전 같지 않다.',
    shortTag: '브레인포그/집중력 저하',
  },
  {
    id: 'bf-2',
    domain: 'brainfog',
    label: '오후가 되면 뇌가 방전된 것처럼 사고가 느려지고 말이나 글이 잘 안 떠오른다.',
    shortTag: '인지 피로/뇌 방전감',
  },
  {
    id: 'bf-3',
    domain: 'brainfog',
    label: '병원 CT·MRI·혈액검사에서는 이상이 없다고 하지만 어지럼이나 두중감이 계속된다.',
    shortTag: '검사 정상·어지럼/두중감',
  },
  {
    id: 'au-1',
    domain: 'autonomic',
    label: '특별한 이유 없이 가슴이 두근거리거나 숨이 얕고 답답한 느낌이 자주 든다.',
    shortTag: '가슴 두근거림/숨참',
  },
  {
    id: 'au-2',
    domain: 'autonomic',
    label: '긴장하거나 스트레스를 받으면 곧바로 소화불량, 체기, 복부 팽만감이 나타난다.',
    shortTag: '신경성 소화불량/체기',
  },
  {
    id: 'au-3',
    domain: 'autonomic',
    label: '사소한 일에도 교감신경이 곤두선 듯 긴장이 잘 풀리지 않고 뒷목·어깨가 굳는다.',
    shortTag: '만성 긴장/목·어깨 경직',
  },
  {
    id: 'sl-1',
    domain: 'sleep',
    label: '눕자마자 생각이 꼬리를 물어 잠들기 어렵거나 새벽에 자주 깬다.',
    shortTag: '입면 장애/새벽 각성',
  },
  {
    id: 'sl-2',
    domain: 'sleep',
    label: '충분히 잔 것 같은데도 아침에 개운하지 않고 온몸이 무겁다.',
    shortTag: '비회복성 수면/만성피로',
  },
  {
    id: 'hs-1',
    domain: 'hsp',
    label: '소리·빛·냄새 등 일상 자극에 쉽게 지치고 주변 사람들의 감정에 에너지가 크게 소모된다.',
    shortTag: '감각 과민/정서 소진',
  },
  {
    id: 'hs-2',
    domain: 'hsp',
    label: '기존 약물을 복용해도 약 기운이 떨어지면 증상이 다시 반복되는 느낌을 받는다.',
    shortTag: '반복 증상/유지 관리 필요',
  },
];

interface SymptomSelfCheckProps {
  variant?: 'full' | 'compact';
  sourceLabel?: string;
}

export default function SymptomSelfCheck({
  variant = 'full',
  sourceLabel = 'self_check_widget',
}: SymptomSelfCheckProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | SymptomDomain>('all');
  const [copied, setCopied] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  const filteredQuestions = useMemo(() => {
    if (activeFilter === 'all') return QUESTIONS;
    return QUESTIONS.filter((q) => q.domain === activeFilter);
  }, [activeFilter]);

  const toggleQuestion = (id: string) => {
    if (!hasStarted) {
      setHasStarted(true);
      trackSiteEvent('self_check_start', { source: sourceLabel });
    }
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      if (next.length === 3 && prev.length < 3) {
        trackSiteEvent('self_check_complete', {
          source: sourceLabel,
          selected_count: next.length,
        });
      }
      return next;
    });
  };

  const result = useMemo(() => {
    if (selectedIds.length === 0) return null;
    const counts: Record<SymptomDomain, number> = {
      brainfog: 0,
      autonomic: 0,
      sleep: 0,
      hsp: 0,
    };
    const tags: string[] = [];
    for (const q of QUESTIONS) {
      if (selectedIds.includes(q.id)) {
        counts[q.domain] += 1;
        tags.push(q.shortTag);
      }
    }
    const sorted = (Object.keys(counts) as SymptomDomain[]).sort(
      (a, b) => counts[b] - counts[a]
    );
    const primaryDomain = sorted[0];
    const meta = DOMAIN_META[primaryDomain];
    const severityLevel =
      selectedIds.length >= 6
        ? '정밀 평가 적극 권장'
        : selectedIds.length >= 3
        ? 'QEEG·HRV 정밀 검사 권장'
        : '초기 관찰 · 예방적 상담 권장';

    return {
      primaryDomain,
      meta,
      counts,
      tags,
      severityLevel,
      total: selectedIds.length,
    };
  }, [selectedIds]);

  const handleCopySummary = async () => {
    if (!result) return;
    const summaryText = [
      `[오브한의원 마곡점 증상 자가체크 요약]`,
      `• 선택 항목: ${result.total} / ${QUESTIONS.length}개 (${result.severityLevel})`,
      `• 주요 의심 패턴: ${result.meta.patternName}`,
      `• 체크한 증상: ${result.tags.join(', ')}`,
      `• 희망 확인: 습식 QEEG 뇌파검사 / HRV 자율신경 검사 상담 문의`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      trackSiteEvent('self_check_copy', {
        source: sourceLabel,
        primary_domain: result.primaryDomain,
        selected_count: result.total,
      });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div className={`orb-selfcheck-card ${variant === 'compact' ? 'is-compact' : ''}`}>
      <div className="orb-selfcheck-header">
        <div className="orb-selfcheck-badge-row">
          <span className="orb-selfcheck-badge">SYMPTOM TRIAGE & QEEG CHECK</span>
          <span className="orb-selfcheck-privacy">개인정보 미저장 · 브라우저 즉시 분석</span>
        </div>
        <h3 className="orb-selfcheck-title">
          1분 증상별 자율신경 · 뇌파(QEEG) 자가체크
        </h3>
        <p className="orb-selfcheck-desc">
          현재 겪고 계신 증상을 선택하시면, 뇌신경망 과부하·자율신경 불균형 패턴과 권장 정밀 검사 안내를 바로 확인하실 수 있습니다.
        </p>
      </div>

      {/* Domain Filter Tabs */}
      <div className="orb-selfcheck-tabs" role="tablist" aria-label="증상 영역 필터">
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === 'all'}
          className={`orb-selfcheck-tab ${activeFilter === 'all' ? 'is-active' : ''}`}
          onClick={() => setActiveFilter('all')}
        >
          전체 10문항
        </button>
        {(Object.keys(DOMAIN_META) as SymptomDomain[]).map((domainKey) => (
          <button
            key={domainKey}
            type="button"
            role="tab"
            aria-selected={activeFilter === domainKey}
            className={`orb-selfcheck-tab ${activeFilter === domainKey ? 'is-active' : ''}`}
            onClick={() => setActiveFilter(domainKey)}
          >
            {DOMAIN_META[domainKey].title}
          </button>
        ))}
      </div>

      {/* Checklist */}
      <ul className="orb-selfcheck-list" role="list">
        {filteredQuestions.map((q) => {
          const isChecked = selectedIds.includes(q.id);
          return (
            <li key={q.id}>
              <button
                type="button"
                className={`orb-selfcheck-item ${isChecked ? 'is-checked' : ''}`}
                onClick={() => toggleQuestion(q.id)}
                aria-pressed={isChecked}
              >
                <span className="orb-selfcheck-box" aria-hidden="true">
                  {isChecked ? '✓' : ''}
                </span>
                <span className="orb-selfcheck-item-body">
                  <span className="orb-selfcheck-domain-pill">
                    {DOMAIN_META[q.domain].title}
                  </span>
                  <span className="orb-selfcheck-item-text">{q.label}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Empty State Prompt */}
      {!result && (
        <div className="orb-selfcheck-empty">
          해당되는 증상을 <strong>1개 이상</strong> 선택하면 맞춤 분석 리포트와 예약 연결 버튼이 표시됩니다.
        </div>
      )}

      {/* Dynamic Result Card */}
      {result && (
        <div className="orb-selfcheck-result" aria-live="polite">
          <div className="orb-selfcheck-result-top">
            <div>
              <span className="orb-selfcheck-result-badge">
                {result.meta.badge} · {result.severityLevel}
              </span>
              <h4 className="orb-selfcheck-result-title">{result.meta.patternName}</h4>
            </div>
            <div className="orb-selfcheck-score-pill">
              선택 <strong>{result.total}</strong> / {QUESTIONS.length}
            </div>
          </div>

          <p className="orb-selfcheck-result-summary">{result.meta.summary}</p>

          <div className="orb-selfcheck-protocol-box">
            <div className="orb-selfcheck-protocol-row">
              <strong>권장 검사·평가</strong>
              <span>{result.meta.recommendation}</span>
            </div>
            <div className="orb-selfcheck-protocol-row">
              <strong>초진 소요시간 · 비용 안내</strong>
              <span>
                접수 → 습식 QEEG · HRV 검사 → 원장님 1:1 판독 (약 60분, 치료 시간 제외 · 검사비(비급여) 5~6만 원 선 (추나·침구 (건강보험 적용) 치료비용 제외))
              </span>
            </div>
          </div>

          {/* Recommended Columns */}
          <div className="orb-selfcheck-columns">
            <span className="orb-selfcheck-columns-label">관련 심화 의학 칼럼</span>
            <div className="orb-selfcheck-columns-links">
              {result.meta.columns.map((col) => (
                <a key={col.slug} href={`/columns/${col.slug}`} className="orb-selfcheck-col-link">
                  <span>{col.title}</span>
                  <span aria-hidden="true">→</span>
                </a>
              ))}
            </div>
          </div>

          {/* Action / Conversion CTAs */}
          <div className="orb-selfcheck-actions">
            <button
              type="button"
              className="orb-selfcheck-copy-btn"
              onClick={handleCopySummary}
            >
              {copied ? '✓ 증상 요약이 복사되었습니다' : '📋 상담용 증상 요약 복사하기'}
            </button>
            <div className="orb-selfcheck-cta-row">
              <TrackedLink
                href={clinic.naverBookingUrl}
                target="_blank"
                rel="noreferrer"
                className="orb-selfcheck-cta is-naver"
                eventName="self_check_booking_click"
                eventLabel={`${sourceLabel}:${result.primaryDomain}`}
              >
                네이버 예약 바로가기
              </TrackedLink>
              <TrackedLink
                href="http://talk.naver.com/w6v6hxc"
                target="_blank"
                rel="noreferrer"
                className="orb-selfcheck-cta is-talk"
                eventName="self_check_talk_click"
                eventLabel={`${sourceLabel}:${result.primaryDomain}`}
              >
                네이버 톡톡 문의
              </TrackedLink>
              <TrackedLink
                href="https://pf.kakao.com/_nXGxaX/chat"
                target="_blank"
                rel="noreferrer"
                className="orb-selfcheck-cta is-kakao"
                eventName="self_check_kakao_click"
                eventLabel={`${sourceLabel}:${result.primaryDomain}`}
              >
                카카오톡 상담
              </TrackedLink>
            </div>
          </div>
          <p className="orb-selfcheck-disclaimer">
            ※ 본 자가체크는 의학적 확진이 아닌 참고용 기능 지표 점검이며, 정확한 진단과 치료 계획은 내원 후 정밀 검사 및 한의사 진료를 통해 안내해 드립니다.
          </p>
        </div>
      )}
    </div>
  );
}
