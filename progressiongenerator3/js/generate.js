/* generate.js: Generators: structure and chords, melody, block, bass, harmony, ornament placement.
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
/* randomizer */
const R={mode:"melody",start:"r",log:[],meta:new Map(),bassHi:null,harm:new Set(),bass:"upscale"};let startSig="";
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const wpick=ws=>{let t=ws.reduce((x,y)=>x+y,0),r=Math.random()*t;for(let i=0;i<ws.length;i++){r-=ws[i];if(r<0)return i}return ws.length-1};
const nearest=(list,x)=>list.reduce((b,m)=>Math.abs(m-x)<Math.abs(b-x)?m:b,list[0]);
let RANGE=null;
function visRange(){return RANGE||{lo:st.low,hi:st.high}}
function chordTones(ref){const pcs=chordInfo(ref).pcs,{lo,hi}=visRange(),o=[];for(let m=lo;m<=hi;m++)if(pcs.includes(m%12))o.push(m);return o}
function refreshStart(){
 const {lo,hi}=visRange(),sig=[st.chords[0],st.tonic,st.scale,lo,hi].join("|");
 if(sig==startSig)return;startSig=sig;
 const t=chordTones(st.chords[0]);
 if(R.start!="r"&&!t.includes(+R.start))R.start="r";
 $("rstart").innerHTML='<option value="r">Random chord tone</option>'+t.map(m=>`<option value="${m}">${name(m)}</option>`).join("");
 $("rstart").value=R.start}
function validRefs(){return variants().map((v,k)=>String(k+1))}
/* chord progressions by Western root-movement rules; roots are semitones above the tonic, so this works for any scale that has chords on those roots */
function progInfo(ref){const v=variants()[+ref-1],side=v.a||v.d;return {ref,root:side.root%12,fam:FAM[key(side.c.slice(0,3))]||"oth",pcs:chordInfo(ref).pcs}}
const ROOTW={0:0,1:.3,2:1.7,3:1,4:.8,5:3,6:.15,7:1.4,8:.7,9:1.3,10:.45,11:.2};
function progWeight(a,b){let w=ROOTW[(b.root-a.root+12)%12];w*=1+.25*b.pcs.filter(x=>a.pcs.includes(x)).length;
 if(a.root==7&&a.fam=="maj"&&b.root==0)w*=1.8;if(b.fam=="dim")w*=.4;else if(b.fam=="oth")w*=.6;return w}
function applyCadence(chords,pi,refs,kind){
 const k=chords.length;if(k<2)return null;
 const I=refs.find(r=>pi[r].root==0),V=refs.find(r=>pi[r].root==7&&pi[r].fam=="maj"),IV=refs.find(r=>pi[r].root==5&&pi[r].fam!="dim"&&pi[r].fam!="oth"),
  vi=refs.find(r=>pi[r].root==9&&pi[r].fam=="min")||refs.find(r=>pi[r].root==8&&pi[r].fam=="maj");
 const T=toriEndTones(),ok=r=>!T||toriCadOK(r,T);
 const can={perfect:k>=3&&V&&I&&ok(I),plagal:k>=3&&IV&&I&&ok(I),deceptive:k>=3&&V&&vi&&ok(vi),half:V&&(k>=3||I)&&ok(V)};
 const opts=["perfect","plagal","deceptive","half"].filter(c=>can[c]&&(kind=="auto"||kind==c));
 if(!opts.length)return null;
 const c=kind=="auto"?opts[wpick(opts.map(x=>({perfect:.5,plagal:.2,deceptive:.15,half:.15})[x]))]:opts[0];
 if(c=="perfect"){chords[k-2]=V;chords[k-1]=I}
 else if(c=="plagal"){chords[k-2]=IV;chords[k-1]=I}
 else if(c=="deceptive"){chords[k-2]=V;chords[k-1]=vi}
 else{chords[k-1]=V;if(k>=3){const pr=refs.filter(r=>r!=V&&pi[r].fam!="dim"&&pi[r].fam!="oth"),ws=pr.map(r=>progWeight(pi[r],pi[V]));if(pr.length)chords[k-2]=pr[wpick(ws)]}else chords[0]=I}
 for(let i=k-3;i>=0&&i>=k-3;i--)if(chords[i]==chords[i+1]){const alt=refs.filter(r=>r!=chords[i+1]&&(i==0||r!=chords[i-1]));if(alt.length&&i>0)chords[i]=pick(alt)}
 return c}
