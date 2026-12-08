"use strict";
const byId = id => document.getElementById(id);

/* Button groups that switch one panel (privacy tabs, office/portal). */
function selectors(name, change) {
  const buttons = [...document.querySelectorAll('[data-switch="' + name + '"] button')];
  function select(index) {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
    change(index);
  }
  buttons.forEach((b, i) => b.addEventListener("click", () => select(i)));
  select(0);
}

/* Hero film: silent loop. Plays only while on screen; stops on request; with reduced motion it stays on the poster until asked. */
const film = byId("heroFilm"), filmToggle = byId("filmToggle");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let filmStopped = reducedMotion, filmVisible = true;
var boxOpen = false;
function syncFilm() {
  filmToggle.setAttribute("aria-pressed", String(filmStopped));
  filmToggle.textContent = filmStopped ? "הפעלה" : "עצירה";
  if (filmStopped || !filmVisible || boxOpen) film.pause(); else film.play().catch(() => {});
}
filmToggle.addEventListener("click", () => { filmStopped = !filmStopped; syncFilm(); });
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([e]) => { filmVisible = e.isIntersecting; syncFilm(); }, {threshold: 0.2}).observe(film);
}
syncFilm();
/* The background film is always muted. The play button opens the full film, large and with sound. */
const filmBox = byId("filmBox"), filmFull = byId("filmFull");
byId("filmPlay").addEventListener("click", () => {
  if (!filmBox.showModal) { film.muted = false; film.controls = true; return; }
  boxOpen = true; film.pause();
  filmBox.showModal();
  filmFull.currentTime = 0; filmFull.muted = false;
  filmFull.play().catch(() => {});
});
byId("filmClose").addEventListener("click", () => filmBox.close());
filmBox.addEventListener("click", e => { if (e.target === filmBox) filmBox.close(); });
filmBox.addEventListener("close", () => { filmFull.pause(); boxOpen = false; syncFilm(); });
/* The header is transparent while it sits over the film. */
const heroEl = film.closest(".hero");
function syncHeader() { document.documentElement.classList.toggle("overFilm", window.scrollY < heroEl.offsetHeight - 90); }
window.addEventListener("scroll", syncHeader, {passive: true});
window.addEventListener("resize", syncHeader);
syncHeader();

/* How it works: four steps in one flow. Wide screens play them in turn; narrow screens start each as it scrolls in. */
const flow = byId("flow");
const fsteps = [...flow.children];
const flowWide = window.matchMedia("(min-width:980px)");
const stillMotion = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
const stepTime = [4400, 4200, 4200, 4800];
const wave = byId("wave");
for (let i = 0; i < 26; i++) {
  const bar = document.createElement("i");
  bar.style.setProperty("--h", (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))).toFixed(2));
  bar.style.animationDelay = (-(i * 137 % 1000) / 1000).toFixed(2) + "s";
  bar.style.animationDuration = (0.7 + (i * 53 % 60) / 100).toFixed(2) + "s";
  wave.append(bar);
}

/* Step 4: approving for the case never shares anything. */
let approved = false;
function setApproved(value) {
  approved = value;
  const status = byId("approval");
  status.textContent = approved ? "אושר ופורסם לתיק · לא נשלח ללקוח" : "ממתינה לאישור";
  status.classList.toggle("done", approved);
  byId("approve").textContent = approved ? "חזרה לטיוטה" : "אשר ופרסם לתיק";
}
byId("approve").addEventListener("click", event => { event.stopPropagation(); clearTimeout(autoApprove); setApproved(!approved); });

