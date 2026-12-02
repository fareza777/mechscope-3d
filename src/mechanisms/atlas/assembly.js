import * as THREE from 'three';
import { sample, TAU } from './kin.js';

// Fixture coordinates below are all LOCAL to their fixture group. The group itself
// sits on the floor under the sampled handoff point, so no station ever doubles
// a world translation.

export function createAssemblyActivity(kit, { data }) {
 const grip = data.gripper, payload = data.workpiece;
 const nodes = [];
 function part(id, name, purpose, how, parent = kit.assemblies, position = [0,0,0]) {
  if (Array.isArray(parent)) { position = parent; parent = kit.assemblies; }
  const node = kit.part({
   id: `activity.${id}`, name, system: 'Assembly process',
   function: purpose, how, material: 'Machined steel, teal fabrication and bronze fittings',
   unit: 'm · rad', detail: `${name}. ${purpose} ${how}`,
  }, parent, [0,.12,0]);
  node.position.fromArray(position);
  nodes.push(node); return node;
 }
 const box = (n,m,p,s,e=[0,0,0]) => kit.add(n,'box',m,p,s,e);
 const cyl = (n,m,p,r,l,axis='y') => kit.add(n,'cylinder',m,p,[r,l,r],axis==='x'?[0,0,Math.PI/2]:axis==='z'?[Math.PI/2,0,0]:[0,0,0]);
 const ring = (n,p,r,m='brass') => kit.add(n,'ring',m,p,[r,r,r],[Math.PI/2,0,0]);
 function capture(phase){
  data.pose(sample(phase/.075));
  kit.group.updateMatrixWorld(true);
  return { position: payload.getWorldPosition(new THREE.Vector3()), quaternion: payload.getWorldQuaternion(new THREE.Quaternion()) };
 }
 const pickup = capture(.145), seat = capture(.73);
 const gripLocal = { position: payload.position.clone(), quaternion: payload.quaternion.clone() };
 data.pose(sample(0));

 // ---- Feed fixture: side post with an open cantilever — the hand approach stays clear.
 const feed = part('feed-frame','Feed post and open cantilever tray support','Supports the incoming tray from the side so the robot can reach the module without sweeping through a pedestal.','A bolted base, tall teal post and machined horizontal saddle carry the rails; the area under the pickup hand remains open.');
 feed.position.set(pickup.position.x, 0, pickup.position.z);
 const tableY = pickup.position.y - .075;
 box(feed,'dark',[-.50,.025,0],[.36,.05,.42]);
 box(feed,'teal',[-.50,tableY*.52,0],[.18,tableY*1.04,.22]);
 box(feed,'brass',[-.50,tableY*.30,0],[.20,.02,.24]);
 box(feed,'shell',[-.50,tableY*.74,-.115],[.12,tableY*.36,.02]);
 box(feed,'titanium',[-.19,tableY-.075,0],[.46,.05,.30]);
 box(feed,'dark',[-.20,tableY-.106,0],[.44,.012,.34]);
 box(feed,'rubber',[-.02,tableY-.057,0],[.26,.014,.26]);
 const braceL = part('feed-brace.left','Left cantilever stiffener','Braces the overhanging tray saddle to the side post so the tray stays level.','A triangular cast rib under the boom connects the post face to the saddle edge.',feed,[-.37,tableY-.10,.11]);
 box(braceL,'titanium',[0,0,0],[.09,.14,.035],[0,0,.7]);
 const braceR = part('feed-brace.right','Right cantilever stiffener','Opposes the left rib so the open saddle resists tray torque symmetrically.','The mirrored cast rib closes the bracket without closing the robot approach path.',feed,[-.37,tableY-.10,-.11]);
 box(braceR,'titanium',[0,0,0],[.09,.14,.035],[0,0,.7]);
 const rail = part('feed-rails','Twin carriage guide runners','Delivers the tray linearly into the hand so the feeding action is a guided transfer, not arm wandering.','Two parallel polished steel runners with a shallow channel guide the carriage from its park position to the pickup stop.',feed,[0,0,0]);
 for (const s of [-1,1]) kit.rod(rail,'titanium',[-.245,tableY-.04,s*.105],[.03,tableY-.04,s*.105],.013);
 const tray = part('feed-carriage','Incoming presentation carriage','Rides the guide rails carrying the component from the park position into the gripper pickup stop.','A machined grey tray with bronze edge stops supports the module visibly during approach and indexes back for the next cycle.',feed,[-.14,0,0]);
 box(tray,'shell',[0,tableY-.013,0],[.29,.028,.23]);
 for (const s of [-1,1]) box(tray,'brass',[s*.125,tableY+.02,0],[.024,.035,.20]);
 const drum = part('feed-drive','Carriage indexing roller','Drives the incoming carriage along its runners at the intake index rate.','A captive bronze roller under the tray turns against the rail so the visible carriage translation has an obvious source.',tray,[-.05,tableY-.135,.07]);
 cyl(drum,'brass',[0,0,0],.028,.16,'z'); cyl(drum,'dark',[0,0,.095],.016,.02,'z');
 const sensorL = part('feed-sensor.left','Left tray presence flag','Signals the pickup stop has a component seated on the tray.','A small teal optical flag on the tray guard faces the incoming module before the gripper closes.',tray,[-.098,tableY+.05,-.07]);
 box(sensorL,'lens',[0,0,0],[.02,.06,.03]);
 const sensorR = part('feed-sensor.right','Right tray presence flag','Confirms the module is square on the tray before pickup.','The mirrored teal optical flag sits on the opposite tray wall with a bolted dark backing.',tray,[.098,tableY+.05,-.07]);
 box(sensorR,'lens',[0,0,0],[.02,.06,.03]);

 // ---- Press fixture: side post and open cup deck; press/latch move only after release.
 const press = part('press-frame','Assembly press side post and cup deck','Receives the module at an open cup so the robot can insert without passing through a pedestal.','A bolted base and tall post on the right carry a small machined cup deck; the press head cantilevers over the cup.');
 press.position.set(seat.position.x, 0, seat.position.z);
 const cupTop = seat.position.y - .06;
 box(press,'dark',[.36,.025,0],[.36,.05,.42]);
 box(press,'teal',[.36,cupTop*.54,0],[.20,cupTop*1.08,.22]);
 box(press,'brass',[.36,cupTop*.30,0],[.22,.02,.24]);
 box(press,'shell',[.36,cupTop*.74,.115],[.12,cupTop*.36,.02]);
 box(press,'titanium',[.19,cupTop-.06,0],[.36,.06,.30]);
 box(press,'dark',[.19,cupTop-.10,0],[.40,.04,.34]);
 box(press,'titanium',[0,cupTop-.045,0],[.32,.05,.34]);
 const socket = part('socket-cup','Insertion cup and alignment throat','Guides the delivered module down a keyed throat into its final seated position.','A machined titanium rim, dark inner cup and concentric bronze guide ring form an unmistakable socket under the robot hand.',press,[0,0,0]);
 cyl(socket,'titanium',[0,cupTop-.055,0],.146,.11);
 ring(socket,[0,cupTop,0],.157,'titanium');
 cyl(socket,'dark',[0,cupTop-.012,0],.112,.098);
 ring(socket,[0,cupTop+.036,0],.108,'brass');
 const pin = part('socket-pin','Centre contact electrode','Mates the bottom pin of the module when the seat stroke completes.','A bright bronze electrode rises from the cup floor on a shielded body with a machined insulator ring.',press,[0,cupTop-.045,0]);
 cyl(pin,'brass',[0,0,0],.04,.018);
 const lockL = part('lock.left','Left retaining latch','Closes over the finished module flange to hold it after the gripper opens.','A brass finger on a vertical hinge pin swings in over the module shoulder at the end of the press stroke and stays engaged while the arm withdraws.',press,[.164,cupTop+.0935,0]);
 const hingeL = part('lock-hinge.left','Left latch hinge bracket','Carries the working hinge shaft for the left retaining finger.','A dark fork with a bronze vertical pin and two retaining bolts fixes the latch pivot to the cup housing.',lockL,[0,0,0]);
 box(hingeL,'dark',[0,0,0],[.06,.07,.07]); cyl(lockL,'titanium',[0,0,0],.024,.12); box(lockL,'brass',[-.055,.032,0],[.16,.022,.088]);
 const lockR = part('lock.right','Right retaining latch','Opposes the left latch so the module is held symmetrically.','The mirrored brass finger swings the opposite way on its own vertical pin with a silver retaining collar.',press,[-.164,cupTop+.0935,0]);
 const hingeR = part('lock-hinge.right','Right latch hinge bracket','Carries the working hinge shaft for the right retaining finger.','Its dark fork and bronze pin mirror the left bracket, leaving the socket mouth unobstructed.',lockR,[0,0,0]);
 box(hingeR,'dark',[0,0,0],[.06,.07,.07]); cyl(lockR,'titanium',[0,0,0],.024,.12); box(lockR,'brass',[.055,.032,0],[.16,.022,.088]);
 const lampBlock = part('completion-indicator','Press completed indicator','Shows that the module is seated and latched even after the robot has withdrawn.','A teal pilot lamp is bolted into the press controller body beside the cup and lights only during the completed hold.',press,[.28,cupTop+.02,-.14]);
 box(lampBlock,'dark',[0,0,0],[.05,.06,.04]); box(lampBlock,'lens',[0,.024,-.017],[.034,.018,.006]);
 // Side-post press head: tall mast and guided carriage — the hand withdraws below the head.
 const column = part('press-column','Press mast extension on the side post','Carries the press head from the side post so the robot approach to the cup stays open.','A slimmer teal mast continues the post above the deck and receives the bolted head crosspiece.',press,[.36,0,0]);
 box(column,'teal',[0,(cupTop+.90)/2,0],[.14,cupTop+.90,.14]);
 box(column,'brass',[0,cupTop+.88,0],[.16,.05,.16]);
 const bridge = part('press-bridge','Press head cantilever and guide frame','Holds the guided press carriage rigidly out over the insertion cup.','A machined titanium head spans from the side mast with two vertical guide rods that keep the shoe square through the full stroke.',press,[.17,cupTop+.86,0]);
 box(bridge,'titanium',[0,0,0],[.42,.055,.18]);
 cyl(bridge,'brass',[0,.046,0],.05,.024);
 for (const s of [-1,1]) cyl(bridge,'titanium',[-.17,-.411,s*.105],.014,.7675);
 const ram = part('press-ram','Guided press shoe and carriage','Performs the final press-fit onto the inserted module after the gripper releases it.','A bronze-guide carriage rides the two head rods and carries a flat machined shoe down onto the module cap.',press,[0,cupTop+.858,0]);
 box(ram,'shell',[0,-.075,0],[.13,.075,.29]); box(ram,'titanium',[0,-.117,0],[.03,.02,.03]); box(ram,'dark',[0,-.128,0],[.12,.024,.12]);
 // A completed unit stays seated after release, so the station never looks empty at cycle wrap.
 const done = part('finished-module','Completed sensor module in the socket','Remains seated in the press after the programme finishes, proving the assembly job produced a real unit.','A machined module body with a bronze cap and four counterbored fasteners sits in the cup beneath the raised press shoe.',press,[0,cupTop+.06,0]);
 box(done,'shell',[0,0,0],[.052,.138,.12]);
 cyl(done,'brass',[0,.082,0],.044,.027);
 for(const [x,z] of [[-.052,-.039],[.052,-.039],[-.052,.039],[.052,.039]]) cyl(done,'dark',[x,.070,z],.012,.011);

 const binds = nodes.map(node => ({ node, position: node.position.clone(), quaternion: node.quaternion.clone() }));
 const smooth = t => { const x = Math.max(0, Math.min(1, t)); return x*x*(3-2*x); };
 const attachLocal = (parent, worldPoint, worldQuat) => {
  parent.attach(payload);
  parent.updateMatrixWorld(true);
  payload.position.copy(parent.worldToLocal(worldPoint.clone()));
  payload.quaternion.copy(parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(worldQuat));
 };
 return {
  update(state) {
   for (const b of binds) { b.node.position.copy(b.position); b.node.quaternion.copy(b.quaternion); }
   const phase = state.phase;
   payload.visible = phase < .90;
   const arrive = smooth(phase/.135), depart = smooth((phase-.72)/.16);
   tray.position.x = -.14*(1-arrive) - .14*depart;
   drum.rotation.z = phase*TAU*8;
   if (phase < .145) {
    if (payload.parent !== tray) tray.attach(payload);
    payload.position.set(0, tableY+.075, 0);
    payload.quaternion.copy(pickup.quaternion);
   } else if (phase < .73) {
    if (payload.parent !== grip) grip.attach(payload);
    payload.position.copy(gripLocal.position);
    payload.quaternion.copy(gripLocal.quaternion);
   } else {
    if (payload.parent !== press) attachLocal(press, seat.position, seat.quaternion);
   }
   const pressDepth = smooth((phase-.80)/.07)*(1-smooth((phase-.93)/.05));
   ram.position.y = cupTop+.858-.5605*pressDepth;
   const lock = smooth((phase-.82)/.06)*(1-smooth((phase-.985)/.015));
   lockL.rotation.y = (1-lock)*1.5; lockR.rotation.y = (1-lock)*1.5;
   lampBlock.scale.setScalar(phase >= .90 ? 1 : .001);
   done.scale.setScalar(phase >= .90 ? 1 : .001);
  }
 };
}
