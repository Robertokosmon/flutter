export const WORLD = { width: 2400, height: 1500 } as const;
export const TICK = 1 / 30;

export const RULES = {
  maxHp: 100,
  radius: 19,
  speed: 68,
  attackRange: 48,
  damage: [11, 19] as const,
  windup: 0.22,
  strike: 0.14,
  recover: 0.34,
  cooldown: [0.15, 0.45] as const,
  spinDuration: 0.6,
  spinHitAt: 0.3,
  spinRadius: 64,
  spinDamage: [14, 22] as const,
  spinCooldown: [5, 9] as const,
  spinMinEnemies: 3,
  hurtTime: 0.14,
  knockback: 5,
  deathTime: 1.6,
} as const;

export interface Obstacle {
  kind: "fountain" | "bandstand" | "wreck" | "rubble" | "palm";
  x: number;
  y: number;
  r: number;
}

/** Praça abandonada: chafariz seco no centro, coreto, palmeiras e sucata. */
export const OBSTACLES: readonly Obstacle[] = [
  { kind: "fountain", x: 1200, y: 750, r: 92 },
  { kind: "bandstand", x: 1200, y: 290, r: 80 },
  { kind: "wreck", x: 950, y: 1150, r: 52 },
  { kind: "wreck", x: 1460, y: 1185, r: 52 },
  { kind: "rubble", x: 900, y: 430, r: 42 },
  { kind: "rubble", x: 1520, y: 470, r: 42 },
  { kind: "palm", x: 560, y: 190, r: 18 },
  { kind: "palm", x: 820, y: 190, r: 18 },
  { kind: "palm", x: 1580, y: 190, r: 18 },
  { kind: "palm", x: 1840, y: 190, r: 18 },
  { kind: "palm", x: 560, y: 1330, r: 18 },
  { kind: "palm", x: 820, y: 1330, r: 18 },
  { kind: "palm", x: 1580, y: 1330, r: 18 },
  { kind: "palm", x: 1840, y: 1330, r: 18 },
];
