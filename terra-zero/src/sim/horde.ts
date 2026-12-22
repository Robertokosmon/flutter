/**
 * Guerra com 1.000.000 de soldados individuais, com as mesmas regras da batalha da praça:
 * 100 de vida, golpe com preparação e recuperação, golpe giratório, reação ao dano,
 * virada de direção, queda e a mesma velocidade de marcha.
 *
 * Para caber no navegador, cada soldado ocupa uma célula e tudo fica em vetores tipados.
 */
import { RULES, type PropKind } from "./config";
import { createRng } from "./rng";

export const HORDE = {
  columns: 2000,
  rows: 1200,
  /** tamanho de uma célula em unidades do mundo */
  cell: 44,
  perSide: 500_000,
  tick: 1 / 10,
  /** passos de simulação para andar uma célula (reto e na diagonal): cerca de 70 por segundo */
  stepTicks: [6, 9],
} as const;

const ticks = (seconds: number) => Math.max(1, Math.round(seconds / HORDE.tick));
const HIT_AT = ticks(RULES.windup);
const ATTACK_TICKS = ticks(RULES.windup + RULES.strike + RULES.recover);
const SPIN_TICKS = ticks(RULES.spinDuration);
const SPIN_HIT_AT = ticks(RULES.spinHitAt);
export const DEATH_TICKS = 15;

export const ACTION = { idle: 0, walk: 1, attack: 2, spin: 3, dead: 4 } as const;
export const FACING = ["right", "left", "up"] as const;
/** deslocamentos das 8 direções, em sentido horário a partir do leste */
export const DX = [1, 1, 0, -1, -1, -1, 0, 1] as const;
export const DY = [0, 1, 1, 1, 0, -1, -1, -1] as const;

/**
 * Retrato de uma célula (32 bits). 0 = vazia.
 * 0-1 facção+1 · 2-4 ação · 5-8 passos na ação · 9-10 lado · 11 virando · 12 ferido
 * · 13-16 direção do passo+1 · 17-21 vida · 22-24 variação da animação
 */
export function decode(c: number) {
  return {
    side: (c & 3) - 1,
    action: (c >> 2) & 7,
    time: (c >> 5) & 15,
    facing: (c >> 9) & 3,
    turning: (c >> 11) & 1,
    hurt: (c >> 12) & 1,
    moved: (c >> 13) & 15,
    hp: (((c >> 17) & 31) / 31) * RULES.maxHp,
    phase: (c >> 22) & 7,
  };
}

export interface HordeProp {
  kind: PropKind;
  /** posição em células */
  x: number;
  y: number;
  flip: boolean;
}

/** [meia largura, meia altura] da base de cada objeto, em células */
const FOOTPRINT: Partial<Record<PropKind, [number, number]>> = {
  fountain: [2.4, 1.6], bandstand: [2.6, 1.6], wreck: [1.7, 1], car2: [1.7, 1], rubble: [1.4, 0.9],
  bricks: [1.4, 0.9], bench: [1, 0.6], bench2: [1, 0.6], boulder: [1.6, 1], rocks: [1.4, 0.9],
  wall: [1.7, 0.6], brickwall: [1.8, 0.6], bin: [1, 0.7], tin: [1.6, 0.5], fence: [1.7, 0.6],
  ipe: [0.7, 0.5], oak: [0.8, 0.5], tree: [0.6, 0.5], palm: [0.5, 0.4], palm2: [0.5, 0.4],
};

