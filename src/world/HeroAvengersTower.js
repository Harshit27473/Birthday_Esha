import * as THREE from 'three';

function createTowerCurtainWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Deep reflective midnight Stark glass
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#102442');
  bg.addColorStop(0.55, '#0c1a33');
  bg.addColorStop(1, '#081022');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);

  // Horizontal illuminated titanium floor slabs + vertical glass mullions
  ctx.fillStyle = 'rgba(130, 225, 255, 0.24)';
  for (let y = 0; y < 512; y += 22) {
    ctx.fillRect(0, y, 256, 2);
  }
  ctx.fillStyle = 'rgba(180, 232, 255, 0.14)';
  for (let x = 0; x < 256; x += 28) {
    ctx.fillRect(x, 0, 1.5, 512);
  }

  // Warm gold & cool cyan interior office lights
  for (let r = 0; r < 23; r++) {
    const isLoungeFloor = r === 7 || r === 8 || r === 14;
    for (let c = 0; c < 9; c++) {
      const rnd = Math.abs(Math.sin(r * 19.31 + c * 47.13) * 43758.5453) % 1;
      if (!isLoungeFloor && rnd < 0.48) continue;
      ctx.fillStyle = isLoungeFloor || rnd > 0.72 ? '#ffd278' : '#7be8ff';
      ctx.globalAlpha = isLoungeFloor ? 0.65 : 0.22 + (rnd % 0.48);
      ctx.fillRect(c * 28 + 5, r * 22 + 5, 19, 12);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createSilhouetteTowerGeo() {
  // Iconic swept asymmetric Avengers Tower front profile
  const shape = new THREE.Shape();
  shape.moveTo(-1.32, -2.95);
  shape.lineTo(1.22, -2.95);
  shape.lineTo(1.12, -0.35);
  shape.lineTo(1.28, 1.85);
  shape.lineTo(0.84, 2.38);
  shape.lineTo(0.28, 2.02);
  shape.lineTo(0.18, 0.72);
  shape.lineTo(-0.55, 0.42);
  shape.lineTo(-0.92, -0.45);
  shape.lineTo(-1.12, -1.65);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.45,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.725);
  return geo;
}

function buildAvengersEmblem3D(cyanMat, silverMat) {
  const emblem = new THREE.Group();

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.042, 12, 56, Math.PI * 1.54),
    cyanMat
  );
  ring.rotation.z = 0.42;
  emblem.add(ring);

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.115, 1.38, 0.07), cyanMat);
  leftLeg.position.set(-0.19, -0.02, 0.01);
  leftLeg.rotation.z = -0.34;
  emblem.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.095, 1.12, 0.07), cyanMat);
  rightLeg.position.set(0.21, 0.07, 0.01);
  rightLeg.rotation.z = 0.28;
  emblem.add(rightLeg);

  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.095, 0.08), silverMat);
  bar.position.set(0.05, -0.12, 0.03);
  emblem.add(bar);

  const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.2, 4), silverMat);
  arrowTip.rotation.z = -Math.PI / 2;
  arrowTip.position.set(0.49, -0.12, 0.03);
  emblem.add(arrowTip);

  return emblem;
}

/**
 * Hero 3D Avengers Tower centerpiece displayed in the sanctuary instead of the Moon
 * when the Avengers theme is active.
 */
