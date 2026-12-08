document.querySelectorAll("[data-logo]").forEach(img => {
  img.src = window.APP_CONFIG.LOGO_SRC;
  img.addEventListener("error", () => { img.hidden = true; }); // teks nama tetap tampil
});
const toggle = document.querySelector(".nav__toggle"), nav = document.getElementById("nav");
if (toggle && nav) {
  const set = open => { nav.classList.toggle("is-open", open); toggle.setAttribute("aria-expanded", open); };
  toggle.addEventListener("click", () => set(!nav.classList.contains("is-open")));
  nav.addEventListener("click", e => { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
}
document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());

document.querySelectorAll("[data-version]").forEach(el => el.textContent = window.APP_CONFIG.VERSION);
