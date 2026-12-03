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
/* The dashboard part of the film is bright; dim it more while it is on screen. */
(function watchFilm() {
  heroEl.classList.toggle("screen", film.currentTime > 17.6 && film.currentTime < 25.6);
  requestAnimationFrame(watchFilm);
})();

/* How it works: the brass line fills as the reader moves through the four stages. */
const journey = byId("journey");
const stages = [...journey.querySelectorAll(".stage")];
let lineQueued = false;
function updateLine() {
  lineQueued = false;
  const r = journey.getBoundingClientRect();
  const reading = window.innerHeight * 0.6;
  const fill = Math.max(0, Math.min(1, (reading - r.top) / r.height));
  journey.style.setProperty("--fill", (fill * 100).toFixed(1) + "%");
}
function queueLine() { if (!lineQueued) { lineQueued = true; requestAnimationFrame(updateLine); } }
window.addEventListener("scroll", queueLine, {passive: true});
window.addEventListener("resize", queueLine);
updateLine();
if ("IntersectionObserver" in window) {
  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("seen"); seen.unobserve(e.target); }
  }), {threshold: 0.45});
  stages.forEach(s => seen.observe(s));
}

/* Stage 4: approving for the case never shares anything. */
let approved = false;
byId("approve").addEventListener("click", () => {
  approved = !approved;
  const status = byId("approval");
  status.textContent = approved ? "אושר לתיק · לא נשלח ללקוח" : "טיוטה · ממתינה לאישורך";
  status.classList.toggle("done", approved);
  byId("approve").textContent = approved ? "חזרה לטיוטה" : "אישור לתיק";
});

/* Privacy: interim wording (alternative B) until the processing review is done. */
const privacy = [
  ["אי אפשר לדעת מה יהיה המשפט הבא.", "מסמך אפשר לבדוק לפני שמעלים אותו. בשיחה, אי אפשר לבדוק את המשפט הבא לפני שהלקוח אומר אותו. לכן השאלה מי מקבל את התוכן ומעבד אותו חשובה כבר בזמן השיחה.", "״מתי הדיון? ואם נדבר על פשרה, אני מוכן לשקול שמונים אלף.״", "שיחת לקוח בדיונית"],
  ["המודלים שאנחנו מפעילים. התוכן שאתה מפקיד בידינו.", "SUIT נבנית לעיבוד השיחות באמצעות מודלים שאנחנו מפעילים ומנהלים, על תשתית ענן לעיבוד ולאחסון. בתכנון הזה, תוכן השיחה אינו נשלח לשירותי המודלים של OpenAI או Anthropic לצורך העיבוד.", "״השימוש בפלטפורמות AI סגורות עדיף, ככלל, על פני שימוש בפלטפורמות פתוחות.״", '<a href="https://israelbar.cld.bz/ai-based-tools-for-lawyers-opinion-60-24/16/" target="_blank" rel="noopener">גילוי דעת את/60/24, סעיף 40.1</a> · הנחיה כללית, לא אישור ל־SUIT. הגנות התשתית בבדיקה.'],
  ["אתה בודק. אתה מאשר. אתה מחליט מה לשתף.", "אתה בודק את הטיוטה, עורך ומאשר את התוכן לתיק. בנפרד, אתה בוחר איזה תוכן להעביר להמשך עבודה בכלים ובפלטפורמות אחרות.", "אישור לתיק ושיתוף מחוץ למשרד הם שתי פעולות נפרדות.", ""]
];
selectors("privacy", i => {
  const [title, body, quote, source] = privacy[i];
  byId("privacyOut").innerHTML = "<h3>" + title + "</h3><p>" + body + "</p><blockquote>" + quote + "</blockquote>" + (source ? "<small>" + source + "</small>" : "");
});

/* Office: updates vs client portal. */
selectors("office", i => {
  const img = byId("officeImg");
  img.src = "assets/" + (i ? "portal" : "office") + ".jpg";
  img.alt = i ? "הדמיית פורטל הלקוח" : "הדמיית עדכוני המשרד";
  byId("officeCaption").textContent = i
    ? "בוחרים את העדכון המאושר, את הלקוח ואת ערוץ השליחה. רק אז מאשרים לשתף."
    : "להיות בתמונה גם כשלא היית בשיחה: למי שייך התיק ומה נשאר לביצוע.";
});

