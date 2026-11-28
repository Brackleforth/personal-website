/* randomize.js: Randomize, Randomize All, its options dialog and locks, and the style controls.
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
let dropDrums=false;
function randomize(){
 pushUndo();st.drums=new Map();dropDrums=false
 const prev=R.start;
 randomizeStructure();
 const t=chordTones(st.chords[0]);
 if(prev!="r"&&t.length&&!t.includes(+prev))R.start=String(nearest(t,+prev));
 startSig="";refreshStart();
 st.orn=[];st.notes.clear();st.vel=new Map();st.sub={};R.log=[];R.meta=new Map();R.riff=null;R.bassHi=null;R.harm=new Set();
 let msg,bnote="",warn="";
 if(R.mode=="block")msg=generateBlock();
 else{
  R.riff=(R.mode=="riff"||($("rbass").checked&&R.bass=="rifflock")||($("rharm").checked&&/lock/.test($("rharmn").value)))?buildRiffPlan():null;
  if($("rbass").checked){const ar=bassArea();
   if(ar.bh==null)warn=`Warning: no bass line was made. With this range, ${ar.why}, which would leave the melody less than an octave. Widen the range or shorten the bass run.`;
   else{const sh=generateBass(R.bass,st.low,ar.bh);R.bassHi=ar.bh;RANGE={lo:ar.bh+1,hi:st.high};bnote=`, bass: ${$("rbmode").querySelector('[aria-pressed="true"]').textContent}`;
    if(sh)warn=`Warning: the bass run was shortened to ${sh} notes because that is all that fits in the bass area.`}}
  const melLo=R.bassHi!=null?R.bassHi+1:st.low;
  RANGE={lo:melLo,hi:st.high};
  let bassDirs=null;
  if(R.bassHi!=null&&["walk","active"].includes(R.bass)){bassDirs=new Map();let prev=null;for(const [k] of [...st.notes].sort((a,b)=>+a[0].split(":")[0]-+b[0].split(":")[0])){const [u,m]=k.split(":").map(Number);if(m>R.bassHi)continue;if(prev!=null&&m!=prev)bassDirs.set(u,m>prev?1:-1);prev=m}}
  try{msg=R.mode=="riff"?generateRiff():R.mode=="bebop"?generateBebop():R.mode=="aria"||R.mode=="raag"||R.mode=="tori"?generateAria(R.mode=="raag"):generate(null,{bassDirs})}finally{RANGE=null}
  if($("rharm").checked){const hn=generateHarmony($("rharmn").value,R.bassHi!=null?R.bassHi:st.low-1);bnote+=`, harmony: ${hn} notes`;snipMelody(+$("gsnip").value/100);if(!hn)warn+=(warn?" ":"")+"Warning: no harmony fit under the melody in this range."}
  if(bnote)msg=msg.replace(/\.$/,bnote+".")}
 if(warn)msg=warn+" "+msg;$("rmsg").classList.toggle("warn",!!warn);
 if($("rchords").checked&&lastCad)msg=msg.replace(/\.$/,`, ${lastCad} cadence.`);
 if(R.mode!="block"){const k=placeOrnaments(+$("gorn").value/100);const hc=copyOrnToHarmony(+$("ghcopy").value/100);if(k)msg=msg.replace(/\.$/,`, ${k} ${k==1?"ornament":"ornaments"}${hc?" ("+hc+" copied to harmony)":""}.`);msg=msg.replace(/\.$/,`, syncopation ${syncIndex()}%.`)}
 if($("rdrums").checked){st.drums=new Map();const dn=generateDrums();msg=msg.replace(/\.$/,`, drums: ${dn} hits.`)}
 draw();$("rmsg").textContent=msg}
function rhint(){$("rhint").textContent=R.mode=="tori"?"Tori: Aria phrasing for the Korean tori and jo modes. The roll marks the center, final, principal and passing tones where a source records them, and the selected reading of each (the first unless you choose another on the card) shapes the melody: principal and final tones are favoured, the final ends phrases, passing tones fall mostly on weak beats. Scales without tori data use plain Aria phrasing.":R.mode=="bebop"?"Bebop: running eighth notes. Chord tones fall on the beats and the notes between them are scale notes (the bebop scale's added passing tone makes this work), chromatic approaches, arpeggio fragments or blue notes. Phrases may start with an off-beat pickup, change direction, and end on a held or short chord tone followed by a gap. Leap chance sets how often arpeggio notes are used. Best with the bebop scales.":R.mode=="raag"?"Raag: the Aria phrasing, weighted by the scale's raga data. The main and second notes are favored, frequent notes are used often, rare notes are skipped or only touched, phrases rest on the rest notes, and the ascent and descent can follow their own note lists. A scale with no raga data uses the default weighting: tonic and fifth favored, all other notes equal. Scales with raga data are marked in the Scale menu.":R.mode=="riff"?"Riff: a rhythm made of groups of steps (for example 3+3+2) repeats in a cycle that need not match the bar. Most hits sit on the chord root, the first hit of each group is accented, and the cycle changes a little each time it repeats. The Riff sliders control it.":R.mode=="aria"?"Aria: a melody shaped like a sung line. It stays inside a comfortable window of the range, moves mostly by step, answers leaps by turning back, puts chord tones on strong beats, and builds phrases that rise to one high point, land on a stable note and breathe. Later phrases echo the first one. The Aria sliders control it.":R.mode=="block"?"Block: every visible chord tone of each chord becomes one long note spanning the whole chord. The sliders and note-style options are not used.":R.mode=="arp"?"Arpeggio: chord tones only, leaps are more likely and rests less likely.":"Melody: mostly stepwise through the scale (going up uses the ascending notes, going down the descending ones). Each new chord starts on one of its chord tones."}
$("rgo").onclick=randomize;
/* Randomize All - Heavy: random key, scale, time signature, length, range and every generator setting, then the same as Generate */
/* Randomize All options, card locks and the scale filter live in localStorage (not in projects or variation items) */
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const RA=Object.assign({key:true,scale:true,ts:true,len:true,range:true,tuning:true},lsGet("sg-raopt",{})),RAOFF=new Set(lsGet("sg-raoff",[])),LOCKED=new Set(lsGet("sg-locks",[]));
const skey=i=>SCALES[i].category+"|"+SCALES[i].name;
function lockSnap(){const S=[];document.querySelectorAll('.gcard[data-locked="1"]').forEach(c=>{c.querySelectorAll("input[id],select[id]").forEach(e=>S.push({e,v:e.type=="checkbox"?e.checked:e.value}));c.querySelectorAll(".seg").forEach(sg=>{const b=sg.querySelector('button[aria-pressed="true"]');if(b)S.push({b})})});return {S,start:R.start}}
function lockRestore(sn){if(!sn.S.length)return;for(const x of sn.S){if(x.b){if(x.b.getAttribute("aria-pressed")!="true")x.b.click();continue}
 const e=x.e,cur=e.type=="checkbox"?e.checked:e.value;if(cur===x.v)continue;if(e.type=="checkbox")e.checked=x.v;else e.value=x.v;e.dispatchEvent(new Event(e.type=="range"?"input":"change",{bubbles:true}))}
 R.start=sn.start}
