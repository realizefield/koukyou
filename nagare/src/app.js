const LAKE=[];
const SEAS=[{n:"太平洋",lon:-150,lat:10},{n:"太平洋",lon:165,lat:5},{n:"大西洋",lon:-35,lat:25},{n:"インド洋",lon:78,lat:-12},{n:"地中海",lon:17,lat:34.8},{n:"北極海",lon:60,lat:77}];
const px=(lon)=>(lon+180)*0.8, py=(lat)=>(90-lat)*1;

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const strip=s=>s.replace(/\{([^:{}]+):[^{}]+\}/g,"$1").replace(/\*\*/g,"");
const ruby=s=>s.replace(/\{([^:{}]+):([^{}]+)\}/g,"<ruby>$1<rt>$2</rt></ruby>");
function fmt(s){
  s=s.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>");
  s=s.replace(/\[\[(.+?)\]\]/g,(m,x)=>{const [t,k]=x.split("=");return `<span class="rs" data-k="${esc(k||strip(t))}" tabindex="0">${ruby(t)}</span>`});
  s=s.replace(/\(\((.+?)\)\)/g,(m,x)=>{const [t,k]=x.split("=");return `<span class="gl" data-k="${esc(k||strip(t))}" tabindex="0">${ruby(t)}</span>`});
  return ruby(s);
}
const store={get(k,d){try{const v=localStorage.getItem("koukyou:"+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem("koukyou:"+k,JSON.stringify(v));return true}catch(e){return false}}};
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("on"),1600)}

const MODES=[["flow","流れでわかる"],["tl","年表"],["map","地図"],["quiz","4択テスト"],["terms","用語"]];
let st={u:0,m:"flow",map:0,sheet:false,era:null};
const h=(location.hash||"").slice(1).match(/^u(\d+)(?:-(\w+))?$/);
if(h){const i=UNITS.findIndex(u=>u.no==h[1]);if(i>=0)st.u=i;if(h[2]&&MODES.some(m=>m[0]==h[2]))st.m=h[2]}

function renderTabs(){
  const btn=(u,i)=>`<button role="tab" aria-selected="${i==st.u}" data-u="${i}" title="単元${u.no} ${esc(u.title)}"><b>${u.no}</b>${esc(u.short)}${GMARK[grade(u)]||""}</button>`;
  const g=[...new Set(UNITS.map(u=>u.field))].map(n=>[n,u=>u.field===n]);
  const gs=g.filter(([n,f])=>UNITS.some(f)), cur=gs.findIndex(([n,f])=>f(UNITS[st.u])), sel=st.era!=null&&st.era<gs.length?st.era:cur;
  $("#units").innerHTML=`<div class="eratabs" role="tablist" aria-label="分野">${gs.map(([n],k)=>`<button role="tab" data-era="${k}" aria-selected="${k===sel}">${n}${k===cur&&k!==sel?"<i>●</i>":""}</button>`).join("")}</div>`+
    `<div class="erarow">${UNITS.map((u,i)=>gs[sel][1](u)?btn(u,i):"").join("")}</div>`;
  const u0=UNITS[st.u];
  $("#modes").innerHTML=MODES.filter(([k])=>(k!=="map"||u0.maps.length)&&(k!=="tl"||u0.timeline.length)).map(([k,n])=>`<button role="tab" aria-selected="${k==st.m}" data-m="${k}">${n}</button>`).join("");
}
function head(u){return `<h2>単元${u.no}　${esc(u.title)}</h2><p class="meta">公共／${esc(u.field)}</p>`}

