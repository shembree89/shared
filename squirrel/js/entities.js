import * as THREE from '../vendor/three.module.js';
import { NUT_TYPES, SAFE_PLAY_RADIUS } from './constants.js';
import { getTerrainHeight } from './world.js';
import {
  createNutMesh,
  createStashMesh,
  createSquirrelMesh,
  createFoxMesh,
  createHawkMesh,
  createOwlMesh,
} from './models.js';
import { sound } from './audio.js';

// ---------- Particle Bursts ----------
export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.geo = new THREE.DodecahedronGeometry(0.09, 0);
  }

  burst(pos, colorHex, count = 8, speed = 4.2) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.geo, mat);
      m.position.copy(pos);
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, 2.0 + Math.random() * 3.6, Math.sin(a) * spd),
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.75,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 13 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += 5 * dt;
      p.mesh.rotation.y += 4 * dt;
      const s = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }
  }

  clear() {
    for (const p of this.particles) this.scene.remove(p.mesh);
    this.particles = [];
  }
}

// ---------- Ecosystem Manager ----------
export class Ecosystem {
  constructor(scene, world, particles) {
    this.scene = scene;
    this.world = world;
    this.particles = particles;

    this.nuts = [];
    this.stashes = [];
    this.rivals = [];
    this.foxes = [];
    this.hawk = null;
    this.owl = null;

    this.nutRespawnTimer = 0;
    this.nextStashId = 1;
  }

  clearAll() {
    for (const n of this.nuts) this.scene.remove(n.mesh);
    for (const s of this.stashes) this.scene.remove(s.visual.group);
    for (const r of this.rivals) this.scene.remove(r.mesh.root);
    for (const f of this.foxes) this.scene.remove(f.mesh.root);
    if (this.hawk) {
      this.scene.remove(this.hawk.mesh.root);
      this.scene.remove(this.hawk.mesh.shadowGroup);
    }
    if (this.owl) this.scene.remove(this.owl.mesh.root);

    this.nuts = [];
    this.stashes = [];
    this.rivals = [];
    this.foxes = [];
    this.hawk = null;
    this.owl = null;
    this.nextStashId = 1;
  }

  initRun(dayConfig, playerStats) {
    this.clearAll();
    // Create starter Home Stash near the central oak
    const sx = 2.6;
    const sz = -1.6;
    this.createStash(sx, sz, { isPlayer: true, isDecoy: false, name: 'Home Hollow' });

    // Seed initial nuts across canopy branches and forest floor
    this.populateNuts(dayConfig, playerStats, 52);

    // Spawn Day 1 wildlife
    this.syncWildlifeForDay(dayConfig);
  }

  syncWildlifeForDay(dayConfig) {
    // Sync foxes
    while (this.foxes.length < dayConfig.foxCount) {
      this._spawnFox();
    }
    // Sync rival squirrels
    while (this.rivals.length < dayConfig.rivalCount) {
      this._spawnRival();
    }
    // Ensure Red-Tailed Hawk exists
    if (!this.hawk) {
      this._spawnHawk();
    }
    // Ensure Great Horned Owl exists on Day 3+
    if (dayConfig.owlActive && !this.owl) {
      this._spawnOwl();
    }
  }

  // ---------- NUTS ----------
  populateNuts(dayConfig, playerStats, targetCount = 52) {
    const richBonus = playerStats ? playerStats.richNutBonus : 0;
    let guard = 0;
    while (this.nuts.length < targetCount && guard < 120) {
      guard++;
      const onBranch = Math.random() < 0.7;
      if (onBranch) {
        const tree = this.world.trees[Math.floor(Math.random() * this.world.trees.length)];
        const br = tree.branches[Math.floor(Math.random() * tree.branches.length)];
        const t = 0.25 + Math.random() * 0.72;
        const pos = new THREE.Vector3().lerpVectors(br.start, br.end, t);
        pos.y += br.radius + 0.24;

        // Avoid stacking right on top of another nut
        if (this.nuts.some((n) => n.pos.distanceToSquared(pos) < 1.1)) continue;

        let type = tree.nutBias;
        const roll = Math.random();
        if (tree.species === 'walnut') {
          type = roll < 0.72 + richBonus ? 'walnut' : 'hazelnut';
        } else if (roll < dayConfig.walnutChance * 0.55 + richBonus) {
          type = 'walnut';
        } else if (roll < dayConfig.walnutChance * 0.55 + dayConfig.hazelnutChance + richBonus) {
          type = 'hazelnut';
        }
        this._addNut(type, pos, false);
      } else {
        const tree = this.world.trees[Math.floor(Math.random() * this.world.trees.length)];
        const a = Math.random() * Math.PI * 2;
        const d = tree.trunkRadius + 1.6 + Math.random() * 4.4;
        const x = tree.x + Math.cos(a) * d;
        const z = tree.z + Math.sin(a) * d;
        if (Math.hypot(x, z) > SAFE_PLAY_RADIUS - 2) continue;
        const y = getTerrainHeight(x, z) + 0.22;
        const pos = new THREE.Vector3(x, y, z);
        if (this.nuts.some((n) => n.pos.distanceToSquared(pos) < 1.4)) continue;

        const roll = Math.random();
        const type =
          tree.species === 'walnut' && roll < 0.42 + richBonus
            ? 'walnut'
            : roll < 0.26 + richBonus
            ? 'hazelnut'
            : 'acorn';
        this._addNut(type, pos, false);
      }
    }
  }

