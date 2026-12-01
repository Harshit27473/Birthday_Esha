import * as THREE from 'three';

function createTriangleCoreGeometry(radius = 0.42) {
  const shape = new THREE.Shape();
  const r = radius;
  // Inverted rounded triangle (classic Stark chest reactor)
  const pts = [
    new THREE.Vector2(0, -r * 0.92),
    new THREE.Vector2(r * 0.96, r * 0.62),
    new THREE.Vector2(-r * 0.96, r * 0.62),
  ];
  shape.moveTo(pts[0].x, pts[0].y);
  shape.lineTo(pts[1].x, pts[1].y);
  shape.lineTo(pts[2].x, pts[2].y);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 4,
  });
  geo.center();
  return geo;
}

function createArcReactor() {
  const group = new THREE.Group();

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: '#d9f8ff',
    emissive: '#66e3ff',
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: '#c8d4e0',
    metalness: 0.9,
    roughness: 0.2,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: '#e6b87d',
    metalness: 0.85,
    roughness: 0.25,
  });

  // Outer housing ring
  group.add(new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.055, 16, 64), metalMat));
  // Glowing plasma ring
  group.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.032, 16, 64), cyanGlowMat));

  // 10 copper induction coils around the ring
  const coilGeo = new THREE.BoxGeometry(0.08, 0.16, 0.11);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const coil = new THREE.Mesh(coilGeo, copperMat);
    coil.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
    coil.rotation.z = a + Math.PI / 2;
    group.add(coil);
  }

  // Central triangular reactor core
  const triCore = new THREE.Mesh(createTriangleCoreGeometry(0.38), cyanGlowMat);
  triCore.position.z = 0.02;
  group.add(triCore);

  return group;
}

function createIronManHelmet() {
  const group = new THREE.Group();

  const redArmorMat = new THREE.MeshPhysicalMaterial({
    color: '#a3171e',
    metalness: 0.82,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: '#380508',
    emissiveIntensity: 0.35,
  });

  const goldFaceMat = new THREE.MeshPhysicalMaterial({
    color: '#f2c166',
    metalness: 0.88,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: '#593d12',
    emissiveIntensity: 0.25,
  });

  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: '#e8fbff',
    emissive: '#7be8ff',
    emissiveIntensity: 2.6,
    roughness: 0.1,
  });

  // Sculpted helmet cranium
  const craniumGeo = new THREE.SphereGeometry(0.78, 36, 28);
  craniumGeo.scale(0.86, 1.08, 0.94);
  const cranium = new THREE.Mesh(craniumGeo, redArmorMat);
  group.add(cranium);

  // Side ear pods
  const earGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 20);
  earGeo.rotateZ(Math.PI / 2);
  const leftEar = new THREE.Mesh(earGeo, goldFaceMat);
  leftEar.position.set(-0.67, -0.05, 0.05);
  group.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, goldFaceMat);
  rightEar.position.set(0.67, -0.05, 0.05);
  group.add(rightEar);

  // Iconic angular Gold Faceplate
  const faceShape = new THREE.Shape();
  faceShape.moveTo(-0.34, 0.56);
  faceShape.lineTo(-0.14, 0.44);
  faceShape.lineTo(0.14, 0.44);
  faceShape.lineTo(0.34, 0.56);
  faceShape.lineTo(0.54, 0.22);
  faceShape.lineTo(0.46, -0.32);
  faceShape.lineTo(0.28, -0.74);
  faceShape.lineTo(0.14, -0.82);
  faceShape.lineTo(-0.14, -0.82);
  faceShape.lineTo(-0.28, -0.74);
  faceShape.lineTo(-0.46, -0.32);
  faceShape.lineTo(-0.54, 0.22);
  faceShape.closePath();

  const faceGeo = new THREE.ExtrudeGeometry(faceShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 5,
  });
  faceGeo.center();
  const faceplate = new THREE.Mesh(faceGeo, goldFaceMat);
  faceplate.position.set(0, -0.08, 0.62);
  group.add(faceplate);

  // Red jaw accent slit
  const jawSlit = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.055, 0.06),
    redArmorMat
  );
  jawSlit.position.set(0, -0.66, 0.72);
  group.add(jawSlit);

  // Glowing slanted Stark eyes
  const createEye = (dir) => {
    const eyeShape = new THREE.Shape();
    eyeShape.moveTo(0.06 * dir, 0.03);
    eyeShape.lineTo(0.36 * dir, 0.11);
    eyeShape.lineTo(0.31 * dir, -0.03);
    eyeShape.lineTo(0.08 * dir, -0.05);
    eyeShape.closePath();

    const geo = new THREE.ExtrudeGeometry(eyeShape, {
      depth: 0.04,
      bevelEnabled: false,
    });
    const eye = new THREE.Mesh(geo, eyeGlowMat);
    eye.position.set(0.04 * dir, 0.08, 0.72);
    return eye;
  };
  group.add(createEye(-1));
  group.add(createEye(1));

  return group;
}

function createTextBannerTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Soft Stark holographic glow behind text
  const grad = ctx.createRadialGradient(512, 128, 20, 512, 128, 420);
  grad.addColorStop(0, 'rgba(110, 226, 255, 0.22)');
  grad.addColorStop(0.6, 'rgba(242, 193, 102, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.shadowColor = 'rgba(120, 232, 255, 0.9)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#f5fcff';
  ctx.font = 'italic 400 78px Georgia, serif';
  ctx.fillText(text, 512, 112);

  ctx.shadowBlur = 10;
  ctx.fillStyle = '#f5cb78';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('— ESHA × HARSHIT —', 512, 184);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 3D Iron Man Helmet + Arc Reactor + "I love you 3000" hologram tribute.
 */
export function createIronManHologram(position) {
  const root = new THREE.Group();
  root.position.copy(position);
  root.visible = false;

  const pivot = new THREE.Group();
  root.add(pivot);

  const helmet = createIronManHelmet();
  helmet.position.set(0, 0.72, 0);
  helmet.scale.setScalar(0.95);
  pivot.add(helmet);

  const reactor = createArcReactor();
  reactor.position.set(0, -0.62, 0.25);
  reactor.scale.setScalar(0.75);
  pivot.add(reactor);

  // Holographic HUD rings around the tribute
  const hudRingA = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.012, 12, 120),
    new THREE.MeshBasicMaterial({
      color: '#7be8ff',
      transparent: true,
      opacity: 0.45,
    })
  );
  hudRingA.rotation.x = 0.28;
  root.add(hudRingA);

  const hudRingB = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.009, 12, 120),
    new THREE.MeshBasicMaterial({
      color: '#f2c166',
      transparent: true,
      opacity: 0.38,
    })
  );
  hudRingB.rotation.x = -0.35;
  hudRingB.rotation.y = 0.22;
  root.add(hudRingB);

  // "I love you 3000" glowing floating holographic banner
  const bannerTex = createTextBannerTexture('I love you 3000');
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.1),
    new THREE.MeshBasicMaterial({
      map: bannerTex,
      transparent: true,
      depthWrite: false,
    })
  );
  banner.position.set(0, -1.65, 0.35);
  root.add(banner);

  let revealProgress = 0;
  let isActive = false;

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

    root.scale.setScalar(0.35 + revealProgress * 0.65);
    pivot.rotation.y = Math.sin(elapsed * 0.85) * 0.32;
    pivot.position.y = Math.sin(elapsed * 1.4) * 0.09;

    reactor.rotation.z = elapsed * 0.9;
    hudRingA.rotation.z = elapsed * 0.25;
    hudRingB.rotation.z = -elapsed * 0.18;
  }

  return {
    root,
    setActive,
    toggle,
    isActive: () => isActive,
    update,
  };
}
