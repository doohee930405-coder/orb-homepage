import ResponsivePicture from './ResponsivePicture';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import TrackedLink from './TrackedLink';
import MedicalJsonLd from './MedicalJsonLd';
import { SITE_URL, clinic, treatmentPath, treatments, type Locale, type Treatment } from '../lib/clinic';

const detailCopy = {
  ko: {
    home: '홈',
    treatments: '진료 분야',
    concerns: '이런 불편을 살핍니다',
    process: '진료는 이렇게 이어집니다',
    noteTitle: '진료 전 참고해 주세요',
    note: '검사와 치료의 필요 여부는 문진과 진찰 후 결정됩니다. 같은 증상이라도 개인의 상태에 따라 진료 내용은 달라질 수 있습니다.',
    related: '다른 진료 분야',
    bookingSlogan: '“다시 건강의 궤도(ORBit) 위로”',
    bookingTitle: '진료 예약과 문의',
    bookingBody: '네이버톡톡/ 카카오톡 으로 언제든 문의주세요',
    booking: '네이버 예약',
    call: '전화 문의',
    back: '전체 진료 분야 보기',
    privacy: '개인정보처리방침',
  },
  en: {
    home: 'Home',
    treatments: 'Treatments',
    concerns: 'Concerns we review',
    process: 'How a visit proceeds',
    noteTitle: 'Before your visit',
    note: 'The need for tests and treatment is determined after consultation and examination. Care may differ between patients even when symptoms appear similar.',
    related: 'Other treatment areas',
    bookingSlogan: '“Back onto the orbit of health (ORBit)”',
    bookingTitle: 'Appointments and inquiries',
    bookingBody: 'Feel free to inquire anytime via Naver TalkTalk or KakaoTalk.',
    booking: 'Book on Naver',
    call: 'Call the clinic',
    back: 'View all treatments',
    privacy: 'Privacy',
  },
} as const;

