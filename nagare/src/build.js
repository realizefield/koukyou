/* 使い方： node nagare/src/build.js
   units/*.txt（本文）と、旧サイトの練習問題・確認問題から nagare/index.html をつくる。
   units の書き方：
     # 番号|単元名|短い名前|分野|はじめの文|流れ;流れ;…
     Y 年|できごと        … 年表        = 見出し         … カードの始まり
     p 本文 / f 図の名前 / > つながりポイント / ! テストに出る
     S 表の題|見出し;…|行;…            G 地図の名前|左,上,右,下|説明|地名,語句,経度,緯度|…
     T 語句|よみ|種類|年|説明|ひとこと|関連語句,…    N 考える問題|正解|誤り|誤り|誤り|解説
   本文の中の [[語句]] は青シートで隠れる重要語句、[[表示=語句]] は表示を変えたいとき。 */
const fs=require("fs"),path=require("path");
const S=__dirname,OUT=path.join(S,".."),OLD=path.join(S,"../..");
const rd=f=>fs.readFileSync(path.join(S,f),"utf8");
const CAT={人:"人物",出:"出来事",語:"語句",制:"制度",著:"著作",場:"場所"};
const LESSON=["ch1_l1","ch1_l2","ch1_l3","ch2_l1","ch2_l2","ch2_l3",0,0,0,"ch3_l1","ch3_l2","ch3_l3","g4_l1","g4_l2","g4_l3","g5_l1","g5_l2","g5_l3","g5_l4","ch4_l1","g6_l1","g6_l2","g6_l3","g6_l4","g7_l1","g7_l2","g8_l1","g8_l2","g8_l3"];
const err=m=>{console.error("エラー: "+m);process.exitCode=1};

/* ---- 本文 ---- */
const UNITS=[],TERMS={};let u,c;
for(const line of fs.readdirSync(path.join(S,"units")).filter(f=>f!=="illust.txt").sort().map(f=>rd("units/"+f)).join("\n").split("\n")){
  if(!line.trim())continue;const k=line[0],b=line.slice(2),x=b.split("|");
  if(k==="#"){u={id:"u"+x[0],no:+x[0],title:x[1],short:x[2],field:x[3],catch:x[4],flowSteps:x[5].split(";"),timeline:[],flow:[],tables:[],maps:[],quiz:[],n:[]};UNITS.push(u)}
  else if(k==="Y")u.timeline.push({y:x[0],who:"",t:x[1]});
  else if(k==="="){c={h:"①②③④⑤"[u.flow.length]+" "+b,p:[]};u.flow.push(c)}
  else if(k==="p")c.p.push(b);
  else if(k==="f")(c.figs=c.figs||{})[c.p.length-1]=b;
  else if(k===">")c.point=b; else if(k==="!")c.exam=b;
  else if(k==="S")u.tables.push({title:"まとめ表："+x[0],head:x[1].split(";"),rows:x.slice(2).map(r=>r.split(";"))});
  else if(k==="G")u.maps.push({name:x[0],view:x[1].split(",").map(Number),note:x[2],pts:x.slice(3).map(p=>{const [n,t,lon,lat]=p.split(",");return{n,k:t,lon:+lon,lat:+lat}})});
  else if(k==="T"){if(TERMS[x[0]])err("語句が重複: "+x[0]);if(!CAT[x[2]])err("種類が不明: "+line);const t=TERMS[x[0]]={r:x[1],c:CAT[x[2]],d:x[4]};if(x[3])t.y=x[3];if(x[5])t.tip=x[5];if(x[6])t.rel=x[6].split(",");t.u=u.no}
  else if(k==="N"){if(x.length!==6)err("問題の形: "+line);u.n.push({t:"n",q:x[0],c:x.slice(1,5),e:x[5]})}
  else err("読めない行: "+line);
}
/* ---- 語句の点検 ---- */
const all=(function w(x){return typeof x==="string"?x+"\n":x&&typeof x==="object"?Object.values(x).map(w).join(""):""})(UNITS);
for(const m of all.matchAll(/\[\[(.+?)\]\]/g)){const p=m[1].split("="),k=p[1]||p[0];if(!TERMS[k])err("説明がない語句: "+k)}
for(const [k,t] of Object.entries(TERMS)){(t.rel||[]).forEach(r=>{if(!TERMS[r])err(k+" の関連語句がない: "+r)});if(!all.includes("[["+k+"]]")&&!all.includes("="+k+"]]"))err("本文に出てこない語句: "+k)}
UNITS.forEach(v=>v.maps.forEach(m=>m.pts.forEach(p=>{if(!TERMS[p.k])err("地図の語句: "+p.k)})));

