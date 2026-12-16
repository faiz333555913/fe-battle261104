// js/gamedata.js(data/*.json の中身)を、ゲームで使いやすい形に整えるファイル。
(function (global) {
  "use strict";
  const D = global.GAME_DATA;
  const C = global.Config;

  const STAT_KEYS = ["hp", "str", "mag", "skl", "spd", "lck", "def", "res"];
  const STAT_LABELS = { hp: "HP", str: "力", mag: "魔力", skl: "技", spd: "速さ", lck: "幸運", def: "守備", res: "魔防", con: "体格" };
  const CATEGORY_LABELS = {
    sword: "剣", lance: "槍", axe: "斧", bow: "弓", knife: "軽器",
    flame: "炎", thunder: "雷", wind: "風", light: "光", laguz: "化身",
  };

  // 「アクスナイト(女)」→「アクスナイト」
  function baseClassName(name) {
    return name.replace(/[((].*$/, "");
  }

  // ---- 武器 ----
  function parseWeapon(raw, category) {
    const effect = raw.effect || "";
    const parts = effect.split("/");
    let targets = [];
    for (const p of parts) {
      const m = p.match(/^(.+)に特効$/);
      if (m) targets = targets.concat(m[1].split("・"));
    }
    targets = targets.concat(C.categoryEffectiveTargets[category] || []);
    const num = (re) => { const m = effect.match(re); return m ? Number(m[1]) : 0; };
    let status = null;
    if (effect.includes("ポイズン付与")) status = "ポイズン";
    if (effect.includes("燃焼付与")) status = "燃焼";
    const statBonus = {};
    for (const [label, key] of [["幸運", "lck"], ["守備", "def"], ["魔防", "res"], ["技", "skl"], ["力", "str"], ["速さ", "spd"]]) {
      const v = num(new RegExp("(?:^|/)" + label + "\\+(\\d+)"));
      if (v) statBonus[key] = v;
    }
    return {
      id: category + ":" + raw.name,
      name: raw.name,
      category,
      categoryLabel: CATEGORY_LABELS[category],
      might: raw.might,
      hit: raw.hit,
      crit: raw.crit,
      weight: raw.weight,
      weaponLv: raw.weaponLv,
      rarity: raw.rarity || null, // v1.4.5:レア度の個別指定(キラー系は3=★★★)
      stars: raw.stars || null,   // v1.6.4:★の数の個別指定(出やすさは rarity のまま。スキル付きの武器は★2)
      effect: raw.effect,
      desc: raw.desc || raw.effect || null, // v1.4.4:画面に出す短い説明(effect は効果の判定用)
      custom: !!raw.custom,
      exclusive: !!raw.exclusive,
      isMagic: C.magicCategories.includes(category) || !!raw.magicDamage,
      effectiveTargets: Array.from(new Set(targets)),
      brave: effect.includes("2回攻撃"),
      noCrit: effect.includes("必殺が出ない"),
      drain: effect.includes("敵に与えたダメージ分"),
      status,
      alwaysFirst: effect.includes("必ず先攻"),
      critBonus: num(/必殺率\+(\d+)/),
      avoidBonus: num(/回避\+(\d+)/),
      // v1.4.4:手斧・手槍系。ダメージを与えると相手の速さが下がる(v1.4.3の「相手の攻速-2」は廃止)
      spdDownOnHit: num(/ダメージを与えると相手の速さ-(\d+)/),
      statBonus,
      selfDamage: !!raw.selfDamage,
      weaponSkill: raw.weaponSkill || null,
      // v1.8.6:武器スキルが2つ以上ある武器(暗殺者のダガー:待ち伏せ・影)。weaponSkill は1つ目
      weaponSkills: raw.weaponSkills ? raw.weaponSkills.slice() : raw.weaponSkill ? [raw.weaponSkill] : [],
      // v1.8.6:ライト・シャイン。装備していると、相手の最終命中率 -N(護り手・安定の相手には効かない)
      foeHitDown: effect.includes("命中時") ? 0 : num(/相手の命中-(\d+)/),
      // v1.9.5:ライト・シャイン。当てると、その戦闘のあいだ相手の命中-N(重ならない。安定の相手には効かない)
      hitDownOnHit: num(/命中時、相手の命中-(\d+)/),
      // v1.9.5:ラグズ・魔法以外の〇〇に特効の物理武器。最低基礎保証ダメージ(攻撃−防御がこれより小さくてもこの値。特効ならその2倍)
      minDamage: raw.minDamage || 0,
      // v1.8.6:ちくわソード。データ集に出さない(hidden)・キャラ作成では名前に nameOnly の文字があるときだけ
      hidden: !!raw.hidden,
      nameOnly: raw.nameOnly || null,
      chikuwa: raw.name === "ちくわソード",
      // v1.9.0:特効のときの攻撃の追加(長柄刀・アーマーキラー・ナイトキラー・ハンマー・ポールアクス +3)
      effBonus: raw.effBonus || 0,
      // v1.6.3:ラグネル・エタルド。装備していると、相手の必殺が0になる
      critGuard: effect.includes("相手の必殺0"),
      // v1.6.5:当てると相手の能力(HP・体格以外)をランダムに下げる { count: いくつ, amount: いくつ下げる }(長弓・蛇毒のナイフ・バルフレチェ)
      statDown: raw.statDown || null,
      // v1.6.5:この職業だけがキャラ作成で持てる(バルフレチェ=アーチャー)。null ならだれでも
      onlyClasses: raw.onlyClasses || null,
      // v1.9.6:当たったとき、技の確率で相手を麻痺(トロン・〇〇の大剣)
      paralyzeOnHit: !!raw.paralyzeOnHit,
      // v1.9.6:スキルの発動率+N%(裂空雷)
      skillRate: raw.skillRate || 0,
      // v1.9.6:この職業が装備すると能力値+(ウィングスピア:ペガサスナイト系の幸運+3)
      classStatBonus: raw.classStatBonus || null,
    };
  }

  const weapons = {};        // id → 武器
  const weaponsByCategory = {}; // category → 抽選対象の武器(専用・攻城兵器を除く)
  const specialWeaponsByCategory = {}; // v1.8.6:名前で決まる武器(ちくわソード)。アーケードのランダムの敵だけ抽選に入る
  for (const [category, file] of Object.entries(D.weapons)) {
    weaponsByCategory[category] = [];
    specialWeaponsByCategory[category] = [];
    for (const raw of file.weapons) {
      const w = parseWeapon(raw, category);
      weapons[w.id] = w;
      if (w.exclusive) continue;
      if (w.nameOnly) specialWeaponsByCategory[category].push(w);
      else weaponsByCategory[category].push(w);
    }
  }
  // v1.8.6:武器スキルの一覧(暗殺者のダガーは2つ)
  const weaponSkillsOf = (w) => (w ? (w.weaponSkills && w.weaponSkills.length ? w.weaponSkills : w.weaponSkill ? [w.weaponSkill] : []) : []);

  // v1.6.5:名前が変わった武器。前の名前(保存されたキャラ・アーケードの途中のデータ)でも引けるようにする。
  //   列挙はされない(データ集・抽選に二重に出ない)
  const weaponRenames = { "knife:ポイズンニードル": "knife:蛇毒のナイフ", "knife:シャドウエッジ": "knife:待ち伏せのダガー",
    // v1.8.1:タカの武器 くちばし → 鉤爪(威力などは同じ)
    "laguz:くちばし(タカ)": "laguz:鉤爪(タカ)", "laguz:くちばし(ティバーン)": "laguz:鉤爪(ティバーン)" };
  for (const [from, to] of Object.entries(weaponRenames)) {
    if (weapons[to] && !weapons[from]) Object.defineProperty(weapons, from, { value: weapons[to], enumerable: false });
  }

  function weaponRarity(w) {
    if (w.rarity) return w.rarity; // v1.4.5
    if (w.custom) return C.rarityCustom;
    if (w.weaponLv && C.rarityByLv[w.weaponLv]) return C.rarityByLv[w.weaponLv];
    // 武器LVのない軽器:威力で判断
    return w.might <= 4 ? 10 : 5;
  }

  // 表示用のレア度(★の数)
  function weaponStars(w) {
    if (w.category === "laguz") return 0;
    if (w.stars) return w.stars; // v1.6.4
    const r = weaponRarity(w);
    return r >= 8 ? 1 : r >= 5 ? 2 : r >= 3 ? 3 : r >= 2 ? 4 : 5;
  }

  // v1.4.3:印の対象の武器か
  // v1.6.4:スキル付きの武器(祈りの剣など)も対象(weaponMark.skillWeapons)
  function isMarkable(w) {
    const m = C.weaponMark;
    if (w && (m.exclude || []).includes(w.name)) return false; // v1.9.5:暗殺者のダガーは錬成の対象から外す
    return !!w && (m.prefixes.some((p) => w.name.startsWith(p)) || m.names.includes(w.name) || (!!m.skillWeapons && !!w.weaponSkill));
  }
  // 印のついた武器(印がなければそのまま)。重さは0未満にならない
  function withMark(w, mark) {
    if (!w || !mark) return w;
    return {
      ...w, mark, base: w,
      might: w.might + (mark.might || 0), hit: w.hit + (mark.hit || 0),
      crit: w.crit + (mark.crit || 0), weight: Math.max(0, w.weight + (mark.weight || 0)),
      markFx: mark.fx || null, // v2.0.4:ラグズの武器の錬成の特殊効果(gauge / laguz / heal)
    };
  }

  // 特効の判定:武器の対象名に、クラス名(男女表記を除く)か種族名(獣牙族など)が入っているか
  function isEffective(weapon, className) {
    const cls = classByName[className];
    const names = [baseClassName(className)];
    if (cls && cls.tribe) names.push(cls.tribe);
    return names.some((n) => weapon.effectiveTargets.includes(n));
  }

  // ---- 職業 ----
  const byName = (list) => Object.fromEntries(list.map((c) => [c.name, c]));
  const maxByName = byName(D.classesMax.classes);
  const growthByName = byName(D.classesGrowth.classes);
  const weaponTypesByName = Object.fromEntries(D.classWeaponTypes.classWeaponTypes.map((c) => [c.class, c.weaponCategories]));

  const rawByName = byName(D.classesRaw.classes);
  const pickStats = (src) => Object.fromEntries(STAT_KEYS.map((k) => [k, src[k]]));
  const pickMax = (name) => Object.fromEntries(STAT_KEYS.map((k) => [k, maxByName[name][k + "Max"]]));

  const beorc = D.classesBase.classes
    .filter((c) => !c.excludeFromPool)
    .map((c) => {
      const categories = weaponTypesByName[c.name] || [];
      const groups = new Set(categories.map((k) => (["flame", "thunder", "wind"].includes(k) ? "magic" : k)));
      if (c.moveType === "飛行") groups.add("flying");
      if (c.moveType === "重装") groups.add("armor");
      if (c.moveType === "騎馬") groups.add("cavalry");
      return {
        name: c.name,
        race: "ベオク",
        gender: c.gender || "共用",
        tribe: null,
        base: pickStats(c),
        max: pickMax(c.name),
        growth: pickStats(growthByName[c.name]),
        con: D.classesCon.classes[c.name] ?? 7,
        moveType: c.moveType,
        effectivenessTags: c.effectivenessTags || [],
        weaponCategories: categories,
        groups: Array.from(groups),
      };
    });

  // ラグズ:base/max/growth は化身前の値。化身すると transform の分だけ上がる(上限は化身後の上限)
  const laguz = D.laguzClasses.classes.map((c) => {
    const tBase = pickStats(rawByName[c.name]);
    const uBase0 = pickStats(rawByName[c.untransformed]);
    // v1.8.6:化身前の基本値に足す分(虎は力・守備-1)。化身で上がる分は元の値で計算する(化身後も同じだけ下がる)
    const hDelta = (D.laguzClasses.humanBaseDelta || {})[c.name] || {};
    const uBase = Object.fromEntries(STAT_KEYS.map((k) => [k, uBase0[k] + (hDelta[k] || 0)]));
    // v1.4.4:化身したときに上がる分の追加(虎は速さ+1)。上限も同じだけ上げる
    const extra = (D.laguzClasses.transformExtra || {})[c.name] || {};
    const tMax = pickMax(c.name);
    for (const [k, v] of Object.entries(extra)) tMax[k] = (tMax[k] || 0) + v;
    return {
      name: c.name,
      untransformedName: c.untransformed,
      race: "ラグズ",
      gender: c.gender,
      tribe: c.tribe,
      base: uBase,
      max: pickMax(c.untransformed),
      growth: pickStats(growthByName[c.untransformed]),
      transform: Object.fromEntries(STAT_KEYS.map((k) => [k, tBase[k] - uBase0[k] + (extra[k] || 0)])),
      transformedMax: tMax,
      con: D.classesCon.classes[c.name] ?? 9,
      moveType: c.moveType,
      effectivenessTags: c.effectivenessTags || [],
      weaponCategories: ["laguz"],
      fixedWeapon: "laguz:" + c.weapon,
      banned: !!c.banned, // 出禁(生成されない・バトルに出せない)
      // 化身ゲージ初期値のボーナス(v1.3.3:クラス別を優先。v1.4.4:タカ+6・カラス+10・猫+2)
      gaugeBonus: (D.laguzClasses.gaugeBonusByClass || {})[c.name] ?? ((D.laguzClasses.gaugeBonusByTribe || {})[c.tribe] || 0),
      groups: [c.colorGroup],
    };
  });

  const classes = beorc.concat(laguz);
  const classByName = byName(classes);

  // ---- v1.4.5:エリート(上級職へのクラスチェンジ) ----
  // 戻り値:{ name, base, max } または null(上級職がない・ラグズ)
  function promotionOf(className) {
    const to = (C.elitePromotions || {})[className];
    const from = rawByName[className];
    if (!to || !rawByName[to] || !maxByName[to] || !from) return null;
    return { name: to, from: pickStats(from), base: pickStats(rawByName[to]), max: pickMax(to) };
  }

  // v1.6.1:職業の能力値の上限(漆黒の騎士の「ジェネラル(漆黒の騎士)」など、キャラ作成に出ない職業も)
  function classMaxOf(name) {
    return maxByName[name] ? pickMax(name) : null;
  }

  // v1.4.5:兵種スキルの名前(職業名そのまま →(男)(女)などを除いた名前の順に照合)
  // v1.9.6:who(キャラかユニット。省略可):noClassSkill なら兵種スキルなし(アイクモード1・2体目のバンデット)。
  //   クラスチェンジしたキャラは、元の職業(baseClass か char.className)が keepClassSkill にあれば、そのスキルを持ち続ける
  function classSkillOf(className, who) {
    const ch = who && who.char ? who.char : who;
    if (ch && ch.noClassSkill) return null;
    const keep = C.keepClassSkill || {};
    const origin = ch ? ch.baseClass || ch.className : null;
    if (origin && origin !== className && keep[origin]) return keep[origin];
    const m = C.classSkills || {};
    return m[className] || m[baseClassName(className || "")] || null;
  }

  // ---- スキル・属性 ----
  const skills = D.skills.skills;
  // v1.6.3:抽選に出てよいスキルか(抽選・アーケードの持ち越し・トーナメントの交換・スキル選択で共通)
  //   who = { race, className, magic }(magic:魔法の武器を持っている/使う)
  //   兵種スキル(classOnly)は出ない。陽光は魔法だけ。エリートは上級職のあるベオクだけ。
  //   翼の守護はタカ・カラスだけ(onlyClasses)。v1.8.5:大盾はベオクだけ(raceOnly。前はタカ・カラス以外のラグズだけ)
  function skillFits(s, who) {
    if (!s || s.classOnly) return false;
    const laguz = who.race === "ラグズ";
    const base = baseClassName(who.className || "");
    if (s.magicOnly && !who.magic) return false;
    if (s.notMagic && who.magic) return false; // v1.8.6:疾風の刃は魔法を使うキャラには出ない
    if (s.beorcOnly && (laguz || !promotionOf(who.className))) return false;
    // v1.9.6:職業名そのまま(パラディン(弓・男)など)でも照合する
    if (s.onlyClasses && !s.onlyClasses.includes(base) && !s.onlyClasses.includes(who.className || "")) return false;
    if (s.raceOnly && who.race !== s.raceOnly) return false;
    if (s.arcEnemyOnly && !who.arcEnemy) return false; // v2.0.8:慧眼はアーケードの敵だけ
    if (s.laguzOnly && (!laguz || (s.excludeClasses || []).includes(base))) return false;
    return true;
  }
  const elementBonus = D.elementBonus.elements;

  global.GameDB = {
    STAT_KEYS, STAT_LABELS, CATEGORY_LABELS,
    weapons, weaponRenames, weaponsByCategory, specialWeaponsByCategory, weaponSkillsOf, weaponRarity, weaponStars, isEffective, isMarkable, withMark, laguzInfo: D.laguzClasses,
    classes, classByName, baseClassName, promotionOf, classSkillOf, classMaxOf,
    skills, elementBonus, skillFits,
  };
})(window);