/* ----- 流れで覚える ----- */
function illus(u){
  const key="img:"+u.id, img=u.illust.img||store.get(key,"");
  return `<section class="illus">
   ${img?`<div class="img"><img src="${esc(img)}" alt="単元${u.no}のイラスト"></div>`:""}
   <div class="steps">${u.flowSteps.map(s=>`<div><span>${esc(s)}</span></div>`).join("")}</div>
   <details><summary>先生用：イラストのChatGPT指示文</summary>
    <pre id="pr">${esc(u.illust.prompt)}</pre>
    <div class="row"><button class="btn" data-act="copy">指示文をコピー</button>
    <label class="btn ghost" style="display:inline-flex;align-items:center">画像を入れる<input type="file" accept="image/*" data-act="img" hidden></label>
    ${img&&!u.illust.img?`<button class="btn ghost" data-act="rmimg">画像を外す</button>`:""}</div>
    <p class="howto">指示文をコピーして、ChatGPTに貼りつけてください。「画像を入れる」はこの端末だけに保存されます。生徒全員に見せるには、できた画像を送ってください。ページに組み込みます。</p>
   </details></section>`;
}
function flow(u){
  return head(u)+`<div class="catch">${esc(u.catch)}</div>`+printCard(u)+illus(u)+
  `<p class="howto">青い字が重要語句。右下の「青シート」で隠し、タップで1つずつめくれます。図の四角もタップできます。</p>`+
  u.flow.map((s,si)=>`<section class="card"><h3>${esc(s.h)}</h3>${[].concat(s.img||[]).map(x=>`<img class="sumimg" data-act="zoom" src="${esc(x)}" alt="${esc(s.imgAlt||"")}の図" loading="lazy">`).join("")}${talk(s.talk)}${s.p.map((p,i)=>`<p>${fmt(p)}</p>`+(s.figs&&s.figs[i]?figHtml(s.figs[i]):"")).join("")}${talk(s.talk2)}${s.point?`<div class="point">${fmt(s.point)}</div>`:""}${s.exam?`<div class="exam">${fmt(s.exam)}</div>`:""}${kpTable(s)}<div class="secbtns"><button class="btn vobtn" data-act="voice" data-sec="${si}">🔊 四国めたんの解説</button>${secQs(u,s).length>=2?`<button class="btn secmini" data-act="mini" data-sec="${si}">${esc(s.h.charAt(0))} のミニテスト</button>`:""}</div></section>`).join("")+
  (u.tables||[]).map(t=>`<section class="card"><h3>${esc(t.title)}</h3>${t.img&&typeof IMG!=="undefined"&&IMG[t.img]?`<p class="howto" style="margin:0">画像をタップすると大きく見られます。</p><img class="sumimg" data-act="zoom" src="${IMG[t.img]}" alt="${esc(t.title)}のイラスト" loading="lazy">`:""}<div class="scroll"><table><thead><tr>${t.head.map(x=>`<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${t.rows.map(r=>`<tr>${r.map(c=>`<td>${fmt(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`).join("")+
  `<div class="row" style="justify-content:center;margin:20px 0 0"><button class="btn" style="border-color:var(--gold);color:var(--gold)" data-act="mini">ミニテスト（5問）</button></div>`+gradeRow(u)+(u.timeline.length?nextBtn("tl","年表で流れを確認する"):nextBtn("quiz","4択テストに挑戦"));
}
function talk(a){return a?`<div class="talk">${a.map(([w,t])=>`<div class="say ${w==="T"?"t":"s"}"><span class="who2">${w==="T"?"先生":"ソラ"}</span><p>${fmt(t)}</p></div>`).join("")}</div>`:""}
/* ----- ミニテスト（単元の問題から5問をいっぺんに） ----- */
let mt=null;
/* 段（カード）の重要語句から、説明文→語句を選ぶ4択をつくる */
const keysIn=o=>{const strs=[];(function w(x){if(typeof x==="string")strs.push(x);else if(x&&typeof x==="object")Object.values(x).forEach(w)})(o);
  return [...new Set((strs.join("\n").match(/\[\[(.+?)\]\]/g)||[]).map(m=>{const x=m.slice(2,-2).split("=");return x[1]||strip(x[0])}))].filter(k=>TERMS[k])};
function termQ(k,u,secKeys){
  const t=TERMS[k], re=new RegExp([k,t.r].filter(Boolean).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|"),"g");
  const def=t.d.replace(re,"〇〇");
  const ok=x=>x!==k&&!x.includes(k)&&!k.includes(x);
  let pool=shuffle((secKeys||[]).filter(x=>ok(x)&&TERMS[x].c===t.c));
  const add=list=>{pool=pool.concat(shuffle(list.filter(x=>ok(x)&&!pool.includes(x))))};
  if(pool.length<3)add(keysIn(u).filter(x=>TERMS[x].c===t.c));
  if(pool.length<3)add((secKeys||[]));
  if(pool.length<3)pool=pool.concat(shuffle(Object.keys(TERMS).filter(x=>ok(x)&&TERMS[x].c===t.c&&!pool.includes(x))));
  if(pool.length<3)pool=pool.concat(shuffle(Object.keys(TERMS).filter(x=>ok(x)&&!pool.includes(x))));
  const lead={人物:"この説明にあてはまる人物は？",出来事:"この説明にあてはまるできごとは？",場所:"この説明にあてはまる場所は？",著作:"この説明にあてはまる書物は？",制度:"この説明にあてはまる制度・しくみは？"}[t.c]||"この説明にあてはまる語句は？";
  return {q:lead+"\n「"+def+"」",c:[k].concat(pool.slice(0,3)),e:k+"（"+t.r+"）"+(t.tip?"　"+t.tip:"")};
}
function secText(s){return strip([].concat(s.p,s.point||"",s.exam||"").join(" ").replace(/\[\[(.+?)\]\]|\(\((.+?)\)\)/g,(m,a,b)=>(a||b).split("=")[0]))}
function secQs(u,s){
  const ks=keysIn(s), qs=shuffle(ks).slice(0,5).map(k=>termQ(k,u,ks));
  if(qs.length<5){const tx=secText(s);qs.push(...shuffle(u.quiz.filter(q=>!q.fixed&&tx.includes(ansOf(q))&&!ks.includes(ansOf(q)))).slice(0,5-qs.length))}
  return shuffle(qs);
}
function miniOpen(u,sec){
  let qs,title;
  if(sec!=null){const s=u.flow[sec];title=s.h;qs=secQs(u,s)}
  else{title="単元"+u.no+"　"+u.title;qs=shuffle(u.quiz).slice(0,5)}
  mt={u:u.id,sec,title,items:qs.map(q=>({q,ch:q.fixed?q.c.slice():shuffle(q.c),ans:null}))};
  miniRender(u);$("#pop").classList.add("on");$("#popBox").scrollTop=0;
}
function miniRender(u){
  const done=mt.items.filter(x=>x.ans!=null),ok=done.filter(x=>x.ans===ansOf(x.q)).length,n=mt.items.length;
  $("#popBox").innerHTML=`<span class="chip">ミニテスト</span><h4 style="font-size:21px">${esc(mt.title)}</h4><p class="rd">${n}問をいっぺんに。答えをタップしよう。</p>`+
   mt.items.map((x,k)=>{const q=x.q,A=ansOf(q),d=x.ans!=null;
    return `<div class="mtq"><p class="q">${k+1}. ${q.t==="n"?`<span class="qtype">考える問題</span> `:""}${esc(q.q)}</p><div class="choices">${x.ch.map((c,j)=>{let cl="";if(d){if(c===A)cl="ok";else if(c===x.ans)cl="ng"}return `<button class="${cl}" data-mt="${k}:${j}" ${d?"disabled":""}><b>${"アイウエ"[j]}</b>${esc(c)}</button>`}).join("")}</div>
    ${d?`<div class="fb ${x.ans===A?"ok":"ng"}"><strong>${x.ans===A?"⭕ 正解！":"✖ 正解は「"+esc(A)+"」"}</strong><br>${esc(q.e||"")}</div>`:""}</div>`}).join("")+
   (done.length===n?`<div class="card" style="text-align:center;margin-top:12px"><div class="score">${ok} / ${n}</div><p>${ok===n?"全問正解！すばらしい！":ok>=n*0.6?"いい調子！":"説明をもう一度読んでみよう。"}</p></div>`:"")+
   `<div class="row" style="justify-content:flex-end;margin-top:10px">${done.length===n?`<button class="btn" data-act="mini" ${mt.sec!=null?`data-sec="${mt.sec}"`:""}>別の問題でもう一度</button>`:""}<button class="btn fill" data-act="close">とじる</button></div>`;
}

/* ----- 重要ポイントの整理（カードの語句の表） ----- */
const short=d=>{const i=d.indexOf("。");return i>0?d.slice(0,i+1):d};
function kpRows(s){return keysIn(s).map(k=>[k,TERMS[k]])}
function kpTable(s){const r=kpRows(s);if(!r.length)return "";
  return `<details class="kp"><summary>📋 重要ポイントの整理（${r.length}語）</summary><div class="scroll"><table><thead><tr><th>重要語句</th><th>ポイント</th></tr></thead><tbody>${r.map(([k,t])=>`<tr><td>${esc(k)}<br><small>${esc(t.r)}</small></td><td>${esc(short(t.d))}</td></tr>`).join("")}</tbody></table></div>${s.point?`<div class="point">${fmt(s.point)}</div>`:""}</details>`}

/* ----- 音声解説：文を読み上げ、出てきた語句をポップで表に追加 ----- */
let vo=null;
const SYN=window.speechSynthesis;
function sayText(x){ /* 読み上げ用：[[語句]]は語句の読み、{漢字:よみ}はよみに */
  return x.replace(/\[\[(.+?)\]\]/g,(m,a)=>{const [t,k]=a.split("=");const key=k||strip(t);return TERMS[key]&&!k&&strip(t)===key?TERMS[key].r:t})
   .replace(/\(\((.+?)\)\)/g,(m,a)=>a.split("=")[0]).replace(/\{([^:{}]+):([^{}]+)\}/g,"$2").replace(/\*\*/g,"").replace(/→/g,"、").replace(/[＝=]/g,"は、").replace(/[「」『』（）()]/g," ")}
function sentences(s){const out=[];
  const push=(txt,label)=>{(txt.match(/[^。！？]+[。！？]?/g)||[]).forEach((x,i)=>{if(x.trim())out.push({t:x.trim(),label:i===0?label:""})})};
  s.p.forEach(p=>push(p,""));if(s.point)push(s.point,"つながりポイント");if(s.exam)push(s.exam,"テストに出る");return out}
function voOpen(u,si){
  const s=u.flow[si];unlock();vo={u,si,s,list:sentences(s),i:0,playing:false,shown:[],rate:store.get("rate",1),timers:[]};
  $("#vo").classList.add("on");document.body.style.overflow="hidden";voRender();voPlay();
}
function voClose(){voStop();vo=null;$("#vo").classList.remove("on");document.body.style.overflow=""}
function voStop(){if(!vo)return;vo.playing=false;vo.timers.forEach(clearTimeout);vo.timers=[];stopClip();vo.au=null;if(SYN)SYN.cancel()}
function voRender(){
  const {s,list,i}=vo, end=i>=list.length, cur=list[Math.min(i,list.length-1)];
  const rows=vo.shown.map(k=>[k,TERMS[k]]);
  $("#voin").innerHTML=`<div class="vohead"><h4><span class="metan" aria-hidden="true">めたん</span>${esc(s.h)}</h4><button class="btn ghost" data-vo="close">とじる</button></div>
   <div class="vobar"><i style="width:${Math.min(i,list.length)/list.length*100}%"></i></div>
   ${end?"":`<div class="vosub">${cur.label?`<span class="chip">${esc(cur.label)}</span><br>`:""}${fmt(cur.t)}</div>`}
   <div class="voctl">${end?`<button class="btn fill" data-vo="again">▶ もう一度聞く</button>`:`<button class="btn" data-vo="prev" aria-label="前の文">⏮</button><button class="btn fill" data-vo="toggle">${vo.playing?"⏸ 一時停止":"▶ 再生"}</button><button class="btn" data-vo="next" aria-label="次の文">⏭</button>`}
    <button class="btn ghost" data-vo="rate">速さ ${vo.rate===1?"ふつう":vo.rate<1?"ゆっくり":"はやい"}</button></div>
   ${end?"":`<p class="howto" style="margin:4px 0">${clipOf(vo.u,vo.si,i)?"🎙 声：四国めたん（VOICEVOX）":"🔈 声：ブラウザの読み上げ"}</p>`}
   ${!SYN&&!clipOf(vo.u,vo.si,i)?`<p class="howto">このブラウザでは音声が出ません。文字だけ自動で進みます。</p>`:""}
   ${end?voSummary():`<div class="vopops" id="vopops">${vo.shown.slice(-4).map(k=>popCard(k,false)).join("")}</div>
   ${rows.length?`<h5 style="margin:6px 0">【表】重要語句</h5><div class="scroll"><table class="votbl"><thead><tr><th>重要語句</th><th>ポイント</th></tr></thead><tbody id="votb">${rows.map(([k,t])=>`<tr style="animation:none"><td>${esc(k)}</td><td>${esc(short(t.d))}</td></tr>`).join("")}</tbody></table></div>`:`<div class="scroll"><table class="votbl hide"><tbody id="votb"></tbody></table></div>`}`}`;
}
function popCard(k,anim){const t=TERMS[k];return `<div class="vopop" ${anim?"":'style="animation:none"'}><b>${esc(k)}</b><small>${esc(t.r)}${t.y?"　"+esc(t.y):""}</small><p>${esc(short(t.d))}</p></div>`}
function voSummary(){const rows=kpRows(vo.s);
  return `<div class="vosum card"><h3>📋 重要ポイントの整理</h3>${rows.length?`<div class="scroll"><table class="votbl"><thead><tr><th>重要語句</th><th>ポイント</th></tr></thead><tbody>${rows.map(([k,t],n)=>`<tr style="animation-delay:${n*.12}s"><td>${esc(k)}<br><small>${esc(t.r)}</small></td><td>${esc(short(t.d))}</td></tr>`).join("")}</tbody></table></div>`:""}
   ${vo.s.point?`<div class="point">${fmt(vo.s.point)}</div>`:""}${vo.s.exam?`<div class="exam">${fmt(vo.s.exam)}</div>`:""}
   <div class="row" style="justify-content:center;margin-top:12px"><button class="btn secmini" data-vo="mini">このカードのミニテスト</button><button class="btn ghost" data-vo="close">とじる</button></div></div><p class="credit">音声：VOICEVOX:四国めたん</p>`}
function voShowTerm(k){
  if(!vo||vo.shown.includes(k))return;vo.shown.push(k);
  const box=$("#vopops");if(box){box.insertAdjacentHTML("beforeend",popCard(k,true));while(box.children.length>4)box.firstElementChild.remove()}
  const tb=$("#votb");if(tb){tb.closest("table").classList.remove("hide");if(!tb.closest("table").querySelector("thead"))tb.insertAdjacentHTML("beforebegin",`<thead><tr><th>重要語句</th><th>ポイント</th></tr></thead>`);tb.insertAdjacentHTML("beforeend",`<tr><td>${esc(k)}</td><td>${esc(short(TERMS[k].d))}</td></tr>`)}
}
function voSpeak(){
  if(!vo||!vo.playing)return;
  if(vo.i>=vo.list.length){vo.playing=false;voRender();return}
  voRender();
  const cur=vo.list[vo.i], keys=keysIn({t:cur.t}).filter(k=>!vo.shown.includes(k));
  const txt=(cur.label?cur.label+"。":"")+sayText(cur.t);
  const dur=Math.max(1500,txt.length*150/vo.rate);
  keys.forEach((k,n)=>vo.timers.push(setTimeout(()=>voShowTerm(k),400+n*Math.min(1400,dur/(keys.length+1)))));
  const next=()=>{if(!vo||!vo.playing)return;vo.timers.push(setTimeout(()=>{if(!vo||!vo.playing)return;vo.i++;voSpeak()},350))};
  const fail=()=>{if(vo)vo.timers.push(setTimeout(next,dur))};
  const cl=clipOf(vo.u,vo.si,vo.i);
  if(cl){vo.au=playClip(cl,vo.rate,next,fail);return}
  if(SYN){const ut=new SpeechSynthesisUtterance(txt);ut.lang="ja-JP";ut.rate=vo.rate;const v=SYN.getVoices().find(v=>/^ja/i.test(v.lang));if(v)ut.voice=v;
    ut.onend=next;ut.onerror=e=>{if(e.error!=="interrupted"&&e.error!=="canceled")next()};vo.ut=ut;SYN.speak(ut)}
  else vo.timers.push(setTimeout(next,dur));
}
function voPlay(){if(!vo)return;if(vo.i>=vo.list.length){vo.i=0;vo.shown=[]}voStop();vo.playing=true;voSpeak()}
function voGo(d){if(!vo)return;const was=vo.playing;voStop();vo.i=Math.max(0,Math.min(vo.list.length-1,vo.i+d));
  keysIn({t:vo.list.slice(0,vo.i).map(x=>x.t).join("")}).forEach(k=>{if(!vo.shown.includes(k))vo.shown.push(k)});
  if(was){vo.playing=true;voSpeak()}else voRender()}
document.addEventListener("click",e=>{const b=e.target.closest("[data-vo]");if(!b||!vo)return;e.stopPropagation();
  const a=b.dataset.vo;
  if(a==="close")voClose();
  else if(a==="toggle"){if(vo.playing){voStop();voRender()}else voPlay()}
  else if(a==="prev")voGo(-1);else if(a==="next")voGo(1);
  else if(a==="again"){vo.i=0;vo.shown=[];voPlay()}
  else if(a==="rate"){vo.rate=vo.rate===1?1.25:vo.rate>1?0.8:1;store.set("rate",vo.rate);const was=vo.playing;voStop();if(was){vo.playing=true;voSpeak()}else voRender()}
  else if(a==="mini"){const u=vo.u,si=vo.si;voClose();miniOpen(u,si)}
},true);
if(SYN&&SYN.onvoiceschanged!==undefined)SYN.onvoiceschanged=()=>{};

function burst(x,y){for(let i=0;i<14;i++){const e=document.createElement("span");e.className="burst";e.textContent=["🌸","✨","🎉","⭐"][i%4];e.style.left=x+"px";e.style.top=y+"px";const a=Math.random()*Math.PI*2,r=60+Math.random()*90;e.style.setProperty("--dx",Math.cos(a)*r+"px");e.style.setProperty("--dy",Math.sin(a)*r-40+"px");document.body.appendChild(e);setTimeout(()=>e.remove(),950)}}
function nextBtn(m,t){return `<div class="row" style="justify-content:center;margin:20px 0"><button class="btn fill" data-m="${m}">${t} →</button></div>`}

/* ----- 年表 ----- */
function tl(u){
  return head(u)+`<p class="howto">年号と出来事をセットで。青シートで隠して言えるかチェック！</p><section class="card"><ul class="tl">${u.timeline.map(e=>`<li><div class="y">${esc(e.y)}</div><div>${e.who?`<span class="who">${esc(e.who)}</span>`:""}${fmt(e.t)}</div></li>`).join("")}</ul></section>`+(u.maps&&u.maps.length?nextBtn("map","地図で場所を確認する"):nextBtn("quiz","4択テストに挑戦"));
}

/* ----- 地図 ----- */
function mapSvg(m){
  const [l,t,r,b]=m.view, x0=px(l),y0=py(t), W=600, k=W/(px(r)-x0), H=Math.round((py(b)-y0)*k);
  const X=lo=>((px(lo)-x0)*k), Y=la=>((py(la)-y0)*k);
  const poly=p=>p.map(([lo,la])=>`${X(lo).toFixed(1)},${Y(la).toFixed(1)}`).join(" ");
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(m.name)}の地図">`;
  s+=LAND.map(p=>`<polygon class="land" points="${poly(p)}"/>`).join("")+`<polygon class="lake" points="${poly(LAKE)}"/>`;
  if(r-l>10)s+=SEAS.map(o=>`<text class="sea" x="${X(o.lon)}" y="${Y(o.lat)}" font-size="15" text-anchor="middle">${o.n}</text>`).join("");
  /* 地名が地図の外に切れたり、ほかの地名や点と重なったりしない位置を選ぶ */
  const used=m.pts.filter(p=>!p.a).map(p=>[X(p.lon)-7,Y(p.lat)-7,X(p.lon)+7,Y(p.lat)+7]);
  const place=(p,x,y)=>{
    const w=[...p.n].length*19, c=[[9,6,"start"],[-9,6,"end"],[0,-12,"middle"],[0,27,"middle"],[9,-9,"start"],[9,22,"start"],[-9,-9,"end"],[-9,22,"end"]];
    const box=([dx,dy,an])=>{const l=x+dx-(an==="end"?w:an==="middle"?w/2:0);return [l,y+dy-17,l+w,y+dy+4]};
    const ok=c.find(q=>{const b=box(q);return b[0]>=2&&b[2]<=W-2&&b[1]>=2&&b[3]<=H-2&&!used.some(o=>o[0]<b[2]&&o[2]>b[0]&&o[1]<b[3]&&o[3]>b[1])})||c[0];
    used.push(box(ok));return ok;
  };
  m.pts.forEach(p=>{
    const x=X(p.lon),y=Y(p.lat),kk=esc(p.k||"");
    if(p.a){s+=`<text class="area" data-k="${kk}" x="${x}" y="${y}" font-size="${p.small?19:26}" text-anchor="middle" ${p.col?`style="fill:${p.col}"`:""}>${esc(p.n)}</text>`}
    else{const [dx,dy,an]=place(p,x,y);
      s+=`<circle class="pt" cx="${x}" cy="${y}" r="6.5" data-k="${kk}"/><circle cx="${x}" cy="${y}" r="16" fill="transparent" data-k="${kk}"/><text data-k="${kk}" x="${x+dx}" y="${y+dy}" font-size="19" text-anchor="${an}" style="fill:var(--ink)">${esc(p.n)}</text>`}
  });
  return s+"</svg>";
}
function map(u){
  const m=u.maps[Math.min(st.map,u.maps.length-1)];
  return head(u)+(u.maps.length>1?`<div class="maptabs">${u.maps.map((x,i)=>`<button class="btn ${x===m?"fill":"ghost"}" data-map="${i}">${esc(x.name)}</button>`).join("")}</div>`:"")+
   `<div class="mapbox">${mapSvg(m)}</div><p class="howto">${esc(m.note)}<br>地名や国名をタップすると説明が出ます（位置はおおまかです）。</p>`+nextBtn("quiz","4択テストに挑戦");
}

/* ----- 4択テスト ----- */
let qz=null;
const ansOf=q=>q.a!=null?q.c[q.a]:q.c[0];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const QM=[["all","ぜんぶ"],["b","基本の一問一答"],["n","考える問題"]];
/* 全問を1ページに並べる。タップするとその場で○×と解説が出る */
function startQuiz(u,list,mode){
  mode=mode||(qz&&qz.u===u.id&&qz.mode)||"all";
  const src=list||u.quiz.map((q,i)=>i).filter(i=>mode==="all"||(mode==="n")===(u.quiz[i].t==="n"));
  const ch={};src.forEach(i=>{const q=u.quiz[i];ch[i]=q.fixed?q.c.slice():shuffle(q.c)});
  qz={u:u.id,mode,full:!list,order:src,ch,ans:{}};
}
function qItem(u,i,n){
  const q=u.quiz[i],A=ansOf(q),my=qz.ans[i],done=my!=null;
  return `<section class="card" id="q${i}"><div class="qhead"><span>第${n}問</span>${done?`<span>${my===A?"⭕":"✖"}</span>`:""}</div>
   ${q.t==="n"?`<span class="qtype">考える問題</span>`:""}<p class="q">${esc(q.q)}</p>
   <div class="choices">${qz.ch[i].map((c,k)=>{let cl="";if(done){if(c===A)cl="ok";else if(c===my)cl="ng"}return `<button class="${cl}" data-ans="${i}:${k}" ${done?"disabled":""}><b>${"アイウエ"[k]}</b>${esc(c)}</button>`}).join("")}</div>
   ${done?`<div class="fb ${my===A?"ok":"ng"}"><strong>${my===A?"⭕ 正解！":"✖ ざんねん。正解は「"+esc(A)+"」"}</strong><br>${esc(q.e||"")}${TERMS[A]?` <span class="gl" data-k="${esc(A)}" tabindex="0">くわしく</span>`:""}</div>`:""}
  </section>`;
}
function qStat(u){
  const n=qz.order.length, done=qz.order.filter(i=>qz.ans[i]!=null), ok=done.filter(i=>qz.ans[i]===ansOf(u.quiz[i])).length;
  return {n,done:done.length,ok,wrong:done.filter(i=>qz.ans[i]!==ansOf(u.quiz[i]))};
}
function qHead(u){const s=qStat(u),best=store.get("best:"+u.id,null);
  return `<div class="qhead"><span>答えた数 ${s.done} / ${s.n}問</span><span>正解 ${s.ok}${best!=null?`　ベスト ${best}%`:""}</span></div><div class="bar"><i style="width:${s.done/s.n*100}%"></i></div>`}
function qResult(u){
  const s=qStat(u); if(s.done<s.n)return `<p class="howto" style="text-align:center">全部答えると、ここに結果が出ます。</p>`;
  const pct=Math.round(s.ok/s.n*100), best=store.get("best:"+u.id,null);
  if(qz.full&&qz.mode==="all"&&(best==null||pct>best))store.set("best:"+u.id,pct);
  const msg=pct==100?"全問正解！すばらしい！":pct>=80?"よくできました！あと少しで満点！":pct>=50?"いい調子！まちがえた所を見直そう。":"大丈夫。説明文を読んでからもう一度やってみよう。";
  return `<section class="card" style="text-align:center"><div class="score">${s.ok} / ${s.n}</div><p>${msg}</p>
   <div class="row" style="justify-content:center">${s.wrong.length?`<button class="btn fill" data-act="retryWrong">まちがえた${s.wrong.length}問をやり直す</button>`:""}<button class="btn" data-act="restart">はじめから</button><button class="btn ghost" data-m="flow">説明を読む</button></div></section>`;
}
function quiz(u){
  if(!qz||qz.u!==u.id)startQuiz(u);
  return head(u)+`<div class="maptabs">${QM.map(([k,n])=>`<button class="btn ${qz.mode===k&&qz.full?"fill":"ghost"}" data-qm="${k}">${n}</button>`).join("")}</div>
   <div class="qsticky" id="qhead">${qHead(u)}</div>`+qz.order.map((i,n)=>qItem(u,i,n+1)).join("")+`<div id="qres">${qResult(u)}</div>`+gradeRow(u);
}

/* ----- 用語 ----- */
function terms(u){
  const strs=[];(function w(o){if(typeof o==="string")strs.push(o);else if(o&&typeof o==="object")Object.values(o).forEach(w)})(u);
  const keys=[...new Set((strs.join("\n").match(/\[\[(.+?)\]\]|\(\((.+?)\)\)/g)||[]).map(m=>{const x=m.slice(2,-2).split("=");return x[1]||strip(x[0])}))].filter(k=>TERMS[k]);
  const cats=["人物","語句","制度","出来事","著作","場所"];
  return head(u)+`<p class="howto">この単元に出てくる言葉の一覧です。タップすると説明が出ます。</p>`+cats.map(c=>{const ks=keys.filter(k=>TERMS[k].c===c);return ks.length?`<section class="card"><h3><span class="chip ${c}">${c}</span>（${ks.length}）</h3><div class="terms">${ks.map(k=>`<button data-k="${esc(k)}">${esc(k)}<small>${esc(TERMS[k].r)}</small></button>`).join("")}</div></section>`:""}).join("");
}

/* ----- 描画 ----- */
const VIEWS={flow,tl,map,quiz,terms};
function render(scroll){
  const u=UNITS[st.u];
  if(st.m==="map"&&!(u.maps&&u.maps.length))st.m="flow";
  stopClip();if(st.m==="tl"&&!u.timeline.length)st.m="flow";
  renderTabs();
  $("#main").innerHTML=VIEWS[st.m](u);mountFigs();
  const sheetOK=st.m==="flow"||st.m==="tl";
  $("#sheetBtn").classList.toggle("hide",!sheetOK);if(!sheetOK)$("#openAll").classList.add("hide");else $("#openAll").classList.toggle("hide",!st.sheet);
  document.body.classList.toggle("sheet",st.sheet&&sheetOK);
  const hs="u"+u.no+"-"+st.m; if(location.hash.slice(1)!==hs)history.replaceState(null,"","#"+hs);
  store.set("last",{u:st.u,m:st.m});
  if(scroll)window.scrollTo({top:0});
  const sel=document.querySelector(".units [aria-selected=true]");if(sel)sel.scrollIntoView({block:"nearest",inline:"nearest"});
}
function setSheet(on){st.sheet=on;document.querySelectorAll(".rs.open").forEach(e=>e.classList.remove("open"));
  $("#sheetBtn").textContent=on?"青シート ON":"青シート OFF";$("#openAll").classList.toggle("hide",!on);document.body.classList.toggle("sheet",on)}

function showTerm(k){
  const t=TERMS[k]; if(!t){toast("この語句の説明は準備中です");return}
  const relB=(t.rel||[]).filter(r=>TERMS[r]).map(r=>`<button class="relb" data-k="${esc(r)}">${esc(r)}</button>`).join("");
  $("#popBox").innerHTML=`<div class="popin"><span class="chip ${esc(t.c)}">${esc(t.c)}</span><h4>${esc(k)}</h4><p class="rd">${esc(t.r)}${t.y?`　<span class="yy">${esc(t.y)}</span>`:""}</p><p>${esc(t.d)}</p>${t.v?`<button class="btn vobtn" data-act="tvoice" data-t="${esc(k)}">🔊 四国めたんの説明を聞く</button>`:""}
   ${t.ev?`<div class="dl"><b>${t.c==="人物"||t.c==="出来事"?"主なできごと":"くわしく"}</b><ul>${t.ev.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}
   ${t.more?`<div class="dl more"><b>もっと知りたい</b><p>${esc(t.more)}</p></div>`:""}
   ${t.tip?`<div class="exam">${esc(t.tip)}</div>`:""}
   ${relB?`<div class="dl"><b>関連する語句</b><div class="rels">${relB}</div></div>`:""}</div>
   <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn fill" data-act="close">とじる</button></div>`;
  $("#pop").classList.add("on"); $("#popBox").scrollTop=0; $("#popBox [data-act=close]").focus({preventScroll:true});
}
function closePop(){stopClip();$("#pop").classList.remove("on")}

document.addEventListener("click",e=>{
  const el=e.target.closest("[data-era],[data-u],[data-m],[data-map],[data-ans],[data-act],[data-k],[data-qm],[data-mt]");
  if(!el)return;
  const d=el.dataset, u=UNITS[st.u];
  if(d.era!=null){st.era=+d.era;render();return}
  if(d.u!=null){st.u=+d.u;st.map=0;st.era=null;render(true);return}
  if(d.m){st.m=d.m;render(true);return}
  if(d.map!=null){st.map=+d.map;render();return}
  if(d.qm){startQuiz(u,null,d.qm);render();return}
  if(d.mt!=null){const [k,j]=d.mt.split(":").map(Number),x=mt.items[k];if(x.ans!=null)return;x.ans=x.ch[j];const good=x.ans===ansOf(x.q);const sc=$("#popBox").scrollTop;miniRender(u);$("#popBox").scrollTop=sc;if(good)burst(e.clientX,e.clientY);return}
  if(d.ans!=null){const [i,k]=d.ans.split(":").map(Number);if(qz.ans[i]!=null)return;qz.ans[i]=qz.ch[i][k];
    const n=qz.order.indexOf(i)+1;document.getElementById("q"+i).outerHTML=qItem(u,i,n);$("#qhead").innerHTML=qHead(u);$("#qres").innerHTML=qResult(u);return}
  switch(d.act){
    case "restart":startQuiz(u,null,qz.mode);render(true);return;
    case "retryWrong":startQuiz(u,qStat(u).wrong,qz.mode);render(true);return;
    case "close":closePop();return;
    case "mini":miniOpen(u,d.sec!=null?+d.sec:null);return;
    case "voice":voOpen(u,+d.sec);return;
    case "tvoice":termVoice(d.t,el);return;
    case "rate":setGrade(u,d.g);render();toast(GMSG[d.g]);if(d.g==="a")burst(e.clientX,e.clientY);return;
    case "record":openRecord();return;
    case "prints":openPrints();return;
    case "print":printPdf(d.f);return;
    case "zoom":$("#popBox").innerHTML=`<div style="overflow:auto;max-height:72vh;border-radius:10px"><img src="${el.src}" alt="" style="width:200%;max-width:none;display:block"></div><p class="howto">指で動かして見られます。</p><div class="row" style="justify-content:flex-end"><button class="btn fill" data-act="close">とじる</button></div>`;$("#pop").classList.add("on");return;
    case "copy":navigator.clipboard.writeText(u.illust.prompt).then(()=>toast("コピーしました")).catch(()=>{const r=document.createRange();r.selectNodeContents($("#pr"));const s=getSelection();s.removeAllRanges();s.addRange(r);toast("選択しました。長押しでコピーしてください")});return;
    case "rmimg":try{localStorage.removeItem("koukyou:img:"+u.id)}catch(_){};render();return;
  }
  if(d.act==="img"||d.act==="lab")return;
  if(d.k!=null){
    if(el.classList.contains("rs")&&document.body.classList.contains("sheet")&&!el.classList.contains("open")){el.classList.add("open");return}
    showTerm(d.k);
  }
});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(vo)voClose();else closePop()}if((e.key==="Enter"||e.key===" ")&&e.target.matches(".rs,.gl")){e.preventDefault();e.target.click()}});
$("#pop").addEventListener("click",e=>{if(e.target.id==="pop")closePop()});
$("#sheetBtn").addEventListener("click",()=>setSheet(!st.sheet));
$("#openAll").addEventListener("click",()=>{const all=document.querySelectorAll(".rs");const anyHidden=[...all].some(x=>!x.classList.contains("open"));all.forEach(x=>x.classList.toggle("open",anyHidden));$("#openAll").textContent=anyHidden?"ぜんぶかくす":"ぜんぶめくる"});
document.addEventListener("change",e=>{
  if(e.target.dataset.act!=="img"||!e.target.files[0])return;
  const u=UNITS[st.u], fr=new FileReader();
  fr.onload=()=>{const im=new Image();im.onload=()=>{const sc=Math.min(1,1400/Math.max(im.width,im.height));const c=document.createElement("canvas");c.width=im.width*sc;c.height=im.height*sc;c.getContext("2d").drawImage(im,0,0,c.width,c.height);
    const url=c.toDataURL("image/jpeg",.82); if(!store.set("img:"+u.id,url))toast("保存できませんでした（容量オーバー）");render()};im.src=fr.result};
  fr.readAsDataURL(e.target.files[0]);
});
window.addEventListener("hashchange",()=>{const m=location.hash.slice(1).match(/^u(\d+)(?:-(\w+))?$/);if(!m)return;const i=UNITS.findIndex(u=>u.no==m[1]);if(i>=0&&(i!==st.u||(m[2]&&m[2]!==st.m))){st.u=i;st.era=null;if(m[2])st.m=m[2];render(true)}});
if(!h){const l=store.get("last",null);if(l&&UNITS[l.u]){st.u=l.u;st.m=l.m||"flow"}}
render();
