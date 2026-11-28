/* roll.js: The piano roll: drawing, chord boundaries, secondary dominants, notes, undo, mouse and touch editing.
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
let APP_READY=false; /* set at the end of js/bank.js; events that fire while the files are still loading must not draw */
function draw(){if(!APP_READY)return;if(window.setupSum)setupSum();if(window.renderTori)renderTori();
 const dpr=window.devicePixelRatio||1,n=st.high-st.low+1,cols=st.num*st.measures,rh=ROWH,H=n*rh,GW=48;
 /* rows keep a fixed height (the roll grows or shrinks vertically); columns keep a minimum width (the roll scrolls sideways when they would be cramped) */
 gcv.style.height=cv.style.height=H+"px";
 const W=Math.max(gridwrap.clientWidth-GW,cols*MINCW);
 cv.style.width=W+"px";gcv.style.width=GW+"px";
 cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 gcv.width=GW*dpr;gcv.height=Math.round(H*dpr);gx.setTransform(dpr,0,0,dpr,0,0);
 const cs=getComputedStyle(document.documentElement),c=n=>cs.getPropertyValue(n).trim();
 if(fitBounds())buildPole();
 pruneOrn();refreshStart();
 const gut=0,cw=W/cols;
 G={n,rh,gut,cw,cols};
 pole.style.width=(W+8)+"px";
 const sc=SCALES[st.scale],TM=toriMarks(sc),asc=new Set([...sc.ascending.normal,...sc.ascending.passing]),dsc=new Set([...sc.descending.normal,...sc.descending.passing]),inS=new Set([...asc,...dsc]);
 ctx.clearRect(0,0,W,H);gx.clearRect(0,0,GW,H);gx.font="10px 'Instrument Sans',system-ui,sans-serif";gx.textBaseline="middle";
 for(let r=0;r<n;r++){
  const midi=st.low+n-1-r,pc=midi%12,y=r*rh;
  ctx.fillStyle=gx.fillStyle=st.dark||BLACK.includes(pc)?c("--black"):c("--white");
  ctx.fillRect(0,y,W,rh);gx.fillRect(0,y,GW,rh);
  if(inS.has((pc-st.tonic+12)%12)){ctx.fillStyle=c("--scale");ctx.fillRect(gut,y,W-gut,rh)}
  else if((sc.blue||[]).includes((pc-st.tonic+12)%12)){ctx.fillStyle="rgba(59,111,208,.42)";ctx.fillRect(gut,y,W-gut,rh)}
  if(pc==st.tonic){gx.fillStyle=c("--tonic");gx.fillRect(0,y,GW,rh)}
  if(TM){const rl=(pc-st.tonic+12)%12,mr=Math.min(2.6,rh/2-1),cy=y+rh/2;gx.fillStyle=gx.strokeStyle="#1c2630";gx.lineWidth=1.2;
   if(TM.principal.has(rl)){gx.beginPath();gx.arc(35,cy,mr,0,7);gx.fill()}else if(TM.passing.has(rl)){gx.beginPath();gx.arc(35,cy,mr,0,7);gx.stroke()}
   if(TM.final.has(rl))gx.fillRect(43-mr,cy-mr,mr*2,mr*2);else if(TM.center.has(rl)){gx.beginPath();gx.moveTo(43,cy-mr-.6);gx.lineTo(43+mr+.6,cy);gx.lineTo(43,cy+mr+.6);gx.lineTo(43-mr-.6,cy);gx.closePath();gx.fill()}}
  if(rh>=11||pc==0||pc==st.tonic){gx.fillStyle=pc==st.tonic?"#1c2630":c("--mute");gx.fillText(name(midi)+(stretched()&&midi>=st.low+12?"~":""),8,y+rh/2)}
 }
 const HUE=st.cb?{maj:"#5c883f",min:"#0598f2",aug:"#d89304",dim:"#7c4392",oth:c("--mute"),dom:"#d55e00",pre:"#cc79a7"}:{maj:"#3f9d5d",min:"#3f7fd0",aug:"#e08a2c",dim:"#8a5cc4",oth:c("--mute"),dom:"#c0392b",pre:"#7d3c98"};
 st.chords.forEach((deg,i)=>{
  const {fam,pcs}=chordInfo(deg),x0=gut+st.bounds[i]*cw,w=(st.bounds[i+1]-st.bounds[i])*cw;
  ctx.fillStyle=HUE[fam];
  for(let r=0;r<n;r++){const k=pcs.indexOf((st.low+n-1-r)%12);if(k<0)continue;ctx.fillRect(x0,r*rh,w,rh)}
 });ctx.globalAlpha=1;
 ctx.fillStyle=c("--ink");ctx.globalAlpha=.4;
 const s2=Math.max(2,Math.min(cw,rh)*.28);
 for(let r=0;r<n;r++){
  const rel=((st.low+n-1-r)%12-st.tonic+12)%12,a=asc.has(rel),d=dsc.has(rel);if(a==d)continue;
  const y=(r+.5)*rh;ctx.beginPath();
  for(let k=0;k<cols;k++){const x=gut+(k+.5)*cw;
   if(a){ctx.moveTo(x,y-s2);ctx.lineTo(x+s2,y+s2);ctx.lineTo(x-s2,y+s2)}else{ctx.moveTo(x,y+s2);ctx.lineTo(x+s2,y-s2);ctx.lineTo(x-s2,y-s2)}
   ctx.closePath()}
  ctx.fill()}
 ctx.globalAlpha=1;
 ctx.strokeStyle=c("--line");ctx.lineWidth=1;ctx.beginPath();
 for(let r=0;r<=n;r++){ctx.moveTo(gut,Math.round(r*rh)+.5);ctx.lineTo(W,Math.round(r*rh)+.5)}
 for(let k=0;k<=cols;k++){if(k%st.num){const x=Math.round(gut+k*cw)+.5;ctx.moveTo(x,0);ctx.lineTo(x,H)}}
 ctx.stroke();
 ctx.setLineDash([2,3]);ctx.beginPath();
 for(const kc in st.sub){const cell=+kc,k=st.sub[kc];if(cell>=cols||k<2)continue;for(let j=1;j<k;j++){const x=Math.round(gut+(cell+j/k)*cw)+.5;ctx.moveTo(x,0);ctx.lineTo(x,H)}}
 ctx.stroke();ctx.setLineDash([]);
 ctx.strokeStyle=c("--mute");ctx.lineWidth=1.5;ctx.beginPath();
 for(let k=0;k<=cols;k+=st.num){const x=Math.round(gut+k*cw)+.5;ctx.moveTo(x,0);ctx.lineTo(x,H)}
 ctx.moveTo(gut+.5,0);ctx.lineTo(gut+.5,H);ctx.stroke();
 const segPcs=st.chords.map(chordInfo);
 const segAt=col=>st.bounds.findIndex((b,i)=>i<st.bounds.length-1&&col>=b&&col<st.bounds[i+1]);
 const cu=cw/UN;
 for(const [k,L] of st.notes){
  const [u0,midi]=k.split(":").map(Number),r=n-1-(midi-st.low);
  if(u0>=cols*UN||r<0||r>=n)continue;
  const u1=Math.min(u0+L,cols*UN),y=r*rh+1,h=Math.max(1,rh-2);
  for(let cell=Math.floor(u0/UN);cell*UN<u1;cell++){
   const a=Math.max(u0,cell*UN),z=Math.min(u1,(cell+1)*UN),sg=segPcs[segAt(cell)],tone=sg&&sg.pcs.includes(midi%12);
   const xa=gut+a*cu+(a==u0?1:0),xb=gut+z*cu-(z==u1?1:0);
   ctx.globalAlpha=st.vel.has(k)?Math.min(1,.45+st.vel.get(k)/127*.6):1;ctx.fillStyle=tone?"#e83e8c":"#f7b2d1";ctx.fillRect(xa,y,Math.max(1,xb-xa),h);ctx.globalAlpha=1;
   if(a>u0){ctx.strokeStyle="rgba(0,0,0,.28)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(xa)+.5,y);ctx.lineTo(Math.round(xa)+.5,y+h);ctx.stroke()}
  }
  ctx.strokeStyle="rgba(0,0,0,.7)";ctx.lineWidth=1.5;ctx.strokeRect(gut+u0*cu+1.5,y+.5,(u1-u0)*cu-3,h-1);
 }
 if(st.vlines)drawVoiceLines(ctx,{n,gut,cu,cols,rh});
 const drawOrn=(o,pend)=>{const r=n-1-(o.midi-st.low);if(r<0||r>=n||o.c0>=cols*UN)return;
  const nn=Math.min(o.n,cols*UN-o.c0),x=gut+o.c0*cu+2,w=nn*cu-4,y=r*rh+3,hh=Math.max(2,rh-6);
  ctx.fillStyle=pend?"rgba(30,136,229,.55)":"#1e88e5";ctx.fillRect(x,y,w,hh);
  if(!pend)ornShape(ctx,GAMS[o.g],x,y,w,hh);
  ctx.strokeStyle="#fff";ctx.lineWidth=1.5;if(pend)ctx.setLineDash([4,3]);ctx.strokeRect(x+.5,y+.5,w-1,hh-1);ctx.setLineDash([]);
  if(!pend&&w>=26&&!(ornOk(o.g,o.midi)||ornInChord(o.g,o.midi,o.c0,o.n))){const bx=x+w-8,by=y+hh/2;ctx.fillStyle="#ffb300";ctx.beginPath();ctx.arc(bx,by,5.5,0,7);ctx.fill();ctx.fillStyle="#1c2630";ctx.font="bold 9px sans-serif";ctx.textAlign="center";ctx.fillText("!",bx,by+.5);ctx.textAlign="left"}
  else if(!pend&&w>=26&&ornInChord(o.g,o.midi,o.c0,o.n)){const bx=x+w-8,by=y+hh/2;ctx.fillStyle="#1b7f3a";ctx.beginPath();ctx.arc(bx,by,5.5,0,7);ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(bx-2.6,by);ctx.lineTo(bx-.6,by+2.2);ctx.lineTo(bx+2.8,by-2.4);ctx.stroke()}};
 for(const o of st.orn)drawOrn(o,false);
 if(st.pend)drawOrn(st.pend,true);
 ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();
 for(let r=0;r<n;r++){if((st.low+n-1-r)%12==st.tonic){const y=(r+.5)*rh;ctx.moveTo(gut,y);ctx.lineTo(W,y)}}
 ctx.stroke();
 if(st.playCol>=0&&st.playCol<cols){const x=gut+(st.playCol+.5)*cw;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.strokeStyle="#1c2630";ctx.lineWidth=6;ctx.stroke();ctx.strokeStyle="#ffd400";ctx.lineWidth=3;ctx.stroke()}
 layoutPole();if(window.drawDrums)drawDrums();
}

/* chord boundary pole */
const pole=$("pole");
/* per degree: ascending chord, descending chord, and whether they differ (descending list is read low to high) */
function variants(){
 const sc=SCALES[st.scale],asc=sc.ascending.normal,dsc=[...sc.descending.normal].sort((x,y)=>x-y),A=buildChords(asc),D=buildChords(dsc);
 return Array.from({length:Math.max(A.length,D.length)},(_,i)=>{
  const a=A[i]?{c:A[i],root:asc[i]}:null,d=D[i]?{c:D[i],root:dsc[i]}:null;
  return {a,d,differ:!a||!d||a.root!=d.root||a.c.join()!=d.c.join()}})}
/* secondary dominant "dK": the dominant seventh chord a fifth above the root of chord K. It is only offered when K is a plain major or minor triad, the chord is not already one of the scale's own chords, and it adds at most two notes from outside the scale. */
const ROM=["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"];
/* the tuning has to support the relationship the chord claims: measured intervals (cents) between keys, counted from the tonic key, within the first octave */
const ivc=(a,n)=>TUNE[(a+n)%12]-TUNE[a]+(a+n>=12?TOCT:0);
const inR=(v,a,b)=>v>=a&&v<=b;
const isFifth=(a)=>inR(ivc(a,7),677,727),isMaj3=a=>inR(ivc(a,4),374,420),isMin7=a=>inR(ivc(a,10),980,1025),isHalf=a=>inR(ivc(a,1),70,130);
function domInfo(k){
 const v=variants()[k-1];if(!v)return null;const side=v.a||v.d,c=side.c,fam=FAM[key(c.slice(0,3))];if(fam!="maj"&&fam!="min")return null;
 const rr=(side.root+7)%12;if(!isFifth(side.root)||!isFifth(rr)||!isMaj3(rr)||!isMin7(rr))return null;
 const root=(st.tonic+side.root+7)%12,pcs=[0,4,7,10].map(i=>(root+i)%12),sig=a=>[...new Set(a)].sort((x,y)=>x-y).join();
 for(const w of variants())for(const sd of[w.a,w.d])if(sd&&sig(sd.c.map(t=>(st.tonic+sd.root+t)%12))==sig(pcs))return null;
 const sp=new Set(allPcs());if(pcs.filter(x=>!sp.has(x)).length>2)return null;
 const tgt=NOTE[(st.tonic+side.root)%12]+(fam=="min"?"m":"");
 return {k,fam:"dom",pcs,label:"V/"+(ROM[k-1]||k),title:`Secondary dominant: ${NOTE[root]}7, the V7 of chord ${k} (${tgt}). Its notes outside the scale can be used while it sounds.`}}
const domAvail=()=>variants().some((_,k)=>!!domInfo(k+1));
/* predominants: Neapolitan and the three augmented sixths, built from the tonic (offsets in semitones, first entry is the root/bass note). They lead to V, so they are only offered when the scale has a major V chord, are skipped when the scale already contains them, and may add at most three notes from outside the scale. */
const PRE={np:{label:"bII",rel:[1,5,8],name:"Neapolitan"},it:{label:"It+6",rel:[8,0,6],name:"Italian sixth"},ge:{label:"Ger+6",rel:[8,0,3,6],name:"German sixth"},fr:{label:"Fr+6",rel:[8,0,2,6],name:"French sixth"}};
function vRefs(){return variants().map((v,k)=>{const sd=v.a||v.d;return sd.root==7&&FAM[key(sd.c.slice(0,3))]=="maj"?String(k+1):null}).filter(Boolean)}
function preInfo(id){
 const d=PRE[id];if(!d||!vRefs().length)return null;
 if(!isFifth(0)||!isHalf(6)||!isHalf(7))return null;
 if(id=="np"&&(!isHalf(0)||!isFifth(1)||!isMaj3(1)))return null;
 if(id!="np"&&!isMaj3(8))return null;const pcs=d.rel.map(r=>(st.tonic+r)%12),sig=a=>[...new Set(a)].sort((x,y)=>x-y).join();
 for(const w of variants())for(const sd of[w.a,w.d])if(sd){const f=sd.c.map(t=>(st.tonic+sd.root+t)%12);if(sig(f)==sig(pcs)||sig(f.slice(0,3))==sig(pcs))return null}
 const sp=new Set(allPcs());if(pcs.filter(x=>!sp.has(x)).length>3)return null;
 return {id,fam:"pre",pcs,label:d.label,title:`${d.name}: ${pcs.map(x=>NOTE[x]).join(" ")}. A predominant chord that leads to V. Its notes outside the scale can be used while it sounds.`}}
const preAvail=()=>Object.keys(PRE).some(id=>preInfo(id));
function fixRef(r){if(PRE[r])return preInfo(r)?r:"1";if(/^d\d+$/.test(r))return domInfo(+r.slice(1))?r:"1";if(r==="all")return "all";const deg=parseInt(r);return variants()[deg-1]?String(deg):"1"}
/* "ALL": every note of the scale (normal and passing, ascending and descending), blue notes left out. Manual choice only, the generators never pick it. */
function allPcs(){const sc=SCALES[st.scale];return [...new Set([...sc.ascending.normal,...sc.ascending.passing,...sc.descending.normal,...sc.descending.passing])].sort((a,b)=>a-b).map(r=>(st.tonic+r)%12)}
function chordInfo(ref){ref=fixRef(ref);if(PRE[ref]){const d=preInfo(ref);return {fam:"pre",pcs:d.pcs,title:d.title}}if(ref[0]=="d"){const d=domInfo(+ref.slice(1));return {fam:"dom",pcs:d.pcs,title:d.title}}if(ref==="all")return {fam:"oth",pcs:allPcs(),title:"ALL: every note of the scale (blue notes excluded). Choose it by hand; the generators never pick it."};const deg=parseInt(ref),v=variants()[deg-1],side=v.a||v.d,c=side.c;
 return {fam:FAM[key(c.slice(0,3))]||"oth",pcs:c.map(t=>(st.tonic+side.root+t)%12),
  title:`Chord ${deg}: ${TRIADS[key(c.slice(0,3))]||"Unnamed triad"} / ${SEVENTHS[key(c)]||"Unnamed seventh"}`}}
function fitBounds(){
 const cols=st.num*st.measures,old=st.bounds[st.bounds.length-1];if(cols==old)return false;
 const nb=[0],ch=[];
 for(let i=1;i<st.bounds.length;i++){const b=Math.round(st.bounds[i]*cols/old);if(b>nb[nb.length-1]){nb.push(b);ch.push(st.chords[i-1])}}
 st.bounds=nb;st.chords=ch;return true}
function buildPole(){
 const V=variants();
 st.chords=st.chords.map(fixRef);
 const opts=r=>V.map((v,k)=>`<option value="${k+1}"${r==String(k+1)?" selected":""}>${k+1}</option>`).join("")+`<option value="all"${r=="all"?" selected":""} title="Every note of the scale except blue notes (manual only)">ALL</option>`+(()=>{const ds=V.map((_,k)=>domInfo(k+1)).filter(Boolean);return ds.length?`<optgroup label="Secondary dominants">`+ds.map(d=>`<option value="d${d.k}"${r=="d"+d.k?" selected":""} title="${d.title}">${d.label}</option>`).join("")+`</optgroup>`:""})()+(()=>{const ps=Object.keys(PRE).map(preInfo).filter(Boolean);return ps.length?`<optgroup label="Predominants">`+ps.map(d=>`<option value="${d.id}"${r==d.id?" selected":""} title="${d.title}">${d.label}</option>`).join("")+`</optgroup>`:""})();
 pole.innerHTML='<div class="rail"></div><span class="cap" data-e="0"></span><span class="cap" data-e="1"></span>'
  +st.chords.map((d,i)=>{const f=chordInfo(d);return `<select data-i="${i}" class="${f.fam}" title="${f.title}" aria-label="Chord for section ${i+1}">${opts(d)}</select>`}).join("")
  +st.bounds.slice(1,-1).map((b,k)=>`<button class="ring" data-j="${k+1}"></button>`).join("");
 layoutPole()}
function layoutPole(){
 const cols=st.bounds[st.bounds.length-1],cw=G?G.cw:(pole.clientWidth-8)/cols,x=b=>8+b*cw;
 pole.querySelectorAll("select").forEach((e,i)=>{e.style.left=x(st.bounds[i])+1+"px";e.style.width=Math.max(4,(st.bounds[i+1]-st.bounds[i])*cw-2)+"px"});
 pole.querySelectorAll(".ring").forEach(r=>{const j=+r.dataset.j;r.style.left=x(st.bounds[j])+"px";r.setAttribute("aria-label","Boundary "+j+" at column "+st.bounds[j])});
 pole.querySelectorAll(".cap").forEach(c=>c.style.left=x(c.dataset.e=="0"?0:cols)+"px");
 polescroll.style.marginRight=Math.max(0,gridwrap.offsetWidth-gridwrap.clientWidth-2)+"px";polescroll.scrollLeft=gridwrap.scrollLeft;
 $("addb").disabled=!st.bounds.some((b,i)=>i&&b-st.bounds[i-1]>=2);$("remb").disabled=st.bounds.length<=2}
function moveBound(j,col,flag){const v=Math.max(st.bounds[j-1]+1,Math.min(st.bounds[j+1]-1,col));if(v==st.bounds[j])return;if(!flag||!flag.done){pushUndo();if(flag)flag.done=true}st.bounds[j]=v;draw()}
function dropBound(j){pushUndo();st.bounds.splice(j,1);st.chords.splice(j,1);buildPole();draw()}
let drag=null,dragFlag=null;
pole.addEventListener("pointerdown",e=>{const r=e.target.closest(".ring");if(!r)return;drag=+r.dataset.j;dragFlag={done:false};r.setPointerCapture(e.pointerId);r.focus();e.preventDefault()});
pole.addEventListener("pointermove",e=>{if(drag==null)return;const cw=G?G.cw:(pole.clientWidth-8)/st.bounds[st.bounds.length-1];moveBound(drag,Math.round((e.clientX-pole.getBoundingClientRect().left-8)/cw),dragFlag)});
for(const t of["pointerup","pointercancel"])pole.addEventListener(t,()=>{drag=null});
pole.addEventListener("dblclick",e=>{const r=e.target.closest(".ring");if(r)dropBound(+r.dataset.j)});
pole.addEventListener("keydown",e=>{const r=e.target.closest(".ring");if(!r)return;const j=+r.dataset.j;
 if(e.key=="ArrowLeft"||e.key=="ArrowRight"){e.preventDefault();moveBound(j,st.bounds[j]+(e.key=="ArrowLeft"?-1:1))}
 else if(e.key=="Delete"||e.key=="Backspace"){e.preventDefault();dropBound(j)}});
pole.addEventListener("change",e=>{const el=e.target.closest("select");if(!el)return;const f=chordInfo(el.value);
 pushUndo();st.chords[+el.dataset.i]=el.value;el.className=f.fam;el.title=f.title;draw()});
$("addb").onclick=()=>{let k=-1,w=1;st.bounds.forEach((b,i)=>{if(i&&b-st.bounds[i-1]>w){w=b-st.bounds[i-1];k=i-1}});if(k<0)return;pushUndo();
 st.bounds.splice(k+1,0,st.bounds[k]+Math.floor(w/2));st.chords.splice(k+1,0,st.chords[k]);buildPole();draw()};
$("remb").onclick=()=>{if(st.bounds.length<=2)return;pushUndo();st.bounds.splice(st.bounds.length-2,1);st.chords.pop();buildPole();draw()};

/* notes + playback */
function noteAt(col,midi){for(const [k,L] of st.notes){const [c,m]=k.split(":").map(Number);if(m==midi&&col>=c&&col<c+L)return k}return null}
/* undo / redo of notes and chord layout */
const U={undo:[],redo:[]};
const takeSnap=()=>({notes:[...st.notes],vel:[...st.vel],orn:st.orn.map(o=>({...o})),sub:{...st.sub},bassHi:R.bassHi,harm:[...R.harm],bounds:[...st.bounds],chords:[...st.chords],drums:[...st.drums]});
function undoState(){$("undo").disabled=!U.undo.length;$("redo").disabled=!U.redo.length}
function pushUndo(){U.undo.push(takeSnap());if(U.undo.length>100)U.undo.shift();U.redo.length=0;undoState()}
function restoreSnap(x){st.notes=new Map(x.notes);st.vel=new Map(x.vel||[]);st.drums=new Map(x.drums||[]);st.orn=x.orn.map(o=>({...o}));st.sub={...x.sub};R.bassHi=x.bassHi??null;R.harm=new Set(x.harm||[]);st.bounds=[...x.bounds];st.chords=[...x.chords];buildPole();draw()}
function undo(){if(!U.undo.length)return;U.redo.push(takeSnap());restoreSnap(U.undo.pop());undoState()}
function redo(){if(!U.redo.length)return;U.undo.push(takeSnap());restoreSnap(U.redo.pop());undoState()}
$("undo").onclick=undo;$("redo").onclick=redo;
$("clear").onclick=()=>{if(!st.notes.size&&!st.drums.size)return;pushUndo();st.notes.clear();st.vel.clear();st.drums.clear();R.bassHi=null;R.harm=new Set();draw();$("rmsg").textContent="Cleared all notes and drums."};
document.addEventListener("keydown",e=>{
 if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
 const t=e.target,tag=t&&t.tagName,typing=tag=="TEXTAREA"||(tag=="INPUT"&&t.type=="text");if(typing)return;
 const k=(e.key||"").toLowerCase();
 if(k=="z"&&!e.shiftKey){e.preventDefault();undo()}else if(k=="y"||(k=="z"&&e.shiftKey)){e.preventDefault();redo()}});
/* hear a note as it is placed */
let aud=null;
function audition(m){
 if(!$("audition").checked)return;
 try{
  actx=actx||new(window.AudioContext||window.webkitAudioContext)();if(actx.state=="suspended")actx.resume();
  if(!comp){comp=actx.createDynamicsCompressor();comp.connect(actx.destination)}
  if(!aud){aud=actx.createGain();aud.connect(comp)}
  tone(m,actx.currentTime+.01,.5,aud)}catch(_){}}
const hov=$("hovnote");
function clearHover(){hov.textContent="\u2013";hov.title="";hov.classList.remove("on")}
function hoverAt(e){
 if(!G)return;const r=Math.floor((e.clientY-cv.getBoundingClientRect().top)/G.rh);
 if(r<0||r>=G.n){clearHover();return}
 const midi=st.low+G.n-1-r,u=Math.floor((e.clientX-cv.getBoundingClientRect().left-G.gut)/G.cw*UN),o=st.orn.find(o=>o.midi==midi&&u>=o.c0&&u<o.c0+o.n);hov.textContent=name(midi)+(o?" \u00b7 "+GAMS[o.g].name+(ornOk(o.g,o.midi)||ornInChord(o.g,o.midi,o.c0,o.n)?(ornInChord(o.g,o.midi,o.c0,o.n)?" (in chord)":""):" (outside scale)"):"");hov.title="MIDI note "+midi;hov.classList.add("on")}
cv.addEventListener("pointermove",hoverAt);
cv.addEventListener("pointerleave",clearHover);
let paint=null;
cv.addEventListener("pointerdown",e=>{
 if(!G||(e.pointerType=="mouse"&&e.button!==0))return;
 const b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
 if(x<G.gut)return;const sl=slotAt(x),r=Math.floor(y/G.rh);
 if(!sl||r<0||r>=G.n)return;
 const midi=st.low+G.n-1-r,hit=noteAt(sl.u0,midi);
 if(hit){pushUndo();st.notes.delete(hit);st.vel.delete(hit);draw();return}
 let lo=0,hi=G.cols*UN;for(const [k,L] of st.notes){const [c,m]=k.split(":").map(Number);if(m!=midi)continue;if(c+L<=sl.u0)lo=Math.max(lo,c+L);else if(c>=sl.u1)hi=Math.min(hi,c)}
 pushUndo();audition(midi);
 paint={a0:sl.u0,a1:sl.u1,midi,lo,hi,key:sl.u0+":"+midi,len:sl.u1-sl.u0};st.notes.set(paint.key,paint.len);st.vel.delete(paint.key);
 cv.setPointerCapture(e.pointerId);e.preventDefault();draw()});
cv.addEventListener("pointermove",e=>{
 if(!paint||!G)return;
 const sl=slotAt(e.clientX-cv.getBoundingClientRect().left);
 const a=Math.max(paint.lo,Math.min(paint.a0,sl.u0)),z=Math.min(paint.hi,Math.max(paint.a1,sl.u1)),len=z-a,key=a+":"+paint.midi;
 if(key==paint.key&&len==paint.len)return;
 st.notes.delete(paint.key);st.notes.set(key,len);st.vel.delete(key);paint.key=key;paint.len=len;draw()});
for(const t of["pointerup","pointercancel"])cv.addEventListener(t,()=>{paint=null});
let actx=null,comp=null,out=null,playing=false,timer=null,nextCol=0,nextTime=0,sched=[],ending=false,endAt=0,BPM=120;
const cellDur=()=>60/BPM*4/st.den;
$("bpm").oninput=e=>{const v=parseFloat(e.target.value),ok=v>=20&&v<=300;e.target.classList.toggle("bad",!ok);if(ok)BPM=v};
