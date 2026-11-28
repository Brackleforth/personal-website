/* tuning.js: Tunings, gamelan and maqam helpers, detune.
   Loaded in order with the other files in js/; they share one global scope, so the order in scale-grid.html matters. */
/* tuning: TUNE holds cents above the tonic for the 12 notes (equal temperament is 0, 100 ... 1100). Presets may also carry a detune that is applied for you. */
const ETABS=Array.from({length:12},(_,i)=>i*100),ji=(...r)=>r.map(x=>1200*Math.log2(x));
/* gamelan tunings come as 5 or 7 measured tones; each tone goes on its nearest key (a tone near 230 cents on key 2, near 540 on key 5 ...) and the keys between are filled in evenly, with the octave at 1200 */
const gm=tones=>{const a=new Array(13).fill(null);tones.forEach(c=>{a[Math.round(c/100)]=c});a[12]=1200;
 for(let k=1;k<12;k++)if(a[k]===null){let p=k-1;while(a[p]===null)p--;let n=k+1;while(a[n]===null)n++;a[k]=a[p]+(a[n]-a[p])*(k-p)/(n-p)}return a.slice(0,12)};
/* Kunst sets: five measured intervals each (Polansky 1984). The first four place the tones. The fifth, which closes the octave, makes the real octave a little different from 1200 cents (oct below); the 12-key tuning here repeats every 1200 cents, so that stretch is recorded but not applied. */
const kun=(...iv)=>{const t=[0];for(let i=0;i<4;i++)t.push(t[i]+iv[i]);return t};
const sumc=a=>a.reduce((x,y)=>x+y,0);
const ET_HZ=m=>440*Math.pow(2,(m-69)/12),pel=136.5,pelDet=1200*Math.log2(pel/ET_HZ(49)),pgDet=pelDet+92.6;
/* maqam tunings: equal temperament with a few keys moved to the neutral (quarter-tone) positions, in cents above the tonic */
const mq=o=>ETABS.map((c,k)=>o[k]!==undefined?o[k]:c);
const tm=(...c)=>mq(Object.fromEntries(c.map(x=>[Math.round(x/100),x])));
const TUNINGS=[
 {g:"Western",id:"et",name:"Equal temperament (12-TET)",c:ETABS},
 {g:"Western",id:"ji5",name:"Just intonation, 5-limit",c:ji(1,16/15,9/8,6/5,5/4,4/3,45/32,3/2,8/5,5/3,9/5,15/8)},
 {g:"Western",id:"pyth",name:"Pythagorean",c:ji(1,256/243,9/8,32/27,81/64,4/3,729/512,3/2,128/81,27/16,16/9,243/128)},
 {g:"Western",id:"qcm",name:"Quarter-comma meantone",c:[0,76.05,193.16,310.26,386.31,503.42,579.47,696.58,772.63,889.74,1006.84,1082.89]},
 {g:"Western",id:"a432",name:"Equal temperament, A = 432 Hz",c:ETABS,detune:-32},
 {g:"Gamelan",id:"slen5",name:"Slendro, five equal steps",c:gm([0,240,480,720,960]),oct:1200},
 {g:"Gamelan",id:"slenavg",name:"Slendro, Javanese average",c:gm([0,231,474,717,955]),oct:1208},
 {g:"Gamelan",id:"slkan",name:"Slendro, Kanjutmesem (Kunst)",c:gm(kun(224,253.5,237.5,232.5)),oct:sumc([224,253.5,237.5,232.5,264])},
 {g:"Gamelan",id:"slman",name:"Slendro, Manisrengga (Kunst)",c:gm(kun(219.5,266.5,227,233.5)),oct:sumc([219.5,266.5,227,233.5,258.5])},
 {g:"Gamelan",id:"sludan",name:"Slendro, Udanriris (Kunst)",c:gm(kun(255.5,256.5,223.5,235.5)),oct:sumc([255.5,256.5,223.5,235.5,234])},
 {g:"Gamelan",id:"slrar",name:"Slendro, Rarasrum (Kunst)",c:gm(kun(229.5,227.5,253,232)),oct:sumc([229.5,227.5,253,232,261.5])},
 {g:"Gamelan",id:"pelavg",name:"Pelog, Javanese average",c:gm([0,120,258,539,675,785,943]),oct:1206},
 {g:"Gamelan",id:"balpu",name:"Selisir, Peliatan pengumbang (tonic C#)",c:gm([0,190.2,369.7,697.7,828.3]),detune:Math.round(pelDet)},
 {g:"Gamelan",id:"balpg",name:"Selisir, Peliatan pengisep (tonic C#)",c:gm([0,183.5,351.3,672.5,800.9]),detune:Math.round(pgDet)},
 {g:"Thai",id:"thai1",name:"Thai seven-tone, equidistant, tone 1 as tonic (idealized)",c:mq({0:0.0,2:171.4,3:342.9,5:514.3,7:685.7,9:857.1,10:1028.6}),oct:1200},
 {g:"Thai",id:"thai2",name:"Thai seven-tone, equidistant, tone 2 as tonic (idealized)",c:mq({0:0.0,1:171.4,3:342.9,5:514.3,7:685.7,8:857.1,10:1028.6}),oct:1200},
 {g:"Thai",id:"thai3",name:"Thai seven-tone, equidistant, tone 3 as tonic (idealized)",c:mq({0:0.0,2:171.4,4:342.9,6:514.3,7:685.7,9:857.1,11:1028.6}),oct:1200},
 {g:"Thai",id:"thai5",name:"Thai seven-tone, equidistant, tone 5 as tonic (idealized)",c:mq({0:0.0,2:171.4,3:342.9,5:514.3,7:685.7,8:857.1,10:1028.6}),oct:1200},
 {g:"Thai",id:"thai6",name:"Thai seven-tone, equidistant, tone 6 as tonic (idealized)",c:mq({0:0.0,1:171.4,3:342.9,5:514.3,6:685.7,8:857.1,10:1028.6}),oct:1200},
 {g:"Georgian",id:"geoae",name:"Georgian, Erkomaishvili melodic (Scherbaum 2022)",c:mq({2:176,3:342,5:509,7:705,9:886,10:1052}),oct:1231},
 {g:"Georgian",id:"geoaeh",name:"Georgian, Erkomaishvili harmonic intervals (Scherbaum 2022)",c:mq({2:191,3:355,5:515,7:707,9:874,10:1043}),oct:1217},
 {g:"Georgian",id:"geosv",name:"Georgian, Svan melodic, 7th from harmonic (Scherbaum 2022)",c:mq({2:163,3:332,5:509,7:693,9:868,10:1018})},
 {g:"Georgian",id:"geosvh",name:"Georgian, Svan harmonic intervals (Scherbaum 2022)",c:mq({2:205,3:349,5:495,7:703,9:868,10:1018}),oct:1182},
 {g:"Kora",id:"korasil",name:"Kora, Tomora Ba (Silaba)",c:gm([0,200,385,500,700,900,1085])},
 {g:"Kora",id:"korames",name:"Kora, Tomora Mesengo",c:gm([0,230,325,500,700,930,1025])},
 {g:"Kora",id:"korahar",name:"Kora, Hardino",c:gm([0,185,405,500,700,885,1105])},
 {g:"Kora",id:"korasau",name:"Kora, Sauta",c:gm([0,185,405,605,700,885,1105])},
 {g:"Arab maqam",id:"maqrast",name:"Rast (neutral 3rd and 7th)",c:mq({4:350,11:1050})},
 {g:"Arab maqam",id:"maqn2",name:"Bayati, Saba (neutral 2nd)",c:mq({1:150})},
 {g:"Arab maqam",id:"maqbay2",name:"Bayati with Rast on the fifth (neutral 2nd and 6th)",c:mq({1:150,8:850})},
 {g:"Arab maqam",id:"maqsik",name:"Sikah (tonic a quarter tone flat)",c:mq({1:150,3:350,5:550,6:650,8:850,10:1050})},
 {g:"Turkish makam",id:"trast",name:"Rast (53-comma)",c:tm(204,385,498,702,906,996,1087)},
 {g:"Turkish makam",id:"tnik",name:"Nikriz (53-comma)",c:tm(204,294,589,702,906,1087)},
 {g:"Turkish makam",id:"tuss",name:"Uşşak (53-comma)",c:tm(181,294,498,702,792,996)},
 {g:"Turkish makam",id:"thus",name:"Hüseynî (53-comma)",c:tm(181,294,498,702,883,996)},
 {g:"Turkish makam",id:"tkar",name:"Karcığar (53-comma)",c:tm(181,294,498,611,883,996)},
 {g:"Turkish makam",id:"thic",name:"Hicaz (53-comma)",c:tm(113,385,498,702,883,996)},
 {g:"Turkish makam",id:"thum",name:"Hümayun (53-comma)",c:tm(113,385,498,702,792,996)},
 {g:"Turkish makam",id:"tzir",name:"Zirgüleli Hicaz (53-comma)",c:tm(113,385,498,702,815,1087)},
 {g:"Turkish makam",id:"tbus",name:"Buselik, Nihavend (53-comma)",c:tm(204,294,498,702,792,996)},
 {g:"Turkish makam",id:"tbush",name:"Buselik, Hicaz form (53-comma)",c:tm(204,294,498,702,815,1087)},
 {g:"Turkish makam",id:"tkur",name:"Kürdî (53-comma)",c:tm(91,294,498,702,792,996)},
 {g:"Turkish makam",id:"tsab",name:"Saba (53-comma)",c:tm(181,294,407,679,792,996)},
 {g:"Turkish makam",id:"tseg",name:"Segâh (53-comma)",c:tm(113,317,521,702,815,1019)},
 {g:"Turkish makam",id:"thuz",name:"Hüzzam (53-comma)",c:tm(113,317,430,702,815,1019)},
 {g:"Turkish makam",id:"tcar",name:"Çârgâh, Acemaşiran (53-comma)",c:tm(204,408,498,702,906,1110)},
 {g:"Persian dastgah",id:"ishur",name:"Shur, Abu Ata, Dashti (60-EDO)",c:tm(120,300,500,700,800,1000)},
 {g:"Persian dastgah",id:"itork",name:"Bayat-e Tork (60-EDO)",c:tm(200,400,500,700,900,1040)},
 {g:"Persian dastgah",id:"iafs",name:"Afshari (60-EDO)",c:tm(200,320,500,700,900,1000)},
 {g:"Persian dastgah",id:"iseg",name:"Segah (60-EDO)",c:tm(140,340,480,640,840,1040)},
 {g:"Persian dastgah",id:"ichah",name:"Chahargah (60-EDO)",c:tm(140,400,500,700,820,1100)},
 {g:"Persian dastgah",id:"inava",name:"Nava (60-EDO)",c:tm(200,300,500,700,820,1000)},
 {g:"Persian dastgah",id:"ihom",name:"Homayun (60-EDO)",c:tm(120,400,500,700,800,1000)},
 {g:"Persian dastgah",id:"iesf",name:"Bayat-e Esfahan (60-EDO)",c:tm(200,300,500,700,820,1100)},
 {g:"Custom",id:"custom",name:"Custom (type the cents)",c:ETABS}];
