import * as THREE from 'three';

/**
 * Builds a single cupped, organic tulip petal BufferGeometry.
 */
function createTulipPetalGeometry(height = 0.78, maxHalfWidth = 0.31, bulge = 0.28) {
  const segU = 12;
  const segV = 18;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = base, 1 = tip
    const widthProfile = Math.sin(Math.pow(v, 0.72) * Math.PI * 0.92);
    const radiusProfile = 0.05 + Math.sin(v * Math.PI * 0.8) * bulge;
    const y = v * height;

    for (let iu = 0; iu <= segU; iu++) {
      const u = (iu / segU) * 2 - 1; // -1 .. 1
      const theta = u * (0.48 + 0.35 * widthProfile);
      const r = radiusProfile * (1.0 - 0.14 * u * u) + widthProfile * maxHalfWidth * 0.12;

      const x = Math.sin(theta) * r;
      const z = Math.cos(theta) * r;
      const yCurved = y - 0.04 * u * u * (1.0 - v * 0.5);

      positions.push(x, yCurved, z);
      uvs.push(iu / segU, v);
    }
  }

  const row = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * row + iu;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sweeping botanical tulip leaf geometry.
 */
function createTulipLeafGeometry() {
  const segU = 6;
  const segV = 16;
  const positions = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const width = Math.sin(Math.pow(v, 0.6) * Math.PI) * 0.16;
    const y = v * 1.15;
    const archZ = Math.pow(v, 1.7) * 0.42;

    for (let iu = 0; iu <= segU; iu++) {
      const u = (iu / segU) * 2 - 1;
      const cup = -0.03 * (1 - u * u);
      positions.push(u * width, y, archZ + cup);
    }
  }

  const row = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * row + iu;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSharedTulipGeometries() {
  const outerPetal = createTulipPetalGeometry(0.82, 0.34, 0.31);
  const innerPetal = createTulipPetalGeometry(0.86, 0.3, 0.24);
  const leaf = createTulipLeafGeometry();

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.65, 0),
    new THREE.Vector3(0.05, -1.05, 0.03),
    new THREE.Vector3(-0.04, -0.45, -0.02),
    new THREE.Vector3(0, 0.03, 0),
  ]);
  const stem = new THREE.TubeGeometry(stemCurve, 18, 0.028, 10, false);

  return { outerPetal, innerPetal, leaf, stem };
}

function buildTulipInstance(geometries, petalMat, stemMat, scale = 1) {
  const tulip = new THREE.Group();

  // Stem
  const stemMesh = new THREE.Mesh(geometries.stem, stemMat);
  tulip.add(stemMesh);

  // Two sweeping leaves rising from lower stem
  const leafA = new THREE.Mesh(geometries.leaf, stemMat);
  leafA.position.set(0, -1.35, 0.02);
  leafA.rotation.set(0.18, 0.4, -0.15);
  tulip.add(leafA);

  const leafB = new THREE.Mesh(geometries.leaf, stemMat);
  leafB.position.set(0, -1.2, -0.02);
  leafB.rotation.set(0.15, Math.PI + 0.5, 0.14);
  leafB.scale.setScalar(0.88);
  tulip.add(leafB);

  // Blossom cup: 3 inner petals + 3 outer petals offset by 60°
  const blossom = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const inner = new THREE.Mesh(geometries.innerPetal, petalMat);
    inner.rotation.y = (i / 3) * Math.PI * 2;
    blossom.add(inner);

    const outer = new THREE.Mesh(geometries.outerPetal, petalMat);
    outer.rotation.y = (i / 3) * Math.PI * 2 + Math.PI / 3;
    outer.rotation.x = 0.07;
    blossom.add(outer);
  }
  tulip.add(blossom);

  tulip.scale.setScalar(scale);
  return tulip;
}

/**
 * Populates floating iridescent tulips along the 4-year journey AND
 * a serene tulip bouquet ring around Esha's Chapter V Crystal Heart sanctuary.
 */
