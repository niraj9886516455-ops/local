/* Shop address + exact map pin (register.html and shop-settings.html) and the read-only "find us" map (shop.html).
   Uses Leaflet (bundled in /vendor/leaflet) and OpenStreetMap tiles. */

const inIndia = (lat, lng) => lat >= 6.0 && lat <= 37.6 && lng >= 68.0 && lng <= 97.6;
const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTR = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';

function pinIcon() {
  return L.divIcon({
    className: "pin-icon", iconSize: [38, 48], iconAnchor: [19, 46],
    html: '<svg viewBox="0 0 38 48" width="38" height="48" aria-hidden="true"><path d="M19 1C9.6 1 2 8.4 2 17.5 2 30 19 46 19 46s17-16 17-28.5C36 8.4 28.4 1 19 1z" fill="#ff6b35" stroke="#fff" stroke-width="2.5"/><circle cx="19" cy="17.5" r="6.5" fill="#fff"/></svg>'
  });
}

/* GPS reading that keeps improving for a few seconds and returns the most accurate one. */
function bestPosition(onProgress, maxMs = 9000, goodEnough = 25) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error("Your browser cannot share its location. Search your area or tap the map instead.")); return; }
    let best = null, done = false, watchId = null, timer = null;
    const stop = () => { done = true; clearTimeout(timer); if (watchId !== null) navigator.geolocation.clearWatch(watchId); };
    timer = setTimeout(() => {
      if (done) return;
      stop();
      best ? resolve(best) : reject(new Error("Could not get your location. Try again outdoors, or search / tap the map instead."));
    }, maxMs);
    watchId = navigator.geolocation.watchPosition(
      pos => {
        if (done) return;
        const c = pos.coords;
        if (!best || c.accuracy < best.accuracy) best = { lat: c.latitude, lng: c.longitude, accuracy: c.accuracy };
        if (onProgress) onProgress(best);
        if (best.accuracy <= goodEnough) { stop(); resolve(best); }
      },
      err => {
        if (done || best) return;
        stop();
        reject(new Error(err.code === 1
          ? "Location permission is blocked. Allow it in your browser, or search your area / tap the map instead."
          : "Could not get your location. Try again outdoors, or search / tap the map instead."));
      },
      { enableHighAccuracy: true, timeout: maxMs, maximumAge: 0 });
  });
}

/* Builds the address fields, the GPS / search tools and the draggable-pin map inside `root`.
   Returns { value(), validate() }. opts.states = list of states, opts.initial = saved details. */
