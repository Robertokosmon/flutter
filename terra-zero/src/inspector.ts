import { ATLAS_URL, FRAMES } from "./render/atlas";

const ANIMS: [string, string[], number][] = [
  ["Caminhada", ["walk0", "walk1", "walk2", "walk3"], 6],
  ["Ataque", ["attack0", "attack1", "attack2", "attack3"], 4],
  ["Rotação", ["turn0", "turn1", "turn2", "turn3"], 3],
  ["Giro", ["spin0", "spin1", "spin2", "spin3"], 6],
];

/** Toca cada linha das folhas em câmera lenta, com a âncora marcada, para revisar os frames. */
export function createInspector(root: HTMLElement): void {
  const image = new Image();
  image.src = ATLAS_URL;
  const cells: { g: CanvasRenderingContext2D; names: string[]; fps: number }[] = [];
  const grid = root.querySelector(".anims")!;
  for (const faction of ["blue", "red"]) {
    for (const [label, rows, fps] of ANIMS) {
      const figure = document.createElement("figure");
      const c = document.createElement("canvas");
      c.width = c.height = 220;
      const caption = document.createElement("figcaption");
      figure.append(c, caption);
      grid.append(figure);
      cells.push({ g: c.getContext("2d")!, names: rows.map((r) => `${faction}/${r}`), fps });
      caption.textContent = `${faction === "blue" ? "Azul" : "Vermelha"} · ${label}`;
    }
  }
  const draw = (time: number) => {
    requestAnimationFrame(draw);
    if (root.hidden) return;
    for (const { g, names, fps } of cells) {
      const index = Math.floor((time / 1000) * fps) % names.length;
      const f = FRAMES[names[index]];
      g.clearRect(0, 0, 220, 220);
      g.drawImage(image, f.x, f.y, f.w, f.h, 110 - f.ax * f.w, 180 - f.ay * f.h, f.w, f.h);
      g.strokeStyle = "#ffe36b";
      g.beginPath();
      g.moveTo(20, 180.5);
      g.lineTo(200, 180.5);
      g.moveTo(110.5, 170);
      g.lineTo(110.5, 190);
      g.stroke();
      g.fillStyle = "#e9dcc0";
      g.fillText(`frame ${index + 1}`, 6, 214);
    }
  };
  requestAnimationFrame(draw);
}
