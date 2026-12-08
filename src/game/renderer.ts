import type { Enemy, Particle, FloatText, Platform, Pickup, Projectile, Afterimage, PlayerState, Facing } from './types';

const GOLD = '#ffd700';
const CYAN = '#00e5ff';
const RED = '#ff2a4d';
const GREEN = '#39ff7a';

export class Renderer {
  constructor(private ctx: CanvasRenderingContext2D) {}

  drawBackground(camX: number, camY: number, w: number, h: number, time: number) {
    const g = this.ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a0a12');
    g.addColorStop(0.55, '#101018');
    g.addColorStop(1, '#050508');
    this.ctx.fillStyle = g;
    this.ctx.fillRect(0, 0, w, h);

    this.ctx.save();
    this.ctx.globalAlpha = 0.7;
    for (const layer of [
      { depth: 0.2, color: '#12121e', h: 0.45, step: 90 },
      { depth: 0.4, color: '#181828', h: 0.6, step: 130 },
      { depth: 0.65, color: '#1f1f30', h: 0.75, step: 180 },
    ]) {
      this.ctx.fillStyle = layer.color;
      const off = camX * layer.depth;
      const startIdx = Math.floor(off / layer.step) - 1;
      const count = Math.ceil(w / layer.step) + 3;
      for (let i = 0; i < count; i++) {
        const idx = startIdx + i;
        const seed = Math.sin(idx * 127.1) * 43758.5453;
        const rnd = seed - Math.floor(seed);
        const bh = (0.3 + rnd * 0.7) * h * layer.h;
        const bw = layer.step * (0.55 + rnd * 0.35);
        const bx = idx * layer.step - off;
        const by = h - bh - camY * layer.depth * 0.3;
        this.ctx.fillRect(bx, by, bw, bh + 200);

        this.ctx.fillStyle = rnd > 0.5 ? 'rgba(0,229,255,0.35)' : 'rgba(255,215,0,0.3)';
        for (let wy = by + 10; wy < by + bh - 8; wy += 14) {
          for (let wx = bx + 6; wx < bx + bw - 6; wx += 12) {
            if ((wx * wy + idx) % 7 < 2) this.ctx.fillRect(wx, wy, 3, 5);
          }
        }
        this.ctx.fillStyle = layer.color;
      }
    }
    this.ctx.restore();

    this.ctx.save();
    const billboards = [
      { t: 'ネオ東京', x: 400, y: 90, c: CYAN },
      { t: '刃', x: 1150, y: 140, c: GOLD },
      { t: 'SUSHI', x: 1900, y: 70, c: '#ff2a4d' },
      { t: '電子', x: 2600, y: 120, c: CYAN },
    ];
    for (const b of billboards) {
      const bx = b.x - camX * 0.8;
      if (bx < -200 || bx > w + 200) continue;
      const flick = 0.75 + Math.sin(time * 7 + b.x) * 0.15;
      this.ctx.globalAlpha = flick;
      this.ctx.fillStyle = b.c;
      this.ctx.shadowColor = b.c;
      this.ctx.shadowBlur = 24;
      this.ctx.font = 'bold 34px sans-serif';
      this.ctx.fillText(b.t, bx, b.y - camY * 0.3);
      this.ctx.globalAlpha = 1;
      this.ctx.shadowBlur = 0;
    }
    this.ctx.restore();
  }

  drawRain(camX: number, w: number, h: number, time: number) {
    this.ctx.save();
    this.ctx.strokeStyle = 'rgba(140,180,220,0.25)';
    this.ctx.lineWidth = 1;
    for (let i = 0; i < 90; i++) {
      const seed = i * 977.13;
      const spd = 900 + (i % 5) * 200;
      const rx = ((seed % 1) * (w + 400) - camX * 0.9) % (w + 400);
      const x = rx < 0 ? rx + w + 400 : rx;
      const y = ((seed * 7 % 1) * h + time * spd) % (h + 60);
      this.ctx.beginPath();
      this.ctx.moveTo(x, y);
      this.ctx.lineTo(x - 2, y + 18);
      this.ctx.stroke();
    }
    this.ctx.restore();
  }

