import * as THREE from 'three';

function createSculptedHeartGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.42);
  shape.bezierCurveTo(0.12, -0.34, 0.56, -0.06, 0.56, 0.24);
  shape.bezierCurveTo(0.56, 0.5, 0.26, 0.58, 0, 0.32);
  shape.bezierCurveTo(-0.26, 0.58, -0.56, 0.5, -0.56, 0.24);
  shape.bezierCurveTo(-0.56, -0.06, -0.12, -0.34, 0, -0.42);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.065,
    bevelSize: 0.055,
    bevelSegments: 5,
    curveSegments: 24,
  });
  geo.center();
  return geo;
}

/**
 * Populates sculpted luminous 3D hearts along the journey corridor AND
 * an orbiting crown of crystal-rose hearts around Esha's Chapter 5 Moon Sanctuary.
 */
export function createHeartGarden(curve, sanctuaryPosition) {
  const group = new THREE.Group();
  const heartGeo = createSculptedHeartGeometry();
  const haloGeo = new THREE.TorusGeometry(0.68, 0.015, 10, 48);

  const palettes = [
    { color: '#e62e53', emissive: '#6e0d24' }, // ruby rose heart
    { color: '#f58ca3', emissive: '#752b3d' }, // soft blush crystal heart
    { color: '#f5cfa0', emissive: '#6e4e2c' }, // warm champagne-gold heart
    { color: '#b81436', emissive: '#4d0618' }, // deep crimson velvet heart
  ];

  const heartMaterials = palettes.map(
    (p) =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(p.color),
        emissive: new THREE.Color(p.emissive),
        emissiveIntensity: 0.32,
        roughness: 0.16,
        metalness: 0.14,
        transparent: true,
        opacity: 0.9,
        iridescence: 0.55,
        clearcoat: 1.0,
        envMapIntensity: 1.6,
      })
  );

  const rimMat = new THREE.MeshStandardMaterial({
    color: '#ffe0ba',
    metalness: 0.9,
    roughness: 0.2,
    emissive: '#6e5028',
    emissiveIntensity: 0.22,
  });

  const animatedHearts = [];
  const up = new THREE.Vector3(0, 1, 0);

  // 1. Floating 3D Hearts framing the path across Chapters 0–4
  const corridorCount = 26;
  for (let i = 0; i < corridorCount; i++) {
    const t = 0.06 + (i / (corridorCount - 1)) * 0.81;
    const basePos = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const side = i % 2 === 0 ? -1 : 1;
    const lateral = (4.15 + (i % 3) * 1.4) * side;
    const vertical = -1.6 + Math.sin(i * 1.7) * 1.25;

    const holder = new THREE.Group();
    const heartMesh = new THREE.Mesh(heartGeo, heartMaterials[i % heartMaterials.length]);
    holder.add(heartMesh);

    if (i % 3 === 0) {
      const halo = new THREE.Mesh(haloGeo, rimMat);
      halo.rotation.x = Math.PI * 0.35;
      holder.add(halo);
    }

    const pos = basePos
      .clone()
      .addScaledVector(right, lateral)
      .addScaledVector(up, vertical);
    holder.position.copy(pos);
    holder.scale.setScalar(0.62 + (i % 3) * 0.16);

    group.add(holder);
    animatedHearts.push({
      mesh: holder,
      basePos: basePos.clone(),
      right: right.clone(),
      lateral,
      vertical,
      baseY: pos.y,
      phase: i * 0.72,
      rotSpeed: 0.35 + (i % 3) * 0.15,
      orbitData: null,
    });
  }

  // 2. Orbiting Crown of 10 Luminous Hearts around the Moon Sanctuary
  const sanctuaryCount = 10;
  for (let i = 0; i < sanctuaryCount; i++) {
    const angle = (i / sanctuaryCount) * Math.PI * 2;
    const radius = 3.9;

    const holder = new THREE.Group();
    const heartMesh = new THREE.Mesh(heartGeo, heartMaterials[i % heartMaterials.length]);
    holder.add(heartMesh);
    holder.scale.setScalar(0.56);

    const pos = new THREE.Vector3(
      sanctuaryPosition.x + Math.cos(angle) * radius,
      sanctuaryPosition.y - 1.45 + Math.sin(i * 1.4) * 0.32,
      sanctuaryPosition.z + Math.sin(angle) * radius
    );
    holder.position.copy(pos);

    group.add(holder);
    animatedHearts.push({
      mesh: holder,
      baseY: pos.y,
      phase: i * 0.85,
      rotSpeed: 0.45,
      orbitData: { angle, radius, baseRadius: radius },
    });
  }

  function setViewportAspect(aspect) {
    const isPortrait = aspect < 0.95;
    const lateralScale = isPortrait ? THREE.MathUtils.clamp(aspect * 1.1, 0.56, 0.9) : 1.0;

    for (const item of animatedHearts) {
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
    for (const item of animatedHearts) {
      if (item.orbitData) {
        const a = item.orbitData.angle + elapsed * 0.12;
        item.mesh.position.x = sanctuaryPosition.x + Math.cos(a) * item.orbitData.radius;
        item.mesh.position.z = sanctuaryPosition.z + Math.sin(a) * item.orbitData.radius;
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 1.05 + item.phase) * 0.18;
        item.mesh.rotation.y = -a + Math.PI * 0.5;
      } else {
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 0.9 + item.phase) * 0.18;
        item.mesh.rotation.y = elapsed * item.rotSpeed + item.phase;
        item.mesh.rotation.z = Math.sin(elapsed * 0.75 + item.phase) * 0.12;
      }
    }
  }

  return { group, setViewportAspect, update };
}
