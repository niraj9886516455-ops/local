/* Shared helpers used by every page: login storage, API calls, location, header, footer, cards. */

const store = {
  get token() { return localStorage.getItem("token"); },
  get role()  { return localStorage.getItem("role"); },
  get name()  { return localStorage.getItem("name") || ""; },
  get shop()  { return localStorage.getItem("shop_name") || ""; },
  save(d) {
    localStorage.setItem("token", d.token);
    localStorage.setItem("role", d.role);
    localStorage.setItem("name", d.name);
    localStorage.setItem("shop_name", d.shop_name);
  },
  clear() { ["token", "role", "name", "shop_name"].forEach(k => localStorage.removeItem(k)); }
};

/* The customer's chosen place and search distance, remembered in the browser. */
const place = {
  get() {
    try {
      const p = JSON.parse(localStorage.getItem("place"));
      return p && isFinite(p.lat) && isFinite(p.lng) ? p : null;
    } catch (e) { return null; }
  },
  set(p) { localStorage.setItem("place", JSON.stringify({ lat: p.lat, lng: p.lng, label: p.label })); },
  get radius() { return localStorage.getItem("radius") || "5"; },
  set radius(v) { localStorage.setItem("radius", v); },
  /* true when the customer chose a place and wants nearby results only */
  get near() { return !!this.get() && this.radius !== "all"; },
  /* the lat/lng/radius part of an API query string ("" when searching everywhere) */
  query() {
    const p = this.get();
    return this.near ? "lat=" + p.lat + "&lng=" + p.lng + "&radius=" + this.radius : "";
  }
};

/* Make an element with a class and (safe) text. textContent means typed text can never run as code. */
function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

/* Line icons (24x24, drawn with strokes) used instead of emoji. */
const ICONS = {
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  directions: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  bag: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  store: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  left: '<polyline points="15 18 9 12 15 6"/>',
  right: '<polyline points="9 18 15 12 9 6"/>',
  down: '<polyline points="6 9 12 15 18 9"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>',
  box: '<path d="M21 16V8l-9-5-9 5v8l9 5 9-5z"/><polyline points="3.3 7 12 12 20.7 7"/><line x1="12" y1="22" x2="12" y2="12"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  percent: '<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  arrow: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  locate: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><line x1="12" y1="1" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="23"/><line x1="1" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="23" y2="12"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>'
};
/* ico("pin", 16) -> a small inline SVG icon that takes the text colour around it. */
function ico(name, size = 18) {
  const s = el("span", "ico");
  s.innerHTML = '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || "") + "</svg>";
  return s;
}
/* Put an icon (and optional text) inside an element. */
function withIcon(node, name, text, size, after) {
  const i = ico(name, size || 16);
  if (after) { if (text) node.appendChild(document.createTextNode(text + " ")); node.appendChild(i); }
  else { node.appendChild(i); if (text) node.appendChild(document.createTextNode(" " + text)); }
  return node;
}

function money(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
function fmtKm(d) { return d < 1 ? Math.max(Math.round(d * 100) * 10, 50) + " m" : d.toFixed(1) + " km"; }
function mapsLink(lat, lng) { return "https://www.google.com/maps/dir/?api=1&destination=" + lat + "," + lng; }

/* Talk to the Flask API. Adds the login token automatically. */
async function api(path, { method = "GET", body } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (store.token) headers["Authorization"] = "Bearer " + store.token;
  let res;
  try {
    res = await fetch(path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch (e) {
    return { ok: false, status: 0, data: { error: "Cannot reach the server. Is it running?" } };
  }
  let data = {};
  try { data = await res.json(); } catch (e) { /* no JSON body */ }
  if (res.status === 401 && store.token && path !== "/api/login") {   // token expired or invalid
    store.clear();
    window.location.href = "/login.html";
  }
  return { ok: res.ok, status: res.status, data };
}

function toast(message, type = "ok") {
  let box = document.getElementById("toasts");
  if (!box) { box = el("div"); box.id = "toasts"; document.body.appendChild(box); }
  const t = el("div", "toast " + type, message);
  box.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

/* Send people without the right role to the login page. */
function requireRole(role) {
  if (!store.token || store.role !== role) { window.location.href = "/login.html"; return false; }
  return true;
}
function logout() { store.clear(); window.location.href = "/"; }

/* ---------------- location: "use my location" + place search ---------------- */
function currentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error("Your browser cannot share its location. Search your area instead.")); return; }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      err => reject(new Error(err.code === 1
        ? "Location permission is blocked. Allow it in your browser, or search your area instead."
        : "Could not get your location. Search your area instead.")),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  });
}
function shortLabel(s) { return s.split(",").slice(0, 2).join(",").trim(); }

