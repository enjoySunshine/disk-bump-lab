import assert from "node:assert";
import {it} from "vitest";
import {forceCollide, forceSimulation} from "d3-force";

// The two-disk scene from the lab record:
//   left disk  radius 10, departure (0, 0)
//   right disk radius 16, departure (12, 9)
// Start spacing is 15 < 10 + 16 = 26, so the disks begin overlapping by 11.
// Collision strength 1, one push round per beat (iterations = 1);
// velocity decay and alpha cooling stay at the stepper defaults;
// the timer (metronome) is stopped and the simulation is advanced
// manually, one tick per cell, for exactly eight cells.
function runEightCells() {
  const left = {x: 0, y: 0, r: 10};
  const right = {x: 12, y: 9, r: 16};

  const collide = forceCollide(d => d.r).strength(1).iterations(1);
  const simulation = forceSimulation([left, right]).stop().force("collide", collide);

  const frames = [];
  frames.push({
    k: 0,
    lx: left.x, ly: left.y, rx: right.x, ry: right.y,
    d: Math.hypot(right.x - left.x, right.y - left.y)
  });

  for (let k = 1; k <= 8; k++) {
    simulation.tick();
    frames.push({
      k,
      lx: left.x, ly: left.y, rx: right.x, ry: right.y,
      d: Math.hypot(right.x - left.x, right.y - left.y)
    });
  }

  return {left, right, frames, simulation};
}

const round4 = v => Math.round(v * 1e4) / 1e4;

it("bump scene starts overlapping at distance 15", () => {
  const {frames} = runEightCells();
  assert.strictEqual(frames[0].d, 15);
  assert.strictEqual(10 + 16, 26);
  assert.strictEqual(26 - frames[0].d, 11);
});

it("bump scene reaches the recorded eighth-cell coordinates", () => {
  const {left, right, frames} = runEightCells();
  const f8 = frames[8];

  assert.strictEqual(round4(left.x), -9.3327);
  assert.strictEqual(round4(left.y), -6.9995);
  assert.strictEqual(round4(right.x), 15.6456);
  assert.strictEqual(round4(right.y), 11.7342);

  assert.strictEqual(round4(f8.lx), -9.3327);
  assert.strictEqual(round4(f8.ly), -6.9995);
  assert.strictEqual(round4(f8.rx), 15.6456);
  assert.strictEqual(round4(f8.ry), 11.7342);
});

it("eighth-cell center distance is 31.2229, not the touching distance 26", () => {
  const {frames} = runEightCells();
  assert.strictEqual(round4(frames[8].d), 31.2229);
  assert.strictEqual(round4(frames[8].d - 26), 5.2229);
  assert.ok(frames[2].d < 26 && frames[3].d > 26); // touching crossed between beats 2 and 3
});

it("small disk travels 11.6659 toward lower-left, big disk 4.5570 toward upper-right", () => {
  const {left, right} = runEightCells();
  const moveLeft = Math.hypot(left.x - 0, left.y - 0);
  const moveRight = Math.hypot(right.x - 12, right.y - 9);

  assert.strictEqual(round4(moveLeft), 11.6659);
  assert.strictEqual(round4(moveRight), 4.557);

  // Both moves lie on the departure axis (12, 9) = 15 * (0.8, 0.6), opposite signs.
  assert.ok(left.x < 0 && left.y < 0);
  assert.ok(right.x > 12 && right.y > 9);
  assert.ok(Math.abs(left.x / moveLeft + 0.8) < 1e-9);
  assert.ok(Math.abs(left.y / moveLeft + 0.6) < 1e-9);
  assert.ok(Math.abs((right.x - 12) / moveRight - 0.8) < 1e-9);
  assert.ok(Math.abs((right.y - 9) / moveRight - 0.6) < 1e-9);

  // Final spacing = initial spacing + the two outward travels.
  assert.strictEqual(round4(15 + moveLeft + moveRight), 31.2229);
  // Travel ratio equals the inverse squared-radius weighting used by collide.
  assert.ok(Math.abs(moveLeft / moveRight - 16 ** 2 / 10 ** 2) < 1e-6);
});
