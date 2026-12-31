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
test("all seven tunings have correct low-to-high MIDI pitches",()=>{
 assert.deepEqual(t.TUNINGS.standard.notes,[40,45,50,55,59,64]);
 assert.deepEqual(t.TUNINGS.dropD.notes,[38,45,50,55,59,64]);
 assert.deepEqual(t.TUNINGS.dStandard.notes,[38,43,48,53,57,62]);
 assert.deepEqual(t.TUNINGS.openG.notes,[38,43,50,55,59,62]);
 assert.deepEqual(t.TUNINGS.dropC.notes,[36,43,48,53,57,62]);
 assert.deepEqual(t.TUNINGS.dropCSharp.notes,[37,44,49,54,58,63]);
 assert.deepEqual(t.TUNINGS.dropDSharp.notes,[39,46,51,56,60,65]);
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
 assert.equal(t.detectPitch(signal(110,48000,{amplitude:.0001}),48000),null);
 assert.equal(t.detectPitch(new Float32Array(10),48000),null);
});
test("quiet decaying notes remain measurable independently of the target",()=>{
 for(const rate of [44100,48000])for(const midi of [36,37,39,40,45,59,64,65]){
  for(const cents of [-42,0,37]){
   const hz=t.frequency(midi)*Math.pow(2,cents/1200),a=signal(hz,rate,{amplitude:.002});
   for(let i=0;i<a.length;i++)a[i]*=Math.exp(-i/(rate*.5));
   const p=t.detectPitch(a,rate);
   assert.ok(p,`missing quiet ${midi} at ${rate}`);
   assert.ok(Math.abs(1200*Math.log2(p.hz/hz))<5,`inaccurate quiet ${midi}`);
  }
 }
});
test("strong second harmonics do not force an octave up",()=>{
 for(const rate of [44100,48000])for(const midi of [37,39,40,45,50,55]){
  const hz=t.frequency(midi),a=new Float32Array(4096);
  for(let i=0;i<a.length;i++){
   const x=2*Math.PI*hz*i/rate;
   a[i]=.25*(.12*Math.sin(x)+.9*Math.sin(2*x)+.06*Math.sin(3*x));
  }
  const p=t.detectPitch(a,rate);
  assert.ok(p,`missing ${midi}`);
  assert.ok(Math.abs(1200*Math.log2(p.hz/hz))<5,`octave error for ${midi}: ${p.hz}`);
 }
});
test("tracking holds decay and rejects isolated octave jumps",()=>{
 const tracker=new t.PitchTracker(),e=t.frequency(40),a=t.frequency(45);
 const pitch=hz=>({hz,confidence:.98});
 assert.equal(tracker.update(pitch(e),100).held,false);
 assert.equal(tracker.update(null,650).held,true);
 assert.ok(Math.abs(tracker.read(5000).hz-e)<.01);
 assert.ok(Math.abs(tracker.update(pitch(e*2),5100).hz-e)<.01);
 assert.ok(Math.abs(tracker.update(pitch(e),5200).hz-e)<.01);
 tracker.update(pitch(a),5300);
 assert.ok(Math.abs(tracker.update(pitch(a),5400).hz-a)<.01);
 tracker.reset();assert.equal(tracker.read(5500),null);
});
test("target hysteresis and needle movement center on the selected note",()=>{
 const notes=t.TUNINGS.standard.notes;
 assert.equal(t.autoString(t.frequency(42.4),notes,0),0);
 assert.equal(t.autoString(t.frequency(44.8),notes,0),1);
 assert.equal(t.centsFrom(t.frequency(40),40),0);
 assert.ok(t.centsFrom(t.frequency(40)*Math.pow(2,-20/1200),40)<0);
 const n=t.stepNeedle(50,90,16);
 assert.ok(n>50&&n<90);
 assert.ok(t.stepNeedle(n,50,16)<n);
 let pos=90;for(let i=0;i<100;i++)pos=t.stepNeedle(pos,50,16);
 assert.equal(pos,50);
});
