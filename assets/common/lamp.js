/* 揉蔵サイト：共通の JS（灯りが点く・奥の層の視差）。読むページと置き場所は規格書 1.3 */

/* ===== 共通：灯りが点く・奥の層の視差 ===== */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* 灯る中身（どれを灯すかは、ここだけで決める） */
  const LIT = "main > :not(:has(> .wrap)), main .wrap > *, .foot-body";
  /* 指定を読めないブラウザ（:has() が無いなど）では隠さない。隠したまま灯せなくなるため */
  let readable = true;
  try { document.querySelector(LIT); } catch (e) { readable = false; }
  if (readable && !reduce && "IntersectionObserver" in window) {
    /* 最初の1コマから隠しておき、画面に入ったら dur-light で点ける。開いたときに見えているものは、頭の写真と一斉に点く */
    root.classList.add("js");
    const style = document.createElement("style");
    style.textContent = ".js :is(" + LIT + "):not(.on) { opacity: 0; } .js :is(" + LIT + ").on { animation: lamp-on var(--dur-light) var(--ease); }";
    document.head.append(style);
    addEventListener("DOMContentLoaded", () => {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
      document.querySelectorAll(LIT).forEach((el) => io.observe(el));
    });
  }
  /* CSSで動かせるブラウザはCSSに任せる。使えないときだけ、パソコンに限ってここで動かす（スマホはスクロールとずれてカクつくため） */
  if (reduce || CSS.supports("animation-timeline: scroll()") || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  addEventListener("DOMContentLoaded", () => {
    const img = document.querySelector(".key img");
    if (!img) return;
    img.style.willChange = "transform";
    const k = parseFloat(getComputedStyle(root).getPropertyValue("--parallax")) || 0;
    let ticking = false;
    const move = () => { ticking = false; const y = Math.min(scrollY, 640); img.style.transform = "translate3d(0," + (y * k).toFixed(1) + "px,0)"; };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
    move();
  });
})();
/* ===== 共通：灯りが点く・奥の層の視差ここまで ===== */
