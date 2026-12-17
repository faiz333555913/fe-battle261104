// v1.6.0:アーケードモードの進め方(画面とは別の、計算だけの部分)。
// キャラを1体選び、11連戦を勝ち抜く。
//   ・味方は Lv1 から。倒すごとにレベルが2つ上がる。Lv21 になるところでクラスチェンジ(上級職 Lv1)。
//   ・敵はランダムに生まれたキャラ(キャラ一覧には入らない)。Lv2 から2つずつ上がる。
//     8体目からは上級職(Lv2 から)。5体目からスキルを持つ。11体目(EXTRA)は必ずイナ(赤竜)。
//   ・ラグズは「Lv10 = ベオクの Lv20」の強さ(キャラ作成と同じ)なので、ラグズのレベル = ベオクのレベル − 10 で数える。
//     ラグズの敵は6体目から(Lv2・Lv4)。ラグズの味方は Lv1 のまま進み、ベオクで Lv12 になるところ(6勝目)から2つずつ上がる。
//   v1.9.3:ラグズの味方は1勝ごとに Lv+1(イナ戦までは Lv10 まで)。イナを倒すと Lv+2 と化身の石。アイテムはアーケードの開幕に選ぶ
//   ・スキル:毎回ルーレット / 最初に2つから選んで持ち越し(勝つと、ランダムの2つか倒した敵のスキルと交換できる。
//     10体目を倒したときだけ、交換ではなく2つ目のスキルとして追加)。
//   ・負けてもコンティニューできる。イナ戦は3回まで。10体目を倒すと★、イナを倒すと★★。
// v1.6.1:スキルは「最初に選んで持ち越し」だけ(毎回ルーレットは古い保存データのためだけに残す)。
//   9体目を倒すと2つ目のスキルを追加。10体目からは、1つ目・2つ目のどちらかと交換。
//   アイクモード(全20面):アイク(レンジャー Lv1・てつの剣)で戦う。10体目まではふつうと同じ(Lv20どまり・クラスチェンジなし)。
//   11体目は漆黒の騎士(ラウンド1だけ戦い、耐えればクリア)→ ロードにクラスチェンジ。12〜19体目はLv+3ずつ。
//   18体目はイナ(倒すとラグネルを手に入れる)、19体目はなりそこないの赤竜(ずっと化身)、20体目は漆黒の騎士(ラスボス)。
// v1.6.2:アイクモードの変更(ガトーの改善点リスト v1.6.2)
//   1体目のバンデットは手斧・2体目はてつの斧。ランダムの敵にレンジャー・ロード・ワルキューレは出ない。訓練用の武器は装備しない。
//   12体目からは、敵の武器は★★以上・ラグズも出る。19体目は「なりそこない」。
//   20体目の漆黒の騎士は10ラウンドまでに倒せないとゲームオーバー(負け1回)。
//   コンティニュー3回以内で20体目を倒すと、21体目のアシュナード(変身前 → 倒すとその場で変身後に)と戦える。倒すと ALL CLEAR。
// v1.6.3:アイクモードの変更(ガトーの改善点リスト v1.6.3)
//   18体目はイナではなく、ふつうのランダムの敵(スキル2つ。倒すとラグネルを手に入れるのは同じ)。
//   19体目を倒したときのスキルの交換は、片方が必ず天空。アシュナード戦の前に3つ目のスキルを7つから選べる。
//   アシュナード戦のコンティニューは5回まで(6回目に負けると終わり)。
// v1.6.4:アイクモードの変更(ガトーの改善点リスト v1.6.4)
//   11体目を倒したときのスキルの候補はランダムの2つだけ。15体目からアーマー系(重装)の敵も出る(14体目までは出ない)。
//   19体目を倒すと、ドーピングアイテム3つから1つを選ぶ。20体目を倒したときのスキルの交換は、片方が必ず月光。
//   アシュナード戦の前の3つ目のスキルの候補を変更(大盾・疾風の刃・咆哮・勇将・キャンセル・大器晩成・流星)。
// v1.6.5:アイクモードの変更(ガトーの改善点リスト v1.6.5)
//   3〜6体目の敵の守備は10まで。ランダムの敵のスキルに天空・勇将・瞬殺・援軍は出ない。3つ目のスキルの候補の流星 → 空の祝福。
// v1.8.6:ふつうのアーケードの緩和(ガトーの改善点リスト v1.8.6。アイクモードは変えない)
//   ・3体目までの敵は錬成武器を使わない。6体目からの敵は★2以上の武器を持つ。4体目まではドラゴンナイト・重歩兵が出ない
//   ・7体目を倒すと2つ目のスキルを追加(3on3も。アイクモードは9体目のまま)
//   ・倒した敵の武器が自分でも使えるなら、持っている武器と交換して手に入れられる(1対1だけ)
//   ・流れを「敵のステータス確認 → スキル選択 → バトル準備 → バトル」に。確認のとき、イナ以外の敵を1度だけ変えられる(1対1だけ)
//   ・レベルアップでは、最低でも2つの能力値が上がる(3on3も)
// v2.0.4:1対1の21戦版(ガトー指示「既存の11戦は残しつつ21戦のものも作ってみて」。state.long)
//   ・1〜11体目(イナ)までは11戦版とまったく同じ。イナを倒すと、EXTRA PLUS と同じく Lv+4・3つ目のスキル・★5の武器と交換 → 第2部へ
//   ・12〜20体目:上級職の敵(Lv8から2つずつ、Lv20まで)・ラグズも出る(上級職の Lv+3)・敵のスキルは2つ。敵の変更は第2部でも1度だけ
//   ・15体目を倒すと2回目の店(武器屋は★3〜5・錬成は★3以下)。16体目はアイク(ロード Lv15・守備24)。倒すと★★★
//   ・21体目(FINAL)は闘技場の覇者ヴォルグラン(オリジナル)。倒すと本気の姿になって戦いが続く。倒すと★★★★、第2部のコンティニュー3回以内なら★★★★★
//   ・ヴォルグラン戦のコンティニューは5回まで。ラグズの味方はイナを倒すと Lv+4・化身の石+3回、第2部は1勝ごとに Lv+2(Lv20まで)
// 状態(state)はそのまま JSON にしてブラウザに保存できる形にしてある。
(function (global) {
  "use strict";
  const DB = global.GameDB;

  const STAGES = 11;          // 全部で11戦
  const EXTRA = 11;           // 11体目 = EXTRA(イナ)
  const STAR_STAGE = 10;      // 10体目を倒すと★
  const PROMOTED_FROM = 8;    // 8体目から上級職
  const SKILL_FROM = 5;       // 5体目から敵がスキルを使う
  const INA_TRIES = 3;        // イナ戦は3回まで
  const CLASS_CHANGE_LV = 21; // Lv21 でクラスチェンジ
  // 上級職の敵 LvN は、下級職で Lv(10+N) まで育ってからクラスチェンジした強さ
  // (Lv20 からのクラスチェンジだと、8体目の勝率が1割ほどになり、ほぼ勝てなかったため)
  const PROMO_BASE = 10;

  const ADD_SKILL_STAGE = 9;  // v1.6.1:9体目を倒すと2つ目のスキル(v1.6.0 は10体目)。v1.8.6:アイクモードだけ
  const ADD_SKILL_STAGE_NORMAL = 7; // v1.8.6:ふつうのアーケード(1対1・3on3)は7体目を倒すと2つ目のスキル
  // v1.8.6:倒すと2つ目のスキルを追加できる敵(何体目)
  const addSkillStage = (state) => (isIke(state) ? ADD_SKILL_STAGE : ADD_SKILL_STAGE_NORMAL);
  // v1.8.6:ふつうのアーケードの敵の決まり(ガトー指示)
  const NO_FORGE_UNTIL = 3;          // 3体目までは錬成武器を使わない
  const STRONG_WEAPON_FROM = 6;      // 6体目からは★2以上の武器
  const EARLY_NO_CLASSES = { until: 4, classes: ["ドラゴンナイト", "重歩兵"] }; // 4体目までは出ない
  const MIN_LEVEL_GAINS = 2;         // レベルアップで最低2つの能力値が上がる
  const MAX_LV = 20;
  // v1.9.0:アイテム欄(ふつうのアーケード1対1・ラグズ)。3体目を倒すと4つから1つ選んで手に入れる
  const ITEM_STAGE = 3;
  const ITEMS = {
    // v1.9.4:使える回数 2 → 3(ガトー指示)
    stone: { name: "化身の石", desc: "使うと、その試合は化身ゲージ20(化身した状態)から始まる。アーケードを通して3回まで", uses: 3 },
    bracelet: { name: "半化身の腕輪", desc: "装備すると、いつも化身した状態になる(着けたり外したりできる)。装備中は力・技・速さ・魔防-2、守備-1",
      penalty: { str: -2, skl: -2, spd: -2, res: -2, def: -1 } },
    guard: { name: "ベオクガード", desc: "ベオクから受ける、ラグズに特効の武器の特効が無効になる" },
    statue: { name: "女神の像", desc: "ドーピングアイテム。幸運+2(手に入れたときに使う)", stat: "lck", n: 2 },
  };
  const ITEM_IDS = Object.keys(ITEMS);
  // v2.0.8:アーケードの始まりに選ぶのは化身の石か女神の像(半化身の腕輪・ベオクガードは道具屋の装備品に。ガトー指示)
  const START_ITEMS = ["stone", "statue"];
  // v1.9.0:EXTRA PLUS(ふつうのアーケード1対1)。イナを倒すと12体目にアイク(情報は戦うまで出さない)
  const PLUS = {
    STAGE: 12,
    LV_UP: 4,          // アイク戦の前に自分のレベル+4
    CONTINUES: 5,      // アイク戦のコンティニューは5回まで
    IKE_LV: 5,         // ロード Lv5
    IKE_DEF: 20,       // 守備は20で固定
    SKILLS: ["天空", "挑発"], // 瞬殺は効かない(見えない効果)
    NO_THIRD: ["女神の加護"], // 3つ目のスキルに出さない
    STAR5: 5,          // ★5の武器と交換できる
  };
  const isPlusMode = (state) => !!state && !isIke(state) && !isTeam(state);
  // v2.0.7:イナ戦の前のレベルアップ(10体目を倒したとき、ふだんの分に足す)。ベオクはクラスチェンジのあと+3、ラグズはさらに+2
  const PRE_INA = { beorc: 3, laguz: 2 }; // v2.0.8:ラグズ +5 → +2(ガトー指示)
  // ---- v2.0.4:1対1の21戦版 ----
  const LONG = {
    STAGES: 21,
    IKE: 16,          // 16体目はアイク(中ボス)
    BOSS: 21,         // 21体目(FINAL)は闘技場の覇者ヴォルグラン
    SHOP: 15,         // 15体目を倒すと2回目の店
    SHOP_MIN_STARS: 3, SHOP_MAX_STARS: 5, FORGE_MAX_STARS: 3,
    LV_FROM: 12,      // 12体目の敵の Lv(上級職)。そこから2つずつ上がり、Lv20まで(自動プレイで Lv8 からでは9割以上勝てたため)
    LAGUZ_PLUS: 3,    // 第2部のラグズの敵の Lv = 上級職の敵の Lv + 3(アイクモードと同じ)
    ELITE_FROM: 17,   // 17体目からの敵は★3以上の武器・スキル3つ(Lv20で打ち止めになり、楽に勝てたため)
    IKE_LV: 12, IKE_DEF: 22,
    BOSS_CONTINUES: 5, // ヴォルグラン戦のコンティニューは5回まで(6回目に負けると終わり)
    STAR5_CONTINUES: 3, // 第2部(12〜21体目)のコンティニュー3回以内でヴォルグランを倒すと★★★★★
  };
  const isLong = (state) => !!state && !!state.long && !isIke(state) && !isTeam(state);
  // 11戦版の EXTRA PLUS(12体目のアイク)か
  const isPlusIke = (state) => isPlusMode(state) && !isLong(state);
  // 第2部のコンティニューの回数
  const part2Continues = (state) => Math.max(0, (state.continues || 0) - (state.contAtPart2 || 0));
  // v2.0.4:闘技場の覇者ヴォルグラン(オリジナルのボス。ソードマスター Lv20・属性 雷)。倒すと本気の姿(phase2)になる
  const VOLGRAN = {
    NAME: "ヴォルグラン", TITLE: "闘技場の覇者", CLASS: "ソードマスター(男)", ELEMENT: "雷", COLOR: "#e0b830", CON: 11,
    STATS: { hp: 44, str: 25, mag: 10, skl: 29, spd: 27, lck: 18, def: 19, res: 17 },
    STATS2: { hp: 50, str: 28, mag: 12, skl: 32, spd: 29, lck: 22, def: 21, res: 19 },
    WEAPON: "sword:ぎんの大剣", WEAPON2: "sword:ヴァーグ・カティ",
    SKILLS: ["流星", "回復"], SKILLS2: ["流星", "怒り"],
  };
  function volgran(stage, form = 1) {
    const st = form === 2 ? VOLGRAN.STATS2 : VOLGRAN.STATS;
    const maxStats = Object.fromEntries(DB.STAT_KEYS.map((k) => [k, Math.max(VOLGRAN.STATS[k], VOLGRAN.STATS2[k], 40)]));
    const weapon = form === 2 ? VOLGRAN.WEAPON2 : VOLGRAN.WEAPON;
    const skills = form === 2 ? VOLGRAN.SKILLS2 : VOLGRAN.SKILLS;
    const e = {
      id: `arcade-enemy-${stage}`, enemy: true, boss: true, volgran: form, name: VOLGRAN.NAME, gender: "男", race: "ベオク",
      level: MAX_LV, arcadeLv: MAX_LV, colorHex: VOLGRAN.COLOR, className: VOLGRAN.CLASS, baseClass: "剣士(男)", moveType: "歩行",
      element: VOLGRAN.ELEMENT, kanjiType: "", growth: null, weapons: [weapon], marks: {}, stats: { ...st, con: VOLGRAN.CON }, maxStats,
      weapon, skill: skills[0], extraSkills: skills.slice(1), noElite: true,
      phaseText: form === 2 ? null : `${VOLGRAN.NAME}が本気を出した!`,
    };
    if (form === 1) e.phase2 = volgran(stage, 2);
    return e;
  }

  // ---- v1.6.1:アイクモード ----
  const IKE = {
    STAGES: 20,
    KNIGHT1: 11,   // 漆黒の騎士(ラウンド1だけ。耐えればクリア)
    INA: 18,       // 18体目(倒すとラグネル)。v1.6.3:イナではなく、ふつうのランダムの敵(スキル2つ)
    SKY_STAGE: 19, // v1.6.3:19体目を倒したときのスキルの交換は、片方が必ず天空
    LUNA_STAGE: 20, // v1.6.4:20体目を倒したときのスキルの交換は、片方が必ず月光
    DOPE_STAGE: 19, // v1.6.4:19体目を倒すと、ドーピングアイテム3つから1つを選ぶ
    ARMOR_FROM: 15, // v1.6.4:アーマー系(重装)の敵は15体目から
    ASH_CONTINUES: 5, // v1.6.3:アシュナード戦のコンティニューは5回まで
    FERAL: 19,     // なりそこないの赤竜(ずっと化身)
    BOSS: 20,      // 漆黒の騎士(ラスボス)
    BOSS_ROUNDS: 10, // v1.6.2:20体目の漆黒の騎士は10ラウンドまでに倒す(倒せなければ負け)
    ASHNARD: 21,   // v1.6.2:コンティニュー3回以内で20体目を倒すと、21体目のアシュナード
    BONUS_CONTINUES: 3,
    STRONG_FROM: 12, // v1.6.2:12体目からは、敵の武器は★★以上・ラグズも出る
    LAGUZ_PLUS: 3,   // v1.6.2:12体目からのラグズの敵のレベル = 上級職の敵のレベル + 3
    LV_STEP: 3,    // 12〜19体目はレベルが3つずつ上がる(自分も敵も)
  };
  // アイク:蒼炎の初期値(レンジャー Lv1)と、蒼炎のユニット別の成長率(ガトー提供の表)
  // v1.6.1(ガトー指定):Lv1 HP19 力5 魔力1 技6 速さ7 幸運6 守備5 魔防0 体格9 属性 地
  const IKE_LV1 = { hp: 19, str: 5, mag: 1, skl: 6, spd: 7, lck: 6, def: 5, res: 0 };
  const IKE_CON = 9;
  const IKE_GROWTH = { hp: 75, str: 50, mag: 20, skl: 50, spd: 55, lck: 35, def: 40, res: 40 };
  const IKE_WEAPON = "sword:てつの剣";
  const RAGNELL = "sword:ラグネル";
  const REGAL = "sword:リガルソード"; // 2体目を倒すと手に入る(アイク専用)
  const REGAL_STAGE = 2;
  const LAGUZ_SWORD = "sword:ラグズソード"; // 5体目を倒すと必ず手に入る
  const LAGUZ_SWORD_STAGE = 5;
  // v1.6.1(ガトー指定):1・2体目はバンデット(てつの斧・Lv1/Lv3)。1体目のあと天使の羽衣(HP+7)、4体目のあとてつの剣が錬成武器に
  const BANDIT_STAGES = { 1: 1, 2: 3 };
  const BANDIT_WEAPON = "axe:てつの斧";
  const BANDIT_WEAPONS = { 1: "axe:手斧", 2: "axe:てつの斧" }; // v1.6.2(ガトー指定):1体目は手斧・2体目はてつの斧(v1.6.1 は逆)
  // v1.6.1(ガトー指定):7体目のあとはがねの剣(錬成)、13体目のあとぎんの剣(錬成)。錬成の数値はランダム
  const FORGED_GIFTS = { 7: "sword:はがねの剣", 13: "sword:ぎんの剣" };
  // 8体目のあと:エナジーの雫(力+2)・女神の像(幸運+2)・竜の盾(守備+2)のどれか1つ(ランダム)
  const STAT_ITEM_STAGE = 8;
  const STAT_ITEMS = [{ item: "エナジーの雫", stat: "str", n: 2 }, { item: "女神の像", stat: "lck", n: 2 }, { item: "竜の盾", stat: "def", n: 2 }];
  // 9体目のあと:祈りの剣(アイクモードの祈りは「HPが0になる攻撃を受けるとき、幸運%でHPが1残る」)
  const PRAYER_STAGE = 9, PRAYER_SWORD = "sword:祈りの剣";
  // ラグネル以外の武器は4つまで。5つ目を手に入れるときは1つ手放す
  const WEAPON_LIMIT = 4;
  // v2.0.0(ガトー指示):ふつうのアーケードの1対1で、5体目を倒すと店。お金はなし
  //   ベオク:武器屋。使える武器種の★4以下からランダムに4つ並び、1つだけもらえる。錬成(★2以下だけ)も1本だけ(キャラ作成の錬成と同じ範囲のランダム)
  //   ラグズ:道具屋。聖水・女神の像・化身の石(2回分)・天使の羽衣・野生の血・潜伏の香・獣の本能・王者の咆哮石(v2.0.6)から1つ
  const SHOP = {
    STAGE: 5, SIZE: 4, MAX_STARS: 4, FORGE_MAX_STARS: 2, BUY_LIMIT: 1, FORGE_LIMIT: 1,
    LIMIT: 4, // 持てる武器は4つまで(5つ目をもらうときは1つ手放す)
  };
  const SHOP_ITEMS = {
    holywater: { name: "聖水", desc: "使うと、その試合は魔防+7から始まり、ラウンドごとに-1(試合が終わると切れる)。3回分", holy: 3 },
    statue: { name: "女神の像", desc: "幸運+2(手に入れたときに使う)", stat: "lck", n: 2 },
    stone2: { name: "化身の石(2回分)", desc: "使うと、その試合は化身ゲージ20(化身した状態)から始まる。2回分", stone: 2 },
    robe: { name: "天使の羽衣", desc: "最大HP+7(手に入れたときに使う)", stat: "hp", n: 7 },
    // v2.0.6:ラグズの道具を3つ追加(ガトー指示)。聖水と同じく、バトル準備の「アイテム」で使う試合を選ぶ(使える回数は仮)
    wild: { name: "野生の血", desc: "使うと、その試合は化身ゲージがたまる速さが2倍。化身が解けるのも2倍速い。3回分", use: "wild", uses: 3 },
    incense: { name: "潜伏の香", desc: "使うと、その試合は化身する前の回避+20(化身すると消える)。3回分", use: "incense", uses: 3 },
    instinct: { name: "獣の本能", desc: "使うと、その試合はHPが半分以下になったとき、すぐに化身する。3回分", use: "instinct", uses: 3 },
    roarstone: { name: "王者の咆哮石", desc: "使うと、その試合で化身した瞬間に相手を麻痺させる(そのラウンドの終わりまで相手のスキルが働かない。1試合1回)。2回分", use: "roarstone", uses: 2 },
    // v2.0.8:ラグズの道具屋の見直し(ガトー指示)。闘志の薬と、装備品(ベオクガード・半化身の腕輪・ラグズアーマー。GEAR)
    potion: { name: "闘志の薬", desc: "使うと、その試合は力+6。攻撃するたびに1ずつ下がる(0まで)。2回分", use: "potion", uses: 2 },
    beorcGuard: { name: "ベオクガード", desc: "装備すると、ベオクから受ける、ラグズに特効の武器の特効が無効になる", gear: "beorcGuard" },
    bracelet: { name: "半化身の腕輪", desc: "装備すると、いつも化身した状態になる。装備中は力・技・速さ・魔防-2、守備-1", gear: "bracelet" },
    laguzArmor: { name: "ラグズアーマー", desc: "装備すると守備・魔防+2。化身する前にダメージを受けたときの化身ゲージ+1", gear: "laguzArmor" },
  };
  // v2.0.8:ラグズの道具屋に並ぶ品物(王者の咆哮石のほかは削除。ガトー指示)。持っている装備品は並ばない
  const LAGUZ_SHOP = ["roarstone", "potion", "beorcGuard", "bracelet", "laguzArmor"];
  const laguzShopOptions = (state) => LAGUZ_SHOP.filter((id) => !(SHOP_ITEMS[id].gear && (state.gear || []).includes(SHOP_ITEMS[id].gear)));
  // v2.0.6:使う試合を選ぶ道具(state.itemLeft[use] = 残りの回数、state.itemUse[use] = この試合で使う)と、キャラに付ける印
  const USE_ITEMS = { wild: "wildBlood", incense: "incense", instinct: "instinct", roarstone: "roarStone", shackle: "shackle", potion: "fightPotion" };
  const USE_LAGUZ_ONLY = ["wild", "incense", "instinct", "roarstone", "potion"]; // v2.0.7:魔力の枷はだれでも
  // ================= v2.0.7:装備品・道具(アーケード1対1。ガトー指示) =================
  //   ・炎特化の魔道士・クレリック・神官は、店(5体目のあと・21戦版の15体目のあと)で、道具屋の品物(MAGE_SHOP)から1つもらえる
  //   ・ボス以外の敵は DROP.percent% で品物を1つ持つ(装備できるものは装備している)。倒すと必ず手に入る(ドロップでしか手に入らないものもある)
  //   ・装備品(kind "equip")は持ち物に入り、バトル準備の「アイテム」で1つだけ装備する。道具(use)は聖水と同じく使う試合を選ぶ
  //   who:使える人(knight=騎馬系・アーマー系・ソルジャー系/beorc/laguz/caster=炎特化の魔道士・クレリック・神官)
  const GEAR = {
    priestRing: { name: "神官の指輪", kind: "equip", desc: "装備すると、スキル『祈り』『回復』が付く", skills: ["祈り", "回復"] },
    mageRing: { name: "魔道士の指輪", kind: "equip", desc: "装備すると魔力+2、スキル『陽光』が付く(陽光は魔法の武器で働く)", stats: { mag: 2 }, skills: ["陽光"] },
    shackle: { name: "魔力の枷", kind: "use", uses: 2, desc: "使うと、その試合は魔力+5。3ラウンド目からラウンドの始めごとに魔力-2(最低で-5まで)。2回分" },
    gouma: { name: "剛魔の腕輪", kind: "equip", desc: "装備すると、力の数値が魔力に足される。速さ-2", stats: { spd: -2 }, flag: "gouma" },
    knightGuard: { name: "騎士の護り", kind: "equip", drop: true, who: "knight", desc: "騎馬系・アーマー系・ソルジャー系専用。装備すると守備・魔防+2、アーケードの速さの成長率+30%", stats: { def: 2, res: 2 }, growth: { spd: 30 } },
    laguzGuard: { name: "ラグズガード", kind: "equip", drop: true, who: "beorc", desc: "ベオク専用。装備すると、ラグズから受けるダメージが半分", flag: "laguzGuard" },
    fullGuard: { name: "フルガード", kind: "equip", drop: true, desc: "装備すると、特効を受けない", flag: "fullGuard" },
    fang: { name: "猛牙の首飾り", kind: "equip", drop: true, who: "laguz", desc: "ラグズ専用。装備すると、化身中は力+2・速さ+1", flag: "fang" },
    stone1: { name: "化身の石(1回分)", kind: "stone", drop: true, who: "laguz", desc: "ラグズ専用。化身の石の使える回数+1" },
    sageCharm: { name: "聖者の護符", kind: "equip", drop: true, who: "caster", desc: "炎特化の魔道士・クレリック・神官専用。装備すると魔力+1・魔防+3", stats: { mag: 1, res: 3 } },
    shackleD: { name: "魔力の枷", kind: "use", drop: true, who: "caster", use: "shackle", uses: 1, desc: "炎特化の魔道士・クレリック・神官専用(ドロップは1回分)。使うと、その試合は魔力+5。3ラウンド目から魔力-2ずつ" },
    spirit: { name: "精霊の粉", kind: "dope", drop: true, stat: "mag", n: 2, desc: "ドーピング。魔力+2(手に入れたときに使う)" },
    robe: { name: "天使の衣", kind: "dope", drop: true, stat: "hp", n: 7, desc: "ドーピング。最大HP+7(手に入れたときに使う)" },
    energy: { name: "エナジーの雫", kind: "dope", drop: true, stat: "str", n: 2, desc: "ドーピング。力+2(手に入れたときに使う)" },
    secret: { name: "秘伝の書", kind: "dope", drop: true, stat: "skl", n: 2, desc: "ドーピング。技+2(手に入れたときに使う)" },
    feather: { name: "疾風の羽", kind: "dope", drop: true, stat: "spd", n: 2, desc: "ドーピング。速さ+2(手に入れたときに使う)" },
    statue: { name: "女神の像", kind: "dope", drop: true, stat: "lck", n: 2, desc: "ドーピング。幸運+2(手に入れたときに使う)" },
    dshield: { name: "竜の盾", kind: "dope", drop: true, stat: "def", n: 2, desc: "ドーピング。守備+2(手に入れたときに使う)" },
    talisman: { name: "魔除け", kind: "dope", drop: true, stat: "res", n: 2, desc: "ドーピング。魔防+2(手に入れたときに使う)" },
    // v2.0.8:ラグズの道具屋の装備品(ガトー指示)。ベオクガード・半化身の腕輪は、前はアーケードの始まりに選ぶアイテムだった
    beorcGuard: { name: "ベオクガード", kind: "equip", who: "laguz", desc: "ラグズ専用。装備すると、ベオクから受ける、ラグズに特効の武器の特効が無効になる", flag: "beorcGuard" },
    bracelet: { name: "半化身の腕輪", kind: "equip", who: "laguz", desc: "ラグズ専用。装備すると、いつも化身した状態になる。装備中は力・技・速さ・魔防-2、守備-1",
      stats: { str: -2, skl: -2, spd: -2, res: -2, def: -1 }, set: { alwaysTransformed: true, gaugeStart: 20, bracelet: true } },
    laguzArmor: { name: "ラグズアーマー", kind: "equip", who: "laguz", desc: "ラグズ専用。装備すると守備・魔防+2。化身する前にダメージを受けたときの化身ゲージ+1", stats: { def: 2, res: 2 }, flag: "laguzArmor" },
  };
  const MAGE_SHOP = ["priestRing", "mageRing", "shackle", "gouma"];
  const MAGE_CLASSES = ["クレリック", "神官", "魔道士(炎特化・男)"];
  const DROP = { percent: 5 };
  const KNIGHT_BASES = ["ソルジャー", "ハルバーディア"];
  // 使える人か(state.baseClass か、敵のキャラ)
  function gearFits(id, who) {
    const g = GEAR[id];
    if (!g) return false;
    const cls = DB.classByName[who.baseClass || who.className] || {};
    const laguz = who.race ? who.race === "ラグズ" : !!cls.transform;
    if (g.who === "laguz") return laguz;
    if (g.who === "beorc") return !laguz;
    if (g.who === "caster") return MAGE_CLASSES.includes(who.baseClass || who.className);
    if (g.who === "knight") {
      const mt = who.moveType || cls.moveType;
      return !laguz && (mt === "騎馬" || mt === "重装" || KNIGHT_BASES.includes(DB.baseClassName(who.baseClass || who.className)));
    }
    return true;
  }
  const gearWho = (state, saved) => ({ baseClass: state.baseClass, className: state.className, race: saved ? saved.race : null, moveType: saved ? saved.moveType : null });
  // 手に入れる。装備品は持ち物に(何も装備していなければ装備する)、道具は使える回数、ドーピングはその場で。見せる pending を返す
  function giveGear(state, id, extra = {}) {
    const g = GEAR[id];
    if (!g) return null;
    const base = { type: "boost", gear: id, item: g.name, ...extra };
    if (g.kind === "equip") {
      state.gear = state.gear || [];
      if (!state.gear.includes(id)) state.gear.push(id);
      if (!state.equip) state.equip = id;
      return { ...base, equip: true, equipped: state.equip === id };
    }
    if (g.kind === "use") {
      const use = g.use || id;
      state.itemLeft = state.itemLeft || {}; state.itemUse = state.itemUse || {};
      const u0 = state.itemLeft[use] || 0;
      state.itemLeft[use] = u0 + g.uses; state.itemUse[use] = false;
      return { ...base, use, from: u0, to: state.itemLeft[use] };
    }
    if (g.kind === "stone") {
      const s0 = state.stoneLeft || 0;
      state.stoneLeft = s0 + 1; state.useStone = false;
      return { ...base, stone: true, from: s0, to: state.stoneLeft };
    }
    const before = state.stats[g.stat];
    state.stats[g.stat] = Math.min(before + g.n, (capOf(state) || {})[g.stat] || 99);
    return { ...base, stat: g.stat, from: before, to: state.stats[g.stat] };
  }
  // 装備を切りかえる(id が null なら外す)
  function equipGear(state, id) {
    if (id && !(state.gear || []).includes(id)) return false;
    state.equip = id || null;
    return true;
  }
  // 装備品の効果をキャラ(バトルで使う形)に入れる。能力値・印(flag)・スキル(accSkills)
  function applyGear(c, id) {
    const g = GEAR[id];
    if (!g || g.kind !== "equip") return c;
    for (const [k, v] of Object.entries(g.stats || {})) {
      c.stats[k] = Math.max(0, (c.stats[k] || 0) + v);
      if (c.statsHuman) c.statsHuman[k] = Math.max(0, (c.statsHuman[k] || 0) + v);
    }
    if (g.flag) c[g.flag] = true;
    if (g.set) Object.assign(c, g.set); // v2.0.8:半化身の腕輪
    if (g.skills) c.accSkills = (c.accSkills || []).concat(g.skills);
    c.gearName = g.name;
    return c;
  }
  // ボス以外の敵の持ち物(DROP.percent%)。自分(state)が使える品物から選ぶ。敵も使える装備品なら装備している
  function rollDrop(state, e) {
    if (!e || Array.isArray(e) || e.boss || e.dropChecked || isIke(state) || isTeam(state)) return;
    e.dropChecked = true;
    const rng = global.Rng.createSeededRng(`${state.seed}|drop${state.stage}`);
    if (!rng.percent(DROP.percent)) return;
    const who = { baseClass: state.baseClass, className: state.className, race: state.race || null };
    const pool = Object.keys(GEAR).filter((id) => GEAR[id].drop && gearFits(id, who) && !(GEAR[id].kind === "equip" && (state.gear || []).includes(id)));
    if (!pool.length) return;
    e.drop = pool[rng.int(0, pool.length - 1)];
    const g = GEAR[e.drop];
    if (g.kind === "equip" && gearFits(e.drop, e)) { e.dropEquip = true; applyGear(e, e.drop); }
  }
  const SHOP_ITEM_IDS = Object.keys(SHOP_ITEMS);
  // 7〜9体目の上級職の敵は守備(素の値)が15まで
  const IKE_DEF_CAP = { from: 7, to: 9, def: 15 };
  // v1.6.5:3〜6体目の敵は守備(素の値)が10まで(敵が固く、アイクの攻撃が通らなかったため。ガトー指示)
  const IKE_DEF_CAP_EARLY = { from: 3, to: 6, def: 10 };
  // v1.6.5:アイクモードのランダムの敵には出ないスキル(ガトー指示)
  const IKE_NO_ENEMY_SKILLS = ["天空", "勇将", "瞬殺", "援軍"];
  const NORMAL_NO_ENEMY_SKILLS = ["天空"]; // v1.9.6(ガトー指示)
  // v1.6.7:アーケードのランダムの敵に出さないスキル(ふつう・アイクモードとも)
  const NO_ENEMY_SKILLS = ["女神の加護", "転写"]; // v2.0.7:転写は味方専用 v2.0.8:転写はベオク専用(敵は武器が1つなので今までどおり持たない)
  // 18体目のイナ:半化身の指輪(化身ゲージ20でスタート)・能力値を下げる
  const IKE_INA_DELTA = { str: -5, skl: -2, spd: -1, def: -2, res: -2 };
  const ROBE_STAGE = 1, ROBE_HP = 7;
  const FORGE_STAGE = 4;
  const ALONDITE = "sword:エタルド";
  // 漆黒の騎士(名前はジェネラル。能力値の上限は「ジェネラル(漆黒の騎士)」)
  const KNIGHT_STATS = { hp: 60, str: 30, mag: 17, skl: 30, spd: 27, lck: 11, def: 30, res: 22 };
  const KNIGHT_CON = 13;
  // 11体目の漆黒の騎士の手加減(2回攻撃しない・必殺が出ない)。ガトーの判断で「指定どおり(手加減なし)」(耐えられる確率は約2%)
  const KNIGHT1_HOLD_BACK = false;
  // なりそこないの赤竜(化身後の値。ずっと化身している)
  const FERAL_STATS = { hp: 75, str: 36, mag: 5, skl: 26, spd: 22, lck: 8, def: 33, res: 25 };
  const FERAL_CON = 20;
  // v1.6.2:アシュナード(21体目。ディン国王・Lv20・属性 炎・グルグラント。スキル 恐怖・回復・女神の加護)
  // 変身前を倒すと、その場で変身後になって戦いが続く(次のラウンドへ)
  const ASHNARD_STATS = { hp: 60, str: 35, mag: 16, skl: 27, spd: 27, lck: 0, def: 35, res: 26 };
  const ASHNARD2_STATS = { hp: 80, str: 40, mag: 25, skl: 30, spd: 28, lck: 10, def: 35, res: 30 };
  const ASHNARD_CON = 14;
  const GURGURANT = "sword:グルグラント";
  // v1.6.2:アイクモードのランダムの敵に出さない職業(上級職の名前も見る)と、装備しない武器
  const IKE_NO_CLASSES = ["レンジャー", "ロード", "ワルキューレ"];
  // v1.7.2:ふつうのアーケード(3on3も)のランダムの敵に出さない職業(ガトー指定。下級職の名前も上級職の名前も見る)
  const NORMAL_NO_CLASSES = ["レンジャー", "クレリック", "ワルキューレ"];
  // v1.9.0:ふつうのアーケードの上級職の敵にワルキューレを出す(クレリックからクラスチェンジ。武器はソニックソードだけ)
  const VALKYRIE = { from: "クレリック", to: "ワルキューレ", weapon: "sword:ソニックソード" };
  // v1.6.3:アシュナード戦の前に選べる3つ目のスキル(ガトー指定)
  // v1.6.4(ガトー指定):大盾・疾風の刃・咆哮・勇将・キャンセル・大器晩成・流星
  // v1.6.5(ガトー指定):流星 → 空の祝福
  const THIRD_SKILLS = ["大盾", "疾風の刃", "咆哮", "勇将", "キャンセル", "大器晩成", "空の祝福"];
  // v1.6.4:19体目のあとに選べるドーピングアイテム(この中からランダムに3つ)
  const DOPE_ITEMS = [
    { item: "天使の衣", stat: "hp", n: 7 }, { item: "エナジーの雫", stat: "str", n: 2 }, { item: "秘伝の書", stat: "skl", n: 2 },
    { item: "疾風の羽", stat: "spd", n: 2 }, { item: "女神の像", stat: "lck", n: 2 }, { item: "竜の盾", stat: "def", n: 2 }, { item: "魔除け", stat: "res", n: 2 },
  ];
  const isTraining = (id) => !!DB.weapons[id] && DB.weapons[id].name.includes("訓練用");
  const isIke = (state) => !!state && state.mode === "ike";
  // v1.6.2:アイクモードは、21体目に進めるようになったら全21面
  const stagesOf = (state) => (isIke(state) ? (state.bonus ? IKE.ASHNARD : IKE.STAGES) : isLong(state) ? LONG.STAGES : state && state.plus ? PLUS.STAGE : STAGES);
  // 最後の敵(ふつうはEXTRAのイナ、アイクモードは漆黒の騎士)
  const isFinal = (state, stage) => stage === stagesOf(state);

  const LAGUZ_FROM = 6;       // ラグズの敵は6体目から
  const LAGUZ_LV_GAP = 10;    // ラグズのレベル = ベオクのレベル − 10
  const isLaguz = (c) => !!c && c.race === "ラグズ";
  // v1.9.3:ラグズの味方のレベル(ガトー指示)。敵を倒すたびに Lv+1、イナ戦までは Lv10 で打ち止め。
  //   イナを倒すと(EXTRA PLUS へ進むとき)Lv+2 と化身の石(ベオクの Lv+4 のかわり)
  const LAGUZ_LV_CAP = 10;
  const LAGUZ_INA_LV = 2;
  // v1.9.4:ラグズは9体目を倒すと、エナジーの雫(力+2)と化身の石(使える回数+3)を手に入れる(イナのあとの化身の石は廃止。ガトー指示)
  const LAGUZ_GIFT_STAGE = 9;
  const laguzUps = (level) => (level < LAGUZ_LV_CAP ? 1 : 0);
  // cleared 体倒したときの味方のレベル(ベオク:1,3,5…。ラグズ:ベオクのレベル − 10、最低1)
  const playerLevelAfter = (laguz, cleared) => (laguz ? Math.max(1, 2 * cleared + 1 - LAGUZ_LV_GAP) : 2 * cleared + 1);

  // 敵のレベル:ベオクは 2,4,6…14。8体目からは上級職で 2,4,6。ラグズ(6・7体目)はベオクのレベル − 10 で 2,4
  function enemyLevel(stage, laguz, mode) {
    // v1.6.1:アイクモードの12〜17体目は、10体目(上級職Lv6)から3つずつ(Lv20まで)
    if (mode === "ike" && stage > IKE.KNIGHT1) return Math.min(MAX_LV, (STAR_STAGE - PROMOTED_FROM + 1) * 2 + IKE.LV_STEP * (stage - IKE.KNIGHT1));
    // v2.0.4:21戦版の第2部(12体目から)。上級職 Lv8 から2つずつ(Lv20まで)
    if (mode === "long" && stage > EXTRA) return Math.min(MAX_LV, LONG.LV_FROM + 2 * (stage - EXTRA - 1));
    if (stage === EXTRA) return 10;
    if (stage >= PROMOTED_FROM) return (stage - PROMOTED_FROM + 1) * 2;
    return laguz ? Math.max(1, stage * 2 - LAGUZ_LV_GAP) : stage * 2;
  }

  // ---- 能力値の計算 ----
  // 1回分のレベルアップ(成長率で上がる。上限で頭打ち)。stats を書きかえ、上がった分を返す
  function rollLevel(stats, growth, max, rng) {
    const gains = {};
    for (const k of DB.STAT_KEYS) {
      const g = (growth && growth[k]) || 0;
      const gain = Math.floor(g / 100) + (rng.percent(g % 100) ? 1 : 0);
      const cap = max ? max[k] : 99;
      const v = Math.max(stats[k], Math.min(stats[k] + gain, cap));
      gains[k] = v - stats[k];
      stats[k] = v;
    }
    return gains;
  }
  // v1.8.6:レベルアップの最低保証。上がった能力値が min より少なければ、上がっていない能力値(上限でないもの)から
  //   成長率の高いものほど選ばれやすいように選んで+1する。stats・gains を書きかえる
  function ensureMinGains(stats, gains, growth, max, rng, min = MIN_LEVEL_GAINS) {
    let got = DB.STAT_KEYS.filter((k) => gains[k] > 0).length;
    while (got < min) {
      const cand = DB.STAT_KEYS.filter((k) => !(gains[k] > 0) && stats[k] < (max ? max[k] : 99));
      if (!cand.length) break;
      const w = (k) => Math.max(1, (growth && growth[k]) || 0);
      let r = rng.next() * cand.reduce((a, k) => a + w(k), 0), pick = cand[cand.length - 1];
      for (const k of cand) { r -= w(k); if (r < 0) { pick = k; break; } }
      stats[pick]++; gains[pick] = 1; got++;
    }
    return gains;
  }
  // クラスチェンジ:能力値 + (上級職の基本値 − 今の職業の基本値)。上限は上級職の上限(エリートと同じ計算)
  function promoteStats(stats, p) {
    const before = { ...stats };
    for (const k of DB.STAT_KEYS) stats[k] = Math.max(stats[k], Math.min(stats[k] + (p.base[k] - p.from[k]), p.max[k]));
    return Object.fromEntries(DB.STAT_KEYS.map((k) => [k, stats[k] - before[k]]));
  }
  // ラグズの化身後の能力値(化身前 + 化身の上がり幅。上限は化身後の上限)
  function transformed(human, className) {
    const cls = DB.classByName[className];
    const out = { ...human };
    if (!cls || !cls.transform) return out;
    for (const k of DB.STAT_KEYS) out[k] = Math.min(human[k] + cls.transform[k], cls.transformedMax[k]);
    return out;
  }
  // 能力値の上限(上級職なら上級職の上限。ラグズは化身前の上限)
  function capOf(state) {
    if (state.promoted) { const p = DB.promotionOf(state.baseClass); if (p) return p.max; }
    const cls = DB.classByName[state.baseClass];
    return cls ? cls.max : null;
  }
  // Lv1 の能力値(ラグズは化身前)。v1.4.0 より前のキャラは入力から作り直して求める
  function lv1Stats(char) {
    if (char.statsLv1) return { ...char.statsLv1 };
    if (char.inputs && global.Generator) {
      const n = global.Generator.normalizeInputs(char.inputs);
      if (n.ok) { const g = global.Generator.generateCharacter(n.value); if (g.statsLv1) return { ...g.statsLv1 }; }
    }
    const cls = DB.classByName[char.className];
    return cls ? { ...cls.base } : { ...char.stats };
  }

  // ---- スキル ----
  // 味方が持てるスキル(抽選と同じ範囲。陽光は魔法の武器を持っているときだけ、エリートは上級職のあるベオクだけ)
  // v1.6.3:判定は DB.skillFits と同じ(翼の守護はタカ・カラスだけ、v1.8.5:大盾はベオクだけ)
  function skillPoolFor(char, className) {
    const magic = (char.weapons || []).some((id) => DB.weapons[id] && DB.weapons[id].isMagic);
    return DB.skills.filter((s) => DB.skillFits(s, { race: char.race, className: className || char.className, magic }));
  }
  const usable = (char, className, name) => skillPoolFor(char, className).some((s) => s.name === name);
  // 重みつきで n 個(同じものは選ばない。exclude のスキルも選ばない)
  function drawSkills(pool, n, exclude, rng) {
    const no = global.Config.noRouletteSkills || []; // v1.7.1:女神の加護は出ない
    let rest = pool.filter((s) => !exclude.includes(s.name) && !no.includes(s.name));
    const out = [];
    while (out.length < n && rest.length) {
      const total = rest.reduce((a, s) => a + (s.weight ?? 1), 0);
      let r = rng.next() * total, pick = rest[rest.length - 1];
      for (const s of rest) { r -= s.weight ?? 1; if (r < 0) { pick = s; break; } }
      out.push(pick.name);
      rest = rest.filter((s) => s !== pick);
    }
    return out;
  }

  // ---- 敵 ----
  // EXTRA:イナ(赤竜)。能力値は化身後の値(このゲームのラグズの能力値の見せ方と同じ)。化身ゲージの初期値は0(幸運は使わない)
  // v2.0.7:守備・魔防 25 → 23(ガトー指示)
  const INA_STATS = { hp: 52, str: 25, mag: 9, skl: 20, spd: 18, lck: 14, def: 23, res: 23 };
  function ina() {
    const className = "赤竜(女)";
    const cls = DB.classByName[className];
    const stats = { ...INA_STATS, con: 18 };
    const human = { con: 18 };
    for (const k of DB.STAT_KEYS) human[k] = Math.max(0, stats[k] - (cls && cls.transform ? cls.transform[k] : 0));
    return {
      id: "arcade-enemy-11", enemy: true, boss: true, name: "イナ", gender: "女", race: "ラグズ",
      level: 10, arcadeLv: 10, colorHex: "#d94545", className, moveType: cls ? cls.moveType : "歩行", element: "地", kanjiType: "",
      growth: null, weapons: [cls ? cls.fixedWeapon : "laguz:ブレス(赤竜)"], marks: {}, stats, statsHuman: human,
      gaugeStart: 0, weapon: cls ? cls.fixedWeapon : "laguz:ブレス(赤竜)", skill: "回復", extraSkills: ["祈り", "地の祝福"],
    };
  }

  // v1.6.1:漆黒の騎士(Lv20・属性 闇・エタルド)。スキル 回復・月光・エンブラの加護(女神の加護と同じ効果)。v1.9.3:女神の加護に
  // 11体目はラウンド1だけ戦う(roundOne)。20体目はラスボス
  function blackKnight(stage) {
    const max = DB.classMaxOf ? DB.classMaxOf("ジェネラル(漆黒の騎士)") : null;
    return {
      id: `arcade-enemy-${stage}`, enemy: true, boss: true, blackKnight: true, roundOne: stage === IKE.KNIGHT1,
      roundLimit: stage === IKE.BOSS ? IKE.BOSS_ROUNDS : null, // v1.6.2:20体目は10ラウンドまで
      holdBack: stage === IKE.KNIGHT1 && KNIGHT1_HOLD_BACK,
      name: "漆黒の騎士", gender: "男", race: "ベオク", level: MAX_LV, arcadeLv: MAX_LV, colorHex: "#3b3b4a",
      className: "ジェネラル", baseClass: "ジェネラル", moveType: "重装", element: "闇", kanjiType: "",
      growth: null, weapons: [ALONDITE], marks: {}, stats: { ...KNIGHT_STATS, con: KNIGHT_CON }, maxStats: max,
      weapon: ALONDITE, skill: "回復", extraSkills: ["月光", "女神の加護"], // v1.9.3:エンブラの加護 → 女神の加護(ガトー指示)
    };
  }
  // v1.6.1:なりそこないの赤竜(19体目。v1.6.2 で名前を「なりそこない」に)。化身ゲージは20のまま(ずっと化身後)。スキルなし
  function feral(stage) {
    const className = "赤竜(男)";
    const cls = DB.classByName[className];
    const stats = { ...FERAL_STATS, con: FERAL_CON };
    return {
      id: `arcade-enemy-${stage}`, enemy: true, boss: true, feral: true, name: "なりそこない", gender: "男", race: "ラグズ",
      level: MAX_LV, arcadeLv: MAX_LV, colorHex: "#8a2a22", className, moveType: cls ? cls.moveType : "歩行", element: "炎", kanjiType: "",
      growth: null, weapons: [cls ? cls.fixedWeapon : "laguz:ブレス(赤竜)"], marks: {}, stats, statsHuman: { ...stats },
      gaugeStart: 20, alwaysTransformed: true, weapon: cls ? cls.fixedWeapon : "laguz:ブレス(赤竜)", skill: null, extraSkills: [],
    };
  }
  // v1.6.2:アシュナード。form 1 = 変身前(倒すと phase2 の変身後になる)、form 2 = 変身後
  function ashnard(stage, form = 1) {
    const stats = form === 2 ? ASHNARD2_STATS : ASHNARD_STATS;
    const maxStats = Object.fromEntries(DB.STAT_KEYS.map((k) => [k, Math.max(ASHNARD_STATS[k], ASHNARD2_STATS[k], 40)]));
    const e = {
      id: `arcade-enemy-${stage}`, enemy: true, boss: true, ashnard: form, name: "アシュナード", gender: "男", race: "ベオク",
      level: MAX_LV, arcadeLv: MAX_LV, colorHex: "#7a1f2b", className: "ディン国王", baseClass: "ディン国王", moveType: "飛行", element: "炎", kanjiType: "",
      growth: null, weapons: [GURGURANT], marks: {}, stats: { ...stats, con: ASHNARD_CON }, maxStats,
      weapon: GURGURANT, skill: "恐怖", extraSkills: ["回復", "女神の加護"],
    };
    if (form === 1) e.phase2 = ashnard(stage, 2);
    return e;
  }
  // v1.6.1:アイクモード18体目のイナ。半化身の指輪(化身ゲージ20でスタート)、能力値は 力-5 技-2 速さ-1 守備-2 魔防-2
  function ikeIna(stage) {
    const e = { ...ina(), id: `arcade-enemy-${stage}`, gaugeStart: 20, accessory: "半化身の指輪" };
    e.stats = { ...e.stats };
    e.statsHuman = { ...e.statsHuman };
    for (const [k, d] of Object.entries(IKE_INA_DELTA)) {
      e.stats[k] = Math.max(0, e.stats[k] + d);
      e.statsHuman[k] = Math.max(0, e.statsHuman[k] + d);
    }
    return e;
  }
  // アイクが使える武器か(レンジャー・ロードは剣)
  function ikeCanUse(state, id) {
    const w = DB.weapons[id];
    const cls = DB.classByName["レンジャー"];
    return !!w && !w.exclusive && (cls ? cls.weaponCategories : ["sword"]).includes(w.category);
  }
  // v1.6.1:アイク(アイクモードの自分のキャラ。キャラ一覧には入らない)
  function ikeChar(state) {
    const weapons = state && state.weapons ? state.weapons.slice() : [IKE_WEAPON];
    return {
      id: "arcade-ike", ike: true, name: "アイク", gender: "男", race: "ベオク", className: "レンジャー", level: 1,
      colorHex: "#3d6fd8", element: "地", kanjiType: "", moveType: "歩行", growth: { ...IKE_GROWTH },
      weapons, marks: state && state.marks ? { ...state.marks } : {}, stats: { ...IKE_LV1, con: IKE_CON }, statsLv1: { ...IKE_LV1, con: IKE_CON },
    };
  }
  // 保存されたキャラ(アイクモードならアイク)
  const savedChar = (state, find) => (isIke(state) ? ikeChar(state) : find(state.charId));

  // stage 体目の敵を作る。seed が同じなら同じ敵(コンティニューしても同じ相手)
  // v1.6.1:アイクモードの1・2体目(バンデット・てつの斧)。名前・属性・色はランダム、能力値はキャラ作成と同じ作り方(職業の基本値+個人差、成長率で上げる)
  function bandit(stage, seed) {
    const rng = global.Rng.createSeededRng(`${seed}|bandit${stage}`);
    const C = global.Config;
    let g = null;
    for (let i = 0; i < 20 && !g; i++) {
      const n = global.Generator.normalizeInputs(global.RandomChar.randomInputs(() => rng.next(), { race: "ベオク", gender: "男" }));
      if (n.ok) g = global.Generator.generateCharacter(n.value);
    }
    const cls = DB.classByName["バンデット"];
    const level = BANDIT_STAGES[stage];
    const weapon = BANDIT_WEAPONS[stage] || BANDIT_WEAPON;
    const growth = {}, stats = {};
    for (const k of DB.STAT_KEYS) {
      growth[k] = Math.max(5, cls.growth[k] + rng.int(C.personalGrowthRange[0], C.personalGrowthRange[1]));
      stats[k] = Math.min(cls.base[k] + rng.int(0, k === "hp" ? C.personalBaseMax + 1 : C.personalBaseMax), cls.max[k]);
    }
    for (let lv = 1; lv < level; lv++) rollLevel(stats, growth, cls.max, rng);
    return {
      id: `arcade-enemy-${stage}`, enemy: true, inputs: g.inputs, name: g.name, gender: "男", race: "ベオク",
      level, arcadeLv: level, colorHex: g.colorHex, className: "バンデット", baseClass: "バンデット", moveType: cls.moveType, element: g.element,
      kanjiType: g.kanjiType, growth, weapons: [weapon], marks: {}, stats: { ...stats, con: cls.con }, weapon, skill: null, extraSkills: [],
      noClassSkill: true, // v1.9.6:アイクモードの1・2体目のバンデットには兵種スキル(必殺+5)を付けない
    };
  }

  // v1.9.6:アイクモードの敵には ikeMode を付ける(『勇将』を原作と同じ1.5倍にするため)
  function makeEnemy(stage, seed, mode) {
    const e = makeEnemy0(stage, seed, mode);
    if (mode === "ike" && e) e.ikeMode = true;
    return e;
  }
  function makeEnemy0(stage, seed, mode) {
    if (mode === "ike") {
      if (BANDIT_STAGES[stage]) return bandit(stage, seed);
      if (stage === IKE.KNIGHT1 || stage === IKE.BOSS) return blackKnight(stage);
      if (stage === IKE.FERAL) return feral(stage);
      if (stage === IKE.ASHNARD) return ashnard(stage);
    } else if (stage === EXTRA) return ina();
    else if (mode === "long" && stage === LONG.BOSS) return volgran(stage); // v2.0.4
    const rng = global.Rng.createSeededRng(`${seed}|enemy${stage}`);
    const rand = () => rng.next();
    const promoted = stage >= PROMOTED_FROM;
    const ike = mode === "ike";
    const strong = ike && stage >= IKE.STRONG_FROM; // v1.6.2:12体目から(★★以上の武器・ラグズも出る)
    const part2 = mode === "long" && stage > EXTRA; // v2.0.4:21戦版の第2部(ラグズも出る・スキル2つ)
    // v1.6.2:アイクモードで使える武器(訓練用は装備しない。12体目からは★★以上)
    // v1.8.6:ふつうのアーケードの6体目からも★2以上(ラグズは除く)
    const strongW = strong || (!ike && stage >= STRONG_WEAPON_FROM);
    const minStars = mode === "long" && stage >= LONG.ELITE_FROM ? 3 : strongW ? 2 : 0; // v2.0.4:21戦版の17体目からは★3以上
    const usableWeapons = (c) => c.weapons.filter((id) => DB.weapons[id] && !(ike && isTraining(id))
      && !(minStars && !isLaguz(c) && DB.weaponStars(DB.weapons[id]) < minStars));
    // v1.6.2:アイクモードに出さない敵(レンジャー・ロード・ワルキューレ、使える武器がない)
    const ikeOk = (c) => {
      const to = promoted && DB.promotionOf(c.className) ? DB.promotionOf(c.className).name : c.className;
      // v1.6.4:アーマー系(重装)は15体目から
      if (c.moveType === "重装" && stage < IKE.ARMOR_FROM) return false;
      return !IKE_NO_CLASSES.includes(c.className) && !IKE_NO_CLASSES.includes(to) && usableWeapons(c).length > 0;
    };
    // v1.7.2:ふつうのアーケードは、レンジャー・クレリック・ワルキューレを出さない
    const normalOk = (c) => {
      const to = promoted && DB.promotionOf(c.className) ? DB.promotionOf(c.className).name : c.className;
      if (promoted && c.className === VALKYRIE.from && to === VALKYRIE.to) return !!DB.weapons[VALKYRIE.weapon]; // v1.9.0
      // v1.8.6:4体目まではドラゴンナイト・重歩兵が出ない。6体目からは★2以上の武器がないキャラは出ない
      if (stage <= EARLY_NO_CLASSES.until && EARLY_NO_CLASSES.classes.includes(DB.baseClassName(c.className))) return false;
      if (usableWeapons(c).length === 0) return false;
      return !NORMAL_NO_CLASSES.includes(c.className) && !NORMAL_NO_CLASSES.includes(to);
    };
    let g = null;
    for (let i = 0; i < 200 && !g; i++) {
      // 5体目まで・8体目からはベオクだけ(ラグズは Lv1 でもベオクの Lv10 くらいの強さがあるため)
      // v1.6.2:アイクモードの12体目からはラグズも出る
      const beorcOnly = (promoted && !strong && !part2) || stage < LAGUZ_FROM;
      const n = global.Generator.normalizeInputs(global.RandomChar.randomInputs(rand, beorcOnly ? { race: "ベオク" } : {}));
      // v1.8.6:アーケードのランダムの敵は、ちくわソードもまれに持つ(arcadeEnemy)
      if (n.ok) g = global.Generator.generateCharacter(n.value, null, { arcadeEnemy: true });
      if (g && ike && !ikeOk(g)) g = null;
      if (g && !ike && !normalOk(g)) g = null;
    }
    const laguz = isLaguz(g);
    // v1.6.2:12体目からのラグズは、上級職の敵のレベル + 3(Lv20まで)。
    //   同じレベルだと勝率がほぼ100%、+10だと2割ほどだったので、上級職の敵と同じくらい(7〜9割)になるように決めた
    const level = strong && laguz ? Math.min(MAX_LV, enemyLevel(stage, false, mode) + IKE.LAGUZ_PLUS)
      : part2 && laguz ? Math.min(MAX_LV, enemyLevel(stage, false, mode) + LONG.LAGUZ_PLUS) : enemyLevel(stage, laguz, mode);
    const cls = DB.classByName[g.className];
    let className = g.className, max = cls.max, stats;
    if (promoted && !laguz && DB.promotionOf(g.className)) {
      // 上級職:下級職で Lv(PROMO_BASE + Lv) まで育ってからクラスチェンジした強さ(表示の Lv は上級職のレベル)
      // v1.6.1:下級職は Lv20 まで。それより上の分は、上級職になってから育てる(アイクモードの12体目から)
      const p = DB.promotionOf(g.className);
      stats = { ...g.statsLv1 };
      const baseLv = Math.min(MAX_LV, PROMO_BASE + level);
      for (let lv = 1; lv < baseLv; lv++) rollLevel(stats, g.growth, cls.max, rng);
      promoteStats(stats, p);
      for (let lv = baseLv; lv < PROMO_BASE + level; lv++) rollLevel(stats, g.growth, p.max, rng);
      className = p.name;
      max = p.max;
    } else {
      stats = { ...g.statsLv1 };
    }
    if (!promoted || laguz) for (let lv = 1; lv < level; lv++) rollLevel(stats, g.growth, max, rng);
    const con = g.stats.con;
    const e = {
      id: `arcade-enemy-${stage}`, enemy: true, inputs: g.inputs, name: g.name, gender: g.gender, race: g.race,
      level, arcadeLv: level, colorHex: g.colorHex, className, baseClass: g.className, moveType: g.moveType, element: g.element,
      kanjiType: g.kanjiType, growth: g.growth, weapons: g.weapons.slice(), marks: g.marks || {},
      stats: { ...stats, con },
    };
    // v1.6.1:アイクモード7〜9体目の上級職は守備が15まで(属性・補正・スキルで上がる分は別)
    if (mode === "ike" && className !== g.className && stage >= IKE_DEF_CAP.from && stage <= IKE_DEF_CAP.to) e.stats.def = Math.min(e.stats.def, IKE_DEF_CAP.def);
    if (laguz) { e.statsHuman = { ...stats, con }; e.stats = { ...transformed(stats, g.className), con }; }
    // v1.6.5:アイクモード3〜6体目は守備が10まで(ラグズは化身前・化身後とも)
    if (ike && stage >= IKE_DEF_CAP_EARLY.from && stage <= IKE_DEF_CAP_EARLY.to) {
      e.stats.def = Math.min(e.stats.def, IKE_DEF_CAP_EARLY.def);
      if (e.statsHuman) e.statsHuman.def = Math.min(e.statsHuman.def, IKE_DEF_CAP_EARLY.def);
    }
    // v1.8.6:ふつうのアーケードの3体目までは錬成武器を使わない(錬成を外す)
    if (!ike && stage <= NO_FORGE_UNTIL) e.marks = {};
    // v1.9.0:ワルキューレはソニックソードだけ(剣で戦う戦乙女)
    if (!ike && className === VALKYRIE.to) { e.weapons = [VALKYRIE.weapon]; e.marks = {}; e.valkyrie = true; }
    // 武器:4体目までは一番★の少ない武器(はじめは手ごろな相手に)。5体目からはランダム
    const ws = e.valkyrie ? e.weapons.slice() : usableWeapons(e);
    if (ike) e.weapons = e.weapons.filter((id) => !isTraining(id)); // v1.6.2:訓練用の武器は持たない
    if (stage < SKILL_FROM) {
      e.weapon = ws.slice().sort((a, b) => DB.weaponStars(DB.weapons[a]) - DB.weaponStars(DB.weapons[b]))[0];
    } else {
      e.weapon = rng.pick(ws);
    }
    // スキル:5体目から(抽選と同じ。武器スキルとかぶらない)
    const unit = global.Battle.makeUnit(e, e.weapon, "right");
    unit.arcEnemy = true; // v2.0.8:アーケードの敵専用のスキル(慧眼)も抽選に入る
    // v1.6.5:アイクモードでは天空・勇将・瞬殺・援軍は出ない
    // v1.6.7:ランダムの敵は(ふつう・アイクとも)女神の加護を持たない。持つのはアシュナードだけ
    // v1.9.6:ふつうのアーケード(1対1・3on3)の敵にも天空は出ない(アイクモードは前から出ない)
    const noSkills = (ike ? IKE_NO_ENEMY_SKILLS : NORMAL_NO_ENEMY_SKILLS).concat(NO_ENEMY_SKILLS);
    e.skill = stage >= SKILL_FROM ? global.Battle.drawSkill(unit, rng, noSkills) : null;
    e.extraSkills = [];
    // v1.6.3:アイクモードの18体目はスキル2つ(ランダム・同じものは選ばない)
    if (((ike && stage === IKE.INA) || part2) && e.skill) { // v2.0.4:21戦版の第2部もスキル2つ
      let s2 = null;
      for (let i = 0; i < 40 && (!s2 || s2 === e.skill); i++) s2 = global.Battle.drawSkill(unit, rng, noSkills);
      if (s2 && s2 !== e.skill) e.extraSkills = [s2];
      // v2.0.4:21戦版の17体目からはスキル3つ
      if (part2 && stage >= LONG.ELITE_FROM && e.extraSkills.length) {
        let s3 = null;
        for (let i = 0; i < 40 && (!s3 || s3 === e.skill || s3 === e.extraSkills[0]); i++) s3 = global.Battle.drawSkill(unit, rng, noSkills);
        if (s3 && s3 !== e.skill && s3 !== e.extraSkills[0]) e.extraSkills.push(s3);
      }
    }
    // v2.0.3:アーケードの敵はマイスキル(旧マイスキル)を持たない(ガトー指示。v2.0.1〜v2.0.2は5体目から持っていた)
    return e;
  }

  // ---- 進行 ----
  // char:選んだキャラ(保存されたもの)。opts:{ skillMode:"random"|"carry", rng }
  function create(char, opts = {}) {
    const rng = opts.rng;
    const mode = opts.mode === "ike" ? "ike" : "normal";
    if (mode === "ike") char = ikeChar(null);
    const human = lv1Stats(char);
    delete human.con;
    const state = {
      v: 1,
      mode,                 // v1.6.1:"normal" / "ike"(アイクモード)
      charId: char.id,
      skillMode: opts.skillMode === "carry" ? "carry" : "random",
      seed: opts.seed || String(Math.floor(rng.next() * 1e9)),
      stage: 1,             // いま戦う敵(1〜11)
      cleared: 0,           // 倒した敵の数
      level: 1,
      baseClass: char.className,
      className: char.className,
      race: char.race,      // v2.0.7:ドロップの品物を選ぶため
      promoted: false,
      stats: human,         // 今の能力値(ラグズは化身前。体格は含まない)
      skills: [],           // 持ち越しのスキル([1つ目, 2つ目])
      weapon: null,         // 最後に選んだ武器
      weapons: mode === "ike" ? [IKE_WEAPON] : null, // v1.6.1:アイクモードの武器(18体目のあとラグネルが増える)
      seen: {},             // v1.6.1:見たイベント(v1.6.2 では使っていない)
      bonus: false,         // v1.6.2:21体目(アシュナード)に進める(コンティニュー3回以内で20体目を倒した)
      enemies: {},          // 作った敵(コンティニューしても同じ)
      continues: 0,
      inaTries: 0,
      stars: 0,
      done: false,
      result: null,         // "clear"(イナを倒した)/"over"(イナに3回負けた)/"giveup"
      pending: [],          // これから見せるレベルアップ・スキルの選択
    };
    if (mode === "normal" && opts.long && !opts.team) state.long = true; // v2.0.4:1対1の21戦版
    if (mode === "normal" && opts.road && !opts.team) roadInit(state); // 試作:遠征モード
    // v1.9.3:ラグズ(ふつうのアーケード1対1)は、開幕にアイテムを1つ選ぶ(前は3体目を倒したとき)
    if (mode === "normal" && isLaguz(char) && !opts.team) state.pending.push({ type: "itempick", options: START_ITEMS.slice() }); // v2.0.8:化身の石か女神の像
    if (state.skillMode === "carry") {
      state.pending.push({ type: "skill", mode: "start", options: drawSkills(skillPoolFor(char), 2, [], rng).map((name) => ({ name, from: "random" })) });
    }
    return state;
  }

  // v1.9.0:EXTRA PLUS のアイク。レンジャーLv1(アイクモードと同じ能力値・成長率)から Lv20 まで育ってロードにクラスチェンジ → ロード Lv5。
  //   守備は20で固定。武器はリガルソード(ここまでノーコンティニューならラグネル)。スキルは天空・挑発(瞬殺は効かない)
  // v2.0.4:21戦版の16体目にも出す(stage・lv・def を変える)
  function plusIke(state, stage = PLUS.STAGE, ikeLv = PLUS.IKE_LV, ikeDef = PLUS.IKE_DEF) {
    const rng = global.Rng.createSeededRng(`${state.seed}|plus`);
    const ranger = DB.classByName["レンジャー"], p = DB.promotionOf("レンジャー");
    const stats = { ...IKE_LV1 };
    for (let lv = 1; lv < MAX_LV; lv++) rollLevel(stats, IKE_GROWTH, ranger ? ranger.max : null, rng);
    if (p) promoteStats(stats, p);
    for (let lv = 1; lv < ikeLv; lv++) rollLevel(stats, IKE_GROWTH, p ? p.max : null, rng);
    stats.def = ikeDef;
    const weapon = state.continues === 0 ? RAGNELL : REGAL;
    return {
      id: `arcade-enemy-${stage}`, enemy: true, boss: true, plusIke: true, ike: true, noInstantKill: true,
      name: "アイク", gender: "男", race: "ベオク", level: ikeLv, arcadeLv: ikeLv, colorHex: "#3d6fd8",
      className: p ? p.name : "ロード", baseClass: "レンジャー", moveType: "歩行", element: "地", kanjiType: "",
      growth: { ...IKE_GROWTH }, weapons: [weapon], marks: {}, stats: { ...stats, con: IKE_CON }, maxStats: p ? p.max : null,
      weapon, skill: PLUS.SKILLS[0], extraSkills: PLUS.SKILLS.slice(1),
    };
  }
  function ensureEnemy(state) {
    // 試作:遠征モードは、戦うマスに入ったときに敵を作る(マップを見ている間は敵なし)
    if (isRoad(state)) {
      const cur = state.road.cur;
      if (!cur || !["battle", "elite", "boss"].includes(cur.type)) return null;
      if (!state.enemies[state.stage]) state.enemies[state.stage] = roadMakeEnemy(state, null, cur.floor, cur.col, cur.type);
      const e0 = state.enemies[state.stage];
      rollDrop(state, e0);
      if (eliteLocked(state)) e0.noElite = true;
      return e0;
    }
    if (!state.enemies[state.stage] && isPlusIke(state) && state.plus && state.stage === PLUS.STAGE) state.enemies[state.stage] = plusIke(state);
    // v2.0.4:21戦版の16体目はアイク
    if (!state.enemies[state.stage] && isLong(state) && state.stage === LONG.IKE) state.enemies[state.stage] = plusIke(state, LONG.IKE, LONG.IKE_LV, LONG.IKE_DEF);
    if (!state.enemies[state.stage]) state.enemies[state.stage] = isTeam(state) ? makeTeamEnemies(state.stage, state.seed) : makeEnemy(state.stage, state.seed, enemyMode(state));
    // v1.9.6(下方):イナ戦までは敵の『エリート』もクラスチェンジしない
    const e = state.enemies[state.stage];
    rollDrop(state, e); // v2.0.7:ボス以外の敵の持ち物(ドロップ)
    if (eliteLocked(state)) for (const x of [].concat(e)) if (x) x.noElite = true;
    return e;
  }

  // v2.0.4:敵を作るときのモード(21戦版の第2部は "long"。1〜11体目は11戦版と同じ敵)
  const enemyMode = (state) => (isLong(state) && state.stage > EXTRA ? "long" : state.mode);
  // バトルで使う味方のキャラ(保存されたキャラに、今のレベル・職業・能力値を入れたもの)
  function playerChar(state, saved, root = state) {
    const con = saved.stats.con;
    // v1.9.6:baseClass(元の職業)も入れる(クラスチェンジしても兵種スキルを持ち続ける職業のため)
    const c = { ...saved, className: state.className, baseClass: state.baseClass || saved.className, level: state.level, arcadeLv: state.level, statsLv1: undefined };
    if (eliteLocked(root)) c.noElite = true; // v1.9.6(下方):イナ戦まではエリートでクラスチェンジしない
    if (isIke(state)) { c.weapons = (state.weapons || [IKE_WEAPON]).slice(); c.marks = { ...(state.marks || {}) }; }
    // v1.8.6:ふつうのアーケードで敵の武器と交換したあと(アーケードの中だけの持ち物)
    else if (state.weapons) { c.weapons = state.weapons.slice(); c.marks = { ...(state.marks || {}) }; }
    if (isLaguz(saved)) {
      c.statsHuman = { ...state.stats, con };
      c.stats = { ...transformed(state.stats, saved.className), con };
      // v1.9.0:アイテム
      if (state.item === "bracelet" && state.braceletOn) {
        // 半化身の腕輪:いつも化身。力・技・速さ・魔防-2、守備-1(化身前・化身後とも。0より下にはならない)
        for (const [k, d] of Object.entries(ITEMS.bracelet.penalty)) { c.stats[k] = Math.max(0, c.stats[k] + d); c.statsHuman[k] = Math.max(0, c.statsHuman[k] + d); }
        c.alwaysTransformed = true; c.gaugeStart = 20; c.bracelet = true;
      } else if (state.useStone && (state.stoneLeft || 0) > 0 && state.equip !== "bracelet") { // v2.0.8:半化身の腕輪(装備品)のときは使わない // v1.9.3:イナのあとの化身の石も(アイテム欄とは別)
        c.gaugeStart = 20; c.stoneOn = true; // 化身の石:化身ゲージ20から
      }
      if (state.item === "guard") c.beorcGuard = true; // ベオクガード
    } else {
      c.stats = { ...state.stats, con };
    }
    if (state.useHoly && (state.holyLeft || 0) > 0) c.holyWater = true; // v2.0.0:聖水を使う試合
    // v2.0.6:野生の血・潜伏の香・王者の咆哮石を使う試合(ラグズだけ)
    // v2.0.7:魔力の枷はラグズでなくても
    for (const [use, flag] of Object.entries(USE_ITEMS)) if ((isLaguz(saved) || !USE_LAGUZ_ONLY.includes(use)) && (state.itemUse || {})[use] && ((state.itemLeft || {})[use] || 0) > 0) c[flag] = true;
    // v2.0.7:装備品(1つだけ)
    if (isRoad(state)) { for (const id of state.gear || []) if (gearFits(id, gearWho(state, saved))) applyGear(c, id); } // 試作:遠征は装備品が全部効く
    else if (state.equip && (state.gear || []).includes(state.equip) && gearFits(state.equip, gearWho(state, saved))) applyGear(c, state.equip);
    if (isRoad(state)) c.koDmg = state.road.dmg || 0; // 試作:遠征はHPを持ち越す(受けたダメージの分だけ減って始まる。battle.js makeUnit)
    return c;
  }
  // v1.9.0:アイテムを選ぶ(id は ITEMS のキー)。女神の像はその場で使う(幸運+2)
  function chooseItem(state, id) {
    const p = state.pending[0];
    if (!p || p.type !== "itempick" || !p.options.includes(id)) return false;
    state.item = id;
    if (id === "stone") { state.stoneLeft = (state.stoneLeft || 0) + ITEMS.stone.uses; state.useStone = false; }
    if (id === "bracelet") state.braceletOn = true;
    if (id === "statue") {
      const it = ITEMS.statue, before = state.stats[it.stat];
      state.stats[it.stat] = Math.min(before + it.n, (capOf(state) || {})[it.stat] || 99);
      state.pending[0] = { type: "boost", item: it.name, stat: it.stat, from: before, to: state.stats[it.stat], chosen: true };
      return true;
    }
    state.pending.shift();
    return true;
  }
  // v2.0.0:聖水を使って試合を始めたら、残りの回数を減らす
  function consumeHoly(state) {
    if (!state.useHoly || !(state.holyLeft > 0)) return false;
    state.holyLeft--; state.useHoly = false;
    return true;
  }
  // v2.0.6:野生の血・潜伏の香・王者の咆哮石を使って試合を始めたら、残りの回数を減らす。使ったものの名前を返す
  function consumeUseItems(state) {
    const used = [];
    for (const use of Object.keys(USE_ITEMS)) {
      if (!(state.itemUse || {})[use] || !((state.itemLeft || {})[use] > 0)) continue;
      state.itemLeft[use]--; state.itemUse[use] = false;
      used.push(use);
    }
    return used;
  }
  function toggleUseItem(state, use) {
    if (!USE_ITEMS[use] || !((state.itemLeft || {})[use] > 0)) return false;
    state.itemUse = state.itemUse || {};
    state.itemUse[use] = !state.itemUse[use];
    return true;
  }
  // v1.9.0:化身の石を使って試合を始めたら、残りの回数を減らす
  function consumeStone(state) {
    if (!state.useStone || !(state.stoneLeft > 0)) return false; // v1.9.3:イナのあとの化身の石も
    state.stoneLeft--; state.useStone = false;
    return true;
  }

  // 勝った:レベルアップ(+クラスチェンジ)・★・スキルの追加/交換を pending に積み、次の敵へ
  // v1.9.6:『エリート』を持っていると、アーケードでは成長率がすべて+10%、1勝で上がるレベルが+1(ふつうのアーケード。ガトー指示)
  const ELITE = { growth: 10 }; // v1.9.6(下方):Lv+1は削除。成長率+10だけ
  // v1.9.6(下方):ふつうのアーケードでは、イナ戦(EXTRA)まで『エリート』でクラスチェンジしない(アイクモードは対象外)
  const eliteLocked = (root) => !!root && !isIke(root) && typeof root.stage === "number" && (isRoad(root) ? roadCh(root) === 1 && roadFloorOf(root) < ROAD.BOSS : root.stage < EXTRA); // 試作:遠征はボスまで
  const hasElite = (st) => !!(st && st.skills && st.skills.includes("エリート"));
  const LATE_BLOOMER = { growth: 10 }; // v2.0.3
  const hasLateBloomer = (st) => !!(st && st.skills && st.skills.includes("大器晩成"));
  const growthOf = (state, saved) => {
    let g = saved.growth;
    if (hasElite(state) && !isIke(state) && g) g = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v + ELITE.growth]));
    // v2.0.3:『大器晩成』もアーケードでは成長率がすべて+10%(エリートと重なる。アイクモードは対象外。ガトー指示)
    if (hasLateBloomer(state) && !isIke(state) && g) g = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v + LATE_BLOOMER.growth]));
    // v2.0.1:マイスキル「アーケードでレベルが上がるとき、〇〇の成長率+10%」
    const y = global.YourSkill && g ? global.YourSkill.ofChar(saved) : null;
    if (y && y.eff === "grow" && y.param && g[y.param] != null) g = { ...g, [y.param]: g[y.param] + y.val };
    // v2.0.7:装備品の成長率(騎士の護り:速さ+30%)
    const eg = isRoad(state) ? (state.gear || []).map((id) => GEAR[id] && GEAR[id].growth).find(Boolean) : state.equip && GEAR[state.equip] && GEAR[state.equip].growth;
    if (eg && g) g = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v + (eg[k] || 0)]));
    return g;
  };
  function levelUps(state, saved, n, rng, minGains = false) {
    for (let i = 0; i < n; i++) {
      const before = { ...state.stats };
      const growth = growthOf(state, saved);
      const gains = rollLevel(state.stats, growth, capOf(state), rng);
      if (minGains) ensureMinGains(state.stats, gains, growth, capOf(state), rng); // v1.8.6
      state.level++;
      state.pending.push({ type: "levelup", className: state.className, from: state.level - 1, to: state.level, before, after: { ...state.stats }, gains });
    }
  }
  function classChange(state) {
    const p = DB.promotionOf(state.baseClass);
    if (!p) return;
    const before = { ...state.stats };
    const up = promoteStats(state.stats, p);
    state.pending.push({ type: "classchange", fromClass: state.className, toClass: p.name, from: state.level, to: 1, before, after: { ...state.stats }, gains: up });
    state.className = p.name;
    state.promoted = true;
    state.level = 1;
  }
  function win(state, saved, rng) {
    if (state.done) return state;
    const stage = state.stage;
    const enemy = state.enemies[stage];
    const ike = isIke(state);
    state.cleared = stage;
    if (!ike && stage >= STAR_STAGE) state.stars = Math.max(state.stars, stage === EXTRA ? 2 : 1);
    // v1.9.0:EXTRA PLUS。アイクを倒すと★★★、ノーコンティニューなら★★★★
    if (isPlusIke(state) && stage === PLUS.STAGE) state.stars = Math.max(state.stars, state.continues === 0 ? 4 : 3);
    // v2.0.4:21戦版。16体目のアイクで★★★、ヴォルグランで★★★★(第2部のコンティニュー3回以内なら★★★★★)
    if (isLong(state) && stage === LONG.IKE) state.stars = Math.max(state.stars, 3);
    if (isLong(state) && stage === LONG.BOSS) state.stars = Math.max(state.stars, part2Continues(state) <= LONG.STAR5_CONTINUES ? 5 : 4);
    // v1.9.0:イナを倒すと EXTRA PLUS へ(レベル+4・3つ目のスキル・★5の武器と交換)
    if (isPlusMode(state) && stage === EXTRA && !state.plus) {
      state.plus = true;
      state.contAtPart2 = state.continues; // v2.0.4:第2部のコンティニューを数えるため
      // v1.9.3:ラグズは Lv+2(v1.9.4:化身の石は9体目を倒したときに変更)
      const lagz = isLaguz(saved);
      // v2.0.4:21戦版はラグズも Lv+4 と化身の石(+3回)。第2部の敵に、ラグズの Lv(Lv10 = ベオクの Lv20)が追いつかなかったため
      // v2.0.7:イナを倒したあとのレベルアップは削除(ガトー指示。かわりにイナ戦の前に PRE_INA)
      if (isLong(state) && lagz) {
        const s0 = state.stoneLeft || 0;
        state.stoneLeft = s0 + ITEMS.stone.uses; state.useStone = false;
        state.pending.push({ type: "boost", item: ITEMS.stone.name, stone: true, from: s0, to: state.stoneLeft });
      }
      const have = state.skills.slice();
      const third = skillPoolFor(saved, state.className).map((s) => s.name).filter((n) => !have.includes(n) && !PLUS.NO_THIRD.includes(n));
      // v2.0.7:21戦版は、3つ目のスキルは15体目のあと(アイク戦の前)に、★5の武器との交換はなし(ガトー指示)
      if (!isLong(state)) {
        if (state.skillMode === "carry" && third.length) state.pending.push({ type: "skill", mode: "add3", plus: true, options: third.map((name) => ({ name, from: "third" })) });
        const star5 = star5Options(state, saved);
        if (star5.length) state.pending.push({ type: "star5", options: star5 });
      }
      state.stage++;
      return state;
    }
    // v1.6.2:コンティニュー3回以内で20体目を倒すと、21体目(アシュナード)に進める
    if (ike && stage === IKE.BOSS && state.continues <= IKE.BONUS_CONTINUES) state.bonus = true;
    if (isFinal(state, stage)) {
      state.done = true; state.result = "clear";
      if (ike && stage === IKE.ASHNARD) state.allClear = true; // v1.6.2:アシュナードを倒した = ALL CLEAR
      return state;
    }
    if (ike) {
      // アイクモード:10体目まではLv+2(Lv20まで・クラスチェンジなし)。漆黒の騎士のあとロードへ。12〜19体目はLv+3(Lv20まで)
      if (stage === IKE.KNIGHT1) classChange(state);
      else levelUps(state, saved, Math.max(0, Math.min(stage < IKE.KNIGHT1 ? 2 : IKE.LV_STEP, MAX_LV - state.level)), rng);
      // v1.6.1:手に入れた武器は「次へ」を押したときに持ち物に入る(ラグネル以外が4つを超えるときは1つ手放す)
      const forge = () => {
        const M = global.Config.weaponMark;
        let m;
        do { m = { might: rng.pick(M.might), hit: rng.pick(M.hit), crit: rng.pick(M.crit), weight: rng.pick(M.weight) }; } while (!m.might && !m.hit && !m.crit && !m.weight);
        return m;
      };
      const got = (id, why, opts = {}) => {
        if (!id || !DB.weapons[id]) return;
        const p = state.pending.find((x) => x.type === "item" && x.add && x.weapon === id);
        if (p) { if (opts.mark && !p.mark) { p.mark = opts.mark; p.why = why; } return; }
        if (state.weapons.includes(id)) {
          // もう持っている剣が錬成されて届いた → 持っている剣を錬成
          if (opts.mark && !(state.marks && state.marks[id])) {
            state.marks = { ...(state.marks || {}), [id]: opts.mark };
            state.pending.push({ type: "item", weapon: id, why: "forge" });
          }
          return;
        }
        state.pending.push({ type: "item", weapon: id, why, add: true, mark: opts.mark || null, select: !!opts.select });
      };
      // 倒したベオクが使っていた武器を手に入れる(アイクが使える種類だけ。漆黒の騎士は除く)
      if (enemy && enemy.race === "ベオク" && !enemy.blackKnight && ikeCanUse(state, enemy.weapon)) {
        got(enemy.weapon, "enemy", { mark: enemy.marks && enemy.marks[enemy.weapon] });
      }
      if (stage === REGAL_STAGE) got(REGAL, "regal");
      // 天使の羽衣:HP+7(上限まで)
      if (stage === ROBE_STAGE) {
        const before = state.stats.hp;
        state.stats.hp = Math.min(state.stats.hp + ROBE_HP, (capOf(state) || { hp: 99 }).hp);
        state.pending.push({ type: "boost", item: "天使の羽衣", stat: "hp", from: before, to: state.stats.hp });
      }
      // てつの剣が錬成武器に(数値はランダム。キャラ作成の錬成と同じ範囲、すべて0は引き直し)
      if (stage === FORGE_STAGE && state.weapons.includes(IKE_WEAPON) && !(state.marks && state.marks[IKE_WEAPON])) {
        state.marks = { ...(state.marks || {}), [IKE_WEAPON]: forge() };
        state.pending.push({ type: "item", weapon: IKE_WEAPON, why: "forge" });
      }
      if (stage === LAGUZ_SWORD_STAGE) got(LAGUZ_SWORD, "laguz");
      if (FORGED_GIFTS[stage]) got(FORGED_GIFTS[stage], "forged", { mark: forge() });
      // 8体目:力・幸運・守備のどれかが+2
      if (stage === STAT_ITEM_STAGE) {
        const it = rng.pick(STAT_ITEMS);
        const before = state.stats[it.stat];
        state.stats[it.stat] = Math.min(before + it.n, (capOf(state) || {})[it.stat] || 99);
        state.pending.push({ type: "boost", item: it.item, stat: it.stat, from: before, to: state.stats[it.stat] });
      }
      if (stage === PRAYER_STAGE) got(PRAYER_SWORD, "prayer");
      if (stage === IKE.INA) got(RAGNELL, "ragnell", { select: true });
      // v1.6.4:19体目のあと、ドーピングアイテム3つから1つを選ぶ(ランダムの3つ)
      if (stage === IKE.DOPE_STAGE) {
        const pool = DOPE_ITEMS.slice(), options = [];
        while (options.length < 3 && pool.length) options.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
        state.pending.push({ type: "dope", options });
      }
    } else {
      // レベルアップの回数:ベオクは2回(Lv21 になるところはクラスチェンジ)、ラグズはベオクのレベル − 10 に追いつく分
      // v1.9.3:ラグズは1勝ごとに1回(Lv10まで)
      // v2.0.4:21戦版の第2部は、ラグズは1勝ごとに Lv+2(Lv20まで)。ベオクは上級職 Lv20 で打ち止め
      const ups = isLaguz(saved) ? (isLong(state) && state.plus ? Math.min(2, MAX_LV - state.level) : laguzUps(state.level)) : 2;
      for (let i = 0; i < ups; i++) {
        if (isLong(state) && state.level >= MAX_LV && (state.promoted || isLaguz(saved) || !DB.promotionOf(state.baseClass))) break;
        if (!isLaguz(saved) && !state.promoted && state.level + 1 >= CLASS_CHANGE_LV && DB.promotionOf(state.baseClass)) classChange(state);
        else levelUps(state, saved, 1, rng, true);
      }
      // v2.0.7:イナ戦の前(10体目を倒したとき)に、さらにレベルアップ(クラスチェンジのあと Lv+3、ラグズは Lv+5 → v2.0.8:Lv+2。11戦・21戦とも。ガトー指示)
      if (stage === STAR_STAGE && isPlusMode(state)) levelUps(state, saved, Math.max(0, Math.min(isLaguz(saved) ? PRE_INA.laguz : PRE_INA.beorc, MAX_LV - state.level)), rng, true);
      // v1.9.0:ラグズは3体目を倒すと、アイテムを1つ選んで手に入れる → v1.9.3:アーケードの開幕に(create)
      // v1.8.6:倒した敵の武器が自分でも使えるなら、持っている武器と交換して手に入れられる
      // v1.9.4:ラグズは9体目を倒すと、エナジーの雫(力+2)と化身の石(使える回数+3。ほかのアイテムを持っていても別に使える)
      if (isLaguz(saved) && stage === LAGUZ_GIFT_STAGE && !isTeam(state)) {
        const it = STAT_ITEMS[0], before = state.stats[it.stat];
        state.stats[it.stat] = Math.min(before + it.n, (capOf(state) || {})[it.stat] || 99);
        state.pending.push({ type: "boost", item: it.item, stat: it.stat, from: before, to: state.stats[it.stat] });
        const s0 = state.stoneLeft || 0;
        state.stoneLeft = s0 + ITEMS.stone.uses;
        state.useStone = false;
        state.pending.push({ type: "boost", item: ITEMS.stone.name, stone: true, from: s0, to: state.stoneLeft });
      }
      // v2.0.7:敵の持ち物(ドロップ)は倒すと必ず手に入る
      if (enemy && !Array.isArray(enemy) && enemy.drop && GEAR[enemy.drop]) { const g = giveGear(state, enemy.drop, { drop: enemy.name }); if (g) state.pending.push(g); }
      const tw = enemy && !Array.isArray(enemy) ? tradeWeaponOf(state, saved, enemy) : null;
      if (tw) state.pending.push({ type: "trade", weapon: tw, mark: (enemy.marks && enemy.marks[tw]) || null, from: enemy.name });
      // v2.0.0:店(1対1だけ。ベオクは武器屋・ラグズは道具屋)
      // v2.0.4:21戦版は15体目を倒したときにも(武器屋は★3〜5・錬成は★3以下)
      const shop2 = isLong(state) && stage === LONG.SHOP;
      if (!isTeam(state) && ((!state.plus && stage === SHOP.STAGE) || shop2)) {
        state.pending.push(isLaguz(saved) ? { type: "shop", laguz: true, options: laguzShopOptions(state), sold: [], forged: [], part2: shop2 } // v2.0.8:LAGUZ_SHOP
          : { type: "shop", options: shopOptions(state, saved, shop2), sold: [], forged: [], part2: shop2,
            ...(MAGE_CLASSES.includes(state.baseClass) ? { gear: MAGE_SHOP.slice(), gearSold: [] } : {}) }); // v2.0.7:炎特化の魔道士・クレリック・神官は道具屋の品物も
      }
    }
    if (state.skillMode === "carry") {
      const have = state.skills.slice();
      const opts = [];
      // v1.6.4:アイクモードの11体目(漆黒の騎士)を倒したときは、ランダムの2つだけ(倒した敵のスキルは出ない)
      // v2.0.4:21戦版の16体目のアイクのスキル(天空・挑発)も出ない
      const noEnemy = (isIke(state) && stage === IKE.KNIGHT1) || !!(enemy && enemy.plusIke);
      if (!noEnemy && enemy && enemy.skill && !have.includes(enemy.skill) && usable(saved, state.className, enemy.skill)) opts.push({ name: enemy.skill, from: "enemy" });
      const rnd = drawSkills(skillPoolFor(saved, state.className), 2, have.concat(opts.map((o) => o.name)), rng);
      for (const name of rnd) opts.push({ name, from: "random" });
      // v1.6.3:アイクモードの19体目を倒したときは、2つのうち1つが必ず天空(もう持っていれば今までどおり)
      // v1.6.4:20体目を倒したときは、片方が必ず月光
      const sure = isIke(state) && stage === IKE.SKY_STAGE ? "天空" : isIke(state) && stage === IKE.LUNA_STAGE ? "月光" : null;
      if (sure && !have.includes(sure)) {
        const other = rnd.find((n) => n !== sure) || drawSkills(skillPoolFor(saved, state.className), 1, have.concat([sure]), rng)[0];
        opts.length = 0;
        opts.push({ name: sure, from: "sure" });
        if (other) opts.push({ name: other, from: "random" });
      }
      // v1.6.1:9体目を倒すと2つ目を追加。10体目からは1つ目・2つ目のどちらかと交換(2つ目がないときは追加)
      // v1.8.6:ふつうのアーケードは7体目(addSkillStage)
      const AS = addSkillStage(state);
      const mode = stage === AS || (stage > AS && have.length < 2) ? "add" : stage > AS ? "swap2" : "swap";
      // v2.0.8:21戦版の16体目(アイク)からは、3つ目のスキルとも交換できる(ガトー指示)
      const three = mode === "swap2" && isLong(state) && stage >= LONG.IKE && have.length >= 3;
      if (opts.length) state.pending.push({ type: "skill", mode, options: opts, ...(three ? { three: true } : {}) });
      // v2.0.7:21戦版は15体目を倒したとき(アイク戦の前)に3つ目のスキル(前はイナのあと。ガトー指示)
      if (isLong(state) && stage === LONG.SHOP && state.skills.length < 3) {
        // v2.0.8:好きなスキルから選ぶのはやめ、ランダムな3つから1つ(ガトー指示)
        const pool = skillPoolFor(saved, state.className).filter((s) => !PLUS.NO_THIRD.includes(s.name));
        const third = drawSkills(pool, 3, have, global.Rng.createSeededRng(`${state.seed}|third${stage}`));
        if (third.length) state.pending.push({ type: "skill", mode: "add3", plus: true, long: true, random3: true, options: third.map((name) => ({ name, from: "random" })) });
      }
      // v1.6.3:21体目(アシュナード)に進めるときは、3つ目のスキルを選べる
      if (isIke(state) && stage === IKE.BOSS && state.bonus) {
        const third = THIRD_SKILLS.filter((n) => DB.skills.some((x) => x.name === n)).map((name) => ({ name, from: "third" }));
        state.pending.push({ type: "skill", mode: "add3", options: third });
      }
    }
    state.stage++;
    return state;
  }

  // 負けた:コンティニューの回数を数える。イナ戦は3回負けたら終わり(★はそのまま)
  function lose(state) {
    if (state.done) return state;
    // v1.6.3:アシュナード戦のコンティニューは5回まで(6回目に負けたら終わり)
    if (isIke(state) && state.stage === IKE.ASHNARD) {
      state.ashLosses = (state.ashLosses || 0) + 1;
      if (state.ashLosses > IKE.ASH_CONTINUES) { state.done = true; state.result = "over"; return state; }
    }
    // v1.9.0:EXTRA PLUS(アイク)のコンティニューは5回まで(6回目に負けたら終わり。★★はそのまま)
    // v2.0.4:21戦版のヴォルグラン戦のコンティニューは5回まで(6回目に負けたら終わり。それまでの★はそのまま)
    if (isLong(state) && state.stage === LONG.BOSS) {
      state.bossLosses = (state.bossLosses || 0) + 1;
      if (state.bossLosses > LONG.BOSS_CONTINUES) { state.done = true; state.result = "bossover"; return state; }
      state.continues++;
      return state;
    }
    if (isPlusIke(state) && state.plus && state.stage === PLUS.STAGE) {
      state.plusLosses = (state.plusLosses || 0) + 1;
      if (state.plusLosses > PLUS.CONTINUES) { state.done = true; state.result = "plusover"; return state; }
      state.continues++;
      return state;
    }
    if (!isIke(state) && state.stage === EXTRA) {
      state.inaTries++;
      if (state.inaTries >= INA_TRIES) { state.done = true; state.result = "over"; return state; }
    }
    state.continues++;
    return state;
  }
  const inaLeft = (state) => INA_TRIES - state.inaTries;
  const plusLeft = (state) => PLUS.CONTINUES - (state.plusLosses || 0); // v1.9.0
  const bossLeft = (state) => LONG.BOSS_CONTINUES - (state.bossLosses || 0); // v2.0.4
  // v1.6.3:アシュナード戦の、残りのコンティニュー
  const ashLeft = (state) => IKE.ASH_CONTINUES - (state.ashLosses || 0);

  function giveUp(state) {
    state.done = true;
    state.result = "giveup";
    return state;
  }

  // スキルを選ぶ(name が null なら交換しない・追加しない。最初の選択は必ず選ぶ)
  // v1.6.1:slot(0 / 1)は「1つ目・2つ目のどちらと交換するか」(mode が swap2 のとき。省略すると1つ目)
  function chooseSkill(state, name, slot = 0) {
    const p = state.pending[0];
    if (!p || p.type !== "skill") return false;
    if (name && (p.mode === "swap2" || p.mode === "add3") && state.skills.includes(name)) return false;
    if (name && !p.options.some((o) => o.name === name)) return false;
    if (!name && p.mode === "start") return false;
    if (name) {
      if (p.mode === "start") state.skills = [name];
      else if (p.mode === "add") state.skills = [state.skills[0], name].filter(Boolean);
      else if (p.mode === "add3") state.skills = state.skills.slice(0, 2).concat([name]); // v1.6.3:3つ目
      else if (p.mode === "swap2" && p.three) state.skills[Math.max(0, Math.min(slot | 0, state.skills.length - 1))] = name; // v2.0.8:3つ目とも交換
      else if (p.mode === "swap2") state.skills[slot === 1 && state.skills.length > 1 ? 1 : 0] = name;
      else state.skills[0] = name;
    }
    state.pending.shift();
    return true;
  }

  // v1.6.4:ドーピングアイテムを1つ選ぶ(index は options の番号)。能力値の上限まで
  function chooseDope(state, index) {
    const p = state.pending[0];
    if (!p || p.type !== "dope" || !p.options[index]) return false;
    const it = p.options[index];
    const before = state.stats[it.stat];
    state.stats[it.stat] = Math.min(before + it.n, (capOf(state) || {})[it.stat] || 99);
    state.pending[0] = { type: "boost", item: it.item, stat: it.stat, from: before, to: state.stats[it.stat], chosen: true };
    return true;
  }

  // v1.6.1:ラグネル以外の持ち物の剣
  const heldSwords = (state) => (state.weapons || []).filter((id) => id !== RAGNELL);
  // 次に受け取る武器で、1つ手放す必要があるか
  function needsDiscard(state) {
    const p = state.pending[0];
    return !!p && p.type === "item" && !!p.add && p.weapon !== RAGNELL && heldSwords(state).length >= WEAPON_LIMIT;
  }
  // v1.6.1:手に入れたものを見た(受け取る)。手放す剣が必要なときは discard に持ち物の剣か、新しい剣(受け取らない)を渡す
  function takeItem(state, discard) {
    const p = state.pending[0];
    if (!p || (p.type !== "item" && p.type !== "boost")) return false;
    if (p.type === "item" && p.add) {
      if (needsDiscard(state)) {
        if (!discard || (discard !== p.weapon && !heldSwords(state).includes(discard))) return false;
        if (discard === p.weapon) { state.pending.shift(); return true; }
        state.weapons = state.weapons.filter((id) => id !== discard);
        if (state.marks) delete state.marks[discard];
        if (state.weapon === discard) state.weapon = p.weapon;
      }
      state.weapons.push(p.weapon);
      const marks = { ...(state.marks || {}) };
      if (p.mark) marks[p.weapon] = p.mark; else delete marks[p.weapon];
      state.marks = marks;
      if (p.select) state.weapon = p.weapon;
    }
    state.pending.shift();
    return true;
  }

  // ================= v1.7.1:アーケードの3on3(ふつうのアーケードだけ。アイクモードは対象外) =================
  //   ・キャラを3人選んで11連戦。敵も毎回3人(ランダムに生まれたキャラ。レベル・上級職・スキルは1人のときと同じ)
  //   ・11体目(EXTRA)は、敵の3人の中に必ずイナがいる(ほかの2人は10体目と同じ強さ)
  //   ・勝つと3人ともレベルアップ(1人のときと同じ)。スキルは最初に1人ずつ2つから選ぶ。
  //     勝ったあとのスキルの交換・追加は、3人のうち1人だけ(9体目を倒すと選んだ1人に2つ目を追加。10体目からは、
  //     2つ目のないキャラなら追加、あるキャラなら1つ目・2つ目のどちらかと交換)
  //   ・バトルは 3on3 と同じ(王・休み・継承・神官など)
  const TEAM_SIZE = 3;
  const isTeam = (state) => !!state && state.team === true;
  function newMember(char) {
    const human = lv1Stats(char);
    delete human.con;
    return { charId: char.id, level: 1, baseClass: char.className, className: char.className, promoted: false, stats: human, skills: [], weapon: null };
  }
  function createTeam(chars, opts = {}) {
    const rng = opts.rng;
    const members = chars.slice(0, TEAM_SIZE).map(newMember);
    const state = {
      v: 1, mode: "normal", team: true, members,
      charId: members[0].charId, // 古い画面の部品のため(1人目)
      skillMode: "carry",
      seed: opts.seed || String(Math.floor(rng.next() * 1e9)),
      stage: 1, cleared: 0, level: 1, baseClass: members[0].baseClass, className: members[0].className, promoted: false,
      stats: members[0].stats, skills: [], weapon: null, weapons: null, seen: {}, bonus: false,
      enemies: {}, continues: 0, inaTries: 0, stars: 0, done: false, result: null, pending: [],
    };
    chars.slice(0, TEAM_SIZE).forEach((c, k) => {
      state.pending.push({ type: "skill", mode: "start", who: k, options: drawSkills(skillPoolFor(c), 2, [], rng).map((name) => ({ name, from: "random" })) });
    });
    return state;
  }
  // stage 体目の敵の3人(seed が同じなら同じ敵)。EXTRA はイナ+10体目と同じ強さの2人(イナの位置はランダム)
  function makeTeamEnemies(stage, seed) {
    const rng = global.Rng.createSeededRng(`${seed}|team${stage}`);
    const inaAt = stage === EXTRA ? rng.int(0, TEAM_SIZE - 1) : -1;
    const out = [];
    for (let k = 0; k < TEAM_SIZE; k++) {
      const e = k === inaAt ? ina() : makeEnemy(stage === EXTRA ? STAR_STAGE : stage, `${seed}|t${k}`, "normal");
      e.id = `arcade-enemy-${stage}-${k}`;
      if (stage === EXTRA && k !== inaAt) e.extraStage = true;
      out.push(e);
    }
    return out;
  }
  // savedList:3人の保存されたキャラ
  function winTeam(state, savedList, rng) {
    if (state.done) return state;
    const stage = state.stage;
    const enemies = state.enemies[stage] || [];
    state.cleared = stage;
    if (stage >= STAR_STAGE) state.stars = Math.max(state.stars, stage === EXTRA ? 2 : 1);
    if (isFinal(state, stage)) { state.done = true; state.result = "clear"; return state; }
    state.members.forEach((m, k) => {
      const saved = savedList[k];
      const n0 = state.pending.length;
      m.pending = state.pending; // levelUps / classChange は pending に積む
      const ups = isLaguz(saved) ? laguzUps(m.level) : 2; // v1.9.3:ラグズは1勝ごとに Lv+1(Lv10まで)
      for (let i = 0; i < ups; i++) {
        if (!isLaguz(saved) && !m.promoted && m.level + 1 >= CLASS_CHANGE_LV && DB.promotionOf(m.baseClass)) classChange(m);
        else levelUps(m, saved, 1, rng, true); // v1.8.6:最低2つ上がる
      }
      delete m.pending;
      for (let j = n0; j < state.pending.length; j++) state.pending[j].who = k;
    });
    // スキル:倒した敵のスキル(3人のだれかが使えるもの)1つ + ランダムの2つ。3人のうち1人だけが交換・追加できる
    const canAny = (name) => state.members.some((m, k) => !m.skills.includes(name) && usable(savedList[k], m.className, name));
    const foeSkills = [];
    for (const e of enemies) for (const n of [e.skill, ...(e.extraSkills || [])]) if (n && !foeSkills.includes(n) && canAny(n)) foeSkills.push(n);
    const opts = [];
    if (foeSkills.length) opts.push({ name: rng.pick(foeSkills), from: "enemy" });
    const pool = DB.skills.filter((sk) => state.members.some((m, k) => usable(savedList[k], m.className, sk.name)));
    for (const name of drawSkills(pool, 2, opts.map((o) => o.name), rng)) opts.push({ name, from: "random" });
    if (opts.length) state.pending.push({ type: "skill", mode: "team", add: stage === addSkillStage(state), options: opts });
    state.stage++;
    return state;
  }
  // 3人のうち k 人目にスキルを渡すときの形(add:2つ目として追加 / swap2:1つ目・2つ目のどちらかと交換 / swap:1つ目と交換)
  function teamSkillMode(state, k) {
    const m = state.members[k];
    const AS = addSkillStage(state); // v1.8.6:7体目
    if (state.cleared >= AS && m.skills.length < 2) return "add";
    return state.cleared > AS ? "swap2" : "swap";
  }
  const teamCanTake = (state, k, saved, name) => !!state.members[k] && !state.members[k].skills.includes(name) && usable(saved, state.members[k].className, name);
  // 最初のスキル(who は pending にある)/ 勝ったあとの交換・追加(who:3人の何番目か、slot:swap2 のとき 0 / 1)。name が null なら交換しない
  function chooseTeamSkill(state, name, who, slot = 0, saved = null) {
    const p = state.pending[0];
    if (!p || p.type !== "skill") return false;
    if (p.mode === "start") {
      if (!name || !p.options.some((o) => o.name === name)) return false;
      state.members[p.who].skills = [name];
      state.pending.shift();
      return true;
    }
    if (p.mode !== "team") return false;
    if (name) {
      if (!p.options.some((o) => o.name === name)) return false;
      const m = state.members[who];
      if (!m || m.skills.includes(name)) return false;
      if (saved && !usable(saved, m.className, name)) return false;
      const mode = teamSkillMode(state, who);
      if (mode === "add") m.skills = [m.skills[0], name].filter(Boolean);
      else if (mode === "swap2") m.skills[slot === 1 && m.skills.length > 1 ? 1 : 0] = name;
      else m.skills[0] = name;
    }
    state.pending.shift();
    return true;
  }

  // ================= v1.8.6:敵の武器との交換・敵の変更(ふつうのアーケードの1対1) =================
  // 今の持ち物(交換したあとはアーケードの中だけの持ち物。はじめは保存されたキャラの武器)
  const heldWeapons = (state, saved) => (state.weapons ? state.weapons.slice() : (saved.weapons || []).slice());
  // 自分の職業(下級職)で使える武器か。ラグズは交換できない
  function canWield(state, saved, id) {
    const w = DB.weapons[id];
    if (!w || w.exclusive || w.category === "laguz" || isLaguz(saved)) return false;
    const cls = DB.classByName[state.baseClass];
    if (!cls || !cls.weaponCategories.includes(w.category)) return false;
    return !w.onlyClasses || w.onlyClasses.includes(DB.baseClassName(state.baseClass));
  }
  // 倒した敵の武器で、交換できるもの(持っていない・自分で使える)。なければ null
  function tradeWeaponOf(state, saved, enemy) {
    if (isIke(state) || isTeam(state) || !enemy || enemy.boss || enemy.race !== "ベオク") return null;
    const id = enemy.weapon;
    if (!canWield(state, saved, id) || heldWeapons(state, saved).includes(id)) return null;
    return id;
  }
  // 交換する。give:手放す武器の id(null なら受け取らない)
  function chooseTrade(state, saved, give) {
    const p = state.pending[0];
    if (!p || p.type !== "trade") return false;
    if (give) {
      const held = heldWeapons(state, saved);
      const i = held.indexOf(give);
      if (i < 0) return false;
      const marks = { ...(state.marks || saved.marks || {}) };
      held[i] = p.weapon;
      delete marks[give];
      if (p.mark) marks[p.weapon] = p.mark; else delete marks[p.weapon];
      state.weapons = held;
      state.marks = marks;
      if (state.weapon === give) state.weapon = p.weapon;
      p.taken = give;
    }
    state.pending.shift();
    return true;
  }
  // ================= v2.0.0:店(ふつうのアーケードの1対1、5体目を倒したあと) =================
  // 並べる武器:自分の職業で使える武器種の★1〜★4(専用・隠し・名前だけの武器、持っている武器は除く)からランダムに4つ(同じアーケードなら同じ)
  // v2.0.4:part2(21戦版の15体目のあと)は★3〜5
  function shopOptions(state, saved, part2 = false) {
    const held = heldWeapons(state, saved);
    const lo = part2 ? LONG.SHOP_MIN_STARS : 1, hi = part2 ? LONG.SHOP_MAX_STARS : SHOP.MAX_STARS;
    const pool = Object.values(DB.weapons).filter((w) => !w.exclusive && !w.hidden && !w.nameOnly && !isTraining(w.id)
      && DB.weaponStars(w) >= lo && DB.weaponStars(w) <= hi && canWield(state, saved, w.id) && !held.includes(w.id)).map((w) => w.id).sort();
    const rng = global.Rng.createSeededRng(`${state.seed}|shop${state.stage}`);
    const out = [];
    while (out.length < SHOP.SIZE && pool.length) out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
    return out;
  }
  const shopMarks = (state, saved) => ({ ...(state.marks || (state.weapons ? {} : saved.marks) || {}) });
  // 錬成できる武器:持っている★2以下の武器で、まだ錬成されていないもの(暗殺者のダガーなど錬成の除外は除く)
  // v2.0.4:ラグズの武器(牙・爪など)も錬成できる。錬成済みでも、もう一度錬成して抽選をやり直せる(ガトー指示)
  const canForgeLaguz = (state, saved, id) => isLaguz(saved) && !!DB.weapons[id] && DB.weapons[id].category === "laguz" && heldWeapons(state, saved).includes(id);
  function canForge(state, saved, id) {
    const w = DB.weapons[id];
    if (isLaguz(saved)) return canForgeLaguz(state, saved, id);
    if (!w || !heldWeapons(state, saved).includes(id)) return false;
    const st = DB.weaponStars(w);
    const p = state.pending && state.pending[0];
    const maxF = p && p.type === "shop" && p.part2 ? LONG.FORGE_MAX_STARS : SHOP.FORGE_MAX_STARS; // v2.0.4:2回目の店は★3以下
    if (st < 1 || st > maxF || (global.Config.weaponMark.exclude || []).includes(w.name)) return false;
    return !shopMarks(state, saved)[id];
  }
  // 買う。give:手放す武器(持ち物が4つのときだけ必要)
  function buyWeapon(state, saved, id, give) {
    const p = state.pending[0];
    if (!p || p.type !== "shop" || p.laguz || !p.options.includes(id) || p.sold.length >= SHOP.BUY_LIMIT) return false;
    const held = heldWeapons(state, saved);
    if (held.includes(id)) return false;
    const marks = shopMarks(state, saved);
    if (held.length >= WEAPON_LIMIT) {
      const i = held.indexOf(give);
      if (i < 0) return false;
      held[i] = id; delete marks[give];
      if (state.weapon === give) state.weapon = id;
    } else held.push(id);
    delete marks[id];
    state.weapons = held; state.marks = marks;
    p.sold.push(id);
    return true;
  }
  // 錬成する。数値はキャラ作成の錬成と同じ範囲からランダム(すべて0は引き直し)。結果の印を返す
  function forgeWeapon(state, saved, id) {
    const p = state.pending[0];
    if (!p || p.type !== "shop" || (p.forged || []).length >= SHOP.FORGE_LIMIT || !canForge(state, saved, id)) return null;
    const M = global.Config.weaponMark;
    // v2.0.4:やり直し(2回目の店)は別の結果になるように、店の場所もシードに入れる
    const rng = global.Rng.createSeededRng(`${state.seed}|forge|${id}${isLaguz(saved) ? `|${state.stage}` : ""}`);
    let m;
    do { m = { might: rng.pick(M.might), hit: rng.pick(M.hit), crit: rng.pick(M.crit), weight: rng.pick(M.weight) }; } while (!m.might && !m.hit && !m.crit && !m.weight);
    // v2.0.4:ラグズの武器は、特殊効果を1つ(化身ゲージ+1・ラグズ系に攻撃+3・HP5回復からランダム)
    if (isLaguz(saved)) m.fx = rng.pick(Object.keys(global.Config.laguzForge.fx));
    if (!p.forged) p.forged = [];
    const marks = shopMarks(state, saved);
    marks[id] = m;
    state.weapons = heldWeapons(state, saved); state.marks = marks;
    p.forged.push(id);
    return m;
  }
  // ラグズの道具屋:1つ選ぶ。能力値のアイテムはその場で使い(上限まで)、化身の石は使える回数+2。結果を見せて店を出る
  // v2.0.7:道具屋はベオクの武器屋と同じく、品物を選んでも店を出ない(「店を出る」で出る。ガトー指示)。1つだけ。
  //   結果(見せるもの)は p.got に入れる(前は pending を手に入れたものの表示に置きかえて、店を出ていた)
  function buyShopItem(state, id) {
    const p = state.pending[0];
    if (!p || p.type !== "shop" || !p.laguz || !p.options.includes(id) || (p.sold || []).length >= SHOP.BUY_LIMIT) return false;
    const got = buyShopItem0(state, id);
    if (!got) return false;
    p.sold = (p.sold || []).concat([id]);
    p.got = got;
    return true;
  }
  // v2.0.7:炎特化の魔道士・クレリック・神官の店の道具屋の品物(MAGE_SHOP から1つ)
  function buyGear(state, id) {
    const p = state.pending[0];
    if (!p || p.type !== "shop" || !p.gear || !p.gear.includes(id) || (p.gearSold || []).length >= SHOP.BUY_LIMIT) return null;
    const got = giveGear(state, id, { shop: true });
    if (!got) return null;
    p.gearSold = (p.gearSold || []).concat([id]);
    p.gotGear = got;
    return got;
  }
  function buyShopItem0(state, id) {
    const it = SHOP_ITEMS[id];
    if (it.gear) { const g = giveGear(state, it.gear, { shop: true }); return g ? { ...g, chosen: true } : null; } // v2.0.8:ラグズの道具屋の装備品
    if (it.holy) {
      const h0 = state.holyLeft || 0;
      state.holyLeft = h0 + it.holy; state.useHoly = false;
      return { type: "boost", item: it.name, holy: true, shop: true, from: h0, to: state.holyLeft, chosen: true };
    }
    if (it.use) { // v2.0.6
      state.itemLeft = state.itemLeft || {}; state.itemUse = state.itemUse || {};
      const u0 = state.itemLeft[it.use] || 0;
      state.itemLeft[it.use] = u0 + it.uses; state.itemUse[it.use] = false;
      return { type: "boost", item: it.name, use: it.use, shop: true, from: u0, to: state.itemLeft[it.use], chosen: true };
    }
    if (it.stone) {
      const s0 = state.stoneLeft || 0;
      state.stoneLeft = s0 + it.stone; state.useStone = false;
      return { type: "boost", item: it.name, stone: true, shop: true, from: s0, to: state.stoneLeft, chosen: true };
    }
    const before = state.stats[it.stat];
    state.stats[it.stat] = Math.min(before + it.n, (capOf(state) || {})[it.stat] || 99);
    return { type: "boost", item: it.name, stat: it.stat, shop: true, from: before, to: state.stats[it.stat], chosen: true };
  }
  function leaveShop(state) {
    const p = state.pending[0];
    if (!p || p.type !== "shop") return false;
    state.pending.shift();
    // v2.0.7:店でもらった道具は、店を出たあとに「手に入れた」画面で見せる(前はラグズの道具屋だけ、選ぶとすぐ店を出て見せていた)
    const show = [p.got, p.gotGear].filter(Boolean).map((g) => ({ ...g, shown: true }));
    state.pending.unshift(...show);
    return true;
  }

  // v1.9.0:EXTRA PLUS の前に交換できる★5の武器(自分で使える・専用でない・まだ持っていない)。ラグズはなし
  function star5Options(state, saved) {
    if (isLaguz(saved)) return [];
    const held = heldWeapons(state, saved);
    return Object.values(DB.weapons).filter((w) => !w.exclusive && !w.hidden && !w.nameOnly && DB.weaponStars(w) === PLUS.STAR5 && canWield(state, saved, w.id) && !held.includes(w.id)).map((w) => w.id);
  }
  // take:もらう★5の武器、give:手放す武器(どちらも null なら交換しない)
  function chooseStar5(state, saved, take, give) {
    const p = state.pending[0];
    if (!p || p.type !== "star5") return false;
    if (take || give) {
      if (!p.options.includes(take)) return false;
      const held = heldWeapons(state, saved);
      const i = held.indexOf(give);
      if (i < 0) return false;
      const marks = { ...(state.marks || saved.marks || {}) };
      held[i] = take;
      delete marks[give]; delete marks[take];
      state.weapons = held; state.marks = marks;
      if (state.weapon === give) state.weapon = take;
      p.taken = give;
    }
    state.pending.shift();
    return true;
  }
  // 戦う敵を1度だけ変えられるか(イナ戦・アイクモード・3on3は変えられない)
  // v2.0.4:21戦版は第2部でも1度だけ(アイク・ヴォルグランは変えられない)
  const canReroll2 = (state) => isLong(state) && state.stage > EXTRA && state.stage !== LONG.IKE && state.stage !== LONG.BOSS && !state.rerolled2;
  const canReroll = (state) => !!state && !state.done && !isIke(state) && !isTeam(state) && ((state.stage < EXTRA && !state.rerolled) || canReroll2(state));
  function rerollEnemy(state) {
    if (!canReroll(state)) return false;
    const two = state.stage > EXTRA;
    state.enemies[state.stage] = makeEnemy(state.stage, `${state.seed}|re${state.stage}`, enemyMode(state));
    if (two) state.rerolled2 = state.stage; else state.rerolled = state.stage;
    return true;
  }

  // ================= 試作:遠征モード(1章だけ。分かれ道のマップを進む) =================
  //   ・分かれ道のマップ(12階+ボス)を下から上へ進む。1階ごとに、つながっているマスから1つを選ぶ
  //   ・マス:戦(戦闘)・強(強敵)・店・休(休憩)・?(出来事)・宝(宝箱)。13階はボスの赤竜イナ
  //   ・HPは持ち越し(戦いで減ったHPは、休憩・出来事・レベルアップの分しか戻らない)。負けたら遠征は終わり
  //   ・勝つと、スキル・武器・道具の3つから1つを選ぶ。スキルは3つまで(3つあるときは入れ替え)
  //   ・装備品は全部いっしょに効く(アーケードは1つだけ装備)
  //   ・敵の強さは、その階に合わせたアーケードの「何体目」(1〜10)。強敵はその+2・スキル2つ・装備品を必ず持つ
  //   state.stage は 100 + 階(アーケードの何体目と重ならないように)
  const ROAD = {
    FLOORS: 12,          // ボスの前の階の数
    BOSS: 13,            // ボスの階
    COLS: 6,             // 横の列の数(0〜5)
    PATHS: 6,            // 道の本数(下から上へ引く)
    STAGE_BASE: 100,     // state.stage = 100 + (章-1)×20 + 階
    CH_SPAN: 20,
    CHAPTERS: 2,         // 第1章 赤竜の巣(ボス イナ)・第2章 闘技場の奥(ボス アイク)
    CH2_FROM: 12, CH2_TO: 16, // 第2章の敵の強さ = 21戦版の12〜16体目(強敵は+1、20まで)
    TREASURE_FLOOR: 7,   // この階は全部が宝箱
    REST_FLOOR: 12,      // ボスの前の階は全部が休憩
    ELITE_FROM: 4,       // 強敵は4階から
    SHOP_FROM: 3,        // 店は3階から
    REST_FROM: 5,        // 休憩は5階から(12階はいつも休憩)
    // マスの出やすさ(%)。合計100
    WEIGHTS: { battle: 46, event: 22, elite: 12, shop: 10, rest: 10 },
    ELITE_PLUS: 1,       // 強敵の強さ = その階 +1(何体目)
    REST_HEAL: 50,       // 休むと最大HPの50%回復
    TRAIN_LV: 1,         // 鍛えると Lv+1
    PRE_BOSS: { beorc: 3, laguz: 2 }, // ボスの前のレベルアップ(アーケードのイナ戦の前と同じ)
    SKILL_MAX: 3,
    LIVES: 3,            // 女神の加護:負けても3回までは遠征が続く(HPが半分になって先へ。ボスはやり直し)
    LOSE_HP: 50,
    WIN_HEAL: 30,        // 勝つと最大HPの30%回復(戦いはどちらかが倒れるまで続き、勝っても大きく減るため)
    LV_AHEAD: 2,         // 自分のレベルは、アーケードの同じ強さのときより2つ上(負けたら終わりなので)。始まりは Lv3
  };
  const ROAD_TYPES = {
    battle: { label: "戦", name: "戦闘", desc: "ふつうの敵と戦う。勝つと3つの報酬から1つ" },
    elite: { label: "強", name: "強敵", desc: "強い敵(+2体目分・スキル2つ)。必ず装備品を持っていて、報酬も良い" },
    shop: { label: "店", name: "店", desc: "アーケードと同じ店(武器を1つ・錬成を1回)" },
    rest: { label: "休", name: "休憩", desc: "HPを50%回復するか、鍛えて Lv+1" },
    event: { label: "?", name: "出来事", desc: "何かが起こる" },
    treasure: { label: "宝", name: "宝箱", desc: "装備品を1つ手に入れる" },
    boss: { label: "竜", name: "ボス", desc: "赤竜イナ" },
  };
  const ROAD_CHAPTERS = [null,
    { name: "赤竜の巣", boss: "赤竜イナ", label: "竜" },
    { name: "闘技場の奥", boss: "蒼炎の勇者アイク", label: "勇" }];
  const isRoad = (state) => !!state && !!state.road;
  const roadCh = (state) => (isRoad(state) ? state.road.chapter || 1 : 1);
  const roadStageOf = (state, floor) => ROAD.STAGE_BASE + (roadCh(state) - 1) * ROAD.CH_SPAN + floor;
  const roadFloorOf = (state) => (isRoad(state) ? (state.stage - ROAD.STAGE_BASE) % ROAD.CH_SPAN : 0);
  // 階 → アーケードの何体目の強さ。第1章は1〜10、第2章は21戦版の12〜16
  const roadDiff = (floor, chapter = 1) => (chapter >= 2
    ? Math.min(LONG.STAGES - 1, ROAD.CH2_FROM + Math.round((Math.max(1, floor) - 1) * (ROAD.CH2_TO - ROAD.CH2_FROM) / (ROAD.FLOORS - 1)))
    : Math.min(STAR_STAGE, Math.max(1, Math.round(floor * STAR_STAGE / ROAD.FLOORS))));
  const roadDiffOf = (state, floor) => roadDiff(floor, roadCh(state));

  // ---- マップを作る(シードで決まる) ----
  // v2(ガトーの友人の意見):道を「線」で引いて作る。
  //   ・横6列。1階のどこかから道を6本、上へ1階ずつ伸ばす(となりの列か、まっすぐ)。道どうしは交差しない
  //   ・道が重なったところは合流、離れたところは分かれ道になる。マスは道が通ったところだけ
  //   ・強敵・休憩・店は、道でつながった前後に続けて出ない。同じマスから分かれた先は、なるべく違う種類
  function roadMap(seed, chapter = 1) {
    const rng = global.Rng.createSeededRng(`${seed}|roadmap2|${chapter}`);
    const F = ROAD.FLOORS, C = ROAD.COLS;
    const edges = Array.from({ length: F - 1 }, () => new Set()); // i階→i+1階 "a>b"
    const used = Array.from({ length: F }, () => new Set());
    const starts = [];
    for (let p = 0; p < ROAD.PATHS; p++) {
      let c = rng.int(0, C - 1);
      // 1本目と2本目は別の列から(出発点を2つ以上に)
      for (let k = 0; p === 1 && c === starts[0] && k < 20; k++) c = rng.int(0, C - 1);
      starts.push(c);
      used[0].add(c);
      for (let i = 0; i < F - 1; i++) {
        const opts = [c - 1, c, c + 1].filter((n) => n >= 0 && n < C);
        for (let k = opts.length - 1; k > 0; k--) { const j = rng.int(0, k); [opts[k], opts[j]] = [opts[j], opts[k]]; }
        // 斜めの線は、逆向きの斜めの線と交差する(a→b と b→a)
        const nxt = opts.find((n) => n === c || !edges[i].has(`${n}>${c}`));
        edges[i].add(`${c}>${nxt}`);
        used[i + 1].add(nxt);
        c = nxt;
      }
    }
    const floors = used.map((set, i) => [...set].sort((a, b) => a - b).map((col) => ({
      col, type: "battle",
      next: i < F - 1 ? [...edges[i]].filter((e) => +e.split(">")[0] === col).map((e) => +e.split(">")[1]).sort((a, b) => a - b) : [],
    })));
    // マスの種類(下の階から)
    const SPECIAL = ["elite", "rest", "shop"];
    const parentsOf = (i, col) => (i === 0 ? [] : floors[i - 1].filter((x) => x.next.includes(col)));
    const roll = (f, ban) => {
      const w = { ...ROAD.WEIGHTS };
      if (f < ROAD.ELITE_FROM) w.elite = 0;
      if (f < ROAD.SHOP_FROM) w.shop = 0;
      if (f < ROAD.REST_FROM || f === ROAD.REST_FLOOR - 1) w.rest = 0;
      for (const b of ban) w[b] = 0;
      const sum = Object.values(w).reduce((s, v) => s + v, 0);
      let r = rng.next() * sum;
      for (const [k, v] of Object.entries(w)) { if ((r -= v) < 0) return k; }
      return "battle";
    };
    floors.forEach((row, i) => {
      const f = i + 1;
      for (const x of row) {
        if (f === 1) { x.type = "battle"; continue; }
        if (f === ROAD.TREASURE_FLOOR) { x.type = "treasure"; continue; }
        if (f === ROAD.REST_FLOOR) { x.type = "rest"; continue; }
        const parents = parentsOf(i, x.col);
        const ban = new Set();
        for (const p of parents) {
          if (SPECIAL.includes(p.type)) ban.add(p.type); // 続けて出ない
          // 同じ親から分かれた先(もう決まった兄弟)と同じ種類にしない(戦闘は除く)
          for (const sc of p.next) { const s = row.find((y) => y.col === sc); if (s && s !== x && s.type !== "battle" && row.indexOf(s) < row.indexOf(x)) ban.add(s.type); }
        }
        x.type = roll(f, ban);
      }
    });
    // 12階のマスは全部ボスへ
    for (const x of floors[F - 1]) x.next = [0];
    floors.push([{ col: 0, type: "boss", next: [], boss: true }]);
    return floors;
  }
  function roadNode(state, floor, col) {
    const row = state.road.map[floor - 1];
    return row ? row.find((x) => x.col === col) || null : null;
  }
  // いま選べるマス(次の階の、つながっているマス)
  function roadChoices(state) {
    const r = state.road;
    if (!r || state.done || r.cur) return [];
    const nextFloor = r.floor + 1;
    const row = r.map[nextFloor - 1];
    if (!row) return [];
    if (r.floor === 0) return row.slice();
    if (nextFloor === ROAD.BOSS) return row.slice();
    const here = roadNode(state, r.floor, r.col);
    return row.filter((x) => here && here.next.includes(x.col));
  }

  // ---- 始める ----
  function roadInit(state) {
    state.road = { chapter: 1, map: roadMap(state.seed, 1), floor: 0, col: null, cur: null, dmg: 0, path: [], wins: 0, log: [], lives: ROAD.LIVES };
    state.stage = ROAD.STAGE_BASE;
    return state;
  }
  // 始まりのレベルアップ(Lv1 → Lv3。ラグズはなし)。create のあと、キャラが分かってから
  function roadStart(state, saved, rng) {
    if (!isRoad(state) || state.road.started) return;
    state.road.started = true;
    if (!isLaguz(saved)) for (let i = 0; i < ROAD.LV_AHEAD; i++) { const g = rollLevel(state.stats, growthOf(state, saved), capOf(state), rng); ensureMinGains(state.stats, g, growthOf(state, saved), capOf(state), rng); state.level++; }
  }
  // 最大HP(バトルと同じ計算。武器・装備品・兵種スキルの分も)
  function roadMaxHp(state, saved) {
    const c = playerChar(state, saved);
    const wid = state.weapon && (c.weapons || []).includes(state.weapon) ? state.weapon : (c.weapons || [])[0];
    try { return global.Battle.makeUnit({ ...c, koHp: null }, wid, "left").maxHp; } catch (e) { return c.stats.hp; }
  }
  const roadHp = (state, saved) => { const m = roadMaxHp(state, saved); return { hp: Math.max(1, m - (state.road.dmg || 0)), max: m }; };
  function roadHeal(state, n) { state.road.dmg = Math.max(0, (state.road.dmg || 0) - n); }

  // ---- マスに入る ----
  function roadEnter(state, saved, col, rng) {
    const r = state.road;
    const choice = roadChoices(state).find((x) => x.col === col);
    if (!choice) return false;
    const floor = r.floor + 1;
    state.stage = roadStageOf(state, floor);
    r.cur = { floor, col, type: choice.type };
    r.path.push({ floor, col, type: choice.type });
    const done = () => { r.floor = floor; r.col = col; r.cur = null; };
    if (choice.type === "battle" || choice.type === "elite" || choice.type === "boss") {
      if (!state.enemies[state.stage]) state.enemies[state.stage] = roadMakeEnemy(state, saved, floor, col, choice.type);
      // ボスの前に、アーケードのイナ戦の前と同じレベルアップ
      if (choice.type === "boss" && r.preBoss !== r.chapter) {
        r.preBoss = r.chapter;
        const n = isLaguz(saved) ? ROAD.PRE_BOSS.laguz : ROAD.PRE_BOSS.beorc;
        roadLevel(state, saved, n, rng, MAX_LV);
      }
      return true;
    }
    if (choice.type === "shop") {
      state.pending.push(isLaguz(saved) ? { type: "shop", laguz: true, options: laguzShopOptions(state), sold: [], forged: [] }
        : { type: "shop", options: shopOptions(state, saved, roadCh(state) >= 2), sold: [], forged: [],
          ...(MAGE_CLASSES.includes(state.baseClass) ? { gear: MAGE_SHOP.slice(), gearSold: [] } : {}) });
    } else if (choice.type === "rest") {
      state.pending.push({ type: "rest" });
    } else if (choice.type === "event") {
      state.pending.push(roadEvent(state, saved, floor, col));
    } else if (choice.type === "treasure") {
      const g = roadGear(state, saved, `${state.seed}|treasure${r.chapter}|${floor}|${col}`, true);
      if (g) { const got = giveGear(state, g, { road: "treasure" }); if (got) state.pending.push(got); }
      // 宝箱の階(7階)は、昇格の証(ベオクはその場でクラスチェンジ。8階から敵が上級職になるため)。
      // ラグズは、アーケードの9体目と同じくエナジーの雫(力+2)と化身の石(+3回)
      if (floor === ROAD.TREASURE_FLOOR && (r.chapter === 1 || (!isLaguz(saved) && !state.promoted))) {
        if (!isLaguz(saved) && !state.promoted && DB.promotionOf(state.baseClass)) { state.pending.push({ type: "boost", item: "昇格の証", promo: true, chosen: true }); classChange(state); }
        else if (isLaguz(saved)) {
          const it = STAT_ITEMS[0], before = state.stats[it.stat];
          state.stats[it.stat] = Math.min(before + it.n, (capOf(state) || {})[it.stat] || 99);
          state.pending.push({ type: "boost", item: it.item, stat: it.stat, from: before, to: state.stats[it.stat] });
          const s0 = state.stoneLeft || 0;
          state.stoneLeft = s0 + ITEMS.stone.uses; state.useStone = false;
          state.pending.push({ type: "boost", item: ITEMS.stone.name, stone: true, from: s0, to: state.stoneLeft });
        }
      }
    }
    done();
    return true;
  }

  // ---- 敵 ----
  function roadMakeEnemy(state, saved, floor, col, type) {
    const ch = roadCh(state), sid = roadStageOf(state, floor);
    if (type === "boss") {
      // 第1章はイナ、第2章はアイク(21戦版の16体目と同じ。ここまで負けなしならラグネル)
      const e = ch >= 2 ? plusIke(state, sid, LONG.IKE_LV, LONG.IKE_DEF) : ina();
      e.id = `road-enemy-${sid}`; e.roadType = "boss"; return e;
    }
    const diff = ch >= 2 ? Math.min(LONG.STAGES - 1, roadDiff(floor, ch) + (type === "elite" ? ROAD.ELITE_PLUS : 0))
      : Math.min(STAR_STAGE, roadDiff(floor) + (type === "elite" ? ROAD.ELITE_PLUS : 0));
    const e = makeEnemy(diff, `${state.seed}|road${ch > 1 ? ch : ""}${floor}|${col}`, ch >= 2 ? "long" : "normal");
    e.id = `road-enemy-${sid}`;
    e.roadType = type;
    e.roadDiff = diff;
    if (type === "elite") {
      const rng = global.Rng.createSeededRng(`${state.seed}|elite${ch}|${floor}|${col}`);
      const no = NORMAL_NO_ENEMY_SKILLS.concat(NO_ENEMY_SKILLS);
      const unit = { char: e, className: e.className, weapon: DB.weapons[e.weapon] || {} };
      if (!e.skill) e.skill = global.Battle.drawSkill(unit, rng, no);
      if (!(e.extraSkills || []).length) {
        let s2 = null;
        for (let i = 0; i < 40 && (!s2 || s2 === e.skill); i++) s2 = global.Battle.drawSkill(unit, rng, no);
        e.extraSkills = s2 && s2 !== e.skill ? [s2] : [];
      }
      // 装備品を必ず持つ(自分が使えるもの)
      const g = roadGear(state, saved, `${state.seed}|elitegear${ch}|${floor}|${col}`, true);
      e.dropChecked = true;
      if (g) {
        e.drop = g;
        if (GEAR[g].kind === "equip" && gearFits(g, e)) { e.dropEquip = true; applyGear(e, g); }
      }
    }
    return e;
  }
  // 自分が使える品物を1つ(equipOnly:装備品だけ。なければ何でも)
  function roadGear(state, saved, seed, equipOnly) {
    const rng = global.Rng.createSeededRng(seed);
    const who = { baseClass: state.baseClass, className: state.className, race: saved ? saved.race : state.race };
    const all = Object.keys(GEAR).filter((id) => gearFits(id, who) && !(GEAR[id].kind === "equip" && (state.gear || []).includes(id))
      && (GEAR[id].drop || MAGE_SHOP.includes(id) || GEAR[id].who === "laguz"));
    const eq = all.filter((id) => GEAR[id].kind === "equip");
    const pool = equipOnly && eq.length ? eq : all;
    return pool.length ? pool[rng.int(0, pool.length - 1)] : null;
  }

  // ---- レベルアップ(アーケードと同じ。Lv21でクラスチェンジ) ----
  function roadLevel(state, saved, n, rng, laguzCap = roadCh(state) >= 2 ? MAX_LV : LAGUZ_LV_CAP) {
    for (let i = 0; i < n; i++) {
      if (isLaguz(saved)) { if (state.level >= laguzCap) break; levelUps(state, saved, 1, rng, true); continue; }
      if (state.level >= MAX_LV && (state.promoted || !DB.promotionOf(state.baseClass))) break;
      if (!state.promoted && state.level + 1 >= CLASS_CHANGE_LV && DB.promotionOf(state.baseClass)) classChange(state);
      else levelUps(state, saved, 1, rng, true);
    }
  }
  // 勝ったときに上がるレベル:2(強敵は3)。その階の強さに追いついていなければ、追いつくまで
  function roadUps(state, saved, diff, elite) {
    const base = elite ? 3 : 2;
    if (isLaguz(saved)) {
      const target = Math.max(1, 2 * diff + 1 - LAGUZ_LV_GAP) + (elite ? 1 : 0);
      return Math.max(1 + (elite ? 1 : 0), target - state.level);
    }
    const total = state.promoted ? CLASS_CHANGE_LV - 1 + state.level : state.level;
    const target = 2 * diff + 1 + ROAD.LV_AHEAD + (elite ? 1 : 0);
    return Math.max(base, target - total);
  }

  // ---- 戦いが終わった ----
  // hpLeft:残りのHP、maxHp:そのバトルの最大HP
  function roadWin(state, saved, rng, hpLeft, maxHp) {
    if (state.done || !state.road.cur) return state;
    const r = state.road, cur = r.cur;
    const enemy = state.enemies[state.stage];
    if (maxHp) r.dmg = Math.max(0, maxHp - Math.max(1, hpLeft));
    r.floor = cur.floor; r.col = cur.col; r.cur = null;
    r.wins++;
    state.cleared = r.wins;
    if (cur.type === "boss" && r.chapter >= ROAD.CHAPTERS) { state.done = true; state.result = "clear"; state.stars = 0; return state; }
    if (cur.type === "boss") {
      // 次の章へ:新しいマップ・HP全回復・強敵と同じ報酬(ラグズは化身の石+3回)
      const reward = roadReward(state, saved, { ...cur, type: "elite" }, enemy, rng);
      reward.boss = true;
      r.chapter++; r.map = roadMap(state.seed, r.chapter); r.floor = 0; r.col = null; r.dmg = 0; r.cleared = (r.cleared || 0) + 1;
      state.stage = roadStageOf(state, 0);
      state.pending.push({ type: "chapter", chapter: r.chapter });
      if (isLaguz(saved)) {
        const s0 = state.stoneLeft || 0;
        state.stoneLeft = s0 + ITEMS.stone.uses; state.useStone = false;
        state.pending.push({ type: "boost", item: ITEMS.stone.name, stone: true, from: s0, to: state.stoneLeft });
      }
      state.pending.push(reward);
      return state;
    }
    const elite = cur.type === "elite";
    roadLevel(state, saved, roadUps(state, saved, roadDiffOf(state, cur.floor), elite), rng);
    roadHeal(state, Math.ceil(roadMaxHp(state, saved) * ROAD.WIN_HEAL / 100));
    // 敵の持ち物(強敵は必ず。ふつうの敵はアーケードと同じ5%)
    if (enemy && enemy.drop && GEAR[enemy.drop]) { const g = giveGear(state, enemy.drop, { drop: enemy.name }); if (g) state.pending.push(g); }
    state.pending.push(roadReward(state, saved, cur, enemy, rng));
    return state;
  }
  // 負けた:女神の加護が残っていれば、1つ使ってHP半分で先へ(報酬・レベルアップなし)。ボスはHP半分でやり直し
  function roadLose(state, saved) {
    if (state.done || !state.road.cur) return state;
    const r = state.road, cur = r.cur;
    state.continues++;
    if (!(r.lives > 0)) { state.done = true; state.result = "over"; return state; }
    r.lives--;
    const m = roadMaxHp(state, saved);
    r.dmg = cur.type === "boss" ? 0 : m - Math.max(1, Math.ceil(m * ROAD.LOSE_HP / 100)); // ボスはHP全回復でやり直し
    if (cur.type !== "boss") { r.floor = cur.floor; r.col = cur.col; r.cur = null; }
    return state;
  }

  // ---- 報酬(スキル・武器・道具の3つから1つ) ----
  function roadReward(state, saved, cur, enemy, rng) {
    const elite = cur.type === "elite";
    const diff = roadDiffOf(state, cur.floor) + (elite ? 1 : 0);
    const options = [];
    // スキル:倒した敵のスキル(使えて、持っていないもの)か、ランダム
    const have = state.skills.slice();
    const foeSkills = enemy ? [enemy.skill, ...(enemy.extraSkills || [])].filter((n) => n && !have.includes(n) && usable(saved, state.className, n)) : [];
    const rnd = drawSkills(skillPoolFor(saved, state.className), 2, have.concat(foeSkills), rng);
    const skillOpts = (foeSkills.length ? [{ name: foeSkills[0], from: "enemy" }] : []).concat(rnd.map((name) => ({ name, from: "random" }))).slice(0, 2);
    if (skillOpts.length) options.push({ kind: "skill", skills: skillOpts });
    // 武器:使える武器種の、その階に合った★
    const lo = Math.min(4, diff <= 3 ? 1 : diff <= 6 ? 2 : 3), hi0 = Math.min(5, lo + 1 + (elite ? 1 : 0)), hi = diff > EXTRA ? 5 : hi0; // 第2章は★3〜5
    const held = heldWeapons(state, saved);
    const pool = Object.values(DB.weapons).filter((w) => !w.exclusive && !w.hidden && !w.nameOnly && !isTraining(w.id)
      && DB.weaponStars(w) >= lo && DB.weaponStars(w) <= hi && canWield(state, saved, w.id) && !held.includes(w.id)).map((w) => w.id).sort();
    if (pool.length) {
      const id = pool[rng.int(0, pool.length - 1)];
      // 強敵の報酬の武器は錬成ずみ
      let mark = null;
      if (elite && DB.isMarkable && DB.isMarkable(DB.weapons[id])) {
        const M = global.Config.weaponMark;
        do { mark = { might: rng.pick(M.might), hit: rng.pick(M.hit), crit: rng.pick(M.crit), weight: rng.pick(M.weight) }; } while (!mark.might && !mark.hit && !mark.crit && !mark.weight);
      }
      options.push({ kind: "weapon", weapon: id, mark });
    }
    // 道具:装備品・ドーピングなど(強敵は装備品)
    const g = roadGear(state, saved, `${state.seed}|rewardgear${roadCh(state)}|${cur.floor}|${cur.col}`, elite);
    if (g) options.push({ kind: "gear", gear: g });
    // 武器がない(ラグズなど)ときは、ドーピングをもう1つ
    if (options.length < 3) {
      const d = DOPE_ITEMS[rng.int(0, DOPE_ITEMS.length - 1)];
      options.push({ kind: "dope", item: d.item, stat: d.stat, n: d.n });
    }
    return { type: "reward", elite, floor: cur.floor, options: options.slice(0, 3) };
  }
  // 報酬を選ぶ(index:options の番号。-1 は何も取らない)
  function roadTakeReward(state, saved, index, skillName) {
    const p = state.pending[0];
    if (!p || p.type !== "reward") return false;
    if (index < 0) { state.pending.shift(); return true; }
    const o = p.options[index];
    if (!o) return false;
    state.pending.shift();
    if (o.kind === "skill") {
      const opts = o.skills.filter((x) => !skillName || x.name === skillName);
      state.pending.unshift(roadSkillPending(state, opts));
    } else if (o.kind === "weapon") {
      const held = heldWeapons(state, saved);
      if (held.length < WEAPON_LIMIT) {
        const marks = { ...(state.marks || (state.weapons ? {} : saved.marks) || {}) };
        held.push(o.weapon);
        if (o.mark) marks[o.weapon] = o.mark; else delete marks[o.weapon];
        state.weapons = held; state.marks = marks;
        state.pending.unshift({ type: "item", weapon: o.weapon, mark: o.mark, why: "road" });
      } else {
        state.pending.unshift({ type: "trade", weapon: o.weapon, mark: o.mark, from: "報酬", road: true });
      }
    } else if (o.kind === "gear") {
      const got = giveGear(state, o.gear, { road: "reward" });
      if (got) state.pending.unshift({ ...got, shown: true });
    } else if (o.kind === "dope") {
      const before = state.stats[o.stat];
      state.stats[o.stat] = Math.min(before + o.n, (capOf(state) || {})[o.stat] || 99);
      if (o.stat === "hp") { /* 最大HPが増えた分だけ、いまのHPも増える(dmg はそのまま) */ }
      state.pending.unshift({ type: "boost", item: o.item, stat: o.stat, from: before, to: state.stats[o.stat], chosen: true });
    }
    return true;
  }
  // スキルの選び方:1つなら追加、2つなら3つ目に追加、3つあれば入れ替え
  function roadSkillPending(state, options) {
    const n = state.skills.length;
    const mode = n === 0 ? "start" : n === 1 ? "add" : n === 2 ? "add3" : "swap2";
    return { type: "skill", mode, options, road: true, ...(mode === "swap2" ? { three: true } : {}) };
  }

  // ---- 休憩 ----
  function roadRest(state, saved, act, rng) {
    const p = state.pending[0];
    if (!p || p.type !== "rest") return null;
    state.pending.shift();
    if (act === "heal") {
      const m = roadMaxHp(state, saved), n = Math.ceil(m * ROAD.REST_HEAL / 100);
      const before = m - state.road.dmg;
      roadHeal(state, n);
      return { msg: `ひと休みした。HP ${before} → ${m - state.road.dmg}` };
    }
    roadLevel(state, saved, ROAD.TRAIN_LV, rng);
    return { msg: "鍛錬した。" };
  }

  // ---- 出来事(?マス) ----
  const ROAD_EVENTS = {
    spring: { title: "癒しの泉", text: "森の奥に、澄んだ泉が湧いている。",
      choices: [{ id: "heal", label: "泉の水を飲む", desc: "HPが全回復" }, { id: "hp", label: "水筒に汲んでおく", desc: "最大HP+3(いまのHPはそのまま)" }] },
    altar: { title: "古い祭壇", text: "崩れかけた祭壇がある。血をささげれば、力を授けるという。",
      choices: [{ id: "pray", label: "血をささげる", desc: "最大HPの25%を失い、ランダムなドーピングを2つ" }, { id: "leave", label: "立ち去る", desc: "何も起こらない" }] },
    fortune: { title: "旅の占い師", text: "「あなたの運命、占ってさしあげましょう」",
      choices: [{ id: "read", label: "占ってもらう", desc: "ランダムなスキル3つから1つ(3つあるときは入れ替え)" }, { id: "leave", label: "断る", desc: "何も起こらない" }] },
    smith: { title: "鍛冶屋の跡", text: "使われなくなった鍛冶場。炉にはまだ火が残っている。",
      choices: [{ id: "forge", label: "武器を打ち直す", desc: "いま使っている武器を錬成(数値はランダム。錬成ずみならやり直し)" }, { id: "leave", label: "立ち去る", desc: "何も起こらない" }] },
    gamble: { title: "闇の賭場", text: "「腕に自信があるなら、ひと勝負どうだい?」",
      choices: [{ id: "bet", label: "賭ける", desc: "50%で装備品を1つ。はずれるとHPを30%失う" }, { id: "leave", label: "やめておく", desc: "何も起こらない" }] },
  };
  const ROAD_EVENT_IDS = Object.keys(ROAD_EVENTS);
  function roadEvent(state, saved, floor, col) {
    const rng = global.Rng.createSeededRng(`${state.seed}|event${roadCh(state)}|${floor}|${col}`);
    // 同じ出来事が続かないように(見たものは後回し)
    const seen = state.road.events || [];
    const fresh = ROAD_EVENT_IDS.filter((id) => !seen.includes(id));
    const pool = fresh.length ? fresh : ROAD_EVENT_IDS;
    const id = pool[rng.int(0, pool.length - 1)];
    state.road.events = seen.concat([id]);
    return { type: "event", id, floor, col };
  }
  function roadEventChoose(state, saved, choiceId, rng) {
    const p = state.pending[0];
    if (!p || p.type !== "event") return null;
    const ev = ROAD_EVENTS[p.id];
    if (!ev || !ev.choices.some((c) => c.id === choiceId)) return null;
    state.pending.shift();
    const m = roadMaxHp(state, saved);
    const dope = (n) => {
      const out = [];
      const pool = DOPE_ITEMS.filter((d) => d.stat !== "hp" && d.stat !== "lck");
      for (let i = 0; i < n; i++) {
        const d = pool[rng.int(0, pool.length - 1)], before = state.stats[d.stat];
        state.stats[d.stat] = Math.min(before + d.n, (capOf(state) || {})[d.stat] || 99);
        out.push({ type: "boost", item: d.item, stat: d.stat, from: before, to: state.stats[d.stat], chosen: true });
      }
      return out;
    };
    if (choiceId === "leave") return { msg: "何もせずに先へ進んだ。" };
    if (choiceId === "heal") { state.road.dmg = 0; return { msg: "HPが全回復した。" }; }
    if (choiceId === "hp") {
      const before = state.stats.hp;
      state.stats.hp = Math.min(before + 3, (capOf(state) || {}).hp || 99);
      state.pending.unshift({ type: "boost", item: "泉の水", stat: "hp", from: before, to: state.stats.hp, chosen: true });
      return { msg: "" };
    }
    if (choiceId === "pray") {
      const loss = Math.ceil(m * 0.25);
      state.road.dmg = Math.min(m - 1, state.road.dmg + loss);
      state.pending.unshift(...dope(2));
      return { msg: `HPを${loss}失った。` };
    }
    if (choiceId === "read") {
      const have = state.skills.slice();
      const opts = drawSkills(skillPoolFor(saved, state.className), 3, have, rng).map((name) => ({ name, from: "random" }));
      if (opts.length) state.pending.unshift(roadSkillPending(state, opts));
      return { msg: "" };
    }
    if (choiceId === "forge") {
      const held = heldWeapons(state, saved);
      const id = state.weapon && held.includes(state.weapon) ? state.weapon : held[0];
      const w = DB.weapons[id];
      if (!w || (global.Config.weaponMark.exclude || []).includes(w.name)) return { msg: "この武器は打ち直せなかった……" };
      const M = global.Config.weaponMark;
      let mk;
      do { mk = { might: rng.pick(M.might), hit: rng.pick(M.hit), crit: rng.pick(M.crit), weight: rng.pick(M.weight) }; } while (!mk.might && !mk.hit && !mk.crit && !mk.weight);
      if (isLaguz(saved) && w.category === "laguz") mk.fx = rng.pick(Object.keys(global.Config.laguzForge.fx));
      const marks = { ...(state.marks || (state.weapons ? {} : saved.marks) || {}) };
      marks[id] = mk;
      state.weapons = held; state.marks = marks;
      state.pending.unshift({ type: "item", weapon: id, mark: mk, why: "forge" });
      return { msg: "" };
    }
    if (choiceId === "bet") {
      if (rng.next() < 0.5) {
        const g = roadGear(state, saved, `${state.seed}|bet${roadCh(state)}|${p.floor}`, true);
        const got = g ? giveGear(state, g, { road: "bet" }) : null;
        if (got) state.pending.unshift({ ...got, shown: true });
        return { msg: "賭けに勝った!" };
      }
      const loss = Math.ceil(m * 0.3);
      state.road.dmg = Math.min(m - 1, state.road.dmg + loss);
      return { msg: `賭けに負けた……HPを${loss}失った。` };
    }
    return { msg: "" };
  }

  // 保存された状態が使えるか(キャラが削除されていないか)
  function valid(state, exists) {
    if (isTeam(state)) {
      return !!(state.v === 1 && Array.isArray(state.members) && state.members.length === TEAM_SIZE
        && state.members.every((m) => m && exists(m.charId) && m.stats) && state.enemies);
    }
    return !!(state && state.v === 1 && state.charId && (isIke(state) || exists(state.charId)) && state.stats && state.enemies);
  }

  const stageName = (stage, state) => (isRoad(state) ? ((stage - ROAD.STAGE_BASE) % ROAD.CH_SPAN >= ROAD.BOSS ? "ボス" : `${(stage - ROAD.STAGE_BASE) % ROAD.CH_SPAN}階`) // 試作:遠征
    : !isIke(state) && stage === EXTRA ? "EXTRA"
    : isLong(state) ? (stage === LONG.BOSS ? "FINAL" : `${stage}体目`) // v2.0.4:21戦版
    : !isIke(state) && stage === PLUS.STAGE ? "EXTRA PLUS" : `${stage}体目`);

  global.Arcade = {
    STAGES, EXTRA, STAR_STAGE, PROMOTED_FROM, PROMO_BASE, SKILL_FROM, INA_TRIES, CLASS_CHANGE_LV, INA_STATS,
    ELITE, hasElite, LATE_BLOOMER, hasLateBloomer, eliteLocked, LAGUZ_FROM, LAGUZ_LV_GAP, LAGUZ_LV_CAP, LAGUZ_INA_LV, LAGUZ_GIFT_STAGE, enemyLevel, playerLevelAfter, rollLevel, promoteStats, transformed, lv1Stats, skillPoolFor, drawSkills,
    ADD_SKILL_STAGE, MAX_LV, IKE, IKE_LV1, IKE_CON, IKE_GROWTH, KNIGHT_STATS, FERAL_STATS, RAGNELL, REGAL, REGAL_STAGE, LAGUZ_SWORD, LAGUZ_SWORD_STAGE, BANDIT_STAGES, BANDIT_WEAPONS, ROBE_HP, FORGE_STAGE, FORGED_GIFTS, STAT_ITEM_STAGE, STAT_ITEMS, PRAYER_STAGE, PRAYER_SWORD, WEAPON_LIMIT, IKE_DEF_CAP, IKE_INA_DELTA, heldSwords, needsDiscard, ikeIna, bandit, ikeCanUse, isIke, stagesOf, isFinal,
    blackKnight, feral, ikeChar, savedChar, takeItem, THIRD_SKILLS, IKE_NO_ENEMY_SKILLS, NO_ENEMY_SKILLS, IKE_DEF_CAP_EARLY, ashLeft, DOPE_ITEMS, chooseDope, capOf,
    ashnard, ASHNARD_STATS, ASHNARD2_STATS, GURGURANT, IKE_NO_CLASSES, NORMAL_NO_CLASSES, isTraining,
    TEAM_SIZE, isTeam, createTeam, makeTeamEnemies, winTeam, teamSkillMode, teamCanTake, chooseTeamSkill, usable,
    ADD_SKILL_STAGE_NORMAL, addSkillStage, NO_FORGE_UNTIL, STRONG_WEAPON_FROM, EARLY_NO_CLASSES, MIN_LEVEL_GAINS, ensureMinGains,
    GEAR, MAGE_SHOP, MAGE_CLASSES, DROP, PRE_INA, USE_LAGUZ_ONLY, gearFits, gearWho, giveGear, equipGear, applyGear, rollDrop, buyGear, // v2.0.7
    SHOP, SHOP_ITEMS, LAGUZ_SHOP, START_ITEMS, laguzShopOptions, USE_ITEMS, consumeUseItems, toggleUseItem, canForgeLaguz, consumeHoly, shopOptions, canForge, buyWeapon, forgeWeapon, buyShopItem, leaveShop, // v2.0.0
    PLUS, isPlusMode, plusIke, plusLeft, star5Options, chooseStar5, ITEM_STAGE, ITEMS, ITEM_IDS, chooseItem, consumeStone, VALKYRIE, heldWeapons, canWield, tradeWeaponOf, chooseTrade, canReroll, rerollEnemy,
    LONG, isLong, isPlusIke, part2Continues, bossLeft, VOLGRAN, volgran, enemyMode, // v2.0.4:21戦版
    ROAD, ROAD_TYPES, ROAD_EVENTS, ROAD_CHAPTERS, roadCh, roadDiffOf, isRoad, roadFloorOf, roadDiff, roadMap, roadChoices, roadEnter, roadMaxHp, roadHp, roadWin, roadLose, roadStart, roadTakeReward, roadRest, roadEventChoose, roadSkillPending, // 試作:遠征
    makeEnemy, ina, create, ensureEnemy, playerChar, win, lose, giveUp, chooseSkill, valid, inaLeft, stageName, growthOf,
  };
})(window);
