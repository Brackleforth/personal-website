/* drums.js: Drums: playing, drawing and the drum generators (including Afro-Cuban).
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
/* ===== drums: a separate lane of hits (no length), keyed "unit:lane" -> velocity ===== */
let dout=null,NB=null;
function noiseBuf(){if(!NB){NB=actx.createBuffer(1,Math.round(actx.sampleRate*1.5),actx.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return NB}
function noiseHit(t,dur,type,freq,q,peak,dest){const s=actx.createBufferSource();s.buffer=noiseBuf();const f=actx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=actx.createGain();g.gain.setValueAtTime(peak,t);g.gain.exponentialRampToValueAtTime(.0005,t+dur);s.connect(f);f.connect(g);g.connect(dest);s.start(t);s.stop(t+dur+.02)}
function sineHit(t,f0,f1,dur,peak,dest){const o=actx.createOscillator(),g=actx.createGain();o.type="sine";o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur*.6);g.gain.setValueAtTime(peak,t);g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+.02)}
function drumHit(lane,t,vel,dest){const f=Math.min(1.3,Math.max(.15,vel/100));
 switch(lane){
  case"kick":sineHit(t,150,45,.28,.9*f,dest);noiseHit(t,.015,"highpass",3000,.7,.15*f,dest);break;
  case"snare":noiseHit(t,.16,"highpass",1500,.7,.5*f,dest);sineHit(t,220,150,.1,.3*f,dest);break;
  case"chat":noiseHit(t,.05,"highpass",7000,.7,.25*f,dest);break;
  case"ohat":noiseHit(t,.32,"highpass",6500,.7,.24*f,dest);break;
  case"tom2":sineHit(t,220,120,.25,.55*f,dest);break;
  case"tom1":sineHit(t,150,80,.32,.6*f,dest);break;
  case"crash":noiseHit(t,1.2,"highpass",5000,.5,.28*f,dest);break;
  case"bonh":sineHit(t,430,330,.13,.55*f,dest);noiseHit(t,.012,"highpass",3500,.7,.12*f,dest);break;
  case"bonl":sineHit(t,310,230,.16,.6*f,dest);noiseHit(t,.012,"highpass",3000,.7,.1*f,dest);break;
  case"cgm":sineHit(t,250,215,.09,.55*f,dest);break;
  case"cgo":sineHit(t,235,200,.22,.6*f,dest);noiseHit(t,.02,"highpass",2500,.7,.12*f,dest);break;
  case"cgl":sineHit(t,175,140,.3,.65*f,dest);break;
  case"cow":sineHit(t,580,560,.2,.3*f,dest);sineHit(t,860,840,.14,.2*f,dest);break;
  case"clav":sineHit(t,2500,2400,.07,.45*f,dest);break;
  case"mara":noiseHit(t,.05,"highpass",8500,.7,.18*f,dest);break;
  case"timb":sineHit(t,540,430,.14,.45*f,dest);noiseHit(t,.05,"highpass",3500,.7,.2*f,dest)}}
function auditionDrum(lane,vel){
 if(!$("audition").checked||DV.mute.has(lane))return;
 try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();if(actx.state=="suspended")actx.resume();
  if(!comp){comp=actx.createDynamicsCompressor();comp.connect(actx.destination)}
  const d=actx.createGain();d.gain.value=DV.vol;d.connect(comp);drumHit(lane,actx.currentTime+.01,vel,d)}catch(_){}}