  spawnSpilledNut(type, originPos) {
    const pos = originPos.clone();
    pos.y += 0.45;
    const a = Math.random() * Math.PI * 2;
    const vel = new THREE.Vector3(Math.cos(a) * (2.6 + Math.random() * 2.2), 4.6, Math.sin(a) * (2.6 + Math.random() * 2.2));
    const nut = this._addNut(type, pos, true);
    nut.vel = vel;
    nut.pickupDelay = 0.42;
    return nut;
  }

  _addNut(type, pos, dynamic = false) {
    const mesh = createNutMesh(type);
    mesh.position.copy(pos);
    this.scene.add(mesh);
    const nut = {
      type,
      pos: pos.clone(),
      baseY: pos.y,
      mesh,
      phase: Math.random() * Math.PI * 2,
      dynamic,
      vel: null,
      pickupDelay: 0,
    };
    this.nuts.push(nut);
    return nut;
  }

  removeNut(index) {
    const [nut] = this.nuts.splice(index, 1);
    if (nut) this.scene.remove(nut.mesh);
  }

  // ---------- STASHES ----------
  createStash(x, z, { isPlayer = true, isDecoy = false, initialNuts = [], name = null } = {}) {
    const y = getTerrainHeight(x, z);
    const visual = createStashMesh(this.world.soilTex, { isPlayer, isDecoy });
    visual.group.position.set(x, y, z);
    this.scene.add(visual.group);

    const compassLabel =
      name ||
      (isDecoy
        ? 'Decoy Mound'
        : isPlayer
        ? `${z < -8 ? 'North' : z > 8 ? 'South' : ''}${x < -8 ? 'West' : x > 8 ? 'East' : ''} Stash`.trim() || `Stash #${this.nextStashId}`
        : 'Rival Stash');

    const stash = {
      id: this.nextStashId++,
      name: compassLabel,
      x,
      y,
      z,
      pos: new THREE.Vector3(x, y, z),
      isPlayer,
      isDecoy,
      nuts: [...initialNuts],
      visual,
      raidedBy: null,
      raidTimer: 0,
      discoveredByPlayer: isPlayer,
    };
    this.stashes.push(stash);
    this._updateStashVisual(stash, 8);
    return stash;
  }

  getPlayerRealStashes() {
    return this.stashes.filter((s) => s.isPlayer && !s.isDecoy);
  }

  getPlayerTotalStashedValue() {
    let total = 0;
    for (const s of this.stashes) {
      if (s.isPlayer && !s.isDecoy) {
        for (const t of s.nuts) total += NUT_TYPES[t].value;
      }
    }
    return total;
  }

  getPlayerTotalStashedCount() {
    let count = 0;
    for (const s of this.stashes) {
      if (s.isPlayer && !s.isDecoy) count += s.nuts.length;
    }
    return count;
  }

  getStashValue(stash) {
    return stash.nuts.reduce((sum, t) => sum + NUT_TYPES[t].value, 0);
  }

  stashNutsInto(stash, nutTypes, safeCapacity) {
    let addedValue = 0;
    for (const t of nutTypes) {
      stash.nuts.push(t);
      addedValue += NUT_TYPES[t].value;
    }
    this._updateStashVisual(stash, safeCapacity);
    this.particles.burst(new THREE.Vector3(stash.x, stash.y + 0.35, stash.z), 0x8f6239, 10, 3.8);
    return addedValue;
  }

  consumeWinterRation(amountNeeded, preservationRank = 0) {
    // Deep Burrow Craft bonus value per 5 nuts safely stored
    let bonusPreserved = 0;
    if (preservationRank > 0) {
      const count = this.getPlayerTotalStashedCount();
      bonusPreserved = Math.floor(count / 5) * preservationRank;
    }

    const totalAvail = this.getPlayerTotalStashedValue() + bonusPreserved;
    if (totalAvail < amountNeeded) {
      return { survived: false, totalAvail, bonusPreserved, remainingValue: totalAvail };
    }

    // Consume nuts evenly across player stashes starting with lower-value acorns
    let toPay = Math.max(0, amountNeeded - bonusPreserved);
    const realStashes = this.getPlayerRealStashes();
    let guard = 0;
    while (toPay > 0 && guard < 300) {
      guard++;
      let paidOne = false;
      for (const s of realStashes) {
        if (toPay <= 0) break;
        if (s.nuts.length === 0) continue;
        // Sort lowest value first
        s.nuts.sort((a, b) => NUT_TYPES[a].value - NUT_TYPES[b].value);
        const eaten = s.nuts.shift();
        toPay -= NUT_TYPES[eaten].value;
        this._updateStashVisual(s, 8);
        paidOne = true;
      }
      if (!paidOne) break;
    }

    return {
      survived: true,
      totalAvail,
      bonusPreserved,
      remainingValue: this.getPlayerTotalStashedValue(),
    };
  }

