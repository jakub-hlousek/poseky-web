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

  // ---------- Particles ----------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const fitCanvas = (cv) => {
    const st = { cv, ctx: cv.getContext('2d'), W: 0, H: 0 };
    const fit = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      st.W = r.width; st.H = r.height; cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d);
      st.ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    new ResizeObserver(fit).observe(cv); fit();
    return st;
  };
  const loopWhile = (el, step) => {
    let on = false, raf = 0, last = 0;
    const tick = (now) => { const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; step(dt); raf = on ? requestAnimationFrame(tick) : 0; };
    new IntersectionObserver((es) => { on = es[0].isIntersecting && !reduce.matches; if (on && !raf) { last = 0; raf = requestAnimationFrame(tick); } }).observe(el);
  };
  let px = 0, py = 0;
  // Particles never cross the hero text: we skip any particle inside the visible names or logo
  const textBoxes = () => {
    const sr = stage.getBoundingClientRect(), out = [];
    [names, lockup].forEach((el) => {
      if (parseFloat(el.style.opacity || '0') < 0.02) return;
      el.querySelectorAll('.names__line, img').forEach((n) => {
        const r = n.getBoundingClientRect();
        out.push([r.left - sr.left - 16, r.top - sr.top - 16, r.right - sr.left + 16, r.bottom - sr.top + 16]);
      });
    });
    if (parseFloat(end.style.opacity || '0') > 0.02) {
      end.querySelectorAll('.hero__lead, .hero__cta').forEach((n) => {
        const r = n.getBoundingClientRect();
        out.push([r.left - sr.left - 16, r.top - sr.top - 16, r.right - sr.left + 16, r.bottom - sr.top + 16]);
      });
    }
    return out;
  };
  const inBox = (boxes, x, y, pad) => boxes.some((b) => x > b[0] - pad && x < b[2] + pad && y > b[1] - pad && y < b[3] + pad);
  window.addEventListener('pointermove', (e) => { px = e.clientX / window.innerWidth - 0.5; py = e.clientY / window.innerHeight - 0.5; }, { passive: true });

  // 1. Seeds and pollen float in the sky the zip uncovers; scrolling flies the camera into them
  const seedsCv = hero.querySelector('[data-fx-seeds]');
  if (seedsCv) {
    const S = fitCanvas(seedsCv);
    const seeds = Array.from({ length: window.innerWidth < 700 ? 140 : 240 }, () => ({ x: rnd(-2.6, 2.6), y: rnd(-1.5, 1.1), z: rnd(0, 14), r: rnd(0.05, 0.11), k: Math.random() < 0.45, ph: rnd(0, 6) }));
    let cz = 0, t = 0, lastP = 0;
    loopWhile(hero, (dt) => {
      const { ctx, W, H } = S; t += dt;
      const p = progress();
      cz += dt * 0.3 + Math.max(0, p - lastP) * 14; lastP = p;
      ctx.clearRect(0, 0, W, H);
      const F = W * 0.6, cx = px * 1.1, cy = py * 0.7, boxes = textBoxes();
      for (const s of seeds) {
        const z = ((s.z - cz) % 14 + 14) % 14 + 0.3;
        const x = W / 2 + (s.x + Math.sin(t * 0.6 + s.ph) * 0.15 - cx) * F / z;
        const y = H / 2 + (s.y + Math.cos(t * 0.5 + s.ph) * 0.12 - cy) * F / z;
        const r = Math.min(16, Math.max(0.6, s.r * F / z));
        if (inBox(boxes, x, y, r)) continue;
        ctx.globalAlpha = Math.max(0, Math.min(0.9, 1.3 - z / 11));
        if (s.k) {
          ctx.strokeStyle = '#7D8B6E'; ctx.lineWidth = Math.max(0.4, r * 0.07);
          for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2 + s.ph; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.8 - r * 0.4); ctx.stroke(); }
          ctx.fillStyle = '#8A5916'; ctx.beginPath(); ctx.arc(x, y + r * 0.2, Math.max(0.8, r * 0.14), 0, 7); ctx.fill();
        } else { ctx.fillStyle = '#D9BD2E'; ctx.beginPath(); ctx.arc(x, y, r * 0.35, 0, 7); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    });
  }

  // 2. Cut grass flies out of the zip behind the mower, rises, casts a shadow and lands
  const clipCv = hero.querySelector('[data-fx-clip]');
  if (clipCv) {
    const S = fitCanvas(clipCv);
    let bits = [], lastP = 0;
    loopWhile(hero, (dt) => {
      const { ctx, W, H } = S;
      const p = progress();
      const dp = Math.max(0, p - lastP); lastP = p;
      if (p < 0.4 && dp > 0) {
        const mr = mower.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        const ox = mr.left + mr.width / 2 - sr.left, oy = mr.bottom - sr.top;
        const n = Math.min(40, Math.round(dp * 2600));
        for (let i = 0; i < n; i++) bits.push({ x: ox + rnd(-12, 12), y: oy - rnd(0, 20), h: 0, vx: rnd(-160, 160), vy: rnd(-90, 30), vh: rnd(90, 210), a: rnd(0, 6), va: rnd(-9, 9), life: 0 });
      }
      ctx.clearRect(0, 0, W, H);
      bits = bits.filter((b) => b.life < 1.6);
      const boxes = textBoxes();
      for (const b of bits) {
        b.life += dt;
        if (b.h > 0 || b.vh > 0) { b.x += b.vx * dt; b.y += b.vy * dt; b.vh -= 420 * dt; b.h = Math.max(0, b.h + b.vh * dt); b.a += b.va * dt; if (b.h === 0) { b.vh = 0; b.vx = 0; b.vy = 0; } }
        const sz = 1 + b.h / 70, fade = Math.min(1, (1.6 - b.life) / 0.5);
        if (inBox(boxes, b.x, b.y - b.h, 10)) continue;
        ctx.globalAlpha = 0.25 * fade; ctx.fillStyle = '#1B2316'; ctx.fillRect(b.x + b.h * 0.25, b.y + b.h * 0.35, 6, 2);
        ctx.globalAlpha = fade; ctx.save(); ctx.translate(b.x, b.y - b.h); ctx.rotate(b.a);
        ctx.fillStyle = b.va > 0 ? '#9CCB5E' : '#6DB02E'; ctx.fillRect(-4 * sz, -1.2 * sz, 8 * sz, 2.4 * sz); ctx.restore();
      }
      ctx.globalAlpha = 1;
    });
  }

  // 3. Once, on arrival: a short low flight over the lawn, then it fades into the lawn seen from above
  const introCv = hero.querySelector('[data-fx-intro]');
  if (introCv && !reduce.matches && window.scrollY < 5) {
    const S = fitCanvas(introCv);
    const blades = Array.from({ length: window.innerWidth < 700 ? 420 : 850 }, () => ({ x: rnd(-7, 7), z: rnd(0, 26), h: rnd(0.18, 0.42), w: rnd(0.012, 0.025), c: ['#6DB02E', '#4A8C1E', '#9CCB5E', '#6DB02E'][Math.floor(rnd(0, 4))] }));
    let t = 0, cz = 0, done = false, raf = 0, last = 0;
    introCv.classList.add('is-on');
    const finish = () => {
      if (done) return; done = true; introCv.classList.remove('is-on');
      setTimeout(() => { cancelAnimationFrame(raf); introCv.remove(); }, 700);
      ['wheel', 'touchstart', 'keydown'].forEach((ev) => window.removeEventListener(ev, finish));
    };
    ['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, finish, { passive: true }));
    const frame = (now) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
      const { ctx, W, H } = S;
      // the camera rises as the flight ends, so the horizon slides up and the lawn fills the screen
      const rise = Math.max(0, Math.min(1, (t - 1.2) / 1.0));
      const hor = H * (0.42 - rise * 0.6 - py * 0.08);
      ctx.fillStyle = '#F1F4E6'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#D9BD2E'; ctx.beginPath(); ctx.arc(W * 0.8, hor - H * 0.14, Math.min(W, H) * 0.1, 0, 7); ctx.fill();
      ctx.fillStyle = '#2E6413'; ctx.fillRect(0, Math.max(0, hor), W, H);
      cz += dt * (3 + rise * 4);
      const F = W * 0.7, eye = 0.55 + rise * 2.5, depth = 26, cx = px * 3;
      const list = blades.map((b) => ({ b, z: ((b.z - cz) % depth + depth) % depth + 0.4 })).sort((a, c) => c.z - a.z);
      for (const { b, z } of list) {
        const bx = W / 2 + (b.x - cx) * F / z, by = hor + eye * F / z;
        if (bx < -40 || bx > W + 40 || by > H + 60) continue;
        const hh = b.h * F / z * (1 - rise * 0.7), sway = Math.sin(t * 2 + b.x * 1.3 + b.z) * hh * 0.25, w = Math.max(1, b.w * F / z);
        ctx.globalAlpha = Math.min(1, 1.4 - z / depth); ctx.fillStyle = b.c;
        ctx.beginPath(); ctx.moveTo(bx - w, by); ctx.quadraticCurveTo(bx + sway * 0.3, by - hh * 0.6, bx + sway, by - hh); ctx.quadraticCurveTo(bx + sway * 0.3, by - hh * 0.6, bx + w, by); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (t > 2.3) finish();
      if (!done || t < 3.2) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  } else if (introCv) { introCv.remove(); }

  // 4. Seasons in the air around the 3D garden: petals, droplets, leaves or snow, in front of it and behind it
  const backCv = document.querySelector('[data-fx-back]'), frontCv = document.querySelector('[data-fx-front]');
  if (backCv && frontCv && yearTile) {
    const B = fitCanvas(backCv), Fr = fitCanvas(frontCv);
    const look = {
      jaro: { cols: ['#D9BD2E', '#FFFFFF', '#F4D56A'], shape: 'flower', fall: 0.35 },
      leto: { cols: ['#4A8C1E', '#2E6413'], shape: 'drop', fall: 1.4 },
      podzim: { cols: ['#D9BD2E', '#8A5916', '#B8821E'], shape: 'leaf', fall: 0.45 },
      zima: { cols: ['#FFFFFF', '#E4EAEC'], shape: 'snow', fall: 0.25 }
    };
    const ps = Array.from({ length: 150 }, () => ({ x: rnd(-2.5, 2.5), y: rnd(-1.6, 1.6), z: rnd(1.2, 6), r: rnd(0.03, 0.07), a: rnd(0, 6), va: rnd(-2, 2), ph: rnd(0, 6), ci: Math.floor(rnd(0, 3)) }));
    let t = 0;
    const paint = (S, front, L, dt) => {
      const { ctx, W, H } = S; const F = W * 0.55;
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        if ((p.z < 3) !== front) continue;
        if (front) { p.y += dt * L.fall * (0.6 + p.r * 6); p.x += dt * (px * 1.2 + Math.sin(t + p.ph) * 0.2); p.a += dt * p.va; if (p.y > 1.6) { p.y = -1.6; p.x = rnd(-2.5, 2.5); } }
        const x = W / 2 + p.x * F / p.z, y = H / 2 + p.y * F / p.z, r = p.r * F / p.z;
        ctx.globalAlpha = Math.min(1, 1.5 - p.z / 6); ctx.fillStyle = L.cols[p.ci % L.cols.length];
        if (L.shape === 'flower') { for (let i = 0; i < 5; i++) { const an = i / 5 * 6.28 + p.a; ctx.beginPath(); ctx.arc(x + Math.cos(an) * r * 0.5, y + Math.sin(an) * r * 0.5, r * 0.38, 0, 7); ctx.fill(); } }
        else if (L.shape === 'drop') { ctx.beginPath(); ctx.ellipse(x, y, r * 0.25, r * 0.7, 0, 0, 7); ctx.fill(); }
        else if (L.shape === 'leaf') { ctx.save(); ctx.translate(x, y); ctx.rotate(p.a); ctx.scale(1, Math.abs(Math.sin(p.a * 1.3)) * 0.7 + 0.3); ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.5, 0, 0, 7); ctx.fill(); ctx.restore(); }
        else { ctx.strokeStyle = '#B9C6CA'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r * 0.35, 0, 7); ctx.fill(); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    };
    loopWhile(backCv, (dt) => {
      if (!backCv.offsetParent) return;
      t += dt;
      const L = look[yearTile.dataset.season] || look.jaro;
      // move the back particles too (they live in the same list; the front pass moves only the near ones)
      for (const p of ps) if (p.z >= 3) { p.y += dt * L.fall * (0.6 + p.r * 6); p.x += dt * (px * 1.2 + Math.sin(t + p.ph) * 0.2); p.a += dt * p.va; if (p.y > 1.6) { p.y = -1.6; p.x = rnd(-2.5, 2.5); } }
      paint(B, false, L, 0);
      paint(Fr, true, L, dt);
    });
  }
})();