function dUi(){$("dvol").value=String(Math.round(DV.vol*100));$("o-dvol").textContent=Math.round(DV.vol*100)+"%";$("dplay").checked=DV.play;$("dstep").value=String(DV.step)}
$("dvol").oninput=e=>{DV.vol=+e.target.value/100;$("o-dvol").textContent=e.target.value+"%";if(dout&&playing)dout.gain.setTargetAtTime(DV.vol,actx.currentTime,.02)};
$("dplay").onchange=e=>{DV.play=e.target.checked;drawDrums()};
$("dperc").onchange=()=>drawDrums();
$("dstep").onchange=e=>{DV.step=+e.target.value;drawDrums()};
$("dclear").onclick=()=>{if(!st.drums.size)return;pushUndo();st.drums.clear();drawDrums();$("rmsg").textContent="Cleared the drums."};
/* one-way sync (the roll drives the drum strip); a two-way sync fights itself over fractional scroll positions and flickers. Sideways wheel or shift+wheel over the strip scrolls the roll. */
gridwrap.addEventListener("scroll",()=>{const d=$("drumwrap");if(d.scrollLeft!==gridwrap.scrollLeft)d.scrollLeft=gridwrap.scrollLeft});
$("drumwrap").addEventListener("wheel",e=>{const dx=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.shiftKey?e.deltaY:0;if(dx){e.preventDefault();gridwrap.scrollLeft+=dx}},{passive:false});
function drawDrums(){
 if(!G)return;const dcv=$("dcv"),dg=$("dgcv"),x=dcv.getContext("2d"),gx2=dg.getContext("2d"),dpr=window.devicePixelRatio||1,GW=48,rh=ROWH,H=VL().length*rh,cols=G.cols,cw=G.cw,W=cols*cw,cu=cw/UN;
 dcv.style.width=W+"px";dcv.style.height=H+"px";dg.style.width=GW+"px";dg.style.height=H+"px";
 dcv.width=Math.round(W*dpr);dcv.height=Math.round(H*dpr);dg.width=GW*dpr;dg.height=Math.round(H*dpr);
 x.setTransform(dpr,0,0,dpr,0,0);gx2.setTransform(dpr,0,0,dpr,0,0);
 const cs=getComputedStyle(document.documentElement),c=n=>cs.getPropertyValue(n).trim();
 x.fillStyle=c("--white");x.fillRect(0,0,W,H);gx2.fillStyle=c("--white");gx2.fillRect(0,0,GW,H);
 gx2.font="10px 'Instrument Sans',system-ui,sans-serif";gx2.textBaseline="middle";
 VL().forEach((l,r)=>{const y=r*rh;if(r%2){x.fillStyle="rgba(0,0,0,.05)";x.fillRect(0,y,W,rh)}
  const off=DV.mute.has(l.id)||!DV.play;gx2.fillStyle=off?c("--mute"):c("--ink");gx2.globalAlpha=off?.55:1;gx2.fillText(l.name,6,y+rh/2);
  if(DV.mute.has(l.id)){const tw=gx2.measureText(l.name).width;gx2.fillRect(6,y+rh/2,tw,1)}gx2.globalAlpha=1});
 if(st.playCol>=0&&st.playCol<cols){x.fillStyle="rgba(255,212,0,.28)";x.fillRect(st.playCol*cw,0,cw,H)}
 x.strokeStyle=c("--line");x.lineWidth=1;x.beginPath();
 for(let r=0;r<=VL().length;r++){x.moveTo(0,Math.round(r*rh)+.5);x.lineTo(W,Math.round(r*rh)+.5)}
 for(let k=0;k<=cols;k++){if(k%st.num){const px=Math.round(k*cw)+.5;x.moveTo(px,0);x.lineTo(px,H)}}
 x.stroke();
 if(DV.step>1){x.setLineDash([2,3]);x.beginPath();for(let k=0;k<cols;k++)for(let j=1;j<DV.step;j++){const px=Math.round((k+j/DV.step)*cw)+.5;x.moveTo(px,0);x.lineTo(px,H)}x.stroke();x.setLineDash([])}
 x.strokeStyle=c("--mute");x.lineWidth=1.5;x.beginPath();for(let k=0;k<=cols;k+=st.num){const px=Math.round(k*cw)+.5;x.moveTo(px,0);x.lineTo(px,H)}x.stroke();
 const sw=cw/DV.step,hw=Math.max(4,Math.min(sw-3,22));
 for(const [k,v] of st.drums){const i=k.indexOf(":"),u=+k.slice(0,i),r=VL().findIndex(l=>l.id==k.slice(i+1));if(r<0||u>=cols*UN)continue;
  x.globalAlpha=(.35+v/127*.65)*(DV.mute.has(VL()[r].id)||!DV.play?.35:1);x.fillStyle=VL()[r].col;x.fillRect(u*cu+1,r*rh+2,hw,rh-4);x.globalAlpha=1}}
