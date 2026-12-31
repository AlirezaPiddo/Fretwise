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
const tunerTracker=new tunerCore.PitchTracker();
const tunerConfirmation=new tunerCore.TuneConfirmation();
let tunerContext=null,tunerStream=null,tunerSource=null,tunerAnalyser=null,tunerFrame=0,tunerGeneration=0;
let tunerLastRead=0,tunerSuppressUntil=0,tunerVoices=[],tunerData=null;
let tunerReference=null,tunerReferenceGeneration=0;
let tunerAutoTarget=-1,tunerNeedlePosition=50,tunerNeedleGoal=50,tunerNeedleTime=0;
function saveTunerPrefs(){
 try{localStorage.setItem(TUNER_PREF_KEY,JSON.stringify({tuning:tunerState.tuning,a4:tunerState.a4,string:tunerState.string}))}catch(e){}
}
function tunerNotes(){return tunerCore.TUNINGS[tunerState.tuning].notes}
function targetText(i){
 return i<0?"Auto target":tunerCore.noteName(tunerNotes()[i])+" · string "+(6-i);
}
function tunerPage(){
 const t=tunerState,notes=tunerNotes();
 return hero("05 / INSTRUMENT TUNER","Guitar tuner","Choose a target string and tune toward the center, or let the tuner select a string automatically.")+
 '<div class="panel controls tuner-controls"><div class="field"><label for="tunerTuning">Tuning</label><select id="tunerTuning">'+
 Object.entries(tunerCore.TUNINGS).map(([id,v])=>'<option value="'+id+'" '+(id===t.tuning?"selected":"")+'>'+v.name+'</option>').join("")+
 '</select></div><div class="field"><label for="tunerString">Target string</label><select id="tunerString"><option value="-1" '+(t.string===-1?"selected":"")+'>Automatic</option>'+
 notes.map((n,i)=>'<option value="'+i+'" '+(i===t.string?"selected":"")+'>String '+(6-i)+' · '+tunerCore.noteName(n)+'</option>').join("")+
 '</select></div><div class="field"><label for="tunerA4">A4 reference (Hz)</label><input id="tunerA4" type="number" min="430" max="450" step="1" value="'+t.a4+'"></div></div>'+
 '<div class="panel wide tuner-meter"><div class="over">TARGET PITCH</div><div class="tuner-readout"><strong id="tunerTargetNote">'+(t.string<0?"Auto":tunerCore.noteName(notes[t.string]))+'</strong><span id="tunerTargetString">'+targetText(t.string)+'</span></div>'+
 '<div class="tuner-gauge"><div class="tuner-scale" aria-hidden="true"><div class="tuner-ticks"></div><div class="tuner-needle" id="tunerNeedle" hidden></div></div>'+
 '<div class="tuner-labels" aria-hidden="true"><span>−50</span><span>−25</span><span>0</span><span>+25</span><span>+50</span></div></div>'+
 '<div class="tuner-heard"><span id="tunerNote">No note heard</span><span id="tunerHz"></span><span id="tunerPitchState"></span></div>'+
 '<p id="tunerReading" class="tuner-reading">Pluck one string at a time.</p>'+
 '<div class="tuner-confirm"><div class="tuner-confirm-track" role="progressbar" aria-label="Sustained in-tune pitch" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="tunerConfirmBar"><span></span></div><span id="tunerConfirmText" role="status">Hold within ±5 cents</span></div>'+
 '<div class="actionline"><button class="btn primary" id="tunerMic" data-tuner-action="mic">'+(t.running||t.requesting?"■ Stop microphone":"▶ Start microphone")+'</button></div>'+
 '<p id="tunerStatus" class="tiny" role="status">'+t.status+'</p></div>'+
 '<div class="panel wide"><div class="over">STRING TARGETS</div><h2>Select a string</h2><p class="desc">Tap a string to keep its target fixed. Use ▶ to hear its reference in the selected Sound preset. Automatic mode follows the nearest string.</p><p class="tiny" id="tunerSoundLabel">Reference sound · '+SOUND_NAMES[preferences.instrument]+'</p>'+
 '<div class="tuner-strings">'+notes.map((n,i)=>'<div class="tuner-string '+(t.string===i?"selected":"")+'"><button class="tuner-string-select" data-tuner-action="target" data-string="'+i+'" aria-pressed="'+(t.string===i)+'"><span>String '+(6-i)+'</span><strong>'+tunerCore.noteName(n)+'</strong></button><button class="btn tuner-tone" data-tuner-action="tone" data-string="'+i+'" aria-label="Play '+tunerCore.noteName(n)+' reference">▶ Tone</button></div>').join("")+'</div></div>'+
 '<div class="panel wide"><h2>Tips</h2><p class="desc">Allow microphone access, pluck one open string and let it ring. The last reading stays visible as the note fades. Tighten a flat string slightly or loosen a sharp string.</p><p class="tiny">Microphone input requires HTTPS or localhost. Your audio stays on this device.</p></div>';
}
function tunerStatus(message){
 tunerState.status=message;const el=document.getElementById("tunerStatus");if(el)el.textContent=message;
}
function resetTunerReading(){
 tunerConfirmation.reset();paintTunerConfirmation({progress:0,complete:false});
 tunerTracker.reset();tunerAutoTarget=-1;tunerNeedlePosition=50;tunerNeedleGoal=50;tunerNeedleTime=0;
 const note=document.getElementById("tunerNote"),hz=document.getElementById("tunerHz"),reading=document.getElementById("tunerReading"),needle=document.getElementById("tunerNeedle");
 const target=document.getElementById("tunerTargetNote"),targetString=document.getElementById("tunerTargetString"),stateEl=document.getElementById("tunerPitchState");
 if(note)note.textContent="No note heard";if(hz)hz.textContent="";if(stateEl)stateEl.textContent="";
 if(target)target.textContent=tunerState.string<0?"Auto":tunerCore.noteName(tunerNotes()[tunerState.string]);
 if(targetString)targetString.textContent=targetText(tunerState.string);
 if(reading){reading.textContent="Pluck one string at a time.";reading.classList.remove("in-tune")}
 if(needle){needle.hidden=true;needle.style.left="50%"}
}
function paintTunerConfirmation(result){
 const bar=document.getElementById("tunerConfirmBar"),text=document.getElementById("tunerConfirmText");
 if(!bar||!text)return;
 const percent=Math.round(result.progress*100);
 bar.style.setProperty("--tune-progress",percent+"%");
 bar.setAttribute("aria-valuenow",String(percent));
 bar.classList.toggle("complete",result.complete);
 text.classList.toggle("complete",result.complete);
 const label=result.complete?"✓ String tuned":percent>0?"Hold steady":"Hold within ±5 cents";
 if(text.textContent!==label)text.textContent=label;
}
// A short two-bell UI cue. It respects the studio's volume and mute settings.
function playTunerChime(){
 if(preferences.muted||preferences.volume<=0)return;
 try{
  const ctx=getTunerContext(),now=ctx.currentTime;
  for(const [hz,delay,level] of [[880,0,.13],[1318.51,.085,.095]]){
   const start=now+delay,env=ctx.createGain();
   env.gain.setValueAtTime(.0001,start);
   env.gain.exponentialRampToValueAtTime(level*preferences.volume/100,start+.012);
   env.gain.exponentialRampToValueAtTime(.0001,start+.42);
   env.connect(ctx.destination);
   const osc=ctx.createOscillator();osc.type="sine";osc.frequency.value=hz;
   osc.connect(env);osc.start(start);osc.stop(start+.43);
   osc.onended=()=>{try{osc.disconnect();env.disconnect()}catch(e){}};
  }
  // Ignore the speaker cue while it can reach the microphone.
  tunerSuppressUntil=Math.max(tunerSuppressUntil,performance.now()+650);
 }catch(e){}
}
function paintTunerReading(hz,held=false){
 const notes=tunerNotes(),t=tunerState;
 if(t.string<0)tunerAutoTarget=tunerCore.autoString(hz,notes,tunerAutoTarget,t.a4);
 const i=t.string<0?tunerAutoTarget:t.string;
 const target=notes[i],cents=tunerCore.centsFrom(hz,target,t.a4);
 const detected=tunerCore.noteName(tunerCore.midiFromFrequency(hz,t.a4));
 const targetEl=document.getElementById("tunerTargetNote");if(!targetEl)return;
 targetEl.textContent=tunerCore.noteName(target);
 document.getElementById("tunerTargetString").textContent="String "+(6-i)+" · "+tunerCore.frequency(target,t.a4).toFixed(1)+" Hz";
 document.getElementById("tunerNote").textContent="Heard "+detected;
 document.getElementById("tunerHz").textContent=hz.toFixed(1)+" Hz";
 document.getElementById("tunerPitchState").textContent=held?"Last reading · pluck again":"Live";
 const reading=document.getElementById("tunerReading"),needle=document.getElementById("tunerNeedle");
 const inTune=Math.abs(cents)<=5,rounded=Math.round(Math.abs(cents));
 reading.textContent=inTune?"In tune · "+rounded+" cents":(cents<0?"−":"+")+rounded+" cents · "+(cents<0?"Flat · tighten slightly":"Sharp · loosen slightly");
 reading.classList.toggle("in-tune",inTune);
 tunerNeedleGoal=50+Math.max(-50,Math.min(50,cents));needle.hidden=false;
}
function animateTunerNeedle(now){
 const needle=document.getElementById("tunerNeedle");if(!needle||needle.hidden)return;
 const elapsed=tunerNeedleTime?now-tunerNeedleTime:16;tunerNeedleTime=now;
 tunerNeedlePosition=preferences.reduceMotion?tunerNeedleGoal:tunerCore.stepNeedle(tunerNeedlePosition,tunerNeedleGoal,elapsed);
 needle.style.left=tunerNeedlePosition+"%";
}
function tunerTick(now){
 if(!tunerState.running||!tunerAnalyser)return;
 tunerFrame=requestAnimationFrame(tunerTick);animateTunerNeedle(now);
 if(now-tunerLastRead<65||now<tunerSuppressUntil)return;
 tunerLastRead=now;
 if(!tunerData||tunerData.length!==tunerAnalyser.fftSize)tunerData=new Float32Array(tunerAnalyser.fftSize);
 tunerAnalyser.getFloatTimeDomainData(tunerData);
 let pitch=tunerCore.detectPitch(tunerData,tunerContext.sampleRate);
 if(pitch){
  const midi=tunerCore.midiFromFrequency(pitch.hz,tunerState.a4);
  if(midi<28||midi>90)pitch=null;
 }
 const reading=tunerTracker.update(pitch,now);
 if(reading)paintTunerReading(reading.hz,reading.held);
 const i=tunerState.string<0?tunerAutoTarget:tunerState.string;
 const target=i>=0?tunerNotes()[i]:null;
 const cents=target===null||!reading?NaN:tunerCore.centsFrom(reading.hz,target,tunerState.a4);
 const rawCents=target===null||!pitch?NaN:tunerCore.centsFrom(pitch.hz,target,tunerState.a4);
 const fresh=!!pitch&&!!reading&&!reading.held&&reading.age<120&&
  Number.isFinite(rawCents)&&Math.abs(rawCents-cents)<12;
 const result=tunerConfirmation.update({target:tunerState.tuning+":"+tunerState.a4+":"+i,cents,fresh},now);
 paintTunerConfirmation(result);
 if(result.celebrate)playTunerChime();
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
 ++tunerReferenceGeneration;if(tunerReference){tunerReference.stop();tunerReference=null}
 if(tunerContext){const ctx=tunerContext;tunerContext=null;ctx.close().catch(()=>{})}
 tunerSuppressUntil=0;tunerLastRead=0;tunerData=null;resetTunerReading();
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
 const generation=++tunerReferenceGeneration;
 if(tunerReference){tunerReference.stop();tunerReference=null}
 tunerSuppressUntil=Infinity;resetTunerReading();
 tunerStatus("Loading reference…");
 try{
  const midi=tunerNotes()[i]+12*Math.log2(tunerState.a4/440);
  const phrase=createInstrumentPhrase([midi],{mode:preferences.instrument,spacing:0,duration:1.55});
  tunerReference=phrase;
  const result=await phrase.ready;
  if(generation!==tunerReferenceGeneration)return;
  if(!result){tunerSuppressUntil=0;tunerStatus("Could not play the reference.");return}
  tunerSuppressUntil=performance.now()+result.duration*1000+400;
  tunerStatus(tunerState.running?"Reference playing. Listening resumes shortly.":"Reference playing.");
  setTimeout(()=>{
   if(generation!==tunerReferenceGeneration)return;
   tunerReference=null;
   tunerStatus(tunerState.running?"Listening. Pluck one open string.":"Microphone is off.");
  },result.duration*1000+450);
 }catch(e){
  if(generation===tunerReferenceGeneration){tunerSuppressUntil=0;tunerStatus("Could not play the reference.")}
 }
}
function refreshTunerControls(){
 const content=document.getElementById("content");if(!content)return;
 content.innerHTML=tunerPage();
 const reading=tunerTracker.read(performance.now());
 if(reading)paintTunerReading(reading.hz,reading.held);
}
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-tuner-action]");if(!b)return;
 const action=b.dataset.tunerAction,i=Number(b.dataset.string);
 if(action==="mic"){
  if(tunerState.running||tunerState.requesting)stopTuner();else startTuner();
 }else if(action==="tone")playTunerTone(i);
 else if(action==="target"&&Number.isInteger(i)&&i>=0&&i<6){
  tunerState.string=i;saveTunerPrefs();refreshTunerControls();
 }
});
document.addEventListener("change",e=>{
 if(e.target.dataset.pref==="instrument"){
  const label=document.getElementById("tunerSoundLabel");
  if(label)label.textContent="Reference sound · "+SOUND_NAMES[preferences.instrument];
  if(tunerReference){
   ++tunerReferenceGeneration;tunerReference.stop();tunerReference=null;tunerSuppressUntil=0;
   tunerStatus(tunerState.running?"Listening. Pluck one open string.":"Microphone is off.");
  }
 }
 const id=e.target.id;
 if(!["tunerTuning","tunerString","tunerA4"].includes(id))return;
 if(id==="tunerTuning"&&Object.hasOwn(tunerCore.TUNINGS,e.target.value)){
  tunerState.tuning=e.target.value;tunerState.string=-1;tunerAutoTarget=-1;
 }else if(id==="tunerString"){
  const n=Number(e.target.value);if(Number.isInteger(n)&&n>=-1&&n<6)tunerState.string=n;
  tunerAutoTarget=-1;
 }else if(id==="tunerA4"){
  const n=Number(e.target.value);tunerState.a4=Number.isFinite(n)?Math.max(430,Math.min(450,Math.round(n))):440;
 }
 saveTunerPrefs();refreshTunerControls();
});
document.addEventListener("visibilitychange",()=>{
 if(document.hidden&&(tunerState.running||tunerState.requesting)){
  stopTuner();tunerStatus("Microphone stopped while the page was in the background.");
 }
});
window.addEventListener("pagehide",stopTuner);
