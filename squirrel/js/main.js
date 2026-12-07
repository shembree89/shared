import * as THREE from '../vendor/three.module.js';
import { getDayConfig, UPGRADES, NUT_TYPES } from './constants.js';
import { WoodlandWorld, getTerrainHeight } from './world.js';
import { PlayerSquirrel } from './player.js';
import { Ecosystem, ParticleSystem } from './entities.js';
import { InputController } from './controls.js';
import { UIManager } from './ui.js';
import { sound } from './audio.js';

const STORAGE_KEY = 'scatterhoard_best_v1';
const HOARD_MILESTONES = [14, 34, 62, 98, 145, 200, 270, 350, 450];

class ScatterhoardGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ui = new UIManager();
    this.input = new InputController(this.canvas, this.ui.els);

    this._initRenderer();
    this._initLights();

    this.world = new WoodlandWorld(this.scene);
    this.particles = new ParticleSystem(this.scene);
    this.player = new PlayerSquirrel(this.scene, this.world);
    this.ecosystem = new Ecosystem(this.scene, this.world, this.particles);

    // Camera state
    this.camYaw = 0;
    this.camPitch = 0.44;
    this.camDist = 9.4;
    this.camShake = 0;
    this.camTarget = new THREE.Vector3();

    // Game state: MENU | PLAYING | DRAFT | DUSK | PAUSED | GAMEOVER
    this.mode = 'MENU';
    this.elapsed = 0;
    this.day = 1;
    this.dayConfig = getDayConfig(1);
    this.dayTimer = 0;
    this.bonusDayStashes = 0;
    this.nextMilestoneIdx = 0;

    this.runStats = {
      day: 1,
      totalHoarded: 0,
      stashesBuilt: 1,
      rivalsBested: 0,
      predatorsEvaded: 0,
    };

    this.bestRun = this._loadBestRun();
    this.ui.setTitleBest(this.bestRun);

    // Seed decorative woodland state for live menu backdrop
    this.ecosystem.initRun(this.dayConfig, this.player.stats);
    this.ui.showTitle();

    this._bindButtons();
    this._onResize();
    window.addEventListener('resize', () => this._onResize());

    this.lastFrame = performance.now();
    requestAnimationFrame((now) => this._loop(now));
  }

  _initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#e8b878');
    this.scene.fog = new THREE.FogExp2('#e2b67c', 0.0135);

    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 160);
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
  }

  _initLights() {
    this.ambientLight = new THREE.AmbientLight(0xffe9c8, 0.52);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xfff1d4, 0x7c7b4a, 1.35);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe2b4, 1.85);
    this.sunLight.position.set(22, 32, 16);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 90;
    const d = 26;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
  }

  _bindButtons() {
    this.ui.els.btnStart.addEventListener('click', () => {
      sound.unlock();
      this.startNewRun();
    });

    this.ui.els.btnPlayAgain.addEventListener('click', () => {
      sound.unlock();
      this.startNewRun();
    });

    this.ui.els.btnMute.addEventListener('click', () => {
      sound.unlock();
      sound.setMuted(!sound.muted);
      this.ui.els.btnMute.classList.toggle('is-muted', sound.muted);
      this.ui.els.btnMute.setAttribute('aria-label', sound.muted ? 'Unmute audio' : 'Mute audio');
    });

    this.ui.els.btnTouchToggle.addEventListener('click', () => {
      this.input.toggleTouchControls();
      this.ui.els.btnTouchToggle.classList.toggle('is-active', this.input.touchControlsVisible);
    });
    this.ui.els.btnTouchToggle.classList.toggle('is-active', this.input.touchControlsVisible);

    const openPause = () => {
      if (this.mode === 'PLAYING') {
        this.mode = 'PAUSED';
        this.ui.openPauseModal(this.player.upgradeRanks);
      } else if (this.mode === 'PAUSED') {
        this.mode = 'PLAYING';
        this.ui.hideAllModals();
      }
    };

    this.ui.els.btnPause.addEventListener('click', openPause);
    this.ui.els.btnTraits.addEventListener('click', openPause);
    this.ui.els.btnResume.addEventListener('click', () => {
      if (this.mode === 'PAUSED') {
        this.mode = 'PLAYING';
        this.ui.hideAllModals();
      }
    });
    this.ui.els.btnRestartPause.addEventListener('click', () => {
      this.startNewRun();
    });
  }

  startNewRun() {
    this.day = 1;
    this.dayConfig = getDayConfig(1);
    this.dayTimer = 0;
    this.bonusDayStashes = 0;
    this.nextMilestoneIdx = 0;
    this.camYaw = 0;
    this.camPitch = 0.44;
    this.camShake = 0;

    this.runStats = {
      day: 1,
      totalHoarded: 0,
      stashesBuilt: 1,
      rivalsBested: 0,
      predatorsEvaded: 0,
    };

    this.particles.clear();
    this.player.resetForNewRun();
    this.ecosystem.initRun(this.dayConfig, this.player.stats);

    this.mode = 'PLAYING';
    this.ui.hideAllModals();
    this.ui.showHUD();
    this.ui.toast('Climb oaks for nuts, dig multiple stashes, watch the sky & grass!', 'good');
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    // Slightly wider FOV in portrait mode so mobile viewports feel spacious!
    this.camera.fov = w < h ? 65 : 55;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.elapsed += dt;

    if (this.mode === 'MENU') {
      this._updateMenuBackdrop(dt);
    } else if (this.mode === 'PLAYING') {
      this._updatePlaying(dt);
    }

    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame((t) => this._loop(t));
  }

  _updateMenuBackdrop(dt) {
    this.world.update(dt, this.elapsed, 0);
    this.player.mesh.animate(this.elapsed, 0, 'GROUND', false, 0);

    // Scenic circling autumn woodland camera
    const a = this.elapsed * 0.16;
    const cx = Math.sin(a) * 14.5;
    const cz = Math.cos(a) * 14.5 - 2.5;
    this.camera.position.set(cx, 7.6, cz);
    this.camera.lookAt(0, 2.8, -3.5);
    this._updateAtmosphere(0.28, 0);
  }

  _updatePlaying(dt) {
    const frameInput = this.input.poll(dt);

    if (frameInput.pausePressed) {
      this.mode = 'PAUSED';
      this.ui.openPauseModal(this.player.upgradeRanks);
      return;
    }

    // Apply camera orbit input
    this.camYaw += frameInput.camDeltaYaw;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + frameInput.camDeltaPitch, 0.18, 0.92);

    // Advance day timer
    this.dayTimer += dt;
    const dayProgress = Math.min(1, this.dayTimer / this.dayConfig.duration);
    this._updateAtmosphere(dayProgress, this.dayConfig.frostLevel);

    // Apply natural bonus stashes unlocked on even days
    const effectiveStatsMaxStashes = this.player.stats.maxStashes;
    const desiredMaxStashes =
      3 + (this.player.upgradeRanks.scatter_instinct || 0) * 2 + this.bonusDayStashes;
    if (effectiveStatsMaxStashes !== desiredMaxStashes) {
      this.player.stats.maxStashes = desiredMaxStashes;
    }

    // Context action (Stash / Dig / Raid)
    const contextAction = this.ecosystem.getContextAction(this.player);
    if (frameInput.actionPressed && contextAction && !this.player.digging) {
      this._triggerContextAction(contextAction);
    }

    // Snack nut for quick stamina & warmth
    if (frameInput.snackPressed) {
      this.player.snackNut((msg) => this.ui.toast(msg, 'good'));
    }

    // Update Player
    this.player.update(dt, this.elapsed, frameInput, this.camYaw, this.dayConfig, {
      onCompleteDig: (digJob) => this._completeDigJob(digJob),
      onTussleAttempt: (pos, range, bonusDrop) =>
        this.ecosystem.attemptTussle(pos, range, bonusDrop, {
          onRivalBested: (dropped) => {
            this.runStats.rivalsBested++;
            this.camShake = 0.25;
            this.ui.toast(
              dropped > 0 ? `Bested rival! Knocked ${dropped} nut${dropped > 1 ? 's' : ''} loose!` : 'Chased rival off your turf!',
              'good'
            );
          },
        }),
      onDashBurst: (pos) => {
        this.particles.burst(new THREE.Vector3(pos.x, pos.y + 0.2, pos.z), 0xc97b2c, 6, 3.2);
      },
    });

    // Update World, Particles & Ecosystem
    this.world.update(dt, this.elapsed, this.dayConfig.frostLevel);
    this.particles.update(dt);
    this.ecosystem.update(dt, this.elapsed, dayProgress, this.dayConfig, this.player, {
      onNutCollected: (info) => {
        if (info.value >= 3) {
          this.ui.toast(`Prized ${info.name} (+${info.value} value)!`, 'good');
        }
      },
      onRaidWarning: (stash) => {
        sound.playChatter();
        this.ui.showAlert(`Rival sniffing ${stash.name}! Rush over to tussle!`, 'warn', 3.4);
      },
      onStashRaided: (stash, stolen) => {
        this.ui.showAlert(`A rival raided ${stolen} nut${stolen > 1 ? 's' : ''} from ${stash.name}!`, 'danger', 3.2);
      },
      onDecoyFooled: () => {
        this.ui.toast('Decoy mound fooled a rival raider!', 'good');
      },
      onRivalBump: () => {
        this.camShake = 0.16;
        this.ui.toast('Rival bumped a nut out of your cheeks! Press Dash to tussle!', 'warn');
      },
      onPredatorAlert: (kind) => {
        if (kind === 'hawk') {
          this.ui.showAlert('RED-TAILED HAWK! Duck under tree canopy or hollow log!', 'danger', 3.0);
        } else if (kind === 'fox') {
          this.ui.showAlert('RED FOX SPOTTED YOU! Scramble up a tree trunk!', 'danger', 2.8);
        } else if (kind === 'owl') {
          this.ui.showAlert('Dusk falls — Great Horned Owl glides among the boughs!', 'warn', 3.4);
        }
      },
      onEscapedPredator: (kind) => {
        this.runStats.predatorsEvaded++;
        if (kind === 'hawk_cover') {
          this.ui.toast('Safe under foliage — hawk broke off!', 'good');
        } else if (kind === 'hawk_dodge') {
          this.ui.toast('Close escape from hawk talons!', 'good');
        } else if (kind === 'fox') {
          this.ui.toast('Outclimbed the red fox!', 'good');
        }
      },
      onPlayerHurt: (source) => {
        this.camShake = 0.42;
        this.ui.showAlert(`Grazed by ${source}!`, 'danger', 2.4);
        if (this.player.health <= 0) {
          this._triggerGameOver(`Caught by a ${source} on Day ${this.day} (${this.dayConfig.title}).`);
        }
      },
    });

    if (this.mode !== 'PLAYING') return;

    // Update smooth follow camera
    this._updateCamera(dt);

    // Update HUD & world compass
    const activeTraitsCount = Object.values(this.player.upgradeRanks).reduce((a, b) => a + b, 0);
    this.ui.updateHUD(dt, {
      player: this.player,
      ecosystem: this.ecosystem,
      dayConfig: this.dayConfig,
      dayProgress,
      contextAction,
      activeTraitsCount,
    });
    this.ui.updateCompass(this.camera, this.player, this.ecosystem);

    // Check dusk end-of-day transition
    if (this.dayTimer >= this.dayConfig.duration) {
      this._handleDusk();
    }
  }

  _triggerContextAction(action) {
    if (action.type === 'STASH') {
      const carried = this.player.clearCarriedNuts();
      const addedVal = this.ecosystem.stashNutsInto(action.stash, carried, this.player.stats.stashSafeCapacity);
      this.runStats.totalHoarded += addedVal;
      this.player.stamina = Math.min(this.player.stats.maxStamina, this.player.stamina + 20);
      this.player.warmth = Math.min(100, this.player.warmth + 10);
      sound.playStash();
      this.ui.toast(`Stashed +${addedVal} value in ${action.stash.name}`, 'good');

      // Deceptive Digging upgrade automatically leaves a nearby decoy mound!
      if (this.player.stats.autoDecoyLevel > 0) {
        const existingDecoys = this.ecosystem.stashes.filter((s) => s.isPlayer && s.isDecoy).length;
        if (existingDecoys < 2 + this.player.stats.autoDecoyLevel) {
          const a = Math.random() * Math.PI * 2;
          const dx = action.stash.x + Math.cos(a) * 3.8;
          const dz = action.stash.z + Math.sin(a) * 3.8;
          if (this.world.canDigStashAt(dx, dz)) {
            this.ecosystem.createStash(dx, dz, { isPlayer: true, isDecoy: true });
          }
        }
      }

      this._checkHoardMilestone();
    } else if (action.type === 'DIG_STASH' || action.type === 'DIG_DECOY' || action.type === 'RAID') {
      sound.playDig();
      this.player.digging = {
        type: action.type,
        timer: 0,
        duration: action.type === 'RAID' ? 0.85 : this.player.stats.digDuration,
        target: action.stash || null,
        x: this.player.pos.x,
        z: this.player.pos.z,
      };
    }
  }

  _completeDigJob(job) {
    if (job.type === 'DIG_STASH') {
      const newStash = this.ecosystem.createStash(job.x, job.z, { isPlayer: true, isDecoy: false });
      this.runStats.stashesBuilt = this.ecosystem.getPlayerRealStashes().length;
      sound.playStash();

      if (this.player.getCarryCount() > 0) {
        const carried = this.player.clearCarriedNuts();
        const addedVal = this.ecosystem.stashNutsInto(newStash, carried, this.player.stats.stashSafeCapacity);
        this.runStats.totalHoarded += addedVal;
        this.ui.toast(`Dug ${newStash.name} & buried +${addedVal} value!`, 'good');
        this._checkHoardMilestone();
      } else {
        this.ui.toast(`Dug new ${newStash.name}!`, 'good');
      }
    } else if (job.type === 'DIG_DECOY') {
      this.ecosystem.createStash(job.x, job.z, { isPlayer: true, isDecoy: true });
      this.particles.burst(new THREE.Vector3(job.x, getTerrainHeight(job.x, job.z) + 0.3, job.z), 0x8b6e52, 8, 3.0);
      sound.playDig();
      this.ui.toast('Patted down a decoy mound to fool rival raiders!', 'good');
    } else if (job.type === 'RAID' && job.target) {
      const st = job.target;
      let taken = 0;
      let totalVal = 0;
      while (st.nuts.length > 0 && this.player.canCarryMore()) {
        // Steal highest value nuts first!
        st.nuts.sort((a, b) => NUT_TYPES[b].value - NUT_TYPES[a].value);
        const nut = st.nuts.shift();
        this.player.addNut(nut);
        taken++;
        totalVal += NUT_TYPES[nut].value;
      }
      if (taken > 0) {
        sound.playStash();
        this.particles.burst(new THREE.Vector3(st.x, st.y + 0.35, st.z), 0x9ab856, 10, 4.0);
        this.ui.toast(`Raided rival stash! Stole ${taken} nut${taken > 1 ? 's' : ''} (+${totalVal} value)!`, 'good');
      }
    }
  }

  _checkHoardMilestone() {
    if (this.nextMilestoneIdx >= HOARD_MILESTONES.length) return;
    const threshold = HOARD_MILESTONES[this.nextMilestoneIdx];
    if (this.runStats.totalHoarded >= threshold) {
      this.nextMilestoneIdx++;
      this._openAdaptationDraft(
        'Forager Instinct Sharpened!',
        `You've hoarded ${threshold}+ winter value. Choose a grounded natural adaptation:`,
        () => {
          this.mode = 'PLAYING';
        }
      );
    }
  }

  _handleDusk() {
    const effectiveRation = Math.max(4, this.dayConfig.winterRation - this.player.stats.rationDiscount);
    const tally = this.ecosystem.consumeWinterRation(
      effectiveRation,
      this.player.stats.burrowPreservationRank
    );
    tally.rationPaid = effectiveRation;

    if (!tally.survived) {
      this._triggerGameOver(
        `Froze through Night ${this.day} (${this.dayConfig.title}) — needed ${effectiveRation} stashed value, only had ${tally.totalAvail}.`
      );
      return;
    }

    sound.playDraftChime();
    this.mode = 'DUSK';
    const extraStashUnlocked = this.day % 2 === 0;
    if (extraStashUnlocked) {
      this.bonusDayStashes++;
    }

    this.ui.openDuskModal(this.dayConfig, tally, extraStashUnlocked, () => {
      this._openAdaptationDraft(
        `Dawn of Day ${this.day + 1}`,
        'Winter creeps closer. Adapt one natural squirrel trait for the days ahead:',
        () => {
          this._startNextDay();
        }
      );
    });
  }

  _startNextDay() {
    this.day++;
    this.runStats.day = this.day;
    this.dayConfig = getDayConfig(this.day);
    this.dayTimer = 0;

    // Gentle dawn recovery
    this.player.warmth = 100;
    this.player.stamina = this.player.stats.maxStamina;
    this.player.health = Math.min(this.player.stats.maxHealth, this.player.health + 1);

    // Replenish forest nuts & escalate wildlife
    this.ecosystem.populateNuts(this.dayConfig, this.player.stats, 54);
    this.ecosystem.syncWildlifeForDay(this.dayConfig);

    this.mode = 'PLAYING';
    this.ui.toast(`Day ${this.day}: ${this.dayConfig.title} — Ration tonight: ${Math.max(4, this.dayConfig.winterRation - this.player.stats.rationDiscount)}`, 'good');
  }

  _openAdaptationDraft(title, subtitle, onDone) {
    const eligible = UPGRADES.filter((u) => (this.player.upgradeRanks[u.id] || 0) < u.maxRank);
    if (eligible.length === 0) {
      onDone();
      return;
    }

    // Shuffle and pick 3 distinct upgrades
    const pool = [...eligible].sort(() => Math.random() - 0.5);
    const choices = pool.slice(0, Math.min(3, pool.length));

    this.mode = 'DRAFT';
    sound.playDraftChime();
    this.ui.openDraftModal(title, subtitle, choices, this.player.upgradeRanks, (picked) => {
      this.player.applyUpgrade(picked.id);
      this.ui.toast(`Adapted: ${picked.name}!`, 'good');
      onDone();
    });
  }

  _triggerGameOver(cause) {
    this.mode = 'GAMEOVER';
    const isNewBest =
      this.runStats.day > (this.bestRun.days || 0) ||
      (this.runStats.day === (this.bestRun.days || 0) &&
        this.runStats.totalHoarded > (this.bestRun.totalHoarded || 0));

    if (isNewBest) {
      this.bestRun = {
        days: this.runStats.day,
        totalHoarded: this.runStats.totalHoarded,
      };
      this._saveBestRun(this.bestRun);
      this.ui.setTitleBest(this.bestRun);
    }

    this.ui.openGameOver(cause, this.runStats, this.player.upgradeRanks, this.bestRun, isNewBest);
  }

  _updateCamera(dt) {
    const p = this.player;
    const heightAboveGround = p.pos.y - getTerrainHeight(p.pos.x, p.pos.z);
    const desiredDist = p.mode === 'CLIMB' || heightAboveGround > 3.5 ? 11.4 : 9.0;
    this.camDist = THREE.MathUtils.lerp(this.camDist, desiredDist, Math.min(1, 3.8 * dt));

    const lookTarget = new THREE.Vector3(p.pos.x, p.pos.y + 1.05, p.pos.z);
    this.camTarget.lerp(lookTarget, Math.min(1, 10 * dt));

    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist;

    let camX = this.camTarget.x + Math.sin(this.camYaw) * horiz;
    let camZ = this.camTarget.z + Math.cos(this.camYaw) * horiz;
    let camY = this.camTarget.y + vert;

    // Prevent camera from dipping underground
    const camGround = getTerrainHeight(camX, camZ) + 1.1;
    if (camY < camGround) camY = camGround;

    // Micro-shake feedback
    if (this.camShake > 0) {
      this.camShake = Math.max(0, this.camShake - dt * 1.4);
      camX += (Math.random() - 0.5) * this.camShake * 0.6;
      camY += (Math.random() - 0.5) * this.camShake * 0.6;
    }

    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(this.camTarget);

    // Keep directional sun shadow frustum centered on player for crisp shadows everywhere
    this.sunLight.position.set(p.pos.x + 20, p.pos.y + 30, p.pos.z + 15);
    this.sunLight.target.position.copy(p.pos);
    this.sunLight.target.updateMatrixWorld();
  }

  _updateAtmosphere(dayProgress, frostLevel) {
    // Shift golden morning -> crisp midday -> amber sunset -> indigo twilight
    const cMorning = new THREE.Color('#e8be84');
    const cAfternoon = new THREE.Color('#d9b98c');
    const cSunset = new THREE.Color('#c9764a');
    const cDusk = new THREE.Color('#4a4a6a');
    const cFrost = new THREE.Color('#a6b9c9');

    const sky = new THREE.Color();
    if (dayProgress < 0.45) {
      sky.copy(cMorning).lerp(cAfternoon, dayProgress / 0.45);
    } else if (dayProgress < 0.8) {
      sky.copy(cAfternoon).lerp(cSunset, (dayProgress - 0.45) / 0.35);
    } else {
      sky.copy(cSunset).lerp(cDusk, (dayProgress - 0.8) / 0.2);
    }
    if (frostLevel > 0) {
      sky.lerp(cFrost, frostLevel * 0.35);
    }

    this.scene.background.copy(sky);
    this.scene.fog.color.copy(sky);

    const sunWarmth = new THREE.Color('#ffebc2').lerp(new THREE.Color('#ff9d56'), Math.max(0, (dayProgress - 0.5) * 2));
    this.sunLight.color.copy(sunWarmth);
    this.sunLight.intensity = THREE.MathUtils.lerp(1.9, 1.05, Math.max(0, (dayProgress - 0.68) / 0.32));
    this.hemiLight.intensity = THREE.MathUtils.lerp(1.4, 0.88, Math.max(0, (dayProgress - 0.68) / 0.32));
    if (this.ambientLight) {
      this.ambientLight.intensity = THREE.MathUtils.lerp(0.55, 0.35, Math.max(0, (dayProgress - 0.68) / 0.32));
    }
  }

  _loadBestRun() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { days: 0, totalHoarded: 0 };
    } catch {
      return { days: 0, totalHoarded: 0 };
    }
  }

  _saveBestRun(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }
}

new ScatterhoardGame();
