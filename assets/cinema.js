/* Experience cinematográfica: cena 3D, scroll, som e transições. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;

  // Entrada cinematográfica.
  if (!reduced) {
    const intro = document.createElement('div');
    intro.className = 'cinema-intro';
    intro.innerHTML = '<div class="cinema-intro-inner"><div class="cinema-intro-brand">Zenda <span>Ya</span></div><div class="cinema-intro-line"><i></i></div></div>';
    body.appendChild(intro);
    setTimeout(() => intro.remove(), 2300);
  }

  const vignette = document.createElement('div');
  vignette.className = 'cinema-vignette';
  const grain = document.createElement('div');
  grain.className = 'cinema-grain';
  const scanlines = document.createElement('div');
  scanlines.className = 'cinema-scanlines';
  body.append(vignette, grain, scanlines);

  // Revelação das seções durante o scroll.
  const sections = [...document.querySelectorAll('main > section')].filter(s => !s.classList.contains('hero') && !s.classList.contains('ticker'));
  sections.forEach(s => s.classList.add('cinema-reveal'));
  if ('IntersectionObserver' in window && !reduced) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    sections.forEach(s => observer.observe(s));
  } else sections.forEach(s => s.classList.add('is-visible'));

  // HUD discreto de cinema.
  const hud = document.createElement('div');
  hud.className = 'cinema-hud';
  hud.innerHTML = '<span>Zenda Ya / experiência imersiva</span><b id="cinemaChapter">01 / início</b>';
  body.appendChild(hud);
  const chapter = hud.querySelector('#cinemaChapter');
  const chapterSections = [...document.querySelectorAll('main > section[id]')];
  const updateHud = () => {
    const marker = scrollY + innerHeight * .42;
    let current = chapterSections[0];
    chapterSections.forEach(section => { if (section.offsetTop <= marker) current = section; });
    if (current) chapter.textContent = String(chapterSections.indexOf(current) + 1).padStart(2, '0') + ' / ' + (current.id || 'explore');
  };
  addEventListener('scroll', updateHud, { passive: true });
  updateHud();

  // Som ambiente opcional, gerado no navegador sem arquivo externo.
  const sound = document.createElement('button');
  sound.className = 'cinema-sound';
  sound.type = 'button';
  sound.setAttribute('aria-label', 'Ativar som ambiente');
  sound.setAttribute('aria-pressed', 'false');
  sound.innerHTML = '<span class="sound-bars"><i></i><i></i><i></i><i></i></span><span>Som</span>';
  body.appendChild(sound);
  let audioCtx, master;
  const ensureAudio = () => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audioCtx = new AudioContext();
    master = audioCtx.createGain();
    master.gain.value = 0;
    master.connect(audioCtx.destination);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(master);
    [55, 82.41, 110].forEach((frequency, index) => {
      const oscillator = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      oscillator.type = index === 2 ? 'triangle' : 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.value = index === 2 ? .07 : .14;
      oscillator.connect(gain);
      gain.connect(filter);
      oscillator.start();
    });
    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    lfo.frequency.value = .08;
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
  };
  sound.addEventListener('click', async () => {
    if (!audioCtx) ensureAudio();
    if (!audioCtx) return;
    await audioCtx.resume();
    const active = !sound.classList.contains('active');
    sound.classList.toggle('active', active);
    sound.setAttribute('aria-pressed', String(active));
    sound.setAttribute('aria-label', active ? 'Desativar som ambiente' : 'Ativar som ambiente');
    master.gain.cancelScheduledValues(audioCtx.currentTime);
    master.gain.setValueAtTime(master.gain.value, audioCtx.currentTime);
    master.gain.linearRampToValueAtTime(active ? .045 : 0, audioCtx.currentTime + .8);
  });

  // Cena WebGL. Se o Three.js não estiver disponível, o layout continua funcionando.
  if (!window.THREE) return;
  let renderer, scene, camera, group, knot, wire, ringA, ringB, particles, lightPink;
  let baseX = 0, baseY = 0;
  const mouse = { x: 0, y: 0 };
  const targetColor = new THREE.Color(0xff4fa3);
  const targetEmissive = new THREE.Color(0x5b174d);
  const targetLight = new THREE.Color(0xff4fa3);
  const moods = {
    flor: { color: 0xa8f56a, emissive: 0x1c4d2a, light: 0x7de7ff },
    ice: { color: 0x7de7ff, emissive: 0x173c5b, light: 0xd5fbff },
    lsd: { color: 0xff4fd8, emissive: 0x4b1d78, light: 0xf6ff6a },
    md: { color: 0xb69cff, emissive: 0x3b1d5c, light: 0xff4fa3 },
    dry: { color: 0xff9b62, emissive: 0x5b2d1d, light: 0xf6ff6a }
  };

  const setMood = category => {
    const mood = moods[category] || moods.lsd;
    targetColor.setHex(mood.color);
    targetEmissive.setHex(mood.emissive);
    targetLight.setHex(mood.light);
    const flash = document.createElement('div');
    flash.className = 'cinema-flash';
    body.appendChild(flash);
    setTimeout(() => flash.remove(), 900);
  };
  document.addEventListener('click', event => {
    const chip = event.target.closest('[data-category]');
    const quick = event.target.closest('[data-quick]');
    if (chip) setMood(chip.dataset.category);
    if (quick) {
      const raw = quick.dataset.quick.split('_')[0];
      setMood(raw === 'mda' ? 'md' : raw);
    }
  });

  try {
    const canvas = document.createElement('canvas');
    canvas.id = 'cinema-canvas';
    body.appendChild(canvas);
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x09070d, .045);
    camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, .1, 100);
    camera.position.set(0, 0, 7);
    group = new THREE.Group();
    scene.add(group);

    const material = new THREE.MeshStandardMaterial({ color: 0xff4fa3, emissive: 0x5b174d, emissiveIntensity: .55, metalness: .75, roughness: .18 });
    knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.05, .32, 180, 24, 2, 3), material);
    group.add(knot);
    wire = new THREE.Mesh(new THREE.TorusKnotGeometry(1.09, .34, 100, 12, 2, 3), new THREE.MeshBasicMaterial({ color: 0xb69cff, wireframe: true, transparent: true, opacity: .16 }));
    group.add(wire);
    ringA = new THREE.Mesh(new THREE.TorusGeometry(1.75, .012, 8, 120), new THREE.MeshBasicMaterial({ color: 0x7de7ff, transparent: true, opacity: .55 }));
    ringA.rotation.x = 1.1;
    group.add(ringA);
    ringB = new THREE.Mesh(new THREE.TorusGeometry(2.15, .009, 8, 120), new THREE.MeshBasicMaterial({ color: 0xff4fa3, transparent: true, opacity: .38 }));
    ringB.rotation.y = 1.2;
    group.add(ringB);

    const positions = [];
    for (let i = 0; i < 650; i++) positions.push((Math.random() - .5) * 18, (Math.random() - .5) * 12, (Math.random() - .5) * 12 - 2);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    particles = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xb69cff, size: .035, transparent: true, opacity: .65, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(particles);

    scene.add(new THREE.AmbientLight(0xffffff, .35));
    lightPink = new THREE.PointLight(0xff4fa3, 1.4, 24);
    lightPink.position.set(3, 2, 4);
    scene.add(lightPink);
    const lightCyan = new THREE.PointLight(0x7de7ff, .9, 22);
    lightCyan.position.set(-3, -2, 3);
    scene.add(lightCyan);
    const lightViolet = new THREE.PointLight(0xb69cff, .8, 20);
    lightViolet.position.set(0, 3, -2);
    scene.add(lightViolet);

    const layout = () => {
      const mobile = innerWidth < 800;
      baseX = mobile ? 0 : 1.65;
      baseY = mobile ? -1.1 : 0;
      group.position.set(baseX, baseY, 0);
      group.scale.setScalar(mobile ? .72 : 1);
      camera.position.z = mobile ? 8 : 7;
    };
    const resize = () => {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
      layout();
    };
    addEventListener('resize', resize);
    addEventListener('mousemove', event => {
      mouse.x = event.clientX / innerWidth - .5;
      mouse.y = event.clientY / innerHeight - .5;
    }, { passive: true });
    layout();

    const clock = new THREE.Clock();
    let firstFrame = true;
    const animate = () => {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const scroll = scrollY || 0;
      group.rotation.x += ((t * .08 + mouse.y * .45 + scroll * .00045) - group.rotation.x) * .035;
      group.rotation.y += ((t * .12 + mouse.x * .65 + scroll * .0007) - group.rotation.y) * .035;
      group.position.y = baseY + Math.sin(scroll * .0012) * .18;
      knot.rotation.y = t * .22;
      wire.rotation.y = -t * .16;
      ringA.rotation.z = t * .1;
      ringB.rotation.z = -t * .08;
      particles.rotation.y = t * .01;
      particles.rotation.x = mouse.y * .1;
      camera.position.x += (mouse.x * .35 - camera.position.x) * .03;
      camera.position.y += (-mouse.y * .25 - camera.position.y) * .03;
      camera.lookAt(0, 0, 0);
      knot.material.color.lerp(targetColor, .035);
      knot.material.emissive.lerp(targetEmissive, .035);
      lightPink.color.lerp(targetLight, .035);
      renderer.render(scene, camera);
      if (firstFrame) {
        canvas.classList.add('ready');
        firstFrame = false;
      }
    };
    if (reduced) {
      renderer.render(scene, camera);
      canvas.classList.add('ready');
    } else animate();
  } catch (error) {
    const canvas = document.querySelector('#cinema-canvas');
    if (canvas) canvas.remove();
  }
})();