/* ---- 旧サイトの問題を取りこむ ---- */
const FIX=[[/国民投票で有権者の過半数の賛成/g,"国民投票で有効投票の過半数の賛成"],[/2005年の会社法改正で/g,"2005年に成立した会社法により"],[/会社法改正により/g,"2005年に成立した会社法により"],
 [/法則を唱えた経済学者は誰か/g,"法則を何というか"],[/ペティ=クラークがこの法則を唱えました/g,"ペティとクラークの2人の名前にちなむ法則です"],[/^ペティ=クラーク$/,"ペティ・クラークの法則"],
 [/1990年、イラクのクウェート侵攻をきっかけに/g,"1990年のイラクのクウェート侵攻をきっかけに、1991年に"],
 [/②尖閣諸島問題は中国・台湾との問題です/g,"②尖閣諸島の領有権を主張しているのは中国などで、日本政府は領有権の問題は存在しないとしています"],[/尖閣諸島問題は日本と韓国の間の領土問題である/g,"尖閣諸島は、韓国が領有権を主張している島である"],
 [/ジョン=スチュアート=ミル/g,"ジョン＝スチュアート＝ミル"],[/アダム=スミス/g,"アダム＝スミス"]];
const fix=s=>FIX.reduce((a,[p,r])=>a.replace(p,r),s);
const tx=h=>h.replace(/<br\s*\/?>/g,"\n").replace(/<[^>]+>/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&amp;/g,"&").replace(/[ \t\r]*\n\s*/g,"\n").trim();
function oldQuiz(f){const h=fs.readFileSync(path.join(OLD,f),"utf8"),out=[];
  for(const b of h.split(/<div class="(?:minitest|q-card)">/).slice(1)){
    const q=b.match(/class="(?:q-stem|mt-stem)">([\s\S]*?)<\/div>/),e=b.match(/class="(?:q-exp|mt-exp)">([\s\S]*?)<\/div>/);if(!q||!e)continue;
    const cs=[...b.matchAll(/<button class="(?:q-c|mt-c)"([^>]*)>[\s\S]*?class="(?:choice-text|ct)">([\s\S]*?)<\/span><\/button>/g)].map(m=>({ok:/data-correct/.test(m[1]),t:fix(tx(m[2]))}));
    const a=cs.findIndex(x=>x.ok);if(a<0||cs.length!==4){err("問題を読めない "+f);continue}
    let ex=fix(tx(e[1])).replace(/^正解は[ア-エ]です。\s*/,"").replace(/^[ア-エ][：:]\s*/,"");
    if(ex==="")ex="正解は「"+cs[a].t+"」です。";
    const stem=fix(tx(q[1]).replace(/^問\s*\d+/,"").trim()).replace(/\s*(?=[①②③④])/g,"\n");
    const o={q:stem,c:[cs[a].t,...cs.filter((_,i)=>i!==a).map(x=>x.t)],e:ex};
    if(/^[①②③④]/.test(cs[a].t)||/①/.test(stem)){o.t="n";o.fixed=1;o.a=a;o.c=cs.map(x=>x.t)}
    out.push(o)}
  return out}
