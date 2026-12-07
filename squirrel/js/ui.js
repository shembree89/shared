import * as THREE from '../vendor/three.module.js';
import { NUT_TYPES, UPGRADES } from './constants.js';

const ICON_SVG = {
  acorn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 10c0-3 3.5-5 7-5s7 2 7 5H5z"/><path d="M7 10v3a5 5 0 0 0 10 0v-3"/><path d="M12 5V2"/></svg>',
  claw: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19c2-7 5-12 9-14"/><path d="M10 20c2-6 4-10 8-12"/><path d="M15 20c1.5-4 3-7 5-9"/></svg>',
  tail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 19c0-5 2-9 6-12 4-3 7 0 6 4-1 3-4 4-6 3"/></svg>',
  scent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 14c3-2 5 2 8 0s5 2 8 0"/><path d="M6 9c3-2 5 2 8 0s3 1 5 0"/><path d="M5 19c3-2 5 2 8 0s4 1 6 0"/></svg>',
  stash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="17" rx="8" ry="3.5"/><path d="M7 16c0-4 2.2-7 5-7s5 3 5 7"/><path d="M12 9V5"/></svg>',
  decoy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="17" rx="7" ry="3"/><path d="M8 9l8 6M16 9l-8 6"/></svg>',
  chatter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l2.2 5.5L20 9l-4.5 4 1.3 6L12 16l-4.8 3 1.3-6L4 9l5.8-.5z"/></svg>',
  coat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7l7-4z"/></svg>',
  sprint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 15h8l4-6 4 2"/><path d="M10 15l-3 5M14 13l4 6"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19C5 10 11 5 19 5c0 8-5 14-14 14z"/><path d="M5 19l9-9"/></svg>',
  walnut: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/><path d="M12 5v14M8.5 8.5c2 1 5 1 7 0M8.5 15.5c2-1 5-1 7 0"/></svg>',
  burrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 17c2-6 5-10 9-10s7 4 9 10"/><path d="M8 17c1-3 2.5-5 4-5s3 2 4 5"/></svg>',
};

export class UIManager {
  constructor() {
    this.els = {
      titleOverlay: document.getElementById('title-overlay'),
      hud: document.getElementById('hud'),
      dayLabel: document.getElementById('day-label'),
      seasonTitle: document.getElementById('season-title'),
      sunProgress: document.getElementById('sun-progress'),
      heartsWrap: document.getElementById('hearts-wrap'),
      hoardValue: document.getElementById('hoard-value'),
      quotaValue: document.getElementById('quota-value'),
      stashCount: document.getElementById('stash-count'),
      warmthFill: document.getElementById('warmth-fill'),
      staminaFill: document.getElementById('stamina-fill'),
      pouchSlots: document.getElementById('pouch-slots'),
      pouchCaption: document.getElementById('pouch-caption'),
      coverBadge: document.getElementById('cover-badge'),
      alertBanner: document.getElementById('alert-banner'),
      contextHint: document.getElementById('context-hint'),
      digBarWrap: document.getElementById('dig-bar-wrap'),
      digBarFill: document.getElementById('dig-bar-fill'),
      digBarLabel: document.getElementById('dig-bar-label'),
      toastStack: document.getElementById('toast-stack'),
      compassLayer: document.getElementById('compass-layer'),
      touchLayer: document.getElementById('touch-layer'),
      joyBase: document.getElementById('joy-base'),
      joyKnob: document.getElementById('joy-knob'),
      btnJump: document.getElementById('btn-jump'),
      btnAction: document.getElementById('btn-action'),
      btnActionText: document.getElementById('btn-action-text'),
      btnDash: document.getElementById('btn-dash'),
      btnDashCd: document.getElementById('btn-dash-cd'),
      btnSnack: document.getElementById('btn-snack'),
      btnMute: document.getElementById('btn-mute'),
      btnTouchToggle: document.getElementById('btn-touch-toggle'),
      btnPause: document.getElementById('btn-pause'),
      btnTraits: document.getElementById('btn-traits'),
      traitsCount: document.getElementById('traits-count'),
      draftModal: document.getElementById('draft-modal'),
      draftTitle: document.getElementById('draft-title'),
      draftSubtitle: document.getElementById('draft-subtitle'),
      draftCards: document.getElementById('draft-cards'),
      duskModal: document.getElementById('dusk-modal'),
      duskTitle: document.getElementById('dusk-title'),
      duskSummary: document.getElementById('dusk-summary'),
      btnNextDawn: document.getElementById('btn-next-dawn'),
      pauseModal: document.getElementById('pause-modal'),
      pauseTraitsList: document.getElementById('pause-traits-list'),
      btnResume: document.getElementById('btn-resume'),
      btnRestartPause: document.getElementById('btn-restart-pause'),
      gameoverModal: document.getElementById('gameover-modal'),
      gameoverCause: document.getElementById('gameover-cause'),
      gameoverStats: document.getElementById('gameover-stats'),
      gameoverTraits: document.getElementById('gameover-traits'),
      bestRunBanner: document.getElementById('best-run-banner'),
      btnPlayAgain: document.getElementById('btn-play-again'),
      btnStart: document.getElementById('btn-start'),
      titleBest: document.getElementById('title-best'),
      hurtVignette: document.getElementById('hurt-vignette'),
    };

    this.alertTimer = 0;
    this.compassPool = [];
    this._projVec = new THREE.Vector3();
  }

