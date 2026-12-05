import * as THREE from 'three';

function createEmberTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 250, 235, 1)');
  g.addColorStop(0.35, 'rgba(255, 184, 92, 0.85)');
  g.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCityFacadeTexture(primaryHex, accentHex, seedOffset = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#121d33');
  grad.addColorStop(1, '#090e1c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle curtain-wall frame grid
  ctx.fillStyle = 'rgba(130, 175, 225, 0.16)';
  for (let y = 0; y < 512; y += 20) {
    ctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 28) {
    ctx.fillRect(x, 0, 1.5, 512);
  }

  const cols = 9;
  const rows = 25;
  const cellW = 256 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const isBandRow = r % 7 === 2;
    for (let c = 0; c < cols; c++) {
      const h = Math.abs(Math.sin((r + seedOffset) * 15.73 + c * 61.19) * 43758.5453) % 1;
      if (!isBandRow && h < 0.38) continue;

      const isAccent = h > 0.78 || isBandRow;
      ctx.fillStyle = isAccent ? accentHex : primaryHex;
      ctx.globalAlpha = isBandRow ? 0.78 : 0.36 + (h % 0.52);
      ctx.fillRect(c * cellW + 4, r * cellH + 4, cellW - 8, cellH - 8);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createStarkSkywayShader() {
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
        float xDist = abs(vUv.x - 0.5) * 2.0;

        // Sleek glowing outer energy rails + warm golden centerline chevron pulses
        float outerRail = exp(-pow((xDist - 0.92) * 18.0, 2.0));
        float innerRail = exp(-pow((xDist - 0.64) * 22.0, 2.0)) * 0.55;

        // Forward-racing holographic chevrons down the Stark skyway
        float chevronCoord = vUv.y * 28.0 + uTime * 2.2 - xDist * 1.4;
        float chevron = exp(-pow(fract(chevronCoord) - 0.5, 2.0) * 32.0) * (1.0 - smoothstep(0.05, 0.58, xDist));

        // Subtle frosted blue energy glass wash
        float deckWash = (1.0 - xDist * xDist) * 0.14;

        vec3 cyan = vec3(0.45, 0.92, 1.0);
        vec3 gold = vec3(1.0, 0.8, 0.42);
        vec3 col = cyan * (outerRail + innerRail + deckWash) + gold * chevron * 0.85;

        float endFade = smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        float alpha = (outerRail * 0.68 + innerRail * 0.35 + chevron * 0.48 + deckWash) * endFade;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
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

        float ring1 = exp(-pow((r - 0.85) * 14.0, 2.0));
        float ring2 = exp(-pow((r - 0.72) * 18.0, 2.0));
        float runeSpin = 0.55 + 0.45 * sin(a * 14.0 - uTime * 7.0) * cos(a * 8.0 + uTime * 4.5);
        float innerCore = exp(-r * r * 3.8) * 0.18;
        float flame = ring1 * runeSpin + ring2 * (0.72 + 0.28 * sin(a * 22.0 + uTime * 9.0));

        vec3 fire = mix(vec3(1.0, 0.4, 0.08), vec3(1.0, 0.9, 0.56), clamp(flame, 0.0, 1.0));
        vec3 col = fire * flame + vec3(1.0, 0.65, 0.26) * innerCore;
        float alpha = (flame * smoothstep(1.0, 0.84, r) + innerCore) * 0.92;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function createQuinjet(hullMat, cyanMat) {
  const jet = new THREE.Group();

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.46, 3.6, 6), hullMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.35, 1.0, 0.55);
  jet.add(body);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.14, 0.85),
    new THREE.MeshBasicMaterial({ color: '#8ef0ff', transparent: true, opacity: 0.8 })
  );
  canopy.position.set(0, 0.14, 0.45);
  jet.add(canopy);

  const wings = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.08, 1.25), hullMat);
  wings.position.set(0, 0, -0.35);
  jet.add(wings);

  [-1.05, 1.05].forEach((tx) => {
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), cyanMat);
    glow.position.set(tx, 0, -1.0);
    jet.add(glow);

    const trail = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 2.8, 8),
      new THREE.MeshBasicMaterial({
        color: '#88ebff',
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    trail.rotation.x = Math.PI / 2;
    trail.position.set(tx, 0, -2.45);
    jet.add(trail);
  });

  return jet;
}

