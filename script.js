(() => {
  const root = document.documentElement;
  const hero = document.querySelector('[data-hero]');
  const top = document.querySelector('[data-top]');
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
  if (!hero) return;

  const stage = hero.querySelector('.hero__stage');
  const left = hero.querySelector('[data-lawn-left]');
  const right = hero.querySelector('[data-lawn-right]');
  const mower = hero.querySelector('[data-mower]');
  const hint = hero.querySelector('[data-hint]');
  const zip = hero.querySelector('[data-zip]');
  const names = hero.querySelector('[data-names]');
  const logoImg = hero.querySelector('[data-logo]');
  const drops = [...names.querySelectorAll('[data-drop]')];
  const keeps = [...names.querySelectorAll('.keep')];
  const lockup = hero.querySelector('[data-lockup]');
  const end = hero.querySelector('[data-end]');
  const sun = hero.querySelector('.sun');
  const clouds = [...hero.querySelectorAll('.cloud')];

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const phase = (p, from, len) => clamp((p - from) / len);

  let flight = [];
  let ticking = false;
  let isStatic = false;

  // Where "po" and "seky" must land: exactly on the wordmark inside logo.svg.
  // The logo is 580 x 192 units; the wordmark starts at x 208, baseline y 160, set at 116 units.
  function measure() {
    const savedNames = names.style.transform;
    const savedLock = lockup.style.transform;
    names.style.transform = 'translateY(-50%)';
    lockup.style.transform = 'translateY(-50%)';
    keeps.forEach((k) => { k.style.transform = 'none'; });

    const img = logoImg.getBoundingClientRect();
    const unit = img.height / 192;
    const x0 = img.left + 208 * unit;
    const base = img.top + 160 * unit;
    const fontPx = 116 * unit;

    let x = x0;
    flight = keeps.map((k) => {
      const r = k.getBoundingClientRect();
      const bl = k.parentElement.querySelector('.bl').getBoundingClientRect().top;
      const src = parseFloat(getComputedStyle(k).fontSize);
      const scale = fontPx / src;
      const dx = x - r.left;
      const dy = base - (bl - r.top) * scale - r.top;
      x += r.width * scale;
      return { dx, dy, scale };
    });

    names.style.transform = savedNames;
    lockup.style.transform = savedLock;
  }

  function progress() {
    if (isStatic) return 1;
    const r = hero.getBoundingClientRect();
    const total = hero.offsetHeight - window.innerHeight;
    return total > 0 ? clamp(-r.top / total) : 1;
  }

  function render() {
    ticking = false;
    const p = progress();
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const narrow = W < 1000;

    // 1. The mower runs down the middle and unzips the lawn behind it.
    const z = ease(phase(p, 0, 0.5));
    const mh = mower.getBoundingClientRect().height || 80;
    const start = mh + 16;
    const apex = lerp(start, H, z);
    const open = lerp(0, W / 2, z);
    // 2. The lawn settles into two slopes that meet at the mower.
    const settle = ease(phase(p, 0.5, 0.2));
    const edge = settle * (narrow ? 0.86 : 0.74) * H;
    const mid = W / 2;
    left.style.clipPath = `polygon(0 ${edge}px, ${mid - open}px ${edge}px, ${mid}px ${apex}px, ${mid}px ${H}px, 0 ${H}px)`;
    right.style.clipPath = `polygon(${W}px ${edge}px, ${mid + open}px ${edge}px, ${mid}px ${apex}px, ${mid}px ${H}px, ${W}px ${H}px)`;

    // After the zip is open the mower keeps going and leaves the screen.
    const away = ease(phase(p, 0.5, 0.14));
    const mowerY = Math.min(apex, H - 6) - mh + away * (mh + 60);
    mower.style.transform = `translate(-50%, ${mowerY}px)`;
    mower.style.visibility = away >= 0.99 ? 'hidden' : 'visible';
    zip.style.transform = `translate(-50%, ${apex}px)`;
    zip.style.opacity = String(1 - settle);
    hint.style.opacity = String(1 - clamp(p * 8));

    sun.style.transform = `translate(${-z * 6}vw, ${z * 4}vh)`;
    clouds[0].style.transform = `translateX(${p * 8}vw)`;
    clouds[1].style.transform = `translateX(${-p * 6}vw)`;

    // 3. Two surnames appear in the sky.
    const show = phase(p, 0.42, 0.12);
    names.style.opacity = String(show);
    names.style.transform = `translateY(calc(-50% + ${(1 - show) * 24}px))`;
    // 4. "korný" and "ra" fade away, "po" and "seky" fly onto the logo's wordmark.
    const fade = phase(p, 0.6, 0.08);
    drops.forEach((d) => { d.style.opacity = String(1 - fade); });
    const fly = ease(phase(p, 0.64, 0.16));
    keeps.forEach((k, i) => {
      const f = flight[i] || { dx: 0, dy: 0, scale: 1 };
      k.style.transform = `translate(${f.dx * fly}px, ${f.dy * fly}px) scale(${1 + (f.scale - 1) * fly})`;
    });
    // 5. The letters now sit exactly on the logo: the logo fades in over them, the lawn mark appears.
    const logo = phase(p, 0.8, 0.08);
    lockup.style.opacity = String(logo);
    lockup.style.transform = 'translateY(-50%)';
    keeps.forEach((k) => { k.style.opacity = logo >= 1 ? '0' : '1'; });

    const fin = phase(p, 0.88, 0.12);
    end.style.opacity = String(fin);
    end.style.transform = `translateY(${(1 - fin) * 16}px)`;
    end.classList.toggle('is-on', fin > 0.5);

    if (top) top.classList.toggle('is-past', p >= 0.98);
  }

  function request() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(render);
    }
  }

  function setMode() {
    isStatic = reduce.matches;
    root.classList.toggle('static', isStatic);
    measure();
    render();
  }

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', () => { measure(); request(); });
  reduce.addEventListener('change', setMode);
  setMode();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); render(); });

  // Navigation: a pill slides under the section you are reading
  const navList = document.querySelector('[data-nav]');
  if (navList) {
    const links = [...navList.querySelectorAll('a')];
    const ind = navList.querySelector('.ind');
    const mark = (id) => {
      links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
      const a = links.find((l) => l.classList.contains('on'));
      if (a) {
        const prev = parseFloat(ind.style.left) || 0;
        ind.classList.toggle('rev', a.offsetLeft < prev);
        ind.style.left = a.offsetLeft + 'px'; ind.style.width = a.offsetWidth + 'px'; ind.style.opacity = '1';
      }
      else ind.style.opacity = '0';
    };
    const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) mark(e.target.id); }), { rootMargin: '-45% 0px -50% 0px' });
    ['uvod', 'sluzby', 'kdo', 'prace', 'kontakt'].forEach((id) => { const el = document.getElementById(id); if (el) spy.observe(el); });
  }

  // Phone menu
  const menu = document.querySelector('[data-menu]');
  const menuOpen = document.querySelector('[data-menu-open]');
  const menuClose = document.querySelector('[data-menu-close]');
  if (menu && menuOpen && menuClose) {
    const setMenu = (open) => {
      menu.classList.toggle('open', open);
      menuOpen.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
      (open ? menuClose : menuOpen).focus();
    };
    menuOpen.addEventListener('click', () => setMenu(true));
    menuClose.addEventListener('click', () => setMenu(false));
    menu.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) setMenu(false); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false); });
  }

  // In-page links scroll smoothly and keep the address clean
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const id = a.getAttribute('href').slice(1);
    const t = id && document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    const behavior = reduce.matches ? 'auto' : 'smooth';
    if (id === 'uvod') {
      // The logo leads to the finished hero, not back to the uncut lawn
      window.scrollTo({ top: isStatic ? 0 : hero.offsetHeight - window.innerHeight, behavior });
    } else {
      t.scrollIntoView({ behavior, block: 'start' });
    }
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  });

  // Services: a mower on its own strip follows the cursor, or the scroll, and mows the list open
  const path = document.querySelector('[data-path]');
  if (path) {
    const lane = path.querySelector('.lane');
    const items = [...path.querySelectorAll('.path__item')];
    const laneMower = path.querySelector('[data-lane-mower]');
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    let target = 0, cur = 0, mown = 0, pointer = null, visible = false, raf = 0;

    const laneBox = () => lane.getBoundingClientRect();
    const tickY = (item, top) => item.getBoundingClientRect().top - top + (parseFloat(getComputedStyle(item, '::after').top) || 0);

    const frame = () => {
      raf = 0;
      const box = laneBox();
      const h = box.height;
      target = pointer !== null ? pointer - box.top : window.innerHeight * 0.62 - box.top;
      const mh = laneMower.getBoundingClientRect().height || 0;
      target = clamp(target, mh, h);
      if (cur < mh) cur = mh;
      cur += (target - cur) * 0.14;
      if (Math.abs(target - cur) < 0.3) cur = target;
      mown = Math.max(mown, cur);
      path.style.setProperty('--y', cur.toFixed(1) + 'px');
      path.style.setProperty('--mown', mown.toFixed(1) + 'px');
      items.forEach((it) => {
        const y = tickY(it, box.top);
        it.classList.toggle('is-mown', mown >= y);
        it.classList.toggle('is-near', Math.abs(cur - y) < 60);
      });
      if (visible && cur !== target) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };

    const start = () => {
      if (reduce.matches) { path.classList.remove('is-live'); return; }
      path.classList.add('is-live');
      kick();
    };
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; kick(); }, { rootMargin: '100px 0px' }).observe(path);
    window.addEventListener('scroll', kick, { passive: true });
    path.addEventListener('pointermove', (e) => { if (canHover.matches) { pointer = e.clientY; kick(); } });
    path.addEventListener('pointerleave', () => { pointer = null; kick(); });
    reduce.addEventListener('change', start);
    start();
  }

  // A refresh always starts at the uncut lawn
  window.addEventListener('pageshow', () => { window.scrollTo(0, 0); request(); });
  window.addEventListener('beforeunload', () => { window.scrollTo(0, 0); });
  window.scrollTo(0, 0);

  // Garden sounds: generated in the browser, only after the visitor turns them on.
  // Birds sing while the hero is on screen; the mower hums louder the faster you scroll.
  const soundBtn = document.querySelector('[data-sound]');
  const soundLabel = document.querySelector('[data-sound-label]');
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (soundBtn && AudioCtx) {
    let ac = null, on = false, engineGain, birdGain, osc1, osc2, birdTimer = 0, lastY = window.scrollY, speed = 0;

    const build = () => {
      ac = new AudioCtx();
      const master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);

      // Mower: a low two-stroke chug, pulsed by a fast tremolo, with a little noise for the blade
      engineGain = ac.createGain(); engineGain.gain.value = 0;
      const tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 650;
      osc1 = ac.createOscillator(); osc1.type = 'sawtooth'; osc1.frequency.value = 42;
      osc2 = ac.createOscillator(); osc2.type = 'square'; osc2.frequency.value = 84.5;
      const o2g = ac.createGain(); o2g.gain.value = 0.35;
      const chug = ac.createGain(); chug.gain.value = 0.6;
      const lfo = ac.createOscillator(); lfo.frequency.value = 11;
      const lfoAmt = ac.createGain(); lfoAmt.gain.value = 0.4;
      lfo.connect(lfoAmt).connect(chug.gain);
      const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const noise = ac.createBufferSource(); noise.buffer = buf; noise.loop = true;
      const blade = ac.createBiquadFilter(); blade.type = 'bandpass'; blade.frequency.value = 1400; blade.Q.value = 0.8;
      const bladeGain = ac.createGain(); bladeGain.gain.value = 0.12;
      osc1.connect(chug); osc2.connect(o2g).connect(chug);
      chug.connect(tone).connect(engineGain);
      noise.connect(blade).connect(bladeGain).connect(engineGain);
      engineGain.connect(master);
      [osc1, osc2, lfo, noise].forEach((n) => n.start());

      // Birds: short whistled phrases from random spots left and right
      birdGain = ac.createGain(); birdGain.gain.value = 0; birdGain.connect(master);
    };

    const chirp = () => {
      const t0 = ac.currentTime + 0.05;
      const pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
      if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(birdGain); }
      const out = pan || birdGain;
      const notes = 2 + Math.floor(Math.random() * 4);
      const base = 2200 + Math.random() * 1600;
      for (let i = 0; i < notes; i++) {
        const t = t0 + i * (0.11 + Math.random() * 0.06);
        const o = ac.createOscillator(); o.type = 'sine';
        const g = ac.createGain(); g.gain.value = 0;
        const f = base * (0.9 + Math.random() * 0.3);
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(f * (1.25 + Math.random() * 0.4), t + 0.05);
        o.frequency.exponentialRampToValueAtTime(f * 0.85, t + 0.1);
        g.gain.linearRampToValueAtTime(0.18, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        o.connect(g).connect(out); o.start(t); o.stop(t + 0.12);
      }
    };
    const birds = () => {
      if (!on) return;
      chirp();
      birdTimer = setTimeout(birds, 700 + Math.random() * 2600);
    };

    // Called on every hero frame with the scroll progress
    const mix = () => {
      if (!on || !ac) return;
      const p = progress();
      const inHero = hero.getBoundingClientRect().bottom > window.innerHeight * 0.3;
      const mowing = p < 0.62 ? 1 : 0;
      const t = ac.currentTime;
      engineGain.gain.setTargetAtTime(mowing * (0.05 + Math.min(speed, 60) / 60 * 0.13), t, 0.12);
      const pitch = 42 + Math.min(speed, 60) * 0.35;
      osc1.frequency.setTargetAtTime(pitch, t, 0.15);
      osc2.frequency.setTargetAtTime(pitch * 2.01, t, 0.15);
      birdGain.gain.setTargetAtTime(inHero ? 0.5 : 0, t, 0.4);
    };

    const setSound = (next) => {
      on = next;
      if (on && !ac) build();
      if (ac) (on ? ac.resume() : ac.suspend());
      soundBtn.setAttribute('aria-pressed', String(on));
      const label = on ? 'Vypnout zvuky zahrady' : 'Zapnout zvuky zahrady';
      soundLabel.textContent = label;
      soundBtn.setAttribute('aria-label', label);
      soundBtn.title = label;
      clearTimeout(birdTimer);
      if (on) { birds(); mix(); }
    };
    soundBtn.addEventListener('click', () => setSound(!on));

    window.addEventListener('scroll', () => {
      speed = speed * 0.6 + Math.abs(window.scrollY - lastY) * 0.4;
      lastY = window.scrollY;
      mix();
    }, { passive: true });
    // let the engine settle back to idle when scrolling stops
    setInterval(() => { if (on) { speed *= 0.5; mix(); } }, 150);
    document.addEventListener('visibilitychange', () => { if (ac && on) (document.hidden ? ac.suspend() : ac.resume()); });
  }

  // Who comes to you: the equation builds step by step as you scroll; nothing moves across other words
  const story = document.querySelector('[data-story]');
  if (story) {
    const drawStory = () => {
      const r = story.getBoundingClientRect();
      const vh = window.innerHeight;
      const q = reduce.matches ? 1 : clamp((vh * 0.92 - r.top) / (vh * 0.5));
      story.classList.toggle('s1', q > 0.15);
      story.classList.toggle('s2', q > 0.35);
      story.classList.toggle('s3', q > 0.55);
      story.classList.toggle('s4', q > 0.8);
    };
    let storyTick = false;
    const reqStory = () => { if (!storyTick) { storyTick = true; requestAnimationFrame(() => { storyTick = false; drawStory(); }); } };
    window.addEventListener('scroll', reqStory, { passive: true });
    story.classList.add('is-live');
    drawStory();

    const people = [...document.querySelectorAll('[data-person]')];
    const activate = (key) => {
      if (key) story.dataset.active = key; else delete story.dataset.active;
      people.forEach((p) => p.classList.toggle('is-active', p.dataset.person === key));
    };
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    people.forEach((p) => {
      p.addEventListener('pointerenter', () => { if (fine.matches) activate(p.dataset.person); });
      p.addEventListener('pointerleave', () => { if (fine.matches) activate(null); });
    });
    // On touch screens the person in the middle of the screen is the active one
    const mid = new IntersectionObserver((es) => es.forEach((e) => {
      if (fine.matches) return;
      if (e.isIntersecting) activate(e.target.dataset.person);
    }), { rootMargin: '-45% 0px -45% 0px' });
    people.forEach((p) => mid.observe(p));
  }

  // Year: the big garden follows the season you are reading
  const yearTile = document.querySelector('[data-year-tile]');
  const seasons = [...document.querySelectorAll('[data-season-key]')];
  if (yearTile && seasons.length) {
    const setSeason = (k) => {
      yearTile.dataset.season = k;
      seasons.forEach((s) => s.classList.toggle('is-active', s.dataset.seasonKey === k));
    };
    const yearObs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setSeason(e.target.dataset.seasonKey); }),
      { rootMargin: '-45% 0px -45% 0px' });
    seasons.forEach((s) => yearObs.observe(s));
    setSeason('jaro');
  }

  // Our gardens: the mower drives up and down the diorama as you scroll, the camera turns a little
  const dio = document.querySelector('[data-diorama]');
  if (dio) {
    const lanes = [...dio.querySelectorAll('.t3__lane')];
    const pos = dio.querySelector('.t3__mowerpos');
    const drawDio = () => {
      const r = dio.getBoundingClientRect();
      const vh = window.innerHeight;
      const q = reduce.matches ? 1 : clamp((vh * 0.95 - r.top) / (vh * 0.75));
      const t = q * 5;
      lanes.forEach((l, i) => l.style.setProperty('--m', String(clamp(t - i))));
      const lane = Math.min(4, Math.floor(t));
      const f = clamp(t - lane);
      const down = lane % 2 === 0;
      pos.style.setProperty('--mx', (lane * 20 + 10) + '%');
      pos.style.setProperty('--my', ((down ? f : 1 - f) * 100) + '%');
      dio.style.setProperty('--mrot', down ? '0deg' : '180deg');
      dio.style.setProperty('--rz', (-48 + q * 22).toFixed(1) + 'deg');
      pos.style.opacity = q >= 1 ? '0' : '1';
    };
    let dTick = false;
    window.addEventListener('scroll', () => { if (!dTick) { dTick = true; requestAnimationFrame(() => { dTick = false; drawDio(); }); } }, { passive: true });
    drawDio();
  }

  // Contact: the 3D logo turns towards the cursor
  const logo3d = document.querySelector('[data-logo3d]');
  const contact = document.getElementById('kontakt');
  if (logo3d && contact) {
    const fineP = window.matchMedia('(hover: hover) and (pointer: fine)');
    contact.addEventListener('pointermove', (e) => {
      if (!fineP.matches || reduce.matches) return;
      const r = logo3d.getBoundingClientRect();
      const dx = clamp((e.clientX - (r.left + r.width / 2)) / 500, -1, 1);
      const dy = clamp((e.clientY - (r.top + r.height / 2)) / 400, -1, 1);
      logo3d.style.setProperty('--rz', (-36 + dx * 18).toFixed(1) + 'deg');
      logo3d.style.setProperty('--rx', (58 - dy * 8).toFixed(1) + 'deg');
    });
    contact.addEventListener('pointerleave', () => { logo3d.style.removeProperty('--rz'); logo3d.style.removeProperty('--rx'); });
    // On touch screens the mower finishes the strip once the logo is in view
    new IntersectionObserver((es) => { if (!fineP.matches && es[0].isIntersecting) logo3d.classList.add('is-done'); }, { threshold: 0.8 }).observe(logo3d);
  }
})();
