// Cloudflare Worker: lets the Sõidupäevik site (GitHub Pages) read trips from a Traccar server.
// Browsers block direct requests to a Traccar server that has no CORS setting; this worker
// forwards /api/* requests to TARGET and adds the CORS headers. It stores nothing.
// Setup: Cloudflare dashboard -> Workers -> Create -> paste this file -> Deploy.
// Then in the app (GPS dialog) use the worker address (https://<name>.<you>.workers.dev) as the server address.
const TARGET = 'https://demo.traccar.org';            // your Traccar server
const ALLOWED = ['https://delicagroup.github.io'];      // sites allowed to use this proxy

export default {
  async fetch(req) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : ALLOWED[0],
      'Access-Control-Allow-Headers': 'authorization, content-type, accept',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const url = new URL(req.url);
    if (url.pathname === '/' || url.pathname === '') return new Response('Sõidupäevik Traccar proxy OK -> ' + TARGET, { headers: cors });
    if (req.method !== 'GET' || !url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404, headers: cors });
    let r;
    try {
      r = await fetch(TARGET + url.pathname + url.search, {
        headers: { Authorization: req.headers.get('Authorization') || '', Accept: 'application/json' },
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: 'Traccar server not reachable: ' + e }), { status: 502, headers: { ...cors, 'Content-Type': 'application/json' } });
    }
    const h = new Headers(cors);
    h.set('Content-Type', r.headers.get('Content-Type') || 'application/json');
    return new Response(r.body, { status: r.status, headers: h });
  },
};
