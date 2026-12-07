import * as THREE from '../vendor/three.module.js';

// Reusable procedural textures
export function createForestFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Warm sunlit woodland moss & meadow base
  ctx.fillStyle = '#85914b';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mottled soil & sunlit grass patches
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 34;
    const colors = ['#788642', '#959d54', '#9e8854', '#867349', '#6e7b3c'];
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.28 + Math.random() * 0.22;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scattered fallen autumn leaves
  const leafPalette = ['#d16a2e', '#e59235', '#b55024', '#edb947', '#9e5d2d'];
  ctx.globalAlpha = 0.82;
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const rx = 2.5 + Math.random() * 4.5;
    const ry = 1.5 + Math.random() * 2.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.fillStyle = leafPalette[i % leafPalette.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBarkTexture(baseHex = '#a68265', ridgeHex = '#7a5940') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 110; i++) {
    const x = Math.random() * 256;
    const w = 2 + Math.random() * 7;
    ctx.fillStyle = i % 3 === 0 ? '#be9a7c' : ridgeHex;
    ctx.globalAlpha = 0.35 + Math.random() * 0.35;
    ctx.fillRect(x, 0, w, 256);
  }

  // Horizontal bark knots / cracks
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#5c402c';
  for (let i = 0; i < 90; i++) {
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 18, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoilTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#7c573a';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#604129' : '#9c714e';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(Math.random() * 128, Math.random() * 128, 1.5 + Math.random() * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSquirrelMesh(options = {}) {
  const furColor = options.furColor ?? 0xb85426;
  const bellyColor = options.bellyColor ?? 0xf1dec2;
  const tailColor = options.tailColor ?? 0xc9622e;
  const tailTipColor = options.tailTipColor ?? 0xe8c79d;
  const scale = options.scale ?? 1.0;

  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const furMat = new THREE.MeshStandardMaterial({ color: furColor, roughness: 0.85, flatShading: true });
  const bellyMat = new THREE.MeshStandardMaterial({ color: bellyColor, roughness: 0.9, flatShading: true });
  const tailMat = new THREE.MeshStandardMaterial({ color: tailColor, roughness: 0.9, flatShading: true });
  const tailTipMat = new THREE.MeshStandardMaterial({ color: tailTipColor, roughness: 0.92, flatShading: true });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e1815, roughness: 0.35 });
  const eyeSpecMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pawMat = new THREE.MeshStandardMaterial({ color: 0x7c3e20, roughness: 0.85, flatShading: true });

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 5, 8), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.31, 0);
  torso.castShadow = true;
  rig.add(torso);

  // Cream belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 7, 6), bellyMat);
  belly.scale.set(0.86, 0.72, 1.25);
  belly.position.set(0, 0.25, 0.03);
  rig.add(belly);

  // Head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.44, 0.33);
  rig.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(0.20, 1), furMat);
  cranium.scale.set(0.95, 0.9, 1.05);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.19, 6), furMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.02, 0.2);
  headGroup.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 5), darkMat);
  nose.position.set(0, -0.01, 0.29);
  headGroup.add(nose);

  // Puffable cheeks!
  const cheekGeo = new THREE.SphereGeometry(0.095, 7, 6);
  const leftCheek = new THREE.Mesh(cheekGeo, bellyMat);
  leftCheek.position.set(-0.14, -0.055, 0.08);
  headGroup.add(leftCheek);

  const rightCheek = new THREE.Mesh(cheekGeo, bellyMat);
  rightCheek.position.set(0.14, -0.055, 0.08);
  headGroup.add(rightCheek);

  // Glossy eyes
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), darkMat);
    eye.position.set(side * 0.125, 0.055, 0.13);
    headGroup.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 4, 4), eyeSpecMat);
    glint.position.set(side * 0.138, 0.072, 0.162);
    headGroup.add(glint);
  });

  // Perky ears
  const earGeo = new THREE.ConeGeometry(0.065, 0.16, 5);
  const leftEar = new THREE.Mesh(earGeo, furMat);
  leftEar.position.set(-0.11, 0.18, -0.02);
  leftEar.rotation.set(-0.15, 0, 0.25);
  headGroup.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, furMat);
  rightEar.position.set(0.11, 0.18, -0.02);
  rightEar.rotation.set(-0.15, 0, -0.25);
  headGroup.add(rightEar);

  // Legs
  const legGeo = new THREE.CapsuleGeometry(0.062, 0.16, 4, 6);
  const legPositions = [
    [-0.16, 0.15, 0.2],  // front left
    [0.16, 0.15, 0.2],   // front right
    [-0.18, 0.17, -0.2], // back left
    [0.18, 0.17, -0.2],  // back right
  ];
  const legs = legPositions.map(([x, y, z], idx) => {
    const leg = new THREE.Mesh(legGeo, idx < 2 ? pawMat : furMat);
    leg.position.set(x, y, z);
    leg.castShadow = true;
    rig.add(leg);
    return leg;
  });

  // Lush articulated S-curve bushy tail
  const tailBase = new THREE.Group();
  tailBase.position.set(0, 0.34, -0.28);
  rig.add(tailBase);

  const tailSeg1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), tailMat);
  tailSeg1.scale.set(0.85, 1.0, 1.35);
  tailSeg1.position.set(0, 0.14, -0.14);
  tailSeg1.castShadow = true;
  tailBase.add(tailSeg1);

  const tailSeg2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.21, 1), tailMat);
  tailSeg2.scale.set(0.95, 1.25, 1.15);
  tailSeg2.position.set(0, 0.36, -0.26);
  tailSeg2.castShadow = true;
  tailBase.add(tailSeg2);

  const tailSeg3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), tailTipMat);
  tailSeg3.scale.set(0.9, 1.05, 1.2);
  tailSeg3.position.set(0, 0.56, -0.18);
  tailSeg3.castShadow = true;
  tailBase.add(tailSeg3);

  root.scale.setScalar(scale);

  return {
    root,
    rig,
    headGroup,
    leftCheek,
    rightCheek,
    leftEar,
    rightEar,
    legs,
    tailBase,
    setCheekFill(ratio) {
      const s = 0.85 + Math.min(1, ratio) * 0.88;
      leftCheek.scale.set(s, s * 0.9, s);
      rightCheek.scale.set(s, s * 0.9, s);
      leftCheek.position.x = -0.135 - Math.min(1, ratio) * 0.035;
      rightCheek.position.x = 0.135 + Math.min(1, ratio) * 0.035;
    },
    animate(time, speed, mode = 'GROUND', isGliding = false, chatterTimer = 0) {
      const runFreq = mode === 'CLIMB' ? 18 : 13;
      const moveAmt = Math.min(1, speed / 6.5);
      const cycle = time * runFreq;

      // Legs alternating scamper
      legs[0].rotation.x = Math.sin(cycle) * 0.75 * moveAmt;
      legs[1].rotation.x = Math.sin(cycle + Math.PI) * 0.75 * moveAmt;
      legs[2].rotation.x = Math.sin(cycle + Math.PI) * 0.85 * moveAmt;
      legs[3].rotation.x = Math.sin(cycle) * 0.85 * moveAmt;

      // Subtle body hop
      rig.position.y = mode === 'GROUND' || mode === 'BRANCH'
        ? Math.abs(Math.sin(cycle)) * 0.08 * moveAmt
        : 0;

      // Tail expression
      if (chatterTimer > 0) {
        tailBase.rotation.x = -0.35 + Math.sin(time * 32) * 0.32;
        tailBase.rotation.z = Math.sin(time * 26) * 0.25;
      } else if (isGliding) {
        tailBase.rotation.x = -1.25;
        tailBase.scale.set(1.38, 0.75, 1.15);
      } else {
        tailBase.scale.set(1, 1, 1);
        tailBase.rotation.x = -0.15 - moveAmt * 0.35 + Math.sin(time * 4.5) * 0.09;
        tailBase.rotation.z = Math.sin(time * 5.2) * (0.08 + moveAmt * 0.12);
      }

      // Ear twitch & curious head bob
      headGroup.rotation.y = Math.sin(time * 2.1) * 0.06;
      headGroup.rotation.x = mode === 'CLIMB' ? -0.32 : Math.sin(cycle) * 0.05 * moveAmt;
    },
  };
}