let flowAt = -1, flowTimer = 0, autoApprove = 0, recTick = 0, flowSeen = false;
function startStep(index) {
  const step = fsteps[index];
  step.style.setProperty("--dur", stepTime[index] + "ms");
  step.classList.remove("on"); void step.offsetWidth; step.classList.add("on");
  if (index === 0) step.querySelector(".mount").classList.add("play");
  if (index === 1) {
    let seconds = 0; clearInterval(recTick);
    byId("recTime").textContent = "00:00";
    recTick = setInterval(() => { seconds++; byId("recTime").textContent = "00:" + String(seconds).padStart(2, "0"); if (seconds > 58) clearInterval(recTick); }, 1000);
  }
  if (index === 3 && !approved) {
    const button = byId("approve");
    clearTimeout(autoApprove);
    autoApprove = setTimeout(() => { button.classList.add("press"); setTimeout(() => { button.classList.remove("press"); setApproved(true); }, 260); }, 1700);
  }
}
function showStep(index) {
  clearTimeout(flowTimer);
  if (index === 0) { clearTimeout(autoApprove); setApproved(false); fsteps[0].querySelector(".mount").classList.remove("play"); }
  flowAt = index;
  flow.style.setProperty("--at", index);
  fsteps.forEach((step, i) => { step.classList.toggle("done", i < index); if (i !== index) step.classList.remove("on"); });
  if (index !== 1) clearInterval(recTick);
  startStep(index);
  if (flowSeen && flowWide.matches) flowTimer = setTimeout(() => showStep((index + 1) % fsteps.length), stepTime[index] + (index === 3 ? 1400 : 0));
}
fsteps.forEach((step, i) => step.addEventListener("click", () => { if (flowWide.matches && !stillMotion) showStep(i); }));
if (stillMotion || !("IntersectionObserver" in window)) {
  fsteps.forEach(step => step.classList.add("done"));
  flow.classList.add("static");
} else {
  new IntersectionObserver(entries => entries.forEach(e => {
    flowSeen = e.isIntersecting;
    if (!flowWide.matches) return;
    if (flowSeen) showStep(flowAt < 0 ? 0 : flowAt); else clearTimeout(flowTimer);
  }), {threshold: 0.3}).observe(flow);
  const each = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting || flowWide.matches) return;
    each.unobserve(e.target); startStep(fsteps.indexOf(e.target));
  }), {threshold: 0.5});
  fsteps.forEach(step => each.observe(step));
}

