const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const core=require("../tuner-core.js");
const script=fs.readFileSync(path.join(__dirname,"../tuner.js"),"utf8");
function fixture(getUserMedia){
 const events={},tracks={stopped:0},contexts=[];
 const track={stop(){tracks.stopped++},onended:null};
 const stream={getTracks:()=>[track],getAudioTracks:()=>[track]};
 class Context{
  constructor(){this.state="running";this.sampleRate=48000;this.currentTime=0;contexts.push(this)}
  resume(){return Promise.resolve()}
  close(){this.state="closed";return Promise.resolve()}
  createMediaStreamSource(){return {connect(){},disconnect(){}}}
  createAnalyser(){return {fftSize:4096,disconnect(){},getFloatTimeDomainData(a){a.fill(0)}}}
 }
 const ctx=vm.createContext({
  FretwiseTunerCore:core,preferences:{volume:75,muted:false},
  localStorage:{getItem(){return null},setItem(){}},
  window:{isSecureContext:true,AudioContext:Context,addEventListener(){}},
  navigator:{mediaDevices:{getUserMedia}},
  document:{getElementById(){return null},addEventListener(n,f){events[n]=f},hidden:false},
  requestAnimationFrame(){return 1},cancelAnimationFrame(){},performance:{now:()=>100},
  setTimeout(){},console
 });
 vm.runInContext(script,ctx);
 return {ctx,stream,tracks,contexts,events,run:s=>vm.runInContext(s,ctx)};
}
test("microphone starts and stops its tracks and audio context",async()=>{
 let f;f=fixture(async()=>f.stream);
 await f.run("startTuner()");
 assert.equal(f.run("tunerState.running"),true);
 f.run("stopTuner()");
 assert.equal(f.tracks.stopped,1);assert.equal(f.contexts[0].state,"closed");
 assert.equal(f.run("tunerState.running"),false);
});
test("a cancelled permission request releases a late stream",async()=>{
 let resolve;const f=fixture(()=>new Promise(r=>resolve=r));
 const pending=f.run("startTuner()");
 f.run("stopTuner()");resolve(f.stream);await pending;
 assert.equal(f.tracks.stopped,1);assert.equal(f.run("tunerState.running"),false);
});
test("denied permission leaves the tuner usable",async()=>{
 const f=fixture(async()=>{const e=Error("denied");e.name="NotAllowedError";throw e});
 await f.run("startTuner()");
 assert.equal(f.run("tunerState.running"),false);
 assert.match(f.run("tunerState.status"),/permission was denied/);
 assert.equal(f.contexts[0].state,"closed");
});
