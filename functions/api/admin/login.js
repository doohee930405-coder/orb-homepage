import {
  AUTH_COOKIE_NAME,
  TOKEN_MAX_AGE_SECONDS,
  createAdminToken,
  verifyPassword,
} from './_auth.js';

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

export async function onRequestPost(context) {
  const corsHeaders = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };

  try {
    const configuredPassword = (context.env?.ADMIN_PASSWORD || '').trim();
    if (!configuredPassword) {
      return new Response(
        JSON.stringify({
          success: false,
          error: '서버 환경변수(ADMIN_PASSWORD)가 설정되지 않았습니다.',
        }),
        { status: 503, headers: corsHeaders }
      );
    }

    const body = await context.request.json().catch(() => ({}));
    const password = typeof body.password === 'string' ? body.password.trim() : '';

    if (!verifyPassword(password, context.env)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: '비밀번호가 올바르지 않습니다.',
        }),
        { status: 401, headers: corsHeaders }
      );
    }

    const token = await createAdminToken(context.env);
    const cookie = `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${TOKEN_MAX_AGE_SECONDS}`;

    return new Response(
      JSON.stringify({
        success: true,
        authenticated: true,
        token,
        message: '원장님 인증이 완료되었습니다.',
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          'Set-Cookie': cookie,
        },
      }
    );
  } catch {
    return new Response(
      JSON.stringify({ success: false, error: '인증 요청 처리 중 오류가 발생했습니다.' }),
      { status: 500, headers: corsHeaders }
    );
  }
}