function dslot(px){const f=Math.max(0,Math.min(G.cols-1e-9,px/G.cw)),cell=Math.floor(f),S=DV.step,j=Math.min(S-1,Math.floor((f-cell)*S)),w=UN/S;return {u0:cell*UN+j*w,u1:cell*UN+(j+1)*w}}
function dhitIn(l,u0,u1){for(const k of st.drums.keys()){const i=k.indexOf(":"),u=+k.slice(0,i);if(u>=u0&&u<u1&&k.slice(i+1)==l)return k}return null}
let dpaint=null;
$("dcv").addEventListener("pointerdown",e=>{
 if(!G||(e.pointerType=="mouse"&&e.button!==0))return;
 const b=$("dcv").getBoundingClientRect(),r=Math.floor((e.clientY-b.top)/ROWH),l=VL()[r];if(!l)return;
 const sl=dslot(e.clientX-b.left),hit=dhitIn(l.id,sl.u0,sl.u1);pushUndo();
 if(hit){st.drums.delete(hit);dpaint={mode:"del",l:l.id,last:sl.u0}}
 else{st.drums.set(sl.u0+":"+l.id,100);auditionDrum(l.id,100);dpaint={mode:"add",l:l.id,last:sl.u0}}
 $("dcv").setPointerCapture(e.pointerId);e.preventDefault();drawDrums()});
$("dcv").addEventListener("pointermove",e=>{
 if(!dpaint||!G)return;const sl=dslot(e.clientX-$("dcv").getBoundingClientRect().left);if(sl.u0==dpaint.last)return;dpaint.last=sl.u0;
 const hit=dhitIn(dpaint.l,sl.u0,sl.u1);
 if(dpaint.mode=="del"&&hit)st.drums.delete(hit);else if(dpaint.mode=="add"&&!hit)st.drums.set(sl.u0+":"+dpaint.l,100);drawDrums()});
for(const t of["pointerup","pointercancel"])$("dcv").addEventListener(t,()=>{dpaint=null});
$("dcv").addEventListener("contextmenu",e=>{
 e.preventDefault();if(!G)return;const b=$("dcv").getBoundingClientRect(),l=VL()[Math.floor((e.clientY-b.top)/ROWH)];if(!l)return;
 const sl=dslot(e.clientX-b.left),hit=dhitIn(l.id,sl.u0,sl.u1);if(!hit)return;
 pushUndo();const v=st.drums.get(hit),nv=v>=120?60:v<=60?100:127;st.drums.set(hit,nv);auditionDrum(l.id,nv);drawDrums()});
