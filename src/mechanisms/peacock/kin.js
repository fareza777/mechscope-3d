// Metres, seconds, radians. PAVO F24 is a courtship automaton: every pose is
// periodic and prescribed. Rigid serial feather links and planar two-link legs
// are geometric studies, not feather dynamics, contact forces or live biology.
export const TAU = Math.PI * 2;
export const DEFAULT_INPUTS = Object.freeze({ tempo: .06, fan: 1, strut: .75, shimmer: .8 });
export const D = Object.freeze({
  bodyY: .96, featherCount: 24, featherSegments: Object.freeze([.46, .42, .34]),
  tailRoot: Object.freeze([0, -.08, .29]), neckSegments: 5, neckLink: .088,
  hipX: .105, hipDrop: .22, femur: .40, tarsus: .46, footHeight: .065,
});
export const clamp = (v, lo, hi, fallback) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : fallback));
export const wrap = p => ((p % 1) + 1) % 1;
export function inputsOf(input = {}) {
  return {
    tempo: clamp(input?.tempo, .035, .12, DEFAULT_INPUTS.tempo),
    fan: clamp(input?.fan, .65, 1.15, DEFAULT_INPUTS.fan),
    strut: clamp(input?.strut, .25, 1.2, DEFAULT_INPUTS.strut),
    shimmer: clamp(input?.shimmer, .15, 1, DEFAULT_INPUTS.shimmer),
  };
}
export const cycleHz = input => inputsOf(input).tempo;
export const add = (a, b) => a.map((v, i) => v + b[i]);
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const mul = (a, k) => a.map(v => v * k);
export const distance = (a, b) => Math.hypot(...sub(a, b));
export const mv = (m, v) => [0, 1, 2].map(r => m[r * 3] * v[0] + m[r * 3 + 1] * v[1] + m[r * 3 + 2] * v[2]);
export const mm = (a, b) => Array.from({ length: 9 }, (_, i) => {
  const r = Math.floor(i / 3) * 3, c = i % 3;
  return a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6];
});
export const rx = a => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
export const ry = a => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
export const rz = a => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
// Matches three.js Object3D's default XYZ Euler order (R = Rx · Ry · Rz).
export const localFrame = r => mm(rx(r.x || 0), mm(ry(r.y || 0), rz(r.z || 0)));
export const featherFactor = i => .90 + .10 * (1 - Math.abs(-1 + 2 * i / (D.featherCount - 1)));

function legAt(side, phase, controls, bodyY) {
  const gait = wrap(phase + (side < 0 ? .5 : 0)), a = TAU * gait;
  const hip = [side * D.hipX, bodyY - D.hipDrop, .015];
  const foot = [side * D.hipX, D.footHeight + .095 * controls.strut * Math.max(0, Math.sin(a)) ** 2,
    -.025 + .155 * controls.strut * Math.cos(a)];
  const ankle = [foot[0], foot[1] + .035, foot[2] + .045];
  const dy = ankle[1] - hip[1], dz = ankle[2] - hip[2], reach = Math.hypot(dy, dz);
  const uy = dy / reach, uz = dz / reach;
  const along = (D.femur ** 2 - D.tarsus ** 2 + reach ** 2) / (2 * reach);
  const height = Math.sqrt(Math.max(0, D.femur ** 2 - along ** 2));
  const knee = [hip[0], hip[1] + uy * along - uz * height, hip[2] + uz * along + uy * height];
  const toes = [-1, 0, 1].map((index, j) => ({
    index: j,
    angle: .10 * controls.strut * Math.sin(a - j * .55),
    start: [foot[0] + index * .038, foot[1], foot[2] - .035],
    end: [foot[0] + index * .058, foot[1] - .017, foot[2] - .19 + Math.abs(index) * .025],
  }));
  return { side, gait, hip, knee, ankle, foot, toes, reach, residual: Math.max(
    Math.abs(distance(hip, knee) - D.femur), Math.abs(distance(knee, ankle) - D.tarsus)) };
}

