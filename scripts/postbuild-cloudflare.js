import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const clientDir = path.join(distDir, 'client');

if (!fs.existsSync(clientDir)) {
  console.error('[postbuild-cloudflare] dist/client directory does not exist!');
  process.exit(1);
}

console.log('[postbuild-cloudflare] Optimizing build output for Cloudflare Pages...');

// Helper: safe copy file
function safeCopy(src, dest) {
  if (fs.existsSync(src)) {
    const dir = path.dirname(dest);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.copyFileSync(src, dest);
  }
}

// 1. Ensure /columns/index.html exists for Cloudflare Pages directory routing
safeCopy(path.join(clientDir, 'columns.html'), path.join(clientDir, 'columns', 'index.html'));
safeCopy(path.join(clientDir, 'columns.rsc'), path.join(clientDir, 'columns', 'index.rsc'));

// 2. Ensure /en/index.html exists
safeCopy(path.join(clientDir, 'en.html'), path.join(clientDir, 'en', 'index.html'));
safeCopy(path.join(clientDir, 'en.rsc'), path.join(clientDir, 'en', 'index.rsc'));

// 3. Ensure /admin/columns/index.html and /admin/analytics/index.html exist
safeCopy(path.join(clientDir, 'admin', 'columns.html'), path.join(clientDir, 'admin', 'columns', 'index.html'));
safeCopy(path.join(clientDir, 'admin', 'columns.rsc'), path.join(clientDir, 'admin', 'columns', 'index.rsc'));
safeCopy(path.join(clientDir, 'admin', 'analytics.html'), path.join(clientDir, 'admin', 'analytics', 'index.html'));
safeCopy(path.join(clientDir, 'admin', 'analytics.rsc'), path.join(clientDir, 'admin', 'analytics', 'index.rsc'));

// Cloudflare Pages redirects *.html to its clean URL. Without directory
// indexes, the privacy rewrites loop back to themselves.
safeCopy(path.join(clientDir, 'privacy.html'), path.join(clientDir, 'privacy', 'index.html'));
safeCopy(path.join(clientDir, 'privacy.rsc'), path.join(clientDir, 'privacy', 'index.rsc'));
safeCopy(path.join(clientDir, 'en', 'privacy.html'), path.join(clientDir, 'en', 'privacy', 'index.html'));
safeCopy(path.join(clientDir, 'en', 'privacy.rsc'), path.join(clientDir, 'en', 'privacy', 'index.rsc'));

// 3.5 Ensure clean URL directory indexes for key routes (location, diet, qeeg, pain, heat-metabolism, self-check, doctor)
['location', 'diet', 'qeeg', 'pain', 'heat-metabolism', 'self-check', 'doctor'].forEach(page => {
  safeCopy(path.join(clientDir, `${page}.html`), path.join(clientDir, page, 'index.html'));
  safeCopy(path.join(clientDir, `${page}.rsc`), path.join(clientDir, page, 'index.rsc'));
});

// 3.6 Ensure root favicons exist in clientDir
['favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'].forEach(f => {
  safeCopy(path.join(rootDir, 'public', f), path.join(clientDir, f));
});

// 3.8 Generate static /api/columns and /api/columns.json feed for Admin & Clients
const contentColumnsDir = path.join(rootDir, 'content', 'columns');
if (fs.existsSync(contentColumnsDir)) {
  const allJsonCols = [];
  for (const f of fs.readdirSync(contentColumnsDir)) {
    if (f.endsWith('.json')) {
      try {
        const raw = fs.readFileSync(path.join(contentColumnsDir, f), 'utf8');
        allJsonCols.push(JSON.parse(raw));
      } catch {}
    }
  }
  allJsonCols.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const apiDir = path.join(clientDir, 'api');
  if (!fs.existsSync(apiDir)) fs.mkdirSync(apiDir, { recursive: true });
  const jsonOutput = JSON.stringify({ success: true, columns: allJsonCols });
  fs.writeFileSync(path.join(apiDir, 'columns.json'), jsonOutput);
  fs.writeFileSync(path.join(apiDir, 'columns'), jsonOutput);
  console.log(`[postbuild-cloudflare] Emitted static /api/columns and /api/columns.json (${allJsonCols.length} columns)`);
}


