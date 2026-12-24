/* SUIT MEMO · התנהגות משותפת: כותרת, תפריט נייד, כניסת אלמנטים, לשוניות.
   ללא ספריות וללא שינוי בהתנהגות הגלילה. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- Header: קו תחתון מופיע אחרי תחילת גלילה ---- */
  const header = $('[data-header]');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---- תפריט נייד ---- */
  const toggle = $('.nav-toggle');
  const nav = $('#site-nav');
  if (toggle && nav) {
    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setOpen(false); toggle.focus(); }
    });
  }

  /* ---- כניסת אלמנטים: [data-reveal] מקבל is-in בכניסה לתצוגה ---- */
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---- Tabs: [data-tabs] עם role=tablist. חצים, Home ו-End לפי WAI-ARIA ---- */
  $$('[data-tabs]').forEach((list) => {
    const tabs = $$('[role="tab"]', list);
    const panelOf = (tab) => document.getElementById(tab.getAttribute('aria-controls'));

    const select = (tab, focus = false) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = panelOf(t);
        if (panel) { panel.hidden = !on; panel.classList.toggle('is-active', on); }
      });
      if (focus) tab.focus();
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };

    list.addEventListener('click', (e) => {
      const tab = e.target.closest('[role="tab"]');
      if (tab) select(tab);
    });
    list.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      // RTL: חץ שמאלה מתקדם לפריט הבא
      const next = { ArrowDown: i + 1, ArrowLeft: i + 1, ArrowUp: i - 1, ArrowRight: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(tabs[(next + tabs.length) % tabs.length], true);
    });
  });
  /* ---- סיפור: סצנות שנעות הצידה. הגלילה נשארת רגילה (sticky); רק מיקום הרצועה נגזר ממנה ---- */
  const story = $('[data-story]');
  if (story) {
    const track = $('.story__track', story);
    const scenes = $$('.scene', story);
    const wide = window.matchMedia('(min-width: 1101px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)');
    const last = scenes.length - 1;
    let shown = 0, raf = 0;
    const target = () => {
      const top = parseFloat(getComputedStyle($('.story__pin', story)).top) || 0;
      const run = story.offsetHeight - (window.innerHeight - top);
      return Math.min(1, Math.max(0, (top - story.getBoundingClientRect().top) / run));
    };
    // כל סצנה עומדת רגע במקום, ואז המעבר לבאה
    const settle = (p) => {
      const x = p * (last + 0.7) - 0.35;
      if (x <= 0) return 0;
      if (x >= last) return last;
      const i = Math.floor(x), t = Math.min(1, Math.max(0, (x - i - 0.2) / 0.6));
      return i + t * t * (3 - 2 * t);
    };
    const frame = () => {
      const p = target();
      shown += (p - shown) * 0.14;
      if (Math.abs(p - shown) < 0.0004) shown = p;
      track.style.transform = `translate3d(${settle(shown) * 100}%, 0, 0)`;  // RTL: הסצנה הבאה נכנסת משמאל
      story.style.setProperty('--p', shown.toFixed(4));
      raf = shown === p ? 0 : requestAnimationFrame(frame);
    };
    const kick = () => { if (wide.matches && !raf) raf = requestAnimationFrame(frame); };
    const setup = () => {
      story.classList.toggle('is-pinned', wide.matches);
      if (wide.matches) { shown = target(); kick(); } else { cancelAnimationFrame(raf); raf = 0; track.style.transform = ''; }
    };
    setup();
    wide.addEventListener('change', setup);
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
  }

  /* ---- מסמך משפטי: סימון הסעיף הנוכחי בתוכן העניינים ---- */
  const tocLinks = $$('.legal__toc a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const byId = new Map(tocLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const visible = new Set();
    const spy = new IntersectionObserver((entries) => {
      for (const e of entries) e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id);
      const current = [...byId.keys()].find((id) => visible.has(id));
      if (current) tocLinks.forEach((a) => a.toggleAttribute('aria-current', false));
      if (current) byId.get(current).setAttribute('aria-current', 'true');
    }, { rootMargin: '-25% 0px -60% 0px' });
    byId.forEach((_, id) => { const el = document.getElementById(id); if (el) spy.observe(el); });
  }
})();
