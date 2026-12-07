import * as THREE from '../vendor/three.module.js';
import { NUT_TYPES, computePlayerStats } from './constants.js';
import { getTerrainHeight } from './world.js';
import { createSquirrelMesh } from './models.js';
import { sound } from './audio.js';

export class PlayerSquirrel {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.mesh = createSquirrelMesh({
      furColor: 0xc05524,
      bellyColor: 0xf4e3c8,
      tailColor: 0xd0652d,
      tailTipColor: 0xf0d2a8,
      scale: 1.05,
    });
    this.scene.add(this.mesh.root);

    this.pos = new THREE.Vector3(0, 0, 2.5);
    this.vel = new THREE.Vector3();
    this.facing = Math.PI; // facing toward home oak initially
    this.mode = 'GROUND'; // GROUND | AIR | CLIMB | BRANCH

    this.climbTree = null;
    this.climbAngle = 0;
    this.detachCooldown = 0;
    this.currentBranch = null;

    this.upgradeRanks = {};
    this.stats = computePlayerStats(this.upgradeRanks);

    this.health = this.stats.maxHealth;
    this.stamina = this.stats.maxStamina;
    this.warmth = 100;
    this.carriedNuts = [];

    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.invulnTimer = 0;
    this.chatterTimer = 0;
    this.hurtFlashTimer = 0;
    this.barkStepAccum = 0;

    // Action progress for digging/raiding
    this.digging = null; // { type, timer, duration, target }

    this.isUnderCover = false;
    this.coverSource = null;
    this.isGliding = false;
    this.lastAirborneCloseEscape = 0;

