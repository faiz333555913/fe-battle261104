// v1.9.0:3対3(勝ち抜き戦)の進め方(画面とは別の、計算だけの部分)。
// ガトーの改善点リスト v1.9.0「3対3のモードを追加(人数を3体選出して0人になるまで戦う)」。
//   ・自分の3人(選んだ順に 先鋒・中堅・大将)と、相手の3人が順番に1対1で戦う。
//   ・勝ったキャラは、残りのHP(ラグズは化身ゲージ・化身の状態も)のまま次の相手と戦う。負けたキャラはそこで終わり。
//   ・どちらかのチームが0人になったら終わり。
//   ・スキルは開始のときに6人とも抽選して、最後まで同じ(トーナメントの「持ち越し」と同じ)。
//   ・決着がつかない(上限のラウンド)ときは、残りHPの割合で判定勝ち(トーナメントと同じ)。
//   ・3on3(同時に選ぶチーム戦)とは別のモード。王・フェイズ・継承などはない。
// v1.9.5:設定で「対抗戦」(format:"pair")も選べる(ガトー指示「先鋒と先鋒、2回目が中堅同士といった感じで戦うか選択できる」)。
//   先鋒どうし → 中堅どうし → 大将どうしの3試合(HPは持ち越さない)。勝ちの多いチームの勝ち(3試合とも戦う。引き分けは判定勝ちなので必ず決まる)。
//   format がない前の保存は、今までどおりの勝ち抜き戦("knockout")。
// 状態(state)はそのまま JSON にしてブラウザに保存できる形にしてある。
(function (global) {
  "use strict";
  const DB = global.GameDB;
  const B = global.Battle;
  const SIZE = 3;
  const ORDER_NAMES = ["先鋒", "中堅", "大将"];
  const isPair = (state) => !!state && state.format === "pair"; // v1.9.5
  // v2.1.7:連勝チャレンジ(原作の闘技場のように、HPが0になるまで1人で連戦する。ガトー指示)。勝ち抜き戦のしくみをそのまま使う
  //   mine は1人、foes は勝つたびに1人ずつ増える(main.js が addFoe で足す)。スキルは最初に選んだ2つ(skills と skills2)
  const isGauntlet = (state) => !!state && state.format === "gauntlet";
  function createGauntlet(me, opts = {}) {
    const state = {
      v: 1, size: 1, format: "gauntlet", foeType: "new", mine: [me.id], foes: [],
      skills: { [me.id]: opts.skill || null }, skills2: { [me.id]: opts.skill2 || null },
      weapons: { [me.id]: me.weapons.includes(opts.weapon) ? opts.weapon : me.weapons[0] },
      hp: {}, gauge: {}, at: { mine: 0, foe: 0 }, log: [], done: false, result: null, wins: 0,
    };
    return state;
  }
  // 次の相手を足す(スキルは抽選、武器は自分に一番ダメージの大きいもの)
  function addFoe(state, foe, me, rng) {
    state.foes.push({ ...foe });
    const w = bestWeapon(foe, [me]);
    state.weapons[foe.id] = w;
    state.skills[foe.id] = rng ? B.drawSkill(B.makeUnit(foe, w, "right"), rng) : null;
    return state;
  }

  // mine:自分のキャラ3人(保存されたキャラ)、foes:相手の3人(キャラ一覧のキャラ、または新しく生まれたキャラ)
  // opts:{ foeType:"list"|"new", rng }
  function create(mine, foes, opts = {}) {
    const rng = opts.rng;
    const state = {
      v: 1,
      size: SIZE,
      format: opts.format === "pair" ? "pair" : "knockout", // v1.9.5
      foeType: opts.foeType === "new" ? "new" : "list",
      mine: mine.slice(0, SIZE).map((c) => c.id),
      // 新しく生まれた相手はキャラ一覧に入らないので、中身ごと持つ
      foes: foes.slice(0, SIZE).map((c) => (opts.foeType === "new" ? { ...c } : c.id)),
      skills: {},   // キャラの key → スキル
      weapons: {},  // キャラの key → 使う武器(自分は準備で変えられる)
      hp: {},       // 勝ち残ったキャラの残りHP
      gauge: {},    // 勝ち残ったラグズの化身ゲージ { gauge, transformed }
      at: { mine: 0, foe: 0 }, // いま戦っている(次に戦う)のは何人目か
      log: [],      // [{ a, b, winner:"mine"|"foe", judge }]
      done: false,
      result: null, // "win" / "lose"
    };
    const all = mine.slice(0, SIZE).concat(foes.slice(0, SIZE));
    all.forEach((c, i) => {
      const k = i < SIZE ? c.id : keyOfFoe(state, i - SIZE);
      // v1.9.5:自分の武器は準備の画面で選んだもの(opts.weapons)。対抗戦の相手は、同じ順番の自分に合わせて選ぶ
      const own = i < SIZE && opts.weapons && c.weapons.includes(opts.weapons[c.id]) ? opts.weapons[c.id] : null;
      const w = i < SIZE ? own || c.weapons[0] : bestWeapon(c, state.format === "pair" ? [mine[i - SIZE]].filter(Boolean) : mine);
      state.weapons[k] = w;
      state.skills[k] = rng ? B.drawSkill(B.makeUnit(c, w, i < SIZE ? "left" : "right"), rng) : null;
    });
    return state;
  }
  const keyOfFoe = (state, i) => (typeof state.foes[i] === "string" ? state.foes[i] : state.foes[i].id);
  // 相手の武器:自分のチームの3人に対して、平均で一番ダメージの大きい武器(コンピューター)
  function bestWeapon(c, mine) {
    let best = c.weapons[0], score = -1;
    for (const w of c.weapons) {
      let s = 0;
      for (const m of mine) {
        const u = B.makeUnit(c, w, "right"), en = B.makeUnit(m, m.weapons[0], "left");
        const f = B.calc(u, en);
        s += f.damage * f.times * (f.hit / 100);
      }
      if (s > score) { score = s; best = w; }
    }
    return best;
  }
  // いまの組み合わせ { a:自分の key, b:相手の key }(終わっていれば null)
  function current(state) {
    if (state.done) return null;
    if (isGauntlet(state)) return state.foes[state.at.foe] ? { a: state.mine[0], b: keyOfFoe(state, state.at.foe), i: 0, j: state.at.foe } : null; // v2.1.7
    if (isPair(state)) { const n = state.log.length; return { a: state.mine[n], b: keyOfFoe(state, n), i: n, j: n }; } // v1.9.5
    return { a: state.mine[state.at.mine], b: keyOfFoe(state, state.at.foe), i: state.at.mine, j: state.at.foe };
  }
  // 試合の結果を記録する。winner:"mine"/"foe"。end:{ hp:{ left, right }, laguz:{ left, right } }(自分が left)
  function report(state, winner, end = {}, judge = false) {
    const cur = current(state);
    if (!cur) return state;
    state.log.push({ a: cur.a, b: cur.b, winner, judge: !!judge });
    if (isGauntlet(state)) {
      // v2.1.7:勝てば残りのHPのまま次の相手へ(相手は main.js が足す)。負けたら終わり
      if (winner === "mine") {
        const hp = end.hp ? end.hp.left : null;
        if (hp != null) state.hp[cur.a] = Math.max(1, hp);
        const g = end.laguz ? end.laguz.left : null;
        if (g) state.gauge[cur.a] = { gauge: g.gauge, transformed: !!g.transformed };
        state.wins = (state.wins || 0) + 1;
        state.at.foe++;
      } else { state.done = true; state.result = "lose"; }
      return state;
    }
    if (isPair(state)) {
      // v1.9.5:対抗戦。HPは持ち越さない。3試合が終わったら、勝ちの多いチームの勝ち
      if (state.log.length >= SIZE) {
        const w = wins(state);
        state.done = true; state.result = w.mine > w.foe ? "win" : "lose";
      }
      return state;
    }
    const wKey = winner === "mine" ? cur.a : cur.b;
    const side = winner === "mine" ? "left" : "right";
    const hp = end.hp ? end.hp[side] : null;
    if (hp != null) state.hp[wKey] = Math.max(1, hp);
    const g = end.laguz ? end.laguz[side] : null;
    if (g) state.gauge[wKey] = { gauge: g.gauge, transformed: !!g.transformed };
    if (winner === "mine") state.at.foe++; else state.at.mine++;
    if (state.at.foe >= SIZE) { state.done = true; state.result = "win"; }
    else if (state.at.mine >= SIZE) { state.done = true; state.result = "lose"; }
    return state;
  }
  // 戦いに出すキャラ(残りのHP・化身ゲージを入れたもの)。char は保存されたキャラ
  function fighter(state, key, char) {
    const c = { ...char };
    if (state.hp[key] != null) c.koHp = state.hp[key];
    if (state.gauge[key]) c.koGauge = { ...state.gauge[key] };
    return c;
  }
  // 倒れた(負けた)キャラか
  function isOut(state, team, i) {
    if (isPair(state)) { const x = state.log[i]; return !!x && x.winner !== team; } // v1.9.5:対抗戦は、その試合で負けたキャラ
    return team === "mine" ? i < state.at.mine : i < state.at.foe;
  }
  // v1.9.5:勝ち数 { mine, foe }
  function wins(state) {
    return state.log.reduce((a, x) => { a[x.winner]++; return a; }, { mine: 0, foe: 0 });
  }
  function valid(state, exists) {
    if (isGauntlet(state)) return !!(state.v === 1 && Array.isArray(state.mine) && state.mine.length === 1 && state.mine.every(exists) && Array.isArray(state.foes)); // v2.1.7
    return !!(state && state.v === 1 && Array.isArray(state.mine) && state.mine.length === SIZE && state.mine.every(exists)
      && Array.isArray(state.foes) && state.foes.every((f) => (typeof f === "string" ? exists(f) : f && f.id)));
  }
  global.Knockout = { SIZE, ORDER_NAMES, isPair, isGauntlet, createGauntlet, addFoe, wins, create, current, report, fighter, isOut, valid, keyOfFoe, bestWeapon };
})(window);
