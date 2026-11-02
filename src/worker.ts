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
      try {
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

        return new Response(upstream.body, {
          status: upstream.status,
          statusText: upstream.statusText,
          headers: responseHeaders,
        });
      } catch (err: any) {
        return new Response(`Piper proxy error: ${err?.message || String(err)}`, { status: 502 });
      }
    }

    // Guard against obsolete pre-rendered audio requests returning SPA HTML fallback
    if (url.pathname.startsWith('/assets/audio/')) {
      return new Response('Audio asset not found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain' },
      });
    }

    // Delegate all other routes to Cloudflare's static assets engine
    return env.ASSETS.fetch(request);
  },
};
