/* export.js: MIDI and Scala export, project save and load.
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
/* MIDI export (format 0, 480 ticks per quarter note) */
function vlq(v){const b=[v&127];while(v>>=7)b.unshift((v&127)|128);return b}
function buildMidi(){
 const n=st.high-st.low+1,cols=st.num*st.measures,cell=Math.round(1920/st.den),evT=[[],[],[],[]],CH=[1,2,3,4,5,6,7,8,10,11,12,13,14,15];let nn=0,ci=0,no=0;
 const trk=s=>R.bassHi!=null&&s.m<=R.bassHi?2:R.harm.has(s.k)?1:0;
 const noteEv=(m,t0,t1,ev,vel)=>{if(m<0||m>127||t1<=t0)return;ev.push([t0,2,[0x90,m,vel||90]],[t1,0,[0x80,m,64]]);nn++};
 const segs=segments().filter(s=>s.c<cols*UN&&s.m>=st.low&&s.m<st.low+n).map(s=>({s,t0:Math.round(s.c*cell/UN),t1:Math.round((s.c+Math.min(s.L,cols*UN-s.c))*cell/UN)}));
 const one=$("onech").checked,det=DET,dsm=det/100;
 for(const q of segs){
  const {s,t0,t1}=q,ev=evT[trk(s)],vel=st.vel.get(s.k)||90;
  if(s.g==null){noteEv(s.m,t0,t1,ev,vel);continue}
  const rg=resolveGam(s.g,s.m),k=(t1-t0)/rg.len;no++;
  if(rg.bends.length){
   const R=Math.min(24,Math.max(2,Math.ceil(Math.max(...rg.bends.map(b=>Math.abs(b.s+dsm))))));
   /* a pitch bend affects every note on its channel, so it only shares channel 1 when nothing else in the same track sounds under it (each track is its own instrument in a DAW) */
   const ch=one||!segs.some(o=>o!==q&&trk(o.s)==trk(s)&&o.t0<t1&&t0<o.t1)?0:CH[ci++%CH.length];
   for(const [cc,v] of[[101,0],[100,0],[6,R],[38,0],[101,127],[100,127]])ev.push([t0,1,[0xB0|ch,cc,v]]);
   for(const b of rg.bends){const v=Math.max(0,Math.min(16383,Math.round((b.s+dsm)/R*8192)+8192));ev.push([t0+Math.round(b.t*k),1,[0xE0|ch,v&127,v>>7]])}
   {const v0=Math.max(0,Math.min(16383,Math.round(dsm/R*8192)+8192));ev.push([t1,.5,[0xE0|ch,v0&127,v0>>7]])}
   ev.push([t0,2,[0x90|ch,s.m,vel]],[t1,0,[0x80|ch,s.m,64]]);nn++}
  else for(const x of rg.notes)noteEv(Math.round(x.p),t0+Math.round(x.s*k),t0+Math.round(x.e*k),ev,vel)}
 let dn=0;for(const [k,v] of st.drums){const i=k.indexOf(":"),u=+k.slice(0,i),l=DLANES.find(x=>x.id==k.slice(i+1));if(!l||u>=cols*UN)continue;const t0=Math.round(u*cell/UN);evT[3].push([t0,2,[0x99,l.note,v]],[t0+Math.min(60,Math.round(cell/2)),0,[0x89,l.note,64]]);dn++}
 if(!nn&&!dn){$("xmsg").textContent="Nothing to export yet. Click some cells to add notes or drum hits first.";return null}
 const used=evT.map((e,i)=>e.length?i:-1).filter(i=>i>=0);
 /* detune: every pitched track starts with a bend range of 2 semitones and the bend value for the detune; ornament bends add it and return to it */
 if(det)for(const i of used)if(i!=3){const v0=Math.round(dsm/2*8192)+8192;evT[i].push([0,-1,[0xB0,101,0]],[0,-1,[0xB0,100,0]],[0,-1,[0xB0,6,2]],[0,-1,[0xB0,38,0]],[0,-1,[0xB0,101,127]],[0,-1,[0xB0,100,127]],[0,-.5,[0xE0,v0&127,v0>>7]])}
 /* tuning message: MIDI Tuning Standard scale/octave tuning (2-byte form), the same 12 offsets for every octave, sent to all channels */
 if(stretched()&&$("tunesx").checked){
  /* stretched octave: real-time single-note tuning changes for every note in the range, because the octave message cannot carry it */
  for(let a=st.low;a<=st.high;a+=127){const b=Math.min(st.high,a+126),sx=[0x7F,0x7F,0x08,0x02,0,b-a+1];
   for(let m=a;m<=b;m++){const tgt=Math.max(0,Math.min(127.99,m+tuneAt(m)/100)),kk=Math.floor(tgt),fr=Math.min(16383,Math.round((tgt-kk)*16384));sx.push(kk,(fr>>7)&127,fr&127)}
   sx.push(0xF7);for(const i of used)if(i!=3)evT[i].push([0,-2,[0xF0,sx.length,...sx]])}}
 else if(!tuneIsEt()&&$("tunesx").checked){const sx=[0x7F,0x7F,0x08,0x09,0x03,0x7F,0x7F];for(let pcl=0;pcl<12;pcl++){const i=((pcl-st.tonic)%12+12)%12,dev=Math.max(-100,Math.min(100,TUNE[i]-i*100)),v=Math.max(0,Math.min(16383,Math.round(8192+dev/100*8192)));sx.push((v>>7)&127,v&127)}sx.push(0xF7);
  for(const i of used)if(i!=3)evT[i].push([0,-2,[0xF0,sx.length,...sx]])}
 const us=Math.round(6e7/BPM),meta=(type,bytes)=>[0,0xFF,type,bytes.length,...bytes];
 const tempo=[...meta(0x51,[us>>16&255,us>>8&255,us&255]),...meta(0x58,[st.num,Math.log2(st.den),24,8])];
 const NAMES=["Melody","Harmony","Bass","Drums"],multi=used.length>1;
 const mk=(events,name,pre)=>{events.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const d=[...pre];
  if(name){const nb=Array.from(new TextEncoder().encode(name));d.push(0,0xFF,3,nb.length,...nb)}
  let last=0;for(const [t,,b] of events){d.push(...vlq(t-last),...b);last=t}
  d.push(...vlq(Math.max(0,cols*cell-last)),0xFF,0x2F,0);
  const L=d.length;return [0x4D,0x54,0x72,0x6B,L>>>24&255,L>>16&255,L>>8&255,L&255,...d]};
 /* DAWs size a MIDI item by its last event, so each track gets a harmless sustain-off message on the final tick to make every track span all the measures */
 const full=i=>[...evT[i],[cols*cell,3,[0xB0|(i==3?9:0),64,0]]];
 const tracks=multi?[mk([],"Tempo",tempo),...used.map(i=>mk(full(i),NAMES[i],[]))]:[mk(full(used[0]),null,tempo)];
 const bytes=new Uint8Array([0x4D,0x54,0x68,0x64,0,0,0,6,0,multi?1:0,0,tracks.length,1,0xE0,...tracks.flat()]);
 const note=`${nn} notes${tuneIsEt()?"":", tuning: "+(TUNINGS.find(x=>x.id==TUNEID)||{name:"custom"}).name}${det?", detuned "+(det>0?"+":"")+det+" cents":""}${dn?", "+dn+" drum hits":""}${no?", "+no+(no==1?" ornament":" ornaments"):""} at ${BPM} BPM in ${st.num}/${st.den}${multi?", "+used.length+" tracks ("+used.map(i=>NAMES[i]).join(", ")+")":""}`;
 return {bytes,note}}
