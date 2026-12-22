import assert from "node:assert/strict";
import { test } from "node:test";
import { BattleSim } from "../src/sim/battle";

function run(seed: number, perSide: number): BattleSim {
  const sim = new BattleSim({ seed, perSide });
  while (sim.winner === null && sim.tick < 30 * 600) sim.step();
  return sim;
}

for (const perSide of [10, 50, 100, 300]) {
  test(`batalha ${perSide}x${perSide} termina com vencedor`, () => {
    for (const seed of [1, 2, 3]) {
      const sim = run(seed, perSide);
      assert.notEqual(sim.winner, null, `semente ${seed} travou: ${sim.alive}`);
      for (const f of [0, 1]) {
        assert.equal(sim.alive[f], sim.units.filter((u) => u.faction === f && u.action !== "dead").length);
      }
    }
  });
}

test("mesma semente produz a mesma batalha", () => {
  const a = run(42, 50);
  const b = run(42, 50);
  assert.equal(a.tick, b.tick);
  assert.deepEqual(a.alive, b.alive);
});

test("nenhuma facção tem vantagem sistemática", () => {
  let blue = 0;
  const total = 60;
  for (let seed = 1; seed <= total; seed++) if (run(seed, 50).winner === 0) blue++;
  console.log(`vitórias azuis: ${blue}/${total}`);
  assert.ok(blue > total * 0.25 && blue < total * 0.75);
});
