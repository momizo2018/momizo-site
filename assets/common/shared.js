/* 揉蔵サイト：共通の JS（見た目に関わらない処理）。読むページと置き場所は規格書 1.3 */

/* ===== 共通：Apps Script の URL ===== */
/* シートの読み込みと応募の送信の送り先。Apps Script を出し直して URL が変わったら、ここだけ直す */
const GAS_URL = "https://script.google.com/macros/s/AKfycbymfb-1zaPmaks9vQk_cmBJg2P-YCuKZFA8bLx5pZIbiTHPu_sgtex6ePEetcoQa9Bh/exec";
/* ===== 共通：Apps Script の URLここまで ===== */

/* ===== 共通：店の電話 ===== */
const SHOP_TEL = { text: "0287-33-9178", href: "tel:0287339178" };
const telLink = () => { const a = document.createElement("a"); a.href = SHOP_TEL.href; a.textContent = SHOP_TEL.text; return a; };
/* ===== 共通：店の電話ここまで ===== */

/* ===== 共通：日本時間 ===== */
/* 日本時間のいま。ymd は "2026-11-28"、y・m・d は数、min は0時からの分。見ている端末の時間帯の設定によらない */
const jstNow = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { ymd: p.year + "-" + p.month + "-" + p.day, y: Number(p.year), m: Number(p.month), d: Number(p.day), min: Number(p.hour) * 60 + Number(p.minute) };
};
/* ===== 共通：日本時間ここまで ===== */

/* ===== 共通：シートの読み込み ===== */
const loadSheet = (type, key, show, fail) => {
  let shown = null;
  const draw = (list) => {
    const sig = JSON.stringify(list);
    if (sig === shown) return;
    shown = sig;
    show(list);
  };
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(key) || "null"); } catch (e) {}
  if (Array.isArray(cached)) draw(cached);
  const ctrl = new AbortController();
  setTimeout(() => ctrl.abort(), 8000);
  fetch(GAS_URL + "?type=" + type, { signal: ctrl.signal })
    .then((r) => r.json())
    .then((d) => {
      if (!d || !d.ok || !Array.isArray(d[type])) throw new Error("bad response");
      try { localStorage.setItem(key, JSON.stringify(d[type])); } catch (e) {}
      draw(d[type]);
    })
    .catch(() => { if (shown === null) fail(); });
};
/* ===== 共通：シートの読み込みここまで ===== */

/* ===== 共通：営業時間 ===== */
/* シートの「営業時間」「特別営業時間」から、日ごとの営業時間を出す（ページに営業時間は書かない）。
   その日の営業時間は、特別営業時間があればそちらを優先し、なければ曜日の通常の営業時間。
   7曜日がそろっていない一覧は使わない（null を返す） */
const hoursModel = (list) => {
  if (!Array.isArray(list)) return null;
  const week = [], special = {};
  const okHm = (v) => /^\d{2}:\d{2}$/.test(v || "");
  list.forEach((r) => {
    if (!r) return;
    const h = okHm(r.open) && okHm(r.close) && r.open < r.close ? [r.open, r.close] : null;
    if (!h && (r.open || r.close)) return;
    if (Number.isInteger(r.wd) && r.wd >= 0 && r.wd < 7) week[r.wd] = h;
    else if (/^\d{4}-\d{2}-\d{2}$/.test(r.date || "")) special[r.date] = { h, note: String(r.note || "").replace(/\s+/g, " ").trim() };
  });
  for (let wd = 0; wd < 7; wd++) if (week[wd] === undefined) return null;
  /* 日付は "yyyy-mm-dd" の文字で扱い、曜日や足し算は UTC の 0時で計算する（時差でずれないように） */
  const parse = (ymd) => new Date(ymd + "T00:00:00Z");
  const add = (ymd, n) => { const d = parse(ymd); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const wdOf = (ymd) => parse(ymd).getUTCDay();
  /* その日の営業時間：h は [開店, 閉店]（休みは null）、special は特別営業時間の日か、note はシートのメモ */
  const day = (ymd) => {
    const sp = special[ymd];
    return sp ? { ymd, wd: wdOf(ymd), h: sp.h, special: true, note: sp.note } : { ymd, wd: wdOf(ymd), h: week[wdOf(ymd)], special: false, note: "" };
  };
  const min = (hm) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
  /* 今日から n 日ぶんの営業時間 */
  const days = (from, n) => Array.from({ length: n }, (_, i) => day(add(from, i)));
  /* いまの状態：state は open（営業中）・before（開店前）・after（閉店後）・closed（休み）。next は次に開く日（14日先まで。なければ null） */
  const status = (t) => {
    const today = day(t.ymd);
    let state = "closed";
    if (today.h) state = t.min < min(today.h[0]) ? "before" : t.min < min(today.h[1]) ? "open" : "after";
    let next = null;
    if (state === "after" || state === "closed") {
      for (let n = 1; n <= 14 && !next; n++) { const d = day(add(t.ymd, n)); if (d.h) next = Object.assign(d, { n }); }
    }
    return { state, today, next };
  };
  /* 通常の営業時間を月曜から順に並べ、続いた曜日で時刻が同じものを1つにまとめる */
  const groups = () => {
    const out = [];
    [1, 2, 3, 4, 5, 6, 0].forEach((wd) => {
      const h = week[wd], key = h ? h.join("-") : "", last = out[out.length - 1];
      if (last && last.key === key) last.wds.push(wd); else out.push({ key, h, wds: [wd] });
    });
    return out;
  };
  return { day, days, status, groups };
};
const WD = ["日", "月", "火", "水", "木", "金", "土"];
/* "2026-12-31" → "12月31日（木）" */
const mdText = (ymd) => {
  const [, m, d] = ymd.split("-").map(Number);
  return m + "月" + d + "日（" + WD[new Date(ymd + "T00:00:00Z").getUTCDay()] + "）";
};
/* シートを読めず、前回の営業時間もないときの文 */
const hoursFail = (el) => el.replaceChildren("営業時間を読み込めませんでした。お電話（", telLink(), "）でご確認ください。");
/* ===== 共通：営業時間ここまで ===== */
