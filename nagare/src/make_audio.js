/* 四国めたんの音声をつくる。VOICEVOX エンジン（http://127.0.0.1:50021）を起動してから
     node nagare/src/make_audio.js  →  node nagare/src/build.js
   つくった音声は .audio-cache に文ごとに残るので、文章を直したときは変わった文だけ作り直す。 */
const fs=require("fs"),path=require("path"),cp=require("child_process"),crypto=require("crypto"),os=require("os");
const H=(process.env.VOICEVOX||"http://127.0.0.1:50021").split(","),SP=2;
const S=__dirname,OUT=path.join(S,"../audio"),C=path.join(S,".audio-cache");fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync(C,{recursive:true});
const {UNITS,TERMS}=require("./build.js");
const app=fs.readFileSync(path.join(S,"app.js"),"utf8"),sd=fs.readFileSync(path.join(S,"sd.js"),"utf8");
/* ページと同じ文の区切り方を使う */
const sentences=eval("("+app.slice(app.indexOf("function sentences(s)"),app.indexOf("function voOpen"))+")");
const {SDTOUR,SDCASE}=new Function(sd+";return{SDTOUR,SDCASE}")();
const post=async(h,u,b)=>{const r=await fetch(h+u,{method:"POST",headers:{"Content-Type":"application/json"},body:b});if(!r.ok)throw Error(u+" "+r.status+" "+await r.text());return r};
const kata=s=>s.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/う゛/g,"ヴ").replace(/ウ゛/g,"ヴ");
/* 長音・助詞などの表記のちがいをそろえて読みを比べる */
const V={ア:"アカサタナハマヤラワガザダバパャァヷ",イ:"イキシチニヒミリギジヂビピィ",ウ:"ウクスツヌフムユルグズヅブプュゥヴ",エ:"エケセテネヘメレゲゼデベペェ",オ:"オコソトノホモヨロヲゴゾドボポョォ"};
const vow=c=>Object.keys(V).find(v=>V[v].includes(c));
const norm=s=>{let o="";for(const c of kata(s).replace(/[^ァ-ヺー]/g,"").replace(/ヂ/g,"ジ").replace(/ヅ/g,"ズ").replace(/ヲ/g,"オ")){const p=vow(o.slice(-1));if(c==="ー"){o+=p||"";continue}if(c==="ウ"&&p==="オ"){o+="オ";continue}if(c==="イ"&&p==="エ"){o+="エ";continue}o+=c}return o};
const RD=[["墨子","ボクシ"],["孟子","モウシ"],["二元代表制","ニゲンダイヒョウセイ"],["日ソ共同宣言","ニッソキョウドウセンゲン"],["〜ならば、〜せよ","なになにならば、なになにせよ"],["〜なら〜せよ","なになにならば、なになにせよ"],["〜せよ","なになにせよ"],["いちばん上に","いちばんうえに"],["多すぎ","おおすぎ"],["仮言命法","カゲンメイホウ"],["＝ポ","、ポ"],["1人ひとり","ひとりひとり"],["1人","ひとり"],["2人","ふたり"],["〜","から"],["→","、"],["＋","と"],["人柄","ひとがら"],["行い","おこない"],["行う","おこなう"],["米ソ","べいソ"],["経済活動の","経済かつどうの"],["何度","なんど"],["明の時代","ミンの時代"],["明の王","ミンの王"],["主客未分","シュカクミブン"],["近江聖人","おうみせいじん"],["COP","コップ"],["188（いやや）","いちはちはち"]];
let READ={};
const text=t=>{let x=t.replace(/\[\[(.+?)\]\]/g,(m,a)=>{const [d,k]=a.split("=");return !k&&READ[d]?READ[d]:d});
  for(const k of Object.keys(READ).filter(k=>[...k].length>1).sort((a,b)=>b.length-a.length))x=x.split(k).join(READ[k]);
  for(const [a,b] of RD)x=x.split(a).join(b);
  return x.replace(/[「」『』]/g," ").replace(/[（(]/g,"、").replace(/[）)]/g,"、").replace(/(ジョン|スチュアート|アダム|フランクリン)＝/g,"$1 ").replace(/＝/g,"は、").replace(/、(?=[、。])/g,"").replace(/、+(は|が|を|に|の|で|と|も|や|から|です|といい|などが|などの)/g,"$1").replace(/\s+/g," ").trim()};
