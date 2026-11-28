/* styles.js: Melody styles: syncopation, riff, bebop, aria and raag.
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
/* ===== metric strength, used by the syncopation weights ===== */
function meterGroups(){const n=st.num,T={1:[1],2:[2],3:[3],4:[2,2],5:[3,2],6:[3,3],7:[2,2,3],8:[3,3,2],9:[3,3,3],10:[3,3,2,2],11:[3,3,3,2],12:[3,3,3,3],13:[3,3,3,2,2],15:[3,3,3,3,3],17:[3,3,3,3,3,2],19:[3,3,3,3,3,2,2],21:[3,3,3,3,3,3,3],23:[3,3,3,3,3,3,3,2]};
 if(T[n])return T[n];const g=[];let r=n;while(r>=3){g.push(3);r-=3}if(r)g.push(r);return g}
/* 3 = bar start, 2 = start of a beat group, 1 = other cell start, .5 = middle of a cell, 0 = other off-beat positions */
function metricStrength(u){
 const cell=Math.floor(u/UN),w=u-cell*UN,pos=cell%st.num;
 if(w==0){if(pos==0)return 3;let a=0;for(const g of meterGroups()){if(a==pos)return 2;a+=g}return 1}
 return w*2==UN?.5:0}
/* share of note starts that fall off the beat (strength under 1), as a whole percent */
function syncIndex(){let on=0,off=0;for(const [k] of st.notes){if(R.harm.has(k))continue;const u=+k.split(":")[0];on++;if(metricStrength(u)<1)off++}return on?Math.round(100*off/on):0}
/* anticipation: a note on a beat may start one slot early (in a divided cell before it) and hold through the beat */
function syncPush(p,lo,hi){
 const list=[...st.notes].map(([k,L])=>{const [u,m]=k.split(":").map(Number);return {k,u,m,L}}).filter(n=>n.m>=lo&&n.m<=hi&&!R.harm.has(n.k)).sort((a,b)=>a.u-b.u);
 for(const n of list){
  if(n.u%UN||n.u==0)continue;const cell=n.u/UN;if(st.bounds.includes(cell))continue;
  const kp=st.sub[cell-1]||1;if(kp<2)continue;
  const prob=p*(metricStrength(n.u)>=2?1:.5);if(Math.random()>=prob)continue;
  const w=UN/kp,pu=n.u-w;
  const pv=list.find(x=>x!==n&&x.u<n.u&&x.u+x.L>pu);
  if(pv){if(pv.u+pv.L!=n.u)continue;if(pv.u==pu){st.notes.delete(pv.k);st.vel.delete(pv.k);pv.gone=true}else{pv.L=pu-pv.u;st.notes.set(pv.k,pv.L)}}
  const nk=pu+":"+n.m;if(st.notes.has(nk))continue;
  st.notes.delete(n.k);st.notes.set(nk,n.L+w);
  if(st.vel.has(n.k)){st.vel.set(nk,st.vel.get(n.k));st.vel.delete(n.k)}
  const mt=R.meta.get(n.k);if(mt){R.meta.delete(n.k);R.meta.set(nk,mt)}
  n.k=nk;n.u=pu;n.L+=w}}