let lastCad=null;
function randomizeStructure(){
 if($("rcount").checked){
  const meas=st.measures,cols=st.num*meas,k=rnd(2,Math.min(8,meas)),c=[];
  for(let m=1;m<meas;m++)c.push(m*st.num);
  for(let i=c.length-1;i>0;i--){const j=rnd(0,i);[c[i],c[j]]=[c[j],c[i]]}
  const cuts=c.slice(0,k-1).sort((a,b)=>a-b),old=st.chords;
  st.bounds=[0,...cuts,cols];st.chords=Array.from({length:k},(_,i)=>old[i%old.length])}
 if($("rchords").checked){
  const refs=validRefs(),S=+$("gprog").value/100,pi={};refs.forEach(r=>pi[r]=progInfo(r));
  {const out=[Math.random()<.6+.4*S?"1":pick(refs)];
   for(let i=1;i<st.chords.length;i++){const prev=out[i-1];let r;
    if(Math.random()<S){const cand=refs.filter(x=>x!=prev);r=cand.length?cand[wpick(cand.map(x=>progWeight(pi[prev],pi[x])))]:pick(refs)}else r=pick(refs);
    out.push(r)}
   st.chords=out}
  for(let i=1;i<st.chords.length;i++)if(st.chords[i]==st.chords[i-1]&&refs.length>1)st.chords[i]=pick(refs.filter(r=>r!=st.chords[i-1]))
  lastCad=$("rcad").value=="none"?null:applyCadence(st.chords,pi,refs,$("rcad").value)
  const plain=i=>/^\d+$/.test(st.chords[i]);
  const insertBefore=(i,ref)=>{const a=st.bounds[i-1],b=st.bounds[i],len=b-a;
   if($("rcount").checked&&len>=2){const cut=len>=4&&Math.random()<.5?2:1;st.bounds.splice(i,0,b-cut);st.chords.splice(i,0,ref)}
   else if(i-1>0)st.chords[i-1]=ref};
  /* predominants first (before a V section), then secondary dominants (before any plain major or minor chord); neither overwrites a chord the other already made */
  const q=+$("gspre").value/100,avail=Object.keys(PRE).filter(id=>preInfo(id)),vr=vRefs();
  if(q>0&&avail.length&&vr.length)for(let i=st.chords.length-1;i>=1;i--){if(!vr.includes(st.chords[i])||!plain(i-1)||Math.random()>=q)continue;insertBefore(i,pick(avail))}
  const p=+$("gsdom").value/100;
  if(p>0)for(let i=st.chords.length-1;i>=1;i--){const t=st.chords[i];if(!plain(i)||!plain(i-1)||!domInfo(+t)||Math.random()>=p)continue;insertBefore(i,"d"+t)}}
 buildPole()}
