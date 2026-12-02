import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DEFAULT_INPUTS, D, cycleHz, sample, distance } from '../src/mechanisms/atlas/kin.js';
import { createModel } from '../src/mechanisms/atlas/model.js';
const phases=[0,.017,.144,.271,.398,.525,.652,.779,.886,.963];
test('APEX R6 deterministic sampler and bounded control inputs',()=>{
 const initial=structuredClone(DEFAULT_INPUTS);const a=sample(.317),before=JSON.parse(JSON.stringify(a));
 assert.deepEqual(a,sample(.317));assert.deepEqual(DEFAULT_INPUTS,initial);
 assert.deepEqual({...sample(0),t:undefined},{...sample(1/cycleHz(DEFAULT_INPUTS)),t:undefined});
 for(const phase of phases){const a=sample(phase/.035,{cadence:0,reach:-100,grip:99,inspect:NaN});assert.ok(a.controls.cadence>.03&&a.metrics.gripperGapMm>20&&a.metrics.gripperGapMm<=280);for(const v of Object.values(a.metrics))assert.ok(Number.isFinite(v));}
});
test('APEX real local joint-chain, supported geometry and motion subsystems',()=>{
 const m=createModel();const nodes=new Map();m.group.traverse(n=>{if(n.userData.partId)nodes.set(n.userData.partId,n)});
 const bounds=()=>{
  const points=[];
  const v=new THREE.Vector3(),corners=[];
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])corners.push([x,y,z]);
  m.group.updateMatrixWorld(true);
  for(const mesh of m.pickables){
   mesh.geometry.computeBoundingBox();const g=mesh.geometry.boundingBox;
   const matrix=new THREE.Matrix4(),world=new THREE.Matrix4();
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);world.multiplyMatrices(mesh.matrixWorld,matrix);
    for(const [x,y,z]of corners){v.set(x<0?g.min.x:g.max.x,y<0?g.min.y:g.max.y,z<0?g.min.z:g.max.z).applyMatrix4(world);points.push(v.clone());}
   }
  }
  return new THREE.Box3().setFromPoints(points);
 };
 const positions=new Map();for(const phase of phases){
  const pose=sample(phase/cycleHz(DEFAULT_INPUTS));m.update(pose);m.group.updateMatrixWorld(true);
  for(const [name,leg,length]of [['arm.upper','arm.elbow',D.upper],['arm.forearm','wrist.pitch',D.forearm],['wrist.pitch','wrist.roll',D.wrist]]){
   const a=nodes.get(`apex.${name}`).getWorldPosition(new THREE.Vector3()),b=nodes.get(`apex.${leg}`).getWorldPosition(new THREE.Vector3());
   assert.ok(Math.abs(a.distanceTo(b)-length)<1e-5,`Local serial joint ${name}→${leg} must stay rigid`);
  }
  positions.set(phase,nodes.get('apex.arm.upper').quaternion.clone());
  const b=bounds();assert.ok(b.min.y>-.015,'Robot and handling fixture remain above floor');
  assert.equal(m.stats.triangles<200000,true);assert.equal(m.stats.selectableParts>=80,true);
 }
 assert.ok(!positions.get(0).equals(positions.get(.398)),'shoulder transfers a visible pitch');
 for(const id of ['apex.arm.upper','apex.arm.forearm','apex.wrist.pitch','apex.gripper.manifold','apex.shoulder.drive.idler','apex.elbow.chain.0','apex.pedestal.impeller'])assert.ok(nodes.has(id));
 m.dispose();m.dispose();assert.equal(m.pickables.length,0);
});
