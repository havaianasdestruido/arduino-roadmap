// Regression tests for the incremental update in `setupMemory` (src/three/scenes.ts).
//
// The Due/memory figure eases its 512 instanced cubes between tier sizes on every
// animation frame. `place()` used to rebuild all 512 matrices each frame; it now
// writes only the two cubes straddling the easing front plus newly revealed ones.
// These tests pin the exact instance data the original loop produced, so the fast
// path cannot drift from it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TIERS, TIER_COLORS, setupMemory } from '../src/three/scenes.ts';

const N = 512;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};

/** Reference: the cube position used by the original loop. */
function cubePosition(i: number): [number, number, number] {
  return [(i % 8) - 3.5, Math.floor(i / 64) + 0.5, 3.5 - (Math.floor(i / 8) % 8)];
}

/** Reference: per-cube scale the original loop wrote for a given easing value. */
function cubeScale(cur: number, i: number): number {
  return Math.max(0.001, smooth(clamp(cur - i)));
}

interface Harness {
  fig: { root: THREE.Group; dirty: boolean; add(a: (t: number, dt: number) => boolean): void; invalidate(): void };
  animators: ((t: number, dt: number) => boolean)[];
  mesh: THREE.InstancedMesh;
  api: { update(p: Record<string, unknown>): void };
}

function makeFigure(): Harness {
  const root = new THREE.Group();
  const animators: ((t: number, dt: number) => boolean)[] = [];
  const fig = {
    root,
    dirty: false,
    add: (a: (t: number, dt: number) => boolean) => animators.push(a),
    invalidate: () => {},
  };
  const api = setupMemory(fig as never);
  // setupMemory adds one group holding [instanced cubes, wire frame]
  const mesh = root.children[0].children[0] as THREE.InstancedMesh;
  return { fig, animators, mesh, api };
}

/** Reads back cube `i` as the six independent values scale+translation are made of. */
function readCube(mesh: THREE.InstancedMesh, i: number): { scale: number; at: number[] } {
  const m = new THREE.Matrix4().fromArray(mesh.instanceMatrix.array as Float32Array, i * 16);
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  m.decompose(p, q, s);
  assert.ok(Math.abs(q.x) + Math.abs(q.y) + Math.abs(q.z) < 1e-6 && Math.abs(1 - q.w) < 1e-6, 'cubes are never rotated');
  assert.ok(Math.abs(s.x - s.y) < 1e-6 && Math.abs(s.y - s.z) < 1e-6, 'cubes are uniformly scaled');
  return { scale: s.x, at: [p.x, p.y, p.z] };
}

test('every rendered cube matches the original all-cubes formula, on the way up and down', () => {
  const { animators, mesh, api } = makeFigure();
  const anim = animators[0];

  // Drive the animation the way the slider does: full sweeps in both directions,
  // including interrupts mid-ease, then verify every visible cube after every frame.
  let cur = 8; // setupMemory starts at the first tier
  const targetOf = (tier: number) => TIERS[tier];
  const step = (target: number) => {
    // mirrors the animator's own easing so the expected `cur` stays in sync
    const diff = target - cur;
    const stepBy = Math.max(50, Math.abs(diff) * 6) * (1 / 60);
    cur = Math.abs(diff) <= stepBy ? target : cur + Math.sign(diff) * stepBy;
    anim(0, 1 / 60);
    mesh.instanceMatrix.needsUpdate = false;
  };

  const sequence = [5, 0, 5, 4, 1, 3, 2, 5, 0];
  for (const tier of sequence) {
    api.update({ chip: tier });
    for (let f = 0; f < 60; f++) step(targetOf(tier));
    assert.equal(mesh.count, Math.max(1, Math.min(N, Math.ceil(cur))), 'instanced count is ceil(cur)');
    for (let i = 0; i < mesh.count; i++) {
      const got = readCube(mesh, i);
      // instance matrices are stored as Float32Array, so compare at float32 precision
      assert.equal(got.scale, Math.fround(cubeScale(cur, i)), `scale of cube ${i} at cur=${cur}`);
      assert.deepEqual(got.at, cubePosition(i), `position of cube ${i}`);
    }
  }
});

test('cubes that have stopped growing keep the identity scale of the original loop', () => {
  const { animators, mesh, api } = makeFigure();
  const anim = animators[0];
  api.update({ chip: TIERS.length - 1 }); // grow to all 512 cubes
  for (let f = 0; f < 400; f++) {
    anim(0, 1 / 60);
    mesh.instanceMatrix.needsUpdate = false;
  }
  assert.equal(mesh.count, N);
  for (const i of [0, 1, 255, 510, 511]) {
    const got = readCube(mesh, i);
    assert.equal(got.scale, 1, `cube ${i} fully grown`);
    assert.deepEqual(got.at, cubePosition(i));
  }
});

test('tier colours tile 1..512 with one colour per memory step', () => {
  const { mesh } = makeFigure();
  const colors = mesh.instanceColor!.array as Float32Array;
  assert.equal(colors.length, N * 3);
  for (let i = 0; i < N; i++) {
    const want = new THREE.Color(TIER_COLORS[TIERS.findIndex((t) => i < t)]);
    // instance colours are stored as Float32Array too
    assert.equal(colors[i * 3], Math.fround(want.r), `colour r of cube ${i}`);
    assert.equal(colors[i * 3 + 1], Math.fround(want.g), `colour g of cube ${i}`);
    assert.equal(colors[i * 3 + 2], Math.fround(want.b), `colour b of cube ${i}`);
  }
});

test('an empty-to-full sweep visits every tier without gaps', () => {
  const { animators, mesh, api } = makeFigure();
  const anim = animators[0];
  const counts: number[] = [];
  for (let tier = 0; tier < TIERS.length; tier++) {
    api.update({ chip: tier });
    for (let f = 0; f < 400; f++) {
      anim(0, 1 / 60);
      mesh.instanceMatrix.needsUpdate = false;
    }
    counts.push(mesh.count);
  }
  assert.deepEqual(counts, TIERS, 'instanced count settles on the tier size');
  // and back down again
  for (let tier = TIERS.length - 1; tier >= 0; tier--) {
    api.update({ chip: tier });
    for (let f = 0; f < 400; f++) {
      anim(0, 1 / 60);
      mesh.instanceMatrix.needsUpdate = false;
    }
    assert.equal(mesh.count, TIERS[tier], `shrinks back to tier ${tier}`);
  }
});