export default function TreatmentDetail({ treatment, locale }: { treatment: Treatment; locale: Locale }) {
  const text = detailCopy[locale];
  const isEnglish = locale === 'en';
  const home = isEnglish ? '/en/' : '/';
  const related = treatments.filter((item) => item.slug !== treatment.slug);
  const canonicalUrl = `${SITE_URL}${treatmentPath(locale, treatment.slug)}`;

  const breadcrumbs = [
    { name: text.home, url: `${SITE_URL}${home}` },
    { name: text.treatments, url: `${SITE_URL}${home}#treatments` },
    { name: treatment.title[locale], url: canonicalUrl },
  ];

  return (
    <main className={`site-shell detail-page locale-${locale}`} lang={locale}>
      {treatment.slug === 'autonomic-qeeg' && locale === 'ko' ? null : (
        <MedicalJsonLd
          pageUrl={canonicalUrl}
          pageTitle={`${treatment.title[locale]} | ${isEnglish ? clinic.nameEn : clinic.nameKo}`}
          pageDescription={treatment.summary[locale]}
          condition={treatment.medical?.condition[locale]}
          therapy={treatment.medical?.therapy[locale]}
          breadcrumbs={breadcrumbs}
          locale={locale}
        />
      )}
      <SiteHeader locale={locale} compact />
      <section className="detail-hero">
        <div className="detail-hero-copy">
          <nav className="breadcrumbs" aria-label={isEnglish ? 'Breadcrumb' : '현재 위치'}>
            <a href={home}>{text.home}</a><span>/</span><a href={`${home}#treatments`}>{text.treatments}</a>
          </nav>
          <p className="eyebrow">TREATMENT {treatment.number}</p>
          <h1>{treatment.heading[locale]}</h1>
          <p>{treatment.summary[locale]}</p>
        </div>
        {treatment.slug === 'diet' ? (
          <div className="diet-hero-duo">
            <div className="diet-hero-duo-item diet-duo-quantum">
              <ResponsivePicture image="diet-quantum-fit" alt={isEnglish ? 'Quantum Fit Microwave Lifting (Same Technology as ONDA Lifting)' : '오브한의원 마곡점 퀀텀핏 리프팅 (온다 리프팅 동일 기술)'} className="diet-duo-img" eager />
              <div className="diet-duo-overlay">
                <span className="diet-duo-tag">{isEnglish ? 'ONDA LIFTING TECH' : '온다 동일 극초단파'}</span>
                <strong>{isEnglish ? 'Quantum Fit Microwave' : '퀀텀핏 리프팅'}</strong>
              </div>
            </div>
            <div className="diet-hero-duo-item diet-duo-line">
              <ResponsivePicture image="diet-acurex-line" alt={isEnglish ? 'Acurex Line Targeted Pharmacopuncture at ORB Clinic Magok' : '오브한의원 마곡점 전두희 원장의 부작용 없는 천연 생약 성분 아큐렉스 라인 감량 약침 시술'} className="diet-duo-img" eager />
              <div className="diet-duo-overlay">
                <span className="diet-duo-tag">{isEnglish ? 'TARGETED SCULPTING' : '고농축 지방 분해'}</span>
                <strong>{isEnglish ? 'Acurex Line' : '아큐렉스 라인 약침'}</strong>
              </div>
            </div>
          </div>
        ) : (
          <ResponsivePicture
            className={`detail-hero-image${treatment.slug === 'autonomic-qeeg' ? ' detail-hero-image-qeeg' : ''}`}
            image={treatment.image}
            alt={treatment.imageAlt[locale]}
            eager
            position={treatment.imagePosition}
            fit={treatment.imageFit}
          />
        )}
      </section>

      <section className="detail-intro">
        <p>{treatment.intro[locale]}</p>
      </section>

      {treatment.slug === 'diet' && (
        <section className="diet-tech-section">
          <div className="diet-tech-header">
            <p className="eyebrow">
              {isEnglish ? 'SIGNATURE DUAL CONTOURING TECHNOLOGY' : 'SIGNATURE DUAL CONTOURING TECHNOLOGY'}
            </p>
            <h2>
              {isEnglish
                ? 'Quantum Fit (Same Technology as ONDA Lifting) & Acurex Line Dual Solution'
                : '온다(ONDA) 리프팅과 동일한 기술력의 퀀텀핏과\n고농축 아큐렉스 라인약침의 듀얼 솔루션'}
            </h2>
            <p>
              {isEnglish
                ? 'Reshape facial and body contours without pain or downtime through next-generation microwave lifting and targeted herbal pharmacopuncture.'
                : '오브한의원 마곡점 끝내는 다이어트 클리닉은 무리한 절식이나 피부 처짐 없이, 통증 없는 차세대 극초단파 리프팅과 순수 생약 성분의 라인약침을 결합하여 무너진 페이스 라인과 바디 윤곽을 정밀하게 재설계합니다.'}
            </p>
          </div>

          <div className="diet-tech-grid">
            {/* 1. QUANTUM FIT CARD */}
            <article className="diet-tech-card diet-card-quantum">
              <div className="diet-tech-visual-wrap">
                <ResponsivePicture image="diet-quantum-fit" alt={isEnglish ? 'Quantum Fit Microwave Lifting Platform at ORB Clinic Magok' : '오브한의원 마곡점 전두희 원장의 퀀텀핏 극초단파 바디 윤곽 리프팅 시술 장비'} className="diet-tech-poster" />
                <span className="tech-badge-gold">
                  {isEnglish ? 'ONDA LIFTING DUAL MICROWAVE' : '온다 리프팅 동일 기술'}
                </span>
              </div>
              <div className="diet-tech-body">
                <div className="diet-tech-meta">
                  <span className="tech-num">TECH 01</span>
                  <h3>{isEnglish ? 'Quantum Fit Microwave Lifting' : '퀀텀핏 리프팅'}</h3>
                  <strong className="tech-sub-strong">
                    {isEnglish
                      ? 'Painless Microwave Technology Identical to ONDA Lifting'
                      : '온다(ONDA) 리프팅과 동일한 2.45GHz 극초단파 기술력'}
                  </strong>
                </div>
                <ul className="tech-features">
                  <li>
                    <strong>{isEnglish ? 'Targeted Fat Cell Apoptosis' : '온다 리프팅과 동일한 극초단파 에너지'}</strong>
                    <p>
                      {isEnglish
                        ? 'Unlike traditional RF or HIFU, selective 2.45GHz microwaves bypass epidermal tissue to target and dissolve subcutaneous fat cells directly.'
                        : '기존 고주파(RF)나 초음파(HIFU)의 한계를 넘어, 피부 표면 손상 없이 피하지방층에만 선택적으로 에너지를 집중시켜 심부 지방세포의 사멸(Apoptosis)을 유도합니다.'}
                    </p>
                  </li>
                  <li>
                    <strong>{isEnglish ? 'Contact Cooling System' : '강력한 접촉식 쿨링으로 무통증 시술'}</strong>
                    <p>
                      {isEnglish
                        ? 'Built-in surface cooling protects the outer skin layer, ensuring high-energy delivery without pain, burns, or the need for anesthesia.'
                        : '피부 표면 온도를 차갑게 제어하는 특허 쿨링 헤드가 작동하여 마취 크림이나 수면 마취 없이도 통증과 열감 없이 매우 편안하게 시술받으실 수 있습니다.'}
                    </p>
                  </li>
                  <li>
                    <strong>{isEnglish ? 'Dual Fat Reduction & Collagen Tightening' : '지방 분해 + 콜라겐 리프팅 동시 구현'}</strong>
                    <p>
                      {isEnglish
                        ? 'Dissolves stubborn fat deposits while immediately shrinking and stimulating collagen fibers, preventing post-weight loss skin sagging.'
                        : '심부 지방을 분해함과 동시에 진피층의 콜라겐 생성을 강력 촉진하여, 살이 빠진 뒤에도 피부 처짐 없이 탄력 있게 달라붙는 밀착 리프팅 효과를 선사합니다.'}
                    </p>
                  </li>
                  <li>
                    <strong>{isEnglish ? 'Key Indications' : '주요 적용 부위'}</strong>
                    <p>
                      {isEnglish
                        ? 'Double chin, jawline definition, jowls, buccal fat, flanks (love handles), upper arms, abdomen, inner thighs.'
                        : '이중턱, 처진 턱선, 심부볼, 불독살, 부유방, 복부 러브핸들, 팔뚝 밑살, 허벅지 안쪽 등 운동으로 빠지지 않는 군살 부위.'}
                    </p>
                  </li>
                </ul>
              </div>
            </article>

            {/* 2. ACUREX LINE CARD */}
            <article className="diet-tech-card diet-card-line">
              <div className="diet-tech-visual-wrap">
                <ResponsivePicture image="diet-acurex-line" alt={isEnglish ? 'Acurex Line Targeted Pharmacopuncture at ORB Clinic Magok' : '오브한의원 마곡점 전두희 원장의 군살 집중 감량을 위한 아큐렉스 라인 약침 시술'} className="diet-tech-poster" />
                <span className="tech-badge-bronze">
                  {isEnglish ? 'PURE HERBAL CONTOURING' : '고농축 순수 생약 성분'}
                </span>
              </div>
              <div className="diet-tech-body">
                <div className="diet-tech-meta">
                  <span className="tech-num">TECH 02</span>
                  <h3>{isEnglish ? 'Acurex Line Pharmacopuncture' : '아큐렉스 라인 약침'}</h3>
                  <strong className="tech-sub-strong">
                    {isEnglish
                      ? 'Targeted Localized Fat Dissolution & Lymphatic Clearance'
                      : '스테로이드·PPC 없는 안전한 국소 지방 분해 & 림프 배출'}
                  </strong>
                </div>
                <ul className="tech-features">
                  <li>
                    <strong>{isEnglish ? 'Steroid-Free Natural Prescription' : '천연 생약 유래 프리미엄 안전 처방'}</strong>
                    <p>
                      {isEnglish
                        ? 'Formulated exclusively with concentrated herbal extracts without steroids, PPC, or hormonal disruptors, eliminating risks of tissue depression.'
                        : '피부 패임이나 부정출혈 등 호르몬성 부작용을 유발할 수 있는 스테로이드, PPC를 배제하고, 안전성을 입증받은 고농축 천연 생약 성분만을 정밀 배합했습니다.'}
                    </p>
                  </li>
                  <li>
                    <strong>{isEnglish ? 'Cell Membrane Softening & Lymph Clearance' : '지방세포막 이완 및 신속한 노폐물 배출'}</strong>
                    <p>
                      {isEnglish
                        ? 'Relaxes dense fat clusters and stimulates micro-lymphatic flow, rapidly draining decomposed fatty acids and toxins through natural metabolism.'
                        : '단단하게 굳은 지방세포막의 투과성을 높여 지방을 액화시키고, 국소 림프 순환을 뚫어주어 분해된 지방과 정체된 노폐물이 땀과 소변으로 신속히 배출됩니다.'}
                    </p>
                  </li>
                  <li>
                    <strong>{isEnglish ? 'Cellulite & Microcirculation Improvement' : '만성 부종 완화 및 셀룰라이트 매끄러운 개선'}</strong>
                    <p>
                      {isEnglish
                        ? 'Improves sluggish microcirculation in fibrotic cellulite zones, creating smooth skin texture and reducing localized swelling.'
                        : '섬유화되어 울퉁불퉁해진 셀룰라이트 부위의 미세 혈류를 촉진하여 붓기를 신속히 가라앉히고 매끄럽고 매력적인 실루엣을 조각합니다.'}
                    </p>
                  </li>
                  <li>
                    <strong>{isEnglish ? 'Key Indications' : '주요 적용 부위'}</strong>
                    <p>
                      {isEnglish
                        ? 'Facial contours, submental fat, bra-line bulges, lower belly, love handles, cellulite on thighs.'
                        : '늘어진 볼살·이중턱, 브래지어 라인 군살, 부유방, 아랫배 똥배, 옆구리 러브핸들, 허벅지 셀룰라이트.'}
                    </p>
                  </li>
                </ul>
              </div>
            </article>
          </div>

          {/* DUAL SYNERGY BANNER */}
          <div className="diet-synergy-box">
            <div className="synergy-badge">
              {isEnglish ? 'SYNERGY PROTOCOL' : 'DUAL SYNERGY PROTOCOL'}
            </div>
            <h4>
              {isEnglish
                ? 'Why Combine Quantum Fit (ONDA Tech) with Acurex Line?'
                : '왜 퀀텀핏(온다 동일 기술)과 아큐렉스 라인약침을 병행해야 할까요?'}
            </h4>
            <p>
              {isEnglish
                ? 'Acurex Line pre-softens rigid subcutaneous fat clusters and activates lymphatic drainage pathways. Immediately following, Quantum Fit delivers focused 2.45GHz microwave energy deep into the relaxed tissue, selectively destroying fat cells and contracting collagen. This synergistic protocol delivers over twice the reduction speed and contour-sculpting precision of either treatment alone.'
                : '아큐렉스 라인약침으로 단단하게 뭉친 지방과 섬유성 셀룰라이트를 부드럽게 이완시키고 림프 배출로를 활짝 열어준 뒤, 온다 리프팅과 동일한 기술력의 퀀텀핏 극초단파 에너지를 조사하여 심부 지방세포를 집중 사멸시키고 늘어진 피부를 강력하게 조여줍니다. 두 시술의 유기적 결합으로 단독 시술 대비 압도적인 감량 속도와 지속력을 경험하실 수 있습니다.'}
            </p>
          </div>
        </section>
      )}

      <section className="detail-columns">
        <article>
          <p className="eyebrow">01 · CONCERNS</p>
          <h2>{text.concerns}</h2>
          <ul className="detail-list">
            {treatment.concerns[locale].map((item) => <li key={item}>{item}</li>)}
          </ul>
        </article>
        <article>
          <p className="eyebrow">02 · PROCESS</p>
          <h2>{text.process}</h2>
          <ol className="process-list">
            {treatment.care[locale].map((item, index) => (
              <li key={item}><span>{String(index + 1).padStart(2, '0')}</span><p>{item}</p></li>
            ))}
          </ol>
        </article>
      </section>

      {treatment.slug === 'pain-chuna' && locale === 'ko' && (
        <>
          <section className="detail-columns pain-areas" aria-label="부위별 통증 안내">
            <article>
              <p className="eyebrow">AREA 01</p>
              <h2>목·어깨 통증</h2>
              <p>목이 뻣뻣하고 어깨가 무겁거나, 팔 쪽으로 저림·당김이 이어지는 불편을 살핍니다. 진료에서는 목과 어깨의 움직임 범위, 자세 습관, 통증이 나타나는 동작을 함께 확인합니다.</p>
            </article>
            <article>
              <p className="eyebrow">AREA 02</p>
              <h2>허리 통증</h2>
              <p>오래 앉아 있거나 숙였다 일어날 때 허리가 아프고, 다리 쪽으로 불편이 이어지는 경우를 살핍니다. 진료에서는 허리와 골반의 움직임, 통증의 양상과 지속 기간, 일상 동작에서의 제한을 확인합니다.</p>
            </article>
            <article>
              <p className="eyebrow">AREA 03</p>
              <h2>관절 통증</h2>
              <p>무릎·어깨·손목 등 관절이 아프거나 움직일 수 있는 범위가 줄어든 불편을 살핍니다. 진료에서는 관절의 움직임과 부하가 걸리는 동작, 붓기나 열감 동반 여부를 확인합니다.</p>
            </article>
            <article>
              <p className="eyebrow">AREA 04</p>
              <h2>교통사고 후 불편</h2>
              <p>사고 후 목·허리 뻐근함, 두통, 움직임 불편이 지속되는 경우를 살핍니다. 진료에서는 사고 경위와 통증이 시작된 시점, 받으신 검사가 있다면 그 결과를 함께 확인합니다.</p>
            </article>
          </section>

          <aside className="medical-note">
            <strong>먼저 확인이 필요한 신호</strong>
            <p>다리에 힘이 빠지거나 감각이 둔해지는 경우, 대소변 조절에 이상이 생긴 경우, 발열과 함께 통증이 심해지는 경우에는 한의원 진료 이전에 MRI 평가가 먼저 필요합니다. 이런 변화가 있으면 지체 없이 응급실 혹은 MRI와 CT 촬영이 가능한 상급병원에 내원해 주세요.</p>
          </aside>

          <section className="autonomic-hub-section" aria-label="통증 진료 내원 안내">
            <div className="autonomic-hub-card">
              <div className="autonomic-hub-text">
                <p className="eyebrow">VISIT GUIDE</p>
                <h3 className="autonomic-hub-title">마곡나루역 5번 출구 인근, 오브한의원 마곡점 내원 안내</h3>
                <ul className="pain-visit-list">
                  <li>진료시간: 평일 10:30–20:20 (점심시간 14:00–15:00), 토요일 13:00–18:00</li>
                  <li>일요일·공휴일 휴진</li>
                  <li>건물 주차 2시간 무료</li>
                  <li>추나요법·침구치료 건강보험 적용 (적용 범위와 본인부담금은 진찰 후 안내)</li>
                  <li>예약·문의: 네이버 예약, 네이버톡톡, 전화 02-6959-5982</li>
                </ul>
                <p className="pain-visit-links">
                  <a href="/location/">오시는 길·진료시간 보기 →</a>
                  <a href="/doctor/">전두희 대표원장 프로필 보기 →</a>
                  <a href="/columns/category/pain/">통증 칼럼 모아보기 →</a>
                </p>
              </div>
              <div className="autonomic-hub-action">
                <a href={clinic.naverBookingUrl} target="_blank" rel="noopener noreferrer" className="autonomic-hub-btn">
                  <span>네이버 예약하기</span>
                  <i aria-hidden="true">↗</i>
                </a>
              </div>
            </div>
          </section>
        </>
      )}

      <aside className="medical-note">
        <strong>{text.noteTitle}</strong>
        <p>{text.note}</p>
      </aside>

      {locale === 'ko' && treatment.faqsKo.length > 0 && (
        <section className="article-faq-section detail-faq-section" aria-label="자주 묻는 질문">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: treatment.faqsKo.map((faq) => ({
                  '@type': 'Question',
                  name: faq.question,
                  acceptedAnswer: { '@type': 'Answer', text: faq.answer },
                })),
              }),
            }}
          />
          <div className="faq-section-header">
            <span className="faq-section-badge">FAQ</span>
            <h2>자주 묻는 질문</h2>
          </div>
          <div className="faq-accordion-list">
            {treatment.faqsKo.map((faq) => (
              <details className="faq-accordion-item" key={faq.question}>
                <summary className="faq-accordion-summary">
                  <span className="faq-q-mark" aria-hidden="true">Q</span>
                  <span className="faq-question-text">{faq.question}</span>
                  <span className="faq-arrow" aria-hidden="true">▾</span>
                </summary>
                <div className="faq-accordion-content">
                  <p>{faq.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      {locale === 'ko' && (
        <section className="autonomic-hub-section" aria-label={`${treatment.columnCategory.nameKo} 임상 칼럼 아카이브`}>
          <div className="autonomic-hub-card">
            <div className="autonomic-hub-text">
              <p className="eyebrow">CLINICAL COLUMNS</p>
              <h3 className="autonomic-hub-title">
                원장이 직접 집필한 {treatment.columnCategory.nameKo} 칼럼을 확인해 보세요.
              </h3>
              <p className="autonomic-hub-desc">
                증상의 기전과 진료 과정을 정리한 {treatment.columnCategory.nameKo} 주제 칼럼을 모아 두었습니다.
              </p>
            </div>
            <div className="autonomic-hub-action">
              <a
                href={`/columns/category/${treatment.columnCategory.slug}/`}
                className="autonomic-hub-btn"
              >
                <span>{treatment.columnCategory.nameKo} 칼럼 모아보기</span>
                <i aria-hidden="true">→</i>
              </a>
            </div>
          </div>
        </section>
      )}

      <section className="related-section">
        <div className="section-heading">
          <p className="eyebrow">RELATED</p>
          <h2>{text.related}</h2>
        </div>
        <div className="related-grid">
          {related.map((item) => (
            <a href={treatmentPath(locale, item.slug)} key={item.slug}>
              <span>{item.number}</span>
              <strong>{item.shortTitle[locale]}</strong>
              <i aria-hidden="true">→</i>
            </a>
          ))}
        </div>
      </section>

      <section className="contact-section detail-contact">
        <p className="contact-slogan">{text.bookingSlogan}</p>
        <p className="eyebrow">RESERVATION</p>
        <h2>{text.bookingTitle}</h2>
        <p>{text.bookingBody}</p>
        <div className="contact-actions" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', marginTop: '24px' }}>
          <a
            className="contact-booking-btn"
            href={clinic.naverBookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              backgroundColor: '#03C75A',
              color: '#ffffff',
              padding: '14px 28px',
              borderRadius: '9999px',
              fontSize: '1rem',
              fontWeight: 600,
              textDecoration: 'none',
              boxShadow: '0 4px 14px rgba(3, 199, 90, 0.3)',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
              <path d="M9 16l2 2 4-4" />
            </svg>
            <span>{text.booking}</span>
            <span aria-hidden="true">↗</span>
          </a>
          <a className="contact-phone" href={clinic.phoneHref}>
          {clinic.phoneDisplay}
        </a>
        </div>
        {locale === 'ko' && (
          <p style={{ marginTop: '16px' }}>
            <a className="back-link" href="/location/">오시는 길·진료시간 보기 →</a>
          </p>
        )}
        <a className="back-link" href={`${home}#treatments`}>← {text.back}</a>
      </section>

      <SiteFooter isEnglish={isEnglish} />
    </main>
  );
}
