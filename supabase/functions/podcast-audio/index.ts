import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'range, content-type, authorization, x-client-info, apikey',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Length, Content-Range, Content-Type, ETag, Last-Modified'
};

const BUCKET = 'Mandala-Podcast';
const AUTH = 'https://api.backblazeb2.com/b2api/v4/b2_authorize_account';
const basic = (id: string, key: string) => btoa(`${id.trim()}:${key.trim()}`);
let authCache: { authorizationToken: string; downloadUrl: string; expiresAt: number } | null = null;

const response = (body: BodyInit | null, status = 200, extra: Record<string,string> = {}) =>
  new Response(body, { status, headers: { ...CORS, ...extra } });

async function authB2() {
  if (authCache && authCache.expiresAt > Date.now() + 60_000) return authCache;
  const id = Deno.env.get('B2_KEY_ID');
  const key = Deno.env.get('B2_APPLICATION_KEY');
  if (!id || !key) throw new Error('Backblaze credentials are missing.');

  const r = await fetch(AUTH, { headers: { Authorization: `Basic ${basic(id, key)}` } });
  const text = await r.text();
  if (!r.ok) throw new Error(`Backblaze authorization failed: HTTP ${r.status}`);

  const d = JSON.parse(text);
  const storage = d?.apiInfo?.storageApi ?? {};
  const authorizationToken = d?.authorizationToken;
  const downloadUrl = storage?.downloadUrl ?? d?.downloadUrl;
  if (!authorizationToken || !downloadUrl) throw new Error('Backblaze download configuration is incomplete.');

  authCache = { authorizationToken, downloadUrl, expiresAt: Date.now() + 20 * 60 * 1000 };
  return authCache;
}

async function resolveKey(id: string | null, key: string | null) {
  if (!id && !key) throw new Error('Missing podcast id or key.');

  const url = Deno.env.get('SUPABASE_URL');
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !service) throw new Error('Supabase server configuration unavailable.');

  const sb = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  let query = sb.from('podcasts').select('audio_url,status,content_type');
  query = id ? query.eq('id', id) : query.eq('audio_url', key);
  const { data, error } = await query.eq('status', 'published').eq('content_type', 'audio').maybeSingle();
  if (error) throw new Error(`Podcast lookup failed: ${error.message}`);
  if (!data || !data.audio_url || data.content_type !== 'audio') throw new Error('Published podcast audio not found.');

  const resolved = String(data.audio_url);
  if (key && resolved !== key) throw new Error('Podcast audio key does not match the published record.');
  const parts = resolved.split('/');
  if (!resolved.startsWith('podcasts/') || parts.some(part => !part || part === '.' || part === '..')) {
    throw new Error('Invalid podcast audio path.');
  }
  return resolved;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return response('ok');
  if (!['GET', 'HEAD'].includes(req.method)) {
    return response(JSON.stringify({ error: 'Method not allowed.' }), 405, { 'Content-Type': 'application/json' });
  }

  try {
    const u = new URL(req.url);
    const key = await resolveKey(u.searchParams.get('id'), u.searchParams.get('key') || u.searchParams.get('path'));
    const b2 = await authB2();
    const encodedKey = key.split('/').map(encodeURIComponent).join('/');
    const target = `${b2.downloadUrl}/file/${encodeURIComponent(BUCKET)}/${encodedKey}`;
    const headers: Record<string,string> = { Authorization: b2.authorizationToken };
    const range = req.headers.get('Range');
    if (range) headers.Range = range;

    const upstream = await fetch(target, { method: req.method, headers });
    const out: Record<string,string> = {
      ...CORS,
      'Content-Type': upstream.headers.get('Content-Type') || 'audio/mpeg',
      'Accept-Ranges': upstream.headers.get('Accept-Ranges') || 'bytes',
      'Cache-Control': 'public, max-age=300'
    };
    for (const name of ['Content-Length', 'Content-Range', 'ETag', 'Last-Modified']) {
      const value = upstream.headers.get(name);
      if (value) out[name] = value;
    }

    if (!upstream.ok) {
      const text = await upstream.text();
      return response(text || JSON.stringify({ error: `Audio source returned HTTP ${upstream.status}.` }), upstream.status, { ...out, 'Content-Type': 'application/json' });
    }

    return new Response(req.method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers: out });
  } catch (e) {
    console.error(e);
    return response(JSON.stringify({ error: e instanceof Error ? e.message : 'Unexpected error.' }), 502, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  }
});