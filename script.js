(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  // 12:00 PM East Africa Time, independent of the visitor's timezone
  const WEDDING_TIME = Date.parse('2027-01-17T12:00:00+03:00');

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const byId = (id) => document.getElementById(id);
  const random = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reducedMotion ? 0 : ms));

  const setVars = (el, vars) => {
    for (const [name, value] of Object.entries(vars)) el.style.setProperty(`--${name}`, value);
  };

  const ornament = (symbol) => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', `#${symbol}`);
    svg.append(use);
    return svg;
  };

  /* ---------- Falling flowers ---------- */
  const petalLayer = byId('petals');
  const TINTS = ['#E3D2B4', '#EFE3CD', '#DCC190', '#F3E8D3', '#D6B779', '#C9AA6C'];

  const shapePetal = (petal) => {
    const isFlower = petal.dataset.kind === 'flower';
    const size = isFlower ? random(20, 32) : random(11, 24);
    const turn = random(60, 220) * pick([-1, 1]);
    const start = random(0, 360);
    setVars(petal, {
      x: `${random(-8, 102)}%`,
      size: `${size}px`,
      drift: `${random(-16, 22)}vw`,
      swing: `${random(8, 34)}px`,
      r0: `${start}deg`,
      r1: `${start + turn}deg`,
      tilt: isFlower ? '25deg' : `${random(20, 70)}deg`,
      alpha: random(.6, .95),
      tint: pick(TINTS)
    });
  };

  const createPetals = () => {
    const small = innerWidth < 700;
    const count = reducedMotion ? 10 : small ? 18 : 32;
    const motes = reducedMotion ? 6 : small ? 9 : 18;

    for (let i = 0; i < count; i++) {
      const petal = document.createElement('div');
      petal.className = 'petal';
      petal.dataset.kind = i % 6 === 0 ? 'flower' : 'petal';
      petal.append(ornament(petal.dataset.kind === 'flower' ? 'flower' : pick(['petal-a', 'petal-b', 'petal-c'])));
      shapePetal(petal);
      setVars(petal, {
        y: `${random(0, 95)}%`,
        fall: `${random(11, 23)}s`,
        sway: `${random(2.8, 5.5)}s`,
        delay: `${1 + i * (small ? .8 : .5) + random(0, .8)}s`
      });
      petal.addEventListener('animationiteration', (event) => {
        if (event.target === petal) shapePetal(petal);
      });
      petalLayer.append(petal);
    }

    for (let i = 0; i < motes; i++) {
      const mote = document.createElement('div');
      mote.className = 'mote';
      setVars(mote, {
        x: `${random(2, 98)}%`,
        y: `${random(10, 98)}%`,
        size: `${random(5, 11)}px`,
        drift: `${random(-30, 30)}px`,
        fall: `${random(5, 10)}s`,
        delay: `${.4 + random(0, 5)}s`
      });
      petalLayer.append(mote);
    }
  };

  /* ---------- Arched frames, drawn to each card's real size ---------- */
  const archPath = (w, h, inset) => {
    const rise = Math.min(w * .46, 290);
    const x = (ratio) => (inset + ratio * (w - inset * 2)).toFixed(1);
    const y = (ratio) => (inset * 1.4 + ratio * rise).toFixed(1);
    return `M${x(0)} ${h - inset}V${y(1)}`
      + `C${x(0)} ${y(.66)} ${x(.17)} ${y(.44)} ${x(.35)} ${y(.26)}`
      + `C${x(.44)} ${y(.17)} ${x(.48)} ${y(.1)} ${x(.5)} ${y(0)}`
      + `C${x(.52)} ${y(.1)} ${x(.56)} ${y(.17)} ${x(.65)} ${y(.26)}`
      + `C${x(.83)} ${y(.44)} ${x(1)} ${y(.66)} ${x(1)} ${y(1)}V${h - inset}Z`;
  };

  const FRAME_LINES = [
    { inset: 1, fill: 'url(#paper)', 'fill-opacity': .55, stroke: '#B89555', 'stroke-width': 2 },
    { inset: 1, fill: 'url(#girih)', opacity: .3 },
    { inset: 17, fill: '#FFFDF8', 'fill-opacity': .5, stroke: '#C6A262', 'stroke-width': 1.4 },
    { inset: 23, fill: 'none', stroke: '#B89555', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-dasharray': '.1 6' }
  ];

  const frameCard = (card) => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.classList.add('arch-frame');
    svg.setAttribute('aria-hidden', 'true');
    const paths = FRAME_LINES.map(({ inset, ...attributes }) => {
      const path = document.createElementNS(SVG_NS, 'path');
      for (const [name, value] of Object.entries(attributes)) path.setAttribute(name, value);
      svg.append(path);
      return { path, inset };
    });
    card.prepend(svg);
    new ResizeObserver(() => {
      const { offsetWidth: w, offsetHeight: h } = card;
      if (w) paths.forEach(({ path, inset }) => path.setAttribute('d', archPath(w, h, inset)));
    }).observe(card);
  };

  /* ---------- Scroll reveal ---------- */
  const revealOnScroll = () => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }, { threshold: .12 });
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
  };

  /* ---------- Opening sequence ---------- */
  const opening = byId('opening');
  let opened = false;

  const burstSeal = () => {
    if (reducedMotion) return;
    const seal = opening.querySelector('.env-seal');
    for (let i = 0; i < 18; i++) {
      const spark = document.createElement('i');
      spark.className = 'spark';
      seal.append(spark);
      const angle = random(0, Math.PI * 2);
      const reach = random(40, 120);
      spark.animate([
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach + 20}px) scale(.2)`, opacity: 0 }
      ], { duration: random(800, 1500), easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' });
    }
  };

  const openInvitation = async () => {
    if (opened) return;
    opened = true;

    opening.classList.add('is-breaking');
    burstSeal();
    await wait(850);
    opening.classList.add('is-open');
    await wait(1150);
    opening.classList.add('is-rising');
    await wait(1700);
    opening.classList.add('is-entering');
    await wait(1700);

    document.body.classList.remove('is-sealed');
    scrollTo(0, 0);
    opening.classList.add('is-leaving');
    byId('couple').focus({ preventScroll: true });
    revealOnScroll();
    await wait(1500);
    opening.remove();
  };

  /* ---------- Countdown ---------- */
  const timer = byId('timer');
  const numbers = Object.fromEntries(
    [...timer.querySelectorAll('.num')].map((el) => [el.dataset.unit, el])
  );

  const showNumber = (el, value) => {
    const text = String(value).padStart(2, '0');
    if (el.textContent === text) return;
    el.textContent = text;
    if (!reducedMotion) {
      el.animate([
        { transform: 'translateY(-22%)', opacity: 0 },
        { transform: 'none', opacity: 1 }
      ], { duration: 520, easing: 'cubic-bezier(.22,.7,.25,1)' });
    }
  };

  const celebrate = () => {
    if (reducedMotion) return;
    const blooms = byId('finale').querySelector('.finale-blooms');
    for (let i = 0; i < 26; i++) {
      const bloom = ornament(i % 3 ? 'flower' : 'khatam');
      const angle = (i / 26) * Math.PI * 2;
      setVars(bloom, {
        size: `${random(18, 46)}px`,
        dx: `${Math.cos(angle) * random(110, 340)}px`,
        dy: `${Math.sin(angle) * random(70, 190)}px`,
        r1: `${random(-200, 200)}deg`,
        delay: `${random(0, 1.2)}s`
      });
      blooms.append(bloom);
    }
  };

  // Hold the celebration until the guest can actually see it
  const finishCountdown = () => {
    timer.hidden = true;
    byId('countdown-title').hidden = true;
    byId('finale').hidden = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      celebrate();
    }, { threshold: .4 });
    observer.observe(byId('finale'));
  };

  const tick = () => {
    const remaining = WEDDING_TIME - Date.now();
    if (remaining <= 0) return finishCountdown();
    const seconds = Math.ceil(remaining / 1000);
    showNumber(numbers.days, Math.floor(seconds / 86400));
    showNumber(numbers.hours, Math.floor(seconds / 3600) % 24);
    showNumber(numbers.minutes, Math.floor(seconds / 60) % 60);
    showNumber(numbers.seconds, seconds % 60);
    setTimeout(tick, remaining % 1000 || 1000);
  };

  /* ---------- Back to top ---------- */
  const toTop = byId('toTop');
  addEventListener('scroll', () => toTop.classList.toggle('is-shown', scrollY > innerHeight * .8), { passive: true });
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }));

  /* ---------- Start ---------- */
  history.scrollRestoration = 'manual';
  document.body.classList.add('is-sealed');
  createPetals();
  document.querySelectorAll('[data-arch]').forEach(frameCard);
  byId('openBtn').addEventListener('click', openInvitation);
  byId('envelope').addEventListener('click', openInvitation);
  tick();
})();
