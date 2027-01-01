// 自動生成ファイル(tools/build_data.py)。直接編集せず、data/*.json を編集して再生成すること。
window.GAME_DATA = {
 "classesBase": {
  "comment": "classes_raw.json のうち、クラスチェンジ対応表(silver-intention.com、ガトー確認済み)+ ガトーの個別判断で下級職プールとして確定したもの。レンジャー(実質アイク専用)・バンデット(敵専用斧職)は含める方針。クレリック・神官は杖専用だがハウスルールで光魔法攻撃を可能とする。バーサーカー・勇者は下級/上級不明のため除外。 moveType(歩行/騎馬/飛行/重装)はガトー提供データに含まれていなかったため、クラス名からAIが判定・付与(2026-11-01)。表示用マーク分類のみで、移動・地形処理には使用しない。 effectivenessTags: このクラスが対象になる武器特効カテゴリ(飛行系=弓・風・魔力依存武器の飛行特効/重装系=スティレットの対アーマー特効)。猫系・竜系(獣牙族・竜鱗族)はラグズ専用特効のため、下級職プールに該当クラスがなく常に空(2026-11-01付与)。 騎馬系: ナイトキラー・長柄刀・ポールアクスの「アクスナイト・ソードナイト・パラディン・ボウナイト・ランスナイトに特効」対象(2026-11-01追加。実際の特効判定は武器effectの対象名とクラス名の照合で行う)。 gender: 男/女/共用(キャラの性別で選べる職業を絞る。名前に(男)(女)がない職業は蒼炎の登場ユニットから判断:アーチャー・シーフ・戦士・重歩兵・神官・バンデットは男のみ、クレリック・ペガサスナイトは女のみ、レンジャーは男女共用。2026-11-01追加、ガトー確認待ち)。 v1.3.0:レンジャーを騎馬→歩行に変更(ガトー指示)。 v1.9.8:アーチャーを男のみ→共用に(女アーチャーが出ない不具合、ガトー報告)。シーフも共用に(ガトー指示)。",
  "classes": [
   {
    "name": "アクスナイト(女)",
    "hp": 18,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 6,
    "lck": 0,
    "def": 5,
    "res": 1,
    "capacity": 15,
    "excludeFromPool": false,
    "moveType": "騎馬",
    "effectivenessTags": [
     "騎馬系"
    ],
    "gender": "女",
    "race": "ベオク"
   },
   {
    "name": "アクスナイト(男)",
    "hp": 20,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 5,
    "lck": 0,
    "def": 6,
    "res": 0,
    "capacity": 15,
    "excludeFromPool": false,
    "moveType": "騎馬",
    "effectivenessTags": [
     "騎馬系"
    ],
    "gender": "男",
    "race": "ベオク"
   },
   {
    "name": "アーチャー",
    "hp": 18,
    "str": 3,
    "mag": 0,
    "skl": 6,
    "spd": 3,
    "lck": 0,
    "def": 4,
    "res": 0,
    "capacity": 20,
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "共用",
    "race": "ベオク"
   },
   {
    "name": "クレリック",
    "hp": 16,
    "str": 2,
    "mag": 3,
    "skl": 2,
    "spd": 2,
    "lck": 0,
    "def": 0,
    "res": 6,
    "capacity": 20,
    "note": "本来は杖専用だが、本ゲームではハウスルールとして光魔法での攻撃を可能とする(ガトー確認済み)",
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "女",
    "race": "ベオク",
    "note207": "v2.0.7:魔力の初期値+2(ガトー指示)"
   },
   {
    "name": "シーフ",
    "hp": 16,
    "str": 3,
    "mag": 0,
    "skl": 2,
    "spd": 9,
    "lck": 0,
    "def": 2,
    "res": 0,
    "capacity": 20,
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "共用",
    "race": "ベオク"
   },
   {
    "name": "ソルジャー(女)",
    "hp": 18,
    "str": 4,
    "mag": 0,
    "skl": 5,
    "spd": 5,
    "lck": 0,
    "def": 3,
    "res": 1,
    "capacity": 20,
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "女",
    "race": "ベオク",
    "note96": "v1.9.6:基本値 魔防3→1・技4→5(ガトー指示)"
   },
   {
    "name": "ソルジャー(男)",
    "hp": 20,
    "str": 4,
    "mag": 0,
    "skl": 4,
    "spd": 4,
    "lck": 0,
    "def": 4,
    "res": 0,
    "capacity": 20,
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "男",
    "race": "ベオク"
   },
   {
    "name": "ソードナイト(女)",
    "hp": 18,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 6,
    "lck": 0,
    "def": 5,
    "res": 1,
    "capacity": 15,
    "excludeFromPool": false,
    "moveType": "騎馬",
    "effectivenessTags": [
     "騎馬系"
    ],
    "gender": "女",
    "race": "ベオク"
   },
   {
    "name": "ソードナイト(男)",
    "hp": 20,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 5,
    "lck": 0,
    "def": 6,
    "res": 0,
    "capacity": 15,
    "excludeFromPool": false,
    "moveType": "騎馬",
    "effectivenessTags": [
     "騎馬系"
    ],
    "gender": "男",
    "race": "ベオク"
   },
   {
    "name": "ドラゴンナイト(女)",
    "hp": 19,
    "str": 6,
    "mag": 0,
    "skl": 4,
    "spd": 3,
    "lck": 0,
    "def": 7,
    "res": 1,
    "capacity": 15,
    "excludeFromPool": false,
    "moveType": "飛行",
    "effectivenessTags": [
     "飛行系"
    ],
    "gender": "女",
    "race": "ベオク"
   },
   {
    "name": "ドラゴンナイト(男)",
    "hp": 20,
    "str": 6,
    "mag": 0,
    "skl": 4,
    "spd": 3,
    "lck": 0,
    "def": 8,
    "res": 0,
    "capacity": 15,
    "excludeFromPool": false,
    "moveType": "飛行",
    "effectivenessTags": [
     "飛行系"
    ],
    "gender": "男",
    "race": "ベオク"
   },
   {
    "name": "ペガサスナイト",
    "hp": 14,
    "str": 4,
    "mag": 0,
    "skl": 4,
    "spd": 8,
    "lck": 0,
    "def": 3,
    "res": 2,
    "capacity": 15,
    "excludeFromPool": false,
    "moveType": "飛行",
    "effectivenessTags": [
     "飛行系"
    ],
    "gender": "女",
    "race": "ベオク"
   },
   {
    "name": "ボウナイト(女)",
    "hp": 18,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 6,
    "lck": 0,
    "def": 5,
    "res": 1,
    "capacity": 15,
    "excludeFromPool": false,
    "moveType": "騎馬",
    "effectivenessTags": [
     "騎馬系"
    ],
    "gender": "女",
    "race": "ベオク"
   },
   {
    "name": "ボウナイト(男)",
    "hp": 20,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 5,
    "lck": 0,
    "def": 6,
    "res": 0,
    "capacity": 15,
    "excludeFromPool": false,
    "moveType": "騎馬",
    "effectivenessTags": [
     "騎馬系"
    ],
    "gender": "男",
    "race": "ベオク"
   },
   {
    "name": "ランスナイト(女)",
    "hp": 18,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 6,
    "lck": 0,
    "def": 5,
    "res": 1,
    "capacity": 15,
    "excludeFromPool": false,
    "moveType": "騎馬",
    "effectivenessTags": [
     "騎馬系"
    ],
    "gender": "女",
    "race": "ベオク"
   },
   {
    "name": "ランスナイト(男)",
    "hp": 20,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 5,
    "lck": 0,
    "def": 6,
    "res": 0,
    "capacity": 15,
    "excludeFromPool": false,
    "moveType": "騎馬",
    "effectivenessTags": [
     "騎馬系"
    ],
    "gender": "男",
    "race": "ベオク"
   },
   {
    "name": "レンジャー",
    "hp": 18,
    "str": 3,
    "mag": 1,
    "skl": 3,
    "spd": 4,
    "lck": 0,
    "def": 5,
    "res": 0,
    "capacity": 20,
    "note": "シーフの上級職と思われる(アサシンと分岐)",
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "共用",
    "race": "ベオク"
   },
   {
    "name": "剣士(女)",
    "hp": 15,
    "str": 3,
    "mag": 0,
    "skl": 5,
    "spd": 6,
    "lck": 0,
    "def": 3,
    "res": 1,
    "capacity": 20,
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "女",
    "race": "ベオク"
   },
   {
    "name": "剣士(男)",
    "hp": 17,
    "str": 4,
    "mag": 0,
    "skl": 5,
    "spd": 5,
    "lck": 0,
    "def": 3,
    "res": 0,
    "capacity": 20,
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "男",
    "race": "ベオク"
   },
   {
    "name": "戦士",
    "hp": 24,
    "str": 5,
    "mag": 0,
    "skl": 3,
    "spd": 3,
    "lck": 0,
    "def": 3,
    "res": 0,
    "capacity": 20,
    "note": "ウォーリア/バーサーカーの下級職と思われる",
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "男",
    "race": "ベオク"
   },
   {
    "name": "神官",
    "hp": 18,
    "str": 0,
    "mag": 5,
    "skl": 3,
    "spd": 3,
    "lck": 0,
    "def": 1,
    "res": 8,
    "capacity": 20,
    "note": "光魔法で攻撃可能(クレリックと同じハウスルールを仮適用。要最終確認)",
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "男",
    "race": "ベオク",
    "note207": "v2.0.7:魔力の初期値+2(ガトー指示)"
   },
   {
    "name": "重歩兵",
    "hp": 20,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 0,
    "lck": 0,
    "def": 9,
    "res": 0,
    "capacity": 20,
    "note": "ジェネラルの下級職と思われる",
    "excludeFromPool": false,
    "moveType": "重装",
    "effectivenessTags": [
     "重装系"
    ],
    "gender": "男",
    "race": "ベオク"
   },
   {
    "name": "魔道士(炎特化・男)",
    "hp": 16,
    "str": 0,
    "mag": 3,
    "skl": 2,
    "spd": 3,
    "lck": 0,
    "def": 3,
    "res": 3,
    "capacity": 20,
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "男",
    "race": "ベオク",
    "note207": "v2.0.7:魔力の初期値+2(ガトー指示)"
   },
   {
    "name": "魔道士(通常・女)",
    "hp": 16,
    "str": 0,
    "mag": 3,
    "skl": 1,
    "spd": 5,
    "lck": 0,
    "def": 1,
    "res": 5,
    "capacity": 20,
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "女",
    "race": "ベオク"
   },
   {
    "name": "魔道士(通常・男)",
    "hp": 16,
    "str": 0,
    "mag": 3,
    "skl": 2,
    "spd": 4,
    "lck": 0,
    "def": 2,
    "res": 4,
    "capacity": 20,
    "excludeFromPool": false,
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "男",
    "race": "ベオク"
   },
   {
    "name": "バンデット",
    "hp": 25,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 4,
    "lck": 0,
    "def": 2,
    "res": 0,
    "capacity": 20,
    "confirmedTier": null,
    "excludeFromPool": false,
    "note": "敵専用の斧下級職として採用(ガトー確認済み)。プレイヤーキャラのランダム抽選にも使用する",
    "moveType": "歩行",
    "effectivenessTags": [],
    "gender": "男",
    "race": "ベオク"
   }
  ]
 },
 "classesRaw": {
  "comment": "出典: pegasusknight.com『クラス/基本パラメータ』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。五十音順の表の途中(アクスナイト〜パラディン槍・女 まで)。続きのスクショ待ち。tierフラグは暫定の見た目判断で未確定、ガトーの確認が必要。",
  "status": "partial - 続きのページを収集中",
  "tierLegend": {
   "lagz": "ラグズ(獣牙族・鳥翼族・竜鱗族)のため仕様上使用しない",
   "exclusive": "特定キャラクター専用クラスの可能性が高い(通常の職業生成には使わない想定)",
   "promoted_suspected": "上級職(クラスチェンジ後)と思われる。仕様は下級職のみ使用なので要確認",
   "base_suspected": "下級職(未クラスチェンジ)と思われる"
  },
  "classes": [
   {
    "name": "アクスナイト(女)",
    "hp": 18,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 6,
    "lck": 0,
    "def": 5,
    "res": 1,
    "capacity": 15,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "アクスナイト(男)",
    "hp": 20,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 5,
    "lck": 0,
    "def": 6,
    "res": 0,
    "capacity": 15,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "アサシン",
    "hp": 18,
    "str": 5,
    "mag": 1,
    "skl": 5,
    "spd": 11,
    "lck": 0,
    "def": 4,
    "res": 2,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "アーチャー",
    "hp": 18,
    "str": 3,
    "mag": 0,
    "skl": 6,
    "spd": 3,
    "lck": 0,
    "def": 4,
    "res": 0,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "ウォーリア",
    "hp": 30,
    "str": 7,
    "mag": 1,
    "skl": 5,
    "spd": 4,
    "lck": 0,
    "def": 5,
    "res": 2,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "カラス",
    "hp": 24,
    "str": 9,
    "mag": 4,
    "skl": 10,
    "spd": 12,
    "lck": 0,
    "def": 8,
    "res": 7,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "カラス(ネサラ)",
    "hp": 26,
    "str": 11,
    "mag": 5,
    "skl": 11,
    "spd": 13,
    "lck": 0,
    "def": 10,
    "res": 7,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "クリミア王女",
    "hp": 20,
    "str": 6,
    "mag": 1,
    "skl": 7,
    "spd": 7,
    "lck": 0,
    "def": 5,
    "res": 5,
    "capacity": 20,
    "tierGuess": "exclusive",
    "confirmedTier": null
   },
   {
    "name": "クレリック",
    "hp": 16,
    "str": 2,
    "mag": 1,
    "skl": 2,
    "spd": 2,
    "lck": 0,
    "def": 0,
    "res": 6,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "note": "杖専用職の可能性(仕様上使用しない想定)",
    "confirmedTier": "base"
   },
   {
    "name": "サギ(女)",
    "hp": 18,
    "str": 0,
    "mag": 10,
    "skl": 6,
    "spd": 12,
    "lck": 0,
    "def": 2,
    "res": 25,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "サギ(男)",
    "hp": 18,
    "str": 0,
    "mag": 10,
    "skl": 6,
    "spd": 11,
    "lck": 0,
    "def": 3,
    "res": 25,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "シーフ",
    "hp": 16,
    "str": 3,
    "mag": 0,
    "skl": 2,
    "spd": 9,
    "lck": 0,
    "def": 2,
    "res": 0,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "ジェネラル",
    "hp": 23,
    "str": 8,
    "mag": 2,
    "skl": 4,
    "spd": 2,
    "lck": 0,
    "def": 10,
    "res": 3,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "ジェネラル(漆黒の騎士)",
    "hp": 24,
    "str": 7,
    "mag": 1,
    "skl": 4,
    "spd": 1,
    "lck": 0,
    "def": 11,
    "res": 2,
    "capacity": 40,
    "tierGuess": "exclusive",
    "confirmedTier": null
   },
   {
    "name": "スナイパー",
    "hp": 21,
    "str": 6,
    "mag": 2,
    "skl": 8,
    "spd": 5,
    "lck": 0,
    "def": 6,
    "res": 2,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "ソルジャー(女)",
    "hp": 18,
    "str": 4,
    "mag": 0,
    "skl": 5,
    "spd": 5,
    "lck": 0,
    "def": 3,
    "res": 1,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "confirmedTier": "base",
    "note96": "v1.9.6:基本値 魔防3→1・技4→5(ガトー指示)"
   },
   {
    "name": "ソルジャー(男)",
    "hp": 20,
    "str": 4,
    "mag": 0,
    "skl": 4,
    "spd": 4,
    "lck": 0,
    "def": 4,
    "res": 0,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "ソードナイト(女)",
    "hp": 18,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 6,
    "lck": 0,
    "def": 5,
    "res": 1,
    "capacity": 15,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "ソードナイト(男)",
    "hp": 20,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 5,
    "lck": 0,
    "def": 6,
    "res": 0,
    "capacity": 15,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "ソードマスター(女)",
    "hp": 19,
    "str": 4,
    "mag": 2,
    "skl": 7,
    "spd": 8,
    "lck": 0,
    "def": 5,
    "res": 3,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "ソードマスター(男)",
    "hp": 21,
    "str": 5,
    "mag": 2,
    "skl": 7,
    "spd": 7,
    "lck": 0,
    "def": 5,
    "res": 2,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "タカ",
    "hp": 26,
    "str": 12,
    "mag": 2,
    "skl": 11,
    "spd": 11,
    "lck": 0,
    "def": 9,
    "res": 5,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "タカ(ティバーン)",
    "hp": 28,
    "str": 15,
    "mag": 3,
    "skl": 12,
    "spd": 11,
    "lck": 0,
    "def": 11,
    "res": 5,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "デイン国王",
    "hp": 25,
    "str": 9,
    "mag": 1,
    "skl": 7,
    "spd": 5,
    "lck": 0,
    "def": 9,
    "res": 1,
    "capacity": 40,
    "tierGuess": "exclusive",
    "confirmedTier": null
   },
   {
    "name": "ドラゴンナイト(女)",
    "hp": 19,
    "str": 6,
    "mag": 0,
    "skl": 4,
    "spd": 3,
    "lck": 0,
    "def": 7,
    "res": 1,
    "capacity": 15,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "ドラゴンナイト(男)",
    "hp": 20,
    "str": 6,
    "mag": 0,
    "skl": 4,
    "spd": 3,
    "lck": 0,
    "def": 8,
    "res": 0,
    "capacity": 15,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "ドラゴンマスター(女)",
    "hp": 24,
    "str": 8,
    "mag": 1,
    "skl": 6,
    "spd": 5,
    "lck": 0,
    "def": 9,
    "res": 2,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "ドラゴンマスター(男)",
    "hp": 25,
    "str": 8,
    "mag": 1,
    "skl": 6,
    "spd": 5,
    "lck": 0,
    "def": 10,
    "res": 1,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "ハルバーディア(女)",
    "hp": 22,
    "str": 4,
    "mag": 1,
    "skl": 6,
    "spd": 7,
    "lck": 0,
    "def": 5,
    "res": 3,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "ハルバーディア(男)",
    "hp": 24,
    "str": 6,
    "mag": 1,
    "skl": 6,
    "spd": 6,
    "lck": 0,
    "def": 6,
    "res": 2,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "バンデット",
    "hp": 25,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 4,
    "lck": 0,
    "def": 2,
    "res": 0,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "confirmedTier": null
   },
   {
    "name": "バーサーカー",
    "hp": 28,
    "str": 8,
    "mag": 0,
    "skl": 5,
    "spd": 7,
    "lck": 0,
    "def": 6,
    "res": 0,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": null
   },
   {
    "name": "パラディン(ティアマト)",
    "hp": 23,
    "str": 7,
    "mag": 2,
    "skl": 4,
    "spd": 7,
    "lck": 0,
    "def": 8,
    "res": 3,
    "capacity": 20,
    "tierGuess": "exclusive",
    "confirmedTier": "promoted"
   },
   {
    "name": "パラディン(剣・女)",
    "hp": 23,
    "str": 7,
    "mag": 2,
    "skl": 4,
    "spd": 7,
    "lck": 0,
    "def": 8,
    "res": 3,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "パラディン(剣・男)",
    "hp": 23,
    "str": 7,
    "mag": 2,
    "skl": 4,
    "spd": 7,
    "lck": 0,
    "def": 8,
    "res": 3,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "パラディン(弓・女)",
    "hp": 23,
    "str": 7,
    "mag": 2,
    "skl": 4,
    "spd": 7,
    "lck": 0,
    "def": 8,
    "res": 3,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "パラディン(弓・男)",
    "hp": 23,
    "str": 7,
    "mag": 2,
    "skl": 4,
    "spd": 7,
    "lck": 0,
    "def": 8,
    "res": 3,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "パラディン(斧・女)",
    "hp": 23,
    "str": 7,
    "mag": 2,
    "skl": 4,
    "spd": 7,
    "lck": 0,
    "def": 8,
    "res": 3,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "パラディン(斧・男)",
    "hp": 23,
    "str": 7,
    "mag": 2,
    "skl": 4,
    "spd": 7,
    "lck": 0,
    "def": 8,
    "res": 3,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "パラディン(槍・女)",
    "hp": 23,
    "str": 7,
    "mag": 2,
    "skl": 4,
    "spd": 7,
    "lck": 0,
    "def": 8,
    "res": 3,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "パラディン(槍・男)",
    "hp": 23,
    "str": 7,
    "mag": 2,
    "skl": 4,
    "spd": 7,
    "lck": 0,
    "def": 8,
    "res": 3,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "ファルコンナイト",
    "hp": 18,
    "str": 6,
    "mag": 2,
    "skl": 6,
    "spd": 9,
    "lck": 0,
    "def": 5,
    "res": 5,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "note": "ペガサスナイトの上級職と思われる",
    "confirmedTier": "promoted"
   },
   {
    "name": "ペガサスナイト",
    "hp": 14,
    "str": 4,
    "mag": 0,
    "skl": 4,
    "spd": 8,
    "lck": 0,
    "def": 3,
    "res": 2,
    "capacity": 15,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "ボウナイト(女)",
    "hp": 18,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 6,
    "lck": 0,
    "def": 5,
    "res": 1,
    "capacity": 15,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "ボウナイト(男)",
    "hp": 20,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 5,
    "lck": 0,
    "def": 6,
    "res": 0,
    "capacity": 15,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "ランスナイト(女)",
    "hp": 18,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 6,
    "lck": 0,
    "def": 5,
    "res": 1,
    "capacity": 15,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "ランスナイト(男)",
    "hp": 20,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 5,
    "lck": 0,
    "def": 6,
    "res": 0,
    "capacity": 15,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "レンジャー",
    "hp": 18,
    "str": 3,
    "mag": 1,
    "skl": 3,
    "spd": 4,
    "lck": 0,
    "def": 5,
    "res": 0,
    "capacity": 20,
    "tierGuess": "promoted_suspected",
    "note": "シーフの上級職と思われる(アサシンと分岐)",
    "confirmedTier": "base"
   },
   {
    "name": "ロード",
    "hp": 22,
    "str": 6,
    "mag": 3,
    "skl": 5,
    "spd": 6,
    "lck": 0,
    "def": 8,
    "res": 2,
    "capacity": 25,
    "tierGuess": "exclusive",
    "note": "主人公(アイク)専用クラスの可能性が高い",
    "confirmedTier": "promoted"
   },
   {
    "name": "ワルキューレ",
    "hp": 19,
    "str": 4,
    "mag": 5,
    "skl": 3,
    "spd": 5,
    "lck": 0,
    "def": 3,
    "res": 8,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "note": "クレリック/司祭系の上級職と思われる",
    "confirmedTier": "promoted"
   },
   {
    "name": "剣士(女)",
    "hp": 15,
    "str": 3,
    "mag": 0,
    "skl": 5,
    "spd": 6,
    "lck": 0,
    "def": 3,
    "res": 1,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "剣士(男)",
    "hp": 17,
    "str": 4,
    "mag": 0,
    "skl": 5,
    "spd": 5,
    "lck": 0,
    "def": 3,
    "res": 0,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "勇者",
    "hp": 22,
    "str": 6,
    "mag": 1,
    "skl": 9,
    "spd": 10,
    "lck": 0,
    "def": 8,
    "res": 2,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "note": "剣士系の上級職(ヒーロー)と思われる",
    "confirmedTier": null
   },
   {
    "name": "司祭(女)",
    "hp": 19,
    "str": 1,
    "mag": 5,
    "skl": 3,
    "spd": 6,
    "lck": 0,
    "def": 2,
    "res": 12,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "note": "クレリックの上級職、杖専用の可能性",
    "confirmedTier": "promoted"
   },
   {
    "name": "司祭(男)",
    "hp": 21,
    "str": 1,
    "mag": 6,
    "skl": 5,
    "spd": 5,
    "lck": 0,
    "def": 3,
    "res": 11,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "note": "クレリックの上級職、杖専用の可能性",
    "confirmedTier": "promoted"
   },
   {
    "name": "子供(女)",
    "hp": 10,
    "str": 0,
    "mag": 0,
    "skl": 0,
    "spd": 0,
    "lck": 0,
    "def": 0,
    "res": 0,
    "capacity": 0,
    "tierGuess": "exclusive",
    "note": "非戦闘NPC。使用対象外",
    "confirmedTier": null
   },
   {
    "name": "子供(男)",
    "hp": 10,
    "str": 0,
    "mag": 0,
    "skl": 0,
    "spd": 0,
    "lck": 0,
    "def": 0,
    "res": 0,
    "capacity": 0,
    "tierGuess": "exclusive",
    "note": "非戦闘NPC。使用対象外",
    "confirmedTier": null
   },
   {
    "name": "市民",
    "hp": 10,
    "str": 0,
    "mag": 0,
    "skl": 0,
    "spd": 0,
    "lck": 0,
    "def": 0,
    "res": 0,
    "capacity": 0,
    "tierGuess": "exclusive",
    "note": "非戦闘NPC。使用対象外",
    "confirmedTier": null
   },
   {
    "name": "戦士",
    "hp": 24,
    "str": 5,
    "mag": 0,
    "skl": 3,
    "spd": 3,
    "lck": 0,
    "def": 3,
    "res": 0,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "note": "ウォーリア/バーサーカーの下級職と思われる",
    "confirmedTier": "base"
   },
   {
    "name": "猫(女)",
    "hp": 26,
    "str": 12,
    "mag": 4,
    "skl": 10,
    "spd": 11,
    "lck": 0,
    "def": 8,
    "res": 6,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "猫(男)",
    "hp": 27,
    "str": 12,
    "mag": 4,
    "skl": 10,
    "spd": 11,
    "lck": 0,
    "def": 9,
    "res": 5,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "獅子",
    "hp": 30,
    "str": 18,
    "mag": 2,
    "skl": 11,
    "spd": 11,
    "lck": 0,
    "def": 15,
    "res": 5,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "獣牙族(猫・女)",
    "hp": 26,
    "str": 6,
    "mag": 4,
    "skl": 6,
    "spd": 8,
    "lck": 0,
    "def": 3,
    "res": 3,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "獣牙族(猫・男)",
    "hp": 27,
    "str": 6,
    "mag": 4,
    "skl": 6,
    "spd": 8,
    "lck": 0,
    "def": 4,
    "res": 2,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "獣牙族(獅子)",
    "hp": 30,
    "str": 10,
    "mag": 2,
    "skl": 7,
    "spd": 8,
    "lck": 0,
    "def": 10,
    "res": 2,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "獣牙族(虎)",
    "hp": 28,
    "str": 8,
    "mag": 2,
    "skl": 6,
    "spd": 6,
    "lck": 0,
    "def": 7,
    "res": 2,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null,
    "note": "v1.3.3:速さ 7→6(バランス調整・ガトー指示)"
   },
   {
    "name": "白竜",
    "hp": 30,
    "str": 20,
    "mag": 5,
    "skl": 12,
    "spd": 8,
    "lck": 0,
    "def": 15,
    "res": 25,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "神官",
    "hp": 18,
    "str": 0,
    "mag": 3,
    "skl": 3,
    "spd": 3,
    "lck": 0,
    "def": 1,
    "res": 8,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "note": "杖専用職の可能性(仕様上使用しない想定)",
    "confirmedTier": "base"
   },
   {
    "name": "竜鱗族(女)",
    "hp": 30,
    "str": 13,
    "mag": 6,
    "skl": 5,
    "spd": 5,
    "lck": 0,
    "def": 14,
    "res": 16,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "竜鱗族(男)",
    "hp": 35,
    "str": 15,
    "mag": 5,
    "skl": 6,
    "spd": 7,
    "lck": 0,
    "def": 14,
    "res": 13,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "竜鱗族(白竜)",
    "hp": 30,
    "str": 10,
    "mag": 5,
    "skl": 7,
    "spd": 5,
    "lck": 0,
    "def": 10,
    "res": 20,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "虎",
    "hp": 28,
    "str": 15,
    "mag": 2,
    "skl": 10,
    "spd": 9,
    "lck": 0,
    "def": 10,
    "res": 5,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null,
    "note": "v1.3.3:速さ 10→9(化身前と合わせて-1。化身による上昇量+3は維持)"
   },
   {
    "name": "賢者(杖・男)",
    "hp": 20,
    "str": 2,
    "mag": 4,
    "skl": 4,
    "spd": 6,
    "lck": 0,
    "def": 4,
    "res": 6,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "note": "杖専用武器セットの賢者。仕様上使用しない可能性",
    "confirmedTier": "promoted"
   },
   {
    "name": "賢者(軽器・女)",
    "hp": 20,
    "str": 2,
    "mag": 4,
    "skl": 3,
    "spd": 7,
    "lck": 0,
    "def": 3,
    "res": 7,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "賢者(軽器・男)",
    "hp": 20,
    "str": 2,
    "mag": 4,
    "skl": 4,
    "spd": 6,
    "lck": 0,
    "def": 4,
    "res": 6,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "賢者(通常・女)",
    "hp": 20,
    "str": 2,
    "mag": 4,
    "skl": 3,
    "spd": 7,
    "lck": 0,
    "def": 3,
    "res": 7,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "賢者(通常・男)",
    "hp": 20,
    "str": 2,
    "mag": 4,
    "skl": 4,
    "spd": 6,
    "lck": 0,
    "def": 4,
    "res": 6,
    "capacity": 25,
    "tierGuess": "promoted_suspected",
    "confirmedTier": "promoted"
   },
   {
    "name": "赤竜(女)",
    "hp": 30,
    "str": 18,
    "mag": 6,
    "skl": 9,
    "spd": 9,
    "lck": 0,
    "def": 18,
    "res": 21,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "赤竜(男)",
    "hp": 35,
    "str": 25,
    "mag": 5,
    "skl": 12,
    "spd": 10,
    "lck": 0,
    "def": 18,
    "res": 18,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "重歩兵",
    "hp": 20,
    "str": 5,
    "mag": 0,
    "skl": 2,
    "spd": 0,
    "lck": 0,
    "def": 9,
    "res": 0,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "note": "ジェネラルの下級職と思われる",
    "confirmedTier": "base"
   },
   {
    "name": "魔道士(炎特化・男)",
    "hp": 16,
    "str": 0,
    "mag": 1,
    "skl": 2,
    "spd": 3,
    "lck": 0,
    "def": 3,
    "res": 3,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "魔道士(通常・女)",
    "hp": 16,
    "str": 0,
    "mag": 3,
    "skl": 1,
    "spd": 5,
    "lck": 0,
    "def": 1,
    "res": 5,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "魔道士(通常・男)",
    "hp": 16,
    "str": 0,
    "mag": 3,
    "skl": 2,
    "spd": 4,
    "lck": 0,
    "def": 2,
    "res": 4,
    "capacity": 20,
    "tierGuess": "base_suspected",
    "confirmedTier": "base"
   },
   {
    "name": "鳥翼族(カラス)",
    "hp": 24,
    "str": 4,
    "mag": 3,
    "skl": 6,
    "spd": 8,
    "lck": 0,
    "def": 5,
    "res": 3,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "鳥翼族(タカ)",
    "hp": 26,
    "str": 6,
    "mag": 2,
    "skl": 6,
    "spd": 8,
    "lck": 0,
    "def": 5,
    "res": 3,
    "capacity": 25,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "鳥翼族(ティバーン)",
    "hp": 28,
    "str": 8,
    "mag": 2,
    "skl": 7,
    "spd": 8,
    "lck": 0,
    "def": 8,
    "res": 4,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "鳥翼族(ネサラ)",
    "hp": 26,
    "str": 5,
    "mag": 3,
    "skl": 7,
    "spd": 10,
    "lck": 0,
    "def": 7,
    "res": 4,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "鳥翼族(女)",
    "hp": 18,
    "str": 0,
    "mag": 5,
    "skl": 3,
    "spd": 8,
    "lck": 0,
    "def": 1,
    "res": 20,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   },
   {
    "name": "鳥翼族(男)",
    "hp": 18,
    "str": 0,
    "mag": 5,
    "skl": 3,
    "spd": 7,
    "lck": 0,
    "def": 2,
    "res": 20,
    "capacity": 40,
    "tierGuess": "lagz",
    "confirmedTier": null
   }
  ]
 },
 "classesMax": {
  "comment": "出典: pegasusknight.com『クラス/最大パラメータ』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。全89クラス分完了。",
  "status": "complete",
  "uncertain": [],
  "classes": [
   {
    "name": "アクスナイト(女)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 15
   },
   {
    "name": "アクスナイト(男)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "アサシン",
    "hpMax": 60,
    "strMax": 23,
    "magMax": 20,
    "sklMax": 30,
    "spdMax": 30,
    "lckMax": 40,
    "defMax": 22,
    "resMax": 20
   },
   {
    "name": "アーチャー",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "ウォーリア",
    "hpMax": 60,
    "strMax": 30,
    "magMax": 20,
    "sklMax": 28,
    "spdMax": 27,
    "lckMax": 40,
    "defMax": 25,
    "resMax": 20
   },
   {
    "name": "カラス",
    "hpMax": 65,
    "strMax": 30,
    "magMax": 21,
    "sklMax": 35,
    "spdMax": 38,
    "lckMax": 40,
    "defMax": 28,
    "resMax": 35
   },
   {
    "name": "カラス(ネサラ)",
    "hpMax": 70,
    "strMax": 35,
    "magMax": 25,
    "sklMax": 38,
    "spdMax": 40,
    "lckMax": 40,
    "defMax": 30,
    "resMax": 35
   },
   {
    "name": "クリミア王女",
    "hpMax": 60,
    "strMax": 20,
    "magMax": 25,
    "sklMax": 26,
    "spdMax": 28,
    "lckMax": 40,
    "defMax": 24,
    "resMax": 27
   },
   {
    "name": "クレリック",
    "hpMax": 40,
    "strMax": 15,
    "magMax": 20,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "サギ(女)",
    "hpMax": 60,
    "strMax": 10,
    "magMax": 25,
    "sklMax": 20,
    "spdMax": 30,
    "lckMax": 40,
    "defMax": 16,
    "resMax": 40
   },
   {
    "name": "サギ(男)",
    "hpMax": 60,
    "strMax": 10,
    "magMax": 25,
    "sklMax": 20,
    "spdMax": 30,
    "lckMax": 40,
    "defMax": 16,
    "resMax": 40
   },
   {
    "name": "シーフ",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "ジェネラル",
    "hpMax": 60,
    "strMax": 29,
    "magMax": 20,
    "sklMax": 27,
    "spdMax": 24,
    "lckMax": 40,
    "defMax": 30,
    "resMax": 25
   },
   {
    "name": "ジェネラル(漆黒の騎士)",
    "hpMax": 70,
    "strMax": 30,
    "magMax": 20,
    "sklMax": 30,
    "spdMax": 35,
    "lckMax": 40,
    "defMax": 30,
    "resMax": 30
   },
   {
    "name": "スナイパー",
    "hpMax": 60,
    "strMax": 25,
    "magMax": 20,
    "sklMax": 30,
    "spdMax": 28,
    "lckMax": 40,
    "defMax": 25,
    "resMax": 23
   },
   {
    "name": "ソルジャー(女)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "ソルジャー(男)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "ソードナイト(女)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 15
   },
   {
    "name": "ソードナイト(男)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "ソードマスター(女)",
    "hpMax": 60,
    "strMax": 22,
    "magMax": 20,
    "sklMax": 29,
    "spdMax": 30,
    "lckMax": 40,
    "defMax": 22,
    "resMax": 25
   },
   {
    "name": "ソードマスター(男)",
    "hpMax": 60,
    "strMax": 24,
    "magMax": 20,
    "sklMax": 29,
    "spdMax": 30,
    "lckMax": 40,
    "defMax": 24,
    "resMax": 22
   },
   {
    "name": "タカ",
    "hpMax": 65,
    "strMax": 32,
    "magMax": 20,
    "sklMax": 40,
    "spdMax": 39,
    "lckMax": 40,
    "defMax": 30,
    "resMax": 30
   },
   {
    "name": "タカ(ティバーン)",
    "hpMax": 75,
    "strMax": 40,
    "magMax": 20,
    "sklMax": 40,
    "spdMax": 39,
    "lckMax": 40,
    "defMax": 35,
    "resMax": 30
   },
   {
    "name": "デイン国王",
    "hpMax": 80,
    "strMax": 40,
    "magMax": 40,
    "sklMax": 40,
    "spdMax": 40,
    "lckMax": 40,
    "defMax": 40,
    "resMax": 40
   },
   {
    "name": "ドラゴンナイト(女)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "ドラゴンナイト(男)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "ドラゴンマスター(女)",
    "hpMax": 60,
    "strMax": 27,
    "magMax": 20,
    "sklMax": 26,
    "spdMax": 27,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 25
   },
   {
    "name": "ドラゴンマスター(男)",
    "hpMax": 60,
    "strMax": 29,
    "magMax": 20,
    "sklMax": 28,
    "spdMax": 26,
    "lckMax": 40,
    "defMax": 29,
    "resMax": 22
   },
   {
    "name": "ハルバーディア(女)",
    "hpMax": 60,
    "strMax": 25,
    "magMax": 20,
    "sklMax": 28,
    "spdMax": 26,
    "lckMax": 40,
    "defMax": 28,
    "resMax": 25
   },
   {
    "name": "ハルバーディア(男)",
    "hpMax": 60,
    "strMax": 25,
    "magMax": 20,
    "sklMax": 28,
    "spdMax": 26,
    "lckMax": 40,
    "defMax": 28,
    "resMax": 25
   },
   {
    "name": "バンデット",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "バーサーカー",
    "hpMax": 60,
    "strMax": 30,
    "magMax": 20,
    "sklMax": 24,
    "spdMax": 28,
    "lckMax": 40,
    "defMax": 26,
    "resMax": 20
   },
   {
    "name": "パラディン(ティアマト)",
    "hpMax": 60,
    "strMax": 25,
    "magMax": 20,
    "sklMax": 26,
    "spdMax": 27,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 26
   },
   {
    "name": "パラディン(剣・女)",
    "hpMax": 60,
    "strMax": 25,
    "magMax": 20,
    "sklMax": 26,
    "spdMax": 27,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 26
   },
   {
    "name": "パラディン(剣・男)",
    "hpMax": 60,
    "strMax": 26,
    "magMax": 20,
    "sklMax": 26,
    "spdMax": 27,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 25
   },
   {
    "name": "パラディン(弓・女)",
    "hpMax": 60,
    "strMax": 25,
    "magMax": 20,
    "sklMax": 26,
    "spdMax": 27,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 26
   },
   {
    "name": "パラディン(弓・男)",
    "hpMax": 60,
    "strMax": 26,
    "magMax": 20,
    "sklMax": 26,
    "spdMax": 27,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 25
   },
   {
    "name": "パラディン(斧・女)",
    "hpMax": 60,
    "strMax": 25,
    "magMax": 20,
    "sklMax": 26,
    "spdMax": 27,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 26
   },
   {
    "name": "パラディン(斧・男)",
    "hpMax": 60,
    "strMax": 26,
    "magMax": 20,
    "sklMax": 26,
    "spdMax": 27,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 25
   },
   {
    "name": "パラディン(槍・女)",
    "hpMax": 60,
    "strMax": 25,
    "magMax": 20,
    "sklMax": 26,
    "spdMax": 27,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 26
   },
   {
    "name": "パラディン(槍・男)",
    "hpMax": 60,
    "strMax": 26,
    "magMax": 20,
    "sklMax": 26,
    "spdMax": 27,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 25
   },
   {
    "name": "ファルコンナイト",
    "hpMax": 60,
    "strMax": 23,
    "magMax": 20,
    "sklMax": 26,
    "spdMax": 28,
    "lckMax": 40,
    "defMax": 24,
    "resMax": 27
   },
   {
    "name": "ペガサスナイト",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "ボウナイト(女)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 15
   },
   {
    "name": "ボウナイト(男)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "ランスナイト(女)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 15
   },
   {
    "name": "ランスナイト(男)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "レンジャー",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "ロード",
    "hpMax": 60,
    "strMax": 26,
    "magMax": 20,
    "sklMax": 27,
    "spdMax": 28,
    "lckMax": 40,
    "defMax": 24,
    "resMax": 22
   },
   {
    "name": "ワルキューレ",
    "hpMax": 60,
    "strMax": 20,
    "magMax": 26,
    "sklMax": 24,
    "spdMax": 26,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 29
   },
   {
    "name": "剣士(女)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "剣士(男)",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "勇者",
    "hpMax": 60,
    "strMax": 26,
    "magMax": 20,
    "sklMax": 27,
    "spdMax": 28,
    "lckMax": 40,
    "defMax": 24,
    "resMax": 22
   },
   {
    "name": "司祭(女)",
    "hpMax": 60,
    "strMax": 15,
    "magMax": 29,
    "sklMax": 22,
    "spdMax": 25,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 30
   },
   {
    "name": "司祭(男)",
    "hpMax": 60,
    "strMax": 15,
    "magMax": 29,
    "sklMax": 22,
    "spdMax": 25,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 30
   },
   {
    "name": "子供(女)",
    "hpMax": 60,
    "strMax": 20,
    "magMax": 20,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "子供(男)",
    "hpMax": 60,
    "strMax": 20,
    "magMax": 20,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "市民",
    "hpMax": 60,
    "strMax": 20,
    "magMax": 20,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "戦士",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "猫(女)",
    "hpMax": 70,
    "strMax": 32,
    "magMax": 20,
    "sklMax": 38,
    "spdMax": 39,
    "lckMax": 40,
    "defMax": 32,
    "resMax": 30
   },
   {
    "name": "猫(男)",
    "hpMax": 70,
    "strMax": 35,
    "magMax": 20,
    "sklMax": 38,
    "spdMax": 38,
    "lckMax": 40,
    "defMax": 35,
    "resMax": 27
   },
   {
    "name": "獅子",
    "hpMax": 80,
    "strMax": 40,
    "magMax": 20,
    "sklMax": 39,
    "spdMax": 36,
    "lckMax": 40,
    "defMax": 40,
    "resMax": 30
   },
   {
    "name": "獣牙族(猫・女)",
    "hpMax": 70,
    "strMax": 26,
    "magMax": 20,
    "sklMax": 34,
    "spdMax": 36,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 27
   },
   {
    "name": "獣牙族(猫・男)",
    "hpMax": 70,
    "strMax": 29,
    "magMax": 20,
    "sklMax": 34,
    "spdMax": 35,
    "lckMax": 40,
    "defMax": 30,
    "resMax": 24
   },
   {
    "name": "獣牙族(獅子)",
    "hpMax": 80,
    "strMax": 32,
    "magMax": 20,
    "sklMax": 35,
    "spdMax": 33,
    "lckMax": 40,
    "defMax": 35,
    "resMax": 27
   },
   {
    "name": "獣牙族(虎)",
    "hpMax": 75,
    "strMax": 30,
    "magMax": 20,
    "sklMax": 33,
    "spdMax": 34,
    "lckMax": 40,
    "defMax": 30,
    "resMax": 24
   },
   {
    "name": "白竜",
    "hpMax": 80,
    "strMax": 40,
    "magMax": 25,
    "sklMax": 36,
    "spdMax": 35,
    "lckMax": 40,
    "defMax": 40,
    "resMax": 40
   },
   {
    "name": "神官",
    "hpMax": 40,
    "strMax": 15,
    "magMax": 20,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "竜鱗族(女)",
    "hpMax": 75,
    "strMax": 35,
    "magMax": 20,
    "sklMax": 31,
    "spdMax": 31,
    "lckMax": 40,
    "defMax": 36,
    "resMax": 30
   },
   {
    "name": "竜鱗族(男)",
    "hpMax": 80,
    "strMax": 35,
    "magMax": 20,
    "sklMax": 31,
    "spdMax": 32,
    "lckMax": 40,
    "defMax": 36,
    "resMax": 30
   },
   {
    "name": "竜鱗族(白竜)",
    "hpMax": 80,
    "strMax": 30,
    "magMax": 25,
    "sklMax": 30,
    "spdMax": 32,
    "lckMax": 40,
    "defMax": 35,
    "resMax": 35
   },
   {
    "name": "虎",
    "hpMax": 75,
    "strMax": 37,
    "magMax": 20,
    "sklMax": 37,
    "spdMax": 37,
    "lckMax": 40,
    "defMax": 35,
    "resMax": 27
   },
   {
    "name": "賢者(杖・男)",
    "hpMax": 60,
    "strMax": 15,
    "magMax": 30,
    "sklMax": 28,
    "spdMax": 28,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 28
   },
   {
    "name": "賢者(軽器・女)",
    "hpMax": 60,
    "strMax": 15,
    "magMax": 30,
    "sklMax": 28,
    "spdMax": 28,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 28
   },
   {
    "name": "賢者(軽器・男)",
    "hpMax": 60,
    "strMax": 15,
    "magMax": 30,
    "sklMax": 28,
    "spdMax": 28,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 28
   },
   {
    "name": "賢者(通常・女)",
    "hpMax": 60,
    "strMax": 15,
    "magMax": 30,
    "sklMax": 28,
    "spdMax": 28,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 28
   },
   {
    "name": "賢者(通常・男)",
    "hpMax": 60,
    "strMax": 15,
    "magMax": 30,
    "sklMax": 28,
    "spdMax": 28,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 28
   },
   {
    "name": "赤竜(女)",
    "hpMax": 75,
    "strMax": 40,
    "magMax": 20,
    "sklMax": 35,
    "spdMax": 35,
    "lckMax": 40,
    "defMax": 40,
    "resMax": 35
   },
   {
    "name": "赤竜(男)",
    "hpMax": 80,
    "strMax": 45,
    "magMax": 20,
    "sklMax": 35,
    "spdMax": 35,
    "lckMax": 40,
    "defMax": 40,
    "resMax": 35
   },
   {
    "name": "重歩兵",
    "hpMax": 40,
    "strMax": 20,
    "magMax": 15,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 20,
    "resMax": 20
   },
   {
    "name": "魔道士(炎特化・男)",
    "hpMax": 40,
    "strMax": 10,
    "magMax": 20,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 10,
    "resMax": 20
   },
   {
    "name": "魔道士(通常・女)",
    "hpMax": 40,
    "strMax": 10,
    "magMax": 20,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 10,
    "resMax": 20
   },
   {
    "name": "魔道士(通常・男)",
    "hpMax": 40,
    "strMax": 10,
    "magMax": 20,
    "sklMax": 20,
    "spdMax": 20,
    "lckMax": 40,
    "defMax": 10,
    "resMax": 20
   },
   {
    "name": "鳥翼族(カラス)",
    "hpMax": 65,
    "strMax": 25,
    "magMax": 20,
    "sklMax": 31,
    "spdMax": 34,
    "lckMax": 40,
    "defMax": 25,
    "resMax": 31
   },
   {
    "name": "鳥翼族(タカ)",
    "hpMax": 65,
    "strMax": 26,
    "magMax": 20,
    "sklMax": 35,
    "spdMax": 36,
    "lckMax": 40,
    "defMax": 26,
    "resMax": 26
   },
   {
    "name": "鳥翼族(ティバーン)",
    "hpMax": 75,
    "strMax": 33,
    "magMax": 20,
    "sklMax": 35,
    "spdMax": 36,
    "lckMax": 40,
    "defMax": 32,
    "resMax": 29
   },
   {
    "name": "鳥翼族(ネサラ)",
    "hpMax": 70,
    "strMax": 29,
    "magMax": 24,
    "sklMax": 34,
    "spdMax": 37,
    "lckMax": 40,
    "defMax": 27,
    "resMax": 32
   },
   {
    "name": "鳥翼族(女)",
    "hpMax": 60,
    "strMax": 10,
    "magMax": 20,
    "sklMax": 17,
    "spdMax": 25,
    "lckMax": 40,
    "defMax": 15,
    "resMax": 35
   },
   {
    "name": "鳥翼族(男)",
    "hpMax": 60,
    "strMax": 10,
    "magMax": 20,
    "sklMax": 17,
    "spdMax": 26,
    "lckMax": 40,
    "defMax": 15,
    "resMax": 35
   }
  ]
 },
 "classesGrowth": {
  "comment": "出典: pegasusknight.com『クラス/パラメータ成長率』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。全89クラス分完了。値は%。 v1.8.6:ナイト系(女)(ソード・ランス・アクス・ボウナイト)の魔防+5、ドラゴンナイト(男女)の守備-10(ガトー指示)",
  "status": "complete",
  "classes": [
   {
    "name": "アクスナイト(女)",
    "hp": 65,
    "str": 35,
    "mag": 20,
    "skl": 40,
    "spd": 55,
    "lck": 40,
    "def": 45,
    "res": 45,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "アクスナイト(男)",
    "hp": 70,
    "str": 45,
    "mag": 15,
    "skl": 40,
    "spd": 50,
    "lck": 40,
    "def": 45,
    "res": 30,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "アサシン",
    "hp": 50,
    "str": 40,
    "mag": 15,
    "skl": 50,
    "spd": 55,
    "lck": 35,
    "def": 20,
    "res": 15
   },
   {
    "name": "アーチャー",
    "hp": 60,
    "str": 40,
    "mag": 10,
    "skl": 60,
    "spd": 55,
    "lck": 40,
    "def": 40,
    "res": 30,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "ウォーリア",
    "hp": 85,
    "str": 60,
    "mag": 10,
    "skl": 35,
    "spd": 50,
    "lck": 30,
    "def": 35,
    "res": 25
   },
   {
    "name": "カラス(ネサラ)",
    "hp": 110,
    "str": 45,
    "mag": 15,
    "skl": 40,
    "spd": 70,
    "lck": 30,
    "def": 30,
    "res": 15
   },
   {
    "name": "カラス",
    "hp": 110,
    "str": 55,
    "mag": 15,
    "skl": 60,
    "spd": 80,
    "lck": 25,
    "def": 35,
    "res": 35
   },
   {
    "name": "クリミア王女",
    "hp": 60,
    "str": 25,
    "mag": 20,
    "skl": 45,
    "spd": 50,
    "lck": 35,
    "def": 30,
    "res": 45
   },
   {
    "name": "クレリック",
    "hp": 50,
    "str": 15,
    "mag": 55,
    "skl": 40,
    "spd": 50,
    "lck": 55,
    "def": 10,
    "res": 50,
    "note96": "v1.9.6:幸運の成長率+10%(ガトー指示)",
    "note207": "v2.0.7:魔力の成長率+10%(ガトー指示)"
   },
   {
    "name": "サギ(女)",
    "hp": 50,
    "str": 20,
    "mag": 55,
    "skl": 50,
    "spd": 40,
    "lck": 40,
    "def": 15,
    "res": 50
   },
   {
    "name": "サギ(男)",
    "hp": 50,
    "str": 20,
    "mag": 55,
    "skl": 50,
    "spd": 40,
    "lck": 40,
    "def": 15,
    "res": 50
   },
   {
    "name": "シーフ",
    "hp": 70,
    "str": 45,
    "mag": 15,
    "skl": 60,
    "spd": 60,
    "lck": 40,
    "def": 30,
    "res": 20
   },
   {
    "name": "ジェネラル(漆黒の騎士)",
    "hp": 75,
    "str": 45,
    "mag": 20,
    "skl": 40,
    "spd": 25,
    "lck": 25,
    "def": 55,
    "res": 40
   },
   {
    "name": "ジェネラル",
    "hp": 75,
    "str": 45,
    "mag": 20,
    "skl": 45,
    "spd": 30,
    "lck": 25,
    "def": 55,
    "res": 45
   },
   {
    "name": "スナイパー",
    "hp": 60,
    "str": 45,
    "mag": 10,
    "skl": 55,
    "spd": 45,
    "lck": 30,
    "def": 35,
    "res": 35
   },
   {
    "name": "ソルジャー(女)",
    "hp": 80,
    "str": 40,
    "mag": 15,
    "skl": 45,
    "spd": 50,
    "lck": 40,
    "def": 35,
    "res": 25,
    "note": "v1.9.5:技・守備の成長率-5%(ガトー指示。技50→45・守備40→35)",
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "ソルジャー(男)",
    "hp": 80,
    "str": 40,
    "mag": 15,
    "skl": 50,
    "spd": 45,
    "lck": 35,
    "def": 40,
    "res": 25,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "ソードナイト(女)",
    "hp": 65,
    "str": 35,
    "mag": 20,
    "skl": 40,
    "spd": 55,
    "lck": 40,
    "def": 45,
    "res": 45,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "ソードナイト(男)",
    "hp": 70,
    "str": 45,
    "mag": 15,
    "skl": 40,
    "spd": 50,
    "lck": 40,
    "def": 45,
    "res": 30,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "ソードマスター(女)",
    "hp": 65,
    "str": 45,
    "mag": 10,
    "skl": 65,
    "spd": 65,
    "lck": 30,
    "def": 20,
    "res": 30
   },
   {
    "name": "ソードマスター(男)",
    "hp": 65,
    "str": 45,
    "mag": 10,
    "skl": 65,
    "spd": 65,
    "lck": 30,
    "def": 25,
    "res": 25
   },
   {
    "name": "タカ(ティバーン)",
    "hp": 120,
    "str": 50,
    "mag": 10,
    "skl": 55,
    "spd": 55,
    "lck": 25,
    "def": 35,
    "res": 10
   },
   {
    "name": "タカ",
    "hp": 120,
    "str": 55,
    "mag": 10,
    "skl": 70,
    "spd": 65,
    "lck": 30,
    "def": 45,
    "res": 35
   },
   {
    "name": "デイン国王",
    "hp": 80,
    "str": 50,
    "mag": 50,
    "skl": 50,
    "spd": 50,
    "lck": 50,
    "def": 50,
    "res": 50
   },
   {
    "name": "ドラゴンナイト(女)",
    "hp": 80,
    "str": 50,
    "mag": 10,
    "skl": 50,
    "spd": 45,
    "lck": 35,
    "def": 40,
    "res": 35,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "ドラゴンナイト(男)",
    "hp": 80,
    "str": 55,
    "mag": 10,
    "skl": 50,
    "spd": 40,
    "lck": 35,
    "def": 45,
    "res": 30,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "ドラゴンマスター(女)",
    "hp": 80,
    "str": 45,
    "mag": 10,
    "skl": 40,
    "spd": 40,
    "lck": 25,
    "def": 45,
    "res": 40
   },
   {
    "name": "ドラゴンマスター(男)",
    "hp": 80,
    "str": 50,
    "mag": 10,
    "skl": 40,
    "spd": 35,
    "lck": 25,
    "def": 50,
    "res": 35
   },
   {
    "name": "ハルバーディア(女)",
    "hp": 75,
    "str": 40,
    "mag": 20,
    "skl": 45,
    "spd": 45,
    "lck": 25,
    "def": 40,
    "res": 40
   },
   {
    "name": "ハルバーディア(男)",
    "hp": 75,
    "str": 45,
    "mag": 20,
    "skl": 45,
    "spd": 40,
    "lck": 25,
    "def": 45,
    "res": 40
   },
   {
    "name": "バンデット",
    "hp": 90,
    "str": 60,
    "mag": 10,
    "skl": 30,
    "spd": 50,
    "lck": 25,
    "def": 40,
    "res": 20
   },
   {
    "name": "バーサーカー",
    "hp": 80,
    "str": 60,
    "mag": 10,
    "skl": 25,
    "spd": 40,
    "lck": 25,
    "def": 35,
    "res": 15
   },
   {
    "name": "パラディン(ティアマト)",
    "hp": 65,
    "str": 45,
    "mag": 20,
    "skl": 35,
    "spd": 50,
    "lck": 30,
    "def": 40,
    "res": 45
   },
   {
    "name": "パラディン(弓・女)",
    "hp": 65,
    "str": 45,
    "mag": 20,
    "skl": 35,
    "spd": 50,
    "lck": 30,
    "def": 40,
    "res": 45
   },
   {
    "name": "パラディン(斧・女)",
    "hp": 65,
    "str": 45,
    "mag": 20,
    "skl": 35,
    "spd": 50,
    "lck": 30,
    "def": 40,
    "res": 45
   },
   {
    "name": "パラディン(槍・女)",
    "hp": 65,
    "str": 45,
    "mag": 20,
    "skl": 35,
    "spd": 50,
    "lck": 30,
    "def": 40,
    "res": 45
   },
   {
    "name": "パラディン(剣・女)",
    "hp": 65,
    "str": 45,
    "mag": 20,
    "skl": 35,
    "spd": 50,
    "lck": 30,
    "def": 40,
    "res": 45
   },
   {
    "name": "パラディン(弓・男)",
    "hp": 65,
    "str": 45,
    "mag": 20,
    "skl": 35,
    "spd": 45,
    "lck": 30,
    "def": 45,
    "res": 40
   },
   {
    "name": "パラディン(斧・男)",
    "hp": 65,
    "str": 45,
    "mag": 20,
    "skl": 35,
    "spd": 45,
    "lck": 30,
    "def": 45,
    "res": 40
   },
   {
    "name": "パラディン(槍・男)",
    "hp": 65,
    "str": 45,
    "mag": 20,
    "skl": 35,
    "spd": 45,
    "lck": 30,
    "def": 45,
    "res": 40
   },
   {
    "name": "パラディン(剣・男)",
    "hp": 65,
    "str": 45,
    "mag": 20,
    "skl": 35,
    "spd": 45,
    "lck": 30,
    "def": 45,
    "res": 40
   },
   {
    "name": "ファルコンナイト",
    "hp": 60,
    "str": 35,
    "mag": 20,
    "skl": 45,
    "spd": 50,
    "lck": 35,
    "def": 30,
    "res": 45
   },
   {
    "name": "ペガサスナイト",
    "hp": 60,
    "str": 40,
    "mag": 20,
    "skl": 55,
    "spd": 55,
    "lck": 45,
    "def": 35,
    "res": 50,
    "note96": "v1.9.6:幸運の成長率+10%(ガトー指示)"
   },
   {
    "name": "ボウナイト(女)",
    "hp": 65,
    "str": 35,
    "mag": 20,
    "skl": 40,
    "spd": 55,
    "lck": 40,
    "def": 45,
    "res": 45,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "ボウナイト(男)",
    "hp": 70,
    "str": 45,
    "mag": 15,
    "skl": 40,
    "spd": 50,
    "lck": 40,
    "def": 45,
    "res": 30,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "ランスナイト(女)",
    "hp": 65,
    "str": 35,
    "mag": 20,
    "skl": 40,
    "spd": 55,
    "lck": 40,
    "def": 45,
    "res": 45,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "ランスナイト(男)",
    "hp": 70,
    "str": 45,
    "mag": 15,
    "skl": 40,
    "spd": 50,
    "lck": 40,
    "def": 45,
    "res": 30,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "レンジャー",
    "hp": 90,
    "str": 45,
    "mag": 20,
    "skl": 30,
    "spd": 45,
    "lck": 40,
    "def": 15,
    "res": 20
   },
   {
    "name": "ロード",
    "hp": 90,
    "str": 45,
    "mag": 20,
    "skl": 40,
    "spd": 35,
    "lck": 40,
    "def": 15,
    "res": 20
   },
   {
    "name": "ワルキューレ",
    "hp": 50,
    "str": 35,
    "mag": 40,
    "skl": 30,
    "spd": 45,
    "lck": 40,
    "def": 10,
    "res": 45
   },
   {
    "name": "剣士(女)",
    "hp": 60,
    "str": 45,
    "mag": 10,
    "skl": 60,
    "spd": 65,
    "lck": 40,
    "def": 25,
    "res": 20,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "剣士(男)",
    "hp": 65,
    "str": 50,
    "mag": 10,
    "skl": 60,
    "spd": 65,
    "lck": 40,
    "def": 30,
    "res": 15,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "勇者",
    "hp": 90,
    "str": 45,
    "mag": 15,
    "skl": 45,
    "spd": 40,
    "lck": 25,
    "def": 25,
    "res": 20
   },
   {
    "name": "司祭(女)",
    "hp": 50,
    "str": 15,
    "mag": 55,
    "skl": 30,
    "spd": 40,
    "lck": 50,
    "def": 15,
    "res": 55
   },
   {
    "name": "司祭(男)",
    "hp": 50,
    "str": 15,
    "mag": 55,
    "skl": 30,
    "spd": 40,
    "lck": 50,
    "def": 15,
    "res": 55
   },
   {
    "name": "子供(女)",
    "hp": 80,
    "str": 20,
    "mag": 20,
    "skl": 20,
    "spd": 20,
    "lck": 20,
    "def": 20,
    "res": 20
   },
   {
    "name": "子供(男)",
    "hp": 80,
    "str": 20,
    "mag": 20,
    "skl": 20,
    "spd": 20,
    "lck": 20,
    "def": 20,
    "res": 20
   },
   {
    "name": "市民",
    "hp": 80,
    "str": 20,
    "mag": 20,
    "skl": 20,
    "spd": 20,
    "lck": 20,
    "def": 20,
    "res": 20
   },
   {
    "name": "戦士",
    "hp": 85,
    "str": 55,
    "mag": 10,
    "skl": 40,
    "spd": 45,
    "lck": 40,
    "def": 40,
    "res": 20,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "猫(女)",
    "hp": 130,
    "str": 65,
    "mag": 10,
    "skl": 65,
    "spd": 80,
    "lck": 30,
    "def": 65,
    "res": 40
   },
   {
    "name": "猫(男)",
    "hp": 130,
    "str": 70,
    "mag": 10,
    "skl": 65,
    "spd": 75,
    "lck": 30,
    "def": 65,
    "res": 40
   },
   {
    "name": "獅子",
    "hp": 140,
    "str": 70,
    "mag": 10,
    "skl": 80,
    "spd": 70,
    "lck": 30,
    "def": 70,
    "res": 50
   },
   {
    "name": "獣牙族(猫・女)",
    "hp": 130,
    "str": 65,
    "mag": 10,
    "skl": 65,
    "spd": 80,
    "lck": 35,
    "def": 65,
    "res": 35,
    "note96": "v1.9.6:魔防の成長率-5%・幸運+5%(ガトー指示。猫・虎・タカ・カラス)"
   },
   {
    "name": "獣牙族(猫・男)",
    "hp": 130,
    "str": 70,
    "mag": 10,
    "skl": 65,
    "spd": 75,
    "lck": 35,
    "def": 65,
    "res": 35,
    "note96": "v1.9.6:魔防の成長率-5%・幸運+5%(ガトー指示。猫・虎・タカ・カラス)"
   },
   {
    "name": "獣牙族(虎)",
    "hp": 135,
    "str": 70,
    "mag": 10,
    "skl": 70,
    "spd": 65,
    "lck": 35,
    "def": 70,
    "res": 30,
    "note96": "v1.9.6:魔防の成長率-5%・幸運+5%(ガトー指示。猫・虎・タカ・カラス)"
   },
   {
    "name": "獣牙族(獅子)",
    "hp": 140,
    "str": 70,
    "mag": 10,
    "skl": 80,
    "spd": 70,
    "lck": 30,
    "def": 70,
    "res": 60
   },
   {
    "name": "白竜",
    "hp": 130,
    "str": 70,
    "mag": 10,
    "skl": 75,
    "spd": 70,
    "lck": 30,
    "def": 80,
    "res": 80
   },
   {
    "name": "神官",
    "hp": 55,
    "str": 15,
    "mag": 65,
    "skl": 25,
    "spd": 40,
    "lck": 60,
    "def": 20,
    "res": 60,
    "note96": "v1.9.6:幸運の成長率+10%(ガトー指示)",
    "note207": "v2.0.7:魔力の成長率+10%(ガトー指示)"
   },
   {
    "name": "竜鱗族(女)",
    "hp": 135,
    "str": 75,
    "mag": 10,
    "skl": 65,
    "spd": 65,
    "lck": 30,
    "def": 80,
    "res": 65
   },
   {
    "name": "竜鱗族(男)",
    "hp": 145,
    "str": 80,
    "mag": 10,
    "skl": 70,
    "spd": 70,
    "lck": 30,
    "def": 80,
    "res": 55
   },
   {
    "name": "竜鱗族(白竜)",
    "hp": 130,
    "str": 70,
    "mag": 10,
    "skl": 75,
    "spd": 70,
    "lck": 30,
    "def": 80,
    "res": 80
   },
   {
    "name": "虎",
    "hp": 135,
    "str": 70,
    "mag": 10,
    "skl": 70,
    "spd": 65,
    "lck": 30,
    "def": 70,
    "res": 35
   },
   {
    "name": "賢者(軽器・女)",
    "hp": 55,
    "str": 10,
    "mag": 55,
    "skl": 45,
    "spd": 50,
    "lck": 20,
    "def": 20,
    "res": 55
   },
   {
    "name": "賢者(軽器・男)",
    "hp": 55,
    "str": 15,
    "mag": 55,
    "skl": 45,
    "spd": 45,
    "lck": 20,
    "def": 35,
    "res": 50
   },
   {
    "name": "賢者(杖・男)",
    "hp": 55,
    "str": 15,
    "mag": 55,
    "skl": 45,
    "spd": 45,
    "lck": 20,
    "def": 35,
    "res": 50
   },
   {
    "name": "賢者(通常・女)",
    "hp": 55,
    "str": 10,
    "mag": 55,
    "skl": 45,
    "spd": 50,
    "lck": 20,
    "def": 20,
    "res": 55
   },
   {
    "name": "賢者(通常・男)",
    "hp": 55,
    "str": 15,
    "mag": 55,
    "skl": 45,
    "spd": 45,
    "lck": 20,
    "def": 35,
    "res": 50
   },
   {
    "name": "赤竜(女)",
    "hp": 135,
    "str": 75,
    "mag": 10,
    "skl": 65,
    "spd": 65,
    "lck": 30,
    "def": 80,
    "res": 65
   },
   {
    "name": "赤竜(男)",
    "hp": 145,
    "str": 80,
    "mag": 10,
    "skl": 70,
    "spd": 70,
    "lck": 30,
    "def": 80,
    "res": 55
   },
   {
    "name": "重歩兵",
    "hp": 75,
    "str": 50,
    "mag": 20,
    "skl": 45,
    "spd": 30,
    "lck": 35,
    "def": 60,
    "res": 35,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "魔道士(通常・女)",
    "hp": 60,
    "str": 15,
    "mag": 65,
    "skl": 50,
    "spd": 55,
    "lck": 30,
    "def": 25,
    "res": 55,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "魔道士(通常・男)",
    "hp": 60,
    "str": 20,
    "mag": 65,
    "skl": 50,
    "spd": 50,
    "lck": 30,
    "def": 30,
    "res": 50,
    "note96": "v1.9.6:魔防の成長率-10%・幸運+10%(ガトー指示)"
   },
   {
    "name": "魔道士(炎特化・男)",
    "hp": 55,
    "str": 5,
    "mag": 65,
    "skl": 40,
    "spd": 35,
    "lck": 30,
    "def": 5,
    "res": 30,
    "note96": "v1.9.6:幸運の成長率+10%(ガトー指示)",
    "note207": "v2.0.7:魔力の成長率+10%(ガトー指示)"
   },
   {
    "name": "鳥翼族(ネサラ)",
    "hp": 110,
    "str": 45,
    "mag": 15,
    "skl": 75,
    "spd": 80,
    "lck": 30,
    "def": 60,
    "res": 65
   },
   {
    "name": "鳥翼族(ティバーン)",
    "hp": 140,
    "str": 70,
    "mag": 10,
    "skl": 80,
    "spd": 75,
    "lck": 30,
    "def": 60,
    "res": 60
   },
   {
    "name": "鳥翼族(女)",
    "hp": 100,
    "str": 20,
    "mag": 15,
    "skl": 15,
    "spd": 70,
    "lck": 40,
    "def": 10,
    "res": 80
   },
   {
    "name": "鳥翼族(男)",
    "hp": 100,
    "str": 20,
    "mag": 15,
    "skl": 15,
    "spd": 70,
    "lck": 40,
    "def": 10,
    "res": 80
   },
   {
    "name": "鳥翼族(カラス)",
    "hp": 110,
    "str": 55,
    "mag": 15,
    "skl": 60,
    "spd": 80,
    "lck": 30,
    "def": 35,
    "res": 30,
    "note96": "v1.9.6:魔防の成長率-5%・幸運+5%(ガトー指示。猫・虎・タカ・カラス)"
   },
   {
    "name": "鳥翼族(タカ)",
    "hp": 120,
    "str": 55,
    "mag": 10,
    "skl": 70,
    "spd": 65,
    "lck": 35,
    "def": 45,
    "res": 30,
    "note96": "v1.9.6:魔防の成長率-5%・幸運+5%(ガトー指示。猫・虎・タカ・カラス)"
   }
  ]
 },
 "classesCon": {
  "comment": "体格(con)の仮データ。蒼炎の軌跡の職業データ(スクリーンショット)に体格の列がなかったため、職業の系統からAIが仮に設定した値。現在はスキル『鳴動』の判定にのみ使用。ガトー確認待ち。 ラグズ(猫・虎・タカ・カラス・赤竜)の値もv1.2.0で仮に追加。",
  "status": "provisional",
  "classes": {
   "アクスナイト(女)": 9,
   "アクスナイト(男)": 11,
   "アーチャー": 7,
   "クレリック": 5,
   "シーフ": 6,
   "ソルジャー(女)": 6,
   "ソルジャー(男)": 8,
   "ソードナイト(女)": 8,
   "ソードナイト(男)": 10,
   "ドラゴンナイト(女)": 9,
   "ドラゴンナイト(男)": 11,
   "ペガサスナイト": 5,
   "ボウナイト(女)": 8,
   "ボウナイト(男)": 10,
   "ランスナイト(女)": 8,
   "ランスナイト(男)": 10,
   "レンジャー": 9,
   "剣士(女)": 5,
   "剣士(男)": 7,
   "戦士": 11,
   "神官": 6,
   "重歩兵": 13,
   "魔道士(炎特化・男)": 6,
   "魔道士(通常・女)": 5,
   "魔道士(通常・男)": 6,
   "バンデット": 12,
   "猫(女)": 7,
   "猫(男)": 8,
   "虎": 10,
   "タカ": 9,
   "カラス": 7,
   "赤竜(女)": 14,
   "赤竜(男)": 16
  }
 },
 "classWeaponTypes": {
  "comment": "下級職プール(classes_base.json)の各クラスが使用する武器カテゴリ(data/weapons_*.json のcategoryと対応)。スクレイピングしたデータには存在せず、クラス名から筆者(Claude)が推測した案。ガトーの確認・修正が必要。武器LV(weaponLv)の概念は今回のゲームでは使用しないため、各クラスは対応カテゴリの非専用(exclusive:false)武器すべてが抽選対象。",
  "status": "draft - 要確認",
  "classWeaponTypes": [
   {
    "class": "アクスナイト(女)",
    "weaponCategories": [
     "axe"
    ]
   },
   {
    "class": "アクスナイト(男)",
    "weaponCategories": [
     "axe"
    ]
   },
   {
    "class": "アーチャー",
    "weaponCategories": [
     "bow"
    ]
   },
   {
    "class": "クレリック",
    "weaponCategories": [
     "light"
    ],
    "note": "本来は杖専用。ハウスルールで光魔法攻撃可とした件に対応"
   },
   {
    "class": "シーフ",
    "weaponCategories": [
     "knife"
    ]
   },
   {
    "class": "ソルジャー(女)",
    "weaponCategories": [
     "lance"
    ]
   },
   {
    "class": "ソルジャー(男)",
    "weaponCategories": [
     "lance"
    ]
   },
   {
    "class": "ソードナイト(女)",
    "weaponCategories": [
     "sword"
    ]
   },
   {
    "class": "ソードナイト(男)",
    "weaponCategories": [
     "sword"
    ]
   },
   {
    "class": "ドラゴンナイト(女)",
    "weaponCategories": [
     "axe"
    ],
    "note": "v1.8.0:斧に変更(ガトー指示。戦闘アニメも斧)"
   },
   {
    "class": "ドラゴンナイト(男)",
    "weaponCategories": [
     "axe"
    ],
    "note": "v1.8.0:斧に変更(ガトー指示。戦闘アニメも斧)"
   },
   {
    "class": "ペガサスナイト",
    "weaponCategories": [
     "lance"
    ]
   },
   {
    "class": "ボウナイト(女)",
    "weaponCategories": [
     "bow"
    ]
   },
   {
    "class": "ボウナイト(男)",
    "weaponCategories": [
     "bow"
    ]
   },
   {
    "class": "ランスナイト(女)",
    "weaponCategories": [
     "lance"
    ]
   },
   {
    "class": "ランスナイト(男)",
    "weaponCategories": [
     "lance"
    ]
   },
   {
    "class": "レンジャー",
    "weaponCategories": [
     "sword"
    ],
    "note": "アイクは剣使用と記憶しているが要確認"
   },
   {
    "class": "剣士(女)",
    "weaponCategories": [
     "sword"
    ]
   },
   {
    "class": "剣士(男)",
    "weaponCategories": [
     "sword"
    ]
   },
   {
    "class": "戦士",
    "weaponCategories": [
     "axe"
    ]
   },
   {
    "class": "神官",
    "weaponCategories": [
     "light"
    ],
    "note": "本来は杖専用。クレリックと同じハウスルール適用"
   },
   {
    "class": "重歩兵",
    "weaponCategories": [
     "lance"
    ],
    "note": "重装歩兵は槍使用と推測"
   },
   {
    "class": "魔道士(炎特化・男)",
    "weaponCategories": [
     "flame"
    ]
   },
   {
    "class": "魔道士(通常・女)",
    "weaponCategories": [
     "flame",
     "thunder",
     "wind"
    ],
    "note": "炎・雷・風すべて使用可能(ガトー確認済み)"
   },
   {
    "class": "魔道士(通常・男)",
    "weaponCategories": [
     "flame",
     "thunder",
     "wind"
    ],
    "note": "炎・雷・風すべて使用可能(ガトー確認済み)"
   },
   {
    "class": "バンデット",
    "weaponCategories": [
     "axe"
    ]
   }
  ]
 },
 "skills": {
  "comment": "出典: 蒼炎の軌跡スキルデータ(ガトー提供、2026-11-01時点で転記)。全30種のうち、本ゲームの仕様(1vs1・隣接ユニット/地形効果/支援効果なし・武器耐久なし・専用武器なし)では再現不可能、または機能しない以下5種は削除した。 v1.3.4:削除していた能力勝負・地の祝福・空の祝福・女神の加護・武器破壊を、ガトー指示で効果を変えて追加。狙撃の睡眠を復活。衝撃・咆哮・護り手を新規追加。 v1.4.5:ぶちかまし・エリート・大器晩成(抽選あり)、俊足(兵種スキル)を追加。 v1.6.3:大盾・挑発・影・援軍・再行動・手加減(抽選あり)、必殺+10(バーサーカーの兵種スキル)を追加。 v1.6.4:衝撃(麻痺)・地の祝福・挑発・影・陽光・能力勝負・手加減・援軍・キャンセルを変更(ガトー指示)。 v1.6.5:挑発・大器晩成・狙撃(奥義)を変更、兵種スキル 必殺+5(表示用)・盗む を追加(ガトー指示)。 v1.6.7:援軍を変更(ガトー指示)。 v1.9.4:オリジナルスキル 属性吸収・守護方陣・精神統一 を追加(ガトー指示)。 v2.0.3:オリジナルスキル 迅雷・雌伏・錬金・検閲・死線 を追加、大器晩成にアーケードの成長率+10%(ガトー指示)。 v2.0.6:検閲を分身に置きかえ(ガトー指示)。 v2.0.8:迅雷・雌伏・落石・転写・慧眼・衝撃を変更(ガトー指示)。 v2.1.1:オリジナルスキル 幽体・天の恵み を追加、死線・精神攻撃・属性吸収・盗む・一発屋・女神の加護を変更(ガトー指示)。",
  "removed": [],
  "modified": [],
  "skills": [
   {
    "name": "回復",
    "capacity": 15,
    "description": "戦闘の終わりに、HPの10%を回復します"
   },
   {
    "name": "勇将",
    "capacity": 10,
    "description": "HPが半分になった時、力・技・速さが1.3倍上がります(アイクモードは1.5倍)",
    "note96": "v1.9.6:1.5倍 → 1.3倍。アイクモードは原作と同じ1.5倍(ガトー指示)"
   },
   {
    "name": "気分屋",
    "capacity": 5,
    "description": "バイオリズムの効果が普通の倍になります。好調のときは属性の補正も倍になります",
    "note": "v1.4.3:好調のとき、属性の補正(攻撃・防御・命中・回避)も倍"
   },
   {
    "name": "安定",
    "capacity": 5,
    "description": "自分の補正のマイナス(不調・3すくみ不利・相手のスキルや武器による低下)を受けず、相手の追撃も受けません",
    "note": "v1.3.4:説明文を実際の効果(不調→普通)に合わせて修正。v1.4.3:マイナスの補正をすべて受けない(不調・3すくみ不利・恐怖・咆哮・相手の攻速-2)+相手の追撃を受けない。v1.4.4:手斧・手槍系の速さ-1も受けない"
   },
   {
    "name": "待ち伏せ",
    "capacity": 10,
    "description": "毎ラウンド、常に先攻を取ります。敵も持っている場合は、先攻後攻をランダムに振り分けます。"
   },
   {
    "name": "見切り",
    "capacity": 15,
    "description": "敵のスキルを無効にします",
    "note207": "v2.0.7:相手の『慧眼』は見切りの影響を受けない"
   },
   {
    "name": "怒り",
    "capacity": 10,
    "description": "HPが半分になった時、必殺が出やすくなります"
   },
   {
    "name": "キャンセル",
    "capacity": 10,
    "description": "攻撃が当たってダメージを与えたとき技の確率で、そのラウンドの相手の攻撃(追撃も)をすべて無効にします(連続攻撃は1撃ごとに判定。次のラウンドには持ちこさない)",
    "note": "v1.6.4:流星・連続・天空などの連続攻撃のときも、1撃ごとに発動するかを決める(ガトー指示)。v1.9.1:攻撃した1撃ごとに判定し、発動した回数だけ相手の攻撃を無効にする(2回分まで)→ v1.9.2:連続で発動しても無効にできるのは1回だけ(重ならない。config.js cancelMax)(ガトー指示) v1.9.3:攻撃が当たってダメージを与えたときだけ判定(外れたら発動しない)(ガトー指示)"
   },
   {
    "name": "翼の守護",
    "capacity": 20,
    "description": "技の確率で、相手の攻撃を無効にし、化身ゲージ+5",
    "onlyClasses": [
     "タカ",
     "カラス"
    ],
    "note": "v1.6.3:抽選で付くのはタカ・カラスだけ(ガトー指示)。v1.8.5:大盾はベオク専用になった v1.8.6:奥義に(ガトー指示)",
    "note96": "v1.9.6:防いだときに化身ゲージ+5(化身中も+5。20まで)(ガトー指示)"
   },
   {
    "name": "祈り",
    "capacity": 5,
    "description": "当たればHPが0となる攻撃を受けた時、受けるダメージを半分にします"
   },
   {
    "name": "太陽",
    "capacity": 20,
    "description": "技の確率で、攻撃の前に発動し、相手に与えたダメージ分、自分が回復します",
    "note": "v1.6.3:発動を攻撃の前に(ガトー指示。天空の太陽の一撃と同じ形)。外れたら回復しない"
   },
   {
    "name": "月光",
    "capacity": 20,
    "description": "技の確率で、相手の防御を半分にします"
   },
   {
    "name": "流星",
    "capacity": 20,
    "description": "技の確率で、ダメージ半分の攻撃を5回連続で行います"
   },
   {
    "name": "連続",
    "capacity": 10,
    "description": "技の確率で、2回連続攻撃します"
   },
   {
    "name": "瞬殺",
    "capacity": 20,
    "description": "技÷2の確率で敵を一撃で倒します。特定の敵にはききません",
    "implementationNote": "「特定の敵」の基準は本ゲームにボス的存在がないため実装時に別途定義する(例:特殊な除外フラグを持つキャラのみ無効、など)"
   },
   {
    "name": "狙撃",
    "capacity": 20,
    "description": "命中率が倍になり、攻撃が当たったとき技÷2の確率で相手を眠らせます",
    "note": "v1.3.4:睡眠を付与。攻撃が当たったとき技÷2の確率。眠った相手は攻撃できず回避0。眠ったラウンドは数えず、次のラウンドから2ラウンド数えて、2ラウンド目の終了時に目覚める v1.4.5:説明文を技÷2に v1.6.5:奥義に変更(ガトー指示)",
    "onlyClasses": [
     "アーチャー",
     "スナイパー",
     "ボウナイト",
     "パラディン(弓・男)",
     "パラディン(弓・女)",
     "魔道士",
     "賢者"
    ],
    "note96": "v1.9.6:アーチャー・スナイパー・ボウナイト(上級職のパラディン(弓)も)・魔道士系(魔道士・賢者)だけ(ガトー指示。ボウナイトは追加の指示)"
   },
   {
    "name": "カウンター",
    "capacity": 10,
    "description": "ダメージを受けた時、技の確率でそのダメージと同じだけ相手に与えます",
    "note": "v1.4.3:半分→75%",
    "note218": "v2.1.8:75% → 100%(ガトー指示)"
   },
   {
    "name": "鳴動",
    "capacity": 20,
    "description": "体格が相手以上のとき、自分の体格の数値を攻撃力に足します",
    "note": "v1.6.3:技の確率 → 体格が相手以上なら必ず(ガトー指示)。戦闘予測の威力にも入る"
   },
   {
    "name": "恐怖",
    "capacity": 10,
    "description": "相手の命中・必殺・回避を-10下げます",
    "note": "v1.8.6:相手の回避-10を追加(ガトー指示)"
   },
   {
    "name": "一発屋",
    "capacity": 10,
    "description": "命中率が下がりますが(80%以下は半分、それより上は-50%)、当たれば必ず必殺になります",
    "note": "v1.3.4:最終的な命中率(回避を引いた後)を半分、必殺値+40。v1.4.3:必殺+40→必ず必殺(必殺が出ない武器・女神の加護・護り手の相手には必殺にならない) v1.8.6:最終命中率が80%以下なら半分、80%を超えていれば-50(100%を超える分も数えてから-50)(ガトー指示)",
    "note211": "v2.1.1:バトル準備で ON/OFF を切り替えられる(最初は ON。ガトー指示)"
   },
   {
    "name": "疾風の刃",
    "capacity": 20,
    "description": "技の確率で発動し、その攻撃は守備ではなく魔防で計算し、飛行系に特効になります",
    "notMagic": true,
    "note": "v1.3.4:技の確率で追加の魔法攻撃(ウインドと同効果) v1.8.6:効果を変更(ガトー指示)。追加の攻撃ではなく、発動した攻撃が相手の魔防で計算され、飛行系に特効になる。奥義に。魔法を使うキャラ(魔道士・クレリック・神官)には抽選で出ない"
   },
   {
    "name": "天空",
    "capacity": 20,
    "description": "技の確率で、スキル「太陽」と「月光」の2回攻撃を行います",
    "implementationNote": "「太陽」「月光」それぞれの効果を内包する複合スキル"
   },
   {
    "name": "千里眼",
    "capacity": 0,
    "description": "命中+20・必殺+5。攻撃が当たったとき化身ゲージ+2(ラグズ専用)",
    "note218": "v2.1.8:ラグズ専用に。必殺+5・当てたとき化身ゲージ+2を追加(ガトー指示)。ベオクが持っていても働かない",
    "raceOnly": "ラグズ"
   },
   {
    "name": "順風耳",
    "capacity": 0,
    "description": "回避+20・必殺回避+5。攻撃をかわしたとき化身ゲージ+4(ラグズ専用)",
    "note218": "v2.1.8:ラグズ専用に。必殺回避+5・かわしたとき化身ゲージ+4を追加(ガトー指示)。ベオクが持っていても働かない",
    "raceOnly": "ラグズ"
   },
   {
    "name": "陽光",
    "capacity": 20,
    "description": "一定の確率で、相手の魔法への防御を半分にし、与えたダメージの半分を自分が回復します",
    "magicOnly": true,
    "note": "v1.3.4:魔法系(魔法・魔力依存の武器を使う)ユニットにしか抽選で出ない v1.6.4:与えたダメージの半分を回復(ガトー指示)"
   },
   {
    "name": "能力勝負",
    "capacity": 10,
    "description": "お互いの支援、地形効果、スキル、バイオリズム、属性を無効化して戦います。相手が見切りを持っていると相殺されます",
    "note": "v1.3.4追加。支援・地形はこのゲームにないため、実際はお互いのスキル(武器スキル含む)とバイオリズムを無効化。相手の『見切り』には無効にされる v1.6.4:属性(攻撃・防御・命中・回避の補正)も無効に。相手の見切りとは相殺(どちらも働かず、ほかのスキルはお互いに働く)(ガトー指示)"
   },
   {
    "name": "衝撃",
    "capacity": 20,
    "description": "技の確率で、自分の速さの値(8まで)を攻撃力に加えて攻撃します。当たると幸運の確率で相手を麻痺させます(そのラウンドの終わりまで、相手のすべてのスキルが働かない)",
    "note": "v1.3.4追加(奥義・効果はAI考案)。v1.4.3:守備→速さの値を加える(ガトー指示) v1.6.4:追加効果の麻痺(ガトー指示)。麻痺したラウンドは数えず、次のラウンドの終わりに治る。兵種スキルは働く v1.9.3:麻痺の確率 幸運÷2 → 幸運(ガトー指示) v2.0.0:麻痺はかかったラウンドの終わりまで、兵種スキルも含むすべてのスキルを無効(ガトー指示)",
    "note207": "v2.0.7:攻撃に乗せる速さは15まで(ガトー指示)",
    "note208": "v2.0.8:攻撃に乗せる速さは10まで(ガトー指示)",
    "note218": "v2.1.8:攻撃に乗せる速さは8まで(ガトー指示)"
   },
   {
    "name": "地の祝福",
    "capacity": 20,
    "description": "状態異常を受けません。ラウンド開始時、戦闘中に下がった能力を元に戻します",
    "note": "v1.3.4追加(奥義)。ポイズン・燃焼・睡眠を治す。継続ダメージより先に治る v1.5.0:状態異常に加えて、咆哮・手斧手槍の速さ-1など戦闘中に下がった能力も0に戻す(ガトー指示) v1.6.4:状態異常(ポイズン・燃焼・睡眠・麻痺)をそもそも受けない。ラウンド開始時に下がった能力を戻す(ガトー指示)"
   },
   {
    "name": "空の祝福",
    "capacity": 20,
    "description": "戦闘の終わりに、自分のHPを20%回復します",
    "note": "v1.3.4追加(奥義) v1.7.4:ラウンド開始時 → 戦闘の終わり(ラウンドの終わり。回復と同じ)(ガトー指示)"
   },
   {
    "name": "咆哮",
    "capacity": 20,
    "description": "ラウンド開始時、技の確率で吠え、相手の力・魔力・速さを下げ、麻痺させます(そのラウンドの終わりまで、相手のすべてのスキルが働かない)",
    "note": "v1.3.4追加(奥義・効果はAI考案)。1回につき-3、戦闘終了まで続き、重ねがけは2回(-6)まで",
    "note96": "v1.9.6:相手を麻痺(衝撃と同じ。次のラウンドの終わりまでスキルが働かない。地の祝福は受けない)を追加(ガトー指示)"
   },
   {
    "name": "女神の加護",
    "capacity": 30,
    "description": "ほとんどの攻撃を無効化する。特効を受けず、相手の必殺も無効(『怒り』で上がった必殺は無効にできない)",
    "rare": true,
    "weight": 0.15,
    "note": "v1.3.4追加。受けるダメージをすべて0にし、相手の必殺を無効にする。エタルド・ラグネル、王族のラグズ(獅子・ティバーン・ネサラ)、赤竜は対象外。抽選ではめったに出ない(約0.5%) v1.9.3:特効を受けない・相手の必殺を無効(怒りの必殺+50は残る。原作準拠)を追加。エタルド・ラグネルなど対象外の相手にも、この2つは効く。エンブラの加護を廃止し、漆黒の騎士はこのスキルに(ガトー指示)",
    "note211": "v2.1.1:相手の『見切り』の影響を受けない(慧眼と同じ。ガトー指示。説明文には書かない)"
   },
   {
    "name": "武器破壊",
    "capacity": 15,
    "description": "攻撃が当たったとき、技÷2の確率で相手の武器の威力を半分にし、効果を無効にします(ラグズの武器は対象外)",
    "note": "v1.3.4追加。攻撃が当たったとき技÷2の確率で発動し、戦闘終了まで続く。威力0・効果(特効・必殺+・能力値+・回避+・2回攻撃・吸収・状態異常・先攻・武器スキル)なし v1.4.5:説明文を技÷2に(発動率は v1.3.4 から技÷2) v1.6.3:威力0→威力半分(切り捨て)(ガトー指示)"
   },
   {
    "name": "護り手",
    "capacity": 10,
    "description": "特効を受けず、相手の必殺・瞬殺、デビルアクスの暴発を受けません",
    "note": "v1.3.4追加。『恐怖』『咆哮』などによる能力・命中・必殺の低下を受けない。v1.4.3:相手の必殺を無効(必殺率0)、瞬殺を受けない、自分のデビルアクスが暴発しない、一発屋の命中半減なし、相手の攻速-2を受けない。v1.4.4:手斧・手槍系の速さ-1を受けない v1.9.3:『能力が下がらない』効果を削除し、自分への特効を無効に(必殺・瞬殺・デビルアクスはそのまま)(ガトー指示)"
   },
   {
    "name": "ぶちかまし",
    "capacity": 15,
    "description": "攻撃が当たったとき、体格×1.5の確率で、そのあとに体格の数値のダメージを追加で与え、相手を混乱させます(1ラウンドの間、50%の確率で自分へのダメージを相手自身が受ける)",
    "note": "v1.4.5追加(ガトー指示)。必殺の3倍はかからない(追加分はそのまま足す) v1.5.0:通常の攻撃のダメージに足すのではなく、攻撃のあとに別の一撃として体格分のダメージ(守備・必殺は関係なし)(ガトー指示)",
    "note218": "v2.1.8:追加効果で混乱(杖の混乱と同じ)(ガトー指示)"
   },
   {
    "name": "エリート",
    "capacity": 20,
    "description": "ラウンドの始めに幸運の確率で、上級職(Lv1)にクラスチェンジして戦います。能力値は引き継ぎ、上級職の基本値の差の分だけ上がります。アーケード(アイクモードも)では成長率がすべて+10%。ふつうのアーケードでは、イナ戦まではクラスチェンジしません",
    "beorcOnly": true,
    "note": "v1.4.5追加(ガトー指示)。ベオク専用(ラグズは抽選に出ない)。上がり幅=上級職の基本値−今の職業の基本値、上限は上級職の上限",
    "note96": "v1.9.6:開幕に必ず → ラウンドの始めごとに幸運の確率(1回だけ)。アーケード(ふつう・3on3)ではレベルアップ+1回・成長率+10%(ガトー指示)。同日の下方でLv+1は削除、ふつう・3on3のアーケードではイナ戦(EXTRA)までクラスチェンジしない(アイクモードは対象外)"
   },
   {
    "name": "大器晩成",
    "capacity": 15,
    "description": "5ラウンド目以降、体格以外の全ての能力値が+5されます。アーケード(アイクモードも)では成長率がすべて+10%",
    "note": "v1.4.5追加(ガトー指示)。4ラウンド目の開始時に発動。HPは最大HPと今のHPが+5 v1.6.3:+3→+5(ガトー指示) v1.6.5:4ラウンド目→5ラウンド目から(ガトー指示)",
    "note203": "v2.0.3:アーケードの成長率+10%を追加(エリートと同じ。ガトー指示)",
    "note215": "v2.1.5:アイクモードでも成長率+10%(エリートも。ガトー指示)"
   },
   {
    "name": "俊足",
    "capacity": 0,
    "description": "回避+20・速さ+3",
    "classOnly": true,
    "note": "v1.4.5追加。魔道士(炎特化・男)の兵種スキル(抽選には出ない)。回避+20は補正に表示 v1.6.3:速さ+3も補正(回避・攻速)に表示"
   },
   {
    "name": "大盾",
    "capacity": 20,
    "description": "技の確率で、相手の攻撃を無効にします(翼の守護と同じ効果)",
    "raceOnly": "ベオク",
    "note": "v1.6.3追加(ガトー指示)。抽選で付くのは、タカ・カラス以外のラグズだけ(ベオクには付かない) v1.8.5:ベオク専用に変更。ラグズには抽選で出ない(ガトー指示)"
   },
   {
    "name": "挑発",
    "capacity": 10,
    "description": "相手の命中-10・攻速-2、相手の必殺+5。自分の奥義の発動率+15%",
    "note": "v1.6.3追加(ガトー指示)。護り手・安定の相手には効かない v1.6.4:命中-10・必殺+5・奥義(流星・太陽・月光・天空・瞬殺・陽光・衝撃・咆哮)の発動率+15(ガトー指示)。幸運-5は廃止。必殺+5は自分の必殺と解釈 v1.6.5:必殺+5は自分ではなく相手に(ガトー指示) v1.8.4:相手の攻速-3を追加(ガトー指示。命中-10と同じく護り手・安定の相手には効かない) v1.9.0:攻速-3→-2(ガトー指示)"
   },
   {
    "name": "影",
    "capacity": 10,
    "description": "25%の確率で、相手は見失い、攻撃が外れます。相手の必殺-5",
    "note": "v1.7.4:15%→25%、相手の必殺-5(ガトー指示) v1.6.3追加(ガトー指示)。相手の攻撃1回ごとに10% v1.6.4:回避+10を廃止し、相手の攻撃1回ごとに15%で外れる(ガトー指示)"
   },
   {
    "name": "援軍",
    "capacity": 20,
    "description": "開幕にペガサスナイト(Lv15・手槍。相手がLv15より低ければ相手のレベル)が参戦し、代わりに戦います。やられたら自分が戦いますが、そのラウンドは攻撃できません。まれにファルコンナイト(ぎんの槍)",
    "note": "v1.6.3追加(ガトー指示)。援軍の能力値はランダム。援軍が倒れたら、次のラウンドから自分が戦う v1.6.4:ペガサスナイトLv10→15、ファルコンナイト5%→8%(説明は「まれに」)。援軍が戦っている間も、自分の化身ゲージ・回復・大器晩成などは見えないところで進む(ガトー指示) v1.6.7:ファルコンナイト8%→12%、ペガサスナイトLv20からクラスチェンジした強さ。援軍が倒れたら、その場で自分に交代してそのラウンドの残りの攻撃を行う(ガトー指示)",
    "note96": "v1.9.6:援軍がやられたラウンドは、交代した自分は攻撃に加われない(ガトー指示)"
   },
   {
    "name": "再行動",
    "capacity": 20,
    "description": "ラウンドの最後に、幸運の確率で自分だけもう一度攻撃します(追撃も含む)",
    "note": "v1.6.3追加(ガトー指示)。1ラウンドに1回まで"
   },
   {
    "name": "手加減",
    "capacity": 10,
    "description": "HP・技・速さ+4。ただし相手を倒すダメージのとき、1度だけHPを1残します。バトル準備のスイッチでON/OFFできます",
    "note": "v1.6.3追加(ガトー指示)。HPは最大HPと今のHPが+3 v1.6.4:HP・技・速さ+5に変更、ほかの能力値は上がらない(ガトー指示)",
    "note96": "v1.9.6:+5 → +3。バトル準備のスイッチ(最初はON)をOFFにすると、その戦いでは働かない(ガトー指示)"
   },
   {
    "name": "必殺+5",
    "capacity": 0,
    "description": "必殺+5",
    "classOnly": true,
    "note": "v1.6.5:データ集に出るように追加(効果は v1.3.4 から config.js classCritBonus)。剣士・ソードマスター・アーチャー・スナイパーの兵種スキル(抽選には出ない)"
   },
   {
    "name": "必殺+10",
    "capacity": 0,
    "description": "必殺+10",
    "classOnly": true,
    "note": "v1.6.3追加。バーサーカーの兵種スキル(抽選には出ない)"
   },
   {
    "name": "命中+10",
    "capacity": 0,
    "description": "命中+10",
    "classOnly": true,
    "note": "v1.9.6追加。アーチャー・スナイパーの兵種スキル(前の必殺+5から変更。ガトー指示)"
   },
   {
    "name": "盗む",
    "capacity": 0,
    "description": "攻撃が当たったとき、(幸運+技)÷2の確率で盗む。傷薬(HP10回復・70%)、特効薬(HP全回復・15%)、ドーピングアイテム(力・技・幸運・守備のどれか+2・15%)",
    "classOnly": true,
    "note": "v1.6.5追加(ガトー指示)。シーフ・アサシンの兵種スキル(抽選には出ない)。能力の+2は戦闘中ずっと続き、重なる",
    "note211": "v2.1.1:相手より速さが4以上高いとラウンドの終わりに幸運% → 攻撃が当たったときに(幸運+技)÷2%(ガトー指示。速さの条件はなくした)"
   },
   {
    "name": "スキル+10",
    "capacity": 0,
    "description": "スキルの発動率+10%・技+3",
    "classOnly": true,
    "note": "v1.8.6追加(ガトー指示)。ソルジャー・ハルバーディアの兵種スキル(抽選には出ない)。自分のスキル(武器スキルも)の最終的な発動率+10%",
    "note218": "v2.1.8:技+3を追加(ガトー指示)"
   },
   {
    "name": "HP+5",
    "capacity": 0,
    "description": "最大HP+5",
    "classOnly": true,
    "note": "v1.8.6追加(ガトー指示)。戦士・ウォーリアの兵種スキル(抽選には出ない)"
   },
   {
    "name": "杖",
    "capacity": 0,
    "description": "ラウンドの終わりに、幸運の確率で杖を使う。睡眠・麻痺・混乱・状態異常回復・沈黙・HP回復(10+魔力)のどれか。混乱:1ラウンドの間、50%の確率で神官に与えるダメージを自分が受ける。沈黙:3ラウンドの間、魔法で攻撃できない",
    "classOnly": true,
    "note": "v1.8.6追加(ガトー指示)。神官・司祭(男)の兵種スキル(抽選には出ない)。v1.9.0:ワルキューレ、v1.9.3:クレリック・賢者にも(ガトー指示)。v2.0.9:賢者専用に(司祭・ワルキューレは『聖職者』。ガトー指示)。効果は、そのとき意味のあるもの(状態異常回復は自分が状態異常のとき、沈黙は相手が魔法を使うとき、HP回復は減っているとき)から同じ確率で1つ。睡眠・麻痺・混乱・沈黙は『地の祝福』で防がれる"
   },
   {
    "name": "聖職者",
    "capacity": 0,
    "classOnly": true,
    "description": "『安定』のマイナスの補正を受けない効果と『杖』の効果。杖の発動率+20%。幸運の確率で相手の追撃を受けない",
    "note": "v2.0.7追加(ガトー指示)。v2.0.9:司祭(男)・ワルキューレにも(ガトー指示)。クレリック・神官の兵種スキル(『杖』の代わり。エリートでクラスチェンジしても持ち続ける)。安定の効果は「マイナスの補正(不調・3すくみ不利・咆哮など)を受けない」部分だけにした(追撃を受けないのは幸運の確率の方。自分で決めた)。見切りでは消えない・麻痺の間は働かない"
   },
   {
    "name": "属性吸収",
    "capacity": 15,
    "original": true,
    "priority": 1,
    "description": "開幕に発動し、相手の属性の補正を無効にして、その補正を自分が得ます(相性で無効のときも得ます)。お互いが持っているときは、お互いの属性が無効になります",
    "note": "v1.9.4追加(ガトー指示・オリジナルスキル)。吸収した属性の補正は相性を見ずに足す(自分の属性は今までどおり相性を見る)。お互いが持っているときは相殺(どちらも働かない)。見切り・能力勝負で無効。優先度=開幕に発動する順(大きいほど先)。説明文はほかのスキルの長さ・言い回しにそろえ(ガトー指示)、優先度はデータ集の札(優先度+N)で出す",
    "note211": "v2.1.1:お互いが持っているときは相殺(どちらも働かない) → お互いの本来の属性の補正だけが無効(吸収はしない)(ガトー指示)"
   },
   {
    "name": "守護方陣",
    "capacity": 20,
    "original": true,
    "priority": 2,
    "description": "開幕に発動し、味方に地形効果(防御+2・回避+10・ラウンドの終わりにHP10%回復)が付きます。勝敗が付くまで続きます",
    "note": "v1.9.4追加(ガトー指示・オリジナルスキル)。援軍・3on3の控えの味方にも付き、発動したキャラが倒れても残る。能力勝負は地形効果も無効(見切りの相手には発動しない)。発動前の戦闘予測にも入る。説明文はほかのスキルの長さ・言い回しにそろえ(ガトー指示)、優先度はデータ集の札(優先度+N)で出す",
    "note218": "v2.1.8:防御+1 → +2(ガトー指示)"
   },
   {
    "name": "精神統一",
    "capacity": 15,
    "original": true,
    "description": "ラウンドの終わりにHPを3回復し、体格以外のランダムな2つの能力値が+1されます",
    "note": "v1.9.4追加(ガトー指示・オリジナルスキル)。HP・力・魔力・技・速さ・幸運・守備・魔防から違う2つ(HPは最大HPと今のHPに+1)。戦闘中ずっと(地の祝福・安定でも消えない)。説明文はほかのスキルの長さ・言い回しにそろえ(ガトー指示)、優先度はデータ集の札(優先度+N)で出す"
   },
   {
    "name": "迅雷",
    "capacity": 20,
    "original": true,
    "description": "1ラウンド目は、攻速に関わらず必ず追撃できます(相手の『安定』では追撃できません)",
    "note": "v2.0.3追加(ガトー指示・オリジナルスキル)。攻速の差を見ずに追撃する。相手の安定・見切り・能力勝負・麻痺では働かない",
    "note208": "v2.0.8:1・2ラウンド目 → 1ラウンド目だけ(ガトー指示)"
   },
   {
    "name": "雌伏",
    "capacity": 15,
    "original": true,
    "description": "開幕に必ず発動し、そのラウンドは攻撃せず力を溜めます。次のラウンドの最初の一撃は必中で、ダメージが2.5倍になります(1回だけ。麻痺すると消えます)",
    "note": "v2.0.3追加(ガトー指示・オリジナルスキル)。新しい戦い方のスキル案『溜め』を名前を変えて採用。相手の攻撃は受ける。追撃・再行動もしない。2.5倍は必殺と重なる。影・大盾・翼の守護・キャンセルでは防がれる(溜めた力はその一撃で使い切る)",
    "note208": "v2.0.8:発動率 技÷2 → 技%(ガトー指示)",
    "note218": "v2.1.8:ラウンドの始めに技の確率 → 開幕に必ず発動(1回だけ)(ガトー指示)"
   },
   {
    "name": "錬金",
    "capacity": 10,
    "original": true,
    "raceOnly": "ベオク",
    "description": "開幕に必ず発動し、装備している★4以下の武器を錬成武器にします(数値はランダム。専用武器・錬成済みの武器は対象外)",
    "note": "v2.0.3追加(ガトー指示・オリジナルスキル)。錬成の数値はキャラ作成の錬成と同じ範囲(威力0〜5・命中0〜25・必殺0〜10・重さ0〜-5、すべて0は引き直し)。その戦闘の間だけ",
    "note218": "v2.1.8:ラウンドの始めに幸運の確率 → 開幕に必ず発動(ガトー指示)"
   },
   {
    "name": "分身",
    "capacity": 15,
    "original": true,
    "description": "開幕に自分のHPを半分にして、同じ能力値・武器の分身(スキルなし)を出し、代わりに戦わせます。その間も本体のスキルは裏で働きます。分身がやられたら自分が戦いますが、そのラウンドは攻撃できません",
    "note": "v2.0.6追加(ガトー指示・オリジナルスキル。v2.0.3の『検閲』と置きかえ)。分身のHPは今のHPの半分(切り捨て)、本体に残り。開幕に必ず発動・1試合1回(HP1では出せない。援軍があれば援軍が先)。分身は兵種の特性・武器の効果・道具はそのまま。裏で働く本体のスキル:咆哮・大器晩成・エリート(ラウンドの始め)、回復・空の祝福・精神統一・マイスキルの回復(ラウンドの終わり)・化身ゲージ。分身が生き残って勝ったら、分身の残りのHPは本体に戻る(最大HPまで)。3on3では援軍と同じく、生きている分身は次のラウンドも代わりに戦う"
   },
   {
    "name": "死線",
    "capacity": 20,
    "original": true,
    "description": "HPが0になる攻撃を受けたとき、一度だけHP1で耐えます。耐えたあとは力・速さ+5、守備・魔防・幸運-5",
    "note": "v2.0.3追加(ガトー指示・オリジナルスキル)。守備・魔防の数値はガトーの指示の文が途中で切れていたので-5とした(要確認)。耐えたあとの増減は戦闘の終わりまで",
    "note211": "v2.1.1:発動したとき幸運-5も(ガトー指示)"
   },
   {
    "name": "落石",
    "capacity": 15,
    "original": true,
    "description": "開幕に発動し、自分に地形効果(防御+1・回避+10)が付きます。ラウンドの終わりに落石が起き、自分か相手、もしくはお互いが10ダメージを受けます(落石でHPが0になることもあります)",
    "note": "v2.0.7追加(ガトー指示・オリジナルスキル)。地形効果は守護方陣と同じ数値で重ならない(回復はなし)。落石の当たり方(自分・相手・お互い)は同じ確率。落石では倒れずHP1残る(自分で決めた)。麻痺の間は落石も地形効果も止まる",
    "priority": 2,
    "note208": "v2.0.8:優先度+2(守護方陣と同じ。開幕に発動する順)(ガトー指示)",
    "note218": "v2.1.8:落石でHPが0になる(前はHP1残る)(ガトー指示)。お互いに当たるときは相手が先で、相手が倒れたら自分には当たらない(自分で決めた)"
   },
   {
    "name": "精神攻撃",
    "capacity": 15,
    "original": true,
    "description": "攻撃を当てたとき、技+魔力の確率で相手にカウンターを1つ付けます。カウンターが3つになると、相手は倒れます",
    "note": "v2.0.7追加(ガトー指示・オリジナルスキル)。攻撃が当たったとき(0ダメージでも)。カウンターは戦闘の終わりまで残る。女神の加護・死線・祈りでは防げない",
    "note211": "v2.1.1:カウンター5つ → 3つ(ガトー指示)"
   },
   {
    "name": "転写",
    "capacity": 15,
    "original": true,
    "description": "バトル準備で選んだ武器の効果(威力・命中・必殺・重さ以外。幸運+3などの能力値も)を、装備している武器に写します",
    "note": "v2.0.7追加(ガトー指示・オリジナルスキル)。写すのは特効・2回攻撃・吸収・状態異常・先攻・必殺+・回避+・武器スキル・速さ-1・命中-・麻痺などの効果。選ばなかったとき(抽選で付いたときなど)は効果の一番多い武器を自動で選ぶ。アーケードの敵には出ない",
    "raceOnly": "ベオク",
    "note208": "v2.0.8:味方専用 → ベオク専用(ガトー指示)。アーケードの敵は武器が1つなので今までどおり持たない",
    "note211": "v2.1.1:能力値の効果(幸運+3など)も写す。バトル準備の選択欄の文字が読めなかったのを直し、使う武器の欄に写した効果を出す(ガトー指示)"
   },
   {
    "name": "呪癒",
    "capacity": 20,
    "original": true,
    "description": "相手の回復を、相手へのダメージか自分の回復に変えます。ラウンドの始めに技の確率で、相手のスキルの1つをランダムに『太陽』に変えます(1回だけ)",
    "note": "v2.0.7追加(ガトー指示・オリジナルスキル)。ダメージか自分の回復かは半々。呪いのダメージでは倒れない(HP1残る。自分で決めた)。太陽に変えるのは相手のスキル(武器スキル・兵種スキル・マイスキルは除く)"
   },
   {
    "name": "慧眼",
    "capacity": 15,
    "original": true,
    "description": "相手の『見切り』の影響を受けません。命中・回避+5(アーケードの敵専用)",
    "note": "v2.0.7追加(ガトー指示・オリジナルスキル)。見切りの相手にも、自分のスキルがすべて働く",
    "arcEnemyOnly": true,
    "note208": "v2.0.8:命中+10 → 命中・回避+5、アーケードの敵専用(ガトー指示)。自分のキャラの抽選・スキル選択・交換には出ない"
   },
   {
    "name": "幽体",
    "capacity": 20,
    "original": true,
    "description": "ラウンドの始めに幸運の確率で、自分と相手のHP・最大HP・スキルを入れ替えます(1回だけ。相手のHPが自分より低いときは発動しません)。戦闘が終わると元に戻ります",
    "note": "v2.1.1追加(ガトー指示・オリジナルスキル)。入れ替えるのは抽選・選んだスキル(武器スキル・兵種スキル・マイスキルは入れ替えない)。戦闘の終わりに最大HPとスキルは元に戻し、HPはそのとき残っている分(最大HPまで)。援軍・分身が戦っているときは発動しない(自分で決めた)"
   },
   {
    "name": "天の恵み",
    "capacity": 20,
    "original": true,
    "description": "自分のスキルの発動率が、すべて幸運+技の確率になります",
    "note": "v2.1.1追加(ガトー指示・オリジナルスキル)。元の確率(技%・幸運%・技÷2など)を幸運+技に置きかえる。スキル+10などの上乗せはそのまま足す。兵種スキル(盗む・杖など)も、確率で発動するものは置きかえる"
   },
   {
    "name": "絶好調",
    "capacity": 10,
    "original": true,
    "description": "バイオリズムがいつも好調になり、さらに命中・回避・必殺+5",
    "note": "v2.1.8追加(ガトー指示・オリジナルスキル)。気分屋があれば好調の分は2倍、+5はそのまま"
   },
   {
    "name": "元素の調律",
    "capacity": 10,
    "original": true,
    "description": "バトル準備で、2つ目の属性を自由に選べます(1つ目と同じ属性は選べません)",
    "note": "v2.1.8追加(ガトー指示・オリジナルスキル)。選んだ属性の補正も足され、相性も2つで見る(3on3の受け継ぎと同じ)。選ばないとき・抽選で付いたときはランダム"
   },
   {
    "name": "元素奥義",
    "capacity": 20,
    "original": true,
    "description": "自分と相手が持っている属性に応じて効果が付きます。炎:相手の防御・回避の補正を無効/水:守備・魔防が高いほうの数値に/雷:当たったとき技の確率で麻痺/風:攻撃+2・攻速+2/光:ラウンドの終わりに魔力分HP回復/闇:特効のダメージ3倍/天:命中100%/地:状態異常を受けない",
    "note": "v2.1.8追加(ガトー指示・オリジナルスキル)。自分と相手の属性を合わせて(重ならない)、その効果がすべて自分に付く(自分で決めた)"
   }
  ]
 },
 "elementBonus": {
  "comment": "出典: 蒼炎の軌跡『属性別の補正効果(支援レベル上昇時)』(ガトー提供、2026-11-01時点で転記)。原作は支援(隣接ユニット)のレベルに応じて発動するが、本ゲームには支援・隣接ユニットの概念がないため、キャラ自身の属性(data/game_spec.md 3-3参照、生年月日の誕生月で決定)に応じて常時固定で加算する値として採用する(ガトー指示・2026-11-01)。4-2のダメージ/確率計算式における「支援効果」の項に、この値を代入する。 v1.3.0:攻撃・防御の補正を+1→+2に変更(ガトー指示)。 v1.4.3:命中・回避の+5を+10に変更(ガトー指示。天・地は変更なし)。",
  "elements": {
   "炎": {
    "attack": 2,
    "hit": 10,
    "avoid": 0,
    "defense": 0
   },
   "水": {
    "attack": 2,
    "hit": 0,
    "avoid": 0,
    "defense": 2
   },
   "風": {
    "attack": 0,
    "hit": 10,
    "avoid": 10,
    "defense": 0
   },
   "雷": {
    "attack": 0,
    "hit": 0,
    "avoid": 10,
    "defense": 2
   },
   "光": {
    "attack": 0,
    "hit": 10,
    "avoid": 0,
    "defense": 2
   },
   "闇": {
    "attack": 2,
    "hit": 0,
    "avoid": 10,
    "defense": 0
   },
   "天": {
    "attack": 0,
    "hit": 18,
    "avoid": 0,
    "defense": 0
   },
   "地": {
    "attack": 0,
    "hit": 0,
    "avoid": 15,
    "defense": 0
   }
  }
 },
 "laguzClasses": {
  "comment": "ラグズの職業(v1.2.0で解禁)。化身後(transformed)と化身前(untransformed)の基本値・成長率・上限は classes_raw/classes_growth/classes_maxparam の該当クラスを参照する。化身による能力上昇 = 化身後の基本値 − 化身前の基本値。獅子・白竜は除外(ガトー指示)。サギ(攻撃不可)、ティバーン・ネサラ(固有キャラ)も対象外。レベルはLv10相当(ガトー指示、ベオクとの釣り合いのため)。虎・タカ・カラスは元データに男女の区別がないため男女共用とした。赤竜のブレスは物理扱い(赤竜は力が高く魔力が低いため)。 v1.3.1:赤竜は強すぎるため出禁(banned:true。新しく生成されず、保存済みの赤竜もバトルに出せない)。化身ゲージの初期値は幸運、鳥翼族のみ+10(ガトー指示)。 v1.3.3:タカの初期ゲージボーナスを+10→+8、被ダメージ時のゲージ上昇を+2→+3、その場で化身・化身したラウンドは-5免除(ガトー指示)。 v1.4.4:タカのゲージボーナス+8→+6、猫+2を追加、虎の化身後の速さ+1。 v1.4.5:カラスのゲージボーナス+10→+8、化身したラウンドの-5免除を廃止。",
  "level": 10,
  "transformGauge": {
   "max": 20,
   "initial": "幸運(上限20)。タカ+6・カラス+8・猫+6(v1.8.2)・虎+2(v1.6.4)",
   "roundGain": 4,
   "damageGain": 3,
   "decay": 5,
   "note": "v1.3.3:最初は化身前。ゲージの初期値は幸運(タカ+8・カラス+10)。化身前ならラウンド1開始時と各ラウンド終了時に+4、ダメージを受けるたびに+3(ポイズン・燃焼は除く)。20になった時点でその場で化身して戦闘を続ける(ただし流星・天空・連続・疾風の刃などスキルによる連続攻撃の最中は、その効果が終わるまで化身しない)。化身したラウンドの終了時は-5しない。化身中はそれ以外のラウンド終了ごとに-5、0で化身が解ける(解けた後もまた溜まる)。化身前も攻撃できるが、爪・くちばし・ブレスの威力は0になる。 v1.4.5:「化身したラウンドの終了時は-5しない」を廃止(化身したラウンドも終了時に-5)。 v1.6.4:化身前に自分の攻撃が当たると+1。援軍が戦っている間も、控えのラグズのゲージは増減する。"
  },
  "classes": [
   {
    "name": "猫(女)",
    "untransformed": "獣牙族(猫・女)",
    "tribe": "獣牙族",
    "gender": "女",
    "moveType": "歩行",
    "weapon": "爪(猫)",
    "effectivenessTags": [
     "獣牙族"
    ],
    "colorGroup": "cat"
   },
   {
    "name": "猫(男)",
    "untransformed": "獣牙族(猫・男)",
    "tribe": "獣牙族",
    "gender": "男",
    "moveType": "歩行",
    "weapon": "爪(猫)",
    "effectivenessTags": [
     "獣牙族"
    ],
    "colorGroup": "cat"
   },
   {
    "name": "虎",
    "untransformed": "獣牙族(虎)",
    "tribe": "獣牙族",
    "gender": "共用",
    "moveType": "歩行",
    "weapon": "爪(虎)",
    "effectivenessTags": [
     "獣牙族"
    ],
    "colorGroup": "tiger"
   },
   {
    "name": "タカ",
    "untransformed": "鳥翼族(タカ)",
    "tribe": "鳥翼族",
    "gender": "共用",
    "moveType": "飛行",
    "weapon": "鉤爪(タカ)",
    "effectivenessTags": [
     "鳥翼族",
     "飛行系"
    ],
    "colorGroup": "hawk"
   },
   {
    "name": "カラス",
    "untransformed": "鳥翼族(カラス)",
    "tribe": "鳥翼族",
    "gender": "共用",
    "moveType": "飛行",
    "weapon": "くちばし(カラス)",
    "effectivenessTags": [
     "鳥翼族",
     "飛行系"
    ],
    "colorGroup": "raven"
   },
   {
    "name": "赤竜(女)",
    "untransformed": "竜鱗族(女)",
    "tribe": "竜鱗族",
    "gender": "女",
    "moveType": "歩行",
    "weapon": "ブレス(赤竜)",
    "effectivenessTags": [
     "竜鱗族"
    ],
    "colorGroup": "dragon",
    "banned": true
   },
   {
    "name": "赤竜(男)",
    "untransformed": "竜鱗族(男)",
    "tribe": "竜鱗族",
    "gender": "男",
    "moveType": "歩行",
    "weapon": "ブレス(赤竜)",
    "effectivenessTags": [
     "竜鱗族"
    ],
    "colorGroup": "dragon",
    "banned": true
   },
   {
    "name": "獅子",
    "untransformed": "獣牙族(獅子)",
    "tribe": "獣牙族",
    "gender": "男",
    "moveType": "歩行",
    "weapon": "爪(獅子)",
    "effectivenessTags": [
     "獣牙族"
    ],
    "colorGroup": "tiger",
    "banned": true,
    "note": "v2.1.7:アイクモードのアシュナード戦の援軍ジフカ専用(ガトー指示)。キャラ作成では出ない(banned)。化身で力+8・技+4・速さ+3・守備+5・魔防+3(元データの差のまま)"
   }
  ],
  "gaugeBonusByTribe": {
   "鳥翼族": 10
  },
  "gaugeBonusByClass": {
   "タカ": 6,
   "カラス": 8,
   "猫(女)": 4,
   "猫(男)": 4,
   "虎": 0,
   "獅子": 0
  },
  "gaugeBonusNote": "v1.3.3:クラス別の指定(gaugeBonusByClass)を優先。タカ+8・カラス+10。指定がなければ部族別(gaugeBonusByTribe) v1.4.4:タカ+8→+6、猫0→+2(ガトー指示) v1.4.5:カラス+10→+8(ガトー指示) v1.6.4:猫+2→+4、虎0→+2(ガトー指示「猫の初期化身ゲージを4、虎を2に」) v1.8.2:猫+4→+6(ガトー指示「猫の初期化身ゲージを4から6に」) v1.8.4:猫+6→+4、虎+2→0(ガトー指示「虎の初期化身ゲージを2→0」「猫の初期化身ゲージを6→4」)",
  "transformExtra": {
   "虎": {
    "spd": 1
   }
  },
  "transformExtraNote": "v1.4.4:化身したときの上がり幅に足す分(上限も同じだけ上げる)。虎は速さ+1(ガトー指示)",
  "humanBaseDelta": {
   "虎": {
    "str": -1,
    "def": -1
   }
  },
  "humanBaseDeltaNote": "v1.8.6:化身前の基本値に足す分(化身で上がる分はそのまま。化身後も同じだけ下がる)。虎は力・守備-1(ガトー指示)"
 },
 "weapons": {
  "laguz": {
   "comment": "ラグズの武器(化身中の攻撃)。出典:ガトー提供の表(2026-11-01)。ティバーン・ネサラ専用と、ゲームから除外した獅子・白竜の武器は exclusive:true。重さが空欄だったティバーン・ネサラ専用は1とした。三すくみなし、すべて物理扱い。",
   "category": "laguz",
   "weapons": [
    {
     "name": "爪(猫)",
     "weaponLv": null,
     "price": null,
     "might": 8,
     "hit": 90,
     "weight": 1,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "爪(虎)",
     "weaponLv": null,
     "price": null,
     "might": 9,
     "hit": 90,
     "weight": 1,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "爪(獅子)",
     "weaponLv": null,
     "price": null,
     "might": 10,
     "hit": 90,
     "weight": 1,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": null,
     "exclusive": true,
     "exclusiveOwner": "獅子(除外)"
    },
    {
     "name": "爪(ジフカ)",
     "weaponLv": null,
     "price": null,
     "might": 11,
     "hit": 95,
     "weight": 1,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": null,
     "exclusive": true,
     "exclusiveOwner": "ジフカ",
     "note": "v2.1.7:アシュナード戦の援軍ジフカ専用。数値はティバーン・ネサラ専用と同じ考えで、獅子の爪の威力+1・命中+5(自分で決めた)"
    },
    {
     "name": "鉤爪(タカ)",
     "weaponLv": null,
     "price": null,
     "might": 7,
     "hit": 90,
     "weight": 1,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "鉤爪(ティバーン)",
     "weaponLv": null,
     "price": null,
     "might": 8,
     "hit": 95,
     "weight": 1,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": null,
     "exclusive": true,
     "exclusiveOwner": "ティバーン"
    },
    {
     "name": "くちばし(カラス)",
     "weaponLv": null,
     "price": null,
     "might": 7,
     "hit": 90,
     "weight": 1,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "くちばし(ネサラ)",
     "weaponLv": null,
     "price": null,
     "might": 8,
     "hit": 95,
     "weight": 1,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": null,
     "exclusive": true,
     "exclusiveOwner": "ネサラ"
    },
    {
     "name": "ブレス(赤竜)",
     "weaponLv": null,
     "price": null,
     "might": 10,
     "hit": 90,
     "weight": 1,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "ブレス(白竜)",
     "weaponLv": null,
     "price": null,
     "might": 10,
     "hit": 75,
     "weight": 1,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": null,
     "exclusive": true,
     "exclusiveOwner": "白竜(除外)"
    }
   ]
  },
  "sword": {
   "comment": "出典: pegasusknight.com『アイテム/剣』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。exclusive: true の武器は特定キャラクター専用のためランダム抽選対象から除外する想定(要確認)。ソニックソードはmagicDamage:trueで、攻撃力に力ではなく魔力、相手の防御に守備ではなく魔防を使用する魔力依存武器(2026-11-01修正)。 祈り・回復シリーズ(custom:true、weaponSkillでスキルを付与)はv1.2.0で追加。",
   "category": "sword",
   "weapons": [
    {
     "name": "どくの剣",
     "weaponLv": "D",
     "price": 520,
     "might": 3,
     "hit": 70,
     "weight": 8,
     "uses": 40,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "ポイズン付与",
     "exclusive": false
    },
    {
     "name": "細身の剣",
     "weaponLv": "E",
     "price": 560,
     "might": 3,
     "hit": 100,
     "weight": 5,
     "uses": 35,
     "crit": 5,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "てつの剣",
     "weaponLv": "E",
     "price": 460,
     "might": 5,
     "hit": 90,
     "weight": 7,
     "uses": 46,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "訓練用の剣",
     "weaponLv": "E",
     "price": 230,
     "might": 6,
     "hit": 150,
     "weight": 3,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "必殺が出ない",
     "exclusive": false
    },
    {
     "name": "長柄刀",
     "weaponLv": "D",
     "price": 1260,
     "might": 6,
     "hit": 85,
     "weight": 9,
     "uses": 18,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "アクスナイト・ソードナイト・パラディン・ボウナイト・ランスナイトに特効",
     "desc": "騎馬系に特効(特効のとき最低ダメージ6)",
     "exclusive": false,
     "note9": "v1.9.0:重さ-3・特効のとき攻撃+3(ガトー指示)",
     "minDamage": 3,
     "note95": "v1.9.5:特効のとき攻撃+3を削除。代わりに最低基礎保証ダメージ3(特効のときだけ。攻撃−防御が3より小さくても3、その2倍で6)(ガトー指示。特効のときだけは2回目の指示)"
    },
    {
     "name": "リガルソード",
     "weaponLv": null,
     "price": null,
     "might": 7,
     "hit": 95,
     "weight": 6,
     "uses": 40,
     "crit": 10,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "アクスナイト・ソードナイト・パラディン・ボウナイト・ランスナイト・ジェネラル・重歩兵に特効/アイク専用/売却不可",
     "desc": "騎馬系・アーマー系に特効(特効のとき最低ダメージ6)/アイク専用",
     "exclusive": true,
     "exclusiveOwner": "アイク",
     "minDamage": 3,
     "note95": "v1.9.5:特効のとき攻撃+3を削除。代わりに最低基礎保証ダメージ3(特効のときだけ。攻撃−防御が3より小さくても3、その2倍で6)(ガトー指示。特効のときだけは2回目の指示)"
    },
    {
     "name": "はがねの剣",
     "weaponLv": "D",
     "price": 700,
     "might": 8,
     "hit": 75,
     "weight": 12,
     "uses": 35,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "stars": 2
    },
    {
     "name": "アーマーキラー",
     "weaponLv": "D",
     "price": 1260,
     "might": 8,
     "hit": 80,
     "weight": 11,
     "uses": 18,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "ジェネラル・重歩兵に特効",
     "desc": "アーマー系に特効(特効のとき最低ダメージ6)",
     "exclusive": false,
     "note9": "v1.9.0:重さ-3・特効のとき攻撃+3(ガトー指示)",
     "minDamage": 3,
     "note95": "v1.9.5:特効のとき攻撃+3を削除。代わりに最低基礎保証ダメージ3(特効のときだけ。攻撃−防御が3より小さくても3、その2倍で6)(ガトー指示。特効のときだけは2回目の指示)"
    },
    {
     "name": "てつの大剣",
     "weaponLv": "D",
     "price": 980,
     "might": 9,
     "hit": 70,
     "weight": 13,
     "uses": 35,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "paralyzeOnHit": true,
     "desc": "当たると技の確率で麻痺",
     "note96": "v1.9.6:重さ-2・当たると技の確率で相手を麻痺(ガトー指示)"
    },
    {
     "name": "キルソード",
     "weaponLv": "C",
     "price": 1300,
     "might": 9,
     "hit": 75,
     "weight": 9,
     "uses": 20,
     "crit": 30,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "rarity": 3,
     "rarityNote": "v1.4.5:キラー系はレア度★★→★★★(ガトー指示)"
    },
    {
     "name": "ラグズソード",
     "weaponLv": "C",
     "price": 1800,
     "might": 9,
     "hit": 75,
     "weight": 12,
     "uses": 15,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "カラス・サギ・タカ・猫・獅子・獣牙族・白竜・竜鱗族・虎・赤竜・鳥翼族・黒竜に特効",
     "desc": "ラグズに特効",
     "exclusive": false
    },
    {
     "name": "勇者の剣",
     "weaponLv": "B",
     "price": 5400,
     "might": 9,
     "hit": 75,
     "weight": 16,
     "uses": 30,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "2回攻撃",
     "exclusive": false
    },
    {
     "name": "アミーテ",
     "weaponLv": null,
     "price": null,
     "might": 9,
     "hit": 75,
     "weight": 12,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "エリンシア専用/売却不可/2回攻撃/守備+3/魔防+3",
     "desc": "2回攻撃/守備+3/魔防+3/エリンシア専用",
     "exclusive": true,
     "exclusiveOwner": "エリンシア"
    },
    {
     "name": "ソニックソード",
     "weaponLv": "B",
     "price": 5500,
     "might": 10,
     "hit": 70,
     "weight": 9,
     "uses": 25,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 1,
     "effect": "カラス・クリミア王女・サギ・タカ・デイン国王・ドラゴンナイト・ドラゴンマスター・ファルコンナイト・ペガサスナイトに特効/魔力依存(攻撃力・ダメージ計算に力ではなく魔力、相手の防御力に守備ではなく魔防を使用。剣だが魔法武器として扱う)",
     "desc": "飛行系に特効/魔法武器(魔力で攻撃し、相手は魔防で受ける)",
     "exclusive": false,
     "magicDamage": true
    },
    {
     "name": "はがねの大剣",
     "weaponLv": "C",
     "price": 700,
     "might": 11,
     "hit": 75,
     "weight": 15,
     "uses": 35,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "stars": 2,
     "paralyzeOnHit": true,
     "desc": "当たると技の確率で麻痺",
     "note96": "v1.9.6:重さ-2・当たると技の確率で相手を麻痺(ガトー指示)"
    },
    {
     "name": "ヴァーグ・カティ",
     "weaponLv": "S",
     "price": null,
     "might": 12,
     "hit": 80,
     "weight": 8,
     "uses": 25,
     "crit": 35,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "売却不可/守備+3",
     "desc": "守備+3",
     "exclusive": false,
     "note": "v1.7.0:専用をやめて、ふつうの武器としてキャラ作成・敵の武器に出る(ガトー指示。★5のまま)"
    },
    {
     "name": "ぎんの剣",
     "weaponLv": "A",
     "price": 1875,
     "might": 13,
     "hit": 80,
     "weight": 11,
     "uses": 25,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "ぎんの大剣",
     "weaponLv": "A",
     "price": 1800,
     "might": 15,
     "hit": 60,
     "weight": 12,
     "uses": 15,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "paralyzeOnHit": true,
     "desc": "当たると技の確率で麻痺",
     "note96": "v1.9.6:重さ-2・当たると技の確率で相手を麻痺(ガトー指示)"
    },
    {
     "name": "ルーンソード",
     "weaponLv": "A",
     "price": 7200,
     "might": 15,
     "hit": 65,
     "weight": 19,
     "uses": 15,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "敵に与えたダメージ分、自分のHPを回復",
     "desc": "与えたダメージ分HP回復",
     "exclusive": false
    },
    {
     "name": "エタルド",
     "weaponLv": null,
     "price": null,
     "might": 18,
     "hit": 80,
     "weight": 20,
     "uses": null,
     "crit": 5,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "漆黒の騎士専用/売却不可/守備+5/相手の必殺0",
     "desc": "守備+5/相手の必殺0/漆黒の騎士専用",
     "exclusive": true,
     "exclusiveOwner": "漆黒の騎士",
     "note": "v1.6.3:相手の必殺を0にする効果を追加(原作再現・ガトー指示)"
    },
    {
     "name": "ラグネル",
     "weaponLv": null,
     "price": null,
     "might": 18,
     "hit": 80,
     "weight": 20,
     "uses": null,
     "crit": 5,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "アイク専用/売却不可/女神の祝福を受けた防具に攻撃可能/守備+5/相手の必殺0",
     "desc": "守備+5/相手の必殺0/アイク専用",
     "exclusive": true,
     "exclusiveOwner": "アイク",
     "stars": 5,
     "note": "v1.6.3:相手の必殺を0にする効果を追加(原作再現・ガトー指示) v1.7.0:★2→★5(ガトー指示。stars で★だけ指定)"
    },
    {
     "name": "グルグラント",
     "weaponLv": null,
     "price": null,
     "might": 20,
     "hit": 90,
     "weight": 25,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "アシュナード専用/売却不可",
     "desc": "アシュナード専用",
     "exclusive": true,
     "exclusiveOwner": "アシュナード"
    },
    {
     "name": "祈りの剣",
     "weaponLv": null,
     "price": null,
     "might": 5,
     "hit": 95,
     "weight": 5,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『祈り』が付く(武器スキル)",
     "desc": "スキル『祈り』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "祈り",
     "note": "オリジナル武器(v1.2.0追加、v1.3.0でガトー指示により変更)。性能はてつの剣から命中+5・重さ-2 v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "回復の剣",
     "weaponLv": null,
     "price": null,
     "might": 5,
     "hit": 95,
     "weight": 5,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『回復』が付く(武器スキル)",
     "desc": "スキル『回復』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "回復",
     "note": "オリジナル武器(v1.2.0追加、v1.3.0でガトー指示により変更)。性能はてつの剣から命中+5・重さ-2 v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "エリートの剣",
     "weaponLv": null,
     "price": null,
     "might": 5,
     "hit": 95,
     "weight": 5,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『エリート』が付く(武器スキル)",
     "desc": "スキル『エリート』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "エリート",
     "note": "v1.6.3追加(ガトー指示・性能はお任せ)。祈り・回復の武器と同じく、てつの武器から命中+5・重さ-2(★★★) v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "見切りの剣",
     "weaponLv": null,
     "price": null,
     "might": 5,
     "hit": 95,
     "weight": 5,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『見切り』が付く(武器スキル)",
     "desc": "スキル『見切り』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "見切り",
     "note": "v1.9.3追加(ガトー指示)。数値はほかのスキル付きの武器(祈り・回復の剣)と同じ。錬成の対象",
     "stars": 2
    },
    {
     "name": "ちくわソード",
     "weaponLv": null,
     "price": null,
     "might": 5,
     "hit": 100,
     "weight": 1,
     "uses": null,
     "crit": 1,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "相手のバイオリズムが不調か好調になる/1ラウンドたつと壊れ、自分か相手のHPが10回復。職業に合った別の武器に持ち替える",
     "desc": "相手のバイオが不調か好調に/1ラウンドで壊れる",
     "exclusive": false,
     "custom": true,
     "rarity": 1,
     "stars": 1,
     "hidden": true,
     "nameOnly": [
      "オサダ",
      "ナオヒロ"
     ],
     "note": "v1.8.6追加(ガトー指示)。キャラ作成では、名前にオサダかナオヒロが入っているときだけ必ず追加(ほかの名前では出ない)。アーケードのランダムの敵は、剣を使う職業ならまれに持つ。データ集には出さない(hidden)"
    }
   ]
  },
  "lance": {
   "comment": "出典: pegasusknight.com『アイテム/槍』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。exclusive: true の武器は特定キャラクター専用のためランダム抽選対象から除外(CPU専用武器として別途使用予定)。ゼーンズフトは専用表記なしだが売却不可のためnotesに記載。フレイムランスはmagicDamage:trueで、攻撃力に力ではなく魔力、相手の防御に守備ではなく魔防を使用する魔力依存武器(2026-11-01修正)。 祈り・回復シリーズ(custom:true、weaponSkillでスキルを付与)はv1.2.0で追加。",
   "category": "lance",
   "weapons": [
    {
     "name": "どくの槍",
     "weaponLv": "D",
     "price": 440,
     "might": 4,
     "hit": 65,
     "weight": 9,
     "uses": 40,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "ポイズン付与",
     "exclusive": false
    },
    {
     "name": "細身の槍",
     "weaponLv": "E",
     "price": 525,
     "might": 4,
     "hit": 85,
     "weight": 6,
     "uses": 35,
     "crit": 5,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "手槍",
     "weaponLv": "E",
     "price": 500,
     "might": 6,
     "hit": 60,
     "weight": 11,
     "uses": 25,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 1,
     "effect": "ダメージを与えると相手の速さ-1",
     "desc": "ダメージを与えると相手の速さ-1",
     "exclusive": false,
     "note": "v1.4.4:効果を「ダメージを与えると相手の速さ-1」に統一(v1.4.2の回避+20・必殺+10、v1.4.3の相手の攻速-2は削除)"
    },
    {
     "name": "てつの槍",
     "weaponLv": "E",
     "price": 360,
     "might": 7,
     "hit": 80,
     "weight": 8,
     "uses": 45,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "ナイトキラー",
     "weaponLv": "D",
     "price": 1170,
     "might": 7,
     "hit": 70,
     "weight": 10,
     "uses": 18,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "アクスナイト・ソードナイト・パラディン・ボウナイト・ランスナイトに特効",
     "desc": "騎馬系に特効(特効のとき最低ダメージ6)",
     "exclusive": false,
     "note9": "v1.9.0:重さ-3・特効のとき攻撃+3(ガトー指示)",
     "minDamage": 3,
     "note95": "v1.9.5:特効のとき攻撃+3を削除。代わりに最低基礎保証ダメージ3(特効のときだけ。攻撃−防御が3より小さくても3、その2倍で6)(ガトー指示。特効のときだけは2回目の指示)"
    },
    {
     "name": "貫きの槍",
     "weaponLv": "D",
     "price": 1260,
     "might": 8,
     "hit": 80,
     "weight": 15,
     "uses": 18,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "ジェネラル・重歩兵に特効",
     "desc": "アーマー系に特効(特効のとき最低ダメージ6)",
     "exclusive": false,
     "minDamage": 3,
     "note95": "v1.9.5:特効のとき攻撃+3を削除。代わりに最低基礎保証ダメージ3(特効のときだけ。攻撃−防御が3より小さくても3、その2倍で6)(ガトー指示。特効のときだけは2回目の指示)"
    },
    {
     "name": "ウィングスピア",
     "weaponLv": null,
     "price": null,
     "might": 9,
     "hit": 75,
     "weight": 9,
     "uses": 20,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "アクスナイト・ソードナイト・パラディン・ボウナイト・ランスナイト・ジェネラル・重歩兵に特効",
     "desc": "騎馬・アーマーに特効(最低ダメージ6)/ペガサス系は幸運+3",
     "exclusive": false,
     "custom": true,
     "minDamage": 3,
     "classStatBonus": {
      "classes": [
       "ペガサスナイト",
       "ファルコンナイト"
      ],
      "stats": {
       "lck": 3
      }
     },
     "note": "v1.9.6追加。オリジナル武器(ガトー指示)。騎馬系・アーマー系に特効(特効のとき最低ダメージ6)、ペガサスナイト・ファルコンナイトが装備すると幸運+3。威力などはナイトキラー・貫きの槍を参考にAIが決めた"
    },
    {
     "name": "ショートスピア",
     "weaponLv": "C",
     "price": 1950,
     "might": 9,
     "hit": 70,
     "weight": 12,
     "uses": 15,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "ダメージを与えると相手の速さ-1",
     "desc": "ダメージを与えると相手の速さ-1",
     "exclusive": false,
     "note": "v1.4.4:効果を「ダメージを与えると相手の速さ-1」に統一(v1.4.2の回避+20・必殺+10、v1.4.3の相手の攻速-2は削除)"
    },
    {
     "name": "はがねの槍",
     "weaponLv": "D",
     "price": 560,
     "might": 10,
     "hit": 70,
     "weight": 13,
     "uses": 35,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "stars": 2
    },
    {
     "name": "キラーランス",
     "weaponLv": "C",
     "price": 1200,
     "might": 10,
     "hit": 70,
     "weight": 10,
     "uses": 20,
     "crit": 30,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "rarity": 3,
     "rarityNote": "v1.4.5:キラー系はレア度★★→★★★(ガトー指示)"
    },
    {
     "name": "フレイムランス",
     "weaponLv": "B",
     "price": 7500,
     "might": 10,
     "hit": 70,
     "weight": 12,
     "uses": 25,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "猫・獅子・虎に特効/魔力依存(攻撃力・ダメージ計算に力ではなく魔力、相手の防御力に守備ではなく魔防を使用。槍だが魔法武器として扱う)",
     "desc": "獣牙族に特効/魔法武器(魔力で攻撃し、相手は魔防で受ける)",
     "exclusive": false,
     "magicDamage": true
    },
    {
     "name": "勇者の槍",
     "weaponLv": "B",
     "price": 5700,
     "might": 11,
     "hit": 70,
     "weight": 17,
     "uses": 30,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "2回攻撃",
     "exclusive": false
    },
    {
     "name": "ラグズランス",
     "weaponLv": "C",
     "price": 1620,
     "might": 12,
     "hit": 75,
     "weight": 14,
     "uses": 15,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "カラス・サギ・タカ・猫・獅子・獣牙族・白竜・竜鱗族・虎・赤竜・鳥翼族・黒竜に特効",
     "desc": "ラグズに特効",
     "exclusive": false
    },
    {
     "name": "スレンドスピア",
     "weaponLv": "B",
     "price": 5700,
     "might": 12,
     "hit": 70,
     "weight": 15,
     "uses": 15,
     "crit": 5,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "ダメージを与えると相手の速さ-1",
     "desc": "ダメージを与えると相手の速さ-1",
     "exclusive": false,
     "note": "v1.4.4:効果を「ダメージを与えると相手の速さ-1」に統一(v1.4.2の回避+20・必殺+10、v1.4.3の相手の攻速-2は削除)"
    },
    {
     "name": "ぎんの槍",
     "weaponLv": "A",
     "price": 1500,
     "might": 15,
     "hit": 75,
     "weight": 12,
     "uses": 25,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "ゼーンズフト",
     "weaponLv": "S",
     "price": null,
     "might": 16,
     "hit": 80,
     "weight": 15,
     "uses": 20,
     "crit": 5,
     "range": [
      1,
      2
     ],
     "weaponExp": 1,
     "effect": "売却不可/幸運+3",
     "desc": "幸運+3",
     "exclusive": false,
     "notes": "専用キャラ表記なしだが売却不可。Sランクのため扱いは要検討(通常ランダム抽選に含めるか、CPU専用枠にするか)"
    },
    {
     "name": "祈りの槍",
     "weaponLv": null,
     "price": null,
     "might": 7,
     "hit": 85,
     "weight": 6,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『祈り』が付く(武器スキル)",
     "desc": "スキル『祈り』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "祈り",
     "note": "オリジナル武器(v1.2.0追加、v1.3.0でガトー指示により変更)。性能はてつの槍から命中+5・重さ-2 v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "回復の槍",
     "weaponLv": null,
     "price": null,
     "might": 7,
     "hit": 85,
     "weight": 6,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『回復』が付く(武器スキル)",
     "desc": "スキル『回復』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "回復",
     "note": "オリジナル武器(v1.2.0追加、v1.3.0でガトー指示により変更)。性能はてつの槍から命中+5・重さ-2 v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "大器晩成の槍",
     "weaponLv": null,
     "price": null,
     "might": 7,
     "hit": 85,
     "weight": 6,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『大器晩成』が付く(武器スキル)",
     "desc": "スキル『大器晩成』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "大器晩成",
     "note": "v1.6.3追加(ガトー指示・性能はお任せ)。祈り・回復の武器と同じく、てつの武器から命中+5・重さ-2(★★★) v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "月光の槍",
     "weaponLv": null,
     "price": null,
     "might": 7,
     "hit": 85,
     "weight": 6,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『月光』が付く(武器スキル)",
     "desc": "スキル『月光』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "月光",
     "note": "v1.9.3追加(ガトー指示)。数値はほかのスキル付きの武器(祈り・回復の槍)と同じ。錬成の対象",
     "stars": 2
    }
   ]
  },
  "axe": {
   "comment": "出典: pegasusknight.com『アイテム/斧』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。斧カテゴリには専用武器(exclusive)は含まれていなかった。ボルトアクスはmagicDamage:trueで、攻撃力に力ではなく魔力、相手の防御に守備ではなく魔防を使用する魔力依存武器。デビルアクスはselfDamageフィールドで自傷効果を表現(いずれも2026-11-01修正、デビルアクスの自傷確率はオリジナル仕様でガトー確認待ち)。 祈り・回復シリーズ(custom:true、weaponSkillでスキルを付与)はv1.2.0で追加。",
   "category": "axe",
   "weapons": [
    {
     "name": "どくの斧",
     "weaponLv": "D",
     "price": 360,
     "might": 5,
     "hit": 60,
     "weight": 11,
     "uses": 40,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "ポイズン付与",
     "exclusive": false
    },
    {
     "name": "手斧",
     "weaponLv": "E",
     "price": 375,
     "might": 7,
     "hit": 55,
     "weight": 13,
     "uses": 25,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 1,
     "effect": "ダメージを与えると相手の速さ-1",
     "desc": "ダメージを与えると相手の速さ-1",
     "exclusive": false,
     "note": "v1.4.4:効果を「ダメージを与えると相手の速さ-1」に統一(v1.4.2の回避+20・必殺+10、v1.4.3の相手の攻速-2は削除)"
    },
    {
     "name": "訓練用の斧",
     "weaponLv": "E",
     "price": 225,
     "might": 8,
     "hit": 150,
     "weight": 4,
     "uses": 45,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "必殺が出ない/消耗しない",
     "desc": "必殺が出ない",
     "exclusive": false
    },
    {
     "name": "てつの斧",
     "weaponLv": "E",
     "price": 270,
     "might": 8,
     "hit": 75,
     "weight": 10,
     "uses": 45,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "ハンマー",
     "weaponLv": "D",
     "price": 800,
     "might": 10,
     "hit": 55,
     "weight": 14,
     "uses": 20,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "ジェネラル・重歩兵に特効",
     "desc": "アーマー系に特効(特効のとき最低ダメージ6)",
     "exclusive": false,
     "note9": "v1.9.0:重さ-3・特効のとき攻撃+3(ガトー指示)",
     "minDamage": 3,
     "note95": "v1.9.5:特効のとき攻撃+3を削除。代わりに最低基礎保証ダメージ3(特効のときだけ。攻撃−防御が3より小さくても3、その2倍で6)(ガトー指示。特効のときだけは2回目の指示)"
    },
    {
     "name": "ポールアクス",
     "weaponLv": "D",
     "price": 810,
     "might": 10,
     "hit": 60,
     "weight": 12,
     "uses": 18,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "アクスナイト・ソードナイト・パラディン・ボウナイト・ランスナイトに特効",
     "desc": "騎馬系に特効(特効のとき最低ダメージ6)",
     "exclusive": false,
     "note9": "v1.9.0:重さ-3・特効のとき攻撃+3(ガトー指示)",
     "minDamage": 3,
     "note95": "v1.9.5:特効のとき攻撃+3を削除。代わりに最低基礎保証ダメージ3(特効のときだけ。攻撃−防御が3より小さくても3、その2倍で6)(ガトー指示。特効のときだけは2回目の指示)"
    },
    {
     "name": "ショートアクス",
     "weaponLv": "C",
     "price": 1500,
     "might": 10,
     "hit": 65,
     "weight": 13,
     "uses": 15,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "ダメージを与えると相手の速さ-1",
     "desc": "ダメージを与えると相手の速さ-1",
     "exclusive": false,
     "note": "v1.4.4:効果を「ダメージを与えると相手の速さ-1」に統一(v1.4.2の回避+20・必殺+10、v1.4.3の相手の攻速-2は削除)"
    },
    {
     "name": "ボルトアクス",
     "weaponLv": "B",
     "price": 3750,
     "might": 10,
     "hit": 70,
     "weight": 12,
     "uses": 25,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "白竜・赤竜・黒竜に特効/魔力依存(攻撃力・ダメージ計算に力ではなく魔力、相手の防御力に守備ではなく魔防を使用。斧だが魔法武器として扱う)",
     "desc": "竜鱗族に特効/魔法武器(魔力で攻撃し、相手は魔防で受ける)",
     "exclusive": false,
     "magicDamage": true
    },
    {
     "name": "勇者の斧",
     "weaponLv": "B",
     "price": 5250,
     "might": 10,
     "hit": 65,
     "weight": 20,
     "uses": 30,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "2回攻撃",
     "exclusive": false
    },
    {
     "name": "はがねの斧",
     "weaponLv": "E",
     "price": 420,
     "might": 11,
     "hit": 65,
     "weight": 15,
     "uses": 35,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "stars": 2
    },
    {
     "name": "キラーアクス",
     "weaponLv": "C",
     "price": 1000,
     "might": 12,
     "hit": 65,
     "weight": 12,
     "uses": 20,
     "crit": 30,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "rarity": 3,
     "rarityNote": "v1.4.5:キラー系はレア度★★→★★★(ガトー指示)"
    },
    {
     "name": "ラグズアクス",
     "weaponLv": "C",
     "price": 5250,
     "might": 13,
     "hit": 65,
     "weight": 13,
     "uses": 15,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": "カラス・サギ・タカ・猫・獅子・獣牙族・白竜・竜鱗族・虎・赤竜・鳥翼族・黒竜に特効",
     "desc": "ラグズに特効",
     "exclusive": false
    },
    {
     "name": "トマホーク",
     "weaponLv": "B",
     "price": 5550,
     "might": 13,
     "hit": 65,
     "weight": 17,
     "uses": 15,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "ダメージを与えると相手の速さ-1",
     "desc": "ダメージを与えると相手の速さ-1",
     "exclusive": false,
     "note": "v1.4.4:効果を「ダメージを与えると相手の速さ-1」に統一(v1.4.2の回避+20・必殺+10、v1.4.3の相手の攻速-2は削除)"
    },
    {
     "name": "ぎんの斧",
     "weaponLv": "A",
     "price": 1250,
     "might": 16,
     "hit": 70,
     "weight": 14,
     "uses": 25,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "デビルアクス",
     "weaponLv": "E",
     "price": 900,
     "might": 18,
     "hit": 55,
     "weight": 18,
     "uses": 20,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 8,
     "effect": "自傷効果(命中時、一定確率で攻撃が自分に跳ね返り、威力そのまま・防御無視のダメージを自分が受ける。確率=max(0, 20-幸運)%)",
     "desc": "命中時、(20−幸運)%で自分にダメージ",
     "exclusive": false,
     "selfDamage": {
      "chanceFormula": "max(0, 20 - 幸運)",
      "chanceNote": "攻撃側の幸運を参照。幸運20以上で発生率0%",
      "damage": "武器の威力(18)をそのまま自分が受ける(防御力を参照しない)。必殺修正は適用しない",
      "trigger": "命中判定に成功した攻撃のたびに、ダメージ計算の前に自傷判定を行う。自傷が発生した場合、相手への攻撃は不発(ダメージ0)とし、代わりに自分がダメージを受ける",
      "note": "蒼炎の軌跡の正確な自傷確率データが未確認のため、既存の確率計算式(幸運ベース)に合わせたオリジナル仕様。ガトー確認待ち"
     },
     "custom": true,
     "note96": "v1.9.6:オリジナル武器に変更(ガトー指示)"
    },
    {
     "name": "祈りの斧",
     "weaponLv": null,
     "price": null,
     "might": 8,
     "hit": 80,
     "weight": 8,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『祈り』が付く(武器スキル)",
     "desc": "スキル『祈り』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "祈り",
     "note": "オリジナル武器(v1.2.0追加、v1.3.0でガトー指示により変更)。性能はてつの斧から命中+5・重さ-2 v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "回復の斧",
     "weaponLv": null,
     "price": null,
     "might": 8,
     "hit": 80,
     "weight": 8,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『回復』が付く(武器スキル)",
     "desc": "スキル『回復』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "回復",
     "note": "オリジナル武器(v1.2.0追加、v1.3.0でガトー指示により変更)。性能はてつの斧から命中+5・重さ-2 v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "カウンターの斧",
     "weaponLv": null,
     "price": null,
     "might": 8,
     "hit": 80,
     "weight": 8,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『カウンター』が付く(武器スキル)",
     "desc": "スキル『カウンター』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "カウンター",
     "note": "v1.6.3追加(ガトー指示・性能はお任せ)。祈り・回復の武器と同じく、てつの武器から命中+5・重さ-2(★★★) v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "ぶちかましの斧",
     "weaponLv": null,
     "price": null,
     "might": 8,
     "hit": 80,
     "weight": 8,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『ぶちかまし』が付く(武器スキル)",
     "desc": "スキル『ぶちかまし』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "ぶちかまし",
     "note": "v1.9.3追加(ガトー指示)。数値はほかのスキル付きの武器(祈り・回復の斧)と同じ。錬成の対象",
     "stars": 2
    },
    {
     "name": "ウルヴァン",
     "weaponLv": "S",
     "price": null,
     "might": 18,
     "hit": 70,
     "weight": 18,
     "uses": 20,
     "crit": 5,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "売却不可/魔防+3",
     "desc": "魔防+3",
     "exclusive": false,
     "note": "v1.6.3追加(ガトー指示)。斧・ランクS(★5)。装備中は魔防+3"
    }
   ]
  },
  "bow": {
   "comment": "出典: pegasusknight.com『アイテム/弓』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。弓は全種、飛行系ユニット(カラス・クリミア王女・サギ・タカ・デイン国王・ドラゴンナイト・ドラゴンマスター・ファルコンナイト・ペガサスナイト)に共通で特効がある(flierEffectiveness:trueで表現、effectには追加効果のみ記載)。ラグズボウの重量は10で確定(ガトー確認済み)。ロングアーチ・キラーアーチ・投石器・アイアンアーチは射程3~10以上の攻城兵器で、1対1闘技場のランダム抽選からは除外確定(exclusive:trueで表現、使うならCPU/イベント専用枠)。ブライトボウはmagicDamage:trueで、攻撃力に力ではなく魔力、相手の防御に守備ではなく魔防を使用する魔力依存武器(2026-11-01修正)。 祈り・回復シリーズ(custom:true、weaponSkillでスキルを付与)はv1.2.0で追加。 v1.6.5:バルフレチェを変更、長弓をキャラ作成で出るように追加、ブライトボウにオリジナル武器の印(ガトー指示)。",
   "category": "bow",
   "flierEffectivenessNote": "このカテゴリの武器は全て、カラス・クリミア王女・サギ・タカ・デイン国王・ドラゴンナイト・ドラゴンマスター・ファルコンナイト・ペガサスナイトに特効を持つ",
   "weapons": [
    {
     "name": "どくの弓",
     "weaponLv": "D",
     "price": 600,
     "might": 4,
     "hit": 65,
     "weight": 5,
     "uses": 40,
     "crit": 0,
     "range": [
      2,
      2
     ],
     "weaponExp": 1,
     "effect": "ポイズン付与",
     "exclusive": false
    },
    {
     "name": "長弓",
     "weaponLv": "D",
     "price": 2000,
     "might": 5,
     "hit": 65,
     "weight": 10,
     "uses": 20,
     "crit": 0,
     "range": [
      2,
      3
     ],
     "weaponExp": 2,
     "effect": "命中時、相手の能力1つ(HP・体格以外のランダム)-1",
     "exclusive": false,
     "desc": "当てると相手の能力1つ-1",
     "statDown": {
      "count": 1,
      "amount": 1
     },
     "rarity": 10,
     "note": "v1.6.5:キャラ作成で出るように追加(専用を外した。ガトー指示)。当てると相手のHP・体格以外の能力1つをランダムに-1。★1・錬成の対象"
    },
    {
     "name": "てつの弓",
     "weaponLv": "E",
     "price": 540,
     "might": 6,
     "hit": 85,
     "weight": 5,
     "uses": 45,
     "crit": 0,
     "range": [
      2,
      2
     ],
     "weaponExp": 1,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "バルフレチェ",
     "weaponLv": "S",
     "price": null,
     "might": 9,
     "hit": 75,
     "weight": 10,
     "uses": 20,
     "crit": 0,
     "range": [
      4,
      4
     ],
     "weaponExp": 2,
     "effect": "アーチャー・スナイパー専用/力+3/命中時、相手の能力1つ(HP・体格以外のランダム)-2",
     "desc": "力+3/当てると相手の能力1つ-2/アーチャー専用",
     "exclusive": false,
     "exclusiveOwner": "アーチャー/スナイパー(職業専用)",
     "statDown": {
      "count": 1,
      "amount": 2
     },
     "note": "v1.6.5:当てると相手のHP・体格以外の能力1つをランダムに-2を追加(力+3はそのまま)。威力7→9・命中65→75。アーチャー専用としてキャラ作成で出るように(onlyClasses。エリート・アーケードでスナイパーになっても使える)(ガトー指示)",
     "onlyClasses": [
      "アーチャー",
      "スナイパー"
     ]
    },
    {
     "name": "ヨファの弓",
     "weaponLv": null,
     "price": null,
     "might": 8,
     "hit": 100,
     "weight": 2,
     "uses": 45,
     "crit": 5,
     "range": [
      2,
      2
     ],
     "weaponExp": 2,
     "effect": "ヨファ専用/売却不可",
     "exclusive": true,
     "exclusiveOwner": "ヨファ"
    },
    {
     "name": "はがねの弓",
     "weaponLv": "D",
     "price": 840,
     "might": 9,
     "hit": 70,
     "weight": 9,
     "uses": 35,
     "crit": 0,
     "range": [
      2,
      2
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "stars": 2
    },
    {
     "name": "キラーボウ",
     "weaponLv": "C",
     "price": 1050,
     "might": 9,
     "hit": 75,
     "weight": 7,
     "uses": 15,
     "crit": 30,
     "range": [
      2,
      2
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "rarity": 3,
     "rarityNote": "v1.4.5:キラー系はレア度★★→★★★(ガトー指示)"
    },
    {
     "name": "ラグズボウ",
     "weaponLv": "C",
     "price": 1950,
     "might": 10,
     "hit": 75,
     "weight": 10,
     "uses": 15,
     "crit": 0,
     "range": [
      2,
      2
     ],
     "weaponExp": 2,
     "effect": "カラス・サギ・タカ・猫・獅子・獣牙族・白竜・竜鱗族・虎・赤竜・鳥翼族・黒竜に特効",
     "desc": "ラグズに特効",
     "exclusive": false
    },
    {
     "name": "ブライトボウ",
     "weaponLv": "B",
     "price": 5750,
     "might": 10,
     "hit": 70,
     "weight": 9,
     "uses": 25,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 1,
     "effect": "魔力依存(攻撃力・ダメージ計算に力ではなく魔力、相手の防御力に守備ではなく魔防を使用。弓だが魔法武器として扱う)",
     "desc": "魔法武器(魔力で攻撃し、相手は魔防で受ける)",
     "exclusive": false,
     "magicDamage": true,
     "custom": true,
     "note": "v1.6.5:オリジナル武器の印◆(ガトー指示)"
    },
    {
     "name": "勇者の弓",
     "weaponLv": "B",
     "price": 5850,
     "might": 10,
     "hit": 70,
     "weight": 12,
     "uses": 30,
     "crit": 0,
     "range": [
      2,
      2
     ],
     "weaponExp": 1,
     "effect": "2回攻撃",
     "exclusive": false
    },
    {
     "name": "ぎんの弓",
     "weaponLv": "A",
     "price": 2000,
     "might": 13,
     "hit": 75,
     "weight": 6,
     "uses": 25,
     "crit": 0,
     "range": [
      2,
      2
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "ロングアーチ",
     "weaponLv": "E",
     "price": 0,
     "might": 18,
     "hit": 100,
     "weight": 20,
     "uses": 5,
     "crit": 0,
     "range": [
      3,
      10
     ],
     "weaponExp": 4,
     "effect": null,
     "exclusive": true,
     "hidden": true,
     "exclusiveOwner": null,
     "notes": "攻城兵器(範囲3~10)。1対1闘技場のランダム抽選からは除外確定(ガトー確認済み)"
    },
    {
     "name": "キラーアーチ",
     "weaponLv": "E",
     "price": 0,
     "might": 20,
     "hit": 95,
     "weight": 20,
     "uses": 5,
     "crit": 10,
     "range": [
      3,
      10
     ],
     "weaponExp": 4,
     "effect": null,
     "exclusive": true,
     "hidden": true,
     "exclusiveOwner": null,
     "notes": "攻城兵器(範囲3~10)。1対1闘技場のランダム抽選からは除外確定(ガトー確認済み)"
    },
    {
     "name": "投石器",
     "weaponLv": "E",
     "price": 0,
     "might": 20,
     "hit": 255,
     "weight": 20,
     "uses": 5,
     "crit": 0,
     "range": [
      3,
      10
     ],
     "weaponExp": 4,
     "effect": "必ず命中/必殺が出ない",
     "exclusive": true,
     "hidden": true,
     "exclusiveOwner": null,
     "notes": "攻城兵器(範囲3~10)。1対1闘技場のランダム抽選からは除外確定(ガトー確認済み)"
    },
    {
     "name": "アイアンアーチ",
     "weaponLv": "E",
     "price": 0,
     "might": 22,
     "hit": 90,
     "weight": 20,
     "uses": 5,
     "crit": 0,
     "range": [
      3,
      15
     ],
     "weaponExp": 4,
     "effect": null,
     "exclusive": true,
     "hidden": true,
     "exclusiveOwner": null,
     "notes": "攻城兵器(範囲3~15)。1対1闘技場のランダム抽選からは除外確定(ガトー確認済み)"
    },
    {
     "name": "祈りの弓",
     "weaponLv": null,
     "price": null,
     "might": 6,
     "hit": 90,
     "weight": 3,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『祈り』が付く(武器スキル)",
     "desc": "スキル『祈り』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "祈り",
     "note": "オリジナル武器(v1.2.0追加、v1.3.0でガトー指示により変更)。性能はてつの弓から命中+5・重さ-2 v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "回復の弓",
     "weaponLv": null,
     "price": null,
     "might": 6,
     "hit": 90,
     "weight": 3,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『回復』が付く(武器スキル)",
     "desc": "スキル『回復』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "回復",
     "note": "オリジナル武器(v1.2.0追加、v1.3.0でガトー指示により変更)。性能はてつの弓から命中+5・重さ-2 v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "キャンセルの弓",
     "weaponLv": null,
     "price": null,
     "might": 6,
     "hit": 90,
     "weight": 3,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『キャンセル』が付く(武器スキル)",
     "desc": "スキル『キャンセル』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "キャンセル",
     "note": "v1.6.3追加(ガトー指示・性能はお任せ)。祈り・回復の武器と同じく、てつの武器から命中+5・重さ-2(★★★) v1.6.4:ランクを★3→★2に(ガトー指示。出やすさは変えない)。錬成の対象",
     "stars": 2
    },
    {
     "name": "一発屋の弓",
     "weaponLv": null,
     "price": null,
     "might": 6,
     "hit": 90,
     "weight": 3,
     "uses": null,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "スキル『一発屋』が付く(武器スキル)",
     "desc": "スキル『一発屋』付き",
     "exclusive": false,
     "custom": true,
     "weaponSkill": "一発屋",
     "note": "v1.9.0追加(ガトー指示)。数値はキャンセルの弓と同じ。錬成の対象",
     "stars": 2
    }
   ]
  },
  "knife": {
   "comment": "出典: pegasusknight.com『アイテム/軽器』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。武器LVの概念がなく(シーフ/盗賊系職業が無条件で使用)、専用武器なし。custom:true の2種はバランス調整のためAIが考案したオリジナル武器(蒼炎の軌跡には存在しない、ガトー確認済み・ネーミング一任)。名称はカタカナで統一。 v1.6.5:ポイズンニードル→蛇毒のナイフ、シャドウエッジ→待ち伏せのダガー、ラグズキラー・銀のダガーにオリジナル武器の印(ガトー指示)。",
   "category": "knife",
   "weapons": [
    {
     "name": "ナイフ",
     "weaponLv": null,
     "price": 480,
     "might": 2,
     "hit": 100,
     "weight": 2,
     "uses": 30,
     "crit": 5,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "ダガー",
     "weaponLv": null,
     "price": 600,
     "might": 4,
     "hit": 90,
     "weight": 4,
     "uses": 30,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": null,
     "exclusive": false
    },
    {
     "name": "スティレット",
     "weaponLv": null,
     "price": 1500,
     "might": 8,
     "hit": 95,
     "weight": 8,
     "uses": 20,
     "crit": 10,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "ジェネラル・重歩兵に特効",
     "desc": "アーマー系に特効(特効のとき最低ダメージ6)",
     "exclusive": false,
     "minDamage": 3,
     "note95": "v1.9.5:特効のとき攻撃+3を削除。代わりに最低基礎保証ダメージ3(特効のときだけ。攻撃−防御が3より小さくても3、その2倍で6)(ガトー指示。特効のときだけは2回目の指示)"
    },
    {
     "name": "蛇毒のナイフ",
     "weaponLv": null,
     "price": null,
     "might": 3,
     "hit": 75,
     "weight": 4,
     "uses": null,
     "crit": 5,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "命中時、相手の能力2つ(HP・体格以外のランダム)-1",
     "desc": "当てると相手の能力2つ-1",
     "statDown": {
      "count": 2,
      "amount": 1
     },
     "exclusive": false,
     "custom": true,
     "rarity": 10,
     "note": "v1.6.5:ポイズンニードルから変更(ガトー指示)。オリジナル武器・★1・錬成の対象。HP・体格以外の能力から、違う2つをランダムに-1(戦闘中ずっと・重なる)"
    },
    {
     "name": "待ち伏せのダガー",
     "weaponLv": null,
     "price": null,
     "might": 4,
     "hit": 95,
     "weight": 2,
     "uses": 20,
     "crit": 0,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "スキル『待ち伏せ』が付く(武器スキル)",
     "desc": "スキル『待ち伏せ』付き",
     "exclusive": false,
     "custom": true,
     "note": "オリジナル武器(バランス調整用)。旧名:隠し刃→シャドウエッジ v1.6.5:シャドウエッジから名前を変更し、『必ず先攻』→武器スキル『待ち伏せ』(ガトー指示)。ほかのスキル付きの武器と同じく★2・錬成の対象(出やすさは変えない) v1.8.6:威力10→4・命中85→95・必殺10→0・重さ6→2(ガトー指示。前の数値は新しい『暗殺者のダガー』へ)",
     "weaponSkill": "待ち伏せ",
     "stars": 2
    },
    {
     "name": "暗殺者のダガー",
     "weaponLv": null,
     "price": null,
     "might": 10,
     "hit": 85,
     "weight": 6,
     "uses": 20,
     "crit": 10,
     "range": [
      1,
      1
     ],
     "weaponExp": 1,
     "effect": "スキル『影』が付く(武器スキル)",
     "desc": "スキル『影』付き",
     "exclusive": false,
     "custom": true,
     "note": "v1.8.6追加(ガトー指示)。v1.8.5までの待ち伏せのダガーの数値(威力10・命中85・必殺10・重さ6)と『待ち伏せ』に、『影』を足した武器。★4(rarity 2) v1.9.3:『待ち伏せ』を削除(ガトー指示)。武器スキルは『影』だけ",
     "weaponSkill": "影",
     "stars": 4,
     "weaponSkills": [
      "影"
     ],
     "rarity": 2
    },
    {
     "name": "ラグズキラー",
     "weaponLv": "D",
     "price": null,
     "might": 9,
     "hit": 65,
     "weight": 8,
     "uses": null,
     "crit": 5,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": "カラス・サギ・タカ・猫・獅子・獣牙族・白竜・竜鱗族・虎・赤竜・鳥翼族・黒竜に特効",
     "desc": "ラグズに特効",
     "exclusive": false,
     "rarity": 5,
     "note": "v1.6.3追加(ガトー指示)。短剣(軽器)・ランクD・★★(rarity 5) v1.6.5:オリジナル武器の印◆(ガトー指示)",
     "custom": true
    },
    {
     "name": "銀のダガー",
     "weaponLv": "A",
     "price": null,
     "might": 12,
     "hit": 85,
     "weight": 7,
     "uses": null,
     "crit": 5,
     "range": [
      1,
      1
     ],
     "weaponExp": null,
     "effect": null,
     "exclusive": false,
     "note": "v1.6.3追加(ガトー指示)。ランクA(★★★★) v1.6.5:オリジナル武器の印◆(ガトー指示。レア度は★4のまま rarity 2)",
     "custom": true,
     "rarity": 2
    }
   ]
  },
  "flame": {
   "comment": "出典: pegasusknight.com『アイテム/炎』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。炎は全種、猫・獅子・虎に共通で特効がある。メティオは射程3~10の攻城兵器のため、弓の攻城兵器4種と同じ方針でランダム抽選から除外(exclusive:true)。custom:trueの1種は魔道士の選択肢を広げるためAIが考案したオリジナル武器(蒼炎の軌跡には存在しない、ガトー確認済み・ネーミング一任)。 v1.3.0:紅蓮の書の『やけど』を『燃焼』(毎ターン最大HPの20%)に変更。 v1.3.4:レクスフレイムを追加(ガトー提供)。 v1.6.7:炎の特効(獣牙族)が実際には効いていなかったため、全種に獣牙族特効を追加(config.js categoryEffectiveTargets.flame、ガトー指示)。ファイアー・エルファイアー・ボルガノン・メティオに desc を追加。",
   "category": "flame",
   "effectivenessNote": "このカテゴリの武器は全て、獣牙族(猫・虎)に特効を持つ(v1.6.7から実際に効く)",
   "weapons": [
    {
     "name": "ファイアー",
     "weaponLv": "E",
     "price": 560,
     "might": 3,
     "hit": 95,
     "weight": 3,
     "uses": 40,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 1,
     "effect": "燃焼付与",
     "exclusive": false,
     "desc": "獣牙族に特効/燃焼付与",
     "note95": "v1.9.5:燃焼付与を追加(ガトー指示)"
    },
    {
     "name": "エルファイアー",
     "weaponLv": "D",
     "price": 1800,
     "might": 5,
     "hit": 85,
     "weight": 5,
     "uses": 30,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "燃焼付与",
     "exclusive": false,
     "desc": "獣牙族に特効/燃焼付与",
     "stars": 2,
     "note95": "v1.9.5:燃焼付与を追加(ガトー指示)"
    },
    {
     "name": "ボルガノン",
     "weaponLv": "A",
     "price": 2000,
     "might": 11,
     "hit": 85,
     "weight": 8,
     "uses": 20,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "燃焼付与",
     "exclusive": false,
     "desc": "獣牙族に特効/燃焼付与",
     "note95": "v1.9.5:燃焼付与を追加(ガトー指示)",
     "note96": "v1.9.6:威力+2(9→11)・重さ-1(9→8)(ガトー指示)"
    },
    {
     "name": "メティオ",
     "weaponLv": "C",
     "price": 750,
     "might": 11,
     "hit": 70,
     "weight": 11,
     "uses": 5,
     "crit": 0,
     "range": [
      3,
      10
     ],
     "weaponExp": 3,
     "effect": "燃焼付与",
     "exclusive": true,
     "exclusiveOwner": null,
     "notes": "攻城兵器(範囲3~10)。1対1闘技場のランダム抽選からは除外(弓の攻城兵器と同方針)",
     "desc": "獣牙族に特効/燃焼付与",
     "note95": "v1.9.5:燃焼付与を追加(ガトー指示)"
    },
    {
     "name": "紅蓮の書",
     "weaponLv": null,
     "price": null,
     "might": 7,
     "hit": 90,
     "weight": 10,
     "uses": 15,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "猫・獅子・虎に特効/燃焼付与(命中時、対象に2ターンの継続ダメージ。毎ターンHPの13%を失う)",
     "desc": "獣牙族に特効/燃焼付与",
     "exclusive": false,
     "custom": true,
     "note": "オリジナル武器(バランス調整用)、上位枠。威力-4調整済み",
     "note95": "v1.9.5:命中+15(75→90。ガトー指示)",
     "weaponSkill": "武器破壊",
     "note96": "v1.9.6:威力-2(9→7)、武器スキル『武器破壊』(ガトー指示)"
    },
    {
     "name": "レクスフレイム",
     "weaponLv": "S",
     "price": null,
     "might": 14,
     "hit": 85,
     "weight": 12,
     "uses": 20,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "獣牙族に特効/速さ+3/燃焼付与",
     "exclusive": false,
     "note": "v1.3.4追加(ガトー提供)。蒼炎では未使用データ(正式登場は暁の女神)。内部名FORBLAZE。炎の共通特効(猫・獅子・虎)に加えて獣牙族に特効",
     "desc": "獣牙族に特効/速さ+3/燃焼付与",
     "note95": "v1.9.5:燃焼付与を追加(ガトー指示)"
    }
   ]
  },
  "thunder": {
   "comment": "出典: pegasusknight.com『アイテム/雷』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。雷は全種、白竜・赤竜・黒竜に共通で特効がある。サンダーストームは射程3~10の攻城兵器のため除外(exclusive:true)。custom:trueの1種は魔道士の選択肢を広げるためAIが考案したオリジナル武器(蒼炎の軌跡には存在しない、ガトー確認済み・ネーミング一任)。 v1.3.4:レクスボルトをキャラ生成の抽選に解禁(ガトー指示)。",
   "category": "thunder",
   "effectivenessNote": "このカテゴリの武器は全て、白竜・赤竜・黒竜に特効を持つ",
   "weapons": [
    {
     "name": "サンダー",
     "weaponLv": "E",
     "price": 600,
     "might": 4,
     "hit": 85,
     "weight": 3,
     "uses": 40,
     "crit": 5,
     "range": [
      1,
      2
     ],
     "weaponExp": 1,
     "effect": null,
     "exclusive": false,
     "desc": "竜鱗族・ドラゴンナイト系に特効",
     "note": "v1.8.6:雷の武器はすべて竜鱗族・ドラゴンナイト系に特効(ガトー指示)"
    },
    {
     "name": "エルサンダー",
     "weaponLv": "D",
     "price": 1950,
     "might": 7,
     "hit": 75,
     "weight": 6,
     "uses": 30,
     "crit": 10,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "desc": "竜鱗族・ドラゴンナイト系に特効",
     "note": "v1.8.6:雷の武器はすべて竜鱗族・ドラゴンナイト系に特効(ガトー指示)",
     "stars": 2
    },
    {
     "name": "トロン",
     "weaponLv": "A",
     "price": 2200,
     "might": 10,
     "hit": 85,
     "weight": 7,
     "uses": 20,
     "crit": 5,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "desc": "竜鱗族・ドラゴンナイト系に特効/当たると技の確率で麻痺",
     "note": "v1.8.6:雷の武器はすべて竜鱗族・ドラゴンナイト系に特効(ガトー指示)",
     "paralyzeOnHit": true,
     "note96": "v1.9.6:当たると技の確率で相手を麻痺(ガトー指示)"
    },
    {
     "name": "サンダーストーム",
     "weaponLv": "C",
     "price": 800,
     "might": 13,
     "hit": 65,
     "weight": 13,
     "uses": 5,
     "crit": 5,
     "range": [
      3,
      10
     ],
     "weaponExp": 3,
     "effect": null,
     "exclusive": true,
     "exclusiveOwner": null,
     "notes": "攻城兵器(範囲3~10)。1対1闘技場のランダム抽選からは除外(弓の攻城兵器と同方針)",
     "desc": "竜鱗族・ドラゴンナイト系に特効",
     "note": "v1.8.6:雷の武器はすべて竜鱗族・ドラゴンナイト系に特効(ガトー指示)"
    },
    {
     "name": "レクスボルト",
     "weaponLv": "S",
     "price": null,
     "might": 15,
     "hit": 75,
     "weight": 14,
     "uses": 20,
     "crit": 10,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "売却不可/技+3",
     "desc": "竜鱗族・ドラゴンナイト系に特効/技+3",
     "exclusive": false,
     "exclusiveOwner": null,
     "notes": "専用キャラ表記なしだが売却不可(槍のゼーンズフトと同系統)。通常ランダム抽選に含めるかは要検討(いったん除外側に寄せておく)",
     "note": "v1.3.4:キャラ生成で選べるように解禁(ガトー指示) v1.8.6:雷の武器はすべて竜鱗族・ドラゴンナイト系に特効(ガトー指示)"
    },
    {
     "name": "裂空雷",
     "weaponLv": null,
     "price": null,
     "might": 10,
     "hit": 70,
     "weight": 11,
     "uses": 15,
     "crit": 15,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "白竜・赤竜・黒竜に特効",
     "desc": "竜鱗族・ドラゴンナイト系に特効/スキル+10",
     "exclusive": false,
     "custom": true,
     "note": "オリジナル武器(バランス調整用)、上位枠。威力-4調整済み v1.8.6:雷の武器はすべて竜鱗族・ドラゴンナイト系に特効(ガトー指示)",
     "skillRate": 10,
     "note96": "v1.9.6:必殺15(武器の必殺)。必殺+15の効果は削除、スキルの発動率+10%(ガトー指示)"
    }
   ]
  },
  "wind": {
   "comment": "出典: pegasusknight.com『アイテム/風』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。風は全種、飛行系ユニット(カラス・クリミア王女・サギ・タカ・デイン国王・ドラゴンナイト・ドラゴンマスター・ファルコンナイト・ペガサスナイト)に共通で特効がある。ブリザードは射程3~10の攻城兵器のため除外(exclusive:true)。custom:trueの1種は魔道士の選択肢を広げるためAIが考案したオリジナル武器(蒼炎の軌跡には存在しない、ガトー確認済み・ネーミング一任)。 v1.3.4:レクスカリバーを追加(ガトー提供)。",
   "category": "wind",
   "flierEffectivenessNote": "このカテゴリの武器は全て、カラス・クリミア王女・サギ・タカ・デイン国王・ドラゴンナイト・ドラゴンマスター・ファルコンナイト・ペガサスナイトに特効を持つ",
   "weapons": [
    {
     "name": "ウインド",
     "weaponLv": "E",
     "price": 520,
     "might": 2,
     "hit": 100,
     "weight": 1,
     "uses": 40,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 1,
     "effect": null,
     "exclusive": false,
     "desc": "飛行系に特効",
     "note": "v1.8.6:説明に「飛行系に特効」(ガトー指示。効果は前から)"
    },
    {
     "name": "エルウインド",
     "weaponLv": "D",
     "price": 1650,
     "might": 4,
     "hit": 90,
     "weight": 2,
     "uses": 30,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "desc": "飛行系に特効",
     "note": "v1.8.6:説明に「飛行系に特効」(ガトー指示。効果は前から)",
     "stars": 2
    },
    {
     "name": "トルネード",
     "weaponLv": "A",
     "price": 1800,
     "might": 9,
     "hit": 90,
     "weight": 5,
     "uses": 20,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": null,
     "exclusive": false,
     "desc": "飛行系に特効",
     "note": "v1.8.6:説明に「飛行系に特効」(ガトー指示。効果は前から)",
     "note96": "v1.9.6:威力+3(6→9)(ガトー指示)"
    },
    {
     "name": "ブリザード",
     "weaponLv": "C",
     "price": 700,
     "might": 8,
     "hit": 75,
     "weight": 10,
     "uses": 5,
     "crit": 0,
     "range": [
      3,
      10
     ],
     "weaponExp": 3,
     "effect": null,
     "exclusive": true,
     "exclusiveOwner": null,
     "notes": "攻城兵器(範囲3~10)。1対1闘技場のランダム抽選からは除外(弓の攻城兵器と同方針)",
     "desc": "飛行系に特効",
     "note": "v1.8.6:説明に「飛行系に特効」(ガトー指示。効果は前から)"
    },
    {
     "name": "嵐風の書",
     "weaponLv": null,
     "price": null,
     "might": 7,
     "hit": 85,
     "weight": 7,
     "uses": 15,
     "crit": 5,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "カラス・クリミア王女・サギ・タカ・デイン国王・ドラゴンナイト・ドラゴンマスター・ファルコンナイト・ペガサスナイトに特効/回避+15(風のように身をかわす)",
     "desc": "飛行系に特効/回避+15",
     "exclusive": false,
     "custom": true,
     "note": "オリジナル武器(バランス調整用)、上位枠。威力-4調整済み",
     "note96": "v1.9.6:必殺5(ガトー指示)"
    },
    {
     "name": "レクスカリバー",
     "weaponLv": "S",
     "price": null,
     "might": 12,
     "hit": 85,
     "weight": 9,
     "uses": 20,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "幸運+3",
     "exclusive": false,
     "note": "v1.3.4追加(ガトー提供)。内部名FIMBULVETR。風の共通特効(飛行系)に加えて、Tanas Manorの一覧に従い鳥翼族にも特効 v1.8.6:鳥翼族に特効 → 飛行系に特効/幸運+3(ガトー指示。飛行系の特効は風の武器すべてに付いている)",
     "desc": "飛行系に特効/幸運+3"
    }
   ]
  },
  "light": {
   "comment": "出典: pegasusknight.com『アイテム/光』(ガトー提供のスクリーンショットより2026-11-01時点で転記)。光属性に共通の特効は記載なし。パージは射程3~10の攻城兵器のため除外(exclusive:true)。 v1.3.4:レクスオーラをキャラ生成の抽選に解禁(ガトー指示)。",
   "category": "light",
   "weapons": [
    {
     "name": "ライト",
     "weaponLv": "D",
     "price": 800,
     "might": 2,
     "hit": 80,
     "weight": 4,
     "uses": 40,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 1,
     "effect": "命中時、相手の命中-8",
     "exclusive": false,
     "desc": "命中時、相手の命中-8",
     "note": "v1.8.6:相手の命中率-5%を追加。★3以上の武器を持っていても錬成の対象(ガトー指示) v1.9.5:「装備中は相手の命中-5」→「当てると、その戦闘のあいだ相手の命中-5(重ならない)」(ガトー指示)",
     "note211": "v2.1.1:相手の命中-5 → -8(ガトー指示。シャインは-5のまま)"
    },
    {
     "name": "シャイン",
     "weaponLv": "C",
     "price": 2100,
     "might": 4,
     "hit": 75,
     "weight": 6,
     "uses": 30,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "命中時、相手の命中-5",
     "exclusive": false,
     "desc": "命中時、相手の命中-5",
     "note": "v1.8.6:相手の命中率-5%を追加。★3以上の武器を持っていても錬成の対象(ガトー指示) v1.9.5:「装備中は相手の命中-5」→「当てると、その戦闘のあいだ相手の命中-5(重ならない)」(ガトー指示)"
    },
    {
     "name": "リザイア",
     "weaponLv": "A",
     "price": 3000,
     "might": 7,
     "hit": 70,
     "weight": 12,
     "uses": 20,
     "crit": 0,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "敵に与えたダメージ分、自分のHPを回復",
     "desc": "与えたダメージ分HP回復",
     "exclusive": false
    },
    {
     "name": "パージ",
     "weaponLv": "B",
     "price": 1000,
     "might": 10,
     "hit": 70,
     "weight": 8,
     "uses": 5,
     "crit": 0,
     "range": [
      3,
      10
     ],
     "weaponExp": 3,
     "effect": null,
     "exclusive": true,
     "exclusiveOwner": null,
     "notes": "攻城兵器(範囲3~10)。1対1闘技場のランダム抽選からは除外(弓の攻城兵器と同方針)"
    },
    {
     "name": "レクスオーラ",
     "weaponLv": "S",
     "price": null,
     "might": 12,
     "hit": 85,
     "weight": 10,
     "uses": 20,
     "crit": 5,
     "range": [
      1,
      2
     ],
     "weaponExp": 2,
     "effect": "売却不可/守備+3",
     "desc": "守備+3",
     "exclusive": false,
     "exclusiveOwner": null,
     "notes": "専用キャラ表記なしだが売却不可(槍のゼーンズフト・雷のレクスボルトと同系統)。いったん除外側に寄せておく",
     "note": "v1.3.4:キャラ生成で選べるように解禁(ガトー指示)"
    }
   ]
  }
 }
};
