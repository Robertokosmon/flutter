import { Container, Sprite, Texture } from "pixi.js";
import { OBSTACLES, WORLD, type Obstacle } from "../sim/config";
import bandstand from "../assets/arena/bandstand.webp";
import bench from "../assets/arena/bench.webp";
import fountain from "../assets/arena/fountain.webp";
import groundUrl from "../assets/arena/ground.jpg";
import palm from "../assets/arena/palm.webp";
import rubble from "../assets/arena/rubble.webp";
import wreck from "../assets/arena/wreck.webp";

/** largura no mapa e altura (0 a 1) do centro da base dentro do desenho */
const PROPS: Record<Obstacle["kind"], { url: string; width: number; anchorY: number }> = {
  fountain: { url: fountain, width: 230, anchorY: 0.67 },
  bandstand: { url: bandstand, width: 250, anchorY: 0.79 },
  wreck: { url: wreck, width: 185, anchorY: 0.65 },
  rubble: { url: rubble, width: 145, anchorY: 0.72 },
  bench: { url: bench, width: 100, anchorY: 0.72 },
  palm: { url: palm, width: 165, anchorY: 0.955 },
};

async function load(url: string): Promise<Texture> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const texture = Texture.from(image);
  texture.source.autoGenerateMipmaps = true;
  texture.source.scaleMode = "linear";
  return texture;
}

export async function buildArena(ground: Container, actors: Container): Promise<void> {
  const floor = new Sprite(await load(groundUrl));
  floor.setSize(WORLD.width, WORLD.height);
  ground.addChild(floor);

  const textures = new Map<string, Texture>();
  await Promise.all(Object.entries(PROPS).map(async ([kind, p]) => textures.set(kind, await load(p.url))));

  for (const o of OBSTACLES) {
    const prop = PROPS[o.kind];
    const sprite = new Sprite(textures.get(o.kind)!);
    sprite.anchor.set(0.5, prop.anchorY);
    const scale = prop.width / sprite.texture.width;
    sprite.scale.set(o.flip ? -scale : scale, scale);
    sprite.position.set(o.x, o.y);
    sprite.zIndex = o.y;
    actors.addChild(sprite);
  }
}
