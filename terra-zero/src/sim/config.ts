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

export type PropKind =
  | "fountain" | "bandstand" | "wreck" | "car2" | "rubble" | "bricks" | "bench" | "bench2" | "palm" | "palm2"
  | "boulder" | "rocks" | "wall" | "brickwall" | "bin" | "tin" | "fence" | "ipe" | "oak" | "tree" | "bush"
  | "pebbles" | "slab" | "grass";

export interface Obstacle {
  kind: PropKind;
  x: number;
  y: number;
  /** meia largura da base */
  r: number;
  /** profundidade da base em relação à largura (a câmera inclinada achata o círculo) */
  flat: number;
  /** espelha o desenho */
  flip?: boolean;
}

/** Um obstáculo de cada lado; `other` troca o desenho da direita sem mudar a colisão. */
const pair = (kind: PropKind, x: number, y: number, r: number, flat: number, other: PropKind = kind): Obstacle[] => [
  { kind, x, y, r, flat },
  { kind: other, x: WORLD.width - x, y, r, flat, flip: true },
];

/** Praça abandonada, simétrica para nenhum lado levar vantagem. */
export const OBSTACLES: readonly Obstacle[] = [
  { kind: "fountain", x: 1200, y: 830, r: 105, flat: 0.65 },
  { kind: "bandstand", x: 1200, y: 340, r: 112, flat: 0.62 },
  ...pair("wreck", 910, 1310, 74, 0.6, "car2"),
  ...pair("rubble", 890, 510, 62, 0.6, "bricks"),
  ...pair("bench", 850, 1050, 42, 0.5, "bench2"),
  ...pair("boulder", 970, 210, 68, 0.6),
  ...pair("brickwall", 1070, 1490, 82, 0.35),
  ...pair("wall", 170, 650, 74, 0.35),
  ...pair("rocks", 170, 420, 60, 0.6),
  ...pair("bin", 180, 920, 45, 0.6),
  ...pair("tin", 180, 1120, 72, 0.3),
  ...pair("fence", 700, 1520, 76, 0.35),
  ...pair("ipe", 270, 260, 30, 0.6),
  ...pair("palm", 620, 250, 18, 0.7, "palm2"),
  ...pair("tree", 860, 250, 22, 0.6),
  ...pair("oak", 270, 1470, 34, 0.6),
];

/** Enfeites rasteiros: não bloqueiam ninguém. `flat: 0` marca o que fica sempre sob os soldados. */
export const DECOR: readonly Obstacle[] = [
  ...pair("slab", 1050, 1180, 0, 0),
  ...pair("pebbles", 760, 420, 0, 0),
  ...pair("pebbles", 1010, 900, 0, 0),
  ...pair("bush", 130, 250, 0, 1),
  ...pair("bush", 470, 1520, 0, 1),
  ...pair("grass", 450, 180, 0, 1),
  ...pair("grass", 130, 1330, 0, 1),
  ...pair("grass", 880, 1540, 0, 1),
];
