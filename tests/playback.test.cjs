const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");

function studio({failFetch=false}={}){
 const frequencies=[],requests=[],timers=new Map(),elements={};let timerId=0;
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){this.value=v}});
 const node=()=>({connect(){},disconnect(){}});
 class AudioContext{
  constructor(){this.currentTime=0;this.state="running";this.destination=node()}
  createGain(){return {...node(),context:this,gain:param()}}
  createBiquadFilter(){return {...node(),frequency:param(),Q:param()}}
  createWaveShaper(){return node()}
  createDynamicsCompressor(){return {...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}}
  async decodeAudioData(){return {duration:3}}
  createBufferSource(){return {...node(),playbackRate:param(),start(){},stop(){}}}
  createOscillator(){
   const frequency=param();
   return {...node(),frequency,start(){frequencies.push(frequency.value)},stop(){}};
  }
 }
 const document={
  body:{dataset:{},classList:{toggle(){}}},
  addEventListener(){},getElementById(id){return elements[id]??={innerHTML:"",textContent:""}},
  querySelectorAll(){return []}
 };
 const storage={};
 const ctx=vm.createContext({
  document,window:{AudioContext,matchMedia:()=>({matches:false,addEventListener(){}})},
  fetch:async url=>{requests.push(url);if(failFetch)throw Error("Unavailable");return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}},
  localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>{storage[k]=v}},
  setTimeout:fn=>{const id=++timerId;timers.set(id,()=>{timers.delete(id);fn()});return id},
  clearTimeout:id=>timers.delete(id),setInterval(){},clearInterval(){},console:failFetch?{warn(){}}:console
 });
 for(const file of ["settings.js","instruments.js","app.js","world.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),ctx,{filename:file});
 vm.runInContext('preferences.instrument="synth"',ctx);
 return {run:s=>vm.runInContext(s,ctx),frequencies,requests,timers,document,storage};
}
const midi=f=>69+12*Math.log2(f/440);
test("scale climbs to the octave and returns to its root",async()=>{
 const s=studio();s.run("preferences.repeatScale=false;playWorld(WORLD[0],4)");
 await s.run("worldPhrase.ready");
 const pitches=s.frequencies.map(midi);
 assert.equal(Math.round(pitches[0]),64);
 assert.equal(Math.round(Math.max(...pitches)),76);
 assert.equal(Math.round(pitches.at(-1)),64);
 const finish=[...s.timers.values()][0];finish();
 assert.equal(s.run("worldPlaying"),false);
});
test("repeat restarts the phrase and stop cancels the loop",async()=>{
 const s=studio();s.run("playWorld(WORLD[0],4)");
 await s.run("worldPhrase.ready");
 const count=s.frequencies.length,callback=[...s.timers.values()][0];callback();
 await s.run("worldPhrase.ready");
 assert.equal(s.frequencies.length,count*2);
 s.run("stopWorldAudio()");
 assert.equal(s.timers.size,0);assert.equal(s.run("worldPlaying"),false);
});
test("study changes do not replace the app theme",()=>{
 const s=studio();s.run('preferences.theme="midnight";applyAppTheme();state.page="World scales";render();selectWorld("rast");');
 assert.equal(s.document.body.dataset.appTheme,"midnight");
 s.run('state.page="Scales";render()');
 assert.equal(s.document.body.dataset.appTheme,"midnight");
});
test("master volume and mute affect the shared audio output",()=>{
 const s=studio();
 assert.equal(s.run("audioCtx=new window.AudioContext();audioOutput(audioCtx).gain.value"),0.75);
 assert.equal(s.run("preferences.muted=true;updateAudioVolume();audioMaster.gain.value"),0);
 assert.equal(s.run("preferences.muted=false;preferences.volume=35;updateAudioVolume();audioMaster.gain.value"),0.35);
});
test("recorded modes load the correct banks and preserve transposed notes",async()=>{
 const s=studio();
 const acoustic=await s.run('preferences.instrument="acoustic";createInstrumentPhrase([40,46,64]).ready');
 assert.equal(acoustic.mode,"acoustic");
 assert.deepEqual(s.requests,["assets/guitar/acoustic/40.flac","assets/guitar/acoustic/45.flac","assets/guitar/acoustic/64.flac"]);
 const electric=await s.run('preferences.instrument="electric";createInstrumentPhrase([40,61,67]).ready');
 assert.equal(electric.mode,"electric");
 assert.ok(s.requests.includes("assets/guitar/electric/61.flac"));
 assert.ok(s.run("ampBus!==null"));
});
test("stopping a pending sample phrase prevents playback",async()=>{
 const s=studio();
 const result=await s.run('preferences.instrument="acoustic";let pending=createInstrumentPhrase([40]);pending.stop();pending.ready');
 assert.equal(result,null);
});
test("all bundled sample files are FLAC recordings",()=>{
 const s=studio();
 for(const mode of ["acoustic","electric"]){
  const pitches=s.run("GUITAR_BANKS."+mode);
  for(const pitch of pitches){
   const data=fs.readFileSync(path.join(__dirname,"..","assets","guitar",mode,pitch+".flac"));
   assert.equal(data.subarray(0,4).toString(),"fLaC");
  }
 }
});
test("unavailable samples fall back to synth with a visible notice",async()=>{
 const s=studio({failFetch:true});
 const result=await s.run('preferences.instrument="acoustic";createInstrumentPhrase([40]).ready');
 assert.equal(result.mode,"synth");
 const notice=s.document.getElementById("soundNotice");
 assert.equal(notice.hidden,false);assert.match(notice.textContent,/synth instead/);
});