function generate(style,xo){
 xo=xo||{};const arp=(style||R.mode)=="arp",{lo,hi}=visRange(),cols=st.num*st.measures,sc=SCALES[st.scale];
 const gv=id=>+$(id).value/100,allow=$("rlong").checked,force=xo.noforce?false:$("rforce").checked;
 let leapP=xo.noleap?0:Math.min(.9,gv("gleap")),restP=Math.min(.9,gv("grest"));
 const splitP=xo.nosplit?0:gv("gsplit"),tieP=xo.nosplit?0:gv("gtie"),syncP=xo.nosplit?0:gv("gsync"),kopts=[2,3,4].filter(k=>$("gdiv"+k).checked);
 const rk=()=>kopts.length&&Math.random()<Math.min(1,splitP+syncP*.4)?kopts[wpick(kopts.map(k=>k==2?.5:k==3?.2:.3))]:1,effK=(c,k)=>{const pre=st.sub[c];return pre?(pre==k?k:1):k};
 if(arp){leapP+=(1-leapP)*.5;restP*=.3}
 const longP=Math.min(.9,gv("glong")),dur=gv("gdur");
 const rel=m=>((m-st.tonic)%12+12)%12,A=new Set([...sc.ascending.normal,...sc.ascending.passing]),D=new Set([...sc.descending.normal,...sc.descending.passing]);
 const BL=$("rblue").checked?(sc.blue||[]):[],AS=new Set([...A,...D,...(sc.blue||[])]);
 const up=[],down=[];for(let m=lo;m<=hi;m++){if(A.has(rel(m))||BL.includes(rel(m)))up.push(m);if(D.has(rel(m))||BL.includes(rel(m)))down.push(m)}
 const secOf=c=>st.bounds.findIndex((b,i)=>i<st.bounds.length-1&&c>=b&&c<st.bounds[i+1]);
 const ct=st.chords.map(chordTones);
 if(!ct[0].length){return "No chord tones of the first chord are visible in this range."}
 const isB=c=>st.bounds.indexOf(c)>=0&&c<cols;
 /* rhythm pattern: build the rhythm for one half/quarter, copy it to every part, then cut it at chord changes and force a note on every chord change */
 let evs=null,patNote="";
 if($("rpat").checked){
  const dv=$("rdiv").value,div=dv=="either"?pick([2,4]):+dv,P=cols/div,tpl=[];
  for(let c=0;c<P;){
   if(c>0&&Math.random()<restP){c++;continue}
   let L=1;
   if(allow&&Math.random()<longP){const mx=Math.min(8,P-c);if(mx>=2){const f=.25+1.75*dur,ws=[];for(let k=2;k<=mx;k++)ws.push(Math.pow(f,k-2));L=2+wpick(ws)}}
   const kk=L==1?rk():1;tpl.push([c,L,kk,Array.from({length:Math.max(0,kk-1)},()=>Math.random()<tieP),kk>1&&Math.random()<syncP]);c+=L}
  const out=[];
  for(let q=0;q<div;q++)for(const [c,L,k,tt,sy] of tpl){let a=q*P+c;const end=a+L;
   for(const b of st.bounds)if(b>a&&b<end){out.push([a,b-a,1]);a=b}
   out.push([a,end-a,L==1?effK(a,k):1,tt,sy])}
  const have=new Set(out.map(e=>e[0]));
  for(const b of st.bounds.slice(0,-1))if(!have.has(b))out.push([b,1,1]);
  out.sort((x,y)=>x[0]-y[0]);evs=out;R.pat={div,P,tpl};
  patNote=`, rhythm repeated in ${div==2?"halves":"quarters"}`}
 else R.pat=null;
 let cur,dir=0,must=0;
 const sel=!xo.nostart&&R.start!="r"&&ct[0].includes(+R.start)?+R.start:pick(ct[0]);
 const lenAt=(c,si)=>{if(!allow||Math.random()>=longP)return 1;const mx=Math.min(8,st.bounds[si+1]-c);if(mx<2)return 1;
  const f=.25+1.75*dur,ws=[];for(let L=2;L<=mx;L++)ws.push(Math.pow(f,L-2));return 2+wpick(ws)};
 const pickDir=()=>{if(must)return must;const mid=(lo+hi)/2;let p=.5+(mid-cur)/(hi-lo+1)*.8+.12*dir;return Math.random()<Math.max(.08,Math.min(.92,p))?1:-1};
 /* moving up lands on ascending-set notes, moving down on descending-set notes */
 const scaleMove=(d,steps)=>{for(const dd of [d,-d]){const l=dd>0?up.filter(m=>m>cur):down.filter(m=>m<cur).reverse();if(l.length)return l[Math.min(steps,l.length)-1]}return cur};
 const chordMove=(t,d,k)=>{for(const dd of [d,-d]){const l=dd>0?t.filter(m=>m>cur&&(A.has(rel(m))||!AS.has(rel(m)))):t.filter(m=>m<cur&&(D.has(rel(m))||!AS.has(rel(m)))).reverse();if(l.length)return l[Math.min(k,l.length)-1]}return cur};
 const snap=(t,target)=>{let pool=t.filter(m=>m==cur||(m>cur?A:D).has(rel(m))||!AS.has(rel(m)));
  if(must){const s=pool.filter(m=>must>0?m>cur:m<cur);if(s.length)pool=s}
  if(!pool.length)pool=t;
  /* in a secondary dominant, favour its notes from outside the scale (above all the leading tone) so the chord is actually heard */
  const ex=pool.filter(m=>!AS.has(rel(m)));if(ex.length&&Math.random()<.45)pool=ex;
  return nearest(pool,target)};
 let col=0,lastSec=-1,ei=0,fixedL=0,fixedK=1,fixedT=null,fixedS=false,lastNote=null,lastMeta=null;
 const contra=xo.bassDirs?gv("gcontra"):0;
 const pickP=(col,si,landing,first,u0)=>{
  let p,leap=false,forced=must;
  if(first)p=sel;
  else{
   let d=pickDir();leap=!must&&Math.random()<leapP;
   const arpK=leap?rnd(2,Math.max(2,Math.min(3,ct[si].length-1))):1,stepK=leap?[2,3,4,5][wpick([.45,.3,.15,.1])]:1;
   const mv=d=>{let q;if(arp){const t=ct[si];q=landing?snap(t,cur):chordMove(t,d,arpK)}else{q=scaleMove(d,stepK);if(landing)q=snap(ct[si],q)}return q};
   p=mv(d);
   /* contrary-motion weight: when the bass changes note at this same moment, avoid moving the same way as it */
   const bd=xo.bassDirs&&xo.bassDirs.get(u0);
   if(bd&&!must&&Math.sign(p-cur)==bd&&Math.random()<contra){p=mv(-bd)}
   const act=p>cur?1:p<cur?-1:0,big=arp?leap:(leap||Math.abs(p-cur)>4);
   dir=act?(big?-act:act):dir;must=force&&big?-act:0;
   R.log.push({col,leap:big,forced,act});
   lastMeta=force?{lead:big?act:0,forced}:null}
  if(first)lastMeta=null;
  return p};
 while(col<cols){
  if(evs){const e=evs[ei++];if(!e)break;col=e[0];fixedL=e[1];fixedK=e[2]||1;fixedT=e[3]||null;fixedS=!!e[4]}
  const si=secOf(col),landing=si!==lastSec;
  if(!evs&&col>0&&!isB(col)&&Math.random()<restP){col++;continue}
  const L=evs?fixedL:lenAt(col,si),k=evs?fixedK:(L==1?effK(col,rk()):1);
  let prev=null,picked=false;
  /* syncopation: the first part of a divided cell holds the previous note (or rests), so the next note starts off the beat */
  const syncSlot0=k>1&&col>0&&!isB(col)&&(evs?fixedS:Math.random()<syncP);
  for(let s=0;s<k;s++){
   if(s==0&&syncSlot0){if(lastNote&&lastNote.end==col*UN){lastNote.len+=UN/k;lastNote.end+=UN/k;st.notes.set(lastNote.key,lastNote.len)}prev=null;continue}
   if(s>0&&Math.random()<restP*.4){prev=null;continue}
   /* tie: this part of the divided cell just continues the note before it */
   if(s>0&&prev&&(evs?(fixedT&&fixedT[s-1]):Math.random()<tieP)){prev.len+=UN/k;st.notes.set(prev.key,prev.len);if(lastNote){lastNote.len+=UN/k;lastNote.end+=UN/k}continue}
   const u=col*UN+s*(UN/k),p=pickP(col,si,landing&&!picked,col==0&&!picked,u),nl=k>1?UN/k:L*UN;
   picked=true;lastNote={key:u+":"+p,len:nl,end:u+nl};
   st.notes.set(u+":"+p,nl);cur=p;prev=k>1?{key:u+":"+p,len:UN/k}:null;
   if(lastMeta&&(lastMeta.lead||lastMeta.forced))R.meta.set(u+":"+p,lastMeta)}
  if(k>1)st.sub[col]=k;
  lastSec=si;col+=L}
 if(syncP>0)syncPush(syncP,lo,hi);
 return `Generated ${st.notes.size} notes (${arp?"arpeggio":"melody"}${patNote}).`}
