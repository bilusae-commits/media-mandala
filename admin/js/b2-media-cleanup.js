(function () {
  "use strict";
  async function remove(key) {
    if (!key) return { deleted: false, skipped: true };
    const api = window.MandalaSupabase;
    if (!api?.getClient) throw new Error("Koneksi CMS tidak tersedia untuk membersihkan file.");
    const db = await api.getClient();
    const { data, error } = await db.functions.invoke("b2-media-cleanup", { body: { key } });
    if (error) {
      let detail = "";
      try {
        if (error.context instanceof Response) {
          const body = await error.context.clone().json();
          detail = body?.error || body?.message || "";
        }
      } catch (_) {}
      throw new Error(detail || error.message || "Pembersihan file Backblaze gagal.");
    }
    if (!data?.ok) throw new Error(data?.error || "Pembersihan file Backblaze gagal.");
    return data;
  }
  window.MandalaB2Cleanup = { remove };
})();