/* ===== Riff style: a looping cycle of step groups, rhythm first ===== */
function riffSteps(){const s=$("rrsteps").value;if(s!="auto")return +s;return st.den<=4?4:st.den==8?2:1}
function snapScale(m){for(const d of[0,-1,1,-2,2])if(inScale(m+d))return m+d;return m}
function buildRiffPlan(){
 const g=id=>+$(id).value/100,cols=st.num*st.measures;
 let spc=riffSteps();if(R.bass=="alberti"&&$("rbass").checked)spc=st.den>=8?1:2;
 const stepU=UN/spc,total=cols*spc,N=Math.max(3,+$("grcycle").value),dens=g("grdens"),restW=g("grrest"),pitchW=g("grpitch"),mutW=g("grmut"),accS=g("gracc"),sy=g("grsync");
 const IV=[1,3,5,6,7,8,10],IW=[3,3,1,3,2,2,1],pickIv=()=>IV[wpick(IW)];
 const secOf=c=>st.bounds.findIndex((b,i)=>i<st.bounds.length-1&&c>=b&&c<st.bounds[i+1]);
 const base=[];let rem=N,first=true;
 while(rem>0){let size=rem<2?rem:[2,3,4,5][wpick([.3*(1-.5*sy),.35*(1+sy),.25*(1-.5*sy),.1*(1+sy)])];if(size>rem)size=rem;if(rem-size==1)size=rem;
  base.push({size,iv:first?0:(Math.random()<pitchW?pickIv():0),rest:!first&&Math.random()<restW,steps:Array.from({length:size},(_,k)=>k==0||Math.random()<dens?"hit":"sus")});first=false;rem-=size}
 const mutate=gr=>gr.map((x,i)=>{const c={...x,steps:[...x.steps]};if(i>0&&Math.random()<mutW){if(Math.random()<.6)c.iv=Math.random()<.5?0:pickIv();else c.rest=!c.rest}return c});
 const flat=gr=>{const a=[];for(const x of gr)x.steps.forEach((t,k)=>a.push({type:x.rest?"rest":t,iv:x.iv,start:k==0}));return a};
 const tpls=[flat(base)],ev=[];let cur=null;
 for(let i=0;i<total;i++){
  const ci=Math.floor(i/N),j=i%N;if(!tpls[ci])tpls[ci]=flat(mutate(base));const tp=tpls[ci][j];
  const cell=Math.floor(i/spc),bd=i>0&&i%spc==0&&st.bounds.includes(cell);
  if(tp.type=="rest"){cur=null;continue}
  if(tp.type=="hit"||bd||!cur){
   if(tp.type=="sus"&&!cur)continue;
   const vel=tp.start?Math.min(127,Math.round(80+accS*40)):78-rnd(0,8);
   cur={u:i*stepU,len:stepU,iv:tp.iv,si:secOf(cell),vel};ev.push(cur)}
  else cur.len+=stepU}
 /* syncopation: downbeats may rest, beat-start hits may slip one step early and hold through the beat, accents drift to the off-beats */
 if(sy>0){
  for(let a=0;a<ev.length;a++){const e=ev[a],s=metricStrength(e.u);
   if(e.u>0&&s>=3&&Math.random()<sy*.35){ev.splice(a,1);a--;continue}
   if(s>=1&&e.u>=stepU&&Math.random()<sy*.7){
    const nu=e.u-stepU;if(secOf(Math.floor(nu/UN))!=e.si)continue;
    const pv=ev[a-1];
    if(pv&&pv.u+pv.len>nu){if(pv.len>stepU&&pv.u+pv.len==e.u)pv.len-=stepU;else continue}
    e.u=nu;e.len+=stepU}}
  const accV=Math.min(127,Math.round(80+accS*40));
  for(const e of ev){const s=metricStrength(e.u);if(s<1&&Math.random()<sy)e.vel=accV;else if(s>=2&&Math.random()<sy*.6)e.vel=Math.min(e.vel,78-rnd(0,8))}}
 return {ev,spc,stepU,N}}
function applyRiffGrid(P){if(P.spc>1)for(let c=0;c<st.num*st.measures;c++)st.sub[c]=P.spc}
function generateRiff(){
 const P=R.riff,{lo,hi}=visRange();let n=0;applyRiffGrid(P);
 for(const e of P.ev){if(e.si<0)continue;const pc=chordInfo(st.chords[e.si]).pcs[0];let b=lo;while(b<=hi&&b%12!=pc)b++;if(b>hi)continue;
  let m=snapScale(b+e.iv);if(m>hi)m-=12;if(m<lo)continue;
  const key=e.u+":"+m;st.notes.set(key,e.len);st.vel.set(key,e.vel);n++}
 return `Generated ${n} notes (riff, ${P.N}-step cycle, ${P.spc==1?"one step per cell":P.spc+" steps per cell"}).`}

/* ===== Aria: a melody that sounds sung. It keeps to a comfortable window of the range, moves mostly by step with small leaps that recover the other way,
   puts chord tones on strong beats and non-chord tones only as steps, builds 1 to 4 measure phrases that rise to one high point and fall to a stable
   chord tone, ends alternate phrases on an open (third or fifth) and a closed (root) note, breathes at phrase ends, and repeats its opening rhythm and
   shape in later phrases. ===== */