/* Tuning files: the .scl lists the 11 notes above the tonic and the octave, the .kbm puts the tonic on its own key and A on its tuned frequency; the .tun is the same tuning in the AnaMark format */
function tuningFiles(){
 if(tuneIsEt())return [];
 const nm=(TUNINGS.find(x=>x.id==TUNEID)||{name:"Custom"}).name,enc=t=>new TextEncoder().encode(t),f=v=>(Math.round(v*1e5)/1e5).toFixed(5);
 const scl=["! scale-grid.scl","Scale Grid: "+nm+" (starting note = tonic)",12,...TUNE.slice(1).map(v=>" "+f(v))," "+f(TOCT)].join("\n")+"\n";
 const refN=stretched()?60+st.tonic:69,f69=440*Math.pow(2,(refN-69)/12+(tuneAt(refN)+DET)/1200);
 const kbm=["! scale-grid.kbm","12","0","127",String(60+st.tonic),String(refN),f69.toFixed(6),"12",...Array.from({length:12},(_,i)=>i)].join("\n")+"\n";
/* .tun (AnaMark, v1 layout: [Tuning] whole cents and [Exact Tuning] real cents, both measured from MIDI note 0 at 8.1757989156 Hz, so A = 440 Hz is note 69 at 6900 cents). It is the same tuning as the .scl + .kbm pair with the tonic and Detune already folded in, so it needs no keyboard map. */
 const cn=n=>100*n+tuneAt(n)+DET,
  tun=["; scale-grid.tun","; AnaMark tuning file written by Scale Grid. Tuning: "+nm+". Starting note = tonic, detune "+(DET>0?"+":"")+DET+" cents.","; Note n is in cents above 8.1757989156 Hz (MIDI note 0, A4 = 440 Hz). 12-tone equal temperament would be 100 x n.","","[Tuning]",...Array.from({length:128},(_,n)=>"note "+n+" = "+Math.round(cn(n))),"","[Exact Tuning]","BaseFreq = 8.1757989156437073","",...Array.from({length:128},(_,n)=>"note "+n+" = "+cn(n).toFixed(6))].join("\r\n")+"\r\n";
 return [["scale-grid.scl",enc(scl)],["scale-grid.kbm",enc(kbm)],["scale-grid.tun",enc(tun)]]}
