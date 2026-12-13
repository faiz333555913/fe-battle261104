// v2.0.1:マイスキル(占い屋で決まる、キャラごとの個性のスキル)。仕様は game_spec.md の「マイスキル」の章。
//   占い屋の答え(5問)+キャラの入力(名前・性別・種族・漢字・色・生年月日)をシードにして、条件・効果・デメリットを重みつきで抽選する。
//   同じキャラ・同じ答えなら、必ず同じマイスキルになる。戦闘には battle.js のフック(window.__YS)で入る。
(function(){
"use strict";
const Rng=window.Rng,DB=window.GameDB;
const F={L:0.5,M:1,S:1.25,X:1.5};
// 条件: id, 説明, 重さ, 系統, 使える条件
const COND=[
 ['r12','1〜2ラウンド目','M','time'],['first','自分が先攻のラウンド','M','time'],['r3','3ラウンド目以降','M','time'],
 ['even','偶数ラウンド','M','num'],['odd','奇数ラウンド','M','num'],
 ['full','HPが満タンのとき','M','hp'],['half','HPが半分以下のとき','S','hp'],['hpless','HPが相手より少ないとき','M','hp'],
 ['fast','相手のほうが速さが高いとき','M','foe'],['big','相手のほうが体格が大きいとき','M','foe'],['tri','3すくみで不利なとき','S','foe'],
 ['opp','相手が異性のとき','M','people'],['same','相手が同性のとき','M','people'],['race','相手が違う種族のとき','S','people'],
 ['missed','自分の攻撃が外れたあと(次に当たるまで)','X','event'],['dodged','相手の攻撃をかわしたあと(次に受けるまで)','X','event'],
 ['trans','化身しているとき','M','laguz'],['human','化身する前','M','laguz'],
 ['wcat','相手の武器が〇〇のとき','S','foe'],['elem','相手の属性が〇〇のとき','S','foe'],
 ['wpin','相手が〇〇を装備しているとき','X','pin'],['skill','相手が〇〇を持っているとき','X','pin'],
 ['minus','補正がすべてマイナスのとき','S','hp'],
 ['always','いつも','L','always'],
];
const EFF=[
 ['atk','攻撃+',2,'atk'],['crit','必殺+',5,'atk'],['critdmg','必殺のときダメージ+',4,'atk'],
 ['dmgcut','受けるダメージ-',1,'def'],['avoid','回避+',6,'def'],['cav','必殺回避+',8,'def'],
 ['hit','命中+',8,'tec'],['as','攻速+',1,'tec'],['rate','自分のスキルの発動率+',5,'tec'],
 ['lck','幸運+',4,'luck'],['bio','バイオリズムが1段よくなる',null,'luck'],['elem','属性の相性が不利でも補正が消えない',null,'luck'],
 ['dhit','相手の命中-',8,'debuff'],['davoid','相手の回避-',8,'debuff'],['datk','相手の攻撃-',1,'debuff'],['dspd','相手の攻速-',1,'debuff'],['dgauge','攻撃が当たると、相手(ラグズ)の化身ゲージ-',2,'debuff'],
 ['gauge','ラウンドの終わりに化身ゲージ+',3,'laguz'],['keep','化身中、ラウンドの終わりの化身ゲージの減り-',2,'laguz'],['gain','化身ゲージが増えるとき、増える量+1',null,'laguz'],
 ['grow','の成長率+',10,'luck'],
 ['drain','攻撃が当たるとHP回復+',2,'tough'],['endheal','ラウンドの終わりにHP回復+',2,'tough'],['critcut','相手の必殺のダメージが2倍(3倍でなく)',null,'tough'],
];
// 上限(どの型・条件でもこれを超えない)
const CAP={dgauge:4,dhit:12,davoid:12,datk:2,dspd:3,gauge:5,keep:3,grow:10,atk:3,crit:10,critdmg:6,dmgcut:2,avoid:10,cav:12,hit:12,as:3,rate:8,lck:6,drain:6,endheal:6};
// デメリット(表裏型:条件が成り立っていないとき)
// デメリット 18種 [id, 説明, 数字, 系統]。数字は条件の重さで変えない
const DEM=[['hit','命中-',10,'数値'],['avoid','回避-',10,'数値'],['atk','攻撃-',2,'数値'],['def','受けるダメージ+',2,'数値'],['lck','幸運-',6,'数値'],['crit','必殺-',8,'数値'],['spd','攻速-',2,'数値'],
 ['fhit','相手の命中+',10,'相手が有利'],['fcrit','相手の必殺+',8,'相手が有利'],['fas','相手の攻速+',2,'相手が有利'],
 ['bleed','ラウンドの終わりにHP-',3,'HP'],['recoil','攻撃を外すとHP-',3,'HP'],
 ['slip','ポイズン・燃焼のダメージが2倍',null,'状態異常'],['healhalf','受ける回復が半分',null,'回復'],
 ['nodbl','自分は追撃できない',null,'追撃'],['srate','自分のスキルの発動率-',15,'スキル'],
 ['gslow','化身ゲージが増えるとき、増える量-1',null,'化身'],['gfast','化身中、ラウンドの終わりの化身ゲージの減り+',2,'化身']];
// 効果とぶつかる(打ち消し合う・意味がない)組み合わせは出さない
const CLASH={atk:['atk'],hit:['hit'],avoid:['avoid'],lck:['lck'],crit:['crit'],dmgcut:['def'],as:['spd','nodbl'],rate:['srate'],
 drain:['healhalf'],endheal:['healhalf'],critcut:['fcrit'],dhit:['fhit'],dspd:['fas'],gauge:['gslow','gfast'],keep:['gfast'],gain:['gslow']};
const WCAT=['剣','槍','斧','弓','軽器','魔法','化身'];
const COLOR={赤:'atk',橙:'atk',青:'def',銀:'def',白:'tec',黄:'tec',紫:'debuff',桃:'luck',緑:'tough',黒:'debuff'};
const SEASON=m=>[3,4,5].includes(m)?'春':[6,7,8].includes(m)?'夏':[9,10,11].includes(m)?'秋':'冬';
// 占い屋の質問(選択肢 → かたより)
const Q=[
 {q:'戦いでいちばん大事なものは?',a:{'力':{fam:'atk'},'守り':{fam:'def'},'技':{fam:'tec'},'運':{fam:'luck'},'根性':{fam:'tough'},'かけひき':{fam:'debuff'}}},
 {q:'あなたは朝型?夜型?',a:{'朝型':{grp:'time'},'昼型':{grp:'num'},'夜型':{grp:'hp'}}},
 {q:'気になるのはどれ?',a:{'相手の顔色':{grp:'foe'},'まわりの人':{grp:'people'},'自分の調子':{grp:'event'}}},
 {q:'危ない橋を渡る?',a:{'すぐ渡る':{risk:0.6},'様子を見る':{risk:0.3},'渡らない':{risk:0.1}}},
 {q:'好きな数字は?(1〜9)',a:null},
];
let decide=function(inputs,ans){
  const key=['ys1',inputs.name,inputs.gender,inputs.race,inputs.kanji,inputs.color,inputs.birthdate,...ans].join('|');
  const r=Rng.createSeededRng(key);
  const m=+inputs.birthdate.slice(4,6), season=SEASON(m);
  const fam=Q[0].a[ans[0]].fam, g1=Q[1].a[ans[1]].grp, g2=Q[2].a[ans[2]].grp, risk=Q[3].a[ans[3]].risk;
  const conds=COND.filter(c=>c[3]!=='laguz'||inputs.race==='ラグズ');
  // 条件の重み:基本1、答えの系統×3、季節で少し(春=time 夏=foe 秋=num 冬=hp)、ラグズは化身系×2
  const sw={春:'time',夏:'foe',秋:'num',冬:'hp'}[season];
  const c0=r.weightedPick(conds,x=>(x[3]==='always'?0.5:1)*(x[3]===g1||x[3]===g2?3:1)*(x[3]===sw?1.5:1)*(x[3]==='laguz'?2:1));
  const c=c0.slice(); let param=null;
  if(c[0]==='wcat'){param=r.pick(WCAT);c[1]=`相手の武器が${param}のとき`;}
  if(c[0]==='elem'){param=r.pick(Object.keys(DB.elementBonus));c[1]=`相手の属性が${param}のとき`;}
  if(c[0]==='wpin'){const ws=Object.values(DB.weapons).filter(w=>!w.exclusive&&!w.hidden&&!w.nameOnly&&!w.chikuwa&&w.category!=='laguz').sort((a,b)=>a.id<b.id?-1:1);const w=r.pick(ws);param=w.id;c[1]=`相手が${w.name}を装備しているとき`;}
  if(c[0]==='skill'){const ks=DB.skills.filter(k=>!k.classOnly&&!k.rare).map(k=>k.name);param=r.pick(ks);c[1]=`相手が『${param}』を持っているとき`;}
  // 効果の重み:答えの系統×3、好きな色の系統×2(男女で少し:男=atk/tough、女=tec/luck ×1.3)
  const gw=inputs.gender==='男'?['atk','tough']:['tec','luck'];
  const lag=inputs.race==='ラグズ';
  // 化身系はラグズだけ(2倍出やすい)。成長率はほかの1/2の出やすさ
  const effs=EFF.filter(x=>x[3]!=='laguz'||lag);
  const ew=x=>(x[3]===fam?3:1)*(x[3]===COLOR[inputs.color]?2:1)*(gw.includes(x[3])?1.3:1)*(x[3]==='laguz'?2:1)*(x[0]==='grow'?0.5:1);
  let e=r.weightedPick(effs,ew);
  // 意味のない組み合わせは引き直し(化身する前×化身中の効果、化身しているとき×増える量)
  let gx=0; while(((c[0]==='human'&&e[0]==='keep')||(c[0]==='trans'&&e[0]==='gain'))&&gx++<20) e=r.weightedPick(effs,ew);
  // 回復系×HP満タンは意味がないので引き直し
  let guard=0; while(c[0]==='full'&&e[3]==='tough'&&e[0]!=='critcut'&&guard++<20) e=r.weightedPick(effs,ew);
  const weak=['cav','critcut','critdmg','elem','rate','gain','grow'].includes(e[0]);
  // 戦う前に相手を見ればわかる条件は、表裏型にしない(その相手のときだけOFFにすればデメリットを避けられてしまうため)
  const STATIC=['wcat','elem','wpin','skill','race','opp','same','fast','big','tri'];
  const pin=STATIC.includes(c[0]);
  const two=r.next()<risk && c[0]!=='always' && !weak && !pin; // 表裏型(常時はトレードオフ型に)
  const trade=r.next()<risk && c[0]==='always' && !weak;
  const mul=(two||trade)?1.5:1;
  let val=e[2]==null?null:Math.min(CAP[e[0]],Math.max(1,Math.round(e[2]*F[c[2]]*mul)));
  // ピンポイント(特定の武器・スキル)と補正がすべてマイナスのときは、数字を上限にする
  if(val!=null&&['wpin','skill','minus'].includes(c[0]))val=CAP[e[0]];
  let dem=null;
  if(two||trade){const d=r.pick(DEM.filter(d=>!(CLASH[e[0]]||[]).includes(d[0])&&(d[3]!=='化身'||lag)));
    // 条件が成り立ちにくいほど、デメリットの時間が長いので数字を小さく
    dem={id:d[0],text:d[1]+(d[2]==null?'':d[2]),val:d[2],grp:d[3]};}
  let effText=e[1]+(val==null?'':val);
  if(e[0]==='grow'){val=10;effText='';}
  if(e[0]==='grow'){const st=r.pick(['hp','str','mag','skl','spd','lck','def','res']);const L={hp:'HP',str:'力',mag:'魔力',skl:'技',spd:'速さ',lck:'幸運',def:'守備',res:'魔防'};
    c[1]='アーケードでレベルが上がるとき';effText=L[st]+'の成長率+'+val+'%';param=st;}
  const type=two?'表裏':trade?'トレードオフ':'通常';
  return {cond:c[0],param,condText:c[1],scale:c[2],eff:e[0],effText,val,dem,type,lucky:+ans[4]};
};
const randomAnswers=rnd=>Q.map((q,i)=>q.a?Object.keys(q.a)[Math.floor(rnd()*Object.keys(q.a).length)]:String(1+Math.floor(rnd()*9)));
// ---- 戦闘への組み込み ----
const B=window.Battle;
const S={round:1,first:null,snap:false,rng:null};
const WG={sword:'剣',lance:'槍',axe:'斧',bow:'弓',knife:'軽器',flame:'魔法',thunder:'魔法',wind:'魔法',light:'魔法',laguz:'化身'};
const yOf=u=>u.ys&&!u.returnTo?u.ys:null;
function off(u,e){return u.paralysis||B.statsDuel(u,e)||B.hasSkill(e,u,'見切り');}
function active(u,e){
  const y=yOf(u); if(!y||!e||off(u,e))return null;
  const r=S.round; let ok=false;
  const snap=k=>S.snap&&u.ysSnap?u.ysSnap[k]:(k==='m'?u.ysMissed:u.ysDodged);
  switch(y.cond){
   case 'r12':ok=r<=2;break;case 'first':ok=S.first===u;break;case 'r3':ok=r>=3;break;
   case 'even':ok=r%2===0;break;case 'odd':ok=r%2===1;break;
   case 'full':ok=u.hp>=u.maxHp;break;case 'half':ok=u.hp*2<=u.maxHp;break;case 'hpless':ok=u.hp<e.hp;break;
   case 'fast':ok=e.stats.spd>u.stats.spd;break;case 'big':ok=e.stats.con>u.stats.con;break;
   case 'tri':ok=B.triangle(u.weapon,e.weapon)<0;break;
   case 'opp':ok=!!(u.char&&e.char&&u.char.gender!==e.char.gender);break;
   case 'same':ok=!!(u.char&&e.char&&u.char.gender===e.char.gender);break;
   case 'race':ok=!!(u.char&&e.char&&u.char.race!==e.char.race);break;
   case 'missed':ok=!!snap('m');break;case 'dodged':ok=!!snap('d');break;
   case 'trans':ok=!!(u.laguz&&u.laguz.transformed);break;case 'human':ok=!!(u.laguz&&!u.laguz.transformed);break;
   case 'wcat':ok=WG[e.weapon.category]===y.param;break;
   case 'elem':ok=!!(e.char&&B.elementsOf(e.char).includes(y.param));break;
   case 'wpin':ok=!!(e.weapon&&e.weapon.id===y.param);break;
   case 'skill':ok=e.skill===y.param||(e.extraSkills||[]).includes(y.param)||e.weapon.weaponSkill===y.param||(e.weapon.weaponSkills||[]).includes(y.param);break;
   case 'minus':if(S.inMinus){ok=false;break;}S.inMinus=true;try{const b=B.bonusSummary(u,e);const v=[b.attack,b.defense,b.hit,b.avoid,b.crit];ok=v.some(x=>x<0)&&!v.some(x=>x>0);}finally{S.inMinus=false;}break;
   case 'always':ok=true;break;
  }
  return ok?y:null;
}
function demOf(u,e){const y=yOf(u);if(!y||!y.dem||!e||off(u,e))return null;if(y.type==='トレードオフ')return y.dem;return active(u,e)?null:y.dem;}
function noteFor(u,e,out){
  const y=yOf(u);if(!y)return;
  const st=!e||off(u,e)?'off':active(u,e)?'on':'idle';
  if(st===u.ysState)return; u.ysState=st;
  if(st==='on')out.push({side:u.side,text:`${u.name}のマイスキル!(${y.condText}:${y.effText})`});
  if(st==='idle'&&y.dem)out.push({side:u.side,text:`${u.name}のマイスキルの裏目……(${y.dem.text})`});
  if(st==='off')out.push({side:u.side,text:`${u.name}のマイスキルは働かない(麻痺・見切りなど)`});
}
window.__YS={
  live:false, // 戦闘(simulate)の中か。外(戦闘予測)は1ラウンド目の始めとして計算する
  begin(rng){S.round=0;S.first=null;S.snap=false;S.rng=rng||null;this.live=true;},
  end(){this.live=false;S.round=1;S.first=null;S.snap=false;S.rng=null;},
  roundStart(r,f,sc){S.round=r;S.first=f;if(f&&sc){f.ysFoe=sc;sc.ysFoe=f;}},
  notes(att,def){const o=[];noteFor(att,def,o);noteFor(def,att,o);return o;},
  stats(u,e,s){const dm=demOf(u,e);if(dm){if(dm.id==='atk'){s.str-=dm.val;s.mag-=dm.val;}if(dm.id==='lck')s.lck=Math.max(0,s.lck-dm.val);if(dm.id==='spd')s.spd=Math.max(0,s.spd-dm.val);}
    const y=active(u,e);if(!y)return;
    if(y.eff==='atk'){s.str+=y.val;s.mag+=y.val;} if(y.eff==='lck')s.lck+=y.val; if(y.eff==='as')s.spd+=y.val;},
  foeStats(u,e,s){const dm=demOf(e,u);if(dm&&dm.id==='fas')s.spd+=dm.val;
    const y=active(e,u);if(!y||B.hasSkill(u,e,'安定'))return;
    if(y.eff==='datk'){s.str=Math.max(0,s.str-y.val);s.mag=Math.max(0,s.mag-y.val);}
    if(y.eff==='dspd')s.spd=Math.max(0,s.spd-y.val);},
  calc(att,def){const m={hit:0,avoid:0,crit:0};
    const a=active(att,def),d=active(def,att),da=demOf(att,def),dd=demOf(def,att);
    if(da){if(da.id==='hit')m.hit-=da.val;if(da.id==='crit')m.crit-=da.val;}
    if(dd&&dd.id==='avoid')m.avoid-=dd.val;
    if(dd&&dd.id==='fhit')m.hit+=dd.val;if(dd&&dd.id==='fcrit')m.crit+=dd.val;
    if(a){if(a.eff==='hit')m.hit+=a.val;if(a.eff==='crit')m.crit+=a.val;
      if(a.eff==='bio'&&att.bio&&att.bio.name!=='好調'){m.hit+=10;if(att.bio.name==='普通')m.crit+=5;}
      if(a.eff==='elem'&&B.elementWeak(att,def))m.hit+=att.elem.hit||0;}
    if(d&&d.eff==='dhit'&&!B.hasSkill(att,def,'安定'))m.hit-=d.val;
    if(a&&a.eff==='davoid'&&!B.hasSkill(def,att,'安定'))m.avoid-=a.val;
    if(d){if(d.eff==='avoid')m.avoid+=d.val;if(d.eff==='cav')m.crit-=d.val;
      if(d.eff==='bio'&&def.bio&&def.bio.name!=='好調')m.avoid+=10;
      if(d.eff==='elem'&&B.elementWeak(def,att))m.avoid+=def.elem.avoid||0;}
    return m;},
  rate(u,e){const y=active(u,e),dm=demOf(u,e);return (y&&y.eff==='rate'?y.val:0)-(dm&&dm.id==='srate'?dm.val:0);},
  rolled(att,def,ok){const o=[];const a=active(att,def);
    att.ysSnap={m:att.ysMissed,d:att.ysDodged};def.ysSnap={m:def.ysMissed,d:def.ysDodged};
    if(ok&&a&&a.eff==='drain'&&att.hp<att.maxHp){const h=Math.min(a.val,att.maxHp-att.hp);att.hp+=h;o.push({side:att.side,text:`${att.name}のマイスキル!HPを${h}回復`});}
    if(ok&&a&&a.eff==='dgauge'&&def.laguz&&!def.laguz.fixed&&!B.hasSkill(def,att,'安定')){const g0=def.laguz.gauge;def.laguz.gauge=Math.max(0,g0-a.val);if(g0>def.laguz.gauge)o.push({side:att.side,text:`${att.name}のマイスキル!${def.name}の化身ゲージ-${g0-def.laguz.gauge}`});if(def.laguz.transformed&&def.laguz.gauge===0){def.laguz.transformed=false;o.push({side:att.side,text:`${def.name}の化身が解けた!`});}}
    const da=demOf(att,def);if(!ok&&da&&da.id==='recoil'&&att.hp>1){const l=Math.min(da.val,att.hp-1);att.hp-=l;o.push({side:att.side,text:`${att.name}のマイスキルの裏目……外してHP-${l}`});}
    att.ysMissed=!ok;att.ysDodged=false;def.ysDodged=!ok;return o;},
  damage(att,def,dmg,crit){S.snap=true;const a=active(att,def),d=active(def,att),dd=demOf(def,att);S.snap=false;
    if(a&&a.eff==='elem'&&B.elementWeak(att,def))dmg+=att.elem.attack||0;
    if(d&&d.eff==='elem'&&B.elementWeak(def,att))dmg=Math.max(0,dmg-(def.elem.defense||0));
    if(crit&&a&&a.eff==='critdmg')dmg+=a.val;
    if(crit&&d&&d.eff==='critcut')dmg=Math.floor(dmg*2/3);
    if(d&&d.eff==='dmgcut'&&dmg>0)dmg=Math.max(1,dmg-d.val);
    if(dd&&dd.id==='def'&&dmg>0)dmg+=dd.val;
    return dmg;},
  take(u){const m=u.ysMsg||[];u.ysMsg=[];return m;},
  endHeal(u,e){const dm=demOf(u,e);if(dm&&dm.id==='bleed'&&u.hp>1){const l=Math.min(dm.val,u.hp-1);u.hp-=l;(u.ysMsg=u.ysMsg||[]).push(`${u.name}のマイスキルの裏目……HP-${l}`);}
    const y=active(u,e);if(!y)return 0;
    if(y.eff==='gauge'&&u.laguz&&!u.laguz.fixed)u.laguz.gauge=Math.min(window.Config.laguzGauge.max,u.laguz.gauge+y.val);
    return y.eff==='endheal'?y.val:0;},
  gaugeGain(u){const e=u.ysFoe;const y=e?active(u,e):null,dm=e?demOf(u,e):null;return (y&&y.eff==='gain'?1:0)-(dm&&dm.id==='gslow'?1:0);},
  healMod(u,amt){const e=u.ysFoe;const dm=e?demOf(u,e):null;return dm&&dm.id==='healhalf'?Math.floor(amt/2):amt;},
  slipMul(u){const e=u.ysFoe;const dm=e?demOf(u,e):null;return dm&&dm.id==='slip'?2:1;},
  noDouble(att,def){const dm=demOf(att,def);return !!(dm&&dm.id==='nodbl');},
  keep(u){const e=u.ysFoe;const y=e?active(u,e):null,dm=e?demOf(u,e):null;return (y&&y.eff==='keep'?y.val:0)-(dm&&dm.id==='gfast'?dm.val:0);},
};
// ---- 特殊(ピーキーな能力) ----
// マイスキル「特殊(ピーキーな能力)」9種。条件・効果・デメリットの代わりに、これ1つだけが付く
const SPECIAL=[
 ['hp1','HPが1のとき、HPと体格以外のすべての能力値+5','ガトー案'],
 ['drift','毎ラウンド、能力値の1つが+1、別の1つが-1(HP・体格以外。戦闘中ずっと残る)','ガトー案'],
 ['backwater','最大HPが半分になる。そのかわり力・魔力・速さ+4','追加案'],
 ['oneblow','自分は追撃できない。そのかわり攻撃+2・必殺+5','追加案'],
 ['gamble','ラウンドの始めに、半分の確率でHP・体格以外の能力値がすべて+3、半分の確率ですべて-3(そのラウンドだけ)','追加案'],
 ['glass','与えるダメージも、受けるダメージも1.5倍','追加案'],
 ['rock','回避が0になる。そのかわり受けるダメージ-4(最低1)','追加案'],
 ['swap','速さと守備の値を入れ替えて戦う','追加案'],
 ['opener','1ラウンド目は攻撃+8、2ラウンド目からは攻撃-2','追加案'],
];
// 出る割合:占いの「危ない橋」すぐ渡る 6%、様子を見る 3%、渡らない 1%
const SP_RATE={'すぐ渡る':0.06,'様子を見る':0.03,'渡らない':0.01};
function wrapDecide(decide,Rng){
  return function(inputs,ans){
    const base=decide(inputs,ans);
    const key=['ys1sp',inputs.name,inputs.gender,inputs.race,inputs.kanji,inputs.color,inputs.birthdate,...ans].join('|');
    const r=Rng.createSeededRng(key);
    if(r.next()>=(SP_RATE[ans[3]]||0.03))return base;
    const sp=r.pick(SPECIAL);
    return {cond:'special',param:null,condText:'特殊',scale:'-',eff:sp[0],effText:sp[1],val:null,dem:null,type:'特殊',lucky:base.lucky};
  };
}
const K6=['str','mag','skl','spd','lck','def','res'];
// 戦闘への組み込み:hooks(window.__YS / g.__YS)を包む。rnd は 0〜1 の乱数
function wrapHooks(Y,B,rnd,say){
  const sp=(u,e)=>u.ys&&u.ys.type==='特殊'&&!u.returnTo&&e&&!(u.paralysis||B.statsDuel(u,e)||B.hasSkill(e,u,'見切り'))?u.ys.eff:null;
  const st={round:0};
  const o={...Y};
  Y.roundStart=(r,f,sc)=>{o.roundStart(r,f,sc);st.round=r;
    for(const u of [f,sc]){if(!u||!u.ys||u.ys.type!=='特殊')continue;const e=u===f?sc:f;
      if(u.ys.eff==='backwater'&&!u.ysBW&&!u.returnTo&&sp(u,e)){u.ysBW=true;u.maxHp=Math.ceil(u.maxHp/2);u.hp=Math.min(u.hp,u.maxHp);say&&say(u,`${u.name}のマイスキル!最大HPが${u.maxHp}に`);}
      const s=sp(u,e);
      if(s==='drift'){const a=K6[Math.floor(rnd()*7)];let b=a;while(b===a)b=K6[Math.floor(rnd()*7)];u.ysDrift=u.ysDrift||{};u.ysDrift[a]=(u.ysDrift[a]||0)+1;u.ysDrift[b]=(u.ysDrift[b]||0)-1;
        say&&say(u,`${u.name}のマイスキル!${a}+1・${b}-1`.replace(/str|mag|skl|spd|lck|def|res/g,k=>({str:'力',mag:'魔力',skl:'技',spd:'速さ',lck:'幸運',def:'守備',res:'魔防'})[k]));}
      if(s==='gamble'){u.ysG=rnd()<0.5?3:-3;say&&say(u,`${u.name}のマイスキル!このラウンドは能力値${u.ysG>0?'+3':'-3'}`);}
    }};
  Y.stats=(u,e,s)=>{o.stats(u,e,s);const k=sp(u,e);if(!k)return;const R=st.round;
    if(k==='hp1'&&u.hp===1)for(const x of K6)s[x]+=5;
    if(k==='drift')for(const[x,v]of Object.entries(u.ysDrift||{}))s[x]=Math.max(0,s[x]+v);
    if(k==='backwater'){s.str+=4;s.mag+=4;s.spd+=4;}
    if(k==='oneblow'){s.str+=2;s.mag+=2;}
    if(k==='gamble'&&u.ysG)for(const x of K6)s[x]=Math.max(0,s[x]+u.ysG);
    if(k==='swap'){const t=s.spd;s.spd=s.def;s.def=t;}
    if(k==='opener'){const d=R<=1?8:-2;s.str=Math.max(0,s.str+d);s.mag=Math.max(0,s.mag+d);}
  };
  Y.calc=(att,def)=>{const m=o.calc(att,def);if(sp(att,def)==='oneblow')m.crit+=5;if(sp(def,att)==='rock')m.avoid-=999;return m;};
  Y.damage=(att,def,dmg,crit)=>{dmg=o.damage(att,def,dmg,crit);
    if(sp(att,def)==='glass')dmg=Math.floor(dmg*1.5);if(sp(def,att)==='glass')dmg=Math.floor(dmg*1.5);
    if(sp(def,att)==='rock'&&dmg>0)dmg=Math.max(1,dmg-4);return dmg;};
  Y.noDouble=(att,def)=>o.noDouble(att,def)||sp(att,def)==='oneblow';
  return Y;
}
const say=(u,t)=>{(u.ysMsg=u.ysMsg||[]).push(t);};
const rnd=()=>S.rng?S.rng.next():Math.random();
decide=wrapDecide(decide,Rng);
wrapHooks(window.__YS,B,rnd,say);
{const n0=window.__YS.notes;
window.__YS.notes=(att,def)=>{const o=n0(att,def);
  for(const u of [att,def]){if(u.ys&&u.ys.type==='特殊'&&!u.ysSpSaid&&!u.returnTo&&!u.paralysis){u.ysSpSaid=true;o.unshift({side:u.side,text:`${u.name}のマイスキル(特殊)!${u.ys.effText}`});}
    for(const t of window.__YS.take(u))o.push({side:u.side,text:t});}
  return o;};}

// ---- キャラ → マイスキル ----
const cache=new Map();
function inputsOf(c){const i=c.inputs||{};return {name:i.name||c.name,gender:i.gender||c.gender,race:c.race,kanji:i.kanji||'',color:i.color||'',birthdate:String(i.birthdate||'20000101')};}
const validAnswers=a=>Array.isArray(a)&&a.length===5&&Q.every((q,i)=>q.a?Object.prototype.hasOwnProperty.call(q.a,a[i]):/^[1-9]$/.test(String(a[i])));
function ofChar(c){
  if(!c||!c.yourSkill||!validAnswers(c.yourSkill.answers))return null;
  const inp=inputsOf(c),key=JSON.stringify([inp,c.yourSkill.answers]);
  if(!cache.has(key)){let y=null;try{y=decide(inp,c.yourSkill.answers.map(String));}catch(e){y=null;}cache.set(key,y);}
  return cache.get(key);
}
// 画面に出す文。[{label,text}]
function lines(y){
  if(!y)return [];
  if(y.type==='特殊')return [{label:'特殊',text:y.effText}];
  const out=[{label:y.type==='トレードオフ'?'いつも':'条件',text:y.cond==='always'?'いつも':y.condText},{label:'効果',text:y.effText}];
  if(y.dem)out.push({label:'デメリット',text:(y.type==='表裏'?'条件が成り立っていないとき、':'')+y.dem.text});
  return out;
}
const summary=y=>!y?'':y.type==='特殊'?`特殊:${y.effText}`:y.cond==='always'?(y.dem?`いつも:${y.effText}/${y.dem.text}`:`いつも:${y.effText}`):`${y.condText}:${y.effText}`+(y.dem?`(そうでないとき:${y.dem.text})`:'');
// 占い券(アーケードで★を取ると、★の数だけもらえる)
const TK='arenaBattle.fortuneTickets';
function tickets(){try{return Math.max(0,parseInt(window.localStorage.getItem(TK)||'0',10)||0);}catch(e){return 0;}}
function setTickets(n){try{window.localStorage.setItem(TK,String(Math.max(0,n|0)));}catch(e){}}
const addTickets=n=>{setTickets(tickets()+Math.max(0,n|0));return tickets();};
const useTicket=()=>{const t=tickets();if(t<1)return false;setTickets(t-1);return true;};
window.YourSkill={decide,randomAnswers,Q,COND,EFF,DEM,CAP,SPECIAL,ofChar,lines,summary,validAnswers,tickets,addTickets,useTicket,setTickets};
})();