function createLightningGeometry(width) {
  const segments = 14;
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = -width * 0.5 + t * width;
    const jitter = i === 0 || i === segments ? 0 : (Math.random() - 0.5) * 1.0;
    const y = (Math.random() - 0.5) * 0.8 - Math.sin(t * Math.PI) * 0.35;
    pts.push(new THREE.Vector3(x, y, jitter));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

/**
 * Cinematic Avengers Metropolis & Stark Skyway World:
 * Elevated glowing Stark Repulsor Skyway directly below flight eye-line,
 * sculpted Manhattan skyscrapers with glowing amber/cyan window curtains,
 * sweeping sky searchlights, rotating Stark orbital corridor rings,
 * Infinity Stones relic halo, Quinjets, and fiery Sling-Ring portals.
 */
export function createAvengersWorld(curve, sanctuaryPos) {
  const group = new THREE.Group();
  group.visible = false;

  const groundY = -5.4;

  // 1. Reflective Manhattan Dusk Avenue Below + Elevated Stark Skyway Ribbon in Eye View
  const groundMat = new THREE.MeshStandardMaterial({
    color: '#0a1020',
    roughness: 0.18,
    metalness: 0.82,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 300), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, groundY, -65);
  group.add(ground);

  const skywayMat = createStarkSkywayShader();
  const skywayDeck = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 134), skywayMat);
  skywayDeck.rotation.x = -Math.PI / 2;
  skywayDeck.position.set(0, -2.25, -52);
  group.add(skywayDeck);

  // Subtle street-grid glow lanes along the lower city avenue
  const goldStripMat = new THREE.MeshBasicMaterial({
    color: '#ffd074',
    transparent: true,
    opacity: 0.42,
  });
  const cyanWindowMat = new THREE.MeshBasicMaterial({
    color: '#88eeff',
    transparent: true,
    opacity: 0.85,
  });
  const goldWindowMat = new THREE.MeshBasicMaterial({
    color: '#ffd278',
    transparent: true,
    opacity: 0.8,
  });

  [-6.8, 6.8].forEach((rx) => {
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 175), goldStripMat);
    lane.rotation.x = -Math.PI / 2;
    lane.position.set(rx, groundY + 0.04, -60);
    group.add(lane);
  });

  // 2. Sculpted Illuminated Manhattan / Stark Skyscraper Canyon
  const texCyanGlass = createCityFacadeTexture('#7be8ff', '#ffd274', 2);
  const texAmberGlass = createCityFacadeTexture('#ffd274', '#8ef0ff', 11);

  const towerMatA = new THREE.MeshPhysicalMaterial({
    color: '#1b2b4a',
    map: texCyanGlass,
    emissive: '#ffffff',
    emissiveMap: texCyanGlass,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.72,
    clearcoat: 0.65,
  });
  const towerMatB = new THREE.MeshPhysicalMaterial({
    color: '#22213d',
    map: texAmberGlass,
    emissive: '#ffffff',
    emissiveMap: texAmberGlass,
    emissiveIntensity: 0.82,
    roughness: 0.28,
    metalness: 0.68,
    clearcoat: 0.6,
  });
  const steelFrameMat = new THREE.MeshStandardMaterial({
    color: '#202d45',
    roughness: 0.34,
    metalness: 0.82,
  });
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#ff5247' });

  for (let i = 0; i < 18; i++) {
    const z = 8 - i * 8.0;
    [-1, 1].forEach((side, sIdx) => {
      const x = side * (9.8 + ((i * 3 + sIdx) % 4) * 2.8);
      const w = 3.8 + ((i + sIdx) % 3) * 1.1;
      const d = 3.8 + (i % 3) * 1.0;
      const h = 11.0 + ((i * 7 + sIdx * 3) % 12);

      const mat = (i + sIdx) % 2 === 0 ? towerMatA : towerMatB;
      const bMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      bMesh.position.set(x, groundY + h * 0.5, z);
      group.add(bMesh);

      // Stepped architectural setback upper tier + glowing skyward collar
      const tierH = 2.6 + (i % 3) * 1.4;
      const upperTier = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, tierH, d * 0.62), mat);
      upperTier.position.set(x, groundY + h + tierH * 0.5, z);
      group.add(upperTier);

      const collarMat = (i + sIdx) % 2 === 0 ? cyanWindowMat : goldWindowMat;
      const collar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.16, d * 0.68), collarMat);
      collar.position.set(x, groundY + h + 0.08, z);
      group.add(collar);

      if (h > 14) {
        const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 2.2, 6), steelFrameMat);
        antenna.position.set(x, groundY + h + tierH + 1.1, z);
        group.add(antenna);

        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), beaconMat);
        beacon.position.set(x, groundY + h + tierH + 2.25, z);
        group.add(beacon);
      }
    });
  }

  // 3. Sweeping Stark Skyway Orbital Corridor Rings around the Flight Path
  const corridorRings = [];
  const ringZ = [-10, -36, -62, -88];
  ringZ.forEach((rz, idx) => {
    const rGroup = new THREE.Group();
    rGroup.position.set(0, 0.35, rz);

    const outer = new THREE.Mesh(
      new THREE.TorusGeometry(5.5, 0.04, 10, 64, Math.PI * 1.35),
      cyanWindowMat
    );
    outer.rotation.z = idx * 0.9;
    rGroup.add(outer);

    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(5.1, 0.03, 10, 56, Math.PI * 0.9),
      goldWindowMat
    );
    inner.rotation.z = -idx * 1.1 + 1.2;
    rGroup.add(inner);

    group.add(rGroup);
    corridorRings.push({ outer, inner, phase: idx * 1.1 });
  });

  // 4. Distant City Dusk Searchlight Cones & Storm Lightning Arcs
  const searchlights = [];
  const beamGeo = new THREE.ConeGeometry(2.6, 26, 16, 1, true);
  beamGeo.translate(0, 13, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#9eeeff',
    transparent: true,
    opacity: 0.065,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  [
    { x: -16, z: -64 },
    { x: 18, z: -84 },
    { x: -14, z: -112 },
    { x: 16, z: -116 },
  ].forEach((b, idx) => {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(b.x, groundY + 12, b.z);
    group.add(beam);
    searchlights.push({ beam, phase: idx * 1.5 });
  });

  const lightningBolts = [];
  for (let i = 0; i < 4; i++) {
    const tz = -16 - i * 26;
    const boltMat = new THREE.LineBasicMaterial({
      color: '#b8f4ff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    const bolt = new THREE.Line(createLightningGeometry(18), boltMat);
    bolt.position.set(0, 5.4, tz);
    group.add(bolt);
    lightningBolts.push({ bolt, mat: boltMat, phase: i * 1.9 + 0.3 });
  }

  // Flanking Horizon Skyscrapers (framing the centerpiece Avengers Tower cleanly)
  const horizonBuildings = [
    { x: -24, z: -136, w: 6.2, h: 21, d: 5.5 },
    { x: -15.5, z: -140, w: 5.2, h: 25, d: 5.0 },
    { x: 15.5, z: -140, w: 5.2, h: 24, d: 5.0 },
    { x: 24, z: -136, w: 6.2, h: 20, d: 5.5 },
  ];
  horizonBuildings.forEach((b, i) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      i % 2 === 0 ? towerMatA : towerMatB
    );
    mesh.position.set(b.x, groundY + b.h * 0.5, b.z);
    group.add(mesh);
  });

  // 5. Floating Infinity Stones Relic Halo (left corridor vista around z = -48)
  const stoneHaloGroup = new THREE.Group();
  stoneHaloGroup.position.set(-6.0, 1.9, -48);
  const stoneColors = ['#4db8ff', '#ffd447', '#ff3b4e', '#b84dff', '#42f57e', '#ff8c38'];
  const stoneGeo = new THREE.OctahedronGeometry(0.26, 0);
  const infinityStones = [];

  const haloTrack = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.032, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#f5c368', transparent: true, opacity: 0.55 })
  );
  stoneHaloGroup.add(haloTrack);

  stoneColors.forEach((col, i) => {
    const angle = (i / stoneColors.length) * Math.PI * 2;
    const gem = new THREE.Mesh(
      stoneGeo,
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.85,
        roughness: 0.15,
        metalness: 0.25,
      })
    );
    gem.position.set(Math.cos(angle) * 1.55, Math.sin(angle) * 1.55, 0);
    stoneHaloGroup.add(gem);
    infinityStones.push(gem);
  });
  group.add(stoneHaloGroup);

  // 6. Patrolling Quinjets gliding high through the canyon
  const quinjets = [];
  const jetSpecs = [
    { x: -6.4, y: 4.1, zStart: -14, speed: 11 },
    { x: 6.8, y: 4.6, zStart: -66, speed: 14 },
  ];
  jetSpecs.forEach((js) => {
    const jet = createQuinjet(steelFrameMat, cyanWindowMat);
    jet.position.set(js.x, js.y, js.zStart);
    group.add(jet);
    quinjets.push({ jet, ...js });
  });

  // 7. Doctor Strange Golden Sling-Ring Portals along the flanks
  const slingRings = [];
  const slingGeo = new THREE.PlaneGeometry(5.6, 5.6);
  const slingConfigs = [
    { x: -6.4, y: 1.0, z: -18, rotY: 0.48, scale: 1.05 },
    { x: 6.5, y: 1.3, z: -42, rotY: -0.48, scale: 1.08 },
    { x: -6.5, y: 1.0, z: -70, rotY: 0.46, scale: 1.08 },
    { x: 6.3, y: 1.3, z: -94, rotY: -0.44, scale: 1.1 },
    { x: -6.8, y: 2.0, z: sanctuaryPos.z - 2, rotY: 0.34, scale: 1.25 },
  ];

  slingConfigs.forEach((cfg, idx) => {
    const mat = createSlingRingShader();
    const ring = new THREE.Mesh(slingGeo, mat);
    ring.position.set(cfg.x, cfg.y, cfg.z);
    ring.rotation.y = cfg.rotY;
    ring.scale.setScalar(cfg.scale);
    group.add(ring);
    slingRings.push({ mat, ring, baseY: cfg.y, phase: idx * 1.4 });
  });

  // 8. Rising Golden Sparks & Embers across the Metropolis
  const emberTex = createEmberTexture();
  const emberCount = 420;
  const emberPos = new Float32Array(emberCount * 3);
  const emberMeta = [];

  for (let i = 0; i < emberCount; i++) {
    const x = (Math.random() - 0.5) * 32;
    const y = groundY + Math.random() * 15;
    const z = 16 - Math.random() * 155;
    emberPos[i * 3] = x;
    emberPos[i * 3 + 1] = y;
    emberPos[i * 3 + 2] = z;
    emberMeta.push({
      x,
      y,
      z,
      speed: 0.55 + Math.random() * 1.0,
      drift: 0.4 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
    });
  }

  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = new THREE.PointsMaterial({
    map: emberTex,
    color: '#ffc670',
    size: 0.44,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  group.add(new THREE.Points(emberGeo, emberMat));

  function update(elapsed) {
    if (!group.visible) return;

    skywayMat.uniforms.uTime.value = elapsed;

    corridorRings.forEach((cr) => {
      cr.outer.rotation.z = elapsed * 0.25 + cr.phase;
      cr.inner.rotation.z = -elapsed * 0.35 - cr.phase;
    });

    searchlights.forEach((sl) => {
      sl.beam.rotation.z = Math.sin(elapsed * 0.42 + sl.phase) * 0.28;
      sl.beam.rotation.x = Math.cos(elapsed * 0.31 + sl.phase) * 0.14;
    });

    for (const s of slingRings) {
      s.mat.uniforms.uTime.value = elapsed + s.phase;
      s.ring.position.y = s.baseY + Math.sin(elapsed * 1.2 + s.phase) * 0.2;
    }

    stoneHaloGroup.rotation.z = elapsed * 0.32;
    stoneHaloGroup.rotation.y = Math.sin(elapsed * 0.5) * 0.25 + 0.35;
    infinityStones.forEach((gem, i) => {
      gem.rotation.y = elapsed * 1.6 + i;
      gem.rotation.x = elapsed * 1.1;
    });

    lightningBolts.forEach((b) => {
      const wave = Math.sin(elapsed * 3.1 + b.phase) * Math.cos(elapsed * 5.3 + b.phase * 1.4);
      b.mat.opacity = wave > 0.86 ? (wave - 0.86) * 6.5 : 0;
    });

    for (const q of quinjets) {
      const span = 140;
      const z = ((q.zStart - elapsed * q.speed + 120) % span) - 125;
      q.jet.position.z = z;
      q.jet.rotation.z = Math.sin(elapsed * 0.7 + q.x) * 0.15;
    }

    const posAttr = emberGeo.attributes.position;
    for (let i = 0; i < emberCount; i++) {
      const m = emberMeta[i];
      const cycleY = ((m.y - groundY + elapsed * m.speed) % 15.0) + groundY;
      const swayX = m.x + Math.sin(elapsed * 0.9 + m.phase) * m.drift;
      posAttr.setXYZ(i, swayX, cycleY, m.z);
    }
    posAttr.needsUpdate = true;
  }

  return { group, update };
}
