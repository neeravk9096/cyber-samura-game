import { AudioEngine } from './audio';
import { Input } from './input';
import { Player } from './player';
import { Renderer } from './renderer';
import { spawnEnemy, updateEnemy } from './enemies';
import { WORLD_WIDTH, WORLD_HEIGHT, platforms, buildWaves, buildChips } from './level';
import type { Enemy, Particle, FloatText, Projectile, Pickup, Afterimage, GameState, HudSnapshot, GameStats, Facing } from './types';

const SAVE_KEY = 'sotv_highscore';
const COMBO_WINDOW = 3;
const GOLD = '#ffd700';
const CYAN = '#00e5ff';
const RED = '#ff2a4d';
const GREEN = '#39ff7a';

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: Renderer;
  readonly audio = new AudioEngine();
  readonly input = new Input();

  state: GameState = 'start';
  private raf = 0;
  private lastTime = 0;
  private time = 0;
  private hitStop = 0;
  private shake = 0;
  private ultFlash = 0;
  private slowMo = 0;
  private lowHpPulse = 0;

  private player = new Player();
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private texts: FloatText[] = [];
  private pickups: Pickup[] = [];
  private afterimages: Afterimage[] = [];

  private waveIndex = 0;
  private waveActive = false;
  private waveDelay = 1.2;
  private bossSpawned = false;

  score = 0;
  enemiesSlain = 0;
  combo = 0;
  comboTimer = 0;
  maxCombo = 0;
  highScore = 0;

  private hudCallback: (h: HudSnapshot) => void;
  private stateCallback: (s: GameState, stats: GameStats) => void;
  private hudTimer = 0;

  constructor(canvas: HTMLCanvasElement, hudCallback: (h: HudSnapshot) => void, stateCallback: (s: GameState, stats: GameStats) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.renderer = new Renderer(this.ctx);
    this.hudCallback = hudCallback;
    this.stateCallback = stateCallback;
    this.highScore = Number(localStorage.getItem(SAVE_KEY) || 0);
    this.input.attach(canvas);
    this.resetRun();
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.input.detach(this.canvas);
    this.audio.stopMusic();
  }

  private resetRun() {
    this.player = new Player();
    this.player.y = 660;
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];
    this.texts = [];
    this.pickups = buildChips().map((c, i) => ({ x: c.x, y: c.y, w: 14, h: 14, kind: (i % 4 === 3 ? 'health' : 'chip') as Pickup['kind'], bob: i * 1.3 }));
    this.afterimages = [];
    this.waveIndex = 0;
    this.waveActive = false;
    this.waveDelay = 1.2;
    this.bossSpawned = false;
    this.score = 0;
    this.enemiesSlain = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.slowMo = 0;
    this.hitStop = 0;
    this.shake = 0;
  }

  startGame() {
    this.resetRun();
    this.state = 'playing';
    this.audio.resume();
    this.audio.startMusic();
    this.stateCallback(this.state, { score: 0, enemiesSlain: 0, maxCombo: 0 });
  }

  resumeGame() { if (this.state === 'paused') { this.state = 'playing'; this.stateCallback(this.state, this.stats()); } }
  pauseGame() { if (this.state === 'playing') { this.state = 'paused'; this.stateCallback(this.state, this.stats()); } }

  private stats(): GameStats {
    return { score: this.score, enemiesSlain: this.enemiesSlain, maxCombo: this.maxCombo };
  }

  private setState(s: GameState) {
    this.state = s;
    this.stateCallback(s, this.stats());
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (dt > 0.05) dt = 0.05;
    this.time += dt;

    if (this.state === 'playing') {
      let scale = 1;
      if (this.slowMo > 0) { this.slowMo -= dt; scale = 0.3; }
      if (this.hitStop > 0) { this.hitStop -= dt; scale = 0.02; }
      this.update(dt * scale, dt);
    }

    this.render();
    this.input.consumePresses();
  };

  private update(dt: number, rawDt: number) {
    const p = this.player;

    if (this.input.pressedKey('p', 'escape')) { this.pauseGame(); return; }

    p.update(dt, this.input, platforms, WORLD_WIDTH, {
      onJump: () => { this.audio.jump(); this.spawnJumpParticles(p.x, p.y, 6, '#8a8a9a'); },
      onDoubleJump: () => {
        this.audio.doubleJump();
        this.particles.push({ x: p.x, y: p.y - 10, vx: 0, vy: 0, life: 0.4, maxLife: 0.4, size: 26, color: GOLD, gravity: 0, ring: true, glow: true });
        this.spawnJumpParticles(p.x, p.y, 10, GOLD);
      },
      onDash: () => { this.audio.dash(); },
      onSlash: (stage) => {
        this.audio.slash();
        this.doSlashHit(stage);
      },
      onParry: () => { this.audio.parryReady(); },
      onLand: (vy) => { if (vy > 500) this.spawnJumpParticles(p.x, p.y, 8, '#6a6a7a'); },
    });

    if (this.input.pressedKey('l') && p.energy >= 100 && p.ultTimer <= 0) this.activateUlt();

    if (p.ultTimer > 0) {
      p.ultTimer -= dt;
      const targets = this.enemies.filter((e) => !e.dead && Math.abs(e.x - p.x) < 900);
      const target = targets.find((e) => !p.ultHits.includes(this.enemies.indexOf(e)));
      if (target) {
        p.ultHits.push(this.enemies.indexOf(target));
        p.x = target.x - p.facing * 40;
        this.damageEnemy(target, 120, true, 'VOID!');
        this.hitStop = 0.05;
        this.shake = Math.max(this.shake, 8);
      }
      if (p.ultTimer <= 0) {
        p.energy = 0;
        this.slowMo = 0;
      }
    }

    p.x = Math.max(20, Math.min(WORLD_WIDTH - 20, p.x));

    if (p.hp <= 0) { this.endGame(false); return; }

    if (p.hp < p.maxHp) this.lowHpPulse += rawDt;

    for (const e of this.enemies) {
      if (e.dead) continue;
      const wasStunned = e.stunTimer > 0;
      updateEnemy(e, dt, p.x, p.y, {
        onShoot: (en, tx, ty) => this.enemyShoot(en, tx, ty),
        onSlam: (en) => {
          this.audio.bossSlam();
          this.shake = Math.max(this.shake, 14);
          for (let i = -1; i <= 1; i += 2) {
            this.projectiles.push({ x: en.x + i * 50, y: en.y - 10, w: 30, h: 20, vx: i * 380, vy: 0, friendly: false, life: 2.2 });
          }
          for (let i = 0; i < 20; i++) {
            this.particles.push({ x: en.x, y: en.y, vx: (Math.random() - 0.5) * 500, vy: -Math.random() * 350, life: 0.6, maxLife: 0.6, size: 4, color: GOLD, gravity: 1200, glow: true });
          }
          if (Math.abs(p.x - en.x) < 220 && p.onGround) {
            if (p.takeDamage(18)) { this.onPlayerHurt(); }
          }
        },
        onMelee: (en) => {
          const reach = 70;
          if (Math.abs(p.x - en.x) < reach && Math.abs(p.y - en.y) < 60) {
            if (p.parryTimer > 0 && p.parrySuccessWindow > 0) {
              this.audio.deflect();
              this.addText(p.x, p.y - 70, 'PARRY!', GOLD, 22);
              en.stunTimer = 1.2;
              this.shake = Math.max(this.shake, 6);
            } else if (p.takeDamage(14)) {
              this.onPlayerHurt();
              p.vx = Math.sign(p.x - en.x || 1) * 300;
              p.vy = -250;
            }
          }
          this.audio.slash();
        },
      });
      if (!wasStunned && e.stunTimer > 0) this.addText(e.x, e.y - e.h - 10, 'STUNNED', GOLD, 14);

      if (e.kind === 'enforcer' || e.kind === 'boss') {
        e.y = 660;
      }
      e.x = Math.max(30, Math.min(WORLD_WIDTH - 30, e.x));

      if (p.dashTime > 0 || p.ultTimer > 0) {
        if (this.rectsOverlap(p.x - 30, p.y - p.h, 60, p.h, e)) {
          this.damageEnemy(e, p.ultTimer > 0 ? 0 : 20, p.ultTimer > 0);
        }
      }
      if (e.kind === 'enforcer' && !e.dead && Math.abs(p.x - e.x) < 40 && Math.abs(p.y - e.y) < 50 && p.invuln <= 0) {
        if (p.takeDamage(0.1)) { /* contact graze only via melee */ p.invuln = Math.min(p.invuln, 0.1); p.invuln = 0; }
      }
    }

    for (const pr of this.projectiles) {
      if (pr.dead) continue;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      if (pr.life <= 0 || pr.y > WORLD_HEIGHT + 100 || pr.x < -100 || pr.x > WORLD_WIDTH + 100) pr.dead = true;
      if (pr.deflectGlow) pr.deflectGlow -= dt;

      if (pr.friendly) {
        for (const e of this.enemies) {
          if (!e.dead && this.rectsOverlap(pr.x - 8, pr.y - 8, 16, 16, e)) {
            this.damageEnemy(e, 22, false);
            pr.dead = true;
            break;
          }
        }
      } else {
        if (pr.x > p.x - p.w / 2 - 6 && pr.x < p.x + p.w / 2 + 6 && pr.y > p.y - p.h - 6 && pr.y < p.y + 6) {
          if (p.parryTimer > 0 && p.parrySuccessWindow > 0) {
            pr.friendly = true;
            pr.deflectGlow = 0.5;
            const ang = Math.atan2((this.nearestEnemyY(pr) - pr.y), (this.nearestEnemyX(pr) - pr.x));
            const spd = 700;
            pr.vx = Math.cos(ang) * spd;
            pr.vy = Math.sin(ang) * spd;
            this.audio.deflect();
            this.addText(p.x, p.y - 74, 'DEFLECT!', GOLD, 20);
            this.shake = Math.max(this.shake, 7);
            this.hitStop = Math.max(this.hitStop, 0.045);
            p.energy = Math.min(100, p.energy + 6);
          } else if (p.dashTime <= 0 && p.takeDamage(10)) {
            this.onPlayerHurt();
            pr.dead = true;
          }
        }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => !pr.dead);

    for (const pk of this.pickups) {
      if (pk.dead) continue;
      if (Math.abs(pk.x - p.x) < 30 && Math.abs(pk.y - (p.y - p.h / 2)) < 44) {
        pk.dead = true;
        if (pk.kind === 'chip') {
          this.score += 100;
          p.energy = Math.min(100, p.energy + 10);
          this.audio.chip();
          this.addText(pk.x, pk.y - 20, '+100', GOLD, 18);
          this.spawnBurst(pk.x, pk.y, GOLD, 10);
        } else {
          p.hp = Math.min(p.maxHp, p.hp + 30);
          this.audio.heal();
          this.addText(pk.x, pk.y - 20, '+30 HP', GREEN, 18);
          this.spawnBurst(pk.x, pk.y, GREEN, 12);
        }
      }
    }
    this.pickups = this.pickups.filter((pk) => !pk.dead);

    this.enemies = this.enemies.filter((e) => !e.dead);

    this.updateWave(dt);

    for (const t of this.texts) { t.y += t.vy * dt; t.life -= dt; }
    this.texts = this.texts.filter((t) => t.life > 0);

    for (const pt of this.particles) {
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.gravity * dt; pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);

    for (const a of this.afterimages) a.life -= dt;
    this.afterimages = this.afterimages.filter((a) => a.life > 0);

    if (p.dashTime > 0) {
      this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, life: 0.3, maxLife: 0.3 });
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= rawDt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - rawDt * 40);
    if (this.ultFlash > 0) this.ultFlash -= rawDt * 2;

    this.hudTimer += rawDt;
    if (this.hudTimer > 0.05) {
      this.hudTimer = 0;
      this.publishHud();
    }
  }

  private nearestEnemyX(pr: Projectile) {
    let best = pr.x + pr.vx * 0.01;
    let bd = Infinity;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - pr.x, e.y - pr.y);
      if (d < bd) { bd = d; best = e.x; }
    }
    return best;
  }

  private nearestEnemyY(pr: Projectile) {
    let best = pr.y + pr.vy * 0.01;
    let bd = Infinity;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - pr.x, e.y - pr.y);
      if (d < bd) { bd = d; best = e.y; }
    }
    return best;
  }

  private activateUlt() {
    const p = this.player;
    p.ultTimer = 2;
    p.ultHits = [];
    p.invuln = Math.max(p.invuln, 2.2);
    this.slowMo = 2;
    this.ultFlash = 0.7;
    this.shake = 10;
    this.audio.ult();
    this.addText(p.x, p.y - 90, 'VOID SLICE', GOLD, 30);
    for (let i = 0; i < 30; i++) {
      this.particles.push({ x: p.x, y: p.y - 26, vx: (Math.random() - 0.5) * 800, vy: (Math.random() - 0.5) * 800, life: 0.8, maxLife: 0.8, size: 5, color: GOLD, gravity: 0, glow: true, ring: Math.random() < 0.3 });
    }
  }

  private doSlashHit(stage: number) {
    const p = this.player;
    const range = 78;
    const reachBox = { x: p.x + (p.facing === 1 ? 0 : -range - 20), y: p.y - p.h - 14, w: range + 20, h: p.h + 28 };
    let hitAny = false;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.kind === 'boss' && e.shieldUp) {
        if (this.boxRectOverlap(reachBox, { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h })) {
          this.audio.slashHit();
          this.addText(e.x, e.y - e.h - 26, 'BLOCKED', CYAN, 16);
          this.spawnSparks(p.x + p.facing * 40, p.y - 30, 8, CYAN);
          hitAny = true;
        }
        continue;
      }
      if (this.boxRectOverlap(reachBox, { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h })) {
        const crit = stage === 3 || Math.random() < 0.15;
        const dmg = (stage === 1 ? 18 : stage === 2 ? 22 : 34) * (crit ? 1.6 : 1);
        this.damageEnemy(e, dmg, crit);
        hitAny = true;
      }
    }
    if (hitAny) {
      this.audio.slashHit();
      this.hitStop = stage === 3 ? 0.055 : 0.035;
      this.shake = Math.max(this.shake, stage === 3 ? 9 : 4);
      this.spawnSparks(p.x + p.facing * 50, p.y - 34, stage === 3 ? 16 : 8, stage === 3 ? GOLD : CYAN);
      p.vx += p.facing * 60;
    }
  }

  private damageEnemy(e: Enemy, amount: number, crit: boolean, label?: string) {
    if (e.dead) return;
    e.hp -= amount;
    e.hitFlash = 0.15;
    const mult = this.comboMult();
    const final = Math.round(amount * mult);
    this.score += final;
    this.combo++;
    this.comboTimer = COMBO_WINDOW;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.player.energy = Math.min(100, this.player.energy + (crit ? 7 : 4));
    this.addText(e.x + (Math.random() - 0.5) * 20, e.y - e.h - 14, label ?? (crit ? `CRIT! -${final}` : `-${final}`), crit ? GOLD : RED, crit ? 24 : 17);
    this.spawnBurst(e.x, e.y - e.h / 2, crit ? GOLD : RED, crit ? 14 : 7);
    if (e.hp <= 0) {
      e.dead = true;
      this.enemiesSlain++;
      const bonus = e.kind === 'boss' ? 1000 : e.kind === 'drone' ? 150 : 200;
      this.score += bonus;
      this.addText(e.x, e.y - e.h - 30, e.kind === 'boss' ? 'KAGE-01 DESTROYED' : `+${bonus}`, GOLD, e.kind === 'boss' ? 26 : 18);
      this.spawnBurst(e.x, e.y - e.h / 2, GOLD, e.kind === 'boss' ? 50 : 18);
      this.shake = Math.max(this.shake, e.kind === 'boss' ? 18 : 6);
      if (e.kind === 'boss') {
        this.hitStop = 0.12;
        setTimeout(() => this.endGame(true), 1200);
      }
    }
  }

  private enemyShoot(e: Enemy, tx: number, ty: number) {
    const sy = e.kind === 'boss' ? e.y - e.h + 22 : e.y;
    const ang = Math.atan2(ty - sy, tx - e.x);
    const spd = e.kind === 'boss' ? 520 : 420;
    this.projectiles.push({ x: e.x + Math.cos(ang) * 20, y: sy, w: 14, h: 5, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, friendly: false, life: 4 });
    this.audio.laser();
  }

  private onPlayerHurt() {
    this.audio.hurt();
    this.shake = Math.max(this.shake, 10);
    this.combo = 0;
    this.addText(this.player.x, this.player.y - 80, 'HIT!', RED, 18);
    this.spawnBurst(this.player.x, this.player.y - 26, RED, 12);
  }

  private endGame(victory: boolean) {
    if (this.state !== 'playing') return;
    this.audio.stopMusic();
    if (victory) this.audio.victory(); else this.audio.gameOver();
    this.highScore = Math.max(this.highScore, this.score);
    localStorage.setItem(SAVE_KEY, String(this.highScore));
    this.setState(victory ? 'victory' : 'gameover');
  }

  private updateWave(dt: number) {
    const waves = buildWaves();
    if (this.waveIndex >= waves.length) return;
    if (!this.waveActive) {
      this.waveDelay -= dt;
      if (this.waveDelay <= 0) {
        this.waveActive = true;
        const w = waves[this.waveIndex];
        for (const s of w) this.enemies.push(spawnEnemy(s.kind, s.x, s.y));
        if (this.waveIndex === waves.length - 1) {
          this.addText(WORLD_WIDTH / 2, 200, 'WARNING: KAGE-01 APPROACHES', RED, 30);
          this.shake = 8;
        } else {
          this.addText(WORLD_WIDTH / 2, 200, `WAVE ${this.waveIndex + 1}`, GOLD, 26);
        }
      }
    } else {
      if (this.enemies.length === 0) {
        this.waveActive = false;
        this.waveIndex++;
        this.waveDelay = 2;
        if (this.waveIndex < waves.length) {
          this.score += 300;
          this.addText(WORLD_WIDTH / 2, 200, `WAVE CLEARED  +300`, GOLD, 24);
        }
      }
    }
  }

  private comboMult() {
    return Math.min(4, 1 + this.combo * 0.1);
  }

  private rectsOverlap(x: number, y: number, w: number, h: number, e: { x: number; y: number; w: number; h: number }) {
    return x < e.x + e.w / 2 && x + w > e.x - e.w / 2 && y < e.y && y + h > e.y - e.h;
  }

  private boxRectOverlap(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  private addText(x: number, y: number, text: string, color: string, size: number) {
    this.texts.push({ x, y, vy: -55, life: 0.9, maxLife: 0.9, text, color, size });
  }

  private spawnBurst(x: number, y: number, color: string, n: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 80 + Math.random() * 260;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.4 + Math.random() * 0.3, maxLife: 0.7, size: 2 + Math.random() * 3, color, gravity: 500, glow: true });
    }
  }

  private spawnSparks(x: number, y: number, n: number, color: string) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const s = 200 + Math.random() * 400;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.3 + Math.random() * 0.2, maxLife: 0.5, size: 2 + Math.random() * 2, color, gravity: 900, glow: true });
    }
  }

  private spawnJumpParticles(x: number, y: number, n: number, color: string) {
    for (let i = 0; i < n; i++) {
      const a = Math.PI + Math.random() * Math.PI;
      const s = 60 + Math.random() * 120;
      this.particles.push({ x, y, vx: Math.cos(a) * s * 0.5, vy: Math.sin(a) * s * 0.4, life: 0.3, maxLife: 0.3, size: 2 + Math.random() * 2, color, gravity: 300 });
    }
  }

  private publishHud() {
    const p = this.player;
    this.hudCallback({
      hp: Math.max(0, p.hp), maxHp: p.maxHp,
      energy: p.energy,
      dashCooldown: Math.max(0, p.dashCooldown), dashCooldownMax: p.dashCooldownMax,
      score: this.score, combo: this.combo, comboMult: this.comboMult(),
      highScore: Math.max(this.highScore, this.score),
      wave: Math.min(this.waveIndex + 1, 3), enemiesLeft: this.enemies.length,
      ultActive: p.ultTimer > 0,
    });
  }

  private render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    const camX = Math.max(0, Math.min(WORLD_WIDTH - w, this.player.x - w / 2));
    const camY = Math.max(0, Math.min(WORLD_HEIGHT - h, this.player.y - h * 0.7));

    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    this.renderer.drawBackground(camX, camY, w, h, this.time);
    this.renderer.drawRain(camX, w, h, this.time);

    ctx.save();
    ctx.translate(-camX, -camY);

    this.renderer.drawPlatforms(platforms);
    this.renderer.drawPickups(this.pickups, this.time);
    this.renderer.drawAfterimages(this.afterimages);
    this.renderer.drawParticles(this.particles);
    for (const e of this.enemies) this.renderer.drawEnemy(e, this.time);

    const p = this.player;
    const st = p.playerState;
    this.renderer.drawPlayer(p.x, p.y, p.facing, st, p.animTime, p.attackStage, st === 'attack' ? 1 - p.attackTimer / p.attackDuration : 0, p.hurtFlash, p.invuln > 0);
    this.renderer.drawProjectiles(this.projectiles);
    this.renderer.drawFloatTexts(this.texts);

    ctx.restore();
    ctx.restore();

    this.renderer.drawUltFlash(w, h, Math.max(0, this.ultFlash));
    const lowHp = p.hp / p.maxHp < 0.3 ? Math.sin(this.lowHpPulse * 6) * 0.08 : 0;
    this.renderer.drawVignette(w, h, lowHp);
    this.renderer.drawScanlines(w, h);
  }
}
