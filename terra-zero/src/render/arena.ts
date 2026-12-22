import { Container, Sprite, Texture } from "pixi.js";
import { DECOR, OBSTACLES, WORLD, type PropKind } from "../sim/config";
import groundUrl from "../assets/arena/ground.jpg";

const FILES = import.meta.glob<string>("../assets/arena/*.webp", { eager: true, import: "default" });

/** largura no mapa e altura (0 a 1) do centro da base dentro do desenho */
export const PROP_SIZES: Record<PropKind, [width: number, anchorY: number]> = {
  fountain: [230, 0.67], bandstand: [250, 0.79], wreck: [185, 0.65], car2: [190, 0.65],
  rubble: [145, 0.72], bricks: [150, 0.66], bench: [100, 0.72], bench2: [110, 0.72],
  palm: [165, 0.955], palm2: [170, 0.95], boulder: [160, 0.68], rocks: [145, 0.62],
  wall: [175, 0.8], brickwall: [185, 0.76], bin: [110, 0.68], tin: [165, 0.86],
  fence: [175, 0.74], ipe: [270, 0.92], oak: [285, 0.92], tree: [200, 0.93],
  bush: [125, 0.7], pebbles: [110, 0.5], slab: [200, 0.5], grass: [115, 0.75],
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

export async function loadProps(): Promise<Map<string, Texture>> {
  const textures = new Map<string, Texture>();
  await Promise.all(
    Object.entries(FILES).map(async ([path, url]) => textures.set(path.slice(path.lastIndexOf("/") + 1, -5), await load(url))),
  );
  return textures;
}

export async function buildArena(ground: Container, actors: Container): Promise<void> {
  const floor = new Sprite(await load(groundUrl));
  floor.setSize(WORLD.width, WORLD.height);
  ground.addChild(floor);

  const textures = await loadProps();

  for (const o of [...OBSTACLES, ...DECOR]) {
    const [width, anchorY] = PROP_SIZES[o.kind];
    const sprite = new Sprite(textures.get(o.kind)!);
    sprite.anchor.set(0.5, anchorY);
    const scale = width / sprite.texture.width;
    sprite.scale.set(o.flip ? -scale : scale, scale);
    sprite.position.set(o.x, o.y);
    sprite.zIndex = o.y;
    (o.flat === 0 ? ground : actors).addChild(sprite);
  }
}
