import { Rectangle, Texture } from "pixi.js";
import data from "../assets/atlas.json";
import url from "../assets/atlas.png";

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
  ax: number;
  ay: number;
}

export const FRAMES = data as Record<string, Frame>;
export const ATLAS_URL = url;

export async function loadAtlas(): Promise<Map<string, Texture>> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const base = Texture.from(image);
  base.source.autoGenerateMipmaps = true;
  base.source.scaleMode = "linear";
  base.source.mipmapFilter = "linear";
  return new Map(
    Object.entries(FRAMES).map(([name, f]) => [
      name,
      new Texture({ source: base.source, frame: new Rectangle(f.x, f.y, f.w, f.h), defaultAnchor: { x: f.ax, y: f.ay } }),
    ]),
  );
}
