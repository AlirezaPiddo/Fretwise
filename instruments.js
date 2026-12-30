"use strict";
// Recorded, CC0 FreePats notes. MIDI numbers match the original SFZ pitch centers.
const GUITAR_BANKS={
 acoustic:[40,43,45,47,48,50,52,55,57,59,60,62,64,67,69,72,76,79,84],
 electric:[40,41,45,48,50,52,55,59,61,64,67,71,72,74,77,80,85]
};
const SOUND_NAMES={synth:"Simple synth",acoustic:"Classical acoustic",electric:"Electric · high gain"};
const sampleCache=new Map(),activePhrases=new Set();
let ampBus=null;
function nearestSample(mode,midi){
 return GUITAR_BANKS[mode].reduce((best,n)=>Math.abs(n-midi)<Math.abs(best-midi)?n:best);
}
function loadGuitarSample(ctx,mode,midi){
 const key=mode+"/"+midi;
 if(!sampleCache.has(key)){
  const previewHost=typeof location!=="undefined"&&location.hostname==="htmlpreview.github.io";
  const base=previewHost?"https://cdn.jsdelivr.net/gh/AlirezaPiddo/Fretwise@main/":"";
  const promise=fetch(base+"assets/guitar/"+key+".flac").then(r=>{
   if(!r.ok)throw Error("Sample unavailable: "+key);return r.arrayBuffer();
  }).then(bytes=>ctx.decodeAudioData(bytes));
  sampleCache.set(key,promise);
  promise.catch(()=>sampleCache.delete(key));
 }
 return sampleCache.get(key);
}
function electricAmp(ctx){
 if(ampBus&&ampBus.context===ctx)return ampBus.input;
 const input=ctx.createGain(),drive=ctx.createWaveShaper(),cab=ctx.createBiquadFilter(),comp=ctx.createDynamicsCompressor();
 input.gain.value=1.8;
 const curve=new Float32Array(4096);
 for(let i=0;i<curve.length;i++)curve[i]=Math.tanh(2.2*(2*i/(curve.length-1)-1))/Math.tanh(2.2);
 drive.curve=curve;drive.oversample="2x";
 cab.type="lowpass";cab.frequency.value=4800;cab.Q.value=.7;
 comp.threshold.value=-20;comp.knee.value=12;comp.ratio.value=4;comp.attack.value=.005;comp.release.value=.12;
 input.connect(drive);drive.connect(cab);cab.connect(comp);comp.connect(audioOutput(ctx));
 ampBus={context:ctx,input};return input;
}
function soundNotice(message=""){
 const el=document.getElementById("soundNotice");
 if(el){el.textContent=message;el.hidden=!message}
}
function stopAllInstrumentAudio(){
 for(const phrase of [...activePhrases])phrase.stop();
}
// Returns immediately so playback can be cancelled while samples are loading.
function createInstrumentPhrase(midis,options={}){
 const mode=options.mode||preferences.instrument;
 const spacing=options.spacing??.045,duration=options.duration??1.35;
 const phrase={cancelled:false,voices:[],ready:null,stop(){
  this.cancelled=true;
  for(const v of this.voices){try{v.stop()}catch(e){}}
  this.voices=[];activePhrases.delete(this);
 }};
 activePhrases.add(phrase);
 phrase.ready=(async()=>{
  try{
   audioCtx??=new (window.AudioContext||window.webkitAudioContext)();
   const ctx=audioCtx;
   if(ctx.state==="suspended")await ctx.resume();
   let actual=mode,buffers=[];
   if(mode!=="synth"){
    try{
     const keys=midis.map(n=>nearestSample(mode,n));
     buffers=await Promise.all(keys.map(n=>loadGuitarSample(ctx,mode,n)));
     buffers= buffers.map((buffer,i)=>({buffer,key:keys[i]}));
    }catch(e){
     actual="synth";
     soundNotice("Guitar samples could not load. Playing the synth instead. Open the app through a local web server or GitHub Pages.");
     console.warn("Guitar sample loading failed",e);
    }
   }
   if(phrase.cancelled)return null;
   if(actual===mode)soundNotice();
   const start=ctx.currentTime+.035;
   let remaining=midis.length;
   const level=actual==="synth"?.075:actual==="electric"?(spacing>.15?.30:.16):(spacing>.15?.42:.23);
   midis.forEach((m,i)=>{
    const t=start+i*spacing,env=ctx.createGain();
    let voice,tail=duration;
    if(actual==="synth"){
     voice=ctx.createOscillator();voice.type="triangle";voice.frequency.value=440*Math.pow(2,(m-69)/12);
     const filter=ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=1800;
     voice.connect(filter);filter.connect(env);
    }else{
     const sample=buffers[i];voice=ctx.createBufferSource();voice.buffer=sample.buffer;
     voice.playbackRate.value=Math.pow(2,(m-sample.key)/12);
     tail=Math.min(duration,sample.buffer.duration/voice.playbackRate.value);
     voice.connect(env);
    }
    const attack=Math.min(.008,tail*.2),release=Math.min(.085,tail*.35);
    env.gain.setValueAtTime(.0001,t);
    env.gain.exponentialRampToValueAtTime(level,t+attack);
    env.gain.setValueAtTime(level,t+Math.max(attack,tail-release));
    env.gain.exponentialRampToValueAtTime(.0001,t+tail);
    env.connect(actual==="electric"?electricAmp(ctx):audioOutput(ctx));
    voice.onended=()=>{try{env.disconnect()}catch(e){}if(--remaining===0)activePhrases.delete(phrase)};
    phrase.voices.push(voice);voice.start(t);voice.stop(t+tail+.01);
   });
   if(!midis.length)activePhrases.delete(phrase);
   return {duration:(Math.max(0,midis.length-1)*spacing+duration),mode:actual};
  }catch(e){
   activePhrases.delete(phrase);
   soundNotice("Audio could not start in this browser.");
   console.warn("Audio unavailable",e);return null;
  }
 })();
 return phrase;
}
function syncSoundControls(){
 document.querySelectorAll('[data-pref="instrument"]').forEach(el=>{el.value=preferences.instrument});
}
let auditionTimer=null;
document.addEventListener("click",e=>{
 const button=e.target.closest('[data-action="soundTest"]');if(!button)return;
 if(auditionTimer!==null)clearTimeout(auditionTimer);
 stopAllInstrumentAudio();
 if(typeof stopWorldAudio==="function")stopWorldAudio();
 button.textContent="Loading…";
 const phrase=createInstrumentPhrase([40,47,52],{spacing:.05,duration:1.5});
 phrase.ready.then(result=>{
  button.textContent=result?"Playing…":"▶ Test";
  if(result)auditionTimer=setTimeout(()=>{button.textContent="▶ Test";auditionTimer=null},(result.duration+.1)*1000);
 });
});
syncSoundControls();