/* A small box: [Use my current location]  or  [type an area / pincode + Search]. Calls onPick({lat,lng,label}). */
function locationWidget(onPick) {
  const box = el("div", "locw");
  const useBtn = withIcon(el("button", "btn ghost"), "locate", "Use my current location", 18);
  useBtn.type = "button";
  const row = el("div", "locw-row");
  const input = el("input");
  input.type = "search";
  input.placeholder = "Area, locality or pincode (e.g. 500034)";
  input.setAttribute("aria-label", "Search an area or pincode");
  const go = el("button", "btn", "Search");
  go.type = "button";
  row.append(input, go);
  const status = el("div", "locw-status");
  status.setAttribute("role", "status");
  const results = el("ul", "locw-results");
  box.append(useBtn, el("div", "locw-or", "or"), row, status, results,
             el("small", "locw-credit", "Place search © OpenStreetMap contributors"));

  const say = (msg, type) => { status.textContent = msg || ""; status.className = "locw-status " + (type || ""); };

  useBtn.onclick = async () => {
    results.innerHTML = "";
    say("Finding your location…");
    useBtn.disabled = true;
    try {
      const p = await currentPosition();
      say("Got it.", "ok");
      onPick({ lat: p.lat, lng: p.lng, label: "Your current location" });
    } catch (e) { say(e.message, "err"); }
    useBtn.disabled = false;
  };

  async function search() {
    const q = input.value.trim();
    results.innerHTML = "";
    if (q.length < 3) { say("Type at least 3 characters.", "err"); return; }
    say("Searching…");
    go.disabled = true;
    const r = await api("/api/geocode?q=" + encodeURIComponent(q));
    go.disabled = false;
    if (!r.ok) { say(r.data.error || "Search failed.", "err"); return; }
    if (!r.data.length) { say("No place found. Try a nearby landmark or the pincode.", "err"); return; }
    say("Choose your place:");
    r.data.forEach(p => {
      const li = el("li");
      const b = el("button", "", p.label);
      b.type = "button";
      b.onclick = () => { results.innerHTML = ""; say(""); onPick({ lat: p.lat, lng: p.lng, label: shortLabel(p.label) }); };
      li.appendChild(b);
      results.appendChild(li);
    });
  }
  go.onclick = search;
  input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); search(); } });
  return box;
}

