"use strict";
const NOTES=["C","Db","D","Eb","E","F","F#","G","Ab","A","Bb","B"];
const OPEN=[40,45,50,55,59,64];
const TYPES={maj:[0,4,7],min:[0,3,7],"7":[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],dim:[0,3,6],dim7:[0,3,6,9],m7b5:[0,3,6,10],aug:[0,4,8],sus2:[0,2,7],sus4:[0,5,7],add9:[0,4,7,14],mMaj7:[0,3,7,11],"6":[0,4,7,9],m6:[0,3,7,9],"9":[0,4,7,10,14],maj9:[0,4,7,11,14],m9:[0,3,7,10,14],b9:[0,4,7,10,13],sharp9:[0,4,7,10,15],"7b5":[0,4,6,10],"7s5":[0,4,8,10],"11":[0,4,10,14,17],"13":[0,4,10,14,21],six9:[0,4,7,9,14]};
const TN={maj:"Major",min:"Minor","7":"Dominant 7",maj7:"Major 7",m7:"Minor 7",dim:"Diminished",dim7:"Diminished 7",m7b5:"Half diminished",aug:"Augmented",sus2:"Suspended 2",sus4:"Suspended 4",add9:"Add 9",mMaj7:"Minor major 7","6":"Major 6",m6:"Minor 6","9":"Dominant 9",maj9:"Major 9",m9:"Minor 9",b9:"Dominant flat 9",sharp9:"Dominant sharp 9","7b5":"Dominant flat 5","7s5":"Dominant sharp 5","11":"Dominant 11","13":"Dominant 13",six9:"Six nine"};
const SUF={maj:"",min:"m","7":"7",maj7:"maj7",m7:"m7",dim:"dim",dim7:"dim7",m7b5:"m7♭5",aug:"+",sus2:"sus2",sus4:"sus4",add9:"add9",mMaj7:"m(maj7)","6":"6",m6:"m6","9":"9",maj9:"maj9",m9:"m9",b9:"7♭9",sharp9:"7#9","7b5":"7♭5","7s5":"7#5","11":"11","13":"13",six9:"6/9"};
const SCALES={Major:[0,2,4,5,7,9,11],"Natural minor":[0,2,3,5,7,8,10],"Harmonic minor":[0,2,3,5,7,8,11],"Melodic minor":[0,2,3,5,7,9,11],"Major pentatonic":[0,2,4,7,9],"Minor pentatonic":[0,3,5,7,10],Blues:[0,3,5,6,7,10],Dorian:[0,2,3,5,7,9,10],Phrygian:[0,1,3,5,7,8,10],Lydian:[0,2,4,6,7,9,11],Mixolydian:[0,2,4,5,7,9,10],Locrian:[0,1,3,5,6,8,10]};
const COMMON={
"0:maj":[-1,3,2,0,1,0],"2:maj":[-1,-1,0,2,3,2],"4:maj":[0,2,2,1,0,0],"5:maj":[1,3,3,2,1,1],"7:maj":[3,2,0,0,0,3],"9:maj":[-1,0,2,2,2,0],
"2:min":[-1,-1,0,2,3,1],"4:min":[0,2,2,0,0,0],"9:min":[-1,0,2,2,1,0],
"0:7":[-1,3,2,3,1,0],"2:7":[-1,-1,0,2,1,2],"4:7":[0,2,0,1,0,0],"7:7":[3,2,0,0,0,1],"9:7":[-1,0,2,0,2,0],"11:7":[-1,2,1,2,0,2],
"0:maj7":[-1,3,2,0,0,0],"5:maj7":[-1,-1,3,2,1,0],"9:m7":[-1,0,2,0,1,0],"4:m7":[0,2,2,0,3,0],"2:m7":[-1,-1,0,2,1,1],
"2:sus4":[-1,-1,0,2,3,3],"9:sus2":[-1,0,2,2,0,0],"4:sus4":[0,2,2,2,0,0]
};
const FAMILIES=[
{name:"Pop loop",degrees:[0,4,5,3],roman:"I – V – vi – IV",songs:["Let It Be — The Beatles","No Woman, No Cry — Bob Marley"],tip:"Keep a steady four-beat strum. Repeat the loop slowly."},
{name:"Four-chord rise",degrees:[0,3,4,3],roman:"I – IV – V – IV",songs:["Wild Thing — The Troggs"],tip:"Listen for the tension of V resolving back toward I."},
{name:"Axis variation",degrees:[5,3,0,4],roman:"vi – IV – I – V",songs:["Someone Like You — Adele","Numb — Linkin Park"],tip:"Start on the minor chord and keep the changes even."},
 {name:"Turnaround",degrees:[1,4,0],qualities:["m7","7","maj7"],roman:"ii7 – V7 – Imaj7",songs:["Autumn Leaves — jazz standard (related minor and major ii–V–I changes)"],tip:"Hear the dominant chord lead into the tonic."},
{name:"Fifties progression",degrees:[0,5,3,4],roman:"I – vi – IV – V",songs:["Stand by Me — Ben E. King"],tip:"Give each chord the same number of beats."},
{name:"Andalusian color",degrees:[0,6,5,4],roman:"i – ♭VII – ♭VI – V",minor:true,alter:{3:[7,"maj"]},songs:["Hit the Road Jack — Ray Charles (related descending minor loop)"],tip:"Follow the descending roots and hear the final major dominant."},
{name:"Twelve-bar blues",degrees:[0,0,0,0,3,3,0,0,4,3,0,4],sevenths:true,roman:"I7 – IV7 – V7",songs:["Sweet Home Chicago — blues standard","Johnny B. Goode — Chuck Berry"],tip:"Each tile represents one bar. Try a relaxed shuffle feel."}
];
let state={page:"Chords",root:0,type:"maj",position:0,query:"",scale:"Major",scaleRoot:0,family:0,progRoot:0,favoriteOnly:false,playing:false,beat:0,tempo:80};
let favorites=[];try{favorites=JSON.parse(localStorage.getItem("fretwise-favorites")||"[]")}catch(e){}
const name=(r,t)=>NOTES[r]+SUF[t];
const mod=n=>(n+120)%12;
function voicings(r,t){
 const intervals=TYPES[t], pcs=[...new Set(intervals.map(i=>mod(r+i)))], result=[], seen=new Set();
 function add(a){let key=a.join(",");if(seen.has(key))return;seen.add(key);result.push(a)}
 if(COMMON[r+":"+t])add(COMMON[r+":"+t]);
 for(let base=0;base<=12;base++){
  const choices=OPEN.map((m)=>[-1,...Array.from({length:5},(_,i)=>base+i).filter(f=>f<=15&&pcs.includes(mod(m+f)))]);
  function walk(i,a,found,first,last){
   if(i===6){
    if(found.size!==pcs.length||a.filter(f=>f>=0).length<3)return;
    const frets=a.filter(f=>f>0);if(frets.length&&Math.max(...frets)-Math.min(...frets)>3)return;
    const distinct=new Set(frets);if(distinct.size>4)return;
    const bass=a.findIndex(f=>f>=0);
    const score=(mod(OPEN[bass]+a[bass])===r?0:8)+ (6-a.filter(f=>f>=0).length)*1.1 + (frets.length?Math.max(...frets)-Math.min(...frets):0)*0.8 + (frets.length?Math.min(...frets):0)*0.28 + distinct.size*0.8;
    let key=a.join(",");if(!seen.has(key)){seen.add(key);result.push({a:[...a],score})}return;
   }
   for(const f of choices[i]){if(f<0&&i>0&&i<5&&a[i-1]<0&&a.slice(0,i).some(x=>x>=0))continue;
    const next=new Set(found);if(f>=0)next.add(mod(OPEN[i]+f));walk(i+1,[...a,f],next,first,last);
   }
  }
  walk(0,[],new Set(),0,0);
 }
 const fixed=result.filter(Array.isArray), ranked=result.filter(x=>!Array.isArray(x)).sort((a,b)=>a.score-b.score);
 return [...fixed,...ranked.map(x=>x.a)].slice(0,12);
}
const cache=new Map();
function shapes(r,t){let k=r+":"+t;if(!cache.has(k))cache.set(k,voicings(r,t));return cache.get(k)}
function diagram(a){
 if(!a)return '<p class="tiny">No compact voicing found.</p>';
 const positive=a.filter(f=>f>0), start=positive.length&&Math.max(...positive)>4?Math.min(...positive):1;
 const x=i=>36+i*27,y=f=>42+(f-start+0.5)*35;
 let s='<svg class="diagram" viewBox="0 0 220 222" role="img" aria-label="Chord diagram, frets '+a.map(f=>f<0?"muted":f).join(", ")+'"><rect x="4" y="2" width="212" height="218" rx="13" fill="#edf2e8"/>';
 for(let i=0;i<6;i++)s+='<line x1="'+x(i)+'" y1="42" x2="'+x(i)+'" y2="182" stroke="#71877d" stroke-width="'+(2.2-i*.23)+'"/>';
 for(let j=0;j<=4;j++)s+='<line x1="36" x2="171" y1="'+(42+j*35)+'" y2="'+(42+j*35)+'" stroke="#71877d" stroke-width="'+(j===0&&start===1?5:1.5)+'"/>';
 if(start>1)s+='<text x="12" y="64" font-size="12" fill="#41574e">'+start+'</text>';
 a.forEach((f,i)=>{
  if(f<=0)s+='<text x="'+x(i)+'" y="29" text-anchor="middle" font-size="17" fill="#49675b">'+(f===0?"○":"×")+'</text>';
  else if(f>=start&&f<start+4)s+='<circle cx="'+x(i)+'" cy="'+y(f)+'" r="10" fill="#23594e"/><text x="'+x(i)+'" y="'+(y(f)+4)+'" text-anchor="middle" font-size="10" fill="white">'+NOTES[mod(OPEN[i]+f)]+'</text>';
  s+='<text x="'+x(i)+'" y="204" text-anchor="middle" font-size="11" fill="#52665d">'+["E","A","D","G","B","e"][i]+'</text>';
 });
 return s+'</svg>';
}
function instruction(a){
 if(!a)return "";
 const groups=fingerGroups(a), strings=["low E","A","D","G","B","high e"], fingers=["index","middle","ring","pinky"];
 return groups.map((g,i)=>(i<4?"Use your "+fingers[i]:"Reposition a finger")+" at fret "+g.f+" on "+g.strings.map(j=>strings[j]).join(" and ")+(g.strings.length>1?" with a barre":"")).join(". ")+". "+(a.includes(0)?"Let open strings ring. ":"")+(a.includes(-1)?"Mute strings marked ×.":"Strum all six strings.");
}
function fingerGroups(a){
 const groups=[];
 for(const f of [...new Set(a.filter(x=>x>0))].sort((x,y)=>x-y)){
  let g=null;
  for(let i=0;i<6;i++)if(a[i]===f){
   if(!g||a.slice(g.strings[g.strings.length-1]+1,i).some(x=>x===0||(x>0&&x<f))){
    g={f,strings:[]};groups.push(g);
   }
   g.strings.push(i);
  }
 }
 return groups;
}
function btn(label,action,data="",cls="btn"){return '<button class="'+cls+'" data-action="'+action+'" data-value="'+data+'">'+label+'</button>'}
function field(label,id,options,selected){return '<div class="field"><label for="'+id+'">'+label+'</label><select id="'+id+'">'+options.map(([v,n])=>'<option value="'+v+'" '+(String(v)===String(selected)?"selected":"")+'>'+n+'</option>').join("")+'</select></div>'}
const rootOpts=NOTES.map((n,i)=>[i,n]);
function hero(k,t,d){return '<div class="hero"><div><div class="over">'+k+'</div><h1>'+t+'</h1><p>'+d+'</p></div></div>'}
function section(t,extra=""){return '<div class="sectionhead"><h2>'+t+'</h2>'+extra+'</div>'}
function save(){try{localStorage.setItem("fretwise-favorites",JSON.stringify(favorites))}catch(e){}}
function chordPage(){
 const {root:r,type:t,position:p}=state, list=shapes(r,t), a=list[p]||list[0], k=r+":"+t;
 let html=hero("01 / CHORD LIBRARY","Explore chords","Find a shape, hear it, and learn where to place your fingers.");
 html+='<div class="panel controls">'+field("Root note","root",rootOpts,r)+field("Chord type","type",Object.keys(TYPES).map(k=>[k,TN[k]]),t)+field("Position","position",list.map((_,i)=>[i,i===0?"1 · Preferred":"Shape "+(i+1)]),p)+'</div>';
 html+='<div class="feature"><div><div class="over">CHORD OF FOCUS</div><h2>'+name(r,t)+'</h2><p>'+TN[t]+' chord · '+TYPES[t].map(i=>NOTES[mod(r+i)]).join(" · ")+'</p><div>'+btn("▶ Hear chord","hear","", "btn lime")+btn(favorites.includes(k)?"★ Saved":"☆ Save","favorite",k)+'</div><p class="tiny">'+instruction(a)+'</p></div>'+diagram(a)+'</div>';
 html+='<details class="panel wide"><summary><strong>How to play this chord</strong></summary><p class="desc">Read the diagram from low E to high e. Dots show fretted notes, ○ means an open string, and × means mute. Place fingertips just behind the fret wire. Pick each string individually before strumming.</p><p class="desc">'+instruction(a)+'</p><p class="tiny">For barre shapes, flatten your finger across the indicated strings and curl the other fingers. Fingering suggestions may be adapted to your hand.</p></details>';
 html+=section("Chord browser",btn(state.favoriteOnly?"Show all":"★ Saved only","filter"));
 html+='<input id="query" placeholder="Search chords, e.g. F# minor or Cmaj7" value="'+state.query.replace(/[&<>"']/g,"")+'"><div id="results"></div>';
 return html;
}
function renderResults(){
 const el=document.getElementById("results");if(!el)return;
 const q=state.query.toLowerCase().replace(/[\s♭]/g,"").replace(/♯/g,"#");
 const items=[];for(let r=0;r<12;r++)for(const t of Object.keys(TYPES)){
  const k=r+":"+t, label=name(r,t), search=(label+" "+NOTES[r]+TN[t]).toLowerCase().replace(/\s/g,"");
  if((!state.favoriteOnly||favorites.includes(k))&&search.includes(q))items.push({r,t,k,label});
 }
 // Show all matching chord names in pages to keep the browser responsive.
 const total=items.length, pages=Math.max(1,Math.ceil(total/12));state.pageNum=Math.min(state.pageNum||0,pages-1);
 const slice=items.slice(state.pageNum*12,state.pageNum*12+12);
 el.innerHTML='<p class="tiny">'+total+' chords · page '+(state.pageNum+1)+' of '+pages+'</p><div class="grid">'+slice.map(o=>'<div class="card"><div class="cardtop"><span class="chordname">'+o.label+'</span><span class="badge">'+TN[o.t]+'</span></div>'+diagram(shapes(o.r,o.t)[0])+'<div class="row">'+btn("Learn","selectChord",o.k,"btn primary")+btn(favorites.includes(o.k)?"★":"☆","favorite",o.k,"btn star")+'</div></div>').join("")+'</div><div class="actionline">'+btn("← Previous","prevPage")+btn("Next →","nextPage")+'</div>';
}
function scaleChords(r,scale){
 const intervals=SCALES[scale];if(intervals.length!==7)return [];
 return intervals.map((n,i)=>{
  const tri=[0,2,4].map(d=>mod(intervals[(i+d)%7]-n)).sort((a,b)=>a-b);
  const t=Object.keys(TYPES).find(k=>TYPES[k].length===3&&TYPES[k].every((v,j)=>v===tri[j]));
  return {r:mod(r+n),t:t||"maj"};
 });
}
function containedChords(r,scale){
 const tones=SCALES[scale].map(n=>mod(r+n)), allowed=new Set(tones);
 const kinds=["maj","min","dim","aug","sus2","sus4","7","maj7","m7","m7b5"];
 return tones.flatMap(root=>kinds.filter(t=>TYPES[t].every(n=>allowed.has(mod(root+n)))).map(t=>({r:root,t})));
}
function board(r,scale){
 const tones=SCALES[scale].map(i=>mod(r+i)), X=f=>50+f*49,Y=i=>35+i*28;
 let s='<svg class="fretboard" viewBox="0 0 700 215" role="img" aria-label="Scale notes on guitar fretboard"><rect x="26" y="19" width="652" height="165" rx="9" fill="#e1e9db"/>';
 for(let f=0;f<=12;f++){let x=f===0?32:X(f)-24;s+='<line x1="'+x+'" x2="'+x+'" y1="20" y2="182" stroke="#82978b" stroke-width="'+(f===0?4:1.5)+'"/><text x="'+X(f)+'" y="205" font-size="12" text-anchor="middle" fill="#607477">'+f+'</text>'}
 for(let i=0;i<6;i++){s+='<line x1="30" x2="678" y1="'+Y(i)+'" y2="'+Y(i)+'" stroke="#82978b" stroke-width="'+(1+i*.35)+'"/><text x="15" y="'+(Y(i)+4)+'" font-size="12" text-anchor="middle" fill="#52665d">'+["e","B","G","D","A","E"][i]+'</text>';
  for(let f=0;f<=12;f++){let n=mod(OPEN[5-i]+f);if(tones.includes(n))s+='<circle cx="'+X(f)+'" cy="'+Y(i)+'" r="11" fill="'+(n===r?"#21594d":"#a8c987")+'"/><text x="'+X(f)+'" y="'+(Y(i)+4)+'" text-anchor="middle" font-size="10" fill="'+(n===r?"white":"#203a30")+'">'+NOTES[n]+'</text>'}
 }
 return s+'</svg>';
}
function scalesPage(){
 const r=state.scaleRoot,sc=state.scale, tones=SCALES[sc].map(i=>NOTES[mod(r+i)]), chords=scaleChords(r,sc), contained=containedChords(r,sc);
 return hero("02 / SCALE EXPLORER","Scales & harmony","See scale notes across the fretboard and discover the chords they produce.")+
 '<div class="panel controls">'+field("Root note","scaleRoot",rootOpts,r)+field("Scale","scale",Object.keys(SCALES).map(k=>[k,k]),sc)+'</div>'+
 '<div class="panel wide"><div class="over">FRETBOARD MAP</div><h2>'+NOTES[r]+' '+sc+'</h2><div class="pillrow">'+tones.map(n=>'<span class="notechip">'+n+'</span>').join("")+'</div><div class="scroll">'+board(r,sc)+'</div><p class="tiny">Dark markers show the root. Numbers indicate frets. The top line is the high E string.</p></div>'+
 section("Chords in this scale")+(chords.length?'<p class="desc">Triads built by stacking alternate scale notes.</p><div class="grid">'+chords.map((c,i)=>'<div class="card"><span class="badge">Degree '+(i+1)+'</span><h3 class="chordname">'+name(c.r,c.t)+'</h3>'+diagram(shapes(c.r,c.t)[0])+btn("Learn chord","selectChord",c.r+":"+c.t,"btn primary")+'</div>').join("")+'</div>':'<p class="desc">These chords use only notes from the selected scale.</p>')+
 section("Compatible chord colors")+'<div class="panel wide"><p class="desc">Chords whose notes all belong to this scale.</p><div class="pillrow">'+contained.map(c=>btn(name(c.r,c.t),"selectChord",c.r+":"+c.t,"pill")).join("")+'</div></div>';
}
function progression(){
 const f=FAMILIES[state.family],r=state.progRoot,scale=f.minor?"Natural minor":"Major",harm=scaleChords(r,scale);
 return f.degrees.map((d,i)=>{let c=harm[d];if(f.alter&&f.alter[i])c={r:mod(r+f.alter[i][0]),t:f.alter[i][1]};if(f.sevenths)c={r:c.r,t:"7"};if(f.qualities)c={r:c.r,t:f.qualities[i]};return c});
}
function progPage(){
 const f=FAMILIES[state.family],cs=progression();
 return hero("03 / PROGRESSIONS","Progression studio","Transpose familiar harmonic patterns and practice the chord changes.")+
 '<div class="panel controls">'+field("Key / root","progRoot",rootOpts,state.progRoot)+field("Pattern","family",FAMILIES.map((f,i)=>[i,f.name]),state.family)+'</div>'+
 '<div class="panel wide"><div class="over">HARMONIC PATTERN</div><h2>'+f.name+'</h2><div class="progress">'+f.roman+'</div><div class="pillrow">'+cs.map((c,i)=>btn(name(c.r,c.t),"selectChord",c.r+":"+c.t,"pill")).join("")+'</div><p class="desc">'+f.tip+'</p><div class="actionline">'+btn("Practice progression →","practice","","btn primary")+'</div></div>'+
 section("Songs to explore")+'<div class="panel wide"><ul class="songs">'+f.songs.map(s=>'<li>'+s+'</li>').join("")+'</ul><p class="tiny">Listening suggestions use similar harmonic ideas. Recordings may use different keys, voicings, substitutions or section lengths.</p></div>'+
 section("Progression collection")+'<div class="grid">'+FAMILIES.map((x,i)=>'<div class="card"><span class="badge">'+x.roman+'</span><h3>'+x.name+'</h3><div class="actionline">'+btn(i===state.family?"Selected":"Explore","chooseFamily",i)+'</div></div>').join("")+'</div>';
}
let timer=null, audioCtx=null;
function playNotes(midis,spread=true){
 try{
  audioCtx??=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==="suspended")audioCtx.resume();
  const now=audioCtx.currentTime;
  midis.forEach((m,i)=>{
   const t=now+(spread?i*.045:0),osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();
   osc.type="triangle";osc.frequency.value=440*Math.pow(2,(m-69)/12);filter.type="lowpass";filter.frequency.value=1800;
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.075,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+1.35);
   osc.connect(filter);filter.connect(gain);gain.connect(audioCtx.destination);osc.start(t);osc.stop(t+1.4);
  });
 }catch(e){console.warn("Audio unavailable",e)}
}
function hear(c,p=0){const a=shapes(c.r,c.t)[p];if(a)playNotes(a.flatMap((f,i)=>f<0?[]:[OPEN[i]+f]))}
function stop(){if(timer!==null)clearInterval(timer);timer=null;state.playing=false}
function practicePage(){
 const cs=progression(),f=FAMILIES[state.family];
 return hero("04 / PRACTICE ROOM","Practice room","Loop a progression at your own pace and follow the highlighted chord.")+
 '<div class="panel controls">'+field("Pattern","family",FAMILIES.map((f,i)=>[i,f.name]),state.family)+field("Root","progRoot",rootOpts,state.progRoot)+'<div class="field"><label for="tempo">Tempo (BPM)</label><input id="tempo" type="number" min="40" max="200" value="'+state.tempo+'"></div>'+btn(state.playing?"■ Stop":"▶ Start","togglePlay","","btn primary")+'</div>'+
 '<div class="panel wide"><div class="over">CURRENT LOOP</div><h2>'+f.name+'</h2><p class="desc">'+f.tip+'</p><div class="practicegrid" id="steps">'+cs.map((c,i)=>'<div class="step '+(i===state.beat?"current":"")+'"><span class="badge">Bar '+(i+1)+'</span><h3 class="chordname">'+name(c.r,c.t)+'</h3>'+diagram(shapes(c.r,c.t)[0])+btn("Hear","hearStep",i)+'</div>').join("")+'</div></div>'+
 '<div class="panel wide"><h2>Practice guide</h2><ol class="desc"><li>Place your fingers just behind each fret.</li><li>Pick each string slowly and check that it rings clearly.</li><li>Start the loop and change chords on the first beat of each bar.</li><li>Increase the tempo when the changes feel comfortable.</li></ol></div>';
}
function render(){
 stop();
 const pages=[["Chords","▦"],["Scales","♫"],["Progressions","⇄"],["Practice","◷"]];
 document.getElementById("nav").innerHTML=pages.map(([p,i])=>'<button class="'+(p===state.page?"active":"")+'" data-action="nav" data-value="'+p+'"><span class="navicon">'+i+'</span>'+p+'</button>').join("");
 document.getElementById("content").innerHTML=state.page==="Chords"?chordPage():state.page==="Scales"?scalesPage():state.page==="Progressions"?progPage():practicePage();
 if(state.page==="Chords")renderResults();
}
function highlight(){
 document.querySelectorAll(".step").forEach((el,i)=>el.classList.toggle("current",i===state.beat));
}
function startLoop(){
 if(state.playing){stop();document.querySelector('[data-action="togglePlay"]').textContent="▶ Start";return}
 state.playing=true;state.beat=0;const cs=progression();hear(cs[0]);highlight();
 document.querySelector('[data-action="togglePlay"]').textContent="■ Stop";
 timer=setInterval(()=>{state.beat=(state.beat+1)%cs.length;hear(cs[state.beat]);highlight()},240000/state.tempo);
}
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-action]");if(!b)return;
 const a=b.dataset.action,v=b.dataset.value;
 if(a==="nav"){state.page=v;state.beat=0;render()}
 else if(a==="hear")hear({r:state.root,t:state.type},state.position);
 else if(a==="favorite"){favorites=favorites.includes(v)?favorites.filter(x=>x!==v):[...favorites,v];save();render()}
 else if(a==="filter"){state.favoriteOnly=!state.favoriteOnly;state.pageNum=0;render()}
 else if(a==="selectChord"){const [r,t]=v.split(":");state.root=+r;state.type=t;state.position=0;state.page="Chords";render();window.scrollTo(0,0)}
 else if(a==="prevPage"||a==="nextPage"){state.pageNum=Math.max(0,(state.pageNum||0)+(a==="nextPage"?1:-1));renderResults()}
 else if(a==="chooseFamily"){state.family=+v;render()}
 else if(a==="practice"){state.page="Practice";state.beat=0;render();window.scrollTo(0,0)}
 else if(a==="togglePlay")startLoop();
 else if(a==="hearStep")hear(progression()[+v]);
});
document.addEventListener("change",e=>{
 const id=e.target.id,v=e.target.value;
 if(id==="root"){state.root=+v;state.position=0}
 else if(id==="type"){state.type=v;state.position=0}
 else if(id==="position")state.position=+v;
 else if(id==="scaleRoot")state.scaleRoot=+v;
 else if(id==="scale")state.scale=v;
 else if(id==="progRoot"){state.progRoot=+v;state.beat=0}
 else if(id==="family"){state.family=+v;state.beat=0}
 else if(id==="tempo"){state.tempo=Math.min(200,Math.max(40,Number(v)||80));e.target.value=state.tempo;if(state.playing){stop();startLoop()}return}
 else return;
 render();
});
document.addEventListener("input",e=>{if(e.target.id==="query"){state.query=e.target.value;state.pageNum=0;renderResults()}});
render();

