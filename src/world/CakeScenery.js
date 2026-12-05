import * as THREE from 'three';

function createWarmBokehTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 250, 236, 1)');
  g.addColorStop(0.32, 'rgba(255, 212, 152, 0.72)');
  g.addColorStop(1, 'rgba(255, 175, 130, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dedicated Birthday Cake Celebration Scenery (separate from the Moon):
 * A candlelit marble-and-gold celebration table, scattered rose petals & tea lights,
 * draped golden fairy-light curtain archway, and gently rising warm sky lanterns.
 */
export function createCakeScenery(centerPos) {
  const group = new THREE.Group();
  group.position.copy(centerPos);
  group.visible = false;

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#efc675',
    metalness: 0.9,
    roughness: 0.18,
    clearcoat: 0.8,
  });

  const marbleMat = new THREE.MeshPhysicalMaterial({
    color: '#221c26',
    roughness: 0.18,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });

  const bulbMat = new THREE.MeshBasicMaterial({ color: '#f0c478' });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ffdf8c' });
  const bokehTex = createWarmBokehTexture();

  // 1. Round Celebration Marble & Gold Table directly beneath the cake stand
  const tableTopY = -1.62;
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.45, 0.16, 48), marbleMat);
  tableTop.position.y = tableTopY;
  group.add(tableTop);

  const tableGoldRim = new THREE.Mesh(new THREE.TorusGeometry(3.54, 0.045, 12, 72), goldMat);
  tableGoldRim.rotation.x = Math.PI / 2;
  tableGoldRim.position.y = tableTopY + 0.05;
  group.add(tableGoldRim);

  const tablePillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 3.2, 24), marbleMat);
  tablePillar.position.y = tableTopY - 1.65;
  group.add(tablePillar);

  // 2. Warm Tea-Light Candles & Scattered Rose Petals around the Table Edge
  const teaLightGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 14);
  const teaWaxMat = new THREE.MeshStandardMaterial({ color: '#fff4e6', roughness: 0.4 });
  const teaFlameGeo = new THREE.ConeGeometry(0.032, 0.09, 8);
  const teaFlames = [];

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const r = 2.65 + (i % 2) * 0.35;
    const tx = Math.sin(a) * r;
    const tz = Math.cos(a) * r;

    const cup = new THREE.Mesh(teaLightGeo, teaWaxMat);
    cup.position.set(tx, tableTopY + 0.11, tz);
    group.add(cup);

    const flame = new THREE.Mesh(teaFlameGeo, flameMat);
    flame.position.set(tx, tableTopY + 0.19, tz);
    group.add(flame);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: bokehTex,
        color: '#ffcf80',
        transparent: true,
        opacity: 0.46,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(0.5, 0.5, 1);
    halo.position.set(tx, tableTopY + 0.2, tz);
    group.add(halo);

    teaFlames.push({ flame, halo, phase: i * 1.1 });
  }

  // Scattered crimson rose petals on the marble table
  const petalGeo = new THREE.CircleGeometry(0.09, 6);
  const petalMat = new THREE.MeshStandardMaterial({
    color: '#c91c42',
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 28; i++) {
    const a = i * 2.399;
    const r = 1.65 + (i % 5) * 0.32;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.rotation.x = -Math.PI * 0.5;
    petal.rotation.z = i * 0.8;
    petal.scale.set(1.2, 0.85, 1);
    petal.position.set(Math.sin(a) * r, tableTopY + 0.085, Math.cos(a) * r);
    group.add(petal);
  }

  // 3. Curved Floral & Golden Fairy-Light Gazebo Arch Behind the Cake
  const archGroup = new THREE.Group();
  archGroup.position.set(0, -1.6, -3.6);

  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.2, 0, 0.8),
    new THREE.Vector3(-3.8, 3.1, 0.2),
    new THREE.Vector3(-1.8, 4.9, -0.2),
    new THREE.Vector3(0, 5.3, -0.3),
    new THREE.Vector3(1.8, 4.9, -0.2),
    new THREE.Vector3(3.8, 3.1, 0.2),
    new THREE.Vector3(4.2, 0, 0.8),
  ]);
  const archFrame = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 48, 0.055, 10, false), goldMat);
  archGroup.add(archFrame);

  // Warm fairy-light bulbs & soft glow sprites along the gazebo arch + hanging curtain strands
  const archBulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.055, 8, 8);
  for (let i = 0; i <= 24; i++) {
    const pt = archCurve.getPointAt(i / 24);
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.copy(pt);
    archGroup.add(bulb);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: bokehTex,
        color: '#ffd994',
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(0.65, 0.65, 1);
    glow.position.copy(pt);
    archGroup.add(glow);
    archBulbs.push({ glow, phase: i * 0.6 });
  }

  // Vertical curtain fairy-light strands draping softly behind the table
  for (let s = -3; s <= 3; s++) {
    const sx = s * 1.15;
    const strandH = 4.6 - Math.abs(s) * 0.45;
    for (let k = 0; k < 4; k++) {
      const by = 0.7 + k * (strandH / 4.2);
      const bz = -0.6 - Math.abs(s) * 0.12;
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: bokehTex,
          color: k % 2 === 0 ? '#ffe1a6' : '#ffb8c8',
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glow.scale.set(0.45, 0.45, 1);
      glow.position.set(sx, by, bz);
      archGroup.add(glow);
      archBulbs.push({ glow, phase: s * 1.1 + k * 0.8 });
    }
  }

  group.add(archGroup);

  // 4. Gently Rising Warm Floating Lanterns in the Background
  const lanterns = [];
  const lanternGeo = new THREE.CylinderGeometry(0.14, 0.1, 0.32, 12);
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#ffe9c4',
    emissive: '#ffb668',
    emissiveIntensity: 1.05,
    roughness: 0.4,
    transparent: true,
    opacity: 0.9,
  });

  for (let i = 0; i < 12; i++) {
    const l = new THREE.Mesh(lanternGeo, lanternMat);
    const angle = (i / 12) * Math.PI * 1.4 - Math.PI * 0.7;
    const dist = 5.8 + (i % 3) * 2.4;
    const x = Math.sin(angle) * dist;
    const z = -Math.cos(angle) * dist - 2.0;
    const baseY = -2.4 + (i % 4) * 1.5;
    l.position.set(x, baseY, z);
    l.scale.setScalar(0.8 + (i % 3) * 0.18);
    group.add(l);
    lanterns.push({
      mesh: l,
      baseX: x,
      baseY,
      speed: 0.24 + (i % 3) * 0.08,
      phase: i * 1.2,
    });
  }

  // 5. Dedicated Warm Key & Rose Rim Lights for the Cake Celebration
  const cakeKey = new THREE.PointLight('#fff0d4', 1.65, 18, 1.45);
  cakeKey.position.set(-2.5, 3.2, 4.2);
  group.add(cakeKey);

  const cakeRoseFill = new THREE.PointLight('#ffb8ca', 1.1, 16, 1.5);
  cakeRoseFill.position.set(3.2, 1.4, 2.8);
  group.add(cakeRoseFill);

  function update(elapsed) {
    if (!group.visible) return;

    teaFlames.forEach((t) => {
      const s = 0.9 + Math.sin(elapsed * 12.0 + t.phase) * 0.15;
      t.flame.scale.set(1, s, 1);
      t.halo.scale.setScalar(0.46 * s);
    });

    archBulbs.forEach((b) => {
      b.glow.material.opacity = 0.28 + 0.16 * Math.sin(elapsed * 1.6 + b.phase);
    });

    lanterns.forEach((l) => {
      const cycle = ((l.baseY + elapsed * l.speed + 2.5) % 8.5) - 2.5;
      l.mesh.position.y = cycle;
      l.mesh.position.x = l.baseX + Math.sin(elapsed * 0.5 + l.phase) * 0.28;
    });
  }

  return { group, update };
}
