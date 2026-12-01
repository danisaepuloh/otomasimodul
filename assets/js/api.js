/* Klien API untuk Google Apps Script Web App.
   Body dikirim sebagai text/plain tanpa header kustom agar tidak memicu preflight CORS. */
const Api = (() => {
  const tokenKey = "omk_token";
  const getToken = () => sessionStorage.getItem(tokenKey);
  async function call(action, data = {}) {
    let res;
    try {
      res = await fetch(window.APP_CONFIG.API_BASE, {
        method: "POST",
        body: JSON.stringify({ action, token: getToken(), ...data })
      });
    } catch { throw new Error("Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi."); }
    const out = await res.json().catch(() => null);
    if (!out) throw new Error("Respons server tidak valid.");
    if (!out.ok) { const e = new Error(out.error || "Permintaan gagal."); e.code = out.code; throw e; }
    return out.data;
  }
  return { call, getToken, setToken: t => sessionStorage.setItem(tokenKey, t), clear: () => sessionStorage.removeItem(tokenKey) };
})();