async function exportMidi(){
 const r=buildMidi();if(!r)return;const {bytes,note}=r;const extra=tuningFiles();
 let dl=null;try{dl=window.claude&&claude.use?await claude.use("downloads"):null}catch(_){}
 if(dl){
  try{await dl.save({filename:"scale-grid-midi.zip",data:extra.length?zipMany([["scale-grid.mid",bytes],...extra]):zipOne("scale-grid.mid",bytes)});
   $("xmsg").textContent=`Saved scale-grid-midi.zip (${note}). Unzip it to get scale-grid.mid${extra.length?", scale-grid.scl, scale-grid.kbm and scale-grid.tun (load the .scl with the .kbm, or the .tun alone, in an instrument that reads those tuning files)":""}.`}
  catch(e){$("xmsg").textContent=e&&e.code=="declined"?"Export cancelled.":"Export failed: "+((e&&e.message)||"unavailable here.")}
  return}
 const url=URL.createObjectURL(extra.length?new Blob([zipMany([["scale-grid.mid",bytes],...extra])],{type:"application/zip"}):new Blob([bytes],{type:"audio/midi"})),a=document.createElement("a");
 a.href=url;a.download=extra.length?"scale-grid-midi.zip":"scale-grid.mid";document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),4000);
 $("xmsg").textContent=extra.length?`Exported scale-grid-midi.zip with scale-grid.mid, scale-grid.scl, scale-grid.kbm and scale-grid.tun (${note}).`:`Exported scale-grid.mid (${note}).`}
/* the page viewer only allows certain file types (not .mid), so it saves a stored (uncompressed) zip */
const CRC=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function zipOne(fname,data){
 let crc=~0;for(const x of data)crc=CRC[(crc^x)&255]^(crc>>>8);crc=~crc>>>0;
 const nm=Array.from(new TextEncoder().encode(fname)),sz=data.length,o=[];
 const w=(v,n)=>{for(let i=0;i<n;i++)o.push(v>>>(8*i)&255)};
 w(0x04034b50,4);w(20,2);w(0,2);w(0,2);w(0,2);w(33,2);w(crc,4);w(sz,4);w(sz,4);w(nm.length,2);w(0,2);o.push(...nm);
 const lh=o.length,body=new Uint8Array(lh+sz);body.set(o);body.set(data,lh);
 const c=[];const v=(x,n)=>{for(let i=0;i<n;i++)c.push(x>>>(8*i)&255)};
 v(0x02014b50,4);v(20,2);v(20,2);v(0,2);v(0,2);v(0,2);v(33,2);v(crc,4);v(sz,4);v(sz,4);v(nm.length,2);v(0,2);v(0,2);v(0,2);v(0,2);v(0,4);v(0,4);c.push(...nm);
 const cd=c.length;v(0x06054b50,4);v(0,2);v(0,2);v(1,2);v(1,2);v(cd,4);v(lh+sz,4);v(0,2);
 const out=new Uint8Array(body.length+c.length);out.set(body);out.set(c,body.length);return out}
