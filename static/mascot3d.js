/* NagarSeva 3D mascots: Civi (blue owl) and Groot, built procedurally with Three.js (loaded from a CDN).
   Exposes window.M3D.html(kind, mood, opts) -> markup for a <canvas class="m3d">. A single shared WebGL renderer draws every
   mascot on the page into its own 2D canvas, so any number of them cost one GL context. If Three.js or WebGL is unavailable
   this file does nothing, M3D stays undefined, and shared.js falls back to the original 2D art. */
(function () {
  if (!window.THREE) return;
  const T = THREE;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new T.WebGLRenderer({ alpha: true, antialias: true }); } catch (e) { return; }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(1);

  const SPH = new T.SphereGeometry(1, 36, 28);
  const mat = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0 }, o));
  const put = (m, x, y, z) => { m.position.set(x || 0, y || 0, z || 0); return m; };
  const ell = (rx, ry, rz, material, x, y, z) => { const m = put(new T.Mesh(SPH, material), x, y, z); m.scale.set(rx, ry, rz); return m; };
  const cyl = (rt, rb, h, material, x, y, z) => put(new T.Mesh(new T.CylinderGeometry(rt, rb, h, 16), material), x, y, z);
  const cone = (r, h, material, x, y, z, seg) => put(new T.Mesh(new T.ConeGeometry(r, h, seg || 16), material), x, y, z);
  const lights = scene => {
    scene.add(new T.HemisphereLight(0xffffff, 0x8a97b0, 0.85));
    const key = new T.DirectionalLight(0xffffff, 0.95); key.position.set(2.5, 3.5, 5); scene.add(key);
    const rim = new T.DirectionalLight(0x9ad0ff, 0.45); rim.position.set(-3, 2, -3); scene.add(rim);
  };

  function barkTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'); x.fillStyle = '#b8814f'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 110; i++) {
      const dark = i % 3 !== 0; let px = Math.random() * 256;
      x.strokeStyle = dark ? `rgba(${70 + Math.random() * 30 | 0},${38 + Math.random() * 20 | 0},20,${0.25 + Math.random() * 0.4})` : `rgba(235,190,130,${0.15 + Math.random() * 0.25})`;
      x.lineWidth = 1 + Math.random() * 3; x.beginPath(); x.moveTo(px, 0);
      for (let y = 0; y <= 256; y += 16) { px += (Math.random() - 0.5) * 9; x.lineTo(px, y); }
      x.stroke();
    }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }

  /* ---------------- Groot ---------------- */
  const GM = {   // tint, eye openness, brow angle (+ = inner ends up), mouth, head droop, arm angles (L, R), extras
    HAPPY:   { tint: 0xffffff, eye: 1,    brow: 0.15,  mouth: 'smile', droop: 0,    arm: [0.5, 0.5] },
    BORED:   { tint: 0xd2d2d2, eye: 0.42, brow: 0,     mouth: 'flat',  droop: 0.32, arm: [0.15, 0.15] },
    MISSED:  { tint: 0xfff0f0, eye: 1.18, brow: 0.3,   mouth: 'smile', droop: 0,    arm: [2.4, 2.4] },
    ANNOYED: { tint: 0xff8f78, eye: 0.7,  brow: -0.5,  mouth: 'frown', droop: 0.05, arm: [0.2, 0.2] },
    NEUTRAL: { tint: 0xf4f4f4, eye: 0.95, brow: 0,     mouth: 'flat',  droop: 0,    arm: [0.3, 0.3] },
    SAD:     { tint: 0xb9bccc, eye: 1.05, brow: 0.45,  mouth: 'frown', droop: 0.22, arm: [0.1, 0.1], tear: true },
    SCARED:  { tint: 0xd8e2ec, eye: 1.3,  brow: 0.5,   mouth: 'open',  droop: 0,    arm: [1.5, 1.5], sweat: true }
  };

  function buildGroot() {
    const scene = new T.Scene(), root = new T.Group(); scene.add(root); lights(scene);
    const tex = barkTexture();
    const bark = mat(0xffffff, { map: tex, bumpMap: tex, bumpScale: 0.9, roughness: 0.85 });
    const darkBark = mat(0x4a2e1a, { roughness: 0.9 }), green = mat(0x86b83f, { roughness: 0.75 });
    const head = new T.Group(); root.add(head);
    head.add(ell(1, 1.08, 0.95, bark));
    for (const s of [-1, 1]) head.add(ell(0.17, 0.26, 0.17, bark, s * 0.97, -0.05, 0));       // ears
    for (let i = 0; i < 7; i++) {                                                          // leafy crown
      const a = (i / 7) * Math.PI * 2 + 0.4, h = 0.8 + 0.45 * Math.abs(Math.sin(i * 2.1));
      const sp = new T.Group(); sp.position.set(Math.cos(a) * 0.55, 0.88, Math.sin(a) * 0.42 - 0.05);
      sp.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      sp.add(cone(0.26, h, bark, 0, h / 2, 0, 7), cone(0.112, h * 0.42, green, 0, h - h * 0.21, 0, 7));
      head.add(sp);
    }
    const eyes = [], brows = [], mouths = {};
    for (const s of [-1, 1]) {
      const eye = new T.Group(); eye.position.set(s * 0.4, 0.02, 0.78);
      eye.add(ell(0.27, 0.31, 0.2, mat(0x120a08, { roughness: 0.12, metalness: 0.15 })));
      eye.add(ell(0.17, 0.21, 0.06, mat(0x4a2a1a, { roughness: 0.2 }), 0, 0, 0.16));
      eye.add(ell(0.065, 0.065, 0.05, mat(0xffffff, { roughness: 0.05 }), 0.08, 0.1, 0.2), ell(0.03, 0.03, 0.03, mat(0xffffff, { roughness: 0.05 }), -0.07, -0.08, 0.2));
      head.add(eye); eyes.push(eye);
      const br = cyl(0.04, 0.04, 0.38, darkBark, s * 0.4, 0.45, 0.8); br.rotation.z = Math.PI / 2; head.add(br); brows.push([br, s]);
    }
    const my = -0.4, dk = mat(0x3a2012, { roughness: 0.6 });
    const smile = new T.Mesh(new T.TorusGeometry(0.17, 0.035, 8, 24, Math.PI), dk); smile.rotation.z = Math.PI; put(smile, 0, my + 0.1, 0.88);
    const frown = new T.Mesh(new T.TorusGeometry(0.15, 0.035, 8, 24, Math.PI), dk); put(frown, 0, my - 0.05, 0.88);
    const flat = cyl(0.035, 0.035, 0.24, dk, 0, my, 0.88); flat.rotation.z = Math.PI / 2;
    const open = ell(0.1, 0.13, 0.05, dk, 0, my - 0.02, 0.88);
    Object.assign(mouths, { smile, frown, flat, open }); head.add(smile, frown, flat, open);
    const tear = ell(0.05, 0.08, 0.04, mat(0x7dd3fc, { transparent: true, opacity: 0.9, roughness: 0.1 }), 0.55, -0.1, 0.9);
    const sweat = ell(0.07, 0.11, 0.05, mat(0x7dd3fc, { transparent: true, opacity: 0.9, roughness: 0.1 }), 0.8, 0.65, 0.55);
    head.add(tear, sweat);
    // braided trunk body + arms
    const strands = new T.Group(); root.add(strands);
    for (let k = 0; k < 3; k++) {
      const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = k * 2.094 + t * Math.PI * 3; pts.push(new T.Vector3(Math.cos(a) * 0.23, -0.95 - t * 1.5, Math.sin(a) * 0.23)); }
      strands.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.17, 10), bark));
    }
    const arms = [];
    for (const s of [-1, 1]) {
      const arm = new T.Group(); arm.position.set(s * 0.45, -1.12, 0);
      arm.add(cyl(0.12, 0.085, 0.95, bark, 0, -0.475, 0), ell(0.13, 0.13, 0.13, bark, 0, -0.97, 0));
      for (let f = -1; f <= 1; f++) arm.add(cone(0.035, 0.2, bark, f * 0.07, -1.1, 0.02, 6));
      arm.add(ell(0.15, 0.1, 0.15, green, 0, 0.02, 0));                                  // mossy shoulder
      root.add(arm); arms.push([arm, s]);
    }
    return { scene, root, head, bark, eyes, brows, mouths, tear, sweat, arms, fit: { cx: 0, cy: 0.05, hw: 1.95, hh: 2.15 } };
  }

  function poseGroot(M, mood, t, lx, ly) {
    const P = GM[mood] || GM.HAPPY, s = Math.sin, m = reduce ? 0 : 1;
    M.bark.color.setHex(P.tint);
    M.root.position.y = m * (s(t * 2) * 0.04 + (mood === 'HAPPY' ? Math.abs(s(t * 4)) * 0.12 : 0));
    M.root.rotation.z = m * (s(t * 1.3) * 0.03 + (mood === 'SCARED' ? s(t * 55) * 0.035 : 0));
    M.head.rotation.y = lx * 0.55 * m; M.head.rotation.x = ly * 0.25 * m + P.droop;
    const ph = t % 4, blink = !m || ph < 3.85 ? 1 : 1 - Math.sin((ph - 3.85) / 0.15 * Math.PI) * 0.92;
    const gain = Math.max(0, P.eye - 1) * 0.5;
    M.eyes.forEach(e => e.scale.set(1 + gain, P.eye * blink, 1 + gain));
    M.brows.forEach(([b, sd]) => { b.rotation.z = Math.PI / 2 - sd * P.brow; });   // + brow = inner ends raised
    for (const k in M.mouths) M.mouths[k].visible = k === P.mouth;
    M.tear.visible = !!P.tear; M.sweat.visible = !!P.sweat;
    if (P.tear) M.tear.position.y = -0.1 - ((t * 0.5) % 1) * 0.45;
    if (P.sweat) M.sweat.position.y = 0.65 - ((t * 0.6) % 1) * 0.25;
    M.arms.forEach(([a, sd], i) => { a.rotation.z = sd * (P.arm[i] + (mood === 'HAPPY' && sd > 0 ? s(t * 6) * 0.22 * m : 0) + (mood === 'MISSED' ? s(t * 8 + i) * 0.15 * m : 0)); });
  }

  /* ---------------- Civi the owl ---------------- */
  const heartGeo = (() => {
    const h = new T.Shape(), x = 0, y = 0;
    h.moveTo(x + 0.25, y + 0.25); h.bezierCurveTo(x + 0.25, y + 0.25, x + 0.2, y, x, y); h.bezierCurveTo(x - 0.3, y, x - 0.3, y + 0.35, x - 0.3, y + 0.35);
    h.bezierCurveTo(x - 0.3, y + 0.55, x - 0.1, y + 0.77, x + 0.25, y + 0.95); h.bezierCurveTo(x + 0.6, y + 0.77, x + 0.8, y + 0.55, x + 0.8, y + 0.35);
    h.bezierCurveTo(x + 0.8, y + 0.35, x + 0.8, y, x + 0.5, y); h.bezierCurveTo(x + 0.35, y, x + 0.25, y + 0.25, x + 0.25, y + 0.25);
    const g = new T.ExtrudeGeometry(h, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 });
    g.translate(-0.25, -0.47, -0.1); return g;
  })();

  const OM = {   // pupil size, eyeball scale, eye openness, brow angle, brow visible, extras
    HAPPY:   { pupil: 0.17, ball: 1,    open: 1,    brow: 0,    cheeks: true },
    BORED:   { pupil: 0.17, ball: 1,    open: 0.4,  brow: 0,    droop: 0.3, down: true },
    MISSED:  { pupil: 0,    ball: 1,    open: 1,    brow: 0,    heart: true },
    ANNOYED: { pupil: 0.2,  ball: 0.95, open: 0.8,  brow: -0.5, angry: true },
    NEUTRAL: { pupil: 0.17, ball: 1,    open: 0.95, brow: 0,    flatBrow: true },
    SAD:     { pupil: 0.18, ball: 1,    open: 1,    brow: 0.45, tear: true, droop: 0.15 },
    SCARED:  { pupil: 0.09, ball: 1.2,  open: 1.1,  brow: 0.4,  sweat: true, gape: true }
  };

  function buildOwl() {
    const scene = new T.Scene(), root = new T.Group(); scene.add(root); lights(scene);
    const blue = mat(0x3b82f6, { roughness: 0.7 }), sky = mat(0x60a5fa, { roughness: 0.7 }), deep = mat(0x2563eb, { roughness: 0.7 });
    const body = new T.Group(); root.add(body);
    body.add(ell(1.15, 1.25, 1.0, blue, 0, -0.6, 0), ell(0.78, 0.98, 0.5, mat(0xbfdbfe, { roughness: 0.8 }), 0, -0.75, 0.62));
    const wings = [];
    for (const s of [-1, 1]) {
      const w = new T.Group(); w.position.set(s * 1.05, -0.2, 0); w.add(ell(0.3, 0.85, 0.55, deep, 0, -0.55, 0)); body.add(w); wings.push([w, s]);
      body.add(ell(0.17, 0.09, 0.3, mat(0xf59e0b), s * 0.4, -1.85, 0.42));                         // feet
    }
    const scarf = new T.Mesh(new T.TorusGeometry(0.98, 0.15, 14, 40), mat(0xfacc15, { roughness: 0.8 })); scarf.rotation.x = Math.PI / 2; scarf.position.set(0, 0.2, 0.05); scarf.scale.set(1, 1.05, 1); body.add(scarf);
    body.add(put(new T.Mesh(new T.BoxGeometry(0.34, 0.8, 0.12), mat(0xfacc15, { roughness: 0.8 })), 0.4, -0.2, 0.98));
    const book = new T.Group(); book.position.set(-1.45, -1.05, 0.55); book.rotation.set(0, 0.5, 0.18);
    book.add(put(new T.Mesh(new T.BoxGeometry(0.62, 0.82, 0.16), mat(0xa16207)), 0, 0, 0), put(new T.Mesh(new T.BoxGeometry(0.52, 0.72, 0.17), mat(0xffffff)), 0.03, 0, 0)); body.add(book);
    const tie = new T.Group(); tie.position.set(0, -0.35, 0.99); const purple = mat(0x7c3aed);
    tie.add(ell(0.13, 0.11, 0.1, purple, 0, 0, 0), put(new T.Mesh(new T.CylinderGeometry(0.1, 0.17, 0.8, 4), purple), 0, -0.52, 0)); body.add(tie);

    const head = new T.Group(); head.position.set(0, 0.55, 0); root.add(head);
    head.add(ell(1.15, 0.95, 1.0, sky, 0, 0.45, 0));
    for (const s of [-1, 1]) { const ear = cone(0.24, 0.65, deep, s * 0.74, 1.35, 0, 14); ear.rotation.z = -s * 0.4; head.add(ear); }
    const white = mat(0xffffff, { roughness: 0.2 }), ring = mat(0xdbeafe, { roughness: 0.6 }), black = mat(0x111111, { roughness: 0.15 });
    const eyes = [], brows = [], hearts = [];
    for (const s of [-1, 1]) {
      const eye = new T.Group(); eye.position.set(s * 0.46, 0.52, 0.8);
      eye.add(ell(0.52, 0.52, 0.2, ring, 0, 0, 0), ell(0.4, 0.4, 0.2, white, 0, 0, 0.13));
      const pupil = ell(0.17, 0.17, 0.09, black, 0, 0, 0.3), glint = ell(0.05, 0.05, 0.04, white, 0.06, 0.07, 0.37);
      eye.add(pupil, glint);
      const heart = new T.Mesh(heartGeo, mat(0xef4444, { roughness: 0.3 })); heart.scale.setScalar(0.55); heart.position.z = 0.28; eye.add(heart);
      head.add(eye); eyes.push({ eye, pupil, glint, heart, s }); hearts.push(heart);
      const br = cyl(0.045, 0.045, 0.5, mat(0x1e3a8a), s * 0.46, 1.2, 0.84); head.add(br); brows.push([br, s]);
    }
    const beak = cone(0.17, 0.42, mat(0xf59e0b, { roughness: 0.5 }), 0, 0.2, 1.02, 16); beak.rotation.x = Math.PI / 2 + 0.15; head.add(beak);
    const gape = ell(0.13, 0.15, 0.06, mat(0x1e293b), 0, 0.02, 0.95); head.add(gape);
    const pink = mat(0xfda4af, { transparent: true, opacity: 0.75 });
    const cheeks = [ell(0.17, 0.11, 0.05, pink, -0.88, 0.2, 0.7), ell(0.17, 0.11, 0.05, pink, 0.88, 0.2, 0.7)]; cheeks.forEach(c => { c.rotation.y = (c.position.x > 0 ? 1 : -1) * 0.8; head.add(c); });
    const water = mat(0x7dd3fc, { transparent: true, opacity: 0.9, roughness: 0.1 });
    const tear = ell(0.06, 0.09, 0.05, water, -0.6, 0.15, 0.98), sweat = ell(0.08, 0.13, 0.06, water, 0.95, 1.2, 0.6);
    head.add(tear, sweat);
    const anger = new T.Group(); anger.position.set(0.95, 1.25, 0.55); const red = mat(0xef4444);
    for (const r of [0.785, -0.785]) { const bar = new T.Mesh(new T.BoxGeometry(0.4, 0.09, 0.09), red); bar.rotation.z = r; anger.add(bar); }
    head.add(anger);
    const hat = new T.Group(); hat.position.set(0, 1.35, 0); hat.rotation.z = 0.08;
    hat.add(cyl(0.95, 0.95, 0.07, mat(0x111111, { roughness: 0.4 }), 0, 0, 0), cyl(0.58, 0.62, 0.85, mat(0x111111, { roughness: 0.4 }), 0, 0.46, 0), cyl(0.63, 0.63, 0.16, mat(0xfacc15), 0, 0.14, 0)); head.add(hat);
    return { scene, root, body, head, eyes, brows, wings, beak, gape, cheeks, tear, sweat, anger, hat, tie, fit: { cx: 0, cy: 0.1, hw: 2.0, hh: 2.35 } };
  }

  function poseOwl(M, mood, t, lx, ly, ceo) {
    const P = OM[mood] || OM.HAPPY, s = Math.sin, m = reduce ? 0 : 1;
    M.body.position.y = m * (s(t * 2) * 0.035 + (mood === 'HAPPY' ? Math.abs(s(t * 4)) * 0.13 : 0));
    M.root.rotation.z = m * (s(t * 1.2) * 0.025 + (mood === 'SCARED' ? s(t * 55) * 0.04 : 0));
    M.head.rotation.y = lx * 0.6 * m; M.head.rotation.x = ly * 0.25 * m + (P.droop || 0);
    M.head.position.y = 0.55 + m * s(t * 2 + 1) * 0.02;
    const ph = (t + 1.7) % 4.5, blink = !m || ph < 4.35 ? 1 : 1 - Math.sin((ph - 4.35) / 0.15 * Math.PI) * 0.9;
    M.eyes.forEach(({ eye, pupil, glint, heart, s: sd }) => {
      eye.scale.set(P.ball, P.ball * P.open * blink, 1);
      pupil.visible = glint.visible = !P.heart; heart.visible = !!P.heart;
      pupil.scale.set(P.pupil || 0.01, P.pupil || 0.01, 0.09); pupil.position.set(m ? lx * 0.07 : 0, (P.down ? -0.12 : 0) - (m ? ly * 0.05 : 0), 0.3); glint.position.set(0.06 + pupil.position.x, 0.07 + pupil.position.y, 0.37);
      heart.scale.setScalar(0.55 * (1 + (P.heart && m ? s(t * 8) * 0.1 : 0)));
    });
    M.brows.forEach(([b, sd]) => { b.visible = !!(P.angry || P.flatBrow || P.tear); b.rotation.z = Math.PI / 2 - sd * (P.brow || 0); });
    M.cheeks.forEach(c => c.visible = !!P.cheeks);
    M.gape.visible = !!P.gape; M.beak.rotation.x = Math.PI / 2 + 0.15 + (P.gape ? 0.35 : 0);
    M.tear.visible = !!P.tear; M.sweat.visible = !!P.sweat; M.anger.visible = !!P.angry;
    if (P.tear) M.tear.position.y = 0.15 - ((t * 0.5) % 1) * 0.5;
    if (P.sweat) M.sweat.position.y = 1.2 - ((t * 0.6) % 1) * 0.3;
    if (P.angry) M.anger.scale.setScalar(1 + (m ? Math.abs(s(t * 7)) * 0.2 : 0));
    M.wings.forEach(([w, sd]) => { w.rotation.z = sd * (0.12 + (mood === 'HAPPY' ? (0.2 + s(t * 8) * 0.18) * m : mood === 'SCARED' ? 0.55 : mood === 'SAD' ? -0.02 : 0)); });
    M.hat.visible = M.tie.visible = !!ceo;
  }

  /* ---------------- shared render loop ---------------- */
  const MODELS = { owl: buildOwl(), groot: buildGroot() };
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 100);
  const items = new Set();
  let px = innerWidth * 0.5, py = innerHeight * 0.5, raf = 0;
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { passive: true });

  function mount(c) {
    if (c._m3d) return;
    c._m3d = { lx: 0, ly: 0, t0: performance.now() / 1000 - Math.random() * 3, drawn: false };
    items.add(c); if (!raf) raf = requestAnimationFrame(loop);
  }
  const scan = n => { if (n.nodeType !== 1) return; if (n.matches('canvas.m3d')) mount(n); n.querySelectorAll('canvas.m3d').forEach(mount); };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(scan))).observe(document.documentElement, { childList: true, subtree: true });
  document.querySelectorAll('canvas.m3d').forEach(mount);

  function draw(c, now) {
    const it = c._m3d, r = c.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return;
    if (reduce && it.drawn && c.width) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const M = MODELS[c.dataset.kind], mood = c.dataset.mood, ceo = c.dataset.ceo === '1', t = now - it.t0;
    const tx = Math.max(-1, Math.min(1, (px - (r.left + r.width / 2)) / (innerWidth / 2))), ty = Math.max(-1, Math.min(1, (py - (r.top + r.height / 2)) / (innerHeight / 2)));
    it.lx += (tx - it.lx) * 0.12; it.ly += (ty - it.ly) * 0.12;
    (c.dataset.kind === 'owl' ? poseOwl : poseGroot)(M, mood, t, it.lx, it.ly, ceo);
    const f = M.fit, hh = ceo && c.dataset.kind === 'owl' ? 2.35 + 1.0 : f.hh, cy = ceo && c.dataset.kind === 'owl' ? f.cy + 0.5 : f.cy, aspect = w / h;
    const tan = Math.tan(cam.fov * Math.PI / 360), dist = Math.max(hh / tan, f.hw / (aspect * tan));
    cam.aspect = aspect; cam.position.set(0, cy, dist); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix();
    renderer.setSize(w, h, false); renderer.render(M.scene, cam);
    const ctx = c.getContext('2d'); ctx.clearRect(0, 0, w, h); ctx.drawImage(renderer.domElement, 0, 0, w, h);
    it.drawn = true;
  }

  function loop() {
    raf = 0;
    for (const c of [...items]) if (!c.isConnected) items.delete(c);
    if (!items.size) return;
    if (!document.hidden) { const now = performance.now() / 1000; items.forEach(c => draw(c, now)); }
    raf = requestAnimationFrame(loop);
  }

  const ALIAS = { GUARD: 'NEUTRAL', WELCOME: 'HAPPY', SUSPICIOUS: 'ANNOYED', SMUG: 'NEUTRAL' };   // The Bouncer's extra moods
  window.M3D = {
    html(kind, mood, o) {
      o = o || {}; const label = kind === 'owl' ? 'Civi the owl' : 'Groot', md = ALIAS[mood] || String(mood || 'HAPPY');
      return `<canvas class="m3d ${o.cls || ''}" data-kind="${kind}" data-mood="${md}" ${o.ceo ? 'data-ceo="1"' : ''} role="img" aria-label="${label}, ${md.toLowerCase()} (3D)"></canvas>`;
    }
  };
})();