/* Block mode: one long note per visible chord tone, spanning the whole chord section */
function generateBlock(){
 st.notes.clear();st.vel.clear();st.sub={};R.log=[];R.pat=null;
 for(let i=0;i<st.chords.length;i++){
  const a=st.bounds[i],len=st.bounds[i+1]-a;
  for(const m of chordTones(st.chords[i]))st.notes.set(a*UN+":"+m,len*UN)}
 return st.notes.size?`Generated ${st.notes.size} notes (block chords, ${st.chords.length} ${st.chords.length==1?"chord":"chords"}).`:"No chord tones are visible in this range."}

/* with "force stepwise other way after leap": an ornament may not bend the way the line has just leapt, nor against the forced step that follows.
   Only the ends that touch a neighbouring note matter: the start if the ornament opens the note, the landing if it closes it. */
function wayOk(g,nt,c0,n){
 const meta=R.meta&&R.meta.get(nt.k);if(!meta)return true;
 const [s,e]=ornEnds(g,nt.m),atS=c0==nt.c,atE=c0+n==nt.c+nt.L,ds=s-nt.m,de=e-nt.m;
 if(meta.lead){const a=meta.lead;if(atS&&ds*a>0)return false;if(atE&&de*a>0)return false}
 if(meta.forced){const f=meta.forced;if(atS&&ds*f>0)return false;if(atE&&de*f<0)return false}
 return true}
/* intended use of the raga gamakas: rules checked by the generator and shown as warnings in the manual ornament menu */
const GMINB=[1,1,1,1,1,2,3,2,1,1,2,2,2,2,3,3,2,3,1,1,1,2,2,2,1,2];   /* shortest span, in beats, that each ornament (library order) sounds sensible on */
const gneed=i=>Math.max(1,Math.ceil(GMINB[i]*st.den/4));
const GRULE={"Etra Jaru":{from:"below",start:1},"Irakka Jaru":{from:"above",start:1},"Nokku":{start:1},"Orikai":{end:1,nothigher:1},"Ravai":{from:"below",start:1},"Sphurita":{start:1,repeat:1},"Kampita":{},"Andolita":{},"Odukkal":{},"Vali":{}};
/* mode "ctx" checks the note and its neighbours, "pos" checks where on the note it sits, "all" checks both. Returns a reason, or "" when the use is as intended. */
function gamUsage(i,nt,c0,n,prev,next,mode){
 const g=GAMS[i],r=g&&g.kind=="raga"?GRULE[g.name]:null;if(!r)return "";
 const ctx=mode!="pos",pos=mode!="ctx",eq=(a,b)=>Math.abs(a-b)<1e-6;
 if(ctx){
  if(nt.L+1e-6<gneed(i))return `Meant for a note of ${GMINB[i]} ${GMINB[i]==1?"beat":"beats"} or more`;
  if(r.from=="below"&&!(prev&&prev.m<nt.m))return "Meant for a note approached from below";
  if(r.from=="above"&&!(prev&&prev.m>nt.m))return "Meant for a note approached from above";
  if(r.nothigher&&next&&next.m>nt.m)return "Meant for a note that is followed by a falling or level move";
  if(r.repeat&&!(prev&&prev.m==nt.m&&next&&next.m>nt.m))return "Meant for a repeated note in an ascending phrase"}
 if(pos){
  if(r.start&&!eq(c0,nt.c))return "Meant for the start of a note";
  if(r.end&&!eq(c0+n,nt.c+nt.L))return "Meant for the end of a note"}
 return ""}
