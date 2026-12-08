import type { Enemy, EnemyKind } from './types';

export function spawnEnemy(kind: EnemyKind, x: number, y: number): Enemy {
  const base: Enemy = {
    kind, x, y, w: 36, h: 40, dead: false,
    hp: 60, maxHp: 60, facing: -1, vx: 0, vy: 0,
    hitFlash: 0, attackTimer: 0, telegraph: 0, stunTimer: 0,
    anchorX: x, patrolDir: -1, phase: Math.random() * Math.PI * 2,
    shieldUp: false, burstShots: 0, burstTimer: 0,
  };
  if (kind === 'drone') {
    base.w = 40; base.h = 28; base.hp = 40; base.maxHp = 40;
  } else if (kind === 'enforcer') {
    base.w = 34; base.h = 52; base.hp = 80; base.maxHp = 80;
  } else if (kind === 'boss') {
    base.w = 90; base.h = 110; base.hp = 900; base.maxHp = 900;
  }
  return base;
}

export function updateEnemy(e: Enemy, dt: number, playerX: number, playerY: number, callbacks: {
  onShoot: (e: Enemy, tx: number, ty: number) => void;
  onSlam: (e: Enemy) => void;
  onMelee: (e: Enemy) => void;
}) {
  if (e.hitFlash > 0) e.hitFlash -= dt;
  if (e.stunTimer > 0) { e.stunTimer -= dt; return; }
  e.phase += dt;

  const distX = playerX - e.x;
  const distY = playerY - e.y;

  if (e.kind === 'drone') {
    e.attackTimer -= dt;
    const targetY = playerY - 140 + Math.sin(e.phase * 2) * 30;
    e.vy += (targetY - e.y) * 1.4 * dt * 3;
    e.vy *= 0.94;
    e.y += e.vy * dt;
    const targetX = distX > 0 ? playerX - 240 : playerX + 240;
    e.vx += ((targetX - e.x) * 0.6 - e.vx) * dt * 2;
    e.x += e.vx * dt;
    e.facing = distX > 0 ? 1 : -1;
    if (e.attackTimer <= 0) {
      e.attackTimer = 2;
      callbacks.onShoot(e, playerX, playerY - 26);
    }
  } else if (e.kind === 'enforcer') {
    e.attackTimer -= dt;
    if (e.telegraph > 0) {
      e.telegraph -= dt;
      if (e.telegraph <= 0) {
        e.attackTimer = 1.4;
        callbacks.onMelee(e);
      }
      return;
    }
    if (Math.abs(distX) < 90 && Math.abs(distY) < 70 && e.attackTimer <= 0) {
      e.telegraph = 0.55;
      e.facing = distX > 0 ? 1 : -1;
    } else if (e.attackTimer <= 0) {
      const speed = 70;
      if (Math.abs(e.x - e.anchorX) > 120) e.patrolDir = (e.anchorX > e.x ? 1 : -1) as typeof e.patrolDir;
      if (Math.abs(distX) < 420) e.patrolDir = (distX > 0 ? 1 : -1) as typeof e.patrolDir;
      e.vx = e.patrolDir * speed;
      e.x += e.vx * dt;
      e.facing = e.patrolDir;
    }
  } else if (e.kind === 'boss') {
    e.attackTimer -= dt;
    e.facing = distX > 0 ? 1 : -1;
    e.shieldUp = e.attackTimer > 1.2 && Math.abs(distX) > 200;

    if (e.burstShots > 0) {
      e.burstTimer -= dt;
      if (e.burstTimer <= 0) {
        e.burstTimer = 0.13;
        e.burstShots--;
        callbacks.onShoot(e, playerX, playerY - 26);
      }
      return;
    }

    if (e.attackTimer <= 0) {
      const roll = Math.random();
      if (roll < 0.4 && Math.abs(distX) < 180) {
        e.attackTimer = 2.2;
        callbacks.onSlam(e);
      } else {
        e.attackTimer = 2.4;
        e.burstShots = 6;
        e.burstTimer = 0;
      }
    } else {
      const targetX = distX > 0 ? playerX - 170 : playerX + 170;
      e.vx += ((targetX - e.x) * 1.2 - e.vx) * dt * 2;
      e.x += e.vx * dt;
    }
  }
}