// 4. Create dual routes (both slug.html and slug/index.html) for all column subpages
const columnsDir = path.join(clientDir, 'columns');
if (fs.existsSync(columnsDir)) {
  const columnFiles = fs.readdirSync(columnsDir);
  for (const file of columnFiles) {
    if (file.endsWith('.html') && file !== 'index.html') {
      const slug = file.slice(0, -5);
      const subDir = path.join(columnsDir, slug);
      safeCopy(path.join(columnsDir, file), path.join(subDir, 'index.html'));
      const rscFile = `${slug}.rsc`;
      if (fs.existsSync(path.join(columnsDir, rscFile))) {
        safeCopy(path.join(columnsDir, rscFile), path.join(subDir, 'index.rsc'));
      }
    }
  }

  const categoryDir = path.join(columnsDir, 'category');
  if (fs.existsSync(categoryDir)) {
    for (const file of fs.readdirSync(categoryDir)) {
      if (file.endsWith('.html') && file !== 'index.html') {
        const catSlug = file.slice(0, -5);
        const subDir = path.join(categoryDir, catSlug);
        safeCopy(path.join(categoryDir, file), path.join(subDir, 'index.html'));
        const rscFile = `${catSlug}.rsc`;
        if (fs.existsSync(path.join(categoryDir, rscFile))) {
          safeCopy(path.join(categoryDir, rscFile), path.join(subDir, 'index.rsc'));
        }
      }
    }
  }
}

// 5. Create dual routes for treatments (both slug.html and slug/index.html)
['treatments', 'en/treatments'].forEach((relDir) => {
  const dir = path.join(clientDir, relDir);
  if (fs.existsSync(dir)) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      if (file.endsWith('.html') && file !== 'index.html') {
        const slug = file.slice(0, -5);
        const subDir = path.join(dir, slug);
        safeCopy(path.join(dir, file), path.join(subDir, 'index.html'));
        const rscFile = `${slug}.rsc`;
        if (fs.existsSync(path.join(dir, rscFile))) {
          safeCopy(path.join(dir, rscFile), path.join(subDir, 'index.rsc'));
        }
      }
    }
  }
});

// 5.1 Guarantee treatment directory indexes and root HTML files exist
const treatmentFallbackMap = {
  'pain-chuna': 'pain',
  'autonomic-qeeg': 'qeeg',
  'diet': 'diet',
  'heat-metabolism': 'heat-metabolism',
};
for (const [tSlug, alias] of Object.entries(treatmentFallbackMap)) {
  const targetDir = path.join(clientDir, 'treatments', tSlug);
  const targetIndex = path.join(targetDir, 'index.html');
  const targetFlat = path.join(clientDir, 'treatments', `${tSlug}.html`);
  const aliasHtml = path.join(clientDir, `${alias}.html`);
  const aliasIndex = path.join(clientDir, alias, 'index.html');
  const sourceHtml = fs.existsSync(targetIndex) ? targetIndex : fs.existsSync(targetFlat) ? targetFlat : fs.existsSync(aliasIndex) ? aliasIndex : fs.existsSync(aliasHtml) ? aliasHtml : null;

  if (sourceHtml) {
    safeCopy(sourceHtml, targetIndex);
    safeCopy(sourceHtml, targetFlat);
    safeCopy(sourceHtml, aliasIndex);
    safeCopy(sourceHtml, aliasHtml);
  }

  const targetIndexRsc = path.join(targetDir, 'index.rsc');
  const targetFlatRsc = path.join(clientDir, 'treatments', `${tSlug}.rsc`);
  const aliasRsc = path.join(clientDir, `${alias}.rsc`);
  const aliasIndexRsc = path.join(clientDir, alias, 'index.rsc');
  const sourceRsc = fs.existsSync(targetIndexRsc) ? targetIndexRsc : fs.existsSync(targetFlatRsc) ? targetFlatRsc : fs.existsSync(aliasIndexRsc) ? aliasIndexRsc : fs.existsSync(aliasRsc) ? aliasRsc : null;
  if (sourceRsc) {
    safeCopy(sourceRsc, targetIndexRsc);
    safeCopy(sourceRsc, targetFlatRsc);
    safeCopy(sourceRsc, aliasIndexRsc);
    safeCopy(sourceRsc, aliasRsc);
  }
}

// 6. Ensure _redirects and _headers exist in dist/client
const redirectsSrc = path.join(rootDir, 'public', '_redirects');
if (fs.existsSync(redirectsSrc)) {
  safeCopy(redirectsSrc, path.join(clientDir, '_redirects'));
}

const headersSrc = path.join(rootDir, 'public', '_headers');
if (fs.existsSync(headersSrc)) {
  safeCopy(headersSrc, path.join(clientDir, '_headers'));
}

const routesSrc = path.join(rootDir, 'public', '_routes.json');
if (fs.existsSync(routesSrc)) {
  safeCopy(routesSrc, path.join(clientDir, '_routes.json'));
}

// 7. Vinext does not emit app/sitemap.ts for static builds. Build a comprehensive sitemap
// from the canonical URLs in the pages that were actually prerendered, enriched with real lastmod, changefreq, and priority.
const targetOrigin = 'https://www.orbmed.co.kr';
const canonicalUrls = new Set();

