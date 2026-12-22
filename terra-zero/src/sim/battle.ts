import { OBSTACLES, RULES, TICK, WORLD } from "./config";
import { Grid } from "./grid";
import { createRng } from "./rng";
import type { BattleSetup, Faction, SimEvent, Unit } from "./types";

const RETARGET_TICKS = 10;

export class BattleSim {
  readonly units: Unit[] = [];
  readonly alive: [number, number];
  winner: Faction | "draw" | null = null;
  tick = 0;
  /** eventos do último passo */
  readonly events: SimEvent[] = [];
  private rng: () => number;
  private grid = new Grid();

  constructor(readonly setup: BattleSetup) {
    this.rng = createRng(setup.seed);
    this.alive = [setup.perSide, setup.perSide];
    this.deploy(0);
    this.deploy(1);
  }

  private deploy(faction: Faction): void {
    const n = this.setup.perSide;
    const rows = Math.min(n, 22, Math.max(5, Math.ceil(Math.sqrt(n * 2.2))));
    const gapX = 50;
    const gapY = 56;
    for (let i = 0; i < n; i++) {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const depth = 700 - col * gapX + (this.rng() - 0.5) * 12;
      this.units.push({
        id: this.units.length,
        faction,
        x: faction === 0 ? depth : WORLD.width - depth,
        y: WORLD.height / 2 + (row - (rows - 1) / 2) * gapY + (this.rng() - 0.5) * 12,
        hp: RULES.maxHp,
        action: "idle",
        time: this.rng(),
        facing: faction === 0 ? "right" : "left",
        turning: 0,
        hurt: 0,
        cooldown: this.rng() * 0.3,
        spinCooldown: this.range(RULES.spinCooldown),
        target: null,
        hitDone: false,
        side: this.rng() < 0.5 ? 1 : -1,
      });
    }
  }

  private range([min, max]: readonly [number, number]): number {
    return min + this.rng() * (max - min);
  }

  /** Avança um passo fixo de simulação. */
  step(): void {
    this.tick++;
    this.events.length = 0;
    this.grid.rebuild(this.units);
    // A ordem alterna a cada passo para nenhuma facção atacar sempre primeiro.
    const n = this.units.length;
    for (let i = 0; i < n; i++) this.update(this.units[this.tick % 2 ? i : n - 1 - i]);
    for (const u of this.units) if (u.action !== "dead") this.separate(u);
    if (this.winner === null) {
      const [blue, red] = this.alive;
      if (!blue && !red) this.winner = "draw";
      else if (!blue) this.winner = 1;
      else if (!red) this.winner = 0;
    }
  }

  private update(u: Unit): void {
    u.time += TICK;
    u.hurt = Math.max(0, u.hurt - TICK);
    u.turning = Math.max(0, u.turning - TICK);
    if (u.action === "dead") return;
    u.cooldown = Math.max(0, u.cooldown - TICK);
    u.spinCooldown = Math.max(0, u.spinCooldown - TICK);

    if (u.action === "attack") return this.updateAttack(u);
    if (u.action === "spin") return this.updateSpin(u);

    if (!u.target || u.target.action === "dead" || (this.tick + u.id) % RETARGET_TICKS === 0) {
      u.target = this.findEnemy(u);
    }
    const t = u.target;
    if (!t) return this.setAction(u, "idle");

    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy);