  _updateStashVisual(stash, safeCapacity) {
    const count = stash.nuts.length;
    const fullness = Math.min(1.6, 0.8 + count * 0.055);
    stash.visual.mound.scale.set(fullness, 0.38 + Math.min(0.45, count * 0.03), fullness);

    // Conspicuousness tint if overstuffed
    if (stash.isPlayer && !stash.isDecoy) {
      const overstuffed = count > safeCapacity;
      stash.visual.ringMat.color.setHex(overstuffed ? 0xe86d2c : 0xe5a23e);
      stash.visual.ringMat.opacity = overstuffed ? 0.8 : 0.52;
    }
  }

  // ---------- RIVAL SQUIRRELS ----------
  _spawnRival() {
    const isDarkMorph = this.rivals.length % 2 === 1;
    const mesh = createSquirrelMesh({
      furColor: isDarkMorph ? 0x5c534b : 0x82817e,
      bellyColor: 0xdad5cc,
      tailColor: isDarkMorph ? 0x6b6056 : 0x94918c,
      tailTipColor: 0xc8c3ba,
      scale: 0.98,
    });
    const a = Math.random() * Math.PI * 2;
    const d = 14 + Math.random() * 20;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const y = getTerrainHeight(x, z);
    mesh.root.position.set(x, y, z);
    this.scene.add(mesh.root);

    // Give each rival their own secret stash with 2–3 nuts inside!
    const stashAngle = a + 0.15;
    const sx = THREE.MathUtils.clamp(x + Math.cos(stashAngle) * 3.5, -SAFE_PLAY_RADIUS + 5, SAFE_PLAY_RADIUS - 5);
    const sz = THREE.MathUtils.clamp(z + Math.sin(stashAngle) * 3.5, -SAFE_PLAY_RADIUS + 5, SAFE_PLAY_RADIUS - 5);
    const homeStash = this.createStash(sx, sz, {
      isPlayer: false,
      isDecoy: false,
      initialNuts: Math.random() < 0.45 ? ['acorn', 'hazelnut', 'walnut'] : ['acorn', 'acorn', 'hazelnut'],
    });

    this.rivals.push({
      id: this.rivals.length + 1,
      mesh,
      pos: new THREE.Vector3(x, y, z),
      facing: Math.random() * Math.PI * 2,
      state: 'FORAGE', // FORAGE | CARRY_HOME | SCOUT_RAID | RAIDING | FLEE
      targetPos: new THREE.Vector3(x, y, z),
      targetStash: null,
      homeStash,
      carried: ['acorn'],
      stateTimer: 1 + Math.random() * 2,
      fleeTimer: 0,
      chatterTimer: 0,
      bumpCooldown: 0,
      speed: 6.2 + Math.random() * 1.1,
    });
  }

  // ---------- PREDATORS ----------
  _spawnFox() {
    const mesh = createFoxMesh();
    const a = Math.random() * Math.PI * 2;
    const d = 28 + Math.random() * 10;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const y = getTerrainHeight(x, z);
    mesh.root.position.set(x, y, z);
    this.scene.add(mesh.root);

    this.foxes.push({
      mesh,
      pos: new THREE.Vector3(x, y, z),
      facing: Math.random() * Math.PI * 2,
      state: 'PATROL', // PATROL | ALERT | CHASE | BARK_TREE
      waypoint: this._randomClearingPoint(16, SAFE_PLAY_RADIUS - 5),
      timer: 0,
      attackCooldown: 0,
      graceTimer: 7.0,
    });
  }

  _spawnHawk() {
    const mesh = createHawkMesh();
    this.scene.add(mesh.root);
    this.scene.add(mesh.shadowGroup);
    this.hawk = {
      mesh,
      angle: Math.random() * Math.PI * 2,
      pos: new THREE.Vector3(0, 22, 0),
      state: 'CIRCLE', // CIRCLE | LOCKING | DIVE | RECOVER
      timer: 6.5,
      lockDuration: 2.4,
      targetPos: new THREE.Vector3(),
      diveStart: new THREE.Vector3(),
      diveProgress: 0,
    };
  }

  _spawnOwl() {
    const mesh = createOwlMesh();
    this.scene.add(mesh.root);
    const tree = this.world.trees[Math.floor(Math.random() * this.world.trees.length)];
    this.owl = {
      mesh,
      pos: new THREE.Vector3(tree.x, tree.topY + 1, tree.z),
      startPos: new THREE.Vector3(tree.x, tree.topY + 1, tree.z),
      targetPos: new THREE.Vector3(tree.x, tree.topY + 1, tree.z),
      state: 'PERCH', // PERCH | GLIDE
      timer: 3,
      glideT: 0,
      active: false,
      hitCooldown: 0,
    };
  }

  _randomClearingPoint(minR, maxR) {
    const a = Math.random() * Math.PI * 2;
    const d = minR + Math.random() * (maxR - minR);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    return new THREE.Vector3(x, getTerrainHeight(x, z), z);
  }

