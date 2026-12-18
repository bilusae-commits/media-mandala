import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const AUTH_URL = 'https://api.backblazeb2.com/b2api/v4/b2_authorize_account';
const BUCKET_ID = 'b5d2a47b860747c0ab02061e';
const BUCKET_NAME = 'Mandala-Podcast';

async function staffClient(req: Request) {
  const bearer = req.headers.get('Authorization');
  if (!bearer?.startsWith('Bearer ')) throw new Error('Authentication required.');
  const url = Deno.env.get('SUPABASE_URL');
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !service) throw new Error('Supabase server configuration unavailable.');
  const sb = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.getUser(bearer.slice(7));
  if (error || !data.user) throw new Error('Invalid session.');
  const { data: profile, error: pe } = await sb.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  if (pe) throw new Error('Profile lookup failed.');
  if (!profile || !['admin', 'editor'].includes(profile.role)) throw new Error('Staff access required.');
  return sb;
}

function resolveKey(input: unknown) {
  const raw = String(input || '').trim();
  if (!raw || raw.length > 500) throw new Error('File key is required.');
  let key = raw;
  if (/^https:\/\//i.test(raw)) {
    const u = new URL(raw);
    if (u.protocol !== 'https:' || !/^f[0-9]+\.backblazeb2\.com$/i.test(u.hostname)) {
      throw new Error('URL file tidak diizinkan.');
    }
    const parts = u.pathname.split('/').filter(Boolean).map((part) => decodeURIComponent(part));
    if (parts.length < 3 || parts[0] !== 'file') throw new Error('URL bukan tautan file Backblaze yang valid.');
    const bucketName = parts[1];
    key = parts.slice(2).join('/');
    const expectedBucket = key.startsWith('podcasts/')
      ? (Deno.env.get('B2_BUCKET_NAME') || BUCKET_NAME)
      : (Deno.env.get('B2_PLAYLIST_BUCKET_NAME') || Deno.env.get('B2_BUCKET_NAME') || BUCKET_NAME);
    if (bucketName !== expectedBucket) throw new Error('URL tidak menunjuk ke bucket yang sesuai untuk jenis file ini.');
  }
  if (!/^(?:podcasts|playlist-covers)\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.[a-z0-9]{1,8}$/i.test(key)) {
    throw new Error('Format key file tidak valid.');
  }
  return key;
}

async function hasReferences(sb: any, key: string) {
  const specs = [
    ['podcasts', ['audio_url', 'cover_image_url']],
    ['videos', ['thumbnail_url']],
    ['playlists', ['cover_image_url']],
    ['articles', ['cover_image_url', 'content']],
    ['categories', ['image_url']],
    ['homepage_banners', ['image_key', 'image_url']],
    ['homepage_settings', ['hero_image_main', 'hero_image_main_key', 'hero_image_secondary', 'hero_image_secondary_key', 'hero_image_tertiary', 'hero_image_tertiary_key', 'hero_overlay_image', 'hero_overlay_image_key']],
    ['media', ['file_url', 'storage_path']],
    ['article_media', ['storage_path', 'image_url']],
  ] as const;
  for (const [table, columns] of specs) {
    const filter = columns.map((column) => `${column}.ilike.%${key}%`).join(',');
    const { data, error } = await sb.from(table).select('id').or(filter).limit(1).maybeSingle();
    if (error) throw new Error(`Tidak dapat memeriksa referensi ${table}; file tidak dihapus.`);
    if (data) return true;
  }
  return false;
}

async function authorizeB2(bucketId: string, bucketName: string) {
  const id = Deno.env.get('B2_KEY_ID');
  const key = Deno.env.get('B2_APPLICATION_KEY');
  if (!id || !key) throw new Error('Backblaze credentials are missing.');
  const r = await fetch(AUTH_URL, { headers: { Authorization: 'Basic ' + btoa(id.trim() + ':' + key.trim()) } });
  const body = await r.text();
  if (!r.ok) throw new Error(`Backblaze authorization failed: HTTP ${r.status}`);
  const data = JSON.parse(body);
  const storage = data?.apiInfo?.storageApi;
  if (!data?.authorizationToken || !storage?.apiUrl) throw new Error('Backblaze authorization response is incomplete.');
  const allowed = data.allowed?.buckets || storage.allowed?.buckets || [];
  if (allowed.length && !allowed.some((b: any) => b.id === bucketId || b.name === bucketName)) {
    throw new Error('Backblaze key tidak memiliki akses ke bucket media Mandala.');
  }
  return { token: data.authorizationToken, apiUrl: storage.apiUrl };
}

async function b2Post(apiUrl: string, endpoint: string, token: string, body: unknown) {
  const r = await fetch(`${apiUrl}/b2api/v4/${endpoint}`, {
    method: 'POST',
    headers: { Authorization: token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const raw = await r.text();
  if (!r.ok) throw new Error(`Backblaze ${endpoint} gagal: HTTP ${r.status} ${raw}`);
  return raw ? JSON.parse(raw) : {};
}

async function deleteExactFile(apiUrl: string, token: string, bucketId: string, key: string) {
  let startFileName: string | undefined = key;
  let startFileId: string | undefined;
  let deleted = 0;
  let pages = 0;
  let hasMore = true;
  while (startFileName && pages < 10) {
    pages++;
    const result = await b2Post(apiUrl, 'b2_list_file_versions', token, {
      bucketId,
      startFileName,
      ...(startFileId ? { startFileId } : {}),
      maxFileCount: 1000,
    });
    const files = Array.isArray(result.files) ? result.files : [];
    for (const file of files) {
      if (file.fileName !== key) break;
      if (!file.fileId) throw new Error('Backblaze mengembalikan versi tanpa fileId.');
      await b2Post(apiUrl, 'b2_delete_file_version', token, { fileName: key, fileId: file.fileId });
      deleted++;
    }
    if (!result.nextFileName || result.nextFileName !== key || !result.nextFileId) { hasMore = false; break; }
    startFileName = result.nextFileName;
    startFileId = result.nextFileId;
  }
  if (hasMore) throw new Error('Terlalu banyak versi file; pembersihan dihentikan dengan aman.');
  return deleted;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  try {
    const sb = await staffClient(req);
    const body = await req.json();
    const key = resolveKey(body?.key);
    if (await hasReferences(sb, key)) {
      return json({ ok: true, deleted: false, reason: 'still_referenced', message: 'File masih digunakan oleh data Mandala; file dipertahankan.' });
    }
    const playlistBucket = { id: Deno.env.get('B2_PLAYLIST_BUCKET_ID') || Deno.env.get('B2_BUCKET_ID') || BUCKET_ID, name: Deno.env.get('B2_PLAYLIST_BUCKET_NAME') || Deno.env.get('B2_BUCKET_NAME') || BUCKET_NAME };
    const bucket = key.startsWith('podcasts/') ? { id: BUCKET_ID, name: BUCKET_NAME } : playlistBucket;
    const b2 = await authorizeB2(bucket.id, bucket.name);
    const versionsDeleted = await deleteExactFile(b2.apiUrl, b2.token, bucket.id, key);
    return json({ ok: true, deleted: versionsDeleted > 0, versionsDeleted, key });
  } catch (error) {
    console.error(error);
    return json({ ok: false, error: error instanceof Error ? error.message : 'Unexpected error.' }, 400);
  }
});