function melRows(){const cols=st.num*st.measures;return [...st.notes].map(([k,L])=>{const [c,m]=k.split(":").map(Number);return {k,c:c/UN,m,L:Math.min(L/UN,cols-c/UN)}}).filter(r=>r.m>(R.bassHi??-1)&&!R.harm.has(r.k)).sort((a,b)=>a.c-b.c)}
function ornCtxAt(mid,c0u,nu){const rows=melRows(),i=rows.findIndex(r=>r.m==mid&&r.c*UN<=c0u+1e-6&&c0u<(r.c+r.L)*UN);return i<0?null:{nt:rows[i],prev:rows[i-1]||null,next:rows[i+1]||null,c0:c0u/UN,n:nu/UN}}
/* scatter random ornaments over the generated notes: at the start, middle or end of a note (long notes can take two) */
function placeOrnaments(w){
 st.orn=[];if(w<=0)return 0;
 const need=gneed,cols=st.num*st.measures;
 const rows=[...st.notes].map(([k,L])=>{const [c,m]=k.split(":").map(Number);return {k,c:c/UN,m,L:Math.min(L/UN,cols-c/UN)}}).filter(r=>r.m>(R.bassHi??-1)&&!R.harm.has(r.k)).sort((a,b)=>a.c-b.c);
 rows.forEach((r,i)=>{r.prev=rows[i-1]||null;r.next=rows[i+1]||null});
 const sc0=SCALES[st.scale],RGO=R.mode=="raag"&&hasRaga(sc0),USEOK=RGO&&$("rornuse").checked,bset=RGO&&sc0.bendStyle?new Set(sc0.bendStyle.map(x=>pcn(x.note))):new Set();
 let count=0;const meta=R.meta&&R.meta.size,wayAny=(g,nt)=>!R.meta.get(nt.k)||wayOk(g,nt,nt.c,1)||wayOk(g,nt,nt.c+nt.L-1,1)||wayOk(g,nt,nt.c+1,1);
 for(const nt of rows){
  const L=nt.L,used=[],bs=bset.has(pcn(nt.m-st.tonic));
  for(let pass=0;pass<2;pass++){
   if(pass&&L<4)break;
   if(Math.random()>=Math.min(1,(pass?w*.5:w)*(bs?1.8:1)))continue;
   const opts=GAMS.map((_,i)=>i).filter(i=>(GAMS[i].kind=="raga")==RGO&&need(i)<=L&&(!USEOK||!gamUsage(i,nt,nt.c,0,nt.prev,nt.next,"ctx"))&&ornOk(i,nt.m)&&(!meta||wayAny(i,nt)));if(!opts.length)continue;
   const g=bs&&RGO?opts[wpick(opts.map(i=>/Kampita|Andolita/.test(GAMS[i].name)?4:1))]:pick(opts),nd=need(g),n=pass==0&&Math.random()<(L<=2?.6:.15)?L:rnd(nd,Math.min(L,nd+Math.ceil(L/3)));
   const ok=c0=>c0>=nt.c&&c0+n<=nt.c+L&&!used.some(u=>c0<u[1]&&u[0]<c0+n);
   const mids=[];for(let c0=nt.c+1;c0<nt.c+L-n;c0++)if(ok(c0))mids.push(c0);
   const cand=[];if(ok(nt.c))cand.push([nt.c,.4]);if(L-n>0&&ok(nt.c+L-n))cand.push([nt.c+L-n,.3]);if(mids.length)cand.push([pick(mids),.3]);
   const good=cand.filter(x=>wayOk(g,nt,x[0],n)&&(!USEOK||!gamUsage(g,nt,x[0],n,nt.prev,nt.next,"pos")));if(!good.length)continue;cand.length=0;cand.push(...good);
   const c0=cand[wpick(cand.map(x=>x[1]))][0];
   st.orn.push({c0:c0*UN,n:n*UN,midi:nt.m,g});used.push([c0,c0+n]);count++}}
 return count}
