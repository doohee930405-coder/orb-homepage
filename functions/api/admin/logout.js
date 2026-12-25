import { AUTH_COOKIE_NAME } from './_auth.js';

export async function onRequestPost() {
  const cookie = `${AUTH_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
  return new Response(
    JSON.stringify({ success: true, message: '로그아웃되었습니다.' }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': cookie,
        'Cache-Control': 'no-store',
      },
    }
  );
}
