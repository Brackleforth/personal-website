/* bank.js: Variations bank.
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
/* ===== variations bank: every variation is a full project snapshot ===== */
const ADJ=["Hollow","Burning","Silent","Crooked","Velvet","Iron","Pale","Restless","Fractured","Gilded","Distant","Brittle","Hungry","Molten","Quiet","Shattered","Drifting","Ashen","Violet","Feral","Ancient","Glass","Slow","Neon","Rusted","Bitter","Weightless","Hidden","Scarlet","Endless"];
const NOUN=["Cascade","Orbit","Harbor","Engine","Mirror","Garden","Signal","Tide","Cathedral","Lantern","Horizon","Machine","Echo","Canyon","Ritual","Compass","Furnace","Archive","Meadow","Circuit","Monolith","Current","Threshold","Avalanche","Fortress","Pilgrim","Ember","Labyrinth","Static","Orchard"];
const songName=()=>pick(ADJ)+" "+pick(NOUN);
function genCtl(){const o={};document.querySelectorAll(".randbox input[id],.randbox select[id]").forEach(e=>{o[e.id]=e.type=="checkbox"?e.checked:e.value});return {o,mode:R.mode,bass:R.bass}}
function setGenCtl(s){
 R.bass=s.bass;R.runFam=/chord/.test(s.bass)?"c":"s";[...$("rbmode").children].forEach(x=>x.setAttribute("aria-pressed",x.dataset.b==s.bass));
 $("rmode").querySelector(`[data-m="${s.mode}"]`).click();
 runState();
 for(const id in s.o){const e=$(id);if(!e||id=="gbrun")continue;if(e.type=="checkbox")e.checked=s.o[id];else e.value=s.o[id]}
 $("gbrun").value=s.o.gbrun;
 for(const id of["gleap","grest","glong","gdur","gsplit","gtie","gcontra","ghcopy","gsnip","ghskip","ghdrop","gorn","gdhat","gdghost","gdsync","gdfill","gamot","gabr","gawin","gsdom","gspre","gprog","gbrun","gsync","grsync","grcycle","grdens","grrest","grpitch","grmut","gracc"]){const e=$(id);if(e)e.dispatchEvent(new Event("input"))}
 modeState();runState();blueState()}
function keepUndo(f){const u=[...U.undo],r=[...U.redo];try{return f()}finally{U.undo.length=0;U.undo.push(...u);U.redo.length=0;U.redo.push(...r);undoState()}}
function bankSnapItem(name,fav){const snap=projectData();return {id:++BANK.seq,name:name||songName(),fav:!!fav,snap,sum:`${NOTE[snap.tonic]} ${snap.scale} · ${snap.num}/${snap.den} · ${snap.measures} measures`}}
const snapKey=s=>JSON.stringify(s);
function makeOne(method){
 if(method=="current")randomize();else randomizeHeavy(false,true);
 const it=bankSnapItem();BANK.items.push(it);return it}
function bankTrim(){while(BANK.items.length>100){const i=BANK.items.findIndex(x=>!x.fav);if(i<0)break;BANK.items.splice(i,1)}}
function bankMake(){
 const n=+$("bn").value,method=$("bmethod").value,orig=projectData(),ctl=genCtl();
 keepUndo(()=>{try{for(let i=0;i<n;i++)makeOne(method)}finally{loadProject(orig);setGenCtl(ctl)}});
 BANK.loaded=snapKey(projectData());bankTrim();bankRender();$("bmsg").textContent=`Made ${n} variations. Your sketch and settings are unchanged.`}
function bankLoad(it,quiet){
 /* keep an unsaved sketch: if it matches nothing in the bank, store it first */
 if(st.notes.size&&snapKey(projectData())!=BANK.loaded&&!BANK.items.some(x=>snapKey(x.snap)==snapKey(projectData()))){const s=bankSnapItem("Sketch before loading",true);BANK.items.unshift(s)}
 keepUndo(()=>loadProject(it.snap));BANK.loaded=snapKey(projectData());BANK.cur=it.id;draw();bankRender();
 if(!quiet)$("bmsg").textContent=`Loaded "${it.name}" into the piano roll.`}
function thumb(cv,s){
 const w=cv.width=300,h=cv.height=112,x=cv.getContext("2d");x.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--black")||"#222";x.fillRect(0,0,w,h);
 const cols=s.num*s.measures*UN,n=s.high-s.low+1,hs=new Set(s.harm||[]);if(!n)return;
 for(const nt of s.notes){if(nt.midi<s.low||nt.midi>s.high)continue;
  const k=nt.u+":"+nt.midi;x.fillStyle=s.bassHi!=null&&nt.midi<=s.bassHi?"#6c8ebf":hs.has(k)?"#4fb3a5":"#e83e8c";
  x.fillRect(nt.u/cols*w,h-(nt.midi-s.low+1)/n*h,Math.max(2,nt.len/cols*w-1),Math.max(2,h/n))}
 x.fillStyle="#1e88e5";for(const o of s.orn){if(o.midi<s.low||o.midi>s.high)continue;x.fillRect(o.u/cols*w,h-(o.midi-s.low+1)/n*h,Math.max(2,o.len/cols*w-1),Math.max(2,h/n))}}
