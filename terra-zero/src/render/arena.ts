import { Container, Sprite, Texture } from "pixi.js";
import { OBSTACLES, WORLD, type Obstacle } from "../sim/config";
import { createRng } from "../sim/rng";

type Ctx = CanvasRenderingContext2D;
const OUTLINE = "#3b2f2a";

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function blob(g: Ctx, x: number, y: number, rx: number, ry: number, fill: string, stroke?: string): void {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = 3;
    g.stroke();
  }
}

function box(g: Ctx, x: number, y: number, w: number, h: number, fill: string, r = 4): void {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = OUTLINE;
  g.lineWidth = 3;
  g.stroke();
}

function tuft(g: Ctx, rng: () => number, x: number, y: number, size: number): void {
  const greens = ["#5d7a3a", "#76924a", "#8ea85a", "#4c6634"];
  for (let i = 0; i < 9; i++) {
    blob(g, x + (rng() - 0.5) * size * 2, y + (rng() - 0.5) * size, size * (0.3 + rng() * 0.4), size * (0.2 + rng() * 0.25), greens[(rng() * 4) | 0]);
  }
}

/** Piso, ruas e fachadas em ruínas, pintados uma única vez numa textura. */
function paintGround(): HTMLCanvasElement {
  const [c, g] = canvas(WORLD.width, WORLD.height);
  const rng = createRng(19);
  const { width: w, height: h } = WORLD;

  g.fillStyle = "#6f665c";
  g.fillRect(0, 0, w, h);

  // praça em pedra portuguesa
  g.fillStyle = "#b9a88c";
  g.fillRect(130, 130, w - 260, h - 230);
  const stones = ["#c6b696", "#ad9c80", "#bfae8d", "#a39279"];
  for (let y = 136; y < h - 106; y += 17) {
    for (let x = 136; x < w - 136; x += 19) {
      const wave = Math.sin((x + Math.sin(y / 90) * 70) / 75) > 0.72;
      blob(g, x + rng() * 6, y + rng() * 5, 8, 7, wave ? "#6d625a" : stones[(rng() * 4) | 0]);
    }
  }
  // manchas e desgaste
  for (let i = 0; i < 260; i++) {
    g.globalAlpha = 0.05 + rng() * 0.09;
    blob(g, rng() * w, rng() * h, 20 + rng() * 90, 10 + rng() * 45, rng() < 0.5 ? "#4a3a2a" : "#e8d9b0");
  }
  g.globalAlpha = 1;
  // rachaduras
  g.strokeStyle = "#5c5046";
  for (let i = 0; i < 90; i++) {
    let x = 150 + rng() * (w - 300);
    let y = 150 + rng() * (h - 270);
    g.lineWidth = 1 + rng() * 2.5;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < 5; s++) g.lineTo((x += (rng() - 0.5) * 60), (y += (rng() - 0.3) * 40));
    g.stroke();
  }
  // faixa de rua apagada
  g.fillStyle = "#cdbb7c";
  for (let x = 20; x < w; x += 120) g.fillRect(x, h - 52, 60, 9);

  // fachadas abandonadas ao norte
  const walls = ["#b98a6a", "#8f9a92", "#c4a873", "#9c7f86", "#a7a095"];
  for (let x = 0; x < w; ) {
    const bw = 170 + rng() * 150;
    const top = 8 + rng() * 34;
    box(g, x, top, bw - 8, 118 - top, walls[(rng() * walls.length) | 0]);
    for (let wx = x + 20; wx < x + bw - 48; wx += 52) {
      box(g, wx, 62, 28, 40, rng() < 0.3 ? "#2c2824" : "#56666a", 12);
      if (rng() < 0.4) {
        g.strokeStyle = "#8a6a46";
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(wx - 4, 66 + rng() * 10);
        g.lineTo(wx + 32, 88 + rng() * 10);
        g.stroke();
      }
    }
    for (let i = 0; i < 4; i++) tuft(g, rng, x + rng() * bw, top + rng() * 10, 14);
    x += bw;
  }

  // vegetação tomando as bordas e brotando das frestas
  for (let i = 0; i < 260; i++) {
    const side = rng();
    const x = side < 0.5 ? (side < 0.25 ? rng() * 160 : w - rng() * 160) : rng() * w;
    const y = side < 0.5 ? rng() * h : side < 0.75 ? 120 + rng() * 40 : h - 110 + rng() * 40;
    tuft(g, rng, x, y, 8 + rng() * 20);
  }
  for (let i = 0; i < 110; i++) tuft(g, rng, 170 + rng() * (w - 340), 170 + rng() * (h - 320), 4 + rng() * 6);
  // detritos
  for (let i = 0; i < 700; i++) {
    g.fillStyle = ["#7b6a58", "#9b8b72", "#8a4f36", "#5f6466"][(rng() * 4) | 0];
    g.fillRect(rng() * w, 130 + rng() * (h - 150), 2 + rng() * 6, 2 + rng() * 4);
  }
  return c;
}