/* bass line: filled into the lower part of the roll before the melody; the melody is then kept above it for this generation only */
const RUNK=["upscale","downscale","upchord","downchord"];
const scalePcs=()=>{const sc=SCALES[st.scale];return [...new Set([...sc.ascending.normal,...sc.ascending.passing])].sort((a,b)=>a-b)};
function blueState(){if(window.__modeReady)modeState();const has=!!(SCALES[st.scale].blue||[]).length,e=$("rblue");e.disabled=!has;e.parentElement.classList.toggle("off",!has);e.title=has?"":"This scale has no blue notes"}
blueState();
function runMax(){return /chord/.test(R.bass)?4:scalePcs().length}
function runState(){
 const el=$("gbrun"),mx=runMax(),fam=/chord/.test(R.bass)?"c":"s",on=RUNK.includes(R.bass)&&$("rbass").checked&&R.mode!="block";
 el.min=2;el.max=mx;if(R.runFam!=fam||+el.value>mx)el.value=Math.min(3,mx);R.runFam=fam;
 $("o-brun").textContent=el.value;el.disabled=!on;$("w-brun").classList.toggle("off",!on)}
/* semitones a run of n notes needs so it fits wherever it starts */
function runNeed(kind,n){
 if(/chord/.test(kind))return [8,12,16][n-2];
 const p=scalePcs(),z=p.length,at=i=>p[i%z]+12*Math.floor(i/z);let span=0,gap=0;
 for(let i=0;i<z;i++){span=Math.max(span,at(i+n-1)-at(i));gap=Math.max(gap,at(i+1)-at(i))}
 return span+gap+1}
/* top of the bass area, or null with a reason when the melody would be left under an octave */
function bassArea(){
 const n=st.high-st.low+1,kind=R.bass,run=RUNK.includes(kind)?+$("gbrun").value:0;
 const need=run?runNeed(kind,run):0,bn=Math.max(8,Math.round(n*.4),need);
 if(n-bn>=12)return {bh:st.low+bn-1};
 return {bh:null,why:run&&need>Math.max(8,Math.round(n*.4))?`a ${run}-note ${/chord/.test(kind)?"chord":"scale"} run needs about ${need} semitones`:"the bass needs about 8 semitones"}}
