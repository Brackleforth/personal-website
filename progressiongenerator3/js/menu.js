/* menu.js: Scale menu and search, tuning offer, range, tonic, time signature, sync.
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
/* controls */
/* categorized scale menu: hover (or arrow keys) over a category to list its scales */

const CATS=[];SCALES.forEach((s,i)=>{let c=CATS.find(x=>x.name==(s.category||"Other"));if(!c)CATS.push(c={name:s.category||"Other",items:[]});c.items.push(i)});
const GROUPS=[];CATS.forEach((c,ci)=>{const ps=c.name.split(" - "),wm=(ps[0]=="Western + Modes"||ps[0]=="Iran")&&ps.length>1,multi=wm||ps.length>=3,gn=wm?ps[0]:multi?ps.slice(0,-1).join(" - "):c.name;let g=GROUPS.find(x=>x.name==gn);if(!g)GROUPS.push(g={name:gn,cats:[],subs:multi});g.cats.push(ci);c.sub=wm?ps.slice(1).join(" - "):multi?ps[ps.length-1]:null});
/* groups are listed under mini-headers by region; a group not listed here goes last under "Other" */
const REGIONS=[["Western",["Western + Modes"]],["North America",["America North - Jazz","America North - Blues","America North - Bebop"]],["South America",["America South - Andes","America South - Brazil"]],["Europe",["Hungary","Greece","Spain","Klezmer","Balkans","Georgia","Armenia"]],["Middle East",["Arab - Maqam","Turkey - Makam","Iran"]],["Asia",["India North - Hindustani","India South - Mela","China","Japan","Korea","Indonesia - Java","Indonesia - Bali","Thailand","Vietnam","Central Asia - Uzbekistan and Tajikistan"]],["Africa",["Africa West - Kora","Ethiopia"]],["Other",["Eponymous"]]];
GROUPS.forEach(g=>{let r=REGIONS.length-1,k=999;REGIONS.forEach(([n,l],ri)=>{const x=l.indexOf(g.name);if(x>=0){r=ri;k=x}});g.region=REGIONS[r][0];g.ord=r*1000+k});
GROUPS.sort((a,b)=>a.ord-b.ord);
const regionHead=(i,cls)=>GROUPS[i].region!=(GROUPS[i-1]||{}).region?`<div class="${cls}" role="presentation">${GROUPS[i].region}</div>`:"";
const sbtn=$("scalebtn"),smenu=$("scalemenu"),sdd=$("scale");let gAct=0,cAct=0;
const scaleLabel=()=>{sbtn.firstElementChild.textContent=SCALES[st.scale].name};
const catOf=i=>CATS.findIndex(c=>c.items.includes(i)),grpOf=ci=>GROUPS.findIndex(g=>g.cats.includes(ci));
const itemBtn=(i,cat)=>`<button type="button" role="menuitemradio" aria-checked="${i==st.scale}" data-s="${i}">${SCALES[i].name}${cat?`<small class="scat">${CATS[catOf(i)].name}</small>`:""}${(SCALES[i].blue||[]).length?'<small class="rgm" title="Has blue notes (the Allow blue notes option applies)">blues</small>':""}${hasRaga(SCALES[i])?'<small class="rgm" title="Has raga data (used by the Raag style)">raga</small>':""}${SCALES[i].tori?'<small class="rgm" title="Has tori data: principal, final, center and passing tones (used by the Tori style)">tori</small>':""}</button>`;
/* a group with sub-categories (the Mela chakras) shows them as headings inside the one list, so the right side keeps the same shape for every group */
/* the wheel stays with a list only while that list can still scroll; a list with nothing to scroll lets the page scroll (class ovf = overflowing) */
function markOverflow(){smenu.querySelectorAll(".sdcats,.sditems").forEach(e=>e.classList.toggle("ovf",e.scrollHeight>e.clientHeight+1))}
addEventListener("resize",()=>{if(!smenu.hidden)markOverflow()});
/* over the menu the wheel never moves the page: a list that can scroll handles it itself (and keeps it at its ends, see overscroll-behavior), anywhere else in the menu the wheel is simply ignored. Ctrl+wheel (zoom) is left alone. */
smenu.addEventListener("wheel",e=>{if(e.ctrlKey)return;const c=e.target.closest(".sdcats,.sditems");if(!c||!c.classList.contains("ovf"))e.preventDefault()},{passive:false});
function fillItems(){const b=smenu.querySelector(".sditems"),g=GROUPS[gAct];
 b.innerHTML=g.subs?g.cats.map(ci=>`<div class="sdsub" role="presentation">${CATS[ci].sub}</div>`+CATS[ci].items.map(i=>itemBtn(i,false)).join("")).join(""):CATS[cAct].items.map(i=>itemBtn(i,false)).join("");b.scrollTop=0;markOverflow()}