export function createHeroAvengersTower(photoLoader) {
  const group = new THREE.Group();
  group.visible = false;

  const facadeTex = createTowerCurtainWallTexture();
  facadeTex.repeat.set(0.32, 0.22);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#1b3154',
    map: facadeTex,
    emissive: '#8fe6ff',
    emissiveMap: facadeTex,
    emissiveIntensity: 0.82,
    roughness: 0.16,
    metalness: 0.78,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: '#a8bed4',
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 0.75,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: '#182234',
    metalness: 0.85,
    roughness: 0.28,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#f2c166',
    emissive: '#6e4914',
    emissiveIntensity: 0.42,
    metalness: 0.9,
    roughness: 0.18,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: '#e5fbff',
    emissive: '#7be8ff',
    emissiveIntensity: 2.0,
    roughness: 0.12,
  });

  // 1. Sculpted Extruded Glass Tower Silhouette
  const towerBody = new THREE.Mesh(createSilhouetteTowerGeo(), glassMat);
  group.add(towerBody);

  // Sleek metallic architectural spine & swept shoulder trim bands
  [-1.9, -1.1, -0.35, 0.35].forEach((ry, i) => {
    const bandW = 2.5 - i * 0.26;
    const band = new THREE.Mesh(new THREE.BoxGeometry(bandW, 0.055, 1.68), titaniumMat);
    band.position.set(0.08 + i * 0.12, ry, 0);
    group.add(band);
  });

  // Sleek brushed-silver right blade fin extending up to the spire shoulder
  const rightBlade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.2, 1.15), titaniumMat);
  rightBlade.position.set(1.24, -0.22, 0);
  rightBlade.rotation.z = -0.02;
  group.add(rightBlade);

  // 2. Signature Cantilevered Stark Quinjet Landing Deck (upper-left wing)
  const deckGroup = new THREE.Group();
  deckGroup.position.set(-1.18, 0.54, 0.05);

  const deckDeck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.5), darkSteelMat);
  deckGroup.add(deckDeck);

  const deckRim = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.05, 1.56), cyanGlowMat);
  deckRim.position.y = 0.04;
  deckGroup.add(deckRim);

  // Glowing golden lounge window ribbon directly beneath the cantilevered deck
  const loungeGlow = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 1.32), goldMat);
  loungeGlow.position.set(0.32, -0.18, 0);
  deckGroup.add(loungeGlow);

  // Diagonal structural under-strut bracing deck to tower waist
  const strut = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.12, 0.42), titaniumMat);
  strut.position.set(0.32, -0.38, 0);
  strut.rotation.z = 0.56;
  deckGroup.add(strut);

  // Holographic Landing Pad Target Circle
  const padCircle = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.42, 32),
    new THREE.MeshBasicMaterial({ color: '#7be8ff', side: THREE.DoubleSide })
  );
  padCircle.rotation.x = -Math.PI / 2;
  padCircle.position.set(-0.28, 0.09, 0);
  deckGroup.add(padCircle);

  group.add(deckGroup);

  // 3. Giant 3D "A" Avengers Emblem mounted cleanly on front upper shoulder
  const emblem3D = buildAvengersEmblem3D(cyanGlowMat, goldMat);
  emblem3D.position.set(0.56, 1.12, 0.85);
  emblem3D.scale.setScalar(0.84);
  group.add(emblem3D);

  // 4. Floating Stark Holographic Portrait Medallion above Landing Deck
  const holoGroup = new THREE.Group();
  holoGroup.position.set(-1.45, 1.48, 0.15);

  const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 10, 48), cyanGlowMat);
  holoGroup.add(holoRing);

  const portraitMat = new THREE.MeshBasicMaterial({
    color: '#d8f6ff',
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const portraitDisc = new THREE.Mesh(new THREE.CircleGeometry(0.58, 48), portraitMat);
  holoGroup.add(portraitDisc);

  photoLoader.load('/photos/moon-portrait.jpg', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    portraitMat.map = tex;
    portraitMat.needsUpdate = true;
  });

  group.add(holoGroup);

  // 5. Sleek Silver Spire, Arc Reactor Halo & Vertical Sky Beacon
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.12, 1.75, 12), titaniumMat);
  spire.position.set(0.84, 3.05, 0);
  group.add(spire);

  const spireOrb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), cyanGlowMat);
  spireOrb.position.set(0.84, 3.92, 0);
  group.add(spireOrb);

  const skyBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.06, 14, 12),
    new THREE.MeshBasicMaterial({
      color: '#7be8ff',
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  skyBeam.position.set(0.84, 10.9, 0);
  group.add(skyBeam);

  // Base pedestal glow halo & upper orbital Arc Ring
  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.25, 0.032, 10, 64),
    new THREE.MeshBasicMaterial({ color: '#7be8ff', transparent: true, opacity: 0.48 })
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.set(0, -2.95, 0);
  group.add(baseRing);

  const orbitHalo = new THREE.Mesh(
    new THREE.TorusGeometry(2.45, 0.02, 10, 72),
    new THREE.MeshBasicMaterial({ color: '#f5c368', transparent: true, opacity: 0.42 })
  );
  orbitHalo.rotation.x = Math.PI * 0.44;
  orbitHalo.rotation.y = -0.18;
  orbitHalo.position.set(0.1, 0.3, 0);
  group.add(orbitHalo);

  // Warm key & cool cyan architectural fill lighting on the tower
  const towerCyanLight = new THREE.PointLight('#8eeeff', 3.2, 14, 1.3);
  towerCyanLight.position.set(-1.6, 1.4, 3.6);
  group.add(towerCyanLight);

  const towerWarmLight = new THREE.PointLight('#ffd288', 2.4, 14, 1.3);
  towerWarmLight.position.set(2.4, -0.6, 3.4);
  group.add(towerWarmLight);

  function update(elapsed) {
    if (!group.visible) return;
    orbitHalo.rotation.z = elapsed * 0.25;
    holoGroup.position.y = 1.48 + Math.sin(elapsed * 1.35) * 0.05;
  }

  return { group, update };
}