const RAGA_KEYS=["mainNote","secondNote","frequentNotes","mustPlayNotes","sparseNotes","startNotes","restNotes","midRestNotes","supportNotes","avoidNotes","keyNotes","rangeEmphasis","ascentPath","descentPath","signaturePhrases"];
const hasRaga=sc=>RAGA_KEYS.some(k=>sc[k]!=null);
const pcn=n=>((n%12)+12)%12;
/* Raga fields are optional on every scale. Missing ones get Western defaults: tonic is the main note, the perfect fifth is frequent, everything else is equal. */
function ragaProps(sc){
 const allPc=[...new Set([...sc.ascending.normal,...sc.ascending.passing,...sc.descending.normal,...sc.descending.passing].map(pcn))];
 const nm=v=>v==null?null:new Set(v.map(x=>pcn(typeof x=="object"?x.note:x)));
 const mp=(v,d)=>new Map((v||[]).map(x=>typeof x=="object"?[pcn(x.note),x.mode||d]:[pcn(x),d]));
 const fq=mp(sc.frequentNotes,"free");if(!sc.frequentNotes&&!hasRaga(sc)&&allPc.includes(7))fq.set(7,"free");
 return {has:hasRaga(sc),ms:sc.mainNote!=null,main:sc.mainNote!=null?pcn(sc.mainNote):0,prov:sc.provenance||{},second:sc.secondNote!=null?pcn(sc.secondNote):-1,fq,sp:mp(sc.sparseNotes,"skip"),must:nm(sc.mustPlayNotes)||new Set(),
  start:nm(sc.startNotes),rest:nm(sc.restNotes),mid:nm(sc.midRestNotes),key:nm(sc.keyNotes)||new Set(),avoid:nm(sc.avoidNotes)||new Set(),range:sc.rangeEmphasis||"even",
  asc:nm(sc.ascentPath),desc:nm(sc.descentPath),phr:(sc.signaturePhrases||[]).map(p=>p.map(pcn))}}