  drawPlatforms(platforms: Platform[]) {
    for (const p of platforms) {
      const edge = p.oneWay ? GOLD : CYAN;
      this.ctx.fillStyle = '#14141f';
      this.ctx.fillRect(p.x, p.y, p.w, p.h);
      this.ctx.fillStyle = edge;
      this.ctx.shadowColor = edge;
      this.ctx.shadowBlur = 12;
      this.ctx.fillRect(p.x, p.y, p.w, 3);
      this.ctx.shadowBlur = 0;
      this.ctx.fillStyle = 'rgba(255,255,255,0.04)';
      this.ctx.fillRect(p.x, p.y + 3, p.w, p.h - 3);
    }
  }

  drawPlayer(px: number, py: number, facing: Facing, state: PlayerState, animTime: number, attackStage: number, attackProgress: number, hurtFlash: number, invuln: boolean) {
    const ctx = this.ctx;
    ctx.save();
    if (invuln && state !== 'dash') ctx.globalAlpha = 0.55 + Math.sin(animTime * 40) * 0.25;

    const bodyColor = hurtFlash > 0 ? '#ff5555' : '#1a1a26';
    const coatColor = '#0d0d14';

    ctx.translate(px, py);
    ctx.scale(facing, 1);

    const runCycle = state === 'run' ? Math.sin(animTime * 14) : 0;
    const bob = state === 'run' ? Math.abs(Math.sin(animTime * 14)) * 3 : Math.sin(animTime * 2.2) * 1.2;
    const airborne = state === 'jump' || state === 'fall' || state === 'dash';

    ctx.fillStyle = coatColor;
    ctx.beginPath();
    ctx.moveTo(-10, -34 - bob);
    ctx.quadraticCurveTo(-16, -14, -12 - (state === 'run' ? runCycle * 4 : 0), -4);
    ctx.lineTo(10 + (state === 'run' ? runCycle * 4 : 0), -4);
    ctx.quadraticCurveTo(15, -18, 9, -34 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = bodyColor;
    ctx.fillRect(-7, -50 - bob, 14, 18);

    ctx.fillStyle = '#e8c87a';
    ctx.fillRect(-6, -48 - bob, 12, 5);
    ctx.fillStyle = CYAN;
    ctx.fillRect(-6 + (facing === -1 ? -2 : 2) * 0 , -45 - bob, 3, 2);
    ctx.fillRect(3, -45 - bob, 3, 2);

    ctx.fillStyle = '#0a0a10';
    ctx.beginPath();
    ctx.moveTo(-8, -50 - bob);
    ctx.lineTo(-13, -56 - bob);
    ctx.lineTo(2, -52 - bob);
    ctx.lineTo(8, -50 - bob);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bodyColor;
    if (state === 'run') {
      ctx.fillRect(-6, -20 - bob, 5, 20 + runCycle * 3);
      ctx.fillRect(2, -20 - bob, 5, 20 - runCycle * 3);
    } else if (airborne) {
      ctx.fillRect(-7, -20 - bob, 5, 14);
      ctx.fillRect(2, -18 - bob, 5, 16);
    } else {
      ctx.fillRect(-6, -20, 5, 20);
      ctx.fillRect(2, -20, 5, 20);
    }

    this.drawKatana(state, animTime, attackStage, attackProgress);
    ctx.restore();
  }

  private drawKatana(state: PlayerState, animTime: number, stage: number, progress: number) {
    const ctx = this.ctx;
    let angle = -0.6;
    let reach = 30;

    if (state === 'attack') {
      const p = Math.min(1, progress * 2.4);
      if (stage === 1) angle = -2.2 + p * 2.6;
      else if (stage === 2) angle = 1.6 - p * 2.8;
      else angle = -2.6 + p * 3.4;
      reach = 34 + Math.sin(p * Math.PI) * 18;
    } else if (state === 'parry') {
      angle = -1.3 + Math.sin(animTime * 30) * 0.06;
      reach = 20;
    } else if (state === 'dash') {
      angle = 0.2;
      reach = 42;
    } else {
      angle = -0.6 + Math.sin(animTime * 2) * 0.08;
    }

    ctx.save();
    ctx.translate(8, -30);
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(14, 0, reach + 26, 0);
    grad.addColorStop(0, '#8a8a96');
    grad.addColorStop(0.4, '#e8e8f0');
    grad.addColorStop(1, GOLD);
    ctx.strokeStyle = grad;
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = state === 'attack' || state === 'dash' ? 16 : 6;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(reach + 26, -3);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#3a3a46';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.restore();

    if (state === 'attack') {
      const alpha = Math.max(0, 1 - progress * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeStyle = stage === 3 ? GOLD : CYAN;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 5;
      ctx.beginPath();
      const sweep = stage === 2 ? -1 : 1;
      ctx.arc(8, -30, 46, angle - 1.1 * sweep, angle + 0.35 * sweep, sweep < 0);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawEnemy(e: Enemy, time: number) {
    const ctx = this.ctx;
    ctx.save();
    const flash = e.hitFlash > 0;

    if (e.kind === 'drone') {
      const hover = Math.sin(time * 4 + e.phase) * 3;
      ctx.translate(e.x, e.y + hover);
      ctx.fillStyle = flash ? '#ff5555' : '#16161f';
      ctx.strokeStyle = CYAN;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, e.w / 2, e.h / 2, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = e.attackTimer < 0.4 ? RED : CYAN;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(0,229,255,0.4)';
      ctx.beginPath();
      ctx.moveTo(-e.w / 2 - 6, -2); ctx.lineTo(-e.w / 2 + 2, -2);
      ctx.moveTo(e.w / 2 - 2, -2); ctx.lineTo(e.w / 2 + 6, -2);
      ctx.stroke();
    } else if (e.kind === 'enforcer') {
      ctx.translate(e.x, e.y);
      ctx.scale(e.facing, 1);
      const telegraphing = e.telegraph > 0;
      const telegraphPulse = telegraphing ? Math.abs(Math.sin(time * 20)) : 0;
      ctx.fillStyle = flash ? '#ff5555' : '#1d1d2a';
      ctx.fillRect(-9, -e.h + 10, 18, e.h - 10);
      ctx.fillStyle = flash ? '#ff8888' : '#26263a';
      ctx.fillRect(-8, -e.h, 14, 13);
      ctx.fillStyle = telegraphing ? `rgba(255,42,77,${0.5 + telegraphPulse * 0.5})` : RED;
      ctx.shadowColor = RED; ctx.shadowBlur = telegraphing ? 14 : 6;
      ctx.fillRect(-5, -e.h + 4, 8, 3);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#c0c0cc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(8, -26);
      ctx.lineTo(20, -18 - (telegraphing ? 8 : 0));
      ctx.stroke();
      ctx.strokeStyle = telegraphing ? RED : '#60607a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(20, -18 - (telegraphing ? 8 : 0), 6, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.translate(e.x, e.y);
      const slamGlow = e.attackTimer < 0.5 && e.attackTimer > 0 && Math.abs(e.vx) < 10;
      ctx.fillStyle = flash ? '#ff6666' : '#20202e';
      ctx.fillRect(-e.w / 2, -e.h, e.w, e.h);
      ctx.fillStyle = '#2c2c40';
      ctx.fillRect(-e.w / 2 + 8, -e.h + 12, e.w - 16, 30);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.strokeRect(-e.w / 2, -e.h, e.w, e.h);
      ctx.fillStyle = slamGlow ? RED : CYAN;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 16;
      ctx.fillRect(-12, -e.h + 18, 24, 8);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#14141c';
      ctx.fillRect(-e.w / 2 - 6, -34, 8, 30);
      ctx.fillRect(e.w / 2 - 2, -34, 8, 30);
      if (e.shieldUp) {
        ctx.strokeStyle = `rgba(0,229,255,${0.5 + Math.sin(time * 8) * 0.2})`;
        ctx.shadowColor = CYAN; ctx.shadowBlur = 18;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -e.h / 2, 66, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      const hpFrac = e.hp / e.maxHp;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-40, -e.h - 18, 80, 6);
      ctx.fillStyle = hpFrac > 0.4 ? GOLD : RED;
      ctx.fillRect(-40, -e.h - 18, 80 * hpFrac, 6);
    }
    ctx.restore();
  }

  drawProjectiles(projectiles: Projectile[]) {
    const ctx = this.ctx;
    for (const p of projectiles) {
      const ang = Math.atan2(p.vy, p.vx);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      const col = p.deflectGlow ? GOLD : (p.friendly ? CYAN : RED);
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 14;
      ctx.fillRect(-p.w, -p.h / 2, p.w * 2, p.h);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-p.w * 0.4, -p.h / 4, p.w * 0.8, p.h / 2);
      ctx.restore();
      ctx.shadowBlur = 0;
    }
  }

  drawParticles(particles: Particle[]) {
    const ctx = this.ctx;
    for (const p of particles) {
      const alpha = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 3 * alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.6 - alpha), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        if (p.glow) { ctx.shadowColor = p.color; ctx.shadowBlur = 8; }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawFloatTexts(texts: FloatText[]) {
    const ctx = this.ctx;
    ctx.save();
    ctx.textAlign = 'center';
    for (const t of texts) {
      const alpha = Math.min(1, t.life / t.maxLife * 2);
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${t.size}px "Segoe UI", sans-serif`;
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.lineWidth = 3;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.shadowColor = t.color;
      ctx.shadowBlur = 8;
      ctx.fillText(t.text, t.x, t.y);
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  drawPickups(pickups: Pickup[], time: number) {
    const ctx = this.ctx;
    for (const p of pickups) {
      const bob = Math.sin(time * 3 + p.bob) * 4;
      ctx.save();
      ctx.translate(p.x, p.y + bob);
      if (p.kind === 'chip') {
        ctx.rotate(time * 1.6 + p.bob);
        ctx.fillStyle = GOLD;
        ctx.shadowColor = GOLD;
        ctx.shadowBlur = 14;
        ctx.fillRect(-6, -6, 12, 12);
        ctx.fillStyle = '#7a5c00';
        ctx.fillRect(-3, -3, 6, 6);
      } else {
        ctx.fillStyle = GREEN;
        ctx.shadowColor = GREEN;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, 7 + Math.sin(time * 5 + p.bob) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0a3a1a';
        ctx.fillRect(-4, -1.5, 8, 3);
        ctx.fillRect(-1.5, -4, 3, 8);
      }
      ctx.restore();
      ctx.shadowBlur = 0;
    }
  }

  drawAfterimages(af: Afterimage[]) {
    const ctx = this.ctx;
    for (const a of af) {
      const alpha = a.life / a.maxLife * 0.35;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(a.x, a.y);
      ctx.scale(a.facing, 1);
      ctx.fillStyle = CYAN;
      ctx.fillRect(-9, -50, 18, 50);
      ctx.restore();
    }
  }

  drawScanlines(w: number, h: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = '#000';
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    ctx.restore();
  }

  drawVignette(w: number, h: number, intensity: number) {
    const ctx = this.ctx;
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.4, w / 2, h / 2, h * 0.9);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${0.5 + intensity * 0.4})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  drawUltFlash(w: number, h: number, alpha: number) {
    if (alpha <= 0) return;
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    this.ctx.fillStyle = '#e8e8ff';
    this.ctx.fillRect(0, 0, w, h);
    this.ctx.restore();
  }
}