/* The pop-up a customer uses to choose where they are. */
function openLocationPicker(onDone) {
  const overlay = el("div", "overlay");
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Choose your location");
  const modal = el("div", "modal");
  const close = el("button", "modal-x", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  const shut = () => { overlay.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = e => { if (e.key === "Escape") shut(); };
  close.onclick = shut;
  document.addEventListener("keydown", onKey);
  overlay.addEventListener("click", e => { if (e.target === overlay) shut(); });

  const widget = locationWidget(p => { place.set(p); if (place.radius === "all") place.radius = "5"; shut(); onDone(p); });
  const demo = el("button", "linkbtn", "Use the demo area (for presentations)");
  demo.type = "button";
  demo.onclick = async () => {
    const r = await api("/api/config");
    if (!r.ok) { toast("Could not load the demo area", "err"); return; }
    place.set(r.data.demo);
    if (place.radius === "all") place.radius = "5";
    shut();
    onDone(place.get());
  };
  modal.append(close, el("h2", "", "Where are you shopping from?"),
               el("p", "muted", "We will show shops and items near this place."), widget, demo);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  modal.querySelector("button.btn").focus();
}

/* ---------------- header + footer ---------------- */
const ANNOUNCEMENTS = [
  ["pin", "Shops within <b>5 km</b> of you · see what is available before you go"],
  ["percent", "Real offers, <b>set by the shop owners</b> themselves"],
  ["phone", "Call the shop, get directions, or just walk in"],
  ["store", "Own a shop? <b>Open your online shop</b> today"]
];

function startAnnouncements(bar) {
  const msgs = ANNOUNCEMENTS.map(([icon, html], i) => {
    const m = el("div", "msg" + (i === 0 ? " on" : ""));
    const span = el("span");
    span.innerHTML = html;                    // fixed text written above, never user input
    m.append(ico(icon, 15), span);
    bar.appendChild(m);
    return m;
  });
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let i = 0;
  setInterval(() => {
    msgs[i].classList.remove("on");
    i = (i + 1) % msgs.length;
    msgs[i].classList.add("on");
  }, 4200);
}

/* opts.search(text): live search while typing (listing page). Without it, pressing Enter opens the listing page.
   opts.searchValue: text to put in the box.  opts.location(place): called after the customer picks a place. */
function renderHeader(opts = {}) {
  const header = document.getElementById("site-header");
  header.innerHTML = "";

  const bar = el("div", "announce");
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Announcements");
  startAnnouncements(bar);

  const main = el("div", "header-main");
  const logo = el("a", "logo");
  logo.href = "/";
  const mark = el("div", "logo-mark");
  mark.appendChild(ico("bag", 20));
  logo.append(mark);
  const name = el("span", "", "Local");
  name.appendChild(el("em", "", "Marketplace"));
  logo.appendChild(name);
  main.appendChild(logo);

  if (opts.location) {
    const chip = el("button", "loc-chip");
    chip.type = "button";
    const draw = () => {
      const p = place.get();
      chip.innerHTML = "";
      chip.append(ico("pin", 16), el("span", "chip-label", p ? p.label : "Set location"), ico("down", 14));
    };
    draw();
    window.redrawLocationChip = draw;          // pages call this whenever the place changes
    chip.onclick = () => openLocationPicker(p => { draw(); opts.location(p); });
    main.appendChild(chip);
  }

  const wrap = el("div", "search");
  const sIcon = ico("search", 18);
  sIcon.classList.add("search-ico");
  wrap.appendChild(sIcon);
  const input = el("input");
  input.type = "search";
  input.placeholder = "Search for pots, kurtas, honey, repairs…";
  input.setAttribute("aria-label", "Search products");
  if (opts.searchValue) input.value = opts.searchValue;
  if (opts.search) {
    let timer;
    input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => opts.search(input.value.trim()), 250); });
  }
  input.addEventListener("keydown", e => {
    if (e.key === "Enter" && !opts.search && input.value.trim()) {
      window.location.href = "/products.html?search=" + encodeURIComponent(input.value.trim());
    }
  });
  wrap.appendChild(input);
  main.appendChild(wrap);

  const nav = el("nav", "user-nav");
  nav.setAttribute("aria-label", "Account");
  const link = (label, href, cls) => {
    const a = el("a", cls || "", label);
    a.href = href;
    if (window.location.pathname === href) a.classList.add("current");
    nav.appendChild(a);
  };
  if (store.token && store.role === "vendor") {
    link("Sell products", "/add-product.html");
    link("My listings", "/my-listings.html", "keep");
    link("Shop settings", "/shop-settings.html");
    nav.appendChild(el("span", "who", store.shop));
  } else if (store.token && store.role === "admin") {
    link("Admin panel", "/admin.html", "keep");
  } else {
    link("Login", "/login.html", "keep");
    link("Sell with us", "/register.html", "cta");
  }
  if (store.token) {
    const out = el("button", "", "Logout");
    out.type = "button";
    out.onclick = logout;
    nav.appendChild(out);
  }
  main.appendChild(nav);

  const sub = el("div", "subnav");
  const subInner = el("div", "subnav-inner");
  sub.setAttribute("aria-label", "Shop sections");
  const sl = (label, href, cls) => { const a = el("a", cls || "", label); a.href = href; subInner.appendChild(a); };
  sl("New arrivals", "/products.html?sort=new");
  sl("Offers", "/products.html?deals=1", "hot");
  ["Handicrafts", "Apparel", "Groceries", "Electronics", "Home & Decor", "Services"].forEach(c =>
    sl(c, "/products.html?category=" + encodeURIComponent(c)));
  subInner.appendChild(el("span", "grow"));
  sl("Shops near me", "/products.html");
  sub.appendChild(subInner);

  header.append(bar, main, sub);
}