/* search: every typed word has to appear in the scale name or its category ("#" is read as "sharp") */
const sNorm=t=>String(t).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/#/g,"sharp");
function scaleSearch(q){
 const box=smenu.querySelector(".sditems"),words=sNorm(q).split(/\s+/).filter(Boolean);
 smenu.classList.toggle("srch",words.length>0);
 if(!words.length){showGroup(grpOf(catOf(st.scale)),catOf(st.scale));return}
 const hit=SCALES.map((s,i)=>i).filter(i=>{const h=sNorm(SCALES[i].name+" "+CATS[catOf(i)].name);return words.every(w=>h.includes(w))});
 box.innerHTML=hit.length?hit.slice(0,80).map(i=>itemBtn(i,true)).join("")+(hit.length>80?`<div class="none">${hit.length-80} more, type more letters to narrow</div>`:""):'<div class="none">No scales match</div>';fitMenu();markOverflow()}
function pickScale(i){st.scale=i;scaleLabel();closeScaleMenu(false);renderScale();buildPole();draw();if(window.runState)runState();blueState();setTimeout(offerTuning,0)}
/* choosing a scale that has a suggested tuning asks once whether to use it; nothing changes unless you say yes */
const askOff=()=>{try{return localStorage.getItem("sg-notuneask")=="1"}catch(_){return false}};
const setAskOff=v=>{try{if(v)localStorage.setItem("sg-notuneask","1");else localStorage.removeItem("sg-notuneask")}catch(_){}};
let askOffMem=false;
function closeTuneAsk(back){const d=$("tuneask");if(d)d.hidden=true;if(back)sbtn.focus()}
function offerTuning(){
 const sc=SCALES[st.scale],t=sc.tuning&&TUNINGS.find(x=>x.id==sc.tuning);
 if(!t||TUNEID==t.id||askOff()||askOffMem)return;
 let d=$("tuneask");
 if(!d){d=document.createElement("div");d.id="tuneask";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-labelledby","tuneaskh");document.body.appendChild(d);
  d.addEventListener("click",e=>{if(e.target===d){applyAskPref();closeTuneAsk(true)}});
  document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!d.hidden){e.preventDefault();applyAskPref();closeTuneAsk(true)}})}
 d.innerHTML=`<div class="box"><h3 id="tuneaskh">Use the recommended tuning?</h3><p>Do you want to use the recommended tuning for this scale?</p><p><b>${t.name}</b></p>${sc.tuningNote?`<small>${sc.tuningNote}</small>`:""}<div class="btns"><button type="button" class="pri" id="tayes">Use ${t.name}</button><button type="button" id="tano">Keep current tuning</button></div><label><input type="checkbox" id="tanever"> Don't ask again</label></div>`;
 d.hidden=false;
 $("tayes").onclick=()=>{applyAskPref();setTuning(t.id);closeTuneAsk(true)};
 $("tano").onclick=()=>{applyAskPref();closeTuneAsk(true)};
 $("tayes").focus()}
function applyAskPref(){const c=$("tanever");if(c&&c.checked){askOffMem=true;setAskOff(true);renderSuggest()}}
function fitMenu(){smenu.style.left="0px";const r=smenu.getBoundingClientRect(),over=r.right-(innerWidth-8);if(over>0)smenu.style.left=-Math.min(over,Math.max(0,r.left-8))+"px"}
function showCat(ci){cAct=ci;smenu.querySelectorAll(".sdsubs button").forEach(b=>b.classList.toggle("act",+b.dataset.c==ci));fillItems()}
function showGroup(gi,pref){gAct=gi;const g=GROUPS[gi],sb=smenu.querySelector(".sdsubs");smenu.querySelectorAll(".sdcats button").forEach((b,k)=>b.classList.toggle("act",k==gi));
 if(g.subs){sb.hidden=true;sb.innerHTML="";cAct=pref!=null&&g.cats.includes(pref)?pref:g.cats[0];fillItems()}
 else{sb.hidden=true;sb.innerHTML="";showCat(g.cats[0])}
 if(!smenu.hidden)fitMenu()}
