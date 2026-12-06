/* 揉蔵サイト：共通の JS（三本線のメニュー・画面下のメニュー・写真の送りボタン）。読むページと置き場所は規格書 1.3 */

/* ===== 共通：三本線のメニュー ===== */
(() => {
  const btn = document.getElementById("menu-btn");
  const menu = document.getElementById("site-menu");
  if (!btn || !menu) return;
  const root = document.documentElement;
  if (typeof menu.showModal !== "function") { btn.hidden = true; return; }
  btn.addEventListener("click", () => { menu.showModal(); root.classList.add("has-menu"); btn.setAttribute("aria-expanded", "true"); });
  menu.addEventListener("close", () => { root.classList.remove("has-menu"); btn.setAttribute("aria-expanded", "false"); btn.focus(); });
  menu.querySelector(".menu-close").addEventListener("click", () => menu.close());
  menu.addEventListener("click", (e) => { if (e.target === menu) menu.close(); });
  const bar = document.getElementById("status");
  if (bar) {
    const place = () => {
      const on = bar.isConnected && bar.classList.contains("on") && !bar.classList.contains("hide");
      root.style.setProperty("--menu-bar", on ? bar.offsetHeight + "px" : "0px");
    };
    new MutationObserver(place).observe(bar, { attributes: true, attributeFilter: ["class"] });
    if (window.ResizeObserver) new ResizeObserver(place).observe(bar);
    place();
  }
})();
/* ===== 共通：三本線のメニューここまで ===== */

/* ===== 共通：画面下のメニュー ===== */
(() => {
  const dock = document.getElementById("dock");
  const until = dock && document.querySelector(dock.dataset.until);
  if (!until) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    const hide = until.getBoundingClientRect().top < innerHeight;
    dock.classList.toggle("hide", hide);
    dock.inert = hide;
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  update();
})();
/* ===== 共通：画面下のメニューここまで ===== */

/* ===== 共通：写真の送りボタン ===== */
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const phButtons = (root) => root.querySelectorAll(".ph").forEach((ph) => {
  if (ph.dataset.btn || ph.children.length < 2) return;
  ph.dataset.btn = "1";
  const box = document.createElement("div");
  box.className = "ph-box";
  ph.before(box);
  box.append(ph);
  const make = (cls, label, txt, dir) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ph-btn " + cls;
    b.setAttribute("aria-label", label);
    b.textContent = txt;
    b.addEventListener("click", () => ph.scrollBy({ left: dir * ph.clientWidth * .8, behavior: reduce.matches ? "auto" : "smooth" }));
    box.append(b);
    return b;
  };
  const prev = make("prev", "前の写真", "←", -1);
  const next = make("next", "次の写真", "→", 1);
  const update = () => {
    prev.disabled = ph.scrollLeft <= 1;
    next.disabled = ph.scrollLeft >= ph.scrollWidth - ph.clientWidth - 1;
  };
  ph.addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  ph.querySelectorAll("img").forEach((img) => img.addEventListener("load", update));
  update();
});
phButtons(document);
/* ===== 共通：写真の送りボタンここまで ===== */