function collectCanonicalUrls(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const filePath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectCanonicalUrls(filePath);
      continue;
    }
    if (!entry.name.endsWith('.html')) continue;

    const html = fs.readFileSync(filePath, 'utf8');
    if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) continue;
    const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1];
    if (!canonical) continue;

    const url = new URL(canonical);
    if (url.origin !== 'https://www.orbmed.co.kr' || url.search || url.hash) continue;
    let pathname = url.pathname;
    if (!(
      pathname === '/' || pathname === '/columns/' || pathname === '/en/' ||
      pathname === '/location/' || pathname === '/diet/' || pathname === '/qeeg/' || pathname === '/pain/' || pathname === '/heat-metabolism/' ||
      pathname === '/self-check/' || pathname === '/doctor/' || pathname === '/privacy/' || pathname === '/en/privacy/' ||
      /^\/columns\/category\/[^/]+\/$/.test(pathname) ||
      /^\/columns\/[^/]+$/.test(pathname) ||
      /^\/en\/treatments\/[^/]+\/$/.test(pathname)
    )) continue;

    // Normalize routes that Cloudflare Pages 308-redirects so sitemap.xml contains only final 200 OK URLs

    canonicalUrls.add(`${targetOrigin}${pathname}`);
  }
}

collectCanonicalUrls(clientDir);
if (canonicalUrls.size < 50) {
  throw new Error(`[postbuild-cloudflare] Only ${canonicalUrls.size} canonical URLs found; refusing to write an incomplete sitemap.`);
}

// Load real lastmod dates from content/columns/*.json
const columnDatesBySlug = new Map();
if (fs.existsSync(contentColumnsDir)) {
  for (const f of fs.readdirSync(contentColumnsDir)) {
    if (f.endsWith('.json')) {
      try {
        const rawJson = fs.readFileSync(path.join(contentColumnsDir, f), 'utf8');
        const colData = JSON.parse(rawJson);
        if (colData.slug) {
          const rawDate = colData.updatedAt || colData.date || '';
          const match = rawDate.match(/^\d{4}-\d{2}-\d{2}/);
          const dateStr = match ? match[0] : new Date().toISOString().slice(0, 10);
          columnDatesBySlug.set(colData.slug, dateStr);
        }
      } catch {}
    }
  }
}

const latestColumnDate = Array.from(columnDatesBySlug.values()).sort().reverse()[0] || new Date().toISOString().slice(0, 10);

function getUrlMetadata(urlStr) {
  const url = new URL(urlStr);
  const pathname = url.pathname;

  // 1. Column detail pages (/columns/[slug])
  const colMatch = pathname.match(/^\/columns\/([^/]+)$/);
  if (colMatch) {
    const slug = decodeURIComponent(colMatch[1]);
    const lastmod = columnDatesBySlug.get(slug) || latestColumnDate;
    const isQeegGuide = slug === 'qeeg-guide';
    return {
      loc: urlStr,
      lastmod,
      changefreq: isQeegGuide ? 'weekly' : 'monthly',
      priority: isQeegGuide ? '0.9' : '0.8',
    };
  }

  // 1.5. Column category hub pages (/columns/category/[category]/)
  if (/^\/columns\/category\/[^/]+\/?$/.test(pathname)) {
    return {
      loc: urlStr,
      lastmod: latestColumnDate,
      changefreq: 'weekly',
      priority: '0.85',
    };
  }

  // 2. Home page
  if (pathname === '/') {
    return {
      loc: urlStr,
      lastmod: latestColumnDate,
      changefreq: 'daily',
      priority: '1.0',
    };
  }

  // 3. Columns archive listing (/columns/)
  if (pathname === '/columns' || pathname === '/columns/') {
    return {
      loc: urlStr,
      lastmod: latestColumnDate,
      changefreq: 'daily',
      priority: '0.95',
    };
  }

  // 4. Location page (/location/)
  if (pathname === '/location' || pathname === '/location/') {
    return {
      loc: urlStr,
      lastmod: latestColumnDate,
      changefreq: 'monthly',
      priority: '0.9',
    };
  }

  // 5. English main page (/en/)
  if (pathname === '/en' || pathname === '/en/') {
    return {
      loc: urlStr,
      lastmod: latestColumnDate,
      changefreq: 'weekly',
      priority: '0.8',
    };
  }

  // 6. Treatment pages (/diet/, /qeeg/, /pain/, /heat-metabolism/, /treatments/*)
  if (
    /^\/(?:diet|qeeg|pain|heat-metabolism)\/?$/.test(pathname) ||
    /^\/(?:en\/)?treatments\/[^/]+\/?$/.test(pathname)
  ) {
    return {
      loc: urlStr,
      lastmod: latestColumnDate,
      changefreq: 'monthly',
      priority: '0.8',
    };
  }

  // 6.5 Self-check page
  if (pathname === '/self-check/') {
    return { loc: urlStr, lastmod: latestColumnDate, changefreq: 'weekly', priority: '0.9' };
  }

  // 6.6 Doctor profile page
  if (pathname === '/doctor/') {
    return { loc: urlStr, lastmod: latestColumnDate, changefreq: 'monthly', priority: '0.9' };
  }

  // 7. Privacy policy
  if (pathname === '/privacy/' || pathname === '/en/privacy/') {
    return {
      loc: urlStr,
      lastmod: '2026-01-01',
      changefreq: 'yearly',
      priority: '0.2',
    };
  }

  return {
    loc: urlStr,
    lastmod: latestColumnDate,
    changefreq: 'monthly',
    priority: '0.7',
  };
}

