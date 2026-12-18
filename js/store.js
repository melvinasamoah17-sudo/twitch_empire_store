// Twitchempire Store (Tailwind version). Same data and flows as the original store page.
{
  const $ = (id) => document.getElementById(id);
  const show = (el, on) => { el.hidden = !on; };
  const cfg = window.STORE_CONFIG;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const byId = (id) => products.find(x => String(x.id) === String(id));

  let products = [], loaded = false;
  let cart = load("te_cart", {});                       // { productId: qty }
  let sel = new Set(load("te_sel", Object.keys(cart))); // ticked cart items
  let loc = load("te_loc", null);                       // { lat, lng, country, region, address, approx }
  let user = null, profile = {};
  const saveCart = () => { save("te_cart", cart); save("te_sel", [...sel].filter(id => cart[id])); };

  // ---------- money, prices, stock ----------
  const inGhana = (lat, lng) => lat > 4.5 && lat < 11.2 && lng > -3.3 && lng < 1.3;
  const region = () => loc ? loc.region : null;                 // "GH" | "UK" | null
  const money = (n, r) => (r === "GH" ? "GH₵ " : "£") + Number(n).toFixed(2);
  const priceOf = (p, r) => Number(r === "GH" ? p.price_ghs : p.price_gbp) || 0;
  // A price left blank by the admin (e.g. no UK price yet) means "ask us"; it can't be ordered in that currency.
  const hasPrice = (p, r) => { const v = r === "GH" ? p.price_ghs : p.price_gbp; return v != null && v !== "" && Number(v) > 0; };
  const priceTxt = (p, r) => hasPrice(p, r) ? money(priceOf(p, r), r) : (r === "GH" ? "Price on request" : "UK price on request");
  // Deals: an old ("was") price set by the admin counts only when it is higher than today's price.
  const wasOf = (p, r) => Number(r === "GH" ? p.was_ghs : p.was_gbp) || 0;
  const offPct = (p, r = region() || "GH") => hasPrice(p, r) && wasOf(p, r) > priceOf(p, r) ? Math.round((1 - priceOf(p, r) / wasOf(p, r)) * 100) : 0;
  const wasHTML = (p, r) => offPct(p, r) ? `<s class="ml-1.5 inline-block align-middle text-[.6em] font-semibold whitespace-nowrap text-slate-400">${esc(money(wasOf(p, r), r))}</s>` : "";
  // size: "sm" (cards), "lg" (product page)
  function priceHTML(p, size = "sm") {
    const big = size === "lg" ? "text-4xl" : "text-base sm:text-lg", r = region();
    if (r) return hasPrice(p, r) ? `<span class="font-display ${big} leading-tight font-black"><span class="whitespace-nowrap">${esc(money(priceOf(p, r), r))}</span>${wasHTML(p, r)}</span>`
      : `<span class="text-sm font-bold text-slate-500">${esc(priceTxt(p, r))}</span>`;
    return `<span class="font-display ${big} leading-tight font-black">${hasPrice(p, "GH") ? `<span class="whitespace-nowrap">${esc(money(p.price_ghs, "GH"))}</span>` + wasHTML(p, "GH") : `<span class="text-sm text-slate-500">Price on request</span>`}<small class="block text-xs font-bold text-slate-500">${esc(hasPrice(p, "UK") ? money(p.price_gbp, "UK") : "£ on request")}</small></span>`;
  }
  // Stock left blank by the admin means "not counted": shown as in stock, no limit.
  const untracked = (p) => p.stock == null || p.stock === "";
  const isOut = (p) => !untracked(p) && !(Number(p.stock) > 0);
  const isLow = (p) => !untracked(p) && p.stock > 0 && p.stock <= 5;
  const maxQ = (p) => untracked(p) ? 99 : Math.max(0, Number(p.stock) || 0);
  const canBuy = (p, r = region()) => !isOut(p) && (!r || hasPrice(p, r));
  const stockTxt = (p) => isOut(p) ? "Out of stock" : untracked(p) ? "In stock" : isLow(p) ? `Only ${p.stock} left` : p.stock + " in stock";
  const NEW_DAYS = 14;
  const addedAt = (p) => p.createdAt || p.updatedAt || 0;
  const isNew = (p) => p.createdAt && Date.now() - p.createdAt < NEW_DAYS * 864e5;
  const badgesHTML = (p) => `${offPct(p) && !isOut(p) ? `<span class="badge bg-red-600 text-white">−${offPct(p)}%</span>` : ""}${isNew(p) ? `<span class="badge bg-brand-500 text-white">New</span>` : ""}${isOut(p) ? `<span class="badge bg-ink/85 text-white">Sold out</span>` : isLow(p) ? `<span class="badge bg-accent-500 text-[#1c1206]">Only ${esc(p.stock)} left</span>` : ""}`;
  const waNumber = () => region() === "GH" ? cfg.whatsapp.GH : cfg.whatsapp.UK;

  // ---------- icons ----------
  const SVG = (d, cls = "size-10") => `<svg viewBox="0 0 24 24" class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONS = [
    [/grain|rice|gari|maize|corn|cereal/, '<path d="M12 22V8"/><path d="M12 12c-3 0-5-2-5-5 3 0 5 2 5 5z"/><path d="M12 12c3 0 5-2 5-5-3 0-5 2-5 5z"/><path d="M12 17c-3 0-5-2-5-5 3 0 5 2 5 5z"/><path d="M12 17c3 0 5-2 5-5-3 0-5 2-5 5z"/><path d="M12 8c0-2 1-4 0-6-1 2 0 4 0 6z"/>'],
    [/spice|season|pepper|herb|chilli|chili/, '<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-2 4-2 6-1-1-2-2-2-4-3 3-6 5-6 8 0 4 3 7 7 7z"/>'],
    [/canned|\btin/, '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M5 8h14M5 16h14"/><path d="M9 4c0-1 6-1 6 0"/>'],
    [/sauce|oil|paste|shito|jar|cook/, '<path d="M8 3h8v3H8z"/><path d="M7 6h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M5 12h14"/>'],
    [/veg|leaf|green|kontomire/, '<path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15z"/><path d="M5 19 14 10"/>'],
    [/fruit|plantain|banana|apple/, '<path d="M12 7c-4-2-8 1-8 6s3 8 5 8c1 0 2-.5 3-.5s2 .5 3 .5c2 0 5-3 5-8s-4-8-8-6z"/><path d="M12 7c0-2 1-4 3-4"/>'],
    [/drink|juice|beverage|tea|milo|water|milk/, '<path d="M6 8h12l-1.5 12a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2L6 8z"/><path d="M5 8h14"/><path d="M13 8l2-6h3"/>'],
    [/fish|sea|tilapia|shrimp/, '<path d="M3 12c3-4 6-6 10-6s7 3 9 6c-2 3-5 6-9 6s-7-2-10-6z"/><path d="M3 12 1 9v6z"/><circle cx="16" cy="11" r="1"/>'],
    [/meat|chicken|beef|goat|turkey/, '<path d="M15.5 3.5a5 5 0 0 1 0 7c-2 2-5 2.5-7 1.5l-3 3"/><path d="M15.5 3.5a5 5 0 0 0-7 0c-2 2-2.5 5-1.5 7"/><circle cx="4.5" cy="18.5" r="2.2"/>'],
    [/snack|biscuit|chips|sweet|cookie|spread/, '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="9" r=".8"/><circle cx="15" cy="13" r=".8"/><circle cx="10" cy="15.5" r=".8"/><circle cx="14" cy="8" r=".8"/>'],
    [/flour|bread|bak/, '<path d="M5 11a4 4 0 0 1 2-7h10a4 4 0 0 1 2 7v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/>'],
    [/bean|legume|pea|nut|yam|cassava|tuber|root/, '<path d="M9 4c4-2 9 1 9 6 0 2-2 3-3 4-2 2-2 6-6 6-4 0-6-3-6-7s2-7 6-9z"/>'],
    [/frozen|ice/, '<path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19"/>'],
    [/clean|soap|house|care|toilet/, '<path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'],
  ];
  const BAG = '<path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>';
  const iconFor = (c, cls) => SVG((ICONS.find(([re]) => re.test((c || "").toLowerCase())) || [0, BAG])[1], cls);
  const CART_PLUS = '<svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L21 8H6.2"/><circle cx="9.5" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M14 2v5M11.5 4.5h5"/></svg>';
  const TRASH = '<svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
  const photo = (p, iconCls = "size-14") => safeUrl(p.image_url)
    ? `<img src="${esc(p.image_url)}" alt="" loading="lazy" class="size-full object-cover transition duration-500 group-hover:scale-105">`
    : `<span class="grid size-full place-items-center text-brand-300">${iconFor(p.category, iconCls)}</span>`;

  // ---------- toast ----------
  let toastT;
  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.dataset.show = "";
    clearTimeout(toastT); toastT = setTimeout(() => delete t.dataset.show, 2200);
  }
  const bump = () => document.querySelectorAll(".cart-count,.cart-dot").forEach(b => { b.classList.remove("animate-bump"); void b.offsetWidth; b.classList.add("animate-bump"); });

  // ---------- location sheet + map ----------
  // The map is created the first time the sheet opens (Leaflet needs a visible box).
  let map = null, marker = null;
  const dot = (lat, lng) => L.circleMarker([lat, lng], { radius: 10, color: "#0a76bb", fillColor: "#f5821f", fillOpacity: 1, weight: 3 }).addTo(map);
  function openLoc() {
    show($("locSheet"), true); document.body.classList.add("overflow-hidden");
    if (!window.L) { show($("map"), false); return; }
    if (!map) {
      map = L.map("map", { scrollWheelZoom: false }).setView([12, -4], 3);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
      map.on("click", (e) => setLocation(e.latlng.lat, e.latlng.lng));
    }
    setTimeout(() => {
      map.invalidateSize();
      if (loc) { if (marker) marker.setLatLng([loc.lat, loc.lng]); else marker = dot(loc.lat, loc.lng); map.setView([loc.lat, loc.lng], loc.approx ? 10 : 15); }
    }, 60);
  }
  function closeLoc() { show($("locSheet"), false); document.body.classList.remove("overflow-hidden"); }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-loc]") || e.target === $("locSheet")) closeLoc();
    if (e.target.closest("[data-open-loc]")) openLoc();
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("locSheet").hidden) closeLoc(); });

  // Only the latest tap counts, and address lookups are spaced 1s apart (Nominatim's limit).
  let locSeq = 0, lastLookup = 0;
  // approxCountry ("gh" | "gb"): quick pick with no address lookup; the customer types the address.
  async function setLocation(lat, lng, zoom, approxCountry) {
    const seq = ++locSeq;
    if (map) { if (marker) marker.setLatLng([lat, lng]); else marker = dot(lat, lng); if (zoom) map.setView([lat, lng], zoom); }
    let country = approxCountry || (inGhana(lat, lng) ? "gh" : ""), address = "";
    if (!approxCountry) {
      $("locText").textContent = "Finding your address…";
      const wait = lastLookup + 1100 - Date.now();
      if (wait > 0) await new Promise(ok => setTimeout(ok, wait));
      if (seq !== locSeq) return;
      lastLookup = Date.now();
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
        const j = await r.json();
        country = j.address?.country_code || country;
        address = j.display_name || "";
      } catch {}
      if (seq !== locSeq) return;
    }
    loc = { lat, lng, country, region: country === "gh" ? "GH" : "UK", address, approx: !!approxCountry };
    save("te_loc", loc);
    renderLoc(); renderAll();
  }
  const whereName = () => !loc ? "" : loc.region === "GH" ? "Ghana · GH₵" : (loc.country === "gb" ? "United Kingdom · £" : "outside Ghana · £");
  function renderLoc() {
    $("locShort").textContent = !loc ? "Choose location" : loc.region === "GH" ? "Ghana · GH₵" : (loc.country === "gb" ? "UK · £" : "Abroad · £");
    $("locText").textContent = !loc ? "No location chosen yet. Prices are shown in both currencies." : "Delivering to: " + whereName() + (loc.address ? " · " + loc.address : "");
    $("heroWhere").innerHTML = loc
      ? `<div class="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-white/80 px-4 py-3 text-sm shadow-soft"><span>📍 Delivering to <b>${esc(whereName())}</b></span><button type="button" class="link" data-open-loc>Change</button></div>`
      : `<p class="mb-2 text-sm font-bold">Where are you? <span class="font-normal text-slate-500">We'll show prices in your currency.</span></p>
         <div class="flex flex-wrap gap-2"><button type="button" class="btn btn-ghost" data-where="gh">🇬🇭 Ghana</button><button type="button" class="btn btn-ghost" data-where="uk">🇬🇧 UK</button><button type="button" class="btn btn-soft" data-open-loc>📍 Pick on map</button></div>`;
  }
  $("gps").addEventListener("click", () => {
    if (!navigator.geolocation) { $("locText").textContent = "Your browser can't share location. Tap the map instead."; return; }
    $("locText").textContent = "Getting your location…";
    navigator.geolocation.getCurrentPosition(
      (p) => setLocation(p.coords.latitude, p.coords.longitude, 15),
      () => { $("locText").textContent = "Location not shared. Tap the map instead."; },
      { enableHighAccuracy: true, timeout: 10000 });
  });
  // Quick pick: centre of Accra / London; the customer types the exact address at checkout.
  const pickGH = () => setLocation(5.6037, -0.1870, 11, "gh");
  const pickUK = () => setLocation(51.5072, -0.1276, 10, "gb");
  $("pickGH").addEventListener("click", pickGH);
  $("pickUK").addEventListener("click", pickUK);
  $("locBtnTop").addEventListener("click", openLoc);
  // "Where are we delivering?" chooser used on product, cart and checkout pages.
  const whereHTML = () => region()
    ? `<div class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3 text-sm shadow-soft ring-1 ring-slate-200/60"><span>📍 Delivering to <b>${esc(whereName())}</b></span><button type="button" class="link" data-where="change">Change</button></div>`
    : `<div class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent-50 px-4 py-3 text-sm ring-1 ring-accent-200"><span><b>Where are we delivering?</b> We'll show prices in your currency.</span><span class="flex gap-2"><button type="button" class="btn btn-ghost min-h-10" data-where="gh">🇬🇭 Ghana</button><button type="button" class="btn btn-ghost min-h-10" data-where="uk">🇬🇧 UK</button></span></div>`;
  document.addEventListener("click", (e) => {
    const w = e.target.closest("[data-where]"); if (!w) return;
    if (w.dataset.where === "gh") pickGH();
    else if (w.dataset.where === "uk") pickUK();
    else { loc = null; save("te_loc", null); renderLoc(); renderAll(); }
  });

  // ---------- contact links ----------
  const wa = (n, text) => "https://wa.me/" + n + (text ? "?text=" + encodeURIComponent(text) : "");
  $("waGH").href = $("promoGH").href = $("helpGH").href = wa(cfg.whatsapp.GH);
  $("waUK").href = $("promoUK").href = $("helpUK").href = wa(cfg.whatsapp.UK);
  $("year").textContent = new Date().getFullYear();

  // ---------- products ----------
  async function loadProducts() {
    show($("demo"), !Store.live);
    try { products = await Store.listProducts(); loaded = true; $("status").textContent = ""; }
    catch (e) { $("grid").innerHTML = ""; $("status").textContent = "Could not load products. Please refresh."; return; }
    // Drop deleted or sold-out items and cap quantities at current stock.
    for (const id of Object.keys(cart)) {
      const p = byId(id);
      if (!p || isOut(p)) { delete cart[id]; sel.delete(id); }
      else cart[id] = Math.min(cart[id], maxQ(p));
    }
    saveCart(); renderAll();
  }
  const catsOf = () => [...new Set(products.map(p => (p.category || "").trim()).filter(Boolean))].sort();
  const inCat = (p, c) => (p.category || "").trim() === c;

  function renderAll() { renderHome(); renderSpot(); renderNew(); renderCats(); renderTabs(); renderGrid(); renderCatPage(); renderCart(); renderCheckout(); renderProduct(); }

  // ---------- product card ----------
  const productLink = (p) => "#p/" + encodeURIComponent(p.id);
  const seenCats = new Set(), seenProducts = new Set();
  function cardHTML(p, i) {
    const id = esc(p.id), out = isOut(p), qty = cart[p.id] || 0, ask = !out && !canBuy(p);
    const fresh = !seenProducts.has(String(p.id));
    const action = out ? "" : ask
      ? `<a class="btn min-h-9 rounded-lg bg-accent-50 px-3 text-sm text-accent-700 hover:bg-accent-100" target="_blank" rel="noopener" href="${esc(wa(waNumber(), "Hello, what is the price of " + p.name + "?"))}">Ask</a>`
      : qty ? `<div class="stepper" aria-label="Quantity of ${esc(p.name)} in cart"><button type="button" data-dec="${id}" aria-label="One fewer">−</button><b>${esc(qty)}</b><button type="button" data-inc="${id}" aria-label="One more"${qty >= maxQ(p) ? " disabled" : ""}>+</button></div>`
      : `<button type="button" class="grid size-10 flex-none place-items-center rounded-xl bg-ink text-white transition hover:bg-brand-600 active:scale-90" data-inc="${id}" aria-label="Add ${esc(p.name)} to cart">${CART_PLUS}</button>`;
    return `<article class="group relative flex flex-col rounded-2xl bg-white p-2.5 shadow-soft ring-1 transition duration-300 hover:-translate-y-1 hover:shadow-lift ${qty ? "ring-2 ring-brand-400" : "ring-slate-200/60"}${out ? " opacity-60" : ""}${fresh ? " reveal" : ""}" style="--i:${i % 5}" data-pid="${id}" data-seen="${id}">
      <a href="${productLink(p)}" class="relative block aspect-square overflow-hidden rounded-xl bg-slate-50" aria-label="${esc(p.name)}">${photo(p)}
        <span class="pointer-events-none absolute top-2 left-2 flex flex-col items-start gap-1">${badgesHTML(p)}</span></a>
      <div class="flex flex-1 flex-col px-1.5 pt-3 pb-1">
        <h3 class="line-clamp-2 font-sans text-[15px] leading-snug font-bold tracking-normal" title="${esc(p.name)}"><a href="${productLink(p)}" class="hover:text-brand-600">${esc(p.name)}</a></h3>
        <p class="mt-0.5 truncate text-xs text-slate-500">${p.unit ? "Per " + esc(p.unit) : esc(p.category || "")}</p>
        <div class="mt-auto flex items-end justify-between gap-2 pt-3">${priceHTML(p)}${action}</div>
        <p class="mt-1.5 text-xs font-medium ${out ? "text-red-600" : isLow(p) ? "text-accent-700" : "text-emerald-600"}">${esc(stockTxt(p))}</p>
      </div></article>`;
  }

  // ---------- home: facts, spotlight, deals, reviews ----------
  function renderHome() {
    const nCats = catsOf().length;
    show($("heroFacts"), loaded && products.length > 0);
    $("heroFacts").innerHTML = [[products.length, products.length === 1 ? "product" : "products"], ...(nCats ? [[nCats, nCats === 1 ? "category" : "categories"]] : []), [2, "countries"]]
      .map(([n, l]) => `<span class="whitespace-nowrap"><b class="mr-1 font-display text-2xl font-black text-ink">${n}</b>${l}</span>`).join(`<span class="hidden h-6 w-px bg-slate-300 sm:block"></span>`);
    const deals = products.filter(p => offPct(p) && !isOut(p)).sort((a, b) => offPct(b) - offPct(a));
    show($("deals"), deals.length > 0);
    $("dealRow").innerHTML = deals.slice(0, 12).map(cardHTML).join("");
    reveal($("dealRow"), seenProducts);
  }

  // Spotlight: deals first, then new products with photos, then the newest.
  let spotList = [], spotI = 0, spotTimer = null;
  function renderSpot() {
    const byNew = [...products].filter(p => !isOut(p)).sort((a, b) => addedAt(b) - addedAt(a));
    const pick = [...byNew.filter(p => offPct(p)), ...byNew.filter(p => safeUrl(p.image_url)), ...byNew];
    spotList = [...new Set(pick)].slice(0, 4);
    if (spotI >= spotList.length) spotI = 0;
    paintSpot();
  }
  function paintSpot() {
    const el = $("spot");
    if (!spotList.length) {
      el.innerHTML = `<div class="grid h-full place-items-center"><img src="img/logo.png" alt="" class="w-48 animate-float drop-shadow-xl sm:w-64"></div>`;
      return;
    }
    const p = spotList[spotI];
    el.innerHTML = `<a href="${productLink(p)}" class="group absolute inset-0 m-auto grid aspect-square max-h-full w-[86%] max-w-[400px] place-items-center">
        <span class="absolute inset-[8%] rounded-full bg-white/70 shadow-[inset_0_0_60px_rgba(10,118,187,.12)]"></span>
        <span class="relative grid size-[72%] animate-float place-items-center overflow-hidden rounded-[2rem] ${safeUrl(p.image_url) ? "bg-white shadow-lift" : "bg-white/0"}">${photo(p, "size-40 text-brand-400")}</span>
      </a>
      <div class="absolute top-[12%] left-0 max-w-[60%] animate-rise rounded-2xl bg-white/90 p-3.5 shadow-lift backdrop-blur sm:left-2">
        <span class="flex gap-1">${badgesHTML(p)}</span>
        <b class="mt-1 block truncate text-sm">${esc(p.name)}</b>
        <span class="block text-xs text-slate-500">${esc(p.unit || p.category || "")}</span>
        <span class="mt-1 block">${priceHTML(p)}</span>
      </div>
      ${spotList.length > 1 ? `<div class="absolute right-0 bottom-0 left-0 flex items-center justify-center gap-3">
        <button type="button" class="grid size-10 place-items-center rounded-full bg-white shadow-soft hover:bg-slate-50" data-spot="-1" aria-label="Previous product">‹</button>
        <span class="flex gap-1.5">${spotList.map((_, i) => `<i class="h-2 rounded-full transition-all ${i === spotI ? "w-6 bg-brand-500" : "w-2 bg-brand-200"}"></i>`).join("")}</span>
        <button type="button" class="grid size-10 place-items-center rounded-full bg-white shadow-soft hover:bg-slate-50" data-spot="1" aria-label="Next product">›</button>
      </div>` : ""}`;
  }
  const stepSpot = (d) => { if (!spotList.length) return; spotI = (spotI + d + spotList.length) % spotList.length; paintSpot(); };
  $("spot").addEventListener("click", (e) => {
    const b = e.target.closest("[data-spot]"); if (!b) return;
    e.preventDefault(); clearInterval(spotTimer); spotTimer = null; stepSpot(Number(b.dataset.spot));
  });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) spotTimer = setInterval(() => { if (currentView === "home" && !document.hidden) stepSpot(1); }, 6000);

  // Reviews: approved customer reviews from the database, plus any written into config.js.
  const starsTxt = (n) => { n = Math.max(0, Math.min(5, Math.round(n || 0))); return "★".repeat(n) + "☆".repeat(5 - n); };
  const reviewCard = (r) => `<figure class="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-soft ring-1 ring-slate-200/60">
    ${r.stars ? `<span class="tracking-widest text-accent-500" role="img" aria-label="${esc(r.stars)} out of 5 stars">${starsTxt(r.stars)}</span>` : ""}
    <blockquote class="leading-relaxed whitespace-pre-line">${esc(r.text)}</blockquote>
    <figcaption class="mt-auto flex items-center gap-3"><span class="grid size-10 flex-none place-items-center rounded-full bg-brand-500 font-bold text-white" aria-hidden="true">${esc(((r.name || "").trim()[0] || "?").toUpperCase())}</span><span class="min-w-0"><b class="block truncate">${esc(r.name || "Customer")}</b><small class="text-slate-500">${[r.place, r.createdAt ? fmtDate(r.createdAt) : ""].filter(Boolean).map(esc).join(" · ")}</small></span></figcaption>
  </figure>`;
  async function renderReviews() {
    let list = [];
    try { list = await Store.approvedReviews(); } catch {}
    list = [...list, ...(cfg.reviews || [])].filter(r => r && r.text);
    const rated = list.filter(r => r.stars >= 1 && r.stars <= 5);
    const avg = rated.length ? rated.reduce((s, r) => s + Number(r.stars), 0) / rated.length : 0;
    show($("reviewSummary"), rated.length > 0);
    $("reviewSummary").innerHTML = rated.length ? `<b class="font-display text-2xl font-black text-ink">${avg.toFixed(1)}</b><span class="tracking-widest text-accent-500" aria-hidden="true">${starsTxt(avg)}</span><span>from ${rated.length} review${rated.length === 1 ? "" : "s"}</span>` : "";
    $("reviewList").innerHTML = list.length ? list.slice(0, 12).map(reviewCard).join("")
      : `<div class="rounded-3xl bg-white p-8 text-center shadow-soft ring-1 ring-slate-200/60 sm:col-span-2 lg:col-span-3"><span class="text-4xl" aria-hidden="true">💬</span><b class="mt-2 block">No reviews yet</b><p class="muted mt-1">Bought from us? Tell other customers how it went.</p></div>`;
  }

  // Buttons that scroll to a part of the home page.
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-jump]"); if (!b) return;
    e.preventDefault();
    const target = $(b.dataset.jump);
    if (currentView !== "home") { go("home"); setTimeout(() => target.scrollIntoView({ behavior: "smooth" }), 120); }
    else target.scrollIntoView({ behavior: "smooth" });
  });

  // ---------- home: category tiles ----------
  let cat = "";
  const TILE = ["from-sky-100 to-brand-100 text-brand-500", "from-rose-100 to-rose-200 text-rose-500", "from-teal-100 to-emerald-100 text-teal-600",
                "from-violet-100 to-purple-200 text-violet-500", "from-amber-100 to-orange-200 text-accent-600", "from-lime-100 to-green-200 text-green-600"];
  function renderCats() {
    const cats = catsOf();
    if (cat && !cats.includes(cat)) cat = "";
    show($("categories"), cats.length > 0);
    $("cats").innerHTML = cats.map((c, i) => {
      const items = products.filter(p => inCat(p, c)), pic = items.find(p => safeUrl(p.image_url));
      const fresh = !seenCats.has(c);
      return `<button type="button" class="group flex flex-col rounded-2xl bg-white p-2.5 text-left shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift ${c === cat ? "ring-2 ring-accent-500" : "ring-1 ring-slate-200/60"}${fresh ? " reveal" : ""}" style="--i:${i % 7}" data-cat="${esc(c)}" data-seen="${esc(c)}" aria-pressed="${c === cat}">
        <span class="grid aspect-square place-items-center overflow-hidden rounded-xl bg-linear-to-br ${TILE[i % TILE.length]}">${pic ? `<img src="${esc(pic.image_url)}" alt="" loading="lazy" class="size-full object-cover transition duration-500 group-hover:scale-110">` : `<span class="transition duration-300 group-hover:scale-110 group-hover:-rotate-6">${iconFor(c, "size-10 sm:size-12")}</span>`}</span>
        <b class="mt-2.5 line-clamp-2 px-1 text-sm leading-tight">${esc(c)}</b>
        <span class="px-1 pb-1 text-xs text-slate-500">${items.length} item${items.length === 1 ? "" : "s"}</span>
      </button>`;
    }).join("");
    reveal($("cats"), seenCats);
  }
  function goToProduct(id) { location.hash = "p/" + encodeURIComponent(id); }
  function setCat(c, scroll) {
    cat = c; renderCats(); renderTabs(); renderGrid();
    if (scroll) $("showroom").scrollIntoView({ behavior: "smooth" });
  }
  $("cats").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]"); if (!b) return;
    setCat(cat === b.dataset.cat ? "" : b.dataset.cat, true);
  });

  // ---------- home: category chips + product grid ----------
  function renderTabs() {
    const cats = catsOf();
    show($("tabs"), cats.length > 0);
    $("tabs").innerHTML = ["", ...cats].map(c =>
      `<button type="button" role="tab" class="chip ${c === cat ? "chip-on" : ""}" aria-selected="${c === cat}" data-tab="${esc(c)}">${c ? esc(c) : "All"}</button>`).join("");
    $("gridTitle").textContent = cat || "All products";
  }
  $("tabs").addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]"); if (!t) return;
    setCat(t.dataset.tab, false);
    t.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  });

  function renderNew() {
    const list = products.filter(p => addedAt(p)).sort((a, b) => addedAt(b) - addedAt(a)).slice(0, 10);
    show($("newArrivals"), loaded && list.length >= 2);
    $("newRow").innerHTML = list.map(cardHTML).join("");
    reveal($("newRow"), seenProducts);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-row]"); if (!b) return;
    const row = $(b.dataset.row); row.scrollBy({ left: Number(b.dataset.dir) * row.clientWidth * 0.8, behavior: "smooth" });
  });

  function renderGrid() {
    if (!loaded) return;   // keep the loading placeholders until products arrive
    const q = $("search").value.trim().toLowerCase();
    const list = products.filter(p => (!q || p.name.toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q)) && (!cat || inCat(p, cat)));
    if (!products.length) $("status").textContent = "No products yet. Please check back soon.";
    else if (!list.length) $("status").textContent = q ? `No products match "${$("search").value.trim()}".` : "No products in this category yet.";
    else $("status").textContent = q ? `${list.length} result${list.length === 1 ? "" : "s"} for "${$("search").value.trim()}"` : "";
    $("grid").innerHTML = list.map(cardHTML).join("");
    reveal($("grid"), seenProducts);
  }

  function changeQty(id, d) {
    const p = byId(id); if (!p) return;
    if (d > 0 && !canBuy(p)) return toast(isOut(p) ? "Sorry, this is sold out" : "We haven't set a price for your country yet. Ask us on WhatsApp.");
    const n = Math.min(maxQ(p), (cart[id] || 0) + d);
    if (n <= 0) { delete cart[id]; sel.delete(String(id)); }
    else { if (!cart[id]) sel.add(String(id)); cart[id] = n; }
    saveCart(); renderAll();
    if (d > 0) { bump(); toast(!untracked(p) && n >= p.stock && (cart[id] || 0) === p.stock ? `Added. That's all ${p.stock} we have.` : `Added ${p.name} to your cart`); }
  }
  document.addEventListener("click", (e) => {
    const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]");
    if (inc) changeQty(inc.dataset.inc, 1);
    if (dec) changeQty(dec.dataset.dec, -1);
  });

  $("search").addEventListener("input", () => { if (currentView !== "home") go("home"); renderGrid(); });
  $("searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (currentView !== "home") go("home");
    renderGrid(); $("search").blur();
    setTimeout(() => $("showroom").scrollIntoView({ behavior: "smooth" }), 80);
  });

  // Scroll-in animation: each card animates once, the first time it comes into view.
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) {
      en.target.classList.add("in"); io.unobserve(en.target);
      en.target._seen?.add(en.target.dataset.seen);
    }
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }) : null;
  function reveal(root, seen) {
    root.querySelectorAll(".reveal:not(.in)").forEach(el => {
      el._seen = seen;
      if (io) io.observe(el); else { el.classList.add("in"); seen.add(el.dataset.seen); }
    });
  }

  // ---------- categories page ----------
  let pageCat = "";
  function renderCatPage() {
    const cats = catsOf();
    if (pageCat && !cats.includes(pageCat)) pageCat = "";
    $("catSide").innerHTML = ["", ...cats].map(c =>
      `<button type="button" class="relative block min-h-16 w-full px-3 py-3 text-left text-sm font-semibold transition sm:px-5 ${c === pageCat ? "bg-brand-50 text-brand-600 before:absolute before:inset-y-3 before:left-0 before:w-1 before:rounded-r before:bg-brand-500" : "text-slate-600 hover:bg-slate-50"}" data-pcat="${esc(c)}">${c ? esc(c) : "All products"}</button>`).join("");
    const list = products.filter(p => !pageCat || inCat(p, pageCat));
    $("catTitle").textContent = pageCat || "All products";
    $("catGrid").innerHTML = !loaded ? `<p class="muted">Loading…</p>` : !list.length ? `<p class="muted">No products here yet.</p>` :
      list.map(p => `<button type="button" class="group flex flex-col items-center gap-2 text-center${isOut(p) ? " opacity-50" : ""}" data-goto="${esc(p.id)}">
        <span class="relative grid aspect-square w-full max-w-36 place-items-center overflow-hidden rounded-full bg-white shadow-soft ring-1 ring-slate-200/60 transition group-hover:-translate-y-1 group-hover:shadow-lift">${photo(p, "size-12")}
          ${cart[p.id] ? `<b class="absolute right-2 bottom-2 grid min-w-6 place-items-center rounded-full bg-emerald-600 px-1.5 text-xs text-white">${esc(cart[p.id])}</b>` : ""}
          ${isLow(p) ? `<i class="absolute top-2 rounded-full bg-accent-500 px-2 py-0.5 text-[10px] font-bold text-[#1c1206] not-italic">Only ${esc(p.stock)}</i>` : ""}</span>
        <span class="line-clamp-2 text-sm font-semibold">${esc(p.name)}</span>
        <span class="text-sm font-bold text-brand-600">${isOut(p) ? "Sold out" : esc(region() ? priceTxt(p, region()) : [hasPrice(p, "GH") && money(p.price_ghs, "GH"), hasPrice(p, "UK") && money(p.price_gbp, "UK")].filter(Boolean).join(" · ") || "Price on request")}</span>
      </button>`).join("");
  }
  $("catSide").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pcat]"); if (!b) return;
    pageCat = b.dataset.pcat; renderCatPage(); scrollTo({ top: 0, behavior: "smooth" });
  });
  $("catGrid").addEventListener("click", (e) => { const b = e.target.closest("[data-goto]"); if (b) goToProduct(b.dataset.goto); });

  // ---------- product page ----------
  let pid = null, pqty = 1;
  const shareUrl = (p) => location.origin + location.pathname + productLink(p);
  function renderProduct() {
    if (currentView !== "product") return;
    if (!loaded) { $("pBody").innerHTML = `<p class="muted">Loading…</p>`; return; }
    const p = byId(pid);
    if (!p) {
      $("pCrumbs").innerHTML = `<a href="#" class="hover:text-brand-600">Home</a>`;
      $("pBody").innerHTML = `<div class="panel py-14 text-center"><span class="text-5xl" aria-hidden="true">🔍</span><h2 class="mt-3 text-2xl">We couldn't find this product</h2><p class="muted mt-1">It may have sold out or been removed.</p><a href="#" class="btn btn-primary mt-5">Back to the shop</a></div>`;
      return;
    }
    document.title = p.name + " · " + cfg.storeName;
    const out = isOut(p), ask = !out && !canBuy(p), have = cart[p.id] || 0, room = Math.max(0, maxQ(p) - have);
    pqty = Math.max(1, Math.min(pqty, room || 1));
    const c = (p.category || "").trim();
    $("pCrumbs").innerHTML = `<a href="#" class="hover:text-brand-600">Home</a><span aria-hidden="true">/</span>${c ? `<a href="#" class="hover:text-brand-600" data-crumb-cat="${esc(c)}">${esc(c)}</a><span aria-hidden="true">/</span>` : ""}<span class="font-semibold text-ink">${esc(p.name)}</span>`;
    const related = products.filter(x => x.id !== p.id && c && inCat(x, c));
    const more = related.length >= 4 ? related : [...related, ...products.filter(x => x.id !== p.id && !related.includes(x)).sort((a, b) => addedAt(b) - addedAt(a))];
    const url = shareUrl(p);
    $("pBody").innerHTML = `<div class="grid items-start gap-6 lg:grid-cols-2 lg:gap-10">
      <div class="group relative aspect-square overflow-hidden rounded-[2rem] bg-linear-to-br from-brand-50 to-accent-50 lg:sticky lg:top-[calc(var(--hdr,72px)+1.5rem)]">${photo(p, "size-32")}
        <span class="absolute top-4 left-4 flex flex-col items-start gap-1.5">${badgesHTML(p)}</span></div>
      <div>
        ${c ? `<a href="#" class="kicker hover:underline" data-crumb-cat="${esc(c)}">${esc(c)}</a>` : ""}
        <h1 class="text-3xl leading-tight sm:text-4xl">${esc(p.name)}</h1>
        ${p.unit ? `<p class="muted mt-1">Sold per ${esc(p.unit)}</p>` : ""}
        <div class="mt-4">${priceHTML(p, "lg")}</div>
        ${region() ? "" : `<div class="mt-4">${whereHTML()}</div>`}
        <p class="mt-3 text-sm font-semibold ${out ? "text-red-600" : isLow(p) ? "text-accent-700" : "text-emerald-600"}">● ${esc(stockTxt(p))}</p>
        ${p.description ? `<div class="mt-5 leading-relaxed text-slate-700">${esc(p.description).replace(/\n/g, "<br>")}</div>` : ""}
        ${out ? `<div class="mt-5 rounded-2xl bg-amber-50 px-4 py-3 text-amber-900">This product is sold out right now. Ask us on WhatsApp when it's back.</div>`
        : ask ? `<div class="mt-5 rounded-2xl bg-amber-50 px-4 py-3 text-amber-900">We haven't set a ${region() === "UK" ? "UK " : ""}price for this yet. Tap "Ask us" below and we'll tell you on WhatsApp.</div>`
        : `<div class="mt-6 flex flex-wrap items-center gap-3">
            <div class="stepper [&_button]:size-12" aria-label="Quantity"><button type="button" data-pq="-1" aria-label="One fewer"${pqty <= 1 ? " disabled" : ""}>−</button><b class="text-base">${pqty}</b><button type="button" data-pq="1" aria-label="One more"${pqty >= room ? " disabled" : ""}>+</button></div>
            <button type="button" class="btn btn-dark btn-lg hidden sm:inline-flex" data-padd${room ? "" : " disabled"}>Add to cart</button>
            <button type="button" class="btn btn-accent btn-lg hidden sm:inline-flex" data-pbuy>Buy now</button>
          </div>
          ${have ? `<p class="muted mt-3">✓ ${esc(have)} already in your cart${room ? "" : " (that's all we have)"} · <a href="#cart" class="link">View cart</a></p>` : ""}`}
        <div class="mt-6 flex flex-wrap gap-2">
          <button type="button" class="btn btn-ghost" data-pshare>🔗 Share</button>
          <a class="btn btn-ghost" target="_blank" rel="noopener" href="${esc("https://wa.me/?text=" + encodeURIComponent(p.name + " at " + cfg.storeName + ": " + url))}">Send to a friend</a>
          <a class="btn btn-ghost" target="_blank" rel="noopener" href="${esc(wa(waNumber(), "Hello, I have a question about " + p.name + ": " + url))}">💬 Ask us</a>
        </div>
        <ul class="mt-6 grid gap-1.5 rounded-2xl bg-white p-4 text-sm text-emerald-700 ring-1 ring-slate-200/60"><li>✓ Prices in your currency</li><li>✓ Order on WhatsApp, pay after we confirm</li><li>✓ Delivery across Ghana and the UK</li></ul>
      </div>
    </div>
    ${more.length ? `<section class="mt-12"><h2 class="h-section mb-5">${related.length >= 4 ? "More in " + esc(c) : "You may also like"}</h2><div class="hrow">${more.slice(0, 10).map(cardHTML).join("")}</div></section>` : ""}
    ${out || ask ? "" : `<div class="fixed inset-x-0 bottom-16 z-30 flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 shadow-[0_-8px_24px_rgba(23,38,58,.08)] sm:hidden"><div class="min-w-0"><small class="block truncate text-xs text-slate-500">${esc(p.name)}</small>${priceHTML(p)}</div><span class="flex gap-2"><button type="button" class="btn btn-dark rounded-full" data-padd${room ? "" : " disabled"}>Add</button><button type="button" class="btn btn-accent rounded-full" data-pbuy>Buy now</button></span></div>`}`;
    reveal($("pBody"), seenProducts);
  }
  $("pBody").addEventListener("click", async (e) => {
    const p = byId(pid); if (!p) return;
    const q = e.target.closest("[data-pq]");
    if (q) { pqty += Number(q.dataset.pq); renderProduct(); return; }
    if (e.target.closest("[data-padd]")) {
      if (!canBuy(p)) return;
      const before = cart[p.id] || 0, n = Math.min(maxQ(p), before + pqty);
      if (n === before) return toast("That's all we have in stock");
      cart[p.id] = n; sel.add(String(p.id)); saveCart(); pqty = 1; renderAll(); bump();
      return toast(`Added ${n - before} × ${p.name} to your cart`);
    }
    if (e.target.closest("[data-pbuy]")) {
      if (!canBuy(p)) return;
      cart[p.id] = Math.min(maxQ(p), Math.max(cart[p.id] || 0, pqty));
      sel = new Set([String(p.id)]); saveCart(); pqty = 1; go("checkout"); return;
    }
    if (e.target.closest("[data-pshare]")) {
      const url = shareUrl(p);
      if (navigator.share) { try { await navigator.share({ title: p.name, text: p.name + " at " + cfg.storeName, url }); } catch {} return; }
      try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch { prompt("Copy this link:", url); }
    }
  });
  // Breadcrumb / category label: open the home page filtered to that category.
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-crumb-cat]"); if (!b) return;
    e.preventDefault(); go("home"); setCat(b.dataset.crumbCat, false);
    setTimeout(() => $("showroom").scrollIntoView({ behavior: "smooth" }), 120);
  });

  // ---------- cart page ----------
  const cartItems = () => Object.entries(cart).map(([id, qty]) => ({ p: byId(id), qty, id })).filter(i => i.p);
  const chosen = () => cartItems().filter(i => sel.has(String(i.id)) && canBuy(i.p));
  const sumOf = (items, r) => items.reduce((s, i) => s + priceOf(i.p, r) * i.qty, 0);

  function renderCart() {
    const items = cartItems(), r = region(), picked = chosen();
    const count = items.reduce((s, i) => s + i.qty, 0), pickedN = picked.reduce((s, i) => s + i.qty, 0);
    document.querySelectorAll(".cart-count").forEach(b => { b.textContent = count; });
    document.querySelectorAll(".cart-dot").forEach(b => { b.textContent = count; b.hidden = !count; });
    $("cartN").textContent = count;
    $("cartWhere").innerHTML = items.length ? whereHTML() : "";
    const buyable = items.filter(i => canBuy(i.p));
    $("selAll").checked = buyable.length > 0 && picked.length === buyable.length;
    $("selAll").indeterminate = picked.length > 0 && picked.length < buyable.length;
    show($("selAllRow"), items.length > 0);
    $("cartList").innerHTML = !items.length ? `<div class="py-12 text-center"><span class="text-5xl" aria-hidden="true">🛒</span><h2 class="mt-3 text-xl">Your cart is empty</h2><p class="muted mt-1">Add products from the shop.</p><a href="#" class="btn btn-primary mt-5">Start shopping</a></div>` :
      items.map(({ p, qty, id }) => { const ok = canBuy(p), on = sel.has(String(id)) && ok; return `<div class="grid grid-cols-[auto_84px_1fr] items-start gap-3 py-4 sm:grid-cols-[auto_96px_1fr]${on ? "" : " opacity-60"}">
        <label class="pt-8"><input type="checkbox" class="size-5 accent-brand-500" data-sel="${esc(id)}"${on ? " checked" : ""}${ok ? "" : " disabled"}><span class="sr-only">Choose ${esc(p.name)}</span></label>
        <button type="button" class="group relative aspect-square overflow-hidden rounded-2xl bg-slate-50" data-goto="${esc(id)}" aria-label="View ${esc(p.name)}">${photo(p, "size-9")}${isLow(p) ? `<i class="absolute inset-x-0 bottom-0 bg-accent-500 py-0.5 text-center text-[10px] font-bold text-[#1c1206] not-italic">Only ${esc(p.stock)} left</i>` : ""}</button>
        <div class="min-w-0">
          <div class="flex items-start justify-between gap-2"><b class="line-clamp-2">${esc(p.name)}</b><button type="button" class="icon-btn -mt-2 -mr-2 size-10" data-rm="${esc(id)}" aria-label="Remove ${esc(p.name)}">${TRASH}</button></div>
          <p class="text-xs text-slate-500">${ok ? (p.unit ? "Per " + esc(p.unit) : "&nbsp;") : `<span class="font-semibold text-red-600">No ${r === "UK" ? "UK " : ""}price yet.</span> <a class="link" target="_blank" rel="noopener" href="${esc(wa(waNumber(), "Hello, what is the price of " + p.name + "?"))}">Ask us</a>`}</p>
          <div class="mt-2 flex items-center justify-between gap-2">
            <span class="font-display text-lg font-black whitespace-nowrap">${r ? esc(hasPrice(p, r) ? money(priceOf(p, r) * qty, r) : "On request") : esc(hasPrice(p, "GH") ? money(p.price_ghs * qty, "GH") : "On request") + `<small class="block text-xs font-bold text-slate-500">${esc(hasPrice(p, "UK") ? money(p.price_gbp * qty, "UK") : "£ on request")}</small>`}</span>
            <div class="stepper"><button type="button" data-cdec="${esc(id)}" aria-label="One fewer">−</button><b>${esc(qty)}</b><button type="button" data-cinc="${esc(id)}" aria-label="One more"${qty >= maxQ(p) ? " disabled" : ""}>+</button></div>
          </div>
        </div>
      </div>`; }).join("");
    const total = r && picked.length ? money(sumOf(picked, r), r) : "–";
    $("sumCount").textContent = pickedN; $("sumTotal").textContent = total; $("barTotal").textContent = total;
    $("toCheckout").textContent = `Checkout (${pickedN})`; $("toCheckoutBar").textContent = `Checkout (${pickedN})`;
    $("toCheckout").disabled = $("toCheckoutBar").disabled = !picked.length;
  }
  $("cartList").addEventListener("click", (e) => {
    const t = e.target;
    const g = t.closest("[data-goto]"); if (g) return goToProduct(g.dataset.goto);
    const rm = t.closest("[data-rm]"); if (rm) { delete cart[rm.dataset.rm]; sel.delete(rm.dataset.rm); saveCart(); renderAll(); toast("Removed from cart"); return; }
    const inc = t.closest("[data-cinc]"); if (inc) return changeQty(inc.dataset.cinc, 1);
    const dec = t.closest("[data-cdec]"); if (dec) return changeQty(dec.dataset.cdec, -1);
  });
  $("cartList").addEventListener("change", (e) => {
    const c = e.target.closest("[data-sel]"); if (!c) return;
    if (c.checked) sel.add(c.dataset.sel); else sel.delete(c.dataset.sel);
    saveCart(); renderCart(); renderCheckout();
  });
  $("selAll").addEventListener("change", () => {
    sel = $("selAll").checked ? new Set(Object.keys(cart).filter(id => byId(id) && canBuy(byId(id)))) : new Set();
    saveCart(); renderCart(); renderCheckout();
  });
  const toCheckout = () => { if (!chosen().length) return toast("Tick at least one item"); go("checkout"); };
  $("toCheckout").addEventListener("click", toCheckout);
  $("toCheckoutBar").addEventListener("click", toCheckout);

  // ---------- checkout page ----------
  const PAY = {
    GH: [["Mobile Money", "MTN MoMo, Telecel Cash or AirtelTigo Money", ["MTN MoMo", "Telecel Cash", "AirtelTigo Money"]],
         ["Cash on delivery", "Pay the rider when your order arrives"],
         ["Bank transfer", "We'll send our bank details on WhatsApp"]],
    UK: [["Bank transfer", "We'll send our bank details on WhatsApp"],
         ["Card payment", "We'll arrange card payment with you on WhatsApp"],
         ["Cash on delivery", "Where available, pay when your order arrives"]]
  };
  let pay = load("te_pay", { method: "", network: "" });
  function renderCheckout() {
    const items = chosen(), r = region();
    const n = items.reduce((s, i) => s + i.qty, 0);
    $("coN").textContent = n; $("coItemsN").textContent = n;
    $("coWhere").innerHTML = whereHTML();
    $("coItems").innerHTML = items.length ? items.map(({ p, qty }) => `<div class="w-24 text-center"><span class="relative block aspect-square overflow-hidden rounded-2xl bg-slate-50">${photo(p, "size-8")}<b class="absolute right-1 bottom-1 rounded-full bg-ink px-1.5 text-xs text-white">×${esc(qty)}</b></span><span class="mt-1 line-clamp-2 block text-xs font-semibold">${esc(p.name)}</span><span class="block text-xs text-slate-500">${r ? esc(money(priceOf(p, r) * qty, r)) : ""}</span></div>`).join("")
      : `<p class="muted">No items chosen. <a href="#cart" class="link">Go to your cart</a>.</p>`;
    const left = cartItems().filter(i => sel.has(String(i.id)) && !canBuy(i.p));
    if (left.length) $("coItems").innerHTML += `<p class="w-full text-sm text-red-600">Not included (no ${r === "UK" ? "UK " : ""}price yet): ${left.map(i => esc(i.p.name)).join(", ")}. Ask us on WhatsApp.</p>`;
    const total = r && items.length ? money(sumOf(items, r), r) : "–";
    $("coSub").textContent = total; $("coTotal").textContent = total; $("coBarTotal").textContent = total;
    // payment options for the customer's country
    const opts = PAY[r || "GH"];
    if (!opts.some(o => o[0] === pay.method)) pay.method = opts[0][0];
    $("payOpts").innerHTML = !r ? `<p class="muted">Choose Ghana or the UK above to see payment options.</p>` : opts.map(([m, d, nets]) => `<label class="flex cursor-pointer items-start gap-3 rounded-2xl p-4 ring-1 transition ${pay.method === m ? "bg-brand-50 ring-2 ring-brand-500" : "ring-slate-200 hover:ring-brand-300"}">
        <input type="radio" name="pay" value="${esc(m)}" class="mt-1 size-5 accent-brand-500"${pay.method === m ? " checked" : ""}>
        <span class="grid gap-1"><b>${esc(m)}</b><span class="text-sm text-slate-500">${esc(d)}</span>
        ${nets && pay.method === m ? `<span class="mt-2 flex flex-wrap gap-2">${nets.map(nw => `<button type="button" class="chip min-h-9 ${pay.network === nw ? "chip-on" : ""}" data-net="${esc(nw)}">${esc(nw)}</button>`).join("")}</span>` : ""}</span>
      </label>`).join("");
    // address helpers
    const addrs = (profile.addresses || []);
    $("savedAddr").innerHTML = user && addrs.length ? `<label class="field" for="addrPick">Saved addresses</label><select id="addrPick" class="input mb-2"><option value="">Choose a saved address…</option>${addrs.map((a, i) => `<option value="${i}">${esc(a.label ? a.label + ": " : "")}${esc(a.address.slice(0, 60))}</option>`).join("")}</select>` : "";
    show($("saveAddrRow"), !!user);
    $("orderLoc").textContent = !loc ? "" : loc.approx ? "Please type your full address above." : `Map pin: ${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)} (sent with your order)`;
    if (loc && !$("caddr").value && loc.address) $("caddr").value = loc.address;
    if (user) { if (!$("cname").value) $("cname").value = profile.name || user.name || ""; if (!$("cphone").value) $("cphone").value = profile.phone || ""; }
    $("coSignNote").innerHTML = user ? `Signed in as ${esc(user.email)}. This order will be saved to your account.` : `<a href="#account" class="link" data-after="checkout">Sign in</a> to save this order to your account and track it.`;
    show($("coLogin"), !user);
  }
  $("payOpts").addEventListener("change", (e) => {
    if (e.target.name === "pay") { pay.method = e.target.value; save("te_pay", pay); renderCheckout(); }
  });
  $("payOpts").addEventListener("click", (e) => {
    const n = e.target.closest("[data-net]"); if (!n) return;
    e.preventDefault(); pay.network = n.dataset.net; save("te_pay", pay); renderCheckout();
  });
  $("savedAddr").addEventListener("change", (e) => {
    if (e.target.id !== "addrPick" || e.target.value === "") return;
    const a = profile.addresses[Number(e.target.value)]; if (a) $("caddr").value = a.address;
  });

  // ---------- place order ----------
  const modal = (on, title, note) => {
    show($("modal"), on);
    if (title) $("modalTitle").textContent = title;
    if (note) $("modalNote").textContent = note;
  };
  $("orderForm").addEventListener("submit", async (e) => {
    e.preventDefault(); $("orderErr").textContent = "";
    const items = chosen(), r = region();
    const err = (m, field) => { $("orderErr").textContent = m; if (field) $(field).focus(); toast(m); };
    if (!items.length) return err("Your checkout is empty. Tick items in your cart.");
    if (!r) return err("Choose Ghana or the UK first.");
    const name = $("cname").value.trim(), phone = $("cphone").value.trim(), address = $("caddr").value.trim(), note = $("cnote").value.trim();
    if (!name) return err("Please enter your name.", "cname");
    if (!phone) return err("Please enter your phone number.", "cphone");
    if (!address) return err("Please enter your delivery address.", "caddr");
    const payment = pay.method + (pay.method === "Mobile Money" && pay.network ? ` (${pay.network})` : "");
    const total = sumOf(items, r), currency = r === "GH" ? "GHS" : "GBP";
    const mapUrl = loc && !loc.approx ? `https://maps.google.com/?q=${loc.lat.toFixed(6)},${loc.lng.toFixed(6)}` : "";

    modal(true, "Preparing your order", user ? "Saving it to your account…" : "Opening WhatsApp…");
    let code = Math.random().toString(36).slice(2, 8).toUpperCase(), saved = false;
    if (user) {
      try {
        const res = await Store.createOrder({
          uid: user.uid, email: user.email || "", status: "sent", region: r, currency, total: Math.round(total * 100) / 100,
          items: items.map(({ p, qty }) => ({ id: String(p.id), name: p.name, unit: p.unit || "", qty, price: priceOf(p, r) })),
          name, phone, address, map: mapUrl, note, payment
        });
        code = res.ref; saved = true;
        if ($("saveAddr").checked && !(profile.addresses || []).some(a => a.address === address)) {
          profile.addresses = [...(profile.addresses || []), { label: "", address }].slice(-20);
          Store.saveProfile(user.uid, { addresses: profile.addresses, name: profile.name || name, phone: profile.phone || phone }).catch(() => {});
        }
      } catch (ex) { console.warn("Order not saved", ex); }
    }

    const lines = items.map(({ p, qty }) => `• ${p.name}${p.unit ? " (" + p.unit + ")" : ""} x ${qty} = ${money(priceOf(p, r) * qty, r)}`);
    const text = [
      `New order ${code} for ${cfg.storeName}`, "", ...lines, "", `Total: ${money(total, r)}`, `Payment: ${payment}`, "",
      `Name: ${name}`, `Phone: ${phone}`, `Address: ${address}`,
      mapUrl ? `Map: ${mapUrl}` : "",
      note ? `Note: ${note}` : ""
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n").trim();
    const link = wa(waNumber(), text);

    // Keep a copy on this device, take the ordered items out of the cart, then hand over to WhatsApp.
    save("te_device_orders", [{ ref: code, total, region: r, createdAt: Date.now(), items: items.map(({ p, qty }) => ({ id: String(p.id), name: p.name, qty })), status: "sent", payment }, ...load("te_device_orders", [])].slice(0, 20));
    for (const { id } of items) { delete cart[id]; sel.delete(String(id)); }
    saveCart(); $("cnote").value = "";
    $("doneRef").textContent = code; $("doneWa").href = link;
    $("doneNote").textContent = saved ? "This order is saved in your account. We'll update its status as we go." : user ? "We couldn't save this order to your account, but your WhatsApp message has everything we need." : "";
    $("doneAcct").textContent = user ? "View my orders" : "Create an account";
    show($("doneJoin"), !user);
    modal(true, "Opening WhatsApp", "Press send in WhatsApp to place your order.");
    go("done"); renderAll();
    setTimeout(() => { modal(false); location.href = link; }, 900);
  });

  // ---------- account ----------
  let authMode = "in";
  function setAuth(mode) {
    authMode = mode;
    $("authBox").querySelectorAll("[data-auth]").forEach(x => x.setAttribute("aria-selected", x.dataset.auth === mode));
    show($("nameRow"), authMode === "up");
    $("authBtn").textContent = authMode === "up" ? "Create account" : "Sign in";
    $("apw").autocomplete = authMode === "up" ? "new-password" : "current-password";
    $("authErr").textContent = "";
  }
  $("authBox").querySelector(".auth-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-auth]"); if (b) setAuth(b.dataset.auth);
  });
  const authMsg = (ex) => {
    const c = ex && ex.code || "";
    if (/wrong-password|invalid-credential|user-not-found|invalid-login/.test(c)) return "That email and password don't match. Try again or reset your password.";
    if (/email-already-in-use/.test(c)) return "There's already an account with this email. Sign in instead.";
    if (/weak-password/.test(c)) return "Please use a password of at least 6 characters.";
    if (/invalid-email/.test(c)) return "Please enter a valid email address.";
    if (/unauthorized-domain/.test(c)) return "Google sign-in isn't switched on for this website yet. Please use email and password.";
    if (/popup-closed|cancelled-popup/.test(c)) return "";
    if (/too-many-requests/.test(c)) return "Too many attempts. Please wait a few minutes and try again.";
    return (ex && ex.message) || "Something went wrong. Please try again.";
  };
  $("authForm").addEventListener("submit", async (e) => {
    e.preventDefault(); $("authErr").textContent = "";
    const email = $("aemail").value.trim(), pw = $("apw").value, nm = $("aname").value.trim();
    if (!email || !pw) return $("authErr").textContent = "Please enter your email and password.";
    if (authMode === "up" && !nm) return $("authErr").textContent = "Please enter your name.";
    $("authBtn").disabled = true;
    try {
      if (authMode === "up") await Store.customerSignUp(nm, email, pw); else await Store.customerSignIn(email, pw);
      $("apw").value = ""; toast(authMode === "up" ? "Welcome! Your account is ready." : "Signed in");
    } catch (ex) { $("authErr").textContent = authMsg(ex); }
    $("authBtn").disabled = false;
  });
  $("forgot").addEventListener("click", async () => {
    const email = $("aemail").value.trim();
    if (!email) { $("authErr").textContent = "Type your email above, then press 'Forgot password?' again."; $("aemail").focus(); return; }
    try { await Store.resetPassword(email); $("authErr").textContent = ""; toast("Password reset email sent. Check your inbox."); }
    catch (ex) { $("authErr").textContent = authMsg(ex); }
  });
  $("google").addEventListener("click", async () => {
    $("authErr").textContent = "";
    try { await Store.googleSignIn(); } catch (ex) { $("authErr").textContent = authMsg(ex); }
  });
  $("signOut").addEventListener("click", async () => { await Store.customerSignOut(); toast("Signed out"); });

  const STATUS = { sent: ["Sent", "bg-brand-50 text-brand-600"], confirmed: ["Confirmed", "bg-violet-50 text-violet-600"], "on the way": ["On the way", "bg-accent-50 text-accent-700"], delivered: ["Delivered", "bg-emerald-50 text-emerald-700"], cancelled: ["Cancelled", "bg-red-50 text-red-600"] };
  const fmtDate = (ms) => new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  // "Order again": puts the items of a past order back in the cart, at today's prices and stock.
  const againLists = [];
  const orderCard = (o) => { const st = STATUS[o.status] || STATUS.sent, n = (o.items || []).reduce((s, i) => s + (i.qty || 0), 0); return `<div class="grid gap-1.5 py-4">
    <div class="flex items-center justify-between gap-2"><b>Order ${esc(o.ref || "")}</b><span class="badge ${st[1]}">${esc(st[0])}</span></div>
    <span class="text-sm text-slate-500">${esc(fmtDate(o.createdAt))} · ${esc(n)} item${n === 1 ? "" : "s"}${o.payment ? " · " + esc(o.payment) : ""}</span>
    <p class="text-sm">${(o.items || []).map(i => esc(i.name) + " ×" + esc(i.qty)).join(", ")}</p>
    <div class="flex flex-wrap items-center justify-between gap-2"><b class="font-display text-lg font-black">${esc(money(o.total || 0, o.region))}</b>
      <a class="link text-sm" target="_blank" rel="noopener" href="${esc(wa(o.region === "GH" ? cfg.whatsapp.GH : cfg.whatsapp.UK, "Hello, I have a question about my order " + (o.ref || "") + "."))}">Ask about this order</a></div>
    ${(o.items || []).length ? `<button type="button" class="btn btn-primary mt-1 justify-self-start" data-again="${againLists.push(o.items) - 1}">↻ Order again</button>` : ""}
  </div>`; };
  function orderAgain(items) {
    let added = 0; const missing = [], ids = [];
    for (const it of items) {
      const p = byId(it.id) || products.find(x => x.name === it.name);
      if (!p || !canBuy(p)) { missing.push(it.name); continue; }
      const id = String(p.id);
      cart[id] = Math.min(maxQ(p), Math.max(cart[id] || 0, Number(it.qty) || 1));
      ids.push(id); added++;
    }
    if (!added) return toast(missing.length ? "These items aren't available right now. Ask us on WhatsApp." : "Nothing to add");
    sel = new Set(ids); saveCart(); renderAll(); go("cart");
    toast(`Added ${added} item${added === 1 ? "" : "s"} to your cart` + (missing.length ? `. Not available now: ${missing.join(", ")}` : ""));
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-again]"); if (!b) return;
    if (!loaded) return toast("Still loading products. Try again in a moment.");
    orderAgain(againLists[Number(b.dataset.again)] || []);
  });

  async function renderAccount() {
    againLists.length = 0;
    show($("authBox"), !user);
    show($("acct"), !!user);
    $("acctLabel").textContent = user ? (profile.name || user.name || "Account").split(" ")[0] : "Sign in";
    const dev = load("te_device_orders", []);
    show($("deviceOrders"), !user && dev.length > 0);
    $("deviceList").innerHTML = dev.map(orderCard).join("");
    show($("authNote"), !user && location.hash === "#review");
    if (!user) return;
    const nm = profile.name || user.name || "";
    $("acctName").textContent = nm ? "Hello, " + nm.split(" ")[0] : "Your account";
    $("acctEmail").textContent = user.email;
    $("avatar").textContent = (nm || user.email || "?").trim()[0].toUpperCase();
    $("pname").value = nm; $("pphone").value = profile.phone || "";
    renderAddrs();
    if (location.hash === "#review") setTimeout(() => $("reviewPanel").scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    if (!$("revForm") || !revEditing && !myRev) renderMyReview();
    try {
      const orders = await Store.myOrders(user.uid);
      $("myOrders").innerHTML = orders.length ? orders.map(orderCard).join("") : `<div class="py-8 text-center"><span class="text-4xl" aria-hidden="true">📦</span><b class="mt-2 block">No orders yet</b><p class="muted mt-1">Orders you send while signed in appear here.</p></div>`;
    } catch (ex) { $("myOrders").innerHTML = `<p class="text-sm text-red-600">Could not load your orders. Please refresh.</p>`; }
  }
  function renderAddrs() {
    const addrs = profile.addresses || [];
    $("addrList").innerHTML = addrs.length ? addrs.map((a, i) => `<div class="flex items-start justify-between gap-2 rounded-2xl bg-slate-50 p-3"><div class="min-w-0"><b class="text-sm">${esc(a.label || "Address " + (i + 1))}</b><p class="text-sm text-slate-500">${esc(a.address)}</p></div><button type="button" class="icon-btn size-9 flex-none" data-addr-rm="${i}" aria-label="Delete address">${TRASH}</button></div>`).join("")
      : `<p class="muted">No saved addresses yet. Add one below, or tick "Save this address" at checkout.</p>`;
  }
  $("addrList").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-addr-rm]"); if (!b || !user) return;
    profile.addresses = (profile.addresses || []).filter((_, i) => i !== Number(b.dataset.addrRm));
    try { await Store.saveProfile(user.uid, { addresses: profile.addresses }); renderAddrs(); renderCheckout(); toast("Address deleted"); }
    catch { toast("Could not delete the address. Please try again."); }
  });
  $("addrForm").addEventListener("submit", async (e) => {
    e.preventDefault(); if (!user) return;
    const address = $("addrText").value.trim(); if (!address) return;
    profile.addresses = [...(profile.addresses || []), { label: $("addrLabel").value.trim(), address }].slice(-20);
    try { await Store.saveProfile(user.uid, { addresses: profile.addresses }); $("addrForm").reset(); renderAddrs(); renderCheckout(); toast("Address saved"); }
    catch { toast("Could not save the address. Please try again."); }
  });
  $("profForm").addEventListener("submit", async (e) => {
    e.preventDefault(); if (!user) return;
    profile.name = $("pname").value.trim(); profile.phone = $("pphone").value.trim();
    try { await Store.saveProfile(user.uid, { name: profile.name, phone: profile.phone, email: user.email || "" }); $("profMsg").textContent = "Saved."; renderAccount(); }
    catch { $("profMsg").textContent = "Could not save. Please try again."; }
  });

  // ---------- your review ----------
  let myRev = null, revEditing = false, revStars = 0;
  const REV_STATUS = { pending: ["Waiting for approval", "bg-accent-50 text-accent-700", "We read every review before it goes on the home page."], approved: ["Published", "bg-emerald-50 text-emerald-700", "Thank you! Your review is on the home page."], hidden: ["Not shown", "bg-slate-100 text-slate-600", "This review isn't on the home page. You can edit it and send it again."] };
  const shortName = (n) => { const w = (n || "").trim().split(/\s+/).filter(Boolean); return w.length > 1 ? w[0] + " " + w[w.length - 1][0].toUpperCase() + "." : (w[0] || ""); };
  async function renderMyReview() {
    if (!user) return;
    const uid = user.uid;
    try { myRev = await Store.myReview(uid); } catch { myRev = null; }
    if (!user || user.uid !== uid) return;
    paintMyReview();
  }
  function paintMyReview() {
    const el = $("myReview");
    if (myRev && !revEditing) {
      const st = REV_STATUS[myRev.status] || REV_STATUS.pending;
      el.innerHTML = `<div class="grid gap-2">
        <div class="flex items-center justify-between gap-2"><span class="tracking-widest text-accent-500" role="img" aria-label="${esc(myRev.stars)} out of 5 stars">${starsTxt(myRev.stars)}</span><span class="badge ${st[1]}">${esc(st[0])}</span></div>
        <p class="text-sm whitespace-pre-line">${esc(myRev.text)}</p>
        <small class="text-slate-500">${esc(myRev.name)}${myRev.place ? " · " + esc(myRev.place) : ""}</small>
        <p class="muted text-sm">${esc(st[2])}</p>
        <div class="flex gap-2"><button type="button" class="btn btn-soft" data-rev="edit">Edit</button><button type="button" class="btn btn-ghost" data-rev="del">Delete</button></div>
      </div>`;
      return;
    }
    const r = myRev || {};
    revStars = r.stars || 0;
    el.innerHTML = `<form id="revForm" class="grid gap-3" novalidate>
      <p class="muted text-sm">${myRev ? "Edited reviews are checked again before they show." : "How was your order? Your review shows on the home page after we check it."}</p>
      <div><span class="mb-1 block text-sm font-semibold">Your rating</span>
        <div id="revStars" class="flex gap-1" role="radiogroup" aria-label="Your rating">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" data-star="${n}" class="text-3xl leading-none text-slate-300 transition hover:scale-110" aria-label="${n} star${n === 1 ? "" : "s"}">★</button>`).join("")}</div></div>
      <label class="field">Your review<textarea id="revText" class="input min-h-28" maxlength="600" placeholder="What did you buy? How was the delivery?">${esc(r.text || "")}</textarea><small id="revCount" class="text-xs text-slate-500"></small></label>
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="field">Show my name as<input id="revName" class="input" maxlength="60" value="${esc(r.name || shortName(profile.name || user.name || ""))}"></label>
        <label class="field">Town <span class="font-normal text-slate-500">(optional)</span><input id="revPlace" class="input" maxlength="60" placeholder="e.g. Kumasi or London" value="${esc(r.place || "")}"></label>
      </div>
      <p id="revErr" class="text-sm text-red-600" role="alert"></p>
      <div class="flex gap-2"><button class="btn btn-primary" id="revBtn">${myRev ? "Send changes" : "Send review"}</button>${myRev ? `<button type="button" class="btn btn-ghost" data-rev="cancel">Cancel</button>` : ""}</div>
    </form>`;
    paintStars(); countRev();
  }
  const paintStars = () => document.querySelectorAll("#revStars [data-star]").forEach(b => {
    const on = Number(b.dataset.star) <= revStars;
    b.classList.toggle("text-accent-500", on); b.classList.toggle("text-slate-300", !on);
    b.setAttribute("aria-checked", Number(b.dataset.star) === revStars);
  });
  const countRev = () => { const t = $("revText"); if (t) $("revCount").textContent = `${t.value.trim().length} / 600 characters (at least 10)`; };
  $("myReview").addEventListener("input", (e) => { if (e.target.id === "revText") countRev(); });
  let revDelArmed = false;
  $("myReview").addEventListener("click", async (e) => {
    const st = e.target.closest("[data-star]");
    if (st) { revStars = Number(st.dataset.star); paintStars(); return; }
    const b = e.target.closest("[data-rev]"); if (!b || !user) return;
    if (b.dataset.rev === "edit") { revEditing = true; paintMyReview(); $("revText").focus(); }
    else if (b.dataset.rev === "cancel") { revEditing = false; paintMyReview(); }
    else if (b.dataset.rev === "del") {
      if (!revDelArmed) { revDelArmed = true; b.textContent = "Tap again to delete"; setTimeout(() => { revDelArmed = false; if (b.isConnected) b.textContent = "Delete"; }, 4000); return; }
      revDelArmed = false;
      try { await Store.deleteReview(user.uid); myRev = null; revEditing = false; paintMyReview(); renderReviews(); toast("Review deleted"); }
      catch { toast("Could not delete the review. Please try again."); }
    }
  });
  $("myReview").addEventListener("submit", async (e) => {
    e.preventDefault(); if (!user) return;
    const text = $("revText").value.trim(), name = $("revName").value.trim(), place = $("revPlace").value.trim();
    const err = !revStars ? "Please choose 1 to 5 stars." : text.length < 10 ? "Please write at least 10 characters." : !name ? "Please enter the name to show." : "";
    if (err) { $("revErr").textContent = err; return; }
    $("revBtn").disabled = true;
    try {
      await Store.saveReview(user.uid, { name, place, stars: revStars, text });
      revEditing = false; await renderMyReview(); renderReviews();
      toast("Thank you! We'll publish your review after a quick check.");
    } catch { $("revErr").textContent = "Could not send your review. Please try again."; $("revBtn").disabled = false; }
  });

  Store.onUser(async (u) => {
    user = u; profile = {}; myRev = null; revEditing = false;
    if (u) { try { profile = await Store.getProfile(u.uid) || {}; } catch {} }
    renderAccount(); renderCheckout();
    const back = sessionStorage.getItem("te_after");
    if (u && back && currentView === "account") { sessionStorage.removeItem("te_after"); go(back); }
  });
  // Links that open the sign-in page remember where to come back to, and which tab to show.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-after],[data-authgo]"); if (!a) return;
    if (a.dataset.after) sessionStorage.setItem("te_after", a.dataset.after); else sessionStorage.removeItem("te_after");
    if (a.dataset.authgo) setAuth(a.dataset.authgo);
  });

  // ---------- views ----------
  const VIEWS = { "": "home", home: "home", cats: "cats", cart: "cart", order: "cart", checkout: "checkout", account: "account", review: "account", done: "done" };
  let currentView = "home";
  const go = (v) => { location.hash = v === "home" ? "" : v; };
  function route() {
    const h = location.hash.slice(1);
    let v;
    if (h.startsWith("p/")) {
      v = "product";
      const id = decodeURIComponent(h.slice(2));
      if (id !== pid) { pid = id; pqty = 1; }
    } else v = VIEWS[h] || "home";
    if (v === "checkout" && !chosen().length && loaded) { go("cart"); return; }
    currentView = v;
    document.querySelectorAll(".view").forEach(el => { el.hidden = el.id !== "v-" + v; });
    document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === v));
    document.body.dataset.view = v;
    if (v === "account") renderAccount(); else sessionStorage.removeItem("te_after");
    if (v === "checkout") renderCheckout();
    if (v === "product") renderProduct(); else document.title = cfg.storeName;
    scrollTo({ top: 0 });
  }
  addEventListener("hashchange", route);
  // Links to "#" on the home page scroll back to the top.
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href="#"]:not([data-jump])'); if (a && currentView === "home") { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); }
  });

  // Sticky side lists sit just below the sticky header.
  const setHdr = () => document.documentElement.style.setProperty("--hdr", $("top").offsetHeight + "px");
  addEventListener("resize", setHdr); setHdr();

  renderLoc(); route(); renderAll(); renderReviews(); loadProducts();
}
