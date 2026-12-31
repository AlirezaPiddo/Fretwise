const test=require("node:test");
const assert=require("node:assert/strict");
const {TuneConfirmation}=require("../tuner-core.js");
test("only sustained fresh in-tune measurements celebrate once",()=>{
 const c=new TuneConfirmation();let cheers=0,r;
 for(let t=0;t<=2000;t+=50){r=c.update({target:"E2",cents:2,fresh:true},t);cheers+=Number(r.celebrate)}
 assert.equal(r.complete,true);assert.equal(r.progress,1);assert.equal(cheers,1);
});
test("held readings and brief crossings cannot confirm a string",()=>{
 const c=new TuneConfirmation();let r;
 for(let t=0;t<=2000;t+=50)r=c.update({target:"E2",cents:0,fresh:false},t);
 assert.equal(r.complete,false);assert.equal(r.progress,0);
 for(let t=2050;t<=3000;t+=50)r=c.update({target:"E2",cents:t%200===0?12:0,fresh:true},t);
 assert.equal(r.complete,false);
});
test("a new target can be confirmed and a sustained detune rearms the cue",()=>{
 const c=new TuneConfirmation();let r;
 for(let t=0;t<=1000;t+=50)r=c.update({target:"E2",cents:0,fresh:true},t);
 assert.equal(r.complete,true);
 for(let t=1050;t<=1400;t+=50)r=c.update({target:"E2",cents:20,fresh:true},t);
 assert.equal(r.complete,false);
 for(let t=1450;t<=2500;t+=50)r=c.update({target:"A2",cents:0,fresh:true},t);
 assert.equal(r.complete,true);
});
