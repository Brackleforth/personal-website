/* ornaments.js: Ornament library, playing and placing ornaments, context menus.
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
/* Ornament library: stored local MIDI copies, one ornament each, on C4 */
const GAMS=JSON.parse($("ornament-data").textContent).map(g=>{
 const bin=atob(g.b64),b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);g.bytes=b;return g});
function readMidi(b){
 let p=14,ppq=b[12]<<8|b[13];p+=8;const notes=[],bends=[],open={};let t=0,len=0;
 const rv=()=>{let v=0,c;do{c=b[p++];v=v<<7|c&127}while(c&128);return v};
 while(p<b.length){t+=rv();const s=b[p++];
  if(s==0xFF){const ty=b[p++],n=rv();p+=n;if(ty==0x2F)break}
  else if(s>>4==9&&b[p+1]>0){open[b[p]]=t;p+=2}
  else if(s>>4==8||s>>4==9){const m=b[p];if(open[m]!=null){notes.push({m,s:open[m],e:t});delete open[m]}p+=2}
  else if(s>>4==0xE){bends.push({t,v:(b[p]|b[p+1]<<7)-8192});p+=2}
  else if(s>>4==0xC)p+=1;else p+=2;len=Math.max(len,t)}
 return {ppq,notes,bends,len}}
GAMS.forEach(g=>g.md=readMidi(g.bytes));
function gamPitchAt(md,t){let v=0;for(const x of md.bends){if(x.t<=t)v=x.v;else break}return v/4096}
function drawGam(cv,g){
 const r=cv.getBoundingClientRect(),dpr=window.devicePixelRatio||1,w=cv.width=Math.max(60,Math.round(r.width*dpr)),h=cv.height=Math.round(46*dpr),c=cv.getContext("2d"),md=g.md;
 const cs=getComputedStyle(document.documentElement),ink=cs.getPropertyValue("--accent")||"#2f6f8f",mut=cs.getPropertyValue("--mute")||"#888";
 const span=5,y=m=>h*(1-(m-60+span/2)/span),x=t=>t/md.len*(w-2)+1;
 c.strokeStyle=mut;c.globalAlpha=.35;c.lineWidth=1;c.beginPath();c.moveTo(0,y(60));c.lineTo(w,y(60));c.stroke();c.globalAlpha=1;
 c.strokeStyle=ink;c.lineWidth=2*dpr;
 for(const n of md.notes){
  c.beginPath();const steps=Math.max(2,Math.round((n.e-n.s)/md.len*(w/2)));
  for(let i=0;i<=steps;i++){const t=n.s+(n.e-n.s)*i/steps,m=n.m+gamPitchAt(md,t);i?c.lineTo(x(t),y(m)):c.moveTo(x(t),y(m))}
  c.stroke()}}
function ensureAud(){
 actx=actx||new(window.AudioContext||window.webkitAudioContext)();if(actx.state=="suspended")actx.resume();
 if(!comp){comp=actx.createDynamicsCompressor();comp.connect(actx.destination)}
 if(!aud){aud=actx.createGain();aud.connect(comp)}return aud}
/* play one ornament snippet on a given MIDI note, stretched to sec seconds */
/* an ornament's depth follows the scale: "one step" is the distance to the neighbouring scale note above or below (a whole step in major, a minor third in a pentatonic) */
function stepNb(midi){
 const sc=SCALES[st.scale],rel=m=>((m-st.tonic)%12+12)%12,A=new Set([...sc.ascending.normal,...sc.ascending.passing]),D=new Set([...sc.descending.normal,...sc.descending.passing]);
 if($("rblue").checked)for(const b of sc.blue||[]){A.add(b);D.add(b)}
 let up=0,dn=0;for(let k=1;k<=12&&!up;k++)if(A.has(rel(midi+k)))up=k;for(let k=1;k<=12&&!dn;k++)if(D.has(rel(midi-k)))dn=k;
 return {up:up||2,dn:dn||2}}
function resolveGam(g,midi){
 const L=GAMS[g],md=L.md,nb=L.adapt?stepNb(midi):{up:2,dn:2},sem=v=>v>0?v/2*nb.up:v<0?v/2*nb.dn:0;
 return {len:md.len,notes:md.notes.map(n=>({p:midi+sem(n.m-60),s:n.s,e:n.e})),bends:md.bends.map(b=>({t:b.t,s:sem(b.v/4096)}))}}
/* play one ornament snippet on a given MIDI note, stretched to sec seconds */
function playGamAt(g,midi,t0,sec,dest,vel){
 const r=resolveGam(typeof g=="number"?g:GAMS.indexOf(g),midi),k=sec/r.len,bd=r.bends.length?r.bends.map(b=>[t0+b.t*k,b.s*100]):null;
 for(const n of r.notes)tone(n.p,t0+n.s*k,(n.e-n.s)*k,dest,bd,vel)}
