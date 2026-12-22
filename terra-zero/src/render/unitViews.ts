import { Container, Sprite, Texture } from "pixi.js";
import { RULES } from "../sim/config";
import type { Unit } from "../sim/types";
import { poseFor } from "./anim";

const SPRITE_SCALE = 0.48;
const TEAM = [0x3d6bff, 0xff4a3d];
const BAR_W = 30;

interface View {
  body: Sprite;
  shadow: Sprite;
  barBack: Sprite;
  bar: Sprite;
}

function ringTexture(): Texture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 32;
  const g = c.getContext("2d")!;
  g.beginPath();
  g.ellipse(32, 16, 29, 13, 0, 0, Math.PI * 2);
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = "#fff";
  g.stroke();
  return Texture.from(c);
}

/** Um conjunto de sprites por unidade, reaproveitado entre partidas. */
export class UnitViews {
  private pool: View[] = [];
  private ring = ringTexture();

  constructor(
    private textures: Map<string, Texture>,
    private shadows: Container,
    private actors: Container,
    private bars: Container,
  ) {}

  private create(): View {
    const view: View = {
      body: new Sprite(),
      shadow: new Sprite(this.ring),
      barBack: new Sprite(Texture.WHITE),
      bar: new Sprite(Texture.WHITE),
    };
    view.shadow.anchor.set(0.5);
    view.shadow.width = 34;
    view.shadow.height = 17;
    view.barBack.tint = 0x221a14;
    view.barBack.width = BAR_W + 2;
    view.barBack.height = 6;
    view.bar.height = 4;
    this.shadows.addChild(view.shadow);
    this.actors.addChild(view.body);
    this.bars.addChild(view.barBack, view.bar);
    return view;
  }

  private hide(v: View): void {
    v.body.visible = v.shadow.visible = v.barBack.visible = v.bar.visible = false;
  }

  /** `prev` guarda as posições do passo anterior para interpolar o movimento. */
  sync(units: readonly Unit[], prev: Float32Array, alpha: number): void {
    while (this.pool.length < units.length) this.pool.push(this.create());
    for (let i = units.length; i < this.pool.length; i++) this.hide(this.pool[i]);

    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const v = this.pool[i];
      const dead = u.action === "dead";
      if (dead && u.time >= RULES.deathTime) {
        this.hide(v);
        continue;
      }
      const x = prev[i * 2] + (u.x - prev[i * 2]) * alpha;
      const y = prev[i * 2 + 1] + (u.y - prev[i * 2 + 1]) * alpha;
      const pose = poseFor(u);
      const texture = this.textures.get(`${u.faction === 0 ? "blue" : "red"}/${pose.frame}`)!;
      const body = v.body;
      body.visible = true;
      body.texture = texture;
      body.anchor.set(texture.defaultAnchor!.x, texture.defaultAnchor!.y);
      const squash = u.hurt > 0 && !dead ? 0.92 : 1;
      body.scale.set(pose.flip ? -SPRITE_SCALE : SPRITE_SCALE, SPRITE_SCALE * squash);
      body.position.set(x, y + 8 - pose.lift);
      body.rotation = pose.tilt;
      body.tint = dead ? 0x99887f : u.hurt > 0 ? 0xffc2b8 : 0xffffff;
      body.alpha = dead ? Math.min(1, (RULES.deathTime - u.time) / 1.1) : 1;
      body.zIndex = dead ? y - 60 : y;

      v.shadow.visible = !dead;
      v.shadow.tint = TEAM[u.faction];
      v.shadow.position.set(x, y + 7);

      v.bar.visible = v.barBack.visible = !dead;
      v.barBack.position.set(x - BAR_W / 2 - 1, y - 63);
      v.bar.position.set(x - BAR_W / 2, y - 62);
      v.bar.width = (BAR_W * u.hp) / RULES.maxHp;
      v.bar.tint = TEAM[u.faction];
    }
  }
}
