import * as THREE from 'three';
import { createMechanicalKit } from '../mechanical-kit.js';
import { D, TAU, polar, sample, poseAt } from './kin.js';

export function createModel() {
  const kit = createMechanicalKit('HELIOS R12 · toroidal research and remote-maintenance system');
  const { add, rod, gear, fasteners } = kit;
  const nodes = [], coils = [], arms = [], pumps = [], fluxRotors = [], gyros = [], irisJaws = [];
  let disposed = false, current = sample(0);
  const part = (id, name, system, purpose, how, parent, explode = [0, .12, 0], material = 'Titanium structure, brass bearings, copper windings and dark seals') => {
    const n = kit.part({ id: `helios.${id}`, name, system, function: purpose, how, material, unit: 'm · rad', detail: `${name}. ${purpose} ${how}` }, parent, explode);
    nodes.push(n); return n;
  };
  const box = (n, m, p, s, e = [0, 0, 0], detail = false) => add(n, 'box', m, p, s, e, detail);
  const sphere = (n, m, p, s) => add(n, 'sphere', m, p, s);
  const cyl = (n, m, p, r, length, e = [0, 0, 0], detail = false) => add(n, 'cylinder', m, p, [r, length, r], e, detail);
  const journal = (n, p = [0, 0, 0], r = .025, axis = 'z') => {
    const e = axis === 'x' ? [0, Math.PI / 2, 0] : axis === 'y' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    add(n, 'ring', 'brass', p, [r, r, r], e); add(n, 'bolt', 'dark', p, [r * .35, r * .4, r * .35], e, true);
  };
  const beam = (n, length, width = .020) => {
    for (const x of [-width * 1.35, width * 1.35]) rod(n, 'titanium', [x, 0, 0], [x, length, 0], width * .45);
    for (const y of [.025, length * .5, length - .025]) box(n, 'dark', [0, y, 0], [width * 3.3, .025, width * 2.4]);
    rod(n, 'copper', [0, .02, -width], [0, length - .02, -width], width * .22, true);
    journal(n, [0, 0, 0], width * 1.65); journal(n, [0, length, 0], width * 1.5);
  };

  // Segmented service foundation and fixed manifold.
  const foundation = part('foundation', 'Segmented reactor foundation manifold', 'Foundation', 'Carry the toroidal crown, six manipulators and six coolant stations without hiding the service layout.', 'A low dark foundation disk, copper annular manifolds and twelve bolted radial sectors establish the assembly datum.');
  cyl(foundation, 'dark', [0, .045, 0], 1.30, .09);
  cyl(foundation, 'titanium', [0, .095, 0], 1.23, .014);
  add(foundation, 'ring', 'copper', [0, .125, 0], [.82, .82, .82], [Math.PI / 2, 0, 0]);
  add(foundation, 'ring', 'dark', [0, .135, 0], [1.10, 1.10, 1.10], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24;
    fasteners(foundation, [[1.18 * Math.cos(a), .112, 1.18 * Math.sin(a)]], .017);
  }
  const sectors = Array.from({ length: D.coilCount }, (_, i) => {
    const theta = i * TAU / D.coilCount;
    const n = part(`sector.${i + 1}`, `Radial service sector ${i + 1}`, 'Foundation sectors', 'Anchor one radial service lane and route its coolant branch.', 'A shell sector, dark equipment plinth, paired rails, six louvers and copper branch pipe form one removable cassette.', foundation, [.13 * Math.cos(theta), .04, .13 * Math.sin(theta)]);
    n.position.copy(new THREE.Vector3(...polar(1.02, theta, .17))); n.rotation.y = -theta;
    box(n, 'dark', [0, 0, 0], [.22, .15, .34]);
    box(n, 'shell', [0, .088, 0], [.19, .030, .30]);
    for (const x of [-.073, .073]) rod(n, 'titanium', [x, .12, -.19], [x, .12, .21], .009);
    for (let k = 0; k < 6; k++) box(n, 'teal', [0, .115, -.11 + k * .043], [.115, .012, .012], [0, 0, 0], k > 2);
    rod(n, 'copper', [.105, -.01, -.16], [.105, -.01, .18], .008);
    fasteners(n, [[-.065, .117, -.12], [.065, .117, .12]], .008);
    return n;
  });

  // Twelve radial sliding sockets and fully separate winding cassettes.
  for (let i = 0; i < D.coilCount; i++) {
    const theta = i * TAU / D.coilCount, label = String(i + 1).padStart(2, '0');
    const socket = part(`coil.${label}.socket`, `Field coil ${label} radial service socket`, 'Field coil deployment', 'Support and translate one field-coil station on the outer toroidal rail.', 'A dark clevis, paired trunnions, titanium guide post and copper supply loop constitute the moving radial socket.', undefined, [.18 * Math.cos(theta), .08, .18 * Math.sin(theta)]);
    socket.position.copy(new THREE.Vector3(...polar(D.majorRadius, theta, D.reactorY))); socket.rotation.y = -theta;
    box(socket, 'dark', [0, 0, 0], [.13, .14, .17]);
    for (const side of [-1, 1]) journal(socket, [side * .063, 0, 0], .033, 'x');
    rod(socket, 'titanium', [0, -.44, 0], [0, -.08, 0], .022);
    rod(socket, 'copper', [.052, -.42, .025], [.052, -.04, .025], .008, true);
    const coil = part(`coil.${label}.cassette`, `Field coil ${label} superconducting winding cassette`, 'Field winding crown', 'Close one poloidal sector around the luminous guide torus while allowing independent service tilt.', 'Three concentric copper and teal winding races, eight dark clamps and exposed brass terminals form an open annular cassette rather than a solid disk.', socket, [.08 * Math.cos(theta), .10, .08 * Math.sin(theta)], 'Copper windings, teal insulation cassettes and titanium clamps');
    for (const [z, radius, material] of [[-.052, .330, 'copper'], [0, .347, 'teal'], [.052, .330, 'copper']]) add(coil, 'ring', material, [0, 0, z], [radius, radius, radius]);
    for (let k = 0; k < 8; k++) {
      const a = k * TAU / 8, x = .347 * Math.cos(a), y = .347 * Math.sin(a);
      box(coil, 'dark', [x, y, 0], [.035, .080, .145], [0, 0, a]);
      add(coil, 'bolt', 'brass', [x, y, .081], [.014, .016, .014], [Math.PI / 2, 0, 0], true);
    }
    const timing = part(`coil.${label}.timing`, `Field coil ${label} coolant timing wheel`, 'Coil service timing', 'Expose a visible phased service indicator beside the winding cassette.', 'A toothed brass wheel and cyan witness mark rotate three times per master cycle near the socket supply coupling.', socket, [.045, -.06, .07]);
    timing.position.set(.12, -.14, .04); gear(timing, .048, 12, .015, 'brass');
    sphere(timing, 'lens', [0, .024, .038], [.011, .011, .011]);
    coils.push({ socket, coil, timing });
  }

  // The fixed guide torus and three genuinely three-dimensional helical streams.
  const guide = part('guide-torus', 'Open toroidal guide race', 'Plasma-display guide', 'Provide a continuous fixed circular reference for the three moving light streams.', 'A thin teal torus and twelve small copper saddles define the core volume without filling it with an opaque center.');
  for (let i = 0; i < 48; i++) rod(guide, 'teal', polar(D.majorRadius, i * TAU / 48, D.reactorY), polar(D.majorRadius, (i + 1) * TAU / 48, D.reactorY), .012);
  for (let i = 0; i < D.coilCount; i++) {
    const a = i * TAU / D.coilCount;
    sphere(guide, 'copper', polar(D.majorRadius, a, D.reactorY), [.026, .026, .026]);
  }
  for (let strand = 0; strand < 3; strand++) {
    const n = part(`plasma.strand.${strand + 1}`, `Helical luminous display strand ${strand + 1}`, 'Helical display', 'Show a separate circulating spiral path around the toroidal guide.', 'Forty-eight individually modeled luminous markers follow a four-turn minor helix; the complete rigid carrier rotates about the central axis.', guide, [0, .08, 0], 'Luminous cyan markers on a conceptual helical guide');
    n.position.y = D.reactorY;
    for (let k = 0; k < D.helixParticles; k++) {
      const theta = k * TAU / D.helixParticles, phi = 4 * theta + strand * TAU / 3;
      const radius = D.majorRadius + D.minorRadius * .63 * Math.cos(phi);
      const p = [radius * Math.cos(theta), D.minorRadius * .63 * Math.sin(phi), radius * Math.sin(theta)];
      const nextTheta = (k + 1) * TAU / D.helixParticles, nextPhi = 4 * nextTheta + strand * TAU / 3;
      const nextRadius = D.majorRadius + D.minorRadius * .63 * Math.cos(nextPhi);
      const next = [nextRadius * Math.cos(nextTheta), D.minorRadius * .63 * Math.sin(nextPhi), nextRadius * Math.sin(nextTheta)];
      const size = .024 + .006 * (.5 + .5 * Math.sin(phi));
      sphere(n, 'lens', p, [size, size, size]);
      rod(n, 'lens', p, next, .0038);
      if (k % 8 === 0) sphere(n, 'copper', p, [size * .43, size * .43, size * .43]);
    }
    fluxRotors.push(n);
  }

  // Axial calibration gimbals and a descending injector.
  const calibration = [];
  for (let i = 0; i < 3; i++) {
    const n = part(`calibration.${['outer', 'inner', 'rotor'][i]}`, `${['Outer', 'Inner', 'Rotor'][i]} axial calibration gimbal`, 'Axial calibration', `Rotate the ${['outer reference race', 'inner gimbal', 'asymmetric timing rotor'][i]} on its own nested axis.`, 'A rigid open ring, slender crosshair and cyan timing witness preserve an unobstructed axial injection corridor.', i ? calibration[i - 1] : guide, [0, .06, .08]);
    n.position.set(0, i ? 0 : D.reactorY, 0);
    const r = .245 - i * .048;
    add(n, 'ring', i === 1 ? 'teal' : 'brass', [0, 0, 0], [r, r, r]);
    rod(n, 'titanium', [-r, 0, 0], [r, 0, 0], .006);
    sphere(n, 'lens', [r * .72, 0, .014], [.015, .015, .012]);
    calibration.push(n); gyros.push(n);
  }
  const injectorGuide = part('injector.guide', 'Axial injector guide tower', 'Axial injection', 'Support the descending probe above the open toroidal corridor.', 'Two titanium columns, a top crosshead, dark guide bushes and copper service loops leave the centerline visible through the machine.', guide, [0, .15, 0]);
  for (const side of [-1, 1]) {
    rod(injectorGuide, 'titanium', [side * .115, 1.37, 0], [side * .115, 2.17, 0], .012);
    for (const y of [1.46, 1.75, 2.08]) cyl(injectorGuide, 'dark', [side * .115, y, 0], .023, .050);
    rod(injectorGuide, 'copper', [side * .145, 1.48, 0], [side * .145, 2.12, 0], .0045, true);
  }
  box(injectorGuide, 'dark', [0, 2.17, 0], [.32, .060, .15]);
  box(injectorGuide, 'shell', [0, 2.208, 0], [.24, .016, .12]);
  const injector = part('injector.carriage', 'Descending axial injection carriage', 'Axial injection', 'Move the probe bodily along the guide columns to the commanded insertion depth.', 'A dark carriage, bright calibration collar and narrow central needle translate together without changing the length of the guide.', guide, [0, .18, 0], 'Dark carriage, brass collar and titanium central probe');
  sphere(injector, 'dark', [0, 0, 0], [.091, .061, .080]);
  cyl(injector, 'brass', [0, -.043, 0], .070, .028);
  rod(injector, 'titanium', [0, -.04, 0], [0, -.30, 0], .013);
  sphere(injector, 'lens', [0, -.306, 0], [.020, .030, .020]);
  const iris = part('injector.iris', 'Injector timing iris and gate carrier', 'Axial injection', 'Provide a visible rotating timing cue below the moving carriage.', 'A copper slotted annulus and cyan gate witness rotate about the vertical injection axis.', injector, [0, -.08, 0]);
  add(iris, 'ring', 'copper', [0, -.064, 0], [.082, .082, .082], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; box(iris, 'brass', [.075 * Math.cos(a), -.064, .075 * Math.sin(a)], [.025, .016, .011], [0, -a, 0]); }
  for (const side of [-1, 1]) {
    const n = part(`injector.gate.${side < 0 ? 'L' : 'R'}`, `${side < 0 ? 'Left' : 'Right'} axial gate leaf`, 'Axial injection', 'Open one opposed gate leaf to admit the descending probe.', 'A rigid dark shutter rotates around a brass z-axis hinge at the carriage collar.', injector, [side * .07, -.04, 0]);
    n.position.set(side * .045, -.058, .035);
    box(n, 'teal', [side * .022, 0, 0], [.045, .020, .095]); journal(n, [0, 0, .045], .016);
    irisJaws.push({ n, side });
  }

  // Six phased coolant pumps: fixed sleeve and independently traveling piston.
  for (let i = 0; i < D.pumpCount; i++) {
    const theta = i * TAU / D.pumpCount + Math.PI / 6, label = String(i + 1);
    const sleeve = part(`pump.${label}.sleeve`, `Coolant pump ${label} fixed sleeve`, 'Coolant service', 'Package a fixed pump barrel in one radial foundation lane.', 'A dark vertical sleeve, copper collars and adjacent pipework stay fixed as the piston travels inside.', foundation, [.06 * Math.cos(theta), .06, .06 * Math.sin(theta)]);
    sleeve.position.copy(new THREE.Vector3(...polar(.70, theta, .235))); sleeve.rotation.y = -theta;
    cyl(sleeve, 'dark', [0, .06, 0], .057, .19);
    for (const y of [-.03, .15]) cyl(sleeve, 'copper', [0, y, 0], .067, .027);
    rod(sleeve, 'copper', [.068, .0, .02], [.068, .12, .20], .009);
    const piston = part(`pump.${label}.piston`, `Coolant pump ${label} reciprocating piston`, 'Coolant service', 'Expose a 108 mm peak-to-peak coolant timing stroke.', 'A polished sliding rod and crosshead translate relative to the fixed barrel at a sixty-degree station offset.', sleeve, [0, .10, 0]);
    cyl(piston, 'titanium', [0, .13, 0], .020, .22);
    box(piston, 'brass', [0, .245, 0], [.100, .030, .066]);
    journal(piston, [0, .254, 0], .025, 'x');
    const flywheel = part(`pump.${label}.flywheel`, `Coolant pump ${label} timing flywheel`, 'Coolant service', 'Make pump phase visible beside the reciprocating crosshead.', 'A narrow open brass wheel and off-axis witness rotate four turns per master cycle.', sleeve, [0, .09, -.08]);
    flywheel.position.set(.13, .08, 0); gear(flywheel, .065, 12, .012, 'brass');
    sphere(flywheel, 'lens', [0, .020, .050], [.010, .010, .010]);
    pumps.push({ sleeve, piston, flywheel });
  }

  // Six rigid two-link maintenance arms and independent two-finger tools.
  for (let i = 0; i < D.armCount; i++) {
    const theta = i * TAU / D.armCount, label = `A${i + 1}`;
    const root = part(`arm.${label}.root`, `${label} shoulder service cartridge`, 'Remote manipulators', 'Locate one radial-vertical shoulder plane for a two-link maintenance arm.', 'A broad dark base, brass vertical journal and copper motor case remain anchored to the service foundation.', undefined, [.07 * Math.cos(theta), .04, .07 * Math.sin(theta)]);
    cyl(root, 'dark', [0, 0, 0], .081, .10);
    add(root, 'ring', 'brass', [0, .058, 0], [.066, .066, .066], [Math.PI / 2, 0, 0]);
    const upper = part(`arm.${label}.upper`, `${label} exact 580 mm upper arm`, 'Remote manipulators', 'Connect shoulder to elbow with an invariant 580 mm pin spacing.', 'Twin titanium rails, copper loom, cross-spacers and two bearing rings form a rigid aimed upper link.', undefined, [.08 * Math.cos(theta), .07, .08 * Math.sin(theta)]);
    beam(upper, D.upperArm, .026);
    const fore = part(`arm.${label}.fore`, `${label} exact 540 mm forearm`, 'Remote manipulators', 'Connect elbow to tool wrist without stretching across its moving target.', 'A narrow paired-rail forearm maintains exact pin spacing while the shoulder solver selects its geometric branch.', undefined, [.09 * Math.cos(theta), .09, .09 * Math.sin(theta)]);
    beam(fore, D.forearm, .021);
    const tool = part(`arm.${label}.tool`, `${label} scanning wrist and opposed gripper`, 'Remote manipulator tooling', 'Orient one service hand independently of the solved forearm chain.', 'A dark wrist capsule, brass gimbal and cyan work light carry two articulated fingers around the target.', undefined, [.07 * Math.cos(theta), .10, .07 * Math.sin(theta)], 'Dark wrist capsule, brass gimbal and cyan work light');
    sphere(tool, 'dark', [0, 0, 0], [.063, .058, .065]);
    journal(tool, [0, 0, 0], .048, 'y');
    sphere(tool, 'lens', [0, .006, -.057], [.022, .018, .010]);
    const jaws = [];
    for (const side of [-1, 1]) {
      const jaw = part(`arm.${label}.jaw.${side < 0 ? 'L' : 'R'}`, `${label} ${side < 0 ? 'left' : 'right'} gripper finger`, 'Remote manipulator tooling', 'Open and close one opposed service finger without changing the wrist position.', 'A teal rigid finger, dark contact pad and brass root pin form a separate yaw-driven gripper jaw.', tool, [side * .04, .02, -.08]);
      jaw.position.set(side * .035, 0, -.025);
      box(jaw, 'teal', [0, 0, -.065], [.024, .030, .130]);
      box(jaw, 'rubber', [0, -.004, -.134], [.030, .034, .024]);
      fasteners(jaw, [[0, .019, -.006]], .006); jaws.push({ n: jaw, side });
    }
    arms.push({ root, upper, fore, tool, jaws });
  }

  const bind = nodes.map(n => ({ n, p: n.position.clone(), q: n.quaternion.clone(), s: n.scale.clone() }));
  function update(state = current, options = {}) {
    if (disposed) return;
    current = state;
    for (const b of bind) { b.n.position.copy(b.p); b.n.quaternion.copy(b.q); b.n.scale.copy(b.s); }
    coils.forEach((n, i) => {
      const s = state.coils[i]; n.socket.position.fromArray(s.root); n.coil.rotation.y = s.petal; n.coil.rotation.z = s.tremor; n.timing.rotation.y = s.wheel;
    });
    fluxRotors.forEach((n, i) => {
      const s = state.fluxRotors[i]; n.rotation.set(0, s.angle, 0); n.rotation.x = s.tilt;
    });
    gyros.forEach((n, i) => n.rotation.set(state.gyro[i].x, state.gyro[i].y, state.gyro[i].z));
    injector.position.y = state.injector.y; iris.rotation.y = state.injector.iris;
    irisJaws.forEach(({ n, side }) => { n.rotation.z = side * state.injector.gate; });
    pumps.forEach((n, i) => { n.piston.position.y = state.pumps[i].stroke; n.flywheel.rotation.y = state.pumps[i].flywheel; });
    arms.forEach((n, i) => {
      const s = state.arms[i]; n.root.position.fromArray(s.root);
      kit.aim(n.upper, s.root, s.knee); kit.aim(n.fore, s.knee, s.wrist);
      n.tool.position.fromArray(s.wrist); n.tool.rotation.set(s.toolPitch, -s.theta, s.wristRoll);
      n.jaws.forEach(({ n, side }) => { n.rotation.y = side * s.jaw; });
    });
    kit.group.updateWorldMatrix(true, false);
    const rootWorld = kit.group.matrixWorld.clone(); kit.group.matrixWorld.identity();
    kit.sync(options); kit.group.matrixWorld.copy(rootWorld); kit.group.updateWorldMatrix(false, true);
  }

  const framePoints = [], seen = new Set(), instance = new THREE.Matrix4(), point = new THREE.Vector3();
  const recordPoint = () => {
    const key = `${Math.round(point.x / .15)},${Math.round(point.y / .15)},${Math.round(point.z / .15)}`;
    if (!seen.has(key)) { seen.add(key); framePoints.push(point.clone()); }
  };
  for (const service of [0, 1]) for (const inject of [0, 1]) for (let i = 0; i < 12; i++) {
    update(poseAt(i / 12, { flux: i % 2 ? .2 : 1, service, inject }), { quality: 'high' });
    for (const mesh of kit.pickables) {
      mesh.geometry.computeBoundingBox(); const b = mesh.geometry.boundingBox;
      for (let j = 0; j < mesh.count; j++) {
        mesh.getMatrixAt(j, instance);
        if (mesh.geometry.type === 'TorusGeometry') {
          // The shared torus has major radius one and tube radius .13. Sample
          // its actual surface rather than the corners of its global bounding box.
          for (let k = 0; k < 16; k++) for (let j = 0; j < 4; j++) {
            const a = k * TAU / 16, b = j * TAU / 4, r = 1 + .13 * Math.cos(b);
            point.set(r * Math.cos(a), r * Math.sin(a), .13 * Math.sin(b)).applyMatrix4(instance); recordPoint();
          }
        } else if (mesh.geometry.type === 'CylinderGeometry' || mesh.geometry.type === 'ConeGeometry') {
          // A cylinder's box corners invoke impossible diagonal points. Sample its
          // actual circular rims instead so a round foundation is framed tightly.
          for (const y of [-.5, .5]) for (let k = 0; k < 16; k++) {
            const a = k * TAU / 16; point.set(Math.cos(a), y, Math.sin(a)).applyMatrix4(instance); recordPoint();
          }
        } else for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
          point.set(x, y, z).applyMatrix4(instance); recordPoint();
        }
      }
    }
  }
  update(sample(0), { quality: 'high' });
  return { group: kit.group, parts: kit.parts, stats: kit.stats, update, framePoints, maxViewDistance: 16,
    views: { home: [3.5, 2.9, -5.4], front: [0, 2.0, -5.8], side: [5.5, 2.25, -.1], top: [.1, 6.2, -.1], detail: [2.5, 2.35, -3.5], exploded: [4.2, 3.5, -5.7] },
    get pickables() { return disposed ? [] : kit.pickables; },
    dispose() { if (!disposed) { disposed = true; kit.dispose(); kit.group.clear(); } } };
}
