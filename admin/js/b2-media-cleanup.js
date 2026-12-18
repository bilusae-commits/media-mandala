(function () {
  "use strict";
  const ENDPOINT = "https://roeckoabffhyctfkvbhw.supabase.co/functions/v1/b2-media-cleanup";
  async function remove(key) {
    if (!key) return { deleted: false, skipped: true };
    const api = window.MandalaSupabase;
    if (!api?.auth?.getSession) throw new Error("Sesi CMS tidak tersedia untuk membersihkan file.");
    const session = await api.auth.getSession();
    const token = session?.access_token;
    if (!token) throw new Error("Sesi login tidak ditemukan; file lama dipertahankan.");
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ key })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) throw new Error(result.error || "Pembersihan file Backblaze gagal.");
    return result;
  }
  window.MandalaB2Cleanup = { remove };
})();