/** Cenário espalhado pelo mapa, espelhado para os dois lados terem o mesmo terreno. */
function scatter(): HordeProp[] {
  const rng = createRng(1842);
  const kinds = Object.keys(FOOTPRINT) as PropKind[];
  const gap = 15;
  const middle = HORDE.columns / 2;
  const props: HordeProp[] = [
    { kind: "fountain", x: middle - 0.5, y: HORDE.rows / 2, flip: false },
    { kind: "bandstand", x: middle - 0.5, y: HORDE.rows / 2 - 13, flip: false },
  ];
  for (let y = 12; y < HORDE.rows - 8; y += gap) {
    for (let x = 12; x < middle - 6; x += gap) {
      if (rng() < 0.35) continue;
      const kind = kinds[(rng() * kinds.length) | 0];
      const px = Math.round(x + (rng() - 0.5) * 9);
      const py = Math.round(y + (rng() - 0.5) * 9);
      if (Math.abs(px - middle) < 10 && Math.abs(py - HORDE.rows / 2) < 22) continue;
      props.push({ kind, x: px, y: py, flip: false }, { kind, x: HORDE.columns - 1 - px, y: py, flip: true });
    }
  }
  return props.sort((a, b) => a.y - b.y);
}

export const PROPS: readonly HordeProp[] = scatter();

const BLOCK = 10;
const BW = HORDE.columns / BLOCK;
const BH = HORDE.rows / BLOCK;
const WALL = -2;
const EMPTY = -1;

export class Horde {
  readonly total: number;
  readonly alive: [number, number];
  winner: 0 | 1 | "draw" | null = null;
  tick = 0;
  fighting = 0;

  private x: Int16Array;
  private y: Int16Array;
  private hp: Uint8Array;
  /** 0 azul, 1 vermelha */
  private side: Uint8Array;
  private action: Uint8Array;
  /** passos desde o início da ação */
  private time: Uint8Array;
  private cooldown: Uint8Array;
  private spinCooldown: Uint8Array;
  private hurt: Uint8Array;
  private turning: Uint8Array;
  private facing: Uint8Array;
  /** direção do passo atual + 1 */
  private moved: Uint8Array;
  private target: Int32Array;
  /** índice do soldado em cada célula */
  private grid = new Int32Array(HORDE.columns * HORDE.rows).fill(EMPTY);
  /** quem caiu em cada célula: passo da queda * 4 + facção + 1 */
  private corpses = new Int32Array(HORDE.columns * HORDE.rows);
  private fallen: number[] = [];
  private order: Int32Array;
  private count: number;
  private state: number;
  /** distância (em blocos) até os soldados de cada facção */
  private distance = [new Int16Array(BW * BH), new Int16Array(BW * BH)];
  private queue = new Int32Array(BW * BH);
  /** direção de marcha de cada bloco, por facção de quem marcha; -1 = inimigo no próprio bloco */
  private flow = [new Int8Array(BW * BH), new Int8Array(BW * BH)];

  constructor(seed: number, perSide: number = HORDE.perSide) {
    this.state = seed >>> 0 || 1;
    this.total = perSide * 2;
    this.alive = [perSide, perSide];
    const n = this.total;
    this.x = new Int16Array(n);
    this.y = new Int16Array(n);
    this.hp = new Uint8Array(n).fill(RULES.maxHp);
    this.side = new Uint8Array(n);
    this.action = new Uint8Array(n);
    this.time = new Uint8Array(n);
    this.cooldown = new Uint8Array(n);
    this.spinCooldown = new Uint8Array(n);
    this.hurt = new Uint8Array(n);
    this.turning = new Uint8Array(n);
    this.facing = new Uint8Array(n);
    this.moved = new Uint8Array(n);
    this.target = new Int32Array(n);
    this.order = Int32Array.from({ length: n }, (_, i) => i);
    this.count = n;
    this.buildTerrain();
    this.deploy(perSide);
    this.updateDistances();
  }

  /** xorshift32 */
  private random(): number {
    let s = this.state;
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    this.state = s >>> 0;
    return this.state / 4294967296;
  }

  private between(min: number, max: number): number {
    return min + this.random() * (max - min);
  }

  private buildTerrain(): void {
    for (const p of PROPS) {
      const [rx, ry] = FOOTPRINT[p.kind]!;
      for (let y = Math.ceil(p.y - ry); y <= p.y + ry; y++) {
        for (let x = Math.ceil(p.x - rx); x <= p.x + rx; x++) {
          if (x < 0 || y < 0 || x >= HORDE.columns || y >= HORDE.rows) continue;
          if (((x - p.x) / rx) ** 2 + ((y - p.y) / ry) ** 2 <= 1) this.grid[y * HORDE.columns + x] = WALL;
        }
      }
    }
  }