function playGam(g){try{const a=ensureAud();playGamAt(g,60,actx.currentTime+.05,2*+$("gamspd").value,a)}catch(_){}}
async function saveFile(fname,data,msgEl,okText){
 let dl=null;try{dl=window.claude&&claude.use?await claude.use("downloads"):null}catch(_){}
 if(dl){try{await dl.save({filename:fname,data});msgEl.textContent=okText}
  catch(e){msgEl.textContent=e&&e.code=="declined"?"Download cancelled.":"Download failed: "+((e&&e.message)||"unavailable here.")}return}
 const url=URL.createObjectURL(new Blob([data])),a=document.createElement("a");a.href=url;a.download=fname;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);msgEl.textContent=okText}
function zipMany(files){
 const o=[],c=[],w=(a,v,n)=>{for(let i=0;i<n;i++)a.push(v>>>(8*i)&255)};let off=0;
 for(const [fname,data] of files){
  let crc=~0;for(const x of data)crc=CRC[(crc^x)&255]^(crc>>>8);crc=~crc>>>0;
  const nm=Array.from(new TextEncoder().encode(fname)),sz=data.length,lh=[];
  w(lh,0x04034b50,4);w(lh,20,2);w(lh,0,2);w(lh,0,2);w(lh,0,2);w(lh,33,2);w(lh,crc,4);w(lh,sz,4);w(lh,sz,4);w(lh,nm.length,2);w(lh,0,2);lh.push(...nm);
  w(c,0x02014b50,4);w(c,20,2);w(c,20,2);w(c,0,2);w(c,0,2);w(c,0,2);w(c,33,2);w(c,crc,4);w(c,sz,4);w(c,sz,4);w(c,nm.length,2);w(c,0,2);w(c,0,2);w(c,0,2);w(c,0,2);w(c,0,4);w(c,off,4);c.push(...nm);
  o.push(new Uint8Array(lh),data);off+=lh.length+sz}
 const cd=c.length,e=[];w(e,0x06054b50,4);w(e,0,2);w(e,0,2);w(e,files.length,2);w(e,files.length,2);w(e,cd,4);w(e,off,4);w(e,0,2);
 return new Blob([...o,new Uint8Array(c),new Uint8Array(e)])}
$("gamlist").innerHTML=GAMS.map((g,i)=>`<div class="gam"><b>${g.name}${g.derived?" <small>from recordings</small>":""}</b><div class="bt"><button data-p="${i}">&#9654; Play</button><button data-d="${i}">&#11015; .mid</button></div><canvas data-c="${i}" aria-label="Pitch shape of ${g.name}"></canvas><p>${g.desc}</p></div>`).join("");
const gamDraw=()=>document.querySelectorAll("#gamlist canvas").forEach(cv=>drawGam(cv,GAMS[+cv.dataset.c]));
gamDraw();addEventListener("resize",gamDraw);$("gamdet").addEventListener("toggle",()=>{if($("gamdet").open)gamDraw()});
$("gamlist").onclick=e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.p!=null)playGam(GAMS[+b.dataset.p]);
 else if(b.dataset.d!=null){const g=GAMS[+b.dataset.d];saveFile(g.file.replace(/\.mid$/,".zip"),zipMany([[g.file,g.bytes]]),$("gammsg"),`Saved ${g.file.replace(/\.mid$/,".zip")}. Unzip it to get ${g.file}.`)}};
$("gamall").onclick=()=>saveFile("ornaments.zip",zipMany(GAMS.map(g=>[g.file,g.bytes])),$("gammsg"),`Saved ornaments.zip with ${GAMS.length} MIDI files.`);

/* ornaments on the piano roll: segments, shape drawing, right-click interaction */
function noteSpanAt(col,midi){for(const [k,L] of st.notes){const [c,m]=k.split(":").map(Number);if(m==midi&&col>=c&&col<c+L)return {c,L}}return null}
/* an ornament's start and landing notes (the middle of a glide or wobble is not judged) and whether they are in the current scale */
function inScale(m){const sc=SCALES[st.scale],r=((m-st.tonic)%12+12)%12;return ($("rblue").checked&&(sc.blue||[]).includes(r))|| sc.ascending.normal.includes(r)||sc.ascending.passing.includes(r)||sc.descending.normal.includes(r)||sc.descending.passing.includes(r)}
function ornEnds(g,midi){
 const r=resolveGam(g,midi),ns=[...r.notes].sort((a,b)=>a.s-b.s||a.p-b.p),f=ns[0],l=ns.reduce((a,n)=>n.e>=a.e?n:a,ns[0]);
 const bendAt=t=>{let v=0;for(const b of r.bends){if(b.t<=t)v=b.s;else break}return v};
 return [Math.round(f.p+bendAt(f.s)),Math.round(l.p+bendAt(r.len))]}
