import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const BUCKET_ID = 'b5d2a47b860747c0ab02061e';
const B2_AUTH_URL = 'https://api.backblazeb2.com/b2api/v4/b2_authorize_account';

function basicToken(keyId: string, appKey: string) {
  return btoa(`${keyId.trim()}:${appKey.trim()}`);
}

function fileKey(name: string) {
  const ext = (name.split('.').pop() || 'mp3')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '') || 'mp3';
  return `podcasts/${crypto.randomUUID()}.${ext}`;
}

async function requireStaff(req: Request) {
  const auth = req.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) throw new Error('Authentication required.');

  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!serviceKey || !supabaseUrl) throw new Error('Supabase server configuration unavailable.');

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.auth.getUser(auth.slice(7));
  if (error || !data.user) throw new Error('Invalid session.');

  const { data: profile, error: pe } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .maybeSingle();

  if (pe) throw new Error(`Profile lookup failed: ${pe.message}`);
  if (!profile || !['admin', 'editor'].includes(profile.role)) {
    throw new Error('Staff access required.');
  }
}

async function authorizeB2() {
  const keyId = Deno.env.get('B2_KEY_ID');
  const appKey = Deno.env.get('B2_APPLICATION_KEY');
  if (!keyId || !appKey) {
    throw new Error('Backblaze credentials are missing in Edge Function secrets.');
  }

  const cleanId = keyId.trim();
  const cleanKey = appKey.trim();
  if (!cleanId || !cleanKey) throw new Error('Backblaze credentials are empty.');

  const r = await fetch(B2_AUTH_URL, {
    method: 'GET',
    headers: { Authorization: `Basic ${basicToken(cleanId, cleanKey)}` },
  });

  const text = await r.text();
  if (!r.ok) {
    throw new Error(`Backblaze authorization failed: HTTP ${r.status} ${text}`);
  }

  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Backblaze authorization returned invalid JSON.');
  }

  const authorizationToken = data?.authorizationToken;
  const apiUrl = data?.apiInfo?.storageApi?.apiUrl;

  if (!authorizationToken || !apiUrl) {
    throw new Error('Backblaze authorization response is incomplete.');
  }

  return { authorizationToken, apiUrl };
}

async function uploadB2(bytes: Uint8Array, key: string, contentType: string) {
  const auth = await authorizeB2();

  const r1 = await fetch(`${auth.apiUrl}/b2api/v4/b2_get_upload_url`, {
    method: 'POST',
    headers: {
      Authorization: auth.authorizationToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ bucketId: BUCKET_ID }),
  });

  const t1 = await r1.text();
  if (!r1.ok) throw new Error(`Backblaze upload URL failed: HTTP ${r1.status} ${t1}`);

  let up: any;
  try {
    up = JSON.parse(t1);
  } catch {
    throw new Error('Backblaze upload URL returned invalid JSON.');
  }

  if (!up?.uploadUrl || !up?.authorizationToken) {
    throw new Error('Backblaze upload URL response is incomplete.');
  }

  const digest = await crypto.subtle.digest('SHA-1', bytes);
  const sha1 = Array.from(new Uint8Array(digest))
    .map(x => x.toString(16).padStart(2, '0'))
    .join('');

  const r2 = await fetch(up.uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: up.authorizationToken,
      'X-Bz-File-Name': encodeURIComponent(key),
      'Content-Type': contentType || 'b2/x-auto',
      'X-Bz-Content-Sha1': sha1,
      'Content-Length': String(bytes.byteLength),
    },
    body: bytes,
  });

  const t2 = await r2.text();
  if (!r2.ok) throw new Error(`Backblaze upload failed: HTTP ${r2.status} ${t2}`);

  try {
    return JSON.parse(t2);
  } catch {
    throw new Error('Backblaze upload returned invalid JSON.');
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  try {
    const body = await req.formData();
    const action = String(body.get('action') || '');
    if (action !== 'upload') return json({ error: 'Unknown action.' }, 400);

    await requireStaff(req);

    const file = body.get('file');
    if (!(file instanceof File)) return json({ error: 'Audio file is required.' }, 400);
    if (file.size > 50 * 1024 * 1024) return json({ error: 'File audio maksimal 50 MB.' }, 400);
    if (!file.type.startsWith('audio/')) {
      return json({ error: `File harus berupa audio. MIME: ${file.type || 'unknown'}` }, 400);
    }

    const key = fileKey(file.name);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await uploadB2(bytes, key, file.type);

    return json({
      ok: true,
      key,
      size: file.size,
      contentType: file.type,
      fileId: result.fileId,
    });
  } catch (error) {
    console.error(error);
    return json({ error: error instanceof Error ? error.message : 'Unexpected error.' }, 400);
  }
});