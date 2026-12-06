import * as THREE from 'three';

function createCakeLayerCrossSectionTexture(isTopTier = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Outer frosting border
  ctx.fillStyle = isTopTier ? '#fff8f2' : '#f7e0dc';
  ctx.fillRect(0, 0, 256, 256);

  // Sponge + cream + berry jam layers inside the cut face
  const layers = isTopTier
    ? [
        { y: 20, h: 52, color: '#f5d7a8' }, // vanilla sponge
        { y: 72, h: 24, color: '#fffaf5' }, // whipped cream
        { y: 96, h: 20, color: '#d94862' }, // strawberry rose compote
        { y: 116, h: 56, color: '#f5d7a8' }, // vanilla sponge
        { y: 172, h: 24, color: '#fffaf5' }, // whipped cream
        { y: 196, h: 42, color: '#f5d7a8' }, // base sponge
      ]
    : [
        { y: 18, h: 54, color: '#6b3a34' }, // rich velvet cocoa sponge
        { y: 72, h: 24, color: '#fff6f0' }, // cream cheese frosting
        { y: 96, h: 20, color: '#d94862' }, // raspberry rose filling
        { y: 116, h: 56, color: '#6b3a34' }, // velvet sponge
        { y: 172, h: 24, color: '#fff6f0' }, // cream cheese frosting
        { y: 196, h: 42, color: '#6b3a34' }, // base sponge
      ];

  layers.forEach((l) => {
    ctx.fillStyle = l.color;
    ctx.fillRect(10, l.y, 240, l.h);
  });

  // Subtle sponge crumb speckles
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(60,20,15,0.12)';
    ctx.fillRect(14 + Math.random() * 228, 22 + Math.random() * 212, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSparkleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 252, 244, 1)');
  g.addColorStop(0.35, 'rgba(255, 210, 155, 0.85)');
  g.addColorStop(1, 'rgba(255, 160, 140, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCutFaceMesh(radius, height, angle, mat, flipNormal = false) {
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(radius, height), mat);
  const midR = radius * 0.5;
  // CylinderGeometry angle theta: x = r * sin(theta), z = r * cos(theta)
  plane.position.set(Math.sin(angle) * midR, 0, Math.cos(angle) * midR);
  // Rotate so plane runs radially from center (0,0) outward along angle
  plane.rotation.y = angle + (flipNormal ? -Math.PI * 0.5 : Math.PI * 0.5);
  return plane;
}

function createDigitCandle(digit, waxMat, goldMat, flameMat, sparkleTex) {
  const group = new THREE.Group();
  const radius = 0.036;
  const capGeo = new THREE.SphereGeometry(radius, 10, 10);

  const addStroke = (pts, closed = false) => {
    const vectors = pts.map(([x, y]) => new THREE.Vector3(x, y, 0));
    const curve = new THREE.CatmullRomCurve3(vectors, closed, 'catmullrom', 0.22);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, closed ? 32 : 24, radius, 10, closed),
      waxMat
    );
    group.add(tube);

    if (!closed) {
      [vectors[0], vectors[vectors.length - 1]].forEach((endPt) => {
        const cap = new THREE.Mesh(capGeo, waxMat);
        cap.position.copy(endPt);
        group.add(cap);
      });
    }
  };

  if (digit === '2') {
    addStroke([
      [-0.082, 0.33],
      [-0.01, 0.41],
      [0.082, 0.34],
      [0.058, 0.22],
      [-0.085, 0.06],
    ]);
    addStroke([
      [-0.085, 0.06],
      [0.09, 0.06],
    ]);
  } else if (digit === '0') {
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      pts.push([Math.cos(a) * 0.084, 0.235 + Math.sin(a) * 0.175]);
    }
    addStroke(pts, true);
  } else if (digit === '3') {
    addStroke([
      [-0.075, 0.355],
      [0.0, 0.41],
      [0.08, 0.345],
      [0.07, 0.255],
      [-0.015, 0.235],
    ]);
    addStroke([
      [-0.015, 0.235],
      [0.078, 0.2],
      [0.088, 0.11],
      [0.0, 0.055],
      [-0.08, 0.09],
    ]);
  }

  // Gold candle stand pin at base
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 10), goldMat);
  pin.position.y = 0.02;
  group.add(pin);

  // Dark wick + flickering teardrop flame + glow halo
  const wick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8),
    new THREE.MeshBasicMaterial({ color: '#2b2018' })
  );
  wick.position.y = 0.445;
  group.add(wick);

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.14, 10), flameMat);
  flame.position.y = 0.53;
  group.add(flame);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sparkleTex,
      color: '#ffcf7d',
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.scale.set(0.34, 0.34, 1);
  halo.position.y = 0.53;
  group.add(halo);

  return { group, flame, halo };
}