function openScaleMenu(focus){
 const ci=catOf(st.scale);
 smenu.className="sdmenu";smenu.innerHTML=`<div class="sdsearch"><input type="search" id="scsearch" placeholder="Search scales" aria-label="Search scales" autocomplete="off" spellcheck="false"></div><div class="sdcols"><div class="sdcats" role="menu" aria-label="Scale groups">`+GROUPS.map((g,gi)=>regionHead(gi,"sdh")+`<button type="button" role="menuitem" aria-haspopup="true" data-g="${gi}">${g.name}<span aria-hidden="true">&rsaquo;</span></button>`).join("")+`</div><div class="sdsubs" role="menu" aria-label="Chakras" hidden></div><div class="sditems" role="menu" aria-label="Scales"></div></div>`;
 showGroup(grpOf(ci),ci);smenu.hidden=false;fitMenu();markOverflow();{const b=smenu.querySelector(".sditems"),a=b.querySelector('[aria-checked="true"]');if(a)b.scrollTop=Math.max(0,a.offsetTop-b.clientHeight/2);const c=smenu.querySelector(".sdcats"),g=c.querySelector("button.act");if(g)c.scrollTop=Math.max(0,g.offsetTop-c.clientHeight/2)}sbtn.setAttribute("aria-expanded","true");
 if(focus)smenu.querySelector(`.sdcats button[data-g="${gAct}"]`).focus()}
function closeScaleMenu(back){smenu.hidden=true;sbtn.setAttribute("aria-expanded","false");if(back)sbtn.focus()}
sbtn.onclick=()=>smenu.hidden?openScaleMenu(false):closeScaleMenu();
sbtn.addEventListener("keydown",e=>{if(smenu.hidden&&["ArrowDown","Enter"," "].includes(e.key)){e.preventDefault();openScaleMenu(true)}else if(!smenu.hidden&&e.key=="Escape")closeScaleMenu(true)});
/* hover waits a moment before switching, so sweeping the mouse down the left column does not rebuild the right side for every group it crosses */
let hoverT=0;const HOVER_MS=110;
smenu.addEventListener("mouseover",e=>{const g=e.target.closest("[data-g]"),c=e.target.closest("[data-c]");clearTimeout(hoverT);
 if(g&&+g.dataset.g!==gAct){const k=+g.dataset.g;hoverT=setTimeout(()=>{if(!smenu.hidden&&k!==gAct)showGroup(k)},HOVER_MS)}
 else if(c&&+c.dataset.c!==cAct){const k=+c.dataset.c;hoverT=setTimeout(()=>{if(!smenu.hidden&&k!==cAct)showCat(k)},HOVER_MS)}});
smenu.addEventListener("mouseleave",()=>clearTimeout(hoverT));
smenu.addEventListener("click",e=>{
 const g=e.target.closest("[data-g]");if(g){showGroup(+g.dataset.g);return}
 const c=e.target.closest("[data-c]");if(c){showCat(+c.dataset.c);return}
 const s=e.target.closest("[data-s]");if(!s)return;
 pickScale(+s.dataset.s);sbtn.focus()});
smenu.addEventListener("input",e=>{if(e.target.id=="scsearch")scaleSearch(e.target.value)});
smenu.addEventListener("keydown",e=>{if(e.target.id!="scsearch")return;
 if(e.key=="Escape"){e.preventDefault();closeScaleMenu(true)}
 else if(e.key=="Enter"){const b=smenu.querySelector(".sditems [data-s]");if(b&&e.target.value.trim()){e.preventDefault();pickScale(+b.dataset.s);sbtn.focus()}}
 else if(e.key=="ArrowDown"){const b=smenu.querySelector(".sditems [data-s]");if(b&&e.target.value.trim()){e.preventDefault();b.focus()}}});
