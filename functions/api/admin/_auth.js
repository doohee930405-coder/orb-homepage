const AUTH_COOKIE_NAME = 'orb_admin_token';
const TOKEN_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

function getAdminPassword(env) {
  return (env && env.ADMIN_PASSWORD ? String(env.ADMIN_PASSWORD) : '').trim();
}

function getSecretSource(env) {
  const secret = (env && env.ADMIN_SECRET ? String(env.ADMIN_SECRET) : '').trim();
  const pw = getAdminPassword(env);
  return `${secret || pw}_orb_salt_2026`;
}

async function signPayload(payload, secretSource) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secretSource),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function verifyPassword(inputPassword, env) {
  const expected = getAdminPassword(env);
  if (!expected || typeof inputPassword !== 'string') return false;
  return inputPassword.trim() === expected;
}

export async function createAdminToken(env) {
  const timestamp = Date.now().toString();
  const payload = `orb-admin:${timestamp}`;
  const hmac = await signPayload(payload, getSecretSource(env));
  return `${timestamp}.${hmac}`;
}

export function extractTokenFromRequest(request) {
  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const adminHeader = request.headers.get('x-admin-token') || '';
  if (adminHeader) {
    return adminHeader.trim();
  }
  const cookieHeader = request.headers.get('cookie') || '';
  if (cookieHeader) {
    const cookies = cookieHeader.split(';').map((c) => c.trim());
    for (const c of cookies) {
      if (c.startsWith(`${AUTH_COOKIE_NAME}=`)) {
        return decodeURIComponent(c.slice(AUTH_COOKIE_NAME.length + 1).trim());
      }
    }
  }
  return null;
}

export async function verifyAdminToken(token, env) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [timestampStr, receivedHmac] = parts;
  const timestamp = parseInt(timestampStr, 10);
  if (Number.isNaN(timestamp)) return false;
  if (Date.now() - timestamp > TOKEN_MAX_AGE_SECONDS * 1000) return false;

  const expectedHmac = await signPayload(`orb-admin:${timestampStr}`, getSecretSource(env));
  if (receivedHmac.length !== expectedHmac.length) return false;
  let diff = 0;
  for (let i = 0; i < receivedHmac.length; i++) {
    diff |= receivedHmac.charCodeAt(i) ^ expectedHmac.charCodeAt(i);
  }
  return diff === 0;
}

export async function isRequestAuthenticated(request, env) {
  const token = extractTokenFromRequest(request);
  return verifyAdminToken(token, env);
}

export { AUTH_COOKIE_NAME, TOKEN_MAX_AGE_SECONDS };