const xmlEscape = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...canonicalUrls].sort().map((url) => {
    const meta = getUrlMetadata(url);
    return [
      '  <url>',
      `    <loc>${xmlEscape(meta.loc)}</loc>`,
      `    <lastmod>${meta.lastmod}</lastmod>`,
      `    <changefreq>${meta.changefreq}</changefreq>`,
      `    <priority>${meta.priority}</priority>`,
      '  </url>',
    ].join('\n');
  }),
  '</urlset>',
  '',
].join('\n');

fs.writeFileSync(path.join(clientDir, 'sitemap.xml'), sitemapXml);
fs.writeFileSync(path.join(rootDir, 'public', 'sitemap.xml'), sitemapXml);
console.log(`[postbuild-cloudflare] Wrote ${canonicalUrls.size} canonical URLs with lastmod/priority/changefreq to sitemap.xml and public/sitemap.xml`);

// 7.5 Generate /llms.txt for AI crawlers and LLM browsing tools
const CATEGORY_SLUG_MAP = {
  '자율신경실조증': 'dysautonomia',
  '브레인포그': 'brain-fog',
  '초민감자(HSP)': 'hsp',
  'ADHD': 'adhd',
  '열대사장애': 'heat-metabolism',
  '다이어트': 'diet',
  '위장관': 'gut',
  '갑상선': 'thyroid',
  '통증': 'pain',
  '정량화뇌파검사': 'qeeg',
  '기타': 'etc',
};
if (fs.existsSync(contentColumnsDir)) {
  const llmsCols = [];
  for (const f of fs.readdirSync(contentColumnsDir)) {
    if (!f.endsWith('.json')) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(contentColumnsDir, f), 'utf8'));
      if (parsed && parsed.slug && parsed.title) llmsCols.push(parsed);
    } catch {}
  }
  llmsCols.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const byCategory = new Map();
  for (const col of llmsCols) {
    const cat = col.category || '자율신경실조증';
    if (!byCategory.has(cat)) byCategory.set(cat, []);
    byCategory.get(cat).push(col);
  }

  const llmsLines = [
    '# 오브한의원 마곡점 (ORB Korean Medicine Clinic)',
    '',
    '> 서울 강서구 마곡나루역 5번 출구. 습식 정량화 뇌파(QEEG) 및 자율신경 검사 기반의 신경계·대사 기능 의학 한의원입니다.',
    '',
    '## 주요 페이지',
    `- [홈](${targetOrigin}/)`,
    `- [오시는 길 및 진료시간](${targetOrigin}/location/)`,
    `- [자율신경·뇌파검사](${targetOrigin}/qeeg/)`,
    `- [통증·추나](${targetOrigin}/pain/): 마곡나루역 5번 출구 인근 오브한의원 마곡점의 목·어깨·허리·관절 통증과 교통사고 후 불편 진료 안내. 추나요법·침구치료 건강보험 적용, 평일 10:30–20:20(점심 14:00–15:00)·토요일 13:00–18:00 진료, 일요일·공휴일 휴진, 건물 주차 2시간 무료, 예약·문의 02-6959-5982.`,
    `- [열대사장애](${targetOrigin}/heat-metabolism/)`,
    `- [다이어트](${targetOrigin}/diet/)`,
    `- [증상 자가진단](${targetOrigin}/self-check/)`,
    `- [전두희 대표원장 프로필](${targetOrigin}/doctor/)`,
    '',
    '## 기본 정보',
    '- 대표원장: 전두희 (한의사, 원광대학교 한의학과 졸업, 양구 공중보건의사 한의과 대표·여의도 본라인한의원·예영한방병원 경력)',
    '- 주소: 서울특별시 강서구 마곡중앙로 111, 롯데캐슬 르웨스트 104동 2층 238호·239호 (07797)',
    '- 전화: 02-6959-5982',
    '- 진료시간: 평일 10:30–20:20 (점심시간 14:00–15:00), 토요일 13:00–18:00, 일요일·공휴일 휴진',
    `- [전체 칼럼 아카이브 (${llmsCols.length}편)](${targetOrigin}/columns/)`,
    '',
    '## 카테고리별 칼럼 허브',
    ...Object.entries(CATEGORY_SLUG_MAP).map(([name, slug]) => {
      const count = (byCategory.get(name) || []).length;
      return `- [${name} (${count}편)](${targetOrigin}/columns/category/${slug}/)`;
    }),
    '',
    '## 전체 칼럼 목록 (카테고리별)',
  ];

  for (const [catName, slug] of Object.entries(CATEGORY_SLUG_MAP)) {
    const items = byCategory.get(catName) || [];
    if (items.length === 0) continue;
    llmsLines.push('', `### ${catName} (${items.length}편) — ${targetOrigin}/columns/category/${slug}/`);
    for (const item of items) {
      const summary = (item.summary || item.snippet || '').replace(/\s+/g, ' ').trim();
      llmsLines.push(`- [${item.title}](${targetOrigin}/columns/${encodeURIComponent(item.slug)})${summary ? `: ${summary}` : ''}`);
    }
  }

  const llmsContent = llmsLines.join('\n') + '\n';
  fs.writeFileSync(path.join(clientDir, 'llms.txt'), llmsContent, 'utf8');
  fs.writeFileSync(path.join(rootDir, 'public', 'llms.txt'), llmsContent, 'utf8');
  console.log(`[postbuild-cloudflare] Wrote llms.txt (${llmsCols.length} columns)`);
}

