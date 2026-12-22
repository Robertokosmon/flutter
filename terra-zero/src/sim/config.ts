export const WORLD = { width: 2400, height: 1600 } as const;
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
  kind: "fountain" | "bandstand" | "wreck" | "rubble" | "palm" | "bench";
  x: number;
  y: number;
  /** meia largura da base */
  r: number;
  /** profundidade da base em relação à largura (a câmera inclinada achata o círculo) */
  flat: number;
  /** espelha o desenho */
  flip?: boolean;
}

const pair = (kind: Obstacle["kind"], x: number, y: number, r: number, flat: number): Obstacle[] => [
  { kind, x, y, r, flat },
  { kind, x: WORLD.width - x, y, r, flat, flip: true },
];

/** Praça abandonada, simétrica para nenhum lado levar vantagem. */
export const OBSTACLES: readonly Obstacle[] = [
  { kind: "fountain", x: 1200, y: 830, r: 105, flat: 0.65 },
  { kind: "bandstand", x: 1200, y: 340, r: 112, flat: 0.62 },
  ...pair("wreck", 910, 1310, 74, 0.6),
  ...pair("rubble", 890, 510, 62, 0.6),
  ...pair("bench", 850, 1050, 42, 0.5),
  ...pair("palm", 520, 270, 18, 0.7),
  ...pair("palm", 830, 270, 18, 0.7),
  ...pair("palm", 520, 1480, 18, 0.7),
  ...pair("palm", 830, 1480, 18, 0.7),
];
