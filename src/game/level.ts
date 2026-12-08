import type { Platform, EnemyKind } from './types';

export const WORLD_WIDTH = 3400;
export const WORLD_HEIGHT = 720;

export const platforms: Platform[] = [
  { x: -200, y: 660, w: WORLD_WIDTH + 400, h: 60 },
  { x: 260, y: 520, w: 220, h: 16, oneWay: true },
  { x: 580, y: 420, w: 200, h: 16, oneWay: true },
  { x: 860, y: 330, w: 180, h: 16, oneWay: true },
  { x: 1150, y: 480, w: 260, h: 16, oneWay: true },
  { x: 1500, y: 380, w: 220, h: 16, oneWay: true },
  { x: 1800, y: 540, w: 300, h: 16, oneWay: true },
  { x: 2200, y: 440, w: 200, h: 16, oneWay: true },
  { x: 2480, y: 330, w: 200, h: 16, oneWay: true },
  { x: 2760, y: 480, w: 260, h: 16, oneWay: true },
  { x: 3080, y: 560, w: 340, h: 16 },
  { x: 1180, y: 660, w: 2, h: 0 },
];

export interface WaveSpawn { kind: EnemyKind; x: number; y: number }

export function buildWaves(): WaveSpawn[][] {
  return [
    [
      { kind: 'enforcer', x: 700, y: 660 },
      { kind: 'enforcer', x: 1000, y: 660 },
      { kind: 'drone', x: 900, y: 300 },
    ],
    [
      { kind: 'enforcer', x: 1400, y: 660 },
      { kind: 'drone', x: 1600, y: 260 },
      { kind: 'drone', x: 1200, y: 320 },
      { kind: 'enforcer', x: 1900, y: 660 },
    ],
    [
      { kind: 'boss', x: 2900, y: 560 },
      { kind: 'drone', x: 2500, y: 280 },
      { kind: 'drone', x: 3100, y: 260 },
    ],
  ];
}

export function buildChips(): { x: number; y: number }[] {
  return [
    { x: 370, y: 470 }, { x: 680, y: 370 }, { x: 950, y: 280 },
    { x: 1280, y: 430 }, { x: 1610, y: 330 }, { x: 1950, y: 490 },
    { x: 2300, y: 390 }, { x: 2580, y: 280 }, { x: 2890, y: 430 },
    { x: 3200, y: 510 },
  ];
}