export function createTulipGarden(curve, heartPosition) {
  const group = new THREE.Group();
  const geometries = createSharedTulipGeometries();
  const animatedTulips = [];

  const petalPalettes = [
    { color: '#f7f2e8', emissive: '#6e604f' }, // creamy ivory tulip
    { color: '#f2c88f', emissive: '#78522d' }, // warm apricot-amber tulip
    { color: '#e69186', emissive: '#733834' }, // natural coral-rose tulip
    { color: '#c8bddc', emissive: '#4d4666' }, // soft dusty lavender tulip
  ];

  const petalMaterials = petalPalettes.map(
    (p) =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(p.color),
        emissive: new THREE.Color(p.emissive),
        emissiveIntensity: 0.16,
        roughness: 0.24,
        metalness: 0.02,
        transmission: 0.24,
        thickness: 0.35,
        ior: 1.4,
        iridescence: 0.3,
        clearcoat: 0.55,
        side: THREE.DoubleSide,
        envMapIntensity: 1.35,
      })
  );

  const stemMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#5f7d5d'),
    emissive: new THREE.Color('#1d2d1f'),
    emissiveIntensity: 0.18,
    roughness: 0.42,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  // 1. Floating tulips framing the flight path across Chapters 0–4
  const corridorCount = 28;
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < corridorCount; i++) {
    const t = 0.06 + (i / (corridorCount - 1)) * 0.81;
    const basePos = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const side = i % 2 === 0 ? -1 : 1;
    const lateral = (4.2 + (i % 3) * 1.45) * side;
    const vertical = -2.1 + Math.sin(i * 1.7) * 1.1;

    const tulip = buildTulipInstance(
      geometries,
      petalMaterials[i % petalMaterials.length],
      stemMat,
      0.85 + (i % 3) * 0.16
    );

    const pos = basePos
      .clone()
      .addScaledVector(right, lateral)
      .addScaledVector(up, vertical);
    tulip.position.copy(pos);
    tulip.rotation.z = side * -0.14;
    tulip.rotation.y = i * 0.9;

    group.add(tulip);
    animatedTulips.push({
      mesh: tulip,
      basePos: basePos.clone(),
      right: right.clone(),
      lateral,
      vertical,
      baseY: pos.y,
      baseRotZ: tulip.rotation.z,
      phase: i * 0.65,
      orbitData: null,
    });
  }

  // 2. Sanctuary bouquet ring of 8 luminous tulips cradling Chapter V Crystal Heart
  const sanctuaryCount = 8;
  for (let i = 0; i < sanctuaryCount; i++) {
    const angle = (i / sanctuaryCount) * Math.PI * 2;
    const radius = 3.85;
    const tulip = buildTulipInstance(
      geometries,
      petalMaterials[i % petalMaterials.length],
      stemMat,
      0.92
    );

    const pos = new THREE.Vector3(
      heartPosition.x + Math.cos(angle) * radius,
      heartPosition.y - 1.75 + Math.sin(i * 1.3) * 0.25,
      heartPosition.z + Math.sin(angle) * radius
    );
    tulip.position.copy(pos);
    // Tilt gently outward like a blooming crown around the heart
    tulip.lookAt(heartPosition.x, heartPosition.y + 1.4, heartPosition.z);
    tulip.rotateX(0.32);

    group.add(tulip);
    animatedTulips.push({
      mesh: tulip,
      baseY: pos.y,
      baseRotZ: tulip.rotation.z,
      phase: i * 0.8,
      orbitData: { angle, radius, baseRadius: radius },
    });
  }

  function setViewportAspect(aspect) {
    const isPortrait = aspect < 0.95;
    const lateralScale = isPortrait ? THREE.MathUtils.clamp(aspect * 1.1, 0.56, 0.9) : 1.0;

    for (const item of animatedTulips) {
      if (item.orbitData) {
        item.orbitData.radius = isPortrait
          ? item.orbitData.baseRadius * 0.82
          : item.orbitData.baseRadius;
      } else {
        const nextPos = item.basePos
          .clone()
          .addScaledVector(item.right, item.lateral * lateralScale)
          .addScaledVector(up, item.vertical);
        item.mesh.position.x = nextPos.x;
        item.mesh.position.z = nextPos.z;
        item.baseY = nextPos.y;
      }
    }
  }

  function update(elapsed) {
    for (const item of animatedTulips) {
      if (item.orbitData) {
        const a = item.orbitData.angle + elapsed * 0.08;
        item.mesh.position.x = heartPosition.x + Math.cos(a) * item.orbitData.radius;
        item.mesh.position.z = heartPosition.z + Math.sin(a) * item.orbitData.radius;
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 0.95 + item.phase) * 0.14;
      } else {
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 0.85 + item.phase) * 0.16;
        item.mesh.rotation.z = item.baseRotZ + Math.sin(elapsed * 0.7 + item.phase) * 0.05;
      }
    }
  }

  return { group, setViewportAspect, update };
}