function renderFooter() {
  const f = document.getElementById("site-footer");
  if (!f) return;
  f.innerHTML = "";
  const top = el("div", "foot-top");
  const col = (title, links) => {
    const d = el("div");
    d.appendChild(el("h4", "", title));
    links.forEach(([t, h]) => { const a = el("a", "", t); a.href = h; d.appendChild(a); });
    return d;
  };
  const brand = el("div");
  const brandName = el("span", "brand");
  brandName.append(ico("bag", 22), document.createTextNode(" Local Marketplace"));
  brand.append(brandName,
               el("p", "", "A neighbourhood marketplace. Find shops within 5 km, see what is available and what it costs, then call or walk in."));
  top.append(brand,
    col("Shop", [["Shops near me", "/products.html"], ["Offers", "/products.html?deals=1"], ["New arrivals", "/products.html?sort=new"],
                 ["Groceries", "/products.html?category=Groceries"], ["Services", "/products.html?category=Services"]]),
    col("For shop owners", [["Open your shop", "/register.html"], ["Vendor login", "/login.html"], ["Shop settings", "/shop-settings.html"]]),
    col("Help", [["How it works", "/#how"], ["Browse all categories", "/#categories"]]));
  const bottom = el("div", "foot-bottom", "© 2026 Local Business Digital Marketplace · A college project");
  f.append(top, bottom);
  initReveal();
}

/* Sections fade up as they scroll into view (skipped when the visitor prefers less motion). */
function initReveal() {
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("js");
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
  document.querySelectorAll(".section, .usp, .promos, .mission").forEach(n => { n.classList.add("reveal"); io.observe(n); });
}

/* ---------------- photos: shrink in the browser, then upload ---------------- */
async function resizeImage(file, maxSide = 1000, quality = 0.82) {
  if (!file || !file.type || !file.type.startsWith("image/")) throw new Error("Please choose a photo (JPG, PNG or WebP).");
  let bmp;
  try {
    try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch (e) { bmp = await createImageBitmap(file); }
  } catch (e) {
    throw new Error("This photo format is not supported. Please choose a JPG, PNG or WebP photo.");
  }
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);        // white behind transparent PNGs
  ctx.drawImage(bmp, 0, 0, w, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob(b => b ? resolve(b) : reject(new Error("Could not process that photo.")), "image/jpeg", quality));
}

/* Upload a (shrunk) photo for one of the vendor's listings. Returns {ok, data}. */
async function uploadPhoto(catalogId, file) {
  let blob;
  try { blob = await resizeImage(file); } catch (e) { return { ok: false, data: { error: e.message } }; }
  let res;
  try {
    res = await fetch("/api/vendor/listings/" + catalogId + "/photo", {
      method: "POST", headers: { "Authorization": "Bearer " + store.token, "Content-Type": "image/jpeg" }, body: blob });
  } catch (e) { return { ok: false, data: { error: "Cannot reach the server." } }; }
  let data = {};
  try { data = await res.json(); } catch (e) { /* ignore */ }
  return { ok: res.ok, data };
}

/* A styled "📷 Add photo" button with a hidden file input. onFile(file) runs when a photo is chosen. */
function photoButton(label, onFile) {
  const wrap = el("label", "photo-btn");
  wrap.append(ico("camera", 16), document.createTextNode(label));
  const input = el("input");
  input.type = "file";
  input.accept = "image/jpeg,image/png,image/webp";
  input.setAttribute("aria-label", label);
  input.addEventListener("change", () => { if (input.files && input.files[0]) onFile(input.files[0]); input.value = ""; });
  wrap.appendChild(input);
  return wrap;
}

/* A caption box with a live character counter. */
function captionBox(value, label) {
  const box = el("div", "cap-box");
  const ta = el("textarea");
  ta.maxLength = 140;
  ta.rows = 2;
  ta.value = value || "";
  ta.placeholder = "Write a caption for the photo, e.g. “Hand-painted clay pot, 8 inch, blue glaze”";
  ta.setAttribute("aria-label", label || "Photo caption");
  const count = el("small", "", ta.value.length + "/140");
  ta.addEventListener("input", () => { count.textContent = ta.value.length + "/140"; });
  box.append(ta, count);
  box.textarea = ta;
  return box;
}

/* ---------------- categories + cards ---------------- */
let _categories = null;
async function loadCategories() {
  if (!_categories) {
    const r = await api("/api/categories");
    _categories = r.ok ? r.data : [];
  }
  return _categories;
}
function categoryColor(cats, name) {
  const c = cats.find(x => x.name === name);
  return c ? c.color : "#dce6e7";
}
/* A soft version of the category colour, so tiles look like product photos on a light background. */
function tileColor(cats, name) { return "color-mix(in srgb, " + categoryColor(cats, name) + " 45%, white)"; }

