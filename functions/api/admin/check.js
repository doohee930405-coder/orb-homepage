import { isRequestAuthenticated } from './_auth.js';

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-admin-token',
    },
  });
}

export async function onRequestGet(context) {
  const authenticated = await isRequestAuthenticated(context.request, context.env);
  return new Response(
    JSON.stringify({
      authenticated,
      role: authenticated ? 'admin' : null,
    }),
    {
      status: authenticated ? 200 : 401,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    }
  );
}
