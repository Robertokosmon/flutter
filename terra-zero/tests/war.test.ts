import assert from "node:assert/strict";
import { test } from "node:test";
import { WarSim } from "../src/sim/war";

test("a guerra começa com 1 milhão de soldados e termina", () => {
  const war = new WarSim(1);
  assert.equal(war.alive[0] + war.alive[1], 1_000_000);
  const start = performance.now();
  while (war.winner === null && war.tick < 10 * 1200) war.step();
  console.log(`duração ${war.tick / 10}s, ${((performance.now() - start) / war.tick).toFixed(1)} ms por passo, restantes ${war.alive}`);
  assert.notEqual(war.winner, null);
  for (const f of [0, 1]) {
    const sum = war.regiments.filter((r) => r.faction === f).reduce((n, r) => n + r.strength, 0);
    assert.equal(war.alive[f], sum);
  }
});
