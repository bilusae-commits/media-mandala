const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS"
};
const AUTH = "https://api.backblazeb2.com/b2api/v4/b2_authorize_account";
const ALLOWED_BUCKET = "Mandala-Podcast";
const json = (body: unknown, status = 400) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json", "X-Content-Type-Options": "nosniff" }
  });
const basic = (id: string, key: string) => btoa(id.trim() + ":" + key.trim());

async function b2() {
  const id = Deno.env.get("B2_KEY_ID");
  const key = Deno.env.get("B2_APPLICATION_KEY");
  if (!id || !key) throw Error("Backblaze credentials are missing.");
  const r = await fetch(AUTH, { headers: { Authorization: "Basic " + basic(id, key) } });
  if (!r.ok) throw Error("Backblaze authorization failed: HTTP " + r.status);
  const d = await r.json();
  const token = d?.authorizationToken;
  const downloadUrl = d?.apiInfo?.storageApi?.downloadUrl ?? d?.downloadUrl;
  if (!token || !downloadUrl) throw Error("Backblaze authorization response is incomplete.");
  return { token, downloadUrl };
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);
  try {
    const u = new URL(req.url);
    const raw = u.searchParams.get("url");
    if (!raw) return json({ error: "Missing url." });
    const target = new URL(raw);
    if (target.protocol !== "https:" || !target.hostname.toLowerCase().endsWith(".backblazeb2.com")) {
      return json({ error: "Invalid image host." }, 403);
    }
    let path: string;
    try { path = decodeURIComponent(target.pathname); }
    catch { return json({ error: "Invalid image path encoding." }, 400); }
    const match = path.match(/^\/file\/([^/]+)\/(playlist-covers\/.+)$/);
    if (!match) return json({ error: "Only playlist-covers files are allowed." }, 403);
    const bucket = decodeURIComponent(match[1]);
    const parts = match[2].split("/");
    if (bucket !== ALLOWED_BUCKET || parts.some(part => !part || part === "." || part === "..")) {
      return json({ error: "Invalid playlist cover location." }, 403);
    }
    const b = await b2();
    const encodedPath = parts.map(encodeURIComponent).join("/");
    const r = await fetch(b.downloadUrl + "/file/" + encodeURIComponent(ALLOWED_BUCKET) + "/" + encodedPath, {
      headers: { Authorization: b.token }
    });
    if (!r.ok) return json({ error: "Backblaze download failed: HTTP " + r.status }, r.status);
    const headers = new Headers(CORS);
    headers.set("Content-Type", r.headers.get("Content-Type") || "application/octet-stream");
    headers.set("Cache-Control", "public, max-age=86400");
    headers.set("X-Content-Type-Options", "nosniff");
    return new Response(r.body, { status: 200, headers });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "Unexpected error." }, 500);
  }
});