/* Shared pitch detection and tuning utilities. Frequencies are measured independently of the target. */
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.FretwiseTunerCore=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const TUNINGS=Object.freeze({
  standard:{name:"Standard",notes:[40,45,50,55,59,64]},
  dropD:{name:"Drop D",notes:[38,45,50,55,59,64]},
  dropDSharp:{name:"Drop D#",notes:[39,46,51,56,60,65]},
  dStandard:{name:"D Standard",notes:[38,43,48,53,57,62]},
  openG:{name:"Open G",notes:[38,43,50,55,59,62]},
  dropCSharp:{name:"Drop C#",notes:[37,44,49,54,58,63]},
  dropC:{name:"Drop C",notes:[36,43,48,53,57,62]}
 });
 const NAMES=["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"];
 function noteName(midi){const n=Math.round(midi);return NAMES[((n%12)+12)%12]+(Math.floor(n/12)-1)}
 function frequency(midi,a4=440){return a4*Math.pow(2,(midi-69)/12)}
 function midiFromFrequency(hz,a4=440){return 69+12*Math.log2(hz/a4)}
 function centsFrom(hz,midi,a4=440){return 1200*Math.log2(hz/frequency(midi,a4))}
 function nearestString(hz,notes,a4=440){
  const midi=midiFromFrequency(hz,a4);
  return notes.reduce((best,n,i)=>Math.abs(n-midi)<Math.abs(notes[best]-midi)?i:best,0);
 }
 function autoString(hz,notes,previous=-1,a4=440){
  const nearest=nearestString(hz,notes,a4);
  if(previous<0||previous>=notes.length||nearest===previous)return nearest;
  const oldDistance=Math.abs(centsFrom(hz,notes[previous],a4));
  const newDistance=Math.abs(centsFrom(hz,notes[nearest],a4));
  return newDistance+25<oldDistance?nearest:previous;
 }
 // YIN difference function. The target never enters the detector.
 function detectPitch(input,sampleRate){
  if(!input||input.length<2048||!Number.isFinite(sampleRate)||sampleRate<8000)return null;
  const rate=sampleRate/2,length=Math.floor(input.length/2);
  const data=new Float32Array(length);let mean=0,energy=0;
  for(let i=0;i<length;i++){data[i]=(input[2*i]+input[2*i+1])*.5;mean+=data[i]}
  mean/=length;
  for(let i=0;i<length;i++){data[i]-=mean;energy+=data[i]*data[i]}
  const rms=Math.sqrt(energy/length);
  if(rms<.00065)return null;
  const min=Math.max(2,Math.floor(rate/1200));
  const max=Math.min(Math.floor(rate/42),Math.floor(length/2)-1);
  if(max<=min+2)return null;
  const size=length-max-1,cmnd=new Float64Array(max+1);cmnd[0]=1;
  let sum=0,candidate=-1,computed=0;
  for(let lag=1;lag<=max;lag++){
   let diff=0;
   for(let j=0;j<size;j++){const d=data[j]-data[j+lag];diff+=d*d}
   sum+=diff;cmnd[lag]=sum>0?diff*lag/sum:1;computed=lag;
   if(candidate<0&&lag>min+1&&cmnd[lag-1]<.16&&cmnd[lag]>=cmnd[lag-1]&&cmnd[lag-1]<=cmnd[lag-2]){
    candidate=lag-1;
   }
   // Compute enough of the second period to distinguish a strong harmonic
   // from the fundamental, then stop the expensive correlation scan.
   if(candidate>0&&lag>=Math.min(max,Math.ceil(candidate*2.04)+2))break;
  }
  if(candidate<0){
   let best=min;
   for(let i=min+1;i<computed;i++)if(cmnd[i]<cmnd[best])best=i;
   if(best>=computed||cmnd[best]>.25)return null;
   candidate=best;
  }else if(candidate*2+3<=computed){
   const center=candidate*2,span=Math.max(2,Math.round(center*.02));
   let double=center;
   for(let i=Math.max(min,center-span);i<=Math.min(computed-1,center+span);i++){
    if(cmnd[i]<cmnd[double])double=i;
   }
   // A materially deeper second-period trough indicates a weak fundamental.
   if(cmnd[double]+.018<cmnd[candidate]&&cmnd[double]<cmnd[candidate]*.7)candidate=double;
  }
  if(candidate<=min||candidate>=computed)return null;
  const left=cmnd[candidate-1],middle=cmnd[candidate],right=cmnd[candidate+1];
  const denom=left-2*middle+right;
  const offset=Math.abs(denom)>1e-12?.5*(left-right)/denom:0;
  const lag=candidate+Math.max(-1,Math.min(1,offset)),hz=rate/lag;
  if(!Number.isFinite(hz)||hz<42||hz>1200)return null;
  return {hz,confidence:1-middle,rms};
 }
 // Smooth in log-frequency space. Hold the last reading through decay and
 // silence, while requiring a second frame before accepting a large jump.
 class PitchTracker{
  constructor(){this.reset()}
  reset(){this.hz=null;this.lastSeen=-Infinity;this.history=[];this.pending=null}
  update(pitch,now){
   if(!pitch||!Number.isFinite(pitch.hz)||pitch.hz<=0||pitch.confidence<(this.hz&&now-this.lastSeen<500?.72:.78))return this.read(now);
   const value=Math.log2(pitch.hz);
   const old=this.hz===null?null:Math.log2(this.hz);
   if(old!==null&&Math.abs(value-old)*1200>75){
    if(this.pending&&Math.abs(value-this.pending.value)*1200<45)this.pending.count++;
    else this.pending={value,count:1};
    if(this.pending.count<2)return this.read(now);
    this.history=[];this.hz=null;
   }
   this.pending=null;
   if(now-this.lastSeen>650)this.history=[];
   this.history.push(value);if(this.history.length>3)this.history.shift();
   const sorted=[...this.history].sort((a,b)=>a-b);
   const median=sorted[Math.floor(sorted.length/2)];
   const previous=this.hz===null?median:Math.log2(this.hz);
   this.hz=Math.pow(2,previous+(median-previous)*.55);
   this.lastSeen=now;
   return this.read(now);
  }
  read(now){return this.hz===null?null:{hz:this.hz,held:now-this.lastSeen>400,age:now-this.lastSeen}}
 }
 // Only fresh, measured pitches advance the confirmation. Held readings never do.
 class TuneConfirmation{
  constructor(){this.reset()}
  reset(){this.target=null;this.progress=0;this.lastTime=null;this.lastFresh=null;this.complete=false;this.outSince=null}
  update({target,cents,fresh},now){
   if(target!==this.target){this.reset();this.target=target}
   const dt=this.lastTime===null?0:Math.max(0,Math.min(100,now-this.lastTime));
   this.lastTime=now;
   const valid=fresh&&Number.isFinite(cents);
   if(valid)this.lastFresh=now;
   let celebrate=false;
   if(valid&&Math.abs(cents)<=5){
    this.outSince=null;
    if(!this.complete){
     this.progress=Math.min(1,this.progress+dt/850);
     if(this.progress>=1){this.complete=true;celebrate=true}
    }
   }else if(valid&&Math.abs(cents)>5){
    if(this.outSince===null)this.outSince=now;
    if(!this.complete||Math.abs(cents)>10)this.progress=0;
    if(this.complete&&Math.abs(cents)>10&&now-this.outSince>=250){this.complete=false;this.progress=0}
   }else if(this.lastFresh===null||now-this.lastFresh>180){
    if(!this.complete)this.progress=0;
    this.outSince=null;
   }
   return {progress:this.complete?1:this.progress,complete:this.complete,celebrate};
  }
 }
 function stepNeedle(current,target,elapsedMs){
  const dt=Math.max(1,Math.min(80,elapsedMs||16));
  const next=current+(target-current)*(1-Math.exp(-dt/90));
  return Math.abs(next-target)<.03?target:next;
 }
 return {TUNINGS,noteName,frequency,midiFromFrequency,centsFrom,nearestString,autoString,detectPitch,PitchTracker,TuneConfirmation,stepNeedle};
});
