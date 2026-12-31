const test=require("node:test");
const assert=require("node:assert/strict");
const t=require("../tuner-core.js");
function signal(hz,rate,{harmonics=true,amplitude=.4}={}){
 const a=new Float32Array(4096);
 for(let i=0;i<a.length;i++){
  const phase=2*Math.PI*hz*i/rate;
  a[i]=amplitude*(Math.sin(phase)+(harmonics?.38*Math.sin(2*phase)+.14*Math.sin(3*phase):0));
 }
 return a;
}
test("all five tunings have correct low-to-high MIDI pitches",()=>{
 assert.deepEqual(t.TUNINGS.standard.notes,[40,45,50,55,59,64]);
 assert.deepEqual(t.TUNINGS.dropD.notes,[38,45,50,55,59,64]);
 assert.deepEqual(t.TUNINGS.dStandard.notes,[38,43,48,53,57,62]);
 assert.deepEqual(t.TUNINGS.openG.notes,[38,43,50,55,59,62]);
 assert.deepEqual(t.TUNINGS.dropC.notes,[36,43,48,53,57,62]);
 assert.equal(t.noteName(36),"C2");assert.equal(t.noteName(64),"E4");
});
test("frequency, cents and nearest string respect A4 calibration",()=>{
 const hz=t.frequency(40,442);
 assert.ok(Math.abs(t.centsFrom(hz,40,442))<1e-8);
 assert.ok(Math.abs(t.centsFrom(hz*Math.pow(2,17/1200),40,442)-17)<1e-8);
 assert.equal(t.nearestString(hz,t.TUNINGS.standard.notes,442),0);
 assert.equal(t.nearestString(t.frequency(59),t.TUNINGS.standard.notes),4);
});
test("detects guitar notes and detuning at common sample rates",()=>{
 for(const rate of [44100,48000])for(const midi of [36,38,40,43,45,48,50,55,59,62,64])for(const cents of [-18,0,23]){
  const hz=t.frequency(midi)*Math.pow(2,cents/1200);
  const p=t.detectPitch(signal(hz,rate),rate);
  assert.ok(p,`no pitch for ${midi} at ${rate}`);
  assert.ok(Math.abs(1200*Math.log2(p.hz/hz))<3,`inaccurate ${midi}: ${p.hz} vs ${hz}`);
 }
});
test("silence and low-level input do not produce notes",()=>{
 assert.equal(t.detectPitch(new Float32Array(4096),48000),null);
 assert.equal(t.detectPitch(signal(110,48000,{amplitude:.001}),48000),null);
 assert.equal(t.detectPitch(new Float32Array(10),48000),null);
});