/**
 * Interactive 3D 2-Tier Birthday Cake on a crystal-gold stand with candles,
 * berries, ganache drips, a descending silver-gold knife, and a real 3D wedge
 * slice that glides onto a dessert plate amidst celebratory sparkles.
 */
export function createBirthdayCake(position) {
  const root = new THREE.Group();
  root.position.copy(position);
  root.visible = false;

  const pivot = new THREE.Group();
  root.add(pivot);

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#d8ab56',
    metalness: 0.88,
    roughness: 0.22,
    clearcoat: 0.65,
  });

  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: '#e8d8ca',
    roughness: 0.28,
    metalness: 0.06,
    clearcoat: 0.5,
  });

  const bottomIcingMat = new THREE.MeshPhysicalMaterial({
    color: '#dfaba4',
    roughness: 0.55,
    metalness: 0.02,
    clearcoat: 0.18,
  });

  const topIcingMat = new THREE.MeshPhysicalMaterial({
    color: '#ebd8c8',
    roughness: 0.5,
    metalness: 0.02,
    clearcoat: 0.2,
  });

  const glazeMat = new THREE.MeshPhysicalMaterial({
    color: '#a81e3c',
    roughness: 0.16,
    metalness: 0.06,
    clearcoat: 0.9,
    emissive: '#26040b',
    emissiveIntensity: 0.1,
  });

  const berryMat = new THREE.MeshPhysicalMaterial({
    color: '#c41c38',
    roughness: 0.24,
    clearcoat: 0.75,
    emissive: '#28040b',
    emissiveIntensity: 0.08,
  });

  const bottomCutMat = new THREE.MeshStandardMaterial({
    map: createCakeLayerCrossSectionTexture(false),
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  const topCutMat = new THREE.MeshStandardMaterial({
    map: createCakeLayerCrossSectionTexture(true),
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  // --- 1. Gold-Trimmed Pedestal Cake Stand ---
  const standGroup = new THREE.Group();
  standGroup.position.y = -0.82;

  const platter = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.72, 0.1, 48), pearlMat);
  standGroup.add(platter);

  const platterRim = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.032, 12, 64), goldMat);
  platterRim.rotation.x = Math.PI / 2;
  platterRim.position.y = 0.03;
  standGroup.add(platterRim);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 0.72, 24), goldMat);
  stem.position.y = -0.4;
  standGroup.add(stem);

  const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.88, 0.12, 32), goldMat);
  baseFoot.position.y = -0.78;
  standGroup.add(baseFoot);

  pivot.add(standGroup);

  // --- 2. Split 3D Cake Body + 50-Degree Wedge Slice ---
  // Slice centered toward front-right (+Z / +X, around angle = 0.35 rad)
  const sliceSpan = Math.PI * 0.28; // ~50 deg wedge
  const sliceStart = 0.08;
  const sliceEnd = sliceStart + sliceSpan;
  const sliceMid = sliceStart + sliceSpan * 0.5;
  const bodySpan = Math.PI * 2 - sliceSpan;

  const mainCakeGroup = new THREE.Group();
  const sliceGroup = new THREE.Group();
  pivot.add(mainCakeGroup, sliceGroup);

  const botR = 1.38;
  const botH = 0.82;
  const botY = -0.36;

  const topR = 0.94;
  const topH = 0.72;
  const topY = 0.41;

  // Main Cake Body (310 degrees)
  const mainBot = new THREE.Mesh(
    new THREE.CylinderGeometry(botR, botR, botH, 48, 1, false, sliceEnd, bodySpan),
    bottomIcingMat
  );
  mainBot.position.y = botY;
  mainCakeGroup.add(mainBot);

  const mainTop = new THREE.Mesh(
    new THREE.CylinderGeometry(topR, topR, topH, 42, 1, false, sliceEnd, bodySpan),
    topIcingMat
  );
  mainTop.position.y = topY;
  mainCakeGroup.add(mainTop);

  // Exposed interior sponge/cream faces on main cake body
  const bodyBotFaceA = createCutFaceMesh(botR, botH, sliceStart, bottomCutMat, true);
  bodyBotFaceA.position.y = botY;
  const bodyBotFaceB = createCutFaceMesh(botR, botH, sliceEnd, bottomCutMat, false);
  bodyBotFaceB.position.y = botY;

  const bodyTopFaceA = createCutFaceMesh(topR, topH, sliceStart, topCutMat, true);
  bodyTopFaceA.position.y = topY;
  const bodyTopFaceB = createCutFaceMesh(topR, topH, sliceEnd, topCutMat, false);
  bodyTopFaceB.position.y = topY;

  mainCakeGroup.add(bodyBotFaceA, bodyBotFaceB, bodyTopFaceA, bodyTopFaceB);

  // Separate 50-Degree Wedge Slice
  const sliceBot = new THREE.Mesh(
    new THREE.CylinderGeometry(botR, botR, botH, 16, 1, false, sliceStart, sliceSpan),
    bottomIcingMat
  );
  sliceBot.position.y = botY;
  sliceGroup.add(sliceBot);

  const sliceTop = new THREE.Mesh(
    new THREE.CylinderGeometry(topR, topR, topH, 14, 1, false, sliceStart, sliceSpan),
    topIcingMat
  );
  sliceTop.position.y = topY;
  sliceGroup.add(sliceTop);

  const sliceBotFaceA = createCutFaceMesh(botR, botH, sliceStart, bottomCutMat, false);
  sliceBotFaceA.position.y = botY;
  const sliceBotFaceB = createCutFaceMesh(botR, botH, sliceEnd, bottomCutMat, true);
  sliceBotFaceB.position.y = botY;

  const sliceTopFaceA = createCutFaceMesh(topR, topH, sliceStart, topCutMat, false);
  sliceTopFaceA.position.y = topY;
  const sliceTopFaceB = createCutFaceMesh(topR, topH, sliceEnd, topCutMat, true);
  sliceTopFaceB.position.y = topY;

  sliceGroup.add(sliceBotFaceA, sliceBotFaceB, sliceTopFaceA, sliceTopFaceB);

  // Helper: attach rim decorations to either mainCakeGroup or sliceGroup based on angle
  const belongsToSlice = (ang) => {
    const a = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return a >= sliceStart && a <= sliceEnd;
  };

  // Glossy berry-rose ganache drips around top rim of bottom & top tiers
  const dripGeo = new THREE.SphereGeometry(0.085, 12, 10);
  const pearlGeo = new THREE.SphereGeometry(0.068, 10, 10);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const targetGroup = belongsToSlice(a) ? sliceGroup : mainCakeGroup;

    // Bottom tier base pearls
    const pearl = new THREE.Mesh(pearlGeo, pearlMat);
    pearl.position.set(Math.sin(a) * (botR + 0.02), botY - botH * 0.45, Math.cos(a) * (botR + 0.02));
    targetGroup.add(pearl);

    // Top tier ganache drips
    const drip = new THREE.Mesh(dripGeo, glazeMat);
    const dripLen = 0.9 + (i % 3) * 0.65;
    drip.scale.set(0.85, dripLen, 0.85);
    drip.position.set(
      Math.sin(a) * (topR + 0.015),
      topY + topH * 0.48 - dripLen * 0.05,
      Math.cos(a) * (topR + 0.015)
    );
    targetGroup.add(drip);
  }

  // Piped cream rosettes & berries on top surface
  const berryGeo = new THREE.ConeGeometry(0.11, 0.2, 12);
  berryGeo.rotateX(Math.PI);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.12;
    const targetGroup = belongsToSlice(a) ? sliceGroup : mainCakeGroup;

    const rosette = new THREE.Mesh(pearlGeo, topIcingMat);
    rosette.scale.set(1.3, 0.9, 1.3);
    rosette.position.set(Math.sin(a) * (topR * 0.72), topY + topH * 0.5 + 0.04, Math.cos(a) * (topR * 0.72));
    targetGroup.add(rosette);

    if (i % 2 === 0) {
      const berry = new THREE.Mesh(berryGeo, berryMat);
      berry.position.set(Math.sin(a) * (topR * 0.72), topY + topH * 0.5 + 0.14, Math.cos(a) * (topR * 0.72));
      targetGroup.add(berry);
    }
  }

  // Top rose-glaze cap on both main & slice
  const mainCap = new THREE.Mesh(
    new THREE.CylinderGeometry(topR * 0.98, topR * 0.98, 0.03, 40, 1, false, sliceEnd, bodySpan),
    glazeMat
  );
  mainCap.position.y = topY + topH * 0.5 + 0.012;
  mainCakeGroup.add(mainCap);

  const sliceCap = new THREE.Mesh(
    new THREE.CylinderGeometry(topR * 0.98, topR * 0.98, 0.03, 14, 1, false, sliceStart, sliceSpan),
    glazeMat
  );
  sliceCap.position.y = topY + topH * 0.5 + 0.012;
  sliceGroup.add(sliceCap);

  // --- 3. "2 0 0 3" Numeral Candles (blow out -> "00" vanishes -> "23" glides together!) ---
  const outerWaxMat = new THREE.MeshPhysicalMaterial({
    color: '#f0d098',
    emissive: '#6e4916',
    emissiveIntensity: 0.16,
    roughness: 0.26,
    metalness: 0.38,
    clearcoat: 0.65,
  });
  const zeroWaxMat = new THREE.MeshPhysicalMaterial({
    color: '#f0d098',
    emissive: '#6e4916',
    emissiveIntensity: 0.16,
    roughness: 0.26,
    metalness: 0.38,
    clearcoat: 0.65,
    transparent: true,
    opacity: 1.0,
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#ffe294',
    transparent: true,
    opacity: 0.96,
  });

  const sparkleTex = createSparkleTexture();
  const candleBaseY = topY + topH * 0.5 + 0.03;
  const candleBaseZ = -0.16;

  const candle2 = createDigitCandle('2', outerWaxMat, goldMat, flameMat, sparkleTex);
  const candle0A = createDigitCandle('0', zeroWaxMat, goldMat, flameMat, sparkleTex);
  const candle0B = createDigitCandle('0', zeroWaxMat, goldMat, flameMat, sparkleTex);
  const candle3 = createDigitCandle('3', outerWaxMat, goldMat, flameMat, sparkleTex);

  const digitSpecs = [
    { obj: candle2, startX: -0.34, targetX: -0.125, isZero: false, phase: 0.0 },
    { obj: candle0A, startX: -0.115, targetX: -0.115, isZero: true, phase: 1.3 },
    { obj: candle0B, startX: 0.115, targetX: 0.115, isZero: true, phase: 2.6 },
    { obj: candle3, startX: 0.34, targetX: 0.125, isZero: false, phase: 3.9 },
  ];

  digitSpecs.forEach((d) => {
    d.obj.group.position.set(d.startX, candleBaseY, candleBaseZ);
    mainCakeGroup.add(d.obj.group);
  });

  const candleLight = new THREE.PointLight('#ffd288', 1.35, 9, 1.6);
  candleLight.position.set(0, topY + 1.15, 0.2);
  pivot.add(candleLight);

  // --- 4. Dessert Plate waiting for the Cut Slice ---
  const plateGroup = new THREE.Group();
  const plateOffset = new THREE.Vector3(Math.sin(sliceMid) * 2.15, -0.52, Math.cos(sliceMid) * 2.15);
  plateGroup.position.copy(plateOffset);
  plateGroup.scale.setScalar(0.001);

  const smallPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.78, 0.06, 36), pearlMat);
  plateGroup.add(smallPlate);

  const smallPlateRim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.022, 10, 48), goldMat);
  smallPlateRim.rotation.x = Math.PI / 2;
  smallPlateRim.position.y = 0.02;
  plateGroup.add(smallPlateRim);
  pivot.add(plateGroup);

  // --- 4b. Choco Lava Cake & Brownie Platter (revealed after cutting cake!) ---
  const dessertSurpriseGroup = new THREE.Group();
  dessertSurpriseGroup.position.set(-1.52, -0.52, 1.48);
  dessertSurpriseGroup.scale.setScalar(0.001);
  dessertSurpriseGroup.visible = false;

  const treatPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 0.88, 0.06, 36), pearlMat);
  dessertSurpriseGroup.add(treatPlate);

  const treatPlateRim = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.022, 10, 48), goldMat);
  treatPlateRim.rotation.x = Math.PI / 2;
  treatPlateRim.position.y = 0.02;
  dessertSurpriseGroup.add(treatPlateRim);

  const cocoaCakeMat = new THREE.MeshStandardMaterial({
    color: '#3a1d15',
    roughness: 0.72,
    metalness: 0.04,
  });
  const moltenLavaMat = new THREE.MeshPhysicalMaterial({
    color: '#1b0905',
    emissive: '#260804',
    emissiveIntensity: 0.2,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const brownieBaseMat = new THREE.MeshStandardMaterial({
    color: '#2c140e',
    roughness: 0.62,
    metalness: 0.04,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    color: '#6e452b',
    roughness: 0.75,
  });
  const sugarDustMat = new THREE.MeshStandardMaterial({
    color: '#f2e9de',
    roughness: 0.9,
  });

  // Warm Choco Lava Cake (left side of surprise platter)
  const lavaCake = new THREE.Group();
  lavaCake.position.set(-0.36, 0.03, 0.06);

  const lavaBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.3, 24), cocoaCakeMat);
  lavaBody.position.y = 0.15;
  lavaCake.add(lavaBody);

  const sugarRim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.02, 8, 24), sugarDustMat);
  sugarRim.rotation.x = Math.PI / 2;
  sugarRim.position.y = 0.3;
  lavaCake.add(sugarRim);

  const lavaPool = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.05, 20), moltenLavaMat);
  lavaPool.position.y = 0.295;
  lavaCake.add(lavaPool);

  // Flowing molten chocolate stream oozing over the side onto the plate
  const lavaDripCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, 0.295, 0.16),
    new THREE.Vector3(0.09, 0.24, 0.29),
    new THREE.Vector3(0.11, 0.11, 0.33),
    new THREE.Vector3(0.12, 0.03, 0.39),
  ]);
  const lavaStream = new THREE.Mesh(
    new THREE.TubeGeometry(lavaDripCurve, 14, 0.038, 8, false),
    moltenLavaMat
  );
  lavaCake.add(lavaStream);

  const lavaPuddle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.018, 16), moltenLavaMat);
  lavaPuddle.position.set(0.12, 0.012, 0.39);
  lavaCake.add(lavaPuddle);
  dessertSurpriseGroup.add(lavaCake);

  // Fudge Brownie Square (right side of surprise platter)
  const brownie = new THREE.Group();
  brownie.position.set(0.38, 0.03, -0.02);
  brownie.rotation.y = 0.28;

  const brownieBlock = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.19, 0.42), brownieBaseMat);
  brownieBlock.position.y = 0.095;
  brownie.add(brownieBlock);

  // Glossy ganache drizzle lines across brownie top
  [-0.11, 0.0, 0.11].forEach((dz) => {
    const drizzle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.032), moltenLavaMat);
    drizzle.position.set(0, 0.195, dz);
    drizzle.rotation.y = 0.22;
    brownie.add(drizzle);
  });

  // Crackle walnut & choco-chunk toppers
  const chunkGeo = new THREE.OctahedronGeometry(0.042, 0);
  [
    [-0.1, 0.21, -0.08, walnutMat],
    [0.12, 0.21, 0.09, walnutMat],
    [0.02, 0.215, 0.01, moltenLavaMat],
    [-0.08, 0.21, 0.1, moltenLavaMat],
  ].forEach(([cx, cy, cz, mat]) => {
    const chunk = new THREE.Mesh(chunkGeo, mat);
    chunk.position.set(cx, cy, cz);
    chunk.scale.set(1.1, 0.7, 1.0);
    brownie.add(chunk);
  });
  dessertSurpriseGroup.add(brownie);

  pivot.add(dessertSurpriseGroup);

  // --- 5. Sleek Silver & Gold Cake Knife (handle outward toward camera, blade inward) ---
  const knifeGroup = new THREE.Group();
  knifeGroup.visible = false;
  knifeGroup.rotation.order = 'YXZ';

  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: '#eef5fc',
    metalness: 0.96,
    roughness: 0.08,
    clearcoat: 1.0,
  });

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.22, 1.65), bladeMat);
  blade.position.z = -0.1;
  knifeGroup.add(blade);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.72, 14), goldMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 1.08;
  knifeGroup.add(handle);

  pivot.add(knifeGroup);

  // --- 6. Celebratory Confetti / Sparkle Burst ---
  const burstCount = 220;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVel = [];
  for (let i = 0; i < burstCount; i++) {
    burstVel.push(new THREE.Vector3());
  }
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = new THREE.PointsMaterial({
    map: sparkleTex,
    color: '#ffe2b8',
    size: 0.34,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  pivot.add(burstPoints);

  let isShown = false;
  let appearProgress = 0;
  let isCutting = false;
  let isCutDone = false;
  let cutAnimTime = 0;
  let burstEnergy = 0;
  let viewportScale = 1.0;

  function igniteCelebration() {
    burstEnergy = 1.0;
    const posAttr = burstGeo.attributes.position;
    for (let i = 0; i < burstCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r0 = 0.35 + Math.random() * 0.65;
      posAttr.setXYZ(
        i,
        Math.sin(phi) * Math.cos(theta) * r0,
        0.4 + Math.random() * 0.6,
        Math.cos(phi) * r0
      );
      const speed = 1.8 + Math.random() * 4.4;
      burstVel[i].set(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.abs(Math.cos(phi)) * speed + 1.4,
        Math.sin(phi) * Math.sin(theta) * speed
      );
    }
    posAttr.needsUpdate = true;
  }

  function setViewportAspect(aspect) {
    viewportScale = aspect < 0.85 ? THREE.MathUtils.clamp(aspect * 1.18, 0.68, 0.95) : 1.0;
  }

  function show() {
    isShown = true;
    root.visible = true;
  }

  function hide() {
    isShown = false;
  }

  function resetSlice() {
    isCutting = false;
    isCutDone = false;
    cutAnimTime = 0;
    mergedBurstDone = false;
    sliceGroup.position.set(0, 0, 0);
    sliceGroup.rotation.set(0, 0, 0);
    plateGroup.scale.setScalar(0.001);
    dessertSurpriseGroup.visible = false;
    dessertSurpriseGroup.scale.setScalar(0.001);
    knifeGroup.visible = false;
    candleLight.intensity = 1.35;
    zeroWaxMat.opacity = 1.0;
    outerWaxMat.emissiveIntensity = 0.16;

    digitSpecs.forEach((d) => {
      d.obj.group.visible = true;
      d.obj.group.position.set(d.startX, candleBaseY, candleBaseZ);
      d.obj.group.rotation.set(0, 0, 0);
      d.obj.group.scale.setScalar(1);
      d.obj.flame.visible = true;
      d.obj.halo.visible = true;
    });
  }

  let mergedBurstDone = false;

  function triggerCut(onCutComplete) {
    if (!isShown) show();
    if (isCutDone) {
      resetSlice();
    }
    if (isCutting) return;
    isCutting = true;
    cutAnimTime = 0;
    mergedBurstDone = false;
    // Schedule completion callback right as the slice lands on the dessert plate
    setTimeout(() => {
      onCutComplete?.();
    }, 2450);
  }

  function update(elapsed, dt) {
    const targetAppear = isShown ? 1 : 0;
    appearProgress += (targetAppear - appearProgress) * Math.min(1, dt * 5.0);

    if (appearProgress < 0.01 && !isShown) {
      root.visible = false;
      return;
    }

    root.scale.setScalar((0.35 + appearProgress * 0.65) * viewportScale);
    pivot.position.y = Math.sin(elapsed * 1.1) * 0.05 - (1 - appearProgress) * 1.2;
    pivot.rotation.y = Math.sin(elapsed * 0.45) * 0.16 - 0.14;

    // Flickering "2 0 0 3" flames before blowing
    if (!isCutting && !isCutDone) {
      digitSpecs.forEach((d) => {
        const s = 0.88 + Math.sin(elapsed * 14.0 + d.phase) * 0.18;
        d.obj.flame.scale.set(1, s, 1);
        d.obj.halo.scale.setScalar(0.34 * s);
      });
    }

    // Multi-stage ceremony: Blow "2003" -> Remove "00" -> Form "23" -> Cut Knife -> Serve Slice
    if (isCutting) {
      cutAnimTime += dt;
      const totalDur = 3.35;
      const p = Math.min(1, cutAnimTime / totalDur);

      // Stage 1 (0 -> 0.16): Blow out all 4 candles
      if (p > 0.06) {
        candleLight.intensity = Math.max(0.45, 1.35 * (1 - (p - 0.06) * 5));
        digitSpecs.forEach((d) => {
          d.obj.flame.visible = false;
          d.obj.halo.visible = false;
        });
      }

      // Stage 2 (0.14 -> 0.44): Middle "00" candles lift & vanish; "2" and "3" glide together into "23"
      if (p > 0.14) {
        const zeroP = THREE.MathUtils.smoothstep((p - 0.14) / 0.24, 0, 1);
        zeroWaxMat.opacity = Math.max(0, 1 - zeroP);

        digitSpecs.forEach((d) => {
          if (d.isZero) {
            d.obj.group.position.y = candleBaseY + zeroP * 0.72;
            d.obj.group.rotation.y = zeroP * 1.6;
            d.obj.group.scale.setScalar(Math.max(0.01, 1 - zeroP * 0.85));
            if (zeroP >= 0.99) d.obj.group.visible = false;
          } else {
            const mergeP = THREE.MathUtils.smoothstep((p - 0.2) / 0.24, 0, 1);
            d.obj.group.position.x = THREE.MathUtils.lerp(d.startX, d.targetX, mergeP);
            d.obj.group.position.y = candleBaseY + Math.sin(mergeP * Math.PI) * 0.08;
          }
        });

        if (p >= 0.42 && !mergedBurstDone) {
          mergedBurstDone = true;
          outerWaxMat.emissiveIntensity = 0.42;
          igniteCelebration();
        }
      }

      // Stage 3 (0.45 -> 0.72): Silver-gold knife slices cleanly along both cut edges
      if (p >= 0.45 && p < 0.74) {
        knifeGroup.visible = true;
        const knifeStage = (p - 0.45) / 0.29;
        const cutAngle = knifeStage < 0.5 ? sliceStart : sliceEnd;
        const subP = (knifeStage % 0.5) / 0.5;
        const plunge = Math.sin(subP * Math.PI);

        knifeGroup.rotation.set(0.24 * (1 - plunge), cutAngle, 0);
        knifeGroup.position.set(
          Math.sin(cutAngle) * 0.78,
          1.5 - plunge * 1.85,
          Math.cos(cutAngle) * 0.78
        );
      } else {
        knifeGroup.visible = false;
      }

      // Stage 4 (0.68 -> 1.0): Dessert plate appears, wedge slice glides onto plate, & Choco Lava + Brownie pop up
      if (p > 0.68) {
        const slideP = THREE.MathUtils.smoothstep((p - 0.68) / 0.32, 0, 1);
        plateGroup.scale.setScalar(Math.max(0.001, slideP));

        const arcLift = Math.sin(slideP * Math.PI) * 0.45;
        sliceGroup.position.set(
          Math.sin(sliceMid) * (1.72 * slideP),
          arcLift + slideP * 0.34,
          Math.cos(sliceMid) * (1.72 * slideP)
        );
        sliceGroup.rotation.y = slideP * 0.18;
      }

      if (p > 0.78) {
        dessertSurpriseGroup.visible = true;
        const treatP = THREE.MathUtils.smoothstep((p - 0.78) / 0.22, 0, 1);
        const popScale = Math.max(0.001, treatP + Math.sin(treatP * Math.PI) * 0.1);
        dessertSurpriseGroup.scale.setScalar(popScale);
      }

      if (p >= 1) {
        outerWaxMat.emissiveIntensity = 0.22;
        dessertSurpriseGroup.scale.setScalar(1);
        isCutting = false;
        isCutDone = true;
      }
    }

    // Celebratory sparkles update
    if (burstEnergy > 0.005) {
      const posAttr = burstGeo.attributes.position;
      for (let i = 0; i < burstCount; i++) {
        burstVel[i].y -= dt * 2.2;
        posAttr.setXYZ(
          i,
          posAttr.getX(i) + burstVel[i].x * dt,
          posAttr.getY(i) + burstVel[i].y * dt,
          posAttr.getZ(i) + burstVel[i].z * dt
        );
      }
      posAttr.needsUpdate = true;
      burstEnergy *= 0.985;
      burstMat.opacity = Math.min(burstEnergy * 1.3, 0.95);
    } else {
      burstMat.opacity = 0;
    }
  }

  return {
    root,
    interactiveMeshes: [mainBot, mainTop, sliceBot, sliceTop],
    setViewportAspect,
    show,
    hide,
    resetSlice,
    triggerCut,
    isShown: () => isShown,
    isCutDone: () => isCutDone,
    update,
  };
}
