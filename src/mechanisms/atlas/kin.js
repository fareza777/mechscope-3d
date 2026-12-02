// APEX R6: deterministic industrial pick–inspect–place choreography.
export const TAU=Math.PI*2;
export const D=Object.freeze({shoulderY:.86,upper:.86,forearm:.72,wrist:.20,tool:.22});
export const DEFAULT_INPUTS=Object.freeze({cadence:.075,reach:.5,grip:.5,inspect:.7});
const clamp=(v,lo,hi,fallback)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):fallback;
export const inputsOf=(input={})=>({cadence:clamp(input?.cadence,.035,.14,DEFAULT_INPUTS.cadence),reach:clamp(input?.reach,0,1,DEFAULT_INPUTS.reach),grip:clamp(input?.grip,0,1,DEFAULT_INPUTS.grip),inspect:clamp(input?.inspect,0,1,DEFAULT_INPUTS.inspect)});
export const cycleHz=input=>inputsOf(input).cadence;
export const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export const mul=(a,k)=>a.map(v=>v*k);
export const add=(a,b)=>a.map((v,i)=>v+b[i]);
const wrap=x=>((x%1)+1)%1, smooth=x=>{const t=clamp(x,0,1,0);return t*t*t*(t*(6*t-15)+10)},mix=(a,b,t)=>a+(b-a)*t,rad=d=>d*Math.PI/180;
const HOME={yaw:-20,shoulder:28,elbow:27,wrist:30,roll:0,gap:.12};
const PICK={yaw:-58,shoulder:47,elbow:55,wrist:82,roll:0,gap:.12};
const GRIP={...PICK,gap:.061};
const LIFT={yaw:-42,shoulder:18,elbow:16,wrist:38,roll:28,gap:.061};
const INSPECT={yaw:8,shoulder:18,elbow:22,wrist:54,roll:85,gap:.061};
const PLACE={yaw:34,shoulder:43,elbow:48,wrist:85,roll:0,gap:.061};
const RELEASE={...PLACE,gap:.12};
const KEYS=Object.freeze([[0,HOME],[.08,PICK],[.15,GRIP],[.24,LIFT],[.38,INSPECT],[.48,INSPECT],[.57,LIFT],[.66,PLACE],[.73,RELEASE],[.83,HOME],[1,HOME]]);
export function poseAt(phase=0,input=DEFAULT_INPUTS){
 const controls=inputsOf(input),p=wrap(Number.isFinite(phase)?phase:0);
 let index=1;while(index<KEYS.length-1&&p>KEYS[index][0])index++;
 const [p0,a]=KEYS[index-1],[p1,b]=KEYS[index],u=smooth((p-p0)/(p1-p0));
 const shoulder=mix(a.shoulder,b.shoulder,u)+(controls.reach-.5)*8;
 const elbow=mix(a.elbow,b.elbow,u)+(controls.reach-.5)*12;
 const yaw=mix(a.yaw,b.yaw,u),w=mix(a.wrist,b.wrist,u),roll=mix(a.roll,b.roll,u)*controls.inspect;
 const gap=mix(a.gap,b.gap,u)+(controls.grip-.5)*.035;
 // Keyframe coordinates and derived world-space points never share the same parent in render.
 const direction=theta=>[0,Math.sin(theta),Math.cos(theta)],advance=(P,dir,L)=>add(P,mul(dir,L));
 const o=[0,D.shoulderY,0],knee=advance(o,direction(rad(shoulder)),D.upper),distal=advance(knee,direction(rad(shoulder-elbow)),D.forearm),flangeP=advance(distal,direction(rad(shoulder-elbow-w)),D.wrist);
 const world=P=>[P[2]*Math.sin(rad(yaw)),P[1],-P[2]*Math.cos(rad(yaw))];
 const toolDirection=world(direction(rad(shoulder-elbow-w)));
 const flange=world(flangeP),gripCenter=advance(flange,toolDirection,.18),tip=advance(flange,toolDirection,D.tool);
 const phaseAct=p<.13?'FEED FROM TRAY':p<.24?'GRIP & LIFT':p<.48?'ROTATE FOR ASSEMBLY':p<.64?'TRANSFER TO PRESS':p<.73?'INSERT MODULE':p<.93?'PRESS & LATCH':'READY FOR NEXT';
 return{phase:p,controls,act:phaseAct,yaw,shoulder,elbow,wrist:w,roll,gap,
 joints:{shoulder:o,elbow:knee,wrist:distal,flange:flangeP},
 arm:{yaw:rad(yaw),shoulder:rad(shoulder),elbow:rad(elbow),forearm:rad(shoulder-elbow),wrist:rad(shoulder-elbow-w),roll:rad(roll)},
 attach:world(distal),flange,gripCenter,tip,workpiece:gripCenter,
 drive:{pump:TAU*2*p,gears:TAU*4*p,fans:TAU*12*p,beacon:TAU*2*p,roller:TAU*4*p,belt:p},
 metrics:{axes:6,reachMm:(D.upper+D.forearm)*1000,gripperGapMm:gap*2000,wristRollDeg:roll,partHeightMm:gripCenter[1]*1000,cycleSeconds:1/controls.cadence},
 };
}
export function sample(t=0,input=DEFAULT_INPUTS){const time=Number.isFinite(t)?t:0;return{t:time,...poseAt(wrap(time*cycleHz(input)),input)}}
