import * as THREE from 'three';

function createSinglePetalGeometry() {
  const geo = new THREE.PlaneGeometry(0.16, 0.24, 6, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const yn = (y + 0.12) / 0.24; // 0..1
    const taper = Math.sin(Math.pow(yn, 0.7) * Math.PI);
    const cupZ = (x * x) * 2.2 - Math.sin(yn * Math.PI) * 0.035;
    pos.setXYZ(i, x * (0.4 + 0.8 * taper), y, cupZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Instanced wind-borne 3D tulip petals drifting gently across the entire journey.
 */
export function createFloatingPetals(count = 200) {
  const geo = createSinglePetalGeometry();
  const mat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.28,
    metalness: 0.02,
    transmission: 0.22,
    iridescence: 0.35,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const palette = [
    new THREE.Color('#f7efe2'),
    new THREE.Color('#f4c892'),
    new THREE.Color('#e89a8e'),
    new THREE.Color('#cfc4e0'),
  ];

  const data = [];
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 24;
    const y = -2.8 + Math.random() * 10;
    const z = 18 - Math.random() * 145;
    data.push({
      x,
      y,
      z,
      speedY: 0.18 + Math.random() * 0.28,
      driftX: 0.35 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      rotSpeed: 0.4 + Math.random() * 0.9,
      scale: 0.65 + Math.random() * 0.85,
    });
    mesh.setColorAt(i, palette[i % palette.length]);
  }
  mesh.instanceColor.needsUpdate = true;

  function update(elapsed) {
    for (let i = 0; i < count; i++) {
      const p = data[i];
      const cycleY = ((p.y - elapsed * p.speedY + 3.5) % 10.5) + 10.5;
      const y = (cycleY % 10.5) - 3.6;
      const x = p.x + Math.sin(elapsed * 0.55 + p.phase) * p.driftX;

      dummy.position.set(x, y, p.z);
      dummy.rotation.set(
        elapsed * p.rotSpeed + p.phase,
        elapsed * p.rotSpeed * 0.7 + p.phase,
        Math.sin(elapsed * 0.8 + p.phase) * 0.6
      );
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { mesh, update };
}