$("dgcv").addEventListener("click",e=>{const l=VL()[Math.floor((e.clientY-$("dgcv").getBoundingClientRect().top)/ROWH)];if(!l)return;if(DV.mute.has(l.id))DV.mute.delete(l.id);else DV.mute.add(l.id);drawDrums()});
/* drum generator: kick and snare follow the meter groups (the cells where beats start and end), then hats, ghost notes, syncopation, fills and crashes */
/* Afro-Cuban percussion: son or rumba clave (3-2 or 2-3), a conga tumbao, alternating bongos, cowbell, maracas, and bongo/timbale fills. The patterns are written for 4/4 on sixteenth-note slots and simply repeat in other meters. */
function generateCuban(){
 const g=id=>+$(id).value/100,dens=g("gdhat"),touch=g("gdghost"),sy=g("gdsync"),fillP=g("gdfill");
 const cols=st.num*st.measures,S=st.den<=4?4:2;DV.step=S;$("dstep").value=String(S);$("dperc").checked=true;
 const sw=UN/S,D=new Map(),put=(s,l,v)=>{const u=s*sw;if(u<0||u>=cols*UN)return;D.set(u+":"+l,Math.max(1,Math.min(127,Math.round(v))))},has=(s,l)=>D.has(s*sw+":"+l);
 const steps=cols*S,k16=4/S,dir=Math.random()<.5?0:16,rum=Math.random()<.25;
 const clv=new Set((rum?[0,6,14,20,24]:[0,6,12,20,24]).map(x=>(x+dir)%32));
 const spb=st.num*S,barOf=s=>Math.floor(s/spb);
 const fills=new Set();
 for(let b=0;b<st.measures;b++){const pf=(b+1)%4==0?fillP:(b+1)%2==0?fillP*.45:0;if(pf&&Math.random()<pf)fills.add(b)}
 const bell=new Set();for(let b=0;b<st.measures;b++)if(Math.random()<dens*.9)bell.add(b);
 for(let s=0;s<steps;s++){
  const q=s*k16,q16=q%16,b=barOf(s),inFill=fills.has(b)&&(s%spb)>=spb-S;
  if(inFill)continue;
  if(Number.isInteger(q)){
   if(clv.has(q%32))put(s,"clav",q%32==0||q%32==16?104:96);
   /* conga tumbao, one two-beat cycle: heel, tip, slap, tip, heel, tip, open, open (slaps use the open lane at an accent) */
   const c=q%8,tip=Math.random()<.35+touch*.65;
   if(c==0)put(s,"cgm",80);else if(c==4)put(s,Math.random()<.4?"cgl":"cgm",Math.random()<.4?96:80);
   else if(c==1||c==3||c==5){if(tip)put(s,"cgm",46)}
   else if(c==2)put(s,"cgo",118);else put(s,"cgo",c==6?98:90);
   if(q%2==0){
    /* bongos alternate low and high on the eighth notes, accenting the high drum */
    if(Math.random()<.55+dens*.45)put(s,(q/2)%2==0?"bonl":"bonh",(q/2)%2==0?76:(q16==6||q16==14?104:70));
    if(bell.has(b))put(s,"cow",q16==4||q16==12?100:q16==6?90:68)}
   if(dens>0&&Math.random()<dens*.8)put(s,"mara",q%4==0?60:40);
   /* off-beat extras */
   if(q%2==1&&!has(s,"cgm")&&Math.random()<sy*.25)put(s,Math.random()<.5?"bonh":"cgm",44)}}
 /* fills: a descending roll on bongos, conga and timbale in the last beat, then an accent on the next downbeat */
 const roll=["bonh","bonh","bonl","cgo","bonh","bonl","cgm","cgl","timb","bonh","timb","bonl"];
 for(const b of fills){const s0=(b+1)*spb-S;for(let j=0;j<S;j++){const f=j/Math.max(1,S-1),l=roll[(j*2+rnd(0,1))%roll.length];put(s0+j,l,Math.round(66+f*44))}
  const nx=(b+1)*spb;if(nx<steps){put(nx,"timb",112);put(nx,"cgl",112)}}
 st.drums=D;return D.size}
