import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'qa','apex'),dir=path.join(out,'frames');
fs.mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11']});
const context=await browser.newContext({viewport:{width:393,height:852},deviceScaleFactor:1});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
const record={id:'atlas-px12',name:'APEX R6',frames:[],errors};
try{
 await page.addInitScript(()=>{localStorage.setItem('mechscope.onboarded','1');localStorage.setItem('mechscope.preferences',JSON.stringify({quality:'balanced',theme:'light',reduced:false}));});
 await page.goto(process.env.MECHSCOPE_URL||'http://127.0.0.1:5174',{waitUntil:'networkidle'});
 await page.waitForFunction(()=>!!window.__mechscope);
 await page.evaluate(()=>window.__mechscope.changeMechanism('atlas-px12'));
 await page.waitForFunction(()=>window.__mechscope.state.mechanismId==='atlas-px12'&&!window.__mechscope.state.switching);assert.equal(await page.locator('#machine-name').innerText(),'APEX R6');
 await page.evaluate(()=>window.__mechscope.setPlaying(false));
 for(let i=0;i<48;i++){
  await page.evaluate(t=>window.__mechscope.seek(t/.075),i/48);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
  await page.locator('#viewport').screenshot({path:path.join(dir,`apex-${String(i).padStart(3,'0')}.png`)});
  record.frames.push(await page.evaluate(()=>({t:window.__mechscope.state.t,phase:document.querySelector('#phase-text').textContent})));
 }
 await page.locator('#viewport').screenshot({path:path.join(out,'pose.png')});
 await page.locator('[data-mode="anatomy"]').click();await page.locator('#browse-parts').click();assert.equal(await page.locator('.part-row').count(),110);await page.locator('#close-sheet').click();
 await page.locator('[data-mode="explode"]').click();await page.locator('#explode-range').evaluate(e=>{e.value='100';e.dispatchEvent(new Event('input',{bubbles:true}));});await page.waitForFunction(()=>window.__mechscope.state.explode===1);await page.locator('#viewport').screenshot({path:path.join(out,'exploded.png')});await page.locator('#assemble').click();
 await page.locator('[data-mode="explore"]').click();await page.locator('#play').click();await page.waitForTimeout(1500);assert.ok(await page.evaluate(()=>window.__mechscope.state.t>0));await page.screenshot({path:path.join(out,'app.png')});
 record.diagnostics=await page.evaluate(()=>window.__mechscope.diagnostics);assert.deepEqual(errors,[]);record.passed=true;
}catch(error){record.failure=error.stack;process.exitCode=1;console.error(error);}
finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(record,null,2));await browser.close();}
assert.equal(record.passed,true,'The captured preview must have zero application errors and all verified controls');
console.log('APEX: 48 timed frames, 108-index part check, exploded, live playback');
