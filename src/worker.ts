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
