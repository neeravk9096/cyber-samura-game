export interface Vec2 {
  x: number;
  y: number;
}

export type Facing = 1 | -1;

export type PlayerState = 'idle' | 'run' | 'jump' | 'fall' | 'dash' | 'attack' | 'parry';

export interface Entity {
  x: number;
  y: number;
  w: number;
  h: number;
  dead?: boolean;
}

export type EnemyKind = 'drone' | 'enforcer' | 'boss';

export interface Enemy extends Entity {
  kind: EnemyKind;
  hp: number;
  maxHp: number;
  facing: Facing;
  vx: number;
  vy: number;
  hitFlash: number;
  attackTimer: number;
  telegraph: number;
  stunTimer: number;
  anchorX: number;
  patrolDir: Facing;
  phase: number;
  shieldUp: boolean;
  burstShots: number;
  burstTimer: number;
}

export interface Projectile extends Entity {
  vx: number;
  vy: number;
  friendly: boolean;
  life: number;
  deflectGlow?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  glow?: boolean;
  ring?: boolean;
}

export interface FloatText {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  size: number;
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay?: boolean;
}

export interface Pickup extends Entity {
  kind: 'chip' | 'health';
  bob: number;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: Facing;
  life: number;
  maxLife: number;
}

export type GameState = 'start' | 'playing' | 'paused' | 'gameover' | 'victory';

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  energy: number;
  dashCooldown: number;
  dashCooldownMax: number;
  score: number;
  combo: number;
  comboMult: number;
  highScore: number;
  wave: number;
  enemiesLeft: number;
  ultActive: boolean;
}

export interface GameStats {
  score: number;
  enemiesSlain: number;
  maxCombo: number;
}
