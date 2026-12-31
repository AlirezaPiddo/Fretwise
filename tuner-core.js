/* Pitch and tuning utilities shared by the browser and Node tests. */
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.FretwiseTunerCore=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const TUNINGS=Object.freeze({
  standard:{name:"Standard",notes:[40,45,50,55,59,64]},
  dropD:{name:"Drop D",notes:[38,45,50,55,59,64]},
  dStandard:{name:"D Standard",notes:[38,43,48,53,57,62]},
  openG:{name:"Open G",notes:[38,43,50,55,59,62]},
  dropC:{name:"Drop C",notes:[36,43,48,53,57,62]}
 });
 const NAMES=["C","C♯","D","E♭","E","F","F♯","G","A♭","A","B♭","B"];
 function noteName(midi){const n=Math.round(midi);return NAMES[((n%12)+12)%12]+(Math.floor(n/12)-1)}
 function frequency(midi,a4=440){return a4*Math.pow(2,(midi-69)/12)}
 function midiFromFrequency(hz,a4=440){return 69+12*Math.log2(hz/a4)}
 function centsFrom(hz,midi,a4=440){return 1200*Math.log2(hz/frequency(midi,a4))}
 function nearestString(hz,notes,a4=440){
  const midi=midiFromFrequency(hz,a4);
  return notes.reduce((best,n,i)=>Math.abs(n-midi)<Math.abs(notes[best]-midi)?i:best,0);
 }
 // YIN cumulative mean normalized difference with parabolic interpolation.
 // Downsample by two to keep analysis inexpensive on mobile devices.
 function detectPitch(input,sampleRate){
  if(!input||input.length<2048||!Number.isFinite(sampleRate)||sampleRate<8000)return null;
  const rate=sampleRate/2, length=Math.floor(input.length/2);
  const data=new Float32Array(length);let mean=0,energy=0;
  for(let i=0;i<length;i++){data[i]=(input[2*i]+input[2*i+1])*.5;mean+=data[i]}
  mean/=length;
  for(let i=0;i<length;i++){data[i]-=mean;energy+=data[i]*data[i]}
  const rms=Math.sqrt(energy/length);
  if(rms<.008)return null;
  const min=Math.max(2,Math.floor(rate/1200));
  const max=Math.min(Math.floor(rate/55),Math.floor(length/2)-1);
  if(max<=min)return null;
  const windowSize=length-max-1;
  const cmnd=new Float64Array(max+1);cmnd[0]=1;let sum=0;
  let candidate=-1;
  for(let lag=1;lag<=max;lag++){
   let diff=0;
   for(let j=0;j<windowSize;j++){const d=data[j]-data[j+lag];diff+=d*d}
   sum+=diff;cmnd[lag]=sum>0?diff*lag/sum:1;
   if(lag>min+1&&cmnd[lag-1]<.14&&cmnd[lag]>=cmnd[lag-1]&&cmnd[lag-1]<=cmnd[lag-2]){
    candidate=lag-1;break;
   }
  }
  if(candidate<0){
   let best=min;
   for(let i=min+1;i<max;i++)if(cmnd[i]<cmnd[best])best=i;
   if(cmnd[best]>.22||best>=max)return null;
   candidate=best;
  }
  const left=cmnd[candidate-1],center=cmnd[candidate],right=cmnd[candidate+1];
  const denom=left-2*center+right;
  const offset=Number.isFinite(denom)&&Math.abs(denom)>1e-12?.5*(left-right)/denom:0;
  const lag=candidate+Math.max(-1,Math.min(1,offset));
  const hz=rate/lag;
  if(!Number.isFinite(hz)||hz<55||hz>1200)return null;
  return {hz,confidence:1-center,rms};
 }
 return {TUNINGS,noteName,frequency,midiFromFrequency,centsFrom,nearestString,detectPitch};
});
