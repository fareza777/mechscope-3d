import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { descriptor } from '../src/mechanisms/peacock/index.js';
import { DEFAULT_INPUTS, D, TAU, inputsOf, cycleHz, poseAt, sample, distance } from '../src/mechanisms/peacock/kin.js';

const corners = [.65, 1.15].flatMap(fan => [.25, 1.2].flatMap(strut => [.15, 1].map(shimmer => ({ fan, strut, shimmer }))));
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const finite = value => {
  if (typeof value === 'number') assert.ok(Number.isFinite(value));
  else if (value && typeof value === 'object') Object.values(value).forEach(finite);
};
const withoutTime = ({ t, ...state }) => state;
const close = (a, b, eps = 1e-8) => {
  if (typeof a === 'number') near(a, b, eps);
  else if (a && typeof a === 'object') { assert.deepEqual(Object.keys(a), Object.keys(b)); Object.keys(a).forEach(key => close(a[key], b[key], eps)); }
  else assert.equal(a, b);
};
const node = (model, id) => {
  const value = model.group.getObjectByName(`pavo.${id}`);
  assert.ok(value, id); return value;
};
const point = (matrix, p = [0, 0, 0]) => new THREE.Vector3(...p).applyMatrix4(matrix).toArray();
const nearPoint = (a, b, eps = 3e-6) => near(distance(a, b), 0, eps);

test('PAVO F24 deterministic inputs, full cycle and exact rigid-link kinematics', () => {
  assert.equal(descriptor.id, 'pavo-f24');
  assert.equal(descriptor.collection, '036');
  assert.equal(descriptor.defaultInputs, DEFAULT_INPUTS);
  assert.equal(descriptor.cycleHz, cycleHz);
  assert.equal(descriptor.sample, sample);
  assert.deepEqual(inputsOf({ tempo: -1, fan: 0, strut: 0, shimmer: 0 }), { tempo: .035, fan: .65, strut: .25, shimmer: .15 });
  assert.deepEqual(inputsOf({ tempo: 2, fan: 2, strut: 2, shimmer: 2 }), { tempo: .12, fan: 1.15, strut: 1.2, shimmer: 1 });
  for (const bad of [NaN, Infinity, -Infinity, undefined, null, 'bad', false]) {
    assert.deepEqual(inputsOf({ tempo: bad, fan: bad, strut: bad, shimmer: bad }), DEFAULT_INPUTS);
  }
  assert.deepEqual(sample(NaN), sample(0));
  for (const input of [DEFAULT_INPUTS, ...corners]) for (let i = 0; i < 48; i++) {
    const p = i / 48, state = poseAt(p, input); finite(state);
    assert.equal(state.feathers.length, 24);
    for (const feather of state.feathers) {
      let expected = feather.root;
      feather.links.forEach((link, j) => {
        nearPoint(link.start, expected, 1e-10);
        near(distance(link.start, link.end), link.length, 1e-10);
        near(link.length, D.featherSegments[j] * feather.factor, 1e-12);
        expected = link.end;
      });
    }
    for (const leg of state.legs) {
      near(distance(leg.hip, leg.knee), D.femur, 1e-10);
      near(distance(leg.knee, leg.ankle), D.tarsus, 1e-10);
      near(leg.residual, 0, 1e-10);
      assert.ok(leg.foot[1] >= D.footHeight);
    }
  }
  for (const input of [DEFAULT_INPUTS, ...corners]) {
    const period = 1 / cycleHz(input), repeated = sample(.371 + period, input);
    close(withoutTime(sample(.371, input)), withoutTime(repeated));
    close(withoutTime(sample(0, input)), withoutTime(sample(period, input)));
  }
});

test('PAVO model nodes agree with sampled chains and retain substantial independent motion', async () => {
  const model = await descriptor.createModel();
  try {
    assert.ok(model.parts.length >= 200);
    assert.equal(model.parts.filter(p => /pavo\.tail\.\d\d\.eye$/.test(p.id)).length, 24);
    assert.equal(model.parts.filter(p => /pavo\.tail\.\d\d\.link\.\d$/.test(p.id)).length, 72);
    assert.equal(model.parts.filter(p => /pavo\.tail\.\d\d\.servo$/.test(p.id)).length, 24);
    for (const input of corners) for (const p of [.013, .237, .491, .733]) {
      const state = poseAt(p, input); model.update(state, { quality: 'high', mode: 'solid', explode: 0 });
      model.group.updateMatrixWorld(true);
      nearPoint(point(node(model, 'tail.drive').matrixWorld), state.tail.origin);
      state.feathers.forEach(feather => feather.links.forEach((link, j) => {
        const n = node(model, `tail.${feather.id}.link.${j + 1}`);
        nearPoint(point(n.matrixWorld), link.start);
        nearPoint(point(n.matrixWorld, [0, link.length, 0]), link.end);
      }));
      state.legs.forEach((leg, i) => {
        const label = leg.side < 0 ? 'Left' : 'Right';
        nearPoint(point(node(model, `leg.${label}.femur`).matrixWorld, [0, D.femur, 0]), leg.knee);
        nearPoint(point(node(model, `leg.${label}.tarsus`).matrixWorld, [0, D.tarsus, 0]), leg.ankle);
        assert.equal(state.legs[i].side, leg.side);
      });
      for (const mesh of model.pickables) for (let k = 0; k < mesh.count * 16; k++) assert.ok(Number.isFinite(mesh.instanceMatrix.array[k]));
    }
    const moving = ['tail.drive', 'tail.01.eye', 'tail.12.link.2', 'tail.24.servo', 'head', 'head.beak', 'head.crest.3', 'wing.Left.upper', 'wing.Right.fore', 'thorax.shutter.L', 'heart.rotor'];
    const snapshots = [.017, .233, .497, .749].map(phase => {
      model.update(poseAt(phase)); model.group.updateMatrixWorld(true);
      return moving.map(id => node(model, id).matrixWorld.clone());
    });
    moving.forEach((id, i) => assert.ok(snapshots.some((a, j) => j && !a[i].equals(snapshots[0][i])), `${id} moves`));
    assert.ok(model.stats.triangles > 10000 && model.stats.triangles <= 200000);
    assert.ok(model.stats.drawCalls <= 40);
  } finally { model.dispose(); model.dispose(); }
  assert.equal(model.group.children.length, 0);
  assert.equal(model.pickables.length, 0);
});
