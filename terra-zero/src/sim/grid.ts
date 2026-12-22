import { WORLD } from "./config";
import type { Unit } from "./types";

const CELL = 64;
const COLS = Math.ceil(WORLD.width / CELL);
const ROWS = Math.ceil(WORLD.height / CELL);

/** Grade espacial para consultas de vizinhança sem comparar todos com todos. */
export class Grid {
  private cells: Unit[][] = Array.from({ length: COLS * ROWS }, () => []);

  rebuild(units: readonly Unit[]): void {
    for (const cell of this.cells) cell.length = 0;
    for (const u of units) {
      if (u.action !== "dead") this.cells[this.row(u.y) * COLS + this.col(u.x)].push(u);
    }
  }

  forEachNear(x: number, y: number, radius: number, visit: (u: Unit) => void): void {
    for (let r = this.row(y - radius); r <= this.row(y + radius); r++) {
      for (let c = this.col(x - radius); c <= this.col(x + radius); c++) {
        for (const u of this.cells[r * COLS + c]) visit(u);
      }
    }
  }

  private col(x: number): number {
    return Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL)));
  }

  private row(y: number): number {
    return Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL)));
  }
}