export function createFoxMesh() {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xc9501e, roughness: 0.84, flatShading: true });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.9, flatShading: true });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x261d19, roughness: 0.7, flatShading: true });

  // Sleek body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.95, 5, 8), orangeMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.76, 0);
  body.castShadow = true;
  rig.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.36, 7, 6), creamMat);
  chest.position.set(0, 0.72, 0.45);
  rig.add(chest);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.02, 0.72);
  rig.add(head);

  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), orangeMat);
  skull.castShadow = true;
  head.add(skull);

  const muzzle = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 6), orangeMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, -0.05, 0.34);
  head.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), darkMat);
  nose.position.set(0, -0.05, 0.56);
  head.add(nose);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 4), orangeMat);
    ear.position.set(side * 0.18, 0.3, -0.05);
    ear.rotation.z = -side * 0.15;
    head.add(ear);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), darkMat);
    tip.position.set(side * 0.2, 0.42, -0.05);
    head.add(tip);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 5), darkMat);
    eye.position.set(side * 0.16, 0.06, 0.22);
    head.add(eye);
  });

  // Legs with dark socks
  const legGeo = new THREE.CapsuleGeometry(0.09, 0.52, 4, 6);
  const legCoords = [
    [-0.25, 0.36, 0.42],
    [0.25, 0.36, 0.42],
    [-0.25, 0.36, -0.42],
    [0.25, 0.36, -0.42],
  ];
  const legs = legCoords.map(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeo, darkMat);
    leg.position.set(x, y, z);
    leg.castShadow = true;
    rig.add(leg);
    return leg;
  });

  // Bushy white-tipped tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.78, -0.68);
  rig.add(tailGroup);

  const tailMid = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.65, 5, 7), orangeMat);
  tailMid.rotation.x = Math.PI / 2 + 0.25;
  tailMid.position.set(0, -0.08, -0.42);
  tailMid.castShadow = true;
  tailGroup.add(tailMid);

  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 6), creamMat);
  tailTip.rotation.x = -Math.PI / 2 + 0.25;
  tailTip.position.set(0, -0.2, -0.88);
  tailGroup.add(tailTip);

  // Alert indicator (visible when chasing)
  const alertMat = new THREE.MeshBasicMaterial({ color: 0xe84828 });
  const alertMarker = new THREE.Group();
  alertMarker.position.set(0, 1.85, 0.6);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.11), alertMat);
  bar.position.y = 0.22;
  const dot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), alertMat);
  dot.position.y = -0.1;
  alertMarker.add(bar, dot);
  alertMarker.visible = false;
  rig.add(alertMarker);

  return {
    root,
    rig,
    head,
    legs,
    tailGroup,
    alertMarker,
    animate(time, speed, isChasing) {
      const f = isChasing ? 14 : 7.5;
      const amt = Math.min(1, speed / 7.5);
      const t = time * f;
      legs[0].rotation.x = Math.sin(t) * 0.75 * amt;
      legs[1].rotation.x = Math.sin(t + Math.PI) * 0.75 * amt;
      legs[2].rotation.x = Math.sin(t + Math.PI) * 0.75 * amt;
      legs[3].rotation.x = Math.sin(t) * 0.75 * amt;
      rig.position.y = Math.abs(Math.sin(t)) * 0.12 * amt;
      tailGroup.rotation.y = Math.sin(time * 5.5) * 0.22;
      alertMarker.visible = isChasing;
      if (isChasing) {
        alertMarker.rotation.y = time * 3;
      }
    },
  };
}

