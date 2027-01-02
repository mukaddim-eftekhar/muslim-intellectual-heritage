/* Muslim Intellectual Heritage — সব পেজের শেয়ার্ড কাজ
   সাইডবার, সার্চ, কার্ড, আজকের ইতিহাস, হিজরি ক্যালেন্ডার, আর্টিকেল পেজ।
   লেখার তথ্য আসে data.js-এর MIH_DATA থেকে — এক জায়গা থেকে সব পেজে। */

const $ = (s) => document.querySelector(s);
const DATA = (typeof MIH_DATA !== "undefined" && Array.isArray(MIH_DATA)) ? MIH_DATA : [];

const HIJRI_MONTHS = ["মুহররম","সফর","রবিউল আউয়াল","রবিউস সানি","জমাদিউল আউয়াল","জমাদিউস সানি",
  "রজব","শাবান","রমজান","শাওয়াল","জিলকদ","জিলহজ"];
const bnNum = (n) => String(n).replace(/\d/g, (d) => "0123456789"[d]);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- তারিখের সাহায্যকারী ---------- */
// যেকোনো ইংরেজি তারিখের হিজরি অংশ (উম্মুল কুরা হিসাব)
function hijriParts(date) {
  // বাংলাদেশে চাঁদ দেখা সৌদি হিসাবের চেয়ে সাধারণত 1 দিন পিছিয়ে
  const shifted = new Date(date.getTime() - 86400000);
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura",
    { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(shifted);
  const p = {};
  parts.forEach((x) => { p[x.type] = Number(x.value); });
  return { day: p.day, month: p.month, year: p.year };
}
function hijriText(h) {
  return `${bnNum(h.day)} ${HIJRI_MONTHS[h.month - 1]} ${bnNum(h.year)} হিজরি`;
}
function gregText(date) {
  return new Intl.DateTimeFormat("bn-BD",
    { day: "numeric", month: "long", year: "numeric" }).format(date);
}
// হিজরি তারিখ থেকে ইংরেজি তারিখ বের করা (ক্যালেন্ডারের জন্য)
// হিজরি তারিখকে একটা বাড়তে-থাকা সংখ্যায় বদলে binary search করা হয়।
function hijriOrdinal(year, month, day) {
  return (year * 12 + month) * 30 + day;
}
function hijriToGregorian(year, month, day) {
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  const target = hijriOrdinal(year, month, day);
  let lo = -45000, hi = 45000; // আজ থেকে ±প্রায় 123 বছর
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const h = hijriParts(new Date(base.getTime() + mid * 86400000));
    if (hijriOrdinal(h.year, h.month, h.day) < target) lo = mid + 1;
    else hi = mid;
  }
  return new Date(base.getTime() + lo * 86400000);
}
function hijriMonthLength(year, month) {
  const h = hijriParts(hijriToGregorian(year, month, 30));
  return (h.month === month && h.day === 30) ? 30 : 29;
}

const now = new Date();
const todayHijri = hijriParts(now);

/* ---------- সাইডবার (তিন লাইনের মেনু) ---------- */
const sidebar = $("#sidebar"), overlay = $("#overlay"), menuBtn = $("#menuBtn");
function setSidebar(open) {
  if (!sidebar) return;
  sidebar.classList.toggle("open", open);
  if (overlay) overlay.hidden = !open;
  if (menuBtn) menuBtn.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("no-scroll", open);
}
if (menuBtn) menuBtn.addEventListener("click", () => setSidebar(true));
const bottomCatBtn = $("#bottomCatBtn");
if (bottomCatBtn) bottomCatBtn.addEventListener("click", () => setSidebar(true));
const sidebarClose = $("#sidebarClose");
if (sidebarClose) sidebarClose.addEventListener("click", () => setSidebar(false));
if (overlay) overlay.addEventListener("click", () => setSidebar(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setSidebar(false); });

const yearEl = $("#year");
if (yearEl) yearEl.textContent = bnNum(now.getFullYear());

