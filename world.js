"use strict";
// Pitch offsets are semitones. Fractional values represent illustrative bends.
const WORLD=[
 {id:"japan-in",name:"Japanese In",region:"Japan · koto & song",script:"陰音階",notes:[0,1,5,7,8],palette:["#392b48","#f5e9ef","#eeb5c7","#844b70"],motif:"fans",desc:"A semitone-rich pentatonic model associated with Japanese urban song and koto practice. The Sakura song is a familiar reference point.",tip:"Alternate the root and fourth, then listen to the half-step above the root.",source:"https://musicology.geidai.ac.jp/wp/wp-content/uploads/2021/10/975b80d93c37f71b05b2ed1c50ccafdb.pdf"},
 {id:"ryukyu",name:"Ryukyu",region:"Okinawa · Ryukyuan music",script:"琉球音階",notes:[0,4,5,7,11],palette:["#173f60","#e4f2f1","#f4c566","#18778b"],motif:"waves",desc:"A five-note model of the Ryukyuan scale used in Okinawan music. Its close upper neighbors give the collection a distinctive contour.",tip:"Compare the third and fourth, then resolve to the root.",source:"https://libguides.gwu.edu/okinawa/music"},
 {id:"gong",name:"Gong",region:"China · pentatonic modes",script:"宫调式",notes:[0,2,4,7,9],palette:["#542d24","#f7ebd9","#e9b765","#a34a31"],motif:"clouds",desc:"The gong-centered pentatonic collection uses five principal tones. Other Chinese modes center different members of the same collection.",tip:"Play the five notes slowly and return to gong as a resting tone.",source:"https://digital.library.unt.edu/ark:/67531/metadc2257719/m2/1/high_res_d/ZHANG-DISSERTATION-2023.pdf"},
 {id:"yu",name:"Yu",region:"China · pentatonic modes",script:"羽调式",notes:[0,3,5,7,10],palette:["#253b41","#e6efec","#9ec9ae","#38776e"],motif:"bamboo",desc:"The yu-centered rotation of the pentatonic collection has a minor-pentatonic pitch pattern in equal temperament.",tip:"Keep the root as a drone and notice how the same collection can center a different note.",source:"https://www.ideals.illinois.edu/items/126462/bitstreams/413539/data.pdf"},
 {id:"hijaz",name:"Maqam Hijaz",region:"Arabic music · Hijaz",script:"مقام حجاز",notes:[0,1,4,5,7,8,10],palette:["#30264f","#eeeaf7","#e9bc68","#675294"],motif:"stars",desc:"Hijaz is a melodic mode in Arabic music. This common equal-tempered ascending model highlights the wide step in its lower jins.",tip:"Compare the first four notes. Try a sustained root while picking them individually.",source:"https://sites.ualberta.ca/~michaelf/Theory/MAQAM%20chart.pdf"},
 {id:"rast",name:"Maqam Rast",region:"Arabic music · Rast",script:"مقام راست",notes:[0,2,3.5,5,7,9,10.5],palette:["#203e4a","#e4f1ed","#e9c47a","#227e78"],motif:"lattice",desc:"Rast commonly uses pitches between the frets. This model places the third and seventh approximately a quarter-tone below their natural notes.",tip:"Bend up a quarter-tone from the lower fret for the half-flat notes. Intonation varies by tradition and performer.",source:"https://lab.mariamalzaabi.ae/maqam/?lang=en"},
 {id:"bayati",name:"Maqam Bayati",region:"Arabic music · Bayati",script:"مقام بياتي",notes:[0,1.5,3,5,7,8,10],palette:["#523037","#f5e9e4","#e7a983","#9c514d"],motif:"arches",desc:"Bayati is a maqam with a characteristic flexible second degree. This model uses a quarter-tone approximation for that pitch.",tip:"Bend the second degree gently from the lower fret and return to the root.",source:"https://lab.mariamalzaabi.ae/maqam/?lang=en"},
 {id:"bhupali",name:"Raga Bhupali",region:"North India · Hindustani music",script:"भूपाली",notes:[0,2,4,7,9],palette:["#4d2b39","#f8eae1","#edb579","#a45137"],motif:"lotus",desc:"Bhupali uses Sa, Re, Ga, Pa and Dha. A raga also involves characteristic phrases and note emphasis beyond its pitch collection.",tip:"Use Sa as a drone and listen to the relationship between Sa and Pa.",source:"https://www.uvm.edu/~vtconn/v21/lal.html"},
 {id:"dorian",name:"Medieval Dorian",region:"Europe · medieval church modes",script:"Mode I",notes:[0,2,3,5,7,9,10],palette:["#26365a","#e9edf7","#d4a4d0","#5264a2"],motif:"glass",desc:"The modern octave model of Dorian corresponds to the authentic first church mode. Medieval chant also distinguishes range, final and reciting tone.",tip:"On D, compare the raised sixth with natural minor. Let D be the final resting note.",source:"https://brobeck.music.arizona.edu/mus330a/Outlines/04.htm"},
 {id:"phrygian",name:"Medieval Phrygian",region:"Europe · medieval church modes",script:"Mode III",notes:[0,1,3,5,7,8,10],palette:["#482c38","#f3e8e8","#d6a071","#8b4753"],motif:"rosewindow",desc:"This octave model represents the authentic third church mode. Chant practice includes melodic formulas and a characteristic range.",tip:"Hear the semitone above the final and resolve it slowly.",source:"https://www.sjsu.edu/people/gordon.haramaki/courses/medren/s0/Church-Modes.pdf"},
 {id:"flamenco",name:"Flamenco Phrygian",region:"Andalusia · flamenco",script:"Modo flamenco",notes:[0,1,4,5,7,8,10],palette:["#492a24","#f8e9db","#e4b24d","#a33f30"],motif:"tiles",desc:"A common guitar pitch model for the flamenco key combines a Phrygian sound with a major third over the tonic. Actual practice varies by phrase and harmony.",tip:"Compare the root major chord with the flat-second chord in the guitar adaptations.",source:"https://pages.ucsd.edu/~moore/solbul.pdf"},
 {id:"slendro",name:"Sléndro study",region:"Java · gamelan tuning",script:"Laras sléndro",notes:[0,2.4,4.8,7.2,9.6],palette:["#293d32","#eaf0df","#d8b874","#537546"],motif:"gong",desc:"Sléndro is a five-tone gamelan tuning with ensemble-specific intervals. This equal-five-step study is illustrative and does not reproduce any particular gamelan.",tip:"Listen to the uneven relationship with guitar frets. The bends here approximate the illustrative pitches.",source:"https://sumarsam.faculty.wesleyan.edu/files/2023/01/1_Introduction_to_Javanese_Gamelan.pdf"}
];
const worldState={id:"japan-in",root:4,activeChord:0};
const WORLD_ROOTS={"japan-in":4,ryukyu:0,gong:0,yu:9,hijaz:2,rast:0,bayati:2,bhupali:0,dorian:2,phrygian:4,flamenco:4,slendro:0};
const worldById=id=>WORLD.find(w=>w.id===id)||WORLD[0];
let artSerial=0;
function worldArt(w){
 const [dark,,accent,mid]=w.palette,id="motif"+(++artSerial);
 const motifs={
  fans:'<path d="M0 32 Q16 0 32 32 M4 32 Q16 8 28 32 M9 32 Q16 15 23 32 M16 17 V32"/>',
  waves:'<path d="M-16 16 Q0 0 16 16 T48 16 M-16 26 Q0 10 16 26 T48 26"/>',
  clouds:'<path d="M0 24 H10 Q2 12 14 9 Q25 0 30 14 Q38 13 34 24 H23 Q18 17 14 24"/>',
  bamboo:'<path d="M8 34 L15 0 M12 20 Q0 9 2 5 Q14 7 13 18 M13 13 Q28 2 31 5 Q28 15 13 16 M25 34 L30 12"/>',
  stars:'<path d="M16 0 L20 10 L32 16 L20 22 L16 32 L12 22 L0 16 L12 10 Z M16 7 L25 16 L16 25 L7 16 Z"/>',
  lattice:'<path d="M0 0 L32 32 M32 0 L0 32 M16 0 L32 16 L16 32 L0 16 Z"/>',
  arches:'<path d="M2 32 V17 Q2 9 16 1 Q30 9 30 17 V32 M8 32 V19 Q8 13 16 7 Q24 13 24 19 V32"/>',
  lotus:'<path d="M16 31 Q1 22 2 9 Q13 12 16 25 Q19 12 30 9 Q31 22 16 31 M16 25 Q7 13 16 1 Q25 13 16 25"/>',
  glass:'<path d="M0 32 V12 Q0 7 8 0 Q16 7 16 12 V32 M16 32 V12 Q16 7 24 0 Q32 7 32 12 V32 M0 18 H32"/>',
  rosewindow:'<circle cx="16" cy="16" r="14"/><circle cx="16" cy="16" r="6"/><path d="M16 2 V10 M16 22 V30 M2 16 H10 M22 16 H30 M6 6 L12 12 M20 20 L26 26 M26 6 L20 12 M12 20 L6 26"/>',
  tiles:'<path d="M16 0 L32 16 L16 32 L0 16 Z M16 6 L26 16 L16 26 L6 16 Z M0 0 L8 8 M32 0 L24 8 M0 32 L8 24 M32 32 L24 24"/>',
  gong:'<circle cx="16" cy="16" r="14"/><circle cx="16" cy="16" r="9"/><circle cx="16" cy="16" r="3"/>'
 };
 return '<svg class="world-art" viewBox="0 0 400 180" role="img" aria-label="Abstract '+w.name+' theme illustration"><defs><pattern id="'+id+'" width="32" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(0)"><g fill="none" stroke="'+accent+'" stroke-width="1.2" opacity=".72">'+motifs[w.motif]+'</g></pattern><linearGradient id="'+id+'g" x2="1" y2="1"><stop stop-color="'+dark+'"/><stop offset="1" stop-color="'+mid+'"/></linearGradient></defs><rect width="400" height="180" rx="15" fill="url(#'+id+'g)"/><rect width="400" height="180" rx="15" fill="url(#'+id+')"/><circle cx="300" cy="88" r="54" fill="'+dark+'" stroke="'+accent+'" stroke-width="1.5"/><circle cx="300" cy="88" r="45" fill="none" stroke="'+accent+'" opacity=".65"/><text x="300" y="99" text-anchor="middle" font-family="Georgia,serif" font-size="32" fill="'+accent+'">'+w.script+'</text></svg>';
}
function pitchLabel(n){
 const rounded=Math.round(n);
 if(Math.abs(n-rounded)<.001)return NOTES[mod(rounded)];
 const cents=Math.round((n-rounded)*100);
 return NOTES[mod(rounded)]+" "+(cents<0?"−":"+")+Math.abs(cents)+"¢";
}
function worldChords(w,r){
 // For microtonal collections, nearest-fret harmonies are explicitly labeled adaptations.
 const pcs=new Set(w.notes.map(n=>mod(r+Math.round(n))));
 const kinds=["maj","min","dim","aug","sus2","sus4","7","maj7","m7","m7b5"];
 return [...pcs].flatMap(root=>kinds.filter(t=>TYPES[t].every(n=>pcs.has(mod(root+n)))).map(t=>({r:root,t})));
}
function worldBoard(w,r){
 let s='<svg class="fretboard" viewBox="0 0 700 225" role="img" aria-label="Scale fretboard with bend offsets"><rect x="26" y="19" width="652" height="175" rx="9" fill="#e9e8df"/>';
 const X=f=>50+f*49,Y=i=>35+i*29;
 for(let f=0;f<=12;f++){let x=f===0?32:X(f)-24;s+='<line x1="'+x+'" x2="'+x+'" y1="20" y2="192" stroke="#82978b" stroke-width="'+(f===0?4:1.5)+'"/><text x="'+X(f)+'" y="216" text-anchor="middle" font-size="12" fill="#50545b">'+f+'</text>'}
 for(let i=0;i<6;i++){
  s+='<line x1="30" x2="678" y1="'+Y(i)+'" y2="'+Y(i)+'" stroke="#82978b"/><text x="15" y="'+(Y(i)+4)+'" text-anchor="middle" font-size="12" fill="#50545b">'+["e","B","G","D","A","E"][i]+'</text>';
  for(let f=0;f<=12;f++)for(const n of w.notes){
   const target=mod(r+n),base=Math.floor(target),pc=mod(OPEN[5-i]+f);
   if(pc!==base)continue;
   const bend=Math.round((target-base)*100),root=n===0;
   s+='<circle cx="'+X(f)+'" cy="'+Y(i)+'" r="11" fill="'+(root?"var(--deep)":"var(--accent)")+'"/>'+(preferences.noteLabels?'<text x="'+X(f)+'" y="'+(Y(i)+4)+'" text-anchor="middle" font-size="'+(bend?8:10)+'" fill="'+(root?"white":"#25252c")+'">'+(bend?"↑"+bend:NOTES[base])+'</text>':"");
  }
 }
 return s+'</svg>';
}
let worldPhrase=null,worldLoopTimer=null,worldPlaying=false,worldGeneration=0;
function stopWorldAudio(){
 if(worldLoopTimer!==null)clearTimeout(worldLoopTimer);
 worldLoopTimer=null;worldPlaying=false;worldGeneration++;
 if(worldPhrase)worldPhrase.stop();worldPhrase=null;
 const status=document.getElementById("worldPlaybackStatus");if(status)status.textContent="Ready to play";
}
function playWorld(w,r,drone=false){
 stopWorldAudio();
 const root=60+r,step=60/preferences.scaleBpm,generation=worldGeneration;
 const seq=drone?[-12]:[...w.notes,12,...w.notes.slice().reverse()];
 const status=document.getElementById("worldPlaybackStatus");
 worldPlaying=true;
 if(status)status.textContent="Loading "+SOUND_NAMES[preferences.instrument]+"…";
 function phrase(){
  if(!worldPlaying||generation!==worldGeneration)return;
  worldPhrase=createInstrumentPhrase(seq.map(n=>root+n),{spacing:step,duration:drone?4:step*.92});
  worldPhrase.ready.then(result=>{
   if(!worldPlaying||generation!==worldGeneration)return;
   if(!result){stopWorldAudio();return}
   if(status)status.textContent=drone?"Root drone playing":preferences.repeatScale?"Playing up and down · repeating":"Playing up and down";
   worldLoopTimer=setTimeout(()=>{
    if(!worldPlaying||generation!==worldGeneration)return;
    if(!drone&&preferences.repeatScale)phrase();else stopWorldAudio();
   },(result.duration*1000)+400);
  });
 }
 phrase();
}
function worldPage(){
 const w=worldById(worldState.id),r=worldState.root,cs=worldChords(w,r),micro=w.notes.some(n=>n%1!==0);
 const chosen=cs[Math.min(worldState.activeChord,Math.max(0,cs.length-1))];
 return hero("WORLD COLLECTION / 12 STUDIES","World scales","Explore musical traditions and historical modes through pitch maps, listening and guitar harmony.")+
 '<div class="world-feature"><div class="world-copy"><div class="over">'+w.region+'</div><h2>'+w.name+'</h2><p>'+w.desc+'</p><a class="source-link" href="'+w.source+'" target="_blank" rel="noopener noreferrer">Read the background ↗</a></div>'+worldArt(w)+'</div>'+
 '<div class="panel controls">'+field("Tradition / study","worldStudy",WORLD.map(x=>[x.id,x.name]),w.id)+field("Transpose root","worldRoot",rootOpts,r)+btn("▶ Play scale","worldPlay","","btn primary")+btn("▶ Root drone","worldDrone")+btn("■ Stop","worldStop")+'</div><p class="tiny" id="worldPlaybackStatus" role="status">Ready to play</p>'+
 '<div class="panel wide"><div class="over">PITCH MAP</div><h2>'+NOTES[r]+' · '+w.name+'</h2><div class="pillrow">'+w.notes.map(n=>'<span class="notechip">'+pitchLabel(r+n)+'</span>').join("")+'</div><div class="scroll">'+worldBoard(w,r)+'</div><p class="tiny">Top line is high e. An arrow marks a bend in cents above the indicated fret. Microtonal pitches are approximations and may vary in performance.</p><p class="desc"><strong>Try it</strong> · '+w.tip+'</p></div>'+
 section(micro?"Guitar harmony · nearest-fret adaptation":"Guitar harmony")+
 '<div class="panel wide"><p class="desc">'+(micro?"These chord shapes use the nearest equal-tempered pitches. They cannot preserve every microtonal interval. ":"These chord shapes use pitches from the displayed scale. ")+'These are optional guitar harmonizations. Traditional practice may emphasize melody, drones or other forms of accompaniment.</p>'+
 (cs.length?'<div class="pillrow">'+cs.map((c,i)=>btn(name(c.r,c.t),"worldChord",i,"pill "+(i===worldState.activeChord?"selected":""))).join("")+'</div>':'<p class="tiny">No matching triads in the fretted approximation. Try the root drone.</p>')+
 (chosen?'<div class="world-chord"><div><h3>'+name(chosen.r,chosen.t)+'</h3><p class="desc">'+instruction(shapes(chosen.r,chosen.t)[0])+'</p><div class="actionline">'+btn("▶ Hear chord","worldHear","","btn primary")+btn("Open in chord library","selectChord",chosen.r+":"+chosen.t)+'</div></div>'+diagram(shapes(chosen.r,chosen.t)[0])+'</div>':'')+'</div>'+
 section("Explore traditions")+'<div class="world-grid">'+WORLD.map(x=>'<button class="world-card '+(x.id===w.id?"selected":"")+'" data-action="worldSelect" data-value="'+x.id+'" aria-pressed="'+(x.id===w.id)+'">'+worldArt(x)+'<span class="world-card-text"><strong>'+x.name+'</strong><small>'+x.region+'</small></span></button>').join("")+'</div>'+
 '<p class="footer">These are introductory pitch studies. Tuning, melodic behavior and performance practice vary across communities and periods.</p>';
}
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-action]");if(!b)return;
 const w=worldById(worldState.id),c=worldChords(w,worldState.root)[worldState.activeChord];
 if(b.dataset.action==="worldSelect"){selectWorld(b.dataset.value);window.scrollTo(0,0)}
 else if(b.dataset.action==="worldPlay")playWorld(w,worldState.root);
 else if(b.dataset.action==="worldDrone")playWorld(w,worldState.root,true);
 else if(b.dataset.action==="worldStop")stopWorldAudio();
 else if(b.dataset.action==="worldChord"){worldState.activeChord=+b.dataset.value;render()}
 else if(b.dataset.action==="worldHear"&&c){stopWorldAudio();hear(c)}
});
document.addEventListener("change",e=>{
 if(e.target.id==="worldRoot"){worldState.root=+e.target.value;worldState.activeChord=0;render()}
 if(e.target.id==="worldStudy")selectWorld(e.target.value);
});
function selectWorld(id){
 worldState.id=id;worldState.root=WORLD_ROOTS[id]??0;worldState.activeChord=0;render();
}