    if (u.spinCooldown === 0 && dist <= RULES.spinRadius && this.countEnemies(u, RULES.spinRadius) >= RULES.spinMinEnemies) {
      u.spinCooldown = this.range(RULES.spinCooldown);
      u.hitDone = false;
      this.events.push({ type: "spin", x: u.x });
      return this.setAction(u, "spin");
    }
    if (dist <= RULES.attackRange) {
      this.face(u, dx, dy);
      if (u.cooldown > 0) return this.setAction(u, "idle");
      u.hitDone = false;
      this.events.push({ type: "swing", x: u.x });
      return this.setAction(u, "attack");
    }
    this.walk(u, dx / dist, dy / dist);
  }

  private updateAttack(u: Unit): void {
    if (!u.hitDone && u.time >= RULES.windup) {
      u.hitDone = true;
      const t = u.target;
      if (t && t.action !== "dead" && Math.hypot(t.x - u.x, t.y - u.y) <= RULES.attackRange + 10) {
        this.damage(t, this.range(RULES.damage), u);
      }
    }
    if (u.time >= RULES.windup + RULES.strike + RULES.recover) {
      u.cooldown = this.range(RULES.cooldown);
      this.setAction(u, "idle");
    }
  }

  private updateSpin(u: Unit): void {
    if (!u.hitDone && u.time >= RULES.spinHitAt) {
      u.hitDone = true;
      this.grid.forEachNear(u.x, u.y, RULES.spinRadius, (o) => {
        if (o.faction !== u.faction && o.action !== "dead" && Math.hypot(o.x - u.x, o.y - u.y) <= RULES.spinRadius) {
          this.damage(o, this.range(RULES.spinDamage), u);
        }
      });
    }
    if (u.time >= RULES.spinDuration) {
      u.cooldown = this.range(RULES.cooldown) + 0.2;
      this.setAction(u, "idle");
    }
  }

  private damage(target: Unit, amount: number, from: Unit): void {
    target.hp -= amount;
    target.hurt = RULES.hurtTime;
    this.events.push({ type: "hit", x: target.x });
    const d = Math.hypot(target.x - from.x, target.y - from.y) || 1;
    target.x += ((target.x - from.x) / d) * RULES.knockback;
    target.y += ((target.y - from.y) / d) * RULES.knockback;
    if (target.hp <= 0) {
      target.hp = 0;
      target.target = null;
      this.setAction(target, "dead");
      this.alive[target.faction]--;
      this.events.push({ type: "death", x: target.x });
    }
  }

  private setAction(u: Unit, action: Unit["action"]): void {
    if (u.action === action) return;
    u.action = action;
    u.time = 0;
  }

  private face(u: Unit, dx: number, dy: number): void {
    let next = u.facing;
    if (dy < -Math.abs(dx) * 1.8) next = "up";
    else if (Math.abs(dx) > 6 || u.facing === "up") next = dx < 0 ? "left" : "right";
    if (next !== u.facing) {
      u.facing = next;
      u.turning = 0.14;
    }
  }

  private walk(u: Unit, dirX: number, dirY: number): void {
    // Contorna obstáculos deslizando pela tangente quando eles estão à frente.
    for (const o of OBSTACLES) {
      const ox = o.x - u.x;
      const oy = (o.y - u.y) / o.flat;
      const d = Math.hypot(ox, oy);
      if (d > o.r + 55 || ox * dirX + oy * dirY <= 0) continue;
      const cross = dirX * oy - dirY * ox;
      const side = Math.abs(cross) < o.r * 0.25 ? u.side : cross > 0 ? -1 : 1;
      dirX = (-oy / d) * side;
      dirY = (ox / d) * side;
      break;
    }
    u.x += dirX * RULES.speed * TICK;
    u.y += dirY * RULES.speed * TICK;
    this.face(u, dirX, dirY);
    this.setAction(u, "walk");
  }

  private separate(u: Unit): void {
    const min = RULES.radius * 2;
    this.grid.forEachNear(u.x, u.y, min, (o) => {
      if (o.id <= u.id || o.action === "dead") return;
      const dx = o.x - u.x;
      const dy = o.y - u.y;
      const d = Math.hypot(dx, dy);
      if (d >= min) return;
      const push = (min - d) * 0.25;
      const nx = d ? dx / d : 1;
      const ny = d ? dy / d : 0;
      u.x -= nx * push;
      u.y -= ny * push;
      o.x += nx * push;
      o.y += ny * push;
    });
    for (const o of OBSTACLES) {
      const dx = u.x - o.x;
      const dy = (u.y - o.y) / o.flat;
      const d = Math.hypot(dx, dy);
      const limit = o.r + RULES.radius;
      if (d < limit && d > 0) {
        u.x = o.x + (dx / d) * limit;
        u.y = o.y + (dy / d) * limit * o.flat;
      }
    }
    u.x = Math.max(80, Math.min(WORLD.width - 80, u.x));
    u.y = Math.max(110, Math.min(WORLD.height - 70, u.y));
  }

  private countEnemies(u: Unit, radius: number): number {
    let n = 0;
    this.grid.forEachNear(u.x, u.y, radius, (o) => {
      if (o.faction !== u.faction && o.action !== "dead" && Math.hypot(o.x - u.x, o.y - u.y) <= radius) n++;
    });
    return n;
  }

  /** Busca primeiro na vizinhança; só varre o campo inteiro se não houver ninguém perto. */
  private findEnemy(u: Unit): Unit | null {
    let best: Unit | null = null;
    let bestD = Infinity;
    const consider = (o: Unit) => {
      if (o.faction === u.faction || o.action === "dead") return;
      const d = (o.x - u.x) ** 2 + (o.y - u.y) ** 2;
      if (d < bestD) {
        best = o;
        bestD = d;
      }
    };
    this.grid.forEachNear(u.x, u.y, 160, consider);
    if (!best) for (const o of this.units) consider(o);
    return best;
  }
}