/* ---------- কার্ড ---------- */
function dateLabel(d, kind) {
  if (!d) return "—";
  if (d.label) return d.label;
  if (kind === "hijri" && d.day && d.month) {
    return `${bnNum(d.day)} ${HIJRI_MONTHS[d.month - 1]}${d.year ? " " + bnNum(d.year) + " হিজরি" : ""}`;
  }
  if (kind === "gregorian" && d.year) return `${bnNum(d.year)} খ্রি.`;
  return "—";
}
const SUBCATEGORIES = ["সাহাবায়ে কেরাম","খোলাফায়ে রাশেদীন","তাবেয়ীন","ইমাম ও ফকিহ",
  "মুহাদ্দিস","সুফি সাধক","কবি ও সাহিত্যিক","বিজ্ঞানী","খলিফা ও শাসক","খিলাফত",
  "যুদ্ধ ও বিজয়","স্থাপত্য ও প্রতিষ্ঠান"];
function itemTags(item) {
  const tags = [];
  if (item.subcategory) tags.push(item.subcategory);
  if (Array.isArray(item.tags)) tags.push(...item.tags);
  return [...new Set(tags.filter(Boolean))];
}
function cardHTML(item) {
  const tags = itemTags(item);
  const img = item.image
    ? `<a class="card-img" href="article.html?id=${encodeURIComponent(item.id)}"><img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy"></a>`
    : `<a class="card-img placeholder" href="article.html?id=${encodeURIComponent(item.id)}" aria-hidden="true" tabindex="-1"><span>MIH</span></a>`;
  return `<article class="card">
    ${img}
    <div class="cat">${esc([item.category, ...tags].filter(Boolean).join(" • "))}</div>
    <h3><a href="article.html?id=${encodeURIComponent(item.id)}">${esc(item.title)}</a></h3>
    <div class="dates">
      <div><strong>হিজরি:</strong> ${esc(dateLabel(item.hijri, "hijri"))}</div>
      <div><strong>ইংরেজি:</strong> ${esc(dateLabel(item.gregorian, "gregorian"))}</div>
    </div>
    <p>${esc(item.summary || "")}</p>
    <a class="read-more" href="article.html?id=${encodeURIComponent(item.id)}">বিস্তারিত পড়ুন ›</a>
  </article>`;
}
const EMPTY_MSG = "শীঘ্রই আসছে, ইনশাআল্লাহ।";
function renderCards(el, items, emptyMsg) {
  if (!el) return;
  el.innerHTML = items.length ? items.map(cardHTML).join("")
    : `<p class="empty">${esc(emptyMsg || EMPTY_MSG)}</p>`;
}

/* ---------- ক্যাটাগরি তালিকা ও হোমের ফিল্টার চিপ ---------- */
const cardsEl = $("#cards");
let homeCat = cardsEl ? (cardsEl.dataset.category || "সব") : "সব";
let homeSub = "সব";
// সাইডবার/লিংক থেকে ?sub=সাহাবায়ে কেরাম এলে সেই ফিল্টার চালু হবে
const querySub = new URLSearchParams(location.search).get("sub");
if (querySub && SUBCATEGORIES.includes(querySub)) homeSub = querySub;
function renderList() {
  if (!cardsEl) return;
  let items = homeCat === "সব" ? DATA : DATA.filter((i) => i.category === homeCat);
  if (homeSub !== "সব") items = items.filter((i) => itemTags(i).includes(homeSub));
  renderCards(cardsEl, items, homeSub !== "সব"
    ? `“${homeSub}” উপ-ক্যাটাগরিতে এখনো কোনো যাচাই করা লেখা যোগ করা হয়নি।`
    : undefined);
}
renderList();
function wireFilters(el, key, setValue, initial) {
  if (!el) return;
  el.querySelectorAll("button").forEach((b) =>
    b.classList.toggle("active", b.dataset[key] === initial));
  el.addEventListener("click", (e) => {
    if (e.target.tagName !== "BUTTON" || e.target.id === "subToggle") return;
    el.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
    e.target.classList.add("active");
    setValue(e.target.dataset[key]);
    renderList();
  });
}
wireFilters($("#filters"), "cat", (v) => { homeCat = v; }, homeCat);
wireFilters($("#subfilters"), "sub", (v) => { homeSub = v; }, homeSub);

