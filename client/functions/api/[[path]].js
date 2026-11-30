export async function onRequest(context) {
  const url = new URL(context.request.url);
  const targetUrl = `https://knowledgehub-api.swayamteam.workers.dev${url.pathname}${url.search}`;

  const hasBody = !['GET', 'HEAD'].includes(context.request.method.toUpperCase());

  const init = {
    method: context.request.method,
    headers: context.request.headers,
    redirect: 'manual',
  };

  if (hasBody) {
    init.body = context.request.body;
    init.duplex = 'half';
  }

  const proxyRequest = new Request(targetUrl, init);
  return await fetch(proxyRequest);
}
