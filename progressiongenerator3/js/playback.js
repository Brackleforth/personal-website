/* playback.js: Audio: playing notes and the transport.
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
function tone(m,t,len,dest,bd,vel){
 const f=440*Math.pow(2,(m-69)/12),g=actx.createGain(),g2=actx.createGain(),o1=actx.createOscillator(),o2=actx.createOscillator(),end=t+len+.15;
 o1.type="triangle";o2.type="sine";o1.frequency.value=f;o2.frequency.value=f*2;g2.gain.value=.3;const tc=DET+tuneAt(m);o1.detune.value=tc;o2.detune.value=tc;
 if(bd)for(const [bt,ct] of bd){o1.detune.setValueAtTime(ct+tc,bt);o2.detune.setValueAtTime(ct+tc,bt)}
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16*Math.min(1.6,(vel||90)/90),t+.006);g.gain.exponentialRampToValueAtTime(.0005,end);
 o1.connect(g);o2.connect(g2);g2.connect(g);g.connect(dest||out);o1.start(t);o2.start(t);o1.stop(end+.02);o2.stop(end+.02)}
function schedule(){
 while(nextTime<actx.currentTime+.12){
  const cols=st.num*st.measures;
  if(nextCol>=cols){if(!$("loop").checked||BANK.auto){ending=true;endAt=nextTime;return}nextCol=0}
  const d=cellDur(),n=st.high-st.low+1;
  sched.push({col:nextCol,t:nextTime});
  for(const s of segments())if(s.c>=nextCol*UN&&s.c<(nextCol+1)*UN&&s.m>=st.low&&s.m<st.low+n){const off=(s.c-nextCol*UN)/UN*d,len=d*Math.min(s.L,cols*UN-s.c)/UN;if(s.g==null)tone(s.m,nextTime+off,len,null,null,st.vel.get(s.k));else playGamAt(s.g,s.m,nextTime+off,len,null,st.vel.get(s.k))}
  if(DV.play&&DV.vol>0)for(const [k,v] of st.drums){const i=k.indexOf(":"),u=+k.slice(0,i),l=k.slice(i+1);if(u>=nextCol*UN&&u<(nextCol+1)*UN&&!DV.mute.has(l))drumHit(l,nextTime+(u-nextCol*UN)/UN*d,v,dout)}
  nextTime+=d;nextCol++}}
function tick(){
 if(!playing)return;const now=actx.currentTime;
 if(ending&&$("loop").checked&&!BANK.auto&&now<endAt)ending=false;
 if(!ending)schedule();
 if(ending&&now>=endAt){if(BANK.auto){bankAdvance();return}stopPlay();return}
 while(sched.length>1&&sched[1].t<=now)sched.shift();
 const col=sched.length&&sched[0].t<=now?sched[0].col:-1;
 if(col!==st.playCol){st.playCol=col;
  if(col>=0&&G){const x=(col+.5)*G.cw,vw=gridwrap.clientWidth-48;if(x<gridwrap.scrollLeft||x>gridwrap.scrollLeft+vw-G.cw)gridwrap.scrollLeft=Math.max(0,x-vw*.1)}
  draw()}}
function startPlay(){
 actx=actx||new(window.AudioContext||window.webkitAudioContext)();actx.resume();
 if(!comp){comp=actx.createDynamicsCompressor();comp.connect(actx.destination)}
 out=actx.createGain();out.connect(comp);dout=actx.createGain();dout.gain.value=DV.vol;dout.connect(comp);
 playing=true;ending=false;nextCol=0;nextTime=actx.currentTime+.08;sched=[];
 timer=setInterval(tick,25);$("play").innerHTML="&#9632; Stop"}
function stopPlay(){
 clearInterval(timer);playing=false;st.playCol=-1;
 if(out){out.gain.setTargetAtTime(0,actx.currentTime,.02)}if(dout)dout.gain.setTargetAtTime(0,actx.currentTime,.02);
 $("play").innerHTML="&#9654; Play";draw()}
const BANK={items:[],auto:false,queue:[],pos:0,cur:null,seq:0,loaded:""};
$("play").onclick=()=>{if(playing){BANK.auto=false;stopPlay();bankRender()}else startPlay()};
