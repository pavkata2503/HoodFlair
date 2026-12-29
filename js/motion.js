// Анимациите върху GSAP и Lenis, с ефекти по React Bits, пренесени без React.
// Сайтът работи и без този файл. Бутонът „Спри движението“ и системната настройка го изключват.
(() => {
  if (!window.gsap || !window.Lenis) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const wide = () => innerWidth > 900;
  const BAR = 68, clamp = gsap.utils.clamp, home = $('.hero'), tilesSel = '.tile .pane';
  let ctx, lenis, off;

  /* Заглавие: буквите падат на място, все едно ги набиват една по една */
  const drop = (el, vars = {}) => {
    const s = new SplitText(el, { type: 'words,chars', charsClass: 'ch', wordsClass: 'wd' });
    return gsap.from(s.chars, { yPercent: -70, opacity: 0, rotate: i => i % 2 ? 14 : -14, duration: .7, ease: 'back.out(2.2)', stagger: { amount: Math.min(.55, s.chars.length * .03) }, onComplete: () => s.revert(), ...vars });
  };

  /* Лента, която ускорява и сменя посоката със скрола (ScrollVelocity) */
  function velocity(box, speed, dir) {
    const first = box.firstElementChild, w0 = first.offsetWidth;
    if (!w0) return;
    const extra = [];
    for (let n = box.children.length; n < Math.ceil(innerWidth / w0) + 1; n++) { const c = first.cloneNode(true); c.setAttribute('aria-hidden', 'true'); box.append(c); extra.push(c); }
    let x = 0, way = 1, seen = false, w = w0;
    const set = gsap.quickSetter(box, 'css'), skew = { v: 0 };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; w = first.offsetWidth; }); io.observe(box);
    const tick = (t, dt) => {
      if (!seen || !lenis) return;
      const v = lenis.velocity || 0;
      if (Math.abs(v) > 1) way = Math.sign(v);
      skew.v += (clamp(-14, 14, v * -.35) - skew.v) * .12;
      x = gsap.utils.wrap(-w, 0, x - dir * way * (speed + Math.abs(v) * 14) * Math.min(dt, 50) / 1000);
      set({ x, skewX: skew.v });
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); io.disconnect(); extra.forEach(c => c.remove()); };
  }

  /* Искри при клик (ClickSpark) */
  function sparks(signal) {
    const c = document.createElement('canvas'); c.className = 'sparks'; c.setAttribute('aria-hidden', 'true'); document.body.append(c);
    const g = c.getContext('2d'); let list = [], raf = 0;
    const draw = now => {
      g.clearRect(0, 0, c.width, c.height);
      list = list.filter(s => now - s.t < 520);
      for (const s of list) {
        const k = (now - s.t) / 520, e = 1 - (1 - k) ** 3, r = 12 + s.r * e, l = 20 * (1 - e);
        g.strokeStyle = s.c; g.lineWidth = 5 * s.d; g.beginPath();
        g.moveTo(s.x + Math.cos(s.a) * r, s.y + Math.sin(s.a) * r); g.lineTo(s.x + Math.cos(s.a) * (r + l), s.y + Math.sin(s.a) * (r + l)); g.stroke();
      }
      raf = list.length ? requestAnimationFrame(draw) : 0;
      c.hidden = !raf;
    };
    c.hidden = true;
    addEventListener('click', e => {
      if (!e.clientX || !e.target.closest('a,button,label,summary')) return;
      const d = Math.min(2, devicePixelRatio || 1); c.width = innerWidth * d; c.height = innerHeight * d;
      const t = performance.now();
      for (let i = 0; i < 10; i++) list.push({ x: e.clientX * d, y: e.clientY * d, a: i / 10 * Math.PI * 2 + .2, r: (i % 2 ? 58 : 40) * d, c: ['#d0121b', '#f2b42e'][i % 2], d, t });
      c.hidden = false; raf ||= requestAnimationFrame(draw);
    }, { signal });
    return () => { cancelAnimationFrame(raf); c.remove(); };
  }

  /* Мишката хвърля тениски върху черното поле в началото (ImageTrail) */
  function trail(signal) {
    const box = document.createElement('div'); box.className = 'trail'; box.setAttribute('aria-hidden', 'true'); home.prepend(box);
    const pool = READY.slice(0, 8).map(p => { const i = new Image(); i.alt = ''; i.dataset.src = pic(p); box.append(i); return i; });
    let lx = null, ly = 0, n = 0;
    home.addEventListener('pointermove', e => {
      const b = home.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      if (lx === null) { lx = x; ly = y; pool.forEach(i => i.src ||= i.dataset.src); return; }
      const dx = x - lx, dy = y - ly;
      if (Math.hypot(dx, dy) < 120 || e.target.closest('.btn')) return;
      lx = x; ly = y;
      if (x > $('.photo-bg').offsetLeft - 70) return;   // снимката остава чиста
      const i = pool[n++ % pool.length]; if (!i.naturalWidth) return;
      gsap.killTweensOf(i);
      gsap.timeline()
        .set(i, { x: x - i.offsetWidth / 2, y: y - i.offsetHeight / 2, scale: .3, rotate: clamp(-26, 26, dx * .12), opacity: 1, zIndex: n })
        .to(i, { scale: 1, x: `+=${clamp(-60, 60, dx * .3)}`, duration: .45, ease: 'back.out(2)' })
        .to(i, { y: '+=190', rotate: `+=${dx > 0 ? 16 : -16}`, opacity: 0, duration: .6, ease: 'power2.in' }, '+=.12');
    }, { signal });
    return () => box.remove();
  }

  /* Буквите надебеляват около мишката, а на телефон при скрол (VariableProximity) */
  function weight(el, signal) {
    const s = new SplitText(el, { type: 'words,chars' }), ch = s.chars.map(c => ({ c, w: 200, to: 200, x: 0 }));
    let seen = false, mx = null, my = 0;
    const io = new IntersectionObserver(([e]) => seen = e.isIntersecting); io.observe(el);
    if (fine) el.closest('footer').addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { signal });
    const tick = () => {
      if (!seen) return;
      const r = el.getBoundingClientRect(), R = innerWidth * .2;
      // Без мишка дебелата вълна минава с превъртането
      const px = mx ?? r.left + r.width * (1.15 - 1.3 * clamp(0, 1, (innerHeight - r.top) / Math.min(innerHeight * .5, 420))), py = mx === null ? r.top + r.height / 2 : my;
      ch.forEach(q => { const b = q.c.getBoundingClientRect(); q.x = Math.hypot(px - b.left - b.width / 2, (py - b.top - b.height / 2) * .8); });
      ch.forEach(q => { const k = Math.max(0, 1 - q.x / R); q.w += (200 + 700 * k * k * (3 - 2 * k) - q.w) * .16; q.c.style.fontWeight = Math.round(q.w); });
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); io.disconnect(); };
  }

  /* Картите се накланят след мишката с отблясък (TiltedCard, GlareHover), а бутоните се дърпат към нея (Magnet) */
  function pointer(signal) {
    let pane, btn;
    const leave = () => { if (pane) gsap.to(pane, { rotateX: 0, rotateY: 0, '--glare': 0, duration: .7, ease: 'elastic.out(1,.5)' }); pane = null; };
    const free = () => { if (btn) gsap.to(btn, { '--bx': '0px', '--by': '0px', duration: .7, ease: 'elastic.out(1.1,.4)' }); btn = null; };
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const t = e.target.closest?.('.tile'), p = t && $('.pane', t);
      if (p !== pane) leave();
      if (p) {
        pane = p; const b = t.getBoundingClientRect(), x = clamp(0, 1, (e.clientX - b.left) / b.width), y = clamp(0, 1, (e.clientY - b.top) / b.height);
        gsap.to(p, { rotateY: (x - .5) * 15, rotateX: (.5 - y) * 13, transformPerspective: 900, '--glare': 1, '--mx': `${x * 100}%`, '--my': `${y * 100}%`, duration: .4, ease: 'power2.out', overwrite: 'auto' });
      }
      const m = e.target.closest?.('.btn:not(.dock .btn):not(dialog .btn)');
      if (m !== btn) free();
      if (m) { btn = m; const b = m.getBoundingClientRect(); gsap.to(m, { '--bx': `${(e.clientX - b.left - b.width / 2) * Math.min(.22, 40 / b.width)}px`, '--by': `${(e.clientY - b.top - b.height / 2) * .3}px`, duration: .35, overwrite: 'auto' }); }
    }, { signal, passive: true });
    document.documentElement.addEventListener('pointerleave', () => { leave(); free(); }, { signal });
  }

  /* Тениските в каталога се люлеят според скоростта на скрола */
  function sway() {
    let a = 0, w = 0, was = 0;
    const lists = $$('.tiles');
    const tick = (t, dt) => {
      const h = Math.min(.032, dt / 1000), goal = clamp(-9, 9, (lenis?.velocity || 0) * .3);
      w += (-90 * (a - goal) - 7 * w) * h; a += w * h;
      const v = Math.abs(a) < .03 && Math.abs(w) < .05 ? 0 : a;
      if (v !== was) { was = v; lists.forEach(l => l.style.setProperty('--sway', `${v.toFixed(2)}deg`)); }
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); lists.forEach(l => l.style.removeProperty('--sway')); };
  }

  function scenes() {
    const st = (trigger, start = 'top 82%') => ({ trigger, start, once: true });
    if (home) {
      // Начало: буквите излизат иззад ръба, снимката се отваря като ролетка
      const spans = $$('h1 span', home), chars = $$('h1 i', home).flatMap(i => new SplitText(i, { type: 'words,chars', charsClass: 'ch', wordsClass: 'wd' }).chars);
      gsap.timeline({ defaults: { ease: 'power4.out' } })
        .fromTo('.photo-bg', { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'power4.inOut', clearProps: 'clipPath' }, 0)
        .from('.photo-bg img', { scale: 1.3, duration: 1.7, ease: 'power3.out' }, .1)
        .from(chars, { yPercent: 125, rotate: 16, duration: .85, ease: 'back.out(1.5)', stagger: .026 }, .35)
        .from('.hero .copy p, .hero .copy .btn', { y: 40, opacity: 0, duration: .7, stagger: .12, clearProps: 'transform,opacity' }, 1);
      // При скрол редовете се разминават
      const tl = gsap.timeline({ scrollTrigger: { trigger: home, start: `top ${BAR}px`, end: 'bottom top', scrub: true } });
      spans.forEach((s, i) => tl.to(s, { xPercent: [-22, 16, -12][i], ease: 'none' }, 0));
      if (wide()) tl.to('.photo-bg', { yPercent: 14, ease: 'none' }, 0);
    }
    const insta = $('.grid9');
    if (insta) {
      // Кадрите се събират от разпилени в решетка
      const far = wide() ? 1 : .45, P = [[-420, -300, -50], [60, -420, 24], [380, -260, 46], [-520, 40, -32], [0, 0, 90], [420, 60, 38], [-360, 320, 28], [-40, 420, -22], [400, 340, -48]];
      gsap.from([...insta.children], { x: i => P[i][0] * far, y: i => P[i][1] * far, rotate: i => P[i][2], scale: .35, opacity: 0, ease: 'power2.out', stagger: { each: .05, from: 'center' }, scrollTrigger: { trigger: insta, start: 'top 95%', end: wide() ? 'top 20%' : 'top 35%', scrub: .8 } });
    }
    const figs = $$('.models figure');
    if (figs.length) {
      gsap.fromTo(figs[0], { scale: .74 }, { scale: 1, transformOrigin: '0% 50%', ease: 'none', scrollTrigger: { trigger: figs[0], start: 'top bottom', end: 'top 15%', scrub: true } });
      if (wide()) gsap.fromTo(figs[1], { y: 150 }, { y: -50, ease: 'none', scrollTrigger: { trigger: '.models', start: 'top bottom', end: 'bottom top', scrub: true } });
    }
    if ($('.rod')) gsap.from('.rod', { scaleX: 0, transformOrigin: '0% 50%', duration: 1.1, ease: 'power3.inOut', scrollTrigger: st('.hang', 'top 75%') });
    if ($('.facts')) $$('.facts dl > div').forEach(d => {
      gsap.fromTo(d, { '--line': 0 }, { '--line': 1, duration: 1, ease: 'power3.inOut', scrollTrigger: st(d, 'top 90%') });
      gsap.from(d.children, { x: i => i ? 60 : -60, opacity: 0, duration: .7, ease: 'power3.out', scrollTrigger: st(d, 'top 90%'), clearProps: 'transform,opacity' });
    });
    if ($('.terms')) gsap.from('.terms article', { y: 120, rotate: i => [-7, 4, 8][i], opacity: 0, transformOrigin: '50% 0%', duration: 1, ease: 'back.out(1.7)', stagger: .12, scrollTrigger: st('.terms div', 'top 85%'), clearProps: 'transform,opacity' });
    if ($('.fan')) $$('.fan img').forEach((im, i) => gsap.to(im, { '--ty': [`${-60}px`, '-110px', '70px'][i], ease: 'none', scrollTrigger: { trigger: '.shop-head', start: `top ${BAR}px`, end: 'bottom top', scrub: true } }));
    if ($('.product')) {
      gsap.from('.shots li:first-child img', { yPercent: -35, rotate: -9, opacity: 0, transformOrigin: '50% 0%', duration: 1.3, ease: 'elastic.out(1,.55)', clearProps: 'transform,opacity' });
      gsap.from('.thumbs button', { y: 50, duration: .6, ease: 'back.out(2)', stagger: .07, delay: .3, clearProps: 'transform' });
      gsap.from('.buy > :not(h1):not(.dock):not([hidden])', { x: 50, opacity: 0, duration: .6, ease: 'power3.out', stagger: .05, delay: .2, clearProps: 'transform,opacity' });
    }
    $$('.shop-head h1, .buy h1').forEach(h => drop(h, { delay: .15 }));
    $$('main h2:not(.tag h2):not(dialog h2)').forEach(h => drop(h, { scrollTrigger: st(h, 'top 88%') }));
  }

  function start() {
    if (ctx || still) return;
    root.classList.add('gs');
    const ac = new AbortController(), signal = ac.signal, undo = [];
    lenis = new Lenis({ lerp: .11, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = t => lenis.raf(t * 1000); gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
    // Зад отворен прозорец страницата стои на място
    const dialogs = $$('dialog'), mo = new MutationObserver(() => dialogs.some(d => d.open) ? lenis.stop() : lenis.start());
    dialogs.forEach(d => { d.dataset.lenisPrevent = ''; mo.observe(d, { attributes: true, attributeFilter: ['open'] }); });
    ctx = gsap.context(() => {
      scenes();
      $$('.tape > div').forEach(b => undo.push(velocity(b, 60, 1)));
      $$('.shout > div').forEach((b, i) => undo.push(velocity(b, 90, i ? -1 : 1)));
      $$('.creed').forEach(c => undo.push(weight(c, signal)));
      undo.push(sway(), sparks(signal));
      if (fine) { pointer(signal); if (home) undo.push(trail(signal)); }
      const stage = $('.stage');
      if (fine && stage) {
        const rx = gsap.quickTo(stage, 'rotationX', { duration: .8, ease: 'power3' }), ry = gsap.quickTo(stage, 'rotationY', { duration: .8, ease: 'power3' });
        gsap.set(stage, { transformPerspective: 1400 });
        $('.pin').addEventListener('pointermove', e => { rx((.5 - e.clientY / innerHeight) * 16); ry((e.clientX / innerWidth - .5) * 22); }, { signal });
      }
    });
    off = () => { ac.abort(); mo.disconnect(); undo.forEach(f => f?.()); gsap.ticker.remove(raf); lenis.destroy(); lenis = null; ctx.revert(); ctx = null; root.classList.remove('gs'); };
  }
  start();
  addEventListener('hf-motion', () => still ? off?.() : start());
  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