function generateDrums(){
 if($("rdstyle").value=="cuban")return generateCuban();
 const g=id=>+$(id).value/100,hatD=g("gdhat"),ghost=g("gdghost"),sy=g("gdsync"),fillP=g("gdfill"),style=$("rdstyle").value,lock=$("rdlock").checked||style=="djent";
 const cols=st.num*st.measures,groups=meterGroups(),gs=new Set(),gl=new Set(),gStartOf=[];let a=0;
 groups.forEach((n,i)=>{gs.add(a);gStartOf.push(a);if(n>1)gl.add(a+n-1);a+=n});
 const P=R.riff;DV.step=P?P.spc:(st.den<=4?2:1);if(![1,2,3,4,6].includes(DV.step))DV.step=2;$("dstep").value=String(DV.step);
 const S=DV.step,sw=UN/S,D=new Map(),put=(u,l,v)=>{if(u<0||u>=cols*UN)return;D.set(u+":"+l,Math.max(1,Math.min(127,Math.round(v))))},has=(u,l)=>D.has(u+":"+l),del=(u,l)=>D.delete(u+":"+l);
 const mid=gStartOf[Math.floor(groups.length/2)],halfPos=groups.length>1?mid:Math.floor(st.num/2),bars=st.measures;
 const slots=[];for(let c=0;c<cols;c++)for(let j=0;j<S;j++)slots.push({u:c*UN+j*sw,c,j,pos:c%st.num,bar:Math.floor(c/st.num)});
 /* kick and snare */
 for(const o of slots){
  if(o.j==0){
   const isGS=gs.has(o.pos),isGL=gl.has(o.pos);
   if(style=="rock"||style=="break"){if(isGS&&!lock)put(o.u,"kick",o.pos==0?112:100);if(isGL&&(style=="rock"||Math.random()<.85))put(o.u,"snare",108)}
   else if(style=="half"||style=="djent"){if(o.pos==0&&!lock)put(o.u,"kick",112);if(o.pos==halfPos)put(o.u,"snare",110)}
   else if(style=="four"){const every=st.den<=4||isGS;if(every&&!lock)put(o.u,"kick",isGS?112:100);if(isGL)put(o.u,"snare",100)}
  }
  if(!lock||style=="break"){
   const p=style=="break"?.12+sy*.4:sy*.3;
   if(!has(o.u,"snare")&&!has(o.u,"kick")&&(o.j>0||!gs.has(o.pos))&&Math.random()<p)put(o.u,"kick",84+rnd(0,14))}
 }
 if(style=="break")for(const o of slots)if(o.j==0&&o.pos==0)put(o.u,"kick",115);
 /* locked kick: follow the riff hits, or the note starts of the low part */
 if(lock){
  const src=[];
  if(P)for(const e of P.ev)src.push({u:e.u,v:e.vel>=100?112:92});
  else{const seen=new Set();for(const [k] of st.notes){if(R.harm.has(k))continue;const [u,m]=k.split(":").map(Number);if(R.bassHi!=null&&m>R.bassHi&&[...st.notes.keys()].some(q=>+q.split(":")[1]<=R.bassHi))continue;if(!seen.has(u)){seen.add(u);src.push({u,v:96})}}}
  for(const e of src){const u=Math.round(e.u/sw)*sw;if(!has(u,"snare"))put(u,"kick",e.v)}
  for(const o of slots)if(o.j==0&&o.pos==0&&!has(o.u,"snare")&&!has(o.u,"kick"))put(o.u,"kick",112)}
 /* ghost snares */
 if(ghost>0)for(const o of slots){if(has(o.u,"snare")||has(o.u,"kick"))continue;if((o.j>0||!gl.has(o.pos))&&Math.random()<ghost*.22)put(o.u,"snare",36+rnd(0,16))}
 /* hats: four-on-the-floor uses open hats on the offbeats, djent keeps a pulse on the beats */
 for(const o of slots){
  if(style=="four"){const off=S>=2?o.j==Math.floor(S/2):!gs.has(o.pos);if(off&&hatD>0&&Math.random()<.35+hatD*.65)put(o.u,"ohat",86);if(o.j==0&&hatD>.5&&Math.random()<(hatD-.5))put(o.u,"chat",70);continue}
  if(style=="djent"&&o.j>0)continue;
  const pS=hatD==0?0:Math.min(1,.45+hatD*.55),p=o.j==0?pS:hatD;if(Math.random()>=p)continue;
  const v=o.j==0?(gs.has(o.pos)?100:86):62;
  if(o.j>0&&Math.random()<.15*hatD)put(o.u,"ohat",v+8);else put(o.u,"chat",v)}
 /* crashes and fills */
 for(const o of slots){if(o.j!=0||o.pos!=0)continue;if((o.bar==0&&Math.random()<.5)||(o.bar%4==0&&o.bar>0&&Math.random()<.25)){del(o.u,"chat");del(o.u,"ohat");put(o.u,"crash",112);if(!has(o.u,"kick"))put(o.u,"kick",110)}}
 for(let b=0;b<bars;b++){
  const pf=(b+1)%4==0?fillP:(b+1)%2==0?fillP*.45:0;if(!pf||Math.random()>=pf)continue;
  const fc=Math.min(st.num-1,rnd(1,2));if(fc<1)continue;const c0=(b*st.num+st.num-fc)*UN,c1=(b+1)*st.num*UN,fs=slots.filter(o=>o.u>=c0&&o.u<c1);
  for(const k of[...D.keys()]){const u=+k.split(":")[0];if(u>=c0&&u<c1)D.delete(k)}
  fs.forEach((o,i)=>{if(Math.random()<.8){const f=i/Math.max(1,fs.length-1),l=f<.34?"snare":f<.67?"tom2":"tom1";put(o.u,l,72+Math.round(f*38))}});
  const nx=c1;if(nx<cols*UN){del(nx,"chat");del(nx,"ohat");put(nx,"crash",114);put(nx,"kick",112)}}
 st.drums=D;return D.size}