function shopLocationForm(root, opts = {}) {
  const initial = opts.initial || {};
  const states = opts.states || [];
  const st = { lat: null, lng: null, accuracy: null, source: null };
  let map = null, marker = null, circle = null, ticket = 0;
  const inputs = {};
  root.innerHTML = "";

  const field = (name, label, { required = true, placeholder = "", tag = "input", hint = "" } = {}) => {
    const wrap = el("div", "field");
    const id = "addr_" + name;
    const lab = el("label", "", label + (required ? "" : " (optional)"));
    lab.htmlFor = id;
    const input = el(tag);
    input.id = id;
    if (tag === "input") { input.type = "text"; input.placeholder = placeholder; input.maxLength = name === "pincode" ? 6 : 100; }
    if (name === "pincode") { input.inputMode = "numeric"; input.autocomplete = "postal-code"; }
    inputs[name] = input;
    wrap.append(lab, input);
    if (hint) wrap.appendChild(el("small", "", hint));
    return wrap;
  };
  const row = (...kids) => { const r = el("div", "field-row"); r.append(...kids); return r; };

  // ---- address ----
  root.appendChild(el("h3", "addr-h", "Shop address"));
  root.appendChild(row(field("building", "Shop / building no.", { placeholder: "e.g. Shop 12" }),
                       field("street", "Street / road", { placeholder: "e.g. MG Road" })));
  root.appendChild(field("landmark", "Landmark", { required: false, placeholder: "e.g. Opposite the bus stand" }));
  root.appendChild(row(field("area", "Area / locality", { placeholder: "e.g. Kukatpally" }),
                       field("city", "City / town", { placeholder: "e.g. Hyderabad" })));
  const stateField = field("state", "State", { tag: "select" });
  const sel = inputs.state;
  sel.appendChild(Object.assign(el("option", "", "Select state"), { value: "" }));
  states.forEach(s => sel.appendChild(Object.assign(el("option", "", s), { value: s })));
  root.appendChild(row(stateField, field("pincode", "Pincode", { placeholder: "6 digits" })));

  // ---- map tools ----
  root.appendChild(el("h3", "addr-h", "Pin your shop on the map"));
  root.appendChild(el("p", "muted addr-help", "For the most accurate pin, stand at your shop and use your current location. Then zoom in and drag the pin onto your shop's entrance."));
  const tools = el("div", "locw");
  const gpsBtn = withIcon(el("button", "btn ghost"), "locate", "Use my current location (GPS)", 18);
  gpsBtn.type = "button";
  const sRow = el("div", "locw-row");
  const sInput = el("input"); sInput.type = "search"; sInput.placeholder = "Search area, landmark or pincode";
  sInput.setAttribute("aria-label", "Search for a place");
  const sGo = el("button", "btn", "Search"); sGo.type = "button";
  sRow.append(sInput, sGo);
  const toolStatus = el("div", "locw-status"); toolStatus.setAttribute("role", "status");
  const results = el("ul", "locw-results");
  tools.append(gpsBtn, el("div", "locw-or", "or"), sRow, toolStatus, results);
  root.appendChild(tools);

  const mapEl = el("div", "map");
  mapEl.setAttribute("role", "application");
  mapEl.setAttribute("aria-label", "Map. Tap to place your shop, or drag the pin.");
  root.appendChild(mapEl);
  const pinStatus = el("div", "pin-status"); pinStatus.setAttribute("role", "status");
  root.appendChild(pinStatus);
  const fillRow = el("div", "fill-row");
  const fillBtn = el("button", "btn ghost small", "Fill the address from the pin"); fillBtn.type = "button";
  const fillNote = el("small", "muted");
  fillRow.append(fillBtn, fillNote);
  root.appendChild(fillRow);
  root.appendChild(el("small", "locw-credit", "Map and place search © OpenStreetMap contributors"));

  const say = (msg, type) => { toolStatus.textContent = msg || ""; toolStatus.className = "locw-status " + (type || ""); };

  function describe() {
    pinStatus.className = "pin-status";
    if (st.lat == null) { pinStatus.textContent = "No location chosen yet."; pinStatus.classList.add("none"); return; }
    const coords = st.lat.toFixed(6) + ", " + st.lng.toFixed(6);
    let msg, cls = "good";
    if (st.source === "gps" && st.accuracy != null) {
      const m = Math.round(st.accuracy);
      if (m <= 30) msg = "Accurate GPS location (about ±" + m + " m).";
      else if (m <= 100) { msg = "GPS location (about ±" + m + " m). Drag the pin onto your shop's entrance for best accuracy."; cls = "info"; }
      else { msg = "Low GPS accuracy (about ±" + m + " m). Try near a window or outdoors, or drag the pin onto your shop's entrance."; cls = "warn"; }
    } else if (st.source === "search") { msg = "Location found from your search. Zoom in and drag the pin onto your shop's entrance."; cls = "info"; }
    else { msg = "Pin placed by hand. Zoom in and check it sits on your shop's entrance."; }
    pinStatus.classList.add(cls);
    pinStatus.textContent = msg + " (" + coords + ")";
  }

  function setPin(lat, lng, source, accuracy, o = {}) {
    if (!inIndia(lat, lng)) { say("That spot is outside India. Please choose a place in India.", "err"); return; }
    st.lat = lat; st.lng = lng; st.source = source; st.accuracy = accuracy == null ? null : accuracy;
    if (map) {
      if (!marker) {
        marker = L.marker([lat, lng], { draggable: true, icon: pinIcon(), title: "Drag to your shop's entrance" }).addTo(map);
        marker.on("dragend", () => { const p = marker.getLatLng(); setPin(p.lat, p.lng, "pin", null, { fly: false }); });
      } else marker.setLatLng([lat, lng]);
      if (circle) { map.removeLayer(circle); circle = null; }
      if (source === "gps" && accuracy) circle = L.circle([lat, lng], { radius: accuracy, color: "#ff6b35", weight: 1, fillOpacity: 0.12 }).addTo(map);
      if (o.fly !== false) map.setView([lat, lng], accuracy && accuracy > 200 ? 16 : 18);
    }
    describe();
    if (o.autofill !== false) autofill(false);
  }

  // ---- fill the address from the pin ----
  async function autofill(force) {
    const mine = ++ticket;
    fillNote.textContent = "Looking up the address…";
    const r = await api("/api/reverse-geocode?lat=" + st.lat + "&lng=" + st.lng);
    if (mine !== ticket) return;
    if (!r.ok) { fillNote.textContent = r.data.error || "Could not look up the address. Please type it in."; return; }
    let filled = 0;
    ["building", "street", "area", "city", "state", "pincode"].forEach(k => {
      const v = r.data[k];
      if (v && (force || !inputs[k].value.trim())) { inputs[k].value = v; filled++; }
    });
    fillNote.textContent = filled ? "Address filled from the map. Please check it and correct anything that is wrong."
                                  : (r.data.city ? "Your typed address was kept." : "No address found for this spot. Please type it in.");
  }
  fillBtn.onclick = () => { if (st.lat == null) { say("Place the pin first.", "err"); return; } autofill(true); };

  // ---- GPS + search ----
  gpsBtn.onclick = async () => {
    results.innerHTML = "";
    gpsBtn.disabled = true;
    say("Finding your location… stand at your shop and keep this page open.");
    try {
      const p = await bestPosition(b => say("Improving accuracy… about ±" + Math.round(b.accuracy) + " m"));
      say("");
      setPin(p.lat, p.lng, "gps", p.accuracy);
    } catch (e) { say(e.message, "err"); }
    gpsBtn.disabled = false;
  };
  async function search() {
    const q = sInput.value.trim();
    results.innerHTML = "";
    if (q.length < 3) { say("Type at least 3 characters.", "err"); return; }
    say("Searching…"); sGo.disabled = true;
    const r = await api("/api/geocode?q=" + encodeURIComponent(q));
    sGo.disabled = false;
    if (!r.ok) { say(r.data.error || "Search failed.", "err"); return; }
    if (!r.data.length) { say("No place found. Try a nearby landmark or the pincode, or tap the map.", "err"); return; }
    say("Choose the place, then drag the pin onto your shop:");
    r.data.forEach(p => {
      const li = el("li"); const b = el("button", "", p.label); b.type = "button";
      b.onclick = () => { results.innerHTML = ""; say(""); setPin(p.lat, p.lng, "search", null); };
      li.appendChild(b); results.appendChild(li);
    });
  }
  sGo.onclick = search;
  sInput.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); search(); } });

  // ---- the map itself ----
  if (typeof L === "undefined") {
    mapEl.replaceWith(el("div", "note info", "The map could not load, but you can still use GPS or search to set your location."));
  } else {
    map = L.map(mapEl, { scrollWheelZoom: false }).setView([22.5, 79.0], 4);
    L.tileLayer(OSM_TILES, { maxZoom: 19, attribution: OSM_ATTR }).addTo(map);
    map.on("click", e => setPin(e.latlng.lat, e.latlng.lng, "pin", null, { fly: false }));
    requestAnimationFrame(() => map.invalidateSize());
  }

  // ---- saved details (shop settings) ----
  ["building", "street", "landmark", "area", "city", "state", "pincode"].forEach(k => { if (initial[k]) inputs[k].value = initial[k]; });
  if (initial.lat != null && initial.lng != null) setPin(initial.lat, initial.lng, initial.loc_source || "pin", initial.accuracy_m, { autofill: false });
  else describe();

  return {
    value() {
      const v = {};
      Object.keys(inputs).forEach(k => { v[k] = inputs[k].value.trim(); });
      return Object.assign(v, { lat: st.lat, lng: st.lng, accuracy: st.accuracy, loc_source: st.source || "pin" });
    },
    /* Returns an error message (and focuses the field) or "" when everything is filled in correctly. */
    validate() {
      Object.values(inputs).forEach(i => i.removeAttribute("aria-invalid"));
      const v = this.value();
      const rules = [
        ["building", v.building ? "" : "Enter your shop or building number (for example: Shop 12)."],
        ["street", v.street.length >= 2 ? "" : "Enter the street or road name."],
        ["area", v.area.length >= 2 ? "" : "Enter your area or locality."],
        ["city", v.city.length >= 2 ? "" : "Enter your city or town."],
        ["state", v.state ? "" : "Choose your state."],
        ["pincode", /^[1-9][0-9]{5}$/.test(v.pincode.replace(/\s/g, "")) ? "" : "Enter a valid 6-digit pincode."]
      ];
      for (const [k, msg] of rules) {
        if (msg) { inputs[k].setAttribute("aria-invalid", "true"); inputs[k].focus(); return msg; }
      }
      if (v.lat == null) { mapEl.scrollIntoView({ block: "center" }); return "Place your shop on the map: use your current location, search, or tap the map."; }
      return "";
    }
  };
}

/* A read-only map with one pin (the shop page). Returns false when the map library is not available. */
function showShopMap(node, lat, lng, name) {
  if (typeof L === "undefined") return false;
  const m = L.map(node, { scrollWheelZoom: false }).setView([lat, lng], 17);
  L.tileLayer(OSM_TILES, { maxZoom: 19, attribution: OSM_ATTR }).addTo(m);
  L.marker([lat, lng], { icon: pinIcon(), title: name }).addTo(m);
  requestAnimationFrame(() => m.invalidateSize());
  return true;
}
