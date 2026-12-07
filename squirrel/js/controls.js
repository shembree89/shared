import { sound } from './audio.js';

export class InputController {
  constructor(canvas, elements) {
    this.canvas = canvas;
    this.els = elements;

    this.keys = new Set();
    this.isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    this.touchControlsVisible = this.isTouchDevice;

    // Virtual joystick state
    this.joyPointerId = null;
    this.joyOriginX = 0;
    this.joyOriginY = 0;
    this.joyX = 0;
    this.joyY = 0;
    this.joyRadius = 52;

    // Camera drag state
    this.camPointerId = null;
    this.camLastX = 0;
    this.camLastY = 0;
    this.camDeltaYaw = 0;
    this.camDeltaPitch = 0;

    // Frame-consumed actions
    this.jumpPressed = false;
    this.jumpHeld = false;
    this.dashPressed = false;
    this.actionPressed = false;
    this.snackPressed = false;
    this.pausePressed = false;

    this._bindKeyboard();
    this._bindCanvasOrbit();
    this._bindTouchControls();
    this.updateTouchVisibility();
  }

  toggleTouchControls() {
    this.touchControlsVisible = !this.touchControlsVisible;
    this.updateTouchVisibility();
  }

  updateTouchVisibility() {
    if (this.els.touchLayer) {
      this.els.touchLayer.classList.toggle('is-visible', this.touchControlsVisible);
    }
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      sound.unlock();
      if (e.repeat) return;
      const code = e.code;
      this.keys.add(code);
      if (code === 'Space') {
        this.jumpPressed = true;
        this.jumpHeld = true;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyJ') {
        this.dashPressed = true;
      } else if (code === 'KeyE' || code === 'KeyF') {
        this.actionPressed = true;
      } else if (code === 'KeyR') {
        this.snackPressed = true;
      } else if (code === 'Escape' || code === 'KeyP') {
        this.pausePressed = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') {
        this.jumpHeld = false;
      }
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.jumpHeld = false;
      this.joyPointerId = null;
      this.joyX = 0;
      this.joyY = 0;
      this._resetKnob();
    });
  }

  _bindCanvasOrbit() {
    this.canvas.addEventListener('pointerdown', (e) => {
      sound.unlock();
      if (e.pointerType === 'touch' && !this.touchControlsVisible) {
        this.touchControlsVisible = true;
        this.updateTouchVisibility();
      }
      // On touch devices, touches on the left-bottom quadrant drive the floating joystick if not already active
      if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.45 && e.clientY > window.innerHeight * 0.35 && this.joyPointerId === null) {
        this._startJoy(e);
        return;
      }
      if (this.camPointerId === null) {
        this.camPointerId = e.pointerId;
        this.camLastX = e.clientX;
        this.camLastY = e.clientY;
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {}
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.joyPointerId) {
        this._moveJoy(e);
        return;
      }
      if (e.pointerId === this.camPointerId) {
        const dx = e.clientX - this.camLastX;
        const dy = e.clientY - this.camLastY;
        this.camLastX = e.clientX;
        this.camLastY = e.clientY;
        this.camDeltaYaw -= dx * 0.0068;
        this.camDeltaPitch += dy * 0.0042;
      }
    });

    const endPointer = (e) => {
      if (e.pointerId === this.joyPointerId) {
        this.joyPointerId = null;
        this.joyX = 0;
        this.joyY = 0;
        this._resetKnob();
      }
      if (e.pointerId === this.camPointerId) {
        this.camPointerId = null;
      }
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);
  }

  _bindTouchControls() {
    const { joyBase, btnJump, btnAction, btnDash, btnSnack } = this.els;

    if (joyBase) {
      joyBase.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        sound.unlock();
        this._startJoy(e, true);
      });
      joyBase.addEventListener('pointermove', (e) => {
        if (e.pointerId === this.joyPointerId) {
          e.preventDefault();
          this._moveJoy(e);
        }
      });
      const stopJoy = (e) => {
        if (e.pointerId === this.joyPointerId) {
          this.joyPointerId = null;
          this.joyX = 0;
          this.joyY = 0;
          this._resetKnob();
        }
      };
      joyBase.addEventListener('pointerup', stopJoy);
      joyBase.addEventListener('pointercancel', stopJoy);
    }

    const bindBtn = (el, onDown, onUp) => {
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        sound.unlock();
        el.classList.add('is-pressed');
        onDown();
      });
      const release = (e) => {
        e.preventDefault();
        el.classList.remove('is-pressed');
        if (onUp) onUp();
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('pointerleave', release);
    };

    bindBtn(
      btnJump,
      () => {
        this.jumpPressed = true;
        this.jumpHeld = true;
      },
      () => {
        this.jumpHeld = false;
      }
    );
    bindBtn(btnAction, () => {
      this.actionPressed = true;
    });
    bindBtn(btnDash, () => {
      this.dashPressed = true;
    });
    bindBtn(btnSnack, () => {
      this.snackPressed = true;
    });
  }

  _startJoy(e, useBaseCenter = false) {
    this.joyPointerId = e.pointerId;
    if (useBaseCenter && this.els.joyBase) {
      const rect = this.els.joyBase.getBoundingClientRect();
      this.joyOriginX = rect.left + rect.width / 2;
      this.joyOriginY = rect.top + rect.height / 2;
      try {
        this.els.joyBase.setPointerCapture(e.pointerId);
      } catch {}
    } else {
      this.joyOriginX = e.clientX;
      this.joyOriginY = e.clientY;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {}
    }
    this._moveJoy(e);
  }

  _moveJoy(e) {
    const dx = e.clientX - this.joyOriginX;
    const dy = e.clientY - this.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, this.joyRadius);
    const angle = Math.atan2(dy, dx);
    const nx = dist > 6 ? (Math.cos(angle) * clamped) / this.joyRadius : 0;
    const ny = dist > 6 ? -(Math.sin(angle) * clamped) / this.joyRadius : 0; // Up is +1

    this.joyX = nx;
    this.joyY = ny;

    if (this.els.joyKnob) {
      const kx = Math.cos(angle) * clamped;
      const ky = Math.sin(angle) * clamped;
      this.els.joyKnob.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
    }
  }

  _resetKnob() {
    if (this.els.joyKnob) {
      this.els.joyKnob.style.transform = 'translate3d(0px, 0px, 0)';
    }
  }

  poll(dt) {
    let kbX = 0;
    let kbY = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbY += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbY -= 1;

    // Keyboard camera orbit Q / C
    if (this.keys.has('KeyQ')) this.camDeltaYaw += 2.1 * dt;
    if (this.keys.has('KeyC')) this.camDeltaYaw -= 2.1 * dt;

    let moveX = Math.abs(this.joyX) > 0.05 ? this.joyX : kbX;
    let moveY = Math.abs(this.joyY) > 0.05 ? this.joyY : kbY;
    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }

    const frame = {
      moveX,
      moveY,
      jumpPressed: this.jumpPressed,
      jumpHeld: this.jumpHeld,
      dashPressed: this.dashPressed,
      actionPressed: this.actionPressed,
      snackPressed: this.snackPressed,
      pausePressed: this.pausePressed,
      camDeltaYaw: this.camDeltaYaw,
      camDeltaPitch: this.camDeltaPitch,
    };

    // Reset single-frame pulses
    this.jumpPressed = false;
    this.dashPressed = false;
    this.actionPressed = false;
    this.snackPressed = false;
    this.pausePressed = false;
    this.camDeltaYaw = 0;
    this.camDeltaPitch = 0;

    return frame;
  }
}
