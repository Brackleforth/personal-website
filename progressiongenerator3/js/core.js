/* core.js: Constants, chord building, scale rendering, voice lines.
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
const SCALES=SCALE_DATA; /* the scales live in the scales/ folder, one file per region */
const NOTE=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const BLACK=[1,3,6,8,10];
const TRIADS={"0,4,7":"Major Triad","0,3,7":"Minor Triad","0,3,6":"Diminished Triad","0,4,8":"Augmented Triad","0,2,7":"Suspended 2nd Triad","0,5,7":"Suspended 4th Triad"};
const SEVENTHS={"0,4,7,11":"Major Seventh","0,4,7,10":"Dominant Seventh","0,3,7,10":"Minor Seventh","0,3,6,10":"Half-Diminished Seventh","0,3,6,9":"Diminished Seventh","0,3,7,11":"Minor-Major Seventh","0,4,8,11":"Augmented Major Seventh","0,4,8,10":"Augmented Seventh","0,4,6,10":"Dominant Seventh Flat Five","0,2,7,10":"Dominant Seventh Suspended 2nd","0,5,7,10":"Dominant Seventh Suspended 4th"};
const $=id=>document.getElementById(id);
const st={scale:0,tonic:0,measures:4,low:48,high:71,bounds:[0,4,8,12,16],chords:["1","4","5","1"],notes:new Map(),vel:new Map(),orn:[],sub:{},pend:null,dark:true,cb:false,playCol:-1,num:4,den:4,drums:new Map()};
const PERC=[{id:"mara",name:"Maracas",note:70,col:"#7f8c3a"},{id:"clav",name:"Claves",note:75,col:"#b5651d"},{id:"cow",name:"Cowbell",note:56,col:"#d4ac0d"},{id:"timb",name:"Timbale",note:65,col:"#5d6d7e"},{id:"bonh",name:"Bongo H",note:60,col:"#c0762b"},{id:"bonl",name:"Bongo L",note:61,col:"#a04000"},{id:"cgm",name:"Conga M",note:62,col:"#1f8a70"},{id:"cgo",name:"Conga O",note:63,col:"#117a65"},{id:"cgl",name:"Conga L",note:64,col:"#0e6655"}];
const DLANES=[...PERC,{id:"crash",name:"Crash",note:49,col:"#8e44ad"},{id:"ohat",name:"Open",note:46,col:"#f39c12"},{id:"chat",name:"Hat",note:42,col:"#c9a20c"},{id:"tom2",name:"Tom 2",note:50,col:"#2980b9"},{id:"tom1",name:"Tom 1",note:45,col:"#16a085"},{id:"snare",name:"Snare",note:38,col:"#e67e22"},{id:"kick",name:"Kick",note:36,col:"#c0392b"}];
const DV={vol:.8,step:2,mute:new Set(),play:true};
/* the percussion lanes are shown when the box is ticked or when any of them holds a hit */
const isPerc=id=>PERC.some(l=>l.id==id);
function VL(){const show=$("dperc")&&$("dperc").checked||[...st.drums.keys()].some(k=>isPerc(k.slice(k.indexOf(":")+1)));return show?DLANES:DLANES.filter(l=>!isPerc(l.id))}

/* chords: stack every other scale note (thirds-style) from each degree */
function buildChords(sc){const N=sc.length;
 return sc.map((r,i)=>[0,1,2,3].map(k=>{const j=i+2*k;return sc[j%N]+12*Math.floor(j/N)-r}));}
const key=a=>a.map(x=>x%12).join(",");