UNITS.forEach((v,i)=>{
  const l=LESSON[i],seen=new Set();
  if(l)for(const s of["_check","_practice",""])for(const q of oldQuiz(`c02_${l}${s}.html`)){const key=q.fixed?q.q:q.c[0];if(seen.has(key))continue;seen.add(key);v.quiz.push(q)}
  else{ /* 東洋の思想は、語句の説明から一問一答をつくる */
    const ks=Object.keys(TERMS).filter(k=>TERMS[k].u===v.no);
    ks.forEach((k,n)=>{const t=TERMS[k],same=ks.filter(x=>x!==k&&TERMS[x].c===t.c&&!x.includes(k)&&!k.includes(x)),o=(same.length>2?same:ks.filter(x=>x!==k&&!x.includes(k)&&!k.includes(x)));
      if(v.quiz.length>=16||(n%4===3&&ks.length>16))return;const at=(n*5)%o.length,c3=[0,1,2].map(j=>o[(at+j*2)%o.length]);if(new Set(c3).size<3)[0,1,2].forEach(j=>c3[j]=o[(at+j)%o.length]);
      v.quiz.push({q:`次の説明にあてはまる${t.c==="人物"?"人物はだれか":t.c==="著作"?"書物はどれか":"語句はどれか"}。\n「${t.d.split(k).join("〇〇")}」`,c:[k,...c3],e:`${k}（${t.r}）。${t.tip||""}`})})}
  v.quiz.push(...v.n);delete v.n;
});
/* ---- イラストのChatGPT指示書 ---- */
const doc=["# 「公共」イラスト ChatGPT指示書（全29単元）","","使い方：使いたい単元の「指示文」をまるごとコピーして、ChatGPTに貼りつけてください。できた画像をこのプロジェクトに送っていただければ、ページに組みこみます。","ファイル名は、単元の番号（例：`u01`）にしておくと、まちがいがありません。",""];
for(const line of rd("units/illust.txt").trim().split("\n")){const [n,theme,...sc]=line.split("|"),v=UNITS[n-1];
  const pr=`学校の教材に使う挿絵を1枚描いてください。\n\n【テーマ】${theme}\n【構図】横長（16:9）。左から右へ話が進む絵巻物風。${sc.length}つの場面を、ゆるやかな道でつなぐ。\n${sc.map((s,i)=>"①②③④⑤"[i]+" "+s+"。").join("\n")}\n\n【スタイル】やさしい水彩風。青を基調にした明るい色づかい。高校生が親しみやすい絵柄。\n【文字】絵の中に文字は入れない。\n【注意】実在の人物に似せすぎない。国旗や会社のマークは描かない。暴力的な表現はさける。`;
  v.illust={prompt:pr};const im=`img/u${String(n).padStart(2,"0")}.webp`;if(fs.existsSync(path.join(OUT,im)))v.illust.img=im;
  doc.push(`## 単元${n}　${v.title}`,"","```",pr,"```","")}
fs.writeFileSync(path.join(OUT,"イラスト_ChatGPT指示書.md"),doc.join("\n"));
/* ---- 音声 ---- */
let A={v:0,packs:{},terms:{}};if(fs.existsSync(path.join(S,"audio.json")))A=JSON.parse(rd("audio.json"));
for(const k in TERMS){delete TERMS[k].u;if(A.terms[k])TERMS[k].v=A.terms[k]}
const J=x=>JSON.stringify(x).replace(/<\//g,"<\\/");
const js=[`const AUDIO=${J(A.packs)}, AUDIO_V=${J(A.v)};`,
 `const TERMS={\n${Object.entries(TERMS).map(([k,t])=>J(k)+":"+J(t)).join(",\n")}\n};`,
 `let UNITS=[\n${UNITS.map(J).join(",\n")}\n];`,
 `/* 体験版では、旧サイトと同じく単元15までにする */\ntry{if(parseInt(localStorage.getItem("gamba_demo_start"),10))UNITS=UNITS.filter(u=>u.no<=15)}catch(e){}`,
 rd("land.js"),rd("sd.js"),rd("extra.js"),rd("app.js")].join("\n");
fs.writeFileSync(path.join(OUT,"index.html"),rd("index.template.html").replace("/*CSS*/",()=>rd("style.css")+rd("extra.css")).replace("/*JS*/",()=>js));
console.log("単元",UNITS.length,"語句",Object.keys(TERMS).length,"問題",UNITS.map(v=>v.quiz.length).join(","));
module.exports={UNITS,TERMS};
