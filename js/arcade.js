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
// v2.1.0:アイクモード。コンティニュー3回以内で20体目を倒すと、アシュナード(25体目)の前に4戦(ガトーの改善点リスト v2.1.0)
//   21体目 司祭(レクスオーラ・祈り・影)、22体目 なりそこない(19体目から移動。回復・咆哮)、23体目 ソードマスター(勇者の剣・連続・流星・必殺+10)、
//   24体目 ブライス(ジェネラル・地・ゼーンズフト・キャンセル・恐怖・慧眼。倒すとはやての羽=速さ+2)。3つ目のスキルは23体目のあと。背景は城の中庭・昼・曇り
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

  const ADD_SKILL_STAGE = 6;  // v1.6.1:9体目を倒すと2つ目のスキル(v1.6.0 は10体目)。v1.8.6:アイクモードだけ。v2.1.1:9体目 → 6体目(ガトー指示)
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
  const PRE_INA = { beorc: 1, laguz: 2 }; // v2.0.8:ラグズ +5 → +2(ガトー指示) v2.0.9:ベオク +3 → +1(ガトー指示。ラグズはそのまま)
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
    TWO_SKILLS19: 19, // v2.1.1:19体目の敵もスキル2つ(ガトー指示)
    LUNA_STAGE: 20, // v1.6.4:20体目を倒したときのスキルの交換は、片方が必ず月光
    DOPE_STAGE: 19, // v1.6.4:19体目を倒すと、ドーピングアイテム3つから1つを選ぶ
    ARMOR_FROM: 15, // v1.6.4:アーマー系(重装)の敵は15体目から
    ASH_CONTINUES: 5, // v1.6.3:アシュナード戦のコンティニューは5回まで
    FERAL: 24,     // なりそこないの赤竜(ずっと化身)。v2.1.0:19体目 → 22体目に移動(19体目はふつうのランダムの敵。ガトー指示) v2.1.2:24体目に
    BOSS: 20,      // 漆黒の騎士(ラスボス)
    BOSS_ROUNDS: 10, // v1.6.2:20体目の漆黒の騎士は10ラウンドまでに倒す(倒せなければ負け)
    // v2.1.0:コンティニュー3回以内で20体目を倒すと、アシュナードの前に4戦(21〜24体目。ガトー指示)
    // v2.1.2:アシュナードの前は5戦(21司祭アインス・22ウォーリア ツヴァイ・23ソードマスター ドライ・24なりそこない・25ブライス。能力値は固定。ガトー指示)
    PRIEST: 21,    // 司祭 アインス Lv20・レクスオーラ・祈り・影(兵種スキル 聖職者)
    WARRIOR: 22,   // v2.1.2:ウォーリア ツヴァイ Lv20・トマホーク・鳴動・死線(兵種スキル HP+5)
    SWORDMASTER: 23, // ソードマスター ドライ Lv20・勇者の剣・連続・流星(兵種スキル 必殺+5。v2.1.2:必殺+10 → 必殺+5)
    BRYCE: 25,     // ブライス(ジェネラル・属性 地・ゼーンズフト・キャンセル・恐怖・慧眼・大盾。倒すとはやての羽) v2.1.2:24 → 25体目
    GLOMEL: 16,    // v2.1.4:16体目はグローメル(ドラゴンマスター Lv14・ボルトアクス・勇将・落石・慧眼。能力値は固定。ガトー指示)
    RAGNELL_STAGE: 19, // v2.1.4:ラグネルは19体目を倒したときに手に入る(前は18体目。ガトー指示)
    BONUS_FROM: 21, // 21〜25体目は背景を城の中庭・昼・曇りに固定
    THIRD_STAGE: 24, // 24体目を倒すと(ブライス戦の前に)3つ目のスキルを選べる(前は20体目のあと。v2.1.2:23 → 24)
    ASHNARD: 26,   // v1.6.2:コンティニュー3回以内で20体目を倒すと、アシュナード(v2.1.0:21体目 → 25体目 v2.1.2:26体目)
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
  // ラグネル以外の武器は4つまで。5つ目を手に入れるときは1つ手放す(v2.0.9:ラグネルも数に入れる)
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
    roarstone: { name: "王者の咆哮石", desc: "使うと、その試合は開幕スキル『咆哮』が働く(ラウンド開始時、技の確率で相手の力・魔力・速さを下げて麻痺させる)。2回分", use: "roarstone", uses: 2 },
    // v2.0.8:ラグズの道具屋の見直し(ガトー指示)。闘志の薬と、装備品(ベオクガード・半化身の腕輪・ラグズアーマー。GEAR)
    potion: { name: "闘志の薬", desc: "使うと、その試合でHPが半分以下になったとき、1度だけHPを20回復し、力+2。2回分", use: "potion", uses: 2 },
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
    if (!e || Array.isArray(e) || e.boss || e.dropChecked || isTeam(state)) return; // v2.1.1:アイクモードの敵も持つ(ガトー指示)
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
  const FERAL_STATS = { hp: 75, str: 41, mag: 5, skl: 26, spd: 23, lck: 8, def: 34, res: 25 }; // v2.1.2:力36→41・速さ22→23・守備33→34(ガトー指示)
  const FERAL_CON = 20;
  const FERAL_SKILLS = ["回復", "咆哮"]; // v2.1.0:22体目に移動して、回復・咆哮を持つ(ガトー指示。前はスキルなし)
  // v2.1.0:アシュナードの前の4戦(21・23体目はランダムに生まれたキャラを指定の職業 Lv20 に。24体目はブライス)
  // v2.1.2:21〜23体目は名前・性別・能力値を固定(ガトー指示)。指示のない能力値は v2.1.1 の同じ職業の Lv20 の中央値くらい。
  //   属性・色・成長率は今までどおりシードで決まる。HP+5・必殺+5 は兵種スキル(バトルでは最大HP 60+5=65)
  const BONUS_ENEMIES = {
    // v2.1.4:16体目 グローメル(ガトー指示。属性 雷・体格12。レベルは14と表示。背景は山・昼・天候なしに固定 main.js bossScene)
    16: { base: ["ドラゴンナイト(男)"], name: "グローメル", gender: "男", element: "雷", level: 14, weapon: "axe:ボルトアクス", skills: ["勇将", "落石", "慧眼"], glomel: true,
      marks: { "axe:ボルトアクス": { might: 2, hit: 15, crit: 5, weight: 0 } }, // v2.1.6:ボルトアクスを錬成(威力+2・命中+15・必殺+5。ガトー指示)
      stats: { hp: 47, str: 18, mag: 18, skl: 19, spd: 17, lck: 13, def: 23, res: 15, con: 12 } },
    21: { base: ["神官"], name: "アインス", gender: "男", weapon: "light:レクスオーラ", skills: ["祈り", "影"], // 聖職者は司祭の兵種スキル
      stats: { hp: 45, str: 7, mag: 28, skl: 13, spd: 25, lck: 30, def: 20, res: 29, con: 6 } },
    22: { base: ["戦士"], name: "ツヴァイ", gender: "男", weapon: "axe:トマホーク", skills: ["鳴動", "死線"], // HP+5 はウォーリアの兵種スキル
      marks: { "axe:トマホーク": { might: 2, hit: 10, crit: 0, weight: 0 } }, // v2.1.6:トマホークを錬成(威力+2・命中+10。ガトー指示)
      stats: { hp: 60, str: 30, mag: 5, skl: 18, spd: 27, lck: 14, def: 18, res: 9, con: 13 } },
    // v2.1.2(追加の指示):ドライは属性 炎・勇者の剣を錬成(威力+3・命中+15)・幸運20・守備20
    23: { base: ["剣士(男)"], name: "ドライ", gender: "男", element: "炎", weapon: "sword:勇者の剣", skills: ["連続", "流星"], // 必殺+5 はソードマスターの兵種スキル
      marks: { "sword:勇者の剣": { might: 3, hit: 15, crit: 0, weight: 0 } },
      stats: { hp: 50, str: 24, mag: 6, skl: 29, spd: 30, lck: 20, def: 20, res: 9, con: 7 } },
  };
  const BRYCE = {
    NAME: "ブライス", CLASS: "ジェネラル", ELEMENT: "地", COLOR: "#3a3a44", CON: 13, SKIN: "dark", // 色黒(ガトー指示)
    STATS: { hp: 54, str: 29, mag: 13, skl: 26, spd: 18, lck: 17, def: 30, res: 24 }, // v2.1.2:力28→29・守備27→30(ガトー指示)
    WEAPON: "lance:ゼーンズフト", SKILLS: ["キャンセル", "恐怖", "慧眼", "大盾"], // v2.1.2:大盾を追加(ガトー指示)
    DROP: { item: "はやての羽", stat: "spd", n: 2 }, // 倒すと速さ+2(すぐ使う)
  };
  // v1.6.2:アシュナード(21体目。ディン国王・Lv20・属性 炎・グルグラント。スキル 恐怖・回復・女神の加護)
  // 変身前を倒すと、その場で変身後になって戦いが続く(次のラウンドへ)
  const ASHNARD_STATS = { hp: 60, str: 35, mag: 16, skl: 27, spd: 27, lck: 0, def: 35, res: 26 };
  const ASHNARD2_STATS = { hp: 80, str: 40, mag: 25, skl: 30, spd: 28, lck: 10, def: 35, res: 30 };
  const ASHNARD_CON = 14;
  const GURGURANT = "sword:グルグラント";
  // v2.1.7:アシュナード(変身後)戦の援軍(ガトー指示)。ナーシルの会話のあと、ティバーン・ネサラ・ジフカから1人を選ぶと、
  //   アイクの代わりに戦う(『援軍』スキルと同じ。倒れたらアイクが戦う)。能力値は化身前(ガトー指定)。化身の腕輪でいつも化身している。
  //   援軍の攻撃は、アシュナードの『女神の加護』でも0にならない(battle.js goddessExempt の ashAlly)
  const ASH_ALLIES = {
    tibarn: { name: "ティバーン", className: "タカ", level: 18, element: "天", colorHex: "#c0782a", con: 14, weapon: "laguz:鉤爪(ティバーン)",
      stats: { hp: 63, str: 30, mag: 11, skl: 31, spd: 24, lck: 24, def: 26, res: 19 }, skills: ["翼の守護", "護り手"] },
    naesala: { name: "ネサラ", className: "カラス", level: 17, element: "闇", colorHex: "#2a2a3a", con: 11, weapon: "laguz:くちばし(ネサラ)",
      stats: { hp: 57, str: 25, mag: 15, skl: 26, spd: 31, lck: 19, def: 21, res: 16 }, skills: ["待ち伏せ", "疾風の刃"] },
    giffca: { name: "ジフカ", className: "獅子", level: 20, element: "闇", colorHex: "#8a5a2a", con: 17, weapon: "laguz:爪(ジフカ)",
      stats: { hp: 68, str: 32, mag: 10, skl: 28, spd: 25, lck: 22, def: 25, res: 16 }, skills: ["咆哮", "影"] },
  };
  const ASH_ALLY_KEYS = ["tibarn", "naesala", "giffca"];
  function ashAlly(key) {
    const a = ASH_ALLIES[key];
    if (!a) return null;
    const cls = DB.classByName[a.className];
    const human = { ...a.stats };
    const stats = {};
    for (const k of DB.STAT_KEYS) stats[k] = human[k] + ((cls && cls.transform && cls.transform[k]) || 0); // 化身で上がる分(獅子は力+8・技+4・速さ+3・守備+5・魔防+3)
    return {
      id: `ash-ally-${key}`, ashAlly: key, name: a.name, gender: "男", race: "ラグズ", className: a.className, level: a.level, arcadeLv: a.level,
      colorHex: a.colorHex, element: a.element, kanjiType: "", moveType: cls ? cls.moveType : "歩行", growth: null,
      weapons: [a.weapon], weapon: a.weapon, marks: {}, stats: { ...stats, con: a.con }, statsHuman: { ...human, con: a.con },
      gaugeStart: 20, alwaysTransformed: true, accessory: "化身の腕輪", skill: a.skills[0], extraSkills: a.skills.slice(1), noElite: true,
    };
  }
  // v1.6.2:アイクモードのランダムの敵に出さない職業(上級職の名前も見る)と、装備しない武器
  const IKE_NO_CLASSES = ["レンジャー", "ロード", "ワルキューレ"];
  // v1.7.2:ふつうのアーケード(3on3も)のランダムの敵に出さない職業(ガトー指定。下級職の名前も上級職の名前も見る)
  const NORMAL_NO_CLASSES = ["レンジャー", "クレリック", "ワルキューレ"];
  // v1.9.0:ふつうのアーケードの上級職の敵にワルキューレを出す(クレリックからクラスチェンジ。武器はソニックソードだけ)
  const VALKYRIE = { from: "クレリック", to: "ワルキューレ", weapon: "sword:ソニックソード" };
  // v1.6.3:アシュナード戦の前に選べる3つ目のスキル(ガトー指定)
  // v1.6.4(ガトー指定):大盾・疾風の刃・咆哮・勇将・キャンセル・大器晩成・流星
  // v1.6.5(ガトー指定):流星 → 空の祝福
  const THIRD_SKILLS = ["大盾", "疾風の刃", "咆哮", "勇将", "キャンセル", "大器晩成", "空の祝福", "怒り"]; // v2.1.2:怒りを追加(ガトー指示)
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
  // v2.1.1:アイクモードでは、11体目(漆黒の騎士)を倒すまで天空はスキルの候補に出ない(ガトー指示)。stage = 倒した敵(始めは0)
  const IKE_SKY_FROM = 11;
  const ikeSkyPool = (state, pool, stage) => (isIke(state) && stage < IKE_SKY_FROM ? pool.filter((s) => s.name !== "天空") : pool);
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
  const INA_STATS = { hp: 52, str: 25, mag: 9, skl: 20, spd: 18, lck: 14, def: 25, res: 25 }; // v2.0.9:守備・魔防 23 → 25 に戻す(ガトー指示)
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
      noInstantKill: true, // v2.1.8:瞬殺が効かない(ガトー指示。説明には書かない)
      roundLimit: stage === IKE.BOSS ? IKE.BOSS_ROUNDS : null, // v1.6.2:20体目は10ラウンドまで
      holdBack: stage === IKE.KNIGHT1 && KNIGHT1_HOLD_BACK,
      name: "漆黒の騎士", gender: "男", race: "ベオク", level: MAX_LV, arcadeLv: MAX_LV, colorHex: "#3b3b4a",
      className: "ジェネラル", baseClass: "ジェネラル", moveType: "重装", element: "闇", kanjiType: "",
      growth: null, weapons: [ALONDITE], marks: {}, stats: { ...KNIGHT_STATS, con: KNIGHT_CON }, maxStats: max,
      weapon: ALONDITE, skill: "回復", extraSkills: ["月光", "女神の加護"], // v1.9.3:エンブラの加護 → 女神の加護(ガトー指示) v2.0.9:20体目は『慧眼』も → v2.1.1:慧眼は外し、女神の加護が見切りの影響を受けない(ガトー指示)
    };
  }
  // v1.6.1:なりそこないの赤竜(19体目。v1.6.2 で名前を「なりそこない」に)。化身ゲージは20のまま(ずっと化身後)。スキルなし
  function bryce(stage) {
    const cm = DB.classMaxOf ? DB.classMaxOf(BRYCE.CLASS) : null;
    const maxStats = Object.fromEntries(DB.STAT_KEYS.map((k) => [k, Math.max(BRYCE.STATS[k], (cm && cm[k]) || 0)]));
    return {
      id: `arcade-enemy-${stage}`, enemy: true, boss: true, bryce: true, ikeBonus: true, name: BRYCE.NAME, gender: "男", race: "ベオク",
      level: MAX_LV, arcadeLv: MAX_LV, colorHex: BRYCE.COLOR, className: BRYCE.CLASS, baseClass: "重歩兵", moveType: "重装",
      element: BRYCE.ELEMENT, kanjiType: "", growth: null, weapons: [BRYCE.WEAPON], marks: {}, stats: { ...BRYCE.STATS, con: BRYCE.CON }, maxStats,
      weapon: BRYCE.WEAPON, skill: BRYCE.SKILLS[0], extraSkills: BRYCE.SKILLS.slice(1), skin: BRYCE.SKIN, noElite: true,
    };
  }
  function feral(stage) {
    const className = "赤竜(男)";
    const cls = DB.classByName[className];
    const stats = { ...FERAL_STATS, con: FERAL_CON };
    return {
      id: `arcade-enemy-${stage}`, enemy: true, boss: true, feral: true, name: "なりそこない", gender: "男", race: "ラグズ",
      level: MAX_LV, arcadeLv: MAX_LV, colorHex: "#8a2a22", className, moveType: cls ? cls.moveType : "歩行", element: "炎", kanjiType: "",
      growth: null, weapons: [cls ? cls.fixedWeapon : "laguz:ブレス(赤竜)"], marks: {}, stats, statsHuman: { ...stats },
      gaugeStart: 20, alwaysTransformed: true, weapon: cls ? cls.fixedWeapon : "laguz:ブレス(赤竜)", skill: FERAL_SKILLS[0], extraSkills: FERAL_SKILLS.slice(1),
      ikeBonus: stage >= IKE.BONUS_FROM && stage < IKE.ASHNARD,
    };
  }
  // v1.6.2:アシュナード。form 1 = 変身前(倒すと phase2 の変身後になる)、form 2 = 変身後
  function ashnard(stage, form = 1) {
    const stats = form === 2 ? ASHNARD2_STATS : ASHNARD_STATS;
    const maxStats = Object.fromEntries(DB.STAT_KEYS.map((k) => [k, Math.max(ASHNARD_STATS[k], ASHNARD2_STATS[k], 40)]));
    const e = {
      id: `arcade-enemy-${stage}`, enemy: true, boss: true, ashnard: form, name: "アシュナード", gender: "男", race: "ベオク",
      noInstantKill: true, // v2.1.8:瞬殺が効かない(変身前・変身後とも。ガトー指示。説明には書かない)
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
      if (stage === IKE.BRYCE) return bryce(stage);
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
    const want = ike ? BONUS_ENEMIES[stage] : null; // v2.1.0:21・23体目は職業を指定
    const ikeOk = (c) => {
      const to = promoted && DB.promotionOf(c.className) ? DB.promotionOf(c.className).name : c.className;
      if (want) return want.base.includes(c.className) && !!DB.promotionOf(c.className);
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
    for (let i = 0; i < (want ? 3000 : 200) && !g; i++) {
      // 5体目まで・8体目からはベオクだけ(ラグズは Lv1 でもベオクの Lv10 くらいの強さがあるため)
      // v1.6.2:アイクモードの12体目からはラグズも出る
      const beorcOnly = (promoted && !strong && !part2) || stage < LAGUZ_FROM;
      const n = global.Generator.normalizeInputs(global.RandomChar.randomInputs(rand, beorcOnly || want ? { race: "ベオク" } : {}));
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
    const ws = want ? [want.weapon] : e.valkyrie ? e.weapons.slice() : usableWeapons(e);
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
    if (((ike && (stage === IKE.INA || stage === IKE.TWO_SKILLS19)) || part2) && e.skill) { // v2.0.4:21戦版の第2部もスキル2つ v2.1.1:アイクモードの19体目も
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
    // v2.1.0:21・23体目は武器・スキルを指定(Lv20。背景は城の中庭に固定)
    if (want) {
      e.weapons = [want.weapon]; e.marks = want.marks ? JSON.parse(JSON.stringify(want.marks)) : {}; e.weapon = want.weapon;
      e.skill = want.skills[0]; e.extraSkills = want.skills.slice(1);
      e.boss = true; e.ikeBonus = stage >= IKE.BONUS_FROM; e.noElite = true; // v2.1.4:16体目のグローメルは中庭にしない(山。bossScene)
      if (want.level) { e.level = e.arcadeLv = want.level; }
      if (want.glomel) e.glomel = true;
      // v2.1.2:名前・性別・能力値の固定
      if (want.name) e.name = want.name;
      if (want.gender) e.gender = want.gender;
      if (want.element) { e.element = want.element; delete e.element2; }
      if (want.stats) {
        e.stats = { ...want.stats };
        e.maxStats = Object.fromEntries(DB.STAT_KEYS.map((k) => [k, Math.max(want.stats[k], ((DB.classMaxOf && DB.classMaxOf(e.className)) || {})[k] || 0)]));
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
      playMs: mode === "ike" ? 0 : undefined, // v2.1.3:アイクモードの遊んだ時間(ミリ秒。画面を開いているあいだだけ数える。main.js ikeClock)
      stars: 0,
      done: false,
      result: null,         // "clear"(イナを倒した)/"over"(イナに3回負けた)/"giveup"
      pending: [],          // これから見せるレベルアップ・スキルの選択
    };
    if (mode === "normal" && opts.long && !opts.team) state.long = true; // v2.0.4:1対1の21戦版
    // v1.9.3:ラグズ(ふつうのアーケード1対1)は、開幕にアイテムを1つ選ぶ(前は3体目を倒したとき)
    if (mode === "normal" && isLaguz(char) && !opts.team) state.pending.push({ type: "itempick", options: START_ITEMS.slice() }); // v2.0.8:化身の石か女神の像
    if (state.skillMode === "carry") {
      state.pending.push({ type: "skill", mode: "start", options: drawSkills(ikeSkyPool(state, skillPoolFor(char), 0), 2, [], rng).map((name) => ({ name, from: "random" })) });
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
    if (state.equip && (state.gear || []).includes(state.equip) && gearFits(state.equip, gearWho(state, saved))) applyGear(c, state.equip);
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
  const eliteLocked = (root) => !!root && !isIke(root) && typeof root.stage === "number" && root.stage < EXTRA;
  const hasElite = (st) => !!(st && st.skills && st.skills.includes("エリート"));
  const LATE_BLOOMER = { growth: 10 }; // v2.0.3
  const hasLateBloomer = (st) => !!(st && st.skills && st.skills.includes("大器晩成"));
  const growthOf = (state, saved) => {
    let g = saved.growth;
    // v2.1.5:アイクモードでも『エリート』『大器晩成』で成長率がすべて+10%(重なる。ガトー指示。前はアイクモードは対象外)
    if (hasElite(state) && g) g = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v + ELITE.growth]));
    // v2.0.3:『大器晩成』もアーケードでは成長率がすべて+10%(エリートと重なる。ガトー指示)
    if (hasLateBloomer(state) && g) g = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v + LATE_BLOOMER.growth]));
    // v2.0.1:マイスキル「アーケードでレベルが上がるとき、〇〇の成長率+10%」
    const y = global.YourSkill && g ? global.YourSkill.ofChar(saved) : null;
    if (y && y.eff === "grow" && y.param && g[y.param] != null) g = { ...g, [y.param]: g[y.param] + y.val };
    // v2.0.7:装備品の成長率(騎士の護り:速さ+30%)
    const eg = state.equip && GEAR[state.equip] && GEAR[state.equip].growth;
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
      // v2.1.6:アイクモードのレベルアップも、1回につき最低2つ能力値が上がる(ガトー指示。アーケードと同じ ensureMinGains)
      else levelUps(state, saved, Math.max(0, Math.min(stage < IKE.KNIGHT1 ? 2 : IKE.LV_STEP, MAX_LV - state.level)), rng, true);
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
      if (stage === IKE.RAGNELL_STAGE) got(RAGNELL, "ragnell", { select: true }); // v2.1.4:18体目 → 19体目(ガトー指示)
      // v2.1.0:ブライスを倒すと、はやての羽(速さ+2)
      if (stage === IKE.BRYCE) {
        const it = BRYCE.DROP, before = state.stats[it.stat];
        state.stats[it.stat] = Math.min(before + it.n, (capOf(state) || {})[it.stat] || 99);
        state.pending.push({ type: "boost", item: it.item, stat: it.stat, from: before, to: state.stats[it.stat] });
      }
      // v1.6.4:19体目のあと、ドーピングアイテム3つから1つを選ぶ(ランダムの3つ)
      if (stage === IKE.DOPE_STAGE) {
        const pool = DOPE_ITEMS.slice(), options = [];
        while (options.length < 3 && pool.length) options.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
        state.pending.push({ type: "dope", options });
      }
      // v2.1.1:アイクモードでも、敵の持ち物(ドロップ)は倒すと必ず手に入る(ガトー指示)
      if (enemy && !Array.isArray(enemy) && enemy.drop && GEAR[enemy.drop]) { const g = giveGear(state, enemy.drop, { drop: enemy.name }); if (g) state.pending.push(g); }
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
      const rnd = drawSkills(ikeSkyPool(state, skillPoolFor(saved, state.className), stage), 2, have.concat(opts.map((o) => o.name)), rng);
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
      // v2.1.0:アシュナードの前に4戦増えたので、23体目を倒したとき(ブライス戦の前)に
      if (isIke(state) && stage === IKE.THIRD_STAGE && state.bonus && state.skills.length < 3) {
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

  // v1.6.1:ラグネル以外の持ち物の剣 → v2.0.9:ラグネルも数に入れる(ラグネルを手に入れるときも、ほかの剣と同じように1つ手放す。ガトー指示)
  const heldSwords = (state) => (state.weapons || []).slice();
  // 次に受け取る武器で、1つ手放す必要があるか
  function needsDiscard(state) {
    const p = state.pending[0];
    return !!p && p.type === "item" && !!p.add && heldSwords(state).length >= WEAPON_LIMIT;
  }
  // v1.6.1:手に入れたものを見た(受け取る)。手放す剣が必要なときは discard に持ち物の剣か、新しい剣(受け取らない)を渡す
  function takeItem(state, discard) {
    const p = state.pending[0];
    if (!p || (p.type !== "item" && p.type !== "boost")) return false;
    if (p.type === "item" && p.add) {
      if (needsDiscard(state)) {
        if (!discard || (discard !== p.weapon && !heldSwords(state).includes(discard))) return false;
        if (discard === p.weapon && p.weapon === RAGNELL) return false; // v2.0.9:ラグネルは受け取らないことはできない(漆黒の騎士に必要)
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
    // v2.0.9:クラスチェンジしたあとに使える武器種(ワルキューレは剣も)
    const extra = (state.promoted && (global.Config.promotedWeaponCategories || {})[state.className]) || [];
    if (!cls || !(cls.weaponCategories.includes(w.category) || extra.includes(w.category))) return false;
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
  // v2.1.1:アイクモードも、1〜10体目で1度、11体目(漆黒の騎士)のあとの12〜19体目でもう1度だけ変えられる。20体目からは変えられない(ガトー指示)
  const canRerollIke = (state) => (state.stage < IKE.KNIGHT1 && !state.rerolled) || (state.stage > IKE.KNIGHT1 && state.stage < IKE.BOSS && !state.rerolled2 && !BONUS_ENEMIES[state.stage]); // v2.1.4:16体目(グローメル)は変えられない
  const canReroll = (state) => !!state && !state.done && !isTeam(state) && (isIke(state) ? canRerollIke(state) : ((state.stage < EXTRA && !state.rerolled) || canReroll2(state)));
  function rerollEnemy(state) {
    if (!canReroll(state)) return false;
    const two = state.stage > EXTRA;
    state.enemies[state.stage] = makeEnemy(state.stage, `${state.seed}|re${state.stage}`, enemyMode(state));
    if (two) state.rerolled2 = state.stage; else state.rerolled = state.stage;
    return true;
  }

  // 保存された状態が使えるか(キャラが削除されていないか)
  function valid(state, exists) {
    if (isTeam(state)) {
      return !!(state.v === 1 && Array.isArray(state.members) && state.members.length === TEAM_SIZE
        && state.members.every((m) => m && exists(m.charId) && m.stats) && state.enemies);
    }
    return !!(state && state.v === 1 && state.charId && (isIke(state) || exists(state.charId)) && state.stats && state.enemies);
  }

  // v2.1.3:アイクモードのクリア評価(ガトー指示「クリア時に評価するシステム」)。100点満点 → S〜D と称号
  //   コンティニュー(30)・速さ=勝った戦いの平均ラウンド(25)・余裕=勝ったときの平均残りHP(25)・能力値=アイクの最後の能力値の合計(魔力を除く7つ)(20)
  //   (はじめは「到達」30点だったが、ガトー指示で削除し能力値に)
  //   state.ikeLog = [{ stage, rounds, hp(0〜1) }](勝った戦いだけ。11体目の漆黒の騎士=ラウンド1だけ は入れない)
  const IKE_RATING = {
    STAT_KEYS: ["hp", "str", "skl", "spd", "lck", "def", "res"],               // 魔力はアイクに関係ないので数えない
    STATS: [[200, 20], [195, 16], [190, 12], [184, 8], [174, 4]],              // [合計がこれ以上, 点](v2.1.7:ガトー指示「200以上でS」。前は 196/191/186/180/170)
    CONTINUES: [[0, 30], [1, 26], [2, 23], [3, 20], [5, 15], [9, 10], [19, 5]], // [この回数以下, 点](ガトー指示で30点に)
    ROUNDS: [[3.0, 25], [3.5, 20], [4.0, 15], [4.5, 10], [5.0, 5]],            // [平均ラウンドがこれ以下, 点](v2.1.7:ガトー指示「平均3.0以下でS」。前は 4.0/4.5/5.0/5.5/6.0)
    HP: [[61, 25], [51, 20], [41, 15], [31, 10], [21, 5]],                    // [平均残りHP%がこれ以上, 点](ガトー指示で25点に。v2.1.6:ガトー指示「平均HP61%以上でS」。前は 85/75/65/55/45)
    RANKS: [[85, "S", "伝説の英雄"], [75, "A", "歴戦の勇者"], [60, "B", "一流の傭兵"], [40, "C", "傭兵団の団長"], [0, "D", "見習い傭兵"]],
  };
  const gradeOf = (pts, max) => (pts >= max ? "S" : pts >= max * 0.75 ? "A" : pts >= max * 0.5 ? "B" : pts > 0 ? "C" : "D");
  // クリア(20体目の漆黒の騎士を倒した)していなければ null。21体目からであきらめたときも評価する
  function ikeRating(state) {
    if (!state || !isIke(state) || !state.done) return null;
    const bonusGiveup = state.result === "giveup" && state.bonus;
    if (!(state.result === "clear" || state.result === "over" || bonusGiveup)) return null;
    const R = IKE_RATING;
    const log = (state.ikeLog || []).filter((x) => x && x.stage !== IKE.KNIGHT1);
    const st = state.stats || {};
    const statSum = R.STAT_KEYS.reduce((a, k) => a + (st[k] || 0), 0);
    const statPts = (R.STATS.find(([n]) => statSum >= n) || [0, 0])[1];
    const cap = capOf(state) || {};
    const capSum = R.STAT_KEYS.reduce((a, k) => a + (cap[k] || 0), 0);
    const cont = state.continues || 0;
    const contPts = (R.CONTINUES.find(([n]) => cont <= n) || [0, 0])[1];
    const avg = (k) => (log.length ? log.reduce((a, x) => a + (x[k] || 0), 0) / log.length : null);
    const rounds = avg("rounds"), hp = avg("hp") == null ? null : Math.round(avg("hp") * 100);
    const rPts = rounds == null ? 0 : (R.ROUNDS.find(([n]) => rounds <= n + 1e-9) || [0, 0])[1];
    const hPts = hp == null ? 0 : (R.HP.find(([n]) => hp >= n) || [0, 0])[1];
    const parts = [
      { key: "continues", name: "コンティニュー", value: `${cont}回`, pts: contPts, max: R.CONTINUES[0][1] },
      { key: "rounds", name: "速さ", value: rounds == null ? "記録なし" : `平均${rounds.toFixed(1)}ラウンド`, pts: rPts, max: R.ROUNDS[0][1] },
      { key: "hp", name: "余裕", value: hp == null ? "記録なし" : `平均残りHP ${hp}%`, pts: hPts, max: R.HP[0][1] },
      { key: "stats", name: "能力値", value: `合計 ${statSum}${capSum ? ` / 上限 ${capSum}` : ""}`, pts: statPts, max: R.STATS[0][1] },
    ].map((x) => ({ ...x, grade: gradeOf(x.pts, x.max) }));
    const score = parts.reduce((a, x) => a + x.pts, 0);
    const [, rank, title] = R.RANKS.find(([n]) => score >= n);
    const perfect = log.filter((x) => x.hp >= 1).length;
    return { score, rank, title, parts, wins: log.length, perfect, statSum, playMs: typeof state.playMs === "number" ? state.playMs : null };
  }

  const stageName = (stage, state) => (!isIke(state) && stage === EXTRA ? "EXTRA"
    : isLong(state) ? (stage === LONG.BOSS ? "FINAL" : `${stage}体目`) // v2.0.4:21戦版
    : !isIke(state) && stage === PLUS.STAGE ? "EXTRA PLUS" : `${stage}体目`);

  global.Arcade = {
    STAGES, EXTRA, STAR_STAGE, PROMOTED_FROM, PROMO_BASE, SKILL_FROM, INA_TRIES, CLASS_CHANGE_LV, INA_STATS,
    ELITE, hasElite, LATE_BLOOMER, hasLateBloomer, eliteLocked, LAGUZ_FROM, LAGUZ_LV_GAP, LAGUZ_LV_CAP, LAGUZ_INA_LV, LAGUZ_GIFT_STAGE, enemyLevel, playerLevelAfter, rollLevel, promoteStats, transformed, lv1Stats, skillPoolFor, drawSkills,
    ADD_SKILL_STAGE, MAX_LV, IKE, IKE_LV1, IKE_CON, IKE_GROWTH, KNIGHT_STATS, FERAL_STATS, RAGNELL, REGAL, REGAL_STAGE, LAGUZ_SWORD, LAGUZ_SWORD_STAGE, BANDIT_STAGES, BANDIT_WEAPONS, ROBE_HP, FORGE_STAGE, FORGED_GIFTS, STAT_ITEM_STAGE, STAT_ITEMS, PRAYER_STAGE, PRAYER_SWORD, WEAPON_LIMIT, IKE_DEF_CAP, IKE_INA_DELTA, heldSwords, needsDiscard, ikeIna, bandit, ikeCanUse, isIke, stagesOf, isFinal,
    blackKnight, feral, ikeChar, savedChar, takeItem, THIRD_SKILLS, IKE_NO_ENEMY_SKILLS, NO_ENEMY_SKILLS, IKE_DEF_CAP_EARLY, ashLeft, DOPE_ITEMS, chooseDope, capOf,
    ashnard, bryce, BRYCE, ASH_ALLIES, ASH_ALLY_KEYS, ashAlly, // v2.1.7
    BONUS_ENEMIES, FERAL_SKILLS, ASHNARD_STATS, ASHNARD2_STATS, GURGURANT, IKE_NO_CLASSES, NORMAL_NO_CLASSES, isTraining,
    TEAM_SIZE, isTeam, createTeam, makeTeamEnemies, winTeam, teamSkillMode, teamCanTake, chooseTeamSkill, usable,
    ADD_SKILL_STAGE_NORMAL, addSkillStage, NO_FORGE_UNTIL, STRONG_WEAPON_FROM, EARLY_NO_CLASSES, MIN_LEVEL_GAINS, ensureMinGains,
    GEAR, MAGE_SHOP, MAGE_CLASSES, DROP, PRE_INA, USE_LAGUZ_ONLY, gearFits, gearWho, giveGear, equipGear, applyGear, rollDrop, buyGear, // v2.0.7
    SHOP, SHOP_ITEMS, LAGUZ_SHOP, START_ITEMS, laguzShopOptions, USE_ITEMS, consumeUseItems, toggleUseItem, canForgeLaguz, consumeHoly, shopOptions, canForge, buyWeapon, forgeWeapon, buyShopItem, leaveShop, // v2.0.0
    ikeSkyPool, IKE_SKY_FROM, // v2.1.1
    PLUS, isPlusMode, plusIke, plusLeft, star5Options, chooseStar5, ITEM_STAGE, ITEMS, ITEM_IDS, chooseItem, consumeStone, VALKYRIE, heldWeapons, canWield, tradeWeaponOf, chooseTrade, canReroll, rerollEnemy,
    LONG, isLong, isPlusIke, part2Continues, bossLeft, VOLGRAN, volgran, enemyMode, // v2.0.4:21戦版
    IKE_RATING, ikeRating, // v2.1.3
    makeEnemy, ina, create, ensureEnemy, playerChar, win, lose, giveUp, chooseSkill, valid, inaLeft, stageName, growthOf,
  };
})(window);
