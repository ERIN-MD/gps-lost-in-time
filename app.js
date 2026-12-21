// DRAFT COPY - rewrite in your own words before submitting
// "One Microsecond Late" — predict first, touch immediately, aha, sandbox.
// Math: c = 299.792458 m/µs. Error = c × clock error. Relativity net
// +38 µs/day (gravity +45, speed −7, simplified) ≈ 11.4 km/day ranging error.
// Helpers formatError/driverVerdict drafted by Z.ai glm-4.7-flash (free),
// adapted; paper-map drawing concept from same model, rewritten here.
(() => {
  "use strict";
  const C = 299.792458;               // metres light travels in 1 µs
  const MAP_M = 6000;                 // map width in metres
  const REL_US_PER_DAY = 38;          // net relativistic satellite-clock gain
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  const state = {
    driftUs: 0, satCount: 3,
    you: { x: 0.62, y: 0.58 },
    einsteinOff: false, days: 1,
    scenario: 0, passed: new Set(), predicted: false
  };
  const SCENARIO_DRIFT = [0.1, 3, -12];

  // --- helpers (free-model draft, adapted) ---
  const formatError = m => m < 1 ? "under a metre"
    : m < 1000 ? Math.round(m).toLocaleString() + " m"
    : (m / 1000).toFixed(1) + " km";
  const driverVerdict = m =>
    m <= 15 ? "Driver: “I'm outside your door.” He is."
    : m <= 80 ? "Driver: “I'm on your street…” Close. Annoyingly close."
    : m <= 400 ? "Driver: “I'm outside!” He's on the wrong street, holding your food."
    : m <= 2000 ? "Driver is circling the wrong neighbourhood. Your food is getting cold."
    : "Driver is in another part of town. That dot lied to both of you.";

  // --- the model ---
  // <3 sats: no fix. 3 sats: clock error lands in position. 4+: phone solves
  // its own clock bias, small residual. Einstein off adds 38µs/day ranging error.
  function errorMeters() {
    if (state.satCount < 3) return null;
    let err = state.satCount >= 4 ? 48 / state.satCount
                                  : Math.abs(state.driftUs) * C;
    if (state.einsteinOff) err += state.days * REL_US_PER_DAY * C;
    return err;
  }
  const signedDriftUs = () => state.driftUs +
    (state.einsteinOff ? state.days * REL_US_PER_DAY : 0);

  // guess dot target (NE for positive drift), clamped to map for drawing
  function guessTarget() {
    const err = errorMeters();
    if (err === null) return null;
    const dir = signedDriftUs() < 0 ? -1 : 1;
    const d = err / MAP_M;
    return { x: state.you.x + dir * d * Math.SQRT1_2,
             y: state.you.y - dir * d * Math.SQRT1_2, offMap: err > 2600 };
  }

  // --- DOM ---
  const els = {};
  ["plan","live","error-m","drift-readout","sat-count","fix-quality",
   "big-reveal","big-number","predict-result","to-clock-btn","skip-sandbox",
   "clock","fourth","einstein","challenge","sandbox",
   "drift","drift-out","drift-meters","driver-line",
   "sat3-btn","sat4-btn","sat-result",
   "einstein-toggle","days","days-out","einstein-big","einstein-result",
   "check-btn","challenge-result","score",
   "sb-drift","sb-drift-out","sb-sats","sb-sats-out","sb-x","sb-x-out",
   "sb-y","sb-y-out","reset-btn","sb-readout"].forEach(id => els[id] = document.getElementById(id));

  const reduced = () => !!(window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const say = t => { if (els.live) els.live.textContent = t; };
  const reveal = id => { const el = els[id]; if (el && el.hidden) el.hidden = false; };
  const revealAll = () => ["clock","fourth","einstein","challenge","sandbox"].forEach(reveal);
  const scrollToEl = el => { if (el && el.scrollIntoView)
    el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" }); };

  // --- canvas map (paper identity) ---
  const canvas = els.plan;
  let ctx = null;
  try { ctx = canvas && canvas.getContext && canvas.getContext("2d"); } catch (e) { ctx = null; }
  const SATS = [{x:.08,y:.10,id:"S1"},{x:.92,y:.14,id:"S2"},{x:.50,y:.94,id:"S3"},
                {x:.94,y:.88,id:"S4"},{x:.06,y:.86,id:"S5"},{x:.50,y:.06,id:"S6"}];
  let dotAnim = null; // animated dot position {x,y}

  function drawPaperStreets(w, h) {
    ctx.fillStyle = "#f7efdb"; ctx.fillRect(0, 0, w, h);
    // park + harbor blobs
    ctx.fillStyle = "#b9c48f"; blob(w*.28, h*.72, w*.20, h*.16);
    ctx.fillStyle = "#7fa8bf"; blob(w*.88, h*.88, w*.17, h*.20);
    // river band
    ctx.strokeStyle = "#5a9fbf"; ctx.lineWidth = h*.045; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-20, h*.55);
    ctx.bezierCurveTo(w*.3, h*.46, w*.55, h*.66, w+20, h*.56); ctx.stroke();
    // street grid: pale roads with ink edges
    const step = w / 9;
    ctx.strokeStyle = "#d8c9a8"; ctx.lineWidth = 13;
    for (let x = step; x < w; x += step) line(x, 0, x, h);
    for (let y = step*.75; y < h; y += step*.75) line(0, y, w, y);
    ctx.strokeStyle = "#fff8e7"; ctx.lineWidth = 10;
    for (let x = step; x < w; x += step) line(x, 0, x, h);
    for (let y = step*.75; y < h; y += step*.75) line(0, y, w, y);
    // contour rings, top-left hills
    ctx.strokeStyle = "#a09070"; ctx.lineWidth = 1.2; ctx.setLineDash([5,4]);
    for (let i = 1; i <= 4; i++) { ctx.beginPath();
      ctx.ellipse(w*.09, h*.13, i*w*.035, i*h*.03, 0, 0, Math.PI*2); ctx.stroke(); }
    ctx.setLineDash([]);
    // tiny houses (fixed spots)
    const houses = [[.18,.30],[.36,.22],[.70,.30],[.80,.48],[.24,.84],[.44,.80],[.66,.72],[.14,.62]];
    houses.forEach(([hx,hy],i) => {
      const x = hx*w, y = hy*h, s = w*.016;
      ctx.fillStyle = i % 2 ? "#e8c065" : "#d99a6c"; ctx.fillRect(x, y, s*1.4, s);
      ctx.fillStyle = "#a34a2e"; ctx.beginPath();
      ctx.moveTo(x-s*.15, y); ctx.lineTo(x+s*.7, y-s*.8); ctx.lineTo(x+s*1.55, y); ctx.fill();
    });
    ctx.fillStyle = "#503010"; ctx.font = "600 15px ui-monospace, monospace";
    ctx.fillText("NORTH HILLS", w*.05, h*.34);
    ctx.fillText("THE RIVER", w*.46, h*.60);
    ctx.fillText("HARBOR", w*.80, h*.80);
    ctx.fillText("your street →", state.you.x*w - 118, state.you.y*h + 34);
  }
  const blob = (x,y,rx,ry) => { ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fill(); };
  const line = (x1,y1,x2,y2) => { ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); };

  function draw() {
    if (!ctx || !canvas) return;
    const w = canvas.width, h = canvas.height;
    drawPaperStreets(w, h);
    const err = errorMeters(), target = guessTarget();
    // distance circles from visible satellites
    const circleErrM = (state.satCount >= 4 && !state.einsteinOff)
      ? 12 : signedDriftUs() * C;
    SATS.slice(0, Math.min(state.satCount, 6)).forEach((s, i) => {
      const dM = Math.hypot(state.you.x - s.x, (state.you.y - s.y) * h / w) * MAP_M;
      const r = Math.max(8, (dM + circleErrM) / MAP_M * w);
      ctx.strokeStyle = i < 3 ? "rgba(26,74,74,.55)" : "rgba(214,69,36,.6)";
      ctx.lineWidth = 2; ctx.setLineDash([7,6]);
      ctx.beginPath(); ctx.arc(s.x*w, s.y*h, r, 0, Math.PI*2); ctx.stroke();
      ctx.setLineDash([]);
      // satellite diamond
      ctx.save(); ctx.translate(s.x*w, s.y*h); ctx.rotate(Math.PI/4);
      ctx.fillStyle = "#1a2a3a"; ctx.fillRect(-7,-7,14,14); ctx.restore();
      ctx.fillStyle = "#1a2a3a"; ctx.font = "700 15px ui-monospace, monospace";
      ctx.fillText(s.id, s.x*w + 12, s.y*h + 5);
    });
    // really you (teal pin)
    pin(state.you.x*w, state.you.y*h, "#1a4a4a", "YOU");
    // your dot (accent), animated toward target
    if (target) {
      if (!dotAnim || reduced()) dotAnim = { x: target.x, y: target.y };
      const cx = clamp(dotAnim.x, .02, .98) * w, cy = clamp(dotAnim.y, .03, .97) * h;
      ctx.strokeStyle = "rgba(214,69,36,.7)"; ctx.lineWidth = 2.5; ctx.setLineDash([6,5]);
      line(state.you.x*w, state.you.y*h, cx, cy); ctx.setLineDash([]);
      pin(cx, cy, "#d64524", target.offMap ? "YOUR DOT → off the map!" : "YOUR DOT");
      if (err !== null && err > 40) {
        ctx.fillStyle = "#d64524"; ctx.font = "700 17px ui-monospace, monospace";
        ctx.fillText(formatError(err) + " off", (state.you.x*w + cx)/2 - 30,
                     (state.you.y*h + cy)/2 - 10);
      }
    } else {
      ctx.fillStyle = "#1a2a3a"; ctx.font = "700 22px Georgia, serif";
      ctx.fillText("no fix — not enough satellites", w*.3, h*.5);
    }
  }
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
  function pin(x, y, color, label) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#fff8e7"; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = color; ctx.font = "700 15px ui-monospace, monospace";
    ctx.fillText(label, x + 26, y + 5);
  }
  let rafPending = false;
  function animateDot() {
    const target = guessTarget();
    if (!target || reduced() || typeof requestAnimationFrame !== "function") { draw(); return; }
    if (!dotAnim) dotAnim = { x: state.you.x, y: state.you.y };
    if (rafPending) return; rafPending = true;
    const stepFn = () => {
      rafPending = false;
      const t = guessTarget(); if (!t) { draw(); return; }
      dotAnim.x += (t.x - dotAnim.x) * .16;
      dotAnim.y += (t.y - dotAnim.y) * .16;
      draw();
      if (Math.hypot(t.x - dotAnim.x, t.y - dotAnim.y) > .0015) {
        rafPending = true; requestAnimationFrame(stepFn);
      } else { dotAnim = { x: t.x, y: t.y }; draw(); }
    };
    requestAnimationFrame(stepFn);
  }

  // --- sync UI from state ---
  function sync(source) {
    const err = errorMeters();
    els["error-m"].textContent = err === null ? "no fix" : formatError(err);
    els["drift-readout"].textContent = state.driftUs.toFixed(1) + " µs";
    els["sat-count"].textContent = String(state.satCount);
    els["fix-quality"].textContent = err === null ? "none"
      : err <= 50 ? "excellent" : err <= 300 ? "shaky" : err <= 1500 ? "poor" : "lost";
    if (source !== "drift") els.drift.value = clamp(state.driftUs, -10, 10);
    els["drift-out"].textContent = state.driftUs.toFixed(1);
    els["drift-meters"].textContent =
      Math.round(Math.abs(state.driftUs) * C).toLocaleString();
    els["driver-line"].textContent = err === null
      ? "Driver: “Your pin vanished?!”" : driverVerdict(err);
    els["sat3-btn"].setAttribute("aria-pressed", String(state.satCount === 3));
    els["sat4-btn"].setAttribute("aria-pressed", String(state.satCount >= 4));
    if (source !== "sb-drift") els["sb-drift"].value = clamp(state.driftUs, -50, 50);
    els["sb-drift-out"].textContent = String(state.driftUs);
    if (source !== "sb-sats") els["sb-sats"].value = state.satCount;
    els["sb-sats-out"].textContent = String(state.satCount);
    if (source !== "sb-x") els["sb-x"].value = Math.round(state.you.x * 100);
    if (source !== "sb-y") els["sb-y"].value = Math.round(state.you.y * 100);
    els["sb-x-out"].textContent = String(Math.round(state.you.x * 100));
    els["sb-y-out"].textContent = String(Math.round(state.you.y * 100));
    els["sb-readout"].textContent = err === null
      ? state.satCount + " satellite(s): the phone can't even guess. Add more."
      : "Clock off by " + state.driftUs + " µs, " + state.satCount +
        " satellites → dot is " + formatError(err) + " from you. " + driverVerdict(err);
    // Einstein readout
    const relM = state.days * REL_US_PER_DAY * C;
    els["days-out"].textContent = String(state.days);
    els["einstein-big"].textContent = state.einsteinOff ? formatError(relM) + " / " +
      state.days + (state.days === 1 ? " day" : " days") : "0 m";
    animateDot();
  }

  // --- 0. prediction (before any explanation) ---
  $$(".predict-btn").forEach(btn => btn.addEventListener("click", () => {
    $$(".predict-btn").forEach(b => b.classList.remove("selected", "right"));
    btn.classList.add("selected");
    const right = btn.dataset.predict === "neighbourhood";
    if (right) btn.classList.add("right");
    state.predicted = true;
    state.driftUs = 1; state.satCount = 3; dotAnim = { x: state.you.x, y: state.you.y };
    els["big-reveal"].hidden = false;
    els["big-number"].textContent = String(Math.round(C)); // 300
    els["predict-result"].textContent = right
      ? "You called it. One microsecond ≈ 300 metres — several streets away."
      : btn.dataset.predict === "street"
        ? "Nope — and that's the shock. One microsecond ≈ 300 metres. Several streets."
        : "Not quite another city… but 300 metres from a millionth of a second is wild enough.";
    els["predict-result"].className = "result " + (right ? "success" : "error");
    reveal("clock");
    sync(); say("Your dot teleported about 300 metres. Now break the clock yourself.");
  }));
  els["to-clock-btn"].addEventListener("click", () => { reveal("clock"); scrollToEl(els.clock); });
  els["skip-sandbox"].addEventListener("click", () => { revealAll(); scrollToEl(els.sandbox); });

  // --- 1. break the clock ---
  els.drift.addEventListener("input", e => {
    state.driftUs = parseFloat(e.target.value);
    if (Math.abs(state.driftUs) >= 1) reveal("fourth");
    sync("drift");
  });
  $$(".drift-chip").forEach(chip => chip.addEventListener("click", () => {
    $$(".drift-chip").forEach(c => c.classList.remove("selected"));
    chip.classList.add("selected");
    state.driftUs = parseFloat(chip.dataset.drift);
    if (Math.abs(state.driftUs) >= 1) reveal("fourth");
    sync();
  }));

  // --- 2. fourth satellite ---
  const setSats = n => {
    state.satCount = n;
    const err = errorMeters();
    els["sat-result"].textContent = n >= 4
      ? "Snap. Four satellites, four unknowns (x, y, z + your clock error) — dot back within ~" +
        formatError(err) + ", broken clock and all."
      : "Back to three: your clock error has nowhere to go, so it lands in your position.";
    els["sat-result"].className = "result " + (n >= 4 ? "success" : "error");
    if (n >= 4) reveal("einstein");
    sync(); say(els["sat-result"].textContent);
  };
  els["sat3-btn"].addEventListener("click", () => setSats(3));
  els["sat4-btn"].addEventListener("click", () => setSats(4));

  // --- 3. Einstein aha ---
  els["einstein-toggle"].addEventListener("click", () => {
    state.einsteinOff = !state.einsteinOff;
    els["einstein-toggle"].setAttribute("aria-pressed", String(state.einsteinOff));
    els["einstein-toggle"].textContent = state.einsteinOff
      ? "Turn Einstein back ON" : "Turn Einstein OFF";
    els["einstein-result"].textContent = state.einsteinOff
      ? "Correction off: satellite clocks gain ~38 µs/day. That's ~11 km of error per day — your dot just left the map."
      : "Correction on. Relativity handled before launch; your dot behaves.";
    els["einstein-result"].className = "result " + (state.einsteinOff ? "error" : "success");
    reveal("challenge");
    sync(); say(els["einstein-result"].textContent);
  });
  els.days.addEventListener("input", e => {
    state.days = parseFloat(e.target.value);
    if (state.einsteinOff) {
      els["einstein-result"].textContent = state.days + " day(s) × 38 µs × light-speed ≈ " +
        formatError(state.days * REL_US_PER_DAY * C) + " of error. Still want to meet that driver?";
    }
    reveal("challenge");
    sync("days");
  });

  // --- 4. challenge ---
  $$(".scenario-btn").forEach(btn => btn.addEventListener("click", () => {
    $$(".scenario-btn").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    state.scenario = parseInt(btn.dataset.scenario, 10);
    state.driftUs = SCENARIO_DRIFT[state.scenario - 1];
    state.satCount = 3; state.einsteinOff = false;
    els["einstein-toggle"].setAttribute("aria-pressed", "false");
    els["einstein-toggle"].textContent = "Turn Einstein OFF";
    els["challenge-result"].textContent = "Bad day loaded: clock off by " +
      state.driftUs + " µs, 3 satellites. Land within 50 m, then check.";
    els["challenge-result"].className = "result";
    sync(); say(els["challenge-result"].textContent);
  }));
  els["check-btn"].addEventListener("click", () => {
    const err = errorMeters();
    const ok = err !== null && err <= 50;
    els["challenge-result"].textContent = ok
      ? "Landed it — dot is " + formatError(err) + " from you. Driver found the door."
      : "Dot is " + (err === null ? "missing (no fix)" : formatError(err) + " off") +
        ". Hint: zero the clock… or add that fourth satellite.";
    els["challenge-result"].className = "result " + (ok ? "success" : "error");
    if (ok && state.scenario) {
      state.passed.add(state.scenario);
      els.score.textContent = "bad days survived: " + state.passed.size + " / 3" +
        (state.passed.size === 3 ? " — GPS whisperer." : "");
    }
    reveal("sandbox");
    sync(); say(els["challenge-result"].textContent);
  });

  // --- 5. sandbox ---
  els["sb-drift"].addEventListener("input", e => {
    state.driftUs = parseFloat(e.target.value); sync("sb-drift"); });
  els["sb-sats"].addEventListener("input", e => {
    state.satCount = parseInt(e.target.value, 10); sync("sb-sats"); });
  els["sb-x"].addEventListener("input", e => {
    state.you.x = parseFloat(e.target.value) / 100; sync("sb-x"); });
  els["sb-y"].addEventListener("input", e => {
    state.you.y = parseFloat(e.target.value) / 100; sync("sb-y"); });
  els["reset-btn"].addEventListener("click", () => {
    state.driftUs = 0; state.satCount = 3; state.you = { x: .62, y: .58 };
    state.einsteinOff = false; state.days = 1; els.days.value = 1;
    els["einstein-toggle"].setAttribute("aria-pressed", "false");
    els["einstein-toggle"].textContent = "Turn Einstein OFF";
    dotAnim = null; sync(); say("World reset. Perfect clock, three satellites.");
  });

  // --- drag yourself on the map (touch + mouse); sliders cover keyboard ---
  let dragging = false;
  const moveYou = e => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    state.you.x = clamp((e.clientX - r.left) / r.width, .02, .98);
    state.you.y = clamp((e.clientY - r.top) / r.height, .02, .98);
    sync();
  };
  if (canvas && canvas.addEventListener) {
    canvas.addEventListener("pointerdown", e => {
      dragging = true;
      if (canvas.setPointerCapture) try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      moveYou(e); if (e.preventDefault) e.preventDefault();
    });
    canvas.addEventListener("pointermove", e => { if (dragging) moveYou(e); });
    ["pointerup","pointercancel"].forEach(t =>
      canvas.addEventListener(t, () => { dragging = false; }));
  }

  sync();
  say("Guess first: your clock is off by one microsecond. Where does the map put you?");
  // exposed for tests / tinkering
  window.__gps = { C, REL_US_PER_DAY, state, errorMeters, formatError, driverVerdict };
})();
