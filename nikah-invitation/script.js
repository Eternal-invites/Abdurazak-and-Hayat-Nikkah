(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------------
     Countdown
     Africa/Addis_Ababa is UTC+03:00 all year (no daylight saving), so an
     explicit offset fixes the exact instant whatever the visitor's timezone.
     ------------------------------------------------------------------------ */
  const EVENT_TIME = Date.parse('2027-01-17T12:00:00+03:00');
  const EVENT_DAY_END = Date.parse('2027-01-18T00:00:00+03:00');

  const grid = document.querySelector('.countdown__grid');
  const today = document.querySelector('.countdown__today');
  const units = Object.fromEntries(
    [...grid.querySelectorAll('[data-unit]')].map(el => [el.dataset.unit, el])
  );

  // Swap a number, letting the old one slide out as the new one slides in
  function setNumber(el, value, animate) {
    const text = String(value).padStart(2, '0');
    const current = el.lastElementChild;
    if (current.textContent === text) return;

    const next = document.createElement('span');
    next.textContent = text;
    if (!animate || reducedMotion.matches) {
      el.replaceChildren(next);
      return;
    }
    next.className = 'is-in';
    current.className = 'is-out';
    current.setAttribute('aria-hidden', 'true');
    el.replaceChildren(current, next);
  }

  function tick(animate = true) {
    const now = Date.now();
    // Clamped at zero, so negative values can never be shown
    const left = Math.max(0, Math.ceil((EVENT_TIME - now) / 1000));

    setNumber(units.days, Math.floor(left / 86400), animate);
    setNumber(units.hours, Math.floor(left / 3600) % 24, animate);
    setNumber(units.minutes, Math.floor(left / 60) % 60, animate);
    setNumber(units.seconds, left % 60, animate);

    // The message replaces the timer from noon until the end of the wedding day
    const isToday = left === 0 && now < EVENT_DAY_END;
    grid.hidden = isToday;
    today.hidden = !isToday;

    // Re-align with the clock on every tick so the timer never drifts
    if (now < EVENT_DAY_END) setTimeout(tick, 1000 - (now % 1000));
  }
  tick(false);

  /* ------------------------------------------------------------------------
     Reveal on scroll: each element animates once, then stays visible
     ------------------------------------------------------------------------ */
  const revealables = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('is-visible');
        observer.unobserve(target);
      }
    }, { rootMargin: '0px 0px -6% 0px' });
    revealables.forEach(el => observer.observe(el));
  } else {
    revealables.forEach(el => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     Gold particles: a few slow motes behind the text
     ------------------------------------------------------------------------ */
  const canvas = document.querySelector('.particles');
  const ctx = canvas.getContext('2d');
  let width, height, motes = [], frame = 0;

  const random = (min, max) => min + Math.random() * (max - min);

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = Math.round(Math.min(46, 16 + width / 40));
    while (motes.length < count) {
      motes.push({
        x: Math.random(), y: Math.random(),
        r: random(.6, 1.9), speed: random(4, 11),
        phase: random(0, Math.PI * 2), glow: random(.25, .7)
      });
    }
    motes.length = count;
  }

  let last = 0;
  function draw(time) {
    const dt = Math.min(time - last, 50) / 1000;
    last = time;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#B8914F';
    for (const m of motes) {
      m.y -= (m.speed * dt) / height;
      if (m.y < -.02) { m.y = 1.02; m.x = Math.random(); }
      const x = m.x * width + Math.sin(time / 4000 + m.phase) * 14;
      ctx.globalAlpha = m.glow * (.55 + .45 * Math.sin(time / 1800 + m.phase));
      ctx.beginPath();
      ctx.arc(x, m.y * height, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = requestAnimationFrame(draw);
  }

  // Runs only while the page is visible and motion is welcome
  function updateParticles() {
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, width, height);
    if (!document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(draw);
  }

  resize();
  updateParticles();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', updateParticles);
  reducedMotion.addEventListener('change', updateParticles);
})();
