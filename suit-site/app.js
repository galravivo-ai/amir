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

/* Hero loop: snap, meeting, end, cloud, transcript, draft, filed. Runs only while on screen; stops on request or with reduced motion. */
const reel = byId("reel"), mount = byId("heroMount"), rTime = byId("rTime"), reelToggle = byId("reelToggle");
const scenes = [[0, 600], [1, 2600], [2, 3800], [3, 1400], [4, 2200], [5, 2400], [6, 2000], [7, 3400]];
const meetingSeconds = 38 * 60 + 12;
let sceneIndex = 0, sceneTimer = 0, clockFrame = 0, reelVisible = true, reelStopped = false;
function playSnap() {
  mount.classList.remove("play");
  void mount.offsetWidth;
  mount.classList.add("play");
}
function showTime(seconds) {
  rTime.textContent = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
}
function runClock(duration) {
  const start = performance.now();
  cancelAnimationFrame(clockFrame);
  (function tick(now) {
    const t = Math.min(1, (now - start) / duration);
    showTime(Math.round(meetingSeconds * t * t * (3 - 2 * t)));
    if (t < 1) clockFrame = requestAnimationFrame(tick);
  })(start);
}
function showScene(i) {
  sceneIndex = i;
  const [scene, duration] = scenes[i];
  reel.dataset.scene = scene;
  if (scene === 1) playSnap();
  if (scene === 2) runClock(duration - 400);
  if (scene === 0) showTime(0);
  clearTimeout(sceneTimer);
  if (!reelStopped && reelVisible) sceneTimer = setTimeout(() => showScene((i + 1) % scenes.length), duration);
}
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reducedMotion) {
  mount.classList.add("play");
  reel.dataset.scene = 7;
} else {
  reelToggle.addEventListener("click", () => {
    reelStopped = !reelStopped;
    reelToggle.setAttribute("aria-pressed", String(reelStopped));
    reelToggle.textContent = reelStopped ? "הפעלה" : "עצירה";
    reel.classList.toggle("paused", reelStopped);
    if (reelStopped) clearTimeout(sceneTimer); else showScene((sceneIndex + 1) % scenes.length);
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      const was = reelVisible;
      reelVisible = e.isIntersecting;
      if (!reelVisible) clearTimeout(sceneTimer);
      else if (!was && !reelStopped) showScene(sceneIndex);
    }, {threshold: 0.2}).observe(reel);
  }
  showScene(0);
}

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
    window.scrollBy({top: b.top + b.height / 2 - readingLine(), behavior: "instant"});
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