const tuneTip=c=>c.map(v=>Math.round(v*100)/100).join(", ");
let TUNE=ETABS.slice(),TUNEID="et",lastAutoDet=null,pendingBack=null;
let TOCT=1200,rcustom=false;
const stretched=()=>Math.abs(TOCT-1200)>1e-6;
const tuneAt=m=>{const r=Math.round(m),i=((r-st.tonic)%12+12)%12;return TUNE[i]-i*100+(stretched()?Math.floor((r-st.low)/12)*(TOCT-1200):0)};
const tuneIsEt=()=>TUNE.every((v,i)=>Math.abs(v-i*100)<1e-6);
(()=>{let g="",h="";for(const t of TUNINGS){if(t.g!=g){if(g)h+="</optgroup>";h+=`<optgroup label="${t.g}">`;g=t.g}h+=`<option value="${t.id}" title="${tuneTip(t.c)}${t.oct&&Math.abs(t.oct-1200)>1e-6?" (octave "+Math.round(t.oct*10)/10+" cents)":""}">${t.name}${t.oct&&Math.abs(t.oct-1200)>1e-6?" [spec]":""}</option>`}$("tuning").innerHTML=h+"</optgroup>"})();
const customTip=()=>{const o=$("tuning").querySelector('option[value="custom"]');if(o)o.title=tuneTip(TUNE)};
function tuneLabels(){const g=$("tgrid");if(!g.children.length){for(let i=0;i<12;i++){const l=document.createElement("label"),inp=document.createElement("input");inp.type="text";inp.inputMode="decimal";inp.autocomplete="off";inp.dataset.i=i;inp.id="tc"+i;l.appendChild(document.createElement("span"));l.appendChild(inp);g.appendChild(l)}}
 for(let i=0;i<12;i++){const l=g.children[i],inp=l.querySelector("input");l.firstChild.textContent=(i?"+"+i+" ":"Start ")+"("+NOTE[(st.tonic+i)%12]+")";inp.value=String(Math.round(TUNE[i]*100)/100);inp.disabled=i==0;inp.classList.remove("bad")}
 $("tmsg").textContent="";customTip()}