export function createHawkMesh() {
  const root = new THREE.Group();
  const brownMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2a, roughness: 0.85, flatShading: true });
  const chestMat = new THREE.MeshStandardMaterial({ color: 0xe8d9be, roughness: 0.9, flatShading: true });
  const redTailMat = new THREE.MeshStandardMaterial({ color: 0x9f3b22, roughness: 0.85, flatShading: true });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xd9a130, roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.85, 5, 7), brownMat);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  root.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.29, 6, 5), chestMat);
  chest.position.set(0, -0.09, 0.28);
  root.add(chest);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 5), beakMat);
  beak.rotation.x = Math.PI / 2 + 0.25;
  beak.position.set(0, -0.02, 0.68);
  root.add(beak);

  const tailFan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.48, 0.72, 5, 1), redTailMat);
  tailFan.rotation.x = Math.PI / 2;
  tailFan.scale.set(1, 1, 0.12);
  tailFan.position.set(0, 0.02, -0.78);
  root.add(tailFan);

  const wingGeo = new THREE.BoxGeometry(1.75, 0.08, 0.62);
  const leftWing = new THREE.Group();
  leftWing.position.set(-0.22, 0.06, 0.05);
  const lwMesh = new THREE.Mesh(wingGeo, brownMat);
  lwMesh.position.x = -0.82;
  lwMesh.castShadow = true;
  leftWing.add(lwMesh);
  root.add(leftWing);

  const rightWing = new THREE.Group();
  rightWing.position.set(0.22, 0.06, 0.05);
  const rwMesh = new THREE.Mesh(wingGeo, brownMat);
  rwMesh.position.x = 0.82;
  rwMesh.castShadow = true;
  rightWing.add(rwMesh);
  root.add(rightWing);

  // Separate ground telegraph shadow + warning ring
  const shadowGroup = new THREE.Group();
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 20),
    new THREE.MeshBasicMaterial({ color: 0x160f0a, transparent: true, opacity: 0.42, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowGroup.add(shadowDisc);

  const dangerRing = new THREE.Mesh(
    new THREE.RingGeometry(1.8, 2.2, 28),
    new THREE.MeshBasicMaterial({ color: 0xe64d2b, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
  );
  dangerRing.rotation.x = -Math.PI / 2;
  dangerRing.position.y = 0.04;
  shadowGroup.add(dangerRing);

  return {
    root,
    leftWing,
    rightWing,
    shadowGroup,
    shadowDisc,
    dangerRing,
    animate(time, diving) {
      const flap = diving ? -0.42 : Math.sin(time * 4.5) * 0.24;
      leftWing.rotation.z = flap;
      rightWing.rotation.z = -flap;
    },
  };
}

export function createOwlMesh() {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x6e5947, roughness: 0.9, flatShading: true });
  const faceMat = new THREE.MeshStandardMaterial({ color: 0xcab69b, roughness: 0.9, flatShading: true });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf4b942 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 6), bodyMat);
  body.scale.set(0.9, 0.85, 1.35);
  body.castShadow = true;
  root.add(body);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.29, 7, 6), faceMat);
  face.position.set(0, 0.06, 0.46);
  root.add(face);

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), eyeMat);
    eye.position.set(side * 0.13, 0.1, 0.68);
    root.add(eye);
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), bodyMat);
    tuft.position.set(side * 0.22, 0.34, 0.4);
    tuft.rotation.z = -side * 0.35;
    root.add(tuft);
  });

  const wingGeo = new THREE.BoxGeometry(1.55, 0.09, 0.65);
  const leftWing = new THREE.Group();
  leftWing.position.set(-0.28, 0.06, 0);
  const lw = new THREE.Mesh(wingGeo, bodyMat);
  lw.position.x = -0.74;
  leftWing.add(lw);
  root.add(leftWing);

  const rightWing = new THREE.Group();
  rightWing.position.set(0.28, 0.06, 0);
  const rw = new THREE.Mesh(wingGeo, bodyMat);
  rw.position.x = 0.74;
  rightWing.add(rw);
  root.add(rightWing);

  return {
    root,
    leftWing,
    rightWing,
    animate(time) {
      const f = Math.sin(time * 5.2) * 0.28;
      leftWing.rotation.z = f;
      rightWing.rotation.z = -f;
    },
  };
}

