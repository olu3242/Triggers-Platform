const canonicalOrigins = new Set([
  'https://jointriggers.com',
  'https://app.triggersplatform.com',
  'https://jointriggers.io',
]);

function allowedOrigin(origin: string): boolean {
  if (canonicalOrigins.has(origin)) return true;
  try {
    const url = new URL(origin);
    return (url.hostname === 'localhost' || url.hostname === '127.0.0.1') && url.protocol === 'http:';
  } catch { return false; }
}

export function corsHeaders(req: Request): HeadersInit {
  const origin = req.headers.get('origin');
  return {
    ...(origin && allowedOrigin(origin) ? { 'Access-Control-Allow-Origin': origin } : {}),
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
