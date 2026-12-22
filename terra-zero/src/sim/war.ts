/**
 * Guerra em grande escala: o combate é calculado por regimento, não por soldado.
 * 500 regimentos de 1.000 homens por lado = 1.000.000 de soldados.
 */
import { createRng } from "./rng";
import type { Faction } from "./types";

export const WAR = {
  width: 80000,
  height: 40000,
  tick: 1 / 10,
  perRegiment: 1000,
  columns: 20,
  rows: 25,
  /** formação de um regimento: 40 fileiras de profundidade por 25 de frente */
  files: 40,
  ranks: 25,
  gapX: 40,
  gapY: 48,
  speed: 550,
  /** distância entre centros em que dois regimentos se enfrentam */
  contact: 1750,
  killsPerSecond: 34,
  /** abaixo disso o regimento debanda */
  rout: 60,
} as const;

/** achata o eixo y, porque a formação é mais larga que alta */
const FLAT = WAR.files / WAR.ranks / (WAR.gapY / WAR.gapX);

export interface Regiment {
  id: number;
  faction: Faction;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  strength: number;
  state: "march" | "fight" | "wait" | "gone";
  target: Regiment | null;
}

export class WarSim {
  readonly regiments: Regiment[] = [];
  readonly alive: [number, number] = [0, 0];
  winner: Faction | "draw" | null = null;
  tick = 0;
  private rng: () => number;

  constructor(seed: number) {
    this.rng = createRng(seed);
    for (const faction of [0, 1] as const) {
      for (let c = 0; c < WAR.columns; c++) {
        for (let r = 0; r < WAR.rows; r++) {
          const depth = WAR.width / 2 - 2600 - c * 1750;
          const x = faction === 0 ? depth : WAR.width - depth;
          const y = WAR.height / 2 + (r - (WAR.rows - 1) / 2) * 1400;
          this.regiments.push({
            id: this.regiments.length,
            faction,
            x,
            y,
            prevX: x,
            prevY: y,
            strength: WAR.perRegiment,
            state: "wait",
            target: null,
          });
          this.alive[faction] += WAR.perRegiment;
        }
      }
    }
  }

  step(): void {
    this.tick++;
    const all = this.regiments;
    for (const a of all) {
      a.prevX = a.x;
      a.prevY = a.y;
      if (a.state === "gone") continue;
      if (!a.target || a.target.state === "gone" || (this.tick + a.id) % 15 === 0) a.target = this.nearestEnemy(a);
    }
    // Os golpes de um passo são aplicados juntos, para nenhum lado bater primeiro.
    const losses = new Array<number>(all.length).fill(0);
    for (const a of all) {
      const t = a.target;
      if (a.state === "gone" || !t) continue;
      const dx = t.x - a.x;
      const dy = t.y - a.y;
      const d = Math.hypot(dx, dy * FLAT);
      if (d <= WAR.contact + 60) {
        a.state = "fight";
        const front = Math.min(1, a.strength / 400);
        losses[t.id] += WAR.killsPerSecond * WAR.tick * front * (0.5 + this.rng());
      } else {
        a.state = "march";
        const len = Math.hypot(dx, dy) || 1;
        a.x += (dx / len) * WAR.speed * WAR.tick;
        a.y += (dy / len) * WAR.speed * WAR.tick;
      }
    }
    this.separate();
    for (const a of all) {
      if (a.state === "gone" || !losses[a.id]) continue;
      // parte inteira fixa e a fração sorteada, para perder soldados inteiros
      let lost = Math.floor(losses[a.id]) + (this.rng() < losses[a.id] % 1 ? 1 : 0);
      lost = Math.min(lost, a.strength);
      a.strength -= lost;
      this.alive[a.faction] -= lost;
      if (a.strength <= WAR.rout) {
        this.alive[a.faction] -= a.strength;
        a.strength = 0;
        a.state = "gone";
      }
    }
    if (this.winner === null) {
      const [blue, red] = this.alive;
      if (!blue && !red) this.winner = "draw";
      else if (!blue) this.winner = 1;
      else if (!red) this.winner = 0;
    }
  }

  private nearestEnemy(a: Regiment): Regiment | null {
    let best: Regiment | null = null;
    let bestD = Infinity;
    for (const b of this.regiments) {
      if (b.faction === a.faction || b.state === "gone") continue;
      const d = (b.x - a.x) ** 2 + ((b.y - a.y) * FLAT) ** 2;
      if (d < bestD) {
        best = b;
        bestD = d;
      }
    }
    return best;
  }

  /** Impede que formações se atravessem. Ordena por x para comparar só as próximas. */
  private separate(): void {
    const list = this.regiments.filter((r) => r.state !== "gone").sort((a, b) => a.x - b.x || a.id - b.id);
    const min = WAR.contact - 100;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length && list[j].x - a.x < min; j++) {
        const b = list[j];
        const dx = b.x - a.x;
        const dy = (b.y - a.y) * FLAT;
        const d = Math.hypot(dx, dy) || 1;
        if (d >= min) continue;
        const push = ((min - d) * 0.2) / d;
        a.x -= dx * push;
        a.y -= (dy * push) / FLAT;
        b.x += dx * push;
        b.y += (dy * push) / FLAT;
      }
    }
  }
}
