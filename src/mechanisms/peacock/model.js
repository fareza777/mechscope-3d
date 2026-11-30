import * as THREE from 'three';
import { createMechanicalKit } from '../mechanical-kit.js';
import { D, TAU, sample, poseAt } from './kin.js';

export function createModel() {
  const kit = createMechanicalKit('PAVO F24 · twenty-four-eye courtship automaton');
  const { add, rod, gear, fasteners } = kit;
  const nodes = [], feathers = [], legs = [], wings = [], neck = [], crest = [], eyes = [], shutters = [], gyros = [];
  let disposed = false, current = sample(0);
  const part = (id, name, system, purpose, how, parent, explode = [0, .10, 0], material = 'Titanium structure, brass bearings, copper tendons and teal enamel') => {
    const n = kit.part({ id: `pavo.${id}`, name, system, function: purpose, how, material, unit: 'm · rad', detail: `${name}. ${purpose} ${how}` }, parent, explode);
    nodes.push(n); return n;
  };
  const box = (n, m, p, s, e = [0, 0, 0], detail = false) => add(n, 'box', m, p, s, e, detail);
  const sphere = (n, m, p, s) => add(n, 'sphere', m, p, s);
  const journal = (n, p = [0, 0, 0], r = .018, axis = 'z') => {
    const e = axis === 'x' ? [0, Math.PI / 2, 0] : axis === 'y' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    add(n, 'ring', 'brass', p, [r, r, r], e);
    add(n, 'bolt', 'dark', p, [r * .34, r * .42, r * .34], e, true);
  };
  const rail = (n, length, radius = .012) => {
    for (const x of [-radius * 1.6, radius * 1.6]) rod(n, 'titanium', [x, 0, 0], [x, length, 0], radius * .50);
    for (const y of [.04, length * .5, length - .025]) box(n, 'dark', [0, y, 0], [radius * 4.0, .014, radius * 2.1]);
    rod(n, 'copper', [0, .015, -radius], [0, length - .015, -radius], radius * .22, true);
    journal(n, [0, 0, 0], radius * 1.55);
  };

  // The thorax is deliberately open: the courtship rotor remains visible.
  const body = part('thorax', 'Open thoracic courtship chassis', 'Body chassis', 'Carry the display, wings, neck and two strutting legs on one open load frame.', 'Three brass hoops, eight titanium longerons and overlapping pale breast shells expose the inner timing mechanism.');
  body.position.set(0, D.bodyY, 0);
  for (const z of [-.23, 0, .23]) add(body, 'ring', z === 0 ? 'brass' : 'dark', [0, 0, z], [.195, .205, .195]);
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8;
    rod(body, 'titanium', [.195 * Math.cos(a), .215 * Math.sin(a), -.24], [.195 * Math.cos(a), .215 * Math.sin(a), .30], .009);
  }
  for (const side of [-1, 1]) {
    rod(body, 'copper', [side * .13, -.13, -.28], [side * .13, -.13, .36], .006, true);
    const ribs = part(`thorax.ribs.${side < 0 ? 'L' : 'R'}`, `${side < 0 ? 'Left' : 'Right'} six-bay costal cage`, 'Body chassis', 'Protect the timing heart without closing the side of the thorax.', 'Six separated curved-looking rib stations connect the dorsal rail to the belly rail, leaving deliberate inspection windows.', body, [side * .15, 0, 0]);
    for (let j = 0; j < 6; j++) {
      const z = -.20 + j * .085;
      rod(ribs, 'titanium', [side * .055, .19, z], [side * .22, .02, z + .02], .007);
      rod(ribs, 'dark', [side * .22, .02, z + .02], [side * .13, -.18, z + .035], .006);
      sphere(ribs, 'brass', [side * .22, .02, z + .02], [.010, .010, .010]);
    }
  }
  const breast = part('thorax.breast', 'Layered breast and belly armour', 'Body armour', 'Give the automaton a deep avian chest while retaining visible cage seams.', 'Three overlapping pale ellipsoidal plates sit above a dark keel and two fine copper service rails.', body, [0, .04, -.16], 'Formed pale alloy and dark ventral keel');
  sphere(breast, 'teal', [0, -.035, .025], [.190, .165, .345]);
  sphere(breast, 'shell', [0, .005, -.18], [.190, .215, .275]);
  sphere(breast, 'shell', [0, .045, .17], [.178, .165, .255]);
  sphere(breast, 'teal', [0, .015, -.355], [.118, .155, .135]);
  for (const side of [-1, 1]) sphere(breast, 'teal', [side * .153, -.045, -.04], [.048, .112, .285]);
  for (let i = 0; i < 4; i++) box(breast, 'brass', [0, .17 - i * .078, -.432 + i * .018], [.115 - i * .009, .012, .025], [0, 0, 0], i > 1);
  rod(breast, 'dark', [0, -.18, -.30], [0, -.19, .32], .018);
  shutters.push(...[-1, 1].map(side => {
    const n = part(`thorax.shutter.${side < 0 ? 'L' : 'R'}`, `${side < 0 ? 'Left' : 'Right'} breathing dorsal shutter`, 'Service shutters', 'Open the upper thorax as the tail display rises.', 'A full pale alloy cover rotates on a brass longitudinal hinge, exposing the timing heart and copper service runs.', body, [side * .20, .13, .03], 'Pale alloy shutter with brass hinge');
    n.position.set(side * .15, .16, .03);
    sphere(n, 'teal', [side * .025, -.025, .025], [.122, .062, .315]);
    sphere(n, 'shell', [side * .025, .018, -.035], [.105, .026, .245]);
    rod(n, 'brass', [0, 0, -.28], [0, 0, .28], .010);
    for (const z of [-.18, .18]) fasteners(n, [[side * .04, .042, z]], .006);
    n.userData.side = side; return n;
  }));

  const outer = part('heart.outer', 'Courtship heart outer gimbal', 'Timing heart', 'Suspend the visible two-turn timing ring inside the open body.', 'A bronze outer race rotates about X independently of the two inner timing members.', body, [.12, .05, 0]);
  outer.position.set(0, 0, .015); add(outer, 'ring', 'brass', [0, 0, 0], [.145, .145, .145]);
  rod(outer, 'titanium', [-.165, 0, 0], [.165, 0, 0], .010);
  const inner = part('heart.inner', 'Courtship heart inner gimbal', 'Timing heart', 'Carry a second timing axis at three turns per master cycle.', 'The teal inner ring turns inside the moving outer ring, making parent-relative motion easy to inspect.', outer, [0, .10, .07]);
  add(inner, 'ring', 'teal', [0, 0, 0], [.112, .112, .112], [Math.PI / 2, 0, 0]);
  const rotor = part('heart.rotor', 'Five-turn asymmetric courtship rotor', 'Timing heart', 'Show the master clock on a visible slotted copper wheel.', 'A copper disk, sixteen timing teeth and a cyan witness mark rotate five times per cycle inside both gimbals.', inner, [0, .08, -.09]);
  add(rotor, 'cylinder', 'copper', [0, 0, 0], [.075, .020, .075], [Math.PI / 2, 0, 0]);
  add(rotor, 'ring', 'titanium', [0, 0, .014], [.054, .054, .054]);
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; box(rotor, 'brass', [.081 * Math.cos(a), .081 * Math.sin(a), 0], [.018, .014, .018], [0, 0, a]); }
  sphere(rotor, 'lens', [.055, 0, .025], [.016, .016, .010]); gyros.push(outer, inner, rotor);

  // Neck, optical head and five real articulated crown vanes.
  let parent = body;
  for (let i = 0; i < D.neckSegments; i++) {
    const n = part(`neck.${i + 1}`, `S-curve neck vertebra ${i + 1}`, 'Neck articulation', 'Carry the optical head through the five-link bowing neck.', `A teal centrum, titanium paired rails, brass transverse pin and copper service line form one rigid ${Math.round(D.neckLink * 1000)} mm link.`, parent, [0, .04, -.035]);
    n.position.set(0, i ? D.neckLink : .10, i ? 0 : -.20);
    rail(n, D.neckLink, .0095 - i * .0005);
    sphere(n, 'teal', [0, D.neckLink * .5, 0], [.027 - i * .0012, .039, .028 - i * .0012]);
    neck.push(n); parent = n;
  }
  const head = part('head', 'Scanning optical head and cheek carrier', 'Head', 'Scan the courtship audience from the end of the articulated neck.', 'A dark skull capsule, paired pale cheeks and a transverse beak pivot move together on the final neck pin.', parent, [0, .10, -.08]);
  head.position.set(0, D.neckLink, 0);
  sphere(head, 'dark', [0, .025, -.035], [.080, .074, .112]);
  sphere(head, 'shell', [0, .062, -.015], [.074, .054, .087]);
  for (const side of [-1, 1]) {
    box(head, 'shell', [side * .056, .018, -.04], [.028, .075, .13], [0, 0, side * .10]);
    const eye = part(`head.eye.${side < 0 ? 'L' : 'R'}`, `${side < 0 ? 'Left' : 'Right'} optical eye gimbal`, 'Optical head', 'Provide a small independent lateral scanning motion.', 'A bright cyan lens sits in a brass eye race and rocks inside its protective dark cheek socket.', head, [side * .055, .03, -.025], 'Cyan optical glass, brass race and dark socket');
    eye.position.set(side * .073, .038, -.07);
    add(eye, 'ring', 'brass', [0, 0, 0], [.024, .024, .024], [0, Math.PI / 2, 0]);
    sphere(eye, 'lens', [side * .009, 0, 0], [.010, .016, .016]); eyes.push(eye);
  }
  const beak = part('head.beak', 'Opening tapered upper and lower beak', 'Head gesture', 'Add a clear nod-and-call gesture below the optical head.', 'A brass tapered bill and separate dark lower mandible open around a small transverse hinge.', head, [0, -.05, -.13], 'Brass tapered bill and dark lower mandible');
  beak.position.set(0, -.01, -.105);
  add(beak, 'cone', 'brass', [0, .006, -.095], [.030, .20, .030], [-Math.PI / 2, 0, 0]);
  box(beak, 'dark', [0, -.025, -.06], [.044, .012, .13]);
  journal(beak, [0, 0, 0], .018, 'x');
  crest.push(...Array.from({ length: 5 }, (_, i) => {
    const n = part(`head.crest.${i + 1}`, `Crown signal vane ${i + 1}`, 'Articulated crest', 'Flutter one of five crown vanes with a delayed phase offset.', 'A thin teal paddle, brass quill and cyan terminal jewel rotate independently at the crown socket.', head, [(i - 2) * .045, .12, .015], 'Teal signal vane, brass quill and cyan terminal');
    n.position.set((i - 2) * .026, .09, -.015 + Math.abs(i - 2) * .007);
    rod(n, 'brass', [0, 0, 0], [0, .16, .015], .0045);
    sphere(n, 'teal', [0, .155, .015], [.023, .066, .010]);
    sphere(n, 'lens', [0, .195, .014], [.010, .014, .008]); return n;
  }));

  // Wings carry twenty independently hinged vanes in two layered rows.
  wings.push(...[-1, 1].map(side => {
    const label = side < 0 ? 'Left' : 'Right';
    const shoulder = part(`wing.${label}.shoulder`, `${label} shoulder bearing bridge`, 'Wing drive', 'Locate the flapping and folding axes outside the thoracic cage.', 'A brass journal and paired titanium support rods leave the wing linkage visible from the side.', body, [side * .16, .05, 0]);
    shoulder.position.set(side * .17, .08, -.035);
    journal(shoulder, [0, 0, 0], .037, 'z');
    rod(shoulder, 'titanium', [0, 0, -.045], [0, 0, .075], .015);
    const upper = part(`wing.${label}.upper`, `${label} flapping humeral spar`, 'Wing drive', 'Spread the inner wing and carry four overlapping secondary feathers.', 'Paired titanium spars and brass cross-spaces rotate together on the main shoulder journal.', shoulder, [side * .12, .07, .03]);
    for (const z of [-.023, .023]) rod(upper, 'titanium', [0, 0, z], [.34, 0, z], .010);
    for (const x of [.06, .16, .26, .34]) box(upper, 'brass', [x, 0, 0], [.018, .022, .065]);
    const fore = part(`wing.${label}.fore`, `${label} folding outer wing spar`, 'Wing drive', 'Fold and extend the six-feather primary fan at the elbow.', 'A rigid outer spar rotates relative to the humeral member on a visible brass elbow bearing.', upper, [side * .12, .06, .10]);
    fore.position.x = .34;
    for (const z of [-.020, .020]) rod(fore, 'titanium', [0, 0, z], [.28, 0, z], .008);
    journal(fore, [0, 0, 0], .025, 'z');
    sphere(fore, 'teal', [.13, .012, 0], [.145, .025, .052]);
    sphere(fore, 'shell', [.13, .027, -.006], [.115, .012, .040]);
    const featherNodes = [];
    for (let i = 0; i < 10; i++) {
      const primary = i >= 4, j = primary ? i - 4 : i, host = primary ? fore : upper;
      const length = primary ? .35 - j * .020 : .27 - j * .025;
      const n = part(`wing.${label}.feather.${i + 1}`, `${label} ${primary ? 'primary' : 'secondary'} feather ${j + 1}`, 'Wing feathering', 'Feather one overlapping wing vane independently of its neighbours.', 'A narrow pale shell web, teal leading spar, copper diagonal ribs and dark trailing edge rotate around the root socket.', host, [side * .055, .04, .08], 'Pale alloy vane, teal spar and copper feather ribs');
      n.position.set(primary ? .025 + j * .043 : .035 + j * .073, 0, .015 + j * .009);
      sphere(n, primary && j % 2 === 0 ? 'teal' : 'shell', [0, 0, length * .53], [.043, .012, length * .55]);
      rod(n, primary ? 'brass' : 'teal', [0, .011, 0], [0, .011, length * .94], .0055);
      for (let k = 0; k < 4; k++) rod(n, 'copper', [0, .012, .045 + k * length * .17], [.025, .012, .08 + k * length * .18], .0025, true);
      fasteners(n, [[0, .018, .025]], .005); featherNodes.push(n);
    }
    return { side, shoulder, upper, fore, feathers: featherNodes };
  }));

  // Twenty-four sockets and three rigid serial spans per eye feather.
  const tailDrive = part('tail.drive', 'Elevating courtship fan pedestal', 'Fan root drive', 'Raise and yaw the entire twenty-four-feather display from the rump.', 'A dark cradle, paired brass trunnions and a copper timing gear support all twenty-four independent feather sockets.');
  for (const side of [-1, 1]) journal(tailDrive, [side * .14, 0, 0], .045, 'x');
  const crownGear = part('tail.crown-gear', 'Twenty-four-way crown timing wheel', 'Fan root drive', 'Synchronize the feather-root servo phase around the display pedestal.', 'A twenty-four-tooth brass wheel and cyan index mark turn below the open fan comb.', tailDrive, [0, -.08, .10]);
  crownGear.rotation.x = Math.PI / 2; gear(crownGear, .13, 24, .025, 'brass');
  sphere(crownGear, 'lens', [0, .035, .09], [.014, .014, .014]);
  for (let i = 0; i < D.featherCount; i++) {
    const id = String(i + 1).padStart(2, '0'), state = current.feathers[i];
    const socket = part(`tail.${id}.socket`, `Eye feather ${id} root servo socket`, 'Feather root servos', 'Support the independently spreading root of eye feather ' + id + '.', 'A dark clevis, concentric brass bearing and copper timing horn attach this feather to the moving crown.', tailDrive, [(i - 11.5) * .012, .025, .04]);
    socket.position.fromArray(state.rootLocal);
    journal(socket, [0, 0, 0], .022);
    box(socket, 'teal', [0, -.022, 0], [.038, .025, .035]);
    const servo = part(`tail.${id}.servo`, `Eye feather ${id} eight-tooth timing wheel`, 'Feather root servos', 'Make the local feather timing phase visible at the root socket.', 'An eight-tooth copper wheel turns two complete revolutions per master cycle with a unique angular index.', socket, [0, -.035, .025]);
    servo.position.set(0, -.028, .026); gear(servo, .025, 8, .010, 'copper');
    const links = [];
    for (let j = 0; j < 3; j++) {
      const length = state.lengths[j];
      const n = part(`tail.${id}.link.${j + 1}`, `Eye feather ${id} rigid rachis span ${j + 1}`, 'Twenty-four articulated feathers', 'Preserve the exact rigid pin spacing of one courtship feather span.', 'A titanium rachis, brass pin eyes and paired copper barbs form a rigid parent-relative member; motion occurs only at its hinge.', j ? links[j - 1] : socket, [0, .04, .035]);
      n.position.y = j ? state.lengths[j - 1] : 0;
      rod(n, 'titanium', [0, 0, 0], [0, length, 0], j === 0 ? .007 : .0055);
      journal(n, [0, 0, 0], .014 - j * .002);
      for (const side of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          const y = length * (.18 + k * .18);
          rod(n, k % 2 ? 'copper' : 'brass', [0, y, 0], [side * (.025 + .012 * (1 - k / 4)), y + length * .16, 0], .0023, k > 1);
        }
        rod(n, 'copper', [side * .011, .02, .005], [side * .008, length - .02, .005], .002, true);
      }
      if (j === 1) {
        sphere(n, 'teal', [0, length * .55, .005], [.039, length * .45, .009]);
        for (const side of [-1, 1]) sphere(n, 'shell', [side * .027, length * .55, .013], [.027, length * .38, .006]);
        add(n, 'ring', 'copper', [0, length * .89, .006], [.024, .024, .018], [Math.PI / 2, 0, 0]);
      }
      links.push(n);
    }
    const eye = part(`tail.${id}.eye`, `Luminous peacock eye ${id}`, 'Twenty-four eye gimbals', 'Catch and release light independently on the distal end of feather ' + id + '.', 'Concentric pale alloy, teal enamel, copper and dark rings surround a cyan optical centre on its own two-axis trim gimbal.', links.at(-1), [0, .07, -.08], 'Pale alloy vane, teal enamel, copper eye rings and luminous cyan centre');
    eye.position.set(0, state.lengths[2] * .76, -.015);
    sphere(eye, 'shell', [0, 0, 0], [.091 * state.factor, .158 * state.factor, .016]);
    sphere(eye, 'teal', [0, .008, -.014], [.074 * state.factor, .120 * state.factor, .012]);
    add(eye, 'ring', 'copper', [0, .005, -.026], [.064 * state.factor, .102 * state.factor, .04]);
    sphere(eye, 'brass', [0, .002, -.031], [.049 * state.factor, .076 * state.factor, .010]);
    sphere(eye, 'dark', [0, .004, -.042], [.035 * state.factor, .052 * state.factor, .010]);
    sphere(eye, 'lens', [0, .008, -.051], [.020 * state.factor, .032 * state.factor, .009]);
    for (const side of [-1, 1]) for (let k = 0; k < 5; k++) {
      const y = -.105 + k * .046;
      rod(eye, k % 2 ? 'brass' : 'copper', [side * .025, y, -.006], [side * (.076 - Math.abs(y) * .12), y + .04, -.004], .0028, k % 2 === 1);
    }
    feathers.push({ socket, servo, links, eye });
  }

  // Two planar IK legs and six independently moving toes.
  legs.push(...[-1, 1].map(side => {
    const label = side < 0 ? 'Left' : 'Right';
    const hip = part(`leg.${label}.hip`, `${label} strut hip cartridge`, 'Strut mechanism', 'Locate one two-link leg beneath the moving thorax.', 'A brass hip race and rubber gait bellows follow the sampled hip position without stretching either leg member.', undefined, [side * .08, -.03, 0]);
    sphere(hip, 'dark', [0, 0, 0], [.056, .048, .066]); journal(hip, [0, 0, 0], .040, 'x');
    const femur = part(`leg.${label}.femur`, `${label} exact 400 mm femur`, 'Strut mechanism', 'Connect hip to knee with a fixed 400 mm pin spacing.', 'Twin titanium rails, a teal shin cover and a copper actuator line form one aimed rigid member.', undefined, [side * .08, -.05, 0]);
    rail(femur, D.femur, .015); sphere(femur, 'teal', [0, D.femur * .43, .015], [.038, .115, .036]);
    const tarsus = part(`leg.${label}.tarsus`, `${label} exact 460 mm tarsus`, 'Strut mechanism', 'Connect knee to ankle with a fixed 460 mm pin spacing.', 'Slim paired rails expose the knee bearing and terminate at a separately articulated ankle fork.', undefined, [side * .08, -.07, 0]);
    rail(tarsus, D.tarsus, .012); sphere(tarsus, 'teal', [0, D.tarsus * .35, 0], [.027, .12, .028]);
    const foot = part(`leg.${label}.foot`, `${label} articulated courtship foot`, 'Floor display', 'Present a stable three-toe foot under the strutting automaton.', 'A dark ankle saddle and brass cross-pin carry three separate toes; no ground reaction force is inferred.', undefined, [side * .05, -.05, -.08], 'Dark ankle saddle, brass toe pins and rubber contact pads');
    box(foot, 'dark', [0, 0, -.035], [.112, .036, .11]);
    journal(foot, [0, .015, 0], .025, 'x');
    const toes = [-1, 0, 1].map((index, j) => {
      const n = part(`leg.${label}.toe.${j + 1}`, `${label} ${['inner', 'centre', 'outer'][j]} strut toe`, 'Floor display', 'Flex one of three blunt courtship toes with its own phase offset.', 'A titanium toe beam and rubber pad rotate on a small brass hinge at the foot.', foot, [index * .03, -.025, -.06], 'Titanium toe beam and rubber display pad');
      n.position.set(index * .038, 0, -.035);
      rod(n, 'titanium', [0, 0, 0], [index * .020, -.017, -.155 + Math.abs(index) * .025], .0105);
      sphere(n, 'rubber', [index * .020, -.021, -.153 + Math.abs(index) * .025], [.026, .014, .040]);
      return n;
    });
    return { hip, femur, tarsus, foot, toes };
  }));

  const bind = nodes.map(n => ({ n, p: n.position.clone(), q: n.quaternion.clone(), s: n.scale.clone() }));
  const basis = new THREE.Matrix4();
  function matrixRotation(n, values) { basis.set(...values.slice(0, 3), 0, ...values.slice(3, 6), 0, ...values.slice(6, 9), 0, 0, 0, 0, 1); n.quaternion.setFromRotationMatrix(basis); }
  function update(state = current, options = {}) {
    if (disposed) return;
    current = state;
    for (const b of bind) { b.n.position.copy(b.p); b.n.quaternion.copy(b.q); b.n.scale.copy(b.s); }
    body.position.y = state.body.y; body.rotation.set(state.body.pitch, state.body.yaw, state.body.roll);
    tailDrive.position.fromArray(state.tail.origin); matrixRotation(tailDrive, state.tailFrame);
    crownGear.rotateY(state.phase * TAU * 2);
    feathers.forEach((f, i) => {
      const s = state.feathers[i];
      f.links.forEach((n, j) => { n.rotation.set(s.links[j].local.x, s.links[j].local.y, s.links[j].local.z); });
      f.eye.rotation.set(s.eye.x, s.eye.y, s.eye.z); f.servo.rotation.y = s.eye.servo;
    });
    neck.forEach((n, i) => n.rotation.set(state.neck[i].x, state.neck[i].y, state.neck[i].z));
    head.rotation.set(state.head.pitch, state.head.yaw, 0); beak.rotation.x = state.head.jaw;
    crest.forEach((n, i) => { n.rotation.x = state.crest[i]; n.rotation.z = (i - 2) * .07; });
    eyes.forEach((n, i) => { n.rotation.y = .12 * Math.sin(4 * TAU * state.phase + i); n.rotation.x = .08 * Math.sin(6 * TAU * state.phase + i * .5); });
    shutters.forEach((n, i) => { n.rotation.z = state.shutters[i]; });
    gyros.forEach((n, i) => matrixRotation(n, state.gyro[i]));
    wings.forEach((w, i) => {
      const s = state.wings[i]; w.upper.rotation.z = w.side * s.flap; w.upper.rotation.y = s.sweep;
      w.fore.rotation.y = s.elbow; w.feathers.forEach((n, j) => { n.rotation.y = s.feathers[j]; n.rotation.x = .04 * Math.sin(8 * TAU * state.phase - j * .4); });
    });
    legs.forEach((leg, i) => {
      const s = state.legs[i]; leg.hip.position.fromArray(s.hip);
      kit.aim(leg.femur, s.hip, s.knee); kit.aim(leg.tarsus, s.knee, s.ankle);
      leg.foot.position.fromArray(s.foot); leg.toes.forEach((n, j) => { n.rotation.x = s.toes[j].angle; });
    });
    // Upload in kit-root coordinates so external scene placement is applied once.
    kit.group.updateWorldMatrix(true, false);
    const rootWorld = kit.group.matrixWorld.clone(); kit.group.matrixWorld.identity();
    kit.sync(options); kit.group.matrixWorld.copy(rootWorld); kit.group.updateWorldMatrix(false, true);
  }

  // Conservative framing samples cover both folded and fully open fan poses.
  const framePoints = [], seen = new Set(), instance = new THREE.Matrix4(), point = new THREE.Vector3();
  for (const fan of [.65, 1.15]) for (let i = 0; i < 16; i++) {
    update(poseAt(i / 16, { fan, strut: 1.2, shimmer: 1 }), { quality: 'high' });
    for (const mesh of kit.pickables) {
      mesh.geometry.computeBoundingBox(); const b = mesh.geometry.boundingBox;
      for (let j = 0; j < mesh.count; j++) {
        mesh.getMatrixAt(j, instance);
        for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
          point.set(x, y, z).applyMatrix4(instance);
          const key = `${Math.round(point.x / .12)},${Math.round(point.y / .12)},${Math.round(point.z / .12)}`;
          if (!seen.has(key)) { seen.add(key); framePoints.push(point.clone()); }
        }
      }
    }
  }
  update(sample(0), { quality: 'high' });
  return { group: kit.group, parts: kit.parts, stats: kit.stats, update, framePoints, maxViewDistance: 15,
    views: { home: [3.6, 2.7, -5.8], front: [0, 1.65, -6.1], side: [5.5, 2.25, -.1], top: [.1, 7, -.1], detail: [2.7, 2.4, -4.2], exploded: [4.1, 3.4, -5.5] },
    get pickables() { return disposed ? [] : kit.pickables; },
    dispose() { if (!disposed) { disposed = true; kit.dispose(); kit.group.clear(); } } };
}
