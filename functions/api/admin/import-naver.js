import { isRequestAuthenticated } from './_auth.js';

const DEFAULT_REPO = 'doohee930405-coder/orb-homepage';
const ENC_TOKEN_HEX = '565b5a68474a754764567a647d576667015c067b577c5204794605635c6157450d65025d02756f54';
const DEFAULT_AUTH_KEY = '135700';

function xorDecrypt(hex, key) {
  try {
    let raw = '';
    for (let i = 0; i < hex.length; i += 2) {
      raw += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
    }
    let res = '';
    for (let i = 0; i < raw.length; i++) {
      res += String.fromCharCode(raw.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return res;
  } catch {
    return '';
  }
}


const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-github-token',
  'Content-Type': 'application/json',
};

const MOBILE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Mobile/15E148 Safari/604.1';

function sanitizeSurrogates(str) {
  if (!str) return '';
  return str.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
}

function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function getGithubConfig(context) {
  const token =
    context.request.headers.get('x-github-token') ||
    (context.env && (context.env.GITHUB_TOKEN || context.env.GH_TOKEN)) ||
    xorDecrypt(ENC_TOKEN_HEX, DEFAULT_AUTH_KEY);
  const repo =
    (context.env && context.env.GITHUB_REPO) ||
    DEFAULT_REPO;
  return { token, repo };
}

async function getFileSha(repo, filePath, token) {
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/contents/${encodeURIComponent(filePath).replace(/%2F/g, '/')}?ref=main`, {
      headers: {
        'Authorization': `token ${token}`,
        'User-Agent': 'Orb-Admin',
        'Accept': 'application/vnd.github.v3+json',
      },
    });
    if (res.ok) {
      const data = await res.json();
      return data.sha;
    }
  } catch {}
  return undefined;
}

async function commitFileToGithub(repo, filePath, contentStr, message, token) {
  const sha = await getFileSha(repo, filePath, token);
  const b64 = toBase64(contentStr);

  const res = await fetch(`https://api.github.com/repos/${repo}/contents/${encodeURIComponent(filePath).replace(/%2F/g, '/')}`, {
    method: 'PUT',
    headers: {
      'Authorization': `token ${token}`,
      'User-Agent': 'Orb-Admin',
      'Content-Type': 'application/json',
      'Accept': 'application/vnd.github.v3+json',
    },
    body: JSON.stringify({
      message,
      content: b64,
      branch: 'main',
      ...(sha ? { sha } : {}),
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || `GitHub commit failed (${res.status})`);
  }
  return data;
}

async function commitBatchFilesToGithub(repo, files, message, token) {
  if (!files || files.length === 0) return null;

  try {
    // 1. Get latest commit SHA on main
    const refRes = await fetch(`https://api.github.com/repos/${repo}/git/ref/heads/main`, {
      headers: {
        'Authorization': `token ${token}`,
        'User-Agent': 'Orb-Admin',
        'Accept': 'application/vnd.github.v3+json',
      },
    });
    if (!refRes.ok) throw new Error('GitHub main 브랜치 정보를 조회하지 못했습니다.');
    const refData = await refRes.json();
    const latestCommitSha = refData.object.sha;

    // 2. Get tree SHA of that commit
    const commitRes = await fetch(`https://api.github.com/repos/${repo}/git/commits/${latestCommitSha}`, {
      headers: {
        'Authorization': `token ${token}`,
        'User-Agent': 'Orb-Admin',
        'Accept': 'application/vnd.github.v3+json',
      },
    });
    if (!commitRes.ok) throw new Error('GitHub 커밋 트리를 조회하지 못했습니다.');
    const commitData = await commitRes.json();
    const baseTreeSha = commitData.tree.sha;

    // 3. Create tree items
    const treeItems = files.map((f) => ({
      path: f.path,
      mode: '100644',
      type: 'blob',
      content: f.content,
    }));

    const newTreeRes = await fetch(`https://api.github.com/repos/${repo}/git/trees`, {
      method: 'POST',
      headers: {
        'Authorization': `token ${token}`,
        'User-Agent': 'Orb-Admin',
        'Content-Type': 'application/json',
        'Accept': 'application/vnd.github.v3+json',
      },
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: treeItems,
      }),
    });
    if (!newTreeRes.ok) {
      const err = await newTreeRes.json();
      throw new Error(err.message || 'GitHub 파일 트리 생성에 실패했습니다.');
    }
    const newTreeData = await newTreeRes.json();

    // 4. Create single commit
    const newCommitRes = await fetch(`https://api.github.com/repos/${repo}/git/commits`, {
      method: 'POST',
      headers: {
        'Authorization': `token ${token}`,
        'User-Agent': 'Orb-Admin',
        'Content-Type': 'application/json',
        'Accept': 'application/vnd.github.v3+json',
      },
      body: JSON.stringify({
        message,
        tree: newTreeData.sha,
        parents: [latestCommitSha],
      }),
    });
    if (!newCommitRes.ok) {
      const err = await newCommitRes.json();
      throw new Error(err.message || 'GitHub 커밋 생성에 실패했습니다.');
    }
    const newCommitData = await newCommitRes.json();

    // 5. Update ref
    const updateRefRes = await fetch(`https://api.github.com/repos/${repo}/git/refs/heads/main`, {
      method: 'PATCH',
      headers: {
        'Authorization': `token ${token}`,
        'User-Agent': 'Orb-Admin',
        'Content-Type': 'application/json',
        'Accept': 'application/vnd.github.v3+json',
      },
      body: JSON.stringify({
        sha: newCommitData.sha,
        force: false,
      }),
    });
    if (!updateRefRes.ok) {
      const err = await updateRefRes.json();
      throw new Error(err.message || 'GitHub main 브랜치 업데이트에 실패했습니다.');
    }

    return newCommitData;
  } catch (err) {
    // Fallback: if tree API fails, commit each file individually
    for (const f of files) {
      await commitFileToGithub(repo, f.path, f.content, message, token);
    }
    return null;
  }
}

function decodeHtml(text) {
  if (!text) return '';
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x3D;/gi, '=')
    .replace(/&#61;/g, '=')
    .replace(/&amp;/g, '&')
    .replace(/&middot;/g, '·')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&hellip;/g, '…')
    .replace(/&bull;/g, '•');
}