/** Desenha um obstáculo; a base fica em (cx, by). */
function paintProp(o: Obstacle, rng: () => number): { canvas: HTMLCanvasElement; baseY: number } {
  const w = Math.ceil(o.r * 2 + 90);
  const h = Math.ceil(o.r * 2 + (o.kind === "palm" ? 250 : 110));
  const [c, g] = canvas(w, h);
  const cx = w / 2;
  const cy = h - o.r * 0.7 - 12; // centro da pegada no chão
  g.globalAlpha = 0.25;
  blob(g, cx + 10, cy + 8, o.r * 1.1, o.r * 0.65, "#1c140e");
  g.globalAlpha = 1;

  if (o.kind === "fountain") {
    blob(g, cx, cy + 10, o.r, o.r * 0.66, "#8d877c", OUTLINE);
    blob(g, cx, cy - 6, o.r, o.r * 0.66, "#c2bba9", OUTLINE);
    blob(g, cx, cy - 4, o.r * 0.82, o.r * 0.52, "#6c6254", OUTLINE);
    box(g, cx - 14, cy - 82, 28, 82, "#aaa290", 8);
    blob(g, cx, cy - 82, 42, 18, "#c2bba9", OUTLINE);
    for (let i = 0; i < 7; i++) tuft(g, rng, cx + (rng() - 0.5) * o.r * 1.5, cy + (rng() - 0.5) * o.r * 0.7, 12);
  } else if (o.kind === "bandstand") {
    blob(g, cx, cy + 8, o.r, o.r * 0.6, "#8f8373", OUTLINE);
    blob(g, cx, cy - 6, o.r, o.r * 0.6, "#b5a790", OUTLINE);
    for (const dx of [-0.75, -0.28, 0.28, 0.75]) box(g, cx + dx * o.r - 5, cy - 92, 10, 96, "#6f7f74", 3);
    g.beginPath();
    g.moveTo(cx - o.r * 1.02, cy - 86);
    g.quadraticCurveTo(cx - 20, cy - 110, cx, cy - 158);
    g.quadraticCurveTo(cx + 20, cy - 110, cx + o.r * 1.02, cy - 86);
    g.quadraticCurveTo(cx, cy - 62, cx - o.r * 1.02, cy - 86);
    g.fillStyle = "#8a5b45";
    g.fill();
    g.strokeStyle = OUTLINE;
    g.lineWidth = 3;
    g.stroke();
    for (let i = 0; i < 6; i++) tuft(g, rng, cx + (rng() - 0.5) * o.r, cy - 100 - rng() * 25, 11);
  } else if (o.kind === "wreck") {
    const paint = rng() < 0.5 ? "#9a5a3c" : "#6d7c74";
    for (const dx of [-36, 36]) blob(g, cx + dx, cy + 14, 15, 15, "#2d2826", OUTLINE);
    box(g, cx - o.r, cy - 24, o.r * 2, 38, paint, 14);
    box(g, cx - 30, cy - 54, 60, 34, paint, 14);
    box(g, cx - 22, cy - 48, 19, 18, "#46555a");
    box(g, cx + 4, cy - 48, 19, 18, "#2c2824");
    for (let i = 0; i < 14; i++) blob(g, cx + (rng() - 0.5) * 84, cy - 20 + rng() * 28, 3 + rng() * 5, 3, "#7d3f27");
    tuft(g, rng, cx - 36, cy + 16, 13);
    tuft(g, rng, cx + 40, cy + 10, 10);
  } else if (o.kind === "rubble") {
    for (let i = 0; i < 16; i++) {
      const bw = 14 + rng() * 26;
      box(g, cx + (rng() - 0.5) * o.r * 1.7 - bw / 2, cy - 30 + rng() * 34, bw, 10 + rng() * 14, ["#a89c8a", "#9a624a", "#857d72"][(rng() * 3) | 0], 3);
    }
    g.strokeStyle = "#6a4535";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(cx - 20, cy - 10);
    g.lineTo(cx + 14, cy - 60);
    g.stroke();
    tuft(g, rng, cx + 20, cy + 8, 12);
  } else {
    // palmeira-imperial
    box(g, cx - 9, cy - 190, 18, 196, "#a09482", 8);
    g.lineWidth = 2;
    for (let y = cy - 176; y < cy; y += 16) {
      g.beginPath();
      g.moveTo(cx - 8, y);
      g.lineTo(cx + 8, y + 3);
      g.stroke();
    }
    box(g, cx - 7, cy - 208, 14, 30, "#6f8d46", 6);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const lx = cx + Math.cos(a) * 52;
      const ly = cy - 202 + Math.sin(a) * 24;
      g.beginPath();
      g.moveTo(cx, cy - 206);
      g.quadraticCurveTo((cx + lx) / 2, ly - 34, lx, ly + 12);
      g.quadraticCurveTo((cx + lx) / 2, ly - 12, cx, cy - 198);
      g.fillStyle = i % 2 ? "#5d7d39" : "#749449";
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = OUTLINE;
      g.stroke();
    }
  }
  return { canvas: c, baseY: cy };
}

export function buildArena(ground: Container, actors: Container): void {
  ground.addChild(new Sprite(Texture.from(paintGround())));
  const rng = createRng(7);
  for (const o of OBSTACLES) {
    const prop = paintProp(o, rng);
    const sprite = new Sprite(Texture.from(prop.canvas));
    sprite.anchor.set(0.5, prop.baseY / prop.canvas.height);
    sprite.position.set(o.x, o.y);
    sprite.zIndex = o.y;
    actors.addChild(sprite);
  }
}