// উপ-ক্যাটাগরি ভাঁজ করা: প্রথমে 4টি, "আরো দেখুন" চাপলে বাকি 8টি
const subToggle = $("#subToggle");
if (subToggle) {
  const extraSubs = document.querySelectorAll("#subfilters .extra-sub");
  // সাইডবার থেকে লুকানো উপ-ক্যাটাগরির লিংকে এলে সেটি খুলে দেখাও
  const expandSubs = () => {
    extraSubs.forEach((b) => { b.hidden = false; });
    subToggle.textContent = "কম দেখুন ▲";
    subToggle.setAttribute("aria-expanded", "true");
  };
  if ([...extraSubs].some((b) => b.dataset.sub === homeSub)) expandSubs();
  subToggle.addEventListener("click", () => {
    const opening = subToggle.getAttribute("aria-expanded") !== "true";
    if (opening) expandSubs();
    else {
      extraSubs.forEach((b) => { b.hidden = true; });
      subToggle.textContent = "আরো দেখুন ▼";
      subToggle.setAttribute("aria-expanded", "false");
    }
  });
}

/* ---------- সাম্প্রতিক আপডেট (হোমে, নতুন লেখা সবার উপরে) ---------- */
const recentEl = $("#recentCards");
if (recentEl) {
  // published (YYYY-MM-DD) অনুযায়ী নতুন থেকে পুরোনো; তারিখ না থাকলে শেষে
  const recent = [...DATA].sort((a, b) =>
    String(b.published || "").localeCompare(String(a.published || "")));
  const recentMore = $("#recentMore");
  let recentShown = 3;
  const renderRecent = () => {
    renderCards(recentEl, recent.slice(0, recentShown),
      "এখনো কোনো লেখা প্রকাশ হয়নি। প্রথম যাচাই করা লেখা যোগ হলেই এখানে সবার উপরে দেখা যাবে, ইনশাআল্লাহ।");
    if (recentMore) {
      recentMore.hidden = recent.length <= recentShown || recentShown >= 10;
      recentMore.textContent = "আরো দেখুন ▼";
    }
  };
  if (recentMore) recentMore.addEventListener("click", () => {
    recentShown = Math.min(10, recent.length);
    renderRecent();
  });
  renderRecent();
}

// মনীষী পেজে সাহাবায়ে কেরাম ও খোলাফায়ে রাশেদীনের আলাদা অংশ
renderCards($("#sahabaCards"),
  DATA.filter((i) => itemTags(i).includes("সাহাবায়ে কেরাম")),
  "সাহাবায়ে কেরামের যাচাই করা জীবনী এখনো যোগ করা হয়নি।");
renderCards($("#rashidunCards"),
  DATA.filter((i) => itemTags(i).includes("খোলাফায়ে রাশেদীন")),
  "খোলাফায়ে রাশেদীনের যাচাই করা জীবনী এখনো যোগ করা হয়নি।");

/* ---------- সার্চ (সব পেজে) ---------- */
const searchInput = $("#siteSearch");
function runSearch() {
  const box = $("#searchResults"), out = $("#searchCards");
  if (!searchInput || !box || !out) return;
  const q = searchInput.value.trim().toLowerCase();
  if (!q) { box.hidden = true; out.innerHTML = ""; return; }
  const items = DATA.filter((i) => {
    const text = [i.title, i.summary, i.category, itemTags(i).join(" "),
      i.hijri && i.hijri.label, i.gregorian && i.gregorian.label,
      Array.isArray(i.body) ? i.body.join(" ") : ""]
      .join(" ").toLowerCase();
    return text.includes(q);
  });
  box.hidden = false;
  renderCards(out, items, "এই খোঁজে কোনো লেখা পাওয়া যায়নি।");
}
if (searchInput) searchInput.addEventListener("input", runSearch);
const searchBtn = $("#searchBtn");
if (searchBtn) searchBtn.addEventListener("click", runSearch);