$("export").onclick=exportMidi;
/* project save and load: a small JSON file naming the scale and ornaments instead of using list positions, so it survives library changes */
const PROJ_VER=1;
function projectData(){
 return {app:"scale-grid",version:PROJ_VER,scale:SCALES[st.scale].name,tonic:st.tonic,measures:st.measures,low:st.low,high:st.high,num:st.num,den:st.den,bpm:BPM,
  bounds:[...st.bounds],chords:[...st.chords],sub:{...st.sub},bassHi:R.bassHi,harm:[...R.harm],drums:[...st.drums].map(([k,v])=>{const i=k.indexOf(":");return {u:+k.slice(0,i),lane:k.slice(i+1),vel:v}}),dvol:DV.vol,dstep:DV.step,dmute:[...DV.mute],dplay:DV.play,dperc:$("dperc").checked,blue:$("rblue").checked,dark:!!st.dark,cb:!!st.cb,vlines:!!st.vlines,toriSel:toriSelObj(),loop:$("loop").checked,onech:$("onech").checked,
  notes:[...st.notes].map(([k,L])=>{const [c,m]=k.split(":").map(Number),o={u:c,midi:m,len:L},v=st.vel.get(k);if(v)o.vel=v;return o}),
  orn:st.orn.map(o=>({u:o.c0,len:o.n,midi:o.midi,ornament:GAMS[o.g].name}))}}
function loadProject(d){
 const bad=m=>{throw new Error(m)},int=(v,a,b,w)=>Number.isInteger(v)&&v>=a&&v<=b?v:bad("Bad value for "+w);
 if(!d||d.app!="scale-grid")bad("This is not a Scale Grid project file.");
 const si=SCALES.findIndex(s=>s.name==(d.scale=="Mela Kanakangi"?"Mela 1 Kanakangi":({"Silaba (approx.)":"Kora: Silaba (Tomora Ba)", "Tomora Mesengo (approx.)":"Kora: Tomora Mesengo", "Sauta (approx.)":"Kora: Sauta", "Hardino (approx.)":"Kora: Hardino","Hijaz":"Hijaz (Hitzaz, Phrygian dominant)", "Hijazkiar":"Hijazkiar (Hitzazkiar, double harmonic major)", "Ousak":"Ousak (Usak, Phrygian)", "Niaventi":"Niaventi (Nihavent, Hungarian minor)", "Tsinganikos":"Tsinganikos (Oriental)", "Sabach":"Sabach (Sabah)", "Souzinak":"Souzinak (Dorian #4)","Hungarian Minor Mode 2":"Hungarian Minor (Gypsy, double harmonic minor)","Hungarian Minor Mode 1":"Gypsy Scale (Hungarian minor, minor 7th)","Hungarian Major 1":"Hungarian Major (Lydian dominant #2)","Hungarian Major 2":"Hungarian Major, major 7th (Lydian #2)"}[d.scale]||d.scale)));if(si<0)bad('This project uses a scale called "'+d.scale+'" that is not in this version.');
 const tonic=int(d.tonic,0,11,"tonic"),measures=[4,8,16].includes(d.measures)?d.measures:bad("Bad measure count"),
  num=int(d.num,1,32,"time signature"),den=[1,2,4,8,16,32].includes(d.den)?d.den:bad("Bad time signature"),
  low=int(d.low,0,127,"bottom note"),high=int(d.high,0,127,"top note");if(low>high)bad("Bad note range");
 const cols=num*measures,
  bounds=Array.isArray(d.bounds)&&d.bounds.length>=2&&d.bounds[0]==0&&d.bounds[d.bounds.length-1]==cols&&d.bounds.every((b,i)=>Number.isInteger(b)&&(!i||b>d.bounds[i-1]))?d.bounds.slice():bad("Chord boundaries do not match the grid size"),
  chords=Array.isArray(d.chords)&&d.chords.length==bounds.length-1?d.chords.map(String):bad("Chord list does not match the boundaries");
 const notes=new Map(),vel=new Map();for(const n of d.notes||[]){if(!(Number.isInteger(n.u)&&Number.isInteger(n.midi)&&Number.isInteger(n.len)&&n.u>=0&&n.len>0&&n.u+n.len<=cols*UN&&n.midi>=0&&n.midi<=127))continue;notes.set(n.u+":"+n.midi,n.len);if(Number.isInteger(n.vel)&&n.vel>=1&&n.vel<=127)vel.set(n.u+":"+n.midi,n.vel)}
 const orn=[];let lost=0;for(const o of d.orn||[]){const g=GAMS.findIndex(x=>x.name==(o.ornament||o.gamaka));if(g<0||!Number.isInteger(o.u)||!Number.isInteger(o.len)){lost++;continue}orn.push({c0:o.u,n:o.len,midi:o.midi,g})}
 const drums=new Map();for(const h of d.drums||[]){if(h&&DLANES.some(l=>l.id==h.lane)&&Number.isInteger(h.u)&&h.u>=0&&h.u<cols*UN&&Number.isInteger(h.vel)&&h.vel>=1&&h.vel<=127)drums.set(h.u+":"+h.lane,h.vel)}
 const sub={};for(const k in d.sub||{}){const v=d.sub[k];if([2,3,4].includes(v)&&+k<cols)sub[k]=v}
 U.undo.length=0;U.redo.length=0;undoState();R.bassHi=Number.isInteger(d.bassHi)?d.bassHi:null;R.harm=new Set(Array.isArray(d.harm)?d.harm.filter(x=>typeof x=="string"):[]);
 Object.assign(st,{scale:si,tonic,measures,num,den,low,high,bounds,chords,notes,vel,orn,sub,drums,dark:!!d.dark,cb:!!d.cb,vlines:!!d.vlines,pend:null});toriSelApply(d.toriSel);toriSelSave();
 if(typeof d.bpm=="number"&&d.bpm>=20&&d.bpm<=300){BPM=d.bpm;$("bpm").value=String(d.bpm)}
 $("tonic").value=String(tonic);$("ts").value=num+"/"+den;$("ts").classList.remove("bad");$("err").textContent="";
 $("dark").checked=st.dark;$("cb").checked=st.cb;$("vlines").checked=!!st.vlines;document.documentElement.classList.toggle("cb",st.cb);
 if("loop" in d)$("loop").checked=!!d.loop;if("blue" in d)$("rblue").checked=!!d.blue;if("onech" in d)$("onech").checked=!!d.onech;
 [...$("meas").children].forEach(x=>x.setAttribute("aria-pressed",+x.dataset.v==measures));

 if(typeof d.detune=="number")setDetune(d.detune);
 if(d.tuning&&Array.isArray(d.tuning.cents)&&d.tuning.cents.length==12&&d.tuning.cents.every(x=>typeof x=="number"&&isFinite(x))){TUNE=d.tuning.cents.slice();TUNE[0]=0;TUNEID=TUNINGS.some(t=>t.id==d.tuning.id)?d.tuning.id:"custom";TOCT=(TUNINGS.find(t=>t.id==TUNEID)||{}).oct||1200;lastAutoDet=null;tuneUi()}
 $("dperc").checked=!!d.dperc;if(typeof d.dvol=="number"&&d.dvol>=0&&d.dvol<=1)DV.vol=d.dvol;if([1,2,3,4,6].includes(d.dstep))DV.step=d.dstep;DV.mute=new Set((d.dmute||[]).filter(x=>DLANES.some(l=>l.id==x)));DV.play=d.dplay!==false;dUi();
 pruneOrn();scaleLabel();renderScale();buildPole();lockRange();sync();draw();runState();blueState();
 return {notes:notes.size,orn:st.orn.length,lost}}
