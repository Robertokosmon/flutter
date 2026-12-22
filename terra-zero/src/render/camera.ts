import type { Container } from "pixi.js";
import { WORLD } from "../sim/config";

/** Zoom (roda, pinça) e movimentação (arrastar, WASD, setas). */
export class Camera {
  private width: number = WORLD.width;
  private height: number = WORLD.height;
  private maxZoom = 2.2;
  private x = WORLD.width / 2;
  private y = WORLD.height / 2;
  private zoom = 1;
  private fitted = true;
  private pointers = new Map<number, { x: number; y: number }>();
  private keys = new Set<string>();

  constructor(private world: Container, private view: HTMLElement) {
    view.addEventListener("pointerdown", (e) => {
      view.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    });
    const release = (e: PointerEvent) => this.pointers.delete(e.pointerId);
    view.addEventListener("pointerup", release);
    view.addEventListener("pointercancel", release);
    view.addEventListener("pointermove", (e) => this.drag(e));
    view.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.zoomAt(Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY);
      },
      { passive: false },
    );
    addEventListener("keydown", (e) => this.keys.add(e.key.toLowerCase()));
    addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener("blur", () => this.keys.clear());
    new ResizeObserver(() => (this.fitted ? this.fit() : this.apply())).observe(view);
  }

  /** Troca o mapa que a câmera enquadra. */
  setMap(world: Container, width: number, height: number, maxZoom: number): void {
    this.world = world;
    this.width = width;
    this.height = height;
    this.maxZoom = maxZoom;
    this.fit();
  }

  focus(x: number, y: number, zoom: number): void {
    this.x = x;
    this.y = y;
    this.zoom = zoom;
    this.fitted = false;
    this.apply();
  }

  /** Área do mapa visível na tela. */
  rect(): { x0: number; y0: number; x1: number; y1: number; zoom: number } {
    const w = this.view.clientWidth / 2 / this.zoom;
    const h = this.view.clientHeight / 2 / this.zoom;
    return { x0: this.x - w, y0: this.y - h, x1: this.x + w, y1: this.y + h, zoom: this.zoom };
  }

  private fitZoom(): number {
    return Math.min(this.view.clientWidth / this.width, this.view.clientHeight / this.height);
  }

  fit(): void {
    // Em telas estreitas, aproxima o centro em vez de encolher o campo inteiro.
    const narrow = this.view.clientWidth < this.view.clientHeight;
    this.zoom = narrow ? this.view.clientWidth / (this.width * 0.74) : this.fitZoom();
    this.x = this.width / 2;
    this.y = this.height / 2;
    this.fitted = true;
    this.apply();
  }

  zoomAt(factor: number, sx = this.view.clientWidth / 2, sy = this.view.clientHeight / 2): void {
    const before = this.zoom;
    this.zoom = Math.max(this.fitZoom() * 0.8, Math.min(this.maxZoom, before * factor));
    const k = 1 / before - 1 / this.zoom;
    this.x += (sx - this.view.clientWidth / 2) * k;
    this.y += (sy - this.view.clientHeight / 2) * k;
    this.fitted = false;
    this.apply();
  }

  private pan(dx: number, dy: number): void {
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
    this.fitted = false;
    this.apply();
  }

  private drag(e: PointerEvent): void {
    const last = this.pointers.get(e.pointerId);
    if (!last) return;
    const now = { x: e.offsetX, y: e.offsetY };
    const other = [...this.pointers].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const d0 = Math.hypot(last.x - other.x, last.y - other.y);
      const d1 = Math.hypot(now.x - other.x, now.y - other.y);
      if (d0 > 0) this.zoomAt(d1 / d0, (now.x + other.x) / 2, (now.y + other.y) / 2);
      this.pan((now.x - last.x) / 2, (now.y - last.y) / 2);
    } else {
      this.pan(now.x - last.x, now.y - last.y);
    }
    this.pointers.set(e.pointerId, now);
  }

  update(dt: number): void {
    const has = (...k: string[]) => (k.some((key) => this.keys.has(key)) ? 1 : 0);
    const dx = has("a", "arrowleft") - has("d", "arrowright");
    const dy = has("w", "arrowup") - has("s", "arrowdown");
    if (dx || dy) this.pan(dx * 700 * dt, dy * 700 * dt);
  }

  private apply(): void {
    this.x = Math.max(0, Math.min(this.width, this.x));
    this.y = Math.max(0, Math.min(this.height, this.y));
    this.world.scale.set(this.zoom);
    this.world.position.set(this.view.clientWidth / 2 - this.x * this.zoom, this.view.clientHeight / 2 - this.y * this.zoom);
  }
}