export function createNutMesh(type) {
  const group = new THREE.Group();
  if (type === 'walnut') {
    const husk = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.26, 1),
      new THREE.MeshStandardMaterial({ color: 0x5d7232, roughness: 0.72, flatShading: true })
    );
    husk.castShadow = true;
    group.add(husk);

    // Subtle warm golden gleam halo so prized walnuts stand out in canopy
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.35, 12),
      new THREE.MeshBasicMaterial({ color: 0xf4c44e, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.05;
    group.add(ring);
    group.userData.halo = ring;
  } else if (type === 'hazelnut') {
    const nut = new THREE.Mesh(
      new THREE.SphereGeometry(0.20, 7, 6),
      new THREE.MeshStandardMaterial({ color: 0x9c5a2c, roughness: 0.52, flatShading: true })
    );
    nut.scale.set(0.95, 1.12, 0.95);
    nut.castShadow = true;
    group.add(nut);

    const husk = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x6f7c3c, roughness: 0.85, flatShading: true })
    );
    husk.position.y = 0.14;
    husk.rotation.x = Math.PI;
    group.add(husk);
  } else {
    // Classic Acorn
    const nut = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 7, 6),
      new THREE.MeshStandardMaterial({ color: 0xba7538, roughness: 0.5, flatShading: true })
    );
    nut.scale.set(0.9, 1.18, 0.9);
    nut.position.y = -0.02;
    nut.castShadow = true;
    group.add(nut);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.92, flatShading: true })
    );
    cap.position.y = 0.06;
    group.add(cap);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.03, 0.14, 5),
      new THREE.MeshStandardMaterial({ color: 0x452915, roughness: 0.9 })
    );
    stem.position.y = 0.26;
    group.add(stem);
  }
  return group;
}

