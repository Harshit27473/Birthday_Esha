import * as THREE from 'three';

function createSpaceGate(chapter, sharedGeos) {
  const gate = new THREE.Group();

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#efd3b4',
    metalness: 0.9,
    roughness: 0.18,
    emissive: new THREE.Color(chapter.glow),
    emissiveIntensity: 0.25,
  });

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: '#fff6e8',
    emissive: new THREE.Color(chapter.glow),
    emissiveIntensity: 0.75,
    metalness: 0.2,
    roughness: 0.1,
    transmission: 0.4,
  });

  // Left & Right sweeping celestial wing arcs that part open on approach
  const leftWing = new THREE.Group();
  const rightWing = new THREE.Group();

  const arcLeft = new THREE.Mesh(sharedGeos.wingArc, goldMat);
  arcLeft.rotation.z = Math.PI * 0.55;
  leftWing.add(arcLeft);

  const arcRight = new THREE.Mesh(sharedGeos.wingArc, goldMat);
  arcRight.rotation.z = -Math.PI * 0.45;
  rightWing.add(arcRight);

  // Orbiting faceted starlight crystals
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 0.9 - Math.PI * 0.45;
    const cL = new THREE.Mesh(sharedGeos.diamond, crystalMat);
    cL.position.set(-Math.cos(a) * 4.85, Math.sin(a) * 4.85, 0);
    cL.scale.set(0.7, 1.4, 0.7);
    leftWing.add(cL);

    const cR = new THREE.Mesh(sharedGeos.diamond, crystalMat);
    cR.position.set(Math.cos(a) * 4.85, Math.sin(a) * 4.85, 0);
    cR.scale.set(0.7, 1.4, 0.7);
    rightWing.add(cR);
  }

  gate.add(leftWing, rightWing);
  return { gate, leftWing, rightWing, crystalMat };
}

function createAvengersGate(sharedGeos) {
  const gate = new THREE.Group();

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: '#9db5d0',
    metalness: 0.9,
    roughness: 0.2,
  });
  const goldMetal = new THREE.MeshStandardMaterial({
    color: '#f2c166',
    metalness: 0.9,
    roughness: 0.18,
  });
  const cyanEnergy = new THREE.MeshStandardMaterial({
    color: '#e5fbff',
    emissive: '#7be8ff',
    emissiveIntensity: 2.0,
    roughness: 0.1,
  });

  const leftWing = new THREE.Group();
  const rightWing = new THREE.Group();

  // Sleek circular Stark Quantum Flight Ring halves + armor struts
  const leftArc = new THREE.Mesh(sharedGeos.wingArc, cyanEnergy);
  leftArc.rotation.z = Math.PI * 0.56;
  leftWing.add(leftArc);

  const rightArc = new THREE.Mesh(sharedGeos.wingArc, cyanEnergy);
  rightArc.rotation.z = -Math.PI * 0.44;
  rightWing.add(rightArc);

  [-1, 1].forEach((side) => {
    const target = side < 0 ? leftWing : rightWing;
    const topArm = new THREE.Mesh(sharedGeos.chevronBar, titaniumMat);
    topArm.position.set(side * 3.55, 2.35, 0);
    topArm.rotation.z = side * -0.58;
    target.add(topArm);

    const botArm = new THREE.Mesh(sharedGeos.chevronBar, titaniumMat);
    botArm.position.set(side * 3.55, -2.35, 0);
    botArm.rotation.z = side * 0.58;
    target.add(botArm);

    const sidePillar = new THREE.Mesh(sharedGeos.sideStrut, goldMetal);
    sidePillar.position.set(side * 4.75, 0, 0);
    target.add(sidePillar);

    const glowStrip = new THREE.Mesh(sharedGeos.glowEdge, cyanEnergy);
    glowStrip.position.set(side * 4.42, 0, 0.14);
    target.add(glowStrip);
  });

  gate.add(leftWing, rightWing);
  return { gate, leftWing, rightWing, cyanEnergy };
}