function generateBass(kind,bl,bh){
 const cols=st.num*st.measures,sc=SCALES[st.scale],rel=m=>((m-st.tonic)%12+12)%12,A=new Set([...sc.ascending.normal,...sc.ascending.passing]),D=new Set([...sc.descending.normal,...sc.descending.passing]);
 const scn=[],scd=[];for(let m=bl;m<=bh;m++){if(A.has(rel(m)))scn.push(m);if(D.has(rel(m)))scd.push(m)}
 const secOf=c=>st.bounds.findIndex((b,i)=>i<st.bounds.length-1&&c>=b&&c<st.bounds[i+1]);
 /* the ALL chord has no root of its own, so each ALL section gets its own random root, stacking pattern and run start instead of always climbing from the tonic or the bottom of the area */
 const isAll=si=>si>=0&&fixRef(st.chords[si])==="all",nrm=[];for(let m=bl;m<=bh;m++)if(sc.ascending.normal.includes(rel(m)))nrm.push(m);
 const avC=new Map(),rtC=new Map();let lastAll=-1;
 const allV=(si,n)=>{const key=si+":"+n;if(avC.has(key))return avC.get(key);let out=nrm.slice(0,n);
  if(nrm.length>=2)for(let tries=0;tries<8;tries++){const stride=[2,3,1,4][wpick([3,2,1,1])],span=(n-1)*stride;if(span>nrm.length-1)continue;
   const s0=rnd(0,nrm.length-1-span);if(s0==lastAll&&tries<7)continue;out=Array.from({length:n},(_,i)=>nrm[s0+i*stride]);lastAll=s0;break}
  avC.set(key,out);return out};
 const rootFor=si=>{if(rtC.has(si))return rtC.get(si);const tn=nrm.find(m=>rel(m)==0)??nrm[0]??scn[0],prev=[...rtC.values()].pop();let r=tn;
  if(nrm.length>1&&Math.random()>.3){for(let t=0;t<6;t++){r=nrm[rnd(0,nrm.length-1)];if(r!=prev)break}}rtC.set(si,r);return r};
 const tones=(ref,si,n)=>{if(fixRef(ref)==="all"&&nrm.length)return allV(si,n||4);const pcs=chordInfo(ref).pcs;let t=[];for(let m=bl;m<=bh;m++)if(pcs.includes(m%12))t.push(m);if(!t.length)for(let m=bl;m<=bl+12;m++)if(pcs.includes(m%12))t.push(m);return t};
 const put=(c,m,u0,len)=>st.notes.set((c*UN+u0)+":"+m,len);
 let short=0;const want=+$("gbrun").value;
 const runOf=(list,down)=>{let s=Math.max(0,list.findIndex(m=>rel(m)==0));if(s+want>list.length)s=0;const seq=list.slice(s,s+want);if(seq.length<want)short=seq.length;return down?seq.reverse():seq};
 if(!scn.length)return 0;
 if(kind=="drone"){const t=scn.filter(m=>rel(m)==0)[0]??scn[0],runs=[];
  for(let i=0;i<st.bounds.length-1;i++){const m=isAll(i)?rootFor(i):t,r=runs[runs.length-1];if(r&&r.m==m)r.e=st.bounds[i+1];else runs.push({m,s:st.bounds[i],e:st.bounds[i+1]})}
  for(const r of runs)put(r.s,r.m,0,(r.e-r.s)*UN)}
 else if(kind=="upscale"||kind=="downscale"){const down=kind=="downscale",lst=kind=="upscale"?scn:scd.length?scd:scn,seq=runOf(lst,down),per=new Map();let last=-1,j=0;
  for(let c=0;c<cols;c++){const si=secOf(c);if(si!=last){j=0;last=si}
   if(isAll(si)){let q=per.get(si);if(!q){const k=Math.min(want,lst.length);let s0=rnd(0,lst.length-k);if(s0==lastAll&&lst.length>k)s0=(s0+1)%(lst.length-k+1);lastAll=s0;q=lst.slice(s0,s0+k);if(down)q.reverse();per.set(si,q)}put(c,q[j%q.length],0,UN)}
   else put(c,seq[c%seq.length],0,UN);j++}}
 else if(kind=="upchord"||kind=="downchord"){let j=0,last=-1;for(let c=0;c<cols;c++){const si=secOf(c),t=tones(st.chords[si],si,want),k=Math.min(want,t.length);if(k<want)short=Math.max(short,k);if(si!=last){j=0;last=si}
   const seq=t.slice(0,k);if(kind=="downchord")seq.reverse();put(c,seq[j%seq.length],0,UN);j++}}
 else if(kind=="alberti"){const k=st.den>=8?1:2,pat=[0,2,1,2];let n=0,last=-1;
  for(let c=0;c<cols;c++){const si=secOf(c),t=tones(st.chords[si],si,3).slice(0,3);if(si!=last){n=0;last=si}
   if(k>1)st.sub[c]=k;
   for(let s=0;s<k;s++){put(c,t[pat[n%4]%t.length],s*(UN/k),UN/k);n++}}}
 else if(kind=="rifflock"){const P=R.riff;applyRiffGrid(P);
  for(const e of P.ev){if(e.si<0)continue;let m;if(isAll(e.si)&&nrm.length)m=rootFor(e.si);else{const pc=chordInfo(st.chords[e.si]).pcs[0];m=bl;while(m<=bh&&m%12!=pc)m++;if(m>bh)m=scn[0]}const key=e.u+":"+m;st.notes.set(key,e.len);st.vel.set(key,Math.min(127,e.vel+5))}}
 else{RANGE={lo:bl,hi:bh};try{generate("melody",kind=="walk"?{noleap:true,noforce:true,nosplit:true,nostart:true}:{nostart:true,nosplit:R.mode=="riff"})}finally{RANGE=null}}
 return short}
/* harmony: chord tones just below the melody (at least a minor third), anywhere above the bass, so its range may overlap the melody's.
   Normal: melody notes in divided cells are ignored and one long joined harmony note covers each run of divided cells in a chord section.
   Riff lock: one harmony chord per riff step-group event, with the riff's exact rhythm. */
