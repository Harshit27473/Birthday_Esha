import * as THREE from 'three';

function createFireflyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 248, 224, 1)');
  g.addColorStop(0.35, 'rgba(235, 200, 125, 0.85)');
  g.addColorStop(1, 'rgba(235, 190, 100, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCastleTurret(stoneMat, roofMat, windowMat, radius, height, spireHeight) {
  const turret = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.06, height, 18),
    stoneMat
  );
  body.position.y = height * 0.5;
  turret.add(body);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.15, radius * 0.98, 0.48, 18),
    stoneMat
  );
  collar.position.y = height;
  turret.add(collar);

  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 1.2, spireHeight, 18),
    roofMat
  );
  spire.position.y = height + spireHeight * 0.5 + 0.15;
  turret.add(spire);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), windowMat);
  finial.position.y = height + spireHeight + 0.2;
  turret.add(finial);

  [0.3, 0.54, 0.78].forEach((frac) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.92), windowMat);
    win.position.set(0, height * frac, radius * 1.04);
    turret.add(win);
  });

  return turret;
}

/**
 * Rich 3D Maxton Hall Castle & Estate World:
 * Grand Marienburg-inspired castle with glowing warm windows, terraces & turrets,
 * lush tree-lined estate avenue, manicured hedges, stone walls, reflective canal,
 * Victorian lampposts, and 360 golden fireflies.
 */
