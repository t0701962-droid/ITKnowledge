export function corsHeaders(request: Request) {
  const appOrigin = Deno.env.get('APP_ORIGIN');
  const origin = request.headers.get('Origin');
  const allowedOrigin = origin && origin === appOrigin ? origin : appOrigin || '';
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

export function jsonResponse(request: Request, body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders(request) });
}

export function isAllowedOrigin(request: Request) {
  const origin = request.headers.get('Origin');
  return !origin || origin === Deno.env.get('APP_ORIGIN');
}

export function xmlCallbackResponse(status: number, result: 'ok' | 'rejected') {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><response><pg_status>${result}</pg_status></response>`, {
    status,
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
