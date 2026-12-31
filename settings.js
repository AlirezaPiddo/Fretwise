"use strict";
const DEFAULT_PREFS={theme:"studio",instrument:"acoustic",volume:75,muted:false,scaleBpm:100,repeatScale:true,practiceBpm:80,noteLabels:true,reduceMotion:false};
const PREF_KEY="fretwise-settings-v1";
function clampPref(n,min,max,fallback){return Number.isFinite(Number(n))?Math.min(max,Math.max(min,Math.round(Number(n)))):fallback}
function loadPrefs(){
 let saved={};try{saved=JSON.parse(localStorage.getItem(PREF_KEY)||"{}")||{}}catch(e){}
 const p={...DEFAULT_PREFS,...saved};
 if(!["studio","midnight","paper","system"].includes(p.theme))p.theme="studio";
 if(!["synth","acoustic","electric"].includes(p.instrument))p.instrument="acoustic";
 p.volume=clampPref(p.volume,0,100,75);p.scaleBpm=clampPref(p.scaleBpm,40,200,100);p.practiceBpm=clampPref(p.practiceBpm,40,200,80);
 for(const k of ["muted","repeatScale","noteLabels","reduceMotion"])p[k]=typeof p[k]==="boolean"?p[k]:DEFAULT_PREFS[k];
 return p;
}
let preferences=loadPrefs(),audioMaster=null;
function savePrefs(){try{localStorage.setItem(PREF_KEY,JSON.stringify(preferences))}catch(e){}}
const colorPreference=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null;
function applyAppTheme(){
 const t=preferences.theme==="system"?(colorPreference?.matches?"midnight":"studio"):preferences.theme;
 document.body.dataset.appTheme=t;
 document.body.classList.toggle("reduce-motion",preferences.reduceMotion);
}
function updateAudioVolume(){
 if(audioMaster&&audioMaster.context.state!=="closed"){
  const ctx=audioMaster.context;
  audioMaster.gain.setTargetAtTime(preferences.muted?0:preferences.volume/100,ctx.currentTime,.025);
 }
}
function audioOutput(ctx){
 if(!audioMaster||audioMaster.context!==ctx){
  audioMaster=ctx.createGain();audioMaster.gain.value=preferences.muted?0:preferences.volume/100;audioMaster.connect(ctx.destination);
 }
 return audioMaster;
}
function settingsPage(){
 const p=preferences;
 const checkbox=(key,title,desc)=>'<label class="setting-check"><input type="checkbox" data-pref="'+key+'" '+(p[key]?"checked":"")+'><span><strong>'+title+'</strong><small>'+desc+'</small></span></label>';
 const number=(key,title,min,max)=>'<label class="setting-field"><strong>'+title+'</strong><input type="number" min="'+min+'" max="'+max+'" data-pref="'+key+'" value="'+p[key]+'"></label>';
 return hero("WORKSPACE / PREFERENCES","Settings","Personalize the studio and save your preferences in this browser.")+
 '<section class="panel wide settings-section"><h2>Appearance</h2><label class="setting-field"><strong>App theme</strong><select data-pref="theme">'+[["studio","Studio · sage"],["midnight","Midnight · dark"],["paper","Paper · warm"],["system","Follow device"]].map(([v,n])=>'<option value="'+v+'" '+(p.theme===v?"selected":"")+'>'+n+'</option>').join("")+'</select></label>'+checkbox("noteLabels","Fretboard note labels","Show note names and bend amounts on scale maps.")+checkbox("reduceMotion","Reduce motion","Disable decorative transitions and movement.")+'</section>'+
 '<section class="panel wide settings-section"><h2>Audio</h2><label class="setting-field"><strong>Instrument sound</strong><select data-pref="instrument">'+[["synth","Simple synth"],["acoustic","Classical acoustic"],["electric","Electric · high gain"]].map(([v,n])=>'<option value="'+v+'" '+(p.instrument===v?"selected":"")+'>'+n+'</option>').join("")+'</select></label><label class="setting-field"><strong>Master volume <output id="volumeValue">'+p.volume+'%</output></strong><input type="range" min="0" max="100" data-pref="volume" value="'+p.volume+'"></label>'+checkbox("muted","Mute audio","Mute chord, scale and practice playback.")+'</section>'+
 '<p class="tiny">Recorded guitar samples · FreePats CC0 · <a href="https://freepats.zenvoid.org/Guitar/acoustic-guitar.html" target="_blank" rel="noopener noreferrer">Classical</a> · <a href="https://freepats.zenvoid.org/ElectricGuitar/distorted-electric-guitar.html" target="_blank" rel="noopener noreferrer">Electric</a></p>'+
 '<section class="panel wide settings-section"><h2>Practice & scales</h2>'+number("scaleBpm","Scale speed (notes per minute)",40,200)+checkbox("repeatScale","Repeat scale playback","Play up to the octave and back to the root, then repeat until stopped.")+number("practiceBpm","Default practice tempo (BPM)",40,200)+'</section>'+
 '<div class="actionline">'+btn("Restore defaults","resetPrefs")+'</div>'+
 '<section class="panel wide settings-section creator-section"><h2>About the creator</h2><div class="creator-profile"><span class="creator-avatar" aria-hidden="true">AT</span><div><strong>Alireza Tolouie</strong><p class="tiny">Creator of Fretwise</p><a class="creator-link" href="https://github.com/AlirezaPiddo" target="_blank" rel="noopener noreferrer">GitHub · @AlirezaPiddo ↗</a></div></div></section>';
}
document.addEventListener("input",e=>{
 if(e.target.dataset.pref==="volume"){
  preferences.volume=clampPref(e.target.value,0,100,75);savePrefs();updateAudioVolume();
  const out=document.getElementById("volumeValue");if(out)out.textContent=preferences.volume+"%";
 }
});
document.addEventListener("change",e=>{
 const k=e.target.dataset.pref;if(!k||!(k in DEFAULT_PREFS))return;
 if(k==="volume")return;
 if(k==="instrument"){
  preferences.instrument=["synth","acoustic","electric"].includes(e.target.value)?e.target.value:"acoustic";
  savePrefs();if(typeof syncSoundControls==="function")syncSoundControls();
  if(typeof stopAllInstrumentAudio==="function")stopAllInstrumentAudio();
  if(typeof stopWorldAudio==="function")stopWorldAudio();
  if(typeof soundNotice==="function")soundNotice();
  return;
 }
 if(k==="theme")preferences.theme=["studio","midnight","paper","system"].includes(e.target.value)?e.target.value:"studio";
 else if(k==="scaleBpm"||k==="practiceBpm")preferences[k]=clampPref(e.target.value,40,200,DEFAULT_PREFS[k]);
 else preferences[k]=e.target.checked;
 if(k==="practiceBpm"&&typeof state!=="undefined")state.tempo=preferences.practiceBpm;
 savePrefs();updateAudioVolume();applyAppTheme();if(typeof render==="function")render();
});
document.addEventListener("click",e=>{
 if(e.target.closest('[data-action="resetPrefs"]')){
  preferences={...DEFAULT_PREFS};savePrefs();updateAudioVolume();applyAppTheme();if(typeof syncSoundControls==="function")syncSoundControls();state.tempo=preferences.practiceBpm;render();
 }
});
if(colorPreference?.addEventListener)colorPreference.addEventListener("change",()=>{if(preferences.theme==="system")applyAppTheme()});
applyAppTheme();