  setTitleBest(best) {
    if (!best || !best.days) {
      this.els.titleBest.textContent = '';
      return;
    }
    this.els.titleBest.textContent = `Personal Best: Day ${best.days} · ${best.totalHoarded} winter value hoarded`;
  }

  showTitle() {
    this.els.titleOverlay.classList.remove('is-hidden');
    this.els.hud.classList.add('is-hidden');
    this.hideAllModals();
  }

  showHUD() {
    this.els.titleOverlay.classList.add('is-hidden');
    this.els.hud.classList.remove('is-hidden');
  }

  hideAllModals() {
    this.els.draftModal.classList.add('is-hidden');
    this.els.duskModal.classList.add('is-hidden');
    this.els.pauseModal.classList.add('is-hidden');
    this.els.gameoverModal.classList.add('is-hidden');
  }

  toast(message, tone = 'neutral') {
    const el = document.createElement('div');
    el.className = `toast toast--${tone}`;
    el.textContent = message;
    this.els.toastStack.appendChild(el);
    setTimeout(() => {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  showAlert(message, tone = 'danger', duration = 2.6) {
    this.els.alertBanner.textContent = message;
    this.els.alertBanner.className = `alert-banner alert-banner--${tone}`;
    this.alertTimer = duration;
  }

  updateHUD(dt, state) {
    const { player, ecosystem, dayConfig, dayProgress, contextAction, activeTraitsCount } = state;

    if (this.alertTimer > 0) {
      this.alertTimer -= dt;
      if (this.alertTimer <= 0) {
        this.els.alertBanner.className = 'alert-banner is-hidden';
      }
    }

    this.els.dayLabel.textContent = `Day ${dayConfig.day}`;
    this.els.seasonTitle.textContent = dayConfig.title;
    this.els.sunProgress.style.width = `${Math.min(100, dayProgress * 100)}%`;

    // Resilience hearts
    const hpHtml = [];
    for (let i = 0; i < player.stats.maxHealth; i++) {
      hpHtml.push(`<span class="heart ${i < player.health ? 'is-full' : 'is-empty'}" aria-hidden="true"></span>`);
    }
    this.els.heartsWrap.innerHTML = hpHtml.join('');

    // Winter hoard vs tonight's ration
    const stashedVal = ecosystem.getPlayerTotalStashedValue();
    const effectiveRation = Math.max(4, dayConfig.winterRation - player.stats.rationDiscount);
    this.els.hoardValue.textContent = stashedVal;
    this.els.quotaValue.textContent = effectiveRation;
    this.els.hoardValue.parentElement.classList.toggle('is-met', stashedVal >= effectiveRation);

    const realStashes = ecosystem.getPlayerRealStashes().length;
    this.els.stashCount.textContent = `${realStashes}/${player.stats.maxStashes}`;

    this.els.warmthFill.style.width = `${Math.round(player.warmth)}%`;
    this.els.staminaFill.style.width = `${Math.round((player.stamina / player.stats.maxStamina) * 100)}%`;
    this.els.traitsCount.textContent = activeTraitsCount;

    // Cheek Pouch visual slots
    const slots = [];
    for (let i = 0; i < player.stats.maxCarry; i++) {
      const nutType = player.carriedNuts[i];
      if (nutType) {
        const info = NUT_TYPES[nutType];
        slots.push(`<span class="pouch-pip pouch-pip--${nutType}" title="${info.name} (+${info.value})">${info.value}</span>`);
      } else {
        slots.push('<span class="pouch-pip pouch-pip--empty"></span>');
      }
    }
    this.els.pouchSlots.innerHTML = slots.join('');
    this.els.pouchCaption.textContent =
      player.getCarryCount() >= player.stats.maxCarry
        ? 'Cheeks Full! Stash nuts'
        : `Cheeks ${player.getCarryCount()}/${player.stats.maxCarry}`;

    // Canopy cover indicator
    if (player.isUnderCover) {
      this.els.coverBadge.textContent = player.coverSource === 'log' ? 'Hollow Log Cover' : 'Canopy Cover';
      this.els.coverBadge.classList.remove('is-hidden');
    } else {
      this.els.coverBadge.classList.add('is-hidden');
    }

    // Hurt screen vignette
    this.els.hurtVignette.style.opacity = player.hurtFlashTimer > 0 ? Math.min(0.85, player.hurtFlashTimer * 2) : 0;

    // Context action button & desktop hint
    if (contextAction) {
      this.els.contextHint.textContent = `[E] ${contextAction.label}`;
      this.els.contextHint.classList.remove('is-hidden');
      this.els.btnAction.classList.remove('is-disabled');
      this.els.btnActionText.textContent = contextAction.shortLabel;
    } else {
      this.els.contextHint.classList.add('is-hidden');
      this.els.btnAction.classList.add('is-disabled');
      this.els.btnActionText.textContent = 'STASH';
    }

    // Dash cooldown & rival tussle cue
    const nearRival = ecosystem.rivals.some(
      (r) => r.state !== 'FLEE' && r.pos.distanceTo(player.pos) < player.stats.tussleRange
    );
    this.els.btnDash.querySelector('.btn-label').textContent = nearRival ? 'TUSSLE' : 'DASH';
    this.els.btnDash.classList.toggle('is-tussle', nearRival);
    if (player.dashCooldown > 0.05) {
      this.els.btnDashCd.textContent = player.dashCooldown.toFixed(1);
      this.els.btnDash.classList.add('is-cooldown');
    } else {
      this.els.btnDashCd.textContent = '';
      this.els.btnDash.classList.remove('is-cooldown');
    }

    // Snack button enabled when carrying nuts
    this.els.btnSnack.classList.toggle('is-disabled', player.getCarryCount() === 0);

    // Digging progress bar
    if (player.digging) {
      const pct = Math.min(100, (player.digging.timer / player.digging.duration) * 100);
      this.els.digBarWrap.classList.remove('is-hidden');
      this.els.digBarFill.style.width = `${pct}%`;
      this.els.digBarLabel.textContent =
        player.digging.type === 'RAID'
          ? 'Raiding Rival Stash...'
          : player.digging.type === 'DIG_DECOY'
          ? 'Patting Decoy Mound...'
          : 'Digging New Stash...';
    } else {
      this.els.digBarWrap.classList.add('is-hidden');
    }
  }

  updateCompass(camera, player, ecosystem) {
    const markers = [];

    // Player real stashes
    for (const s of ecosystem.stashes) {
      if (s.isPlayer && !s.isDecoy) {
        const val = ecosystem.getStashValue(s);
        markers.push({
          pos: s.pos,
          kind: s.raidedBy ? 'raid' : 'stash',
          label: s.raidedBy ? 'RAID!' : `${val}`,
        });
      } else if (!s.isPlayer && s.discoveredByPlayer && s.nuts.length > 0) {
        const dist = s.pos.distanceTo(player.pos);
        if (dist < player.stats.scentRange + 4) {
          markers.push({
            pos: s.pos,
            kind: 'rival-stash',
            label: 'Rival',
          });
        }
      }
    }

    // Close chasing foxes
    for (const f of ecosystem.foxes) {
      if (f.state === 'CHASE' || f.state === 'ALERT') {
        markers.push({
          pos: f.pos,
          kind: 'fox',
          label: 'Fox',
        });
      }
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const padX = 36;
    const padTop = 92;
    const padBot = 120;

    // Ensure enough DOM nodes in pool
    while (this.compassPool.length < markers.length) {
      const el = document.createElement('div');
      el.className = 'compass-pip';
      this.els.compassLayer.appendChild(el);
      this.compassPool.push(el);
    }

    for (let i = 0; i < this.compassPool.length; i++) {
      const el = this.compassPool[i];
      if (i >= markers.length) {
        el.style.display = 'none';
        continue;
      }
      const m = markers[i];
      const dist = Math.round(m.pos.distanceTo(player.pos));
      if (dist < 4 && m.kind === 'stash') {
        el.style.display = 'none';
        continue;
      }

      this._projVec.set(m.pos.x, m.pos.y + 1.35, m.pos.z).project(camera);
      let sx = (this._projVec.x * 0.5 + 0.5) * w;
      let sy = (-this._projVec.y * 0.5 + 0.5) * h;

      // Flip if behind camera
      if (this._projVec.z > 1) {
        sx = w - sx;
        sy = h - padBot;
      }

      const clampedX = Math.max(padX, Math.min(w - padX, sx));
      const clampedY = Math.max(padTop, Math.min(h - padBot, sy));

      el.style.display = 'flex';
      el.className = `compass-pip compass-pip--${m.kind}`;
      el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -50%)`;
      el.textContent = m.kind === 'stash' ? `🌰 ${m.label} · ${dist}m` : `${m.label} ${dist}m`;
    }
  }

  openDraftModal(title, subtitle, choices, upgradeRanks, onPick) {
    this.els.draftTitle.textContent = title;
    this.els.draftSubtitle.textContent = subtitle;
    this.els.draftCards.innerHTML = '';

    choices.forEach((upg) => {
      const curRank = upgradeRanks[upg.id] || 0;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'draft-card';
      card.innerHTML = `
        <div class="draft-card__head">
          <span class="draft-card__icon">${ICON_SVG[upg.icon] || ICON_SVG.acorn}</span>
          <span class="draft-card__cat">${upg.category}</span>
          <span class="draft-card__rank">Rank ${curRank + 1}/${upg.maxRank}</span>
        </div>
        <h3>${upg.name}</h3>
        <p class="draft-card__summary">${upg.summary}</p>
        <p class="draft-card__flavor">${upg.flavor}</p>
      `;
      card.addEventListener('click', () => {
        this.els.draftModal.classList.add('is-hidden');
        onPick(upg);
      });
      this.els.draftCards.appendChild(card);
    });

    this.els.draftModal.classList.remove('is-hidden');
  }

  openDuskModal(dayConfig, tally, extraStashUnlocked, onContinue) {
    this.els.duskTitle.textContent = `Survived Day ${dayConfig.day} — ${dayConfig.title}`;
    const bonusLine =
      tally.bonusPreserved > 0
        ? `<li><span>Deep Burrow Preservation</span><strong>+${tally.bonusPreserved} value</strong></li>`
        : '';
    const stashLine = extraStashUnlocked
      ? `<p class="dusk-callout">Seasoned Instinct: You can now maintain <strong>+1 extra stash site</strong>!</p>`
      : '';
    this.els.duskSummary.innerHTML = `
      <ul class="tally-list">
        <li><span>Total Stashed Before Night</span><strong>${tally.totalAvail}</strong></li>
        ${bonusLine}
        <li><span>Nightly Winter Ration Consumed</span><strong>-${tally.rationPaid}</strong></li>
        <li><span>Carried Over to Dawn</span><strong>${tally.remainingValue}</strong></li>
      </ul>
      ${stashLine}
    `;
    this.els.duskModal.classList.remove('is-hidden');
    this.els.btnNextDawn.onclick = () => {
      this.els.duskModal.classList.add('is-hidden');
      onContinue();
    };
  }

  openPauseModal(upgradeRanks) {
    this.els.pauseTraitsList.innerHTML = this._renderTraitChips(upgradeRanks);
    this.els.pauseModal.classList.remove('is-hidden');
  }

  openGameOver(cause, runStats, upgradeRanks, bestRun, isNewBest) {
    this.els.gameoverCause.textContent = cause;
    this.els.gameoverStats.innerHTML = `
      <div class="stat-box"><span>Days Survived</span><strong>${runStats.day}</strong></div>
      <div class="stat-box"><span>Total Hoarded</span><strong>${runStats.totalHoarded}</strong></div>
      <div class="stat-box"><span>Active Stashes</span><strong>${runStats.stashesBuilt}</strong></div>
      <div class="stat-box"><span>Rivals Bested</span><strong>${runStats.rivalsBested}</strong></div>
    `;
    this.els.gameoverTraits.innerHTML = this._renderTraitChips(upgradeRanks);
    this.els.bestRunBanner.textContent = isNewBest
      ? `New Personal Best! Day ${bestRun.days} · ${bestRun.totalHoarded} Hoard Value`
      : `Best Run: Day ${bestRun.days} · ${bestRun.totalHoarded} Hoard Value`;
    this.els.gameoverModal.classList.remove('is-hidden');
  }

  _renderTraitChips(upgradeRanks) {
    const entries = Object.entries(upgradeRanks).filter(([, rank]) => rank > 0);
    if (entries.length === 0) {
      return '<p class="empty-traits">No natural adaptations drafted yet.</p>';
    }
    return entries
      .map(([id, rank]) => {
        const upg = UPGRADES.find((u) => u.id === id);
        if (!upg) return '';
        return `<span class="trait-chip">${upg.name} <em>Lv.${rank}</em></span>`;
      })
      .join('');
  }
}