function generateBebop(){
 const {lo,hi}=visRange(),cols=st.num*st.measures,sc=SCALES[st.scale],gv=id=>+$(id).value/100;
 const arpP=gv("gleap"),restP=gv("grest"),longP=gv("glong"),allow=$("rlong").checked,force=$("rforce").checked;
 const rel=m=>((m-st.tonic)%12+12)%12,A=new Set([...sc.ascending.normal,...sc.ascending.passing]),D=new Set([...sc.descending.normal,...sc.descending.passing]);
 const BL=$("rblue").checked?(sc.blue||[]):[];
 const secOf=c=>Math.max(0,st.bounds.findIndex((b,i)=>i<st.bounds.length-1&&c>=b&&c<st.bounds[i+1]));
 const ct=st.chords.map(chordTones);
 if(!ct[0].length)return "No chord tones of the first chord are visible in this range.";
 /* eighth notes when a cell is a beat (quarter or longer); one note per cell for eighth-note and shorter cells */
 const K=st.den<=4?2:1,span=hi-lo+1,W=Math.min(span,18),mid=(lo+hi)/2;
 const sel=R.start!="r"&&ct[0].includes(+R.start)?+R.start:null;
 const wl=Math.max(lo,Math.min(hi-W+1,Math.round(mid-W/2))),wh=wl+W-1,inW=m=>m>=wl&&m<=wh;
 const ctAt=c=>{const t=ct[secOf(c)]||ct[0],w=t.filter(inW);return w.length?w:t};
 /* scale notes strictly between a and b, listed from a toward b */
 const between=(a,b)=>{const S=b>a?A:D,o=[];for(let m=Math.min(a,b)+1;m<Math.max(a,b);m++)if(S.has(rel(m)))o.push(m);return b>a?o:o.reverse()};
 /* the chord tone that lands on the next beat: mostly a step or a skip away in the current direction, sometimes an arpeggio leap */
 const planT=(p0,c1,dir)=>{const t=ctAt(c1);
  for(const d of [dir,-dir]){let cand=t.filter(m=>m!=p0&&(d>0?m>p0:m<p0)&&inW(m));
   if(force&&K==1&&Math.abs(lm)>=3){const f=cand.filter(m=>(m-p0)*lm<0&&Math.abs(m-p0)<=2);if(f.length)cand=f}if(!cand.length)continue;
   return {t:cand[wpick(cand.map(m=>{const x=Math.abs(m-p0);return x<=2?.5:x<=5?.4:x<=9?.1+arpP:.04}))],dir:d}}
  return {t:p0,dir}};
 /* the off-beat eighth between two chord tones: a scale note (the bebop scale's passing tone does the job), a chromatic approach, an arpeggio note or a blue note */
 const offbeat=(p0,T,cc)=>{const up=T>p0,bt=between(p0,T),opts=[],ws=[];
  if(bt.length){opts.push(Math.random()<.6?bt[0]:bt[bt.length-1]);ws.push(.5)}
  /* no scale note fits between the two (a step apart, or a gap in the scale): use a scale neighbour of the target */
  if(!bt.length){const S=new Set([...A,...D]);for(const d of [up?-1:1,up?1:-1])for(let m=T+d,k=0;k<3;m+=d,k++)if(inW(m)&&m!=p0&&S.has(rel(m))){opts.push(m);ws.push(d==(up?-1:1)?.5:.2);break}}
  const ch=up?T-1:T+1;if(ch!=p0&&inW(ch)){opts.push(ch);ws.push(bt.length?.14:.3)}
  const ch2=up?T+1:T-1;if(ch2!=p0&&inW(ch2)&&Math.random()<.4){opts.push(ch2);ws.push(.05)}
  const ar=ctAt(cc).filter(m=>up?(m>p0&&m<T):(m<p0&&m>T));if(ar.length){opts.push(pick(ar));ws.push(arpP+.1)}
  if(BL.length&&Math.random()<.25){const bn=[];for(let m=Math.min(p0,T)-1;m<=Math.max(p0,T)+1;m++)if(BL.includes(rel(m))&&m!=p0&&m!=T&&inW(m))bn.push(m);if(bn.length){opts.push(pick(bn));ws.push(.35)}}
  if(force){
   /* gap fill: a leap (3+ semitones) is answered by a step of at most 2 in the other direction */
   if(Math.abs(lm)>=3){const sg=-Math.sign(lm),S2=new Set([...A,...D]);for(const d of [1,2]){const m=p0+sg*d;if(m!=T&&inW(m)&&(d==1||S2.has(rel(m)))){opts.push(m);ws.push(.5)}}}
   const oi=[];opts.forEach((m,i)=>{if(m==T)return;const d=m-p0;if(Math.abs(lm)>=3&&!(d*lm<0&&Math.abs(d)<=2))return;if(Math.abs(d)>=3&&!((T-m)*d<0&&Math.abs(T-m)<=2))return;oi.push(i)});
   if(oi.length)return opts[oi[wpick(oi.map(i=>ws[i]))]]}
  return opts.length?opts[wpick(ws)]:(up?T-1:T+1)};
 let n=0,phr=0,c=0,cur=null,dir=Math.random()<.55?-1:1,first=true,lm=0;
 const put=(c0,sl,p,len)=>{st.notes.set((c0*UN+sl*(UN/K))+":"+p,len);n++};
 const start=cc=>nearest(ctAt(cc),first&&sel!=null?sel:(cur==null?mid:cur+rnd(-5,5)));
 while(c<cols){
  const end=c+Math.min(cols-c,Math.max(2,Math.round(st.num*pick([1,1.5,2,2]))));phr++;
  let cc=c,p0;lm=0;
  if(K==2&&!first&&end-c>=3&&Math.random()<.35){
   /* pickup: the phrase starts on the off-beat and lands on a chord tone on the next beat */
   p0=start(c+1);const nb=between(p0,p0+(dir<0?12:-12)),ap=dir<0?p0+1:p0-1;
   const O=Math.random()<.55||!nb.length?ap:nb[0];put(c,1,inW(O)?O:ap,UN/2);st.sub[c]=2;cc=c+1}
  else p0=start(c);
  if(first&&sel==null)dir=p0>mid+3?-1:p0<mid-3?1:dir;
  while(cc<end){
   if(dir>0&&p0>wh-3)dir=-1;else if(dir<0&&p0<wl+3)dir=1;else if(Math.random()<.1)dir=-dir;
   if(cc==end-1){
    /* phrase ending: hold the last chord tone, or play it short and leave a gap */
    const lim=Math.max(1,(st.bounds[secOf(cc)+1]||cols)-cc);let L=1;
    if(allow&&Math.random()<Math.min(.9,.3+longP))L=Math.max(1,Math.min(lim,cols-cc,rnd(1,2)));
    if(L==1&&K==2&&Math.random()<.4){put(cc,0,p0,UN/2);st.sub[cc]=2}else put(cc,0,p0,L*UN);
    cur=p0;cc+=L;break}
   const pl=planT(p0,cc+1,dir);dir=pl.dir;const T=pl.t;
   if(K==2){
    if(Math.random()<restP*.45){put(cc,0,p0,UN/2);st.sub[cc]=2;cur=p0;lm=T-p0}
    else{const O=offbeat(p0,T,cc);put(cc,0,p0,UN/2);put(cc,1,O,UN/2);st.sub[cc]=2;cur=O;lm=T-O}}
   else{put(cc,0,p0,UN);cur=p0;lm=T-p0}
   p0=T;cc++}
  c=Math.max(cc,end);first=false;
  if(c<cols&&Math.random()<.3+restP*.5)c++}
 return `Generated ${n} notes (bebop, ${phr} ${phr==1?"phrase":"phrases"}${K==2?", eighth-note lines":""}).`}
