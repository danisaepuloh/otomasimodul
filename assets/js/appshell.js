/* Elemen bersama navbar aplikasi: kartu pengguna, tombol keluar, tautan khusus admin. */
const AppShell = (() => {
  const $ = id => document.getElementById(id);
  const out = $("logout"); if (out) out.addEventListener("click", () => { Api.clear(); location.href = "login.html"; });
  function fill(me) {
    const name = me.name || me.email || "?";
    $("avatar").textContent = name.trim().charAt(0).toUpperCase(); $("user-name").textContent = name;
    $("user-role").textContent = me.role === "admin" ? "Administrator" : "Pengguna";
    if (me.role === "admin") document.querySelectorAll("[data-admin]").forEach(a => a.hidden = false);
  }
  return { fill };
})();
