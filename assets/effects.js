/* Efeitos por categoria: flores, neve, visões e confetes. */
(() => {
  const layer = document.createElement('div');
  layer.id = 'fx-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  const progress = document.createElement('div');
  progress.className = 'scroll-progress';
  document.body.appendChild(progress);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const random = (min, max) => Math.random() * (max - min) + min;
  const leafSVG = `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor"><path d="M50 95 46 59 50 47 54 59Z"/><path d="M47 67 25 53 9 29 30 38 46 53Z"/><path d="M53 67 75 53 91 29 70 38 54 53Z"/><path d="M47 55 29 31 24 9 40 25 49 45Z"/><path d="M53 55 71 31 76 9 60 25 51 45Z"/><path d="M50 48 50 4 56 25 52 45Z"/></g></svg>`;

  function removeLater(el, delay, duration) {
    window.setTimeout(() => el.remove(), (delay + duration + 1.5) * 1000);
  }

  function spawn(type, count = 20, emoji = '✦') {
    if (reduced) return;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      const delay = random(0, 1.4);
      const duration = random(3.8, 7.2);
      el.className = `fx-particle fx-${type}`;
      el.style.left = `${random(-4, 100)}vw`;
      el.style.setProperty('--drift', `${random(-150, 150)}px`);
      el.style.setProperty('--spin', `${random(-620, 620)}deg`);
      el.style.setProperty('--dur', `${duration}s`);
      el.style.setProperty('--delay', `${delay}s`);
      if (type === 'leaf') {
        el.style.setProperty('--size', `${random(24, 54)}px`);
        el.innerHTML = leafSVG;
      } else if (type === 'snow') {
        el.style.setProperty('--size', `${random(10, 28)}px`);
        el.textContent = Math.random() > .25 ? '❄' : '✦';
      } else if (type === 'bubble') {
        el.style.setProperty('--size', `${random(10, 42)}px`);
      } else {
        el.style.setProperty('--size', `${random(18, 42)}px`);
        el.textContent = emoji;
      }
      layer.appendChild(el);
      removeLater(el, delay, duration);
    }
  }

  function vision() {
    if (reduced) return;
    layer.querySelector('.vision-fx')?.remove();
    const el = document.createElement('div');
    el.className = 'vision-fx';
    el.innerHTML = '<div class="vision-core"></div><div class="vision-ring"></div><div class="vision-ring"></div><div class="vision-ring"></div><div class="vision-ring"></div><div class="vision-word">Visão<br>LSD</div>';
    layer.appendChild(el);
    document.body.classList.add('vision-active');
    window.setTimeout(() => {
      el.remove();
      document.body.classList.remove('vision-active');
    }, 5400);
  }

  function trigger(category) {
    document.body.dataset.category = category;
    if (category === 'flor') spawn('leaf', 26);
    else if (category === 'ice') spawn('snow', 82);
    else if (category === 'lsd') vision();
    else if (category === 'md' || category === 'mda') spawn('bubble', 28);
    else if (category === 'dry') spawn('emoji', 20, '🍫');
    else if (['balas', 'mdma', 'grg'].includes(category)) spawn('emoji', 30, '🍬');
    else if (category === 'pod') spawn('emoji', 20, '💨');
    else spawn('emoji', 14, '✦');
  }

  // A ação existente de filtro/modal já foi executada quando este listener chega.
  document.addEventListener('click', event => {
    const chip = event.target.closest('[data-category]');
    if (chip) trigger(chip.dataset.category);
    const quick = event.target.closest('[data-quick]');
    if (quick) {
      const id = quick.dataset.quick;
      const raw = id.split('_')[0];
      trigger(raw === 'mda' ? 'md' : raw);
    }
  });

  // Orbs ambiente e progresso de leitura.
  ['a', 'b', 'c'].forEach(letter => {
    const orb = document.createElement('div');
    orb.className = `ambient-orb orb-${letter}`;
    document.body.appendChild(orb);
  });
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  };
  addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  if (matchMedia('(pointer:fine)').matches && !reduced) {
    const cursor = document.createElement('div');
    cursor.className = 'cursor-glow';
    document.body.appendChild(cursor);
    addEventListener('mousemove', event => {
      cursor.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0)`;
    }, { passive: true });
  }
})();