export function poseAt(phase = 0, input = DEFAULT_INPUTS) {
  const p = wrap(Number.isFinite(phase) ? phase : 0), a = TAU * p, controls = inputsOf(input);
  const opening = .35 + .65 * (.5 + .5 * Math.cos(a - .52));
  const body = { y: D.bodyY + .018 * controls.strut * Math.sin(4 * a), roll: .018 * controls.strut * Math.sin(2 * a), pitch: .025 * Math.sin(2 * a + .3), yaw: .045 * Math.sin(2 * a) };
  const tail = { origin: [0, body.y + D.tailRoot[1], D.tailRoot[2]], pitch: .10 + .11 * opening + .025 * Math.sin(4 * a), yaw: .055 * Math.sin(2 * a + .4) };
  const tailFrame = mm(ry(tail.yaw), rx(tail.pitch));
  const feathers = Array.from({ length: D.featherCount }, (_, i) => {
    const id = String(i + 1).padStart(2, '0'), u = -1 + 2 * i / (D.featherCount - 1), edge = Math.abs(u);
    const factor = featherFactor(i), lengths = D.featherSegments.map(length => length * factor);
    const delayed = clamp(opening + .055 * Math.sin(2 * a - edge * 1.2), 0, 1);
    const spread = u * 1.25 * controls.fan * (.30 + .70 * delayed) + .012 * controls.shimmer * Math.sin(12 * a - i * .39);
    const rootLocal = [u * .115, .012 * (1 - edge), .022 * edge];
    const root = add(tail.origin, mv(tailFrame, rootLocal));
    let start = root, frame = tailFrame;
    const links = lengths.map((length, j) => {
      const local = {
        x: controls.shimmer * .052 * Math.sin(8 * a - i * .31 + j * .72) + (j === 1 ? .055 * (1 - opening) : 0),
        y: controls.shimmer * .025 * Math.sin(6 * a + i * .24 - j * .6),
        z: j === 0 ? spread : u * .055 * opening + controls.shimmer * .026 * Math.sin(10 * a - i * .36 - j * .5),
      };
      frame = mm(frame, localFrame(local));
      const end = add(start, mv(frame, [0, length, 0]));
      const link = { index: j, start, end, length, local, frame };
      start = end;
      return link;
    });
    const eye = { x: .14 * controls.shimmer * Math.sin(12 * a - i * .45), y: .24 * controls.shimmer * Math.sin(8 * a - i * .51), z: .045 * controls.shimmer * Math.sin(10 * a - i * .3), servo: 2 * a + i * TAU / 24 };
    return { id, index: i, u, factor, opening: delayed, spread, rootLocal, root, lengths, links, eye };
  });
  const legs = [-1, 1].map(side => legAt(side, p, controls, body.y));
  const neck = Array.from({ length: D.neckSegments }, (_, i) => ({
    x: (i < 2 ? -.16 : .09) + .045 * controls.strut * Math.sin(2 * a - i * .38),
    y: .035 * Math.sin(2 * a + i * .25), z: .016 * Math.sin(4 * a - i * .42),
  }));
  const head = { yaw: .42 * Math.sin(2 * a + .5), pitch: -.10 + .14 * Math.sin(4 * a), jaw: .07 + .12 * (.5 + .5 * Math.sin(6 * a)) };
  const crest = Array.from({ length: 5 }, (_, i) => .08 + .16 * controls.shimmer * Math.sin(8 * a - i * .55));
  const wings = [-1, 1].map((side, i) => ({
    side, flap: side * (.16 + .31 * opening + .10 * Math.sin(4 * a - i * .5)),
    sweep: -.18 - .15 * opening + .08 * Math.sin(2 * a), elbow: -.22 - .26 * (1 - opening),
    feathers: Array.from({ length: 10 }, (_, j) => (.04 + .12 * controls.shimmer) * Math.sin(8 * a - j * .47 + i * .7)),
  }));
  const shutters = [-1, 1].map(side => side * (.12 + .38 * opening + .035 * Math.sin(4 * a)));
  const gyro = [rx(2 * a), ry(3 * a), rz(5 * a)];
  const act = p < .12 ? 'AWAKEN' : p < .34 ? 'UNFURL' : p < .62 ? 'SHIMMER' : p < .82 ? 'BOW' : 'RECOVER';
  return { phase: p, controls, act, opening, body, tail, tailFrame, feathers, legs, neck, head, crest, wings, shutters, gyro,
    metrics: { fanOpen: opening, fanWidthM: Math.max(...feathers.map(f => f.links.at(-1).end[0])) - Math.min(...feathers.map(f => f.links.at(-1).end[0])), movingFeathers: 24, rigidFeatherLinks: 72, headYawDeg: head.yaw * 180 / Math.PI, legResidualMm: Math.max(...legs.map(l => l.residual)) * 1000, cycleSeconds: 1 / controls.tempo } };
}
export function sample(t = 0, input = DEFAULT_INPUTS) {
  const time = Number.isFinite(t) ? t : 0, hz = cycleHz(input);
  return { t: time, ...poseAt(wrap((time % (1 / hz)) * hz), input) };
}