  // ---------- PLAYER INTERACTIONS ----------
  attemptTussle(playerPos, range, bonusDrop, callbacks) {
    let bestRival = null;
    let bestD = range;
    for (const r of this.rivals) {
      const d = r.pos.distanceTo(playerPos);
      if (d < bestD && r.state !== 'FLEE') {
        bestD = d;
        bestRival = r;
      }
    }
    if (!bestRival) return null;

    // Knock rival back, drop nuts, interrupt any raid!
    if (bestRival.targetStash && bestRival.targetStash.raidedBy === bestRival) {
      bestRival.targetStash.raidedBy = null;
      bestRival.targetStash.raidTimer = 0;
    }
    bestRival.state = 'FLEE';
    bestRival.fleeTimer = 5.5 + bonusDrop * 1.4;
    bestRival.chatterTimer = 0.7;

    const dropCount = Math.min(3, 1 + bonusDrop);
    let droppedAny = 0;
    for (let i = 0; i < dropCount; i++) {
      const nutType = bestRival.carried.pop() || (i === 0 ? 'acorn' : null);
      if (nutType) {
        this.spawnSpilledNut(nutType, bestRival.pos);
        droppedAny++;
      }
    }

    this.particles.burst(new THREE.Vector3(bestRival.pos.x, bestRival.pos.y + 0.5, bestRival.pos.z), 0xd99038, 12, 5.2);
    if (callbacks.onRivalBested) callbacks.onRivalBested(droppedAny);
    return bestRival;
  }

  getContextAction(player) {
    if (player.mode === 'CLIMB' || player.mode === 'AIR') return null;

    // 1. Check nearby player stash
    let nearPlayerStash = null;
    let nearRivalStash = null;
    for (const s of this.stashes) {
      const d = Math.hypot(s.x - player.pos.x, s.z - player.pos.z);
      if (d < 2.6) {
        if (s.isPlayer && !s.isDecoy) nearPlayerStash = s;
        else if (!s.isPlayer && s.nuts.length > 0) nearRivalStash = s;
      }
    }

    if (nearPlayerStash && player.getCarryCount() > 0) {
      return {
        type: 'STASH',
        label: `STASH (${player.getCarryCount()})`,
        shortLabel: 'STASH',
        stash: nearPlayerStash,
      };
    }

    if (nearRivalStash && player.canCarryMore()) {
      return {
        type: 'RAID',
        label: 'RAID RIVAL STASH',
        shortLabel: 'RAID',
        stash: nearRivalStash,
      };
    }

    // 2. On forest floor, can dig a new stash or decoy mound!
    if (player.mode === 'GROUND' && this.world.canDigStashAt(player.pos.x, player.pos.z)) {
      const realStashes = this.getPlayerRealStashes();
      const tooCloseToReal = realStashes.some(
        (s) => Math.hypot(s.x - player.pos.x, s.z - player.pos.z) < 6.5
      );
      const maxAllowed = player.stats.maxStashes;

      if (!tooCloseToReal && realStashes.length < maxAllowed) {
        return {
          type: 'DIG_STASH',
          label: player.getCarryCount() > 0 ? `DIG NEW STASH (${realStashes.length}/${maxAllowed})` : `DIG STASH (${realStashes.length}/${maxAllowed})`,
          shortLabel: 'DIG STASH',
        };
      }

      const tooCloseToAny = this.stashes.some(
        (s) => Math.hypot(s.x - player.pos.x, s.z - player.pos.z) < 3.6
      );
      const decoyCount = this.stashes.filter((s) => s.isPlayer && s.isDecoy).length;
      if (!tooCloseToAny && decoyCount < 4) {
        return {
          type: 'DIG_DECOY',
          label: 'DIG DECOY MOUND',
          shortLabel: 'DECOY',
        };
      }
    }

    return null;
  }

  // ---------- MAIN UPDATE ----------
  update(dt, time, dayProgress, dayConfig, player, callbacks) {
    // Periodic nut replenishment
    this.nutRespawnTimer += dt;
    if (this.nutRespawnTimer > 5.0) {
      this.nutRespawnTimer = 0;
      if (this.nuts.length < 44) {
        this.populateNuts(dayConfig, player.stats, 50);
      }
    }

    this._updateNuts(dt, time, player, callbacks);
    this._updateStashes(dt, time, player);
    this._updateRivals(dt, time, player, callbacks);
    this._updateFoxes(dt, time, player, callbacks);
    this._updateHawk(dt, time, dayConfig, player, callbacks);
    this._updateOwl(dt, time, dayProgress, dayConfig, player, callbacks);
  }

  _updateNuts(dt, time, player, callbacks) {
    for (let i = this.nuts.length - 1; i >= 0; i--) {
      const n = this.nuts[i];
      if (n.pickupDelay > 0) n.pickupDelay -= dt;

      if (n.dynamic && n.vel) {
        n.vel.y -= 17 * dt;
        n.pos.addScaledVector(n.vel, dt);
        const gy = getTerrainHeight(n.pos.x, n.pos.z) + 0.22;
        if (n.pos.y <= gy) {
          n.pos.y = gy;
          n.baseY = gy;
          n.vel = null;
          n.dynamic = false;
        }
        n.mesh.position.copy(n.pos);
      } else {
        // Gentle glint & bob
        n.mesh.position.y = n.baseY + Math.sin(time * 2.6 + n.phase) * 0.055;
        n.mesh.rotation.y = time * 0.9 + n.phase;
        if (n.mesh.userData.halo) {
          n.mesh.userData.halo.rotation.z = time * 1.2;
        }
      }

      // Auto-collect when squirrel runs/climbs over nut!
      if (n.pickupDelay <= 0 && player.canCarryMore()) {
        const dist = n.pos.distanceTo(player.pos);
        if (dist < 1.28) {
          player.addNut(n.type);
          const info = NUT_TYPES[n.type];
          sound.playPickup(info.value);
          this.particles.burst(n.pos, info.value >= 3 ? 0xf4c44e : 0xd99038, 6, 3.0);
          this.removeNut(i);
          if (callbacks.onNutCollected) callbacks.onNutCollected(info);
        }
      }
    }
  }

