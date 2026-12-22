import { Container, Sprite, Texture, TilingSprite } from "pixi.js";
import groundUrl from "../assets/arena/ground.jpg";
import { ACTION, decode, DX, DY, FACING, HORDE, PROPS } from "../sim/horde";
import type { SimEvent, Unit } from "../sim/types";
import { loadProps, PROP_SIZES } from "./arena";
import { UnitViews } from "./unitViews";
import { createRng } from "../sim/rng";

export const MAP = { width: HORDE.columns * HORDE.cell, height: HORDE.rows * HORDE.cell } as const;
/** a partir deste zoom os pontos viram personagens */
export const SOLDIER_ZOOM = 0.36;
const MAX_UNITS = 9000;
/** cores em ABGR, por facção: marchando, golpeando */
const COLORS = [
  [0xffff6b3d, 0xffffc4a8],
  [0xff3d46ee, 0xffa8c8ff],
];

export interface ViewRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  zoom: number;
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

/** Mapa estratégico estilizado, inspirado em Campinas (não é cartografia real). */
function paintMap(): HTMLCanvasElement {
  const [c, g] = canvas(2000, 1200);
  const rng = createRng(1774);
  g.fillStyle = "#b3a487";
  g.fillRect(0, 0, 2000, 1200);
  // quarteirões em ruínas
  const roofs = ["#a8765a", "#9a8f82", "#b99a72", "#8d7b74", "#a39a88"];
  for (let y = 8; y < 1200; y += 34) {
    for (let x = 8; x < 2000; x += 40) {
      if (rng() < 0.12) continue;
      g.fillStyle = roofs[(rng() * roofs.length) | 0];
      g.globalAlpha = 0.45 + rng() * 0.3;
      g.fillRect(x + rng() * 3, y + rng() * 3, 30 - rng() * 8, 24 - rng() * 7);
    }
  }
  g.globalAlpha = 1;
  const road = (points: number[], width: number, color: string) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineJoin = g.lineCap = "round";
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.stroke();
  };
  for (const p of [
    [0, 600, 2000, 600],
    [1000, 0, 1000, 1200],
    [0, 180, 600, 400, 1000, 600, 1400, 800, 2000, 1020],
    [0, 1020, 600, 800, 1000, 600, 1400, 400, 2000, 180],
  ]) road(p, 18, "#77706a");
  road([0, 40, 700, 25, 1300, 55, 2000, 30], 22, "#5f5a56"); // rodovia
  g.font = "bold 30px system-ui, sans-serif";
  g.textAlign = "center";
  g.lineWidth = 6;
  g.strokeStyle = "#2a241f";
  g.fillStyle = "#f1e6c8";
  for (const [name, x, y] of [
    ["LARGO DO ROSÁRIO", 1000, 450],
    ["LAGOA DO TAQUARAL", 700, 790],
    ["BOSQUE DOS JEQUITIBÁS", 1210, 180],
    ["CAMBUÍ", 1420, 560],
    ["TORRE DO CASTELO", 420, 460],
    ["GUANABARA", 790, 170],
    ["VILA INDUSTRIAL", 420, 1000],
    ["RODOVIA ANHANGUERA", 1500, 90],
  ] as const) {
    g.strokeText(name, x, y);
    g.fillText(name, x, y);
  }
  return c;
}


/** Recorte do piso espelhado em 2x2, para repetir sem emendas. */
async function groundTile(): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.src = groundUrl;
  await image.decode();
  const [c, g] = canvas(2048, 1280);
  for (const sx of [1, -1]) {
    for (const sy of [1, -1]) {
      g.setTransform(sx, 0, 0, sy, sx > 0 ? 0 : 2048, sy > 0 ? 0 : 1280);
      g.drawImage(image, 256, 192, 1024, 640, 0, 0, 1024, 640);
    }
  }
  return c;
}

type Visible = Unit;

export class HordeView {
  readonly root = new Container();
  private floor!: TilingSprite;
  private dots: Sprite;
  private shadows = new Container();
  private actors = new Container({ sortableChildren: true });
  private bars = new Container();
  private views: UnitViews;
  private props: Sprite[] = [];
  private propTextures!: Map<string, Texture>;
  /** unidades visíveis, reaproveitadas entre os quadros */
  private units: Visible[] = [];
  private pool: Visible[] = [];
  private positions = new Float32Array(MAX_UNITS * 2);
  private pixels: ImageData;
  private colors: Uint32Array;
  private dotContext: CanvasRenderingContext2D;

  private constructor(textures: Map<string, Texture>) {
    const [c, g] = canvas(HORDE.columns, HORDE.rows);
    this.dotContext = g;
    this.pixels = g.createImageData(HORDE.columns, HORDE.rows);
    this.colors = new Uint32Array(this.pixels.data.buffer);
    this.dots = new Sprite(Texture.from(c));
    this.dots.scale.set(HORDE.cell);
    this.views = new UnitViews(textures, this.shadows, this.actors, this.bars);
  }

  static async create(textures: Map<string, Texture>): Promise<HordeView> {
    const view = new HordeView(textures);
    const map = new Sprite(Texture.from(paintMap()));
    map.setSize(MAP.width, MAP.height);
    view.floor = new TilingSprite({ texture: Texture.from(await groundTile()), width: MAP.width, height: MAP.height });
    view.floor.tileScale.set(1.5625);
    view.propTextures = await loadProps();
    view.root.addChild(map, view.floor, view.dots, view.shadows, view.actors, view.bars);
    return view;
  }

