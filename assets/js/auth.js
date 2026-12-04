function showMsg(el, type, text) { el.className = "alert alert--" + type; el.textContent = text; el.hidden = false; }
const msg = document.getElementById("msg");

const regForm = document.getElementById("register-form");
if (regForm) regForm.addEventListener("submit", async e => {
  e.preventDefault(); const btn = regForm.querySelector("button"); btn.disabled = true;
  const d = Object.fromEntries(new FormData(regForm));
  if (!d.name || d.name.trim().length < 3) { showMsg(msg, "err", "Isi nama lengkap (minimal 3 karakter)."); btn.disabled = false; return; }
  if (!/^[^\s@]+@gmail\.com$/i.test(d.email)) { showMsg(msg, "err", "Gunakan alamat Gmail pribadi (@gmail.com)."); btn.disabled = false; return; }
  try { await Api.call("register", d); location.href = "pending.html"; }
  catch (err) { showMsg(msg, "err", err.message); btn.disabled = false; }
});

const loginForm = document.getElementById("login-form");
if (loginForm) {
  let email = "";
  const otpField = document.getElementById("otp-field"), btn = loginForm.querySelector("button");
  loginForm.addEventListener("submit", async e => {
    e.preventDefault(); btn.disabled = true; msg.hidden = true;
    try {
      if (otpField.hidden) {
        email = loginForm.email.value.trim();
        if (!email) { showMsg(msg, "err", "Isi alamat email Anda."); return; }
        await Api.call("requestOtp", { email });
        otpField.hidden = false; loginForm.otp.focus(); btn.textContent = "Verifikasi dan masuk";
        showMsg(msg, "ok", "Kode OTP telah dikirim ke email Anda. Berlaku 10 menit.");
      } else {
        const r = await Api.call("verifyOtp", { email, otp: loginForm.otp.value.trim() });
        Api.setToken(r.token); location.href = "dashboard.html";
      }
    } catch (err) {
      if (err.code === "PENDING") { location.href = "pending.html"; return; }
      showMsg(msg, "err", err.code === "REJECTED" ? "Pendaftaran Anda tidak disetujui. Hubungi administrator untuk informasi lebih lanjut." : err.message);
    } finally { btn.disabled = false; }
  });
}