/* ---------- আজকের ইতিহাস ---------- */
function todaysItems() {
  return DATA.filter((i) =>
    (i.hijri && i.hijri.day === todayHijri.day && i.hijri.month === todayHijri.month) ||
    (i.gregorian && i.gregorian.day === now.getDate() && i.gregorian.month === now.getMonth() + 1));
}
const todayDatesEl = $("#todayDates");
if (todayDatesEl) {
  todayDatesEl.textContent = `${gregText(now)}  •  ${hijriText(todayHijri)}`;
}
const todays = todaysItems();
const todayEventsEl = $("#todayEvents");
if (todayEventsEl) {
  todayEventsEl.innerHTML = todays.length
    ? todays.map((i) =>
        `<div><a href="article.html?id=${encodeURIComponent(i.id)}"><strong>${esc(i.title)}</strong></a> — ${esc(i.summary || "")}</div>`).join("")
    : "আজকের তারিখের যাচাই করা ঘটনা এখনো যোগ করা হয়নি।";
}
renderCards($("#todayCards"), todays,
  "আজকের তারিখের যাচাই করা লেখা এখনো যোগ করা হয়নি।");

// দিনে একবার পপআপ (শুধু মিল থাকলে)
const popup = $("#popup");
if (popup && todays.length) {
  const key = "mih-popup-" + now.toDateString();
  try {
    if (!localStorage.getItem(key)) {
      $("#popupBody").innerHTML = `<p><strong>${esc(hijriText(todayHijri))}</strong></p>` +
        todays.map((i) =>
          `<p><a href="article.html?id=${encodeURIComponent(i.id)}"><strong>${esc(i.title)}</strong></a><br>${esc(i.summary || "")}</p>`).join("");
      popup.hidden = false;
      localStorage.setItem(key, "1");
    }
  } catch (e) { /* localStorage না থাকলে পপআপ বাদ */ }
}
const popupClose = $("#popupClose");
if (popupClose && popup) popupClose.addEventListener("click", () => { popup.hidden = true; });

