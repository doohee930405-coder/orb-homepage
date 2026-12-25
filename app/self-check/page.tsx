import type { Metadata } from 'next';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import SymptomSelfCheck from '../components/SymptomSelfCheck';
import { SITE_URL, clinic } from '../lib/clinic';

export const metadata: Metadata = {
  title: {
    absolute: '1분 증상별 자율신경·뇌파(QEEG) 자가진단 | 오브한의원 마곡점',
  },
  description:
    '브레인포그, 가슴 두근거림, 수면장애, 감각과민(HSP) 증상을 1분 만에 자가 점검하고 습식 정량화 뇌파(QEEG)·HRV 초진 안내 및 맞춤 칼럼을 확인하세요.',
  alternates: {
    canonical: `${SITE_URL}/self-check/`,
  },
  openGraph: {
    title: '1분 증상별 자율신경·뇌파(QEEG) 자가진단 | 오브한의원 마곡점',
    description:
      '개인정보 저장 없이 브라우저에서 즉시 확인하는 자율신경·뇌파 자가진단 및 초진 가이드.',
    url: `${SITE_URL}/self-check/`,
    siteName: '오브한의원 마곡점',
    locale: 'ko_KR',
    type: 'website',
  },
};

export default function SelfCheckPage() {
  return (
    <div className="clinic-shell">
      <SiteHeader locale="ko" compact />
      <main className="page-main" style={{ paddingTop: '48px', paddingBottom: '88px' }}>
        <section className="content-section" style={{ maxWidth: '920px', margin: '0 auto', padding: '0 20px' }}>
          <div style={{ marginBottom: '28px' }}>
            <span
              style={{
                display: 'inline-block',
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: '#7A6252',
                marginBottom: '8px',
              }}
            >
              ORB CLINICAL SELF-CHECK
            </span>
            <h1
              style={{
                fontSize: 'clamp(1.65rem, 3vw, 2.25rem)',
                fontWeight: 700,
                color: '#2C1A14',
                lineHeight: 1.3,
                marginBottom: '12px',
              }}
            >
              검사상 &lsquo;이상 없음&rsquo;에도 계속 힘든 이유,
              <br />
              증상 패턴부터 먼저 확인해 보세요
            </h1>
            <p style={{ fontSize: '1rem', color: '#5D4A3E', lineHeight: 1.65 }}>
              {clinic.nameKo}은 습식 정량화 뇌파(QEEG)와 심박변이도(HRV)를 통해 보이지 않는 신경계 기능 이상을 객관적으로 평가합니다.
              별도 회원가입이나 개인정보 입력 없이 현재 증상을 체크해 보세요.
            </p>
          </div>

          <SymptomSelfCheck variant="full" sourceLabel="dedicated_self_check_page" />

          {/* 초진 프로세스 요약 카드 */}
          <div className="orb-firstvisit-guide">
            <h2 className="orb-firstvisit-title">오브한의원 마곡점 초진 내원 프로세스 (약 60분, 치료 시간 제외)</h2>
            <div className="orb-firstvisit-steps">
              <div className="orb-firstvisit-step">
                <span className="orb-step-num">01</span>
                <strong>증상 문진 및 접수</strong>
                <p>복용 중인 약물, 수면·식습관, 불편 증상 경과를 확인합니다.</p>
              </div>
              <div className="orb-firstvisit-step">
                <span className="orb-step-num">02</span>
                <strong>습식 QEEG · HRV 측정</strong>
                <p>전도성 겔을 이용한 10-20 표준 뇌파 및 자율신경 균형 검사를 진행합니다.</p>
              </div>
              <div className="orb-firstvisit-step">
                <span className="orb-step-num">03</span>
                <strong>대표원장 1:1 판독·진료</strong>
                <p>3D 뇌기능 지형도 결과를 바탕으로 맞춤 한약·뇌신경 추나 계획을 안내합니다.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter locale="ko" />
    </div>
  );
}
