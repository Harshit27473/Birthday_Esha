import * as THREE from 'three';

function createMysticMandalaShader() {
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

      float sdPolygon(vec2 p, float r, float n) {
        float a = atan(p.x, p.y) + 3.14159265;
        float seg = 6.2831853 / n;
        float d = cos(floor(0.5 + a / seg) * seg - a) * length(p);
        return d - r;
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ang = atan(p.y, p.x);

        float c1 = cos(uTime * 0.48);
        float s1 = sin(uTime * 0.48);
        vec2 p1 = mat2(c1, -s1, s1, c1) * p;

        float c2 = cos(-uTime * 0.36 + 0.5236);
        float s2 = sin(-uTime * 0.36 + 0.5236);
        vec2 p2 = mat2(c2, -s2, s2, c2) * p;

        float outerRing = exp(-pow((r - 0.88) * 34.0, 2.0));
        float runeRing = exp(-pow((r - 0.78) * 28.0, 2.0)) * (0.45 + 0.55 * step(0.15, sin(ang * 24.0 + uTime * 2.4)));
        float innerRing = exp(-pow((r - 0.56) * 32.0, 2.0));

        float triA = exp(-pow(abs(sdPolygon(p1, 0.38, 3.0)) * 36.0, 2.0));
        float triB = exp(-pow(abs(sdPolygon(p2, 0.38, 3.0)) * 36.0, 2.0));
        float hexSeal = exp(-pow(abs(sdPolygon(p1, 0.56, 6.0)) * 36.0, 2.0));
        float coreGlow = exp(-r * r * 14.0) * 0.45;

        float emerald = outerRing * 0.7 + runeRing * 0.88 + innerRing * 0.75 + triA + triB + coreGlow;
        float gold = hexSeal * 0.92 + outerRing * 0.42;

        vec3 col = vec3(0.28, 0.96, 0.54) * emerald + vec3(0.95, 0.8, 0.44) * gold;
        float alpha = clamp(emerald + gold * 0.75, 0.0, 1.0) * smoothstep(1.0, 0.88, r);
        gl_FragColor = vec4(col, alpha * 0.9);
      }
    `,
  });
}

function createCurvedDoomMaskGeometry() {
  const geo = new THREE.SphereGeometry(
    0.54,
    56,
    44,
    Math.PI * 0.5 - Math.PI * 0.38,
    Math.PI * 0.76,
    0.22,
    Math.PI - 0.44
  );
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / 0.54;
    const ny = y / 0.54;
    const nz = z / 0.54;

    // Taper jaw sharply downward & flatten planar steel cheek-planes
    const jawTaper = ny < 0 ? 1.0 - Math.abs(ny) * 0.36 : 1.0 - ny * 0.12;
    x *= jawTaper * 0.84;
    y *= 1.18;

    // Strong scowling brow ridge overhanging recessed eyes
    const browY = 0.18 + Math.abs(nx) * 0.11;
    const browDist = Math.exp(-Math.pow((ny - browY) * 9.0, 2.0));
    z += browDist * 0.115 * (1.0 - Math.abs(nx) * 0.25);

    // Deep recessed eye sockets beneath the brow ridge
    const eyeSocketL = Math.exp(-Math.pow((nx + 0.24) * 6.8, 2.0) - Math.pow((ny - 0.06) * 10.5, 2.0));
    const eyeSocketR = Math.exp(-Math.pow((nx - 0.24) * 6.8, 2.0) - Math.pow((ny - 0.06) * 10.5, 2.0));
    z -= (eyeSocketL + eyeSocketR) * 0.11;

    // Chiseled triangular nasal ridge
    const noseBridge = Math.exp(-Math.pow(nx * 11.5, 2.0)) * Math.exp(-Math.pow((ny + 0.02) * 4.0, 2.0));
    z += noseBridge * 0.135;

    // Sharp armored cheekbone facets
    const cheekL = Math.exp(-Math.pow((nx + 0.43) * 5.2, 2.0) - Math.pow((ny + 0.09) * 5.8, 2.0));
    const cheekR = Math.exp(-Math.pow((nx - 0.43) * 5.2, 2.0) - Math.pow((ny + 0.09) * 5.8, 2.0));
    z += (cheekL + cheekR) * 0.065;

    // Recessed mouth grill trough & sculpted jaw plate
    const mouthRecess = Math.exp(-Math.pow(nx * 4.6, 2.0) - Math.pow((ny + 0.37) * 6.2, 2.0));
    z -= mouthRecess * 0.055;
    const chin = Math.exp(-Math.pow(nx * 4.5, 2.0) - Math.pow((ny + 0.68) * 6.0, 2.0));
    z += chin * 0.06;

    z *= nz > 0 ? 0.9 : 0.86;
    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

function createOverhangingHoodGeometry() {
  // Deep hooded cowl that wraps *over* and *around* the recessed steel mask
  const geo = new THREE.SphereGeometry(0.84, 56, 44);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / 0.84;
    const ny = y / 0.84;
    const nz = z / 0.84;

    x *= 0.96;
    y *= 1.15;
    z *= 1.08;

    // Sweeping peaked cowl crown projecting slightly forward like an overhang
    if (ny > 0.3) {
      const peak = Math.pow((ny - 0.3) / 0.7, 1.35);
      const centerRidge = Math.exp(-Math.pow(nx * 3.8, 2.0));
      y += peak * centerRidge * 0.22;
      z += peak * 0.28;
      x *= 1.0 - peak * 0.14;
    }

    // Carve an authentic dark arched hood opening around the faceplate
    if (nz > 0.28 && ny > -0.7 && ny < 0.66 && Math.abs(nx) < 0.64) {
      const openX = Math.cos((nx / 0.64) * Math.PI * 0.5);
      const openY = Math.cos(((ny + 0.04) / 0.68) * Math.PI * 0.5);
      z -= Math.max(0, openX * openY) * 0.52;
    }

    // Thick draped outer cowl lip framing temples and jaw
    const cowlRim =
      Math.exp(-Math.pow((nz - 0.44) * 3.6, 2.0)) *
      Math.exp(-Math.pow((ny - 0.05) * 1.2, 2.0));
    z += cowlRim * 0.22;
    x *= 1.0 + cowlRim * 0.09;

    // Soft organic fabric pleats around sides and back
    const fold = Math.sin(Math.atan2(x, z) * 10.0) * 0.032 * (1.0 - Math.max(0, nz));
    x += nx * fold;
    z += nz * fold;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

function createDrDoomFigure() {
  const figure = new THREE.Group();

  const cloakMat = new THREE.MeshPhysicalMaterial({
    color: '#0e4728',
    roughness: 0.74,
    metalness: 0.06,
    sheen: 0.85,
    sheenColor: new THREE.Color('#32a866'),
    emissive: '#052112',
    emissiveIntensity: 0.3,
    side: THREE.DoubleSide,
  });

  const shadowMat = new THREE.MeshBasicMaterial({ color: '#030604' });

  const steelMat = new THREE.MeshPhysicalMaterial({
    color: '#d8e1eb',
    metalness: 0.94,
    roughness: 0.15,
    clearcoat: 0.95,
    clearcoatRoughness: 0.06,
  });

  const darkArmorMat = new THREE.MeshPhysicalMaterial({
    color: '#3c4652',
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.45,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#f2c86b',
    metalness: 0.92,
    roughness: 0.16,
    emissive: '#4d350a',
    emissiveIntensity: 0.22,
  });

  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: '#eefff2',
    emissive: '#4cff8a',
    emissiveIntensity: 3.6,
    roughness: 0.05,
  });

  // --- 1. Head: Deep Overhanging Hood Cowl + Recessed Titanium Faceplate ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.96, 0);

  const hood = new THREE.Mesh(createOverhangingHoodGeometry(), cloakMat);
  hood.position.set(0, 0.05, -0.02);
  headGroup.add(hood);

  // Deep shadow interior inside the hood behind mask
  const innerShadow = new THREE.Mesh(new THREE.SphereGeometry(0.54, 24, 20), shadowMat);
  innerShadow.scale.set(0.92, 1.08, 0.86);
  innerShadow.position.set(0, -0.02, 0.12);
  headGroup.add(innerShadow);

  // Recessed angular titanium mask sitting authentically *inside* the cowl shadow
  const mask = new THREE.Mesh(createCurvedDoomMaskGeometry(), steelMat);
  mask.position.set(0, -0.04, 0.16);
  headGroup.add(mask);

  // Contoured mouth grill bars following jaw curve
  for (let i = -3; i <= 3; i++) {
    const curveBack = Math.abs(i) * 0.014;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.16, 0.05), darkArmorMat);
    bar.position.set(i * 0.04, -0.27, 0.61 - curveBack);
    headGroup.add(bar);
  }

  // Sleek steel perimeter rivets on temples & jaw
  const rivetGeo = new THREE.SphereGeometry(0.017, 10, 10);
  [
    [-0.27, 0.23, 0.55],
    [0.27, 0.23, 0.55],
    [-0.31, 0.02, 0.55],
    [0.31, 0.02, 0.55],
    [-0.24, -0.25, 0.54],
    [0.24, -0.25, 0.54],
  ].forEach(([rx, ry, rz]) => {
    const r = new THREE.Mesh(rivetGeo, steelMat);
    r.position.set(rx, ry, rz);
    headGroup.add(r);
  });

  // Sharp piercing emerald eyes tucked underneath overhanging brow sockets
  const createEye = (dir) => {
    const eyeShape = new THREE.Shape();
    eyeShape.moveTo(0.0, 0.0);
    eyeShape.lineTo(0.115 * dir, 0.032);
    eyeShape.lineTo(0.092 * dir, -0.018);
    eyeShape.lineTo(0.008 * dir, -0.016);
    eyeShape.closePath();

    const eye = new THREE.Mesh(new THREE.ShapeGeometry(eyeShape), eyeGlowMat);
    eye.position.set(0.078 * dir, 0.03, 0.625);
    return eye;
  };
  headGroup.add(createEye(-1), createEye(1));
  figure.add(headGroup);

  // --- 2. Layered Armored Torso, Sweeping Velvet Cape & Gold Latverian Regalia ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, -0.28, 0);

  // Sculpted armored breastplate + ribbed waist
  const chestPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.64, 0.46, 0.72, 18),
    darkArmorMat
  );
  chestPlate.scale.set(1.22, 1.0, 0.72);
  chestPlate.position.set(0, 0.22, 0);
  torsoGroup.add(chestPlate);

  // Layered pectoral steel armor plates
  [-1, 1].forEach((side) => {
    const pec = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.14), steelMat);
    pec.position.set(side * 0.26, 0.3, 0.38);
    pec.rotation.y = side * -0.18;
    pec.rotation.z = side * 0.06;
    torsoGroup.add(pec);
  });

  // Emerald Latverian velvet tunic + armored belt + gold Sovereign buckle
  const tunic = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.24, 0.16), cloakMat);
  tunic.position.set(0, -0.26, 0.37);
  torsoGroup.add(tunic);

  const waistArmor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.47, 0.49, 0.32, 18),
    darkArmorMat
  );
  waistArmor.scale.set(1.18, 1.0, 0.74);
  waistArmor.position.set(0, -0.24, 0);
  torsoGroup.add(waistArmor);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.13, 0.72), darkArmorMat);
  belt.position.set(0, -0.32, 0.02);
  torsoGroup.add(belt);

  const beltBuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 6), goldMat);
  beltBuckle.rotation.x = Math.PI / 2;
  beltBuckle.position.set(0, -0.32, 0.43);
  torsoGroup.add(beltBuckle);

  // Sweeping Pleated Emerald Cape draping down full back
  const capeUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 1.48, 1.75, 28, 1, true, Math.PI * 0.22, Math.PI * 1.56),
    cloakMat
  );
  capeUpper.rotation.y = Math.PI * 0.5;
  capeUpper.scale.set(1.2, 1.0, 0.88);
  capeUpper.position.set(0, -0.32, -0.08);
  torsoGroup.add(capeUpper);

  // Heavy layered steel shoulder pauldrons
  [-1, 1].forEach((side) => {
    const pOuter = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), steelMat);
    pOuter.scale.set(1.12, 0.76, 1.08);
    pOuter.position.set(side * 0.78, 0.46, 0.02);
    pOuter.rotation.z = side * -0.22;
    torsoGroup.add(pOuter);

    const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 8, 24), goldMat);
    pRim.rotation.x = Math.PI / 2;
    pRim.rotation.y = side * 0.22;
    pRim.position.set(side * 0.79, 0.36, 0.02);
    torsoGroup.add(pRim);
  });

  // Twin Gold Medallion Cloak Clasps + Draped Chain across collar
  [-0.46, 0.46].forEach((cx) => {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 24), goldMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(cx, 0.42, 0.46);
    torsoGroup.add(disc);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), eyeGlowMat);
    gem.position.set(cx, 0.42, 0.5);
    torsoGroup.add(gem);
  });

  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.44, 0.4, 0.48),
    new THREE.Vector3(-0.2, 0.22, 0.54),
    new THREE.Vector3(0, 0.17, 0.56),
    new THREE.Vector3(0.2, 0.22, 0.54),
    new THREE.Vector3(0.44, 0.4, 0.48),
  ]);
  torsoGroup.add(new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 24, 0.02, 8, false), goldMat));

  // --- 3. Connected Armored Upper Arms, Elbow Guards & Arcane Channeling Gauntlets ---
  const palmAuras = [];
  [-1, 1].forEach((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.82, 0.34, 0.04);

    // Upper armored bicep sleeve
    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.145, 0.48, 14),
      darkArmorMat
    );
    upperArm.position.set(side * 0.04, -0.22, 0.04);
    upperArm.rotation.z = side * -0.14;
    upperArm.rotation.x = -0.16;
    arm.add(upperArm);

    // Sculpted steel elbow guard
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), steelMat);
    elbow.position.set(side * 0.07, -0.46, 0.12);
    arm.add(elbow);

    // Raised armored steel forearm gauntlet projecting forward
    const gauntlet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.175, 0.54, 14),
      steelMat
    );
    gauntlet.position.set(side * -0.06, -0.54, 0.38);
    gauntlet.rotation.x = 1.15;
    gauntlet.rotation.z = side * 0.36;
    arm.add(gauntlet);

    // Glowing arcane energy orbs in his armored palms
    const palmCore = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), eyeGlowMat);
    palmCore.position.set(side * -0.2, -0.62, 0.68);
    arm.add(palmCore);
    palmAuras.push(palmCore);

    torsoGroup.add(arm);
  });

  figure.add(torsoGroup);
  return { figure, palmAuras };
}

function createDoomBannerTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const grad = ctx.createRadialGradient(512, 128, 20, 512, 128, 420);
  grad.addColorStop(0, 'rgba(72, 240, 128, 0.22)');
  grad.addColorStop(0.6, 'rgba(235, 194, 103, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.shadowColor = 'rgba(78, 248, 134, 0.85)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#f2fff6';
  ctx.font = 'italic 400 78px Georgia, serif';
  ctx.fillText(text, 512, 112);

  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ebc267';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('— ESHA × HARSHIT —', 512, 184);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Detailed 3D Doctor Doom Sculpture + Latverian Mystic Mandalas + "I love you 3000" tribute.
 */
export function createDrDoomHologram(position) {
  const root = new THREE.Group();
  root.position.copy(position);
  root.visible = false;

  const pivot = new THREE.Group();
  root.add(pivot);

  const { figure: doom, palmAuras } = createDrDoomFigure();
  doom.position.set(0, 0.2, 0);
  doom.scale.setScalar(0.95);
  pivot.add(doom);

  // Dedicated cold-steel highlight + emerald arcane underlight so armor & cloak gleam richly
  const steelKey = new THREE.PointLight('#eef6ff', 2.8, 9, 1.3);
  steelKey.position.set(-1.6, 1.9, 2.8);
  pivot.add(steelKey);

  const emeraldUnderLight = new THREE.PointLight('#4cff8a', 2.2, 7, 1.4);
  emeraldUnderLight.position.set(0, -0.7, 1.5);
  pivot.add(emeraldUnderLight);

  // Rotating Mystic Latverian Mandala behind Doom's shoulders
  const mandalaMat = createMysticMandalaShader();
  const mandala = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), mandalaMat);
  mandala.position.set(0, -0.02, -0.42);
  pivot.add(mandala);

  // Paired glowing arcane magic discs spinning right before each palm
  const handMandalaL = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), mandalaMat);
  handMandalaL.position.set(-0.62, -0.68, 0.92);
  handMandalaL.rotation.y = 0.28;
  pivot.add(handMandalaL);

  const handMandalaR = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), mandalaMat);
  handMandalaR.position.set(0.62, -0.68, 0.92);
  handMandalaR.rotation.y = -0.28;
  pivot.add(handMandalaR);

  // Outer Latverian gold containment ring
  const hudRingB = new THREE.Mesh(
    new THREE.TorusGeometry(2.12, 0.012, 12, 120),
    new THREE.MeshBasicMaterial({
      color: '#ebc267',
      transparent: true,
      opacity: 0.4,
    })
  );
  hudRingB.rotation.x = -0.35;
  hudRingB.rotation.y = 0.22;
  root.add(hudRingB);

  const bannerTex = createDoomBannerTexture('I love you 3000');
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.1),
    new THREE.MeshBasicMaterial({
      map: bannerTex,
      transparent: true,
      depthWrite: false,
    })
  );
  banner.position.set(0, -1.88, 0.38);
  root.add(banner);

  let revealProgress = 0;
  let isActive = false;
  let viewportScale = 1.0;

  function setViewportAspect(aspect) {
    viewportScale = aspect < 0.85 ? THREE.MathUtils.clamp(aspect * 1.15, 0.72, 0.96) : 1.0;
  }

  function setActive(active) {
    isActive = active;
    if (active) {
      root.visible = true;
    }
  }

  function toggle() {
    setActive(!isActive);
    return isActive;
  }

  function update(elapsed, dt) {
    const target = isActive ? 1 : 0;
    revealProgress += (target - revealProgress) * Math.min(1, dt * 4.5);

    if (revealProgress < 0.01 && !isActive) {
      root.visible = false;
      return;
    }

    root.scale.setScalar((0.35 + revealProgress * 0.65) * viewportScale);
    pivot.rotation.y = Math.sin(elapsed * 0.65) * 0.2;
    pivot.position.y = Math.sin(elapsed * 1.3) * 0.07;

    const pulse = 0.92 + Math.sin(elapsed * 4.5) * 0.1;
    palmAuras.forEach((orb) => orb.scale.setScalar(pulse));
    handMandalaL.rotation.z = elapsed * 0.7;
    handMandalaR.rotation.z = -elapsed * 0.7;

    mandalaMat.uniforms.uTime.value = elapsed;
    hudRingB.rotation.z = -elapsed * 0.18;
  }

  return {
    root,
    setViewportAspect,
    setActive,
    toggle,
    isActive: () => isActive,
    update,
  };
}