/* ---------- ক্যালেন্ডার (হিজরি ও ইংরেজি — টগলে বদলানো যায়) ---------- */
const calGrid = $("#calGrid");
if (calGrid) {
  const hijriTodayEl = $("#hijriToday");
  if (hijriTodayEl) {
    hijriTodayEl.textContent =
      `আজ ${hijriText(todayHijri)} • ${gregText(now)}।`;
  }
  let mode = "hijri"; // "hijri" অথবা "gregorian"
  let viewHijri = { year: todayHijri.year, month: todayHijri.month };
  let viewGreg = { year: now.getFullYear(), month: now.getMonth() + 1 };

  const gregShort = (date) => new Intl.DateTimeFormat("bn-BD",
    { day: "numeric", month: "short" }).format(date);
  const gregMonthTitle = (year, month) => new Intl.DateTimeFormat("bn-BD",
    { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));

  // একটি নির্দিষ্ট দিনের সঙ্গে মিল থাকা লেখা (হিজরি অথবা ইংরেজি তারিখে)
  function itemsOnDate(hijri, gregDate) {
    return DATA.filter((i) =>
      (i.hijri && i.hijri.month === hijri.month && i.hijri.day === hijri.day) ||
      (i.gregorian && i.gregorian.month === gregDate.getMonth() + 1 &&
        i.gregorian.day === gregDate.getDate()));
  }
  function cellHTML(big, small, isToday, items, dataAttrs, label) {
    return `<button type="button" class="cal-cell${isToday ? " today" : ""}${items.length ? " has-items" : ""}"
      ${dataAttrs} aria-label="${esc(label)}">
      <span class="cal-big-day">${esc(big)}</span>
      <span class="cal-small-day">${esc(small)}</span>
      ${items.length ? `<span class="cal-dot" aria-hidden="true"></span>` : ""}
    </button>`;
  }

  function renderCalendar() {
    let html = "";
    if (mode === "hijri") {
      const { year, month } = viewHijri;
      $("#calTitle").textContent = `${HIJRI_MONTHS[month - 1]} ${bnNum(year)} হিজরি`;
      const first = hijriToGregorian(year, month, 1);
      const len = hijriMonthLength(year, month);
      const last = hijriToGregorian(year, month, len);
      $("#calGregRange").textContent = `ইংরেজি: ${gregText(first)} — ${gregText(last)}`;
      for (let i = 0; i < first.getDay(); i++) html += `<span class="cal-cell blank"></span>`;
      for (let d = 1; d <= len; d++) {
        const g = hijriToGregorian(year, month, d);
        const isToday = year === todayHijri.year && month === todayHijri.month && d === todayHijri.day;
        html += cellHTML(bnNum(d), gregShort(g), isToday,
          itemsOnDate({ month, day: d }, g),
          `data-hijri-day="${d}"`,
          `${bnNum(d)} ${HIJRI_MONTHS[month - 1]} ${bnNum(year)} হিজরি, ${gregText(g)}`);
      }
    } else {
      const { year, month } = viewGreg;
      $("#calTitle").textContent = gregMonthTitle(year, month);
      const first = new Date(year, month - 1, 1);
      const len = new Date(year, month, 0).getDate();
      const last = new Date(year, month - 1, len);
      $("#calGregRange").textContent =
        `হিজরি: ${hijriText(hijriParts(first))} — ${hijriText(hijriParts(last))}`;
      for (let i = 0; i < first.getDay(); i++) html += `<span class="cal-cell blank"></span>`;
      for (let d = 1; d <= len; d++) {
        const g = new Date(year, month - 1, d);
        const h = hijriParts(g);
        const isToday = year === now.getFullYear() && month === now.getMonth() + 1 && d === now.getDate();
        html += cellHTML(bnNum(d), `${bnNum(h.day)} ${HIJRI_MONTHS[h.month - 1]}`, isToday,
          itemsOnDate(h, g),
          `data-greg-day="${d}"`,
          `${gregText(g)}, ${hijriText(h)}`);
      }
    }
    calGrid.innerHTML = html;
  }

  function setMode(next) {
    mode = next;
    const hBtn = $("#calModeHijri"), gBtn = $("#calModeGreg");
    if (hBtn && gBtn) {
      hBtn.classList.toggle("active", mode === "hijri");
      gBtn.classList.toggle("active", mode === "gregorian");
      hBtn.setAttribute("aria-pressed", String(mode === "hijri"));
      gBtn.setAttribute("aria-pressed", String(mode === "gregorian"));
    }
    renderCalendar();
  }
  const hBtn = $("#calModeHijri"), gBtn = $("#calModeGreg");
  if (hBtn) hBtn.addEventListener("click", () => setMode("hijri"));
  if (gBtn) gBtn.addEventListener("click", () => setMode("gregorian"));

  calGrid.addEventListener("click", (e) => {
    const cell = e.target.closest(".cal-cell[data-hijri-day], .cal-cell[data-greg-day]");
    if (!cell) return;
    let items, title;
    if (cell.dataset.hijriDay) {
      const d = Number(cell.dataset.hijriDay);
      const g = hijriToGregorian(viewHijri.year, viewHijri.month, d);
      items = itemsOnDate({ month: viewHijri.month, day: d }, g);
      title = `${bnNum(d)} ${HIJRI_MONTHS[viewHijri.month - 1]}-এর লেখা`;
    } else {
      const d = Number(cell.dataset.gregDay);
      const g = new Date(viewGreg.year, viewGreg.month - 1, d);
      items = itemsOnDate(hijriParts(g), g);
      title = `${gregText(g)}-এর লেখা`;
    }
    const section = $("#calDaySection");
    section.hidden = false;
    $("#calDayTitle").textContent = title;
    renderCards($("#calDayCards"), items,
      "এই দিনের যাচাই করা লেখা এখনো যোগ করা হয়নি।");
    section.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("#calPrev").addEventListener("click", () => {
    if (mode === "hijri") {
      viewHijri.month--;
      if (viewHijri.month < 1) { viewHijri.month = 12; viewHijri.year--; }
    } else {
      viewGreg.month--;
      if (viewGreg.month < 1) { viewGreg.month = 12; viewGreg.year--; }
    }
    renderCalendar();
  });
  $("#calNext").addEventListener("click", () => {
    if (mode === "hijri") {
      viewHijri.month++;
      if (viewHijri.month > 12) { viewHijri.month = 1; viewHijri.year++; }
    } else {
      viewGreg.month++;
      if (viewGreg.month > 12) { viewGreg.month = 1; viewGreg.year++; }
    }
    renderCalendar();
  });
  $("#calTodayBtn").addEventListener("click", () => {
    viewHijri = { year: todayHijri.year, month: todayHijri.month };
    viewGreg = { year: now.getFullYear(), month: now.getMonth() + 1 };
    renderCalendar();
  });
  renderCalendar();
}

/* ---------- আর্টিকেল পেজ (article.html?id=...) ---------- */
const articleBox = $("#articleBox");
if (articleBox) {
  const id = new URLSearchParams(location.search).get("id");
  const item = DATA.find((i) => i.id === id);
  // লেখার ভেতরে [[id|নাম]] থাকলে অভ্যন্তরীণ লিংক বানায়
  const linkify = (text) => esc(text).replace(
    /\[\[([a-z0-9-]+)\|([^\]]+)\]\]/gi,
    (m, targetId, label) =>
      DATA.some((i) => i.id === targetId)
        ? `<a class="internal-link" href="article.html?id=${encodeURIComponent(targetId)}">${label}</a>`
        : label);

  if (!item) {
    articleBox.innerHTML = `<p class="empty">এই লেখাটি পাওয়া যায়নি। হয়তো এখনো যোগ করা হয়নি।</p>
      <p><a href="index.html">হোমপেজে ফিরুন ›</a></p>`;
  } else {
    document.title = `${item.title} | Muslim Intellectual Heritage`;
    // SEO/শেয়ারিং: লেখা অনুযায়ী meta ও Open Graph হালনাগাদ
    const setMeta = (sel, val) => { const el = document.querySelector(sel); if (el && val) el.setAttribute("content", val); };
    const pageUrl = location.origin + location.pathname + "?id=" + encodeURIComponent(item.id);
    const imgUrl = item.image
      ? new URL(item.image, location.href).href
      : new URL("%E0%A6%95%E0%A6%B8%E0%A6%B0%E0%A7%81%E0%A6%B2%20%E0%A6%86%E0%A6%B6%E0%A6%BF%E0%A6%95.jpg", location.href).href;
    setMeta('meta[name="description"]', item.summary || item.title);
    setMeta('meta[property="og:title"]', document.title);
    setMeta('meta[property="og:description"]', item.summary || item.title);
    setMeta('meta[property="og:url"]', pageUrl);
    setMeta('meta[property="og:image"]', imgUrl);
    const canon = document.querySelector('link[rel="canonical"]');
    if (canon) canon.setAttribute("href", pageUrl);
    const crumb = $("#crumbCat");
    if (crumb) crumb.textContent = item.category || "লেখা";

    const body = Array.isArray(item.body) ? item.body : [];
    const sources = Array.isArray(item.sources) ? item.sources : [];
    // ছবি থাকলে উপরের অংশে (শিরোনাম+সারাংশ) খুব হালকা ফেড ব্যাকগ্রাউন্ড;
    // আইভরি আস্তরণ ~92%, ছবি শুধু আবছা বোঝা যায়। মূল লেখা পরিষ্কার।
    const heroStyle = item.image
      ? ` style="background-image:linear-gradient(rgba(248,244,233,.92),rgba(248,244,233,.92)),url('${esc(item.image)}')"`
      : "";
    articleBox.innerHTML = `
      <div class="article-hero"${heroStyle}>
      <div class="cat">${esc([item.category, ...itemTags(item)].filter(Boolean).join(" • "))}</div>
      <h1>${esc(item.title)}</h1>
      <div class="dates article-dates">
        <div><strong>হিজরি:</strong> ${esc(dateLabel(item.hijri, "hijri"))}</div>
        <div><strong>ইংরেজি:</strong> ${esc(dateLabel(item.gregorian, "gregorian"))}</div>
      </div>
      ${item.summary ? `<p class="article-summary">${linkify(item.summary)}</p>` : ""}
      </div>
      ${body.map((p) => `<p>${linkify(p)}</p>`).join("")}
      <div class="article-links share-links">
        <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.href)}" target="_blank" rel="noopener">Facebook-এ শেয়ার করুন</a>
        <a href="https://wa.me/?text=${encodeURIComponent(item.title + " " + location.href)}" target="_blank" rel="noopener">WhatsApp-এ পাঠান</a>
      </div>
      <div class="article-links">
        ${item.facebook ? `<a href="${esc(item.facebook)}" target="_blank" rel="noopener">এই লেখাটি Facebook পেজে পড়ুন</a>` : ""}
        ${item.youtube ? `<a href="${esc(item.youtube)}" target="_blank" rel="noopener">YouTube-এ ভিডিও দেখুন</a>` : ""}
      </div>
      ${sources.length ? `<h2 class="section-title">তথ্যসূত্র</h2>
        <ul class="sources">${sources.map((s) => {
          const name = typeof s === "string" ? s : (s.name || "");
          const url = typeof s === "string" ? "" : (s.url || "");
          return `<li>${url
            ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>`
            : esc(name)}</li>`;
        }).join("")}</ul>` : ""}`;

    const related = (Array.isArray(item.related) ? item.related : [])
      .map((rid) => DATA.find((i) => i.id === rid)).filter(Boolean);
    if (related.length) {
      $("#relatedSection").hidden = false;
      renderCards($("#relatedCards"), related);
    }
  }
}

/* ---------- হোম পেজে আতশবাজি (Google Doodle-ধাঁচে) ----------
   বিশেষ দিনে পেজ খুললেই নিজে চলে; অন্য দিনে নামে ক্লিক করলে একবার চলে।
   5-6টি বিস্ফোরণের পর নিজে বন্ধ হয়ে যায়, লেখা পড়ায় বাধা দেয় না। */

// বিশেষ দিনের তালিকা — দরকার হলে এখানেই দিন যোগ/বাদ দেওয়া যাবে।
// হিজরি মাসের নম্বর: রমজান 9, শাওয়াল 10, জিলহজ 12।
// মনে রাখতে হবে: চাঁদ দেখা অনুযায়ী বাংলাদেশে তারিখ একদিন এদিক-ওদিক হতে পারে।
const SPECIAL_HIJRI_DAYS = [
  { month: 9, day: 1 },   // রমজান শুরু
  { month: 10, day: 1 },  // ঈদুল ফিতর
  { month: 12, day: 10 }, // ঈদুল আজহা
];
const SPECIAL_GREGORIAN_DAYS = [
  { month: 1, day: 1 }, // 1 জানুয়ারি (ইংরেজি নববর্ষ)
];
function isSpecialDay() {
  const hijriHit = SPECIAL_HIJRI_DAYS.some(
    (d) => d.month === todayHijri.month && d.day === todayHijri.day);
  const gregHit = SPECIAL_GREGORIAN_DAYS.some(
    (d) => d.month === now.getMonth() + 1 && d.day === now.getDate());
  return hijriHit || gregHit;
}

const fireworksCanvas = $("#fireworksCanvas");
if (fireworksCanvas) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fctx = fireworksCanvas.getContext("2d");
  // সোনালি/সাদা কণা — MIH-এর নিজস্ব রঙের সঙ্গে মিলিয়ে
  const FIREWORK_COLORS = ["#ffd968", "#c9a24b", "#fff3c4", "#ffffff", "#e8d9ae"];
  let particles = [];
  let burstsLeft = 0;
  let burstTimer = null;
  let rafId = null;
  let viewW = 0, viewH = 0;

  function sizeCanvas() {
    // মোবাইলে হালকা রাখতে পিক্সেল-ঘনত্ব সীমিত রাখা হয়েছে
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    fireworksCanvas.width = Math.round(viewW * dpr);
    fireworksCanvas.height = Math.round(viewH * dpr);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burst() {
    // বিস্ফোরণ পর্দার উপরের দিকে, যাতে পড়ার লেখা কম ঢাকে
    const cx = viewW * (0.15 + Math.random() * 0.7);
    const cy = viewH * (0.08 + Math.random() * 0.77); // পুরো পেজজুড়ে
    const count = viewW < 640 ? 28 : 45; // ছোট পর্দায় কম কণা
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 3.4;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        life: 1,
        decay: 0.008 + Math.random() * 0.008,
        size: 1.4 + Math.random() * 1.8,
        color: FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)],
      });
    }
  }

  function step() {
    fctx.clearRect(0, 0, viewW, viewH);
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.985;   // বাতাসের বাধা
      p.vy = p.vy * 0.985 + 0.035; // হালকা মাধ্যাকর্ষণ
      p.life -= p.decay;
      fctx.globalAlpha = Math.max(p.life, 0);
      fctx.fillStyle = p.color;
      fctx.beginPath();
      fctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fctx.fill();
    }
    fctx.globalAlpha = 1;
    if (particles.length || burstsLeft > 0) {
      rafId = requestAnimationFrame(step);
    } else {
      // সব কণা শেষ — অ্যানিমেশন পুরোপুরি বন্ধ, পর্দা পরিষ্কার
      rafId = null;
      fctx.clearRect(0, 0, viewW, viewH);
    }
  }

  function launchFireworks() {
    if (reduceMotion.matches) return; // গতি কমানোর সেটিং থাকলে একদম বন্ধ
    if (rafId !== null || burstsLeft > 0) return; // চলমান থাকলে আবার শুরু নয়
    sizeCanvas();
    burstsLeft = 10;
    const fireNext = () => {
      if (burstsLeft <= 0) { burstTimer = null; return; }
      burst();
      burstsLeft--;
      burstTimer = setTimeout(fireNext, 320 + Math.random() * 260);
    };
    fireNext();
    rafId = requestAnimationFrame(step);
  }

  // নামে ক্লিক করলে যেকোনো দিন আবার একবার আতশবাজি
  const liveName = $(".live-name");
  if (liveName) liveName.addEventListener("click", launchFireworks);

  // ট্যাব লুকিয়ে ফেললে অ্যানিমেশন থামিয়ে দেওয়া (ব্যাটারি বাঁচাতে)
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    if (burstTimer) { clearTimeout(burstTimer); burstTimer = null; }
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    particles = [];
    burstsLeft = 0;
    fctx.clearRect(0, 0, viewW, viewH);
  });

  // বিশেষ দিনে পেজ খুললেই নিজে চলবে; অন্য দিনে শুধু ক্লিকে
  if (isSpecialDay()) {
    window.addEventListener("load", () => setTimeout(launchFireworks, 350));
  }
}

/* ---------- হোম পেজের ছবির স্লাইডশো ---------- */
const slideshow = $("#homeSlideshow");
if (slideshow) {
  const slides = [...slideshow.querySelectorAll(".slide")];
  const dots = [...slideshow.querySelectorAll(".slide-dots button")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;
  let slideTimer = null;

  function showSlide(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle("active", i === current));
    dots.forEach((d, i) => d.classList.toggle("active", i === current));
  }
  function stopSlides() {
    if (slideTimer) { clearInterval(slideTimer); slideTimer = null; }
  }
  function startSlides() {
    // গতি কমানোর সেটিং থাকলে প্রথম ছবিই স্থির থাকবে, নিজে বদলাবে না
    if (reduceMotion.matches || slides.length < 2) return;
    stopSlides();
    slideTimer = setInterval(() => showSlide(current + 1), 4000); // প্রতি 4 সেকেন্ডে বদল
  }

  // ডটে ক্লিক করলে সেই ছবি, তারপর আবার নিজে চলতে থাকে
  dots.forEach((dot, i) => dot.addEventListener("click", () => { showSlide(i); startSlides(); }));
  // ছবির উপর হাত/কার্সর রাখলে থামবে, সরালে আবার চলবে
  slideshow.addEventListener("pointerenter", stopSlides);
  slideshow.addEventListener("pointerleave", startSlides);
  slideshow.addEventListener("focusin", stopSlides);
  slideshow.addEventListener("focusout", startSlides);
  // ট্যাব লুকালে থামিয়ে দেওয়া (ব্যাটারি বাঁচাতে)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopSlides(); else startSlides();
  });

  startSlides();
}

/* ---------- PWA (ফোনে ইনস্টল) ---------- */
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
