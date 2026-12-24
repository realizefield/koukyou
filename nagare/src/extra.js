/* ===== 理解度（旧サイトの単元表と同じ記録を使う） ===== */
const GMARK={a:'<i class="gm" aria-label="A 完璧">A</i>',b:'<i class="gm" aria-label="B 良好">B</i>',c:'<i class="gm" aria-label="C 要復習">C</i>'};
const GMSG={a:"A 完璧！この調子で進もう",b:"B 良好！もう一度復習すると定着します",c:"C 要復習。あせらず読み直してみよう"};
const LS={get(k){try{return localStorage.getItem(k)||""}catch(e){return ""}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const kid=u=>"k"+String(u.no).padStart(2,"0");
const grade=u=>LS.get("gk_grade_"+kid(u));
function setGrade(u,g){const k=kid(u);LS.set("gk_grade_"+k,g);LS.set("gk_cnt_"+k,(parseInt(LS.get("gk_cnt_"+k))||0)+1);
  LS.set("gk_last_"+k,new Date().toLocaleDateString("ja-JP",{month:"numeric",day:"numeric"}))}
function gradeRow(u){const g=grade(u);
  return `<section class="card graderow"><b>この単元の理解度は？</b><div class="row">${[["a","A 完璧"],["b","B 良好"],["c","C 要復習"]].map(([k,n])=>`<button class="btn ${g===k?"fill":"ghost"}" aria-pressed="${g===k}" data-act="rate" data-g="${k}">${n}</button>`).join("")}<button class="btn ghost" data-act="record">学習記録を見る</button></div></section>`}
function openRecord(){
  $("#popBox").innerHTML=`<h4 style="font-size:22px">学習記録</h4><p class="rd">A評価 ${UNITS.filter(u=>grade(u)==="a").length} / ${UNITS.length}単元。記録はこの端末に保存されます。</p><div class="scroll"><table><thead><tr><th>単元</th><th>理解度</th><th>回数・最終日</th></tr></thead><tbody>${UNITS.map(u=>{const k=kid(u);return `<tr><td>${u.no}　${esc(u.title)}</td><td>${{a:"A 完璧",b:"B 良好",c:"C 要復習"}[grade(u)]||"まだ"}</td><td>${parseInt(LS.get("gk_cnt_"+k))||0}回${LS.get("gk_last_"+k)?"・"+esc(LS.get("gk_last_"+k)):""}</td></tr>`}).join("")}</tbody></table></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn fill" data-act="close">とじる</button></div>`;
  $("#pop").classList.add("on");$("#popBox").scrollTop=0}

/* ===== 四国めたんの音声（VOICEVOX）。audio/○○.mp3 は短い音声をつなげた1つのファイルで、
   AUDIO の [位置,長さ] で切り出して再生する ===== */
const AU=new Audio(), PACK={}, URLS={};
const SILENT="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
let auTok=0,unlocked=false;
function unlock(){if(unlocked)return;unlocked=true;AU.src=SILENT;AU.play().catch(()=>{})}
const pad=n=>String(n).padStart(2,"0");
function clip(pack,id){const p=AUDIO[pack]&&AUDIO[pack][id];return p?[pack,p[0],p[1]]:null}
const clipOf=(u,si,i)=>clip("c"+pad(u.no),si+"_"+i);
function loadPack(n){return PACK[n]=PACK[n]||fetch("audio/"+n+".mp3?v="+AUDIO_V).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).catch(e=>{delete PACK[n];throw e})}
function playClip([p,off,len],rate,end,fail){
  const tok=++auTok;AU.onended=AU.onerror=null;
  loadPack(p).then(buf=>{if(tok!==auTok)return;const k=p+off;
    AU.src=URLS[k]=URLS[k]||URL.createObjectURL(new Blob([buf.slice(off,off+len)],{type:"audio/mpeg"}));
    AU.playbackRate=rate||1;AU.onended=()=>{if(tok===auTok&&end)end()};AU.onerror=()=>{if(tok===auTok&&fail)fail()};
    return AU.play()}).catch(()=>{if(tok===auTok&&fail)fail()});
  return AU}
function stopClip(){auTok++;AU.pause();document.querySelectorAll(".speaking").forEach(e=>e.classList.remove("speaking"))}
function termVoice(k,btn){const v=TERMS[k]&&TERMS[k].v;if(!v)return;
  if(btn.classList.contains("speaking")){stopClip();return}
  unlock();stopClip();btn.classList.add("speaking");const done=()=>btn.classList.remove("speaking");
  playClip(v,store.get("rate",1),done,()=>{done();toast("音声を読みこめませんでした")})}

/* ===== 図 ===== */
const bx=(x,y,w,h,t,k,c="")=>`<g class="fb1 ${c}" ${k?`data-k="${esc(k)}" tabindex="0" role="button"`:""}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>${t.split("/").map((s,i,a)=>`<text x="${x+w/2}" y="${y+h/2+7+(i-(a.length-1)/2)*23}" text-anchor="middle" ${i?'class="s"':""}>${esc(s)}</text>`).join("")}</g>`;
const ar=(x1,y1,x2,y2,t,tx,ty,an="middle")=>`<line class="arw" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#ah)"/>${t?`<text class="s" x="${tx}" y="${ty}" text-anchor="${an}">${esc(t)}</text>`:""}`;
const svgFig=(w,h,label,body)=>`<div class="scroll"><svg class="figsvg" viewBox="0 0 ${w} ${h}" role="group" aria-label="${label}"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="ahd"/></marker></defs>${body}</svg></div>`;
const FIGS={
 sanken:["三権分立のしくみ","四角をタップすると、くわしい説明が出ます。",()=>svgFig(640,430,"三権分立",
   bx(230,12,180,72,"国会/立法","国権の最高機関")+bx(18,320,190,72,"内閣/行政","内閣総理大臣")+bx(432,320,190,72,"裁判所/司法","違憲立法審査権")+bx(240,190,160,64,"国民/主権者","国民主権","hot")
   +ar(232,86,96,314,"総理大臣の指名",150,170,"end")+ar(140,314,262,92,"衆議院の解散",212,200,"start").replace('x="212" y="200"','x="196" y="272"')
   +ar(408,86,544,314,"弾劾裁判",492,170,"start")+ar(500,314,378,92,"違憲審査",440,290,"end")
   +ar(212,344,426,344,"最高裁判所長官の指名",320,334)+ar(426,378,212,378,"命令や処分の違憲・違法の審査",320,406))],
 houritsu:["法律ができるまで","四角をタップすると、くわしい説明が出ます。先に話し合うのは、衆議院・参議院のどちらでもかまいません。",()=>svgFig(700,200,"法律ができるまで",
   bx(6,60,104,80,"法律案/議員・内閣")+ar(112,100,134,100)+`<rect class="grp" x="138" y="20" width="200" height="150" rx="14"/><text class="s" x="238" y="44" text-anchor="middle">先の議院</text>`+bx(146,60,84,80,"委員会","委員会")+ar(232,100,244,100)+bx(247,60,84,80,"本会議","本会議")
   +ar(340,100,358,100)+`<rect class="grp" x="362" y="20" width="200" height="150" rx="14"/><text class="s" x="462" y="44" text-anchor="middle">もう一方の議院</text>`+bx(370,60,84,80,"委員会","委員会")+ar(456,100,468,100)+bx(471,60,84,80,"本会議","本会議")+ar(564,100,584,100)+bx(588,60,106,80,"法律の成立/天皇が公布","国事行為","hot"))],
 sanshin:["三審制のしくみ","四角や矢印の言葉をタップすると、説明が出ます。",()=>svgFig(560,330,"三審制",
   bx(170,8,220,58,"最高裁判所","最高裁判所","hot")+bx(170,132,220,58,"高等裁判所","下級裁判所")+bx(20,262,240,58,"地方裁判所・家庭裁判所","下級裁判所")+bx(320,262,200,58,"簡易裁判所","下級裁判所")
   +ar(280,130,280,70)+`<text class="tap" data-k="上告" tabindex="0" x="296" y="106">② 上告</text><text class="s" x="190" y="106" text-anchor="end">第三審</text>`
   +ar(170,260,240,194)+ar(400,260,330,194)+`<text class="tap" data-k="控訴" tabindex="0" x="280" y="234" text-anchor="middle">① 控訴</text><text class="s" x="150" y="168" text-anchor="end">第二審</text>`)+`<p class="howto">代表的な流れです。簡易裁判所から始まる民事裁判では、第二審は地方裁判所、第三審は高等裁判所になります。</p>`],
 junkan:["経済循環（お金と物の流れ）","四角をタップすると、くわしい説明が出ます。",()=>svgFig(640,380,"経済循環",
   bx(20,250,170,72,"家計/消費する","家計")+bx(450,250,170,72,"企業/生産する","企業")+bx(235,20,170,72,"政府/公共サービス","政府","hot")
   +ar(194,270,446,270,"代金・労働力",320,260)+ar(446,304,194,304,"商品・賃金",320,330)
   +ar(80,246,232,60,"税金",128,140,"end")+ar(262,96,136,246,"公共サービス・社会保障",212,190,"start").replace('x="212" y="190"','x="222" y="166"').replace("公共サービス・社会保障","公共サービス")
   +ar(560,246,408,60,"税金",512,140,"start")+ar(378,96,504,246,"補助金など",424,206,"end"))],
 kokuren:["国際連合のおもな機関","四角をタップすると、くわしい説明が出ます。",()=>svgFig(640,300,"国際連合",
   bx(225,112,190,72,"総会/1国1票","総会","hot")+bx(10,12,210,68,"安全保障理事会/平和と安全","安全保障理事会")+bx(420,12,210,68,"経済社会理事会/専門機関と協力")+bx(10,222,210,68,"国際司法裁判所/国どうしの争い","国際司法裁判所")+bx(420,222,210,68,"事務局/代表は事務総長")
   +`<path class="lnk" d="M225 130L160 80M415 130L480 80M225 168L160 222M415 168L480 222"/>`)+`<p class="howto">このほかに信託統治理事会があり、現在は活動を休止しています。</p>`],
 demand:["さわってわかる！ 需要と供給","",()=>`<div id="sd"></div>`],
 kawase:["さわってわかる！ 円高と円安","",()=>`<div id="kw"></div>`]
};
function figHtml(n){const f=FIGS[n];return `<figure class="fig2" id="fig-${n}"><figcaption>${f[0]}</figcaption>${f[1]?`<p class="howto" style="margin:0 0 4px">${f[1]}</p>`:""}${f[2]()}</figure>`}
function mountFigs(){if($("#sd"))sdMount();if($("#kw"))kwMount()}

/* ----- 円高・円安 ----- */
let kwV=100;
function kwMount(){
  $("#kw").innerHTML=`<label class="sl"><span>1ドル＝<b id="kwN"></b>円</span><input type="range" id="kwR" min="70" max="150" step="1" value="${kwV}"></label>
  <p class="howto" style="margin:0">つまみを左右に動かしてみよう。まん中の目安は1ドル100円です。</p><div id="kwO" aria-live="polite"></div>`;
  $("#kwR").addEventListener("input",e=>{kwV=+e.target.value;kwDraw()});kwDraw()}
function kwDraw(){const v=kwV,up=v<100,eq=v===100;$("#kwN").textContent=v;
  $("#kwO").innerHTML=`<div class="kwh ${eq?"":up?"hi":"lo"}">${eq?"目安の1ドル100円":up?`<span class="rsx" data-k="円高" tabindex="0" role="button">円高</span>（円の価値が上がった）`:`<span class="rsx" data-k="円安" tabindex="0" role="button">円安</span>（円の価値が下がった）`}</div>
  <div class="kwg"><div><small>アメリカの100ドルのくつを買うと</small><b>${(100*v).toLocaleString()}円</b><span>${eq?"これを基準に比べよう":up?"安く買える → 輸入に有利":"高くなる → 輸入に不利"}</span></div>
  <div><small>日本の100万円の車をアメリカで売ると</small><b>約${Math.round(1e6/v).toLocaleString()}ドル</b><span>${eq?"これを基準に比べよう":up?"高くて売れにくい → 輸出に不利":"安くて売れやすい → 輸出に有利"}</span></div></div>`}

/* ----- 需要曲線・供給曲線 ----- */
const SDX=q=>66+q*4.7, SDY=p=>362-p*1.7, sdS={d:0,s:0,p:null,msg:"",pop:[],tour:-1,raf:0,quiz:null};
const sdEq=(d,s)=>({p:100+.7*(d-s),q:200/2.8+(d+s)/2-200/2.8+57.15});
const sdQd=(p,d)=>(180-p)/1.4+d, sdQs=(p,s)=>(p-20)/1.4+s;
function sdMount(){
  sdS.d=sdS.s=0;sdS.p=null;sdS.pop=[];sdS.tour=-1;sdS.quiz=null;
  $("#sd").innerHTML=`<p class="howto" style="margin:0 0 6px">りんごの市場です。<b>青い線（需要）</b>や<b>緑の線（供給）</b>を指で左右に動かしたり、<b>茶色の価格の線</b>を上下に動かしたりできます。</p>
  <div class="row"><button class="btn vobtn" data-sd="tour">🔊 四国めたんの説明を聞く</button><button class="btn ghost" data-sd="reset">もとにもどす</button></div>
  <svg id="sdSvg" viewBox="0 0 600 420" role="img" aria-label="需要曲線と供給曲線のグラフ。下のつまみでも動かせます"></svg>
  <div class="sdread" id="sdRead"></div>
  <div class="sdmsg" id="sdMsg" aria-live="polite"></div><div class="vopops" id="sdPop"></div>
  <div class="sls"><label class="sl"><span>需要（買いたい量）</span><input type="range" id="sdD" min="-30" max="30" value="0"></label>
  <label class="sl"><span>供給（売りたい量）</span><input type="range" id="sdSu" min="-30" max="30" value="0"></label>
  <label class="sl"><span>価格</span><input type="range" id="sdP" min="40" max="160" value="100"></label></div>
  <p class="sdh">こんなとき、どうなる？</p><div class="sdbtns">${SDCASE.map((c,i)=>`<button class="btn" data-sd="case" data-i="${i}">${esc(c.n)}</button>`).join("")}</div>
  <div id="sdQuiz"><button class="btn secmini" data-sd="quiz">予想クイズに挑戦</button></div>`;
  const svg=$("#sdSvg");let dr=null;
  const pt=e=>{const r=svg.getBoundingClientRect();return{x:(e.clientX-r.left)*600/r.width,y:(e.clientY-r.top)*420/r.height}};
  svg.addEventListener("pointerdown",e=>{const h=e.target.closest("[data-h]");if(!h)return;sdFree();dr={h:h.dataset.h,x:pt(e).x,y:pt(e).y,d:sdS.d,s:sdS.s};svg.setPointerCapture(e.pointerId);e.preventDefault()});
  svg.addEventListener("pointermove",e=>{if(!dr)return;const m=pt(e),dx=Math.round((m.x-dr.x)/4.7),c=v=>Math.max(-30,Math.min(30,v));
    if(dr.h==="d"){sdS.d=c(dr.d+dx);sdS.p=null}else if(dr.h==="s"){sdS.s=c(dr.s+dx);sdS.p=null}else sdS.p=Math.max(40,Math.min(160,Math.round((362-m.y)/1.7)));sdDraw(true)});
  const end=()=>{dr=null};svg.addEventListener("pointerup",end);svg.addEventListener("pointercancel",end);
  $("#sdD").addEventListener("input",e=>{sdFree();sdS.d=+e.target.value;sdS.p=null;sdDraw(true)});
  $("#sdSu").addEventListener("input",e=>{sdFree();sdS.s=+e.target.value;sdS.p=null;sdDraw(true)});
  $("#sdP").addEventListener("input",e=>{sdFree();sdS.p=+e.target.value;sdDraw(true)});
  sdDraw(true)}
/* 手で動かしたら、説明や動きを止める */
function sdFree(){cancelAnimationFrame(sdS.raf);if(sdS.tour>=0||sdS.pop.length){sdS.tour=-1;sdS.pop=[];sdPops();stopClip()}
  const b=document.querySelector('[data-sd="tour"]');if(b)b.textContent="🔊 四国めたんの説明を聞く"}
function sdAuto(){const {d,s,p}=sdS,e=sdEq(d,s);
  if(p!=null&&Math.abs(p-e.p)>=2){const n=Math.round(Math.abs(sdQs(p,s)-sdQd(p,d)));
    return p>e.p?`価格が高すぎます。売りたい量の方が${n}個多く、<b>品物が余ります（超過供給）</b>。売れ残るので、価格は<b>下がろう</b>とします。`:`価格が安すぎます。買いたい量の方が${n}個多く、<b>品物が足りません（超過需要）</b>。取り合いになるので、価格は<b>上がろう</b>とします。`}
  if(!d&&!s)return "需要と供給がちょうどつり合っています。交わる点が<b>均衡価格</b>です。";
  const a=[];if(d)a.push(`需要が${d>0?"ふえて、青い線が右":"へって、青い線が左"}へ`);if(s)a.push(`供給が${s>0?"ふえて、緑の線が右":"へって、緑の線が左"}へ`);
  const dp=e.p-100;return `${a.join("、")}動きました。均衡価格は${Math.abs(dp)<.5?"変わりません":dp>0?"<b>上がります</b>":"<b>下がります</b>"}。`}
function sdDraw(auto){
  const {d,s}=sdS,e=sdEq(d,s),p=sdS.p==null?e.p:sdS.p,qd=sdQd(p,d),qs=sdQs(p,s),gap=Math.abs(qs-qd)>2.5;
  const ln=(f,k)=>{const a=f(12),b=f(188);return `x1="${SDX(a)}" y1="${SDY(12)}" x2="${SDX(b)}" y2="${SDY(188)}"`};
  const D=ln(v=>sdQd(v,d)),S=ln(v=>sdQs(v,s)),mv=d||s;
  $("#sdSvg").innerHTML=`<defs><clipPath id="sdc"><rect x="66" y="20" width="520" height="342"/></clipPath></defs>
  <line class="ax" x1="66" y1="20" x2="66" y2="362"/><line class="ax" x1="66" y1="362" x2="586" y2="362"/>
  <text x="8" y="22" class="t">価格</text><text x="586" y="406" text-anchor="end" class="t">数量（個）</text>
  ${[50,100,150].map(v=>`<line class="gr" x1="66" x2="586" y1="${SDY(v)}" y2="${SDY(v)}"/><text class="n" x="58" y="${SDY(v)+6}" text-anchor="end">${v}円</text>`).join("")}
  <g clip-path="url(#sdc)">${mv?`<line class="old d" ${ln(v=>sdQd(v,0))}/><line class="old s" ${ln(v=>sdQs(v,0))}/>`:""}
  ${gap?`<rect class="gap ${qs>qd?"over":"short"}" x="${SDX(Math.min(qd,qs))}" width="${Math.abs(qs-qd)*4.7}" y="${SDY(p)-9}" height="18"/>`:""}
  <line class="cv d" ${D}/><line class="cv s" ${S}/>
  <line class="pr" x1="66" x2="586" y1="${SDY(p)}" y2="${SDY(p)}"/>
  <line class="hit" data-h="d" ${D}/><line class="hit" data-h="s" ${S}/><line class="hit v" data-h="p" x1="66" x2="586" y1="${SDY(p)}" y2="${SDY(p)}"/></g>
  <line class="dp" x1="${SDX(e.q)}" x2="${SDX(e.q)}" y1="${SDY(e.p)}" y2="362"/><text class="n" x="${SDX(e.q)}" y="384" text-anchor="middle">${Math.round(e.q)}</text>
  ${mv?`<circle class="oe" cx="${SDX(57.15)}" cy="${SDY(100)}" r="7"/>`:""}<circle class="eq" cx="${SDX(e.q)}" cy="${SDY(e.p)}" r="9"/>
  ${(q=>`<text class="lb d" x="${Math.min(576,SDX(q)+10)}" y="${SDY(28)}" ${SDX(q)>470?'text-anchor="end" dx="-20"':""}>需要</text>`)(sdQd(28,d))}
  ${(q=>`<text class="lb s" x="${Math.min(576,SDX(q)+10)}" y="${SDY(172)}" ${SDX(q)>470?'text-anchor="end" dx="-24"':""}>供給</text>`)(sdQs(172,s))}
  <g class="ph" data-h="p"><rect x="516" y="${SDY(p)-17}" width="70" height="34" rx="17"/><text x="551" y="${SDY(p)+7}" text-anchor="middle">${Math.round(p)}円</text></g>`;
  $("#sdRead").innerHTML=`<span>価格 <b>${Math.round(p)}円</b></span><span>買いたい量 <b class="d">${Math.round(qd)}個</b></span><span>売りたい量 <b class="s">${Math.round(qs)}個</b></span>`;
  $("#sdD").value=d;$("#sdSu").value=s;$("#sdP").value=p;
  $("#sdMsg").innerHTML=auto?sdAuto():sdS.msg}
function sdPops(){const b=$("#sdPop");if(b)b.innerHTML=sdS.pop.map((k,i,a)=>popCard(k,i===a.length-1)).join("")}
function sdTo(t){cancelAnimationFrame(sdS.raf);const e0=sdEq(sdS.d,sdS.s),e1=sdEq(t.d,t.s),a={d:sdS.d,s:sdS.s,p:sdS.p==null?e0.p:sdS.p},b={d:t.d,s:t.s,p:t.p==null?e1.p:t.p},t0=performance.now(),dur=matchMedia("(prefers-reduced-motion:reduce)").matches?1:900;
  const step=now=>{if(!$("#sd"))return;const k=Math.min(1,Math.max(0,(now-t0)/dur)),m=1-(1-k)**3;for(const x of["d","s","p"])sdS[x]=a[x]+(b[x]-a[x])*m;
    if(k===1){sdS.d=t.d;sdS.s=t.s;sdS.p=t.p==null?null:t.p}sdDraw(false);if(k<1)sdS.raf=requestAnimationFrame(step)};sdS.raf=requestAnimationFrame(step)}
function sdSay(o,id,next){sdS.msg=`<span class="metan" aria-hidden="true">めたん</span>${esc(strip(o.t))}`;(o.pop||[]).forEach(k=>{if(TERMS[k]&&!sdS.pop.includes(k))sdS.pop=[...sdS.pop,k].slice(-2)});sdPops();sdTo(o);
  const c=clip("sd",id),wait=()=>{const tok=auTok;setTimeout(()=>{if(tok===auTok)next()},o.t.length*170)};
  if(c)playClip(c,store.get("rate",1),next,wait);else wait()}
function sdTour(i){if(!$("#sd"))return;const b=document.querySelector('[data-sd="tour"]');if(i>=SDTOUR.length){sdS.tour=-1;b.textContent="🔊 もう一度聞く";return}
  sdS.tour=i;b.textContent="⏹ 説明を止める";sdSay(SDTOUR[i],"t"+i,()=>{if(sdS.tour===i)setTimeout(()=>{if(sdS.tour===i)sdTour(i+1)},400)})}
document.addEventListener("click",e=>{const b=e.target.closest("[data-sd]");if(!b)return;const a=b.dataset.sd;
  if(a==="tour"){unlock();if(sdS.tour>=0){sdFree();sdDraw(true)}else{sdFree();sdTour(0)}}
  else if(a==="reset"){sdFree();sdS.d=sdS.s=0;sdS.p=null;sdDraw(true)}
  else if(a==="case"){unlock();sdFree();sdSay(SDCASE[+b.dataset.i],"c"+b.dataset.i,()=>{})}
  else if(a==="quiz"){sdFree();sdS.quiz={i:0,ok:0,ans:null};sdS.d=sdS.s=0;sdS.p=null;sdDraw(true);sdQuiz()}
  else if(a==="ans"){const z=sdS.quiz;if(z.ans!=null)return;z.ans=+b.dataset.j;const q=SDQUIZ[z.i];if(z.ans===q.a){z.ok++;burst(e.clientX,e.clientY)}sdS.msg=esc(q.e);sdS.pop=[];sdPops();sdTo(q);sdQuiz()}
  else if(a==="qnext"){const z=sdS.quiz;z.i++;z.ans=null;sdFree();sdS.d=sdS.s=0;sdS.p=null;sdDraw(true);sdQuiz()}});
function sdQuiz(){const z=sdS.quiz,q=SDQUIZ[z.i];
  $("#sdQuiz").innerHTML=!q?`<div class="fb ok"><strong>${SDQUIZ.length}問中 ${z.ok}問 正解！</strong><br>グラフを動かしながら、何度でもためしてみよう。</div><button class="btn secmini" data-sd="quiz">もう一度</button>`:
  `<div class="mtq"><p class="q">予想 ${z.i+1}. ${esc(q.q)}</p><div class="choices">${q.c.map((c,j)=>`<button data-sd="ans" data-j="${j}" class="${z.ans==null?"":j===q.a?"ok":j===z.ans?"ng":""}" ${z.ans!=null?"disabled":""}><b>${"アイウ"[j]}</b>${esc(c)}</button>`).join("")}</div>${z.ans!=null?`<div class="fb ${z.ans===q.a?"ok":"ng"}"><strong>${z.ans===q.a?"⭕ 正解！":"✖ 正解は「"+esc(q.c[q.a])+"」"}</strong><br>${esc(q.e)}　上のグラフの動きも見てみよう。</div><button class="btn fill" data-sd="qnext">${z.i+1<SDQUIZ.length?"次の予想へ":"結果を見る"}</button>`:""}</div>`}

/* ===== テキスト・確認テストのPDF（print/ は src/make_print.py でつくる） ===== */
const PRINTS=[["t","テキスト"],["ta","テキストの解答"],["k","確認テスト"],["ka","確認テストの解答"]];
const PARTS=[{id:"rinri",n:"倫理",a:1,b:9},{id:"seikei",n:"政治・経済",a:10,b:29}];
const partRange=p=>`単元${p.a}〜${p.b}`;
/* 体験版で開けない単元がふくまれる部分は出さない */
const partOpen=p=>UNITS.some(u=>u.no===p.b);
function printRows(id,name){return PRINTS.map(([k,n])=>{const f=`print/${k}${id}.pdf`,label=`${name}の${n}`;
  return `<div class="prow${k.length>1?" pans":""}"><b>${n}</b><a class="btn" href="${f}" target="_blank" rel="noopener" aria-label="${label}を閲覧">閲覧</a><button class="btn fill" data-act="print" data-f="${f}" aria-label="${label}を印刷">印刷</button></div>`}).join("")}
const unitPrints=u=>printRows(pad(u.no),"単元"+u.no);
const partPrints=p=>printRows("-"+p.id,p.n+"（"+partRange(p)+"）");
function printCard(u){const p=PARTS.find(p=>u.no>=p.a&&u.no<=p.b);
  return `<section class="card prints"><div class="pcols"><div><h3>単元${u.no}のプリント</h3>${unitPrints(u)}</div>${partOpen(p)?`<div><h3>${p.n}のまとめ<small>${partRange(p)}</small></h3>${partPrints(p)}</div>`:""}</div><button class="btn ghost" data-act="prints">全単元のプリント一覧</button></section>`}
function openPrints(){
  $("#popBox").innerHTML=`<h4 style="font-size:22px">テキスト・確認テスト・解答</h4><p class="rd">「閲覧」は画面で見る、「印刷」は紙に出すボタンです。A4の大きさです。</p>
  <div class="prints">${PARTS.filter(partOpen).map(p=>`<section><h5>${p.n}のまとめ<small>${partRange(p)}</small></h5>${partPrints(p)}</section>`).join("")}${UNITS.map(u=>`<section><h5>単元${u.no}　${esc(u.title)}</h5>${unitPrints(u)}</section>`).join("")}</div>
  <div class="row pclose"><button class="btn fill" data-act="close">とじる</button></div>`;
  $("#pop").classList.add("on");$("#popBox").scrollTop=0}
/* スマホやタブレットは、ページからPDFを直接印刷できないので、PDFを開いてから印刷してもらう */
const touchOS=/iPhone|iPad|Android/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
function printHelp(f){
  $("#popBox").innerHTML=`<h4 style="font-size:22px">印刷のしかた</h4><ol class="phelp"><li>下の「PDFを開く」をおします。</li><li>開いた画面で、${touchOS?"共有ボタンやメニュー（︙）から「プリント」「印刷」":"プリンターのマーク"}を選びます。</li></ol>
  <div class="row"><a class="btn fill" href="${f}" target="_blank" rel="noopener">PDFを開く</a><button class="btn ghost" data-act="close">とじる</button></div>`;
  $("#pop").classList.add("on");$("#popBox").scrollTop=0}
function printPdf(f){
  if(touchOS||navigator.pdfViewerEnabled===false){printHelp(f);return}
  const old=$("#printFrame");if(old)old.remove();
  const fr=document.createElement("iframe");fr.id="printFrame";fr.title="印刷用";
  fr.onload=()=>{try{fr.contentWindow.focus();fr.contentWindow.print()}catch(e){printHelp(f)}};
  toast("印刷の準備をしています");fr.src=f;document.body.appendChild(fr)}