  _updateStashes(dt, time, player) {
    for (const s of this.stashes) {
      if (s.isPlayer) {
        if (s.raidedBy) {
          // Pulse urgent amber-red ring while being raided!
          s.visual.ringMat.color.setHex(0xe84828);
          s.visual.ringMat.opacity = 0.45 + Math.abs(Math.sin(time * 9)) * 0.5;
        } else {
          const over = !s.isDecoy && s.nuts.length > player.stats.stashSafeCapacity;
          s.visual.ringMat.color.setHex(s.isDecoy ? 0xc2aa82 : over ? 0xe87a2e : 0xe5a23e);
          s.visual.ringMat.opacity = s.isDecoy ? 0.35 : 0.48 + Math.sin(time * 2.4) * 0.1;
        }
      } else {
        // Rival stash visibility: hidden unless close or player has Keen Olfactory Sense
        const dist = Math.hypot(s.x - player.pos.x, s.z - player.pos.z);
        const revealDist = player.stats.revealRivalStashes ? player.stats.scentRange : 5.5;
        if (dist < revealDist && s.nuts.length > 0) {
          s.discoveredByPlayer = true;
          s.visual.ringMat.color.setHex(0x88b35e);
          s.visual.ringMat.opacity = 0.35 + Math.sin(time * 3.5) * 0.15;
        } else {
          s.visual.ringMat.opacity = 0;
        }
      }
    }
  }