/* Device: each spec row plays its own 3D illustration. */
const d3 = byId("d3"), specButtons = [...document.querySelectorAll("button.spec")];
let memFrame = 0;
function setMode(mode) {
  d3.dataset.mode = "idle"; void d3.offsetWidth; d3.dataset.mode = mode;
  specButtons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
  cancelAnimationFrame(memFrame);
  const out = byId("memCount"), total = 59634;
  if (mode !== "storage" || stillMotion) { out.textContent = total.toLocaleString("en-US"); return; }
  const start = performance.now() + 700;
  const tick = now => {
    const k = Math.max(0, Math.min(1, (now - start) / 1500)), eased = 1 - Math.pow(1 - k, 3);
    out.textContent = Math.round(total * eased).toLocaleString("en-US");
    if (k < 1) memFrame = requestAnimationFrame(tick);
  };
  memFrame = requestAnimationFrame(tick);
}
/* The halo lights one spec at a time and loops. Hovering or focusing an item holds it; choosing one holds it longer. */
const specsEl = byId("specs"), modeTime = {attach: 5200, power: 5200, ble: 4600, storage: 5200, buy: 4600, more: 4600};
let tourTimer = 0, tourOn = false, holding = false;
function show(button, auto) {
  specsEl.classList.toggle("auto", auto);
  button.classList.add("seen");
  button.style.setProperty("--dur", modeTime[button.dataset.mode] + "ms");
  setMode(button.dataset.mode);
}
let devPinned = false;
function tour(index) {
  clearTimeout(tourTimer);
  if (devPinned) return;
  const button = specButtons[index % specButtons.length];
  show(button, true);
  tourTimer = setTimeout(() => tour(index + 1), modeTime[button.dataset.mode]);
}
function hold(button, resumeAfter) {
  clearTimeout(tourTimer);
  specButtons.forEach(b => b.classList.add("seen"));
  if (button.getAttribute("aria-pressed") !== "true" || specsEl.classList.contains("auto")) show(button, false);
  if (resumeAfter && tourOn && !stillMotion) tourTimer = setTimeout(() => tour(specButtons.indexOf(button) + 1), resumeAfter);
}
specButtons.forEach(b => {
  b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { holding = true; hold(b, 0); } });
  b.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { holding = false; hold(b, 1400); } });
  b.addEventListener("focus", () => hold(b, 0));
  b.addEventListener("blur", () => { if (!holding) hold(b, 1400); });
  b.addEventListener("click", () => hold(b, holding ? 0 : 12000));
});
const spin = byId("spin");
/* Half-width of the phone's outline through one turn (percent of the film's width), so the far half of each ring hides behind it exactly. */
const outline = [28.6, 28.8, 29.6, 30.6, 31.8, 33.1, 33.6, 34.6, 34.9, 34.6, 34.1, 33.4, 32.1, 31.1, 29.8, 28.6, 26.1, 24.6, 22.3, 19.6, 16.6, 13.6, 11.1, 7.6, 6.1, 7.6, 10.8, 14.3, 17.6, 19.6, 22.9, 26.3, 29.8, 32.4, 33.9, 33.9, 32.6, 30.8, 28.8, 27.3, 25.1, 22.6, 19.1, 17.1, 13.6, 10.1, 8.1, 7.8, 8.8, 11.6, 13.6, 16.1, 18.6, 20.6, 22.4, 23.6, 25.2, 25.9, 26.6, 27.4];
const ringBack = document.querySelector(".gBack");
function trackOutline() {
  const at = (spin.currentTime / (spin.duration || 7.5)) * outline.length, i = Math.floor(at) % outline.length, k = at - Math.floor(at);
  const half = outline[i] + (outline[(i + 1) % outline.length] - outline[i]) * k;
  ringBack.style.setProperty("--a", ((40 + 47.35 - half) / 1.8).toFixed(2) + "%");
  ringBack.style.setProperty("--b", ((40 + 47.35 + half) / 1.8).toFixed(2) + "%");
  if (!spin.paused) requestAnimationFrame(trackOutline);
}
spin.addEventListener("play", () => requestAnimationFrame(trackOutline));
if (stillMotion) { spin.removeAttribute("autoplay"); spin.pause(); }
if (stillMotion || !("IntersectionObserver" in window)) {
  specsEl.classList.add("static");
  setMode("attach");
} else {
  new IntersectionObserver(entries => entries.forEach(e => {
    tourOn = e.isIntersecting;
    clearTimeout(tourTimer);
    /* the film only runs while it is on screen */
    if (tourOn) spin.play().catch(() => {}); else spin.pause();
    if (!tourOn || holding) return;
    tour(Math.max(0, specButtons.findIndex(b => b.getAttribute("aria-pressed") === "true")));
  }), {threshold: 0.35}).observe(d3);
}

/* Device on a roomy desktop: the section holds still and each scroll step reveals the next spec; scrolling back hides it again. Elsewhere the specs keep cycling on their own. */
const devSection = byId("device"), devWide = window.matchMedia("(min-width:980px) and (min-height:800px)");
let devAt = -1;
function devScroll() {
  if (!devPinned) return;
  const span = devSection.offsetHeight - innerHeight, k = Math.min(1, Math.max(0, -devSection.getBoundingClientRect().top / span));
  const at = Math.min(specButtons.length - 1, Math.floor(k * specButtons.length));
  devSection.style.setProperty("--dk", k.toFixed(3));
  if (at === devAt) return;
  devAt = at;
  specButtons.forEach((b, i) => b.classList.toggle("seen", i <= at));
  show(specButtons[at], false);
}
function devLayout() {
  const on = devWide.matches && !stillMotion;
  if (on === devPinned) return;
  devPinned = on; devAt = -1;
  devSection.classList.toggle("pin", on);
  clearTimeout(tourTimer);
  if (on) devScroll(); else if (tourOn) tour(0);
}
devWide.addEventListener("change", devLayout);
addEventListener("resize", devLayout);
addEventListener("scroll", devScroll, { passive: true });
devLayout();

/* Office: updates vs client portal. */
selectors("office", i => {
  const img = byId("officeImg");
  img.src = "assets/" + (i ? "portal" : "office") + ".jpg";
  img.alt = i ? "מסך: מסירה ללקוח בפורטל" : "מסך: ציר הפעילות בתיק";
  byId("officeCaption").textContent = i
    ? "רואים בדיוק מה יישלח ולמי. רק אחרי האישור העדכון מגיע לפורטל."
    : "להיות בתמונה גם כשלא היית בשיחה: ציר הפעילות בתיק מראה מי אישר ומה פורסם.";
});