function bankRender(){
 const box=$("bank"),only=$("bfavonly").checked,list=BANK.items.filter(x=>!only||x.fav);
 box.innerHTML=list.length?list.map(x=>`<div class="vcard${x.id==BANK.cur?" cur":""}" data-id="${x.id}"><canvas aria-hidden="true"></canvas><div class="vn">${x.name}</div><div class="vs">${x.sum}</div><div class="vb"><button data-a="play">&#9654; Play</button><button data-a="load">Load</button><button data-a="exp">Export</button><button data-a="fav" class="fav" aria-pressed="${x.fav}" title="Star">${x.fav?"&#9733; Starred":"&#9734; Star"}</button><button data-a="del" title="Remove">&times;</button></div></div>`).join(""):'<p class="sub">No variations yet. Press "Make variations".</p>';
 box.querySelectorAll(".vcard").forEach(c=>thumb(c.querySelector("canvas"),BANK.items.find(x=>x.id==+c.dataset.id).snap))}
$("bank").onclick=async e=>{const b=e.target.closest("button[data-a]");if(!b)return;const id=+b.closest(".vcard").dataset.id,it=BANK.items.find(x=>x.id==id);if(!it)return;
 const a=b.dataset.a;
 if(a=="fav"){it.fav=!it.fav;bankRender()}
 else if(a=="del"){BANK.items=BANK.items.filter(x=>x!==it);bankRender()}
 else if(a=="load")bankLoad(it);
 else if(a=="play"){BANK.auto=false;if(playing)stopPlay();bankLoad(it,true);startPlay();$("bmsg").textContent=`Playing "${it.name}".`}
 else if(a=="exp"){bankLoad(it,true);await exportMidi()}};
$("bmake").onclick=bankMake;
$("bfavonly").onchange=bankRender;
$("bclear").onclick=()=>{BANK.items=BANK.items.filter(x=>x.fav);bankRender();$("bmsg").textContent="Cleared the unstarred variations."};
/* Clear removes everything, starred included, so it asks for a second press */
let clearT=0;
$("bclearall").onclick=()=>{const b=$("bclearall");
 if(!clearT){const n=BANK.items.filter(x=>x.fav).length;b.textContent=n?`Press again: clear all (${n} starred)`:"Press again to clear all";clearT=setTimeout(()=>{clearT=0;b.textContent="Clear"},4000);return}
 clearTimeout(clearT);clearT=0;b.textContent="Clear";BANK.items=[];BANK.cur=null;bankRender();$("bmsg").textContent="Cleared the whole bank."};
function bankAdvance(){
 BANK.pos++;
 if(BANK.pos<BANK.queue.length){const it=BANK.queue[BANK.pos];stopPlay();bankLoad(it,true);startPlay();return}
 if($("bendless").checked){stopPlay();const it=keepUndo(()=>makeOne($("bmethod").value));bankTrim();BANK.queue.push(it);BANK.cur=it.id;BANK.loaded=snapKey(projectData());draw();bankRender();startPlay();return}
 BANK.auto=false;stopPlay();bankRender();$("bplayall").innerHTML="&#9654; Play through";$("bmsg").textContent="Reached the end of the list."}
$("bplayall").onclick=()=>{
 if(BANK.auto){BANK.auto=false;stopPlay();$("bplayall").innerHTML="&#9654; Play through";bankRender();return}
 const q=BANK.items.filter(x=>!$("bfavonly").checked||x.fav);
 if(!q.length&&!$("bendless").checked){$("bmsg").textContent="Make some variations first.";return}
 BANK.queue=q;BANK.pos=-1;BANK.auto=true;$("bplayall").innerHTML="&#9632; Stop";if(playing)stopPlay();bankAdvance()};
$("bexp").onclick=()=>{
 const fav=BANK.items.filter(x=>x.fav);if(!fav.length){$("bmsg").textContent="Star some variations first.";return}
 const orig=projectData(),files=[],used=new Set();
 keepUndo(()=>{try{for(const it of fav){loadProject(it.snap);const r=buildMidi();if(!r)continue;let f=it.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"variation",k=f,i=2;while(used.has(k))k=f+"-"+i++;used.add(k);files.push([k+".mid",r.bytes])}}finally{loadProject(orig)}});
 BANK.loaded=snapKey(projectData());draw();
 if(!files.length){$("bmsg").textContent="Nothing to export in the starred variations.";return}
 saveFile("scale-grid-starred.zip",zipMany(files),$("bmsg"),`Saved scale-grid-starred.zip with ${files.length} MIDI files.`)};
$("bsave").onclick=()=>{if(!BANK.items.length){$("bmsg").textContent="The bank is empty.";return}
 const text=JSON.stringify({app:"scale-grid-bank",version:1,items:BANK.items.map(x=>({name:x.name,fav:x.fav,snap:x.snap}))});
 saveFile("scale-grid-bank.json",new TextEncoder().encode(text),$("bmsg"),`Saved scale-grid-bank.json with ${BANK.items.length} variations.`)};
$("bload").onclick=()=>$("bfile").click();
$("bfile").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
 try{const d=JSON.parse(await f.text());if(!d||d.app!="scale-grid-bank"||!Array.isArray(d.items))throw new Error("This is not a Scale Grid bank file.");
  /* each snapshot is checked by loading it, then the current sketch is put back */
  const orig=projectData(),ctl=genCtl();let ok=0;const add=[];
  keepUndo(()=>{try{for(const it of d.items){try{loadProject(it.snap);const s=bankSnapItem(String(it.name||songName()).slice(0,60),!!it.fav);add.push(s);ok++}catch(_){}}}finally{loadProject(orig);setGenCtl(ctl)}});
  BANK.items.push(...add);BANK.loaded=snapKey(projectData());bankTrim();bankRender();$("bmsg").textContent=`Loaded ${ok} of ${d.items.length} variations from ${f.name}.`}
 catch(err){$("bmsg").textContent="Could not load: "+(err&&err.message||"unreadable file")}};
bankRender();
/* first render, after all files have loaded */
APP_READY=true;renderScale();sync();buildPole();draw();