smenu.addEventListener("keydown",e=>{
 const t=e.target.closest("button");if(!t)return;
 const col=t.closest(".sdcats")?"g":t.closest(".sdsubs")?"c":"s",list=[...t.parentElement.children].filter(x=>x.tagName=="BUTTON"),i=list.indexOf(t),subs=!smenu.querySelector(".sdsubs").hidden;
 const focusItem=()=>{const it=smenu.querySelector('.sditems [aria-checked="true"]')||smenu.querySelector(".sditems button");if(it)it.focus()};
 const focusSub=()=>{const b=smenu.querySelector(".sdsubs .act")||smenu.querySelector(".sdsubs button");if(b)b.focus()};
 const focusGroup=()=>smenu.querySelector(`.sdcats button[data-g="${gAct}"]`).focus();
 if(e.key=="Escape"){e.preventDefault();closeScaleMenu(true)}
 else if(e.key=="ArrowDown"||e.key=="ArrowUp"){e.preventDefault();const n=list[(i+(e.key=="ArrowDown"?1:-1)+list.length)%list.length];n.focus();if(col=="g")showGroup(+n.dataset.g);else if(col=="c")showCat(+n.dataset.c)}
 else if(col=="g"&&(e.key=="ArrowRight"||e.key=="Enter"||e.key==" ")){e.preventDefault();showGroup(+t.dataset.g);if(!smenu.querySelector(".sdsubs").hidden)focusSub();else focusItem()}
 else if(col=="c"&&(e.key=="ArrowRight"||e.key=="Enter"||e.key==" ")){e.preventDefault();showCat(+t.dataset.c);focusItem()}
 else if(col=="c"&&e.key=="ArrowLeft"){e.preventDefault();focusGroup()}
 else if(col=="s"&&e.key=="ArrowLeft"){e.preventDefault();if(subs)focusSub();else focusGroup()}});
document.addEventListener("pointerdown",e=>{if(!smenu.hidden&&!sdd.contains(e.target))closeScaleMenu(false)},true);
sdd.addEventListener("focusout",e=>{if(!smenu.hidden&&e.relatedTarget&&!sdd.contains(e.relatedTarget))closeScaleMenu(false)});
scaleLabel();
$("notes").addEventListener("click",e=>{const b=e.target.closest("[data-pick]");if(b)pickScale(+b.dataset.pick);if(e.target.closest("[data-askon]")){askOffMem=false;setAskOff(false);renderSuggest();return}const t=e.target.closest("[data-tune]");if(t&&!t.disabled){setTuning(t.dataset.tune);$("tuning").value=TUNEID}});
$("tonic").innerHTML=NOTE.map((n,i)=>`<option value="${i}">${n}</option>`).join("");
/* typical comfortable ranges in concert pitch (MIDI numbers, C4 = 60); approximate and meant as starting points */
const RANGES=[
["Voices","Soprano",60,81],["Voices","Mezzo-soprano",57,77],["Voices","Alto",53,74],["Voices","Tenor",48,69],["Voices","Baritone",45,65],["Voices","Bass",40,60],
["Strings","Violin",55,93],["Strings","Viola",48,88],["Strings","Cello",36,81],["Strings","Double bass",28,67],["Strings","Acoustic or electric guitar",40,88],["Strings","Bass guitar",28,67],
["Woodwinds","Flute",60,96],["Woodwinds","Oboe",58,93],["Woodwinds","Clarinet",50,94],["Woodwinds","Bassoon",34,75],["Woodwinds","Alto saxophone",49,80],["Woodwinds","Tenor saxophone",44,76],
["Brass","Trumpet",52,82],["Brass","French horn",35,77],["Brass","Trombone",40,70],["Brass","Tuba",26,65],
["Keyboard","Piano, right hand",60,84],["Keyboard","Piano, left hand",36,60],["Keyboard","Piano, both hands",36,96],
["Other","Two octaves, C3 to B4 (default)",48,71]];
(()=>{let g="",o='<option value="custom">Custom (edited by hand)</option>';RANGES.forEach((r,i)=>{if(r[0]!=g){if(g)o+="</optgroup>";o+=`<optgroup label="${r[0]}">`;g=r[0]}o+=`<option value="${i}">${r[1]} (${name(r[2])} to ${name(r[3])})</option>`});$("rpreset").innerHTML=o+"</optgroup>"})();
const edgeTarget=(e,d)=>e=="top"?Math.max(st.low,Math.min(127,st.high+d)):Math.min(st.high,Math.max(0,st.low+d));
function tbh(){const h=document.querySelector(".topbar");if(h)document.documentElement.style.setProperty("--tbh",h.offsetHeight+"px")}addEventListener("resize",tbh);setTimeout(tbh,0);
function setupSum(){const e=$("setupsum");if(e)e.textContent=`${st.num}/${st.den}, ${st.measures} measures, ${name(st.low)} to ${name(st.high)}`}
/* a tuning whose octave is not 1200 cents is stretched from the lowest note, so the lowest note has to be a tonic note */
function lockRange(){
 if(!stretched())return;
 let d=((st.tonic-st.low)%12+12)%12;if(d>6)d-=12;
 if(st.low+d<0)d+=12;
 if(st.high+d>127)d-=12*Math.ceil((st.high+d-127)/12);
 if(st.low+d<0)return;
 if(d){st.low+=d;st.high+=d;rcustom=true}}