function generateAria(raag){
 const {lo,hi}=visRange(),cols=st.num*st.measures,sc=SCALES[st.scale],gv=id=>+$(id).value/100;
 const leapP=gv("gleap"),restP=gv("grest"),longP=gv("glong"),dur=gv("gdur"),allow=$("rlong").checked,splitP=gv("gsplit"),tieP=gv("gtie"),
  motP=gv("gamot"),breathP=gv("gabr"),focus=gv("gawin"),kopts=[2,3,4].filter(k=>$("gdiv"+k).checked);
 const rel=m=>((m-st.tonic)%12+12)%12,A=new Set([...sc.ascending.normal,...sc.ascending.passing]),D=new Set([...sc.descending.normal,...sc.descending.passing]);
 const RG=raag?ragaProps(sc):(R.mode=="tori"&&sc.tori?toriProps(sc):null);
 if(RG){if(RG.asc){A.clear();RG.asc.forEach(x=>A.add(x))}if(RG.desc){D.clear();RG.desc.forEach(x=>D.add(x))}RG.avoid.forEach(x=>{A.delete(x);D.delete(x)})}
 const stab=RG&&RG.rest?new Set([...RG.rest,...(RG.mid||[]),...RG.key]):null;
 const rN=(x,cts,s)=>stab?((s&&RG.mid&&s.strength<2&&s.len>=UN*2)?RG.mid:stab).has(rel(x)):cts.includes(x);
 const BL=$("rblue").checked?(sc.blue||[]):[],AS=new Set([...A,...D,...(sc.blue||[])]);
 const secOf=c=>st.bounds.findIndex((b,i)=>i<st.bounds.length-1&&c>=b&&c<st.bounds[i+1]);
 const ct=st.chords.map(chordTones);
 if(!ct[0].length)return "No chord tones of the first chord are visible in this range.";
 /* comfortable window: a singer rarely covers more than about an octave and a half, so only part of a wide range is used */
 const span=hi-lo+1,W=span<=10?span:Math.max(Math.min(span,9),Math.round(span-(span-10)*focus));
 const mid=(lo+hi)/2,near=[...ct[0]].sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid)).slice(0,3);
 const sp0=RG&&RG.start?[...Array(hi-lo+1)].map((_,q)=>lo+q).filter(m=>RG.start.has(rel(m))).sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid)).slice(0,3):[];
 const sel=R.start!="r"&&ct[0].includes(+R.start)?+R.start:(sp0.length?pick(sp0):pick(near));
 const wl=Math.max(lo,Math.min(hi-W+1,sel-Math.round(W*.35)-rnd(0,2))),wh=wl+W-1;
 const inW=m=>m>=wl&&m<=wh;
 const lists=ct.map((t,si)=>{const ex=new Set(t.filter(m=>!AS.has(rel(m))));const mk=S=>{const o=[];for(let m=wl;m<=wh;m++)if(S.has(rel(m))||BL.includes(rel(m))||ex.has(m))o.push(m);return o};return {up:mk(A),dn:mk(D),ct:t.filter(inW)}});
 /* phrases */
 let bars=$("raphr").value;bars=bars=="auto"?pick([1,2,2,2,4]):+bars;while(bars*st.num<4&&bars<16)bars*=2;
 let pc=Math.max(2,Math.min(cols,bars*st.num));const ph=[];
 for(let a=0;a<cols;a+=pc)ph.push([a,Math.min(cols,a+pc)]);
 if(ph.length>1&&ph[ph.length-1][1]-ph[ph.length-1][0]<pc/2){const l=ph.pop();ph[ph.length-1][1]=l[1]}
 const metric=u=>metricStrength(u);
 const rhythm=(a,e,reuse)=>{const ev=[];let c=a,i=0;
  while(c<e){let L=1,k=1;
   if(reuse&&reuse[i]&&c+reuse[i].L<=e){L=reuse[i].L;k=reuse[i].k}
   else{
    if(allow&&Math.random()<Math.min(.95,longP*.7+.18)){const mx=Math.min(4,e-c);if(mx>=2){const f=.5+1.5*dur,ws=[];for(let q=2;q<=mx;q++)ws.push(Math.pow(f,q-2));L=2+wpick(ws)}}
    if(L==1&&kopts.length&&Math.random()<splitP*.8)k=pick(kopts)}
   for(const bd of st.bounds)if(bd>c&&bd<c+L){L=bd-c;break}
   if(L>1)k=1;
   ev.push({c,L,k});c+=L;i++}
  /* end the phrase on a longer note */
  const n=ev.length;if(n>=2&&ev[n-1].L==1&&ev[n-1].k==1&&ev[n-2].k==1&&!st.bounds.some(bd=>bd>ev[n-2].c&&bd<ev[n-1].c+1)&&Math.random()<.7){ev[n-2].L+=ev[n-1].L;ev.pop()}
  return ev};
 const toSlots=ev=>{const out=[];for(const e of ev){for(let j=0;j<e.k;j++){const u=e.c*UN+j*UN/e.k,len=e.k>1?UN/e.k:e.L*UN;
   if(j>0&&Math.random()<tieP&&out.length){out[out.length-1].len+=len;continue}
   out.push({c:e.c,u,len,div:e.k,first:j==0,strength:metric(u)})}}return out};
 let n=0,cur=sel,lastEnd=null,lastDir=0,motif=null,firstStart=null,firstRhy=null;
 const placed=[];
 ph.forEach(([a,b],pi)=>{
  const last=pi==ph.length-1,br=!last&&b-a>=3&&Math.random()<breathP?((b-a>=8&&Math.random()<.4)?2:1):0,e=b-br;
  const reuse=pi>0&&firstRhy&&Math.random()<motP?firstRhy:null;
  let ev=rhythm(a,e,reuse);if(pi==0)firstRhy=ev.slice(0,4).map(x=>({L:x.L,k:x.k}));
  if(last&&ev.length>=2&&ev[ev.length-1].L<2&&ev[ev.length-2].k==1&&ev[ev.length-1].k==1&&!st.bounds.some(bd=>bd>ev[ev.length-2].c&&bd<ev[ev.length-1].c+1)){ev[ev.length-2].L+=ev[ev.length-1].L;ev.pop()}
  const slots=toSlots(ev),ns=slots.length;if(!ns)return;
  const sEnd=secOf(slots[ns-1].c),LE=lists[sEnd];
  /* contour: where the phrase starts, peaks and lands */
  const climax=pi==Math.round((ph.length-1)*.65),fall=pi>0&&Math.random()<.25;
  let startP;
  if(pi==0)startP=sel;
  else{const L0=((l)=>{const f=RG&&RG.roles?l.filter(m=>!RG.roles.passing.has(rel(m))):l;return f.length?f:l})(lists[secOf(a)].ct);const want=(pi>0&&firstStart!=null&&Math.random()<motP)?firstStart:(lastEnd??cur);startP=L0.length?nearest(L0,want):cur;if(fall&&L0.length){const hiT=L0.filter(m=>m>=wl+W*.6);if(hiT.length)startP=nearest(hiT,startP+4)}}
  const phr=RG&&RG.phr.length&&Math.random()<.55?pick(RG.phr):null;
  if(phr&&(pi>0||!RG.start||RG.start.has(phr[0]))){const c=[];for(let mm=wl;mm<=wh;mm++)if(rel(mm)==phr[0])c.push(mm);if(c.length)startP=nearest(c,pi==0?startP:cur)}
  if(pi==0)firstStart=startP;
  const roots=LE.ct.filter(m=>m%12==chordInfo(st.chords[sEnd]).pcs[0]),others=LE.ct.filter(m=>m%12!=chordInfo(st.chords[sEnd]).pcs[0]);
  const pool=last?(roots.length?roots:LE.ct):(pi%2==0?(others.length?others:LE.ct):(roots.length?roots:LE.ct));
  const aim=wl+W*(.3+Math.random()*.2);
  const endP=pool.length?nearest(pool,aim):startP;
  let peakP=fall?startP:Math.min(wh-(climax?rnd(0,1):rnd(1,3)),Math.max(startP,endP)+(climax?rnd(5,9):rnd(2,6)));
  if(!climax&&!fall&&pi==ph.length-1&&ph.length>1)peakP=Math.min(peakP,Math.max(startP,endP)+3);
  peakP=Math.max(peakP,startP);
  const peakIdx=fall?0:Math.max(1,Math.min(ns-2,Math.floor(ns*(.5+Math.random()*.25))));
  const tgtAt=i=>i<=peakIdx?startP+(peakP-startP)*(i/Math.max(1,peakIdx)):peakP+(endP-peakP)*((i-peakIdx)/Math.max(1,ns-1-peakIdx));
  cur=startP;let lastLeap=0,reps=0,needStep=false,prevMove=0;const ivs=[];
  slots.forEach((s,i)=>{
   const si=secOf(s.c),Ls=lists[si],cts=Ls.ct;let m;
   /* a rest on a weak off-beat now and then */
   if(i>0&&i<ns-1&&s.div==1&&s.strength<3&&!needStep&&!lastLeap&&!st.bounds.includes(s.c)&&Math.random()<restP*.3*(s.strength<2?2.2:1)+(s.strength<2?.16:.06)){return}
   if(i==0)m=startP;
   else if(i==ns-1){
    let es=RG&&(RG.endSet||RG.rest);if(RG&&RG.tori&&lastCad&&last&&es){const cr=new Set(LE.ct.map(rel)),a=[...es].filter(x=>cr.has(x));if(a.length)es=new Set(a);else{const b=[...RG.rest||[]].filter(x=>cr.has(x));if(b.length)es=new Set(b)}}
    const rl=es?Ls.up.filter(x=>es.has(rel(x))):[];const near2=rl.length?rl:(cts.length?cts:Ls.up);const cand=[...new Set([endP,...near2])].filter(x=>inW(x));
    m=nearest(cand.filter(x=>near2.includes(x)).length?cand.filter(x=>near2.includes(x)):cand,endP);
    if(Math.abs(m-cur)>7&&near2.length){const closer=near2.filter(x=>Math.abs(x-cur)<=5);if(closer.length)m=nearest(closer,endP)}}
   else{
    const tgt=tgtAt(i),cand=[{m:cur,k:0}];
    let c1=0;for(const x of Ls.up)if(x>cur){c1++;if(c1<=7)cand.push({m:x,k:c1})}
    c1=0;for(let q=Ls.dn.length-1;q>=0;q--){const x=Ls.dn[q];if(x<cur){c1++;if(c1<=7)cand.push({m:x,k:-c1})}}
    const startSec=st.bounds.includes(s.c)&&s.first,diff=tgt-cur,sg=Math.sign(diff),nextEnd=i==ns-2;
    const ws=cand.map(({m:x,k})=>{const ak=Math.abs(k),mv=Math.sign(x-cur),d=Math.abs(x-cur);
     let w=[.45,1,.42,.2,.12,.06,.03,.025][ak];if(ak==0&&s.len<=UN)w*=2;
     if(ak>=3)w*=.35+leapP*2.6;else if(ak==2)w*=.8+leapP*1.2;
     if(d==6&&ak>=2)w=0;if(d>12)w=0;
     if(mv!==0){const pull=1+Math.min(2.4,Math.abs(diff)/3.5)*(nextEnd?1.6:1);w*=mv==sg?pull:1/pull}else if(Math.abs(diff)>2)w*=.4;
     if(lastLeap){if(mv==-lastLeap&&ak<=2)w*=3.5;else if(mv==lastLeap)w*=.12;else if(mv==0)w*=.3}
     if(k==0&&reps>=3)w=0;
     const isCT=rN(x,cts,s),strong=s.strength>=2||s.len>=UN*2;
     if(strong||startSec)w*=isCT?3:.15;else if(!isCT){if(ak>1)w=0}
     if(startSec&&!isCT)w*=.3;
     if(needStep){if(ak!=1)w=0;else if(mv==prevMove)w*=1.6}
     if(x<=wl||x>=wh)w*=.6;
     if(RG){const pc=rel(x);
      if(pc==RG.main&&(RG.ms||!RG.has))w*=RG.has?1.6:2;
      if(pc==RG.second)w*=1.7;
      const f=RG.fq.get(pc);if(f&&pc!=RG.main)w*=f=="rest"?(strong?2.4:1.4):1.6;
      if(RG.key.has(pc))w*=1.5;
      const spm=RG.sp.get(pc);if(spm)w*=spm=="skip"?.1:(strong?.12:.55);
      if(RG.range=="high")w*=.7+.6*(x-wl)/Math.max(1,W-1);else if(RG.range=="low")w*=1.3-.6*(x-wl)/Math.max(1,W-1);
      if(ak>=2&&RG.must.size){const L2=k>0?Ls.up:Ls.dn;for(const y of L2)if(k>0?(y>cur&&y<x):(y<cur&&y>x)){if(RG.must.has(rel(y))){w*=.04;break}}}
      if(phr&&i<phr.length&&pc==phr[i])w*=9}
     if(motif&&ivs.length<motif.length&&k===motif[ivs.length]&&Math.random()<motP*.8)w*=6;
     return w});
    const tot=ws.reduce((p,q)=>p+q,0);m=tot>0?cand[wpick(ws)].m:cur}
   const mv=Math.sign(m-cur),big=Math.abs(m-cur)>=5||(i>0&&Math.abs(m-cur)>=3&&false);
   const isCT=rN(m,cts,s);
   if(i>0){const stepsApart=(()=>{let c2=0;const L2=m>cur?Ls.up:Ls.dn;for(const x of L2)if(m>cur?(x>cur&&x<=m):(x<cur&&x>=m))c2++;return c2*(m>cur?1:-1)})();ivs.push(m==cur?0:stepsApart)}
   reps=m==cur?reps+1:0;
   lastLeap=big?mv:0;needStep=!isCT&&s.strength<2&&i>0&&i<ns-1&&Math.abs(m-cur)<=2&&mv!==0;prevMove=mv;
   cur=m;
   const peakNote=Math.abs(m-peakP)<1&&i>0&&i<ns-1;
   const key=s.u+":"+m,len=Math.min(s.len,cols*UN-s.u);
   if(len<=0)return;
   st.notes.set(key,len);st.vel.set(key,Math.max(50,Math.min(120,Math.round(80+(s.strength>=3?10:s.strength>=2?6:s.strength>=1?2:-4)+(peakNote?12:0)+rnd(-3,3)))));
   if(s.div>1)st.sub[s.c]=s.div;n++});
  if(pi==0)motif=ivs.slice(0,4);
  lastEnd=cur});
 const nb=Math.round(pc/st.num*10)/10;
 const nn=d=>NOTE[(st.tonic+d)%12],rgm=RG&&RG.tori?` Tori data used (selected reading of each role): ${TORI_ROLES.map(([k,l])=>RG.roles[k].size?l.toLowerCase()+" "+[...RG.roles[k]].sort((a,b)=>a-b).map(nn).join(" "):"").filter(Boolean).join("; ")}.`:R.mode=="tori"&&!RG?" No tori data on this scale, so plain Aria phrasing was used.":RG?(RG.has?` Raga data used: ${sc.name}, ${RG.ms?"main note "+nn(RG.main):"no main note given"}${RG.rest?", rests on "+[...RG.rest].map(nn).join(" "):", no rest notes given (chord tones used)"}. Confidence: ${Object.entries(RG.prov).map(([k,v])=>k+" "+v.confidence).join(", ")||"not recorded"}.`:" No raga data on this scale, so default weighting was used (tonic and fifth)."):"";
 return `Generated ${n} notes (${RG&&RG.tori?"tori":RG?"raag":R.mode=="tori"?"tori":"aria"}, ${ph.length} ${ph.length==1?"phrase":"phrases"} of ${nb} ${nb==1?"measure":"measures"}, singing range ${name(wl)} to ${name(wh)}).${rgm}`}
