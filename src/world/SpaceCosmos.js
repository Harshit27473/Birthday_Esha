import * as THREE from 'three';

function createNebulaCloudTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Layered off-center soft radial gradients to mimic organic cosmic gas clouds
  const puffs = [
    { x: 0.5, y: 0.5, r: 0.48, a: 0.35 },
    { x: 0.38, y: 0.44, r: 0.34, a: 0.25 },
    { x: 0.63, y: 0.54, r: 0.32, a: 0.22 },
    { x: 0.48, y: 0.62, r: 0.28, a: 0.18 },
  ];

  puffs.forEach((p) => {
    const g = ctx.createRadialGradient(
      size * p.x,
      size * p.y,
      2,
      size * p.x,
      size * p.y,
      size * p.r
    );
    g.addColorStop(0, `rgba(255, 255, 255, ${p.a})`);
    g.addColorStop(0.45, `rgba(210, 225, 255, ${p.a * 0.45})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAsteroidGeometry() {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * 3.1 + 0.5) * Math.cos(v.y * 2.7 - 0.3) * Math.sin(v.z * 3.5 + 1.1);
    v.multiplyScalar(0.82 + n * 0.28);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Populates true 3D space surroundings: volumetric drifting nebula clouds,
 * floating lunar rock shards, shooting stars, and a distant ringed planet.
 */
export function createSpaceCosmos(curve) {
  const group = new THREE.Group();

  // 1. 3D Volumetric Nebula Cloud Sprites along the space corridor
  const cloudTex = createNebulaCloudTexture();
  const cloudColors = ['#2a528a', '#7c5548', '#235a6b', '#4d3b6b', '#876348'];
  const clouds = [];

  for (let i = 0; i < 36; i++) {
    const t = (i / 35) * 0.96;
    const pt = curve.getPointAt(t);
    const mat = new THREE.SpriteMaterial({
      map: cloudTex,
      color: new THREE.Color(cloudColors[i % cloudColors.length]),
      transparent: true,
      opacity: 0.14 + (i % 3) * 0.04,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    const side = i % 2 === 0 ? -1 : 1;
    sprite.position.set(
      pt.x + side * (7 + (i % 4) * 4.5),
      pt.y + ((i % 5) - 2) * 3.8,
      pt.z - (i % 3) * 2.5
    );
    const scale = 18 + (i % 4) * 7;
    sprite.scale.set(scale * 1.4, scale, 1);
    group.add(sprite);
    clouds.push({ sprite, baseOpacity: mat.opacity, phase: i * 0.7 });
  }

  // 2. Floating 3D Lunar Rock / Asteroid Shards
  const asteroidGeo = createAsteroidGeometry();
  const asteroidMat = new THREE.MeshStandardMaterial({
    color: '#464a54',
    roughness: 0.9,
    metalness: 0.08,
  });
  const asteroidCount = 48;
  const asteroids = new THREE.InstancedMesh(asteroidGeo, asteroidMat, asteroidCount);
  const dummy = new THREE.Object3D();
  const asteroidData = [];

  for (let i = 0; i < asteroidCount; i++) {
    const t = 0.05 + (i / asteroidCount) * 0.9;
    const pt = curve.getPointAt(t);
    const angle = i * 2.399; // golden angle spread
    const dist = 5.5 + (i % 5) * 2.8;
    const pos = new THREE.Vector3(
      pt.x + Math.cos(angle) * dist,
      pt.y + Math.sin(angle) * dist * 0.75,
      pt.z + ((i % 3) - 1) * 2.0
    );
    asteroidData.push({
      pos,
      scale: 0.06 + (i % 4) * 0.055,
      rotSpeed: 0.12 + (i % 3) * 0.09,
      phase: i * 0.9,
    });
  }
  group.add(asteroids);

  // 3. Distant Ringed Celestial Body in the upper-left deep cosmos
  const planetGroup = new THREE.Group();
  planetGroup.position.set(-42, 16, -96);
  const planetMesh = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 48, 32),
    new THREE.MeshStandardMaterial({
      color: '#5a6e8a',
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  planetGroup.add(planetMesh);
  const planetRing = new THREE.Mesh(
    new THREE.RingGeometry(5.6, 8.8, 72),
    new THREE.MeshBasicMaterial({
      color: '#c9b39c',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    })
  );
  planetRing.rotation.x = Math.PI * 0.38;
  planetRing.rotation.y = -0.35;
  planetGroup.add(planetRing);
  group.add(planetGroup);

  // 4. Periodic Shooting Stars streaking silently across the sky
  const meteors = [];
  const meteorGeo = new THREE.CylinderGeometry(0.0, 0.035, 4.8, 8);
  meteorGeo.rotateZ(Math.PI / 2);

  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#fff4df',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const m = new THREE.Mesh(meteorGeo, mat);
    m.rotation.z = -0.38 - i * 0.12;
    group.add(m);
    meteors.push({
      mesh: m,
      mat,
      period: 6.5 + i * 2.8,
      offset: i * 2.1,
      baseY: 6 + i * 3.5,
      baseZ: -25 - i * 28,
    });
  }

  function update(elapsed) {
    clouds.forEach((c) => {
      c.sprite.material.opacity =
        c.baseOpacity * (0.85 + 0.15 * Math.sin(elapsed * 0.35 + c.phase));
    });

    for (let i = 0; i < asteroidCount; i++) {
      const a = asteroidData[i];
      dummy.position.set(
        a.pos.x,
        a.pos.y + Math.sin(elapsed * 0.4 + a.phase) * 0.18,
        a.pos.z
      );
      dummy.rotation.set(
        elapsed * a.rotSpeed + a.phase,
        elapsed * a.rotSpeed * 0.7,
        a.phase
      );
      dummy.scale.setScalar(a.scale);
      dummy.updateMatrix();
      asteroids.setMatrixAt(i, dummy.matrix);
    }
    asteroids.instanceMatrix.needsUpdate = true;

    planetGroup.rotation.y = elapsed * 0.015;

    meteors.forEach((m) => {
      const cycle = (elapsed + m.offset) % m.period;
      if (cycle < 1.1) {
        const p = cycle / 1.1;
        m.mesh.position.set(-28 + p * 60, m.baseY - p * 16, m.baseZ);
        m.mat.opacity = Math.sin(p * Math.PI) * 0.85;
      } else {
        m.mat.opacity = 0;
      }
    });
  }

  function setPalette(nextCloudColors, ringColor, meteorColor) {
    clouds.forEach((c, idx) => {
      c.sprite.material.color.set(nextCloudColors[idx % nextCloudColors.length]);
    });
    if (ringColor) {
      planetRing.material.color.set(ringColor);
    }
    if (meteorColor) {
      meteors.forEach((m) => m.mat.color.set(meteorColor));
    }
  }

  return { group, setPalette, update };
}