async function pool(items,f,n){let i=0;await Promise.all(Array.from({length:n},async(_, w)=>{while(i<items.length){const k=i++;await f(items[k],w)}}))}
(async()=>{
  const ks=Object.keys(TERMS);
  await pool(ks,async(k,w)=>{const q=await(await post(H[w%H.length],"/audio_query?speaker="+SP+"&text="+encodeURIComponent(k.replace(/＝/g," ")))).json();if(norm(q.kana)!==norm(TERMS[k].r))READ[k]=kata(TERMS[k].r)},8);
  console.log("読みを指定する語句",Object.keys(READ).length,Object.entries(READ).map(x=>x.join("→")).join(" ").slice(0,6000));
  const jobs=[];const add=(pack,id,t)=>jobs.push({pack,id,t});
  UNITS.forEach(u=>u.flow.forEach((s,si)=>sentences(s).forEach((x,i)=>add("c"+String(u.no).padStart(2,"0"),si+"_"+i,(x.label?x.label+"。":"")+text(x.t)))));
  SDTOUR.forEach((o,i)=>add("sd","t"+i,text(o.t)));SDCASE.forEach((o,i)=>add("sd","c"+i,text(o.t)));
  const src=fs.readFileSync(path.join(S,"units/a.txt"),"utf8")+"\n"+fs.readFileSync(path.join(S,"units/b.txt"),"utf8")+"\n"+fs.readFileSync(path.join(S,"units/c.txt"),"utf8");
  let no=0;for(const l of src.split("\n")){if(l[0]==="#")no=+l.slice(2).split("|")[0];if(l[0]==="T"){const k=l.slice(2).split("|")[0],t=TERMS[k];let d=t.d;ks.filter(x=>READ[x]&&x.length>1).sort((a,b)=>b.length-a.length).forEach(x=>{d=d.split(x).join("[["+x+"]]")});d=d.replace(/\[\[([^\]]*)\[\[(.*?)\]\](.*?)\]\]/g,"[[$1$2$3]]");add("t"+String(no).padStart(2,"0"),k,(READ[k]||k.replace(/＝/g," "))+"。"+text(d))}}
  for(const j of jobs)j.f=path.join(C,crypto.createHash("sha1").update(SP+"|v1|"+j.t).digest("hex")+".mp3");
  fs.writeFileSync(path.join(C,"text.json"),JSON.stringify(jobs.map(j=>[j.pack,j.id,j.t]),null,0));
  if(process.argv[2]==="--check"){const out=[];await pool(jobs,async(j,w)=>{const q=await(await post(H[w%H.length],"/audio_query?speaker="+SP+"&text="+encodeURIComponent(j.t))).json();j.kana=q.kana},8);fs.writeFileSync(path.join(C,"kana.txt"),jobs.map(j=>j.pack+" "+j.id+"\t"+j.t+"\t"+j.kana.replace(/['_]/g,"").replace(/\//g,"")).join("\n"));console.log("確認用",jobs.length);return}
  const todo=[...new Map(jobs.filter(j=>!fs.existsSync(j.f)).map(j=>[j.f,j])).values()];console.log("全",jobs.length,"作成",todo.length);let n=0;
  await pool(todo,async(j,w)=>{const h=H[w%H.length];const q=await(await post(h,"/audio_query?speaker="+SP+"&text="+encodeURIComponent(j.t))).json();q.prePhonemeLength=.08;q.postPhonemeLength=.12;
    const wav=Buffer.from(await(await post(h,"/synthesis?speaker="+SP,JSON.stringify(q))).arrayBuffer());
    await new Promise((ok,ng)=>{const p=cp.spawn("ffmpeg",["-v","error","-y","-i","pipe:0","-ac","1","-ar","24000","-b:a","32k","-write_xing","0","-id3v2_version","0","-f","mp3",j.f+".tmp"]);p.on("close",c=>c?ng(Error("ffmpeg")):ok());p.stdin.end(wav)});fs.renameSync(j.f+".tmp",j.f);if(++n%100===0)console.log(n)},H.length);
  const packs={},terms={},buf={};
  for(const j of jobs){const b=fs.readFileSync(j.f),p=buf[j.pack]=buf[j.pack]||{l:[],n:0};if(j.pack[0]==="t")terms[j.id]=[j.pack,p.n,b.length];else(packs[j.pack]=packs[j.pack]||{})[j.id]=[p.n,b.length];p.l.push(b);p.n+=b.length}
  for(const k in buf)fs.writeFileSync(path.join(OUT,k+".mp3"),Buffer.concat(buf[k].l));
  const v=crypto.createHash("sha1").update(JSON.stringify([packs,terms])).digest("hex").slice(0,8);
  fs.writeFileSync(path.join(S,"audio.json"),JSON.stringify({v,packs,terms}));console.log("できました",v)})();