  _updateRivals(dt, time, player, callbacks) {
    for (const r of this.rivals) {
      r.bumpCooldown = Math.max(0, r.bumpCooldown - dt);
      r.chatterTimer = Math.max(0, r.chatterTimer - dt);

      if (r.state === 'FLEE') {
        r.fleeTimer -= dt;
        const awayX = r.pos.x - player.pos.x;
        const awayZ = r.pos.z - player.pos.z;
        const d = Math.hypot(awayX, awayZ) || 1;
        r.pos.x += (awayX / d) * r.speed * 1.35 * dt;
        r.pos.z += (awayZ / d) * r.speed * 1.35 * dt;
        this.world.resolveGroundObstacles(r.pos, 0.35);
        r.pos.y = getTerrainHeight(r.pos.x, r.pos.z);
        r.facing = Math.atan2(awayX, awayZ);
        if (r.fleeTimer <= 0) {
          r.state = 'FORAGE';
          r.stateTimer = 2.0;
        }
      } else if (r.state === 'RAIDING' && r.targetStash) {
        const st = r.targetStash;
        const dist = Math.hypot(st.x - r.pos.x, st.z - r.pos.z);
        if (dist > 1.35) {
          this._steerGroundAgent(r, st.x, st.z, r.speed * 1.05, dt);
        } else {
          st.raidedBy = r;
          r.chatterTimer = 0.25;
          st.raidTimer += dt;

          // Decoy burrowing stalls raiders!
          const neededTime = st.isDecoy ? 5.2 + player.stats.autoDecoyLevel * 1.5 : 4.6;
          if (Math.random() < dt * 4) {
            this.particles.burst(new THREE.Vector3(st.x, st.y + 0.3, st.z), 0x705038, 2, 2.2);
          }

          if (st.raidTimer >= neededTime) {
            st.raidedBy = null;
            st.raidTimer = 0;
            if (st.isDecoy) {
              // Fooled! Remove decoy & send rival away frustrated
              sound.playChatter();
              if (callbacks.onDecoyFooled) callbacks.onDecoyFooled();
              this._removeStash(st);
              r.targetStash = null;
              r.state = 'FORAGE';
            } else {
              // Steal up to 2 nuts!
              let stolen = 0;
              for (let k = 0; k < 2 && st.nuts.length > 0; k++) {
                const nut = st.nuts.pop();
                r.carried.push(nut);
                stolen++;
              }
              this._updateStashVisual(st, player.stats.stashSafeCapacity);
              if (stolen > 0 && callbacks.onStashRaided) {
                callbacks.onStashRaided(st, stolen);
              }
              r.targetStash = null;
              r.state = 'CARRY_HOME';
            }
          }
        }
      } else if (r.state === 'CARRY_HOME') {
        const hs = r.homeStash;
        const dist = Math.hypot(hs.x - r.pos.x, hs.z - r.pos.z);
        if (dist > 1.2) {
          this._steerGroundAgent(r, hs.x, hs.z, r.speed, dt);
        } else {
          while (r.carried.length > 0) hs.nuts.push(r.carried.pop());
          this._updateStashVisual(hs, 10);
          r.state = 'FORAGE';
          r.stateTimer = 2.0;
        }
      } else {
        // FORAGE state: pick nuts or opportunistically scout player's conspicuous stashes
        r.stateTimer -= dt;
        const distToTarget = Math.hypot(r.targetPos.x - r.pos.x, r.targetPos.z - r.pos.z);
        if (r.stateTimer <= 0 || distToTarget < 1.2) {
          // Decide whether to raid a player stash (higher chance if stash is conspicuous/overstuffed!)
          const raidCandidates = this.stashes.filter(
            (s) => s.isPlayer && !s.raidedBy && (s.isDecoy || s.nuts.length >= 2)
          );
          let chosenRaid = null;
          if (raidCandidates.length > 0) {
            // Prefer decoy nearby or overstuffed stash
            for (const cand of raidCandidates) {
              const over = !cand.isDecoy && cand.nuts.length > player.stats.stashSafeCapacity;
              const chance = cand.isDecoy
                ? 0.42
                : (over ? 0.36 : 0.14) * player.stats.stashStealth;
              if (Math.random() < chance) {
                chosenRaid = cand;
                break;
              }
            }
          }

          if (chosenRaid) {
            r.state = 'RAIDING';
            r.targetStash = chosenRaid;
            if (!chosenRaid.isDecoy && callbacks.onRaidWarning) {
              callbacks.onRaidWarning(chosenRaid);
            }
          } else {
            // Pick a ground nut or tree base to forage
            const groundNuts = this.nuts.filter((n) => n.pos.y < getTerrainHeight(n.pos.x, n.pos.z) + 1.0);
            if (groundNuts.length > 0 && Math.random() < 0.72) {
              const pick = groundNuts[Math.floor(Math.random() * groundNuts.length)];
              r.targetPos.copy(pick.pos);
            } else {
              r.targetPos.copy(this._randomClearingPoint(4, SAFE_PLAY_RADIUS - 6));
            }
            r.stateTimer = 3.5 + Math.random() * 2.5;
          }
        } else {
          this._steerGroundAgent(r, r.targetPos.x, r.targetPos.z, r.speed * 0.9, dt);
        }

        // Grab ground nut if right over one
        if (r.carried.length < 3) {
          for (let i = this.nuts.length - 1; i >= 0; i--) {
            const n = this.nuts[i];
            if (n.pos.distanceTo(r.pos) < 1.05 && n.pos.y < r.pos.y + 1.0) {
              r.carried.push(n.type);
              this.removeNut(i);
              if (r.carried.length >= 2) r.state = 'CARRY_HOME';
              break;
            }
          }
        }

        // Rival territorial shove if player gets very close while rival is carrying or defending!
        const playerDist = r.pos.distanceTo(player.pos);
        if (playerDist < 1.15 && r.bumpCooldown <= 0 && player.dashTimer <= 0 && player.invulnTimer <= 0) {
          r.bumpCooldown = 3.2;
          r.chatterTimer = 0.45;
          sound.playChatter();
          if (player.getCarryCount() > 0 && Math.random() < 0.65) {
            const knocked = player.popNut();
            if (knocked) {
              this.spawnSpilledNut(knocked, player.pos);
              if (callbacks.onRivalBump) callbacks.onRivalBump();
            }
          }
        }
      }

      r.mesh.root.position.copy(r.pos);
      r.mesh.root.rotation.y = r.facing;
      r.mesh.setCheekFill(r.carried.length / 3);
      r.mesh.animate(time, r.state === 'RAIDING' ? 2.5 : r.speed, 'GROUND', false, r.chatterTimer);
    }
  }

  _removeStash(stash) {
    const idx = this.stashes.indexOf(stash);
    if (idx !== -1) {
      this.scene.remove(stash.visual.group);
      this.stashes.splice(idx, 1);
    }
  }

