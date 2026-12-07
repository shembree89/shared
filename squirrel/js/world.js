import * as THREE from '../vendor/three.module.js';
import { WORLD_RADIUS, SAFE_PLAY_RADIUS } from './constants.js';
import { createForestFloorTexture, createBarkTexture, createSoilTexture, createHollowLogMesh } from './models.js';

const TREE_SPECIES = {
  oak: {
    name: 'Oak',
    barkTint: 0x9b7456,
    foliageColors: [0xd46a2c, 0xe39434, 0xbc5426],
    trunkRadius: [0.68, 0.92],
    trunkHeight: [7.4, 9.8],
    branchCount: 4,
    nutBias: 'acorn',
  },
  beech: {
    name: 'Golden Beech',
    barkTint: 0xa99a89,
    foliageColors: [0xe6b03e, 0xd8962e, 0xc97b28],
    trunkRadius: [0.56, 0.74],
    trunkHeight: [7.0, 9.2],
    branchCount: 4,
    nutBias: 'hazelnut',
  },
  walnut: {
    name: 'Black Walnut',
    barkTint: 0x7b604b,
    foliageColors: [0xb89336, 0x9d8a35, 0xca9d3c],
    trunkRadius: [0.76, 1.02],
    trunkHeight: [9.8, 12.6],
    branchCount: 5,
    nutBias: 'walnut',
  },
  maple: {
    name: 'Red Maple',
    barkTint: 0x8e705c,
    foliageColors: [0xce4628, 0xe35f2c, 0xb03821],
    trunkRadius: [0.58, 0.78],
    trunkHeight: [7.6, 10.2],
    branchCount: 4,
    nutBias: 'acorn',
  },
};

export function getTerrainHeight(x, z) {
  const dist = Math.hypot(x, z);
  const gentle =
    Math.sin(x * 0.065) * Math.cos(z * 0.065) * 1.15 +
    Math.sin((x + z) * 0.04) * 0.65 +
    Math.cos(x * 0.11 - z * 0.09) * 0.32;
  // Flatten central meadow slightly around spawn/home oak
  const centerFlat = Math.min(1, Math.max(0, (dist - 5) / 14));
  // Subtle natural bowl rim near perimeter
  const rimLift = Math.max(0, (dist - SAFE_PLAY_RADIUS + 4) * 0.35);
  return gentle * centerFlat + rimLift;
}

export class WoodlandWorld {
  constructor(scene) {
    this.scene = scene;
    this.trees = [];
    this.hollowLogs = [];
    this.boulders = [];
    this.leafPiles = [];
    this.soilTex = createSoilTexture();
    this.barkTex = createBarkTexture();
    this.floorTex = createForestFloorTexture();

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.fallingLeaves = null;
    this.leafData = [];

    this._buildTerrain();
    this._buildTrees();
    this._buildHollowLogs();
    this._buildBouldersAndProps();
    this._buildPerimeterWoods();
    this._buildFallingLeaves();
  }

