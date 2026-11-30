import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { descriptor } from '../src/mechanisms/helios/index.js';
import { DEFAULT_INPUTS, D, inputsOf, cycleHz, sample, poseAt, distance } from '../src/mechanisms/helios/kin.js';

const corners = [0, 1].flatMap(service => [.2, 1].flatMap(flux => [0, 1].map(inject => ({ service, flux, inject }))));
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const finite = value => { if (typeof value === 'number') assert.ok(Number.isFinite(value)); else if (value && typeof value === 'object') Object.values(value).forEach(finite); };
const close = (a, b, eps = 1e-8) => {
  if (typeof a === 'number') near(a, b, eps);
  else if (a && typeof a === 'object') { assert.deepEqual(Object.keys(a), Object.keys(b)); Object.keys(a).forEach(key => close(a[key], b[key], eps)); }
  else assert.equal(a, b);
};
const withoutTime = ({ t, ...state }) => state;
const node = (model, id) => { const n = model.group.getObjectByName(`helios.${id}`); assert.ok(n, id); return n; };
const point = (matrix, p = [0, 0, 0]) => new THREE.Vector3(...p).applyMatrix4(matrix).toArray();
const nearPoint = (a, b, eps = 3e-6) => near(distance(a, b), 0, eps);

test('HELIOS deterministic bounds, exact coil state and rigid six-arm kinematics', () => {
  assert.equal(descriptor.id, 'helios-r12'); assert.equal(descriptor.collection, '037');
  assert.equal(descriptor.defaultInputs, DEFAULT_INPUTS); assert.equal(descriptor.cycleHz, cycleHz); assert.equal(descriptor.sample, sample);
  assert.deepEqual(inputsOf({ cadence: -9, flux: -9, service: -9, inject: -9 }), { cadence: .03, flux: .2, service: 0, inject: 0 });
  assert.deepEqual(inputsOf({ cadence: 2, flux: 2, service: 2, inject: 2 }), { cadence: .11, flux: 1, service: 1, inject: 1 });
  for (const bad of [NaN, Infinity, -Infinity, undefined, null, 'bad', false]) assert.deepEqual(inputsOf({ cadence: bad, flux: bad, service: bad, inject: bad }), DEFAULT_INPUTS);
  assert.deepEqual(sample(NaN), sample(0));
  for (const input of [DEFAULT_INPUTS, ...corners]) for (let i = 0; i < 240; i++) {
    const s = poseAt(i / 240, input); finite(s);
    assert.equal(s.coils.length, 12); assert.equal(s.arms.length, 6); assert.equal(s.pumps.length, 6); assert.equal(s.fluxRotors.length, 3);
    s.coils.forEach((coil, i) => {
      near(distance(coil.root, [coil.root[0], D.reactorY, coil.root[2]]), 0);
      near(Math.hypot(coil.root[0], coil.root[2]), D.majorRadius + coil.slide, 1e-10);
      assert.ok(coil.slide >= 0 && coil.slide <= .1500001); assert.equal(coil.index, i);
    });
    s.arms.forEach(arm => {
      near(distance(arm.root, arm.knee), D.upperArm, 1e-10);
      near(distance(arm.knee, arm.wrist), D.forearm, 1e-10);
      near(arm.residual, 0, 1e-10); assert.ok(arm.reach < D.upperArm + D.forearm); assert.ok(arm.wrist[1] >= D.reactorY - .105 - 1e-9);
    });
  }
  for (const input of [DEFAULT_INPUTS, ...corners]) {
    const period = 1 / cycleHz(input);
    close(withoutTime(sample(.317, input)), withoutTime(sample(.317 + period, input)));
    close(withoutTime(sample(0, input)), withoutTime(sample(period, input)));
  }
  assert.deepEqual([.075, .26, .48, .70, .90].map(phase => poseAt(phase).act), ['CHARGE', 'CONFINEMENT', 'REMOTE SERVICE', 'INJECTION', 'RECOVER']);
});

test('HELIOS rendered assemblies follow solved endpoints and retain rich moving machinery', async () => {
  const model = await descriptor.createModel();
  try {
    assert.equal(model.parts.length, 115);
    assert.equal(model.parts.filter(p => /helios\.coil\.\d\d\.cassette$/.test(p.id)).length, 12);
    assert.equal(model.parts.filter(p => /helios\.plasma\.strand\.\d$/.test(p.id)).length, 3);
    assert.equal(model.parts.filter(p => /helios\.arm\.A\d\.upper$/.test(p.id)).length, 6);
    assert.equal(model.parts.filter(p => /helios\.arm\.A\d\.jaw\.[LR]$/.test(p.id)).length, 12);
    assert.equal(model.parts.filter(p => /helios\.pump\.\d\.piston$/.test(p.id)).length, 6);
    for (const input of corners) for (const phase of [.013, .237, .491, .733]) {
      const s = poseAt(phase, input); model.update(s, { quality: 'high', mode: 'solid', explode: 0 }); model.group.updateMatrixWorld(true);
      s.coils.forEach((coil, i) => nearPoint(point(node(model, `coil.${String(i + 1).padStart(2, '0')}.socket`).matrixWorld), coil.root));
      s.arms.forEach((arm, i) => {
        const id = `A${i + 1}`;
        nearPoint(point(node(model, `arm.${id}.upper`).matrixWorld), arm.root);
        nearPoint(point(node(model, `arm.${id}.upper`).matrixWorld, [0, D.upperArm, 0]), arm.knee);
        nearPoint(point(node(model, `arm.${id}.fore`).matrixWorld, [0, D.forearm, 0]), arm.wrist);
        nearPoint(point(node(model, `arm.${id}.tool`).matrixWorld), arm.wrist);
      });
      nearPoint(point(node(model, 'injector.carriage').matrixWorld), [0, s.injector.y, 0]);
      for (const mesh of model.pickables) for (let j = 0; j < mesh.count * 16; j++) assert.ok(Number.isFinite(mesh.instanceMatrix.array[j]));
    }
    const moving = ['guide-torus', 'coil.01.socket', 'coil.02.cassette', 'plasma.strand.2', 'calibration.rotor', 'injector.carriage', 'injector.iris', 'pump.1.piston', 'pump.4.flywheel', 'arm.A2.upper', 'arm.A4.fore', 'arm.A6.jaw.L'];
    const series = [.017, .231, .497, .761].map(phase => {
      model.update(poseAt(phase)); model.group.updateMatrixWorld(true); return moving.map(id => node(model, id).matrixWorld.clone());
    });
    // The guide is fixed; every named service/display assembly must articulate.
    assert.ok(series.every(frames => frames[0].equals(series[0][0])));
    moving.slice(1).forEach((id, i) => assert.ok(series.some((frames, j) => j && !frames[i + 1].equals(series[0][i + 1])), `${id} moves`));
    assert.ok(model.stats.triangles > 10000 && model.stats.triangles <= 200000);
    assert.ok(model.stats.drawCalls <= 40); assert.ok(model.framePoints.length > 100);
  } finally { model.dispose(); model.dispose(); }
  assert.equal(model.group.children.length, 0); assert.equal(model.pickables.length, 0);
});
