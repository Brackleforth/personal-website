/* tori.js: Tori style: marks on the roll, the principal-tone card, readings, ending-cadence gating, and the note weights (toriProps).
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
/* ===== Tori display: for scales that carry a tori block, the roll marks the center (diamond), final (square), principal tones (filled dot) and passing tones (open dot) in the label gutter, and a card lists every reading with its source. Only shown in the Tori style. ===== */
/* Tori ending cadences: in the Tori style, a cadence whose last chord holds none of the center, final or principal tones (the selected readings) is not offered. */
function toriEndTones(){if(R.mode!="tori")return null;const sc=SCALES[st.scale];if(!sc.tori)return null;const o=new Set();
 for(const k of ["center","final","principal"]){const r=toriPick(sc,k);if(r)r.notes.forEach(x=>o.add(pcn(x)))}return o.size?o:null}
const toriCadOK=(ref,T)=>chordInfo(ref).pcs.some(p=>T.has(((p-st.tonic)%12+12)%12));
function cadUI(){const sel=$("rcad");if(!sel)return;const T=toriEndTones(),names={perfect:"Perfect",plagal:"Plagal",deceptive:"Deceptive",half:"Half"};
 const refs=validRefs(),pi={};refs.forEach(r=>pi[r]=progInfo(r));
 const I=refs.find(r=>pi[r].root==0),V=refs.find(r=>pi[r].root==7&&pi[r].fam=="maj"),IV=refs.find(r=>pi[r].root==5&&pi[r].fam!="dim"&&pi[r].fam!="oth"),
  vi=refs.find(r=>pi[r].root==9&&pi[r].fam=="min")||refs.find(r=>pi[r].root==8&&pi[r].fam=="maj");
 const last={perfect:I,plagal:I,deceptive:vi,half:V},blocked=[];
 for(const o of sel.options){const c=o.value;if(!last[c]){o.disabled=false;o.title="";continue}
  const bad=!!T&&!toriCadOK(last[c],T);o.disabled=bad;o.title=bad?"Not offered in the Tori style: the last chord of this cadence holds none of the center, final or principal tones":"";if(bad)blocked.push(names[c])}
 if(sel.options[sel.selectedIndex]&&sel.options[sel.selectedIndex].disabled)sel.value="auto";
 cadUI.blocked=blocked}
