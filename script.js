'use strict';

// Utilities
const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => Array.from(r.querySelectorAll(s));

// Year
(function updateYear() {
  const y = new Date().getFullYear();
  const el = qs('#year');
  if (el) el.textContent = y;
})();

// Prefers reduced motion
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Intersection reveal
(function revealOnScroll() {
  const targets = [
    ...qsa('.section-head'),
    ...qsa('.card'),
    ...qsa('.step'),
    ...qsa('.cta-band-inner'),
    ...qsa('.stat'),
    ...qsa('.work-card'),
    ...qsa('.logo')
  ];
  targets.forEach(el => el.classList.add('reveal'));

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in-view');
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  targets.forEach(el => io.observe(el));
})();

// Stats counters
(function counters() {
  const counters = qsa('.counter');
  if (!counters.length) return;

  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  const animateCounter = (el) => {
    const target = parseInt(el.getAttribute('data-target') || '0', 10);
    if (!Number.isFinite(target)) return;
    const duration = 1200;
    const startTime = performance.now();

    const tick = (now) => {
      const p = Math.min(1, (now - startTime) / duration);
      const val = Math.round(easeOut(p) * target);
      el.textContent = val.toString();
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        animateCounter(e.target);
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.4 });

  counters.forEach(c => io.observe(c));
})();

// Tilt cards
(function tiltCards() {
  const cards = qsa('.tilt');
  const maxTilt = 10; // degrees

  const onMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const x = (e.clientX - cx) / (rect.width / 2);
    const y = (e.clientY - cy) / (rect.height / 2);
    const rx = (+y * maxTilt).toFixed(2);
    const ry = (-x * maxTilt).toFixed(2);
    card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  };

  const reset = (card) => {
    card.style.transform = 'rotateX(0deg) rotateY(0deg)';
  };

  cards.forEach(card => {
    if (REDUCED_MOTION) return;
    card.addEventListener('mousemove', onMove);
    card.addEventListener('mouseleave', () => reset(card));
    card.addEventListener('blur', () => reset(card));
    card.addEventListener('focus', () => card.classList.add('in-view'));
  });
})();

// Parallax hero text
(function parallaxTitle() {
  const title = qs('.title-3d');
  if (!title || REDUCED_MOTION) return;
  let raf = null;
  let targetX = 0, targetY = 0, x = 0, y = 0;

  const onMove = (e) => {
    const { innerWidth: w, innerHeight: h } = window;
    targetX = (e.clientX / w - 0.5) * 12;
    targetY = (e.clientY / h - 0.5) * 12;
    if (!raf) loop();
  };

  const loop = () => {
    x += (targetX - x) * 0.08;
    y += (targetY - y) * 0.08;
    title.style.transform = `translate3d(0,0,0) rotateX(${y}deg) rotateY(${x}deg)`;
    raf = Math.abs(targetX - x) < 0.01 && Math.abs(targetY - y) < 0.01 ? null : requestAnimationFrame(loop);
  };

  window.addEventListener('mousemove', onMove);
})();

// Three.js animated background
(function threeBackground() {
  const canvas = qs('#bg-canvas');
  if (!canvas) return;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(0, 0, 8);

  // Lights
  const light1 = new THREE.DirectionalLight(0xffe2cc, 0.8); // warm key light
  light1.position.set(2, 3, 4);
  scene.add(light1);
  const light2 = new THREE.DirectionalLight(0xdbe2ea, 0.6); // cool fill
  light2.position.set(-3, -2, -4);
  scene.add(light2);

  // Floating wireframe orb
  const orbGeo = new THREE.IcosahedronGeometry(2.2, 2);
  const orbMat = new THREE.MeshPhongMaterial({ color: 0xe63946, emissive: 0x5e1016, shininess: 40, wireframe: true, transparent: true, opacity: 0.22 });
  const orb = new THREE.Mesh(orbGeo, orbMat);
  scene.add(orb);

  // Particles
  const COUNT = 380;
  const positions = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * 20;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 18;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({ color: 0x9b9b9b, size: 0.03, transparent: true, opacity: 0.55 });
  const points = new THREE.Points(pGeo, pMat);
  scene.add(points);

  const clock = new THREE.Clock();

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  let rafId;
  function animate() {
    const t = clock.getElapsedTime();
    orb.rotation.x = t * 0.15;
    orb.rotation.y = t * 0.22;
    orb.position.y = Math.sin(t * 0.8) * 0.3;

    points.rotation.y = t * 0.02;

    // Gentle camera sway
    camera.position.x = Math.sin(t * 0.2) * 0.3;
    camera.position.y = Math.cos(t * 0.25) * 0.2;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  }

  if (!REDUCED_MOTION) animate();

  // Pause when tab inactive
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!REDUCED_MOTION) {
      animate();
    }
  });
})();
