interface PagesEnv {
  API_UPSTREAM_ORIGIN?: string;
}

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailers',
  'transfer-encoding',
  'upgrade',
  'host',
]);

function isCacheablePublicGet(pathname: string, method: string): boolean {
  if (method !== 'GET') return false;
  return (
    pathname === '/api/v1/portfolio' ||
    pathname.startsWith('/api/v1/projects/') ||
    pathname.startsWith('/api/v1/assets/public/') ||
    pathname === '/api/v1/feedback/public' ||
    pathname === '/api/v1/resume'
  );
}

export const onRequest = async (context: {
  request: Request;
  env: PagesEnv;
  waitUntil?: (promise: Promise<unknown>) => void;
}): Promise<Response> => {
  const upstreamBase = context.env.API_UPSTREAM_ORIGIN?.trim().replace(/\/+$/, '');
  if (!upstreamBase) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'API_NOT_CONFIGURED',
          message: 'Backend API origin has not been configured yet.',
        },
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      },
    );
  }

  const incomingUrl = new URL(context.request.url);
  const method = context.request.method.toUpperCase();
  const cacheable = isCacheablePublicGet(incomingUrl.pathname, method);

  const edgeCache =
    cacheable && typeof caches !== 'undefined'
      ? (caches as unknown as { default?: Cache }).default
      : undefined;
  const cacheKey = cacheable ? new Request(incomingUrl.toString(), { method: 'GET' }) : null;

  if (edgeCache && cacheKey) {
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const targetUrl = new URL(`${incomingUrl.pathname}${incomingUrl.search}`, upstreamBase);

  const forwardHeaders = new Headers();
  context.request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      forwardHeaders.set(key, value);
    }
  });
  forwardHeaders.set('X-Forwarded-Host', incomingUrl.host);
  forwardHeaders.set('X-Forwarded-Proto', incomingUrl.protocol.replace(':', ''));

  const hasBody = method !== 'GET' && method !== 'HEAD';

  const upstreamResponse = await fetch(targetUrl.toString(), {
    method,
    headers: forwardHeaders,
    body: hasBody ? context.request.body : undefined,
    redirect: 'manual',
  });

  const responseHeaders = new Headers();
  upstreamResponse.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      responseHeaders.append(key, value);
    }
  });

  if (cacheable && upstreamResponse.ok) {
    const isMedia =
      incomingUrl.pathname.startsWith('/api/v1/assets/public/') ||
      incomingUrl.pathname === '/api/v1/resume';
    responseHeaders.set(
      'Cache-Control',
      isMedia
        ? 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800'
        : 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400',
    );
  }

  const response = new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  });

  if (edgeCache && cacheKey && upstreamResponse.ok) {
    const putPromise = edgeCache.put(cacheKey, response.clone()).catch(() => undefined);
    if (typeof context.waitUntil === 'function') {
      context.waitUntil(putPromise);
    }
  }

  return response;
};