export function createMaxtonWorld(curve, sanctuaryPos) {
  const group = new THREE.Group();
  group.visible = false;

  const groundY = -6.8;

  // 1. Estate velvet lawn + reflective stone courtyard canal + stone curbs
  const lawnMat = new THREE.MeshStandardMaterial({
    color: '#071711',
    roughness: 0.88,
    metalness: 0.06,
  });
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(280, 300), lawnMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, groundY, -68);
  group.add(lawn);

  const waterMat = new THREE.MeshStandardMaterial({
    color: '#0c1f20',
    roughness: 0.1,
    metalness: 0.9,
  });
  const canal = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 185), waterMat);
  canal.rotation.x = -Math.PI / 2;
  canal.position.set(0, groundY + 0.03, -64);
  group.add(canal);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#252a33',
    roughness: 0.84,
    metalness: 0.08,
  });

  // Stone avenue curbs & manicured dark-emerald boxwood hedges along the entire drive
  const hedgeMat = new THREE.MeshStandardMaterial({
    color: '#0b2519',
    roughness: 0.92,
  });

  [-3.65, 3.65].forEach((cx) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 185), stoneMat);
    curb.position.set(cx, groundY + 0.12, -64);
    group.add(curb);
  });

  [-6.8, 6.8].forEach((hx) => {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.35, 175), hedgeMat);
    hedge.position.set(hx, groundY + 0.68, -62);
    group.add(hedge);
  });

  // 2. Grand Maxton Hall Gothic Castle Complex at z = -140
  const castleGroup = new THREE.Group();
  castleGroup.position.set(0, groundY, -140);

  const roofMat = new THREE.MeshStandardMaterial({
    color: '#11212b',
    roughness: 0.56,
    metalness: 0.28,
  });
  const windowMat = new THREE.MeshBasicMaterial({ color: '#ffd88f' });
  const warmGlowMat = new THREE.MeshBasicMaterial({
    color: '#ffe5ad',
    transparent: true,
    opacity: 0.9,
  });

  // Sweeping castle stone terrace & courtyard staircase
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(58, 1.8, 14), stoneMat);
  terrace.position.set(0, 0.9, 5.5);
  castleGroup.add(terrace);

  const stairSteps = [
    { w: 12, y: 0.35, z: 13.5 },
    { w: 10.5, y: 0.85, z: 12.8 },
    { w: 9, y: 1.35, z: 12.1 },
  ];
  stairSteps.forEach((s) => {
    const step = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.5, 1.4), stoneMat);
    step.position.set(0, s.y, s.z);
    castleGroup.add(step);
  });

  // Central keep & grand archway gatehouse (Moon sits cleanly above it)
  const centralHall = new THREE.Mesh(new THREE.BoxGeometry(18, 7.2, 8.5), stoneMat);
  centralHall.position.set(0, 4.4, 0);
  castleGroup.add(centralHall);

  const centralRoof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 3.6, 4), roofMat);
  centralRoof.rotation.y = Math.PI * 0.25;
  centralRoof.position.set(0, 9.8, 0);
  castleGroup.add(centralRoof);

  // Glowing grand entrance arch
  const archGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.8), warmGlowMat);
  archGlow.position.set(0, 3.2, 4.3);
  castleGroup.add(archGlow);

  // Symmetrical Manor Wings extending wide across the horizon
  [-15.5, 15.5].forEach((wx) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(16, 9.2, 7.5), stoneMat);
    wing.position.set(wx, 5.4, 1.2);
    castleGroup.add(wing);

    const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(16.5, 2.4, 7.9), roofMat);
    wingRoof.position.set(wx, 10.8, 1.2);
    wingRoof.scale.set(1, 1, 0.72);
    castleGroup.add(wingRoof);

    for (let r = 0; r < 2; r++) {
      for (let c = -3; c <= 3; c++) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.55), windowMat);
        w.position.set(wx + c * 2.1, 3.8 + r * 3.1, 5.0);
        castleGroup.add(w);
      }
    }
  });

  // Outer Estate Manor Galleries
  [-28.5, 28.5].forEach((ox) => {
    const gallery = new THREE.Mesh(new THREE.BoxGeometry(11, 6.8, 6.5), stoneMat);
    gallery.position.set(ox, 4.2, 3.0);
    castleGroup.add(gallery);

    for (let c = -1; c <= 1; c++) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.4), windowMat);
      w.position.set(ox + c * 2.5, 4.6, 6.3);
      castleGroup.add(w);
    }
  });

  for (let c = -3; c <= 3; c++) {
    if (c === 0) continue;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.5), windowMat);
    w.position.set(c * 2.25, 5.2, 4.3);
    castleGroup.add(w);
  }

  // 8 Gothic Turrets framing left & right flanks around the Moon
  const turretSpecs = [
    { x: -9.5, z: 4.5, r: 1.55, h: 12.4, s: 5.8 },
    { x: 9.5, z: 4.5, r: 1.55, h: 12.4, s: 5.8 },
    { x: -20.5, z: 2.5, r: 2.1, h: 15.2, s: 7.2 },
    { x: 20.5, z: 2.5, r: 2.1, h: 15.2, s: 7.2 },
    { x: -29.5, z: 0.5, r: 1.65, h: 11.4, s: 5.2 },
    { x: 29.5, z: 0.5, r: 1.65, h: 11.4, s: 5.2 },
    { x: -35.5, z: -2.0, r: 1.4, h: 9.6, s: 4.4 },
    { x: 35.5, z: -2.0, r: 1.4, h: 9.6, s: 4.4 },
  ];
  turretSpecs.forEach((t) => {
    const turret = buildCastleTurret(stoneMat, roofMat, windowMat, t.r, t.h, t.s);
    turret.position.set(t.x, 0, t.z);
    castleGroup.add(turret);
  });

  // Rolling dark-emerald hills behind the castle
  const hillMat = new THREE.MeshStandardMaterial({
    color: '#081712',
    roughness: 0.95,
  });
  [
    { x: -38, z: -14, rx: 32, ry: 9.5 },
    { x: 38, z: -14, rx: 32, ry: 10 },
  ].forEach((h) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), hillMat);
    hill.scale.set(h.rx, h.ry, 14);
    hill.position.set(h.x, 0, h.z);
    castleGroup.add(hill);
  });

  const castleLight = new THREE.PointLight('#ffd58a', 5.2, 56, 1.25);
  castleLight.position.set(0, 8.5, 11);
  castleGroup.add(castleLight);
  group.add(castleGroup);

  // 3. Dense Avenue of Victorian Lampposts, Oak Trees & Cypress Silhouettes
  const postMat = new THREE.MeshStandardMaterial({
    color: '#161b20',
    metalness: 0.78,
    roughness: 0.32,
  });
  const lampOrbMat = new THREE.MeshBasicMaterial({ color: '#ffe0a3' });
  const treeMat = new THREE.MeshStandardMaterial({
    color: '#0a1f16',
    roughness: 0.92,
  });
  const oakCanopyMat = new THREE.MeshStandardMaterial({
    color: '#0d261b',
    roughness: 0.9,
  });

  const postGeo = new THREE.CylinderGeometry(0.055, 0.095, 3.8, 8);
  const orbGeo = new THREE.SphereGeometry(0.2, 12, 12);
  const cypressGeo = new THREE.ConeGeometry(1.25, 6.2, 10);
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 4.2, 8);
  const canopyGeo = new THREE.DodecahedronGeometry(2.4, 1);

  for (let i = 0; i < 16; i++) {
    const z = 8 - i * 8.6;

    // Twin candlelit lampposts lining the avenue
    [-5.3, 5.3].forEach((lx) => {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(lx, groundY + 1.9, z);
      group.add(post);

      const orb = new THREE.Mesh(orbGeo, lampOrbMat);
      orb.position.set(lx, groundY + 3.92, z);
      group.add(orb);
    });

    // Layered estate cypress & oak trees on BOTH sides
    [-1, 1].forEach((side, sIdx) => {
      const cypress = new THREE.Mesh(cypressGeo, treeMat);
      cypress.position.set(side * (9.2 + ((i + sIdx) % 3) * 1.9), groundY + 3.1, z - 2.5);
      cypress.scale.setScalar(0.88 + ((i + sIdx) % 3) * 0.24);
      group.add(cypress);

      if (i % 2 === sIdx) {
        const oakX = side * (13.8 + (i % 3) * 2.5);
        const trunk = new THREE.Mesh(trunkGeo, postMat);
        trunk.position.set(oakX, groundY + 2.1, z - 4.5);
        group.add(trunk);

        const canopy = new THREE.Mesh(canopyGeo, oakCanopyMat);
        canopy.position.set(oakX, groundY + 5.2, z - 4.5);
        canopy.scale.set(1.25, 0.9, 1.15);
        group.add(canopy);
      }
    });
  }

  // 4. 360 Drifting Golden Fireflies filling the avenue & courtyard
  const fireflyTex = createFireflyTexture();
  const fireflyCount = 360;
  const fireflyPos = new Float32Array(fireflyCount * 3);
  const fireflyMeta = [];

  for (let i = 0; i < fireflyCount; i++) {
    const x = (Math.random() - 0.5) * 34;
    const y = groundY + 0.5 + Math.random() * 10.5;
    const z = 16 - Math.random() * 160;
    fireflyPos[i * 3] = x;
    fireflyPos[i * 3 + 1] = y;
    fireflyPos[i * 3 + 2] = z;
    fireflyMeta.push({
      x,
      y,
      z,
      speed: 0.35 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
    });
  }

  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
  const fireflyMat = new THREE.PointsMaterial({
    map: fireflyTex,
    color: '#ffdf9c',
    size: 0.44,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  group.add(new THREE.Points(fireflyGeo, fireflyMat));

  const sanctuaryGlow = new THREE.PointLight('#ebd197', 2.6, 26, 1.4);
  sanctuaryGlow.position.set(sanctuaryPos.x, groundY + 2.2, sanctuaryPos.z);
  group.add(sanctuaryGlow);

  function update(elapsed) {
    if (!group.visible) return;

    const posAttr = fireflyGeo.attributes.position;
    for (let i = 0; i < fireflyCount; i++) {
      const f = fireflyMeta[i];
      posAttr.setXYZ(
        i,
        f.x + Math.sin(elapsed * f.speed + f.phase) * 0.6,
        f.y + Math.cos(elapsed * f.speed * 0.9 + f.phase) * 0.38,
        f.z
      );
    }
    posAttr.needsUpdate = true;
  }

  return { group, update };
}
