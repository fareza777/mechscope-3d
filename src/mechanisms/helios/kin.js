// Metres, seconds, radians. HELIOS is a conceptual research-reactor display.
// Particle paths, coil deployment, robot targets and pump cycles are prescribed;
// no plasma, magnetic confinement, thermal, control or contact dynamics are solved.
export const TAU = Math.PI * 2;
export const DEFAULT_INPUTS = Object.freeze({ cadence: .055, flux: .8, service: .7, inject: .6 });
export const D = Object.freeze({
  reactorY: 1.24, majorRadius: .82, minorRadius: .25, coilCount: 12,
  armCount: 6, armRootRadius: 1.23, armRootY: .30, upperArm: .58, forearm: .54,
  pumpCount: 6, helixParticles: 48,
});
export const clamp = (v, lo, hi, fallback) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : fallback));
export const wrap = p => ((p % 1) + 1) % 1;
export function inputsOf(input = {}) {
  return {
    cadence: clamp(input?.cadence, .03, .11, DEFAULT_INPUTS.cadence),
    flux: clamp(input?.flux, .2, 1, DEFAULT_INPUTS.flux),
    service: clamp(input?.service, 0, 1, DEFAULT_INPUTS.service),
    inject: clamp(input?.inject, 0, 1, DEFAULT_INPUTS.inject),
  };
}
export const cycleHz = input => inputsOf(input).cadence;
export const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
export const polar = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)];

function armAt(i, phase, controls) {
  const offset = i * TAU / D.armCount, a = phase * TAU;
  const theta = offset + .11 * Math.sin(2 * a + offset) * controls.service;
  const root = polar(D.armRootRadius, offset, D.armRootY);
  const targetRadius = D.majorRadius + .12 + .14 * controls.service * (.5 + .5 * Math.sin(2 * a + offset));
  // Each two-link arm solves in its own radial/vertical shoulder plane. The
  // separate tool yaw performs the tangential scan without stretching a link.
  const wrist = polar(targetRadius, offset, D.reactorY + .015 + .12 * Math.sin(3 * a + offset) * controls.service);
  const dr = targetRadius - D.armRootRadius, dy = wrist[1] - D.armRootY;
  const reach = Math.hypot(dr, dy), ur = dr / reach, uy = dy / reach;
  const along = (D.upperArm ** 2 - D.forearm ** 2 + reach ** 2) / (2 * reach);
  const height = Math.sqrt(Math.max(0, D.upperArm ** 2 - along ** 2));
  const kneeR = D.armRootRadius + ur * along - uy * height;
  const knee = polar(kneeR, offset, D.armRootY + uy * along + ur * height);
  const residual = Math.max(Math.abs(distance(root, knee) - D.upperArm), Math.abs(distance(knee, wrist) - D.forearm));
  return { index: i, theta, root, knee, wrist, reach, residual,
    wristRoll: .30 * Math.sin(4 * a + offset), toolPitch: -.28 + .20 * Math.sin(3 * a + offset),
    jaw: .10 + .48 * controls.service * (.5 + .5 * Math.sin(4 * a + offset)) };
}

export function poseAt(phase = 0, input = DEFAULT_INPUTS) {
  const p = wrap(Number.isFinite(phase) ? phase : 0), a = p * TAU, controls = inputsOf(input);
  const confinement = .5 + .5 * Math.cos(a - .5);
  const coils = Array.from({ length: D.coilCount }, (_, i) => {
    const theta = i * TAU / D.coilCount;
    const wave = .5 + .5 * Math.sin(2 * a - theta * 2 + .35);
    const slide = controls.service * (.035 + .115 * wave);
    const radius = D.majorRadius + slide;
    return { index: i, theta, slide, root: polar(radius, theta, D.reactorY),
      petal: (i % 2 ? 1 : -1) * controls.service * (.045 + .17 * wave),
      tremor: .006 * controls.flux * Math.sin(12 * a - theta * 3), wheel: 3 * a + i * TAU / D.coilCount };
  });
  const arms = Array.from({ length: D.armCount }, (_, i) => armAt(i, p, controls));
  const pumps = Array.from({ length: D.pumpCount }, (_, i) => ({
    index: i, theta: i * TAU / D.pumpCount + Math.PI / 6,
    stroke: .054 * Math.sin(6 * a + i * TAU / D.pumpCount), flywheel: 4 * a + i * .35,
  }));
  const fluxRotors = Array.from({ length: 3 }, (_, i) => ({
    angle: (i + 2) * a + controls.flux * .28 * Math.sin(2 * a + i * TAU / 3),
    tilt: controls.flux * .09 * Math.sin(2 * a + i * TAU / 3),
  }));
  const injection = controls.inject * (.35 + .65 * (.5 + .5 * Math.sin(2 * a - .65)));
  const injector = { insertion: injection, y: 1.98 - .64 * injection, gate: .20 + .75 * injection, iris: 2 * a };
  const gyro = [
    { x: 2 * a, y: .12 * Math.sin(2 * a), z: 0 },
    { x: .18, y: 3 * a, z: .15 * Math.sin(2 * a) },
    { x: .12 * Math.sin(2 * a), y: 0, z: 5 * a },
  ];
  const act = p < .15 ? 'CHARGE' : p < .38 ? 'CONFINEMENT' : p < .60 ? 'REMOTE SERVICE' : p < .82 ? 'INJECTION' : 'RECOVER';
  return { phase: p, controls, act, confinement, coils, arms, pumps, fluxRotors, injector, gyro,
    metrics: { coilCount: 12, particleCount: D.helixParticles * 3, robotArms: 6,
      armResidualMm: Math.max(...arms.map(arm => arm.residual)) * 1000,
      coilTravelMm: Math.max(...coils.map(coil => coil.slide)) * 1000,
      injectionMm: injection * 640, cycleSeconds: 1 / controls.cadence } };
}
export function sample(t = 0, input = DEFAULT_INPUTS) {
  const time = Number.isFinite(t) ? t : 0, hz = cycleHz(input);
  return { t: time, ...poseAt(wrap((time % (1 / hz)) * hz), input) };
}