const ornOk=(g,midi)=>ornEnds(g,midi).every(inScale);
/* both the start and the landing note are tones of the chord they sit in */
function chordPcsAt(col){const i=st.bounds.findIndex((b,k)=>k<st.bounds.length-1&&col>=b&&col<st.bounds[k+1]);return i<0?null:chordInfo(st.chords[i]).pcs}
function ornInChord(g,midi,c0,n){const [a,z]=ornEnds(g,midi),pa=chordPcsAt(Math.floor(c0/UN)),pz=chordPcsAt(Math.floor((c0+n-1)/UN));return !!pa&&!!pz&&pa.includes(((a%12)+12)%12)&&pz.includes(((z%12)+12)%12)}
function pruneOrn(){if(!st.orn.length&&!st.pend)return;st.orn=st.orn.filter(o=>{const s=noteSpanAt(o.c0,o.midi);return s&&o.c0+o.n<=s.c+s.L})}
function segments(){
 const out=[];
 for(const [k,L] of st.notes){const [c,m]=k.split(":").map(Number);
  const os=st.orn.filter(o=>o.midi==m&&o.c0>=c&&o.c0+o.n<=c+L).sort((a,b)=>a.c0-b.c0);let p=c;
  for(const o of os){if(o.c0>p)out.push({c:p,m,L:o.c0-p,k});out.push({c:o.c0,m,L:o.n,g:o.g,k});p=o.c0+o.n}
  if(p<c+L)out.push({c:p,m,L:c+L-p,k})}
 return out}
function ornShape(c,g,x,y,w,h){
 const md=g.md,amp=h*.36,cy=y+h/2,sx=t=>x+3+t/md.len*(w-6);
 c.strokeStyle="#fff";c.lineWidth=1.6;c.lineJoin="round";
 for(const n of md.notes){c.beginPath();const steps=Math.max(2,Math.round((n.e-n.s)/md.len*(w/2)));
  for(let i=0;i<=steps;i++){const t=n.s+(n.e-n.s)*i/steps,m=(n.m-60)+gamPitchAt(md,t),yy=cy-Math.max(-1.2,Math.min(1.2,m/2))*amp;i?c.lineTo(sx(t),yy):c.moveTo(sx(t),yy)}
  c.stroke()}}
const omenu=document.createElement("div");omenu.className="ornmenu";omenu.hidden=true;omenu.setAttribute("role","menu");document.body.appendChild(omenu);
let omCtx=null;
function closeMenu(){omenu.hidden=true;omCtx=null;if(st.pend){st.pend=null;draw()}}
function openMenu(x,y,o){
 omCtx=o;const cur=o.edit?o.edit.g:-1,mid=o.edit?o.edit.midi:o.midi,mc0=o.edit?o.edit.c0:o.c0,mn=o.edit?o.edit.n:o.n;
 const cx=ornCtxAt(mid,mc0,mn),usage=i=>cx&&GAMS[i].kind=="raga"?gamUsage(i,cx.nt,cx.c0,cx.n,cx.prev,cx.next,"all"):"";
 const grp=(t,k)=>`<h4>${t}</h4>`+GAMS.map((g,i)=>{if(g.kind!=k)return "";const u=usage(i),tip=[ornOk(i,mid)?"":"Starts or lands on a note outside the current scale. You can still use it.",u?u+". You can still use it.":""].filter(Boolean).join(" ");return `<button role="menuitem" data-g="${i}"${i==cur?' class="cur"':''}${tip?` title="${tip}"`:""}>${g.name}${ornOk(i,mid)?(ornInChord(i,mid,mc0,mn)?'<span class="good">in chord</span>':""):'<span class="warn">outside scale</span>'}${u?'<span class="warn">unusual use</span>':""}</button>`}).join("");
 omenu.innerHTML=`<h3>${o.edit?"Change ornament":"Apply ornament"}</h3>`+grp("Slides and bends","bend")+grp("Short notes","notes")+grp("Raga gamakas","raga")+(o.edit?'<hr><button role="menuitem" data-rm="1">Remove ornament</button>':"");
 omenu.hidden=false;const r=omenu.getBoundingClientRect();
 omenu.style.left=Math.max(4,Math.min(x,innerWidth-r.width-4))+"px";omenu.style.top=Math.max(4,Math.min(y,innerHeight-r.height-4))+"px";
 const f=omenu.querySelector("button.cur")||omenu.querySelector("button");if(f)f.focus()}
