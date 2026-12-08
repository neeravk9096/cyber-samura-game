import type { Platform, PlayerState, Facing } from './types';

export class Player {
  x = 120;
  y = 0;
  w = 34;
  h = 52;
  vx = 0;
  vy = 0;
  facing: Facing = 1;
  onGround = false;
  jumpsLeft = 2;
  hp = 100;
  maxHp = 100;
  energy = 0;
  dashCooldown = 0;
  dashTime = 0;
  invuln = 0;
  attackTimer = 0;
  attackStage = 0;
  attackCooldown = 0;
  parryTimer = 0;
  parryCooldown = 0;
  parrySuccessWindow = 0;
  hitStopTimer = 0;
  wallSlide = false;
  wallDir: Facing = 0 as unknown as Facing;
  animTime = 0;
  hurtFlash = 0;
  ultTimer = 0;
  ultHits: number[] = [];

  readonly runSpeed = 320;
  readonly jumpVel = -560;
  readonly gravity = 1800;
  readonly dashSpeed = 900;
  readonly dashDuration = 0.18;
  readonly dashCooldownMax = 1;
  readonly attackDuration = 0.22;
  readonly parryDuration = 0.35;

  get playerState(): PlayerState {
    if (this.dashTime > 0) return 'dash';
    if (this.attackTimer > 0) return 'attack';
    if (this.parryTimer > 0) return 'parry';
    if (!this.onGround) return this.vy < 0 ? 'jump' : 'fall';
    if (Math.abs(this.vx) > 20) return 'run';
    return 'idle';
  }

  rect() {
    return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h };
  }

  center() {
    return { x: this.x, y: this.y - this.h / 2 };
  }

  update(dt: number, input: { moveAxis: () => number; down: (...c: string[]) => boolean; pressedKey: (...c: string[]) => boolean }, platforms: Platform[], worldWidth: number, callbacks: {
    onDoubleJump: () => void;
    onJump: () => void;
    onDash: () => void;
    onSlash: (stage: number) => void;
    onParry: () => void;
    onLand: (vy: number) => void;
  }) {
    this.animTime += dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.parryCooldown > 0) this.parryCooldown -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (this.invuln > 0) this.invuln -= dt;

    const axis = input.moveAxis();

    if (this.dashTime > 0) {
      this.dashTime -= dt;
      this.vx = this.facing * this.dashSpeed;
      this.vy = 0;
    } else {
      const accel = this.onGround ? 3600 : 2200;
      const target = axis * this.runSpeed;
      if (axis !== 0) {
        this.vx += (target - this.vx) * Math.min(1, accel * dt / this.runSpeed * 8);
        this.facing = axis as Facing;
      } else {
        const fric = this.onGround ? 2800 : 800;
        if (this.vx > 0) this.vx = Math.max(0, this.vx - fric * dt);
        else this.vx = Math.min(0, this.vx + fric * dt);
      }
      this.vy += this.gravity * dt;
      if (this.vy > 1100) this.vy = 1100;
    }

    if (this.attackTimer > 0) this.attackTimer -= dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.parryTimer > 0) {
      this.parryTimer -= dt;
      if (this.parrySuccessWindow > 0) this.parrySuccessWindow -= dt;
    }

    const wantJump = input.pressedKey('w', ' ', 'arrowup');
    const wantDash = input.pressedKey('shift');
    const wantAttack = input.pressedKey('j', 'mouse0');
    const wantParry = input.pressedKey('k', 'mouse2');
    const dropThrough = input.down('s', 'arrowdown');

    if (wantDash && this.dashCooldown <= 0 && this.dashTime <= 0) {
      this.dashTime = this.dashDuration;
      this.dashCooldown = this.dashCooldownMax;
      this.invuln = Math.max(this.invuln, 0.25);
      callbacks.onDash();
    }

    if (wantJump) {
      if (this.onGround && !dropThrough) {
        this.vy = this.jumpVel;
        this.onGround = false;
        this.jumpsLeft = 1;
        callbacks.onJump();
      } else if (this.onGround && dropThrough) {
        this.y += 4;
        this.onGround = false;
        this.dropTimer = 0.18;
      } else if (this.jumpsLeft > 0) {
        this.vy = this.jumpVel * 0.92;
        this.jumpsLeft = 0;
        callbacks.onDoubleJump();
      }
    }

    if (wantAttack && this.attackCooldown <= 0 && this.parryTimer <= 0) {
      this.attackStage = this.attackTimer > -0.6 ? (this.attackStage % 3) + 1 : 1;
      this.attackTimer = this.attackDuration;
      this.attackCooldown = this.attackDuration + 0.08;
      callbacks.onSlash(this.attackStage);
    }

    if (wantParry && this.parryCooldown <= 0 && this.attackTimer <= 0) {
      this.parryTimer = this.parryDuration;
      this.parrySuccessWindow = 0.18;
      this.parryCooldown = 0.55;
      callbacks.onParry();
    }

    this.wallSlide = false;
    const wasOnGround = this.onGround;
    this.onGround = false;

    this.x += this.vx * dt;
    this.x = Math.max(this.w / 2 + 8, Math.min(worldWidth - this.w / 2 - 8, this.x));

    if (this.dropTimer > 0) this.dropTimer -= dt;

    this.y += this.vy * dt;

    for (const p of platforms) {
      const r = this.rect();
      if (p.oneWay) {
        if (this.dropTimer > 0 || this.vy < 0) continue;
        const feetPrev = r.y + r.h - this.vy * dt;
        if (r.x + r.w > p.x && r.x < p.x + p.w &&
            this.y >= p.y - 2 && this.y <= p.y + 14 && this.vy >= 0) {
          this.y = p.y;
          this.vy = 0;
          this.onGround = true;
        }
        void feetPrev;
        continue;
      }
      if (r.x + r.w > p.x && r.x < p.x + p.w && r.y + r.h > p.y && r.y < p.y + p.h) {
        const overlapLeft = r.x + r.w - p.x;
        const overlapRight = p.x + p.w - r.x;
        const overlapTop = r.y + r.h - p.y;
        const overlapBottom = p.y + p.h - r.y;
        const min = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
        if (min === overlapTop && this.vy >= 0) {
          this.y = p.y;
          this.vy = 0;
          this.onGround = true;
        } else if (min === overlapBottom && this.vy < 0) {
          this.y = p.y + p.h + this.h;
          this.vy = 0;
        } else if (min === overlapLeft) {
          this.x = p.x - this.w / 2;
          if (this.vy > 0 && !this.onGround) { this.wallSlide = true; this.wallDir = -1 as unknown as Facing; }
        } else {
          this.x = p.x + p.w + this.w / 2;
          if (this.vy > 0 && !this.onGround) { this.wallSlide = true; this.wallDir = 1 as unknown as Facing; }
        }
      }
    }

    if (this.wallSlide) {
      this.vy = Math.min(this.vy, 140);
      if (input.pressedKey('w', ' ', 'arrowup')) {
        this.vy = this.jumpVel * 0.95;
        this.facing = (-this.wallDir) as Facing;
        this.jumpsLeft = 1;
        callbacks.onJump();
      }
    }

    if (this.onGround) {
      this.jumpsLeft = 2;
      if (!wasOnGround && this.vy >= 0) callbacks.onLand(this.vy);
    }
  }

  dropTimer = 0;

  takeDamage(amount: number): boolean {
    if (this.invuln > 0 || this.dashTime > 0) return false;
    this.hp -= amount;
    this.invuln = 0.8;
    this.hurtFlash = 0.3;
    return true;
  }
}
