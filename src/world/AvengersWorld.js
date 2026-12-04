import * as THREE from 'three';

function createEmberTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 250, 235, 1)');
  g.addColorStop(0.35, 'rgba(255, 168, 76, 0.85)');
  g.addColorStop(1, 'rgba(255, 110, 30, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAvengersEmblemTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = '#7be8ff';
  ctx.fillStyle = '#7be8ff';
  ctx.shadowColor = '#7be8ff';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 10;

  ctx.beginPath();
  ctx.arc(128, 128, 86, 0.35, Math.PI * 1.85);
  ctx.stroke();

  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(74, 210);
  ctx.lineTo(132, 42);
  ctx.lineTo(172, 186);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(92, 146);
  ctx.lineTo(186, 146);
  ctx.lineTo(166, 128);
  ctx.moveTo(186, 146);
  ctx.lineTo(166, 164);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSlingRingShader() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);

        float ring1 = exp(-pow((r - 0.84) * 14.0, 2.0));
        float ring2 = exp(-pow((r - 0.78) * 20.0, 2.0));
        float sparks = 0.55 + 0.45 * sin(a * 16.0 - uTime * 6.0) * cos(a * 9.0 + uTime * 4.0);
        float flame = ring1 * sparks + ring2 * 0.65;

        vec3 fire = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.88, 0.52), clamp(flame, 0.0, 1.0));
        float alpha = flame * smoothstep(1.0, 0.86, r) * 0.9;
        gl_FragColor = vec4(fire, alpha);
      }
    `,
  });
}

function createQuinjet(hullMat, cyanMat) {
  const jet = new THREE.Group();

  // Sleek fuselage pointing toward +Z
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.2, 6), hullMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.3, 1.0, 0.55);
  jet.add(body);

  // Swept delta wings
  const wingGeo = new THREE.BoxGeometry(3.4, 0.08, 1.15);
  const wings = new THREE.Mesh(wingGeo, hullMat);
  wings.position.set(0, 0, -0.35);
  jet.add(wings);

  // Glowing twin cyan VTOL turbine thrusters
  [-0.95, 0.95].forEach((tx) => {
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), cyanMat);
    glow.position.set(tx, 0, -0.92);
    jet.add(glow);
  });

  return jet;
}

/**
 * Rich 3D Avengers World:
 * Full skyscraper canyon & Stark Compound towers lining the entire flight path,
 * overhead steel trusses, glowing runway chevrons, flying Quinjets,
 * Avengers Tower, Sling-Ring portals, and rising embers/arc sparks.
 */
export function createAvengersWorld(curve, sanctuaryPos) {
  const group = new THREE.Group();
  group.visible = false;

  const groundY = -6.8;

  // 1. Dark reflective Stark Compound tarmac
  const groundMat = new THREE.MeshStandardMaterial({
    color: '#0e0b14',
    roughness: 0.22,
    metalness: 0.78,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 280), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, groundY, -65);
  group.add(ground);

  // Cyan & gold runway edge strips + glowing runway chevron markers
  const cyanStripMat = new THREE.MeshBasicMaterial({
    color: '#7be8ff',
    transparent: true,
    opacity: 0.34,
  });
  const goldStripMat = new THREE.MeshBasicMaterial({
    color: '#f5c368',
    transparent: true,
    opacity: 0.28,
  });

  [-5.2, 5.2].forEach((rx) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 185), cyanStripMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(rx, groundY + 0.02, -62);
    group.add(line);
  });

  const chevronBarGeo = new THREE.PlaneGeometry(1.5, 0.14);
  for (let i = 0; i < 18; i++) {
    const cz = 10 - i * 8.0;
    [-1, 1].forEach((side) => {
      const bar = new THREE.Mesh(chevronBarGeo, i % 2 === 0 ? cyanStripMat : goldStripMat);
      bar.rotation.x = -Math.PI / 2;
      bar.rotation.z = side * 0.48;
      bar.position.set(side * 0.65, groundY + 0.03, cz);
      group.add(bar);
    });
  }

  // 2. Skyscraper Canyon along BOTH sides of the flight path + Distant Horizon
  const buildingMat = new THREE.MeshStandardMaterial({
    color: '#131522',
    roughness: 0.48,
    metalness: 0.58,
  });
  const cyanWindowMat = new THREE.MeshBasicMaterial({
    color: '#7be8ff',
    transparent: true,
    opacity: 0.7,
  });
  const goldWindowMat = new THREE.MeshBasicMaterial({
    color: '#f5c368',
    transparent: true,
    opacity: 0.62,
  });
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#ff5247' });

  // Corridor skyscrapers flanking left & right all the way from z=+8 to z=-132
  for (let i = 0; i < 18; i++) {
    const z = 8 - i * 8.2;
    [-1, 1].forEach((side, sIdx) => {
      const x = side * (11.5 + ((i * 3 + sIdx) % 4) * 3.2);
      const w = 4.2 + ((i + sIdx) % 3) * 1.4;
      const d = 4.2 + (i % 3) * 1.2;
      const h = 11.5 + ((i * 7 + sIdx * 3) % 12);

      const bMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMat);
      bMesh.position.set(x, groundY + h * 0.5, z);
      group.add(bMesh);

      // Glowing horizontal & vertical window strips facing the avenue
      const stripMat = (i + sIdx) % 2 === 0 ? cyanWindowMat : goldWindowMat;
      for (let tier = 0; tier < 3; tier++) {
        const band = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.65, 0.24), stripMat);
        band.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        band.position.set(x - side * (w * 0.5 + 0.03), groundY + h * (0.38 + tier * 0.22), z);
        group.add(band);
      }

      // Red aviation beacon on tall roofs
      if (h > 16) {
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), beaconMat);
        beacon.position.set(x, groundY + h + 0.25, z);
        group.add(beacon);
      }
    });
  }

  // High overhead Stark Compound steel sky-trusses framing the path
  const trussMat = new THREE.MeshStandardMaterial({
    color: '#1b202e',
    metalness: 0.8,
    roughness: 0.3,
  });
  for (let i = 0; i < 4; i++) {
    const tz = -12 - i * 28;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(24, 0.45, 0.7), trussMat);
    beam.position.set(0, 6.8, tz);
    group.add(beam);

    const underGlow = new THREE.Mesh(new THREE.BoxGeometry(14, 0.08, 0.14), cyanWindowMat);
    underGlow.position.set(0, 6.55, tz);
    group.add(underGlow);
  }

  // Horizon Skyline & Iconic Avengers Tower behind/flanking the Moon
  const horizonBuildings = [
    { x: -24, z: -144, w: 5.5, h: 18, d: 5 },
    { x: -16.5, z: -147, w: 4.8, h: 23, d: 4.5 },
    { x: -9.5, z: -150, w: 4.2, h: 14, d: 4 },
    { x: 9.5, z: -148, w: 4.2, h: 15, d: 4 },
    { x: 25, z: -144, w: 5.5, h: 19, d: 5 },
  ];
  horizonBuildings.forEach((b, i) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), buildingMat);
    mesh.position.set(b.x, groundY + b.h * 0.5, b.z);
    group.add(mesh);

    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(b.w * 0.16, b.h * 0.72),
      i % 2 === 0 ? goldWindowMat : cyanWindowMat
    );
    strip.position.set(b.x, groundY + b.h * 0.54, b.z + b.d * 0.5 + 0.04);
    group.add(strip);
  });

  // Iconic Avengers Tower on the right horizon
  const towerGroup = new THREE.Group();
  towerGroup.position.set(17.5, groundY, -142);

  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(5.4, 16, 4.8), buildingMat);
  towerBase.position.y = 8;
  towerGroup.add(towerBase);

  const towerUpper = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.6, 12, 6), buildingMat);
  towerUpper.position.y = 20;
  towerGroup.add(towerUpper);

  const starkDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.72, 3.6), buildingMat);
  starkDeck.position.set(-1.9, 17.6, 0.5);
  towerGroup.add(starkDeck);

  const deckGlow = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.24, 0.28),
    new THREE.MeshBasicMaterial({ color: '#7be8ff' })
  );
  deckGlow.position.set(-1.9, 17.6, 2.38);
  towerGroup.add(deckGlow);

  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.22, 5.8, 8),
    new THREE.MeshBasicMaterial({ color: '#9eeeff' })
  );
  spire.position.y = 28.6;
  towerGroup.add(spire);

  const emblem = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 4.0),
    new THREE.MeshBasicMaterial({
      map: createAvengersEmblemTexture(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  emblem.position.set(0, 12.5, 2.55);
  towerGroup.add(emblem);
  group.add(towerGroup);

  // 3. Patroling Quinjets gliding high through the canyon
  const quinjets = [];
  const jetSpecs = [
    { x: -7.5, y: 4.5, zStart: -15, speed: 11 },
    { x: 8.5, y: 5.2, zStart: -68, speed: 14 },
  ];
  jetSpecs.forEach((js) => {
    const jet = createQuinjet(trussMat, cyanWindowMat);
    jet.position.set(js.x, js.y, js.zStart);
    group.add(jet);
    quinjets.push({ jet, ...js });
  });

  // 4. Doctor Strange Golden Sling-Ring Portals along the flanks
  const slingRings = [];
  const slingGeo = new THREE.PlaneGeometry(5.6, 5.6);
  const slingConfigs = [
    { x: -7.2, y: 1.2, z: -18, rotY: 0.42, scale: 1.0 },
    { x: 7.4, y: 1.5, z: -42, rotY: -0.42, scale: 1.05 },
    { x: -7.5, y: 1.0, z: -68, rotY: 0.4, scale: 1.05 },
    { x: 7.2, y: 1.4, z: -94, rotY: -0.38, scale: 1.05 },
    { x: -6.8, y: 2.2, z: sanctuaryPos.z - 4, rotY: 0.28, scale: 1.25 },
  ];

  slingConfigs.forEach((cfg, idx) => {
    const mat = createSlingRingShader();
    const ring = new THREE.Mesh(slingGeo, mat);
    ring.position.set(cfg.x, cfg.y, cfg.z);
    ring.rotation.y = cfg.rotY;
    ring.scale.setScalar(cfg.scale);
    group.add(ring);
    slingRings.push({ mat, ring, phase: idx * 1.4 });
  });

  // 5. Dense Rising Golden Battle Embers & Cyan Arc Sparks
  const emberTex = createEmberTexture();
  const emberCount = 420;
  const emberPos = new Float32Array(emberCount * 3);
  const emberMeta = [];

  for (let i = 0; i < emberCount; i++) {
    const x = (Math.random() - 0.5) * 34;
    const y = groundY + Math.random() * 16;
    const z = 16 - Math.random() * 160;
    emberPos[i * 3] = x;
    emberPos[i * 3 + 1] = y;
    emberPos[i * 3 + 2] = z;
    emberMeta.push({
      x,
      y,
      z,
      speed: 0.55 + Math.random() * 1.1,
      drift: 0.45 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
    });
  }

  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = new THREE.PointsMaterial({
    map: emberTex,
    color: '#ffb454',
    size: 0.46,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  group.add(new THREE.Points(emberGeo, emberMat));

  function update(elapsed) {
    if (!group.visible) return;

    for (const s of slingRings) {
      s.mat.uniforms.uTime.value = elapsed + s.phase;
      s.ring.position.y += Math.sin(elapsed * 1.1 + s.phase) * 0.0018;
    }

    for (const q of quinjets) {
      const span = 140;
      const z = ((q.zStart - elapsed * q.speed + 120) % span) - 125;
      q.jet.position.z = z;
      q.jet.rotation.z = Math.sin(elapsed * 0.7 + q.x) * 0.15;
    }

    const posAttr = emberGeo.attributes.position;
    for (let i = 0; i < emberCount; i++) {
      const m = emberMeta[i];
      const cycleY = ((m.y - groundY + elapsed * m.speed) % 16.0) + groundY;
      const swayX = m.x + Math.sin(elapsed * 0.9 + m.phase) * m.drift;
      posAttr.setXYZ(i, swayX, cycleY, m.z);
    }
    posAttr.needsUpdate = true;
  }

  return { group, update };
}