/* Tools: four screens of the same case, switched by scroll or by the dots. */
const features = [
  ["מסך השליטה", "פותחים את יום העבודה ורואים אילו טיוטות מחכות לבדיקה, לאיזה תיק הן שייכות ומה דורש החלטה.", "control"],
  ["טיוטות משפטיות", "מתוך השיחה המאושרת נוצרת טיוטת מכתב הדרישה. בודקים, מתקנים ושומרים בתיק.", "document"],
  ["משימות ומועדים", "\"בדיקת אסמכתאות לקיזוז\" נכנסת לרשימה עם אחראי ומועד.", "tasks"],
  ["חיבורים", "SUIT Dot, היומן ופורטל הלקוח במקום אחד. מה מועבר החוצה, אתה מאשר.", "channels"]
];
const steps = byId("steps"), dots = byId("dots");
let current = -1;
function showFeature(index) {
  if (index === current) return;
  current = index;
  const [name, , file] = features[index];
  byId("screenTitle").textContent = name;
  byId("screen").src = "assets/" + file + ".jpg";
  byId("screen").alt = "הדמיית " + name;
  [...steps.children].forEach((el, i) => el.classList.toggle("active", i === index));
  [...dots.children].forEach((el, i) => el.setAttribute("aria-pressed", String(i === index)));
}
const readingLine = () => window.innerHeight * (window.innerWidth < 820 ? 0.74 : 0.53);
features.forEach(([name, text], index) => {
  const article = document.createElement("article");
  article.innerHTML = "<h3>" + name + "</h3><p>" + text + "</p>";
  steps.append(article);
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = name;
  button.addEventListener("click", () => {
    const b = article.getBoundingClientRect();
    jumpBy(b.top + b.height / 2 - readingLine());
    showFeature(index);
  });
  dots.append(button);
});
let toolsQueued = false;
function trackTools() {
  toolsQueued = false;
  const target = readingLine();
  let nearest = 0, distance = Infinity;
  [...steps.children].forEach((el, i) => {
    const r = el.getBoundingClientRect();
    const d = Math.abs(r.top + r.height / 2 - target);
    if (d < distance) { nearest = i; distance = d; }
  });
  showFeature(nearest);
}
const queueTools = () => { if (!toolsQueued) { toolsQueued = true; requestAnimationFrame(trackTools); } };
window.addEventListener("scroll", queueTools, {passive: true});
window.addEventListener("resize", queueTools);
showFeature(0);

/* Pricing, comparison table and device spec from data.js. */
const [head, ...rows] = priceRows;
for (let i = 1; i < head.length; i++) {
  const card = document.createElement("article");
  card.className = "plan";
  card.innerHTML = "<h3>" + head[i].split(" · ")[0] + "</h3><b>" + rows[0][i].split(" ₪")[0] + " ₪</b><small>לחודש " + rows[0][i].split("₪ ")[1] + "</small><p>" + rows[1][i] + "</p>";
  byId("plans").append(card);
}
byId("table").innerHTML = "<thead><tr>" + head.map(h => '<th scope="col">' + h + "</th>").join("") + "</tr></thead><tbody>" +
  rows.map(([label, ...cells]) => '<tr><th scope="row">' + label + "</th>" + cells.map(v => "<td>" + v + "</td>").join("") + "</tr>").join("") + "</tbody>";
byId("spec").innerHTML = deviceRows.slice(1).map(([l, v]) => "<dt>" + l + "</dt><dd>" + v + "</dd>").join("");

/* FAQ (examples, to be rewritten before launch). */
const faqs = [
  ["איך SUIT Dot מתחבר לטלפון?", "הכרטיס נצמד במגנט לגב הטלפון ומתחבר לאפליקציה ב־Bluetooth."],
  ["מה מקבלים אחרי השיחה?", "טיוטת מזכר עם ההסברים שניתנו, הנחיות הלקוח והפעולות להמשך. עורך הדין בודק ומתקן אותה לפני אישורה לתיק."],
  ["האם אישור לתיק שולח את המזכר ללקוח?", "לא. השיתוף הוא החלטה נפרדת: בוחרים מה לשלוח, למי ובאיזה ערוץ."],
  ["האם המכשיר כלול במנוי?", "המכשיר מתומחר בנפרד בתשלום חד־פעמי. המחיר והמפרט המוצגים כאן הם טיוטה."]
];
byId("questions").innerHTML = faqs.map(([q, a]) => "<details><summary>" + q + "</summary><p>" + a + "</p></details>").join("");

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
    section.querySelectorAll(".label, .intro, .stage, .plan, .deviceRow").forEach(el => rising.add(el));
    section.querySelectorAll(".wrap > *, .duo > * > *").forEach(el => {
      if (!el.matches("h2, .journey, .scroller, .plans") && !el.querySelector("h2")) rising.add(el);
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
      node.textContent.split(/(\s+)/).forEach(part => {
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