function createMaxtonGate(sharedGeos) {
  const gate = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#252a33',
    roughness: 0.84,
    metalness: 0.08,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: '#11161b',
    metalness: 0.82,
    roughness: 0.28,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: '#ebd197',
    emissive: '#6e5222',
    emissiveIntensity: 0.45,
    metalness: 0.88,
    roughness: 0.2,
  });
  const lanternMat = new THREE.MeshBasicMaterial({ color: '#ffe3a8' });

  // Stone pillars flanking the road + overhead gothic arch crest
  [-4.9, 4.9].forEach((px) => {
    const pillar = new THREE.Mesh(sharedGeos.stonePillar, stoneMat);
    pillar.position.set(px, -0.6, 0);
    gate.add(pillar);

    const cap = new THREE.Mesh(sharedGeos.pillarCap, stoneMat);
    cap.position.set(px, 3.35, 0);
    gate.add(cap);

    const lantern = new THREE.Mesh(sharedGeos.lantern, lanternMat);
    lantern.position.set(px, 3.85, 0);
    gate.add(lantern);
  });

  // Overhead Gothic Arch Beam
  const archLeft = new THREE.Mesh(sharedGeos.archBeam, stoneMat);
  archLeft.position.set(-2.45, 4.35, 0);
  archLeft.rotation.z = 0.42;
  gate.add(archLeft);

  const archRight = new THREE.Mesh(sharedGeos.archBeam, stoneMat);
  archRight.position.set(2.45, 4.35, 0);
  archRight.rotation.z = -0.42;
  gate.add(archRight);

  const crest = new THREE.Mesh(sharedGeos.diamond, goldTrim);
  crest.position.set(0, 5.4, 0);
  crest.scale.set(1.2, 1.8, 0.8);
  gate.add(crest);

  // Swinging Wrought-Iron Gate Leaves hinged at x = ±4.5
  const buildGateLeaf = (hingeSign) => {
    const pivot = new THREE.Group();
    pivot.position.set(hingeSign * 4.45, -1.0, 0);

    const topRail = new THREE.Mesh(sharedGeos.gateRail, ironMat);
    topRail.position.set(-hingeSign * 2.15, 2.2, 0);
    pivot.add(topRail);

    const midRail = new THREE.Mesh(sharedGeos.gateRail, ironMat);
    midRail.position.set(-hingeSign * 2.15, 0.6, 0);
    pivot.add(midRail);

    const botRail = new THREE.Mesh(sharedGeos.gateRail, ironMat);
    botRail.position.set(-hingeSign * 2.15, -1.0, 0);
    pivot.add(botRail);

    for (let b = 0; b < 7; b++) {
      const bx = -hingeSign * (0.45 + b * 0.56);
      const bar = new THREE.Mesh(sharedGeos.gateBar, ironMat);
      bar.position.set(bx, 0.7, 0);
      pivot.add(bar);

      const tip = new THREE.Mesh(sharedGeos.diamond, goldTrim);
      tip.position.set(bx, 2.65, 0);
      tip.scale.set(0.32, 0.65, 0.32);
      pivot.add(tip);
    }

    return pivot;
  };

  const leftDoor = buildGateLeaf(-1);
  const rightDoor = buildGateLeaf(1);
  gate.add(leftDoor, rightDoor);

  return { gate, leftDoor, rightDoor };
}

/**
 * Dynamic, theme-specific 3D Chapter Gates that physically part/swing open
 * as the camera approaches each chapter milestone.
 */
