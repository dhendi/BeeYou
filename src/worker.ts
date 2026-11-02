export interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
          'Access-Control-Allow-Headers': '*',
        },
      });
    }

    // Proxy Piper voice models directly from Hugging Face without CORS restriction
    if (url.pathname.startsWith('/api/piper-model/')) {
      const modelPath = url.pathname.replace('/api/piper-model/', '');
      const hfUrl = `https://huggingface.co/diffusionstudio/piper-voices/resolve/main/${modelPath}`;

      try {
        const upstream = await fetch(hfUrl, {
          headers: {
            ...(request.headers.get('Range') ? { Range: request.headers.get('Range')! } : {}),
          },
        });

        const responseHeaders = new Headers(upstream.headers);
        responseHeaders.set('Access-Control-Allow-Origin', '*');
        responseHeaders.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
        responseHeaders.set('Access-Control-Allow-Headers', '*');
        responseHeaders.set('Cache-Control', 'public, max-age=31536000, immutable');

        return new Response(upstream.body, {
          status: upstream.status,
          statusText: upstream.statusText,
          headers: responseHeaders,
        });
      } catch (err: any) {
        return new Response(`Piper proxy error: ${err?.message || String(err)}`, { status: 502 });
      }
    }

    // Delegate all other routes to Cloudflare's static assets engine
    return env.ASSETS.fetch(request);
  },
};