function tuneUi(){$("tuning").value=TUNEID;$("tuneedit").hidden=TUNEID!="custom";if(TUNEID!="custom")$("tunepanel").hidden=true;tuneLabels()}
function setTuning(id,keepDetune){
 const t=TUNINGS.find(x=>x.id==id)||TUNINGS[0];
 if(t.id!="custom")TUNE=t.c.slice();
 TUNEID=t.id;TOCT=t.oct||1200;
 if(!keepDetune){if(t.detune!==undefined){setDetune(t.detune);lastAutoDet=t.detune}else if(lastAutoDet!==null&&DET===lastAutoDet){setDetune(0);lastAutoDet=null}else lastAutoDet=null}
 tuneUi();if(t.id=="custom"&&!keepDetune)$("tunepanel").hidden=false;
 if(stretched()){lockRange();sync()}
 buildPole();blueState();renderSuggest();draw()}
$("tuning").onchange=e=>setTuning(e.target.value);
$("tuneedit").onclick=()=>{$("tunepanel").hidden=!$("tunepanel").hidden;tuneLabels()};
$("tunedone").onclick=()=>{$("tunepanel").hidden=true};
$("tunereset").onclick=()=>{TUNE=ETABS.slice();tuneLabels();buildPole();blueState()};
$("tgrid").addEventListener("input",e=>{const inp=e.target.closest("input");if(!inp)return;const i=+inp.dataset.i,v=parseFloat(String(inp.value).replace(",","."));
 if(!isFinite(v)||v<-100||v>2400){inp.classList.add("bad");return}
 inp.classList.remove("bad");TUNE[i]=v;customTip();buildPole();blueState();
 const far=TUNE.some((x,k)=>Math.abs(x-k*100)>100);$("tmsg").textContent=far?"Some notes are more than 100 cents from equal temperament. You still hear them here and they are in the .scl file, but the MIDI tuning message can only carry up to 100 cents, so they are limited to that in the MIDI file.":""});
$("tonic").addEventListener("change",tuneLabels);tuneUi();
let DET=0;
function setDetune(v){DET=Math.max(-100,Math.min(100,Math.round(+v)||0));$("detune").value=String(DET);$("o-detune").textContent=(DET>0?"+":"")+DET+" cents"}
$("detune").oninput=e=>setDetune(e.target.value);$("detune").ondblclick=()=>setDetune(0);
