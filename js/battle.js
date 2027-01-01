// バトルの計算式と、自動戦闘の進行。式はすべてこのファイルにまとめてある(仕様書 4-2)。
(function (global) {
  "use strict";
  const C = global.Config;
  const DB = global.GameDB;
  // v2.0.1:マイスキル(js/yourskill.js)のフック。戦闘の外(バトル準備の戦闘予測など)は「1ラウンド目の始め」として計算する
  const YSH = () => global.__YS || null;

  // ---- 戦闘ユニットを作る ----
  // char: 保存されたキャラ / weaponId: その対戦で使う武器
  function makeUnit(char, weaponId, side) {
    // v1.4.3:印のついた武器は、印の分だけ武器の数値が変わる
    const weapon = DB.withMark(DB.weapons[weaponId], char.marks && char.marks[weaponId]);
    const withBonus = (base) => {
      const s = { ...base };
      for (const [k, v] of Object.entries(weapon.statBonus)) s[k] = (s[k] || 0) + v;
      return s;
    };
    const stats = withBonus(char.stats);
    // v1.8.6:兵種スキル『HP+5』(戦士・ウォーリア)。最大HP+5
    const csHp = (C.classSkillEffects[DB.classSkillOf(char.className, char) || ""] || {}).hp || 0;
    // v1.9.6:ウィングスピア。ペガサスナイト系が装備すると幸運+3(classStatBonus)
    const csb = weapon.classStatBonus;
    if (csb && csb.classes.includes(DB.baseClassName(char.className))) for (const [k, v] of Object.entries(csb.stats)) stats[k] = (stats[k] || 0) + v;
    if (csHp && char.race !== "ラグズ") stats.hp += csHp;
    const u = {
      side,
      char,
      name: char.name,
      className: char.className,
      weapon,
      stats,
      maxHp: stats.hp,
      hp: stats.hp,
      elem: DB.elementBonus[char.element] || { attack: 0, hit: 0, avoid: 0, defense: 0 },
      bio: C.biorhythm[1], // 普通
      skill: null,
      extraSkills: [],    // v1.6.0:2つ目以降のスキル(アーケードの追加スキル・イナの回復/祈り/地の祝福)
      status: null,       // { name, turns }
      sleep: null,        // v1.3.4 睡眠 { turns, round }
      debuff: {},         // v1.3.4 咆哮などで下がった能力値 { str: -3, ... }
      buff: {},           // v1.6.5 『盗む』のドーピングで上がった能力値 { str: 2, ... }(安定・地の祝福でも消えない)
      roarStacks: 0,
      rageOn: false,      // v1.3.4 怒り・勇将が発動中か
      broken: false,      // v1.3.4 武器破壊された
      equip: weapon,      // 元の武器(疾風の刃・武器破壊で weapon が入れ替わっても、名前の判定に使う)
      cancelNext: 0,
      laguz: null,
      holy: char.holyWater ? C.holyWater.amount : 0, // v2.0.0:聖水(魔防+7、ラウンドごとに-1)
      shackleMag: char.shackle ? C.shackle.amount : 0, // v2.0.7:魔力の枷(魔力+5。3ラウンド目から毎ラウンド-2)
      potion: char.fightPotion ? 1 : 0, // v2.0.8:闘志の薬 → v2.1.1:HPが半分以下になったとき、1度だけHP20回復・力+2(ガトー指示。1 = まだ使っていない)
      potionStr: 0,
    };
    // ラグズ(v1.3.0):最初は化身前。化身ゲージの初期値は幸運(上限20)
    if (char.race === "ラグズ" && char.statsHuman) {
      const human = withBonus(char.statsHuman);
      // 初期値 = 幸運 + 部族ボーナス(鳥翼族のみ+10)、上限20
      const cls = DB.classByName[char.className];
      const bonus = cls ? cls.gaugeBonus || 0 : 0;
      // v1.6.0:gaugeStart があればその値(アーケードのイナは0。幸運は使わない)
      const start = char.gaugeStart != null ? char.gaugeStart : human.lck + bonus;
      u.laguz = { gauge: Math.min(C.laguzGauge.max, start), transformed: false, humanStats: human };
      // v1.6.1:ずっと化身している(アーケードのなりそこないの赤竜)。ゲージは減らない
      if (char.alwaysTransformed) u.laguz.fixed = true;
    }
    // v1.9.0:3対3(勝ち抜き戦)で勝ち残ったキャラは、残りのHP・化身ゲージのまま次の相手と戦う
    if (char.koHp != null) u.hp = Math.max(1, Math.min(u.maxHp, char.koHp));
    if (char.koGauge && u.laguz) { u.laguz.gauge = Math.min(C.laguzGauge.max, char.koGauge.gauge); u.laguz.transformed = !!char.koGauge.transformed; }
    // v1.6.1:手加減(アイクモード11体目の漆黒の騎士)。2回攻撃しない・必殺が出ない
    if (char.holdBack) { u.holdBack = true; u.weapon = { ...u.weapon, noCrit: true }; u.equip = u.weapon; }
    // v1.6.2:倒されると、その場で別の姿になって戦いが続く(アイクモード21体目のアシュナード)
    if (char.phase2) u.phase2 = char.phase2;
    // v2.0.1:マイスキル(占い屋で決めたキャラだけ)。バトル準備で OFF にしたときは main.js が null にする
    u.ys = global.YourSkill ? global.YourSkill.ofChar(char) : null;
    return u;
  }

  function cloneUnit(u) {
    const c = makeUnit(u.char, u.weapon.id, u.side);
    c.bio = u.bio;
    c.skill = u.skill;
    c.extraSkills = (u.extraSkills || []).slice();
    if (u.mercyDisabled) c.mercyDisabled = true; // v1.9.6:バトル準備で手加減を OFF にした
    if (u.oneShotDisabled) c.oneShotDisabled = true; // v2.1.1:バトル準備で一発屋を OFF にした
    c.ys = u.ys; // v2.0.1:マイスキル(OFF なら null のまま)
    if (u.transferFrom) c.transferFrom = u.transferFrom; // v2.0.7:転写する武器
    return c;
  }

  // 化身ゲージを増やす(上限20)。化身中は増えない
  // v2.0.6:『野生の血』(アーケードのラグズの道具)。化身ゲージがたまる速さ・化身が解ける速さが2倍
  const wildMul = (u) => (u && u.char && u.char.wildBlood ? C.laguzItems.wildBlood.rate : 1);
  const gaugeDecay = (u) => C.laguzGauge.decay * wildMul(u);
  function gainGauge(u, amount) {
    if (!u.laguz || u.laguz.transformed) return false;
    u.laguz.gauge = Math.min(C.laguzGauge.max, u.laguz.gauge + (amount + (YSH() ? YSH().gaugeGain(u) : 0)) * wildMul(u));
    return true;
  }
  function transformIfFull(u) {
    if (!u.laguz || u.laguz.transformed || u.laguz.gauge < C.laguzGauge.max) return false;
    u.laguz.transformed = true;
    return true;
  }
  // ラウンド1開始時:化身前なら+4し、20になれば即化身
  function roundOneStart(u) {
    gainGauge(u, C.laguzGauge.roundGain);
    return transformIfFull(u);
  }
  // バトル準備の予測用:ラウンド1開始時点の状態にしたコピー
  function previewRoundOne(u) {
    const c = cloneUnit(u);
    roundOneStart(c);
    return c;
  }

  const ROAR_STONE_ON_TRANSFORM = false; // v2.0.6 の王者の咆哮石(化身した瞬間に麻痺)。v2.0.9 で咆哮に変えたので使わない
  function isSkillOwner(u, name) {
    // v1.8.6:武器スキルが2つの武器(暗殺者のダガー)も見る
    // v2.0.7:アーケードの装備品(神官の指輪・魔道士の指輪)で付いたスキル(char.accSkills)
    return u.skill === name || u.weapon.weaponSkill === name || DB.weaponSkillsOf(u.weapon).includes(name) || !!(u.extraSkills && u.extraSkills.includes(name))
      || !!(u.char && u.char.accSkills && u.char.accSkills.includes(name))
      || (name === "咆哮" && !!(u.char && u.char.roarStone)); // v2.0.9:王者の咆哮石を使った試合は、開幕スキル『咆哮』が働く(ガトー指示)
  }

  // v1.6.4:『衝撃』の麻痺。麻痺している間は、スキル(武器スキルも)が働かない
  // v2.0.0(ガトー指示):麻痺はそのラウンドの終わりまで、兵種スキルも含めてすべてのスキルを無効にする
  // v1.9.6:バトル準備で『手加減』のスイッチを OFF にすると、その戦いでは手加減が働かない(mercyDisabled)
  // v2.1.1:『一発屋』もバトル準備のスイッチで OFF にできる(oneShotDisabled。ガトー指示)
  const owns = (u, name) => !u.paralysis && !(name === "手加減" && u.mercyDisabled) && !(name === "一発屋" && u.oneShotDisabled) && isSkillOwner(u, name);

  // 『能力勝負』が効いているか(v1.3.4)。どちらかが持っていて、相手に『見切り』で消されていなければ有効
  // v1.6.4:『能力勝負』と相手の『見切り』は相殺(どちらも働かない。ほかのスキルはお互いに働く)
  function statsDuel(a, b) {
    if (!a || !b) return false;
    const on = (x, y) => owns(x, "能力勝負") && !owns(y, "見切り");
    return on(a, b) || on(b, a);
  }
  // v1.6.4:x の『能力勝負』と y の『見切り』が相殺しあっているか
  const cancelOut = (x, y) => !!x && !!y && owns(x, "能力勝負") && owns(y, "見切り");

  // スキルが有効か(武器スキルも含む。相手の『見切り』、どちらかの『能力勝負』で無効になる)
  function hasSkill(u, enemy, name) {
    if (!owns(u, name)) return false;
    if (enemy && name === "見切り" && cancelOut(enemy, u)) return false; // v1.6.4:相殺
    // v2.0.7:『慧眼』相手の見切りの影響を受けない
    // v2.0.9:『女神の加護』は見切りで消えない(ガトー指示。説明文には書かない)
    // v2.1.1:『女神の加護』を持っていれば、相手の見切りの影響を受けない(慧眼と同じ。ガトー指示。説明文には書かない)
    if (enemy && name !== "見切り" && name !== "女神の加護" && owns(enemy, "見切り") && !cancelOut(u, enemy) && !owns(u, "慧眼") && !owns(u, "女神の加護")) return false;
    if (enemy && name === "能力勝負" && cancelOut(u, enemy)) return false;
    if (name !== "能力勝負" && statsDuel(u, enemy)) return false;
    return true;
  }

  // 『女神の加護』が効いているか(v1.3.4)。def が持っていて、att が対象外(エタルド・ラグネル・王族のラグズ・赤竜)でないとき
  function goddessExempt(att) {
    const ex = C.goddessExempt;
    // v2.1.7:アシュナード戦の援軍(ティバーン・ネサラ・ジフカ)は、アシュナードにダメージを与えられる(ガトー指示)
    if (att.char && att.char.ashAlly) return true;
    return ex.weapons.includes((att.equip || att.weapon).name) || ex.classes.includes(att.className);
  }
  // v1.6.1:『エンブラの加護』(漆黒の騎士)は女神の加護と同じ効果 → v1.9.3:エンブラの加護は廃止(漆黒の騎士は女神の加護)
  const goddessName = (u, enemy) => (hasSkill(u, enemy, "女神の加護") ? "女神の加護" : null);
  function goddessGuards(def, att) {
    return !!goddessName(def, att) && !goddessExempt(att);
  }
  // v1.9.3:特効を受けない(『女神の加護』・『護り手』)。女神の加護は対象外の相手(ラグネルなど)にも、これは効く
  const effGuard = (def, att) => !!goddessName(def, att) || hasSkill(def, att, "護り手");

  // 怒り・勇将の発動中か(HPが半分以下)。発動しているスキル名 or null
  function rageSkill(u, enemy) {
    return rageSkills(u, enemy)[0] || null;
  }
  // v1.6.4:発動している怒り・勇将のすべて(両方持っていれば両方)
  function rageSkills(u, enemy) {
    if (u.hp <= 0 || u.hp * 2 > u.maxHp) return [];
    return C.rageSkills.filter((n) => hasSkill(u, enemy, n));
  }

  // スキルの抽選(v1.3.4):陽光は魔法系の武器を使うときだけ。女神の加護は v1.7.1 から出ない(Config.noRouletteSkills)
  // v1.4.5:兵種スキル(俊足)は抽選に出ない。エリートはベオク(上級職があるとき)だけ
  // v1.5.0:武器スキルと同じスキルは抽選に出ない(かぶらないように)
  // v1.6.3:使える・使えないの判定は DB.skillFits にまとめた(翼の守護はタカ・カラスだけ、v1.8.5:大盾はベオクだけ)
  function skillPool(u) {
    const ws = u && u.weapon ? DB.weaponSkillsOf(u.weapon) : [];
    const who = u ? { race: u.laguz || (u.char && u.char.race === "ラグズ") ? "ラグズ" : "ベオク", className: u.className, magic: !!u.weapon.isMagic, arcEnemy: !!u.arcEnemy } : { race: "ベオク", className: "", magic: false };
    return DB.skills.filter((s) => !ws.includes(s.name) && DB.skillFits(s, who));
  }
  // v1.6.5:exclude に入っているスキルは出さない(アイクモードの敵)
  // v1.7.1:女神の加護はスキルルーレット(抽選)に出ない(ガトー指示。Config.noRouletteSkills)
  function drawSkill(u, rng, exclude) {
    const no = C.noRouletteSkills || [];
    const pool = skillPool(u).filter((s) => !(exclude && exclude.includes(s.name)) && !no.includes(s.name));
    const total = pool.reduce((a, s) => a + (s.weight ?? 1), 0);
    let r = rng.next() * total;
    for (const s of pool) { r -= s.weight ?? 1; if (r < 0) return s.name; }
    return pool[pool.length - 1].name;
  }

  const isHuman = (u) => !!(u.laguz && !u.laguz.transformed);

  // v1.4.5:兵種スキルの効果(俊足:回避+20・速さ+3)。見切りでは消えない(v2.0.0:麻痺の間は消える)
  function classEffect(u) {
    if (u.paralysis) return {}; // v2.0.0:麻痺の間は兵種スキルも働かない
    const name = DB.classSkillOf(u.className, u); // v1.9.6:炎特化の魔道士はクラスチェンジしても俊足。アイクモード1・2体目のバンデットはなし
    return (name && C.classSkillEffects && C.classSkillEffects[name]) || {};
  }

  // v2.0.7:兵種スキル『聖職者』(クレリック・神官)。安定のマイナスの補正を受けない効果・杖(+20%)・幸運の確率で追撃を受けない
  const clericOn = (u) => !!u && !u.paralysis && DB.classSkillOf(u.className, u) === "聖職者";
  const hasStaff = (u) => { const cs = DB.classSkillOf(u.className, u); return cs === "杖" || cs === "聖職者"; };
  // 『安定』のマイナスの補正を受けない効果(安定・聖職者)。追撃を受けない効果は安定だけ
  const stableOn = (u, enemy) => hasSkill(u, enemy, "安定") || clericOn(u);
  // v1.8.6:兵種スキル『スキル+10』(ソルジャー・ハルバーディア)。自分のスキルの発動率に足す
  // v1.9.6:裂空雷(武器の skillRate)も足す
  const skillRateBonus = (u) => (classEffect(u).skillRate || 0) + ((u.weapon && u.weapon.skillRate) || 0);
  // v1.8.6:『恐怖』が効いているか(def が持っていて att にかける。3on3のチームの恐怖も)
  function fearOn(def, att) {
    // v2.0.2:チームの恐怖を持っているのが戦っている本人だけで、本人が麻痺しているときは働かない(teamFearSelf は teambattle.js)
    if (def.teamFear && def.teamFearSelf && def.paralysis) return false;
    return hasSkill(def, att, "恐怖") || (!!def.teamFear && !owns(att, "見切り") && !statsDuel(def, att));
  }

  // v1.9.6:『勇将』の倍率は1.3倍(アイクモードは原作と同じ1.5倍。アイクモードのアイク・敵は char.ike / char.ikeMode)
  const braveRate = (u) => (u.char && (u.char.ike || u.char.ikeMode) ? C.brave.ikeRate : C.brave.rate);
  // 化身前後の能力値(勇将・咆哮などは含まない)。v1.4.5:兵種スキルの速さ+3 はここに含める
  function formStats(u) {
    const s = { ...(u.laguz && !u.laguz.transformed ? u.laguz.humanStats : u.stats) };
    const ce = classEffect(u);
    if (ce.spd) s.spd += ce.spd;
    if (ce.skl) s.skl += ce.skl; // v2.1.8:兵種スキル『スキル+10』の技+3(ガトー指示)
    return s;
  }
  // v2.1.8:『元素奥義』自分と相手が持っている属性(重ならない)の効果が、持ち主に働く(ガトー指示)
  function elemArts(u, enemy) {
    if (!u || !hasSkill(u, enemy, "元素奥義")) return [];
    const out = [];
    for (const x of [...elementsOf(u.char), ...(enemy ? elementsOf(enemy.char) : [])]) if (!out.includes(x)) out.push(x);
    return out;
  }
  const elemArt = (u, enemy, el) => elemArts(u, enemy).includes(el);
  // 化身・『勇将』・下がった能力(咆哮)込みの、今の能力値
  function curStats(u, enemy) {
    const s = formStats(u);
    // v1.4.5:大器晩成(4ラウンド目から体格以外+3。HPは発動したときに最大HPと今のHPに足す)
    if (u.lateBloom && hasSkill(u, enemy, "大器晩成")) {
      for (const k of DB.STAT_KEYS) if (k !== "hp") s[k] += C.lateBloomer.amount;
    }
    // v1.6.3:『手加減』。v1.6.4:技・速さ+5(HPも+5。戦いの始めに最大HPと今のHPに足す)。ほかの能力値は上がらない
    // v1.9.4:mercyOff = バトル準備で「手加減後」のスイッチが OFF(戦闘予測も、上がる前の能力値で出す)
    if (hasSkill(u, enemy, "手加減") && !u.mercyOff) {
      for (const k of C.mercy.stats) if (k !== "hp") s[k] += C.mercy.amount;
    }
    // v2.1.6:braveView = バトル準備で「勇将後」のスイッチを ON にした戦闘予測(戦闘そのものでは付かない)
    if (hasSkill(u, enemy, "勇将") && (u.hp * 2 <= u.maxHp || u.braveView)) {
      const m = braveRate(u);
      for (const k of ["str", "skl", "spd"]) s[k] = Math.floor(s[k] * m);
    }
    // v2.0.3:『死線』HP1で耐えたあと、力・速さ+5、守備・魔防-5(戦闘の終わりまで)
    if (u.deathLine && hasSkill(u, enemy, "死線")) {
      for (const [k, v] of Object.entries(C.deathLine.stats)) s[k] = Math.max(0, s[k] + v);
    }
    if (YSH()) { YSH().stats(u, enemy, s); if (enemy) YSH().foeStats(u, enemy, s); }
    if (u.holy > 0) s.res += u.holy; // v2.0.0:聖水(アイテムなので麻痺でも消えない)
    // v1.6.5:『盗む』で盗んだドーピングアイテム(戦闘中ずっと)
    for (const [k, v] of Object.entries(u.buff || {})) s[k] = (s[k] || 0) + v;
    // v2.0.7:アーケードの道具・装備品(魔力の枷/剛魔の腕輪:力を魔力に足す/猛牙の首飾り:化身中 力+2・速さ+1)
    if (u.shackleMag) s.mag = Math.max(0, s.mag + u.shackleMag);
    if (u.potionStr) s.str += u.potionStr; // v2.1.1:闘志の薬の力+2(アイテムなので麻痺でも消えない)
    if (u.char && u.char.fang && u.laguz && u.laguz.transformed) { s.str += 2; s.spd += 1; }
    if (!stableOn(u, enemy)) { // v1.4.3:安定は下がった能力を受けない(v2.0.7:聖職者も)
      for (const [k, v] of Object.entries(u.debuff || {})) s[k] = Math.max(0, s[k] + v);
    }
    if (u.char && u.char.gouma) s.mag += s.str; // v2.0.7:剛魔の腕輪(力の数値を魔力に足す)
    // v2.1.8:『元素奥義』水。守備・魔防は、どちらも高いほうの数値
    if (elemArt(u, enemy, "水")) { const m = Math.max(s.def, s.res); s.def = m; s.res = m; }
    return s;
  }

  // バイオリズムの補正 { hit, avoid, crit }
  // 安定:不調を普通にする / 気分屋:補正を倍にする(必殺も)
  function biorhythmMod(u, enemy) {
    if (statsDuel(u, enemy)) return { hit: 0, avoid: 0, crit: 0 }; // 能力勝負:バイオリズムなし
    let b = u.bio;
    // v2.1.8:『絶好調』バイオリズムはいつも好調、さらに命中・回避・必殺+5(ガトー指示)
    const good = hasSkill(u, enemy, "絶好調");
    if (good) b = C.biorhythm.find((x) => x.name === "好調");
    if (b.name === "不調" && stableOn(u, enemy)) b = C.biorhythm.find((x) => x.name === "普通"); // v2.0.7:聖職者も
    const m = hasSkill(u, enemy, "気分屋") ? 2 : 1;
    const g = good ? C.goodForm : { hit: 0, avoid: 0, crit: 0 };
    return { hit: b.hit * m + g.hit, avoid: b.avoid * m + g.avoid, crit: b.crit * m + g.crit };
  }

  // 『護り手』『安定』(v1.4.3):相手のスキル・武器の効果で能力などが下がらない
  // v1.9.3:護り手の「能力が下がらない」は廃止(ガトー指示)。安定だけ
  function resistsDown(u, enemy) {
    return stableOn(u, enemy); // v2.0.7:聖職者も
  }

  // v1.5.0:属性の不利(炎<水<雷<風<炎、光⇔闇。天・地はなし)。不利な側は属性の補正が無効
  // v1.7.2:3on3で属性を受け継ぐと、属性を2つ持つ(char.element2)。属性ごとに不利を見て、効く分だけ足す
  // v1.7.4:同じ属性を受け継いだときは、2つとも数える(補正が重なる)
  // v1.7.5:受け継いだ属性は element2・element3(4on4は element4)まで
  const elementsOf = (char) => (char ? [char.element, char.element2, char.element3, char.element4].filter(Boolean) : []);
  const weakOne = (element, enemy) => elementsOf(enemy.char).some((x) => (C.elementWeakTo[element] || []).includes(x));
  function elementWeak(u, enemy) {
    if (!u || !enemy || !u.char || !enemy.char) return false;
    const mine = elementsOf(u.char);
    return mine.length > 0 && mine.every((x) => weakOne(x, enemy));
  }
  const NO_ELEM = { attack: 0, hit: 0, avoid: 0, defense: 0 };
  const ELEM_KEYS = ["attack", "hit", "avoid", "defense"];

  // 属性の補正(v1.4.3:『気分屋』でバイオリズムが好調なら倍)
  // v1.9.4:オリジナルスキル『属性吸収』。開幕に発動し、相手の属性の補正を無効にして、その属性と補正を自分が得る
  //   (属性の相性で無効になっていても吸収する)。お互いが持っているときは相殺(どちらも働かない)
  const absorbOn = (u, enemy) => !!u && !!enemy && hasSkill(u, enemy, "属性吸収") && !hasSkill(enemy, u, "属性吸収") && elementsOf(enemy.char).length > 0;
  // 相手に属性を吸収されている(自分の属性の補正が無効)
  // v2.1.1:お互いが持っているときは、お互いの本来の属性の補正だけが無効(吸収はしない。ガトー指示。前は相殺でどちらも働かなかった)
  const absorbBoth = (u, enemy) => !!u && !!enemy && hasSkill(u, enemy, "属性吸収") && hasSkill(enemy, u, "属性吸収");
  const elementDrained = (u, enemy) => absorbOn(enemy, u) || absorbBoth(u, enemy);
  function elemOf(u, enemy) {
    if (statsDuel(u, enemy)) return NO_ELEM; // v1.6.4:『能力勝負』はお互いの属性も無効
    if (elementDrained(u, enemy)) return NO_ELEM; // v1.9.4:属性吸収
    const own = ownElem(u, enemy);
    if (!absorbOn(u, enemy)) return own;
    // 吸収した属性の補正(相性は見ない)を足す。気分屋の倍は own と同じく掛ける
    const m = hasSkill(u, enemy, "気分屋") && u.bio && u.bio.name === "好調" ? 2 : 1;
    const e = { ...own };
    for (const x of elementsOf(enemy.char)) {
      const b = DB.elementBonus[x] || NO_ELEM;
      for (const k of ELEM_KEYS) e[k] += (b[k] || 0) * m;
    }
    return e;
  }
  function ownElem(u, enemy) {
    if (elementWeak(u, enemy)) return NO_ELEM;
    let e = u.elem;
    // v1.7.2:属性が2つのときは、不利でないほうの属性の補正を足す
    if (u.char && u.char.element2 && enemy && enemy.char) {
      e = { ...NO_ELEM };
      for (const x of elementsOf(u.char)) {
        if (weakOne(x, enemy)) continue;
        const b = DB.elementBonus[x] || NO_ELEM;
        for (const k of ELEM_KEYS) e[k] += b[k] || 0;
      }
    }
    if (!(hasSkill(u, enemy, "気分屋") && u.bio && u.bio.name === "好調")) return e;
    return { attack: e.attack * 2, hit: e.hit * 2, avoid: e.avoid * 2, defense: e.defense * 2 };
  }

  // 3すくみの、実際に効く値(v1.4.3:『安定』は不利の-1を受けない)
  function triangleFor(u, enemy) {
    const t = triangle(u.weapon, enemy.weapon);
    return t < 0 && stableOn(u, enemy) ? 0 : t; // v2.0.7:聖職者も
  }

  // 3すくみ:+1 有利 / -1 不利 / 0 なし
  function triangle(attWeapon, defWeapon) {
    if (C.triangleAdvantage[attWeapon.category] === defWeapon.category) return 1;
    if (C.triangleAdvantage[defWeapon.category] === attWeapon.category) return -1;
    return 0;
  }

  // 攻速 = 速さ − 武器の重さが「持つ力」を超えた分。
  // v1.3.4:魔導書(炎・雷・風・光)は、力ではなく速さで持つ(力の低い魔道士・クレリックが重い魔導書を持ちづらくならないように)
  function attackSpeed(u, enemy) {
    const s = curStats(u, enemy);
    const carry = C.magicCategories.includes(u.weapon.category) ? s.spd : s.str;
    // v1.4.4:手斧・手槍系の「相手の攻速-2」は廃止(ダメージを与えると相手の速さ-1 に変更。strike で処理)
    // v1.8.4:『挑発』相手(挑発された側)の攻速-3(命中-10と同じく、護り手・安定には効かない)
    const taunted = enemy && hasSkill(enemy, u, "挑発") && !resistsDown(u, enemy) ? C.taunt.as : 0;
    const wind = elemArt(u, enemy, "風") ? C.elemArt.windAs : 0; // v2.1.8:『元素奥義』風の攻速+2
    return Math.max(0, s.spd - Math.max(0, u.weapon.weight - carry) - taunted + wind);
  }
  // v1.9.6:兵種スキルの必殺+5・+10 は classSkillEffects から(アイクモード1・2体目のバンデットは兵種スキルなし)
  const classCrit = (u) => classEffect(u).crit || 0;

  // ダメージ(v1.3.4・ガトー指定):
  // (攻撃力 − 防御力)× 特効なら2倍 + 属性の攻撃補正 − 属性の防御補正、必殺ならその3倍
  // 攻撃力 = 力(魔法は魔力)+ 武器の威力 + 3すくみ(有利+1・不利-1)、防御力 = 守備(魔法は魔防)
  function finalDamage(atk, defense, c, crit) {
    if (c.goddess) return 0;
    // v1.9.5:最低基礎保証ダメージ(c.minDamage。〇〇に特効の物理武器は3、特効なら2倍の6)。ガトー指示で特効のときだけ
    const core = c.effective ? Math.max(c.minDamage || 0, atk - defense) * (c.effMul || 2) : atk - defense; // v2.1.8:元素奥義の闇は3倍
    return Math.max(effFloor(c), Math.max(0, core + c.elemAtk - c.elemDef) * (crit ? 3 : 1));
  }
  // v2.1.2:特効の最低ダメージ(6)は、属性の補正などすべての計算をしたあとにも保証する(ガトー指示。属性の防御補正で4になることがあった)
  const effFloor = (c) => (c && c.effective && !c.goddess && c.minDamage ? c.minDamage * 2 : 0);

  const clamp = (v) => Math.max(0, Math.min(100, v));
  // v2.1.8:『千里眼』『順風耳』はラグズ専用(ベオクが持っていても働かない。ガトー指示)
  const isLaguzUnit = (u) => !!(u && (u.laguz || (u.char && u.char.race === "ラグズ")));
  const farSight = (u, enemy) => isLaguzUnit(u) && hasSkill(u, enemy, "千里眼");
  const keenEar = (u, enemy) => isLaguzUnit(u) && hasSkill(u, enemy, "順風耳");

  // v1.9.4:オリジナルスキル『守護方陣』。開幕に発動し、味方に地形効果(防御+1・回避+10・ラウンドの終わりにHP10%回復)。
  //   全ての勝敗が付くまで残る(guardField)。発動前の戦闘予測にも入れる。『能力勝負』は地形効果も無効
  const NO_FIELD = { defense: 0, avoid: 0 };
  // v2.0.7:『落石』の地形効果(rockField。守護方陣と同じ数値で重ならない・回復はなし)
  function fieldOf(u, enemy) {
    if (u && !(u.guardField || hasSkill(u, enemy, "守護方陣")) && u.rockField && !u.paralysis && !statsDuel(u, enemy)) return { defense: C.rockfall.defense, avoid: C.rockfall.avoid, rock: true };
    if (!u || !(u.guardField || hasSkill(u, enemy, "守護方陣"))) return NO_FIELD;
    if (u.paralysis) return NO_FIELD; // v2.0.2:麻痺の間は地形効果(防御+1・回避+10・回復)もなし(前は回復だけ止めていた)
    if (statsDuel(u, enemy)) return NO_FIELD;
    return { defense: C.guardField.defense, avoid: C.guardField.avoid };
  }

  // ---- 1回の攻撃の数値(戦闘予測にも使う) ----
  function calc(att, def) {
    const a = curStats(att, def);
    const d = curStats(def, att);
    const w = att.weapon;
    const tri = triangle(w, def.weapon);
    const triEff = triangleFor(att, def); // 実際に効く3すくみ(安定は不利を受けない)
    // v1.9.0:アーケードのアイテム『ベオクガード』を持つラグズは、ベオクの特効を受けない
    // v1.9.3:『女神の加護』『護り手』を持つ相手には特効が効かない
    // v2.0.7:アーケードの装備品『フルガード』を持つと、特効を受けない
    const effective = DB.isEffective(w, def.className) && !(def.char && def.char.beorcGuard && att.char && att.char.race === "ベオク") && !(def.char && def.char.fullGuard) && !effGuard(def, att);
    const eA = elemOf(att, def), eD0 = elemOf(def, att);
    // v2.1.8:『元素奥義』炎。相手の防御と回避の補正(属性・地形・バイオリズム・武器・スキル)を無効にして攻撃する
    const fire = elemArt(att, def, "炎");
    const fD = fire ? NO_FIELD : fieldOf(def, att); // v1.9.4:守護方陣(防御+1・回避+10)
    const eD = fire ? { ...eD0, defense: 0, avoid: 0 } : fD.defense ? { ...eD0, defense: eD0.defense + fD.defense } : eD0;

    // ダメージ
    // ラグズの化身前は、爪・くちばし・ブレスの威力が0
    // v1.3.4(ガトー指定):攻撃力 = 力(魔法は魔力)+ 武器の威力 + 3すくみ。防御力 = 守備(魔法は魔防)
    // 特効は(攻撃力−防御力)を2倍。属性の補正はその後に足し引きする(finalDamage)
    const baseMight = w.category === "laguz" && isHuman(att) ? 0 : w.might;
    const might = baseMight + triEff * C.triangleMight; // 3すくみ込みの武器の威力
    // 疾風の刃(v1.3.4):力・魔力の大きいほうで魔法攻撃
    const atkStat = w.windBlade ? Math.max(a.str, a.mag) : w.isMagic ? a.mag : a.str;
    // v1.6.3:『鳴動』体格が相手以上なら、必ず自分の体格を攻撃力に足す(予測にも入る)
    const rumble = hasSkill(att, def, "鳴動") && a.con >= d.con ? a.con : 0;
    // v1.9.0:長柄刀などは特効のとき攻撃+3(補正にも出す)
    const effBonus = effective && w.effBonus ? w.effBonus : 0;
    // v2.0.4:ラグズの武器の錬成『ラグズ系に攻撃+3』
    const LF = C.laguzForge && C.laguzForge.fx;
    const forgeLaguz = w.markFx === "laguz" && LF && (def.laguz || (def.char && def.char.race === "ラグズ")) ? LF.laguz.atk : 0;
    const windAtk = elemArt(att, def, "風") ? C.elemArt.windAtk : 0; // v2.1.8:『元素奥義』風の攻撃+2
    const atk = atkStat + might + rumble + effBonus + forgeLaguz + windAtk;
    const defense = w.isMagic ? d.res : d.def;

    // 命中
    const bioA = biorhythmMod(att, def), bioD = biorhythmMod(def, att);
    let hit = w.hit + a.skl * 2 + a.lck + bioA.hit + triEff * C.triangleHit + eA.hit;
    if (farSight(att, def)) hit += C.farSight.hit; // v2.1.8:ラグズ専用
    if (hasSkill(att, def, "慧眼")) hit += C.keenEye.hit; // v2.0.7
    hit += classEffect(att).hit || 0; // v1.9.6:兵種スキル『命中+10』(アーチャー・スナイパー)
    // 『護り手』(v1.3.4)は、相手のスキルで能力・命中・必殺が下がらない(v1.4.3:『安定』も)
    const guarded = resistsDown(att, def);
    // v1.7.1:3on3では、チームのだれか(生きている控えも)が『恐怖』を持っていれば、相手のキャラ全員に効く(teamFear)
    const fear = fearOn(def, att);
    if (fear && !guarded) hit -= 10;
    if (hasSkill(def, att, "挑発") && !guarded) hit -= C.taunt.hit; // v1.6.3
    if (hasSkill(att, def, "狙撃")) hit *= 2;

    // 回避
    let avoid = attackSpeed(def, att) * 2 + d.lck + (fire ? 0 : bioD.avoid + eD.avoid + def.weapon.avoidBonus + fD.avoid);
    if (!fire) { // v2.1.8:元素奥義の炎は、回避の補正を無効にする
      if (keenEar(def, att)) avoid += C.keenEar.avoid; // v2.1.8:ラグズ専用
      if (hasSkill(def, att, "慧眼")) avoid += C.keenEye.avoid; // v2.0.8:慧眼の回避+5
      avoid += classEffect(def).avoid || 0; // v1.4.5:俊足
      avoid += incenseAvoid(def); // v2.0.6:潜伏の香
    }
    // v1.8.6:『恐怖』相手(恐怖をかけられた側)の回避-10。護り手・安定は下がらない
    if (fearOn(att, def) && !resistsDown(def, att)) avoid -= 10;
    if (def.sleep) avoid = 0; // 睡眠中は回避0(v1.3.4)

    // 必殺
    let crit = 0;
    const rageCrit = !w.noCrit && hasSkill(att, def, "怒り") && att.hp * 2 <= att.maxHp ? 50 : 0;
    if (!w.noCrit) {
      crit = w.crit + Math.floor(a.skl / 2) + w.critBonus + bioA.crit + classCrit(att) + (farSight(att, def) ? C.farSight.crit : 0); // v2.1.8:千里眼の必殺+5
      if (rageCrit) crit += rageCrit;
      if (fear && !guarded) crit -= 10;
      if (hasSkill(def, att, "挑発")) crit += C.taunt.crit; // v1.6.5:『挑発』相手(挑発された側)の必殺+5
      if (hasSkill(def, att, "影") && !guarded) crit -= C.shadow.critDown; // v1.7.4:『影』相手の必殺-5
    }
    if (YSH()) { const m = YSH().calc(att, def); hit += m.hit; avoid += m.avoid; if (!w.noCrit) crit += m.crit; }
    let critAvoid = d.lck + (keenEar(def, att) ? C.keenEar.critAvoid : 0); // v2.1.8:順風耳の必殺回避+5
    // 『一発屋』(v1.4.3):当たれば必ず必殺(必殺が出ない武器は除く)
    const oneShot = hasSkill(att, def, "一発屋");
    if (oneShot && !w.noCrit) { crit = 100; critAvoid = 0; }
    // v1.9.3:『女神の加護』相手の必殺を無効にする。ただし『怒り』の必殺+50は無効にできない(原作準拠)
    if (goddessName(def, att)) { crit = rageCrit; critAvoid = d.lck; }
    // 『護り手』(v1.4.3):相手の必殺を無効にする
    if (hasSkill(def, att, "護り手")) crit = 0;
    // v1.6.3:ラグネル・エタルドを装備した相手には必殺が出ない(原作再現)
    // v2.1.1:ただし『怒り』の必殺+50は無効にできない(女神の加護と同じ。漆黒の騎士に怒りの必殺が出なかったのはエタルドのこの効果のため)
    if (def.weapon.critGuard) crit = Math.min(crit, rageCrit);
    // 『一発屋』(v1.3.4):回避を引いた後の命中率を半分に(v1.4.3:護り手を持っていれば半分にならない → v1.9.3:廃止)
    // v1.9.5:相手のライト・シャインを受けて下がった命中(att.hitDown。安定は受けない)
    const lightHit = !guarded && att.hitDown ? att.hitDown : 0;
    let finalHit = clamp(hit - avoid - lightHit);
    // v1.8.6:ライト・シャインを装備した相手には、最終命中率-5(護り手・安定は下がらない)
    if (def.weapon.foeHitDown && !guarded) finalHit = clamp(finalHit - def.weapon.foeHitDown);
    // v1.8.6:『一発屋』最終命中率が80%以下なら半分、それより上なら-50(100%を超えている分も数えてから引く)
    if (oneShot) {
      const raw = hit - avoid - lightHit - (def.weapon.foeHitDown && !guarded ? def.weapon.foeHitDown : 0);
      finalHit = raw <= C.oneShot.halfUpTo ? Math.floor(clamp(raw) * C.oneShot.hitRate) : clamp(raw - C.oneShot.minus);
    }
    // v2.1.8:『元素奥義』天。命中率100%
    if (elemArt(att, def, "天")) finalHit = 100;
    // 『女神の加護』:ダメージ0・必殺なし
    const goddess = goddessGuards(def, att);

    const as = attackSpeed(att, def);
    const enemyAs = attackSpeed(def, att);
    // v1.4.3:『安定』を持つ相手には追撃できない
    // v1.6.1:holdBack(アイクモード11体目の漆黒の騎士)は2回攻撃しない
    // v2.0.3:『迅雷』1・2ラウンド目(v2.0.8:1ラウンド目だけ)は攻速に関わらず必ず追撃(roundNo はラウンドの始めに入る。戦闘の外の予測は1ラウンド目)
    const jinrai = hasSkill(att, def, "迅雷") && (att.roundNo || 1) <= C.jinrai.rounds;
    const doubles = (as - enemyAs >= C.doubleAttackThreshold || jinrai) && !hasSkill(def, att, "安定") && !att.holdBack && !(YSH() && YSH().noDouble(att, def));
    const hits = w.brave ? 2 : 1;
    const effMul = effective && elemArt(att, def, "闇") ? C.elemArt.darkEff : 2; // v2.1.8:『元素奥義』闇。特効は3倍
    return {
      effMul,
      atk, defense, might, tri, effective, rumble,
      elemAtk: eA.attack, elemDef: eD.defense, minDamage: w.minDamage || 0, // v1.9.5
      damage: goddess ? 0 : finalDamage(atk, defense, { effective, effMul, minDamage: w.minDamage || 0, elemAtk: eA.attack, elemDef: eD.defense }, false),
      hit: finalHit,
      crit: goddess ? 0 : clamp(crit - critAvoid),
      goddess,
      as,
      doubles,
      hits,
      times: hits * (doubles ? 2 : 1), // 1ラウンドの攻撃回数(×2・×4 表記用)
    };
  }

  // 補正の合計(画面表示用)。v1.3.3:属性・バイオリズムに加えて、3すくみ・特効・武器の効果(能力値+・必殺+・回避+)も含める
  // ※スキルは対戦開始時に決まるので含めない(v1.4.3:千里眼・順風耳・気分屋の属性倍は含める)
  function bonusSummary(u, enemy) {
    const b = biorhythmMod(u, enemy);
    const w = u.weapon, ew = enemy.weapon;
    const tri = triangleFor(u, enemy);
    const el = elemOf(u, enemy);
    const sb = w.statBonus || {};
    // v1.3.4:戦闘中に変わる分(怒り・勇将の発動、咆哮で下がった能力)も含める
    const now = curStats(u, enemy), form = formStats(u);
    const dv = (k) => (now[k] || 0) - (form[k] || 0);
    // 攻撃の補正:3すくみ・属性・武器の能力値+・戦闘中の変化。特効(ダメージ2倍)は「⚠特効」の印で表す
    const key = w.isMagic ? "mag" : "str";
    // v1.6.3:俊足の速さ+3(回避+6)、鳴動(攻撃+体格)、挑発(命中-5・幸運-5)、影(回避+10)も補正に入れる
    const ce = classEffect(u);
    const rumble = hasSkill(u, enemy, "鳴動") && now.con >= curStats(enemy, u).con ? now.con : 0;
    const taunted = hasSkill(enemy, u, "挑発") && !resistsDown(u, enemy) ? C.taunt.hit : 0;
    const tauntCrit = hasSkill(enemy, u, "挑発") && !w.noCrit ? C.taunt.crit : 0; // v1.6.5:相手の挑発で自分の必殺+5
    const shadowCrit = hasSkill(enemy, u, "影") && !w.noCrit && !resistsDown(u, enemy) ? C.shadow.critDown : 0; // v1.7.4:相手の影で自分の必殺-5
    const feared = fearOn(enemy, u) && !resistsDown(u, enemy) ? 10 : 0; // v1.8.6:相手の恐怖で命中・回避・必殺-10
    const lightDown = (ew.foeHitDown || 0) + (u.hitDown || 0) > 0 && !resistsDown(u, enemy) ? (ew.foeHitDown || 0) + (u.hitDown || 0) : 0; // v1.8.6:相手のライト・シャインで命中-5(v1.9.5:当てられたあと)
    const fd = fieldOf(u, enemy); // v1.9.4:守護方陣
    return {
      attack: el.attack + tri * C.triangleMight + (sb[key] || 0) + dv(key) + rumble + (w.effBonus && DB.isEffective(w, enemy.className) ? w.effBonus : 0),
      defense: el.defense + (ew.isMagic ? sb.res || 0 : sb.def || 0) + fd.defense,
      hit: el.hit + b.hit + tri * C.triangleHit + (sb.skl || 0) * 2 + (sb.lck || 0) + dv("skl") * 2 + dv("lck") + (farSight(u, enemy) ? C.farSight.hit : 0) + (hasSkill(u, enemy, "慧眼") ? C.keenEye.hit : 0) + (ce.hit || 0) - taunted - feared - lightDown,
      avoid: el.avoid + b.avoid + (w.avoidBonus || 0) + (sb.lck || 0) + dv("spd") * 2 + dv("lck") + (keenEar(u, enemy) ? C.keenEar.avoid : 0) + (hasSkill(u, enemy, "慧眼") ? C.keenEye.avoid : 0) + (ce.avoid || 0) + (ce.spd || 0) * 2 - feared + fd.avoid + incenseAvoid(u),
      crit: b.crit + (w.critBonus || 0) + classCrit(u) + Math.floor((sb.skl || 0) / 2) + (Math.floor(now.skl / 2) - Math.floor(form.skl / 2)) + (rageSkills(u, enemy).includes("怒り") && !w.noCrit ? 50 : 0) + (farSight(u, enemy) && !w.noCrit ? C.farSight.crit : 0) + tauntCrit - shadowCrit - (w.noCrit ? 0 : feared),
    };
  }

  // 化身予定(v1.3.3):ダメージを受けない場合に、何ラウンド目に化身するか
  // 戻り値:null(ラグズでない)/ { round, when:"化身中"|"開幕"|"終了時" }
  function transformPlan(u) {
    if (!u.laguz) return null;
    if (u.laguz.transformed) return { round: 0, when: "化身中" };
    const max = C.laguzGauge.max, gain = C.laguzGauge.roundGain * wildMul(u); // v2.0.6:野生の血
    let g = Math.min(max, u.laguz.gauge + gain);
    if (g >= max) return { round: 1, when: "開幕" };
    for (let r = 1; r <= C.maxRounds; r++) {
      g = Math.min(max, g + gain);
      if (g >= max) return { round: r, when: "終了時" };
    }
    return null;
  }

  // v2.0.6:『潜伏の香』(アーケードのラグズの道具)。化身する前は回避+20(化身すると消える。アイテムなので麻痺でも消えない)
  function incenseAvoid(u) {
    return u && u.char && u.char.incense && u.laguz && !u.laguz.transformed ? C.laguzItems.incense.avoid : 0;
  }

  // 先攻の優先(シャドウエッジ・『待ち伏せ』)
  function hasPriority(u, enemy) {
    return u.weapon.alwaysFirst || hasSkill(u, enemy, "待ち伏せ");
  }

  // 1ラウンド目の先攻を決める。戻り値 { side, reason }
  function decideFirst(left, right, rng) {
    const lp = hasPriority(left, right), rp = hasPriority(right, left);
    if (lp && !rp) return { side: "left", reason: priorityReason(left) };
    if (rp && !lp) return { side: "right", reason: priorityReason(right) };
    return { side: rng.next() < 0.5 ? "left" : "right", reason: lp && rp ? "(先攻効果が重なったためランダム)" : "(ランダム)" };
  }
  function priorityReason(u) {
    return u.weapon.alwaysFirst ? `(${u.weapon.name}の効果)` : "(『待ち伏せ』発動)";
  }

  function forecast(left, right) {
    return { left: calc(left, right), right: calc(right, left) };
  }

  // 武器破壊(v1.3.4):威力0・効果なし。武器で上がっていた能力値も戻す
  // v2.0.3:『錬金』で錬成できる武器(★4以下・専用武器/錬成済み/壊れた武器/ラグズの武器・錬成の除外は対象外)
  // v2.0.7:『転写』選んだ武器の効果(威力・命中・必殺・重さ・能力値以外)を、装備している武器に写す。
  //   写す効果:特効・2回攻撃・吸収・状態異常・先攻・必殺+・回避+・武器スキル・速さ-・命中-・能力ダウン・麻痺・最低ダメージ・特効の攻撃+・相手の必殺0・スキルの発動率+
  //   (必殺が出ない・暴発などの悪い効果は写さない)。数値の効果は大きいほう、特効の相手・武器スキルは足し合わせる
  const TRANSFER_FX = ["brave", "drain", "status", "alwaysFirst", "critBonus", "avoidBonus", "spdDownOnHit", "foeHitDown", "hitDownOnHit", "statDown", "paralyzeOnHit", "minDamage", "effBonus", "critGuard", "skillRate"];
  function transferFx(w) {
    if (!w) return 0;
    return TRANSFER_FX.filter((k) => !!w[k]).length + (w.effectiveTargets || []).length + DB.weaponSkillsOf(w).length + Object.values(w.statBonus || {}).filter((v) => v > 0).length; // v2.1.1:能力値の効果も
  }
  function transferWeapon(base, src) {
    if (!base || !src || base.id === src.id || base.category === "laguz") return base;
    // v2.1.1:写した武器の説明(画面の武器の欄に出す)と、能力値の効果(幸運+3など)も写す(ガトー指示)
    const fxText = src.desc || src.effect || "";
    const nw = { ...base, transferred: src.name, transferDesc: fxText };
    const sb = { ...(base.statBonus || {}) };
    for (const [k, v] of Object.entries(src.statBonus || {})) sb[k] = (sb[k] || 0) + v;
    nw.statBonus = sb;
    for (const k of TRANSFER_FX) {
      const v = src[k];
      if (!v) continue;
      nw[k] = typeof v === "number" ? Math.max(base[k] || 0, v) : base[k] && typeof base[k] !== "boolean" && base[k] !== true ? base[k] : v;
    }
    nw.effectiveTargets = Array.from(new Set([...(base.effectiveTargets || []), ...(src.effectiveTargets || [])]));
    const ws = Array.from(new Set([...DB.weaponSkillsOf(base), ...DB.weaponSkillsOf(src)]));
    nw.weaponSkills = ws; nw.weaponSkill = ws[0] || null;
    return nw;
  }
  // 写す元の武器(選んでいなければ、効果の一番多い持ち武器を自動で選ぶ)
  function transferSource(u) {
    const ch = u.char || {};
    const list = (ch.weapons || []).filter((id) => id !== (u.equip || u.weapon).id && DB.weapons[id] && DB.weapons[id].category !== "laguz");
    if (u.transferFrom && list.includes(u.transferFrom)) return DB.withMark(DB.weapons[u.transferFrom], ch.marks && ch.marks[u.transferFrom]);
    let best = null, bn = 0;
    for (const id of list) { const n = transferFx(DB.weapons[id]); if (n > bn) { bn = n; best = id; } }
    return best ? DB.withMark(DB.weapons[best], ch.marks && ch.marks[best]) : null;
  }
  function applyTransfer(u) {
    if (!u || u.transferDone || u.weapon.category === "laguz") return null;
    const src = transferSource(u);
    if (!src || !transferFx(src)) return null;
    u.transferDone = true;
    const nw = transferWeapon(u.weapon, src);
    for (const [k, v] of Object.entries(src.statBonus || {})) u.stats[k] = (u.stats[k] || 0) + v; // v2.1.1:幸運+3 なども能力値に足す
    if (u.equip === u.weapon) u.equip = nw;
    u.weapon = nw;
    return src;
  }
  function alchemyOk(w) {
    if (!w || w.category === "laguz" || w.exclusive || w.mark || w.broken || w.chikuwa) return false;
    if ((C.weaponMark.exclude || []).includes(w.name)) return false;
    const st = DB.weaponStars(w);
    return st >= 1 && st <= C.alchemy.maxStars;
  }
  function breakWeapon(u) {
    const w = u.weapon;
    for (const [k, v] of Object.entries(w.statBonus || {})) u.stats[k] = (u.stats[k] || 0) - v;
    u.weapon = {
      // v1.6.3:威力0 → 威力半分(切り捨て)
      ...w, might: Math.floor(w.might / 2), broken: true, effectiveTargets: [], brave: false, drain: false, status: null,
      alwaysFirst: false, critBonus: 0, avoidBonus: 0, statBonus: {}, selfDamage: false, weaponSkill: null, weaponSkills: [], spdDownOnHit: 0, critGuard: false, statDown: null, foeHitDown: 0, hitDownOnHit: 0, minDamage: 0,
    };
    u.broken = true;
  }

  // v1.4.5:エリート。上級職へクラスチェンジ(Lv1)。
  // 能力値 = 今の能力値 +(上級職の基本値 − 今の職業の基本値)。上限は上級職の上限(武器の能力値+の分は上限に足す)。体格はそのまま
  function promote(u) {
    const p = DB.promotionOf(u.className);
    if (!p) return null;
    const sb = u.weapon.statBonus || {};
    const before = { ...u.stats };
    for (const k of DB.STAT_KEYS) {
      const v = u.stats[k] + (p.base[k] - p.from[k]);
      u.stats[k] = Math.max(u.stats[k], Math.min(v, p.max[k] + (sb[k] || 0)));
    }
    const from = u.className;
    u.className = p.name;
    u.level = 1;
    u.maxHp = u.stats.hp;
    u.hp += u.stats.hp - before.hp;
    const up = Object.fromEntries(DB.STAT_KEYS.map((k) => [k, u.stats[k] - before[k]]));
    return { from, to: p.name, up };
  }

  // v1.6.3:『援軍』のキャラ。ペガサスナイト Lv10・手槍(5%でファルコンナイト Lv1・ぎんの槍)。能力値はランダム
  //   能力値 = 職業の基本値 + 個人差(キャラ作成と同じ 0〜2、HPは0〜3)、ペガサスナイトはそこから成長率(±10)で Lv15 まで上げる
  // v1.6.7:ファルコンナイト(12%)は、ペガサスナイトを Lv20 まで上げてからクラスチェンジした強さ(Lv1)
  // v1.7.4:foeLevel(相手のレベル。ベオクの下級職で数えた値)が Lv15 より低いときは、ペガサスナイトは相手のレベルで出る
  //   (ファルコンナイトは今までどおり。相手が上級職ならLv15のまま)
  function reinforcementChar(rng, foeLevel = null) {
    const R = C.reinforcement;
    const falcon = rng.percent(R.falconPercent);
    const pegLevel = foeLevel != null && foeLevel < R.level ? Math.max(1, foeLevel) : R.level;
    const pk = DB.classByName[R.className];
    const p = DB.promotionOf(R.className);
    const base = pk.base, max = pk.max;
    const stats = {}, growth = {};
    for (const k of DB.STAT_KEYS) {
      stats[k] = Math.min(base[k] + rng.int(0, k === "hp" ? C.personalBaseMax + 1 : C.personalBaseMax), max[k]);
      growth[k] = Math.max(5, pk.growth[k] + rng.int(C.personalGrowthRange[0], C.personalGrowthRange[1]));
    }
    const grow = falcon ? R.falconFromLevel : pegLevel;
    for (let lv = 1; lv < grow; lv++) {
      for (const k of DB.STAT_KEYS) {
        const g = growth[k];
        stats[k] = Math.min(stats[k] + Math.floor(g / 100) + (rng.percent(g % 100) ? 1 : 0), max[k]);
      }
    }
    // クラスチェンジ:上級職の基本値 − ペガサスナイトの基本値 を足す(上限は上級職の上限)
    if (falcon && p) for (const k of DB.STAT_KEYS) stats[k] = Math.max(stats[k], Math.min(stats[k] + (p.base[k] - p.from[k]), p.max[k]));
    const level = falcon ? R.falconLevel : pegLevel;
    const rn = global.RandomChar && global.RandomChar.randomName;
    const elements = Object.keys(DB.elementBonus);
    const weapon = falcon ? R.falconWeapon : R.weapon;
    return {
      id: "reinforcement", reinforcement: true, name: rn ? rn("女", () => rng.next()) : "ペガサス", gender: "女", race: "ベオク",
      level, arcadeLv: level, className: falcon ? (p ? p.name : "ファルコンナイト") : R.className, moveType: "飛行",
      element: elements[rng.int(0, elements.length - 1)], kanjiType: "", colorHex: falcon ? "#e8e8ee" : "#7ec8e3",
      growth, weapons: [weapon], weapon, marks: {}, stats: { ...stats, con: pk.con }, maxStats: { ...(falcon && p ? p.max : max) },
    };
  }

  // v2.0.6:『分身』のキャラ。能力値・武器・職業は同じ(今の職業・装備)、スキルはなし(マイスキルも)。
  //   化身ゲージ・聖水・道具(潜伏の香など)は本体と同じ持ち物として引き継ぐ
  function cloneChar(u) {
    const c = { ...u.char, id: `${u.char.id || "char"}#clone`, name: `${u.name}の分身`, clone: true, className: u.className,
      skill: null, skills: [], extraSkills: [], yourSkill: null, ys: null, phase2: null, koHp: null, koGauge: null };
    if (u.laguz) c.gaugeStart = u.laguz.gauge;
    return c;
  }

  // v1.7.4:援軍のレベルを合わせるための、相手のレベル(ベオクの下級職で数えた値)。
  //   上級職は Lv15 以上として扱う(null)。ラグズはベオク − 10 で数えるので +10。アーケードは arcadeLv
  const UPPER = new Set(Object.values(C.elitePromotions || {}));
  function foeLevelOf(u) {
    if (!u || !u.char) return null;
    if (UPPER.has(u.className) || UPPER.has(u.char.className) || u.char.reinforcement) return null;
    const lv = u.char.arcadeLv != null ? u.char.arcadeLv : u.char.level;
    if (lv == null) return null;
    return u.char.race === "ラグズ" ? lv + 10 : lv;
  }

  // v1.8.6:ちくわソードが壊れたあとに持つ武器。職業に合った武器(キャラ作成と同じ出やすさ)からランダム
  function weaponCategoriesOf(className) {
    const promo = (C.promotedWeaponCategories || {})[className]; // v2.0.9:ワルキューレは剣と光魔法
    if (promo) return promo;
    const cls = DB.classByName[className];
    if (cls && cls.weaponCategories && cls.weaponCategories.length) return cls.weaponCategories;
    // 上級職(ソードマスターなど):下級職から探す
    const base = DB.classes.find((c) => { const p = DB.promotionOf(c.name); return p && p.name === className; });
    return base ? base.weaponCategories : ["sword"];
  }
  function chikuwaNext(u, rng) {
    const name = DB.baseClassName(u.char.baseClass || u.char.className);
    let pool = weaponCategoriesOf(u.char.baseClass || u.className).flatMap((cat) => DB.weaponsByCategory[cat] || [])
      .filter((w) => !w.chikuwa && (!w.onlyClasses || w.onlyClasses.includes(name)));
    if (!pool.length) pool = (DB.weaponsByCategory.sword || []).filter((w) => !w.chikuwa);
    const total = pool.reduce((a, w) => a + DB.weaponRarity(w), 0);
    let r = rng.next() * total;
    for (const w of pool) { r -= DB.weaponRarity(w); if (r < 0) return w; }
    return pool[pool.length - 1];
  }

  // ---- 自動戦闘 ----
  // left/right: makeUnit で作ったもの(bio・skill 設定済み)。rng: Rng.createBattleRng()
  // 戻り値: { events, winner: "left" | "right" | "draw" }
  // opts.firstSide: 1ラウンド目の先攻("left"/"right")。画面の先攻ルーレットで決めた結果を渡す
  // v2.0.1:マイスキルのフックを、この戦いの間だけ働かせる
  function simulate(left, right, rng, opts = {}) {
    const ys = global.__YS;
    if (ys && ys.begin) ys.begin(rng);
    try { return simulate0(left, right, rng, opts); } finally { if (ys && ys.end) ys.end(); }
  }
  function simulate0(left, right, rng, opts = {}) {
    const opts_ = opts; // v1.7.4:strike(引数 opts が別にある)から見るため
    const events = [];
    const units = { left, right };
    const other = (u) => (u === left ? right : u === right ? left : u && u.side === "left" ? right : left); // v2.0.6:分身の本体(裏)は side で見る

    const gaugeOf = (u) => (u.laguz ? { gauge: u.laguz.gauge, transformed: u.laguz.transformed } : null);
    // v2.1.7:スキル(迅雷・大器晩成・勇将・速さの低下など)で追撃できる/できなくなったら、そのイベントに予測を付けて
    //   バトルウィンドウの「×2」を出し入れする(前は予測を付けるイベントでしか変わらなかった)。攻撃のイベントには付けない
    let fcLive = null, timesSent = null;
    const timesKey = (f) => `${f.left.times}/${f.right.times}`;
    const push = (e) => {
      if (fcLive) {
        if (!e.forecast && e.type !== "hit" && e.type !== "miss" && timesSent !== null) {
          const f = fcLive();
          if (timesKey(f) !== timesSent) e.forecast = f;
        }
        if (e.forecast) timesSent = timesKey(e.forecast);
      }
      e.hp = { left: left.hp, right: right.hp };
      const st = (u) => [u.status && u.status.name, u.sleep && "睡眠", u.paralysis && "麻痺", u.confusion && "混乱", u.silence && "沈黙", u.mind > 0 && `精神${u.mind}`].filter(Boolean).join("・") || null; // v2.0.7:精神攻撃のカウンター
      e.status = { left: st(left), right: st(right) };
      e.laguz = { left: gaugeOf(left), right: gaugeOf(right) };
      e.rage = { left: left.rageOn, right: right.rageOn };
      e.broken = { left: left.broken, right: right.broken };
      // v1.4.5:エリート・大器晩成で最大HP・職業が変わるので、毎回入れておく
      e.maxHp = { left: left.maxHp, right: right.maxHp };
      e.className = { left: left.className, right: right.className };
      if (e.forecast) e.bonus = { left: bonusSummary(left, right), right: bonusSummary(right, left) };
      if (e.target && units[e.target].hp <= 0 && (e.type === "hit" || e.type === "self" || e.type === "status")) e.finishing = true;
      events.push(e);
      if (e.type !== "rage") checkRage();
    };
    // (v2.0.3 の『検閲』は v2.0.6 で『分身』に置きかえて削除。ガトー指示)
    // 怒り・勇将(v1.3.4):HPが半分以下になったら「発動」、回復して半分を超えたら「解除」を出す
    // v1.6.4:『勇将』と『怒り』を両方持っているときは、両方の発動を出す(前は怒りだけだった)
    function checkRage() {
      if (dead()) return; // 決着した後は出さない
      for (const u of [left, right]) {
        const names = rageSkills(u, other(u));
        u.rageSet = u.rageSet || {};
        for (const s of C.rageSkills) {
          const on = names.includes(s);
          if (on === !!u.rageSet[s]) continue;
          if (!on && !isSkillOwner(u, s)) { u.rageSet[s] = false; continue; }
          u.rageSet[s] = on;
          u.rageOn = names.length > 0;
          const what = s === "勇将" ? `力・技・速さが${braveRate(u)}倍に!` : "必殺が出やすくなった!";
          push({
            type: "rage", actor: u.side, skill: s, on, forecast: fc(),
            text: on ? `${u.name}の『${s}』発動!${what}` : `${u.name}の『${s}』の効果が切れた`,
          });
        }
        u.rageOn = names.length > 0;
      }
    }
    // v1.8.5:extra.guardFor = 相手の攻撃を受けて発動するスキル(大盾・翼の守護・影・祈り・女神の加護)。戦闘アニメでは、その攻撃が届いた瞬間に帯を出す
    const skillUp = (u, name, text, extra) => push({
      type: "skill", actor: u.side, skill: name,
      ougi: C.ougiSkills.includes(name),
      rare: name === "女神の加護",
      fromWeapon: u.skill !== name && (DB.weaponSkillsOf(u.weapon).includes(name) || !!(u.char && ((u.char.accSkills && u.char.accSkills.includes(name)) || (name === "咆哮" && u.char.roarStone)) && !(u.extraSkills || []).includes(name))), // v2.0.9:持ち物のスキルも武器スキル
      text: `${u.name}の『${name}』発動!${text || ""}`,
      healFx: C.healSkills.includes(name) && !!(extra && extra.heal), // v1.4.5:回復の演出
      ...(extra || {}),
    });
    // v1.6.4:『挑発』を持っていると、奥義(流星・太陽・月光・天空・瞬殺・陽光・衝撃・咆哮)の発動率+15
    const ougiPlus = (u, enemy, name) => (name && C.ougiSkills.includes(name) && hasSkill(u, enemy, "挑発") ? C.taunt.ougi : 0);
    // v1.8.6:兵種スキル『スキル+10』は、自分のスキルの発動率+10%(rate は技などで決まる元の確率)
    // v2.1.1:『天の恵み』を持っていると、自分のスキルの発動率(元の確率)はすべて 幸運+技 になる(ガトー指示)
    const heavenRate = (u, rate) => { const foe = other(u); if (!hasSkill(u, foe, "天の恵み")) return rate; const st = curStats(u, foe); return st.lck + st.skl; };
    const rateRoll = (u, rate) => rng.percent(heavenRate(u, rate) + skillRateBonus(u) + (YSH() ? YSH().rate(u, other(u)) : 0));
    const sklRoll = (u, enemy, name) => rateRoll(u, curStats(u, enemy).skl + ougiPlus(u, enemy, name));
    const dead = () => left.hp <= 0 || right.hp <= 0;
    const damageTo = (u, amount) => { const dealt = Math.min(amount, u.hp); u.hp -= dealt; return dealt; };
    const heal0 = (u, amount) => { if (YSH()) amount = YSH().healMod(u, amount); const h = Math.min(amount, u.maxHp - u.hp); u.hp += h; return h; };
    // v2.0.7:『呪癒』相手(foe)が持っていると、回復は相手へのダメージ(HP1残る)か、相手(呪癒の持ち主)の回復に変わる(半々)。0 を返す
    const cursedBy = (u) => { const foe = other(u); return !!(foe && foe.hp > 0 && u.hp > 0 && u.hp < u.maxHp && hasSkill(foe, u, "呪癒")); }; // v2.0.8
    const heal = (u, amount) => {
      const foe = other(u);
      const want = Math.min(amount, u.maxHp - u.hp);
      if (!(want > 0) || !foe || foe.hp <= 0 || u.hp <= 0 || !hasSkill(foe, u, "呪癒")) return heal0(u, amount);
      if (rng.next() < 0.5) {
        const d = Math.min(want, u.hp - 1);
        u.hp -= d;
        skillUp(foe, "呪癒", `${u.name}の回復が呪いに変わった!${u.name}に${d}ダメージ`, { target: u.side, forecast: fc() });
        if (d > 0) push({ type: "status", target: u.side, damage: d, curse: true, text: `呪いの効果!${u.name}に${d}ダメージ` });
      } else {
        const h = Math.min(want, foe.maxHp - foe.hp);
        foe.hp += h;
        skillUp(foe, "呪癒", `${u.name}の回復を奪った!HPを${h}回復`, { heal: h, forecast: fc() });
      }
      return 0;
    };
    // v2.0.7:『精神攻撃』攻撃を当てたとき、技+魔力の確率で相手にカウンター+1。5つで倒れる
    const mindRoll = (att, def) => {
      if (def.hp <= 0 || att.hp <= 0 || !hasSkill(att, def, "精神攻撃")) return;
      const st = curStats(att, def);
      if (!rateRoll(att, st.skl + st.mag)) return;
      def.mind = (def.mind || 0) + 1;
      skillUp(att, "精神攻撃", `${def.name}にカウンター+1(${def.mind}/${C.mindAttack.lost})`, { target: def.side, forecast: fc() });
      if (def.mind >= C.mindAttack.lost) {
        const d = def.hp;
        def.hp = 0;
        push({ type: "status", target: def.side, damage: d, mindLost: true, text: `精神が砕けた!${def.name}は倒れた` });
      }
    };
    // v1.6.5:『盗む』(シーフ・アサシンの兵種スキル)。傷薬(HP10回復・70%)/特効薬(HP全回復・15%)/ドーピングアイテム(力・技・幸運・守備のどれか+2・15%)
    // v2.1.1:相手より速さが4以上高いとラウンドの終わりに幸運% → 攻撃が当たったときに (幸運+技)÷2 %(ガトー指示)
    const stealRoll = (u, foe) => {
      if (dead() || u.sleep || u.paralysis || DB.classSkillOf(u.className, u) !== "盗む") return; // v2.0.0:麻痺の間は働かない
      const st = curStats(u, foe);
      if (!rng.percent(heavenRate(u, Math.floor((st.lck + st.skl) / C.steal.chanceDiv)))) return;
      const items = C.steal.items;
      let r = rng.int(0, items.reduce((a, it) => a + it.percent, 0) - 1);
      const item = items.find((it) => (r -= it.percent) < 0) || items[0];
      const ev = { type: "skill", actor: u.side, skill: "盗む", classSkill: true, steal: item.name };
      if (item.stats) {
        const k = item.stats[rng.int(0, item.stats.length - 1)];
        u.buff = u.buff || {};
        u.buff[k] = (u.buff[k] || 0) + item.amount;
        push({ ...ev, buffText: `${DB.STAT_LABELS[k]}+${item.amount}`, forecast: fc(), text: `${u.name}の『盗む』発動!${item.name}を盗んだ!${DB.STAT_LABELS[k]}+${item.amount}` });
      } else {
        const h = heal(u, item.fullHeal ? u.maxHp : item.heal);
        push({ ...ev, heal: h, healFx: true, forecast: fc(), text: `${u.name}の『盗む』発動!${item.name}を盗んだ!HPを${h}回復` });
      }
    };
    // v1.6.3:『手加減』相手を倒すダメージのとき、1度だけHPを1残す
    const mercy = (att, def, amount) => {
      if (amount < def.hp || def.hp <= 1 || att.mercyUsed || !hasSkill(att, def, "手加減")) return amount;
      att.mercyUsed = true;
      skillUp(att, "手加減", `${def.name}のHPを1残した`);
      return def.hp - 1;
    };
    // v2.0.3:『死線』HPが0になる攻撃を受けたとき、一度だけHP1で耐える(耐えたあと力・速さ+5、守備・魔防-5)
    const deathLine = (att, def, amount) => {
      if (amount < def.hp || def.hp <= 0 || def.deathLineUsed || !hasSkill(def, att, "死線")) return amount;
      def.deathLineUsed = true; def.deathLine = true;
      skillUp(def, "死線", "HPが1残った!力・速さ+5、守備・魔防・幸運-5", { guardFor: att.side, buffText: "力・速さ+5", forecast: fc() });
      return def.hp - 1;
    };
    const fc = () => forecast(left, right);
    fcLive = fc; timesSent = timesKey(fc());
    // 化身(v1.3.3:化身したラウンドを記録。v1.4.5:記録はそのまま、-5の免除は廃止)
    const pushTransform = (u, instant = false) => {
      u.laguz.transformedRound = round;
      push({ type: "transform", actor: u.side, instant, forecast: fc(), text: `${u.name}が化身した!` });
      // v2.0.6:『王者の咆哮石』(アーケードのラグズの道具)。化身した瞬間に相手を麻痺(そのラウンドの終わりまで)。1試合1回
      //   v2.0.9:開幕スキル『咆哮』が働く効果に変更(ガトー指示。isSkillOwner)。化身したときの麻痺はなくした(ROAR_STONE_ON_TRANSFORM)
      const foe = other(u);
      if (ROAR_STONE_ON_TRANSFORM && u.char && u.char.roarStone && !u.roarStoneUsed && foe.hp > 0 && !dead()) {
        u.roarStoneUsed = true;
        if (foe.paralysis || earthWard(foe, u)) {
          push({ type: "item", actor: u.side, item: "王者の咆哮石", text: `${u.name}の王者の咆哮石!……${foe.name}には効かなかった` });
        } else {
          foe.paralysis = { round };
          foe.rageSet = {}; foe.rageOn = false;
          push({ type: "paralyze", actor: u.side, target: foe.side, item: "王者の咆哮石", forecast: fc(), text: `${u.name}の王者の咆哮石!${foe.name}は麻痺した!スキルが働かない` });
        }
      }
    };
    // v1.3.3:ゲージが20になった時点で、その場で化身する。
    // ただし流星・天空・連続・疾風の刃など、スキルによる連続攻撃の最中は、その効果が終わるまで待つ
    let combo = 0;
    const transformNow = (u) => { if (u.hp > 0 && !dead() && transformIfFull(u)) pushTransform(u, true); };
    const comboStart = () => { combo++; };
    const comboEnd = () => { combo--; if (combo === 0) { transformNow(left); transformNow(right); } };
    // 化身前のラグズはダメージを受けるたびにゲージ+3(ポイズン・燃焼は除く)
    // v1.8.6:1ラウンドに1回だけ(追撃・流星・カウンターなどで何度も上がらない)
    // v2.0.6:『獣の本能』(アーケードのラグズの道具)。HPが最大HPの半分以下になると、その場で化身(化身ゲージを20に)
    const instinct = (u) => {
      if (!u.char || !u.char.instinct || !u.laguz || u.laguz.transformed || u.laguz.fixed || u.hp <= 0 || u.hp * 2 > u.maxHp) return false;
      u.laguz.gauge = C.laguzGauge.max;
      if (!u.instinctShown) { u.instinctShown = true; push({ type: "gauge", actor: u.side, item: "獣の本能", text: `${u.name}の獣の本能!HPが半分以下になり、化身ゲージが${C.laguzGauge.max}に` }); }
      return true;
    };
    const hurtGauge = (u, dealt) => {
      if (!(dealt > 0 && u.hp > 0)) return;
      if (instinct(u)) { if (combo === 0) transformNow(u); return; } // v2.0.6:獣の本能
      if (C.laguzGauge.damageGainPerRound && u.laguz && !u.laguz.transformed) {
        if (u.hurtRound === round) return;
        u.hurtRound = round;
      }
      // v2.0.8:ラグズアーマー。化身する前にダメージを受けたときの化身ゲージ+1
      gainGauge(u, C.laguzGauge.damageGain + (u.char && u.char.laguzArmor && u.laguz && !u.laguz.transformed ? C.laguzArmor.gauge : 0));
      if (combo === 0) transformNow(u);
    };
    // (v1.6.4 の「化身前に攻撃が当たると自分のゲージ+1」は v1.6.5 で廃止)
    // v1.6.4:『地の祝福』状態異常(ポイズン・燃焼・睡眠・麻痺)を受けない。防いだ最初の1回だけ発動を出す
    const earthWard = (def, att) => {
      // v2.1.8:『元素奥義』地。状態異常を受けない(地の祝福と同じところで防ぐ)
      if (!hasSkill(def, att, "地の祝福") && elemArt(def, att, "地")) {
        if (!def.earthArtShown) { def.earthArtShown = true; skillUp(def, "元素奥義", "地の力で状態異常を受けない"); }
        return true;
      }
      if (!hasSkill(def, att, "地の祝福")) return false;
      if (!def.earthShown) { def.earthShown = true; skillUp(def, "地の祝福", "状態異常を受けない"); }
      return true;
    };

    // v2.0.3:『雌伏』で溜めた力は、麻痺すると消える
    const crouchLost = (u) => {
      if (!u.charge || !u.paralysis) return;
      u.charge = null;
      push({ type: "crouch", actor: u.side, lost: true, text: `${u.name}の溜めた力は麻痺で消えた` });
    };
    function hitRoll(rate) {
      const r = C.useTwoRandomHit ? (rng.int(0, 99) + rng.int(0, 99)) / 2 : rng.int(0, 99);
      return r < rate;
    }

    // 1発の攻撃
    // v2.0.8:闘志の薬。0になったら知らせる
    // v2.0.9:守備+4 に変えて、攻撃されるたびに(当たっても外れても)守備の上がり分-1(ガトー指示。前は力+6で、攻撃するたびに-1)
    // v2.1.1:HPが半分以下になったとき、1度だけHP20回復・力+2(ガトー指示)
    function strike(att, def, opts = {}) {
      strikeBody(att, def, opts);
      potionCheck(def); potionCheck(att);
    }
    function potionCheck(u) {
      if (!u || !(u.potion > 0) || u.hp <= 0 || u.hp * 2 > u.maxHp || dead()) return;
      u.potion = 0;
      u.potionStr = C.fightPotion.str;
      const h = heal0(u, C.fightPotion.heal);
      push({ type: "item", actor: u.side, item: "闘志の薬", potion: true, heal: h, buffText: `力+${C.fightPotion.str}`, forecast: fc(), text: `${u.name}の闘志の薬の効果!HPを${h}回復、力+${C.fightPotion.str}` });
    }
    function strikeBody(att, def, opts = {}) {
      // v1.6.4:『キャンセル』は攻撃(流星・連続・天空などの1撃ずつ)のたびに、発動するかを決める
      // v1.9.1:発動は「攻撃した瞬間」(戦闘アニメでは、その1撃が届いたときに帯を出す。guardFor = 攻撃した側)。
      //   連続攻撃(流星・天空・連続・勇者の武器・追撃など)は、1撃ごとに判定し、発動した回数だけ相手の攻撃を無効にする
      //   (前は1度発動すると、相手が攻撃するまで次の判定をしなかった)。
      // v1.9.2:連続で発動しても、無効にできるのは相手の次の攻撃1回だけ(重ならない。C.cancelMax = 1)。判定と発動の表示は1撃ごと
      // v1.9.3:攻撃が当たってダメージを与えたときだけ判定する(外れても発動していた。ガトー指示)。下の cancelRoll
      const cancelRoll = () => {
        if (cancelRound[def.side] !== round && hasSkill(att, def, "キャンセル") && sklRoll(att, def, "キャンセル")) { // v2.1.7:発動したラウンドはもう判定しない
          cancelRound[def.side] = round; // v2.1.7:発動したラウンドは、相手はもう攻撃できない(ガトー指示。前は相手の次の攻撃1回だけ)
          skillUp(att, "キャンセル", "このラウンドの相手の攻撃を無効にする", { guardFor: att.side, cancelSelf: true });
        }
      };
      let c = calc(att, def);
      // v1.8.6:『疾風の刃』相手の守備ではなく魔防で計算し、飛行系(風の武器と同じ相手)に特効
      if (opts.gale) c = { ...c, defense: curStats(def, att).res, effective: c.effective || (DB.isEffective(DB.weapons["wind:ウインド"], def.className) && !effGuard(def, att)) };
      const label = opts.label || "攻撃";
      const lead = `${att.name}の${label}!`;
      const fx = opts.fx || null; // v1.6.4:奥義の演出(流星・月光・太陽・天空)
      // v2.0.3:『雌伏』で溜めた力。次のラウンドの最初の一撃が必中・ダメージ2.5倍(影・大盾などで防がれても使い切る)
      crouchLost(att);
      const charged = !!(att.charge && att.charge.round < round && hasSkill(att, def, "雌伏"));
      if (charged) { att.charge = null; skillUp(att, "雌伏", `溜めた力を解き放つ!必中・ダメージ${C.crouch.rate}倍`); }
      // v1.6.4:『影』15%の確率で、相手は見失い、攻撃が外れる(v1.7.4:25%)
      if (hasSkill(def, att, "影") && rng.percent(heavenRate(def, C.shadow.missPercent))) { // v2.1.1:天の恵み
        skillUp(def, "影", `${att.name}は${def.name}を見失った`, { guardFor: att.side });
        push({ type: "miss", actor: att.side, target: def.side, lead, result: "見失った!", fx, n: opts.n, text: `${lead}……見失った!` });
        return;
      }
      if (YSH()) for (const x of YSH().notes(att, def)) push({ type: "ys", actor: x.side, text: x.text });
      const ysOk = charged || hitRoll(c.hit); if (YSH()) for (const x of YSH().rolled(att, def, ysOk)) push({ type: "ys", actor: x.side, text: x.text });
      if (!ysOk) {
        push({ type: "miss", actor: att.side, target: def.side, lead, result: "ミス!", fx, n: opts.n, text: `${lead}……ミス!` });
        // v2.1.8:『順風耳』(ラグズ専用)攻撃をかわしたとき化身ゲージ+4
        if (def.hp > 0 && keenEar(def, att) && gainGauge(def, C.keenEar.gauge)) { push({ type: "gauge", actor: def.side, quiet: true, text: `順風耳!${def.name}の化身ゲージ+${C.keenEar.gauge}(${def.laguz.gauge})` }); if (combo === 0) transformNow(def); }
        return;
      }
      // v1.6.3:『大盾』は翼の守護と同じ効果(v1.8.5:ベオクだけ)
      // v1.8.5:発動したら、相手の攻撃(外れ)も記録する。前は発動だけで攻撃の記録がなく、
      //   戦闘アニメでは相手が攻撃せず、帯だけ出ていた(「敵の攻撃 → 大盾発動 → 防ぐ」に)
      const wardName = hasSkill(def, att, "翼の守護") ? "翼の守護" : hasSkill(def, att, "大盾") ? "大盾" : null;
      if (wardName && sklRoll(def, att, wardName)) { // v1.8.6:翼の守護は奥義(挑発の+15が付く)
        // v1.9.6:『翼の守護』は、防いだときに化身ゲージ+5(化身中も+5。20まで)
        const wg = wardName === "翼の守護" && def.laguz && !(def.laguz.transformed && def.laguz.fixed) ? C.wingGuard.gauge : 0;
        if (wg) def.laguz.gauge = Math.min(C.laguzGauge.max, def.laguz.gauge + wg * wildMul(def)); // v2.0.6:野生の血
        skillUp(def, wardName, wg ? `攻撃を無効にした(化身ゲージ+${wg})` : "攻撃を無効にした", { guardFor: att.side, gauge: wg || undefined });
        push({ type: "miss", actor: att.side, target: def.side, lead, result: `${wardName}で防いだ!`, ward: wardName, fx, n: opts.n, text: `${lead}……${def.name}は${wardName}で防いだ!` });
        if (wg && combo === 0) transformNow(def);
        return;
      }
      // v1.4.3:『護り手』はデビルアクスが暴発しない
      if (att.weapon.selfDamage && !hasSkill(att, def, "護り手") && rng.percent(Math.max(0, 20 - curStats(att, def).lck))) {
        const dealt = damageTo(att, att.weapon.might);
        push({ type: "self", actor: att.side, target: att.side, damage: dealt, text: `${att.name}の${att.weapon.name}が暴発!自分に${dealt}ダメージ` });
        return;
      }
      // 当たったときの麻痺(衝撃・トロン・〇〇の大剣)。女神の加護で0ダメージでも当たれば判定する
      const paralyzeRoll = (shock) => {
        // v1.6.4:『衝撃』の追加効果。当たったとき、幸運÷2の確率で相手を麻痺させる(次のラウンドの終わりまで、スキルが働かない)
        // v1.9.3:幸運÷2 → 幸運の確率(ガトー指示)
        if (shock && def.hp > 0 && !def.paralysis && rng.percent(heavenRate(att, curStats(att, def).lck)) && !earthWard(def, att)) { // v2.1.1:天の恵み
          def.paralysis = { round };
          def.rageSet = {}; def.rageOn = false;
          push({ type: "paralyze", actor: att.side, target: def.side, forecast: fc(), text: `${def.name}は麻痺した!スキルが働かない` });
        }
        // v1.9.6:トロン・〇〇の大剣。当たったとき、技の確率で相手を麻痺させる(衝撃の麻痺と同じ。ダメージ0でも当たれば)
        if (att.weapon.paralyzeOnHit && def.hp > 0 && !def.paralysis && rng.percent(curStats(att, def).skl) && !earthWard(def, att)) {
          def.paralysis = { round };
          def.rageSet = {}; def.rageOn = false;
          push({ type: "paralyze", actor: att.side, target: def.side, byWeapon: att.weapon.name, forecast: fc(), text: `${att.weapon.name}の効果!${def.name}は麻痺した!スキルが働かない` });
        }
        // v2.1.8:『元素奥義』雷。当たったとき、技の確率で相手を麻痺させる
        if (elemArt(att, def, "雷") && def.hp > 0 && !def.paralysis && rng.percent(heavenRate(att, curStats(att, def).skl)) && !earthWard(def, att)) {
          def.paralysis = { round };
          def.rageSet = {}; def.rageOn = false;
          skillUp(att, "元素奥義", "雷の力");
          push({ type: "paralyze", actor: att.side, target: def.side, forecast: fc(), text: `${def.name}は麻痺した!スキルが働かない` });
        }
      };
      // 『女神の加護』(v1.3.4):ダメージを受けない(最初の1回だけ発動の演出を出す)
      // v1.9.8:女神の加護の相手にも『衝撃』は発動し、衝撃・トロン・大剣の麻痺が入る(前はここで終わり、麻痺させられなかった)
      if (goddessGuards(def, att)) {
        const gShock = hasSkill(att, def, "衝撃") && sklRoll(att, def, "衝撃");
        if (gShock) skillUp(att, "衝撃", "速さを乗せた一撃");
        if (!def.goddessShown) { def.goddessShown = true; skillUp(def, goddessName(def, att), "ダメージを無効にした", { guardFor: att.side }); }
        const result = `${def.name}にダメージを与えられない!`;
        push({ type: "hit", actor: att.side, target: def.side, damage: 0, dealt: 0, crit: false, guarded: true, lead, result, fx, n: opts.n, text: `${lead}${result}` });
        paralyzeRoll(gShock);
        return;
      }
      // v1.4.3:『護り手』を持つ相手には瞬殺が効かない
      // v1.9.0:EXTRA PLUS のアイクには瞬殺が効かない(見えない効果)
      if (hasSkill(att, def, "瞬殺") && !hasSkill(def, att, "護り手") && !(def.char && def.char.noInstantKill) && rateRoll(att, Math.floor(curStats(att, def).skl / 2) + ougiPlus(att, def, "瞬殺"))) {
        skillUp(att, "瞬殺");
        const dealt = damageTo(def, deathLine(att, def, mercy(att, def, def.hp))); // v2.0.3:死線
        push({ type: "hit", actor: att.side, target: def.side, damage: dealt, crit: true, instantKill: true, lead, result: `${def.name}は一撃で倒された!`, text: `${lead}${def.name}は一撃で倒された!` });
        return;
      }

      const isCrit = rng.int(0, 99) < c.crit;
      let atk = c.atk;
      let defense = c.defense;
      let hitFx = fx;
      if (opts.luna || (hasSkill(att, def, "月光") && sklRoll(att, def, "月光"))) {
        defense = Math.floor(defense / 2);
        if (!opts.luna) { skillUp(att, "月光", "相手の防御が半分に", { fx: "luna" }); hitFx = "luna"; }
      }
      // v1.6.4:『陽光』相手の魔防を半分にし、与えたダメージの半分を自分が回復する
      let sunlight = false;
      if (att.weapon.isMagic && hasSkill(att, def, "陽光") && sklRoll(att, def, "陽光")) {
        defense = Math.floor(defense / 2);
        sunlight = true;
        skillUp(att, "陽光", "相手の魔防が半分に");
      }
      // v1.6.3:『鳴動』は確定(攻撃力は calc で足してある)。発動の演出は最初の1回だけ
      if (c.rumble && !att.rumbleShown) {
        att.rumbleShown = true;
        skillUp(att, "鳴動", `体格${c.rumble}を攻撃力に`);
      }
      // 『衝撃』(v1.4.3:守備→速さ):速さの値を攻撃力に加える
      let shock = false;
      if (hasSkill(att, def, "衝撃") && sklRoll(att, def, "衝撃")) {
        atk += Math.min(C.impact.maxSpd, curStats(att, def).spd); // v2.0.7:速さは15まで
        shock = true;
        skillUp(att, "衝撃", "速さを乗せた一撃");
      }
      let damage = finalDamage(atk, defense, c, isCrit); if (YSH()) damage = YSH().damage(att, def, damage, isCrit);
      if (charged) damage = Math.floor(damage * C.crouch.rate); // v2.0.3:雌伏
      // v2.0.7:アーケードの装備品『ラグズガード』(ベオク)。ラグズから受けるダメージを半分に
      if (def.char && def.char.laguzGuard && (att.laguz || (att.char && att.char.race === "ラグズ"))) damage = Math.floor(damage / 2);
      if (opts.half) damage = Math.floor(damage / 2);
      damage = Math.max(damage, effFloor(c)); // v2.1.2:半分にする効果のあとも特効の最低6ダメージ(祈り・手加減・死線はこのあと)
      if (damage >= def.hp && def.hp > 0 && hasSkill(def, att, "祈り")) {
        // v1.6.1:アイクモードのアイクの祈りは「幸運%でHPが1残る」(発動しなければそのまま)
        if (def.char && def.char.ike) {
          if (rng.percent(heavenRate(def, curStats(def, att).lck))) { damage = def.hp - 1; skillUp(def, "祈り", "HPが1残った", { guardFor: att.side }); }
        } else {
          damage = Math.floor(damage / 2);
          skillUp(def, "祈り", "ダメージが半分に", { guardFor: att.side });
        }
      }
      // v1.8.6:『杖』の混乱。混乱している間は、50%の確率で神官に与えるダメージを自分が受ける
      if (att.confusion && att.confusion.by === def.side && rng.percent(C.staff.confusePercent)) {
        const self = damageTo(att, damage);
        push({ type: "self", actor: att.side, target: att.side, damage: self, confused: true, lead, text: `${lead}${att.name}は混乱している!自分に${self}ダメージ` });
        hurtGauge(att, self);
        return;
      }
      damage = mercy(att, def, damage);
      damage = deathLine(att, def, damage); // v2.0.3
      const dealt = damageTo(def, damage);
      // v1.9.3:『キャンセル』はダメージを与えたときだけ(発動の記録は当たりの記録の前。アニメではその1撃が届いた瞬間に帯)
      if (dealt > 0 && def.hp > 0) cancelRoll();
      // v1.3.3:HPが0になる攻撃でも、表示は本来与えるダメージ(dealt は実際に減ったHP)
      const result = `${c.effective ? "特効!" : ""}${def.name}に${damage}ダメージ!`;
      push({
        type: "hit", actor: att.side, target: def.side, damage, dealt, crit: isCrit, effective: c.effective,
        lead, result, fx: hitFx, n: opts.n, text: `${lead}${isCrit ? "必殺の一撃!" : ""}${result}`,
      });
      hurtGauge(def, dealt); // 化身するならダメージの後に出す
      // v2.1.8:『千里眼』(ラグズ専用)攻撃が当たったとき化身ゲージ+2
      if (att.hp > 0 && farSight(att, def) && gainGauge(att, C.farSight.gauge)) { push({ type: "gauge", actor: att.side, quiet: true, text: `千里眼!${att.name}の化身ゲージ+${C.farSight.gauge}(${att.laguz.gauge})` }); if (combo === 0) transformNow(att); }
      mindRoll(att, def); // v2.0.7:精神攻撃
      stealRoll(att, def); // v2.1.1:盗む

      // v1.5.0:『ぶちかまし』体格×1.5の確率で、通常の攻撃のあとに、体格の数値のダメージを別に与える
      if (def.hp > 0 && hasSkill(att, def, "ぶちかまし") && rateRoll(att, Math.floor(curStats(att, def).con * C.bodySlam.chanceRate))) {
        const con = curStats(att, def).con;
        skillUp(att, "ぶちかまし", `体格${con}の追加ダメージ`);
        const slam = damageTo(def, deathLine(att, def, mercy(att, def, con))); // v2.0.3:死線
        const res2 = `${def.name}に${con}ダメージ!`;
        push({ type: "hit", actor: att.side, target: def.side, damage: con, dealt: slam, bodySlam: true, lead: "ぶちかまし!", result: res2, text: `ぶちかまし!${res2}` });
        hurtGauge(def, slam);
        // v2.1.8:『ぶちかまし』の追加効果で混乱(杖の混乱と同じ。1ラウンド、50%の確率でぶちかましの持ち主に与えるダメージを自分が受ける。ガトー指示)
        if (def.hp > 0 && !def.confusion && !earthWard(def, att)) {
          def.confusion = { turns: C.staff.confuseTurns, round, by: att.side };
          push({ type: "status-add", actor: att.side, target: def.side, ailment: "混乱", forecast: fc(), text: `${def.name}は混乱した!(${C.staff.confuseTurns}ラウンド)` });
        }
      }

      // v1.4.4:手斧・手槍系。ダメージを与えると相手の速さ-1(戦闘中ずっと続き、重なる。護り手・安定は受けない)
      const spdDown = att.weapon.spdDownOnHit;
      if (spdDown && dealt > 0 && def.hp > 0 && !resistsDown(def, att) && curStats(def, att).spd > 0) {
        def.debuff.spd = (def.debuff.spd || 0) - spdDown;
        push({ type: "spd-down", actor: att.side, target: def.side, amount: spdDown, forecast: fc(), text: `${def.name}の速さ-${spdDown}` });
      }

      // v1.9.5:ライト・シャイン。当てると、その戦闘のあいだ相手の命中-5(ガトー指示で重なる。安定は受けない。地の祝福はラウンドの始めに戻す)
      const hd = att.weapon.hitDownOnHit;
      if (hd && def.hp > 0 && !resistsDown(def, att)) {
        def.hitDown = (def.hitDown || 0) + hd;
        push({ type: "spd-down", actor: att.side, target: def.side, amount: hd, label: `命中-${hd}`, forecast: fc(), text: `${att.weapon.name}の効果!${def.name}の命中-${hd}(合計-${def.hitDown})` });
      }

      // v1.6.5:長弓・蛇毒のナイフ・バルフレチェ。当てると、相手のHP・体格以外の能力をランダムに下げる
      //   (違う能力を count 個、amount ずつ。戦闘中ずっと続き、重なる。護り手・安定は受けない。地の祝福はラウンドの始めに戻す)
      const sd = att.weapon.statDown;
      if (sd && def.hp > 0 && !resistsDown(def, att)) {
        const pool = DB.STAT_KEYS.filter((k) => k !== "hp");
        const picked = [];
        for (let i = 0; i < sd.count && pool.length; i++) picked.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
        for (const k of picked) def.debuff[k] = (def.debuff[k] || 0) - sd.amount;
        const label = picked.map((k) => `${DB.STAT_LABELS[k]}-${sd.amount}`).join("・");
        push({ type: "spd-down", actor: att.side, target: def.side, amount: sd.amount, stats: picked, label, forecast: fc(), text: `${att.weapon.name}の効果!${def.name}の${label}` });
      }

      // 吸収(リザイア・ルーンソード・太陽)。v1.6.3:『太陽』は攻撃の前に発動(strikeSet で opts.sol)
      const drain = att.weapon.drain || opts.sol;
      if (drain && dealt > 0 && att.hp > 0) {
        const h = heal(att, dealt);
        if (h > 0) push({ type: "heal", actor: att.side, target: att.side, amount: h, fx: opts.sol ? fx || "sol" : null, forecast: fc(), text: `${att.name}はHPを${h}回復` });
      }
      // v2.0.4:ラグズの武器の錬成の特殊効果(当てたとき)。化身ゲージ+1(化身中も。ずっと化身のときは除く)・HP5回復
      const mfx = att.weapon.markFx, LFX = C.laguzForge && C.laguzForge.fx;
      if (mfx === "heal" && LFX && att.hp > 0) {
        const h = heal(att, LFX.heal.hp);
        if (h > 0) push({ type: "heal", actor: att.side, target: att.side, amount: h, forecast: fc(), text: `${att.weapon.name}(錬成)の効果!${att.name}はHPを${h}回復` });
      }
      if (mfx === "gauge" && LFX && att.laguz && att.hp > 0 && !att.laguz.fixed && att.laguz.gauge < C.laguzGauge.max) {
        const g0 = att.laguz.gauge;
        att.laguz.gauge = Math.min(C.laguzGauge.max, att.laguz.gauge + LFX.gauge.gauge * wildMul(att)); // v2.0.6:野生の血
        push({ type: "gauge", actor: att.side, text: `${att.weapon.name}(錬成)の効果!${att.name}の化身ゲージ+${att.laguz.gauge - g0}(${att.laguz.gauge})` });
        if (combo === 0) transformNow(att);
      }
      // v1.6.4:『陽光』与えたダメージの半分を回復
      if (sunlight && dealt > 0 && att.hp > 0) {
        const h = heal(att, Math.floor(dealt / 2));
        if (h > 0) push({ type: "heal", actor: att.side, target: att.side, amount: h, forecast: fc(), text: `${att.name}はHPを${h}回復` });
      }
      // ポイズン・燃焼(v1.6.4:『地の祝福』は状態異常を受けない)
      if (att.weapon.status && def.hp > 0 && !earthWard(def, att)) {
        const already = def.status && def.status.name === att.weapon.status;
        // v1.7.4:3on3(oneRound)は4ラウンド続く(ほかのモードは2ラウンド)
        def.status = { name: att.weapon.status, turns: opts_.oneRound ? (C.team && C.team.statusTurns) || C.statusEffect.turns : C.statusEffect.turns }; // かかっていたら効果時間を延ばす
        if (!already) push({ type: "status-add", actor: att.side, target: def.side, text: `${def.name}は${att.weapon.status}状態になった` });
      }
      // 『狙撃』の睡眠(v1.3.4):技÷2の確率。眠っている間は攻撃できず、回避0
      if (def.hp > 0 && !def.sleep && hasSkill(att, def, "狙撃") && rateRoll(att, Math.floor(curStats(att, def).skl / C.sleep.chanceDiv)) && !earthWard(def, att)) {
        def.sleep = { turns: C.sleep.turns, round };
        skillUp(att, "狙撃", "相手を眠らせた");
        push({ type: "sleep", actor: att.side, target: def.side, forecast: fc(), text: `${def.name}は眠ってしまった!` });
      }
      paralyzeRoll(shock);
      // 『武器破壊』(v1.3.4):技÷2の確率。ラグズの武器は対象外
      if (def.hp > 0 && !def.broken && def.weapon.category !== "laguz" && hasSkill(att, def, "武器破壊") && rateRoll(att, Math.floor(curStats(att, def).skl / C.weaponBreak.chanceDiv))) {
        const name = def.weapon.name;
        breakWeapon(def);
        skillUp(att, "武器破壊", `${name}を破壊した`);
        push({ type: "break", actor: att.side, target: def.side, forecast: fc(), text: `${def.name}の${name}は威力が半分になり、効果を失った!` });
      }
      // カウンター
      if (dealt > 0 && def.hp > 0 && hasSkill(def, att, "カウンター") && !goddessGuards(att, def) && sklRoll(def, att, "カウンター")) {
        skillUp(def, "カウンター");
        const backDamage = Math.floor(dealt * C.counterRate); // v1.4.3:半分→75%
        const back = damageTo(att, deathLine(def, att, mercy(def, att, backDamage))); // v2.0.3:死線
        push({ type: "hit", actor: def.side, target: att.side, damage: backDamage, dealt: back, lead: "カウンター!", result: `${att.name}に${backDamage}ダメージ!`, text: `カウンター!${att.name}に${backDamage}ダメージ!` });
        hurtGauge(att, back);
      }
    }

    // 「攻撃」1回ぶん(勇者武器なら2連続、スキル『流星』『天空』など)
    function strikeSet(att, def) {
      // v1.8.6:『疾風の刃』(奥義)。技の確率で発動し、この攻撃(流星・天空ならその全部)は相手の魔防で計算し、飛行系に特効
      //   (v1.8.5までは、攻撃のあとに追加の魔法攻撃)
      const gale = hasSkill(att, def, "疾風の刃") && sklRoll(att, def, "疾風の刃");
      if (gale) skillUp(att, "疾風の刃", "魔防で計算・飛行系に特効");
      const g = gale ? { gale: true } : {};
      // v1.6.4:演出用に fx(meteor / aether / sol / luna)と何撃目か(n)をイベントに入れる
      if (hasSkill(att, def, "流星") && sklRoll(att, def, "流星")) {
        skillUp(att, "流星", "5回連続攻撃", { fx: "meteor" });
        comboStart();
        for (let i = 0; i < 5 && !dead(); i++) strike(att, def, { ...g, half: true, label: `流星${i + 1}撃目`, fx: "meteor", n: i + 1 });
        comboEnd();
        return;
      }
      if (hasSkill(att, def, "天空") && sklRoll(att, def, "天空")) {
        skillUp(att, "天空", "", { fx: "aether" });
        comboStart();
        strike(att, def, { ...g, sol: true, label: "太陽の一撃", fx: "aether", n: 1 });
        if (!dead()) strike(att, def, { ...g, luna: true, label: "月光の一撃", fx: "aether", n: 2 });
        comboEnd();
        return;
      }
      // v1.6.3:『太陽』は攻撃の前に発動(当たれば、与えたダメージ分回復)
      if (hasSkill(att, def, "太陽") && sklRoll(att, def, "太陽")) {
        skillUp(att, "太陽", "与えたダメージ分回復する", { fx: "sol" });
        strike(att, def, { ...g, sol: true, label: "太陽の一撃", fx: "sol" });
      } else strike(att, def, gale ? { gale: true, label: "疾風の刃" } : {});
    }


    function attack(att, def) {
      if (dead()) return;
      if (att.sleep) {
        push({ type: "asleep", actor: att.side, text: `${att.name}は眠っていて動けない!` });
        return;
      }
      // v1.9.6:援軍が倒れて交代したラウンドは、交代したキャラは攻撃に加われない(次のラウンドから)
      if (att.swappedRound === round) return;
      // v2.0.3:『雌伏』発動したラウンドは攻撃しない(追撃・再行動も)。知らせは1ラウンドに1回
      if (att.crouchRound === round) {
        if (att.crouchShown !== round) { att.crouchShown = round; push({ type: "crouch", actor: att.side, text: `${att.name}は力を溜めている……` }); }
        return;
      }
      // v2.0.2:キャンセルの持ち主(相手)が麻痺していたら、残っていた無効は消える(麻痺の前に発動した分も働かない)
      // v2.1.7:キャンセルが発動したラウンドは、そのラウンドの攻撃(追撃・再行動も)をすべて無効にする。次のラウンドには持ちこさない。
      //   援軍・分身と入れかわっても、その側は攻撃できない(cancelRound は側ごと)
      if (cancelRound[att.side] === round && other(att).paralysis) cancelRound[att.side] = 0;
      if (cancelRound[att.side] === round) {
        push({ type: "cancel", actor: att.side, text: `${att.name}の攻撃は無効にされた!` });
        return;
      }
      // v1.8.6:『杖』の沈黙。魔法の武器では攻撃できない
      if (att.silence && att.weapon.isMagic) {
        push({ type: "silenced", actor: att.side, text: `${att.name}は沈黙していて魔法が使えない!` });
        return;
      }
      // v1.6.4:『影』は1撃ごとに判定(strike)。『キャンセル』も1撃ごとに判定(strike)
      const reps = att.weapon.brave ? 2 : 1;
      for (let i = 0; i < reps && !dead(); i++) strikeSet(att, def);
      if (!dead() && hasSkill(att, def, "連続") && sklRoll(att, def, "連続")) {
        skillUp(att, "連続", "もう一度攻撃");
        comboStart();
        for (let i = 0; i < reps && !dead(); i++) strikeSet(att, def);
        comboEnd();
      }
    }

    let first = null;
    let firstR1 = null;
    let round = 0;
    const cancelRound = { left: 0, right: 0 }; // v2.1.7:『キャンセル』が発動したラウンド(側ごと)
    // v1.6.1:opts.maxRounds(アイクモードの漆黒の騎士はラウンド1だけ)
    let maxRounds = opts.maxRounds || C.maxRounds;
    // v1.7.0:3on3。1ラウンドずつ進める。opts.round0:これまでのラウンド数 / opts.oneRound:1ラウンドだけ /
    //   opts.firstR1Side:ラウンド1の先攻の側(先攻・後攻の交互に使う)/ opts.bench:{ left: [控え], right: [控え] }
    if (opts.oneRound) { round = opts.round0 || 0; maxRounds = round + 1; }
    if (opts.firstR1Side) firstR1 = units[opts.firstR1Side];
    const bench = opts.bench || { left: [], right: [] };
    let drawText = opts.drawText || `${maxRounds}ラウンドで決着がつかず、引き分け`;
    let quietRounds = 0;
    // v1.6.2:変身(phase2)。HPが0になったユニットが phase2 を持っていれば、別の姿で全回復して次のラウンドへ
    // v1.6.3:援軍が倒れた → 自分(援軍を呼んだキャラ)に戻る
    // v1.6.7:倒れたその場で交代し、そのラウンドの残りの攻撃(自分の側の攻撃・追撃)を自分が行う。
    //   ラウンドの制限は延ばさない(11体目の漆黒の騎士はラウンド1で終わる)。ラウンドの終わりの化身ゲージなどもふつうに進む
    // v2.1.6:分身・援軍(代わりに戦うキャラ)が麻痺したら、裏にいる本体のスキル(回復・守護方陣など)も、そのラウンドの終わりまで働かない(ガトー指示)
    const ownerPara = () => {
      for (const u of [left, right]) if (u.returnTo && u.paralysis && !u.returnTo.paralysis) u.returnTo.paralysis = { round: u.paralysis.round };
    };
    const swapBack = () => {
      const r = [left, right].find((x) => x.hp <= 0 && x.returnTo);
      if (!r || other(r).hp <= 0) return false;
      const allyName = r.name;
      const owner = r.returnTo;
      const pz = r.paralysis; // v2.1.6:麻痺したまま倒れた分身・援軍のかわりに出た本体は、そのラウンドの終わりまで麻痺(スキルが働かない)
      for (const k of Object.keys(r)) delete r[k];
      Object.assign(r, owner);
      if (pz && !r.paralysis && r.hp > 0) r.paralysis = { round: pz.round };
      r.swappedRound = round; // v1.9.6:このラウンドは攻撃しない
      quietRounds = 0;
      push({ type: "swap", actor: r.side, back: true, forecast: fc(), text: `${allyName}は倒れた!${r.name}が戦う!(このラウンドは攻撃できない)` });
      if (r.laguz) push({ type: "gauge", actor: r.side, quiet: true, text: `${r.name}の化身ゲージ:${r.laguz.gauge}` });
      return true;
    };
    const phaseChange = () => {
      if (swapBack()) return true;
      const u = [left, right].find((x) => x.hp <= 0 && x.phase2);
      if (!u || other(u).hp <= 0) return false;
      const p = u.phase2;
      const nu = makeUnit(p, DB.weapons[p.weapon] ? p.weapon : (u.equip || u.weapon).id, u.side);
      const before = u.name;
      const ptext = (u.char && u.char.phaseText) || null; // v2.0.4:phaseText があればその文(ヴォルグランは「本気を出した」)
      Object.assign(u, {
        char: p, name: nu.name, className: nu.className, weapon: nu.weapon, equip: nu.equip, stats: nu.stats,
        maxHp: nu.maxHp, hp: nu.hp, elem: nu.elem, status: null, sleep: null, debuff: {}, roarStacks: 0,
        rageOn: false, broken: false, cancelNext: 0, phase2: null, mind: 0, // v2.0.7:精神攻撃のカウンターは新しい姿で0から
      });
      u.skill = p.skill !== undefined ? p.skill : u.skill;
      u.extraSkills = (p.extraSkills || u.extraSkills || []).slice();
      quietRounds = 0;
      push({ type: "phase2", actor: u.side, forecast: fc(), text: `${ptext || `${before}が真の姿を現した!`}(HP${u.hp})` });
      // v2.1.7:アシュナードが変身したあと、選んだ援軍(opts.ashAlly)が相手の代わりに戦う(『援軍』スキルと同じ。倒れたら元のキャラが戦う)
      const o = other(u);
      if (opts.ashAlly && !o.returnTo && o.hp > 0) {
        const ally = opts.ashAlly;
        const owner = { ...o, reinforced: true };
        const au = makeUnit(ally, ally.weapon, o.side);
        if (au.laguz) au.laguz.transformed = true;
        const name = o.name;
        Object.assign(o, {
          char: ally, name: au.name, className: au.className, weapon: au.weapon, equip: au.equip, stats: au.stats,
          maxHp: au.maxHp, hp: au.hp, elem: au.elem, bio: C.biorhythm[1], skill: ally.skill || null, extraSkills: (ally.extraSkills || []).slice(), status: null, sleep: null,
          debuff: {}, buff: {}, roarStacks: 0, rageOn: false, broken: false, cancelNext: 0, laguz: au.laguz, phase2: null, ys: null,
          returnTo: owner, reinforced: true, lateBloom: false, mercyUsed: false, rumbleShown: false, goddessShown: false,
          teamFearSelf: false, mind: 0, shackleMag: 0, potion: 0, potionStr: 0, transferDone: true, curseDone: true, elited: true, absorbBothShown: false,
          paralysis: null, swappedRound: 0,
        });
        push({ type: "swap", actor: o.side, char: ally, weaponId: ally.weapon, ashAlly: true, forecast: fc(), text: `${name}の援軍:${ally.name}が代わりに戦う!(HP${o.hp})` });
      }
      return true;
    };
    // v1.6.3:『手加減』のHP+3(最大HPと今のHP)。v1.6.4:+5
    for (const u of [left, right]) {
      if (!u.mercyHp && hasSkill(u, other(u), "手加減")) { u.mercyHp = true; u.maxHp += C.mercy.amount; u.hp += C.mercy.amount; }
    }
    // v1.6.4:援軍が戦っている間も、呼んだキャラ(控え)の化身ゲージ・スキルは見えないところで進む
    //   ラウンドの始め:化身ゲージ(ラウンド1は+4)・エリート(ラウンド1)・大器晩成(4ラウンド目)・空の祝福・回復
    //   ラウンドの終わり:化身ゲージ(化身中は-5、化身前は+4)
    // v1.9.6(下方):アーケードのイナ戦までは『エリート』でクラスチェンジしない
    const noElite = (u) => !!(u.char && u.char.noElite);
    const benchStart = (o, foe) => {
      if (round === 1 && o.laguz) roundOneStart(o);
      // v1.7.3:3on3(oneRound)の控えはここではクラスチェンジしない(出たラウンドに、見えるところでクラスチェンジ)
      // v1.9.6:援軍の控えは、ラウンドの始めごとに幸運の確率でクラスチェンジ(見えないところで)
      if (!o.laguz && !opts.oneRound && !o.elited && !noElite(o) && hasSkill(o, foe, "エリート") && DB.promotionOf(o.className) && rateRoll(o, curStats(o, foe).lck)) {
        o.elited = true; promote(o);
      }
      if (round >= C.lateBloomer.fromRound && !o.lateBloom && hasSkill(o, foe, "大器晩成")) {
        o.lateBloom = true; o.maxHp += C.lateBloomer.amount; o.hp += C.lateBloomer.amount;
      }
    };
    // v1.7.4:回復・空の祝福は戦闘の終わり(ラウンドの終わり)に回復する
    const benchEnd = (o, foe) => {
      if (hasSkill(o, foe, "回復")) heal(o, Math.floor(o.maxHp / 10));
      if (hasSkill(o, foe, "空の祝福")) heal(o, Math.floor(o.maxHp * C.skyBlessingPercent / 100));
      if (!o.laguz || o.laguz.fixed) return;
      if (o.laguz.transformed) {
        o.laguz.gauge = Math.max(0, o.laguz.gauge - gaugeDecay(o));
        if (o.laguz.gauge === 0) o.laguz.transformed = false;
      } else {
        gainGauge(o, C.laguzGauge.roundGain);
        transformIfFull(o);
      }
    };
    // v1.7.4:戦闘の終わりの回復(『回復』最大HPの10%・『空の祝福』最大HPの20%)。回復量は発動のイベントに直接入れる
    const endHeal = (u) => {
      if (YSH() && u.hp > 0) { const h = YSH().endHeal(u, other(u)); for (const t of YSH().take(u)) push({ type: "ys", actor: u.side, text: t }); if (h) { const hh = heal(u, h); if (hh) push({ type: "ys", actor: u.side, text: `${u.name}のマイスキル!HPを${hh}回復` }); } }
      for (const [name, pct] of [["回復", 10], ["空の祝福", C.skyBlessingPercent]]) {
        if (u.hp <= 0 || u.hp >= u.maxHp || !hasSkill(u, other(u), name)) continue;
        const amt = Math.floor(u.maxHp * pct / 100);
        // v2.0.8:相手の『呪癒』で変わるときは、先に回復のスキルを出してから呪癒(前は呪癒のあとに「HPを0回復」と出て、変わっていないように見えた)
        if (amt > 0 && cursedBy(u)) { skillUp(u, name, "……しかし回復の力が呪われた!"); heal(u, amt); continue; }
        const h = heal(u, amt);
        skillUp(u, name, `HPを${h}回復`, { heal: h });
      }
      // v1.9.4:『守護方陣』の地形効果。ラウンドの終わりに最大HPの10%回復(援軍・3on3の味方も)
      if (u.hp > 0 && u.hp < u.maxHp && !u.paralysis && fieldOf(u, other(u)).avoid && !fieldOf(u, other(u)).rock) { // v2.0.7:落石の地形効果は回復しない // v1.9.6:麻痺の間は地形の回復もなし
        const h = heal(u, Math.floor(u.maxHp * C.guardField.healPercent / 100));
        if (h > 0) push({ type: "skill", actor: u.side, skill: "守護方陣", field: true, heal: h, healFx: true, forecast: fc(), text: `守護方陣の地形効果!${u.name}のHPを${h}回復` });
      }
      // v2.1.8:『元素奥義』光。ラウンドの終わりに魔力の数値だけHP回復
      if (u.hp > 0 && u.hp < u.maxHp && elemArt(u, other(u), "光")) {
        const amt = curStats(u, other(u)).mag;
        if (amt > 0 && cursedBy(u)) { skillUp(u, "元素奥義", "光の力……しかし回復の力が呪われた!"); heal(u, amt); }
        else if (amt > 0) { const h = heal(u, amt); if (h > 0) skillUp(u, "元素奥義", `光の力でHPを${h}回復`, { heal: h, healFx: true, forecast: fc() }); }
      }
      // v1.9.4:『精神統一』ラウンドの終わりにHP3回復、体格以外のランダムな2つの能力値+1(戦闘中ずっと)
      if (u.hp > 0 && hasSkill(u, other(u), "精神統一")) {
        const keys = DB.STAT_KEYS.slice(), got = [];
        while (got.length < C.focus.stats && keys.length) got.push(keys.splice(rng.int(0, keys.length - 1), 1)[0]);
        u.buff = u.buff || {};
        for (const k of got) {
          if (k === "hp") { u.maxHp += C.focus.amount; u.hp += C.focus.amount; }
          else u.buff[k] = (u.buff[k] || 0) + C.focus.amount;
        }
        const h = heal(u, C.focus.heal);
        const up = got.map((k) => `${DB.STAT_LABELS[k]}+${C.focus.amount}`).join("・");
        skillUp(u, "精神統一", `${h ? `HPを${h}回復、` : ""}${up}`, { heal: h, buffText: up, forecast: fc() });
      }
    };
    // v2.0.6:『分身』が戦っている間、本体は裏でスキルが働く(援軍の控えより多く、発動も見せる)
    //   ラウンドの始め:エリート・大器晩成(benchStart)、咆哮(相手の力・魔力・速さを下げ、麻痺させる)
    //   ラウンドの終わり:回復・空の祝福・精神統一・マイスキルの回復(endHeal)、化身ゲージ
    //   本体のHPは見えないので、回復の数字は分身の上に出さない(behind)
    const behindMark = (from) => { for (let i = from; i < events.length; i++) { const e = events[i]; e.behind = true; delete e.heal; e.healFx = false; if (e.text) e.text = e.text.replace(/^(.+?)の/, "$1(本体)の"); } };
    const behindStart = (o, foe) => {
      const n0 = events.length;
      if (hasSkill(o, foe, "咆哮") && foe.roarStacks < C.roar.maxStacks && sklRoll(o, foe, "咆哮")) {
        if (resistsDown(foe, o)) {
          if (!foe.guardShown) { foe.guardShown = true; skillUp(o, "咆哮"); skillUp(foe, hasSkill(foe, o, "護り手") ? "護り手" : "安定", "能力が下がらない"); }
        } else {
          foe.roarStacks++;
          for (const k of C.roar.stats) foe.debuff[k] = (foe.debuff[k] || 0) - C.roar.amount;
          skillUp(o, "咆哮", `${foe.name}の力・魔力・速さ-${C.roar.amount}`, { target: foe.side, forecast: fc() });
        }
        if (foe.hp > 0 && !foe.paralysis && !earthWard(foe, o)) {
          foe.paralysis = { round };
          foe.rageSet = {}; foe.rageOn = false;
          push({ type: "paralyze", actor: o.side, target: foe.side, forecast: fc(), text: `${foe.name}は麻痺した!スキルが働かない` });
        }
      }
      for (let i = n0; i < events.length; i++) if (events[i].actor === o.side && events[i].type === "skill") { events[i].behind = true; events[i].text = events[i].text.replace(/^(.+?)の『/, "$1(本体)の『"); }
    };
    const behindEnd = (o) => {
      const n0 = events.length;
      if (o.hp > 0) endHeal(o);
      behindMark(n0);
      if (!o.laguz || o.laguz.fixed) return;
      if (o.laguz.transformed) {
        o.laguz.gauge = Math.max(0, o.laguz.gauge - gaugeDecay(o));
        if (o.laguz.gauge === 0) o.laguz.transformed = false;
      } else {
        gainGauge(o, C.laguzGauge.roundGain);
        transformIfFull(o);
      }
    };
    // v1.7.5:状態異常(ポイズン・燃焼)のダメージ。ラウンドの終わりに受ける(前はラウンドの始め)
    const slipDamage = (u) => {
      if (u.hp <= 0 || !u.status) return;
      if (goddessGuards(u, other(u))) return; // 女神の加護:継続ダメージも受けない
      const dmg = Math.max(1, Math.floor(u.maxHp * (C.statusEffect.percent[u.status.name] || 8) / 100)) * (YSH() ? YSH().slipMul(u) : 1);
      const dealt = damageTo(u, dmg);
      push({ type: "status", target: u.side, damage: dealt, text: `${u.status.name}の効果!${u.name}に${dealt}ダメージ` });
      if (instinct(u) && transformIfFull(u)) pushTransform(u); // v2.0.6:獣の本能
      u.status.turns--;
      if (u.status.turns <= 0) u.status = null;
    };
    // v1.7.4:3on3の援軍。前のラウンドから残っている援軍(allyState)は、ラウンドの始めにまた代わりに戦う
    const bringAlly = (u) => {
      const a = u.allyState;
      if (!a || a.hp <= 0) return false;
      const owner = { ...u, allyState: null };
      const keep = { side: u.side, teamFear: u.teamFear };
      for (const k of Object.keys(u)) delete u[k];
      Object.assign(u, a, keep, { returnTo: owner });
      push({ type: "swap", actor: u.side, char: u.char, weaponId: (u.equip || u.weapon).id, ally: true, clone: !!u.clone, forecast: fc(), text: u.clone ? `${owner.name}の分身が代わりに戦う!(HP${u.hp})` : `${owner.name}の援軍:${u.className}の${u.name}が代わりに戦う!(HP${u.hp})` });
      return true;
    };
    for (;;) {
    while (!dead() && round < maxRounds) {
      round++;
      // 先攻の決定
      const lp = hasPriority(left, right), rp = hasPriority(right, left);
      let reason = "";
      if (round === 1) {
        const d = opts.firstSide ? { side: opts.firstSide, reason: opts.firstReason || "" } : decideFirst(left, right, rng);
        if (opts.alwaysFirst) { d.side = opts.alwaysFirst; d.reason = opts.firstReason || ""; } // v2.1.7:闘技場(連戦)はいつも自分が先攻
        first = units[d.side];
        reason = d.reason;
        firstR1 = first;
      } else if (opts.alwaysFirst) { first = units[opts.alwaysFirst]; reason = "(いつも先攻)"; }
      else if (lp && !rp) { first = left; reason = priorityReason(left); }
      else if (rp && !lp) { first = right; reason = priorityReason(right); }
      else if (lp && rp) { first = rng.next() < 0.5 ? left : right; reason = "(先攻効果が重なったためランダム)"; }
      else {
        // v1.3.4:R1の先攻側(A)、R2はもう一方(B)、以後交互(A,B,A,B…)
        first = round % 2 === 1 ? firstR1 : other(firstR1);
      }
      const second = other(first); if (YSH()) YSH().roundStart(round, first, second);
      first.roundNo = round; second.roundNo = round; // v2.1.7:ラウンドの始めの予測(迅雷の×2)もそのラウンドで
      push({ type: "round", round, first: first.side, text: `── ラウンド${round} ── ${first.name}の先攻${reason}` });
      // v2.0.2:ラウンドの始めのマイスキル(特殊)の文は、その場で出す(前は次の攻撃まで残り、麻痺したあとに出ることがあった)
      if (YSH() && YSH().take) for (const u of [first, second]) for (const t of YSH().take(u)) push({ type: "ys", actor: u.side, text: t });

      // v1.6.3:『援軍』開幕にペガサスナイト(5%でファルコンナイト)が参戦し、代わりに戦う
      // v1.7.4:3on3(oneRound)は、はじめて出たラウンドに参戦し、倒れるまで次のラウンドも代わりに戦う
      if (opts.oneRound) for (const u of [first, second]) bringAlly(u);
      // v1.9.4:開幕に発動するオリジナルスキル。優先度の高い順(守護方陣+2 → 属性吸収+1 → 援軍・エリートなど)
      if (round === 1 || opts.oneRound || opts.newPair) {
        for (const u of [first, second]) {
          if (dead() || u.guardField || !hasSkill(u, other(u), "守護方陣")) continue;
          u.guardField = true;
          for (const o of bench[u.side] || []) o.guardField = true; // 3on3の味方にも(全ての勝敗が付くまで)
          skillUp(u, "守護方陣", `味方に地形効果(防御+${C.guardField.defense}・回避+${C.guardField.avoid}・ラウンドの終わりにHP${C.guardField.healPercent}%回復)`, { forecast: fc() });
        }
        // v2.1.8:『絶好調』バイオリズムがいつも好調(さらに命中・回避・必殺+5)。『元素奥義』は働く属性を知らせる
        for (const u of [first, second]) {
          const foe = other(u);
          if (dead()) break;
          if (hasSkill(u, foe, "絶好調") && !u.goodFormShown) {
            u.goodFormShown = true; u.bio = C.biorhythm.find((x) => x.name === "好調");
            skillUp(u, "絶好調", `バイオリズムが好調に(さらに命中・回避・必殺+${C.goodForm.hit})`, { forecast: fc() });
          }
          const arts = elemArts(u, foe);
          if (arts.length && u.elemArtFoe !== foe.char) {
            u.elemArtFoe = foe.char;
            skillUp(u, "元素奥義", `${arts.join("・")}の力が宿った`, { forecast: fc() });
          }
        }
        // v2.0.7:『落石』開幕に発動し、自分に地形効果(防御+1・回避+10)
        for (const u of [first, second]) {
          if (dead() || u.rockField || !hasSkill(u, other(u), "落石")) continue;
          u.rockField = true;
          skillUp(u, "落石", `地形効果(防御+${C.rockfall.defense}・回避+${C.rockfall.avoid})。ラウンドの終わりに落石が起きる`, { forecast: fc() });
        }
        // v2.0.7:『転写』選んだ武器の効果を装備している武器に写す
        for (const u of [first, second]) {
          if (dead() || u.transferDone || !hasSkill(u, other(u), "転写")) continue;
          const src = applyTransfer(u);
          if (src) skillUp(u, "転写", `${src.name}の効果を${u.weapon.name}に写した`, { forecast: fc(), transferWeapon: u.weapon }); // v2.1.1:画面の武器の欄も書きかえる
        }
        for (const u of [first, second]) {
          const foe = other(u);
          if (!dead() && absorbBoth(u, foe) && u === first && !u.absorbBothShown) { // v2.1.1:お互いの属性が無効
            u.absorbBothShown = true; foe.absorbBothShown = true;
            skillUp(u, "属性吸収", "お互いの属性吸収がぶつかり、お互いの属性が無効になった", { target: foe.side, forecast: fc() });
            continue;
          }
          if (dead() || !absorbOn(u, foe) || u.absorbFoe === foe.char) continue;
          u.absorbFoe = foe.char;
          skillUp(u, "属性吸収", `${foe.name}の${elementsOf(foe.char).join("・")}属性を吸収!`, { target: foe.side, forecast: fc() });
        }
      }
      if (round === 1 || opts.oneRound) {
        for (const u of [first, second]) {
          if (u.returnTo || !hasSkill(u, other(u), "援軍") || u.reinforced) continue;
          // v1.7.4:相手のレベルが Lv15 より低ければ、ペガサスナイトは相手のレベルで出る
          const ally = reinforcementChar(rng, foeLevelOf(other(u)));
          const owner = { ...u, reinforced: true };
          const au = makeUnit(ally, ally.weapon, u.side);
          const name = u.name;
          skillUp(u, "援軍", `${ally.className}の${ally.name}が参戦!`);
          Object.assign(u, {
            char: ally, name: au.name, className: au.className, weapon: au.weapon, equip: au.equip, stats: au.stats,
            maxHp: au.maxHp, hp: au.hp, elem: au.elem, bio: C.biorhythm[1], skill: null, extraSkills: [], status: null, sleep: null,
            debuff: {}, roarStacks: 0, rageOn: false, broken: false, cancelNext: 0, laguz: null, phase2: null,
            returnTo: owner, reinforced: true, lateBloom: false, mercyUsed: false, rumbleShown: false, goddessShown: false,
            teamFearSelf: false, // v2.0.2:援軍は恐怖の持ち主ではない(控えに回った呼んだキャラの恐怖は働く)
            mind: 0, shackleMag: 0, potion: 0, potionStr: 0, transferDone: true, curseDone: true, // v2.0.7 v2.0.8:闘志の薬
          });
          push({ type: "swap", actor: u.side, char: ally, weaponId: ally.weapon, forecast: fc(), text: `${name}の援軍:${ally.className}の${ally.name}(Lv${ally.level})が代わりに戦う!` });
        }
        // v2.0.6:『分身』開幕に自分のHPを半分にして、同じ能力値・武器の分身(スキルなし)を出す。分身が代わりに戦い、
        //   本体は裏でスキルが働く(cloneBehind)。分身が倒れたら本体が戦う(援軍と同じ。そのラウンドは攻撃できない)
        for (const u of [first, second]) {
          if (dead() || u.returnTo || u.reinforced || u.cloned || u.hp < 2 || !hasSkill(u, other(u), "分身")) continue;
          const name = u.name;
          const half = Math.floor(u.hp * C.clone.hpRate);
          skillUp(u, "分身", `HPを半分にして分身を出した!`);
          u.hp -= half;
          const owner = { ...u, reinforced: true, cloned: true };
          const cc = cloneChar(u);
          const cu = makeUnit(cc, (u.equip || u.weapon).id, u.side);
          Object.assign(u, {
            char: cc, name: cc.name, className: cu.className, weapon: cu.weapon, equip: cu.equip, stats: cu.stats,
            maxHp: owner.maxHp, hp: half, elem: cu.elem, skill: null, extraSkills: [], ys: null, status: null, sleep: null,
            debuff: {}, buff: {}, roarStacks: 0, rageOn: false, broken: false, cancelNext: 0, laguz: cu.laguz, phase2: null,
            returnTo: owner, reinforced: true, cloned: true, clone: true, lateBloom: false, mercyUsed: false, mercyHp: true, rumbleShown: false, goddessShown: false,
            elited: true, alchemyDone: true, charge: null, deathLine: false, deathLineUsed: true, roarStoneUsed: true, holy: owner.holy,
            teamFearSelf: false, mind: 0, transferDone: true, curseDone: true, // v2.0.7
          });
          push({ type: "swap", actor: u.side, char: cc, weaponId: (cu.equip || cu.weapon).id, clone: true, forecast: fc(), text: `${name}の分身が代わりに戦う!(HP${half}。本体はHP${owner.hp}で裏に下がる)` });
        }
      }
      const hpBefore = left.hp + right.hp;

      // v1.4.5:『エリート』開幕に上級職へクラスチェンジ(Lv1)。v1.6.4:援軍が戦っている間は、控えのキャラが見えないところでクラスチェンジ
      ownerPara(); // v2.1.6
      for (const u of [first, second]) if (u.returnTo) benchStart(u.returnTo, other(u));
      for (const u of [first, second]) if (u.clone && u.returnTo && !dead()) behindStart(u.returnTo, other(u)); // v2.0.6:分身の本体
      // v1.7.0:3on3の控えのキャラも、見えないところで進む(援軍の控えと同じ)
      for (const side of ["left", "right"]) for (const o of bench[side] || []) if (o.hp > 0) benchStart(o, units[side === "left" ? "right" : "left"]);
      // v1.7.3:3on3(oneRound)では、ラウンド1だけでなく、はじめて出たラウンド(受け継いだときは次に出たラウンド)にクラスチェンジ
      //   (前は全体のラウンド1しか見ていなかったので、2ラウンド目から出たキャラ・受け継いだキャラが発動しなかった)
      // v1.9.6:『エリート』は開幕ではなく、ラウンドの始めごとに幸運の確率でクラスチェンジ(1回だけ)
      for (const u of [first, second]) {
        if (dead() || u.laguz || u.elited || noElite(u) || !hasSkill(u, other(u), "エリート") || !DB.promotionOf(u.className)) continue;
        if (!rateRoll(u, curStats(u, other(u)).lck)) continue;
        u.elited = true;
        const p = promote(u);
        if (p) skillUp(u, "エリート", `${p.to}(Lv1)にクラスチェンジ!`, { elite: p, forecast: fc() });
      }
      // v2.1.1:『幽体』ラウンドの始めに幸運%で、自分と相手のHP・最大HP・スキルを入れ替える(1試合1回。ガトー指示)
      //   相手のHPが自分より低いときは発動しない。戦闘が終わると最大HP・スキルは元に戻る(HPはそのとき残っている分。最大HPまで)
      //   援軍・分身が戦っているときは発動しない
      for (const u of [first, second]) {
        const foe = other(u);
        if (dead() || u.ghostDone || foe.ghostDone || u.returnTo || foe.returnTo || foe.hp < u.hp || !hasSkill(u, foe, "幽体")) continue;
        if (!rateRoll(u, curStats(u, foe).lck)) continue;
        for (const x of [u, foe]) { x.ghostDone = true; x.ghostOrig = { skill: x.skill, extraSkills: (x.extraSkills || []).slice(), maxHp: x.maxHp }; }
        const sk = [u.skill, u.extraSkills], hp = u.hp, mx = u.maxHp;
        u.skill = foe.skill; u.extraSkills = (foe.extraSkills || []).slice(); foe.skill = sk[0]; foe.extraSkills = (sk[1] || []).slice();
        u.hp = foe.hp; u.maxHp = foe.maxHp; foe.hp = hp; foe.maxHp = mx;
        u.rageSet = {}; foe.rageSet = {};
        const set = (x) => ({ side: x.side, name: x.name, set: true, skill: x.skill, extraSkills: x.extraSkills.slice() });
        skillUp(u, "幽体", `${foe.name}とHP・最大HP・スキルを入れ替えた!`, { target: foe.side, forecast: fc(), skillSwap: set(u), skillSwap2: set(foe) });
      }

      // ラウンド1開始時:化身前のラグズはゲージ+4。20なら開幕から化身
      for (const u of [first, second]) if (u.laguz && round > 1 && !dead() && instinct(u) && transformIfFull(u)) pushTransform(u); // v2.0.6:獣の本能(交代・持ち越しでHPが半分以下)
      if (round === 1) {
        for (const u of [first, second]) {
          if (!u.laguz) continue;
          if (instinct(u)) { transformIfFull(u); pushTransform(u); continue; } // v2.0.6:獣の本能
          if (roundOneStart(u)) pushTransform(u);
          else push({ type: "gauge", actor: u.side, quiet: true, text: `${u.name}の化身ゲージ:${u.laguz.gauge}` });
        }
      }

      // 『能力勝負』(v1.3.4):最初に知らせる
      if ((round === 1 || opts.newPair) && statsDuel(left, right)) {
        const owner = [first, second].find((u) => hasSkill(u, other(u), "能力勝負"));
        skillUp(owner, "能力勝負", "お互いのスキルとバイオリズムが無効に", { forecast: fc() });
      }

      // v1.8.6:ちくわソード。戦いの始め(3on3は、はじめて向かい合ったとき)に、相手のバイオリズムが不調か好調になる
      for (const u of [first, second]) {
        if (dead() || !u.weapon.chikuwa) continue;
        const foe = other(u);
        if (u.chikuwaFoe === foe.char) continue;
        u.chikuwaFoe = foe.char;
        const bio = C.biorhythm[rng.next() < 0.5 ? 0 : 2];
        foe.bio = bio;
        push({ type: "chikuwa", phase: "bio", actor: u.side, target: foe.side, bio, forecast: fc(), text: `${u.name}のちくわソード!${foe.name}のバイオリズムが${bio.name}になった` });
      }

      // ラウンド開始時のスキル(v1.3.4):地の祝福・空の祝福・咆哮
      for (const u of [first, second]) {
        if (dead()) break;
        const foe = other(u);
        // v1.5.0:状態異常に加えて、戦闘中に下がった能力(咆哮・手斧手槍の速さ-1)も0に戻す
        // v1.6.4:状態異常はそもそも受けない(strike)。ラウンドの始めに、戦闘中に下がった能力を元に戻す
        const minus = Object.values(u.debuff || {}).some((v) => v < 0) || !!u.hitDown; // v1.9.5:ライト・シャインの命中ダウンも
        if (hasSkill(u, foe, "地の祝福") && (u.status || u.sleep || u.paralysis || u.confusion || u.silence || minus)) {
          u.status = null; u.sleep = null; u.paralysis = null; u.confusion = null; u.silence = null;
          u.debuff = {}; u.roarStacks = 0; u.hitDown = 0;
          skillUp(u, "地の祝福", "下がった能力を元に戻した", { forecast: fc() });
        }
        // v1.4.5:『大器晩成』4ラウンド目の開始時に発動(体格以外+3。HPは最大HPと今のHPに+3)
        // v1.6.3:援軍のあとに戻ってきたキャラは、4ラウンド目より後でも戻ったときに発動(>=)
        if (round >= C.lateBloomer.fromRound && !u.lateBloom && hasSkill(u, foe, "大器晩成")) {
          u.lateBloom = true;
          u.maxHp += C.lateBloomer.amount;
          u.hp += C.lateBloomer.amount;
          skillUp(u, "大器晩成", `体格以外の能力値+${C.lateBloomer.amount}`, { forecast: fc() });
        }
        // v2.0.3:『錬金』ラウンドの始めに幸運の確率で、装備している★4以下の武器を錬成武器に(1回だけ。専用・錬成済みは対象外)
        // v2.1.8:開幕に必ず発動(幸運の確率をやめた。ガトー指示。援軍・分身のあとに出たときは、出たラウンドの始めに)
        if (!u.alchemyDone && hasSkill(u, foe, "錬金") && alchemyOk(u.weapon)) {
          u.alchemyDone = true;
          const M = C.weaponMark, pk = (a) => a[rng.int(0, a.length - 1)];
          let m;
          do { m = { might: pk(M.might), hit: pk(M.hit), crit: pk(M.crit), weight: pk(M.weight) }; } while (!m.might && !m.hit && !m.crit && !m.weight);
          const nw = DB.withMark(u.weapon, m);
          if (u.equip === u.weapon) u.equip = nw;
          u.weapon = nw;
          const up = [m.might && `威力+${m.might}`, m.hit && `命中+${m.hit}`, m.crit && `必殺+${m.crit}`, m.weight && `重さ${m.weight}`].filter(Boolean).join("・");
          skillUp(u, "錬金", `${nw.name}を錬成!${up}`, { buffText: "錬成", mark: m, forecast: fc() });
        }
        // v2.0.3:『雌伏』ラウンドの始めに技÷2(v2.0.8:技)の確率。そのラウンドは攻撃せず力を溜める(溜められるのは1回分)
        crouchLost(u);
        // v2.1.8:開幕に必ず発動(技の確率をやめ、1回だけ。ガトー指示)
        if (!u.charge && !u.crouchDone && !u.paralysis && hasSkill(u, foe, "雌伏")) {
          u.charge = { round }; u.crouchRound = round; u.crouchDone = true;
          skillUp(u, "雌伏", `このラウンドは力を溜める(次のラウンドの最初の一撃が必中・ダメージ${C.crouch.rate}倍)`);
        }
        // v2.0.7:『呪癒』ラウンドの始めに技の確率で、相手のスキルの1つをランダムに『太陽』に変える(1回だけ)
        if (!u.curseDone && hasSkill(u, foe, "呪癒") && !isSkillOwner(foe, C.curseHeal.to)) {
          const list = [foe.skill, ...(foe.extraSkills || [])].filter((n) => n && n !== C.curseHeal.to);
          if (list.length && rateRoll(u, curStats(u, foe).skl)) {
            u.curseDone = true;
            const pick = list[rng.int(0, list.length - 1)];
            if (foe.skill === pick) foe.skill = C.curseHeal.to;
            else foe.extraSkills = foe.extraSkills.map((n) => (n === pick ? C.curseHeal.to : n));
            skillUp(u, "呪癒", `${foe.name}の『${pick}』を『${C.curseHeal.to}』に変えた!`, { target: foe.side, forecast: fc(), skillSwap: { side: foe.side, name: foe.name, from: pick, to: C.curseHeal.to } }); // v2.0.8:画面のスキルも書きかえる
          }
        }
        // v2.0.7:魔力の枷。3ラウンド目から、ラウンドの始めごとに魔力-2(最低 -5 まで)
        if (u.char && u.char.shackle && round >= C.shackle.fromRound) {
          const v = Math.max(C.shackle.minTotal, C.shackle.amount - C.shackle.step * (round - C.shackle.fromRound + 1));
          if (v !== u.shackleMag) { u.shackleMag = v; push({ type: "item", actor: u.side, item: "魔力の枷", float: `魔力-${C.shackle.step}`, forecast: fc(), text: `魔力の枷の反動!${u.name}の魔力-${C.shackle.step}(枷の補正 ${v > 0 ? "+" : ""}${v})` }); }
        }
        // v1.7.4:『空の祝福』はラウンドの始め → 戦闘の終わり(ラウンドの終わり。『回復』と同じところ)
        if (hasSkill(u, foe, "咆哮") && foe.roarStacks < C.roar.maxStacks && sklRoll(u, foe, "咆哮")) {
          if (resistsDown(foe, u)) { // v1.4.3:安定も下がらない
            if (!foe.guardShown) {
              foe.guardShown = true;
              skillUp(u, "咆哮");
              skillUp(foe, hasSkill(foe, u, "護り手") ? "護り手" : "安定", "能力が下がらない");
            }
          } else {
            foe.roarStacks++;
            for (const k of C.roar.stats) foe.debuff[k] = (foe.debuff[k] || 0) - C.roar.amount;
            skillUp(u, "咆哮", `${foe.name}の力・魔力・速さ-${C.roar.amount}`, { target: foe.side, forecast: fc() });
          }
          // v1.9.6:『咆哮』の追加効果。相手を麻痺させる(地の祝福は受けない。麻痺したラウンドは数えず、次のラウンドの終わりに治る)
          if (foe.hp > 0 && !foe.paralysis && !earthWard(foe, u)) {
            foe.paralysis = { round };
            foe.rageSet = {}; foe.rageOn = false;
            push({ type: "paralyze", actor: u.side, target: foe.side, forecast: fc(), text: `${foe.name}は麻痺した!スキルが働かない` });
          }
        }
      }

      // v1.7.5:状態異常(ポイズン・燃焼)のダメージは、ラウンドの始め → ラウンドの終わり(攻撃のやりとりのあと)

      // v1.6.7:援軍が倒れたら、その場で自分に交代して残りの攻撃を続ける(act)
      const act = (a, d) => { a.roundNo = round; d.roundNo = round; attack(a, d); swapBack(); }; // v2.0.3:roundNo(迅雷)
      act(first, second);
      act(second, first);
      // v2.0.7:『聖職者』幸運の確率で相手の追撃を受けない
      // v2.1.7:発動の帯は、追撃を止めたその場で出す(前は「防ぐスキル」として相手の次の攻撃まで預けていたので、
      //   止めた追撃は出ないまま、次のラウンドの相手の攻撃で帯が出て、効いていないように見えた)
      const clericBlock = (def, att) => {
        if (!clericOn(def) || !rng.percent(heavenRate(def, curStats(def, att).lck))) return false; // v2.1.1:天の恵み
        push({ type: "skill", actor: def.side, skill: "聖職者", classSkill: true, noFollow: att.side, text: `${def.name}の『聖職者』発動!${att.name}の追撃を受けない` });
        return true;
      };
      if (!dead() && calc(first, second).doubles && !clericBlock(second, first)) act(first, second);
      if (!dead() && calc(second, first).doubles && !clericBlock(first, second)) act(second, first);
      // v1.6.3:『再行動』幸運の確率で、自分だけもう一度攻撃(追撃も含む)。1ラウンドに1回
      for (const u of [first, second]) {
        const foe = other(u);
        if (dead() || !hasSkill(u, foe, "再行動") || u.sleep || !rateRoll(u, curStats(u, foe).lck)) continue;
        skillUp(u, "再行動", "もう一度攻撃");
        act(u, foe);
        if (!dead() && calc(u, foe).doubles && !clericBlock(foe, u)) act(u, foe);
      }

      // v1.7.5:状態異常(ポイズン・燃焼)は、ラウンドの終わりにダメージ(前はラウンドの始め)
      for (const u of [first, second]) if (!dead()) slipDamage(u);
      // v2.0.7:『落石』ラウンドの終わりに、自分・相手・お互いのどれか(同じ確率)に10ダメージ(落石では倒れずHP1残る)。麻痺の間は起きない
      // v2.1.8:落石でHPが0になる(倒れる)ように(ガトー指示)。お互いに当たるときは相手から。相手が倒れたら自分には当たらない
      for (const u of [first, second]) {
        if (dead() || !u.rockField || u.paralysis || !hasSkill(u, other(u), "落石")) continue;
        const k = rng.int(0, 2), who = k === 0 ? [u] : k === 1 ? [other(u)] : [other(u), u];
        push({ type: "skill", actor: u.side, skill: "落石", rock: k, text: `${u.name}の『落石』!岩が降ってきた!` });
        for (const t of who) {
          if (dead()) break;
          const d = Math.min(C.rockfall.damage, Math.max(0, t.hp));
          t.hp -= d;
          push({ type: "status", target: t.side, damage: d, rock: true, text: `落石が${t.name}に当たった!${d}ダメージ` });
          if (d > 0) hurtGauge(t, d);
        }
      }
      for (const u of [first, second]) potionCheck(u); // v2.1.1:闘志の薬(状態異常・落石でHPが半分以下になったとき)
      // 『回復』・『空の祝福』(v1.7.4:どちらも戦闘の終わりに回復)
      ownerPara(); // v2.1.6
      for (const u of [first, second]) if (!dead()) endHeal(u);

      // v1.6.5:『盗む』 → v2.1.1:攻撃が当たったときに発動(stealRoll)に変更
      // v1.8.6:ちくわソードは1ラウンドたつと壊れる。自分か相手のHPが10回復し、職業に合った別の武器(ランダム)に持ち替える
      for (const u of [first, second]) {
        if (dead() || u.hp <= 0 || !u.weapon.chikuwa) continue;
        const foe = other(u);
        const who = rng.next() < 0.5 ? u : foe;
        const h = heal(who, C.chikuwa.heal);
        const next = chikuwaNext(u, rng);
        for (const [k, v] of Object.entries(u.weapon.statBonus || {})) u.stats[k] = (u.stats[k] || 0) - v;
        u.weapon = next; u.equip = next;
        for (const [k, v] of Object.entries(next.statBonus || {})) u.stats[k] = (u.stats[k] || 0) + v;
        push({ type: "chikuwa", phase: "break", actor: u.side, healed: who.side, amount: h, weaponId: next.id, forecast: fc(),
          text: `ちくわソードが壊れた!${who.name}のHPが${h}回復。${u.name}は${next.name}に持ち替えた` });
      }

      // v1.8.6:『杖』(神官・司祭の兵種スキル)。ラウンドの終わりに幸運%で、6つのうち意味のあるものから1つ
      for (const u of [first, second]) {
        const foe = other(u);
        // v2.0.7:『聖職者』(クレリック・神官)も杖を使う。発動率+20%
        if (dead() || u.sleep || u.paralysis || !hasStaff(u) || !rateRoll(u, curStats(u, foe).lck + (clericOn(u) ? C.cleric.staffRate : 0))) continue;
        const sick = !!(u.status || u.paralysis || u.confusion || u.silence);
        const list = [
          !foe.sleep && "睡眠", !foe.paralysis && "麻痺", !foe.confusion && "混乱", sick && "状態異常回復",
          foe.weapon.isMagic && !foe.silence && "沈黙", u.hp < u.maxHp && "回復",
        ].filter(Boolean);
        if (!list.length) continue;
        const eff = list[rng.int(0, list.length - 1)];
        const ev = { type: "skill", actor: u.side, skill: "杖", classSkill: true, staff: eff };
        if (eff === "回復") {
          const h = heal(u, C.staff.healBase + curStats(u, foe).mag);
          push({ ...ev, heal: h, healFx: true, forecast: fc(), text: `${u.name}の『杖』!HPを${h}回復` });
          continue;
        }
        if (eff === "状態異常回復") {
          u.status = null; u.paralysis = null; u.confusion = null; u.silence = null;
          push({ ...ev, forecast: fc(), text: `${u.name}の『杖』!状態異常が治った` });
          continue;
        }
        push({ ...ev, target: foe.side, text: `${u.name}の『杖』!${foe.name}に${eff}の杖` });
        if (earthWard(foe, u)) continue; // 地の祝福:状態異常を受けない
        if (eff === "睡眠") {
          foe.sleep = { turns: C.sleep.turns, round };
          push({ type: "sleep", actor: u.side, target: foe.side, forecast: fc(), text: `${foe.name}は眠ってしまった!` });
        } else if (eff === "麻痺") {
          foe.paralysis = { round: round + 1 }; // v2.0.0:ラウンドの終わりの杖の麻痺は、次のラウンドの終わりまで
          foe.rageSet = {}; foe.rageOn = false;
          push({ type: "paralyze", actor: u.side, target: foe.side, forecast: fc(), text: `${foe.name}は麻痺した!スキルが働かない` });
        } else if (eff === "混乱") {
          foe.confusion = { turns: C.staff.confuseTurns, round, by: u.side };
          push({ type: "status-add", actor: u.side, target: foe.side, ailment: "混乱", forecast: fc(), text: `${foe.name}は混乱した!(${C.staff.confuseTurns}ラウンド)` });
        } else {
          foe.silence = { turns: C.staff.silenceTurns, round };
          push({ type: "status-add", actor: u.side, target: foe.side, ailment: "沈黙", forecast: fc(), text: `${foe.name}は沈黙した!(${C.staff.silenceTurns}ラウンド魔法が使えない)` });
        }
      }
      // v1.8.6:混乱・沈黙。かかったラウンドは数えず、次のラウンドから数えて turns ラウンド目の終わりに治る
      for (const u of [first, second]) {
        for (const [key, name] of [["confusion", "混乱"], ["silence", "沈黙"]]) {
          if (dead() || !u[key] || u[key].round === round) continue;
          if (--u[key].turns <= 0) {
            u[key] = null;
            push({ type: "recover", actor: u.side, ailment: name, forecast: fc(), text: `${u.name}の${name}が治った` });
          }
        }
      }

      // 睡眠(v1.3.4):眠ったラウンドは数えず、次のラウンドから数えて turns ラウンド目の終了時に目覚める
      for (const u of [first, second]) {
        if (dead() || !u.sleep || u.sleep.round === round) continue;
        if (--u.sleep.turns <= 0) {
          u.sleep = null;
          push({ type: "wake", actor: u.side, forecast: fc(), text: `${u.name}は目を覚ました` });
        }
      }

      // v2.0.0:聖水の魔防+は、ラウンドの終わりごとに-1
      for (const u of [first, second]) if (!dead() && u.holy > 0) u.holy = Math.max(0, u.holy - C.holyWater.decay);
      // v1.6.4:麻痺(衝撃)。v2.0.0:麻痺したラウンドの終わりに治る(ラウンドの終わりの杖でかかったときは次のラウンドの終わり)
      for (const u of [first, second]) {
        if (dead() || !u.paralysis || (u.paralysis.round || 0) > round) continue;
        {
          crouchLost(u); // v2.0.3:麻痺していた間に、雌伏で溜めた力は消える
          u.paralysis = null;
          push({ type: "wake", actor: u.side, paralysis: true, forecast: fc(), text: `${u.name}の麻痺が治った` });
        }
      }
      // v2.0.2:3on3で、麻痺のまま控えに下がったキャラも、治るラウンドの終わりに治す(前は控えの間は治らず、次に出たラウンドも麻痺だった)
      //   v2.1.6:治すのは控えの回復のあと(下)
      // v1.6.4:援軍が戦っている間の、控えのキャラ(回復・化身ゲージ)
      ownerPara(); // v2.1.6
      for (const u of [first, second]) if (!dead() && u.returnTo) { if (u.clone) behindEnd(u.returnTo); else benchEnd(u.returnTo, other(u)); } // v2.0.6:分身の本体
      for (const side of ["left", "right"]) for (const o of bench[side] || []) if (!dead() && o.hp > 0) benchEnd(o, units[side === "left" ? "right" : "left"]);
      // v2.1.6:控え・裏の本体の麻痺は、回復などが働かなかったのを見てから治す(前は先に治していて、麻痺のラウンドも控えが回復していた。ガトー指示)
      for (const side of ["left", "right"]) for (const o of bench[side] || []) if (o.paralysis && (o.paralysis.round || 0) <= round) o.paralysis = null;
      for (const u of [first, second]) if (u.returnTo && u.returnTo.paralysis && (u.returnTo.paralysis.round || 0) <= round) u.returnTo.paralysis = null;

      // 化身ゲージ(ラウンド終了時):化身中は-5(0で化身が解ける)、化身前は+4(20で化身)
      for (const u of [first, second]) {
        if (dead() || !u.laguz) continue;
        if (u.laguz.transformed && u.laguz.fixed) continue; // v1.6.1:ずっと化身
        if (u.laguz.transformed) {
          // v1.4.5:「化身したラウンドの終了時は減らない」(v1.3.3)を廃止。化身したラウンドも-5
          u.laguz.gauge = Math.max(0, u.laguz.gauge - Math.max(0, gaugeDecay(u) - (YSH() ? YSH().keep(u) : 0))); // v2.0.6:野生の血は2倍
          if (u.laguz.gauge === 0) {
            u.laguz.transformed = false;
            push({ type: "revert", actor: u.side, forecast: fc(), text: `${u.name}の化身が解けた!` });
            continue;
          }
        } else {
          gainGauge(u, C.laguzGauge.roundGain);
          if (transformIfFull(u)) { pushTransform(u); continue; }
        }
        push({ type: "gauge", actor: u.side, quiet: true, text: `${u.name}の化身ゲージ:${u.laguz.gauge}` });
      }

      // 決着がつかない状態なら引き分け
      if (dead()) break;
      quietRounds = left.hp + right.hp === hpBefore && !left.status && !right.status ? quietRounds + 1 : 0;
      if (quietRounds >= C.stalemateRounds) {
        drawText = `${C.stalemateRounds}ラウンドお互いにHPが減らなかったため、引き分け`;
        break;
      }
    }
    // v1.6.4:援軍が倒れたときは、ラウンドの制限に届いていても自分に戻って続ける
    if (round < maxRounds && phaseChange()) continue;
    swapBack(); // v1.6.7:制限のラウンドの終わりに援軍が倒れていたら、自分に戻して終わる(ラウンドは延ばさない)
    break;
    }
    // v1.7.2:3on3は、だれかが倒れたラウンドも続きがあるので、ラウンドの終わりの化身ゲージを進める
    //   (前は倒れた時点で止まり、残ったキャラ・控えの化身ゲージがそのままだった)
    if (opts.oneRound && dead()) {
      // v2.0.2:だれかが倒れたラウンドも、生き残ったキャラ・控えの麻痺はラウンドの終わりに治す(前は次のラウンドも麻痺のままだった)
      for (const u of [left, right]) {
        if (u.hp <= 0 || !u.paralysis || (u.paralysis.round || 0) > round) continue;
        crouchLost(u); // v2.0.3
        u.paralysis = null;
        push({ type: "wake", actor: u.side, paralysis: true, forecast: fc(), text: `${u.name}の麻痺が治った` });
      }
      for (const side of ["left", "right"]) for (const o of bench[side] || []) if (o.hp > 0) benchEnd(o, units[side === "left" ? "right" : "left"]);
      for (const side of ["left", "right"]) for (const o of bench[side] || []) if (o.paralysis && (o.paralysis.round || 0) <= round) o.paralysis = null; // v2.1.6:回復のあとで治す
      // v1.7.5:相手が倒れて戦闘が終わったときも、生き残ったキャラはラウンドの終わりの状態異常のダメージを受ける
      for (const u of [left, right]) if (u.hp > 0) slipDamage(u);
      // v1.7.4:相手が倒れて戦闘が終わったときも、生き残ったキャラの『回復』『空の祝福』が働く(戦闘の終わりに回復)
      for (const u of [left, right]) if (u.hp > 0) endHeal(u);
      for (const u of [left, right]) {
        if (u.hp <= 0 || !u.laguz || (u.laguz.transformed && u.laguz.fixed)) continue;
        if (u.laguz.transformed) {
          u.laguz.gauge = Math.max(0, u.laguz.gauge - gaugeDecay(u));
          if (u.laguz.gauge === 0) u.laguz.transformed = false;
        } else {
          gainGauge(u, C.laguzGauge.roundGain);
          transformIfFull(u);
        }
      }
    }

    let winner = "draw";
    if (left.hp <= 0) winner = "right";
    else if (right.hp <= 0) winner = "left";
    // v1.6.3:援軍のまま決着したら、勝ち負けは呼んだキャラのもの(戦いのあとは元のキャラに戻す)
    const winName = winner === "draw" ? "" : units[winner].returnTo ? units[winner].returnTo.name : units[winner].name;
    push({
      type: "end", winner,
      text: winner === "draw" ? drawText : `${winName}の勝利!`,
    });
    // v2.1.1:『幽体』で入れ替えた最大HP・スキルを元に戻す(HPは最大HPまで)
    for (const u of [left, right]) {
      if (!u.ghostOrig) continue;
      u.skill = u.ghostOrig.skill; u.extraSkills = u.ghostOrig.extraSkills; u.maxHp = u.ghostOrig.maxHp;
      u.hp = Math.min(u.hp, u.maxHp);
      delete u.ghostOrig;
    }
    for (const u of [left, right]) {
      if (!u.returnTo) continue;
      const owner = u.returnTo;
      // v1.7.4:3on3では、生きている援軍は次のラウンドも残る(呼んだキャラの allyState にしまう)
      const ally = opts.oneRound && u.hp > 0 ? { ...u } : null;
      if (ally) { delete ally.returnTo; delete ally.allyState; }
      // v2.0.6:『分身』が生き残って試合が終わったら、分身は本体に戻り、分身の残りのHPが本体に戻る(最大HPまで)
      const back = !opts.oneRound && u.clone && u.hp > 0 ? u.hp : 0;
      for (const k of Object.keys(u)) delete u[k];
      Object.assign(u, owner);
      if (back) u.hp = Math.min(u.maxHp, u.hp + back);
      u.allyState = ally;
    }
    return { events, winner };
  }

  global.Battle = { transferWeapon, transferSource, transferFx, applyTransfer, clericOn, stableOn, cloneChar, incenseAvoid, alchemyOk, fieldOf, elementDrained, absorbOn, chikuwaNext, weaponCategoriesOf, skillRateBonus, fearOn, foeLevelOf, reinforcementChar, elementWeak, promote, classEffect, makeUnit, cloneUnit, previewRoundOne, calc, forecast, bonusSummary, transformPlan, simulate, decideFirst, hasPriority, priorityReason, triangle, attackSpeed, biorhythmMod, drawSkill, skillPool, statsDuel, hasSkill, elemOf, classCrit, elementsOf };
})(window);
