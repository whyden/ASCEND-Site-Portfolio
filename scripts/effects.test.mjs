import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import ts from "typescript";

const source = await readFile(new URL("../src/lib/effects.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020 },
});
const { deviceEffectsReason, FrameHealth, EFFECTS_BOOTSTRAP } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);

// First-paint policy and runtime policy must agree, including unavailable browser hints.
for (const [memory, cores, save, reduced, reason] of [
  [2, 8, false, false, "hardware"],
  [4, 2, false, false, "hardware"],
  [4, 8, false, false, "capable"],
  [8, 8, false, false, "capable"],
  [undefined, 2, false, false, "capable"],
  [undefined, undefined, false, false, "capable"],
  [8, 8, true, false, "save-data"],
  [8, 8, false, true, "reduced-motion"],
]) {
  assert.equal(deviceEffectsReason(memory, cores, save, reduced), reason);
  const document = { documentElement: { dataset: {} } };
  vm.runInNewContext(EFFECTS_BOOTSTRAP, {
    navigator: { deviceMemory: memory, hardwareConcurrency: cores, connection: { saveData: save } },
    matchMedia: () => ({ matches: reduced }), document,
  });
  assert.equal(document.documentElement.dataset.effectsReason, reason);
  assert.equal(document.documentElement.dataset.effects, reason === "capable" ? "full" : "lite");
}

for (const hz of [30, 60, 120]) {
  const health = new FrameHealth();
  for (let frame = 0; frame < hz * 8; frame++) assert.equal(health.sample(frame * 1000 / hz), false);
}
const spike = new FrameHealth();
let now = 0;
for (let frame = 0; frame < 500; frame++) {
  now += frame === 70 ? 350 : 1000 / 60;
  assert.equal(spike.sample(now), false, "one hitch must not disable full effects");
}
const slow = new FrameHealth();
let downgraded = false;
for (let frame = 0; frame < 140; frame++) downgraded ||= slow.sample(frame * 40);
assert.equal(downgraded, true, "sustained 25 fps should request lite effects");
slow.reset();
for (let frame = 0; frame < 240; frame++) assert.equal(slow.sample(frame * 1000 / 60), false);
console.log("Effects tests passed: initial policy, missing hints, preferences, 30/60/120 Hz, isolated hitch, sustained slowdown, reset.");
