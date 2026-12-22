import { Container, Graphics, Sprite, Texture, TilingSprite } from "pixi.js";
import groundUrl from "../assets/arena/ground.jpg";
import oakUrl from "../assets/arena/oak.webp";
import treeUrl from "../assets/arena/tree.webp";
import { ACTION, DX, DY, HORDE, TERRAIN } from "../sim/horde";
import { createRng } from "../sim/rng";

export const MAP = { width: HORDE.columns * HORDE.cell, height: HORDE.rows * HORDE.cell } as const;
/** a partir deste zoom os pontos viram personagens */
export const SOLDIER_ZOOM = 0.27;
const MAX_SPRITES = 12_000;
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

async function image(url: string): Promise<HTMLImageElement> {
  const element = new Image();
  element.src = url;
  await element.decode();
  return element;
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
  // lagoas e bosques: os mesmos obstáculos da simulação
  for (const t of TERRAIN) {
    g.fillStyle = t.kind === "water" ? "#5f8792" : "#5c7339";
    g.beginPath();
    g.ellipse(t.x, t.y, t.rx, t.ry, 0, 0, 7);
    g.fill();
  }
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

/** Lagoas e bosques desenhados sobre o piso, visíveis de perto. */
async function terrainLayer(): Promise<Container> {
  const layer = new Container();
  const trees = [Texture.from(await image(oakUrl)), Texture.from(await image(treeUrl))];
  const rng = createRng(11);
  for (const t of TERRAIN) {
    const [x, y, rx, ry] = [t.x, t.y, t.rx, t.ry].map((v) => v * HORDE.cell);
    const shape = new Graphics().ellipse(x, y, rx, ry);
    if (t.kind === "water") shape.fill(0x5f8792).stroke({ width: 90, color: 0xb9a98a });
    else shape.fill({ color: 0x6f8748, alpha: 0.9 });
    layer.addChild(shape);
    if (t.kind !== "wood") continue;
    const spots = Array.from({ length: 140 }, () => {
      const angle = rng() * Math.PI * 2;
      const radius = Math.sqrt(rng()) * 0.92;
      return { x: x + Math.cos(angle) * radius * rx, y: y + Math.sin(angle) * radius * ry };
    }).sort((a, b) => a.y - b.y);
    for (const spot of spots) {
      const tree = new Sprite(trees[rng() < 0.7 ? 0 : 1]);
      tree.anchor.set(0.5, 0.92);
      tree.scale.set((300 + rng() * 160) / tree.texture.width);
      tree.position.set(spot.x, spot.y);
      layer.addChild(tree);
    }
  }
  return layer;
}

export class HordeView {
  readonly root = new Container();
  private floor!: TilingSprite;
  private terrain!: Container;
  private dots: Sprite;
  private soldiers = new Container();
  private sprites: Sprite[] = [];
  private used = 0;
  private pixels: ImageData;
  private colors: Uint32Array;
  private dotContext: CanvasRenderingContext2D;

  private constructor(private textures: Map<string, Texture>) {
    const [c, g] = canvas(HORDE.columns, HORDE.rows);
    this.dotContext = g;
    this.pixels = g.createImageData(HORDE.columns, HORDE.rows);
    this.colors = new Uint32Array(this.pixels.data.buffer);
    this.dots = new Sprite(Texture.from(c));
    this.dots.scale.set(HORDE.cell);
  }

  static async create(textures: Map<string, Texture>): Promise<HordeView> {
    const view = new HordeView(textures);
    const map = new Sprite(Texture.from(paintMap()));
    map.setSize(MAP.width, MAP.height);
    view.floor = new TilingSprite({ texture: Texture.from(await groundTile()), width: MAP.width, height: MAP.height });
    view.floor.tileScale.set(1.5);
    view.terrain = await terrainLayer();
    view.root.addChild(map, view.floor, view.terrain, view.dots, view.soldiers);
    return view;
  }

  /** Um ponto por soldado. Chamado só quando chega um retrato novo. */
  update(cells: Uint16Array): void {
    const colors = this.colors;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      colors[i] = c === 0 ? 0 : COLORS[(c & 3) - 1][((c >> 2) & 3) === ACTION.attack ? 1 : 0];
    }
    this.dotContext.putImageData(this.pixels, 0, 0);
    this.dots.texture.source.update();
  }

  /** `alpha` vai de 0 a 1 entre um passo e o próximo, para o movimento ficar suave. */
  draw(cells: Uint16Array, alpha: number, rect: ViewRect, time: number): void {
    const close = rect.zoom >= SOLDIER_ZOOM;
    this.floor.alpha = Math.max(0, Math.min(1, (rect.zoom - 0.1) / 0.17));
    this.floor.visible = this.floor.alpha > 0;
    this.terrain.visible = close;
    this.soldiers.visible = close;
    this.dots.visible = !close;
    this.used = 0;
    if (close) this.drawSoldiers(cells, alpha, rect, time);
    for (let i = this.used; i < this.sprites.length; i++) this.sprites[i].visible = false;
  }

  private drawSoldiers(cells: Uint16Array, alpha: number, rect: ViewRect, time: number): void {
    const { cell, columns, rows } = HORDE;
    const x0 = Math.max(0, Math.floor(rect.x0 / cell) - 1);
    const x1 = Math.min(columns - 1, Math.ceil(rect.x1 / cell) + 1);
    const y0 = Math.max(0, Math.floor(rect.y0 / cell) - 1);
    const y1 = Math.min(rows - 1, Math.ceil(rect.y1 / cell) + 2);
    // linha por linha, de cima para baixo: quem está à frente cobre quem está atrás
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const c = cells[y * columns + x];
        if (!c) continue;
        if (this.used >= MAX_SPRITES) return;
        const side = (c & 3) - 1;
        const action = (c >> 2) & 3;
        const moved = (c >> 4) & 15;
        const phase = (c >> 8) & 7;
        const offset = x * 7 + y * 13;
        let frame = "attack0";
        if (action === ACTION.walk) frame = `walk${Math.floor(time * 8 + phase) % 4}`;
        else if (action === ACTION.attack) frame = `attack${Math.floor(time * 6 + phase * 0.6) % 4}`;
        const texture = this.textures.get(`${side === 0 ? "blue" : "red"}/${frame}`)!;
        const s = this.sprite();
        s.texture = texture;
        s.anchor.set(texture.defaultAnchor!.x, texture.defaultAnchor!.y);
        s.scale.set(side === 0 ? 0.36 : -0.36, 0.36);
        const back = moved ? (1 - alpha) * cell : 0;
        s.position.set(
          (x + 0.5) * cell - (moved ? DX[moved - 1] * back : 0) + (offset % 5) - 2,
          (y + 0.8) * cell - (moved ? DY[moved - 1] * back : 0),
        );
      }
    }
  }

  private sprite(): Sprite {
    let s = this.sprites[this.used];
    if (!s) {
      s = new Sprite();
      this.sprites.push(s);
      this.soldiers.addChild(s);
    }
    this.used++;
    s.visible = true;
    return s;
  }
}