  _updateFoxes(dt, time, player, callbacks) {
    const playerGroundY = getTerrainHeight(player.pos.x, player.pos.z);
    const playerOnGround = player.pos.y - playerGroundY < 2.0;

    for (const f of this.foxes) {
      f.attackCooldown = Math.max(0, f.attackCooldown - dt);
      f.graceTimer = Math.max(0, (f.graceTimer || 0) - dt);
      const dist = Math.hypot(player.pos.x - f.pos.x, player.pos.z - f.pos.z);
      const detectRange = 14.5 / player.stats.predatorStealth;

      if (f.state === 'PATROL') {
        const wpDist = Math.hypot(f.waypoint.x - f.pos.x, f.waypoint.z - f.pos.z);
        if (wpDist < 2.0) {
          f.waypoint = this._randomClearingPoint(6, SAFE_PLAY_RADIUS - 5);
        }
        this._steerGroundAgent(f, f.waypoint.x, f.waypoint.z, 4.3, dt);

        if (f.graceTimer <= 0 && playerOnGround && dist < detectRange) {
          f.state = 'ALERT';
          f.timer = 0.48;
          f.facing = Math.atan2(player.pos.x - f.pos.x, player.pos.z - f.pos.z);
          sound.playFoxBark();
          if (callbacks.onPredatorAlert) callbacks.onPredatorAlert('fox');
        }
      } else if (f.state === 'ALERT') {
        f.timer -= dt;
        f.facing = Math.atan2(player.pos.x - f.pos.x, player.pos.z - f.pos.z);
        if (f.timer <= 0) {
          f.state = 'CHASE';
          f.timer = 7.0 / player.stats.predatorStealth;
        }
      } else if (f.state === 'CHASE') {
        f.timer -= dt;
        if (!playerOnGround) {
          // Player scrambled up a tree! Fox barks at the roots then leaves!
          f.state = 'BARK_TREE';
          f.timer = 2.0;
          sound.playFoxBark();
          if (callbacks.onEscapedPredator) callbacks.onEscapedPredator('fox');
        } else if (dist > detectRange * 1.65 || f.timer <= 0) {
          f.state = 'PATROL';
          f.waypoint = this._randomClearingPoint(10, SAFE_PLAY_RADIUS - 6);
        } else {
          this._steerGroundAgent(f, player.pos.x, player.pos.z, 8.15, dt);
          if (dist < 1.45 && f.attackCooldown <= 0 && player.pos.y - playerGroundY < 1.35) {
            f.attackCooldown = 2.2;
            const knock = new THREE.Vector3(player.pos.x - f.pos.x, 0, player.pos.z - f.pos.z).normalize();
            const hurt = player.takeDamage(1, 'Red Fox', knock, (t, p) => this.spawnSpilledNut(t, p));
            if (hurt && callbacks.onPlayerHurt) callbacks.onPlayerHurt('Red Fox');
            f.state = 'PATROL';
            f.waypoint = this._randomClearingPoint(16, SAFE_PLAY_RADIUS - 5);
          }
        }
      } else if (f.state === 'BARK_TREE') {
        f.timer -= dt;
        f.facing = Math.atan2(player.pos.x - f.pos.x, player.pos.z - f.pos.z);
        if (f.timer <= 0) {
          f.state = 'PATROL';
          f.waypoint = this._randomClearingPoint(14, SAFE_PLAY_RADIUS - 5);
        }
      }

      f.mesh.root.position.copy(f.pos);
      f.mesh.root.rotation.y = f.facing;
      const moveSpd = f.state === 'CHASE' ? 8.2 : f.state === 'PATROL' ? 4.3 : 0;
      f.mesh.animate(time, moveSpd, f.state === 'CHASE' || f.state === 'ALERT');
    }
  }

  _updateHawk(dt, time, dayConfig, player, callbacks) {
    const h = this.hawk;
    if (!h) return;

    if (h.state === 'CIRCLE') {
      h.angle += 0.34 * dt;
      const radius = 21;
      const cx = Math.cos(h.angle) * radius;
      const cz = Math.sin(h.angle) * radius;
      h.pos.set(cx, 22 + Math.sin(time * 0.9) * 1.2, cz);
      h.mesh.root.position.copy(h.pos);
      h.mesh.root.rotation.set(0, -h.angle, 0.25);
      h.mesh.animate(time, false);

      // Faint cruising shadow on forest floor
      h.mesh.shadowGroup.position.set(cx, getTerrainHeight(cx, cz) + 0.08, cz);
      h.mesh.dangerRing.material.opacity = 0;
      h.mesh.shadowDisc.scale.setScalar(1.0);

      h.timer -= dt * dayConfig.hawkAggression;
      if (h.timer <= 0 && !player.isUnderCover) {
        h.state = 'LOCKING';
        h.lockDuration = Math.max(1.55, 2.35 * player.stats.predatorStealth / Math.sqrt(dayConfig.hawkAggression));
        h.timer = h.lockDuration;
        h.targetPos.copy(player.pos);
        sound.playHawkCry();
        if (callbacks.onPredatorAlert) callbacks.onPredatorAlert('hawk');
      }
    } else if (h.state === 'LOCKING') {
      // Abort cleanly if player ducks under canopy or inside hollow log!
      if (player.isUnderCover) {
        h.state = 'CIRCLE';
        h.timer = 7.5;
        h.mesh.dangerRing.material.opacity = 0;
        if (callbacks.onEscapedPredator) callbacks.onEscapedPredator('hawk_cover');
        return;
      }

      h.timer -= dt;
      // Track player smoothly during lock-on
      h.targetPos.lerp(player.pos, Math.min(1, 5.2 * dt));
      const prog = 1 - Math.max(0, h.timer / h.lockDuration);

      // Sweep hawk toward dive alignment
      h.pos.x = THREE.MathUtils.lerp(h.pos.x, h.targetPos.x + 12, dt * 1.4);
      h.pos.z = THREE.MathUtils.lerp(h.pos.z, h.targetPos.z + 12, dt * 1.4);
      h.pos.y = THREE.MathUtils.lerp(h.pos.y, 19, dt * 2);
      h.mesh.root.position.copy(h.pos);
      h.mesh.root.lookAt(h.targetPos);
      h.mesh.animate(time, false);

      const gy = getTerrainHeight(h.targetPos.x, h.targetPos.z);
      h.mesh.shadowGroup.position.set(h.targetPos.x, Math.max(gy, h.targetPos.y - 0.1) + 0.08, h.targetPos.z);
      h.mesh.shadowDisc.scale.setScalar(0.8 + prog * 0.9);
      h.mesh.dangerRing.material.opacity = 0.35 + prog * 0.6;
      const ringScale = 1.85 - prog * 0.95;
      h.mesh.dangerRing.scale.setScalar(ringScale);

      if (h.timer <= 0) {
        h.state = 'DIVE';
        h.diveStart.copy(h.pos);
        h.diveProgress = 0;
      }
    } else if (h.state === 'DIVE') {
      h.diveProgress += dt * 2.15;
      const t = Math.min(1, h.diveProgress);
      h.pos.lerpVectors(h.diveStart, h.targetPos, t);
      h.pos.y += Math.sin(t * Math.PI) * -1.8;
      h.mesh.root.position.copy(h.pos);
      h.mesh.root.lookAt(h.targetPos);
      h.mesh.animate(time, true);

      if (t >= 1) {
        const hitDist = player.pos.distanceTo(h.targetPos);
        if (hitDist < 2.25 && !player.isUnderCover) {
          const knock = new THREE.Vector3(player.pos.x - h.diveStart.x, 0, player.pos.z - h.diveStart.z).normalize();
          const hurt = player.takeDamage(1, 'Red-Tailed Hawk', knock, (nt, np) => this.spawnSpilledNut(nt, np));
          if (hurt && callbacks.onPlayerHurt) callbacks.onPlayerHurt('Red-Tailed Hawk');
        } else if (hitDist < 5.5) {
          if (callbacks.onEscapedPredator) callbacks.onEscapedPredator('hawk_dodge');
        }
        h.state = 'RECOVER';
        h.timer = 2.0;
        h.mesh.dangerRing.material.opacity = 0;
      }
    } else if (h.state === 'RECOVER') {
      h.timer -= dt;
      h.pos.y += 10 * dt;
      h.pos.x -= 9 * dt;
      h.mesh.root.position.copy(h.pos);
      h.mesh.animate(time, false);
      if (h.timer <= 0) {
        h.state = 'CIRCLE';
        h.timer = Math.max(5.5, 9.5 - dayConfig.hawkAggression * 0.9);
      }
    }
  }

