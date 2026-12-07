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

    const mowerY = Math.min(apex, H - 6) - mh;
    mower.style.transform = `translate(-50%, ${mowerY}px)`;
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
})();