// Ensure functions/ does NOT intercept static assets (robots.txt, sitemap.xml)
const functionsDir = path.join(rootDir, 'functions');
if (fs.existsSync(functionsDir)) {
  for (const unwanted of ['robots.txt.js', 'sitemap.xml.js', '_middleware.js']) {
    const unwantedPath = path.join(functionsDir, unwanted);
    if (fs.existsSync(unwantedPath)) {
      fs.unlinkSync(unwantedPath);
      console.log(`[postbuild-cloudflare] Removed function interceptor to guarantee pure static asset serving: ${unwanted}`);
    }
  }
}

// 7.8 Enforce Title, Description, and Schema.org JSON-LD in index.html head
const indexPath = path.join(clientDir, 'index.html');
if (fs.existsSync(indexPath)) {
  let indexHtml = fs.readFileSync(indexPath, 'utf8');
    const exactUserProvidedJsonLdScript = `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["MedicalClinic", "MedicalOrganization"],
      "@id": "https://www.orbmed.co.kr/#clinic",
      "name": "오브한의원 마곡점",
      "alternateName": ["오브한의원", "ORB Korean Medicine Clinic"],
      "description": "마곡나루역 5번 출구, 전국 각지에서 찾는 습식 정량화 뇌파(QEEG) 기반 자율신경실조증·신경정신 중점 오브한의원 마곡점. 뇌 기능과 자율신경계 불균형을 정밀 분석하여 개인별 맞춤 한의학 치료를 제시합니다.",
      "url": "https://www.orbmed.co.kr/",
      "telephone": "+82-2-6959-5982",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "마곡중앙로 111, 롯데캐슬 르웨스트 104동 2층 238호·239호",
        "addressLocality": "강서구",
        "addressRegion": "서울특별시",
        "postalCode": "07797",
        "addressCountry": "KR"
      },
      "geo": { "@type": "GeoCoordinates", "latitude": 37.563518, "longitude": 126.827202 },
      "openingHoursSpecification": [
        { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "opens": "10:30", "closes": "14:00" },
        { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "opens": "15:00", "closes": "20:20" },
        { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Saturday"], "opens": "13:00", "closes": "18:00" },
        { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Sunday", "PublicHolidays"], "opens": "00:00", "closes": "00:00" }
      ],
      "medicalSpecialty": ["자율신경실조증", "신경정신", "정량화뇌파검사(qEEG)", "습식 뇌파검사(Wet QEEG)", "뇌신경추나"],
      "sameAs": [
        "https://map.naver.com/p/entry/place/2005324011",
        "https://blog.naver.com/orbmed",
        "https://g.page/r/CTiAUeCrQkuREBM"
      ],
      "founder": { "@id": "https://www.orbmed.co.kr/#physician" }
    },
    {
      "@type": "Physician",
      "@id": "https://www.orbmed.co.kr/#physician",
      "name": "전두희",
      "jobTitle": "대표원장",
      "medicalSpecialty": ["자율신경실조증", "신경정신", "습식 정량화뇌파(Wet QEEG)", "뇌신경추나"],
      "worksFor": {"@id": "https://www.orbmed.co.kr/#clinic"},
      "memberOf": [
        {"@type": "Organization", "name": "대한한의사협회"},
        {"@type": "Organization", "name": "척추신경추나의학회"},
        {"@type": "Organization", "name": "대한뇌파한의학회"},
        {"@type": "Organization", "name": "대한통합암학회"},
        {"@type": "Organization", "name": "대한한방비만학회"},
        {"@type": "Organization", "name": "대한한의학회"},
        {"@type": "Organization", "name": "한의정보협동조합"}
      ]
    }
  ]
}
</script>`;
  const unifiedJsonLdTag = exactUserProvidedJsonLdScript;
  const exactIndexTitle = '<title>오브한의원 마곡점 | 뇌파검사·자율신경·신경정신 클리닉 (마곡나루역)</title>';
  const exactIndexDesc = '<meta name="description" content="마곡나루역 5번 출구, 전국 각지에서 찾는 습식 정량화 뇌파(QEEG) 기반 자율신경실조증·신경정신 중점 오브한의원 마곡점. 뇌 기능과 자율신경계 불균형을 정밀 분석하여 개인별 맞춤 한의학 치료를 제시합니다.">';
  const exactOgTitle = '<meta property="og:title" content="오브한의원 마곡점 | 뇌파검사·자율신경·신경정신 클리닉 (마곡나루역)"/>';
  const exactOgDesc = '<meta property="og:description" content="습식 정량화 뇌파(QEEG)로 뇌와 자율신경의 연결고리를 정밀 진단하는 오브한의원 마곡점입니다.">';

  const headEndIndex = indexHtml.indexOf('</head>');
  if (headEndIndex !== -1) {
    let headPart = indexHtml.slice(0, headEndIndex);
    const restPart = indexHtml.slice(headEndIndex);

    // Remove any previous JSON-LD scripts to avoid duplicates
    headPart = headPart.replace(/<script type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>\s*/gi, '');

    if (/<title>[^<]*<\/title>/i.test(headPart)) {
      headPart = headPart.replace(/<title>[^<]*<\/title>/i, exactIndexTitle);
    } else {
      headPart += '\n' + exactIndexTitle;
    }

    if (/<meta[^>]*name=["']description["'][^>]*>/i.test(headPart)) {
      headPart = headPart.replace(/<meta[^>]*name=["']description["'][^>]*>/i, exactIndexDesc);
    } else {
      headPart += '\n' + exactIndexDesc;
    }

    if (/<meta[^>]*property=["']og:title["'][^>]*>/i.test(headPart)) {
      headPart = headPart.replace(/<meta[^>]*property=["']og:title["'][^>]*>/i, exactOgTitle);
    } else {
      headPart += '\n' + exactOgTitle;
    }

    if (/<meta[^>]*property=["']og:description["'][^>]*>/i.test(headPart)) {
      headPart = headPart.replace(/<meta[^>]*property=["']og:description["'][^>]*>/i, exactOgDesc);
    } else {
      headPart += '\n' + exactOgDesc;
    }

    const exactOgSiteName = '<meta property="og:site_name" content="오브한의원 마곡점"/>';
    if (/<meta[^>]*property=["']og:site_name["'][^>]*>/i.test(headPart)) {
      headPart = headPart.replace(/<meta[^>]*property=["']og:site_name["'][^>]*>/i, exactOgSiteName);
    } else {
      headPart += '\n' + exactOgSiteName;
    }

    const exactOgImage = '<meta property="og:image" content="https://www.orbmed.co.kr/images/clinic/naver-qeeg-wide.webp"/>\n<meta property="og:image:width" content="1200"/>\n<meta property="og:image:height" content="630"/>\n<meta property="og:image:alt" content="오브한의원 마곡점 습식 정량화 뇌파(QEEG) 및 자율신경 검사"/>';
    if (/<meta[^>]*property=["']og:image["'][^>]*>/i.test(headPart)) {
      headPart = headPart.replace(/<meta[^>]*property=["']og:image["'][^>]*>/i, exactOgImage);
    } else {
      headPart += '\n' + exactOgImage;
    }

    const exactTwitterCard = '<meta name="twitter:card" content="summary_large_image"/>';
    if (/<meta[^>]*name=["']twitter:card["'][^>]*>/i.test(headPart)) {
      headPart = headPart.replace(/<meta[^>]*name=["']twitter:card["'][^>]*>/i, exactTwitterCard);
    } else {
      headPart += '\n' + exactTwitterCard;
    }

    const exactTwitterImage = '<meta name="twitter:image" content="https://www.orbmed.co.kr/images/clinic/naver-qeeg-wide.webp"/>';
    if (/<meta[^>]*name=["']twitter:image["'][^>]*>/i.test(headPart)) {
      headPart = headPart.replace(/<meta[^>]*name=["']twitter:image["'][^>]*>/i, exactTwitterImage);
    } else {
      headPart += '\n' + exactTwitterImage;
    }

    const exactMsValidation = '<meta name="msvalidate.01" content="6CF1DF202B7427F0C2F8CD31227BC282"/>';
    if (/<meta[^>]*name=["']msvalidate\.01["'][^>]*>/i.test(headPart)) {
      headPart = headPart.replace(/<meta[^>]*name=["']msvalidate\.01["'][^>]*>/i, exactMsValidation);
    } else {
      headPart += '\n' + exactMsValidation;
    }

    // Inject unified integrated JSON-LD at head top
    const headTagMatch = headPart.match(/<head[^>]*>/i);
    if (headTagMatch) {
      const insertPos = headPart.indexOf(headTagMatch[0]) + headTagMatch[0].length;
      headPart = headPart.slice(0, insertPos) + '\n' + unifiedJsonLdTag + headPart.slice(insertPos);
    } else {
      headPart = unifiedJsonLdTag + '\n' + headPart;
    }

    if (!headPart.includes('rel="icon"') && !headPart.includes('rel="shortcut icon"')) {
      const faviconHtml = [
        '<link rel="shortcut icon" href="/favicon.ico"/>',
        '<link rel="icon" type="image/x-icon" href="/favicon.ico"/>',
        '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png"/>',
        '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png"/>',
        '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"/>',
      ].join('\n');
      headPart += '\n' + faviconHtml;
    }

    indexHtml = headPart + '\n' + restPart;
    fs.writeFileSync(indexPath, indexHtml, 'utf8');
    console.log('[postbuild-cloudflare] Enforced title, description, and unified Schema.org @graph JSON-LD in index.html <head>');
  }
}

// 7.9 Enforce Title, Description, and Schema.org JSON-LD in autonomic-qeeg & qeeg pages
const autonomicQeegFiles = [
  path.join(clientDir, 'treatments', 'autonomic-qeeg.html'),
  path.join(clientDir, 'treatments', 'autonomic-qeeg', 'index.html'),
  path.join(clientDir, 'qeeg.html'),
  path.join(clientDir, 'qeeg', 'index.html'),
];

const exactAutonomicJsonLd = {
  "@context": "https://schema.org",
  "@type": "MedicalWebPage",
  "name": "오브한의원 마곡점 자율신경실조증 및 뇌파검사 클리닉",
  "url": "https://www.orbmed.co.kr/qeeg/",
  "about": {
    "@type": "MedicalCondition",
    "name": "자율신경실조증 (Dysautonomia)",
    "associatedAnatomy": {
      "@type": "AnatomicalStructure",
      "name": "자율신경계"
    }
  },
  "provider": {
    "@type": "MedicalClinic",
    "@id": "https://www.orbmed.co.kr/#clinic",
    "name": "오브한의원 마곡점",
    "url": "https://www.orbmed.co.kr/",
    "telephone": "+82-2-6959-5982"
  }
};
const autonomicJsonLdTag = `<script type="application/ld+json">\n${JSON.stringify(exactAutonomicJsonLd, null, 2)}\n</script>`;
const expectedTitleTag = '<title>마곡 자율신경실조증 치료·뇌파검사 클리닉 - 오브한의원 마곡점</title>';
const expectedDescContent = '오브한의원 마곡점의 정량화뇌파(QEEG) 및 자율신경 진단 시스템. 만성피로, 수면장애, 브레인포그, 가슴 두근거림 등 자율신경실조증의 근본 원인을 파악하고 맞춤 한약과 추나로 치료합니다.';

for (const filePath of autonomicQeegFiles) {
  if (fs.existsSync(filePath)) {
    let fileHtml = fs.readFileSync(filePath, 'utf8');

    // Remove any existing application/ld+json scripts to prevent duplicates
    fileHtml = fileHtml.replace(/<script type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>\s*/gi, '');

    const headEnd = fileHtml.indexOf('</head>');
    if (headEnd !== -1) {
      let head = fileHtml.slice(0, headEnd);
      const rest = fileHtml.slice(headEnd);

      // Title
      if (/<title>[^<]*<\/title>/i.test(head)) {
        head = head.replace(/<title>[^<]*<\/title>/i, expectedTitleTag);
      } else {
        head += '\n' + expectedTitleTag;
      }

      // Meta Description
      if (/<meta[^>]*name=["']description["'][^>]*>/i.test(head)) {
        head = head.replace(/<meta[^>]*name=["']description["'][^>]*>/i, `<meta name="description" content="${expectedDescContent}">`);
      } else {
        head += `\n<meta name="description" content="${expectedDescContent}">`;
      }

      // Insert exact single JSON-LD into <head>
      head += '\n' + autonomicJsonLdTag;

      fileHtml = head + rest;
      fs.writeFileSync(filePath, fileHtml, 'utf8');
      console.log(`[postbuild-cloudflare] Enforced title, description, and MedicalWebPage JSON-LD in: ${path.relative(rootDir, filePath)}`);
    }
  }
}

// 7.95 Enforce noindex, nofollow on all admin HTML files
const adminHtmlFiles = [
  path.join(clientDir, 'admin.html'),
  path.join(clientDir, 'admin', 'index.html'),
  path.join(clientDir, 'admin', 'columns.html'),
  path.join(clientDir, 'admin', 'columns', 'index.html'),
  path.join(clientDir, 'admin', 'analytics.html'),
  path.join(clientDir, 'admin', 'analytics', 'index.html'),
];

for (const f of adminHtmlFiles) {
  if (fs.existsSync(f)) {
    let html = fs.readFileSync(f, 'utf8');
    if (!/<meta[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex[^"']*["']/i.test(html)) {
      html = html.replace('</head>', '<meta name="robots" content="noindex, nofollow">\n<meta name="googlebot" content="noindex, nofollow">\n</head>');
      fs.writeFileSync(f, html, 'utf8');
      console.log(`[postbuild-cloudflare] Injected noindex, nofollow to ${path.relative(rootDir, f)}`);
    }
  }
}

// 7.97 English pages must declare lang="en" (root layout is Korean)
(function patchEnglishLang(dir) {
  const enDir = path.join(clientDir, 'en');
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const fp = path.join(d, entry.name);
      if (entry.isDirectory()) walk(fp);
      else if (entry.name.endsWith('.html')) {
        const html = fs.readFileSync(fp, 'utf8');
        if (html.includes('<html lang="ko">')) fs.writeFileSync(fp, html.replace('<html lang="ko">', '<html lang="en">'), 'utf8');
      }
    }
  };
  walk(enDir);
  const enHtml = path.join(clientDir, 'en.html');
  if (fs.existsSync(enHtml)) {
    const html = fs.readFileSync(enHtml, 'utf8');
    if (html.includes('<html lang="ko">')) fs.writeFileSync(enHtml, html.replace('<html lang="ko">', '<html lang="en">'), 'utf8');
  }
})();

// 8. Copy entire public/ directory directly into dist/client/
function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });

  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      if (srcPath !== dest && destPath !== src) {
        copyDirRecursive(srcPath, destPath);
      }
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

const publicDir = path.join(rootDir, 'public');
if (fs.existsSync(publicDir)) {
  copyDirRecursive(publicDir, clientDir);
  console.log('[postbuild-cloudflare] Copied all files and folders from public/ into dist/client/');
}

// 9. Mirror dist/client directly into dist/ root so users can upload EITHER 'dist' OR 'dist/client'
const clientEntries = fs.readdirSync(clientDir, { withFileTypes: true });
for (const entry of clientEntries) {
  const srcPath = path.join(clientDir, entry.name);
  const destPath = path.join(distDir, entry.name);
  if (entry.name === 'server' || entry.name === '.openai' || entry.name === 'client') continue;

  if (entry.isDirectory()) {
    copyDirRecursive(srcPath, destPath);
  } else {
    fs.copyFileSync(srcPath, destPath);
  }
}

// 9.5 Mirror dist/client directly into out/ directory as well so Cloudflare Pages configured with 'out' works seamlessly
const outDir = path.join(rootDir, 'out');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}
for (const entry of clientEntries) {
  const srcPath = path.join(clientDir, entry.name);
  const destPath = path.join(outDir, entry.name);
  if (entry.name === 'server' || entry.name === '.openai' || entry.name === 'client') continue;

  if (entry.isDirectory()) {
    copyDirRecursive(srcPath, destPath);
  } else {
    fs.copyFileSync(srcPath, destPath);
  }
}
console.log('[postbuild-cloudflare] Mirrored build output to out/ directory');

// 10. Verify that critical static files exist in dist/client
const requiredFiles = ['robots.txt', 'sitemap.xml', 'llms.txt', '_headers', '_routes.json', '_redirects'];
for (const file of requiredFiles) {
  const targetPath = path.join(clientDir, file);
  if (!fs.existsSync(targetPath)) {
    throw new Error(`[postbuild-cloudflare] Verification failed: dist/client/${file} does not exist!`);
  }
  const stat = fs.statSync(targetPath);
  console.log(`[postbuild-cloudflare] Verified: dist/client/${file} (${stat.size} bytes)`);
}

console.log('[postbuild-cloudflare] Successfully prepared dist and dist/client for Cloudflare Pages deployment!');
process.exit(0);

