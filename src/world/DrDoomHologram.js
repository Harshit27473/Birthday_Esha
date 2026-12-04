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

        // Rotating coordinate frames for concentric Latverian arcane sigils
        float c1 = cos(uTime * 0.45);
        float s1 = sin(uTime * 0.45);
        vec2 p1 = mat2(c1, -s1, s1, c1) * p;

        float c2 = cos(-uTime * 0.35 + 0.5236);
        float s2 = sin(-uTime * 0.35 + 0.5236);
        vec2 p2 = mat2(c2, -s2, s2, c2) * p;

        float outerRing = exp(-pow((r - 0.88) * 32.0, 2.0));
        float runeRing = exp(-pow((r - 0.78) * 26.0, 2.0)) * (0.45 + 0.55 * step(0.15, sin(ang * 24.0 + uTime * 2.2)));
        float innerRing = exp(-pow((r - 0.56) * 30.0, 2.0));

        // Overlapping sacred triangles (hexagram seal)
        float triA = exp(-pow(abs(sdPolygon(p1, 0.38, 3.0)) * 34.0, 2.0));
        float triB = exp(-pow(abs(sdPolygon(p2, 0.38, 3.0)) * 34.0, 2.0));
        float squareSeal = exp(-pow(abs(sdPolygon(p1, 0.56, 6.0)) * 34.0, 2.0));

        float coreGlow = exp(-r * r * 14.0) * 0.55;

        float emerald = outerRing * 0.7 + runeRing * 0.85 + innerRing * 0.75 + triA + triB + coreGlow;
        float gold = squareSeal * 0.9 + outerRing * 0.45;

        vec3 col = vec3(0.28, 0.96, 0.52) * emerald + vec3(0.94, 0.78, 0.4) * gold;
        float alpha = clamp(emerald + gold * 0.8, 0.0, 1.0) * smoothstep(1.0, 0.88, r);
        gl_FragColor = vec4(col, alpha * 0.92);
      }
    `,
  });
}

function createCurvedDoomMaskGeometry() {
  // Center phi at +PI/2 so the front of the mask naturally faces +Z (x=width, y=height, z=depth)
  const geo = new THREE.SphereGeometry(
    0.62,
    56,
    44,
    Math.PI * 0.5 - Math.PI * 0.36,
    Math.PI * 0.72,
    0.26,
    Math.PI - 0.52
  );
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Three.js SphereGeometry with phiStart = -0.42*PI puts center face along +X or +Z depending on angle:
    // Let's normalize orientation cleanly by working in standard spherical coordinates:
    // Rotate internally so face points toward +Z by swapping/checking:
    const nx = x / 0.62;
    const ny = y / 0.62;
    const nz = z / 0.62;

    // Taper jaw narrower below cheeks
    const jawTaper = ny < 0 ? 1.0 - Math.abs(ny) * 0.34 : 1.0 - ny * 0.14;
    x *= jawTaper * 0.84;
    y *= 1.18;

    // Prominent sculpted brow ridge angled menacingly inward
    const browY = 0.2 + Math.abs(nx) * 0.09;
    const browDist = Math.exp(-Math.pow((ny - browY) * 8.5, 2.0));
    z += browDist * 0.085 * (1.0 - Math.abs(nx) * 0.3);

    // Deep recessed eye sockets below brow ridge
    const eyeSocketL = Math.exp(-Math.pow((nx + 0.26) * 6.5, 2.0) - Math.pow((ny - 0.09) * 9.5, 2.0));
    const eyeSocketR = Math.exp(-Math.pow((nx - 0.26) * 6.5, 2.0) - Math.pow((ny - 0.09) * 9.5, 2.0));
    z -= (eyeSocketL + eyeSocketR) * 0.09;

    // Sharp chiseled nose bridge & nasal point
    const noseBridge = Math.exp(-Math.pow(nx * 10.5, 2.0)) * Math.exp(-Math.pow((ny - 0.01) * 4.2, 2.0));
    z += noseBridge * 0.125;

    // High angular cheekbones
    const cheekL = Math.exp(-Math.pow((nx + 0.44) * 5.2, 2.0) - Math.pow((ny + 0.08) * 6.0, 2.0));
    const cheekR = Math.exp(-Math.pow((nx - 0.44) * 5.2, 2.0) - Math.pow((ny + 0.08) * 6.0, 2.0));
    z += (cheekL + cheekR) * 0.055;

    // Slight chin projection & flat armored faceplate plane around mouth
    const mouthArea = Math.exp(-Math.pow(nx * 4.2, 2.0) - Math.pow((ny + 0.34) * 5.5, 2.0));
    z -= mouthArea * 0.025;
    const chin = Math.exp(-Math.pow(nx * 5.0, 2.0) - Math.pow((ny + 0.68) * 6.5, 2.0));
    z += chin * 0.05;

    // Keep subtle thickness curve
    z *= nz > 0 ? 0.92 : 0.9;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

function createSculptedHoodGeometry() {
  const geo = new THREE.SphereGeometry(0.84, 52, 40);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / 0.84;
    const ny = y / 0.84;
    const nz = z / 0.84;

    x *= 0.94;
    y *= 1.14;
    z *= 1.04;

    // Peaked medieval cowl crest at top front
    if (ny > 0.35) {
      const peak = Math.pow((ny - 0.35) / 0.65, 1.4);
      const centerRidge = Math.exp(-Math.pow(nx * 4.2, 2.0));
      y += peak * centerRidge * 0.24;
      z += peak * 0.22;
      x *= 1.0 - peak * 0.16;
    }

    // Hollow out front opening so the steel mask sits cleanly inside shadow
    if (nz > 0.35 && ny > -0.65 && ny < 0.68 && Math.abs(nx) < 0.68) {
      const openFactor =
        Math.cos((nx / 0.68) * Math.PI * 0.5) *
        Math.cos(((ny - 0.02) / 0.68) * Math.PI * 0.5);
      z -= Math.max(0, openFactor) * 0.42;
    }

    // Flare outer cowl edges slightly forward around temples/cheeks
    const rimFlare = Math.exp(-Math.pow((nz - 0.42) * 4.5, 2.0)) * Math.exp(-Math.pow(ny * 1.4, 2.0));
    z += rimFlare * 0.16;
    x *= 1.0 + rimFlare * 0.08;

    // Gentle vertical cloth folds on the sides/back
    const fold = Math.sin(Math.atan2(x, z) * 9.0) * 0.025 * (1.0 - Math.max(0, nz));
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
    color: '#0c3b22',
    roughness: 0.78,
    metalness: 0.08,
    sheen: 0.7,
    sheenColor: new THREE.Color('#2d8a55'),
    emissive: '#041a0d',
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide,
  });

  const shadowMat = new THREE.MeshBasicMaterial({ color: '#030604' });

  const steelMat = new THREE.MeshPhysicalMaterial({
    color: '#cfd9e2',
    metalness: 0.94,
    roughness: 0.16,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
  });

  const gunmetalMat = new THREE.MeshPhysicalMaterial({
    color: '#5a6570',
    metalness: 0.88,
    roughness: 0.26,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#ebc267',
    metalness: 0.92,
    roughness: 0.16,
    emissive: '#4d370c',
    emissiveIntensity: 0.25,
  });

  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: '#e6ffee',
    emissive: '#4cff8a',
    emissiveIntensity: 3.4,
    roughness: 0.05,
  });

  // --- 1. Head: Peaked Hood, Deep Shadow Cowl, Sculpted Steel Faceplate ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.92, 0);

  const hood = new THREE.Mesh(createSculptedHoodGeometry(), cloakMat);
  hood.position.set(0, 0.04, -0.06);
  headGroup.add(hood);

  // Inner cowl shadow sphere behind mask
  const innerShadow = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 20), shadowMat);
  innerShadow.scale.set(0.9, 1.08, 0.82);
  innerShadow.position.set(0, -0.02, 0.05);
  headGroup.add(innerShadow);

  // Sculpted steel mask facing +Z
  const mask = new THREE.Mesh(createCurvedDoomMaskGeometry(), steelMat);
  mask.position.set(0, -0.04, 0.14);
  headGroup.add(mask);

  // Dark recessed mouth grill cavity + steel mouth guard + vertical vent bars
  const mouthCavity = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), shadowMat);
  mouthCavity.position.set(0, -0.35, 0.65);
  headGroup.add(mouthCavity);

  const mouthFrame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.09), steelMat);
  mouthFrame.position.set(0, -0.24, 0.66);
  headGroup.add(mouthFrame);

  const chinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.09), steelMat);
  chinFrame.position.set(0, -0.46, 0.64);
  headGroup.add(chinFrame);

  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.21, 0.055), steelMat);
    const curveBack = Math.abs(i) * 0.01;
    bar.position.set(i * 0.046, -0.35, 0.68 - curveBack);
    headGroup.add(bar);
  }

  // Gleaming steel perimeter rivets on temples & jaw
  const rivetGeo = new THREE.SphereGeometry(0.02, 10, 10);
  const rivetPositions = [
    [-0.32, 0.28, 0.56],
    [0.32, 0.28, 0.56],
    [-0.37, 0.04, 0.56],
    [0.37, 0.04, 0.56],
    [-0.29, -0.28, 0.57],
    [0.29, -0.28, 0.57],
  ];
  rivetPositions.forEach(([rx, ry, rz]) => {
    const r = new THREE.Mesh(rivetGeo, steelMat);
    r.position.set(rx, ry, rz);
    headGroup.add(r);
  });

  // Glowing emerald-green eyes set deep inside the sculpted sockets
  const createEye = (dir) => {
    const eyeShape = new THREE.Shape();
    eyeShape.moveTo(0.0, 0.0);
    eyeShape.lineTo(0.14 * dir, 0.036);
    eyeShape.lineTo(0.11 * dir, -0.022);
    eyeShape.lineTo(0.01 * dir, -0.02);
    eyeShape.closePath();

    const eye = new THREE.Mesh(new THREE.ShapeGeometry(eyeShape), eyeGlowMat);
    eye.position.set(0.09 * dir, 0.085, 0.67);
    return eye;
  };
  headGroup.add(createEye(-1), createEye(1));

  figure.add(headGroup);

  // --- 2. Broad Armored Torso, Draped Emerald Cloak, Gold Clasps & Chain ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, -0.32, 0);

  // Gunmetal armored chestplate
  const chestPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.5, 1.05, 18),
    gunmetalMat
  );
  chestPlate.scale.set(1.22, 1.0, 0.72);
  torsoGroup.add(chestPlate);

  // Emerald Latverian tunic tabard over chest center
  const tunic = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.02, 0.14), cloakMat);
  tunic.position.set(0, -0.04, 0.44);
  torsoGroup.add(tunic);

  // Sweeping Emerald Cloak Mantle & Shoulder Pauldron Drapes
  const shoulderCloak = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 1.38, 1.18, 24, 1, true, Math.PI * 0.25, Math.PI * 1.5),
    cloakMat
  );
  shoulderCloak.rotation.y = Math.PI * 0.5;
  shoulderCloak.scale.set(1.18, 1.0, 0.85);
  shoulderCloak.position.set(0, -0.02, -0.06);
  torsoGroup.add(shoulderCloak);

  // Sculpted armored pauldrons
  [-0.78, 0.78].forEach((sx) => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), steelMat);
    pauldron.scale.set(1.05, 0.78, 1.05);
    pauldron.position.set(sx, 0.42, 0.04);
    torsoGroup.add(pauldron);
  });

  // Twin Gold Medallion Cloak Clasps + Draped Gold Chain across collar
  [-0.48, 0.48].forEach((cx) => {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 24), goldMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(cx, 0.38, 0.48);
    torsoGroup.add(disc);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), eyeGlowMat);
    gem.position.set(cx, 0.38, 0.52);
    torsoGroup.add(gem);
  });

  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.46, 0.36, 0.5),
    new THREE.Vector3(-0.22, 0.19, 0.56),
    new THREE.Vector3(0, 0.14, 0.58),
    new THREE.Vector3(0.22, 0.19, 0.56),
    new THREE.Vector3(0.46, 0.36, 0.5),
  ]);
  const chainMesh = new THREE.Mesh(
    new THREE.TubeGeometry(chainCurve, 24, 0.022, 8, false),
    goldMat
  );
  torsoGroup.add(chainMesh);

  // Raised steel-armored forearms channeling arcane magic
  [-1, 1].forEach((side) => {
    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.58, 14), steelMat);
    gauntlet.position.set(side * 0.74, -0.14, 0.48);
    gauntlet.rotation.x = 1.05;
    gauntlet.rotation.z = side * 0.38;
    torsoGroup.add(gauntlet);

    const palmAura = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), eyeGlowMat);
    palmAura.position.set(side * 0.55, -0.28, 0.76);
    torsoGroup.add(palmAura);
  });

  figure.add(torsoGroup);
  return figure;
}

function createDoomBannerTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const grad = ctx.createRadialGradient(512, 128, 20, 512, 128, 420);
  grad.addColorStop(0, 'rgba(72, 240, 128, 0.24)');
  grad.addColorStop(0.6, 'rgba(235, 194, 103, 0.1)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.shadowColor = 'rgba(78, 248, 134, 0.9)';
  ctx.shadowBlur = 24;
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
 * Detailed 3D Doctor Doom Sculpture + Latverian Mystic Mandala + "I love you 3000" tribute.
 */
export function createDrDoomHologram(position) {
  const root = new THREE.Group();
  root.position.copy(position);
  root.visible = false;

  const pivot = new THREE.Group();
  root.add(pivot);

  const doom = createDrDoomFigure();
  doom.position.set(0, 0.2, 0);
  doom.scale.setScalar(0.92);
  pivot.add(doom);

  // Rotating Mystic Latverian Mandala behind & around Doom's torso
  const mandalaMat = createMysticMandalaShader();
  const mandala = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), mandalaMat);
  mandala.position.set(0, -0.05, -0.35);
  pivot.add(mandala);

  // Smaller glowing emerald arcane sigil floating between his gauntlets
  const handMandala = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), mandalaMat);
  handMandala.position.set(0, -0.58, 0.95);
  pivot.add(handMandala);

  // Subtle gold outer holographic frame ring
  const hudRingB = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.01, 12, 120),
    new THREE.MeshBasicMaterial({
      color: '#ebc267',
      transparent: true,
      opacity: 0.38,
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
  banner.position.set(0, -1.78, 0.38);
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
    pivot.rotation.y = Math.sin(elapsed * 0.72) * 0.24;
    pivot.position.y = Math.sin(elapsed * 1.3) * 0.08;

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
