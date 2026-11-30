export async function onRequest(context) {
  const url = new URL(context.request.url);
  const targetUrl = `https://knowledgehub-api.swayamteam.workers.dev${url.pathname}${url.search}`;

  const hasBody = !['GET', 'HEAD'].includes(context.request.method.toUpperCase());
  const headers = new Headers(context.request.headers);

  // Set host for upstream worker
  headers.set('host', 'knowledgehub-api.swayamteam.workers.dev');
  headers.set('x-forwarded-host', url.host);
  headers.set('x-forwarded-proto', url.protocol.replace(':', ''));

  const init = {
    method: context.request.method,
    headers,
    redirect: 'manual',
  };

  if (hasBody) {
    init.body = context.request.body;
    init.duplex = 'half';
  }

  const response = await fetch(targetUrl, init);

  const responseHeaders = new Headers(response.headers);
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');
  responseHeaders.delete('transfer-encoding');

  // Ensure Set-Cookie headers are properly forwarded without being merged or scoped to wrong domain
  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie')].filter(Boolean);

  if (setCookies.length > 0) {
    responseHeaders.delete('set-cookie');
    for (const cookie of setCookies) {
      // Strip any explicit Domain attribute so the browser scopes the cookie to knowledgehub-frontend.pages.dev
      const cleanCookie = cookie.replace(/Domain=[^;]+;?\s*/gi, '');
      responseHeaders.append('set-cookie', cleanCookie);
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}