export function createChapterPortals(curve, chapters) {
  const group = new THREE.Group();
  const gates = [];

  const sharedGeos = {
    wingArc: new THREE.TorusGeometry(4.85, 0.055, 14, 48, Math.PI * 0.82),
    diamond: new THREE.OctahedronGeometry(0.24, 0),
    chevronBar: new THREE.BoxGeometry(3.4, 0.16, 0.24),
    sideStrut: new THREE.BoxGeometry(0.22, 3.2, 0.28),
    glowEdge: new THREE.BoxGeometry(0.08, 2.8, 0.08),
    stonePillar: new THREE.BoxGeometry(0.75, 7.6, 0.75),
    pillarCap: new THREE.BoxGeometry(1.05, 0.35, 1.05),
    lantern: new THREE.SphereGeometry(0.28, 14, 14),
    archBeam: new THREE.BoxGeometry(5.6, 0.42, 0.55),
    gateRail: new THREE.BoxGeometry(4.3, 0.1, 0.08),
    gateBar: new THREE.CylinderGeometry(0.038, 0.042, 3.8, 8),
  };

  let activeTheme = 'space';

  chapters.forEach((chapter, index) => {
    // Skip chapter 05 finale so the Moon sanctuary stays completely unobstructed
    if (index === chapters.length - 1) return;

    const anchor = new THREE.Group();
    const tPos = Math.min(chapter.t + 0.03, 0.92);
    const pos = curve.getPointAt(tPos);
    const tangent = curve.getTangentAt(tPos);

    anchor.position.copy(pos);
    anchor.lookAt(pos.clone().add(tangent));

    const spaceGate = createSpaceGate(chapter, sharedGeos);
    const avengersGate = createAvengersGate(sharedGeos);
    const maxtonGate = createMaxtonGate(sharedGeos);

    avengersGate.gate.visible = false;
    maxtonGate.gate.visible = false;

    anchor.add(spaceGate.gate, avengersGate.gate, maxtonGate.gate);
    group.add(anchor);

    gates.push({
      index,
      t: tPos,
      spaceGate,
      avengersGate,
      maxtonGate,
      openAmount: 0,
    });
  });

  function setThemeColors(ringColor, outerColor, glowColor, themeId = 'space') {
    activeTheme = themeId;
    for (const g of gates) {
      g.spaceGate.gate.visible = activeTheme === 'space';
      g.avengersGate.gate.visible = activeTheme === 'avengers';
      g.maxtonGate.gate.visible = activeTheme === 'maxton';
    }
  }

  function update(elapsed, currentProgress) {
    for (const g of gates) {
      const dist = g.t - currentProgress;
      // Open smoothly as camera approaches (from dist 0.13 down to -0.04)
      const approaching =
        dist < 0.13 && dist > -0.08
          ? THREE.MathUtils.smoothstep(0.13 - dist, 0, 0.11)
          : 0;
      g.openAmount += (approaching - g.openAmount) * 0.08;

      if (activeTheme === 'space') {
        const s = g.spaceGate;
        const spread = g.openAmount * 1.9;
        s.leftWing.position.x = -spread;
        s.rightWing.position.x = spread;
        s.leftWing.rotation.z = Math.sin(elapsed * 0.4 + g.index) * 0.06 + g.openAmount * 0.25;
        s.rightWing.rotation.z = -Math.sin(elapsed * 0.4 + g.index) * 0.06 - g.openAmount * 0.25;
        s.crystalMat.emissiveIntensity = 0.55 + g.openAmount * 1.1;
      } else if (activeTheme === 'avengers') {
        const a = g.avengersGate;
        const slide = g.openAmount * 2.4;
        a.leftWing.position.x = -slide;
        a.rightWing.position.x = slide;
        a.leftWing.rotation.z = g.openAmount * 0.18;
        a.rightWing.rotation.z = -g.openAmount * 0.18;
        a.cyanEnergy.emissiveIntensity = 1.4 + g.openAmount * 2.2;
      } else if (activeTheme === 'maxton') {
        const m = g.maxtonGate;
        const swing = g.openAmount * 1.38;
        m.leftDoor.rotation.y = swing;
        m.rightDoor.rotation.y = -swing;
      }
    }
  }

  return { group, setThemeColors, update };
}