  /** Metade das células ocupadas, a partir da frente; o mesmo sorteio vale para os dois lados. */
  private deploy(perSide: number): void {
    const front = 12;
    const rows = perSide >= 100_000 ? HORDE.rows - 40 : Math.ceil(Math.sqrt(perSide * 4));
    const top = (HORDE.rows - rows) >> 1;
    let placed = 0;
    for (let column = 0; placed < perSide; column++) {
      const bx = HORDE.columns / 2 - front - column;
      if (bx < 0) throw new Error("tropa grande demais para o mapa");
      for (let row = 0; row < rows && placed < perSide; row++) {
        if (this.random() < 0.5) continue;
        const y = top + row;
        const rx = HORDE.columns - 1 - bx;
        if (this.grid[y * HORDE.columns + bx] !== EMPTY || this.grid[y * HORDE.columns + rx] !== EMPTY) continue;
        // ids alternados: a ordem de ação já vem misturada entre as facções
        this.place(placed * 2, 0, bx, y);
        this.place(placed * 2 + 1, 1, rx, y);
        placed++;
      }
    }
  }

  private place(i: number, side: number, x: number, y: number): void {
    this.side[i] = side;
    this.facing[i] = side;
    this.x[i] = x;
    this.y[i] = y;
    this.spinCooldown[i] = this.between(...RULES.spinCooldown) / HORDE.tick;
    this.grid[y * HORDE.columns + x] = i;
  }

  private updateDistances(): void {
    for (const side of [0, 1]) {
      const distance = this.distance[side].fill(32767);
      let tail = 0;
      for (let k = 0; k < this.count; k++) {
        const i = this.order[k];
        if (this.side[i] !== side || !this.hp[i]) continue;
        const b = ((this.y[i] / BLOCK) | 0) * BW + ((this.x[i] / BLOCK) | 0);
        if (distance[b]) {
          distance[b] = 0;
          this.queue[tail++] = b;
        }
      }
      for (let head = 0; head < tail; head++) {
        const b = this.queue[head];
        const bx = b % BW;
        const by = (b / BW) | 0;
        for (let d = 0; d < 8; d += 2) {
          const nx = bx + DX[d];
          const ny = by + DY[d];
          if (nx < 0 || ny < 0 || nx >= BW || ny >= BH) continue;
          const n = ny * BW + nx;
          if (distance[n] <= distance[b] + 1) continue;
          distance[n] = distance[b] + 1;
          this.queue[tail++] = n;
        }
      }
      this.updateFlow(1 - side);
    }
  }

  private updateFlow(mover: number): void {
    const distance = this.distance[1 - mover];
    const flow = this.flow[mover];
    for (let b = 0; b < BW * BH; b++) {
      let best = distance[b];
      if (best === 0) {
        flow[b] = -1;
        continue;
      }
      const bx = b % BW;
      const by = (b / BW) | 0;
      let direction = mover === 0 ? 0 : 4;
      for (let d = 0; d < 8; d++) {
        const nx = bx + DX[d];
        const ny = by + DY[d];
        if (nx < 0 || ny < 0 || nx >= BW || ny >= BH) continue;
        // diagonais contam um pouco mais, para a marcha sair reta
        const value = distance[ny * BW + nx] + (d & 1) * 0.4;
        if (value < best) {
          best = value;
          direction = d;
        }
      }
      flow[b] = direction;
    }
  }

  /** Inimigo no mesmo bloco: este soldado procura em linha reta nas oito direções. */
  private search(x: number, y: number, enemy: number): number {
    const start = (this.random() * 8) | 0;
    for (let reach = 2; reach <= BLOCK; reach += 2) {
      for (let k = 0; k < 8; k++) {
        const d = (start + k) & 7;
        const nx = x + DX[d] * reach;
        const ny = y + DY[d] * reach;
        if (nx < 0 || ny < 0 || nx >= HORDE.columns || ny >= HORDE.rows) continue;
        const other = this.grid[ny * HORDE.columns + nx];
        if (other >= 0 && this.side[other] === enemy) return d;
      }
    }
    return start;
  }