/* Tools: on wide screens the section pins and the vertical scroll carries the cards sideways; on narrow ones the track is swiped. */
{
  const pin = byId("hpin"), track = byId("htrack"), bar = byId("hbar"), count = byId("hcount");
  const cards = track.children.length, wideTrack = matchMedia("(min-width:980px)");
  let travel = 0, queuedTrack = false;
  const measure = () => {
    track.style.transform = "";
    if (!wideTrack.matches || stillMotion) { pin.style.height = ""; pin.classList.remove("on"); travel = 0; return; }
    pin.classList.add("on");
    travel = Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
    pin.style.height = "calc(100vh + " + travel + "px)";
    move();
  };
  const mark = k => {
    bar.style.transform = "scaleX(" + Math.max(1 / cards, k).toFixed(3) + ")";
    count.textContent = "0" + Math.min(cards, Math.round(k * (cards - 1)) + 1) + " / 0" + cards;
  };
  const move = () => {
    queuedTrack = false;
    if (!travel) return;
    const k = Math.max(0, Math.min(1, -pin.getBoundingClientRect().top / travel));
    track.style.transform = "translate3d(" + (k * travel).toFixed(1) + "px,0,0)";
    mark(k);
  };
  addEventListener("scroll", () => { if (!queuedTrack) { queuedTrack = true; requestAnimationFrame(move); } }, {passive: true});
  track.addEventListener("scroll", () => { const room = track.scrollWidth - track.clientWidth; if (room > 0) mark(Math.abs(track.scrollLeft) / room); }, {passive: true});
  addEventListener("resize", measure);
  addEventListener("load", measure);
  measure();
}

/* Pricing, comparison table and device spec from data.js. */
const [head, ...rows] = priceRows;
for (let i = 1; i < head.length; i++) {
  const [name, english] = head[i].split(" · "), [amount, unit] = rows[0][i].split(" ₪ ");
  const perks = rows.slice(2).filter(r => r[i] !== "—").map(r => "<li><small>" + r[0] + "</small>" + r[i] + "</li>").join("");
  const card = document.createElement("article");
  card.className = "plan p" + i;
  card.innerHTML = '<small class="tier" dir="ltr">' + english + "</small><h3>" + name + "</h3>" +
    '<div class="cost"><b><span>₪</span>' + amount + "</b><span>לחודש · " + unit + "<i>לפני מע״מ</i></span></div>" +
    '<a class="pbtn" href="#demo">בקשת הדגמה</a><p class="fit">' + rows[1][i] + "</p><ul>" + perks + "</ul>";
  byId("plans").append(card);
}

/* FAQ (examples, to be rewritten before launch). */
const faqs = [
  ["איך SUIT Dot מתחבר לטלפון?", "הכרטיס נצמד במגנט לגב הטלפון ומתחבר לאפליקציה ב־Bluetooth."],
  ["מה מקבלים אחרי השיחה?", "טיוטת מזכר עם ההסברים שניתנו, הנחיות הלקוח והפעולות להמשך. עורך הדין בודק ומתקן אותה לפני אישורה לתיק."],
  ["האם אישור לתיק שולח את המזכר ללקוח?", "לא. השיתוף הוא החלטה נפרדת: בוחרים מה לשלוח, למי ובאיזה ערוץ."],
  ["האם המכשיר כלול במנוי?", "המכשיר מתומחר בנפרד בתשלום חד־פעמי. המחיר והמפרט המוצגים כאן הם טיוטה."]
];
byId("questions").innerHTML = faqs.map(([q, a]) => "<details><summary>" + q + "</summary><p>" + a + "</p></details>").join("");

/* Time gain: the monthly figure counts up once, when the card arrives. */
if (!stillMotion && "IntersectionObserver" in window) {
  const gainNum = byId("gainNum");
  gainNum.textContent = "0";
  const gainSeen = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    gainSeen.disconnect();
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / 1300); gainNum.textContent = Math.round(40 * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, { threshold: .6 });
  gainSeen.observe(byId("gain"));
}