  /** Um ponto por soldado, para a visão de longe. */
  update(cells: Uint32Array): void {
    const colors = this.colors;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      const action = (c >> 2) & 7;
      colors[i] = c === 0 || action === ACTION.dead ? 0 : COLORS[(c & 3) - 1][action === ACTION.attack || action === ACTION.spin ? 1 : 0];
    }
    this.dotContext.putImageData(this.pixels, 0, 0);
    this.dots.texture.source.update();
  }

  /**
   * `alpha` vai de 0 a 1 entre um passo e o próximo.
   * Devolve os sons do que está acontecendo na tela quando chega um passo novo.
   */
  draw(cells: Uint32Array, alpha: number, rect: ViewRect, fresh: boolean): SimEvent[] {
    const close = rect.zoom >= SOLDIER_ZOOM;
    this.floor.alpha = Math.max(0, Math.min(1, (rect.zoom - 0.1) / 0.17));
    this.floor.visible = this.floor.alpha > 0;
    this.dots.visible = !close;
    this.shadows.visible = this.actors.visible = this.bars.visible = close;
    if (!close) return [];
    const events = this.collect(cells, alpha, rect, fresh);
    this.views.sync(this.units, this.positions, 1);
    this.drawProps(rect);
    return events;
  }

  /** Monta, a partir do retrato, os soldados visíveis no mesmo formato da batalha da praça. */
  private collect(cells: Uint32Array, alpha: number, rect: ViewRect, fresh: boolean): SimEvent[] {
    const { cell, columns, rows, tick, stepTicks } = HORDE;
    const x0 = Math.max(0, Math.floor(rect.x0 / cell) - 1);
    const x1 = Math.min(columns - 1, Math.ceil(rect.x1 / cell) + 1);
    const y0 = Math.max(0, Math.floor(rect.y0 / cell) - 1);
    const y1 = Math.min(rows - 1, Math.ceil(rect.y1 / cell) + 2);
    const events: SimEvent[] = [];
    this.units.length = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const c = cells[y * columns + x];
        if (!c) continue;
        const n = this.units.length;
        if (n >= MAX_UNITS) return events;
        const s = decode(c);
        const u = (this.pool[n] ??= {
          id: 0, faction: 0, x: 0, y: 0, hp: 0, action: "idle", time: 0, facing: "right", turning: 0,
          hurt: 0, cooldown: 0, spinCooldown: 0, target: null, hitDone: false, side: 1,
        });
        u.id = s.phase;
        u.faction = s.side as 0 | 1;
        u.action = s.action === ACTION.walk ? "walk" : s.action === ACTION.attack ? "attack" : s.action === ACTION.spin ? "spin" : s.action === ACTION.dead ? "dead" : "idle";
        u.time = (s.time + alpha) * tick;
        u.facing = FACING[s.facing];
        u.turning = s.turning;
        u.hurt = s.hurt;
        u.hp = s.hp;
        let px = (x + 0.5) * cell + ((x * 7 + y * 13) % 7) - 3;
        let py = (y + 0.5) * cell + ((x * 5 + y * 3) % 5) - 2;
        if (s.action === ACTION.walk && s.moved) {
          const d = s.moved - 1;
          const back = 1 - Math.min(1, (s.time + alpha) / stepTicks[d & 1]);
          px -= DX[d] * back * cell;
          py -= DY[d] * back * cell;
          u.time += s.phase * 0.13;
        }
        u.x = px;
        u.y = py;
        this.positions[n * 2] = px;
        this.positions[n * 2 + 1] = py;
        this.units.push(u);
        if (fresh && s.time === 0 && s.action === ACTION.attack) events.push({ type: "swing", x: px });
        if (fresh && s.time === 0 && s.action === ACTION.spin) events.push({ type: "spin", x: px });
        if (fresh && s.hurt) events.push({ type: "hit", x: px });
        if (fresh && s.time === 0 && s.action === ACTION.dead) events.push({ type: "death", x: px });
      }
    }
    return events;
  }

  private drawProps(rect: ViewRect): void {
    const { cell } = HORDE;
    let used = 0;
    for (const p of PROPS) {
      const x = (p.x + 0.5) * cell;
      const y = (p.y + 0.5) * cell;
      if (x < rect.x0 - 200 || x > rect.x1 + 200 || y < rect.y0 - 100 || y > rect.y1 + 400) continue;
      let sprite = this.props[used];
      if (!sprite) {
        sprite = new Sprite();
        this.props.push(sprite);
        this.actors.addChild(sprite);
      }
      used++;
      const [width, anchorY] = PROP_SIZES[p.kind];
      sprite.texture = this.propTextures.get(p.kind)!;
      sprite.anchor.set(0.5, anchorY);
      const scale = width / sprite.texture.width;
      sprite.scale.set(p.flip ? -scale : scale, scale);
      sprite.position.set(x, y);
      sprite.zIndex = y;
      sprite.visible = true;
    }
    for (let i = used; i < this.props.length; i++) this.props[i].visible = false;
  }
}