  _buildTerrain() {
    const size = WORLD_RADIUS * 2.55;
    const segs = 76;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cMeadow = new THREE.Color('#c7cf86');
    const cShade = new THREE.Color('#9ea866');
    const cRidge = new THREE.Color('#cbb67e');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const hNorm = THREE.MathUtils.clamp((y + 1.2) / 3.8, 0, 1);
      tmp.copy(cShade).lerp(cMeadow, hNorm);
      if (Math.hypot(x, z) > SAFE_PLAY_RADIUS - 3) {
        tmp.lerp(cRidge, 0.45);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: this.floorTex,
      vertexColors: true,
      roughness: 0.95,
      metalness: 0.0,
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.group.add(this.terrainMesh);
  }

  _buildTrees() {
    // Hand-curated + organic woodland placement so canopy leaping highways feel exciting!
    const treeBlueprints = [
      // Home oak near center (slightly offset so spawn clearing is open)
      { x: 0, z: -5.5, species: 'oak' },
      // Inner sunlit ring (great canopy leaps!)
      { x: -11.5, z: -9.0, species: 'maple' },
      { x: 11.0, z: -11.5, species: 'beech' },
      { x: -13.0, z: 5.5, species: 'oak' },
      { x: 12.5, z: 6.0, species: 'maple' },
      { x: 0.5, z: 13.5, species: 'beech' },
      // Mid-woodland prized groves (Black Walnuts & Oaks)
      { x: -24.0, z: -16.0, species: 'walnut' },
      { x: -7.5, z: -23.0, species: 'walnut' },
      { x: 19.5, z: -22.5, species: 'walnut' },
      { x: 26.5, z: -6.0, species: 'oak' },
      { x: 25.0, z: 16.5, species: 'walnut' },
      { x: 9.5, z: 26.5, species: 'oak' },
      { x: -12.5, z: 24.5, species: 'walnut' },
      { x: -26.5, z: 14.5, species: 'beech' },
      { x: -28.0, z: -2.0, species: 'oak' },
      // Outer high-value ridge trees
      { x: -33.0, z: -22.0, species: 'oak' },
      { x: 3.5, z: -34.0, species: 'maple' },
      { x: 32.0, z: -18.5, species: 'beech' },
      { x: 33.5, z: 6.5, species: 'maple' },
      { x: -22.5, z: 32.0, species: 'oak' },
      { x: 21.0, z: 31.0, species: 'beech' },
    ];

    treeBlueprints.forEach((bp, idx) => {
      const sp = TREE_SPECIES[bp.species];
      const jitterX = idx === 0 ? 0 : (Math.random() - 0.5) * 2.4;
      const jitterZ = idx === 0 ? 0 : (Math.random() - 0.5) * 2.4;
      const x = bp.x + jitterX;
      const z = bp.z + jitterZ;
      const groundY = getTerrainHeight(x, z);
      const trunkRadius = THREE.MathUtils.lerp(sp.trunkRadius[0], sp.trunkRadius[1], Math.random());
      const trunkHeight = THREE.MathUtils.lerp(sp.trunkHeight[0], sp.trunkHeight[1], Math.random());

      const treeGroup = new THREE.Group();
      treeGroup.position.set(x, groundY, z);

      const barkMat = new THREE.MeshStandardMaterial({
        map: this.barkTex,
        color: sp.barkTint,
        roughness: 0.93,
        flatShading: true,
      });

      // Flared trunk
      const trunkGeo = new THREE.CylinderGeometry(trunkRadius * 0.68, trunkRadius * 1.18, trunkHeight, 9);
      const trunkMesh = new THREE.Mesh(trunkGeo, barkMat);
      trunkMesh.position.y = trunkHeight * 0.5 - 0.25;
      trunkMesh.castShadow = true;
      trunkMesh.receiveShadow = true;
      treeGroup.add(trunkMesh);

      // Visible root buttresses
      for (let r = 0; r < 4; r++) {
        const ra = (r / 4) * Math.PI * 2 + Math.random() * 0.4;
        const rootMesh = new THREE.Mesh(new THREE.ConeGeometry(trunkRadius * 0.48, 1.35, 5), barkMat);
        rootMesh.position.set(Math.cos(ra) * trunkRadius * 0.85, 0.22, Math.sin(ra) * trunkRadius * 0.85);
        rootMesh.rotation.z = -Math.cos(ra) * 0.55;
        rootMesh.rotation.x = Math.sin(ra) * 0.55;
        treeGroup.add(rootMesh);
      }

      // Walkable 3D branches & canopy domes
      const branches = [];
      const canopyDomes = [];
      const baseAngle = Math.random() * Math.PI * 2;

      for (let b = 0; b < sp.branchCount; b++) {
        const angle = baseAngle + (b / sp.branchCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const heightFrac = 0.54 + (b / sp.branchCount) * 0.38;
        const startY = trunkHeight * heightFrac;
        const length = 3.2 + Math.random() * 2.1;
        const rise = 0.7 + Math.random() * 1.15;
        const bRadius = 0.28 + (1 - heightFrac) * 0.14;

        const dirX = Math.cos(angle);
        const dirZ = Math.sin(angle);
        const startLocal = new THREE.Vector3(dirX * trunkRadius * 0.45, startY, dirZ * trunkRadius * 0.45);
        const endLocal = new THREE.Vector3(dirX * (trunkRadius * 0.45 + length), startY + rise, dirZ * (trunkRadius * 0.45 + length));

        const segVec = new THREE.Vector3().subVectors(endLocal, startLocal);
        const segLen = segVec.length();
        const mid = new THREE.Vector3().addVectors(startLocal, endLocal).multiplyScalar(0.5);

        const branchMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(bRadius * 0.62, bRadius * 1.05, segLen, 7),
          barkMat
        );
        branchMesh.position.copy(mid);
        branchMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), segVec.clone().normalize());
        branchMesh.castShadow = true;
        branchMesh.receiveShadow = true;
        treeGroup.add(branchMesh);

        // Foliage cluster crowning this branch
        const leafColor = sp.foliageColors[b % sp.foliageColors.length];
        const leafMat = new THREE.MeshStandardMaterial({
          color: leafColor,
          roughness: 0.86,
          flatShading: true,
        });
        const domeRadius = 2.2 + Math.random() * 1.1;
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(domeRadius, 1), leafMat);
        foliage.scale.set(1.15, 0.78, 1.15);
        foliage.position.set(endLocal.x * 0.92, endLocal.y + 1.25, endLocal.z * 0.92);
        foliage.castShadow = true;
        foliage.receiveShadow = true;
        treeGroup.add(foliage);

        const worldStart = new THREE.Vector3(x + startLocal.x, groundY + startLocal.y, z + startLocal.z);
        const worldEnd = new THREE.Vector3(x + endLocal.x, groundY + endLocal.y, z + endLocal.z);

        branches.push({
          start: worldStart,
          end: worldEnd,
          radius: bRadius,
          dirX,
          dirZ,
          length: segLen,
        });

        canopyDomes.push({
          x: x + foliage.position.x,
          y: groundY + foliage.position.y,
          z: z + foliage.position.z,
          radius: domeRadius * 1.25,
          mesh: foliage,
          baseY: foliage.position.y,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Central top canopy crown
      const topColor = sp.foliageColors[0];
      const crownRadius = 2.9 + Math.random() * 1.0;
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(crownRadius, 1),
        new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.85, flatShading: true })
      );
      crown.scale.set(1.2, 0.82, 1.2);
      crown.position.set(0, trunkHeight + 1.45, 0);
      crown.castShadow = true;
      treeGroup.add(crown);

      canopyDomes.push({
        x,
        y: groundY + trunkHeight + 1.45,
        z,
        radius: crownRadius * 1.32,
        mesh: crown,
        baseY: crown.position.y,
        phase: Math.random() * Math.PI * 2,
      });

      this.group.add(treeGroup);

      this.trees.push({
        id: idx,
        species: bp.species,
        speciesName: sp.name,
        nutBias: sp.nutBias,
        x,
        z,
        groundY,
        trunkRadius,
        trunkHeight,
        topY: groundY + trunkHeight,
        branches,
        canopyDomes,
        coverRadius: 5.4 + trunkRadius * 1.8,
        group: treeGroup,
      });
    });
  }

  _buildHollowLogs() {
    const spots = [
      { x: 6.8, z: 3.4, rot: 0.45 },
      { x: -16.5, z: -2.0, rot: -0.6 },
      { x: 15.0, z: -15.5, rot: 1.1 },
      { x: -5.5, z: 18.5, rot: 0.2 },
    ];
    spots.forEach((s) => {
      const y = getTerrainHeight(s.x, s.z);
      const mesh = createHollowLogMesh(this.barkTex);
      mesh.position.set(s.x, y - 0.08, s.z);
      mesh.rotation.y = s.rot;
      this.group.add(mesh);
      this.hollowLogs.push({
        x: s.x,
        y,
        z: s.z,
        rot: s.rot,
        radius: 2.35,
      });
    });
  }

  _buildBouldersAndProps() {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x73706a, roughness: 0.92, flatShading: true });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x566931, roughness: 0.9, flatShading: true });
    const fernMat = new THREE.MeshStandardMaterial({ color: 0x4f682d, roughness: 0.85, flatShading: true, side: THREE.DoubleSide });

    // Mossy boulders
    const rockSpots = [
      [-6.5, -14.5, 1.3],
      [18.2, 2.8, 1.5],
      [-20.5, 9.2, 1.4],
      [4.2, 21.0, 1.2],
      [-15.5, -24.5, 1.7],
      [22.5, -10.5, 1.3],
      [-2.5, 9.5, 0.95],
    ];
    rockSpots.forEach(([x, z, r]) => {
      const y = getTerrainHeight(x, z);
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), rockMat);
      boulder.scale.set(1.2, 0.72, 1.0);
      boulder.position.set(x, y + r * 0.32, z);
      boulder.rotation.set(Math.random(), Math.random(), Math.random());
      boulder.castShadow = true;
      boulder.receiveShadow = true;
      this.group.add(boulder);

      const mossCap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.7, 0), mossMat);
      mossCap.scale.set(1.1, 0.28, 1.0);
      mossCap.position.set(x, y + r * 0.76, z);
      this.group.add(mossCap);

      this.boulders.push({ x, y, z, radius: r * 1.15 });
    });

    // Fern tufts & autumn shrubs for grounded woodland atmosphere
    for (let i = 0; i < 65; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 5 + Math.random() * (SAFE_PLAY_RADIUS - 6);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      const y = getTerrainHeight(x, z);
      const fern = new THREE.Group();
      fern.position.set(x, y, z);
      for (let f = 0; f < 4; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.78, 4), fernMat);
        frond.rotation.z = 0.65;
        frond.rotation.y = (f / 4) * Math.PI * 2 + Math.random() * 0.3;
        frond.position.y = 0.2;
        fern.add(frond);
      }
      this.group.add(fern);
    }
  }

  _buildPerimeterWoods() {
    // Dense scenic pine & oak backdrop ringing the play clearing so edges feel natural
    const pineMat1 = new THREE.MeshStandardMaterial({ color: 0x2f4526, roughness: 0.9, flatShading: true });
    const pineMat2 = new THREE.MeshStandardMaterial({ color: 0x3b522c, roughness: 0.9, flatShading: true });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x452e1f, roughness: 0.95 });

    const count = 56;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const dist = WORLD_RADIUS - 1.2 + Math.random() * 8.5;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const y = getTerrainHeight(x, z);

      const g = new THREE.Group();
      g.position.set(x, y - 0.3, z);

      const h = 8 + Math.random() * 6;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, h * 0.45, 6), trunkMat);
      trunk.position.y = h * 0.22;
      g.add(trunk);

      const mat = i % 2 === 0 ? pineMat1 : pineMat2;
      for (let tier = 0; tier < 3; tier++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(2.8 - tier * 0.65, h * 0.42, 7), mat);
        cone.position.y = h * 0.38 + tier * (h * 0.22);
        g.add(cone);
      }
      this.group.add(g);
    }
  }

  _buildFallingLeaves() {
    const count = 170;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#d97c29'),
      new THREE.Color('#c44e23'),
      new THREE.Color('#e3b13b'),
      new THREE.Color('#a6421d'),
    ];

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * SAFE_PLAY_RADIUS * 2;
      const z = (Math.random() - 0.5) * SAFE_PLAY_RADIUS * 2;
      const y = 1 + Math.random() * 18;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      this.leafData.push({
        fallSpeed: 0.75 + Math.random() * 0.85,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.6 + Math.random() * 0.9,
        baseColor: c.clone(),
      });
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.34,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });

    this.fallingLeaves = new THREE.Points(geo, mat);
    this.group.add(this.fallingLeaves);
  }

  update(dt, time, frostLevel = 0) {
    // Gentle breeze sway on canopies
    for (let i = 0; i < this.trees.length; i++) {
      const tree = this.trees[i];
      for (let j = 0; j < tree.canopyDomes.length; j++) {
        const dome = tree.canopyDomes[j];
        dome.mesh.position.y = dome.baseY + Math.sin(time * 1.4 + dome.phase) * 0.08;
      }
    }

    // Falling leaves / light winter frost drift
    const pos = this.fallingLeaves.geometry.attributes.position;
    const col = this.fallingLeaves.geometry.attributes.color;
    const snow = new THREE.Color('#eef4f9');
    const tmp = new THREE.Color();

    for (let i = 0; i < this.leafData.length; i++) {
      const ld = this.leafData[i];
      let x = pos.getX(i) + Math.sin(time * 1.2 + ld.swayPhase) * ld.swayAmp * dt;
      let y = pos.getY(i) - ld.fallSpeed * (1 + frostLevel * 0.4) * dt;
      let z = pos.getZ(i) + Math.cos(time * 0.9 + ld.swayPhase) * ld.swayAmp * 0.6 * dt;

      const ground = getTerrainHeight(x, z);
      if (y < ground + 0.15) {
        x = (Math.random() - 0.5) * SAFE_PLAY_RADIUS * 2;
        z = (Math.random() - 0.5) * SAFE_PLAY_RADIUS * 2;
        y = 14 + Math.random() * 8;
      }
      pos.setXYZ(i, x, y, z);

      // Blend some leaves into frost flakes on colder days
      if (frostLevel > 0.05 && i % 2 === 0) {
        tmp.copy(ld.baseColor).lerp(snow, frostLevel * 0.85);
        col.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
    }
    pos.needsUpdate = true;
    if (frostLevel > 0.05) col.needsUpdate = true;
  }

  getCanopyCover(pos) {
    // Check hollow logs first
    for (const log of this.hollowLogs) {
      if (Math.hypot(pos.x - log.x, pos.z - log.z) < log.radius && pos.y < log.y + 2.1) {
        return { covered: true, source: 'log' };
      }
    }
    // Check tree foliage canopies (either sheltering beneath boughs or inside the crown)
    for (const tree of this.trees) {
      const dist = Math.hypot(pos.x - tree.x, pos.z - tree.z);
      if (dist < tree.coverRadius && pos.y < tree.topY + 2.4) {
        return { covered: true, source: 'canopy', tree };
      }
    }
    return { covered: false, source: null };
  }

  findNearbyTrunk(pos, extraMargin = 0.62) {
    let best = null;
    let bestDist = Infinity;
    for (const tree of this.trees) {
      const d = Math.hypot(pos.x - tree.x, pos.z - tree.z);
      const reach = tree.trunkRadius + extraMargin;
      if (d <= reach && pos.y >= tree.groundY - 0.5 && pos.y <= tree.topY + 0.8 && d < bestDist) {
        best = tree;
        bestDist = d;
      }
    }
    return best;
  }

  // Returns { branch, tree, point, y } if pos is above/on a walkable branch
  findSupportingBranch(pos, prevY, extraWidth = 0.65) {
    let best = null;
    let bestTop = -Infinity;
    const seg = new THREE.Vector3();
    const rel = new THREE.Vector3();
    const closest = new THREE.Vector3();

    for (const tree of this.trees) {
      // Quick bounding cull
      if (Math.hypot(pos.x - tree.x, pos.z - tree.z) > 8.5) continue;
      for (const br of tree.branches) {
        seg.subVectors(br.end, br.start);
        const lenSq = seg.lengthSq();
        if (lenSq < 0.001) continue;
        rel.subVectors(pos, br.start);
        const t = THREE.MathUtils.clamp(rel.dot(seg) / lenSq, 0.05, 1.0);
        closest.copy(br.start).addScaledVector(seg, t);

        const horizDist = Math.hypot(pos.x - closest.x, pos.z - closest.z);
        const surfaceY = closest.y + br.radius * 0.95;

        if (horizDist <= br.radius + extraWidth) {
          if (pos.y <= surfaceY + 0.55 && prevY >= surfaceY - 0.85 && surfaceY > bestTop) {
            bestTop = surfaceY;
            best = { branch: br, tree, point: closest.clone(), surfaceY, t };
          }
        }
      }
    }
    return best;
  }

  canDigStashAt(x, z) {
    if (Math.hypot(x, z) > SAFE_PLAY_RADIUS - 2.5) return false;
    for (const tree of this.trees) {
      if (Math.hypot(x - tree.x, z - tree.z) < tree.trunkRadius + 1.5) return false;
    }
    for (const b of this.boulders) {
      if (Math.hypot(x - b.x, z - b.z) < b.radius + 1.1) return false;
    }
    for (const log of this.hollowLogs) {
      if (Math.hypot(x - log.x, z - log.z) < log.radius + 0.8) return false;
    }
    return true;
  }

  resolveGroundObstacles(pos, radius = 0.4) {
    // Keep within play clearing
    const dist = Math.hypot(pos.x, pos.z);
    if (dist > SAFE_PLAY_RADIUS) {
      const scale = SAFE_PLAY_RADIUS / dist;
      pos.x *= scale;
      pos.z *= scale;
    }
    // Push smoothly around boulders
    for (const b of this.boulders) {
      const dx = pos.x - b.x;
      const dz = pos.z - b.z;
      const d = Math.hypot(dx, dz);
      const minD = b.radius + radius;
      if (d < minD && pos.y < b.y + b.radius * 1.1) {
        const nx = d > 0.001 ? dx / d : 1;
        const nz = d > 0.001 ? dz / d : 0;
        pos.x = b.x + nx * minD;
        pos.z = b.z + nz * minD;
      }
    }
  }
}