document.querySelectorAll(".gcard").forEach(c=>{const nm=c.querySelector("h4").textContent,b=document.createElement("button");b.type="button";b.className="lockbtn";
 const set=()=>{const on=LOCKED.has(nm);c.dataset.locked=on?"1":"0";b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",(on?"Unlock ":"Lock ")+nm+" settings");b.title=on?"Locked: Randomize All leaves these settings as they are. Click to unlock.":"Click to lock these settings so Randomize All leaves them as they are.";
  b.innerHTML=on?'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/></svg>'};
 b.onclick=()=>{LOCKED.has(nm)?LOCKED.delete(nm):LOCKED.add(nm);lsSet("sg-locks",[...LOCKED]);set()};set();c.appendChild(b)});
function closeRaOpt(){const d=$("raoptd");if(d)d.hidden=true;$("raopt").focus()}
function openRaOpt(){
 let d=$("raoptd");
 if(!d){d=document.createElement("div");d.id="raoptd";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-labelledby","raopth");document.body.appendChild(d);
  d.addEventListener("click",e=>{if(e.target===d)closeRaOpt()});
  document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!d.hidden){e.preventDefault();closeRaOpt()}});
  const item=i=>SCALES[i].noRandom?`<label><input type="checkbox" data-i="${i}" disabled> ${SCALES[i].name} <small>(never picked)</small></label>`:`<label><input type="checkbox" data-i="${i}"${RAOFF.has(skey(i))?"":" checked"}> ${SCALES[i].name}</label>`;
  const grp=(t,inner)=>`<details><summary><label><input type="checkbox" data-grp> ${t}</label><span class="n"></span></summary>${inner}</details>`;
  const tree=GROUPS.map((g,gi)=>regionHead(gi,"rah")+(g.subs?grp(g.name,g.cats.map(ci=>grp(CATS[ci].sub,`<div class="items">${CATS[ci].items.map(item).join("")}</div>`)).join("")):grp(g.name,`<div class="items">${CATS[g.cats[0]].items.map(item).join("")}</div>`))).join("");
  const opts=[["key","Key"],["scale","Scale"],["ts","Time signature"],["len","Length"],["range","Range"],["tuning","Tuning and detune"]];
  d.innerHTML=`<div class="box"><h3 id="raopth">Randomize All options</h3><fieldset><legend>Change these each time</legend>${opts.map(([k,t])=>`<label><input type="checkbox" data-ra="${k}"${RA[k]?" checked":""}> ${t}</label>`).join("")}</fieldset>
<div class="rahead"><b>Scales it may pick</b><span id="racount"></span><button type="button" id="raall">All</button><button type="button" id="ranone">None</button><input type="search" id="rasearch" placeholder="Filter the list" aria-label="Filter the scale list"></div><div id="ratree">${tree}</div>
<div class="btns"><button type="button" class="pri" id="raclose">Done</button></div></div>`;
  const tr=$("ratree"),refresh=()=>{
   tr.querySelectorAll("input[data-grp]").forEach(g=>{const it=[...g.closest("details").querySelectorAll("input[data-i]:not(:disabled)")],n=it.filter(x=>x.checked).length;g.checked=n==it.length;g.indeterminate=n>0&&n<it.length;g.closest("summary").querySelector(".n").textContent=`${n} of ${it.length}`});
   const all=[...tr.querySelectorAll("input[data-i]:not(:disabled)")];$("racount").textContent=`${all.filter(x=>x.checked).length} of ${all.length} allowed`;lsSet("sg-raoff",[...RAOFF])};
  const setI=(x,on)=>{if(x.disabled)return;x.checked=on;const k=skey(+x.dataset.i);on?RAOFF.delete(k):RAOFF.add(k)};
  tr.addEventListener("change",e=>{const t=e.target;if(t.dataset.i!==undefined)setI(t,t.checked);else if(t.dataset.grp!==undefined)t.closest("details").querySelectorAll("input[data-i]").forEach(x=>{if(!x.closest("label").hidden)setI(x,t.checked)});refresh()});
  $("raall").onclick=()=>{tr.querySelectorAll("input[data-i]").forEach(x=>{if(!x.closest("label").hidden)setI(x,true)});refresh()};
  $("ranone").onclick=()=>{tr.querySelectorAll("input[data-i]").forEach(x=>{if(!x.closest("label").hidden)setI(x,false)});refresh()};
  $("rasearch").oninput=e=>{const w=sNorm(e.target.value).split(/\s+/).filter(Boolean);
   tr.querySelectorAll("label:has(input[data-i])").forEach(l=>{const i=+l.querySelector("input").dataset.i;l.hidden=!!w.length&&!w.every(x=>sNorm(SCALES[i].name+" "+SCALES[i].category).includes(x))});
   tr.querySelectorAll("details").forEach(dt=>{const any=[...dt.querySelectorAll("label:has(input[data-i])")].some(l=>!l.hidden);dt.hidden=!any;if(w.length)dt.open=any})};
  d.querySelectorAll("input[data-ra]").forEach(x=>x.onchange=()=>{RA[x.dataset.ra]=x.checked;lsSet("sg-raopt",RA)});
  $("raclose").onclick=closeRaOpt;refresh()}
 d.hidden=false;$("raclose").focus()}
