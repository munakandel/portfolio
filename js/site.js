/* Muna Kandel portfolio: live data, charts and the CV request form. No framework. */
(() => {
  "use strict";
  const USER = "munakandel";
  // Repositories never listed under "More on my GitHub" (practice and course repos).
  // Any other public repo of yours that has a description appears there automatically.
  const HIDE = ["MLSAtask1", "MLSAtask2", "FA", "CODSOFT", "gitbash", "merge_in_python", "data_science_notebook",
                "pythonbasic", "NSLD_frontend", "Major-project", "NSL23"].map((s) => s.toLowerCase());
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = (n) => n.toLocaleString("en-US");
  const SVGNS = "http://www.w3.org/2000/svg";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const getJSON = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); });

  const ROOT = document.body.dataset.root || ""
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); return el }
  if ($("#year")) $("#year").textContent = new Date().getFullYear();

  // header border once the page scrolls
  const top = $(".top");
  addEventListener("scroll", () => top.classList.toggle("scrolled", scrollY > 8), { passive: true });

  // run a function once an element is near the viewport
  function whenNear(el, fn, margin = "300px") {
    if (!el) return;
    if (!("IntersectionObserver" in window)) return fn();
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin });
    io.observe(el);
  }

  /* ---------------- gentle reveal on scroll (content stays visible without JavaScript) ---------------- */
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const targets = $$(".facts-band, .block > h2, .block-sub, .card, .timeline li, .papers li, .about-text, .cv, .project-body > *, .built, .next");
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    targets.forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) return;        // already on screen: leave as is
      if (el.classList.contains("card")) el.style.setProperty("--d", ($$(".card").indexOf(el) % 3) * 0.08 + "s");
      if (el.matches(".timeline li, .papers li")) el.style.setProperty("--d", ([...el.parentNode.children].indexOf(el) % 4) * 0.06 + "s");
      el.classList.add("reveal"); io.observe(el);
    });
  }

  /* ---------------- GitHub: live dates and new repositories ---------------- */
  function ago(iso) {
    const s = (Date.now() - new Date(iso)) / 1000;
    const steps = [[60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.35, "week"], [12, "month"], [Infinity, "year"]];
    let v = s;
    for (const [k, unit] of steps) {
      if (v < k) { const n = Math.max(1, Math.floor(v)); return unit === "second" ? "just now" : `${n} ${unit}${n > 1 ? "s" : ""} ago`; }
      v /= k;
    }
  }
  const nice = (name) => name.replace(/[-_]+/g, " ");

  async function github() {
    let repos;
    try {
      const cached = JSON.parse(sessionStorage.getItem("gh-repos") || "null");
      if (cached && Date.now() - cached.t < 15 * 60e3) repos = cached.r;
    } catch (_) {}
    if (!repos) {
      repos = await getJSON(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`);
      try { sessionStorage.setItem("gh-repos", JSON.stringify({ t: Date.now(), r: repos })); } catch (_) {}
    }
    const byName = Object.fromEntries(repos.map((r) => [r.name.toLowerCase(), r]));

    // per-project "updated" labels
    $$("[data-repo]").forEach((el) => {
      const r = byName[el.dataset.repo.toLowerCase()];
      const slot = $("[data-updated]", el);
      if (r && slot) slot.textContent = "Updated " + ago(r.pushed_at);
    });

    // most recent work line in the hero
    const recent = repos.filter((r) => r.name !== "portfolio").sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))[0];
    if (recent && $("#pulse")) {
      $("#pulse").innerHTML = `Latest on my GitHub: <a href="${esc(recent.html_url)}" target="_blank" rel="noopener">${esc(nice(recent.name))}</a>, updated ${ago(recent.pushed_at)}.`;
    }
    const site = byName["portfolio"];
    if (site && $("#site-updated")) $("#site-updated").textContent = "Site last updated " + ago(site.pushed_at) + ".";

    // any other repository with a description shows up here on its own
    const featured = new Set($$("[data-repo]").map((e) => e.dataset.repo.toLowerCase()).concat(["portfolio"]));
    const extra = repos.filter((r) => !r.fork && r.description && !featured.has(r.name.toLowerCase()) && !HIDE.includes(r.name.toLowerCase()) && !r.archived);
    if (extra.length && $("#more-list")) {
      $("#more-list").innerHTML = extra.slice(0, 9).map((r) =>
        `<li><a href="${esc(r.homepage || r.html_url)}" target="_blank" rel="noopener">${esc(nice(r.name))}</a><p>${esc(r.description)}${r.language ? " (" + esc(r.language) + ")" : ""}</p></li>`).join("");
      $("#more").hidden = false;
    }
  }
  github().catch(() => { if ($("#pulse")) $("#pulse").innerHTML = `See everything I’m building on <a href="https://github.com/${USER}" target="_blank" rel="noopener">GitHub</a>.`; });

  /* ---------------- Nepali Sign Language ---------------- */
  on("#nsl-start", "click", () => {
    const stage = $("#nsl-stage");
    stage.innerHTML = `<iframe src="https://munakandel.github.io/nepali-sign-language/?embed=1" title="Nepali Sign Language live demo" allow="camera; fullscreen" allowfullscreen></iframe>`;
  });

  whenNear($("#nsl"), async () => {
    const d = await getJSON(ROOT + "data/nsl.json");
    if (d.loso_mean_video_acc) $('[data-nsl="acc"]').textContent = Math.round(d.loso_mean_video_acc * 100) + "%";
    if (d.frames) $('[data-nsl="frames"]').textContent = fmt(d.frames);
    const box = $("#letters");
    const accs = d.letters.map((l) => l[3]);
    const lo = Math.min(...accs, 0.6), hi = 1;
    box.innerHTML = "";
    for (const [ch, roman, kind, acc] of d.letters) {
      const t = (acc - lo) / (hi - lo);                     // 0..1
      const light = 88 - t * 62;                             // lightness of the teal tile
      const b = document.createElement("button");
      b.type = "button";
      b.className = "letter" + (light > 62 ? " light" : "");
      b.style.background = `hsl(175 ${38 + t * 20}% ${light}%)`;
      b.setAttribute("role", "listitem");
      b.setAttribute("aria-label", `${roman}, ${kind}: ${Math.round(acc * 100)} percent`);
      b.innerHTML = `<span lang="ne">${esc(ch)}</span><small>${Math.round(acc * 100)}%</small>`;
      const show = () => { hideTips(); const tip = document.createElement("span"); tip.className = "letter-tip"; tip.textContent = `${roman} (${kind}): ${Math.round(acc * 100)}% correct`; b.appendChild(tip); };
      b.addEventListener("mouseenter", show); b.addEventListener("focus", show); b.addEventListener("click", show);
      b.addEventListener("mouseleave", hideTips); b.addEventListener("blur", hideTips);
      box.appendChild(b);
    }
  });
  function hideTips() { $$(".letter-tip").forEach((t) => t.remove()); }

  /* ---------------- Hospital finder ---------------- */
  const HOSP = "https://hospital-recommendation-app-4lee.onrender.com";
  whenNear($("#hospital"), async () => {
    // wake the free server so it is ready by the time someone clicks
    const status = $("#hosp-status"), t0 = Date.now();
    fetch(HOSP + "/about", { mode: "no-cors", cache: "no-store" })
      .then(() => {
        status.textContent = Date.now() - t0 > 4000 ? "The app is awake and ready." : "The app is up and ready.";
        status.classList.add("ready");
      })
      .catch(() => { status.textContent = "The app may take up to a minute to wake up the first time."; });

    const [outline, h] = await Promise.all([getJSON(ROOT + "data/nepal-outline.json"), getJSON(ROOT + "data/hospitals.json")]);
    $('[data-hosp="count"]').textContent = fmt(h.count);
    const svg = $("#nepal");
    svg.setAttribute("viewBox", `0 0 ${outline.W} ${outline.H}`);
    const P = (lat, lon) => [((lon - outline.lon0) / (outline.lon1 - outline.lon0)) * outline.W, ((outline.lat1 - lat) / (outline.lat1 - outline.lat0)) * outline.H];
    let html = `<path class="land" d="${outline.d}"/>`;
    const pts = h.points.slice().sort((a, b) => a[2] - b[2]);           // government dots on top
    for (const [lat, lon, gov] of pts) {
      const [x, y] = P(lat, lon);
      html += `<circle class="${gov ? "gov" : "pvt"}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${gov ? 4.2 : 3.4}"/>`;
    }
    for (const [name, lat, lon, dx] of [["Kathmandu", 27.7172, 85.324, 12], ["Pokhara", 28.2096, 83.9856, 10], ["Biratnagar", 26.4525, 87.2718, -128], ["Nepalgunj", 28.05, 81.6167, 10], ["Dhangadhi", 28.6833, 80.6, 10]]) {
      const [x, y] = P(lat, lon);
      html += `<text class="city" x="${x + dx}" y="${y - 8}">${name}</text>`;
    }
    svg.innerHTML = html;
  });

  /* ---------------- Pizza dashboard: load when scrolled near ---------------- */
  $$("iframe[data-src]").forEach((f) => whenNear(f, () => { f.src = f.dataset.src; }, "400px"));

  /* ---------------- Emergency detection ---------------- */
  whenNear($("#emergency"), async () => {
    const d = await getJSON(ROOT + "data/emergency.json");
    const task1 = d.models.filter((m) => m.task === "Task 1");
    const bestT = Math.max(...task1.filter((m) => m.kind === "transformer").map((m) => m.f1));
    const bestB = Math.max(...task1.filter((m) => m.kind === "baseline").map((m) => m.f1));
    $('[data-em="f1"]').textContent = bestT.toFixed(2);
    $('[data-em="f1"]').parentElement.lastChild.textContent = ` macro F1 for spotting emergencies, ${(bestT - bestB).toFixed(2)} above the best classic model`;
    if (d.per_sec) $('[data-em="speed"]').textContent = Math.round(d.per_sec);

    const NAMES = { LogisticRegression: "Logistic regression", LinearSVM: "Linear SVM", NaiveBayes: "Naive Bayes" };
    function draw(task) {
      const ms = d.models.filter((m) => m.task === task).sort((a, b) => b.f1 - a.f1);
      const lo = 0.5, hi = 0.85, best = ms[0].f1;
      $("#models").innerHTML = `<div class="bars">${ms.map((m) => `
        <div class="bar ${m.kind === "baseline" ? "base" : ""} ${m.f1 === best ? "best" : ""}">
          <span class="name">${esc(NAMES[m.model] || m.model)}</span>
          <span class="track"><span class="fill" style="width:0" data-w="${(((m.f1 - lo) / (hi - lo)) * 100).toFixed(1)}%"></span></span>
          <span class="val">${m.f1.toFixed(3)}</span>
        </div>`).join("")}</div><p class="axis-note">Bars start at 0.50 so the differences are visible.</p>`;
      requestAnimationFrame(() => requestAnimationFrame(() => $$("#models .fill").forEach((f) => (f.style.width = f.dataset.w))));
    }
    draw("Task 1");
    $$("#emergency .seg button").forEach((b) => b.addEventListener("click", () => {
      $$("#emergency .seg button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      draw(b.dataset.task);
    }));

    const order = ["Critical", "High", "Moderate", "Low"];
    const total = order.reduce((s, k) => s + (d.tiers[k] || 0), 0);
    $("#tiers").innerHTML = `<div class="tiers">${order.map((k) =>
      `<div class="t-${k}" style="flex:${d.tiers[k] || 0}" title="${k}: ${d.tiers[k]} tweets"><b>${d.tiers[k]}</b><span>${k}</span></div>`).join("")}</div>
      <p class="small" style="margin:10px 0 0">Of ${fmt(total)} emergencies, ${d.tiers.Critical} were flagged critical for responders to see first.</p>`;

    const shown = [], seen = new Set();
    for (const m of d.matches) { if (!seen.has(m.offer) && shown.length < 3) { seen.add(m.offer); shown.push(m); } }
    $("#match-list").innerHTML = shown.map((m) => `
      <div class="pair">
        <div class="need"><span class="who">Request for help <span class="pill">${esc(m.tier)}</span></span><q>${esc(m.need)}</q></div>
        <div class="offer"><span class="who">Best matching offer, score ${m.score.toFixed(2)}</span><q>${esc(m.offer)}</q></div>
      </div>`).join("");
  });

  /* ---------------- Chronic disease map ---------------- */
  whenNear($("#chronic"), async () => {
    const [topo, data] = await Promise.all([getJSON(ROOT + "assets/us-counties.json"), getJSON(ROOT + "data/chronic.json")]);
    const C = data.counties;
    const svg = $("#usmap"), tip = $("#tip"), wrap = $(".map-wrap");
    const counties = topojson.feature(topo, topo.objects.counties).features;
    const states = topojson.mesh(topo, topo.objects.states, (a, b) => a !== b);

    const ring = (r) => "M" + r.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L") + "Z";
    const pathOf = (g) => !g ? "" : g.type === "Polygon" ? g.coordinates.map(ring).join("")
      : g.type === "MultiPolygon" ? g.coordinates.map((p) => p.map(ring).join("")).join("")
      : g.type === "MultiLineString" ? g.coordinates.map((l) => "M" + l.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L")).join("") : "";

    const frag = document.createDocumentFragment();
    const els = [];
    for (const f of counties) {
      const p = document.createElementNS(SVGNS, "path");
      p.setAttribute("d", pathOf(f.geometry));
      p.setAttribute("class", "c");
      p.dataset.id = f.id; p.dataset.name = (f.properties && f.properties.n) || "";
      frag.appendChild(p); els.push(p);
    }
    const st = document.createElementNS(SVGNS, "path");
    st.setAttribute("class", "st"); st.setAttribute("d", pathOf(states));
    frag.appendChild(st);
    svg.appendChild(frag);

    // single-hue ramps: crimson for risk share, teal for hotspot counts
    const RAMPS = {
      high: { stops: ["#F6E7EA", "#EBC0C8", "#DC8C9B", "#C85A6E", "#A8304A", "#6E1A2C"], cuts: [0.05, 0.15, 0.3, 0.45, 0.6],
              label: (v) => Math.round(v * 100) + "%", lo: "0%", hi: "60%+", title: "Share of each county’s tracts the model predicts as high risk" },
      hot:  { stops: ["#E8EFEE", "#BFDAD6", "#8DBFB8", "#57A096", "#2B7E73", "#145A52"], cuts: [1, 2, 4, 7, 12],
              label: (v) => v, lo: "0", hi: "12+", title: "Emerging hotspots per county: tracts observed low risk that the model flags higher" },
    };
    const bin = (v, cuts) => { let i = 0; while (i < cuts.length && v >= cuts[i]) i++; return i; };
    let layer = "high";

    function paint() {
      const R = RAMPS[layer];
      for (const p of els) {
        const c = C[p.dataset.id];
        if (!c) { p.style.fill = ""; p.classList.add("none"); continue; }
        p.classList.remove("none");
        const v = layer === "high" ? c[1] : c[2];
        p.style.fill = layer === "hot" && v === 0 ? "#EEF1F1" : R.stops[bin(v, R.cuts)];
      }
      $("#map-title").textContent = R.title;
      $("#ramp").innerHTML = `<span>${R.lo}</span><span class="grad" style="background:linear-gradient(90deg,${R.stops.join(",")})"></span><span>${R.hi}</span><span>Gray: not in the modeled data (Kentucky and Pennsylvania)</span>`;
    }
    paint();
    $$("#chronic .seg button").forEach((b) => b.addEventListener("click", () => {
      $$("#chronic .seg button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      layer = b.dataset.layer; paint();
    }));

    function show(e) {
      const p = e.target.closest("path.c"); if (!p) return hide();
      const c = C[p.dataset.id];
      const place = esc(p.dataset.name) + (c && c[5] ? ", " + esc(c[5]) : "");
      tip.innerHTML = c
        ? `<b>${place}</b><br>${fmt(c[0])} tracts, ${Math.round(c[1] * 100)}% predicted high risk<br>${c[2]} emerging hotspot${c[2] === 1 ? "" : "s"}`
        : `<b>${place}</b><br>No data`;
      tip.hidden = false;
      const r = wrap.getBoundingClientRect();
      const x = (e.clientX ?? 0) - r.left, y = (e.clientY ?? 0) - r.top;
      tip.style.left = Math.min(x + 14, r.width - tip.offsetWidth - 4) + "px";
      tip.style.top = Math.max(0, y - tip.offsetHeight - 12) + "px";
    }
    function hide() { tip.hidden = true; }
    svg.addEventListener("pointermove", show);
    svg.addEventListener("pointerleave", hide);
  }, "500px");

  /* ---------------- CV request ---------------- */
  // Sends the request to Muna's inbox through FormSubmit. The first request ever sent
  // makes FormSubmit email her an activation link; after she clicks it, requests arrive normally.
  const form = $("#cv-form"), note = $("#cv-note");
  if (form) form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    let bad = null;
    for (const el of [form.elements.namedItem("name"), form.elements.namedItem("email")]) {
      const ok = el.name === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()) : el.value.trim().length > 1;
      el.setAttribute("aria-invalid", !ok);
      if (!ok && !bad) bad = el;
    }
    if (bad) { note.textContent = bad.name === "email" ? "Please enter a valid email address so I can reply." : "Please tell me your name."; bad.focus(); return; }
    if (f.get("_honey")) return;
    const btn = $("button[type=submit]", form);
    btn.disabled = true; btn.textContent = "Sending…"; note.textContent = "";
    const body = {
      name: f.get("name").trim(), email: f.get("email").trim(),
      organization: (f.get("organization") || "").trim(), message: (f.get("message") || "").trim(),
      _subject: `CV request from ${f.get("name").trim()}${f.get("organization") ? " (" + f.get("organization").trim() + ")" : ""}`,
      _template: "table", _captcha: "false",
    };
    const mail = `mailto:munakandel07@gmail.com?subject=${encodeURIComponent(body._subject)}&body=${encodeURIComponent(`Hi Muna,\n\nCould you send me your CV?\n\n${body.message}\n\n${body.name}\n${body.organization}`)}`;
    // Never leave the visitor waiting: give the service 15 seconds, then offer email instead.
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 15000);
    try {
      const r = await fetch("https://formsubmit.co/ajax/munakandel07@gmail.com", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body), signal: stop.signal,
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || String(j.success) === "false") throw new Error(j.message || r.status);
      form.classList.add("sent");
      form.innerHTML = `<div class="sent-box" role="status" tabindex="-1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5l10 -10"/></svg>
        <h3>Submitted</h3><p>Thank you, ${esc(body.name.split(" ")[0])}. Your request reached me, and I’ll email my CV to <b>${esc(body.email)}</b> soon.</p></div>`;
      form.querySelector(".sent-box").focus();
    } catch (_) {
      btn.disabled = false; btn.textContent = "Send request";
      note.innerHTML = `Sorry, the request couldn’t be sent right now. Please <a href="${mail}">email me directly</a> and I’ll reply with my CV.`;
    } finally { clearTimeout(timer); }
  });
})();
