// Micro-benchmark for the per-frame work of the Due/memory figure.
// Not part of `npm test`: run it directly to compare the current implementation
// against a revision of src/three/scenes.ts, e.g.
//
//   npm run bench:memory
//   git stash push src/three/scenes.ts && npm run bench:memory ; git stash pop
//
// It drives the real `setupMemory` animator through full up/down tier sweeps and
// reports the average CPU time each animation frame spends rebuilding instances.
import test from 'node:test';
import * as THREE from 'three';
import { setupMemory } from '../../src/three/scenes.ts';

const WARMUP_SWEEPS = 20;
const MEASURED_SWEEPS = 200;
const FRAMES_PER_SWEEP = 120;

function makeRunner() {
  const root = new THREE.Group();
  const animators: ((t: number, dt: number) => boolean)[] = [];
  const fig = {
    root,
    dirty: false,
    add: (a: (t: number, dt: number) => boolean) => animators.push(a),
    invalidate: () => {},
  };
  const api = setupMemory(fig as never);
  const mesh = root.children[0].children[0] as THREE.InstancedMesh;
  const anim = animators[0];
  // The render loop clears the dirty flag after uploading the buffer; emulate that
  // so the benchmark measures the CPU work of the animator, not three's upload state.
  return (sweeps: number) => {
    for (let k = 0; k < sweeps; k++) {
      api.update({ chip: k % 2 ? 5 : 0 });
      for (let f = 0; f < FRAMES_PER_SWEEP; f++) {
        anim(0, 1 / 60);
        mesh.instanceMatrix.needsUpdate = false;
      }
    }
  };
}

test('place() cost per animation frame', () => {
  const run = makeRunner();
  run(WARMUP_SWEEPS);

  const t0 = performance.now();
  run(MEASURED_SWEEPS);
  const elapsed = performance.now() - t0;

  const frames = MEASURED_SWEEPS * FRAMES_PER_SWEEP;
  console.log(
    `memory figure: ${frames} animation frames in ${elapsed.toFixed(1)} ms ` +
      `=> ${((elapsed / frames) * 1000).toFixed(2)} us/frame ` +
      `(n=512 instanced cubes, node ${process.version})`,
  );
});

test('setupMemory construction cost', () => {
  const build = () => {
    const root = new THREE.Group();
    const fig = { root, dirty: false, add: () => {}, invalidate: () => {} };
    setupMemory(fig as never);
  };
  for (let i = 0; i < 50; i++) build();
  const REPEATS = 500;
  const t0 = performance.now();
  for (let i = 0; i < REPEATS; i++) build();
  const elapsed = performance.now() - t0;
  console.log(
    `memory figure: ${REPEATS} constructions in ${elapsed.toFixed(1)} ms ` +
      `=> ${((elapsed / REPEATS) * 1000).toFixed(2)} us/figure (node ${process.version})`,
  );
});