function sync(){
 clearHover();setupSum();
 $("topname").textContent=name(st.high);$("botname").textContent=name(st.low);
 const nn=st.high-st.low+1,oc=nn/12;
 $("range").textContent=`${name(st.low)} to ${name(st.high)}: ${nn} notes, about ${Math.round(oc*10)/10} octaves`;
 document.querySelectorAll("button[data-e]").forEach(b=>{b.disabled=edgeTarget(b.dataset.e,+b.dataset.d)===(b.dataset.e=="top"?st.high:st.low)||(stretched()&&b.dataset.e=="bot"&&Math.abs(+b.dataset.d)!=12)});
 [...$("shift").children].forEach(b=>{const d=+b.dataset.d;b.disabled=st.low+d<0||st.high+d>127||(stretched()&&Math.abs(d)!=12)});
 const m=RANGES.findIndex(r=>r[2]==st.low&&r[3]==st.high);$("rpreset").value=m<0||rcustom?"custom":String(m)
}

$("tonic").onchange=e=>{st.tonic=+e.target.value;lockRange();sync();renderScale();draw()};
document.querySelectorAll(".rangebox").forEach(t=>t.addEventListener("click",e=>{
 const b=e.target.closest("button[data-e]");if(!b||b.disabled)return;
 const v=edgeTarget(b.dataset.e,+b.dataset.d);if(b.dataset.e=="top")st.high=v;else st.low=v;rcustom=false;sync();draw()}));
$("shift").onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;st.low+=+b.dataset.d;st.high+=+b.dataset.d;rcustom=false;sync();draw()};
$("rpreset").onchange=e=>{const r=RANGES[+e.target.value];if(!r){rcustom=true;sync();return}st.low=r[2];st.high=r[3];rcustom=false;lockRange();sync();draw()};
$("dark").onchange=e=>{st.dark=e.target.checked;draw()};
$("vlines").onchange=e=>{st.vlines=e.target.checked;draw()};
$("cb").onchange=e=>{st.cb=e.target.checked;document.documentElement.classList.toggle("cb",st.cb);draw()};
$("meas").onclick=e=>{const b=e.target.closest("button");if(!b)return;
 st.measures=+b.dataset.v;
 [...$("meas").children].forEach(x=>x.setAttribute("aria-pressed",x==b));sync();draw()};
$("ts").oninput=e=>{
 const m=/^\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*$/.exec(e.target.value);
 const ok=m&&+m[1]>=1&&+m[1]<=32&&[1,2,4,8,16,32].includes(+m[2]);
 e.target.classList.toggle("bad",!ok);
 $("err").textContent=ok?"":"Enter a time signature like 4/4, 6/8 or 7/8 (top 1–32, bottom 1, 2, 4, 8, 16 or 32).";
 if(ok){st.num=+m[1];st.den=+m[2];draw()}};
new ResizeObserver(draw).observe(gridwrap);
/* one-way sync (the grid drives the pole); a two-way sync fought itself over fractional scroll positions and made the roll flicker while dragging the scrollbar */
let syncRaf=0;
gridwrap.addEventListener("scroll",()=>{if(!syncRaf)syncRaf=requestAnimationFrame(()=>{syncRaf=0;polescroll.scrollLeft=gridwrap.scrollLeft})},{passive:true});
polescroll.addEventListener("scroll",()=>{if(Math.abs(polescroll.scrollLeft-gridwrap.scrollLeft)>1)polescroll.scrollLeft=gridwrap.scrollLeft},{passive:true});
/* first render runs at the end of js/bank.js, once every file is loaded */
