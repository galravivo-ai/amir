/* SUIT MEMO · התנהגות משותפת: כותרת, תפריט נייד, כניסת אלמנטים, לשוניות.
   גלילה חלקה עם Lenis (scripts/vendor). בלי הספרייה, במגע או עם prefers-reduced-motion הגלילה רגילה. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- גלילה חלקה ---- */
  let lenis = null;
  if (window.Lenis && !calm) {
    lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 1,
      // תנועת משטח מגע הצידה נשארת לסליידר
      virtualScroll: ({ deltaX, deltaY }) => Math.abs(deltaX) <= Math.abs(deltaY) });
    document.documentElement.classList.add('lenis');
    const tick = (t) => { lenis.raf(t); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const id = decodeURIComponent(a.getAttribute('href').slice(1));
      const el = id && document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      try { history.pushState(null, '', '#' + id); } catch { /* מסגרת בלי היסטוריה */ }
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      // יעד מספרי לפי המיקום בפועל: בזמן תנועה Lenis מקדים את הדף ומחטיא את היעד
      lenis.scrollTo(id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY - pad, { duration: 1.1 });
      if (!el.matches('a, button, input, [tabindex]')) el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
    });
  }

  /* ---- חלון "איך זה עובד" ---- */
  const how = $('#how');
  if (how && how.showModal) {
    const slot = $('[data-how-slot]', how);
    $$('[data-how-open]').forEach((b) => b.addEventListener('click', () => {
      if (how.dataset.videoSrc && !$('video', slot)) {
        const v = document.createElement('video');
        v.controls = true; v.playsInline = true; v.src = how.dataset.videoSrc;
        if (how.dataset.poster) v.poster = how.dataset.poster;
        slot.replaceChildren(v);
      }
      how.showModal();
      if (lenis) lenis.stop();
      $('video', slot)?.play().catch(() => {});
    }));
    $('[data-how-close]', how).addEventListener('click', () => how.close());
    how.addEventListener('click', (e) => { if (e.target === how) how.close(); });
    how.addEventListener('close', () => { $('video', slot)?.pause(); if (lenis) lenis.start(); });
  }

  /* ---- מסך המערכת: זווית וגודל נגזרים ממיקום הגלילה ---- */
  const sys = $('[data-sys]');
  if (sys) {
    const run = $('.sys__run', sys), pin = $('.sys__pin', sys), fig = $('.sys__figure', sys), count = $('[data-count]', sys);
    const live = window.matchMedia('(min-width: 1101px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)');
    const clamp = (v) => Math.min(1, Math.max(0, v));
    let queued = false;
    const paint = () => {
      queued = false;
      const head = header ? header.offsetHeight : 0;
      const top = run.getBoundingClientRect().top - head;
      const view = window.innerHeight - head;
      const p = clamp(1 - top / (view * 0.95));
      const e = 1 - Math.pow(1 - p, 2);
      const fit = Math.min(1, (view - 32) / fig.offsetHeight);
      const y = (pin.offsetHeight - fig.offsetHeight * fit) / 2 - fig.offsetTop;
      fig.style.transform = `translateY(${y}px) rotateX(${(1 - e) * 32}deg) scale(${fit * (0.62 + 0.38 * e)})`;
      const done = -top / (run.offsetHeight - view) > 0.42;
      if (sys.classList.toggle('is-approved', done) !== (count.textContent === '2')) count.textContent = done ? '2' : '3';
    };
    const ask = () => { if (live.matches && !queued) { queued = true; requestAnimationFrame(paint); } };
    const setup = () => {
      sys.classList.toggle('is-live', live.matches);
      if (live.matches) ask(); else { fig.style.transform = ''; sys.classList.remove('is-approved'); count.textContent = '3'; }
    };
    setup();
    live.addEventListener('change', setup);
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
  }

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

  /* ---- סליידר: גלילה טבעית, חיצים ופס התקדמות. בעברית scrollLeft שלילי ---- */
  $$('[data-slider]').forEach((root) => {
    const track = $('[data-slider-track]', root), slides = $$('[data-slide]', track), bar = $('[data-slider-bar]', root);
    const prev = $('[data-slider-prev]', root), next = $('[data-slider-next]', root);
    const max = () => track.scrollWidth - track.clientWidth;
    const spot = (i) => Math.min(max(), slides[0].offsetLeft - slides[i].offsetLeft + slides[0].offsetWidth - slides[i].offsetWidth);
    const now = () => Math.abs(track.scrollLeft);
    const paint = () => {
      const m = max(), p = m > 0 ? now() / m : 1, seen = Math.min(1, track.clientWidth / track.scrollWidth);
      bar.style.transform = `scaleX(${seen + (1 - seen) * p})`;
      prev.setAttribute('aria-disabled', String(now() < 4));
      next.setAttribute('aria-disabled', String(now() > m - 4));
    };
    const go = (dir) => {
      const x = now(), all = slides.map((_, i) => spot(i));
      const to = dir > 0 ? all.find((v) => v > x + 8) : all.filter((v) => v < x - 8).pop();
      if (to !== undefined) track.scrollTo({ left: -to, behavior: calm ? 'auto' : 'smooth' });
    };
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    track.addEventListener('scroll', paint, { passive: true });
    window.addEventListener('resize', paint);
    $('[data-slider-nav]', root).hidden = false;
    paint();
  });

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
      shown += (p - shown) * 0.3;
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