const FAMNAME={maj:"Major",min:"Minor",aug:"Augmented",dim:"Diminished",oth:"Clusters and other"};
const FAM={"0,4,7":"maj","0,3,7":"min","0,4,8":"aug","0,3,6":"dim"};
const name=m=>NOTE[m%12]+(Math.floor(m/12)-1);
/* a scale may carry an optional suggested tuning; it is only offered here and is never applied for you */
function renderSuggest(){const e=$("sugg");if(!e)return;const sc=SCALES[st.scale],t=sc.tuning&&TUNINGS.find(x=>x.id==sc.tuning);
 if(!t){e.hidden=true;e.innerHTML="";return}
 e.hidden=false;const on=TUNEID==t.id;
 e.innerHTML=`<b>Suggested tuning</b> ${t.name}<button type="button" data-tune="${t.id}"${on?" disabled":""}>${on?"In use":"Use it"}</button>${sc.tuningNote?`<small>${sc.tuningNote} Optional: your tuning only changes if you press the button.</small>`:""}${askOff()||askOffMem?'<small><button type="button" class="chip link" data-askon="1">Ask me about suggested tunings again</button></small>':""}`}
function renderScale(){
 const s=SCALES[st.scale],nt=s.ascending.normal;
 const chip=(v,c="")=>`<span class="chip ${c}">${v}</span>`;
 const up=[...nt,12],dn=[12,...s.descending.normal];
 const su=up.map((v,i)=>i?v-up[i-1]:0),sd=dn.map((v,i)=>i?dn[i-1]-v:0);
 const row=(lab,d,first)=>`<div><b>${lab}</b>${first?chip(12):""}${d.normal.map(v=>chip(v)).join("")}${d.passing.map(v=>chip(v,"pass")).join("")}${first?"":chip(12)}</div>`;
 $("notes").innerHTML=`<div><b>Ascending steps</b>${su.map(v=>chip(v)).join("")}</div><div><b>Descending steps</b>${sd.map(v=>chip(v)).join("")}</div>`+row("Ascending",s.ascending,false)+row("Descending",s.descending,true)+`<div><b>Blue</b>${s.blue.map(v=>chip(v,"blue")).join("")||"N/A"}${s.blue.length?' <span class="bluenote">shaded blue in the piano roll; the generator does not use them</span>':""}</div>`;
 {const key0=a=>[...a].sort((x,y)=>x-y).join(),me=key0(nt),same=SCALES.map((x,i)=>i).filter(i=>i!=st.scale&&key0(SCALES[i].ascending.normal)==me),show=same.slice(0,12);
  $("notes").insertAdjacentHTML("beforeend",`<div class="same"><b>Same notes as</b>${same.length?show.map(i=>`<button type="button" class="chip link" data-pick="${i}" title="${CATS[catOf(i)].name}">${SCALES[i].name}</button>`).join("")+(same.length>12?`<span class="bluenote" title="${same.slice(12).map(i=>SCALES[i].name).join(", ")}"> and ${same.length-12} more (search the menu by name)</span>`:""):'<span class="bluenote">no other scale in the list</span>'}</div>`)}
 {const eh=t=>String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  /* short texts are shown as they are; long ones fold under their first words so the box stays readable */
  const fold=t=>{t=String(t);if(t.length<=260)return eh(t);let k=t.lastIndexOf(" ",150);if(k<60)k=150;return `<details class="srcmore"><summary>${eh(t.slice(0,k))} \u2026</summary>${eh(t.slice(k).trimStart())}</details>`};
  const rows=[];if(s.source)rows.push(["Source",fold(s.source)]);
  if(s.tuning&&s.tuningNote)rows.push(["Tuning note",fold(s.tuningNote)]);
  if(rows.length)$("notes").insertAdjacentHTML("beforeend",rows.map(([l,v])=>`<div class="srcinfo"><b>${l}</b><span>${v}</span></div>`).join(""))}
 $("notes").insertAdjacentHTML("beforeend",'<div class="sugg" id="sugg"></div>');renderSuggest();
 const sizes=[34,40,46,52];
 const card=(side,i,dir)=>{const c=side.c,k3=key(c.slice(0,3)),fam=FAM[k3]||"oth",tri=TRIADS[k3]||"Unnamed triad",sev=SEVENTHS[key(c)]||"Unnamed seventh";
  const balls=[3,2,1,0].map(k=>`<div class="ball ${k==0?"root":k==3?"sev":""}" style="width:${sizes[k]}px;height:${sizes[k]}px">${c[k]}</div>`).join("");
  return `<div class="chord ${fam}${dir=="d"?" alt":""}"><div class="hd">Degree ${i+1}<br><b>${NOTE[(st.tonic+side.root)%12]}</b>${dir?`<div class="dir">${dir=="a"?"&#9650; Ascending":"&#9660; Descending"}</div>`:""}</div><div class="stack">${balls}</div><div class="nm">${tri}<span>${sev}</span></div></div>`};
 $("chords").innerHTML=variants().map((v,i)=>v.differ?`<div class="pair">${v.a?card(v.a,i,"a"):""}${v.d?card(v.d,i,"d"):""}</div>`:card(v.a,i,"")).join("");
}
$("legend").innerHTML=Object.keys(FAMNAME).map(f=>`<span class="lg ${f}"><i></i>${FAMNAME[f]}</span>`).join("");