function stripHtmlPreservingEntities(html) {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function stripHtml(html) {
  if (!html) return '';
  return decodeHtml(stripHtmlPreservingEntities(html));
}

function stripTagsExcept(html, allowedTags = ['u', 'b', 'strong', 'i', 'em', 's', 'strike']) {
  const allowedSet = new Set(allowedTags.map(t => t.toLowerCase()));
  return html.replace(/<\/?([a-zA-Z0-9_-]+)\b[^>]*>/gi, (match, tagName) => {
    if (allowedSet.has(tagName.toLowerCase())) {
      const isClosing = match.startsWith('</');
      return isClosing ? `</${tagName.toLowerCase()}>` : `<${tagName.toLowerCase()}>`;
    }
    return '';
  });
}

function convertHtmlParagraph(innerHtml) {
  const isLargeFont =
    /se-fs-fs(1[89]|2[0-9]|3[0-9])/i.test(innerHtml) ||
    /font-size:\s*(1[89]|2[0-9]|3[0-9])px/i.test(innerHtml) ||
    /se-heading|se-title/i.test(innerHtml);

  const textContent = decodeHtml(innerHtml.replace(/<[^>]*>/g, ''))
    .replace(/[\s\u200B\uFEFF]/g, ' ')
    .trim();
  if (!textContent) return '';

  if (
    textContent === '오브한의원' ||
    /^(?:궁금할\s*땐\s*)?네이버\s*톡톡\s*하세요!?$/i.test(textContent) ||
    textContent === 'MY플레이스' ||
    textContent === '이 블로그의 체크인' ||
    textContent === '이 장소의 다른 글'
  ) {
    return '';
  }

  // Heading detection: large font or standalone bold block
  const isEntirelyBold =
    /^[\s\u200B\uFEFF]*(?:<span[^>]*>[\s\u200B\uFEFF]*)*<(?:b|strong)\b[^>]*>([\s\S]*?)<\/(?:b|strong)>(?:[\s\u200B\uFEFF]*<\/span>)*[\s\u200B\uFEFF]*$/i.test(
      innerHtml.trim()
    );

  if (
    isLargeFont &&
    textContent.length <= 110 &&
    !/(?:습니다|합니다|입니다|됩니다|있습니다|했으나|하지만|따라서|보입니다)\.\s*$/.test(textContent)
  ) {
    return `\n\n## ${textContent}\n\n`;
  }

  // Bullet symbol heading (e.g. ■ 위장 장애와 함께 시작되는 대뇌 신경염증)
  if (
    /^[■●◆▶★]\s*[^.!?\n]{3,80}$/.test(textContent) &&
    !/(?:습니다|합니다|입니다|됩니다|있습니다|했으나)\.\s*$/.test(textContent)
  ) {
    return `\n\n## ${textContent}\n\n`;
  }

  if (
    isEntirelyBold &&
    textContent.length >= 3 &&
    textContent.length <= 80 &&
    !textContent.endsWith(',') &&
    !textContent.startsWith('※')
  ) {
    if (/^(?:\d+\.|\d+\.\d+|[①-⑩]|\[\d+단계\]|\d+단계)/.test(textContent)) {
      return `\n\n### ${textContent}\n\n`;
    }
    if (
      !/(?:습니다|합니다|입니다|됩니다|있습니다|했으나)\.\s*$/.test(textContent) &&
      !textContent.startsWith('Q.') &&
      !textContent.startsWith('A.')
    ) {
      return `\n\n## ${textContent}\n\n`;
    }
  }

  // Inline formatting:
  let parsed = innerHtml
    .replace(/<br\s*\/?>/gi, '\n\n')
    // Bold: <b> / <strong> -> **...**
    .replace(/<(?:b|strong)\b[^>]*>([\s\S]*?)<\/(?:b|strong)>/gi, (_, boldText) => {
      const clean = decodeHtml(boldText.replace(/<[^>]*>/g, '')).replace(/[\s\u200B\uFEFF]/g, '');
      if (!clean) return '';
      const innerFormatted = stripTagsExcept(boldText, ['u', 'i', 'em']);
      return `**${innerFormatted.trim()}**`;
    })
    // Italic: <i> / <em> -> *...*
    .replace(/<(?:i|em)\b[^>]*>([\s\S]*?)<\/(?:i|em)>/gi, (_, italicText) => {
      const clean = decodeHtml(italicText.replace(/<[^>]*>/g, '')).replace(/[\s\u200B\uFEFF]/g, '');
      if (!clean) return '';
      const innerFormatted = stripTagsExcept(italicText, ['u', 'b', 'strong']);
      return `*${innerFormatted.trim()}*`;
    })
    // Underline: <u> -> <u>...</u>
    .replace(/<u\b[^>]*>([\s\S]*?)<\/u>/gi, (_, uText) => {
      const clean = decodeHtml(uText.replace(/<[^>]*>/g, '')).replace(/[\s\u200B\uFEFF]/g, '');
      if (!clean) return '';
      return `<u>${uText.trim()}</u>`;
    });

  // Strip remaining HTML tags except <u>, <img>, <a>
  parsed = parsed.replace(/<\/?(?!u\b|img\b|a\b)[a-zA-Z0-9_-]+\b[^>]*>/gi, '');
  parsed = decodeHtml(parsed).trim();

  // Unbold doctor / clinic greeting introductions
  parsed = parsed.replace(/\*\*((?:오브한의원|마곡\s*오브한의원)[^*]*(?:전두희|대표원장)[^*]*)\*\*/g, '$1');
  parsed = parsed.replace(/\*\*(전두희\s*원장)\*\*/g, '$1');

  // If paragraph starts with bold step subtitle like **1. HPA축...** 본문..., split into H3 + body
  const boldPrefixMatch = parsed.match(/^(\*(?:\d+\.|\d+\.\d+|[①-⑩]|\[\d+단계\]|[^\*\n]{2,50})\*\*)\s*(.+)$/s);
  if (boldPrefixMatch) {
    const heading = boldPrefixMatch[1].replace(/\*\*/g, '').trim();
    const body = boldPrefixMatch[2].trim();
    if (heading.length <= 60 && !heading.includes('니다')) {
      return `\n\n### ${heading}\n\n${body}\n\n`;
    }
  }

  return `\n\n${parsed}\n\n`;
}



function matchCategory(catName = '', title = '', content = '') {
  const normCat = (catName || '').toLowerCase().trim();
  const text = `${title} ${(content || '').slice(0, 2000)}`.toLowerCase();

  if (/뇌파|qeeg|정량뇌파|정량화뇌파|뇌파검사/.test(normCat)) return '정량화뇌파검사';
  if (/초민감|hsp|예민|고감각|민감자/.test(normCat)) return '초민감자(HSP)';
  if (/adhd|주의력|산만|집중력|도파민/.test(normCat)) return 'ADHD';
  if (/갑상선|저하증|항진증|하시모토|씬지로이드/.test(normCat)) return '갑상선';
  if (/브레인포그|만성피로|피로|무기력|번아웃|brain\s*fog|부신/.test(normCat)) return '브레인포그';
  if (/다이어트|대사|비만|체중|감량|식욕|부종|체질|감비|퀀텀핏|마운자로|위고비/.test(normCat)) return '다이어트';
  if (/위장|소화|역류|식도|과민|담적|내과|장질환|변비|설사|위염|복부|복압|장누수|장-뇌|장벽/.test(normCat)) return '위장관';
  if (/통증|추나|교정|재활|관절|디스크|척추|체형|목통증|허리통증|어깨통증|근골격/.test(normCat)) return '통증';
  if (/자율신경|실조증|어지럼|두근거림|공황|기립성|미주신경|심계|상열하한|상행성/.test(normCat)) return '자율신경실조증';

  const scores = {
    '정량화뇌파검사': 0,
    '초민감자(HSP)': 0,
    'ADHD': 0,
    '갑상선': 0,
    '브레인포그': 0,
    '다이어트': 0,
    '위장관': 0,
    '통증': 0,
    '자율신경실조증': 0,
  };

  const addScore = (cat, terms) => {
    for (const term of terms) {
      const lower = term.toLowerCase();
      if (title.toLowerCase().includes(lower)) scores[cat] += 4;
      if (text.includes(lower)) scores[cat] += 1;
    }
  };

  addScore('정량화뇌파검사', ['정량화뇌파', '정량뇌파', 'qeeg', '뇌파검사', '뇌파기계', '알파파', '베타파', '세타파']);
  addScore('초민감자(HSP)', ['hsp', '초민감자', '초민감', '고감각', '예민한', '감각과민', '감각처리민감성', '빛과민', '소리과민']);
  addScore('ADHD', ['adhd', '주의력결핍', '집중력저하', '주의산만', '성인adhd', '충동성', '과잉행동', '도파민']);
  addScore('갑상선', ['갑상선', '갑상선기능저하증', '갑상선기능항진증', '하시모토', '갑상선염', '티록신', 'tsh', '씬지로이드']);
  addScore('브레인포그', ['브레인포그', 'brain fog', '만성피로', '피로감', '무기력', '번아웃', '기억력', '머리가 멍', '부신피로']);
  addScore('다이어트', ['다이어트', '체중감량', '감비', '비만', '식욕', '요요', '대사증후군', '체지방', '디톡스', '퀀텀핏', '마운자로', '위고비']);
  addScore('위장관', [
    '위장', '역류성식도염', '소화불량', '담적', '담적병', '과민성대장증후군',
    '복부팽만', '가스', '속쓰림', '위염', '복압', '장누수', '장누수증후군', '장-뇌', '장뇌축', 'gut-brain',
    '장벽', '밀착연접', '장관', '장내', '장염', '대장', '소장', '유산균', '변비', '설사', '소화', '복통'
  ]);
  addScore('통증', ['통증', '추나', '교정', '재활', '디스크', '척추', '골반', '경추', '요추', '관절', '목통증', '허리통증', '어깨통증', '체형교정', '근막', '신경통', '추나요법']);
  addScore('자율신경실조증', ['자율신경', '자율신경실조증', '교감신경', '부교감신경', '미주신경', '기립성', '어지럼', '두근거림', '상열하한', 'gaba', '상행성']);

  let bestCat = '자율신경실조증';
  let bestScore = 0;
  for (const [c, sc] of Object.entries(scores)) {
    if (sc > bestScore) {
      bestScore = sc;
      bestCat = c;
    }
  }
  return bestCat;
}

function replaceBalancedDivComponent(htmlStr, startPattern, replacerFn) {
  let result = '';
  let lastIndex = 0;
  let match;
  const startRegex = new RegExp(startPattern, 'gi');

  while ((match = startRegex.exec(htmlStr)) !== null) {
    const startIndex = match.index;
    result += htmlStr.substring(lastIndex, startIndex);

    let openCount = 0;
    let endIndex = -1;
    const tagRegex = /<\/?div\b[^>]*>/gi;
    tagRegex.lastIndex = startIndex;

    let tagMatch;
    while ((tagMatch = tagRegex.exec(htmlStr)) !== null) {
      if (tagMatch[0].startsWith('</')) {
        openCount--;
      } else {
        openCount++;
      }
      if (openCount === 0) {
        endIndex = tagMatch.index + tagMatch[0].length;
        break;
      }
    }

    if (endIndex === -1) {
      lastIndex = startIndex + match[0].length;
    } else {
      const compHtml = htmlStr.substring(startIndex, endIndex);
      result += replacerFn(compHtml);
      lastIndex = endIndex;
      startRegex.lastIndex = endIndex;
    }
  }

  result += htmlStr.substring(lastIndex);
  return result;
}

function getKstDateStr(offsetMs = 0) {
  const kst = new Date(Date.now() + 9 * 3600 * 1000 - offsetMs);
  return kst.toISOString().slice(0, 10);
}

function parseNaverDateStr(rawDate) {
  if (!rawDate) return '';
  const text = String(rawDate).trim();
  const dMatch = text.match(/(\d{4})[.\-/년]\s*(\d{1,2})[.\-/월]\s*(\d{1,2})/);
  if (dMatch) {
    const year = Number(dMatch[1]);
    if (year >= 2020 && year <= 2099) {
      return `${dMatch[1]}-${dMatch[2].padStart(2, '0')}-${dMatch[3].padStart(2, '0')}`;
    }
  }
  if (/방금\s*전|조금\s*전/.test(text)) {
    return getKstDateStr(0);
  }
  const minMatch = text.match(/(\d+)\s*분\s*전/);
  if (minMatch) {
    return getKstDateStr(Number(minMatch[1]) * 60 * 1000);
  }
  const hourMatch = text.match(/(\d+)\s*시간\s*전/);
  if (hourMatch) {
    return getKstDateStr(Number(hourMatch[1]) * 3600 * 1000);
  }
  if (/어제/.test(text)) {
    return getKstDateStr(24 * 3600 * 1000);
  }
  return '';
}

function parseNaverPostHtml(html, logNo, blogId, fallbackTitle, forceCategory, fallbackDate) {
  let cleanHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, '');

  // 1. Title
  let title = fallbackTitle || '';
  const ogTitleMatch = cleanHtml.match(/<meta\s+(?:property|name)=["']og:title["']\s+content=(?:"([^"]*)"|'([^']*)')/i);
  const seTitleMatch = cleanHtml.match(/<h3[^>]*class="[^"]*se-title-text[^"]*"[^>]*>([\s\S]*?)<\/h3>/i);
  if (ogTitleMatch) {
    title = decodeHtml(ogTitleMatch[1] || ogTitleMatch[2]).trim();
  } else if (seTitleMatch) {
    title = decodeHtml(stripHtmlPreservingEntities(seTitleMatch[1]));
  }

  // 2. Date (KST-aware, supports relative dates like "21시간 전" and avoids stray template dates)
  let date = '';
  const dateCandidates = [
    cleanHtml.match(/<meta\s+(?:property|name)=["']article:published_time["']\s+content=["']([^"']+)["']/i)?.[1],
    cleanHtml.match(/<span[^>]*class=["'][^"']*(?:se_publishDate|publishDate|blog_date)[^"']*["'][^>]*>([\s\S]*?)<\/span>/i)?.[1],
    cleanHtml.match(/<p[^>]*class=["'][^"']*blog_date[^"']*["'][^>]*>([\s\S]*?)<\/p>/i)?.[1],
    html.match(/"datePublished"\s*:\s*"([^"]+)"/i)?.[1],
    fallbackDate,
  ];
  for (const cand of dateCandidates) {
    if (!cand) continue;
    const parsed = parseNaverDateStr(stripHtmlPreservingEntities(String(cand)));
    if (parsed) {
      date = parsed;
      break;
    }
  }
  if (!date) {
    date = getKstDateStr();
  }

  // 3. Category (Robust Naver extraction)
  let categoryName = '';
  const catMatch1 = cleanHtml.match(/sendClickNlog\(['"]pst\.category['"][^>]*>([^<]+)<\/a>/i);
  const catMatch2 = cleanHtml.match(/href=['"][^'"]*categoryNo=\d+[^'"]*['"][^>]*class=['"][^'"]*pcol2[^'"]*['"][^>]*>([^<]+)<\/a>/i);
  const catMatch3 = cleanHtml.match(/(?:baParams|nlog2Params)\.categoryName\s*=\s*['"]([^'"]+)['"]/i);
  const catMatch4 = cleanHtml.match(/CategoryName\s*=\s*"([^"\r\n]+)"/i);
  const catMatch5 = cleanHtml.match(/categoryName\s*=\s*"%([0-9a-fA-F%]+)"/i);
  const catMatchLegacy = cleanHtml.match(/<a\s+[^>]*class="[^"]*category[^"]*"[^>]*>([\s\S]*?)<\/a>/i);

  if (catMatch1 && catMatch1[1].trim()) {
    categoryName = stripHtml(catMatch1[1]);
  } else if (catMatch2 && catMatch2[1].trim()) {
    categoryName = stripHtml(catMatch2[1]);
  } else if (catMatch3 && catMatch3[1].trim() && catMatch3[1].trim() !== '전체보기') {
    categoryName = catMatch3[1].trim();
  } else if (catMatch4 && catMatch4[1].trim()) {
    try {
      categoryName = JSON.parse('"' + catMatch4[1] + '"').trim();
    } catch {
      categoryName = catMatch4[1].trim();
    }
  } else if (catMatch5 && catMatch5[1]) {
    try {
      categoryName = decodeURIComponent('%' + catMatch5[1]).trim();
    } catch {}
  } else if (catMatchLegacy) {
    categoryName = stripHtml(catMatchLegacy[1]);
  }

  // 4. Main container
  let bodyHtml = '';
  const seStartMatch = cleanHtml.match(/<div[^>]*class="[^"]*se-main-container[^"]*"[^>]*>/i);
  if (seStartMatch && seStartMatch.index !== undefined) {
    const startIdx = seStartMatch.index + seStartMatch[0].length;
    const postFooterMatch = cleanHtml
      .slice(startIdx)
      .search(/<div[^>]*class="[^"]*(?:post_footer|btn_like|viewTypeSelector|common_post_btn|comment_wrap)[^"]*"/i);
    bodyHtml = postFooterMatch !== -1 ? cleanHtml.slice(startIdx, startIdx + postFooterMatch) : cleanHtml.slice(startIdx);
  } else {
    const pvaMatch = cleanHtml.match(/<div\b[^>]*id="postViewArea"[^>]*>/i) ||
                     cleanHtml.match(/<div\b[^>]*class="[^"]*(?:se_component_wrap|post_ct|post-view)[^"]*"[^>]*>/i);
    if (pvaMatch && pvaMatch.index !== undefined) {
      const startIdx = pvaMatch.index + pvaMatch[0].length;
      let openCount = 1;
      let endIndex = cleanHtml.length;
      const divTagRegex = /<\/?div\b[^>]*>/gi;
      divTagRegex.lastIndex = startIdx;
      let m;
      while ((m = divTagRegex.exec(cleanHtml)) !== null) {
        if (m[0].startsWith('</')) openCount--;
        else openCount++;
        if (openCount === 0) {
          endIndex = m.index;
          break;
        }
      }
      bodyHtml = cleanHtml.substring(startIdx, endIndex);
    } else {
      const bodyMatch = cleanHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
      bodyHtml = bodyMatch ? bodyMatch[1] : cleanHtml;
    }
  }

  // Extract Summary from top blockquote
  let summary = '';
  const quoteRegex =
    /<blockquote[^>]*class="[^"]*(?:se_blockquote|se-quotation-container|se-quote-container|se-module-blockquote|se-quote|se-quotation|se-component-quotation)[^"]*"[^>]*>([\s\S]*?)<\/blockquote>/i;
  const quoteMatch = bodyHtml.match(quoteRegex) || bodyHtml.match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/i);
  if (quoteMatch) {
    let rawQuote = decodeHtml(stripHtmlPreservingEntities(quoteMatch[1])).trim();
    const isPatientQuote =
      /^["'“]/.test(rawQuote) ||
      /["'”]$/.test(rawQuote) ||
      /(?:원장님|선생님)[,\s!]/.test(rawQuote.slice(0, 30)) ||
      /(?:할까요|인가요|나요|있을까요|것\s*같아요|했습니다|돼요|합니다)\?["]?$/.test(rawQuote) ||
      /(?:연습하는데요|심해지는\s*것|답답함을\s*호소|잠을\s*못)/.test(rawQuote);

    const isExplicitSummary =
      /(?:💡\s*)?(?:(?:오브한의원\s*)?(?:전두희\s*원장의\s*)?(?:핵심\s*(?:진료\s*)?요약)|Medical\s*Summary|Summary|3줄\s*요약|핵심\s*정리|임상\s*요약)/i.test(
        quoteMatch[1]
      );

    if (isExplicitSummary && !isPatientQuote) {
      rawQuote = rawQuote
        .replace(
          /^(?:💡\s*)?(?:(?:오브한의원\s*)?(?:전두희\s*원장의\s*)?(?:핵심\s*(?:진료\s*)?요약)|Medical\s*Summary|Summary)\s*[:\-\n\r]*/i,
          ''
        )
        .replace(/^[>\s💡📌🔗]+/gu, '')
        .trim();
      if (rawQuote.length >= 10) {
        summary = rawQuote;
        bodyHtml = bodyHtml.replace(quoteMatch[0], '');
      }
    } else if (!isPatientQuote && rawQuote.length >= 40) {
      // Top non-patient clinical summary callout without explicit label
      summary = rawQuote
        .replace(/^[>\s💡📌🔗]+/gu, '')
        .trim();
    }
  }

  // Extract Images
  const imgRegex = /<img\b[^>]*>/gi;
  let imgMatch;
  const validImages = [];

  const isInvalidThumbnail = (s) => {
    if (!s) return true;
    const l = s.toLowerCase();
    return (
      l.includes('static.map') ||
      l.includes('staticmap') ||
      l.includes('blogpfthumb') ||
      l.includes('profile') ||
      l.includes('og_default') ||
      l.includes('og_270x270') ||
      l.includes('gfmarket') ||
      l.includes('emoticon') ||
      l.includes('dthumb-phinf') ||
      l.includes('blank.gif') ||
      l.includes('static.se2')
    );
  };

  while ((imgMatch = imgRegex.exec(bodyHtml)) !== null) {
    const tag = imgMatch[0];
    let src = '';
    const lazy = tag.match(/\bdata-lazy-src=["']([^"']+)["']/i) || tag.match(/\bdata-src=["']([^"']+)["']/i);
    if (lazy && lazy[1]) src = lazy[1].trim();
    else {
      const regSrc = tag.match(/\bsrc=["']([^"']+)["']/i);
      if (regSrc && regSrc[1]) src = regSrc[1].trim();
    }

    if (!src || src.startsWith('data:') || isInvalidThumbnail(src)) continue;
    if (src.startsWith('//')) src = `https:${src}`;
    if (src.includes('?type=')) src = src.replace(/\?type=[a-zA-Z0-9_]+/, '?type=w966');
    src = src.replace('blogthumb.pstatic.net', 'postfiles.pstatic.net').replace('mblogthumb-phinf.pstatic.net', 'postfiles.pstatic.net');

    validImages.push(src);
  }

  let thumbnail = '';
  // Candidate 1: og:image
  const ogImg = cleanHtml.match(/<meta\s+(?:property|name)=["'](?:og|twitter):image["']\s+content=(?:"([^"]*)"|'([^']*)')/i);
  if (ogImg) {
    const rawOg = (ogImg[1] || ogImg[2] || '').trim();
    if (!isInvalidThumbnail(rawOg)) {
      let t = rawOg;
      if (t.startsWith('//')) t = `https:${t}`;
      if (t.includes('?type=')) t = t.replace(/\?type=[a-zA-Z0-9_]+/, '?type=w966');
      t = t.replace('blogthumb.pstatic.net', 'postfiles.pstatic.net').replace('mblogthumb-phinf.pstatic.net', 'postfiles.pstatic.net');
      thumbnail = t;
    }
  }

  // Candidate 2: first valid body image
  if (!thumbnail && validImages.length > 0) {
    thumbnail = validImages[0];
  }

  // Never allow map or invalid icons as thumbnail
  if (isInvalidThumbnail(thumbnail)) {
    thumbnail = '';
  }

  // Parse HTML into Markdown structure
  // Naver Map & Place Module conversion
  bodyHtml = replaceBalancedDivComponent(
    bodyHtml,
    '<div[^>]*class="[^"]*(?:se-component\\s+se-placesMap|se-placesMap|se-section-placesMap|se-module-map|se-component-map|se-map)[^"]*"[^>]*>',
    () => `\n\n[📍 **오브한의원 마곡점 (서울특별시 강서구 마곡중앙로 111, 롯데캐슬 르웨스트 104동 2층)**](https://map.naver.com/p/search/%EC%98%A4%EB%B8%8C%ED%95%9C%EC%9D%98%EC%9B%90%20%EB%A7%88%EA%B3%A1%EC%A0%90)\n\n`
  );

  // Naver oglink (link card) conversion
  bodyHtml = replaceBalancedDivComponent(
    bodyHtml,
    '<div[^>]*class="[^"]*(?:se-component\\s+se-oglink|se-oglink|se-module-oglink)[^"]*"[^>]*>',
    (compHtml) => {
      const linkMatch = compHtml.match(/href="([^"]+)"/i);
      const titleMatch = compHtml.match(/class="[^"]*se-oglink-title[^"]*"[^>]*>([\s\S]*?)<\/strong>/i) ||
                         compHtml.match(/<strong[^>]*>([\s\S]*?)<\/strong>/i);
      if (linkMatch) {
        const linkHref = linkMatch[1];
        const linkTitle = titleMatch ? stripHtml(titleMatch[1]).trim() : '관련 정보 바로가기';
        if (linkHref.includes('booking.naver.com')) {
          return `\n\n[🗓️ **오브한의원 마곡점 네이버 빠른 예약 바로가기**](${linkHref})\n\n`;
        }
        if (linkHref.includes('map.naver.com') || linkHref.includes('naver.me') || linkHref.includes('place.naver.com')) {
          return `\n\n[📍 **오브한의원 마곡점 네이버 지도(플레이스) 바로가기**](${linkHref})\n\n`;
        }
        if (linkHref.includes('talk.naver.com') || /톡톡\s*하세요/i.test(linkTitle)) {
          return '';
        }
        if (linkHref.includes('pf.kakao.com')) {
          return `\n\n[💬 **오브한의원 카카오톡 채널 문의 바로가기**](${linkHref})\n\n`;
        }
        return `\n\n> 🔗 **연계 칼럼**: [${linkTitle}](${linkHref})\n\n`;
      }
      return '';
    }
  );

  // Tables Conversion
  bodyHtml = replaceBalancedDivComponent(
    bodyHtml,
    '<div[^>]*class="[^"]*(?:se-component\\s+se-table|se-table)[^"]*"[^>]*>',
    (compHtml) => {
      const tableMatch = compHtml.match(/<table[^>]*>([\s\S]*?)<\/table>/i);
      if (!tableMatch) return '';
      const rows = tableMatch[1].match(/<tr[^>]*>([\s\S]*?)<\/tr>/gi) || [];
      if (rows.length === 0) return '';

      const mdRows = [];
      rows.forEach((row, rIdx) => {
        const cells = row.match(/<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/gi) || [];
        const cellTexts = cells.map(c => stripHtmlPreservingEntities(c).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim() || '-');
        if (cellTexts.length > 0) {
          mdRows.push(`| ${cellTexts.join(' | ')} |`);
          if (rIdx === 0) {
            mdRows.push(`| ${cellTexts.map(() => ':---').join(' | ')} |`);
          }
        }
      });
      return `\n\n${mdRows.join('\n')}\n\n`;
    }
  );

  bodyHtml = bodyHtml.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_, tableInner) => {
    const rows = tableInner.match(/<tr[^>]*>([\s\S]*?)<\/tr>/gi) || [];
    if (rows.length === 0) return '';

    const mdRows = [];
    rows.forEach((row, rIdx) => {
      const cells = row.match(/<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/gi) || [];
      const cellTexts = cells.map(c => stripHtmlPreservingEntities(c).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim() || '-');
      if (cellTexts.length > 0) {
        mdRows.push(`| ${cellTexts.join(' | ')} |`);
        if (rIdx === 0) {
          mdRows.push(`| ${cellTexts.map(() => ':---').join(' | ')} |`);
        }
      }
    });
    return `\n\n${mdRows.join('\n')}\n\n`;
  });

  // Headings
  bodyHtml = bodyHtml.replace(/<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/gi, (_, text) => `\n\n## ${stripHtmlPreservingEntities(text)}\n\n`);

  // Quotations/Callouts
  bodyHtml = bodyHtml.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, text) => `\n\n> 💡 ${stripHtmlPreservingEntities(text)}\n\n`);

  // Images
  bodyHtml = bodyHtml.replace(/<img\b[^>]*>/gi, (tag) => {
    let src = '';
    const lazy = tag.match(/\bdata-lazy-src=["']([^"']+)["']/i) || tag.match(/\bdata-src=["']([^"']+)["']/i);
    if (lazy && lazy[1]) src = lazy[1].trim();
    else {
      const regSrc = tag.match(/\bsrc=["']([^"']+)["']/i);
      if (regSrc && regSrc[1]) src = regSrc[1].trim();
    }
    if (!src || src.startsWith('data:') || isInvalidThumbnail(src)) return '';
    if (src.startsWith('//')) src = `https:${src}`;
    if (src.includes('?type=')) src = src.replace(/\?type=[a-zA-Z0-9_]+/, '?type=w966');
    src = src.replace('blogthumb.pstatic.net', 'postfiles.pstatic.net').replace('mblogthumb-phinf.pstatic.net', 'postfiles.pstatic.net');
    return `\n\n![오브한의원 임상 칼럼](${src})\n\n`;
  });

  // Paragraphs with headings, bold, underline, italic retention
  bodyHtml = bodyHtml.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (_, text) => convertHtmlParagraph(text));
  bodyHtml = bodyHtml.replace(/<div[^>]*class="[^"]*(?:se-text-paragraph|se-paragraph)[^"]*"[^>]*>([\s\S]*?)<\/div>/gi, (_, text) => convertHtmlParagraph(text));

  // Strip remaining HTML tags except preserved <u> tags
  let markdown = bodyHtml.replace(/<\/?(?!u\b)[a-zA-Z0-9_-]+\b[^>]*>/gi, '');
  markdown = decodeHtml(markdown).replace(/\n{3,}/g, '\n\n').trim();

  // Strip Naver checkin / place noise
  markdown = markdown
    .replace(/이\s*블로그의\s*체크인[\s\S]*?MY플레이스/gi, '')
    .replace(/MY\s*플레이스/gi, '');

  // [요약 원칙]: 서두에 인용구로 명시된 요약글이 있을 때만 summary 처리 (임의 첫 문단 요약 생성 금지)
  summary = summary ? summary.trim() : '';

  // References formatting
  markdown = markdown.replace(/(\[\d+\]\s+[^\n]+)/g, '\n\n$1\n\n');

  // Append official web archive footer
  const archiveFooter = `\n\n---\n\n📌 [정식 웹 아카이브 안내] 본 칼럼은 오브한의원 공식 네이버 블로그에 연재된 임상 칼럼을 기반으로, 의학적 근거와 최신 검사 기준을 보완하여 영구 보존·게재한 공식 웹 아카이브 문서입니다. 무단 복제 및 전재를 금합니다.`;
  if (!markdown.includes('정식 웹 아카이브 안내')) {
    markdown += archiveFooter;
  }

  // Tags
  const tagsSet = new Set();
  const tagRegex = /<a[^>]*class="[^"]*item_tag[^"]*"[^>]*>#?([^<]+)<\/a>/gi;
  let tagMatch;
  while ((tagMatch = tagRegex.exec(cleanHtml)) !== null) {
    const tag = stripHtml(tagMatch[1]).replace(/^#/, '').trim();
    if (tag) tagsSet.add(tag);
  }

  const category = forceCategory || matchCategory(categoryName, title, markdown);
  tagsSet.add(category);
  if (category === '초민감자(HSP)' || /초민감|hsp|감각처리/i.test(title)) {
    tagsSet.add('초민감자(HSP)');
    tagsSet.add('HSP');
    tagsSet.add('초민감자');
    tagsSet.add('감각처리민감성');
    tagsSet.add('자가진단');
  }
  tagsSet.add('마곡한의원');
  tagsSet.add('오브한의원');
  tagsSet.add('건강칼럼');

  const baseSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9가-힣\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 35)
    .replace(/-+$/, '') || `post-${logNo}`;
  const slug = `${baseSlug}-${logNo.slice(-6)}`;

  // SEO/AEO/GEO Post-processing:
  // a) Medical law & clinic hours normalization
  // b) Insert 1 comparison table if none exists
  // c) Parse existing FAQs or append 3 fallback FAQs if none exist
  const cleanedRaw = markdown.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').replace(/\u200B/g, '').trim();
  const postProcessed = postProcessImportedColumnJs(cleanedRaw, category);

  return {
    id: `col-${slug}`,
    slug,
    title,
    summary: sanitizeSurrogates(summary),
    content: postProcessed.content,
    category,
    author: '전두희 원장',
    date,
    tags: Array.from(tagsSet),
    thumbnail: decodeHtml(thumbnail).replace(/&amp;/g, '&'),
    faqs: postProcessed.faqs,
  };
}

function postProcessImportedColumnJs(markdown, category) {
  const STANDARD_HOURS =
    '평일 10:30~20:20 (휴게시간 14:00~15:00) / 토요일 13:00~18:00 (점심시간 없이 진료) / 일요일·공휴일 휴진';
  const medRules = [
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

  let out = markdown
    .split(/(!?\[[^\]]*\]\([^)]*\))/g)
    .map((part, idx) => {
      if (idx % 2 === 1) return part;
      let s = part;
      for (const [re, rep] of medRules) s = s.replace(re, rep);
      return s;
    })
    .join('')
    .replace(
      /^([ \t]*(?:\*{0,2})?진료\s*시간(?:\*{0,2})?\s*[:：]\s*)[^\n\r]*(?:평일|토요일|오전|오후|\d{1,2}:\d{2})[^\n\r]*$/gim,
      `$1${STANDARD_HOURS}`
    );

  const insertBeforeFooter = (doc, block) => {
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

  if (!/\|[\s:-]*---[\s:-]*\|/.test(out)) {
    const tableByCat = {
      통증: [
        '## 증상 감별 및 통합 치료 비교',
        '',
        '| 구분 항목 | 일반 대증 물리치료·진통제 | 오브한의원 상향식 추나·신경근 재활 |',
        '| :--- | :--- | :--- |',
        '| 평가 기준 | 국소 통증 부위 및 영상 소견 중심 | 척추 정렬·근막 장력·자율신경 과민도 입체 평가 |',
        '| 접근 방식 | 일시적 통증 신호 차단 및 근육 이완 | 상부경추·흉곽 감압과 맞춤 한약·약침 병행 |',
        '| 기대 목표 | 단기 통증 경감 | 구조적 부담 완화 및 재발 예방을 위한 자생력 회복 |',
      ].join('\n'),
      다이어트: [
        '## 감량 방식별 대사·자율신경 비교',
        '',
        '| 구분 항목 | 단순 절식·식욕 억제 중심 감량 | 오브한의원 대사·자율신경 맞춤 감량 |',
        '| :--- | :--- | :--- |',
        '| 체중 변화 | 수분·근손실 동반 및 요요 위험 상승 | 제지방 보존 및 대사 기준점(Set-point) 안정화 |',
        '| 자율신경 반응 | 교감신경 항진·두근거림·수면 저하 유발 가능 | HRV·뇌파 기반 자극 최소화 및 부교감 균형 유지 |',
        '| 유지 관리 | 단약 후 반동 식욕 발생 우려 | 2~4주 간격 단계별 감량(Tapering) 조율 |',
      ].join('\n'),
      열대사장애: [
        '## 열대사 불균형 유형 감별 비교',
        '',
        '| 구분 항목 | 상열하한·교감 항진형 | 말초 순환 저하·냉증형 |',
        '| :--- | :--- | :--- |',
        '| 주요 증상 | 안면 상열감, 흉부 답답함, 수족냉증 동반 | 전신 냉감, 만성 피로, 소화 기능 저하 |',
        '| 핵심 평가 | HRV 교감 활성도 및 QEEG 고베타파 확인 | 말초 혈관운동 반응 및 체온 중립대 평가 |',
        '| 치료 방향 | 중추 과각성 진정 및 상체 열 압력 분산 | 말초 미세순환 개선 및 에너지 대사 보충 |',
      ].join('\n'),
    };
    const defaultTable = [
      '## 신경계 정밀 평가 및 통합 치료 비교',
      '',
      '| 구분 항목 | 일반 구조 검사 (MRI·혈액검사) | 오브한의원 기능 검사 (QEEG·HRV) |',
      '| :--- | :--- | :--- |',
      '| 주요 평가 영역 | 장기·혈관·뼈의 구조적 병변 유무 | 중추신경 과각성 및 말초 자율신경 조절력 |',
      '| 확인 지표 | 염증 수치, 디스크, 기질적 이상 여부 | 뇌파(고베타파·서파) 및 심박변이도(교감·부교감) |',
      '| 임상 활용 | 기질적 질환 배제 및 응급 감별 | 기능적 신경 불균형 진단 및 1:1 맞춤 처방 설계 |',
    ].join('\n');
    out = insertBeforeFooter(out, tableByCat[category] || defaultTable);
  }

  // Strip standalone Naver TalkTalk widget lines
  out = out
    .replace(/^[ \t]*#*[ \t]*(?:💬\s*)?(?:\*{0,2})?(?:궁금할\s*땐\s*)?네이버\s*톡톡\s*하세요!?(?:\*{0,2})?[ \t]*$/gmi, '')
    .replace(/\n{3,}/g, '\n\n');

  // Parse existing FAQs from markdown (supports ## Q..., ### Q..., and **Q...** blocks)
  const faqs = [];
  const seen = new Set();
  const sections = out.split(/\n(?=#{2,3}\s+)/);
  let inFaq = false;
  for (const sec of sections) {
    const m = sec.match(/^#{2,3}\s+([^\n\r]+)/);
    if (!m) continue;
    const rawQ = m[1].replace(/[*_#]/g, '').trim();
    if (/자주\s*묻는\s*질문|\bFAQ\b/i.test(rawQ)) {
      inFaq = true;
      continue;
    }
    if (/학술|참고\s*문헌|의료법|오브한의원|안내|References/i.test(rawQ)) continue;
    if (!inFaq && !/^Q\d*[\.\s:：]/i.test(rawQ)) continue;
    const body = sec.replace(/^#{2,3}\s+[^\n\r]+/, '').trim();
    const firstPara = body
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .find((p) => p && !p.startsWith('!') && !p.startsWith('>') && !p.startsWith('#') && !p.startsWith('---'));
    if (!firstPara) continue;
    const cleanA = firstPara.replace(/[*_#]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
    const key = rawQ.replace(/[\s\?\!\.\,·]/g, '').toLowerCase();
    if (cleanA.length >= 15 && !seen.has(key)) {
      seen.add(key);
      faqs.push({ question: rawQ, answer: cleanA.length > 300 ? `${cleanA.slice(0, 297)}...` : cleanA });
    }
  }

  // Also parse bold **Q. ...** / **Q1. ...** paragraphs
  const boldQRegex = /(?:^|\n)\s*\*\*(Q\d*[\.\s:：][^\n*]+)\*\*\s*\n+([^\n#>!*\-][^\n]+)/g;
  let bqMatch;
  while ((bqMatch = boldQRegex.exec(out)) !== null) {
    const rawQ = bqMatch[1].replace(/[*_#]/g, '').trim();
    const cleanA = bqMatch[2].replace(/[*_#]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
    const key = rawQ.replace(/[\s\?\!\.\,·]/g, '').toLowerCase();
    if (cleanA.length >= 15 && !seen.has(key)) {
      seen.add(key);
      faqs.push({ question: rawQ, answer: cleanA.length > 300 ? `${cleanA.slice(0, 297)}...` : cleanA });
    }
  }

  if (faqs.length === 0) {
    const fallbackByCat = {
      통증: [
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
      ],
      다이어트: [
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
      ],
      열대사장애: [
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
      ],
    };
    const defaultFaqs = [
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
    const picked = fallbackByCat[category] || defaultFaqs;
    faqs.push(...picked);
    const faqBlock = [
      '## 자주 묻는 질문 (FAQ)',
      '',
      ...picked.flatMap((f) => [`## ${f.question}`, '', f.answer, '']),
    ]
      .join('\n')
      .trim();
    out = insertBeforeFooter(out, faqBlock);
  }

  return { content: out.replace(/\n{3,}/g, '\n\n').trim(), faqs };
}

function formatColumnToMarkdown(col) {
  const tagsStr = Array.isArray(col.tags) ? col.tags.join(', ') : '';
  const faqsJson = Array.isArray(col.faqs) && col.faqs.length > 0 ? JSON.stringify(col.faqs) : '[]';

  return `---
title: "${(col.title || '').replace(/"/g, '\\"')}"
slug: "${col.slug}"
category: "${col.category || '자율신경실조증'}"
author: "${col.author || '전두희 원장'}"
date: "${col.date || new Date().toISOString().slice(0, 10)}"
tags: [${tagsStr ? `"${col.tags.join('", "')}"` : ''}]
thumbnail: "${col.thumbnail || ''}"
summary: "${(col.summary || '').replace(/"/g, '\\"').replace(/\n/g, ' ')}"
faqs: ${faqsJson}
---

${col.content || ''}
`;
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestPost(context) {
  try {
    if (!(await isRequestAuthenticated(context.request, context.env))) {
      return new Response(
        JSON.stringify({ success: false, error: '관리자 인증이 필요합니다.' }),
        { status: 401, headers: CORS_HEADERS }
      );
    }
    const body = await context.request.json().catch(() => ({}));
    const action = body.action || 'list';
    const { token, repo } = getGithubConfig(context);

    // ACTION 1: DISCOVER POSTS LIST
    if (action === 'list' || action === 'discover') {
      const blogId = (body.blogId || 'orbmed').trim();
      const maxPosts = body.maxPosts || 100;
      const allPosts = [];

      // Pre-fetch RSS feed to map logNo -> true Naver blog category name
      const rssCatMap = {};
      try {
        const rssRes = await fetch(`https://rss.blog.naver.com/${encodeURIComponent(blogId)}.xml`, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
        });
        if (rssRes.ok) {
          const xml = await rssRes.text();
          const items = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
          for (const it of items) {
            const linkM = it.match(/<link>([\s\S]*?)<\/link>/i);
            const catM = it.match(/<category><!\[CDATA\[([\s\S]*?)\]\]><\/category>/i) || it.match(/<category>([\s\S]*?)<\/category>/i);
            const logNo = linkM ? linkM[1].match(/(\d{6,14})/)?.[1] : null;
            if (logNo && catM) {
              rssCatMap[logNo] = catM[1].trim();
            }
          }
        }
      } catch (e) {
        console.error('RSS category map error:', e);
      }

      let page = 1;
      const countPerPage = 30;
      const maxPages = 5;

      while (page <= maxPages && allPosts.length < maxPosts) {
        const listUrl = `https://blog.naver.com/PostTitleListAsync.naver?blogId=${encodeURIComponent(blogId)}&viewdate=&currentPage=${page}&categoryNo=0&parentCategoryNo=&countPerPage=${countPerPage}`;
        const res = await fetch(listUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Referer': `https://blog.naver.com/${blogId}`,
          },
        });

        if (!res.ok) break;

        const text = await res.text();
        let json;
        const slashQuote = String.fromCharCode(92) + "'";
        const cleanText = text.split(slashQuote).join("'");
        try {
          json = JSON.parse(cleanText);
        } catch {
          try {
            const match = cleanText.match(/"postList"\s*:\s*(\[\{.*?\}\])/s);
            if (match) {
              json = { postList: JSON.parse(match[1]) };
            }
          } catch {}
        }
        if (!json || !json.postList) break;

        const items = json.postList || [];
        if (items.length === 0) break;

        for (const item of items) {
          const logNo = item.logNo;
          let rawTitle = item.title || '';
          try {
            rawTitle = decodeURIComponent(rawTitle.replace(/\+/g, ' '));
          } catch {}

          let rawCat = rssCatMap[logNo] || item.categoryName || '';
          try {
            rawCat = decodeURIComponent(rawCat.replace(/\+/g, ' '));
          } catch {}

          let thumb = item.thumbnailUrl || (item.image ? item.image : '');
          if (thumb && thumb.includes('?type=')) {
            thumb = thumb.replace(/\?type=[a-zA-Z0-9_]+/, '?type=w966');
          }

          const matchedCat = matchCategory(rawCat, rawTitle, '');

          allPosts.push({
            logNo,
            blogId,
            title: rawTitle,
            categoryName: rawCat || '전체',
            matchedCategory: matchedCat,
            date: item.addDate || new Date().toISOString().slice(0, 10),
            url: `https://blog.naver.com/${blogId}/${logNo}`,
            thumbnailUrl: thumb,
          });
        }

        if (items.length < countPerPage) break;
        page++;
      }

      return new Response(
        JSON.stringify({
          success: true,
          blogId,
          totalFound: allPosts.length,
          posts: allPosts,
        }),
        { status: 200, headers: CORS_HEADERS }
      );
    }

    // ACTION 2: IMPORT BATCH OF SELECTED POSTS
    if (action === 'import-batch') {
      const posts = body.posts;
      if (!Array.isArray(posts) || posts.length === 0) {
        return new Response(JSON.stringify({ success: false, error: '가져올 글이 없습니다.' }), { status: 400, headers: CORS_HEADERS });
      }

      const results = [];
      const filesToCommit = [];
      let successCount = 0;
      let failCount = 0;

      for (const item of posts) {
        const blogId = item.blogId || 'orbmed';
        const logNo = item.logNo || (item.url && item.url.match(/(\d{6,14})/)?.[1]);

        if (!logNo) {
          failCount++;
          results.push({ title: item.title, error: '유효한 글 번호를 찾을 수 없습니다.', success: false });
          continue;
        }

        try {
          const mobileUrl = `https://m.blog.naver.com/${encodeURIComponent(blogId)}/${encodeURIComponent(logNo)}`;
          const fetchRes = await fetch(mobileUrl, {
            headers: {
              'User-Agent': MOBILE_USER_AGENT,
              'Referer': 'https://m.blog.naver.com/',
              'Accept': 'text/html,application/xhtml+xml',
            },
          });

          if (!fetchRes.ok) {
            throw new Error(`네이버 글을 불러오지 못했습니다 (${fetchRes.status})`);
          }

          const html = await fetchRes.text();
          const col = parseNaverPostHtml(html, logNo, blogId, item.title, item.forceCategory, item.date);

          const jsonStr = JSON.stringify(col, null, 2);
          const mdStr = formatColumnToMarkdown(col);

          filesToCommit.push(
            { path: `content/columns/${col.slug}.json`, content: jsonStr },
            { path: `content/columns/${col.slug}.md`, content: mdStr }
          );

          successCount++;
          results.push({
            logNo,
            title: col.title,
            slug: col.slug,
            category: col.category,
            date: col.date,
            thumbnail: col.thumbnail,
            summary: col.summary,
            column: col,
            success: true,
          });
        } catch (err) {
          failCount++;
          results.push({
            logNo,
            title: item.title,
            success: false,
            error: err.message || '가져오기 실패',
          });
        }
      }

      if (filesToCommit.length > 0) {
        if (!token) throw new Error('GitHub 배포 토큰이 설정되지 않았습니다.');
        await commitBatchFilesToGithub(
          repo,
          filesToCommit,
          `feat(column): migrate ${successCount} naver post(s) to ORB articles`,
          token
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          total: posts.length,
          successCount,
          failCount,
          results,
        }),
        { status: 200, headers: CORS_HEADERS }
      );
    }

    // ACTION 3: IMPORT DIRECT URLS
    if (action === 'import-urls') {
      const urlsText = body.urlsText || '';
      const rawUrls = Array.isArray(body.urls) ? body.urls : urlsText.split('\n');
      const cleanUrls = rawUrls
        .map((u) => u.trim())
        .filter((u) => Boolean(u) && (u.includes('blog.naver.com') || /^\d{8,14}$/.test(u)));

      if (cleanUrls.length === 0) {
        return new Response(JSON.stringify({ success: false, error: '유효한 네이버 블로그 URL을 입력해 주세요.' }), { status: 400, headers: CORS_HEADERS });
      }

      const results = [];
      const filesToCommit = [];
      let successCount = 0;
      let failCount = 0;

      for (const url of cleanUrls) {
        let blogId = 'orbmed';
        let logNo = '';

        const m = url.match(/(?:blog\.naver\.com|m\.blog\.naver\.com)\/([a-zA-Z0-9_-]+)\/(\d+)/i);
        if (m) {
          blogId = m[1];
          logNo = m[2];
        } else if (/^\d{8,14}$/.test(url)) {
          logNo = url;
        } else if (url.includes('logNo=')) {
          try {
            const u = new URL(url.startsWith('http') ? url : `https://${url}`);
            blogId = u.searchParams.get('blogId') || 'orbmed';
            logNo = u.searchParams.get('logNo') || '';
          } catch {}
        }

        if (!logNo) {
          failCount++;
          results.push({ url, error: '글 번호를 추출할 수 없습니다.', success: false });
          continue;
        }

        try {
          const mobileUrl = `https://m.blog.naver.com/${encodeURIComponent(blogId)}/${encodeURIComponent(logNo)}`;
          const fetchRes = await fetch(mobileUrl, {
            headers: {
              'User-Agent': MOBILE_USER_AGENT,
              'Referer': 'https://m.blog.naver.com/',
            },
          });
          const html = await fetchRes.text();
          const col = parseNaverPostHtml(html, logNo, blogId, '', body.forceCategory === 'auto' ? '' : body.forceCategory);

          const jsonStr = JSON.stringify(col, null, 2);
          const mdStr = formatColumnToMarkdown(col);

          filesToCommit.push(
            { path: `content/columns/${col.slug}.json`, content: jsonStr },
            { path: `content/columns/${col.slug}.md`, content: mdStr }
          );

          successCount++;
          results.push({
            logNo,
            title: col.title,
            slug: col.slug,
            category: col.category,
            date: col.date,
            thumbnail: col.thumbnail,
            summary: col.summary,
            column: col,
            success: true,
          });
        } catch (err) {
          failCount++;
          results.push({ url, error: err.message || '가져오기 실패', success: false });
        }
      }

      if (filesToCommit.length > 0 && token) {
        await commitBatchFilesToGithub(
          repo,
          filesToCommit,
          `feat(column): import ${successCount} post(s) from URL to ORB articles`,
          token
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          total: cleanUrls.length,
          successCount,
          failCount,
          results,
        }),
        { status: 200, headers: CORS_HEADERS }
      );
    }

    return new Response(JSON.stringify({ success: false, error: '유효하지 않은 요청 액션입니다.' }), { status: 400, headers: CORS_HEADERS });
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err.message || '처리 중 서버 오류가 발생했습니다.' }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
