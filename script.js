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
  const lineA = names.querySelector('.names__line--a');
  const lineB = names.querySelector('[data-line-b]');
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

  let dropW = [];
  let keepW = [];
  let lineH = 0;
  let ticking = false;
  let isStatic = false;

  function measure() {
    drops.forEach((d) => { d.style.maxWidth = ''; });
    dropW = drops.map((d) => d.scrollWidth);
    keepW = keeps.map((k) => k.getBoundingClientRect().width);
    lineH = lineA.getBoundingClientRect().height;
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
    const topH = top ? top.offsetHeight : 0;
    const start = topH + mh + 12;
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
    // 4. Only "Po" and "Seky" stay and snap together.
    const merge = ease(phase(p, 0.62, 0.14));
    drops.forEach((d, i) => {
      d.style.maxWidth = `${dropW[i] * (1 - merge)}px`;
      d.style.opacity = String(1 - clamp(merge * 1.6));
    });
    const wA = keepW[0] || 0;
    const wB = keepW[1] || 0;
    lineA.style.transform = `translateX(${-merge * wB / 2}px)`;
    lineB.style.transform = `translate(${merge * wA / 2}px, ${-merge * lineH}px)`;
    // 5. The joined word becomes the logo.
    const logo = phase(p, 0.83, 0.07);
    names.style.opacity = String(show * (1 - phase(p, 0.79, 0.05)));
    names.style.transform = `translateY(calc(-50% + ${(1 - show) * 24}px))`;
    lockup.style.opacity = String(logo);
    lockup.style.transform = `translateY(-50%) scale(${0.94 + 0.06 * logo})`;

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