/* grid: rows above MIDI 127 are not drawn, the visible rows stretch to fill */
const cv=$("cv"),ctx=cv.getContext("2d"),gcv=$("gcv"),gx=gcv.getContext("2d"),gridwrap=$("gridwrap"),polescroll=$("polescroll"),ROWH=18,MINCW=28,UN=12;let G=null;
/* time is stored in twelfths of a cell so a cell can be divided into 2, 3 or 4 equal parts; st.sub[cell] holds that cell's division */
function slotAt(x){if(!G)return null;const f=Math.max(0,Math.min(G.cols-1e-9,(x-G.gut)/G.cw)),cell=Math.floor(f),k=st.sub[cell]||1,j=Math.min(k-1,Math.floor((f-cell)*k)),w=UN/k;return {cell,u0:cell*UN+j*w,u1:cell*UN+(j+1)*w}}
/* voices are found from the notes: going through them by start time (higher notes first), a note continues the free voice nearest in pitch, and starts a new voice when every voice is still sounding */
function findVoices(){
 const end=st.num*st.measures*UN;
 const ev=[...st.notes].map(([k,L])=>{const [u,m]=k.split(":").map(Number);return {u,m,e:Math.min(u+L,end),t:R.bassHi!=null&&m<=R.bassHi?1:R.harm.has(k)?2:0}}).filter(x=>x.u<end).sort((a,b)=>a.u-b.u||b.m-a.m);
 /* notes the generator marked as bass or harmony stay in their own group, so a line never jumps from the bass up to a harmony note; each group is followed separately */
 const T=[[],[],[]],links=[],maxGap=st.num*UN;
 for(const x of ev){
  const V=T[x.t];let best=null,bc=1e9;
  for(const v of V){if(v.e>x.u)continue;const gap=x.u-v.e,d=Math.abs(x.m-v.m),c=d+gap/UN*.5+(gap>maxGap||d>12?100:0);if(c<bc){bc=c;best=v}}
  if(!best){best={id:V.length,e:0,m:x.m};V.push(best)}
  else if(bc<100)links.push({v:x.t==1?1:x.t==2?2+best.id:best.id?4+best.id:0,u0:best.e,m0:best.m,u1:x.u,m1:x.m});
  best.e=x.e;best.m=x.m}
 return links}
function drawVoiceLines(ctx,g){
 const PAL=st.cb?["#d55e00","#0072b2","#009e73","#e69f00","#cc79a7","#56b4e9","#f0e442","#222222"]:["#e6194b","#2e7bd6","#2fa04a","#f58231","#911eb4","#00a8a8","#c8a200","#7a4a2a"];
 const pt=(u,m)=>[g.gut+u*g.cu,(g.n-1-(m-st.low)+.5)*g.rh];
 ctx.save();ctx.lineCap="round";
 const L=findVoices();
 for(const pass of [0,1])for(const l of L){
  const [x0,y0]=pt(l.u0,l.m0),[x1,y1]=pt(l.u1,l.m1);
  ctx.strokeStyle=pass?PAL[l.v%PAL.length]:"rgba(255,255,255,.9)";ctx.lineWidth=pass?2.5:5;
  ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}
 ctx.restore()}