omenu.onclick=e=>{
 const b=e.target.closest("button");if(!b||!omCtx||b.disabled)return;const c=omCtx;let aud_=null;
 if(b.dataset.split){const k=+b.dataset.split;pushUndo();if(k<2)delete st.sub[c.split];else st.sub[c.split]=k;omCtx=null;omenu.hidden=true;draw();return}
 pushUndo();
 if(b.dataset.rm)st.orn=st.orn.filter(o=>o!==c.edit);
 else{const g=+b.dataset.g;
  if(c.edit){c.edit.g=g;aud_=c.edit}
  else{const o={c0:c.c0,n:c.n,midi:c.midi,g};st.orn=st.orn.filter(x=>!(x.midi==o.midi&&x.c0<o.c0+o.n&&o.c0<x.c0+x.n));st.orn.push(o);aud_=o}}
 omCtx=null;omenu.hidden=true;st.pend=null;draw();
 if(aud_&&$("audition").checked)try{const a=ensureAud();playGamAt(aud_.g,aud_.midi,actx.currentTime+.02,Math.min(aud_.n/UN*cellDur(),3),a)}catch(_){}}
document.addEventListener("pointerdown",e=>{if(!omenu.hidden&&!omenu.contains(e.target))closeMenu()},true);
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!omenu.hidden)closeMenu()});
addEventListener("resize",()=>{if(!omenu.hidden)closeMenu()});
let rp=null;
/* true when a note or ornament starts or ends inside a cell (not on its edges), which would be cut apart by changing the cell's division */
function cellHasInnerEdge(cell){
 const a=cell*UN,z=a+UN,inside=v=>v>a&&v<z;
 for(const [k,L] of st.notes){const c=+k.split(":")[0];if(inside(c)||inside(c+L))return true}
 return st.orn.some(o=>inside(o.c0)||inside(o.c0+o.n))}
function openSplitMenu(x,y,cell){
 omCtx={split:cell};const cur=st.sub[cell]||1,lock=cellHasInnerEdge(cell),why=' disabled title="A note or ornament starts or ends inside this cell. Remove it first to change the division."';
 omenu.innerHTML=`<h3>Divide this cell</h3>`+[2,3,4].map(k=>`<button role="menuitem" data-split="${k}"${k==cur?' class="cur"':""}${lock&&k!=cur?why:""}>Into ${k} equal parts${k==cur?" (current)":""}</button>`).join("")+(cur>1?`<hr><button role="menuitem" data-split="1"${lock?why:""}>Back to one part</button>`:"");
 omenu.hidden=false;const r=omenu.getBoundingClientRect();
 omenu.style.left=Math.max(4,Math.min(x,innerWidth-r.width-4))+"px";omenu.style.top=Math.max(4,Math.min(y,innerHeight-r.height-4))+"px";
 const f=omenu.querySelector("button:not([disabled])");if(f)f.focus()}
cv.addEventListener("contextmenu",e=>e.preventDefault());
cv.addEventListener("pointerdown",e=>{
 if(!G||e.pointerType!="mouse"||e.button!==2)return;e.preventDefault();
 const b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;if(x<G.gut)return;
 const sl=slotAt(x),r=Math.floor(y/G.rh);if(!sl||r<0||r>=G.n)return;
 const midi=st.low+G.n-1-r,sp=noteSpanAt(sl.u0,midi);
 if(!sp){rp={kind:"split",cell:sl.cell};cv.setPointerCapture(e.pointerId);return}
 rp={kind:"orn",a0:sl.u0,a1:sl.u1,midi,lo:sp.c,hi:Math.min(sp.c+sp.L,G.cols*UN),drag:false,sp,ex:st.orn.find(o=>o.midi==midi&&sl.u0>=o.c0&&sl.u0<o.c0+o.n)||null};
 cv.setPointerCapture(e.pointerId)});
cv.addEventListener("pointermove",e=>{
 if(!rp||rp.kind!="orn"||!G)return;const sl=slotAt(e.clientX-cv.getBoundingClientRect().left);
 if(sl.u0!=rp.a0)rp.drag=true;
 if(rp.drag){const a=Math.max(rp.lo,Math.min(rp.a0,sl.u0)),z=Math.min(rp.hi,Math.max(rp.a1,sl.u1));st.pend={c0:a,n:z-a,midi:rp.midi};draw()}});
cv.addEventListener("pointerup",e=>{
 if(!rp||e.button!==2)return;const q=rp;rp=null;
 if(q.kind=="split"){openSplitMenu(e.clientX,e.clientY,q.cell);return}
 if(!q.drag&&q.ex){openMenu(e.clientX,e.clientY,{edit:q.ex});return}
 if(!q.drag)st.pend={c0:q.sp.c,n:Math.max(1,Math.min(q.sp.c+q.sp.L,G.cols*UN)-q.sp.c),midi:q.midi};
 draw();openMenu(e.clientX,e.clientY,{c0:st.pend.c0,n:st.pend.n,midi:st.pend.midi})});
cv.addEventListener("pointercancel",()=>{if(rp){rp=null;st.pend=null;draw()}});