export function createStashMesh(soilTex, { isPlayer = true, isDecoy = false } = {}) {
  const group = new THREE.Group();

  const moundMat = new THREE.MeshStandardMaterial({
    map: soilTex,
    color: isDecoy ? 0xb59c82 : isPlayer ? 0x9b7352 : 0x7b7060,
    roughness: 0.94,
    flatShading: true,
  });

  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.82, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), moundMat);
  mound.scale.set(1.0, 0.42, 1.0);
  mound.receiveShadow = true;
  mound.castShadow = true;
  group.add(mound);

  // Subtle natural ring indicator on forest floor
  const ringColor = isDecoy ? 0xc2aa82 : isPlayer ? 0xf2b54c : 0xa37f65;
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringColor,
    transparent: true,
    opacity: isPlayer ? 0.42 : 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 28), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);

  // Small natural landmark twig/sprout on player stash
  let marker = null;
  if (isPlayer && !isDecoy) {
    marker = new THREE.Group();
    const twig = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.045, 0.55, 5),
      new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 })
    );
    twig.position.y = 0.35;
    twig.rotation.z = 0.14;
    marker.add(twig);

    const leaf = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: 0xd98a2b, roughness: 0.75, flatShading: true })
    );
    leaf.scale.set(1.2, 0.55, 0.9);
    leaf.position.set(0.08, 0.62, 0);
    marker.add(leaf);
    group.add(marker);
  } else if (isDecoy) {
    // Crossed dry twigs marking decoy for the player
    const twigMat = new THREE.MeshStandardMaterial({ color: 0x856a4f, roughness: 0.95 });
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 5), twigMat);
    t1.rotation.set(Math.PI / 2, 0, 0.7);
    t1.position.y = 0.34;
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 5), twigMat);
    t2.rotation.set(Math.PI / 2, 0, -0.7);
    t2.position.y = 0.34;
    group.add(t1, t2);
  }

  return { group, mound, ring, ringMat, marker };
}

export function createHollowLogMesh(barkTex) {
  const group = new THREE.Group();
  const outerMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    color: 0x6b4e38,
    roughness: 0.94,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x5a6e34, roughness: 0.92, flatShading: true });

  // Open-ended hollow cylinder
  const log = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 4.4, 10, 1, true), outerMat);
  log.rotation.z = Math.PI / 2;
  log.position.y = 0.88;
  log.castShadow = true;
  log.receiveShadow = true;
  group.add(log);

  // Moss patches on top
  for (let i = -1; i <= 1; i++) {
    const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), mossMat);
    moss.scale.set(1.3, 0.32, 0.95);
    moss.position.set(i * 1.1, 1.85, (i % 2) * 0.22);
    group.add(moss);
  }

  return group;
}