/* Demo panel: the summary writes itself, is stamped, clears and starts again while it is on screen. */
const live = byId("live");
if (stillMotion || !("IntersectionObserver" in window)) live.classList.add("run");
else {
  let liveTimer = 0;
  const liveLoop = () => { live.classList.add("run"); liveTimer = setTimeout(() => { live.classList.remove("run"); liveTimer = setTimeout(liveLoop, 900); }, 8200); };
  new IntersectionObserver(([e]) => { clearTimeout(liveTimer); if (e.isIntersecting) liveLoop(); else live.classList.remove("run"); }, { threshold: .3 }).observe(live);
}

/* Demo form: local only, nothing is stored or sent. */
byId("request").addEventListener("submit", e => {
  e.preventDefault();
  e.currentTarget.reset();
  byId("formNote").textContent = "כך ייראה אישור הקבלה. בהדמיה זו הפרטים אינם נשמרים או נשלחים.";
});

/* Scroll feel: eased wheel scrolling on desktop, sections that rise in as they arrive, and headings that fill in word by word with the scroll. All of it is off with reduced motion. */
let lenis = null;
function jumpBy(dy) {
  if (lenis) lenis.scrollTo(window.scrollY + dy, {immediate: true, force: true});
  else window.scrollBy({top: dy, behavior: "instant"});
}
if (!reducedMotion && "IntersectionObserver" in window) {
  const root = document.documentElement;
  root.classList.add("motion");

  const wide = matchMedia("(min-width:820px) and (pointer:fine)");
  const setLenis = () => {
    if (wide.matches && window.Lenis && !lenis) lenis = new Lenis({autoRaf: true, lerp: 0.1, anchors: {offset: -76}});
    else if (!wide.matches && lenis) { lenis.destroy(); lenis = null; }
  };
  setLenis();
  wide.addEventListener("change", setLenis);

  const rising = new Set();
  document.querySelectorAll("section:not(.hero)").forEach(section => {
    section.querySelectorAll(".label, .intro, .plan, .deviceRow").forEach(el => rising.add(el));
    section.querySelectorAll(".wrap > *, .duo > * > *").forEach(el => {
      if (!el.matches("h2, .flow, .scroller, .plans") && !el.querySelector("h2")) rising.add(el);
    });
  });
  const rise = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach((e, i) => {
      e.target.style.transitionDelay = (i * 90) + "ms";
      e.target.classList.add("in");
      rise.unobserve(e.target);
    });
  }, {rootMargin: "0px 0px -12% 0px", threshold: 0.08});
  rising.forEach(el => { el.classList.add("rv"); rise.observe(el); });

  const heads = [...document.querySelectorAll("section:not(.hero) h2")].map(h => {
    h.setAttribute("aria-label", h.textContent.trim());
    const texts = [], walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) texts.push(walker.currentNode);
    const words = [];
    texts.forEach(node => {
      const piece = document.createDocumentFragment();
      /* Latin runs (SUIT MEMO) stay in one piece so RTL does not reverse their word order. */
      (node.textContent.match(/[A-Za-z][A-Za-z ]*[A-Za-z]|\S+|\s+/g) || []).forEach(part => {
        if (!part.trim()) { piece.append(part); return; }
        const w = document.createElement("span");
        w.className = "w"; w.setAttribute("aria-hidden", "true"); w.textContent = part;
        words.push(w); piece.append(w);
      });
      node.replaceWith(piece);
    });
    return {h, words};
  });
  let headsQueued = false;
  function fillHeads() {
    headsQueued = false;
    const vh = window.innerHeight;
    heads.forEach(({h, words}) => {
      const top = h.getBoundingClientRect().top;
      if (top > vh * 1.2 || top < -vh) return;
      const p = Math.max(0, Math.min(1, (vh * 0.94 - top) / (vh * 0.38)));
      words.forEach((w, i) => {
        const o = Math.max(0, Math.min(1, (p * (words.length + 2) - i) / 2));
        w.style.opacity = (0.14 + 0.86 * o).toFixed(3);
      });
    });
  }
  const queueHeads = () => { if (!headsQueued) { headsQueued = true; requestAnimationFrame(fillHeads); } };
  window.addEventListener("scroll", queueHeads, {passive: true});
  window.addEventListener("resize", queueHeads);
  fillHeads();
}

