import { Container, Sprite, Texture, TilingSprite } from "pixi.js";
import groundUrl from "../assets/arena/ground.jpg";
import { createRng } from "../sim/rng";
import { WAR, type Regiment, type WarSim } from "../sim/war";

const TEAM = [0x2f5bef, 0xe0382c];
const TEAM_LIGHT = [0x8fa8ff, 0xff9a8f];
/** a partir deste zoom os soldados são desenhados um a um */
export const SOLDIER_ZOOM = 0.3;
const MAX_SPRITES = 7000;
const HALF_W = (WAR.files * WAR.gapX) / 2;
const HALF_H = (WAR.ranks * WAR.gapY) / 2;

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
  const [c, g] = canvas(2400, 1200);
  const rng = createRng(1774);
  g.fillStyle = "#b3a487";
  g.fillRect(0, 0, 2400, 1200);
  // quarteirões em ruínas
  const roofs = ["#a8765a", "#9a8f82", "#b99a72", "#8d7b74", "#a39a88"];
  for (let y = 8; y < 1200; y += 34) {
    for (let x = 8; x < 2400; x += 40) {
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
  road([0, 1040, 500, 1000, 1000, 1110, 1700, 1060, 2400, 1150], 26, "#6f9298"); // rio
  for (const p of [
    [0, 600, 2400, 600],
    [1200, 0, 1200, 1200],
    [0, 180, 700, 420, 1200, 600, 1750, 800, 2400, 1000],
    [0, 960, 640, 800, 1200, 600, 1800, 360, 2400, 140],
  ]) road(p, 20, "#77706a");
  road([0, 70, 900, 40, 1600, 90, 2400, 40], 30, "#5f5a56"); // rodovia
  const green = (x: number, y: number, rx: number, ry: number) => {
    g.fillStyle = "#71854a";
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, 7);
    g.fill();
    for (let i = 0; i < rx; i++) {
      g.fillStyle = rng() < 0.5 ? "#5c7339" : "#8a9d5a";
      g.beginPath();
      g.arc(x + (rng() - 0.5) * rx * 1.7, y + (rng() - 0.5) * ry * 1.5, 3 + rng() * 6, 0, 7);
      g.fill();
    }
  };
  green(820, 300, 150, 100);
  g.fillStyle = "#6f9298";
  g.beginPath();
  g.ellipse(830, 305, 80, 48, -0.3, 0, 7);
  g.fill();
  green(1660, 880, 120, 90);
  green(420, 760, 90, 60);
  green(1980, 420, 100, 70);
  g.fillStyle = "#cbbd9c";
  g.fillRect(1150, 560, 100, 80);
  g.font = "bold 30px system-ui, sans-serif";
  g.textAlign = "center";
  g.lineWidth = 6;
  g.strokeStyle = "#2a241f";
  g.fillStyle = "#f1e6c8";
  for (const [name, x, y] of [
    ["LARGO DO ROSÁRIO", 1200, 545],
    ["LAGOA DO TAQUARAL", 830, 180],
    ["BOSQUE DOS JEQUITIBÁS", 1660, 775],
    ["CAMBUÍ", 1600, 430],
    ["GUANABARA", 1000, 455],
    ["TORRE DO CASTELO", 620, 500],
    ["VILA INDUSTRIAL", 700, 900],
    ["RODOVIA ANHANGUERA", 1700, 130],
    ["RIO ATIBAIA", 300, 1090],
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

/** Pontos em formação, usados como bloco de regimento visto de longe. */
function blockTexture(): Texture {
  const [c, g] = canvas(160, 120);
  g.fillStyle = "rgba(255,255,255,0.55)";
  g.fillRect(0, 0, 160, 120);
  g.fillStyle = "#fff";
  for (let y = 4; y < 120; y += 10) for (let x = 4; x < 160; x += 10) g.fillRect(x, y, 6, 6);
  return Texture.from(c);
}

export class WarView {
  readonly root = new Container();
  private floor!: TilingSprite;
  private blocks = new Container();
  private soldiers = new Container();
  private block = blockTexture();
  private sprites: Sprite[] = [];
  private used = 0;

  private constructor(private textures: Map<string, Texture>) {}

  static async create(textures: Map<string, Texture>): Promise<WarView> {
    const view = new WarView(textures);
    const map = new Sprite(Texture.from(paintMap()));
    map.setSize(WAR.width, WAR.height);
    view.floor = new TilingSprite({ texture: Texture.from(await groundTile()), width: WAR.width, height: WAR.height });
    view.floor.tileScale.set(1.5);
    view.root.addChild(map, view.floor, view.blocks, view.soldiers);
    return view;
  }

  sync(war: WarSim, alpha: number, rect: ViewRect, time: number): void {
    const close = rect.zoom >= SOLDIER_ZOOM;
    this.floor.alpha = Math.max(0, Math.min(1, (rect.zoom - 0.12) / 0.18));
    this.floor.visible = this.floor.alpha > 0;
    this.soldiers.visible = close;
    this.blocks.visible = !close;
    this.used = 0;
    if (close) this.drawSoldiers(war, alpha, rect, time);
    else this.drawBlocks(war, alpha);
    for (let i = this.used; i < this.sprites.length; i++) this.sprites[i].visible = false;
  }

  private drawBlocks(war: WarSim, alpha: number): void {
    while (this.blocks.children.length < war.regiments.length) {
      const s = new Sprite(this.block);
      s.anchor.set(0.5);
      this.blocks.addChild(s);
    }
    war.regiments.forEach((r, i) => {
      const s = this.blocks.children[i] as Sprite;
      s.visible = r.state !== "gone";
      if (!s.visible) return;
      s.position.set(r.prevX + (r.x - r.prevX) * alpha, r.prevY + (r.y - r.prevY) * alpha);
      const size = Math.sqrt(r.strength / WAR.perRegiment);
      s.width = HALF_W * 1.7 * size;
      s.height = HALF_H * 1.7 * size;
      s.tint = r.state === "fight" && (war.tick + r.id) % 8 < 2 ? TEAM_LIGHT[r.faction] : TEAM[r.faction];
    });
  }

  private drawSoldiers(war: WarSim, alpha: number, rect: ViewRect, time: number): void {
    const visible: { r: Regiment; x: number; y: number }[] = [];
    for (const r of war.regiments) {
      if (r.state === "gone") continue;
      const x = r.prevX + (r.x - r.prevX) * alpha;
      const y = r.prevY + (r.y - r.prevY) * alpha;
      if (x + HALF_W < rect.x0 || x - HALF_W > rect.x1 || y + HALF_H < rect.y0 || y - HALF_H > rect.y1) continue;
      visible.push({ r, x, y });
    }
    // de cima para baixo, para quem está à frente cobrir quem está atrás
    visible.sort((a, b) => a.y - b.y);
    for (const { r, x, y } of visible) {
      const dir = r.target ? Math.sign(r.target.x - r.x) || 1 : r.faction === 0 ? 1 : -1;
      const prefix = r.faction === 0 ? "blue/" : "red/";
      for (let rank = 0; rank < WAR.ranks; rank++) {
        const py = y - HALF_H + (rank + 0.5) * WAR.gapY;
        if (py < rect.y0 - 20 || py > rect.y1 + 80) continue;
        // file 0 é a linha de frente; as baixas encurtam a retaguarda
        for (let file = 0; file * WAR.ranks + rank < r.strength; file++) {
          const px = x + dir * (HALF_W - (file + 0.5) * WAR.gapX);
          if (px < rect.x0 - 40 || px > rect.x1 + 40) continue;
          if (this.used >= MAX_SPRITES) return;
          const id = r.id * 1000 + file * WAR.ranks + rank;
          let frame = "attack0";
          if (r.state === "march") frame = `walk${Math.floor(time * 8 + id) % 4}`;
          else if (r.state === "fight" && file < 4) frame = `attack${Math.floor(time * 5 + id * 0.37) % 4}`;
          const texture = this.textures.get(prefix + frame)!;
          const s = this.sprite();
          s.texture = texture;
          s.anchor.set(texture.defaultAnchor!.x, texture.defaultAnchor!.y);
          s.scale.set(dir * 0.38, 0.38);
          s.position.set(px + ((id * 7) % 9) - 4, py + ((id * 5) % 7) - 3 - (r.state === "march" ? Math.abs(Math.sin(time * 12 + id)) * 3 : 0));
        }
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
