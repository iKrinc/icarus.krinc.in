import { ControlScheme } from '../constants';

export class InputManager {
  private scheme: ControlScheme;
  private scene: Phaser.Scene;
  private targetX = 0.5; // normalized 0–1

  // Drag state
  private dragActive = false;

  // Tap halves
  private tapLeft = false;
  private tapRight = false;
  private tapPointers: Map<number, 'left' | 'right'> = new Map();

  // Keyboard keys
  private keyLeft!: Phaser.Input.Keyboard.Key;
  private keyRight!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;

  constructor(scene: Phaser.Scene, scheme: ControlScheme) {
    this.scene = scene;
    // Always prefer DRAG for pointer input; TAP kept for explicit settings override
    this.scheme = scheme;
    this.targetX = 0.5;
    this.bindInputs();
  }

  private isTypingInInput(): boolean {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || (el as HTMLElement).isContentEditable;
  }

  private bindInputs(): void {
    const inp = this.scene.input;
    const kb  = this.scene.input.keyboard!;

    // Keyboard — always active (blocks if text input focused)
    this.keyLeft  = kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.keyRight = kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.keyA     = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD     = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);

    // Touch / pointer — bound regardless of scheme; scheme controls behaviour
    inp.on('pointerdown', (p: Phaser.Input.Pointer) => this.onDown(p));
    inp.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p));
    inp.on('pointerup',   (p: Phaser.Input.Pointer) => this.onUp(p));
  }

  private onDown(p: Phaser.Input.Pointer): void {
    const gw = this.scene.scale.width;
    if (this.scheme === ControlScheme.TAP) {
      const side = p.x < gw / 2 ? 'left' : 'right';
      this.tapPointers.set(p.id, side);
      if (side === 'left') this.tapLeft = true;
      else this.tapRight = true;
    } else {
      // DRAG or SWIPE: follow pointer position on down
      this.dragActive = true;
      this.targetX = Phaser.Math.Clamp(p.x / gw, 0.05, 0.95);
    }
  }

  private onMove(p: Phaser.Input.Pointer): void {
    if (this.scheme !== ControlScheme.TAP && p.isDown) {
      this.targetX = Phaser.Math.Clamp(p.x / this.scene.scale.width, 0.05, 0.95);
    }
  }

  private onUp(p: Phaser.Input.Pointer): void {
    if (this.scheme === ControlScheme.TAP) {
      const side = this.tapPointers.get(p.id);
      if (side === 'left') this.tapLeft = false;
      if (side === 'right') this.tapRight = false;
      this.tapPointers.delete(p.id);
    } else {
      this.dragActive = false;
    }
  }

  update(delta: number): void {
    const moveSpeed = 0.006 * (delta / 16);

    // ── Keyboard (skip when user is typing a name) ────────────────────────
    if (!this.isTypingInInput()) {
      const goLeft  = this.keyLeft.isDown || this.keyA.isDown || this.getGamepadAxis() < -0.3;
      const goRight = this.keyRight.isDown || this.keyD.isDown || this.getGamepadAxis() > 0.3;
      if (goLeft)  this.targetX = Math.max(0.05, this.targetX - moveSpeed * 9);
      if (goRight) this.targetX = Math.min(0.95, this.targetX + moveSpeed * 9);
    }

    // ── TAP halves ────────────────────────────────────────────────────────
    if (this.scheme === ControlScheme.TAP) {
      if (this.tapLeft)  this.targetX = Math.max(0.05, this.targetX - moveSpeed * 11);
      if (this.tapRight) this.targetX = Math.min(0.95, this.targetX + moveSpeed * 11);
    }
    // DRAG/SWIPE: targetX already set in pointer events
  }

  /** Left-stick X on first connected gamepad (-1..1), 0 if none */
  private getGamepadAxis(): number {
    const pad = this.scene.input.gamepad?.getPad(0);
    if (!pad) return 0;
    const stickX = pad.leftStick?.x ?? 0;
    if (Math.abs(stickX) > 0.15) return stickX;
    if (pad.left)  return -1;
    if (pad.right) return  1;
    return 0;
  }

  getTargetX(): number { return this.targetX; }
  setTargetX(x: number): void { this.targetX = x; }

  destroy(): void {
    this.scene.input.off('pointerdown');
    this.scene.input.off('pointermove');
    this.scene.input.off('pointerup');
  }
}