/* Night ground: three soft lights behind the page that drift as it scrolls. */
{
  const sky = document.createElement("div");
  sky.className = "sky"; sky.setAttribute("aria-hidden", "true");
  sky.innerHTML = "<i></i><i></i><i></i>";
  /* Stars: three depths of fine points that slide at different speeds, a few bright ones that twinkle, and a rare shooting star. */
  const rand = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(20261);
  [[150, 1, .55], [70, 1.5, .75], [26, 2, .95]].forEach(([n, size, alpha], depth) => {
    const layer = document.createElement("b");
    layer.className = "stars s" + depth;
    const dots = [];
    for (let k = 0; k < n; k++) dots.push((rand() * 100).toFixed(2) + "vw " + (rand() * 200).toFixed(2) + "vh 0 " + (rand() < .12 ? "#d8be83" : rand() < .2 ? "#9fb9ff" : "#fff"));
    layer.style.cssText = "width:" + size + "px;height:" + size + "px;opacity:" + alpha + ";box-shadow:" + dots.join(",");
    sky.append(layer);
  });
  for (let k = 0; k < 14; k++) {
    const star = document.createElement("s");
    star.style.cssText = "left:" + (rand() * 100).toFixed(1) + "%;top:" + (rand() * 100).toFixed(1) + "%;animation-delay:" + (rand() * -6).toFixed(2) + "s;animation-duration:" + (3 + rand() * 4).toFixed(2) + "s";
    sky.append(star);
  }
  sky.append(Object.assign(document.createElement("em"), {className: "shoot"}));
  document.body.prepend(sky);
  let queued = false;
  const drift = () => {
    queued = false;
    const room = document.documentElement.scrollHeight - innerHeight;
    sky.style.setProperty("--p", room > 0 ? (scrollY / room).toFixed(4) : "0");
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(drift); } }, {passive: true});
  drift();
}

/* Product screens open large on click or Enter; arrows move between them, Escape or a click outside closes. */
{
  const box = document.createElement("dialog");
  box.className = "zoom";
  box.innerHTML = '<div class="zbar"><span id="zname"></span><button type="button" class="zclose" aria-label="סגירה">\u00d7</button></div>' +
    '<button type="button" class="znav zprev" aria-label="המסך הקודם"></button><img id="zimg" alt=""><button type="button" class="znav znext" aria-label="המסך הבא"></button>' +
    '<span class="zcount" id="zcount" dir="ltr"></span>';
  document.body.append(box);
  const big = box.querySelector("#zimg"), shots = () => [...document.querySelectorAll(".frame img")];
  let at = 0;
  const paint = () => {
    const list = shots(), img = list[at];
    big.src = img.currentSrc || img.src; big.alt = img.alt;
    box.querySelector("#zname").textContent = img.alt.replace(/^מסך: /, "");
    box.querySelector("#zcount").textContent = (at + 1) + " / " + list.length;
  };
  const step = d => { const n = shots().length; at = (at + d + n) % n; paint(); };
  const open = img => {
    at = Math.max(0, shots().indexOf(img)); paint();
    box.showModal();
    if (lenis) lenis.stop();
  };
  shots().forEach(img => {
    img.tabIndex = 0; img.setAttribute("role", "button"); img.setAttribute("aria-label", img.alt + ". הגדלה");
    img.closest(".frame").classList.add("zoomable");
  });
  document.addEventListener("click", e => { const img = e.target.closest(".frame img"); if (img) open(img); });
  document.addEventListener("keydown", e => {
    if (!box.open && (e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".frame img")) { e.preventDefault(); open(e.target); }
    else if (box.open && e.key === "ArrowLeft") step(1);
    else if (box.open && e.key === "ArrowRight") step(-1);
  });
  box.querySelector(".znext").addEventListener("click", () => step(1));
  box.querySelector(".zprev").addEventListener("click", () => step(-1));
  box.querySelector(".zclose").addEventListener("click", () => box.close());
  box.addEventListener("click", e => { if (e.target === box) box.close(); });
  box.addEventListener("close", () => { if (lenis) lenis.start(); });
}