function randomizeHeavy(light,keepTuning){
 const snap=lockSnap();
 const fire=(el,t)=>el.dispatchEvent(new Event(t,{bubbles:true})),chk=(id,v)=>{const e=$(id);if(e.disabled&&!v)return;e.checked=v;fire(e,"change")},
  sld=(id,a,b)=>{const e=$(id);e.value=String(Math.round(rnd(a,b)/5)*5);fire(e,"input")},coin=p=>Math.random()<p;
 /* key, scale, time signature, length, range */
 let note="";
 if(RA.key){$("tonic").value=String(rnd(0,11));fire($("tonic"),"change")}
 if(RA.scale){const pool=[...SCALES.keys()].filter(i=>!RAOFF.has(skey(i))&&!SCALES[i].noRandom);if(pool.length)st.scale=pick(pool);else note=" Every scale is filtered out, so the scale was kept."}
 scaleLabel();renderScale();buildPole();runState();blueState();
 let ts=$("ts").value,rg=null;
 if(RA.ts){const TS=["4/4","3/4","2/4","6/4","5/4","5/8","6/8","7/8","9/8","12/8","13/8","15/8","17/16","19/16","21/16","23/16"];ts=pick(TS);$("ts").value=ts;fire($("ts"),"input")}
 if(RA.len){st.measures=[4,8,16][wpick([.5,.35,.15])];[...$("meas").children].forEach(x=>x.setAttribute("aria-pressed",+x.dataset.v==st.measures));sync();draw()}
 if(RA.range){rg=pick(RANGES);st.low=rg[2];st.high=rg[3];rcustom=false;lockRange();sync();draw()}
 /* the Heavy and Light buttons also set the tuning: the scale's recommended tuning and its detune, otherwise 12-TET with no detune (the bank keeps whatever tuning is set) */
 if(!keepTuning&&RA.tuning){const sc=SCALES[st.scale],rt=sc.tuning&&TUNINGS.find(x=>x.id==sc.tuning)||TUNINGS.find(x=>x.id=="et");
  setTuning(rt.id);setDetune(rt.detune!==undefined?rt.detune:0);lastAutoDet=rt.detune!==undefined?rt.detune:null}
 /* structure, style and the note options */
 chk("rcount",coin(.5));chk("rchords",coin(.5));
 const hasT=!!SCALES[st.scale].tori,mode0=(hasT?["melody","aria","arp","riff","tori"]:["melody","aria","arp","riff"])[wpick(hasT?[.25,.2,.15,.2,.2]:[.3,.25,.2,.25])];$("rmode").querySelector(`[data-m="${mode0}"]`).click();lockRestore(snap);const mode=R.mode;
 chk("rlong",coin(.7));chk("rforce",coin(.4));chk("rpat",coin(.4));$("rdiv").value=pick(["2","4","either"]);
 R.start="r";
 const bassOn=mode!="block"&&coin(.55);chk("rbass",bassOn);
 if(bassOn){{const bb=[...$("rbmode").querySelectorAll("button")];bb[rnd(0,bb.length-1)].click()};const g=$("gbrun");g.value=String(rnd(2,+g.max));fire(g,"input")}
 chk("rharm",mode!="block"&&coin(.45));$("rharmn").value=pick(["1","2","1lock","2lock","1par","1con","2con"]);
 chk("rblue",!$("rblue").disabled);
 const dv=[coin(.6),coin(.5),coin(.6)];if(!dv.some(Boolean))dv[rnd(0,2)]=true;["gdiv2","gdiv3","gdiv4"].forEach((id,i)=>$(id).checked=dv[i]);
 /* every slider */
 sld("gleap",0,70);sld("grest",0,45);sld("glong",0,80);sld("gdur",0,100);sld("gsplit",0,60);sld("gtie",0,60);sld("gcontra",0,100);sld("ghcopy",0,50);sld("gsnip",0,50);sld("gsync",0,60);sld("grsync",0,70);sld("grdens",30,90);sld("grrest",0,30);sld("grpitch",0,60);sld("grmut",0,40);sld("gracc",20,100);$("grcycle").value=String(rnd(3,16));fire($("grcycle"),"input");$("rrsteps").value=pick(["auto","auto","2","3","4"]);sld("ghskip",0,50);sld("ghdrop",0,50);sld("gorn",0,60);sld("gamot",20,90);sld("gabr",40,100);sld("gawin",30,90);$("raphr").value=pick(["auto","1","2","4"]);sld("gsdom",0,60);sld("gspre",0,60);sld("gprog",30,100);$("rcad").value=pick(["auto","auto","perfect","plagal","deceptive","half","none"]);chk("rdrums",coin(.6));$("rdstyle").value=pick(["rock","half","four","break","djent","cuban"]);$("rdlock").checked=coin(.3);sld("gdhat",20,100);sld("gdghost",0,50);sld("gdsync",0,60);sld("gdfill",0,70);
 lockRestore(snap);modeState();
 dropDrums=!$("rdrums").checked;
 try{randomize()}finally{dropDrums=false}
 const sc=SCALES[st.scale].name,rm=$("rmsg").textContent;
 const lk=[...LOCKED].filter(n=>[...document.querySelectorAll(".gcard")].some(c=>c.querySelector("h4").textContent==n));
 $("rmsg").textContent=`Randomized all: ${NOTE[st.tonic]} ${sc}${RA.ts?", "+ts:""}${RA.len?", "+st.measures+" measures":""}${rg?", "+rg[1]+" range":""}.${note}${lk.length?" Locked: "+lk.join(", ")+".":""} ${rm}`}
