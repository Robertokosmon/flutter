import { RULES } from "../sim/config";
import type { Unit } from "../sim/types";

export interface Pose {
  /** nome do frame sem o prefixo da facção, ex.: "walk2" */
  frame: string;
  flip: boolean;
  /** deslocamento vertical em pixels do mundo */
  lift: number;
  tilt: number;
}

// A folha vermelha não tem uma terceira pose de giro de costas; usa a de "turn2".
const SPIN: readonly (readonly string[])[] = [
  ["spin0", "spin1", "spin2", "spin3"],
  ["spin0", "spin1", "turn2", "spin2"],
];

export function poseFor(u: Unit): Pose {
  const flip = u.facing === "left";
  const up = u.facing === "up";
  const pose: Pose = { frame: "walk1", flip, lift: 0, tilt: 0 };

  if (u.action === "dead") {
    pose.frame = "attack3";
    pose.tilt = Math.min(1, u.time / 0.25) * (flip ? 1.2 : -1.2);
    return pose;
  }
  if (u.action === "spin") {
    const step = Math.min(3, Math.floor((u.time / RULES.spinDuration) * 4));
    pose.frame = SPIN[u.faction][step];
    pose.flip = false;
    pose.lift = Math.sin((u.time / RULES.spinDuration) * Math.PI) * 6;
    return pose;
  }
  if (u.turning > 0 && u.action !== "attack") {
    // turn1 = de costas em 3/4; turn3 = frente voltada para a esquerda
    pose.frame = up ? "turn1" : "turn3";
    pose.flip = u.facing === "right";
    return pose;
  }
  if (u.action === "attack") {
    const phase = u.time < RULES.windup ? 0 : u.time < RULES.windup + RULES.strike ? 1 : 2;
    if (up) {
      pose.frame = ["turn2", u.faction === 0 ? "spin2" : "turn1", "turn2"][phase];
      pose.flip = false;
    } else {
      pose.frame = ["attack1", "attack2", "attack3"][phase];
    }
    return pose;
  }
  if (u.action === "walk") {
    const cycle = u.time * 8 + u.id;
    pose.frame = up ? "turn2" : `walk${Math.floor(cycle) % 4}`;
    if (up) pose.flip = false;
    // As folhas não alternam as pernas: o balanço abaixo disfarça isso.
    pose.lift = Math.abs(Math.sin((cycle * Math.PI) / 2)) * 3;
    pose.tilt = Math.sin((cycle * Math.PI) / 2) * 0.05;
    return pose;
  }
  pose.frame = up ? "turn2" : "attack0";
  if (up) pose.flip = false;
  pose.lift = Math.sin(u.time * 3 + u.id) * 0.6;
  return pose;
}
