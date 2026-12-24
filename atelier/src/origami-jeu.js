/* Habillage « Origami » du jeu Cas pratiques.
   Repris du jeu Le Bon Pli (mise en page, effets, pliage de la lettre, vol de l'avion de papier),
   généralisé : nombre de cas libre, 2 à 6 propositions, une ou plusieurs justes par cas.
   Globales fournies par la page : CONFIG (édition de l'Atelier), OG_IMG, OG_ICONS, OG_LICENCES, OG_OPTIONS. */
"use strict";

/* ---------- Contenu : les cas de l'Atelier deviennent des lettres ---------- */
const OGO = Object.assign({ surtitre: "", personnage: "Nori", referentiel: "", vol: true }, CONFIG.origami || {});
const REGLES = Object.assign({ melanger: true, indice: true }, CONFIG.casRegles || {});
const OPT = Object.assign({ persistance: true, depart: null }, window.OG_OPTIONS || {});
const txt = (v) => String(v == null ? "" : v).trim();
const esc = (v) => txt(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const MISSIONS = (CONFIG.cas || []).map((c, n) => {
  const choices = (c.propositions || []).filter((p) => txt(p.texte)).map((p) => ({ label: esc(p.texte), ok: !!p.juste, why: esc(p.consequence) }));
  return {
    title: esc(c.titre) || "Cas " + (n + 1), place: esc(c.theme), from: esc(c.contexte), text: esc(c.situation), hint: esc(c.indice),
    choices, titleWin: esc(c.titre) || "Cas résolu", result: esc(c.resultat), rule: esc(c.regle), flip: esc(c.etSi), nuance: esc(c.nuance),
    ref: esc(c.reference), short: esc(c.titre) || "Cas " + (n + 1)
  };
}).filter((m) => m.text && m.choices.length >= 2 && m.choices.some((x) => x.ok) && m.choices.some((x) => !x.ok));
const N = MISSIONS.length;
const K = MISSIONS.map((m) => m.choices.filter((x) => x.ok).length);
const MAXI = K.reduce((a, b) => a + b, 0) * 10;
const SEUIL = Math.ceil(MAXI * 0.8 / 10) * 10;
const NOMBRES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six"];
const timbres = (k) => k === 1 ? "le bon timbre" : NOMBRES[k] + " timbres";
const nori = esc(OGO.personnage) || "Nori";

/* ---------- Suivi : sauvegarde locale, ou API SCORM 1.2 si le jeu est livré en paquet ---------- */
const Suivi = (function () {
  let api = null, active = false, closed = false, start = Date.now(), last = "", local = OPT.persistance;
  const expected = window.PLI_SCO === true, key = "atelier-origami-" + ((CONFIG.meta && CONFIG.meta.id) || "jeu");
  const notice = document.getElementById("storage");
  function warn(s) { notice.hidden = !s; notice.textContent = s; }
  function find(win) {
    for (let i = 0; win && i < 12; i++) {
      try { if (win.API && typeof win.API.LMSInitialize === "function") return win.API; if (win === win.parent) break; win = win.parent; } catch (e) { break; }
    }
    return null;
  }
  function call(method, ...args) { try { return api[method](...args); } catch (e) { return null; } }
  function ok(value) { return String(value).toLowerCase() === "true"; }
  const read = (k) => call("LMSGetValue", k);
  function time(ms) {
    const t = Math.floor(Math.max(0, ms) / 10), pad = (n) => String(n).padStart(2, "0");
    return String(Math.min(9999, Math.floor(t / 360000))).padStart(4, "0") + ":" + pad(Math.floor(t / 6000) % 60) + ":" + pad(Math.floor(t / 100) % 60) + "." + pad(t % 100);
  }
  let previous = -1, passed = false, readOnly = false;
  function open() {
    start = Date.now();
    if (expected) {
      api = find(window) || find(window.opener);
      active = !!api && ok(call("LMSInitialize", ""));
      if (!active) { warn("Plateforme non connectée. Cette partie ne sera pas transmise."); return null; }
      const status = read("cmi.core.lesson_status"), mode = read("cmi.core.lesson_mode");
      readOnly = mode === "browse" || mode === "review";
      passed = status === "passed";
      if (passed || status === "failed" || status === "completed") {
        const v = read("cmi.core.score.raw"); if (v !== "" && v != null && isFinite(+v)) previous = Math.min(100, Math.max(0, +v));
      }
      last = read("cmi.suspend_data") || "";
      if (!readOnly && (!status || status === "not attempted")) { call("LMSSetValue", "cmi.core.lesson_status", "incomplete"); call("LMSCommit", ""); }
      if (readOnly) warn("Mode consultation. Le résultat enregistré est conservé.");
    } else if (local) {
      try { last = localStorage.getItem(key) || ""; } catch (e) { local = false; }
    }
    try { return last ? JSON.parse(last) : null; } catch (e) { return null; }
  }
  function save(state) {
    if (closed) return;
    const raw = JSON.stringify(state);
    if (!expected) {
      if (local) try { localStorage.setItem(key, raw); } catch (e) { local = false; warn("Sauvegarde locale indisponible. Garde cette page ouverte."); }
      return;
    }
    if (!active || readOnly) return;
    let valid = true;
    function put(k, v) { if (!ok(call("LMSSetValue", k, String(v)))) valid = false; }
    const complete = state.phase === "end" || (state.phase === "receipt" && state.i === N - 1);
    put("cmi.suspend_data", raw);
    put("cmi.core.lesson_location", (state.i + 1) + "/" + state.phase);
    put("cmi.core.session_time", time(Date.now() - start));
    if (complete) {
      const total = state.scores.reduce((a, b) => a + b, 0), pct = MAXI ? Math.round(total / MAXI * 100) : 0;
      const grade = Math.max(previous, pct);
      previous = grade; passed = passed || grade >= 80;
      put("cmi.core.score.min", 0); put("cmi.core.score.max", 100); put("cmi.core.score.raw", grade);
      put("cmi.core.lesson_status", passed ? "passed" : "failed");
    } else if (!passed) put("cmi.core.lesson_status", "incomplete");
    put("cmi.core.exit", complete ? "" : "suspend");
    valid = ok(call("LMSCommit", "")) && valid;
    warn(valid ? "" : "La plateforme n’a pas confirmé la sauvegarde. Garde cette fenêtre ouverte.");
    if (valid) last = raw;
  }
  function finish(state) {
    if (closed) return;
    save(state);
    if (active) { if (!ok(call("LMSFinish", ""))) warn("Fin de session non confirmée par la plateforme."); active = false; }
    closed = true;
  }
  return { open, save, finish, get connected() { return active; }, get previous() { return previous; } };
})();

/* ---------- Vol de l'avion de papier (balistique dans un repère de 1 000 × 540) ---------- */
const ROUTES = [
  [300, 53, .50, 26, 0],
  [244, 34, .43, 51, 32],
  [331, 58, .65, 42, -30],
  [223, 58, .38, 24, 52],
  [283, 31, .56, 55, -55]
];
function course(i) {
  const [target, solution, frac, initial, wind] = ROUTES[i % ROUTES.length], startX = 198, endX = 878, startY = 362, d = endX - startX, g = 890;
  const rad = (a) => a * Math.PI / 180;
  const ts = Math.sqrt(2 * (target - startY + d * Math.tan(rad(solution))) / (g + wind * Math.tan(rad(solution))));
  const v = (d - wind * ts * ts / 2) / (ts * Math.cos(rad(solution)));
  function shot(degrees) {
    const a = rad(degrees);
    const vx = v * Math.cos(a), vy = -v * Math.sin(a);
    const tx = (delta) => 2 * delta / (vx + Math.sqrt(Math.max(0, vx * vx + 2 * wind * delta)));
    const at = (t) => ({ x: startX + vx * t + wind * t * t / 2, y: startY + vy * t + g * t * t / 2, dx: vx + wind * t, dy: vy + g * t });
    const t = tx(d), cross = at(t);
    const hit = Math.abs(cross.y - target) < 34 && Math.abs(cross.x - endX) < 1;
    let duration = t;
    if (!hit) {
      const down = (-vy + Math.sqrt(vy * vy + 2 * g * (510 - startY))) / g;
      duration = Math.min(tx(881), down);
    }
    return { at, tx, t, duration, hit, cross };
  }
  const good = shot(solution), crane = good.at(good.tx(d * frac));
  function calculate(a) {
    const k = shot(a), p = k.at(k.tx(crane.x - startX));
    k.gold = k.hit && Math.abs(p.y - crane.y) < 31;
    return k;
  }
  return { target, solution, initial, wind, startX, startY, endX, crane, calculate };
}
function flightHTML() {
  const k = K[S.i];
  return `<section class="flight">
  <div class="fly-copy"><div class="small">${k === 1 ? "Le timbre est juste" : "Les " + NOMBRES[k] + " timbres sont justes"}</div><h2>Vise la boîte rouge</h2>
  <p>Règle l’angle du vol. Attrape la grue d’or en chemin si tu peux !</p></div>
  <div id="field" class="field" aria-label="Trajectoire de l’avion de papier">
    <div class="bank leftbank"></div><div class="bank rightbank"></div>
    ${art("renard", "fox")}${art("boite", "box")}
    <svg class="trace" viewBox="0 0 1000 540" preserveAspectRatio="none" aria-hidden="true">
     <path id="dash" fill="none" stroke-linecap="round" stroke-dasharray=".1 13" vector-effect="non-scaling-stroke" stroke-width="4"/>
     <path id="thread" fill="none" stroke="#fff9df" stroke-width="2.6" vector-effect="non-scaling-stroke" stroke-dasharray="7 7"/>
    </svg>
    <div id="bull" aria-hidden="true"></div>
    <div class="prize">${art("grue")}</div>
    <div class="flying">${art("avion")}</div>
  </div>
  <div class="flight-footer">
    <div id="advice" role="status"></div>
    <div class="flight-tools">
      <label for="angle">Angle <output id="deg" for="angle"></output></label>
      <input id="angle" type="range" min="8" max="64" step="1" aria-label="Angle de lancement">
      <button class="primary" data-do="throw">${icon("Send", 19)}Lancer</button>
      <button class="secondary" data-do="auto">Vol automatique</button>
    </div>
  </div></section>`;
}
function initFlight() {
  const model = course(S.i), field = $("#field"), plane = $(".flying"), track = $("#dash"), tail = $("#thread"), range = $("#angle"), stat = $("#advice"), prize = $(".prize");
  let aim = S.angle ?? model.initial, shot, frame, settle, drag = null, stopped = false, ratio = 1;
  const Y = (y) => model.startY + (y - model.startY) * .74;
  const pos = (n, x, y) => { n.style.left = x / 10 + "%"; n.style.top = Y(y) / 5.4 + "%"; };
  const buttons = $$(".flight-tools button");
  const place = (p) => { pos(plane, p.x, p.y); plane.style.transform = "translate(-50%,-50%) rotate(" + Math.atan2(p.dy * ratio * .74, p.dx) + "rad)"; };
  pos($(".box"), model.endX, model.target); pos($("#bull"), model.endX, model.target);
  pos(prize, model.crane.x, model.crane.y);
  $(".rightbank").style.top = "calc(" + Y(model.target) / 5.4 + "% + var(--pedestal))";
  const path = (k, t) => {
    const q = k.at(t), st = k.at(0);
    return `M${st.x} ${Y(st.y)} Q${st.x + st.dx * t / 2} ${Y(st.y + st.dy * t / 2)} ${q.x} ${Y(q.y)}`;
  };
  function show(a, message = "") {
    aim = Math.min(64, Math.max(8, Math.round(a))); S.angle = aim; range.value = aim;
    $("#deg").textContent = aim + "°";
    shot = model.calculate(aim);
    const r = field.getBoundingClientRect();
    ratio = r.height / Math.max(1, r.width) * 1000 / 540;
    place(shot.at(0));
    track.setAttribute("d", path(shot, shot.duration));
    track.setAttribute("stroke", shot.hit ? "#085942" : "#9a4826");
    field.classList.toggle("aimed", shot.hit);
    prize.classList.toggle("possible", shot.gold);
    const text = shot.hit ? (shot.gold ? "Boîte et grue alignées !" : "Boîte en vue !") : "Suis la trajectoire en pointillés.";
    stat.textContent = message || text; range.setAttribute("aria-valuetext", aim + " degrés. " + text);
  }
  const resize = new ResizeObserver(() => { if (!busy) show(aim); }); resize.observe(field);
  function launch(auto) {
    if (busy || stopped) return;
    if (auto) show(model.solution);
    busy = true; drag = null; buttons.forEach((b) => b.disabled = true); range.disabled = true;
    const move = shot;
    const total = reduced() ? 130 : Math.max(930, move.duration * 1040);
    const t0 = performance.now(), bonus = move.gold && !auto;
    stat.textContent = auto ? "Vol automatique en cours…" : "Lettre en vol…"; chime("flight");
    field.classList.add("launched");
    const fly = (now) => {
      if (stopped) return;
      const t = Math.max(0, Math.min(1, (now - t0) / total)), time = move.duration * t;
      const p = move.at(time);
      if (!reduced() || t >= 1) place(p);
      if (!reduced()) tail.setAttribute("d", path(move, time));
      if (bonus && p.x >= model.crane.x && !prize.classList.contains("snagged")) {
        chime("gold"); prize.classList.add("snagged");
        const r = prize.getBoundingClientRect(); confetti(r.x / innerWidth, r.y / innerHeight, 12);
      }
      if (t < 1) { frame = requestAnimationFrame(fly); return; }
      if (move.hit) {
        field.classList.add("landed");
        stat.textContent = bonus ? "Lettre livrée et grue d’or attrapée !" : "Lettre livrée !";
        settle = setTimeout(() => { if (!stopped) delivered(bonus); }, reduced() ? 120 : 660);
      } else {
        S.tries++; chime("no");
        const advice = (aim < model.solution ? "Augmente" : "Réduis") + " l’angle pour viser la grue." + (S.tries >= 2 ? " Essaie " + model.solution + "°." : "");
        settle = setTimeout(() => {
          if (stopped) return;
          busy = false; field.classList.remove("launched"); tail.removeAttribute("d");
          buttons.forEach((b) => b.disabled = false); range.disabled = false;
          show(aim, "Raté ! " + advice); save(); range.focus({ preventScroll: true });
        }, reduced() ? 50 : 360);
      }
    };
    frame = requestAnimationFrame(fly);
  }
  range.addEventListener("input", () => { if (!busy) show(+range.value); });
  range.addEventListener("change", save);
  field.addEventListener("pointerdown", (e) => { if (busy || e.button !== 0) return; drag = { id: e.pointerId, y: e.clientY, a: aim }; field.setPointerCapture(e.pointerId); });
  field.addEventListener("pointermove", (e) => { if (!busy && drag && e.pointerId === drag.id) show(drag.a + (drag.y - e.clientY) / field.clientHeight * 62); });
  field.addEventListener("lostpointercapture", () => { drag = null; save(); });
  show(aim);
  return { launch, adjust: (step) => { show(aim + step); save(); }, destroy: () => { stopped = true; clearTimeout(settle); cancelAnimationFrame(frame); resize.disconnect(); } };
}

/* ---------- Jeu ---------- */
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const stage = $("#stage"), hud = $("#hud"), game = $("#game"), dlg = $("#dialog");
const icon = (k, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${OG_ICONS[k] || ""}</svg>`;
const art = (name, cls = "") => `<img class="${cls}" src="${OG_IMG[name]}" alt="" draggable="false">`;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const say = (s) => { $("#live").textContent = s; };
const arr = (n) => Array.from({ length: n }, (_, i) => i);
const unique = (v, n) => Array.isArray(v) && new Set(v).size === v.length && v.every((i) => Number.isInteger(i) && i >= 0 && i < n);
function ordre(n) {
  const v = arr(n);
  if (REGLES.melanger === false) return v;
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
  return v;
}
function fresh(best = -1) {
  return { v: 2, i: 0, phase: "desk", selected: [], rejected: [], held: [], scores: [], orders: MISSIONS.map((m) => ordre(m.choices.length)), gold: [], best, tries: 0, angle: null, sig: signature };
}
const signature = MISSIONS.map((m) => m.choices.length + ":" + m.choices.map((x) => x.ok ? 1 : 0).join("")).join("|");
function valid(s) {
  if (!(s && s.v === 2 && s.sig === signature && Number.isInteger(s.i) && MISSIONS[s.i] && ["desk", "flight", "receipt", "end"].includes(s.phase))) return false;
  const M = MISSIONS[s.i].choices.length;
  if (![s.selected, s.held, s.rejected].every((v) => unique(v, M)) || !unique(s.gold, N)) return false;
  if (!Array.isArray(s.orders) || s.orders.length !== N || !s.orders.every((v, j) => unique(v, MISSIONS[j].choices.length) && v.length === MISSIONS[j].choices.length)) return false;
  if (!Array.isArray(s.scores) || s.scores.length > N || s.scores.length < s.i || !s.scores.every((x, j) => Number.isInteger(x) && x >= 0 && x <= K[j] * 10)) return false;
  return Number.isInteger(s.tries) && s.tries >= 0 && (s.angle === null || Number.isFinite(s.angle));
}
let stored = OPT.depart ? null : Suivi.open(), started = valid(stored), S = started ? stored : fresh(Suivi.previous);
let screen = "home", busy = false, inFlight = null, quiet = CONFIG.sons && CONFIG.sons.actif === false, ctx = null, closing = false;
const sum = () => S.scores.reduce((a, b) => a + (b || 0), 0);
const completed = () => S.phase === "receipt" || S.phase === "end" ? S.i + 1 : S.i;
const save = () => { if (started && !closing && !OPT.depart) Suivi.save(S); };
const mi = () => MISSIONS[S.i];
const setMotion = (el, frames, ms, delay = 0) => !reduced() && el.animate ? el.animate(frames, { duration: ms, delay, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }) : null;
function signaler(type, donnees) { try { if (typeof window.suivi === "function") window.suivi(type, donnees || {}); } catch (e) {} }
function audio() {
  if (quiet) return;
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); } catch (e) {}
}
function chime(key) {
  if (!ctx || quiet) return;
  const tunes = { on: [440, 660], tap: [510], back: [310], stamp: [330, 495], no: [294, 247], yes: [523, 659, 784], gold: [784, 1047, 1319], flight: [392, 587, 880], win: [523, 659, 784, 1047, 1175, 1568] };
  (tunes[key] || tunes.tap).forEach((hz, i) => {
    const t = ctx.currentTime + i * (key === "win" ? .105 : .073);
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "sine"; osc.frequency.value = hz;
    gain.gain.setValueAtTime(.0001, t); gain.gain.exponentialRampToValueAtTime(.065, t + .012); gain.gain.exponentialRampToValueAtTime(.0001, t + .32);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(t); osc.stop(t + .36);
  });
}
function confetti(x = .5, y = .45, count = 24) {
  if (reduced()) return;
  const box = $("#fx");
  for (let i = 0; i < count; i++) {
    const p = document.createElement("i");
    p.style.cssText = `left:${100 * x}%;top:${100 * y}%;background:${["#cb4326", "#f4ac26", "#fff7d9", "#197769", "#70a798"][i % 5]}`;
    box.append(p);
    const dx = Math.random() * 390 - 195, dy = 40 + Math.random() * 165;
    const a = p.animate([{ transform: "scale(.4)" }, { transform: `translate(${dx}px,${-dy}px) rotate(${dx * 3}deg)`, offset: .35 }, { transform: `translate(${dx * 1.6}px,${dy * 1.6}px) rotate(${dx * 6}deg)`, opacity: 0 }], { duration: 900 + Math.random() * 550, easing: "ease-out" });
    a.onfinish = () => p.remove();
  }
}
function tool(action, glyph, title, word = "") {
  return `<button type="button" class="tool ${word ? "word" : ""}" data-do="${action}" aria-label="${title}" title="${title}">${icon(glyph)}${word ? `<span>${word}</span>` : ""}</button>`;
}
function drawHUD() {
  const home = screen === "home", n = completed();
  const son = CONFIG.sons && CONFIG.sons.actif === false ? "" : tool("sound", quiet ? "VolumeX" : "Volume2", quiet ? "Activer le son" : "Couper le son");
  hud.innerHTML = `${home ? "" : `<div class="topLeft">${tool("home", "House", "Retour à l’accueil")}${screen !== "end" ? `<div class="steps" aria-label="Lettre ${S.i + 1} sur ${N}"><div class="trail">${arr(N).map((i) => `<span class="${i < n ? "sent" : i === S.i ? "now" : ""}">${icon(i < n ? "Check" : "Mail", 19)}</span>`).join("")}</div><b>${S.i + 1} / ${N}</b></div>` : ""}</div>`}
    <div class="tools">${tool("book", "BookOpen", "Carnet de voyage", "Carnet")}${son}${document.fullscreenEnabled ? tool("full", document.fullscreenElement ? "Minimize" : "Maximize", document.fullscreenElement ? "Quitter le plein écran" : "Plein écran") : ""}</div>`;
}
function seal(symbol = "Send", t = "LA VALLÉE") {
  return `<svg viewBox="0 0 159 88" aria-hidden="true" class="seal"><g fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 33Q17 23 37 31T76 31 M1 42Q17 32 37 40T76 40 M1 51Q17 41 37 49T76 49 M1 60Q17 50 37 58T76 58"/><circle cx="113" cy="44" r="41"/><circle cx="113" cy="44" r="37" stroke-width="1"/><circle cx="113" cy="44" r="24"/></g><text x="113" y="15" font-size="8" fill="currentColor" text-anchor="middle" font-weight="bold" letter-spacing="1">${t}</text><g transform="translate(101,32)">${icon(symbol, 24)}</g><path stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M106 74h0m7 1h0m7-1h0"/></svg>`;
}
function titreMarque() {
  const mots = esc((CONFIG.meta && CONFIG.meta.titre) || "Cas pratiques").split(" ");
  if (mots.length < 2) return mots[0];
  const fin = mots.pop();
  return mots.join(" ") + " <em>" + fin + "</em>";
}
function brand() {
  const sur = esc(OGO.surtitre);
  const long = txt(CONFIG.meta && CONFIG.meta.titre).length > 13;
  return `${sur ? `<div class="mark"><span>${sur}</span></div>` : ""}<h1${long ? ' class="long"' : ""}>${titreMarque()}</h1>`;
}
function duree() { const m = Math.max(1, Math.round(N * 1.1)); return "Environ " + m + " min"; }
function cover() {
  const end = started && S.phase === "end", resume = started && !end;
  const accroche = esc(CONFIG.meta && CONFIG.meta.sousTitre);
  return `<section class="cover">
    <div class="copy">
      ${brand()}
      ${accroche ? `<p>${accroche}</p>` : ""}
      <div class="home-actions"><button class="primary big" data-do="${end ? "replay" : "play"}">${icon(end ? "RotateCcw" : "Play", 24)}${resume ? "Reprendre" : end ? "Rejouer" : "Jouer"}</button>
      ${end ? `<button class="how" data-do="play">Mon bilan</button>` : `<button class="how" data-do="guide">${icon("HelpCircle", 19)}Comment jouer ?</button>`}</div>
      <div class="duration">${resume ? `Lettre ${S.i + 1} sur ${N}${mi().place ? " · " + mi().place : ""}` : end ? `Dernier score · ${sum()} / ${MAXI}` : `${N} lettre${N > 1 ? "s" : ""} &nbsp;·&nbsp; ${duree()}`}</div>
    </div>
    ${OPT.sansCouverture ? art("renard", "heros") : ""}
  </section>`;
}
function render(to = S.phase) {
  if (inFlight) { inFlight.destroy(); inFlight = null; }
  busy = false; screen = to; game.className = "page-" + screen + (OPT.sansCouverture ? " sans-couverture" : "");
  drawHUD();
  stage.innerHTML = !N ? `<section class="paper ending"><h2>Aucun cas à jouer</h2><p>Ajoutez au moins un cas complet dans l’Atelier : une situation, deux propositions, au moins une juste et une fausse.</p></section>`
    : screen === "home" ? cover() : screen === "desk" ? desk() : screen === "flight" ? flightHTML() : screen === "receipt" ? receipt() : finishHTML();
  if (!N) return;
  if (screen === "desk") markStamps();
  if (screen === "flight") inFlight = initFlight();
  window.scrollTo(0, 0);
  const title = stage.querySelector("h1,h2");
  if (title && to !== "home" && !OPT.depart) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  if (to === "receipt" || to === "end") { chime(to === "end" ? "win" : "yes"); confetti(.5, .4, to === "end" ? 55 : 20); }
}
function goto(phase) { S.phase = phase; save(); render(); }
function play() { if (!started) signaler("debut", { cas: N }); started = true; save(); render(); }
function replay() { S = fresh(Math.max(S.best, Suivi.previous)); started = false; play(); }
function sigil(index) {
  const n = (S.i + index) % 4;
  const motif = [
    '<path fill="#196c66" d="M4 35L32 6l12 15 9-6 21 20Z"/><path fill="#10434a" d="M32 6v29H4Z"/><path fill="#fdf9dd" d="M22 16L32 6l9 12-9-4-4 5Z"/><circle fill="#da562e" cx="56" cy="9" r="6"/>',
    '<path fill="#b7391f" d="M5 19l21-4L17 2l27 10L63 3l-9 13 19 2-23 8-11 13-9-13Z"/><path fill="#f28937" d="M5 19l23-3 11 23-19-9ZM73 18l-24-2-10 23 17-11Z"/><path fill="#8d3525" d="M39 39l4-24 11 1Z"/><path fill="#ffe1a0" d="M27 15l15-3-3 17Z"/>',
    '<circle fill="#f8ab32" cx="55" cy="10" r="8"/><path fill="#135b64" d="M7 25h63L57 37H22Z"/><path fill="#1e897b" d="M7 25h48L22 37Z"/><path fill="#d85331" d="M38 1v22H14Z"/><path fill="#f88931" d="M41 6v17h18Z"/>',
    '<path fill="#cb4c2b" d="M9 33L2 15l24 7 28-14 16 24-23-8Z"/><path fill="#e96929" d="M19 11l14 7 21-10 8 15-12-2-18 17-7-15Z"/><path fill="#943425" d="M51 12l18-9-3 15-13 9Z"/><path fill="#fde8b9" d="M56 19l17 4-14 7-6-4ZM2 15l9 3-3 7Z"/><circle fill="#252922" cx="62" cy="18" r="1.4"/>'
  ][n];
  return `<svg viewBox="0 0 78 40" class="motif" aria-hidden="true">${motif}</svg>`;
}
const SCEAUX = ["MessageCircleMore", "BookOpen", "Eye", "AudioLines", "BriefcaseBusiness"];
function desk() {
  const m = mi(), k = K[S.i], indice = m.hint && REGLES.indice !== false;
  return `<section class="office">
    <article class="paper letter">
      <div class="stripe"></div>
      <div class="sender small">Lettre ${S.i + 1} sur ${N}</div>${seal(SCEAUX[S.i % SCEAUX.length])}
      <h2>${m.title}</h2><p>${m.text}</p>
      ${m.from ? `<div class="signature">${m.from}</div>` : ""}
      <div class="slots" aria-label="Timbres apposés"></div>
    </article>
    <div class="collection"><div class="request"><h3>${k === 1 ? "Choisis le bon timbre" : "Choisis " + NOMBRES[k] + " timbres"}</h3>${indice ? `<button class="hint" data-do="hint">${icon("Lightbulb", 18)}Indice</button>` : ""}</div>
      <div class="cards">${S.orders[S.i].map((id, n) => `<button class="stamp" data-id="${id}" data-do="pick"><span class="stamp-inner"><span class="scenelet c${(n + S.i) % 4}">${sigil(n)}</span><span class="caption">${m.choices[id].label}</span><span class="tick"></span></span></button>`).join("")}</div>
      <div class="checks"><span class="picked" aria-live="polite"></span><button class="primary" data-do="check">${icon("Mail", 22)}Plier la lettre</button></div>
    </div></section>`;
}
function markStamps() {
  const m = mi(), order = S.orders[S.i], k = K[S.i];
  $$(".stamp").forEach((el) => {
    const i = +el.dataset.id, p = S.selected.includes(i), bad = S.rejected.includes(i), held = S.held.includes(i);
    el.setAttribute("aria-pressed", String(p)); el.disabled = held || bad;
    el.classList.toggle("bad", bad); el.classList.toggle("held", held);
    el.querySelector(".tick").innerHTML = bad ? icon("X", 17) : p ? icon("Check", 18) : "";
    el.setAttribute("aria-label", m.choices[i].label.replace(/&[a-z#0-9]+;/g, " ") + (bad ? ", écarté" : held ? ", validé" : ""));
  });
  $(".slots").innerHTML = arr(k).map((_, j) => `<span class="slot ${S.selected[j] != null ? "ink" : ""}">${S.selected[j] != null ? sigil(order.indexOf(S.selected[j])) : ""}</span>`).join("");
  $(".picked").textContent = S.selected.length + " / " + k + " timbre" + (k > 1 ? "s" : "");
  $('[data-do="check"]').disabled = S.selected.length !== k;
}
function pick(el) {
  const i = +el.dataset.id, k = K[S.i];
  if (S.held.includes(i) || S.rejected.includes(i)) return;
  if (S.selected.includes(i)) { S.selected = S.selected.filter((id) => id !== i); chime("back"); }
  else {
    if (S.selected.length === k) {
      const swap = S.selected.findIndex((x) => !S.held.includes(x));
      if (swap < 0) return;
      S.selected.splice(swap, 1);
    }
    S.selected.push(i); chime("stamp");
  }
  markStamps(); save();
  const slot = $$(".slot.ink").at(-1);
  if (slot) setMotion(slot, [{ transform: "scale(1.7) rotate(12deg)", opacity: .15 }, { transform: "scale(1) rotate(-5deg)" }], 240);
}
function check() {
  const k = K[S.i];
  if (S.selected.length !== k) return;
  const bad = S.selected.filter((i) => !mi().choices[i].ok), good = S.selected.filter((i) => mi().choices[i].ok);
  if (S.scores[S.i] == null) S.scores[S.i] = good.length * 10;
  signaler("reponse", { cas: S.i, juste: !bad.length });
  if (bad.length) {
    S.held = good; S.selected = [...good]; S.rejected = [...new Set([...S.rejected, ...bad])];
    save(); markStamps(); chime("no");
    const manque = k - good.length;
    const suite = good.length ? (manque === 1 ? (good.length > 1 ? "Les bons timbres restent en place." : "Le bon timbre reste en place.") + " Choisis le timbre qui manque." : "Les bons timbres restent en place. Choisis les " + NOMBRES[manque] + " timbres qui manquent.") : "Essaie d’autres timbres.";
    modal(bad.length > 1 ? "Des plis à corriger" : "Un pli à corriger", `<div class="errors">${bad.map((id) => `<div><b>${mi().choices[id].label}</b>${mi().choices[id].why ? `<p>${mi().choices[id].why}</p>` : ""}</div>`).join("")}</div>
      <p>${suite}</p><button class="primary" data-do="close">Corriger ma lettre</button>`);
    return;
  }
  busy = true; chime("yes");
  if (OGO.vol === false) { foldLetter(() => { if (screen === "desk") delivered(false); }); return; }
  S.phase = "flight"; save();
  foldLetter(() => { if (screen === "desk") render(); });
}
function delivered(golden) {
  if (golden && !S.gold.includes(S.i)) S.gold.push(S.i);
  if (S.i === N - 1) { S.best = Math.max(S.best, sum()); }
  goto("receipt");
}
function flipCard(m) {
  return m.flip ? `<details class="fold"><summary>${m.flip}${icon("ChevronDown", 19)}</summary>${m.nuance ? `<p>${m.nuance}</p>` : ""}</details>` : "";
}
function loi(m) {
  if (!m.rule && !m.ref) return "";
  const tete = [esc(OGO.referentiel), m.ref].filter(Boolean).join(" · ") || "La règle";
  return `<div class="law"><b>${tete}</b>${m.rule ? `<p>${m.rule}</p>` : ""}</div>`;
}
function receipt() {
  const m = mi(), star = S.gold.includes(S.i);
  return `<section class="paper letter result"><div class="stripe"></div>${seal("Check", "LIVRÉ")}
    <div class="small">Lettre ${S.i + 1} livrée</div><h2>${m.titleWin}</h2>
    ${m.result ? `<p>${m.result}</p>` : `<p>${m.choices.filter((x) => x.ok).map((x) => x.label).join(" · ")}</p>`}
    ${loi(m)}
    ${flipCard(m)}
    <div class="bottom"><div class="rewards"><span>${icon("BadgeCheck")} ${S.scores[S.i]} / ${K[S.i] * 10}</span>${star ? `<span>${art("grue")} Grue d’or</span>` : ""}</div>
    <button class="primary" data-do="next">${S.i === N - 1 ? "Voir mon bilan" : "Lettre suivante"}</button></div>
  </section>`;
}
function next() {
  if (S.i === N - 1) { signaler("fin", { score: sum(), max: MAXI }); goto("end"); return; }
  Object.assign(S, { i: S.i + 1, held: [], rejected: [], selected: [], angle: null, tries: 0 }); goto("desk");
}
function finishHTML() {
  const total = sum(), pass = total >= SEUIL, fin = esc(CONFIG.meta && CONFIG.meta.messageFin);
  return `<section class="paper recap"><div class="stripe"></div>
    <div class="summaryTop"><div><div class="small">${N} lettre${N > 1 ? "s" : ""} livrée${N > 1 ? "s" : ""} sur ${N}</div><h2>${pass ? "Belle tournée !" : "Le courrier est arrivé !"}</h2></div>${art("renard", "endfox")}</div>
    <div class="scores"><strong>${total}<span> / ${MAXI}</span></strong>${OGO.vol === false ? "" : `<span>${art("grue")}${S.gold.length} / ${N} grue${N > 1 ? "s" : ""} d’or</span>`}</div>
    <p>${pass ? "Objectif atteint." : "Objectif de " + SEUIL + " points à retravailler."} Chaque bon timbre au premier essai rapporte 10 points.${S.best > total ? " Meilleur score de " + S.best + " / " + MAXI + "." : ""}</p>
    ${fin ? `<p>${fin}</p>` : ""}
    <div class="recapRows">${MISSIONS.map((m, i) => `<button class="line" data-do="review" data-id="${i}">${icon(S.scores[i] === K[i] * 10 ? "CircleCheck" : "RefreshCw", 19)}<span>${m.short}</span><b>${S.scores[i] || 0}/${K[i] * 10}</b></button>`).join("")}</div>
    <div class="bottom"><button class="secondary" data-do="book">${icon("BookOpen", 19)}Mon carnet</button>
    <button class="${Suivi.connected ? "secondary" : "primary"}" data-do="replay">${icon("RotateCcw", 18)}Rejouer</button>${Suivi.connected ? '<button class="primary" data-do="quit">Terminer</button>' : ""}</div>
  </section>`;
}
function modal(title, content, wide = false) {
  dlg.className = wide ? "guidebook" : "";
  dlg.innerHTML = `<div class="dlg-head"><h2 id="dtitle">${title}</h2>${tool("close", "X", "Fermer")}</div><div class="dlg-body">${content}</div>`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0; dlg.querySelector("button").focus({ preventScroll: true });
}
function guide() {
  const accroche = esc(CONFIG.meta && CONFIG.meta.sousTitre);
  const vol = OGO.vol !== false;
  modal("Comment jouer ?", `${accroche ? `<p>${accroche}</p>` : ""}<p>À toi de guider ${nori} dans ${N} situation${N > 1 ? "s" : ""}.</p>
 <ol><li><b>Lis la lettre.</b> Choisis les timbres qui, ensemble, répondent à la demande : leur nombre est indiqué. Sélectionne à nouveau un timbre pour le retirer.</li>
 <li><b>Plie la lettre.</b> Un timbre juste au premier essai vaut 10 points. Corrige tes erreurs pour continuer. Vise au moins ${SEUIL} points sur ${MAXI}.</li>
 ${vol ? `<li><b>Vise la boîte.</b> Règle l’angle, puis lance ton avion. Les grues d’or sont un bonus. Le vol automatique et les indices ne coûtent aucun point.</li>` : ""}</ol>
 <p>Au clavier, utilise Tab et Entrée.${vol ? " Les flèches permettent de régler l’angle." : ""} Le carnet rassemble tes découvertes.</p>
 <button class="primary" data-do="${screen === "home" && S.phase !== "end" ? "play" : "close"}">${screen === "home" && S.phase !== "end" ? (started ? "Reprendre" : "Jouer") : "Compris"}</button>`);
}
function note(i, opened = false) {
  const m = MISSIONS[i];
  return `<details class="entry"${opened ? " open" : ""}><summary>${icon("Bookmark", 19)}<span>${m.short}</span>${icon("ChevronDown", 19)}</summary>
 ${m.rule ? `<p>${m.rule}</p>` : ""}${m.flip ? `<p><b>${m.flip}</b> ${m.nuance}</p>` : ""}${m.ref ? `<p><b>${[esc(OGO.referentiel), m.ref].filter(Boolean).join(" · ")}</b></p>` : ""}</details>`;
}
function book(id) {
  const count = completed();
  modal("Carnet de voyage", `<div class="booknav"><span>${count} / ${N} lettres</span>${OGO.vol === false ? "" : `<span>${art("grue")}${S.gold.length} / ${N}</span>`}<button class="hint" data-do="guide">${icon("HelpCircle", 18)}Règles du jeu</button></div>
 ${count ? arr(count).map((i) => note(i, id === i)).join("") : '<p class="empty">Chaque lettre livrée ajoute ici une règle et un exemple où la situation change.</p>'}
 <details class="entry"><summary>${icon("Info", 19)}<span>Crédits</span>${icon("ChevronDown", 19)}</summary>
 <p>Direction artistique en origami. ${OGO.mascotte === "perso" ? "Décor généré par IA, mascotte fournie par l’auteur du jeu." : "Illustrations générées par IA."} Typographies Fraunces, DM Sans, Caveat et pictogrammes Lucide. <button data-do="credits" class="link">Licences</button></p></details>`, true);
  const opened = dlg.querySelector(".entry[open]"); if (opened) opened.scrollIntoView({ block: "nearest" });
}
function closeModal() { if (dlg.open) dlg.close(); }
function quit() {
  closing = true; Suivi.finish(S); hud.innerHTML = ""; stage.innerHTML = '<section class="paper ending"><h2>Tournée terminée</h2><p>Tu peux fermer cette activité et revenir à ta plateforme de formation.</p></section>';
}
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("button[data-do]");
  if (!el || busy || closing) return;
  const key = el.dataset.do; audio();
  if (!["pick", "check", "sound", "throw"].includes(key)) chime("tap");
  switch (key) {
    case "play": closeModal(); play(); break;
    case "replay": replay(); break;
    case "home": save(); render("home"); break;
    case "guide": guide(); break;
    case "full": (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => say("Plein écran indisponible")); break;
    case "sound": quiet = !quiet; if (!quiet) { audio(); chime("on"); } drawHUD(); $('[data-do="sound"]').focus({ preventScroll: true }); break;
    case "hint": modal("Un indice de " + nori, `<div class="clue">${art("renard")}<p>${mi().hint}</p></div><button class="primary" data-do="close">Revenir à la lettre</button>`); break;
    case "close": closeModal(); break;
    case "pick": pick(el); break;
    case "check": check(); break;
    case "throw": inFlight?.launch(false); break;
    case "auto": inFlight?.launch(true); break;
    case "next": next(); break;
    case "book": book(); break;
    case "review": book(+el.dataset.id); break;
    case "credits": modal("Licences", `<pre id="lic"></pre>`); $("#lic").textContent = OG_LICENCES; break;
    case "quit": quit(); break;
  }
});
document.addEventListener("fullscreenchange", () => { if (!closing) drawHUD(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !dlg.open && screen !== "home" && !busy && !document.fullscreenElement && !closing) { save(); render("home"); return; }
  if (screen !== "flight" || dlg.open || busy || closing) return;
  if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); inFlight?.adjust(["ArrowRight", "ArrowUp"].includes(e.key) ? 1 : -1); }
  else if ([" ", "Enter"].includes(e.key) && !e.target.closest("button")) { e.preventDefault(); audio(); inFlight?.launch(false); }
});
dlg.addEventListener("click", (event) => {
  if (event.target === dlg) {
    const b = dlg.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) closeModal();
  }
});
document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
window.addEventListener("pagehide", (e) => { if (closing) return; if (e.persisted) { save(); return; } Suivi.finish(S); });
window.addEventListener("pageshow", (e) => { if (e.persisted && window.PLI_SCO) location.reload(); });

/* Pliage de deux paires de rabats ; le pli central devient le fuselage du petit avion. */
function foldLetter(done) {
  if (reduced()) { done(); return; }
  const letter = $(".letter"), bounds = letter.getBoundingClientRect();
  const cv = document.createElement("canvas"), g = cv.getContext("2d");
  if (!g) { done(); return; }
  cv.id = "folding"; cv.setAttribute("aria-hidden", "true"); $("#fx").append(cv);
  const W = innerWidth, H = innerHeight, scale = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const sx = bounds.left + bounds.width / 2, sy = bounds.top + bounds.height / 2;
  const t0 = performance.now();
  function poly(color, ...points) {
    g.beginPath(); points.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    g.fillStyle = color; g.fill(); g.strokeStyle = "rgba(121,60,14,.32)"; g.lineWidth = .9; g.stroke();
  }
  const tween = (t, l, r) => { const a = Math.min(1, Math.max(0, (t - l) / (r - l))); return a * a * (3 - 2 * a); };
  function corner(P, Q, V, t, side) {
    const dx = Q[0] - P[0], dy = Q[1] - P[1], a = ((V[0] - P[0]) * dx + (V[1] - P[1]) * dy) / (dx * dx + dy * dy);
    const x = P[0] + a * dx, y = P[1] + a * dy, c = Math.cos(Math.PI * t), lift = Math.sin(Math.PI * t);
    return [x + c * (V[0] - x) + 11 * lift, y + c * (V[1] - y) - 17 * lift * side];
  }
  function frame(now) {
    const t = Math.max(0, Math.min(1, (now - t0) / 1040));
    const a = tween(t, 0, .24), b = tween(t, .20, .49), c = tween(t, .44, .74), z = tween(t, .71, .99);
    letter.style.opacity = String(1 - a);
    g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, W, H);
    g.fillStyle = `rgba(11,38,34,${.35 * a * (1 - z)})`; g.fillRect(0, 0, W, H);
    g.save();
    g.globalAlpha = Math.min(1, a * 3);
    const unit = Math.min(W * .75, 420) / 272;
    g.translate(sx + (W * .5 - sx) * a + z * z * W * .83, sy + (H * .5 - sy) * a - z * H * .25);
    g.rotate(-.015 - .23 * c - .09 * z);
    g.scale((bounds.width / 272 * (1 - a) + unit * a) * (1 - .5 * z), (bounds.height / 162 * (1 - a) + unit * a) * (1 - .33 * c - .45 * z));
    for (const side of [1, -1]) {
      g.save(); g.scale(1, side);
      const tip = [136, 0], elbow = [55, 81], back = [-136, 81], hinge = [136 - 81 * (1 + Math.SQRT2), 81], tail = [-136 + c * 57, 0];
      const first = corner(elbow, tip, [136, 81], b, side), second = corner(hinge, tip, elbow, c, side);
      g.shadowColor = "#49231860"; g.shadowBlur = 14; g.shadowOffsetY = 6 * side;
      poly(side === 1 ? "#f6ddaf" : "#fff6df", tail, back, hinge, tip);
      g.shadowBlur = 3; g.shadowOffsetY = 1 * side;
      if (c === 0) poly("#f8ebcc", hinge, elbow, tip);
      if (c === 0) poly(b > .5 ? "#df5233" : "#fff1cf", elbow, first, tip);
      if (c > 0) poly(c > .5 ? "#cb3a1c" : "#f6dfb1", hinge, second, tip);
      if (c > 0) { g.shadowBlur = 0; poly(side === 1 ? "#f5d296" : "#fff7dd", tail, back, tip); poly("#d44522", back, [-136, 81 - 10 * c], tip); }
      g.restore();
    }
    g.restore();
    if (t < 1) requestAnimationFrame(frame); else { cv.remove(); done(); }
  }
  requestAnimationFrame(frame);
}

/* Démarrage. Dans l'aperçu de l'Atelier, OG_OPTIONS.depart ouvre directement un écran. */
(function demarrer() {
  const d = OPT.depart;
  if (d && N) {
    const i = Math.max(0, Math.min(N - 1, d.index || 0));
    if (d.ecran === "fin") {
      S = fresh(); S.i = N - 1; S.phase = "end"; S.scores = K.map((k, j) => j % 3 === 2 ? (k - 1) * 10 : k * 10); started = true; render("end"); return;
    }
    S = fresh(); S.i = i; started = true;
    for (let j = 0; j < i; j++) S.scores[j] = K[j] * 10;
    if (d.ecran === "resultat") { S.scores[i] = K[i] * 10; S.phase = "receipt"; render("receipt"); return; }
    if (d.ecran === "vol") { S.scores[i] = K[i] * 10; S.phase = "flight"; render("flight"); return; }
    S.phase = "desk"; render("desk"); return;
  }
  render("home");
})();
