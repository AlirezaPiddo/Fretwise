"use strict";
// Microphone audio stays in the browser and is never recorded or uploaded.
const tunerCore=FretwiseTunerCore;
const TUNER_PREF_KEY="fretwise-tuner-v1";
function readTunerPrefs(){
 let p={};try{p=JSON.parse(localStorage.getItem(TUNER_PREF_KEY)||"{}")||{}}catch(e){}
 return {tuning:Object.hasOwn(tunerCore.TUNINGS,p.tuning)?p.tuning:"standard",
  a4:Number.isFinite(p.a4)&&p.a4>=430&&p.a4<=450?Math.round(p.a4):440,
  string:Number.isInteger(p.string)&&p.string>=-1&&p.string<6?p.string:-1};
}
const tunerState={...readTunerPrefs(),running:false,requesting:false,status:"Microphone is off."};
let tunerContext=null,tunerStream=null,tunerSource=null,tunerAnalyser=null,tunerFrame=0,tunerGeneration=0;
let tunerHistory=[],tunerLastRead=0,tunerLastSignal=0,tunerSuppressUntil=0,tunerVoices=[];
function saveTunerPrefs(){
 try{localStorage.setItem(TUNER_PREF_KEY,JSON.stringify({tuning:tunerState.tuning,a4:tunerState.a4,string:tunerState.string}))}catch(e){}
}
function tunerNotes(){return tunerCore.TUNINGS[tunerState.tuning].notes}
function tunerPage(){
 const t=tunerState,notes=tunerNotes();
 return hero("05 / INSTRUMENT TUNER","Guitar tuner","Tune by microphone or compare each string with a reference tone.")+
 '<div class="panel controls tuner-controls"><div class="field"><label for="tunerTuning">Tuning</label><select id="tunerTuning">'+
 Object.entries(tunerCore.TUNINGS).map(([id,v])=>'<option value="'+id+'" '+(id===t.tuning?"selected":"")+'>'+v.name+'</option>').join("")+
 '</select></div><div class="field"><label for="tunerString">Target string</label><select id="tunerString"><option value="-1" '+(t.string===-1?"selected":"")+'>Automatic</option>'+
 notes.map((n,i)=>'<option value="'+i+'" '+(i===t.string?"selected":"")+'>String '+(6-i)+' · '+tunerCore.noteName(n)+'</option>').join("")+
 '</select></div><div class="field"><label for="tunerA4">A4 reference (Hz)</label><input id="tunerA4" type="number" min="430" max="450" step="1" value="'+t.a4+'"></div></div>'+
 '<div class="panel wide tuner-meter"><div class="over">LIVE PITCH</div><div class="tuner-readout"><strong id="tunerNote">—</strong><span id="tunerHz">No pitch detected</span></div>'+
 '<div class="tuner-scale" aria-hidden="true"><div class="tuner-ticks"></div><div class="tuner-needle" id="tunerNeedle" hidden></div></div>'+
 '<div class="tuner-labels" aria-hidden="true"><span>−50</span><span>Flat</span><span>0</span><span>Sharp</span><span>+50</span></div>'+
 '<p id="tunerReading" class="tuner-reading">Pluck one string at a time.</p>'+
 '<div class="actionline"><button class="btn primary" id="tunerMic" data-tuner-action="mic">'+(t.running||t.requesting?"■ Stop microphone":"▶ Start microphone")+'</button></div>'+
 '<p id="tunerStatus" class="tiny" role="status">'+t.status+'</p></div>'+
 '<div class="panel wide"><div class="over">TUNE BY EAR</div><h2>String reference tones</h2><p class="desc">Play a tone, then match your string to it. Microphone readings pause briefly while a reference tone plays.</p>'+
 '<div class="tuner-strings">'+notes.map((n,i)=>'<button class="btn tuner-string" data-tuner-action="tone" data-string="'+i+'"><span>String '+(6-i)+'</span><strong>'+tunerCore.noteName(n)+'</strong><small>▶ '+tunerCore.frequency(n,t.a4).toFixed(1)+' Hz</small></button>').join("")+'</div></div>'+
 '<div class="panel wide"><h2>Tips</h2><p class="desc">Allow microphone access when prompted. In a quiet room, pluck a single open string and let it ring. Tighten to raise a flat note or loosen to lower a sharp note. Automatic mode chooses the nearest string in the selected tuning.</p><p class="tiny">Microphone input requires HTTPS or localhost. Your audio stays on this device.</p></div>';
}
function tunerStatus(message){
 tunerState.status=message;const el=document.getElementById("tunerStatus");if(el)el.textContent=message;
}
function resetTunerReading(){
 tunerHistory=[];tunerLastSignal=0;
 const note=document.getElementById("tunerNote"),hz=document.getElementById("tunerHz"),reading=document.getElementById("tunerReading"),needle=document.getElementById("tunerNeedle");
 if(note)note.textContent="—";if(hz)hz.textContent="No pitch detected";
 if(reading){reading.textContent="Pluck one string at a time.";reading.classList.remove("in-tune")}
 if(needle)needle.hidden=true;
}
function paintTunerReading(hz){
 const notes=tunerNotes(),t=tunerState;
 const i=t.string<0?tunerCore.nearestString(hz,notes,t.a4):t.string;
 const target=notes[i],cents=tunerCore.centsFrom(hz,target,t.a4);
 const detected=tunerCore.noteName(tunerCore.midiFromFrequency(hz,t.a4));
 const noteEl=document.getElementById("tunerNote");if(!noteEl)return;
 noteEl.textContent=detected;
 document.getElementById("tunerHz").textContent=hz.toFixed(1)+" Hz";
 const reading=document.getElementById("tunerReading"),needle=document.getElementById("tunerNeedle");
 const inTune=Math.abs(cents)<=5;
 reading.textContent="String "+(6-i)+" · "+tunerCore.noteName(target)+" — "+(inTune?"In tune":Math.abs(Math.round(cents))+" cents "+(cents<0?"flat":"sharp"));
 reading.classList.toggle("in-tune",inTune);
 needle.hidden=false;needle.style.left=(50+Math.max(-50,Math.min(50,cents)))+"%";
}
function tunerTick(now){
 if(!tunerState.running||!tunerAnalyser)return;
 tunerFrame=requestAnimationFrame(tunerTick);
 if(now-tunerLastRead<75||now<tunerSuppressUntil)return;
 tunerLastRead=now;
 const data=new Float32Array(tunerAnalyser.fftSize);
 tunerAnalyser.getFloatTimeDomainData(data);
 const pitch=tunerCore.detectPitch(data,tunerContext.sampleRate);
 if(pitch&&pitch.confidence>=.78){
  const midi=tunerCore.midiFromFrequency(pitch.hz,tunerState.a4);
  if(midi<32||midi>90)return;
  tunerHistory.push(pitch.hz);if(tunerHistory.length>3)tunerHistory.shift();
  const sorted=[...tunerHistory].sort((a,b)=>a-b);
  tunerLastSignal=now;paintTunerReading(sorted[Math.floor(sorted.length/2)]);
 }else if(tunerLastSignal&&now-tunerLastSignal>650)resetTunerReading();
}
function updateTunerMicButton(){
 const el=document.getElementById("tunerMic");
 if(el)el.textContent=tunerState.running||tunerState.requesting?"■ Stop microphone":"▶ Start microphone";
}
function stopTuner(){
 ++tunerGeneration;
 tunerState.running=false;tunerState.requesting=false;
 if(tunerFrame)cancelAnimationFrame(tunerFrame);tunerFrame=0;
 if(tunerStream){for(const track of tunerStream.getTracks())track.stop();tunerStream=null}
 if(tunerSource){try{tunerSource.disconnect()}catch(e){}tunerSource=null}
 if(tunerAnalyser){try{tunerAnalyser.disconnect()}catch(e){}tunerAnalyser=null}
 for(const voice of tunerVoices){try{voice.stop()}catch(e){}}tunerVoices=[];
 if(tunerContext){const ctx=tunerContext;tunerContext=null;ctx.close().catch(()=>{})}
 tunerSuppressUntil=0;tunerLastRead=0;resetTunerReading();
 tunerStatus("Microphone is off.");updateTunerMicButton();
}
function getTunerContext(){
 const AudioCtx=window.AudioContext||window.webkitAudioContext;
 if(!AudioCtx)throw Error("Audio is not supported in this browser.");
 if(!tunerContext||tunerContext.state==="closed")tunerContext=new AudioCtx();
 return tunerContext;
}
async function startTuner(){
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){
  tunerStatus("Microphone tuning requires HTTPS or localhost and a browser with microphone support.");return;
 }
 const generation=++tunerGeneration;
 tunerState.requesting=true;updateTunerMicButton();tunerStatus("Waiting for microphone permission…");
 let stream=null;
 try{
  const ctx=getTunerContext();
  const resumed=ctx.resume();
  stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  await resumed;
  if(generation!==tunerGeneration){stream.getTracks().forEach(t=>t.stop());return}
  tunerStream=stream;
  tunerSource=ctx.createMediaStreamSource(stream);
  tunerAnalyser=ctx.createAnalyser();tunerAnalyser.fftSize=4096;tunerSource.connect(tunerAnalyser);
  for(const track of stream.getAudioTracks())track.onended=()=>{
   if(generation===tunerGeneration){stopTuner();tunerStatus("Microphone input ended. Start it again to reconnect.")}
  };
  tunerState.requesting=false;tunerState.running=true;
  tunerStatus("Listening. Pluck one open string.");updateTunerMicButton();
  tunerFrame=requestAnimationFrame(tunerTick);
 }catch(e){
  if(stream)stream.getTracks().forEach(t=>t.stop());
  if(generation!==tunerGeneration)return;
  stopTuner();
  tunerStatus(e.name==="NotAllowedError"?"Microphone permission was denied. Allow access in your browser and try again.":
   e.name==="NotFoundError"?"No microphone was found. Connect one and try again.":"Could not start microphone input. Check your audio device and browser permissions.");
 }
}
async function playTunerTone(i){
 if(!Number.isInteger(i)||i<0||i>=6)return;
 try{
  const ctx=getTunerContext();await ctx.resume();
  if(ctx!==tunerContext)return;
  for(const v of tunerVoices){try{v.stop()}catch(e){}}tunerVoices=[];
  const now=ctx.currentTime,base=tunerCore.frequency(tunerNotes()[i],tunerState.a4);
  const gain=ctx.createGain(),level=preferences.muted?0:preferences.volume/100*.22;
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(level,now+.025);
  gain.gain.setValueAtTime(level,now+1.2);gain.gain.linearRampToValueAtTime(0,now+1.55);gain.connect(ctx.destination);
  [1,2,3].forEach((harmonic,index)=>{
   const osc=ctx.createOscillator(),part=ctx.createGain();
   osc.type="sine";osc.frequency.value=base*harmonic;part.gain.value=[1,.23,.09][index];
   osc.connect(part);part.connect(gain);osc.start(now);osc.stop(now+1.56);
   osc.onended=()=>{try{osc.disconnect();part.disconnect()}catch(e){}if(index===0){try{gain.disconnect()}catch(e){}}};
   tunerVoices.push(osc);
  });
  tunerSuppressUntil=performance.now()+1950;resetTunerReading();
  tunerStatus(tunerState.running?"Reference tone playing. Listening resumes shortly.":"Reference tone playing.");
  const generation=tunerGeneration;
  setTimeout(()=>{if(generation===tunerGeneration&&performance.now()>=tunerSuppressUntil-10)
   tunerStatus(tunerState.running?"Listening. Pluck one open string.":"Microphone is off.")},2000);
 }catch(e){tunerStatus("Could not play the reference tone in this browser.")}
}
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-tuner-action]");if(!b)return;
 if(b.dataset.tunerAction==="mic"){
  if(tunerState.running||tunerState.requesting)stopTuner();else startTuner();
 }else if(b.dataset.tunerAction==="tone")playTunerTone(Number(b.dataset.string));
});
document.addEventListener("change",e=>{
 const id=e.target.id;
 if(!["tunerTuning","tunerString","tunerA4"].includes(id))return;
 if(id==="tunerTuning"&&Object.hasOwn(tunerCore.TUNINGS,e.target.value)){
  tunerState.tuning=e.target.value;tunerState.string=-1;
 }else if(id==="tunerString"){
  const n=Number(e.target.value);if(Number.isInteger(n)&&n>=-1&&n<6)tunerState.string=n;
 }else if(id==="tunerA4"){
  const n=Number(e.target.value);tunerState.a4=Number.isFinite(n)?Math.max(430,Math.min(450,Math.round(n))):440;
 }
 saveTunerPrefs();resetTunerReading();
 const content=document.getElementById("content");if(content)content.innerHTML=tunerPage();
});
document.addEventListener("visibilitychange",()=>{
 if(document.hidden&&(tunerState.running||tunerState.requesting)){
  stopTuner();tunerStatus("Microphone stopped while the page was in the background.");
 }
});
window.addEventListener("pagehide",stopTuner);