$("psave").onclick=async()=>{
 const text=JSON.stringify({...projectData(),detune:DET,tuning:{id:TUNEID,cents:TUNE}},null,1),bytes=new TextEncoder().encode(text);
 let dl=null;try{dl=window.claude&&claude.use?await claude.use("downloads"):null}catch(_){}
 if(dl){try{await dl.save({filename:"scale-grid-project.json",data:bytes});$("xmsg").textContent="Saved scale-grid-project.json. Use Load project to open it again.";return}
  catch(e){if(e&&e.code=="declined"){$("xmsg").textContent="Save cancelled.";return}$("xmsg").textContent="Save failed: "+((e&&e.message)||"unavailable here.");return}}
 const url=URL.createObjectURL(new Blob([bytes],{type:"application/json"})),a=document.createElement("a");
 a.href=url;a.download="scale-grid-project.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
 $("xmsg").textContent="Saved scale-grid-project.json."};
$("pload").onclick=()=>$("pfile").click();
$("pfile").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
 try{const r=loadProject(JSON.parse(await f.text()));$("xmsg").textContent=`Loaded ${f.name}: ${r.notes} notes, ${r.orn} ornaments`+(r.lost?` (${r.lost} ornaments skipped, unknown type)`:"")+"."}
 catch(err){$("xmsg").textContent="Could not load: "+(err&&err.message||"unreadable file")}};