  _updateOwl(dt, time, dayProgress, dayConfig, player, callbacks) {
    const o = this.owl;
    if (!o) return;
    o.hitCooldown = Math.max(0, o.hitCooldown - dt);

    // Owl hunts during twilight/dusk (last 45% of day) on Day 3+
    const shouldHunt = dayConfig.owlActive && dayProgress > 0.55;
    o.mesh.root.visible = shouldHunt;
    if (!shouldHunt) return;

    if (!o.active) {
      o.active = true;
      sound.playOwlHoot();
      if (callbacks.onPredatorAlert) callbacks.onPredatorAlert('owl');
    }

    if (o.state === 'PERCH') {
      o.timer -= dt;
      if (o.timer <= 0) {
        o.startPos.copy(o.pos);
        // Either glide toward player's canopy height or another tree
        if (player.pos.y > getTerrainHeight(player.pos.x, player.pos.z) + 2.5 && Math.random() < 0.65) {
          o.targetPos.copy(player.pos).add(new THREE.Vector3(0, 0.5, 0));
          sound.playOwlHoot();
        } else {
          const tree = this.world.trees[Math.floor(Math.random() * this.world.trees.length)];
          o.targetPos.set(tree.x, tree.topY - 0.5, tree.z);
        }
        o.glideT = 0;
        o.state = 'GLIDE';
      }
    } else if (o.state === 'GLIDE') {
      o.glideT += dt * 0.42;
      const t = Math.min(1, o.glideT);
      o.pos.lerpVectors(o.startPos, o.targetPos, t);
      o.pos.y -= Math.sin(t * Math.PI) * 1.4;
      o.mesh.root.position.copy(o.pos);
      o.mesh.root.lookAt(o.targetPos);
      o.mesh.animate(time);

      if (o.pos.distanceTo(player.pos) < 1.65 && o.hitCooldown <= 0 && player.dashTimer <= 0) {
        o.hitCooldown = 3.0;
        const knock = new THREE.Vector3(player.pos.x - o.startPos.x, 0, player.pos.z - o.startPos.z).normalize();
        const hurt = player.takeDamage(1, 'Great Horned Owl', knock, (nt, np) => this.spawnSpilledNut(nt, np));
        if (hurt && callbacks.onPlayerHurt) callbacks.onPlayerHurt('Great Horned Owl');
      }

      if (t >= 1) {
        o.state = 'PERCH';
        o.timer = 2.6;
      }
    }
  }

  _steerGroundAgent(agent, tx, tz, speed, dt) {
    const dx = tx - agent.pos.x;
    const dz = tz - agent.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    agent.pos.x += (dx / d) * speed * dt;
    agent.pos.z += (dz / d) * speed * dt;
    this.world.resolveGroundObstacles(agent.pos, 0.45);
    agent.pos.y = getTerrainHeight(agent.pos.x, agent.pos.z);
    agent.facing = Math.atan2(dx, dz);
  }
}