    this.resetForNewRun();
  }

  resetForNewRun() {
    this.upgradeRanks = {};
    this.stats = computePlayerStats(this.upgradeRanks);
    this.pos.set(0, getTerrainHeight(0, 2.5), 2.5);
    this.vel.set(0, 0, 0);
    this.facing = Math.PI;
    this.mode = 'GROUND';
    this.climbTree = null;
    this.currentBranch = null;
    this.detachCooldown = 0;
    this.health = this.stats.maxHealth;
    this.stamina = this.stats.maxStamina;
    this.warmth = 100;
    this.carriedNuts = [];
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.invulnTimer = 0;
    this.chatterTimer = 0;
    this.digging = null;
    this.isGliding = false;
    this.mesh.setCheekFill(0);
    this._syncTransform(0);
  }

  applyUpgrade(upgradeId) {
    const prevMaxHp = this.stats.maxHealth;
    this.upgradeRanks[upgradeId] = (this.upgradeRanks[upgradeId] || 0) + 1;
    this.stats = computePlayerStats(this.upgradeRanks);
    if (this.stats.maxHealth > prevMaxHp) {
      this.health = Math.min(this.stats.maxHealth, this.health + 1);
    }
    this.stamina = Math.min(this.stats.maxStamina, this.stamina + 30);
    this.mesh.setCheekFill(this.carriedNuts.length / this.stats.maxCarry);
  }

  getCarryCount() {
    return this.carriedNuts.length;
  }

  getCarryValue() {
    return this.carriedNuts.reduce((sum, type) => sum + NUT_TYPES[type].value, 0);
  }

  canCarryMore() {
    return this.carriedNuts.length < this.stats.maxCarry;
  }

  addNut(type) {
    if (!this.canCarryMore()) return false;
    this.carriedNuts.push(type);
    this.mesh.setCheekFill(this.carriedNuts.length / this.stats.maxCarry);
    return true;
  }

  popNut() {
    if (this.carriedNuts.length === 0) return null;
    const nut = this.carriedNuts.pop();
    this.mesh.setCheekFill(this.carriedNuts.length / this.stats.maxCarry);
    return nut;
  }

  clearCarriedNuts() {
    const copy = [...this.carriedNuts];
    this.carriedNuts = [];
    this.mesh.setCheekFill(0);
    return copy;
  }

  snackNut(onFeedback) {
    if (this.carriedNuts.length === 0) return false;
    // Eat lowest value nut first to preserve walnuts!
    let eatIdx = 0;
    for (let i = 1; i < this.carriedNuts.length; i++) {
      if (NUT_TYPES[this.carriedNuts[i]].value < NUT_TYPES[this.carriedNuts[eatIdx]].value) {
        eatIdx = i;
      }
    }
    const [type] = this.carriedNuts.splice(eatIdx, 1);
    const info = NUT_TYPES[type];
    this.mesh.setCheekFill(this.carriedNuts.length / this.stats.maxCarry);

    const stamGain = info.staminaRestore * this.stats.snackBonus;
    const warmGain = info.warmthRestore * this.stats.snackBonus;
    this.stamina = Math.min(this.stats.maxStamina, this.stamina + stamGain);
    this.warmth = Math.min(100, this.warmth + warmGain);
    sound.playSnack();
    if (onFeedback) onFeedback(`Snacked ${info.name} (+Energy & Warmth)`);
    return true;
  }

  takeDamage(amount, sourceLabel, knockDir, onDropNut) {
    if (this.invulnTimer > 0) return false;
    this.health = Math.max(0, this.health - amount);
    this.invulnTimer = 1.65;
    this.hurtFlashTimer = 0.45;
    this.digging = null;
    sound.playHurt();

    // Knock squirrel away & spill 1 carried nut if holding any
    if (knockDir) {
      this.vel.x = knockDir.x * 9.5;
      this.vel.z = knockDir.z * 9.5;
      this.vel.y = 5.4;
      this.mode = 'AIR';
      this.climbTree = null;
      this.currentBranch = null;
      this.detachCooldown = 0.35;
    }

    if (this.carriedNuts.length > 0 && onDropNut) {
      const dropped = this.popNut();
      onDropNut(dropped, this.pos.clone());
    }
    return true;
  }

  getWeightSpeedFactor() {
    const fillRatio = this.carriedNuts.length / Math.max(1, this.stats.maxCarry);
    const maxSlowdown = 0.22 * this.stats.weightPenaltyScale;
    return 1 - fillRatio * maxSlowdown;
  }

  update(dt, time, input, cameraYaw, dayConfig, callbacks) {
    this.detachCooldown = Math.max(0, this.detachCooldown - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.dashTimer = Math.max(0, this.dashTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.chatterTimer = Math.max(0, this.chatterTimer - dt);
    this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);

    // Warmth drain scales with autumn chill
    const chillDrain = dayConfig.coldRate * this.stats.coldScale * (this.isUnderCover ? 0.65 : 1.0);
    this.warmth = Math.max(0, this.warmth - chillDrain * dt);

    // Stamina regen (slower when chilled or climbing hard)
    const regenRate = this.warmth < 25 ? 8 : 17;
    if (this.dashTimer <= 0 && this.mode !== 'CLIMB') {
      this.stamina = Math.min(this.stats.maxStamina, this.stamina + regenRate * dt);
    }

    // Handle active digging animation (canceled if moving hard or jumping)
    const moveMag = Math.hypot(input.moveX, input.moveY);
    if (this.digging) {
      if (moveMag > 0.55 || input.jumpPressed || input.dashPressed) {
        this.digging = null;
      } else {
        this.digging.timer += dt;
        if (this.digging.timer >= this.digging.duration) {
          const done = this.digging;
          this.digging = null;
          callbacks.onCompleteDig(done);
        }
        this._updateCover();
        this._syncTransform(time);
        return;
      }
    }

    // Compute camera-relative world movement vector
    // Camera looks from (sin(yaw), cos(yaw)) toward player, so forward is (-sin(yaw), -cos(yaw))
    const fwdX = -Math.sin(cameraYaw);
    const fwdZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);

    const wishX = rightX * input.moveX + fwdX * input.moveY;
    const wishZ = rightZ * input.moveX + fwdZ * input.moveY;
    const wishLen = Math.min(1, Math.hypot(wishX, wishZ));
    const dirX = wishLen > 0.01 ? wishX / wishLen : 0;
    const dirZ = wishLen > 0.01 ? wishZ / wishLen : 0;

    // Handle Dash / Tussle input
    if (input.dashPressed && this.dashCooldown <= 0 && this.stamina >= 16) {
      this.dashCooldown = this.stats.dashCooldown;
      this.dashTimer = 0.24;
      this.chatterTimer = 0.45;
      this.stamina = Math.max(0, this.stamina - 16);

      // Check for rival squirrel tussle first!
      const hitRival = callbacks.onTussleAttempt(this.pos, this.stats.tussleRange, this.stats.tussleBonusDrop);
      if (hitRival) {
        sound.playChatter();
        // Lunge slightly toward rival
        const rx = hitRival.pos.x - this.pos.x;
        const rz = hitRival.pos.z - this.pos.z;
        const rl = Math.hypot(rx, rz) || 1;
        this.facing = Math.atan2(rx, rz);
        if (this.mode !== 'CLIMB') {
          this.vel.x = (rx / rl) * 8.5;
          this.vel.z = (rz / rl) * 8.5;
        }
      } else {
        sound.playDash();
        const dashDirX = wishLen > 0.1 ? dirX : Math.sin(this.facing);
        const dashDirZ = wishLen > 0.1 ? dirZ : Math.cos(this.facing);
        if (this.mode === 'CLIMB') {
          // Quick upward burst on bark!
          this.pos.y = Math.min(this.climbTree.topY, this.pos.y + 1.85);
        } else {
          this.vel.x = dashDirX * this.stats.dashPower;
          this.vel.z = dashDirZ * this.stats.dashPower;
          this.facing = Math.atan2(dashDirX, dashDirZ);
        }
        callbacks.onDashBurst(this.pos);
      }
    }

    const prevY = this.pos.y;
    const chillSpeedFactor = this.warmth < 20 ? 0.84 : 1.0;
    const effectiveRunSpeed = this.stats.runSpeed * this.getWeightSpeedFactor() * chillSpeedFactor;

    this.isGliding = false;

    if (this.mode === 'CLIMB') {
      this._updateClimbMode(dt, input, effectiveRunSpeed);
    } else if (this.mode === 'BRANCH') {
      this._updateBranchMode(dt, input, dirX, dirZ, wishLen, effectiveRunSpeed, prevY);
    } else if (this.mode === 'GROUND') {
      this._updateGroundMode(dt, input, dirX, dirZ, wishLen, effectiveRunSpeed);
    } else {
      this._updateAirMode(dt, input, dirX, dirZ, wishLen, effectiveRunSpeed, prevY);
    }

    this._updateCover();
    this._syncTransform(time);
  }

  _updateGroundMode(dt, input, dirX, dirZ, wishLen, runSpeed) {
    const accel = this.dashTimer > 0 ? 4 : 18;
    const targetVx = dirX * wishLen * runSpeed;
    const targetVz = dirZ * wishLen * runSpeed;
    if (this.dashTimer <= 0) {
      this.vel.x = THREE.MathUtils.lerp(this.vel.x, targetVx, Math.min(1, accel * dt));
      this.vel.z = THREE.MathUtils.lerp(this.vel.z, targetVz, Math.min(1, accel * dt));
    } else {
      this.vel.x *= Math.pow(0.25, dt);
      this.vel.z *= Math.pow(0.25, dt);
    }

    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    this.world.resolveGroundObstacles(this.pos, 0.36);

    const groundY = getTerrainHeight(this.pos.x, this.pos.z);
    this.pos.y = groundY;
    this.vel.y = 0;

    if (wishLen > 0.08) {
      const targetAngle = Math.atan2(dirX, dirZ);
      this.facing = lerpAngle(this.facing, targetAngle, Math.min(1, 14 * dt));
    }

    // Auto-latch onto tree trunk if running directly into it!
    if (this.detachCooldown <= 0 && wishLen > 0.2) {
      const tree = this.world.findNearbyTrunk(this.pos, 0.52);
      if (tree) {
        const toTreeX = tree.x - this.pos.x;
        const toTreeZ = tree.z - this.pos.z;
        const dot = (toTreeX * dirX + toTreeZ * dirZ) / (Math.hypot(toTreeX, toTreeZ) || 1);
        if (dot > 0.35) {
          this._attachToTree(tree);
          return;
        }
      }
    }

    // Jump
    if (input.jumpPressed) {
      this.vel.y = this.stats.jumpForce;
      this.vel.x += dirX * wishLen * 2.2 * this.stats.leapBoost;
      this.vel.z += dirZ * wishLen * 2.2 * this.stats.leapBoost;
      this.mode = 'AIR';
      sound.playJump(false);
    }
  }

  _updateClimbMode(dt, input, runSpeed) {
    const tree = this.climbTree;
    if (!tree) {
      this.mode = 'AIR';
      return;
    }

    // Up on joystick/W climbs up, Down climbs down, Left/Right spirals around bark
    const climbInput = input.moveY;
    const spiralInput = input.moveX;
    const climbSpd = this.stats.climbSpeed * this.getWeightSpeedFactor();

    if (Math.abs(climbInput) > 0.08) {
      this.pos.y += climbInput * climbSpd * dt;
      this.barkStepAccum += Math.abs(climbInput) * climbSpd * dt;
      if (this.barkStepAccum > 1.35) {
        this.barkStepAccum = 0;
        sound.playBarkStep();
      }
    }
    if (Math.abs(spiralInput) > 0.08) {
      this.climbAngle -= spiralInput * this.stats.spiralSpeed * dt;
    }

    const r = tree.trunkRadius * (1 - ((this.pos.y - tree.groundY) / tree.trunkHeight) * 0.26) + 0.28;
    this.pos.x = tree.x + Math.cos(this.climbAngle) * r;
    this.pos.z = tree.z + Math.sin(this.climbAngle) * r;
    this.facing = Math.atan2(tree.x - this.pos.x, tree.z - this.pos.z);

    // Detach cleanly at roots if climbing down
    if (this.pos.y <= tree.groundY + 0.2 && climbInput < -0.1) {
      this.pos.y = getTerrainHeight(this.pos.x, this.pos.z);
      this.mode = 'GROUND';
      this.climbTree = null;
      this.detachCooldown = 0.35;
      return;
    }

    // Smoothly step onto an upper branch when reaching trunk top!
    if (this.pos.y >= tree.topY - 0.15) {
      this.pos.y = tree.topY - 0.15;
      if (climbInput > 0.2 && tree.branches.length > 0) {
        // Pick branch closest to current climb angle
        let bestBr = tree.branches[0];
        let bestDot = -2;
        const outX = Math.cos(this.climbAngle);
        const outZ = Math.sin(this.climbAngle);
        for (const br of tree.branches) {
          const d = br.dirX * outX + br.dirZ * outZ;
          if (d > bestDot) {
            bestDot = d;
            bestBr = br;
          }
        }
        const t = 0.25;
        this.pos.lerpVectors(bestBr.start, bestBr.end, t);
        this.pos.y += bestBr.radius + 0.08;
        this.mode = 'BRANCH';
        this.currentBranch = { branch: bestBr, tree, surfaceY: this.pos.y };
        this.climbTree = null;
        this.detachCooldown = 0.35;
        this.facing = Math.atan2(bestBr.dirX, bestBr.dirZ);
        return;
      }
    }

    // Leap off trunk — smartly hops onto nearby branch if facing one, or launches outward!
    if (input.jumpPressed) {
      const outX = Math.cos(this.climbAngle);
      const outZ = Math.sin(this.climbAngle);
      let launchX = outX;
      let launchZ = outZ;

      // Look for branch on this tree near our height & side
      let targetBranch = null;
      for (const br of tree.branches) {
        const dy = Math.abs(br.start.y - this.pos.y);
        const dot = br.dirX * outX + br.dirZ * outZ;
        if (dy < 2.2 && dot > 0.25) {
          targetBranch = br;
          break;
        }
      }

      if (targetBranch) {
        launchX = targetBranch.dirX;
        launchZ = targetBranch.dirZ;
        this.vel.set(launchX * 6.8, this.stats.jumpForce * 0.72, launchZ * 6.8);
      } else {
        this.vel.set(
          launchX * (runSpeed * 0.92 * this.stats.leapBoost),
          this.stats.jumpForce * 0.9,
          launchZ * (runSpeed * 0.92 * this.stats.leapBoost)
        );
      }

      this.facing = Math.atan2(launchX, launchZ);
      this.mode = 'AIR';
      this.climbTree = null;
      this.detachCooldown = 0.35;
      sound.playJump(false);
    }
  }

  _updateBranchMode(dt, input, dirX, dirZ, wishLen, runSpeed, prevY) {
    const branchSpeed = runSpeed * 0.92;
    if (this.dashTimer <= 0) {
      this.vel.x = THREE.MathUtils.lerp(this.vel.x, dirX * wishLen * branchSpeed, Math.min(1, 16 * dt));
      this.vel.z = THREE.MathUtils.lerp(this.vel.z, dirZ * wishLen * branchSpeed, Math.min(1, 16 * dt));
    }

    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;

    if (wishLen > 0.08) {
      this.facing = lerpAngle(this.facing, Math.atan2(dirX, dirZ), Math.min(1, 14 * dt));
    }

    // Check if player walked back into the trunk -> seamlessly latch to CLIMB!
    if (this.detachCooldown <= 0 && wishLen > 0.2) {
      const tree = this.world.findNearbyTrunk(this.pos, 0.45);
      if (tree) {
        const toX = tree.x - this.pos.x;
        const toZ = tree.z - this.pos.z;
        const dot = (toX * dirX + toZ * dirZ) / (Math.hypot(toX, toZ) || 1);
        if (dot > 0.45) {
          this._attachToTree(tree);
          return;
        }
      }
    }

    // Keep supported on branch
    const support = this.world.findSupportingBranch(this.pos, prevY, 0.72);
    if (support) {
      this.pos.y = THREE.MathUtils.lerp(this.pos.y, support.surfaceY, Math.min(1, 22 * dt));
      this.vel.y = 0;
      this.currentBranch = support;
    } else {
      // Walked off branch tip -> gentle air drop
      this.mode = 'AIR';
      this.currentBranch = null;
    }

    // Leap from branch (with helpful canopy-to-canopy targeting!)
    if (input.jumpPressed) {
      let leapDirX = wishLen > 0.15 ? dirX : Math.sin(this.facing);
      let leapDirZ = wishLen > 0.15 ? dirZ : Math.cos(this.facing);
      let leapSpeed = Math.max(runSpeed * 0.95, 7.8) * this.stats.leapBoost;

      // Subtle magnetic assist toward another tree's branch in front of the squirrel!
      const assist = this._findLeapAssistBranch(leapDirX, leapDirZ);
      if (assist) {
        const toX = assist.x - this.pos.x;
        const toZ = assist.z - this.pos.z;
        const horiz = Math.hypot(toX, toZ) || 1;
        leapDirX = toX / horiz;
        leapDirZ = toZ / horiz;
        leapSpeed = THREE.MathUtils.clamp(horiz * 1.15, 7.5, 13.5 * this.stats.leapBoost);
      }

      this.vel.x = leapDirX * leapSpeed;
      this.vel.z = leapDirZ * leapSpeed;
      this.vel.y = this.stats.jumpForce * 0.96;
      this.facing = Math.atan2(leapDirX, leapDirZ);
      this.mode = 'AIR';
      this.currentBranch = null;
      this.detachCooldown = 0.22;
      sound.playJump(this.stats.glideGravityScale < 1);
    }
  }

  _updateAirMode(dt, input, dirX, dirZ, wishLen, runSpeed, prevY) {
    // Midair steering
    const airControl = this.stats.glideGravityScale < 1 ? 8.5 : 5.5;
    if (wishLen > 0.08 && this.dashTimer <= 0) {
      this.vel.x = THREE.MathUtils.lerp(this.vel.x, dirX * wishLen * runSpeed * 1.05, Math.min(1, airControl * dt));
      this.vel.z = THREE.MathUtils.lerp(this.vel.z, dirZ * wishLen * runSpeed * 1.05, Math.min(1, airControl * dt));
      this.facing = lerpAngle(this.facing, Math.atan2(dirX, dirZ), Math.min(1, 10 * dt));
    }

    // Bushy Tail glide when holding Jump while falling
    let grav = 24.5;
    if (input.jumpHeld && this.vel.y < -0.5 && this.stats.glideGravityScale < 1) {
      grav *= this.stats.glideGravityScale;
      this.vel.y = Math.max(this.vel.y, -4.4);
      this.isGliding = true;
    }

    this.vel.y -= grav * dt;
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.pos.z += this.vel.z * dt;
    this.world.resolveGroundObstacles(this.pos, 0.36);

    // Midair grab onto tree trunk!
    if (this.detachCooldown <= 0) {
      const tree = this.world.findNearbyTrunk(this.pos, 0.65);
      if (tree && this.pos.y > tree.groundY + 0.5) {
        this._attachToTree(tree);
        return;
      }
    }

    // Landing on a walkable branch when descending
    if (this.vel.y <= 0.5) {
      const support = this.world.findSupportingBranch(this.pos, prevY, 0.78);
      if (support) {
        this.pos.y = support.surfaceY;
        this.vel.y = 0;
        this.mode = 'BRANCH';
        this.currentBranch = support;
        sound.playBarkStep();
        return;
      }
    }

    // Landing on forest floor (real squirrels survive falls safely!)
    const groundY = getTerrainHeight(this.pos.x, this.pos.z);
    if (this.pos.y <= groundY) {
      this.pos.y = groundY;
      this.vel.y = 0;
      this.mode = 'GROUND';
    }
  }

  _findLeapAssistBranch(dirX, dirZ) {
    let bestPoint = null;
    let bestScore = Infinity;
    const maxDist = 11.5 * this.stats.leapBoost;

    for (const tree of this.world.trees) {
      if (this.currentBranch && tree === this.currentBranch.tree) continue;
      if (Math.hypot(tree.x - this.pos.x, tree.z - this.pos.z) > maxDist + 6) continue;
      for (const br of tree.branches) {
        const mid = new THREE.Vector3().lerpVectors(br.start, br.end, 0.65);
        const dx = mid.x - this.pos.x;
        const dz = mid.z - this.pos.z;
        const dy = mid.y - this.pos.y;
        const dist = Math.hypot(dx, dz);
        if (dist < 2.2 || dist > maxDist || dy > 3.6 || dy < -5.5) continue;
        const dot = (dx * dirX + dz * dirZ) / dist;
        if (dot > 0.68) {
          const score = dist * (1.25 - dot);
          if (score < bestScore) {
            bestScore = score;
            bestPoint = mid;
          }
        }
      }
    }
    return bestPoint;
  }

  _attachToTree(tree) {
    this.climbTree = tree;
    this.climbAngle = Math.atan2(this.pos.z - tree.z, this.pos.x - tree.x);
    this.mode = 'CLIMB';
    this.currentBranch = null;
    this.vel.set(0, 0, 0);
    this.pos.y = Math.max(tree.groundY + 0.35, this.pos.y);
    sound.playBarkStep();
  }

  _updateCover() {
    const cov = this.world.getCanopyCover(this.pos);
    this.isUnderCover = cov.covered;
    this.coverSource = cov.source;
  }

  _syncTransform(time) {
    this.mesh.root.position.copy(this.pos);

    if (this.mode === 'CLIMB') {
      // Face trunk & pitch vertical along the bark!
      this.mesh.root.rotation.set(0, this.facing, 0);
      this.mesh.rig.rotation.set(-Math.PI * 0.48, 0, 0);
      this.mesh.rig.position.set(0, 0.15, -0.18);
    } else {
      this.mesh.root.rotation.set(0, this.facing, 0);
      const pitch = this.mode === 'AIR' ? THREE.MathUtils.clamp(-this.vel.y * 0.045, -0.45, 0.45) : 0;
      this.mesh.rig.rotation.set(pitch, 0, 0);
      this.mesh.rig.position.set(0, 0, 0);
    }

    // Hurt blink feedback during invulnerability
    if (this.invulnTimer > 0) {
      this.mesh.root.visible = Math.floor(time * 18) % 2 === 0;
    } else {
      this.mesh.root.visible = true;
    }

    const speed = this.mode === 'CLIMB'
      ? 5.5
      : Math.hypot(this.vel.x, this.vel.z);

    this.mesh.animate(time, this.digging ? 7.0 : speed, this.mode, this.isGliding, this.chatterTimer);
  }
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}
