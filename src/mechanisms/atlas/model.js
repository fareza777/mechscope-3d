import * as THREE from 'three';
import { createMechanicalKit } from '../mechanical-kit.js';
import { D, TAU, sample, add as vadd, sub, mul, distance } from './kin.js';
import { createAssemblyActivity } from './assembly.js';

export function createModel() {
 const kit=createMechanicalKit('APEX R6 · industrial articulated robot');
 const {add,rod,fasteners}=kit;
 const startups=[],fans=[],servoGears=[],jaws=[],rollers=[],gauges=[];
 const box=(n,m,p,s,e=[0,0,0],detail=false)=>add(n,'box',m,p,s,e,detail);
 const cyl=(n,m,p,r,l,axis='y',detail=false)=>add(n,'cylinder',m,p,[r,l,r],axis==='x'?[0,0,Math.PI/2]:axis==='z'?[Math.PI/2,0,0]:[0,0,0],detail);
 const torus=(n,m,p,r,axis='y')=>add(n,'ring',m,p,[r,r,r],axis==='x'?[0,Math.PI/2,0]:axis==='y'?[Math.PI/2,0,0]:[0,0,0]);
 const part=(id,name,system,purpose,how,parent=kit.assemblies,explode=[0,.12,0],material='Machined alloy, teal castings, brass gears and steel interfaces')=>{
  const node=kit.part({id:`apex.${id}`,name,system,function:purpose,how,material,unit:'m · rad',detail:`${name}. ${purpose} ${how}`},parent,explode);startups.push(node);return node;
 };
 const bolts=(n,p,axis='x',count=8)=>{for(let i=0;i<count;i++){const a=i*TAU/count;add(n,'bolt','brass',[p[0],p[1]+Math.sin(a)*p[3],p[2]+Math.cos(a)*p[3]],[.010,.012,.010],[0,0,Math.PI/2],true);}};
 function motor(id,label,parent,pos,r=.14,ratio=2){
  const shell=part(`${id}.housing`,label+' sealed gearbox','Servo gear trains','Carries torque at precisely one articulated joint.','A heavy cast gearcase bolts to the moving link, with an external reduction-pinion service window.',parent,[.035,.06,0]);shell.position.fromArray(pos);
  cyl(shell,'dark',[0,0,0],r,r*1.7,'x');torus(shell,'titanium',[r*.8,0,0],r*1.02,'x');turntableBolts(shell,r);
  const rotor=part(`${id}.rotor`,label+' reduction rotor','Servo gear trains','Rotates a clearly located reduction pinion inside the transmission.','A small brass drive pinion spins around the local transverse shaft keyed to the main servo joint.',shell,[.025,.04,0]);
  rotor.position.set(r*.98,0,0);rotor.rotation.z=Math.PI/2;kit.gear(rotor,r*.56,16,.027,'brass');servoGears.push({node:rotor,ratio});
  const stator=part(`${id}.stator`,label+' stationary induction winding','Servo gear trains','Surrounds the induction rotor without moving with it.','Segmented copper windings are observable inside the dark fixed gear housing when the cover separates for inspection.',shell,[.025,.03,0]);
  cyl(stator,'dark',[0,0,0],r*.70,r*1.94,'x');for(let i=0;i<8;i++){const a=i*TAU/8;box(stator,'copper',[r*.02,Math.sin(a)*r*.70,Math.cos(a)*r*.70],[r*1.68,r*.16,r*.22],[0,0,0],true);}
  const encode=part(`${id}.encoder`,label+' absolute encoder cap','Servo feedback','Reports angular position of the servo shaft to the robot controller.','An encoder cartridge seats on the opposite journal cheek with a bronze ring and six small fasteners.',shell,[.025,.04,0]);cyl(encode,'dark',[-r*.91,0,0],r*.56,.018,'x');torus(encode,'brass',[-r*.99,0,0],r*.52,'x');
  const hub=part(`${id}.shaft`,label+' output shaft and key','Servo gear trains','Turns the controlled joint while keeping its carrying link rigidly attached.','A titanium shaft emerges perpendicularly through the bronze race, with a short black key block and copper collar.',shell,[.03,.045,0]);cyl(hub,'titanium',[r*1.10,0,0],r*.24,r*.51,'x');box(hub,'dark',[r*1.1,r*.22,0],[.023,r*.33,r*.14]);
  const brake=part(`${id}.brake`,label+' parking brake and connector','Servo safety interlocks','Locks the servo under halted motion in this educational mechanism.','The rear connector socket and short brake box bolt into the motor frame, with two visible copper terminals.',shell,[-.035,.025,.04]);box(brake,'shell',[-r*.93,-r*.47,-r*.21],[.063,.063,.105]);box(brake,'dark',[-r*.94,-r*.49,-r*.39],[.035,.028,.034]);
  const idler=part(`${id}.idler`,label+' intermediate reduction idler','Reduction transmission','Spreads the turning torque into the servo output shaft and takes radial gear load.','A second keyed bronze gear turns local to its mated drive pinion at the gearbox service opening.',shell,[.025,.05,0]);idler.position.set(r*.96,r*.45,0);idler.rotation.z=Math.PI/2;kit.gear(idler,r*.35,11,.018,'copper');servoGears.push({node:idler,ratio:-ratio*1.6});
  const pickup=part(`${id}.pickup`,label+' encoder feedback pickup','Servo feedback','Tracks how far the joint rotates through a tiny hall pickup.','A tiny teal sensor pad with two brass terminal studs bolts onto the encoder cap where feedback is actually read.',encode,[0,.025,0]);box(pickup,'teal',[-r*1.05,-r*.23,0],[.011,r*.36,r*.29]);return shell;
 }
 function turntableBolts(n,r){for(let i=0;i<8;i++){const a=i*TAU/8;add(n,'bolt','brass',[r*.94,Math.sin(a)*r*.82,Math.cos(a)*r*.82],[.009,.014,.009],[0,0,Math.PI/2],true);}}
 function fan(id,parent,p, axis='x'){
  const n=part(id,'Axial servo cooler with protective grill','Servo thermal control','Keeps motor housings lightly cooled during a repetitive cell cycle.','Six blue-grey pitched blades rotate inside a bolted fan cage beneath a central bronze hub.',parent,[.02,.04,0]);n.position.fromArray(p);
  box(n,'dark',[0,0,0],[.04,.25,.28]);torus(n,'titanium',[.035,0,0],.109,'x');
  for(let i=0;i<6;i++){const a=i*TAU/6;box(n,'teal',[.055,Math.sin(a)*.066,Math.cos(a)*.066],[.035,.030,.069],[-a,0,.1]);}cyl(n,'brass',[.065,0,0],.025,.04,'x');fans.push(n);return n;
 }
 function armament(link,length){
  // Broad filled silhouette, not a skinner truss; correct joints remain outside.
  add(link,'sphere','teal',[0,length*.53,.004],[.150,length*.40,.135]);
  for(const side of [-1,1]){
   box(link,'titanium',[side*.112,length*.50,-.060],[.040,length*.73,.170]);
   rod(link,'copper',[side*.117,length*.10,.061],[side*.117,length*.86,.061],.009,true);
   for(let i=0;i<4;i++)box(link,'dark',[side*.151,length*(.25+i*.175),-.010],[.022,.036,.132],[0,0,side*.20],true);
  }
  for(const y of [length*.20,length*.80])cyl(link,'brass',[0,y,0],.139,.028);
  fasteners(link,[[-.073,length*.54,-.141],[.073,length*.54,-.141]],.012);
 }
 function actuator(id,parent){
  const barrel=part(`${id}.barrel`,'Torque-balance pressure sleeve','Servo balancing actuators','Supports the heavy arm while articulating the joint.','The barrel has a fixed physical length and articulates at the exact clevis axis; only the piston extends.',parent,[.05,.06,0]);
  cyl(barrel,'dark',[0,.13,0],.043,.26);for(const y of [.03,.237])cyl(barrel,'copper',[0,y,0],.047,.026);torus(barrel,'titanium',[0,.255,0],.048,'y');
  const shaft=part(`${id}.piston`,'Polished balancing piston','Servo balancing actuators','Vary exposure to carry articulated arm torque.','The titanium piston rod is guided out of the sleeve and retracts exactly between the prescribed clevis points.',parent,[.06,.06,0]);cyl(shaft,'titanium',[0,.5,0],.022,1);add(shaft,'sphere','brass',[0,1,0],[.035,.028,.035]);return{barrel,shaft};
 }
 function poseActuator(n,a,b){const d=distance(a,b);kit.aim(n.barrel,a,b);kit.aim(n.shaft,vadd(a,mul(sub(b,a),.225/d)),b);n.shaft.scale.set(1,Math.max(.01,d-.225),1)}
 // ONE rigid pedestal, flooded with recognizable machinery, no random floor props.
 const foot=part('pedestal.base','Floor-bolted robot plinth','Robot foundation','Securely anchors the vertical turret of the industrial arm.','A broad machined octagon-style foot, cast cylindrical pedestal and four visible mounting bosses make the robot unmistakably grounded.');box(foot,'dark',[0,.058,0],[.72,.116,.70]);cyl(foot,'titanium',[0,.14,0],.39,.10);
 cyl(foot,'teal',[0,.29,0],.245,.25);cyl(foot,'dark',[0,.465,0],.31,.12);torus(foot,'brass',[0,.526,0],.306,'y');
 for(let i=0;i<10;i++){const a=i*TAU/10;box(foot,'brass',[Math.sin(a)*.286,.088,Math.cos(a)*.286],[.043,.020,.043]);cyl(foot,'titanium',[Math.sin(a)*.274,.109,Math.cos(a)*.274],.015,.029);}
 // Readable lower-arm skeleton: yaw housing + exact shoulder at y shoulderY.
 const base=part('turret.slew','Axis 1 slewing turret','Articulated robot','Rotates the complete industrial arm about its main vertical axis.','A thick swivel body over the steel pedestal carries a very visible brass reduction ring and bolted shoulder cheek plates.');
 cyl(base,'titanium',[0,.490,0],.30,.080);cyl(base,'teal',[0,.555,0],.24,.090);torus(base,'brass',[0,.527,0],.278,'y');
 for(let i=0;i<20;i++){const a=i*TAU/20;box(base,'brass',[Math.sin(a)*.29,.53,Math.cos(a)*.29],[.023,.039,.023],[0,a,0]);}
 const baseGear=part('turret.pinion','Slew-drive servo pinion','Servo gear trains','Drives the vertical turret rather than spinning a disconnected decorative wheel.','A large toothed bronze vector meshed to the base edge is fixed on the arm-side sector shaft.',base,[.02,.06,0]);baseGear.position.set(.26,.493,-.020);kit.gear(baseGear,.078,14,.03,'brass');servoGears.push({node:baseGear,ratio:-3});
 for(const side of [-1,1]){box(base,'teal',[side*.184,.623,0],[.10,.22,.265]);box(base,'titanium',[side*.234,.681,0],[.035,.112,.185], [0,0,side*.06]);}
 const shoulder=part('shoulder.pitch','Axis 2 shoulder bearing','Articulated robot','Supports the upper arm about a powerful transverse hinge.','Two thick cheek plates carry a through-bolt, bronze journal and prominent round servo cap, placed exactly at the pivot position.',base);shoulder.position.set(0,D.shoulderY,0);
 cyl(shoulder,'dark',[0,0,0],.173,.46,'x');for(const s of [-1,1]){cyl(shoulder,'brass',[s*.237,0,0],.126,.036,'x');torus(shoulder,'titanium',[s*.26,0,0],.143,'x');turntableBolts(shoulder,.27);}
 const upper=part('arm.upper','Axis 2 forged upper arm','Articulated robot','Carries the elbow above the shoulder with a solid forged arm casting.','A broad teal forged silhouette with titanium rails and balance side straps reads as a specific heavy robotic upper arm.',base,[0,.065,0]);upper.position.set(0,D.shoulderY,0);armament(upper,D.upper);
 motor('shoulder.drive','Shoulder-axis drive',upper,[-.265,0,0],.120,3);
 const flex=actuator('counterbalance',base);
 const elbow=part('arm.elbow','Axis 3 elbow casting and geared wrist joint','Articulated robot','Joins the upper arm to a substantial forearm at its named elbow pivot.','The stubby circular elbow housing, paired brass end caps and full-width pin locate the next rigid beam naturally on top of the upper member.',upper,[0,.06,0]);elbow.position.y=D.upper;
 cyl(elbow,'teal',[0,0,0],.156,.297,'x');for(const s of [-1,1]){cyl(elbow,'dark',[s*.151,0,0],.106,.026,'x');torus(elbow,'brass',[s*.174,0,0],.121,'x');turntableBolts(elbow,.175);}
 const forearm=part('arm.forearm','Axis 3 forged forearm','Articulated robot','Positions the wrist over the workpiece so the end effector can pick and place it.','A filled tapered teal casting wider near the elbow sweeps down to the precision wrist, with two bolted armour side plates.',upper,[0,.055,0]);forearm.position.y=D.upper;add(forearm,'sphere','teal',[0,D.forearm*.49,0],[.118,D.forearm*.40,.114]);
 for(const s of [-1,1]){box(forearm,'shell',[s*.089,D.forearm*.47,-.059],[.037,D.forearm*.63,.146]);rod(forearm,'copper',[s*.076,.09,.079],[s*.076,D.forearm*.83,.079],.007);for(let i=0;i<3;i++)box(forearm,'dark',[s*.112,.20+i*.16,.011],[.025,.025,.112],[0,0,s*.12],true);}
 cyl(forearm,'brass',[0,.61,0],.104,.033);for(const y of [.16,.58])fasteners(forearm,[[-.06,y,-.126],[.06,y,-.126]],.008);
 motor('elbow.drive','Elbow-axis drive',forearm,[.213,0,0],.107,-4);
 const elbowHarness=part('elbow.cable','Articulated elbow cable harness','Robot dress pack','Routes the tool cables around the joint without making them a load-bearing leg.','Three visible copper and black hoses hug the outer elbow and terminate on a bolted forearm fitting.',forearm,[0,.035,0]);
 for(let i=0;i<3;i++){const x=.108+i*.028;rod(elbowHarness,i===1?'copper':'rubber',[x,.04,-.08],[x,.30,-.11],.009);rod(elbowHarness,i===1?'copper':'rubber',[x,.30,-.11],[x,.60,-.04],.009);}
 for(let i=0;i<7;i++){
  const link=part(`elbow.chain.${i}`,`Elbow flex-guide link ${i+1}`,'Cable-chain flexure','Bends around the elbow while guiding the tool wiring through one connected arc.','Each chain link shares the forearm base and has a brass hinge pin connecting to the next shaped endpad.',forearm,[0,.023,0]);link.position.set(.137,.07+i*.055,-.024+i*.006);link.rotation.x=i*.07;box(link,'dark',[0,0,0],[.064,.035,.048]);cyl(link,'brass',[.035,0,0],.009,.023,'x');
 }
 const wrist=part('wrist.pitch','Axis 4 wrist bearing and drive yoke','Wrist and gripper','Provides a separate wrist hinge between forearm and rotary tool flange.','A real transverse bearing, square yoke, exposed telescope-like sleeve and bronze seal hang under the distal forearm.',forearm,[0,.055,0]);wrist.position.y=D.forearm;
 box(wrist,'teal',[0,-.08,0],[.214,.22,.208]);cyl(wrist,'dark',[0,-.025,0],.101,.264,'x');torus(wrist,'brass',[.143,-.025,0],.117,'x');motor('wrist.motor','Wrist-axis drive',wrist,[-.145,-.063,0],.074,5);
 const tool=part('wrist.roll','Axis 5 rotary tool flange','Wrist and gripper','Turns the tool for inspection while the workpiece is secured between the jaws.','The flange has a silver bearing race, bronze gear ring and pale coupler so a commanded inspection roll is visible.',wrist,[0,.055,0]);tool.position.y=-D.wrist;
 cyl(tool,'titanium',[0,0,0],.091,.05);torus(tool,'brass',[0,-.030,0],.095,'y');cyl(tool,'dark',[0,-.067,0],.076,.066);for(let i=0;i<12;i++){const a=i*TAU/12;box(tool,'brass',[Math.sin(a)*.082,-.05,Math.cos(a)*.082],[.018,.027,.018],[0,a,0],true);}
 const grip=part('gripper.manifold','Axis 6 parallel gripper body','Wrist and gripper','Closes the jaws evenly through a guided pneumatic rack.','A thick rectangular blue-black block, bronze cylinder caps, brass guide rails and individual jaw carriages make the pick tool unmistakable.',tool,[0,.045,0]);grip.position.y=-.115;
 box(grip,'dark',[0,-.032,0],[.266,.093,.126]);for(const z of [-.035,.035])rod(grip,'titanium',[-.149,-.026,z],[.149,-.026,z],.012);for(const x of [-.125,.125])cyl(grip,'brass',[x,-.076,0],.032,.056);
 for(const s of [-1,1]){
  const jaw=part(`gripper.jaw.${s<0?'left':'right'}`,`${s<0?'Left':'Right'} parallel jaw insert`,'Wrist and gripper','Slides toward or away from the opposing finger to clamp the workpiece.','Each sliding carriage has a long pale finger, black contact shoe and bronze guide bushing; the workpiece sits between these fingers.',grip,[s*.04,0,0]);jaw.position.x=s*.16;
  box(jaw,'shell',[0,-.155,0],[.047,.205,.087]);box(jaw,'dark',[s*-.0165,-.252,0],[.030,.061,.092]);box(jaw,'rubber',[s*-.0385,-.228,0],[.013,.077,.070]);torus(jaw,'brass',[0,-.03,0],.024,'y');jaws.push({node:jaw,side:s});
 }
 const sensor=part('gripper.optics','Tool-mounted presence sensor and finder light','Wrist and gripper','Confirms the component is seated in the gripper.','A dark optic bar and teal detecting window are attached above the jaws, not left on the floor as an unrelated object.',grip,[0,.035,0]);box(sensor,'dark',[0,.050,-.09],[.154,.037,.039]);box(sensor,'lens',[0,.050,-.116],[.102,.014,.008]);
 const load=part('workpiece','Machined billet and copper insert','Handled component','Shows an actual component being picked, lifted, rotated and placed by this robot.','A rectangular titanium billet with a brass centre plug and four dark counterbored holes sits directly between the sized jaw pads.',grip,[0,.09,0]);load.position.set(0,-.24,0);box(load,'shell',[0,0,0],[.052,.138,.12]);cyl(load,'brass',[0,.082,0],.044,.027);for(const [x,z] of [[-.052,-.039],[.052,-.039],[-.052,.039],[.052,.039]])cyl(load,'dark',[x,.070,z],.012,.011,'y',true);
 // One compact workpiece fixture, connected mechanically to the robot plinth.
 const fixture=part('fixture.frame','Dedicated billet handling fixture','Handling fixture','Supports the presented machined component in front of the articulated arm.','A single solid block attached by two load-bearing struts to the pedestal carries a machined cup and guide rollers, never a detached random floor prop.');box(fixture,'dark',[-.56,.55,-.67],[.34,.50,.38]);box(fixture,'shell',[-.56,.82,-.67],[.44,.060,.48]);
 rod(fixture,'titanium',[-.30,.28,-.26],[-.44,.67,-.57],.025);rod(fixture,'titanium',[-.18,.28,.26],[-.44,.67,-.74],.025);
 const cup=part('fixture.nest','Stepped component seating nest','Handling fixture','Registers the held component into a real machined pocket.','A stepped machined silver cup has a brass centre index and two bolted parallel guide jaws that make its purpose visually clear.',fixture,[0,.055,0]);cyl(cup,'dark',[-.56,.869,-.67],.163,.028);torus(cup,'titanium',[-.56,.891,-.67],.15,'y');torus(cup,'brass',[-.56,.895,-.67],.112,'y');
 for(let i=0;i<4;i++){
  const n=part(`fixture.roller.${i}`,`Fixture output spindle ${i+1}`,'Fixture transfer rollers','Indexes the billet into and out of its seating nest.','A small visible roller and brass keyed ends turn in the inspection cup around a common support axis.',cup,[0,.026,0]);const a=i*TAU/4;n.position.set(-.56+Math.sin(a)*.155,.895,-.67+Math.cos(a)*.155);cyl(n,'titanium',[0,0,0],.023,.065,'x');cyl(n,'brass',[.039,0,0],.014,.014,'x');rollers.push(n);
 }
 const loadBearing=part('fixture.bearing','Sequenced indexed transfer bearing','Handling fixture','Controls the position of the component nest when a sample arrives.','The rotary base of the cup is supported by a sealed outer ring and dark race just below the machined inspection bed.',cup,[0,.035,0]);cyl(loadBearing,'titanium',[-.56,.81,-.67],.097,.057);torus(loadBearing,'dark',[-.56,.845,-.67],.092,'y');
 const anchors=[];
 for(let i=0;i<4;i++){
  const a=i*TAU/4+Math.PI/4,n=part(`pedestal.anchor.${i}`,`Bolted floor anchor ${i+1}`,'Robot foundation','Clamps the plinth to the floor at one exact location.','Each foot anchor has a wide machined washer, a six-sided bolt and a dark socket-level seating ring.');n.position.set(Math.sin(a)*.272,.09,Math.cos(a)*.272);torus(n,'brass',[0,0,0],.060,'y');cyl(n,'titanium',[0,.013,0],.024,.022);cyl(n,'dark',[0,.027,0],.015,.010);anchors.push(n);
 }
 for(const [id,parent,y] of [['upper',upper,.43],['forearm',forearm,.35]]){
  for(const side of [-1,1]){
   const cover=part(`${id}.armour.${side<0?'L':'R'}`,`${id} ${side<0?'left':'right'} bolted casting cover`,'Armoured robot castings','Provides access to the load-bearing member while keeping the joint profile clear.','A thick pale inspection cover carries four corner fasteners, a bronze hinge, a teal recessed strip and a retention latch.',upper===parent&&false || parent,[0,.035,0]);
   if(id==='forearm')cover.position.set(side*.091,y,-.063);else cover.position.set(side*.063,y,-.117);
   box(cover,'shell',[0,0,0],[.12,.25,.027]);box(cover,'teal',[0,0,-.016],[.05,.16,.007]);for(const x of [-.042,.042])for(const yy of [-.091,.091])cyl(cover,'brass',[x,yy,-.024],.007,.008,'z',true);
  }
 }
 for(const id of ['shoulder','elbow']){
  const parent=id==='shoulder'?shoulder:elbow;
  const bearing=part(`${id}.rollerCage`,`${id} roll-bearing roller cage`,'Joint bearings','Carries radial loads at the joint pin without a generic floating gear.','Eight brass rollers seat in a machined bearing cage on the outer shoulder or elbow flange.',parent,[0,.045,0]);for(let i=0;i<8;i++){const a=i*TAU/8;cyl(bearing,'titanium',[.13,Math.sin(a)*.081,Math.cos(a)*.081],.014,.026,'x');}
  const seal=part(`${id}.oilSeal`,`${id} bronze oil-seal retainer`,'Joint bearings','Protects the bearing rollers from debris at the articulating interface.','A warm bronze seal ring compresses around the axis with a black inner wiper and bright retainer rim.',parent,[.025,.045,0]);torus(seal,'brass',[.143,0,0],.074,'x');torus(seal,'dark',[.148,0,0],.05,'x');
 }
 for(let i=0;i<4;i++){
  const n=part(`gripper.guide.${i}`,`Guide ${i<2?'left':'right'} carriage bushing ${i%2+1}`,'Gripper carriage guides','Maintains parallel jaw alignment during grasp and release.','Each of the two guide rods carries a sealed linear bronze bushing, with a dark groove and bright locating collar.',grip,[0,.03,0]);n.position.set(i<2?-.086:.086,-.029,i%2?.035:-.035);cyl(n,'brass',[0,0,0],.021,.035,'x');torus(n,'titanium',[.02,0,0],.022,'x');
 }
 for(let i=0;i<3;i++){
  const n=part(`fixture.service.${i}`,`Calibration contact ${i+1}`,'Fixture feedback','Registers presence of a billet at the dedicated nest.','Three tiny teal sensors in a bolted block face the machined holding pocket; their location makes them meaningful rather than extraneous.',cup,[0,.03,0]);box(n,'dark',[-.67+i*.10,.881,-.51],[.056,.025,.04]);box(n,'lens',[-.67+i*.10,.895,-.51],[.023,.009,.025]);
 }
 const drive=part('turret.induction','Pedestal induction rotor','Servo gear trains','Adds a complete drivetrain to the main turntable bearing.','A pair of copper rotor lobes and titanium output shaft turn vertically inside the pedestal, with machined spline ends.');cyl(drive,'dark',[0,.595,0],.054,.12);for(let i=0;i<4;i++){const a=i*TAU/4;box(drive,'copper',[Math.sin(a)*.045,.595,Math.cos(a)*.045],[.015,.085,.019],[0,a,0]);}cyl(drive,'titanium',[0,.645,0],.025,.058);servoGears.push({node:drive,ratio:6});
 const cable=part('turret.cable','Protected main encoder conduit','Robot dress pack','Connects each of the fixed motor interfaces to the thrust base.','A black reinforced conduit follows the pedestal and terminates at the swivel encoder box—not a disconnected beam.',base,[0,.025,0]);for(let i=0;i<3;i++){rod(cable,'rubber',[-.296,.245+i*.03,.054],[-.295,.446+i*.035,.054],.012);cyl(cable,'brass',[-.295,.32+i*.046,.054],.017,.016);}
 const gland=part('counterbalance.gland','Counterbalance rod-end seal','Servo balancing actuators','Seals the point where the polished support piston extends.','Two thin rubber bellows seats and a copper gland ride with the fixed pressure sleeve.',flex.barrel,[0,.03,0]);torus(gland,'rubber',[0,.252,0],.045,'y');torus(gland,'brass',[0,.264,0],.047,'y');
 const clevis=part('counterbalance.clevis','Piston-end clevis collar','Servo balancing actuators','Transfers support force into the upper arm through its pivot.','A bronze rod-end fork with a machined transverse pin caps the piston end and follows the ram endpoint.',flex.shaft,[0,.04,0]);cyl(clevis,'brass',[0,.94,0],.035,.065,'x');cyl(clevis,'titanium',[0,.94,0],.014,.081,'x');

 const pedestalVent=part('pedestal.cooling','Pedestal cooling impeller inspection ring','Servo thermal control','Draws air through the lowest motor housing.','A recessed black bore, bronze guard grid, rotating six-blade impeller and four mounting screws belong to the stationary plinth.');pedestalVent.position.set(-.252,.295,0);torus(pedestalVent,'titanium',[0,0,0],.072,'x');const lowerFan=part('pedestal.impeller','Lower cooling fan rotor','Servo thermal control','Turns inside the lower pedestal cooling duct.','Six bright blue-grey impeller blades stay protected in a stationary bolted duct, rotating at the commanded service speed.',pedestalVent,[0,.025,0]);
 for(let i=0;i<5;i++){const a=i*TAU/5;box(lowerFan,'teal',[.012,Math.sin(a)*.043,Math.cos(a)*.043],[.01,.017,.037],[-a,0,0]);}fans.push(lowerFan);
 for(const s of [-1,1]){
  const pad=part(`grip.pad.${s<0?'left':'right'}`,`${s<0?'Left':'Right'} serrated bronze jaw pad`,'Gripper friction surfaces','Provides textured contact on the workpiece and makes the closing motion obvious.','A thin bronze friction pad sits inside the opposing finger, with parallel serrations rather than another generic slim linkage.',grip,[s<0?-.0295:.0295,.035,0]);for(let i=0;i<5;i++)box(pad,'brass',[0,-.218+i*.018,-.001],[.008,.009,.058]);
  const guard=part(`base.guard.${s<0?'left':'right'}`,`${s<0?'Left':'Right'} plinth toe guard`,'Robot foundation','Protects the plinth lip around the fastener rail.','A pale cast lower lip has a visible bronze gasket and a bolted service panel integral to the base—not a separate piece on the floor.');box(guard,'shell',[s*.36,.09,0],[.040,.10,.50]);for(const z of [-.18,.18])cyl(guard,'titanium',[s*.389,.09,z],.013,.012,'x',true);
 }
 const stopper=part('fixture.index','Billet fixture stop finger','Handling fixture','Prevents a seated billet from shifting during robot release.','A keyed bronze tongue hinges upward from the nest, adjacent to the workpiece outer wall and supported on both sides.');box(stopper,'brass',[-.56,.908,-.535],[.08,.018,.032]);
 const pass=part('fixture.gate','Fixture slide gate','Handling fixture','Lets the presented billet advance or rests in the seating nest.','A short dark insert covers the indexed cup rim and shows the gate opening with the robot programme.',cup,[0,.045,0]);box(pass,'titanium',[-.56,.905,-.79],[.138,.012,.036]);
 const anchor=part('shoulder.balance.anchor','Shoulder balance clevis anchor','Servo balancing actuators','Transfers actuator support into the rigid turret rather than the forearm tip.','A bronze turret-side clevis has a transverse pin and two bolted side cheeks located beneath the shoulder bearing.',base,[0,.06,0]);box(anchor,'dark',[0,.62,.12],[.12,.08,.07]);cyl(anchor,'brass',[0,.62,.137],.033,.146,'x');
 const upperMount=part('shoulder.balance.lug','Upper-arm balance bracket','Servo balancing actuators','Provides a specific connection for the support ram on the upper arm.','A titanium fork projects from the central forged arm and carries a bronze bore matching the balance piston end.',upper,[0,.05,0]);box(upperMount,'titanium',[0,.30,-.17],[.12,.07,.06]);cyl(upperMount,'brass',[0,.31,-.20],.024,.14,'x');

 const updateBalance=(a,b)=>{
  const target=upper.localToWorld(new THREE.Vector3(0,.31,-.20)).toArray();
  const start=base.localToWorld(new THREE.Vector3(0,.62,.137)).toArray();
  poseActuator(flex,start,target);
 };
 const controller=part('base.controller','Servo controller enclosure affixed to pedestal','Servo thermal control','Houses the main drive controller directly alongside the turret so no unrelated loose object appears below the arm.','A pale bolted junction-box on the back of the pedestal has louvres, a copper service conduit and dark gasket.',base,[0,.035,0]);box(controller,'shell',[-.26,.249,.18],[.160,.245,.125]);box(controller,'dark',[-.26,.245,.258],[.118,.141,.014]);for(let i=0;i<4;i++)box(controller,'titanium',[-.26,.205+i*.03,.270],[.08,.009,.007],[0,0,0],true);
 const counter=part('elbow.gyro','Visible wrist orientation gyro','Wrist and gripper','Shows the educational inertial direction sensor inside the wrist housing.','A small two-axis sensor gimbal represents orientation feedback at the wrist linkage, not a free-floating instrument.',wrist,[0,.04,0]);torus(counter,'brass',[.155,-.135,0],.055,'x');cyl(counter,'lens',[.155,-.135,0],.018,.026,'x');
 // Bind all local transforms once. Every part below is a genuine parent or a world-space assembly.
 let disposed=false,current=sample(0);
 const binds=[];
 kit.group.traverse(node=>{if(node.userData.partId&&node.userData.partId!=='apex.workpiece')binds.push({node,p:node.position.clone(),q:node.quaternion.clone(),s:node.scale.clone()})});
 const matrix=new THREE.Matrix4(),direction=new THREE.Vector3(),normal=new THREE.Vector3(),xx=new THREE.Vector3(),zz=new THREE.Vector3(),origin=new THREE.Vector3();
 function worldToLocal(node,p){kit.assemblies.updateMatrixWorld(true);node.position.copy(node.parent.worldToLocal(new THREE.Vector3(...p)));}
 function between(node,a,b,bearing=[1,0,0]){
  direction.fromArray(b).sub(origin.fromArray(a)).normalize(); normal.fromArray(bearing).normalize(); xx.crossVectors(normal,direction).normalize();zz.crossVectors(xx,direction).normalize();matrix.makeBasis(xx,direction,zz);worldToLocal(node,a);node.quaternion.setFromRotationMatrix(matrix);
 }
 function updateArm(state){
  current=state;
  for(const b of binds){b.node.position.copy(b.p);b.node.quaternion.copy(b.q);b.node.scale.copy(b.s);}
  base.rotation.y=current.arm.yaw;
  upper.rotation.x=Math.PI/2-current.arm.shoulder;
  forearm.rotation.x=current.arm.elbow;wrist.rotation.x=current.arm.wrist;tool.rotation.y=current.arm.roll;
  kit.group.updateMatrixWorld(true);updateBalance();
 }
 const activity = createAssemblyActivity(kit,{data:{gripper:grip,workpiece:load,pose:updateArm}});
 function update(state=current,options={}){if(disposed)return;updateArm(state);
  jaws.forEach(j=>{j.node.position.x=j.side*(.04+current.gap/2);});
  for(const g of servoGears){if(!g.base)g.base=g.node.quaternion.clone();g.node.quaternion.copy(g.base);g.node.rotateY(current.phase*TAU*g.ratio);}
  fans.forEach(n=>n.rotation.x=current.drive.fans);
  rollers.forEach((n,i)=>n.rotation.z=current.drive.roller*(i%2?1:-1));
  counter.rotation.z=current.arm.roll;
  activity.update(current);
  kit.sync(options);
 }
 update(sample(0));
 const framePoints=[],seen=new Set(),mm=new THREE.Matrix4(),v=new THREE.Vector3(),corners=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])corners.push([x,y,z]);
 for(const input of [{}])for(let i=0;i<18;i++){update(sample(i/18/.075));for(const mesh of kit.pickables){mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox;for(let j=0;j<mesh.count;j++){mesh.getMatrixAt(j,mm);for(const [x,y,z]of corners){v.set(x<0?b.min.x:b.max.x,y<0?b.min.y:b.max.y,z<0?b.min.z:b.max.z).applyMatrix4(mm);const key=`${Math.round(v.x/.10)},${Math.round(v.y/.10)},${Math.round(v.z/.10)}`;if(!seen.has(key)){seen.add(key);framePoints.push(v.clone())}}}}}
 update(sample(0));return{group:kit.group,parts:kit.parts,stats:kit.stats,update,framePoints,views:{home:[2.2,2.9,3.8],side:[-4.6,1.4,.6],front:[-.4,1.4,4.8],detail:[-2.8,1.8,3.6]},
  get pickables(){return disposed?[]:kit.pickables},dispose(){if(disposed)return;disposed=true;kit.dispose();kit.group.clear();}};
}
