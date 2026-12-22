/**
 * Guerra com 1.000.000 de soldados individuais.
 *
 * Cada soldado tem posição e vida próprias, ocupa uma célula do mapa e decide sozinho,
 * a cada passo, se golpeia um vizinho inimigo ou avança. Tudo fica em vetores tipados.
 * Para saber para onde ir, consultam um mapa grosso de distâncias até o inimigo.
 */
export const HORDE = {
  columns: 2000,
  rows: 1200,
  /** tamanho de uma célula em unidades do mundo */
  cell: 44,
  perSide: 500_000,
  tick: 1 / 15,
  hp: 2,
  hitChance: 0.7,
} as const;

/** obstáculos do mapa, em células; espelhados para os dois lados terem o mesmo terreno */
export const TERRAIN: readonly { kind: "water" | "wood"; x: number; y: number; rx: number; ry: number }[] = [
  { kind: "water", x: 1000, y: 600, rx: 45, ry: 120 },
  ...(
    [
      ["wood", 790, 250, 90, 55],
      ["water", 700, 870, 100, 60],
      ["wood", 420, 560, 60, 80],
    ] as const
  ).flatMap(([kind, x, y, rx, ry]) => [
    { kind, x, y, rx, ry },
    { kind, x: HORDE.columns - x, y, rx, ry },
  ]),
];

/**
 * Uma célula do retrato enviado para a tela (16 bits):
 * 0 = vazia · bits 0-1 facção (1 azul, 2 vermelha) · 2-3 ação · 4-7 passo dado · 8-10 fase da animação
 */