$("rall").onclick=()=>randomizeHeavy(false);$("raopt").onclick=openRaOpt;
$("rstart").onchange=e=>{R.start=e.target.value};
$("grcycle").oninput=()=>{$("o-grcycle").textContent=$("grcycle").value};
(()=>{for(const [sel,box,key] of [["rmodesel","rmode","m"],["rbmodesel","rbmode","b"]]){const e=$(sel);[...$(box).children].forEach(b=>{const o=document.createElement("option");o.value=b.dataset[key];o.textContent=b.textContent;if(b.title)o.title=b.title;e.appendChild(o)});e.onchange=()=>$(box).querySelector(`[data-${key}="${e.value}"]`).click()}})();
function selSync(){const m=$("rmodesel"),b=$("rbmodesel");m.value=R.mode;b.value=R.bass;b.disabled=$("rbmode").children[0].disabled}
$("rbmode").onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;R.bass=b.dataset.b;[...$("rbmode").children].forEach(x=>x.setAttribute("aria-pressed",x==b));runState();modeState()};
$("gbrun").oninput=()=>{$("o-brun").textContent=$("gbrun").value};
$("rblue").onchange=()=>draw();
$("rharm").onchange=()=>modeState();
$("rbass").onchange=()=>{modeState();runState()};
$("rmode").onclick=e=>{const b=e.target.closest("button");if(!b)return;R.mode=b.dataset.m;[...$("rmode").children].forEach(x=>x.setAttribute("aria-pressed",x==b));rhint();modeState();if(window.draw)draw()};
for(const [g,o] of [["gsync","o-gsync"],["grsync","o-grsync"],["grdens","o-grdens"],["grrest","o-grrest"],["grpitch","o-grpitch"],["grmut","o-grmut"],["gracc","o-gracc"],["gleap","o-leap"],["grest","o-rest"],["glong","o-long"],["gdur","o-dur"],["gsplit","o-split"],["gtie","o-tie"],["ghcopy","o-hcopy"],["gsnip","o-snip"],["ghskip","o-hskip"],["ghdrop","o-hdrop"],["gcontra","o-contra"],["gorn","o-orn"],["gdhat","o-dhat"],["gdghost","o-dghost"],["gdsync","o-dsync"],["gdfill","o-dfill"],["gamot","o-amot"],["gabr","o-abr"],["gawin","o-awin"],["gsdom","o-sdom"],["gprog","o-prog"],["gspre","o-spre"]])$(g).oninput=e=>{$(o).textContent=e.target.value+"%"};
/* Block mode ignores the sliders and note-style options; grey them out */
function modeState(){
 const blk=R.mode=="block",long=$("rlong").checked,pat=$("rpat").checked;
 const set=(id,dis)=>{const e=$(id);e.disabled=dis;e.parentElement.classList.toggle("off",dis)};
 set("gorn",blk);set("gleap",blk);set("grest",blk);set("glong",blk||!long);set("gdur",blk||!long);
 set("gsplit",blk);set("gtie",blk);set("ghcopy",blk||!$("rharm").checked);set("gsnip",blk||!$("rharm").checked);set("ghskip",blk||!$("rharm").checked);set("ghdrop",blk||!$("rharm").checked);set("rharm",blk);$("rharmn").disabled=blk||!$("rharm").checked;set("gcontra",blk||!$("rbass").checked||!["walk","active"].includes(R.bass));set("rbass",blk);[...$("rbmode").children].forEach(b=>b.disabled=blk||!$("rbass").checked);$("rbmode").classList.toggle("off",blk||!$("rbass").checked);$("divrow").classList.toggle("off",blk);["gdiv2","gdiv3","gdiv4"].forEach(i=>$(i).disabled=blk);set("rlong",blk);set("rforce",blk);set("rpat",blk);set("rdiv",blk||!pat);set("rstart",blk);
 const rf=R.mode=="riff";
 for(const id of["gleap","grest","glong","gdur","gsplit","gtie","gcontra","rlong","rforce","rpat","rdiv","rstart"])if(rf)set(id,true);
 if(rf)["gdiv2","gdiv3","gdiv4"].forEach(i=>$(i).disabled=true);
 for(const id of["grcycle","grdens","grrest","grpitch","grmut","gracc","grsync"])set(id,!rf);set("gsync",blk||rf);$("rrsteps").disabled=!rf;$("rrsteps").parentElement.classList.toggle("off",!rf);
 set("gprog",!$("rchords").checked);set("rcad",!$("rchords").checked);
 {const pa=preAvail();set("gspre",!$("rchords").checked||!pa);$("gspre").title=pa?"":"This scale has no V chord or already contains these chords, or this tuning has no perfect fifth and half steps for them to work with"}
 {const sd=domAvail();set("gsdom",!$("rchords").checked||!sd);$("gsdom").title=sd?"":"This scale has no chord that can take a secondary dominant, or this tuning has no perfect fifth, major third and minor seventh for one"}
 {const dr=$("rdrums").checked;for(const id of["rdstyle","gdhat","gdghost","gdsync","gdfill","rdlock"])set(id,!dr)}
 {const ar=R.mode=="aria"||R.mode=="raag"||R.mode=="tori";$("aricard").querySelector("h4").textContent=R.mode=="raag"?"Raag":R.mode=="tori"?"Tori":"Aria";$("toricard").hidden=R.mode!="tori";if(ar)for(const id of["rforce","rpat","rdiv","gcontra","gsync"])set(id,true);$("aricard").hidden=!ar}
 if(R.mode=="bebop"){for(const id of["rpat","rdiv","gcontra","gsync","gsplit","gtie","gdur"])set(id,true);["gdiv2","gdiv3","gdiv4"].forEach(i=>$(i).disabled=true)}
 $("riffcard").hidden=!rf;selSync();if(window.runState)runState()}
runState();$("rdrums").onchange=modeState;$("rchords").onchange=modeState;$("rlong").onchange=modeState;$("rpat").onchange=modeState;modeState();window.__modeReady=true;rhint();
