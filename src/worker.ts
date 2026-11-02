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

    // Proxy Piper voice models directly from Hugging Face with edge caching and without CORS restriction
    if (url.pathname.startsWith('/api/piper-model/')) {
      const cache = (caches as any).default;
      const cacheKey = new Request(url.toString(), request);

      try {
        let cachedResponse = await cache?.match(cacheKey);
        if (cachedResponse) {
          return cachedResponse;
        }

        const modelPath = url.pathname.replace('/api/piper-model/', '');
        const hfUrl = `https://huggingface.co/diffusionstudio/piper-voices/resolve/main/${modelPath}`;

        const upstream = await fetch(hfUrl, {
          redirect: 'follow',
          headers: {
            ...(request.headers.get('Range') ? { Range: request.headers.get('Range')! } : {}),
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 BeeYou/1.0',
          },
        });

        const responseHeaders = new Headers(upstream.headers);
        responseHeaders.set('Access-Control-Allow-Origin', '*');
        responseHeaders.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
        responseHeaders.set('Access-Control-Allow-Headers', '*');
        responseHeaders.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges, Content-Type');
        responseHeaders.set('Cache-Control', 'public, max-age=31536000, immutable');

        const response = new Response(upstream.body, {
          status: upstream.status,
          statusText: upstream.statusText,
          headers: responseHeaders,
        });

        if (upstream.status === 200 && cache) {
          try {
            await cache.put(cacheKey, response.clone());
          } catch {}
        }

        return response;
      } catch (err: any) {
        return new Response(`Piper proxy error: ${err?.message || String(err)}`, { status: 502 });
      }
    }

    // Delegate all other routes to Cloudflare's static assets engine
    return env.ASSETS.fetch(request);
  },
};