const TORI_ROLES=[["center","Center"],["final","Final"],["principal","Principal tones"],["passing","Passing tones"]];
const TORI_SEL=new Map();
/* the chosen readings are kept by scale name and role, so they survive new scales being added: saved with projects and, as a per-browser convenience, in localStorage */
const toriSelObj=()=>Object.fromEntries([...TORI_SEL].filter(([k])=>SCALES[+k.split("|")[0]]).map(([k,v])=>{const j=k.indexOf("|");return [SCALES[+k.slice(0,j)].name+"|"+k.slice(j+1),v]}));
function toriSelApply(o){TORI_SEL.clear();if(o&&typeof o=="object")for(const [k,v] of Object.entries(o)){const j=k.lastIndexOf("|"),i=SCALES.findIndex(x=>x.name==k.slice(0,j)),r=i>=0&&SCALES[i].tori&&SCALES[i].tori[k.slice(j+1)];if(r&&Number.isInteger(v)&&v>0&&v<r.length)TORI_SEL.set(i+"|"+k.slice(j+1),v)}toriKey=""}
function toriSelSave(){try{localStorage.setItem("sg-torisel",JSON.stringify(toriSelObj()))}catch(e){}}
function toriSelLoad(){try{toriSelApply(JSON.parse(localStorage.getItem("sg-torisel")||"null"))}catch(e){}}
const toriPick=(sc,k,i)=>{const r=sc.tori&&sc.tori[k];if(!r||!r.length)return null;const j=TORI_SEL.get((i==null?st.scale:i)+"|"+k)||0;return r[j]||r[0]};
function toriMarks(sc){if(R.mode!="tori"||!sc.tori)return null;const m={};for(const [k] of TORI_ROLES){const r=toriPick(sc,k);m[k]=new Set(r?r.notes:[])}return m}
let toriKey="";toriSelLoad();
function renderTori(){const box=$("toriinfo");if(!box)return;const on=R.mode=="tori",sc=SCALES[st.scale],sel=sc.tori?TORI_ROLES.map(([k])=>TORI_SEL.get(st.scale+"|"+k)||0).join(""):"",key=on+"|"+st.scale+"|"+st.tonic+"|"+sel;if(key==toriKey)return;toriKey=key;cadUI();
 if(!on)return;box.textContent="";const add=(t,cls)=>{const e=document.createElement("p");if(cls)e.className=cls;e.textContent=t;box.appendChild(e);return e};
 const nm=a=>[...a].sort((x,y)=>x-y).map(x=>NOTE[(st.tonic+x)%12]).join(", ");
 if(!sc.tori){add("No principal-tone data is recorded for this scale, so the roll shows no marks. The melody uses Aria phrasing.");return}
 add("Names are for the current tonic, "+NOTE[st.tonic]+". The roll marks, and the melody follows, the selected reading of each line (the first unless you choose another): diamond = center, square = final, filled dot = principal tone, open dot = passing tone.","ts");
 if(cadUI.blocked&&cadUI.blocked.length)add("Ending cadences not offered for this scale: "+cadUI.blocked.join(", ")+" (their last chord holds none of the center, final or principal tones of the selected readings).","ts");
 for(const [k,lab] of TORI_ROLES){const rs=sc.tori[k];if(!rs||!rs.length)continue;const cur=TORI_SEL.get(st.scale+"|"+k)||0;
  const h=add(lab+(rs.length>1?" (sources differ; choose a reading)":""),"tl");
  rs.forEach((r,i)=>{const row=document.createElement("label");row.style.cssText="display:flex;flex-direction:row;align-items:flex-start;gap:6px;text-align:left;margin:.15em 0";
   if(rs.length>1){const inp=document.createElement("input");inp.type="radio";inp.name="tori-"+k;inp.checked=i==cur;inp.onchange=()=>{if(i)TORI_SEL.set(st.scale+"|"+k,i);else TORI_SEL.delete(st.scale+"|"+k);toriSelSave();toriKey="";renderTori();draw()};row.appendChild(inp)}
   const sp=document.createElement("span");sp.appendChild(document.createTextNode(nm(r.notes)+(r.note?" ("+r.note+")":"")));
   const b=document.createElement("span");b.className="ts";b.textContent=" \u2014 "+r.src+(r.confidence?", "+r.confidence+" confidence":"");if(r.source)b.title=r.source;sp.appendChild(b);row.appendChild(sp);box.appendChild(row)})}}

/* Tori style: the first reading of each role in sc.tori becomes the same weights the Raag style uses, with no main or second note (no vadi or samvadi claim).
   principal and final tones are favoured; principal, final and center tones are the stable tones on strong beats; the final (or else the center) ends phrases; passing tones fall mostly on weak beats. */
function toriProps(sc){
 const t=sc.tori,g=k=>{const r=toriPick(sc,k);return new Set(r?r.notes.map(pcn):[])},pr=g("principal"),fi=g("final"),ce=g("center"),pa=g("passing");
 const fq=new Map();pr.forEach(x=>fq.set(x,"free"));fi.forEach(x=>{if(!fq.has(x))fq.set(x,"free")});
 const sp=new Map();pa.forEach(x=>sp.set(x,"pass"));
 const st0=new Set([...pr,...fi,...ce]),rest=pr.size&&st0.size>=2?st0:null; /* one stable tone alone would turn the melody into a drone, so strong beats keep to chord tones and the tone is only favoured */
 return {tori:true,has:true,ms:false,main:-1,prov:{},second:-1,fq,sp,must:new Set(),start:rest,rest,mid:null,key:ce,avoid:new Set(),range:"even",asc:null,desc:null,phr:[],
  endSet:fi.size?fi:ce.size?ce:null,roles:{center:ce,final:fi,principal:pr,passing:pa}}}