function generateHarmony(opt,floor){
 const voices=parseInt(opt),lock=/lock/.test(opt),skipP=+$("ghskip").value/100,dropP=+$("ghdrop").value/100;
 const secOf=c=>st.bounds.findIndex((b,i)=>i<st.bounds.length-1&&c>=b&&c<st.bounds[i+1]);
 const mel=[...st.notes].map(([k,L])=>{const [u,m]=k.split(":").map(Number);return {u,m,L}}).filter(n=>n.m>floor&&(R.bassHi==null||n.m>R.bassHi)&&!R.harm.has(n.u+":"+n.m)).sort((a,b)=>a.u-b.u);
 let added=0;
 /* voice leading: each voice takes the chord tone nearest its previous note, and a move is avoided when it would run in parallel perfect fifths or octaves with the melody or another voice. "con" also prefers moving against the melody. "par" puts one voice a diatonic third below the melody (two scale steps, or three when that is under a minor third) */
 const mode=/par/.test(opt)?"par":/con/.test(opt)?"con":"std",SC=SCALES[st.scale],sset=new Set([...SC.ascending.normal,...SC.descending.normal]),relm=m=>((m-st.tonic)%12+12)%12;
 const ic=d=>Math.abs(d)%12,perf=d=>ic(d)==0||ic(d)==7;
 let pv=[],pm=null;
 const place=(u,len,minM,si,vel)=>{
  if(si<0)return;const pcs=chordInfo(st.chords[si]).pcs;const qs=[];
  if(mode=="par"&&sset.has(relm(minM))){let k=0,q=minM;while(q>floor+1&&k<8){q--;if(sset.has(relm(q))){k++;if(k>=2&&minM-q>=3)break}}if(k>=2&&minM-q>=3&&q>floor)qs.push(q)}
  if(!qs.length)for(let v=0;v<voices;v++){
   const c0=v?qs[v-1]-1:minM-3,cands=[];
   for(let x=c0;x>floor&&x>=c0-14;x--)if(pcs.includes(x%12))cands.push(x);
   if(!cands.length)break;
   const pvv=pv[v],cost=x=>{let c=pvv!=null?Math.abs(x-pvv):c0-x;
    if(mode=="con"&&pvv!=null&&pm!=null){const dm=minM-pm,dv=x-pvv;if(dm&&dv&&dm*dv>0)c+=4}return c};
   const bad=x=>{if(pvv==null)return false;const dv=x-pvv;if(!dv)return false;
    if(pm!=null&&(minM-pm)*dv>0&&perf(minM-x)&&ic(minM-x)==ic(pm-pvv))return true;
    for(let w=0;w<v;w++){const pw=pv[w];if(pw!=null&&(qs[w]-pw)*dv>0&&perf(qs[w]-x)&&ic(qs[w]-x)==ic(pw-pvv))return true}return false};
   const ok=cands.filter(x=>!bad(x)),pool=ok.length?ok:cands;
   let best=pool[0];for(const x of pool)if(cost(x)<cost(best))best=x;
   qs.push(best)}
  pv=qs.slice();pm=minM;
  /* sometimes drop the whole voicing another octave, if it still clears the bass and the bottom of the roll */
  if(qs.length&&Math.random()<dropP&&Math.min(...qs)-12>floor&&Math.min(...qs)-12>=st.low)for(let i=0;i<qs.length;i++)qs[i]-=12;
  for(const q of qs){const key=u+":"+q;if(!st.notes.has(key)){st.notes.set(key,len);R.harm.add(key);if(vel)st.vel.set(key,vel);added++}}};
 if(lock&&R.riff){
  if(R.riff.spc>1)for(let c=0;c<st.num*st.measures;c++)if(!st.sub[c])st.sub[c]=R.riff.spc;
  for(const e of R.riff.ev){if(Math.random()<skipP)continue;
   const cell=Math.floor(e.u/UN);if(st.sub[cell]&&st.sub[cell]!=R.riff.spc)continue;
   const m=mel.find(n=>n.u<=e.u&&e.u<n.u+n.L);if(!m)continue;
   place(e.u,e.len,m.m,secOf(cell),Math.max(40,e.vel-6))}
  return added}
 const groups=[];
 for(const n of mel){const cell=Math.floor(n.u/UN),si=secOf(cell),div=(st.sub[cell]||1)>1,g=groups[groups.length-1];
  if(div&&g&&g.div&&g.si==si&&cell<=g.last+1){g.end=Math.max(g.end,n.u+n.L,(cell+1)*UN);g.last=Math.max(g.last,cell);g.min=Math.min(g.min,n.m)}
  else groups.push(div?{div:true,si,u:cell*UN,end:Math.max(n.u+n.L,(cell+1)*UN),last:cell,min:n.m}:{div:false,si,u:n.u,end:n.u+n.L,last:cell,min:n.m})}
 for(const g of groups){if(Math.random()<skipP)continue;place(g.u,g.end-g.u,g.min,g.si)}
 return added}
/* after harmony exists: a long melody note may be cut to a shorter whole number of cells; its harmony note is left as it was */
function snipMelody(p){let n=0;if(p<=0)return 0;
 for(const [k,L] of [...st.notes]){const [u,m]=k.split(":").map(Number);
  if(R.harm.has(k)||(R.bassHi!=null&&m<=R.bassHi)||L<2*UN||u%UN)continue;
  if(Math.random()>=p)continue;
  const cells=Math.floor((L-1)/UN);if(cells<1)continue;
  st.notes.set(k,UN*rnd(1,cells));n++}
 return n}
/* a harmony note may copy the ornament of the melody note above it, except when it sits a perfect fifth below that note */
function copyOrnToHarmony(p){let n=0;if(p<=0||!R.harm.size)return 0;
 const hs=[...R.harm].map(k=>{const [u,m]=k.split(":").map(Number);return {u,m,L:st.notes.get(k)}}).filter(x=>x.L);
 for(const o of [...st.orn]){for(const x of hs){
  if(x.u>o.c0||x.u+x.L<o.c0+o.n)continue;
  if((((o.midi-x.m)%12)+12)%12==7)continue;
  if(Math.random()>=p||!ornOk(o.g,x.m))continue;
  if(st.orn.some(y=>y.midi==x.m&&y.c0<o.c0+o.n&&o.c0<y.c0+y.n))continue;
  st.orn.push({c0:o.c0,n:o.n,midi:x.m,g:o.g});n++}}
 return n}

