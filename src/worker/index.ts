import { redirectResponse } from './redirects.mjs';
import { hsts, httpsRedirect, withHsts } from './https.mjs';

export default {
  async fetch(request: Request, env: any): Promise<Response> {
    const insecure = httpsRedirect(request);
    if (insecure) return insecure;

    const moved = redirectResponse(request);
    if (moved) return withHsts(moved);

    const url = new URL(request.url);
    const path = url.pathname;
    let response = await env.ASSETS.fetch(request);
    if (response.status === 404) {
      // A page and its scripts and styles can come from different versions while a deploy spreads, or when the page
      // was already open (#990). FILES (wrangler-files.jsonc) holds every recent version's; a preview has none.
      if (path.startsWith('/_astro/')) response = (await env.FILES?.fetch(request)) ?? response;
      else response = new Response((await env.ASSETS.fetch(new URL('/404', url))).body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
    }

    // Clone response to modify headers
    const headers = new Headers(response.headers);
    headers.set('X-Worker', 'ouroboros');
    headers.set('Strict-Transport-Security', hsts);

    if (response.status >= 400) headers.set('Cache-Control', 'no-store');
    // Hashed assets (JS/CSS with content hashes) — cache aggressively
    else if (path.match(/\/_astro\//)) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    }
    // Images, fonts — cache for a week
    else if (path.match(/\.(png|jpg|jpeg|gif|svg|webp|avif|ico|woff2?|ttf|eot|webmanifest)$/)) {
      headers.set('Cache-Control', 'public, max-age=604800');
    }
    // HTML pages — short cache with revalidation
    else if (response.headers.get('content-type')?.includes('text/html')) {
      headers.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=86400');
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
};