  private face(i: number, dx: number, dy: number): void {
    let next = this.facing[i];
    if (dy < 0 && dx === 0) next = 2;
    else if (dx !== 0 || next === 2) next = dx < 0 ? 1 : 0;
    if (next !== this.facing[i]) {
      this.facing[i] = next;
      this.turning[i] = 2;
    }
  }

  private start(i: number, action: number): void {
    this.action[i] = action;
    this.time[i] = 0;
    this.moved[i] = 0;
  }

  private damage(target: number, range: readonly [number, number]): void {
    if (!this.hp[target]) return;
    const left = this.hp[target] - Math.round(this.between(...range));
    this.hurt[target] = 2;
    if (left > 0) {
      this.hp[target] = left;
      return;
    }
    this.hp[target] = 0;
    const cell = this.y[target] * HORDE.columns + this.x[target];
    this.grid[cell] = EMPTY;
    this.corpses[cell] = this.tick * 4 + this.side[target] + 1;
    this.fallen.push(cell);
    this.alive[this.side[target]]--;
  }

  /** Inimigo encostado (8 vizinhos); devolve o primeiro e quantos são. */
  private neighbours(x: number, y: number, side: number): [number, number] {
    let target = -1;
    let enemies = 0;
    const first = (this.random() * 8) | 0;
    for (let n = 0; n < 8; n++) {
      const d = (first + n) & 7;
      const nx = x + DX[d];
      const ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= HORDE.columns || ny >= HORDE.rows) continue;
      const other = this.grid[ny * HORDE.columns + nx];
      if (other >= 0 && this.side[other] !== side) {
        if (target < 0) target = other;
        enemies++;
      }
    }
    return [target, enemies];
  }

  step(): void {
    this.tick++;
    if (this.tick % 5 === 0) this.updateDistances();
    // a ordem é sorteada a cada passo, para nenhuma facção agir sempre primeiro
    const forward = this.random() < 0.5;
    let fighting = 0;
    for (let k = 0; k < this.count; k++) {
      const i = this.order[forward ? k : this.count - 1 - k];
      if (!this.hp[i]) continue;
      if (this.time[i] < 255) this.time[i]++;
      if (this.hurt[i]) this.hurt[i]--;
      if (this.turning[i]) this.turning[i]--;
      if (this.cooldown[i]) this.cooldown[i]--;
      if (this.spinCooldown[i]) this.spinCooldown[i]--;
      const action = this.action[i];

      if (action === ACTION.attack) {
        fighting++;
        const t = this.target[i];
        if (this.time[i] === HIT_AT && Math.abs(this.x[t] - this.x[i]) <= 1 && Math.abs(this.y[t] - this.y[i]) <= 1) {
          this.damage(t, RULES.damage);
        }
        if (this.time[i] >= ATTACK_TICKS) {
          this.cooldown[i] = this.between(...RULES.cooldown) / HORDE.tick;
          this.start(i, ACTION.idle);
        }
        continue;
      }
      if (action === ACTION.spin) {
        fighting++;
        if (this.time[i] === SPIN_HIT_AT) {
          for (let d = 0; d < 8; d++) {
            const nx = this.x[i] + DX[d];
            const ny = this.y[i] + DY[d];
            if (nx < 0 || ny < 0 || nx >= HORDE.columns || ny >= HORDE.rows) continue;
            const other = this.grid[ny * HORDE.columns + nx];
            if (other >= 0 && this.side[other] !== this.side[i]) this.damage(other, RULES.spinDamage);
          }
        }
        if (this.time[i] >= SPIN_TICKS) {
          this.cooldown[i] = this.between(...RULES.cooldown) / HORDE.tick + 2;
          this.start(i, ACTION.idle);
        }
        continue;
      }
      // no meio de um passo não se faz outra coisa
      if (action === ACTION.walk && this.time[i] < HORDE.stepTicks[(this.moved[i] - 1) & 1]) continue;

      const x = this.x[i];
      const y = this.y[i];
      const side = this.side[i];
      const block = ((y / BLOCK) | 0) * BW + ((x / BLOCK) | 0);
      // a dois blocos ou mais não há como ter um inimigo encostado
      if (this.distance[1 - side][block] < 2) {
        const [target, enemies] = this.neighbours(x, y, side);
        if (target >= 0) {
          this.face(i, this.x[target] - x, this.y[target] - y);
          if (this.spinCooldown[i] === 0 && enemies >= RULES.spinMinEnemies) {
            this.spinCooldown[i] = this.between(...RULES.spinCooldown) / HORDE.tick;
            this.start(i, ACTION.spin);
          } else if (this.cooldown[i] === 0) {
            this.target[i] = target;
            this.start(i, ACTION.attack);
          } else if (action !== ACTION.idle) this.start(i, ACTION.idle);
          continue;
        }
      }
      this.walk(i, x, y, side, block);
    }
    this.fighting = fighting;
    if (this.tick % 20 === 0) this.compact();
    if (this.winner === null) {
      const [blue, red] = this.alive;
      if (!blue && !red) this.winner = "draw";
      else if (!blue) this.winner = 1;
      else if (!red) this.winner = 0;
    }
  }

  private walk(i: number, x: number, y: number, side: number, block: number): void {
    let heading: number = this.flow[side][block];
    if (heading < 0) heading = this.search(x, y, 1 - side);
    // tenta a direção desejada, depois as diagonais e, para contornar objetos, os lados
    const turn = this.random() < 0.5 ? 1 : 7;
    const tries = this.random() < 0.25 ? 5 : 3;
    for (let t = 0; t < tries; t++) {
      const offset = t === 0 ? 0 : (t <= 2 ? 1 : 2) * (t & 1 ? turn : 8 - turn);
      const d = (heading + offset) & 7;
      const nx = x + DX[d];
      const ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= HORDE.columns || ny >= HORDE.rows || this.grid[ny * HORDE.columns + nx] !== EMPTY) continue;
      this.grid[y * HORDE.columns + x] = EMPTY;
      this.grid[ny * HORDE.columns + nx] = i;
      this.x[i] = nx;
      this.y[i] = ny;
      this.action[i] = ACTION.walk;
      this.time[i] = 0;
      this.moved[i] = d + 1;
      this.face(i, DX[d], DY[d]);
      return;
    }
    if (this.action[i] !== ACTION.idle) this.start(i, ACTION.idle);
  }

  private compact(): void {
    let n = 0;
    for (let k = 0; k < this.count; k++) if (this.hp[this.order[k]]) this.order[n++] = this.order[k];
    this.count = n;
    this.fallen = this.fallen.filter((cell) => this.tick - (this.corpses[cell] >> 2) < DEATH_TICKS);
  }

  /** Preenche o retrato de todas as células (formato em `decode`). */
  snapshot(out: Uint32Array): void {
    out.fill(0);
    for (const cell of this.fallen) {
      const c = this.corpses[cell];
      const age = this.tick - (c >> 2);
      if (age < DEATH_TICKS) out[cell] = (c & 3) | (ACTION.dead << 2) | (age << 5) | ((c & 3) === 2 ? 1 << 9 : 0);
    }
    for (let k = 0; k < this.count; k++) {
      const i = this.order[k];
      if (!this.hp[i]) continue;
      out[this.y[i] * HORDE.columns + this.x[i]] =
        (this.side[i] + 1) |
        (this.action[i] << 2) |
        (Math.min(15, this.time[i]) << 5) |
        (this.facing[i] << 9) |
        ((this.turning[i] ? 1 : 0) << 11) |
        ((this.hurt[i] ? 1 : 0) << 12) |
        (this.moved[i] << 13) |
        (Math.ceil((this.hp[i] / RULES.maxHp) * 31) << 17) |
        ((i >> 1) % 8 << 22);
    }
  }
}