export const ACTION = { wait: 0, walk: 1, attack: 2 } as const;
/** deslocamentos das 8 direções, em sentido horário a partir do leste */
export const DX = [1, 1, 0, -1, -1, -1, 0, 1] as const;
export const DY = [0, 1, 1, 1, 0, -1, -1, -1] as const;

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

  readonly x: Int16Array;
  readonly y: Int16Array;
  readonly hp: Uint8Array;
  /** 0 azul, 1 vermelha */
  readonly side: Uint8Array;
  private action: Uint8Array;
  /** direção do último passo + 1; 0 = não andou */
  private moved: Uint8Array;
  /** índice do soldado em cada célula */
  private grid = new Int32Array(HORDE.columns * HORDE.rows).fill(EMPTY);
  private order: Int32Array;
  private count: number;
  private state: number;
  /** distância (em blocos) até os soldados de cada facção */
  private distance = [new Int16Array(BW * BH), new Int16Array(BW * BH)];
  private blocked = new Uint8Array(BW * BH);
  private queue = new Int32Array(BW * BH);
  /** direção de marcha de cada bloco, por facção de quem marcha; -1 = inimigo no próprio bloco */
  private flow = [new Int8Array(BW * BH), new Int8Array(BW * BH)];

  constructor(seed: number, perSide: number = HORDE.perSide) {
    this.state = seed >>> 0 || 1;
    this.total = perSide * 2;
    this.alive = [perSide, perSide];
    this.x = new Int16Array(this.total);
    this.y = new Int16Array(this.total);
    this.hp = new Uint8Array(this.total).fill(HORDE.hp);
    this.side = new Uint8Array(this.total);
    this.action = new Uint8Array(this.total);
    this.moved = new Uint8Array(this.total);
    this.order = Int32Array.from({ length: this.total }, (_, i) => i);
    this.count = this.total;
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

  private buildTerrain(): void {
    for (const t of TERRAIN) {
      for (let y = Math.max(0, t.y - t.ry); y <= Math.min(HORDE.rows - 1, t.y + t.ry); y++) {
        for (let x = t.x - t.rx; x <= t.x + t.rx; x++) {
          if (((x - t.x) / t.rx) ** 2 + ((y - t.y) / t.ry) ** 2 <= 1) this.grid[y * HORDE.columns + x] = WALL;
        }
      }
    }
    for (let by = 0; by < BH; by++) {
      for (let bx = 0; bx < BW; bx++) {
        let walls = 0;
        for (let y = 0; y < BLOCK; y++) {
          for (let x = 0; x < BLOCK; x++) if (this.grid[(by * BLOCK + y) * HORDE.columns + bx * BLOCK + x] === WALL) walls++;
        }
        this.blocked[by * BW + bx] = walls > (BLOCK * BLOCK) / 2 ? 1 : 0;
      }
    }
  }

  /** Metade das células ocupadas, preenchendo colunas a partir da frente; lados espelhados. */
  private deploy(perSide: number): void {
    const front = 40;
    const rows = perSide >= 100_000 ? HORDE.rows - 40 : Math.ceil(Math.sqrt(perSide * 4));
    const top = (HORDE.rows - rows) >> 1;
    let placed = 0;
    for (let column = 0; placed < perSide; column++) {
      for (let row = 0; row < rows && placed < perSide; row++) {
        // metade das células, sorteadas (o mesmo sorteio vale para os dois lados)
        if (this.random() < 0.5) continue;
        const bx = HORDE.columns / 2 - front - column - 1;
        const y = top + row;
        const rx = HORDE.columns - 1 - bx;
        if (bx < 0) throw new Error("tropa grande demais para o mapa");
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
    this.x[i] = x;
    this.y[i] = y;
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
          if (this.blocked[n] || distance[n] <= distance[b] + 1) continue;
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

  step(): void {
    this.tick++;
    if (this.tick % 5 === 0) this.updateDistances();
    const { columns, rows } = HORDE;
    const grid = this.grid;
    const forward = this.tick % 2 === 0;
    let fighting = 0;
    for (let k = 0; k < this.count; k++) {
      const i = this.order[forward ? k : this.count - 1 - k];
      if (!this.hp[i]) continue;
      const x = this.x[i];
      const y = this.y[i];
      const side = this.side[i];
      this.moved[i] = 0;
      const block = ((y / BLOCK) | 0) * BW + ((x / BLOCK) | 0);

      let target = -1;
      // a dois blocos ou mais não há como ter um inimigo encostado
      const near = this.distance[1 - side][block] < 2;
      const first = near ? (this.random() * 8) | 0 : 0;
      for (let n = 0; near && n < 8; n++) {
        const d = (first + n) & 7;
        const nx = x + DX[d];
        const ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= columns || ny >= rows) continue;
        const other = grid[ny * columns + nx];
        if (other >= 0 && this.side[other] !== side) {
          target = other;
          break;
        }
      }
      if (target >= 0) {
        this.action[i] = ACTION.attack;
        fighting++;
        if (this.random() < HORDE.hitChance && --this.hp[target] === 0) {
          grid[this.y[target] * columns + this.x[target]] = EMPTY;
          this.alive[this.side[target]]--;
        }
        continue;
      }

      let heading: number = this.flow[side][block];
      if (heading < 0) heading = this.search(x, y, 1 - side);
      // cada um tem o seu ritmo: de 55% a 100% dos passos
      if (this.random() * 220 > 121 + ((i >> 1) % 100)) {
        this.action[i] = ACTION.wait;
        continue;
      }
      // tenta a direção desejada e, se ocupada, as vizinhas
      const turn = this.random() < 0.5 ? 1 : 7;
      this.action[i] = ACTION.wait;
      for (let t = 0; t < 3; t++) {
        const d = (heading + (t === 0 ? 0 : t === 1 ? turn : 8 - turn)) & 7;
        const nx = x + DX[d];
        const ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= columns || ny >= rows || grid[ny * columns + nx] !== EMPTY) continue;
        grid[y * columns + x] = EMPTY;
        grid[ny * columns + nx] = i;
        this.x[i] = nx;
        this.y[i] = ny;
        this.action[i] = ACTION.walk;
        this.moved[i] = d + 1;
        break;
      }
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

  private compact(): void {
    let n = 0;
    for (let k = 0; k < this.count; k++) if (this.hp[this.order[k]]) this.order[n++] = this.order[k];
    this.count = n;
  }

  /** Preenche o retrato de todas as células (ver formato acima). */
  snapshot(out: Uint16Array): void {
    out.fill(0);
    for (let k = 0; k < this.count; k++) {
      const i = this.order[k];
      if (!this.hp[i]) continue;
      out[this.y[i] * HORDE.columns + this.x[i]] = (this.side[i] + 1) | (this.action[i] << 2) | (this.moved[i] << 4) | ((i >> 1) % 8 << 8);
    }
  }
}