/* One product card for the customer pages: badges (% off / NEW), distance, price, old price, shop. */
function productCard(p, cats) {
  const card = el("article", "card");
  const tile = el("div", "tile");
  tile.style.background = tileColor(cats, p.category);
  if (p.image) {
    const img = el("img");
    img.src = p.image;
    img.alt = p.caption || p.name;
    img.loading = "lazy";
    img.onerror = () => { img.remove(); tile.prepend(productArt(p.name, p.category)); };
    tile.appendChild(img);
  } else {
    tile.appendChild(productArt(p.name, p.category));
  }
  const badges = el("div", "badges");
  if (p.discount) badges.appendChild(el("span", "tag off", p.discount + "% off"));
  if (p.is_new) badges.appendChild(el("span", "tag", "New"));
  if (badges.childNodes.length) tile.appendChild(badges);
  if (typeof p.distance_km === "number") tile.appendChild(withIcon(el("span", "dist"), "pin", fmtKm(p.distance_km), 12));

  const body = el("div", "card-body");
  const priceRow = el("div", "price-row");
  priceRow.appendChild(el("span", "price", money(p.price)));
  if (p.discount) { priceRow.appendChild(el("span", "mrp", money(p.mrp))); }
  const sold = el("div", "sold", "Sold by ");
  const shop = el("a", "", p.vendor);
  shop.href = "/shop.html?name=" + encodeURIComponent(p.vendor);
  sold.appendChild(shop);
  const title = el("h3", "card-name");
  const titleLink = el("a", "", p.name);
  titleLink.href = "/product.html?id=" + encodeURIComponent(p.id || "");
  title.appendChild(titleLink);
  body.append(el("div", "card-cat", p.category), title);
  if (p.caption) body.appendChild(el("p", "card-cap", p.caption));
  body.append(priceRow, sold);
  card.append(tile, body);
  return card;
}

/* A shop card for the "Shops near you" row. */
function shopCard(s) {
  const card = el("article", "shop-card");
  const top = el("div", "top");
  top.appendChild(el("div", "av", s.shop_name.charAt(0).toUpperCase()));
  const info = el("div");
  const title = el("a", "");
  title.href = "/shop.html?name=" + encodeURIComponent(s.shop_name);
  title.appendChild(el("h3", "", s.shop_name));
  info.append(title, el("div", "meta", (s.area || "") + (s.city && s.city !== s.area ? ", " + s.city : "") + (s.area ? " · " : "") + s.item_count + (s.item_count === 1 ? " item" : " items")));
  top.appendChild(info);
  const row = el("div", "row");
  row.appendChild(withIcon(el("span", "badge-km"), "pin", fmtKm(s.distance_km) + " away", 13));
  if (s.phone) { const call = withIcon(el("a", "btn ghost small"), "phone", "Call", 14); call.href = "tel:+91" + s.phone; row.appendChild(call); }
  if (s.lat != null) { const dir = withIcon(el("a", "btn ghost small"), "directions", "Directions", 14); dir.href = mapsLink(s.lat, s.lng); dir.target = "_blank"; dir.rel = "noopener"; row.appendChild(dir); }
  card.append(top, row);
  return card;
}

/* A horizontally scrolling row with arrow buttons. */
function makeRail(children) {
  const wrap = el("div", "rail-wrap");
  const rail = el("div", "rail");
  children.forEach(c => rail.appendChild(c));
  const prev = el("button", "rail-btn prev");
  const next = el("button", "rail-btn next");
  prev.appendChild(ico("left", 20)); next.appendChild(ico("right", 20));
  prev.type = next.type = "button";
  prev.setAttribute("aria-label", "Scroll left");
  next.setAttribute("aria-label", "Scroll right");
  prev.onclick = () => rail.scrollBy({ left: -rail.clientWidth * 0.85, behavior: "smooth" });
  next.onclick = () => rail.scrollBy({ left: rail.clientWidth * 0.85, behavior: "smooth" });
  wrap.append(prev, rail, next);
  // hide the arrows when everything already fits on screen
  const check = () => wrap.classList.toggle("fits", rail.scrollWidth <= rail.clientWidth + 4);
  requestAnimationFrame(() => { check(); setTimeout(check, 400); });
  window.addEventListener("resize", check);
  return wrap;
}

/* Grey shimmering cards shown while data is loading. */
function skeletons(n = 6) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const c = el("div", "card skel");
    c.append(el("div", "tile"), (() => { const b = el("div", "card-body"); b.append(el("span", "sk l1"), el("span", "sk l2"), el("span", "sk l3")); return b; })());
    frag.appendChild(c);
  }
  return frag;
}
