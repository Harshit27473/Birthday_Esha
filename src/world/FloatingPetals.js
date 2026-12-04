import * as THREE from 'three';

function createRosePetalGeometry() {
  // Broad cupped rose-petal profile with soft organic curl
  const geo = new THREE.PlaneGeometry(0.24, 0.26, 8, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const yn = (y + 0.13) / 0.26; // 0 (base) -> 1 (tip)
    const widthScale = Math.sin(Math.pow(yn, 0.55) * Math.PI * 0.92) * 1.15 + 0.12;
    const tipNotch = yn > 0.78 ? -Math.exp(-Math.pow(x * 16.0, 2.0)) * 0.032 : 0;
    const curlZ = x * x * 1.8 - Math.sin(yn * Math.PI) * 0.045;
    pos.setXYZ(i, x * widthScale, y + tipNotch, curlZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function createMiniHeartGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.08);
  shape.bezierCurveTo(0.02, -0.06, 0.11, -0.01, 0.11, 0.05);
  shape.bezierCurveTo(0.11, 0.1, 0.05, 0.115, 0, 0.065);
  shape.bezierCurveTo(-0.05, 0.115, -0.11, 0.1, -0.11, 0.05);
  shape.bezierCurveTo(-0.11, -0.01, -0.02, -0.06, 0, -0.08);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

/**
 * Instanced falling 3D velvet rose petals and delicate floating hearts
 * drifting gently across the entire journey.
 */
export function createFloatingPetals(petalCount = 260, heartCount = 90) {
  const group = new THREE.Group();

  const petalGeo = createRosePetalGeometry();
  const petalMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.34,
    metalness: 0.04,
    sheen: 0.6,
    sheenColor: new THREE.Color('#ffd0da'),
    side: THREE.DoubleSide,
  });

  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const rosePalette = [
    new THREE.Color('#c2183a'), // classic crimson rose
    new THREE.Color('#e03b5a'), // velvet scarlet rose
    new THREE.Color('#f08298'), // soft blush rose
    new THREE.Color('#9c0e2a'), // deep burgundy rose
    new THREE.Color('#f5d0c5'), // warm champagne petal
  ];

  const petalData = [];
  for (let i = 0; i < petalCount; i++) {
    petalData.push({
      x: (Math.random() - 0.5) * 26,
      y: -3.0 + Math.random() * 11,
      z: 18 - Math.random() * 150,
      speedY: 0.24 + Math.random() * 0.34,
      driftX: 0.4 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      rotSpeed: 0.55 + Math.random() * 1.1,
      scale: 0.75 + Math.random() * 0.85,
    });
    petalMesh.setColorAt(i, rosePalette[i % rosePalette.length]);
  }
  petalMesh.instanceColor.needsUpdate = true;
  group.add(petalMesh);

  // Falling miniature 3D hearts mixed among the rose petals
  const heartGeo = createMiniHeartGeometry();
  const heartMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.18,
    metalness: 0.12,
    clearcoat: 1.0,
    emissive: new THREE.Color('#4a0818'),
    emissiveIntensity: 0.35,
  });

  const heartMesh = new THREE.InstancedMesh(heartGeo, heartMat, heartCount);
  const heartPalette = [
    new THREE.Color('#e82c52'),
    new THREE.Color('#ff6e8a'),
    new THREE.Color('#f5c396'),
    new THREE.Color('#c41438'),
  ];

  const heartData = [];
  for (let i = 0; i < heartCount; i++) {
    heartData.push({
      x: (Math.random() - 0.5) * 24,
      y: -3.0 + Math.random() * 11,
      z: 18 - Math.random() * 150,
      speedY: 0.18 + Math.random() * 0.25,
      driftX: 0.28 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
      rotSpeed: 0.35 + Math.random() * 0.65,
      scale: 0.65 + Math.random() * 0.75,
    });
    heartMesh.setColorAt(i, heartPalette[i % heartPalette.length]);
  }
  heartMesh.instanceColor.needsUpdate = true;
  group.add(heartMesh);

  const dummy = new THREE.Object3D();

  function update(elapsed) {
    if (!group.visible) return;

    for (let i = 0; i < petalCount; i++) {
      const p = petalData[i];
      const cycleY = ((p.y - elapsed * p.speedY + 3.6) % 11.2) + 11.2;
      const y = (cycleY % 11.2) - 3.8;
      const x = p.x + Math.sin(elapsed * 0.65 + p.phase) * p.driftX;

      dummy.position.set(x, y, p.z);
      dummy.rotation.set(
        elapsed * p.rotSpeed + p.phase,
        elapsed * p.rotSpeed * 0.72 + p.phase,
        Math.sin(elapsed * 0.9 + p.phase) * 0.75
      );
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      petalMesh.setMatrixAt(i, dummy.matrix);
    }
    petalMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < heartCount; i++) {
      const h = heartData[i];
      const cycleY = ((h.y - elapsed * h.speedY + 3.6) % 11.2) + 11.2;
      const y = (cycleY % 11.2) - 3.8;
      const x = h.x + Math.sin(elapsed * 0.5 + h.phase) * h.driftX;

      dummy.position.set(x, y, h.z);
      dummy.rotation.set(
        Math.sin(elapsed * 0.6 + h.phase) * 0.25,
        elapsed * h.rotSpeed + h.phase,
        Math.sin(elapsed * 0.8 + h.phase) * 0.18
      );
      dummy.scale.setScalar(h.scale);
      dummy.updateMatrix();
      heartMesh.setMatrixAt(i, dummy.matrix);
    }
    heartMesh.instanceMatrix.needsUpdate = true;
  }

  return { mesh: group, update };
}
