import { NextResponse } from 'next/server';
import { recordPageView } from '../../../lib/analyticsDb';

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { slug, path, title, visitorId, sessionId, referrer, type, humanProof } = body;

    // Validate: Either path or slug must be provided
    if (!slug && !path) {
      return NextResponse.json({ error: '유효한 path 또는 slug가 필요합니다.' }, { status: 400 });
    }

    // Exclude Admin & Internal Testers from tracking
    const cookieHeader = req.headers.get('cookie') || '';
    if (
      cookieHeader.includes('orb_admin_token') ||
      cookieHeader.includes('orb_admin_authenticated=135700')
    ) {
      return NextResponse.json(
        { success: true, recorded: false, isDuplicate: true, isAdmin: true },
        {
          status: 200,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    // Exclude prefetch / prerender requests
    const secPurpose = (req.headers.get('sec-purpose') || '').toLowerCase();
    const purpose = (req.headers.get('purpose') || '').toLowerCase();
    if (
      secPurpose.includes('prefetch') ||
      secPurpose.includes('prerender') ||
      purpose.includes('prefetch')
    ) {
      return NextResponse.json(
        { success: true, recorded: false, skipped: 'prefetch' },
        {
          status: 200,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    // Extract Client IP
    const forwardedFor = req.headers.get('x-forwarded-for');
    const realIp = req.headers.get('x-real-ip');
    const cfIp = req.headers.get('cf-connecting-ip');
    const ip = cfIp || (forwardedFor ? forwardedFor.split(',')[0].trim() : realIp) || '127.0.0.1';

    const userAgent = req.headers.get('user-agent') || '';

    // Filter out bots / headless scrapers
    const isBot =
      userAgent.length < 15 ||
      /bot|crawler|spider|googlebot|bingbot|yeti|daum|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|statuscake|bytespider|gptbot|claude|anthropic|perplexity|semrush|ahrefs|mj12bot|dotbot|petalbot|ccbot|facebookexternalhit|twitterbot|kakaotalk-scrap|slackbot|discordbot|whatsapp|telegrambot|curl|wget|python|axios|node-fetch|puppeteer|playwright|selenium|phantom|scrapy|go-http-client|java\/|apache-httpclient|yandex|baiduspider|duckduckbot|applebot|amazonbot|meta-externalagent|oai-searchbot|chatgpt-user/i.test(
        userAgent
      );

    if (isBot) {
      return NextResponse.json(
        { success: true, recorded: false, isBot: true },
        {
          status: 200,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    // Human verification gate: require visible dwell time (>= 3s) and genuine interaction
    const proofObj = humanProof && typeof humanProof === 'object' ? humanProof : null;
    const proofDwellMs = Number(proofObj?.dwellMs || 0);
    const proofInteractions = Number(proofObj?.interactions || 0);
    const proofViewportW = Number(proofObj?.viewportW || 0);
    const proofViewportH = Number(proofObj?.viewportH || 0);
    const isVerifiedHuman =
      proofObj?.verified === true &&
      Number.isFinite(proofDwellMs) &&
      proofDwellMs >= 2800 &&
      Number.isFinite(proofInteractions) &&
      proofInteractions >= 1 &&
      proofViewportW > 0 &&
      proofViewportH > 0;

    if (!isVerifiedHuman) {
      return NextResponse.json(
        { success: true, recorded: false, skipped: 'unverified_human' },
        {
          status: 200,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    // Record view for site and/or column with anti-spam deduplication and UV tracking
    const result = recordPageView({
      path: typeof path === 'string' ? path : undefined,
      slug: typeof slug === 'string' ? slug : undefined,
      title: typeof title === 'string' ? title : undefined,
      visitorId: typeof visitorId === 'string' ? visitorId : '',
      sessionId: typeof sessionId === 'string' ? sessionId : 'default-session',
      ip,
      userAgent,
      referrer: typeof referrer === 'string' ? referrer : '',
      type: type === 'column' ? 'column' : 'site',
    });

    return NextResponse.json(
      {
        success: true,
        recorded: result.recorded,
        isDuplicate: result.isDuplicate,
      },
      {
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err: any) {
    console.error('Analytics track error:', err);
    return NextResponse.json(
      { success: false, error: '조회수 기록 실패' },
      { status: 500 }
    );
  }
}
