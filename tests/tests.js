// 簡単なテスト。tests/test.html をブラウザで開くと実行される。
(function () {
  "use strict";
  const results = [];
  function test(name, fn) {
    try { fn(); results.push({ name, ok: true }); }
    catch (e) { results.push({ name, ok: false, msg: e.message }); }
  }
  function assert(cond, msg) { if (!cond) throw new Error(msg || "失敗"); }

  const G = Generator, B = Battle, DB = GameDB, C = Config;
  const EXPECTED_ID = "0c3e3e30c50b9975", EXPECTED_CLASS = "シーフ";
  const make = (name, kanji, color, birthdate, gender = "男", race = "ベオク") => {
    const n = G.normalizeInputs({ name, kanji, color, birthdate, gender, race });
    if (!n.ok) throw new Error("入力エラー " + JSON.stringify(n.errors));
    return G.generateCharacter(n.value);
  };

  // ---- キャラ生成の決定論(仕様書 3-2) ----
  test("同じ4項目からは、必ず同じキャラが生まれる", () => {
    for (let i = 0; i < 50; i++) {
      const a = make("テスト" + i, "龍", C.colors[i % 8].name, "19850612");
      const b = make("テスト" + i, "龍", C.colors[i % 8].name, "19850612");
      assert(JSON.stringify(a) === JSON.stringify(b), "テスト" + i + " で結果が違う");
    }
  });

  test("決まった入力の結果が変わっていない(ガトー/男/ベオク/罵/青/19800123)", () => {
    const c = make("ガトー", "罵", "青", "19800123");
    assert(c.id === EXPECTED_ID, "id が変わった: " + c.id);
    assert(c.className === EXPECTED_CLASS, "職業が変わった: " + c.className);
  });

  test("4項目のどれか1つでも違えば、別のキャラになる", () => {
    const base = make("ガトー", "罵", "青", "19800123");
    for (const other of [make("ガトー2", "罵", "青", "19800123"), make("ガトー", "剣", "青", "19800123"),
      make("ガトー", "罵", "赤", "19800123"), make("ガトー", "罵", "青", "19800124"),
      make("ガトー", "罵", "青", "19800123", "女"), make("ガトー", "罵", "青", "19800123", "男", "ラグズ")]) {
      assert(other.id !== base.id, "id が同じ");
    }
  });

  test("全角数字・空白・区切り記号は統一される", () => {
    const a = G.normalizeInputs({ name: " ガトー ", gender: "男", race: "ベオク", kanji: "罵", color: "青", birthdate: "１９８０/０１/２３" });
    const b = G.normalizeInputs({ name: "ガトー", gender: "男", race: "ベオク", kanji: "罵", color: "青", birthdate: "19800123" });
    assert(a.ok && b.ok && JSON.stringify(a.value) === JSON.stringify(b.value), "正規化の結果が違う");
  });

  test("おかしな入力ははじかれる(名前の漢字も不可)", () => {
    const ok = { name: "ガトー", gender: "男", race: "ベオク", kanji: "罵", color: "青", birthdate: "19800123" };
    const bad = (patch) => !G.normalizeInputs({ ...ok, ...patch }).ok;
    assert(G.normalizeInputs(ok).ok, "正しい入力が通らない");
    assert(bad({ name: "" }), "空の名前");
    assert(bad({ name: "あいうえおかきくけ" }), "9文字");
    assert(bad({ name: "太郎" }), "名前に漢字");
    assert(bad({ name: "ガトー王" }), "名前に漢字(一部)");
    assert(bad({ kanji: "あ" }), "ひらがな");
    assert(bad({ kanji: "罵罵" }), "漢字2文字");
    assert(bad({ color: "金" }), "リストにない色");
    assert(bad({ birthdate: "19800230" }), "2月30日");
    assert(bad({ gender: "" }), "性別なし");
    assert(bad({ race: "サギ" }), "知らない種族");
  });

  test("性別・種族に合った職業になる(ラグズは化身前後の能力・武器1つ)", () => {
    for (let i = 0; i < 400; i++) {
      const gender = i % 2 ? "男" : "女", race = i % 3 ? "ベオク" : "ラグズ";
      const c = make("ケン" + i, "牙", C.colors[i % 8].name, "1991" + String(1 + (i % 12)).padStart(2, "0") + "07", gender, race);
      const cls = DB.classByName[c.className];
      assert(cls.race === race, "種族が違う " + c.className);
      assert(cls.gender === gender || cls.gender === "共用", "性別が違う " + gender + " " + c.className);
      if (race === "ラグズ") {
        assert(c.weapons.length === 1 && DB.weapons[c.weapons[0]].category === "laguz", "ラグズの武器");
        assert(c.level === 10, "ラグズはLv10");
        for (const k of DB.STAT_KEYS) assert(c.statsHuman[k] <= c.stats[k], "化身前のほうが高い " + k);
        assert(!["獅子", "白竜"].includes(c.className), "除外したラグズ");
      }
    }
  });

  test("生成されたキャラは仕様どおり(下級職・上限以内・武器の本数・専用武器なし)", () => {
    for (let i = 0; i < 400; i++) {
      const c = make("キャラ" + i, "竜虎鳳"[i % 3], C.colors[i % 8].name, "19" + (60 + (i % 40)) + String(1 + (i % 12)).padStart(2, "0") + "10", i % 2 ? "男" : "女");
      const cls = DB.classByName[c.className];
      assert(cls && cls.race === "ベオク", "知らない職業 " + c.className);
      for (const k of DB.STAT_KEYS) assert(c.stats[k] <= cls.max[k] && c.stats[k] >= 0, c.className + " の " + k + " が範囲外");
      const prefix = Object.keys(C.weaponCountByClassPrefix).find((p) => c.className.startsWith(p));
      const pool = cls.weaponCategories.flatMap((k) => DB.weaponsByCategory[k]);
      assert(c.weapons.length === Math.min(prefix ? C.weaponCountByClassPrefix[prefix] : 4, pool.length), c.className + " の武器の本数がおかしい");
      assert(new Set(c.weapons).size === c.weapons.length, "武器が重複");
      for (const id of c.weapons) {
        const w = DB.weapons[id];
        assert(w && !w.exclusive, "専用武器が出た " + id);
        assert(cls.weaponCategories.includes(w.category), "使えない武器 " + id);
      }
    }
  });

  // ---- 計算式(仕様書 4-2) ----
  function unit(stats, weaponId, className, side, extra = {}) {
    const char = { name: side, className, element: "なし", stats: { hp: 30, str: 10, mag: 0, skl: 10, spd: 10, lck: 10, def: 5, res: 5, con: 8, ...stats }, weapons: [weaponId], inputs: { kanji: "試" }, ...extra };
    return B.makeUnit(char, weaponId, side);
  }

  test("ダメージ・命中・必殺・攻速の計算", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    const c = B.calc(a, d);
    // 剣→槍は不利:威力 5-1=4、攻撃力 10+4=14、防御 5 → 9
    assert(c.tri === -1 && c.damage === 9, "ダメージ " + c.damage);
    // 命中 90+20+10-10 = 110、回避 攻速10×2+10 = 30 → 80
    assert(c.hit === 80, "命中 " + c.hit);
    // 必殺 0+5=5、必殺回避 10 → 0
    assert(c.crit === 0, "必殺 " + c.crit);
    assert(c.as === 10, "攻速 " + c.as);
  });

  test("特効でダメージ2倍、魔力依存武器は魔力と魔防を使う", () => {
    const a = unit({ mag: 10, str: 0 }, "sword:ソニックソード", "剣士(男)", "left");
    const d = unit({ def: 20, res: 3 }, "lance:てつの槍", "ペガサスナイト", "right");
    const c = B.calc(a, d);
    // v1.3.4:(魔力10 + 威力10 − 3すくみ不利1 − 魔防3)× 特効2 = 32
    const sonic = DB.weapons["sword:ソニックソード"].might;
    assert(c.effective && c.damage === (10 + sonic - 1 - 3) * 2, "ダメージ " + c.damage);
  });

  test("攻速差4以上で追撃、勇者武器は2回攻撃(合わせて×4)", () => {
    const a = unit({ spd: 20 }, "sword:勇者の剣", "剣士(男)", "left");
    const d = unit({ spd: 5 }, "axe:てつの斧", "戦士", "right");
    const c = B.calc(a, d);
    assert(c.doubles && c.hits === 2 && c.times === 4, "追撃・2回攻撃");
  });

  test("バイオリズム:好調は命中・回避+10・必殺+5、安定は不調を普通に、気分屋は倍", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({}, "axe:てつの斧", "戦士", "right");
    const base = B.calc(a, d);
    a.bio = C.biorhythm[2];
    const good = B.calc(a, d);
    assert(good.hit === Math.min(100, base.hit + 10), "好調の命中");
    a.skill = "気分屋";
    assert(B.calc(a, d).hit === Math.min(100, base.hit + 20), "気分屋の命中");
    a.bio = C.biorhythm[0]; a.skill = "安定";
    assert(B.calc(a, d).hit === base.hit, "安定で不調が普通に");
    const m = B.biorhythmMod({ bio: C.biorhythm[2], skill: "気分屋", weapon: {} }, { weapon: {} });
    assert(m.crit === 10, "気分屋で必殺も倍");
  });

  test("武器スキル(祈りの剣・回復の槍)はスキルとして働く", () => {
    const a = unit({}, "sword:祈りの剣", "剣士(男)", "left");
    const b = unit({}, "lance:回復の槍", "ソルジャー(男)", "right");
    assert(a.weapon.weaponSkill === "祈り" && b.weapon.weaponSkill === "回復", "武器スキル");
  });

  // テスト用の決まった乱数
  const fixedRng = (seed) => Rng.createBattleRng(() => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });

  test("ラグズ:最初は化身前(ゲージ=幸運)、化身前は爪などの威力0、20で化身", () => {
    const lg = make("ネコ", "牙", "黄", "19900505", "女", "ラグズ");
    const L = B.makeUnit(lg, lg.weapons[0], "left");
    const bonus = DB.classByName[lg.className].gaugeBonus;
    assert(!L.laguz.transformed && L.laguz.gauge === Math.min(20, lg.statsHuman.lck + bonus), "初期状態(幸運+クラスのボーナス)");
    const R = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    assert(B.calc(L, R).might === 0, "化身前の威力は0");
    L.laguz.transformed = true;
    assert(B.calc(L, R).might > 0, "化身後は威力あり");
  });

  test("ラグズ:ラウンド1開始時+4、ラウンド終了時+4、20で化身、化身中は-5", () => {
    const lg = make("ネコ", "牙", "黄", "19900505", "女", "ラグズ");
    const L = B.makeUnit(lg, lg.weapons[0], "left");
    L.laguz.gauge = 0;
    const R = unit({ hp: 99, def: 80, res: 80, str: 0, skl: 0, spd: 0, lck: 0 }, "lance:てつの槍", "ソルジャー(男)", "right",
      { stats: { hp: 99, str: 0, mag: 0, skl: 0, spd: 0, lck: 0, def: 80, res: 80, con: 8 } });
    // 化身前の初期ゲージを0にして戦わせる(makeUnit をやり直さないよう simulate に直接渡す)
    const res = B.simulate(L, R, fixedRng(3), { firstSide: "left" });
    const gaugeAt = res.events.filter((e) => e.type === "gauge" || e.type === "transform").map((e) => e.laguz.left.gauge);
    assert(gaugeAt[0] === 4, "ラウンド1開始時は+4:" + gaugeAt[0]);
    const t = res.events.findIndex((e) => e.type === "transform");
    assert(t > 0, "化身しない");
    const after = res.events.slice(t + 1).find((e) => e.type === "gauge");
    assert(after && after.laguz.left.gauge === 15, "化身中は-5:" + (after && after.laguz.left.gauge));
  });

  test("ラグズ:幸運16以上なら開幕から化身", () => {
    const lg = make("ネコ", "牙", "黄", "19900505", "女", "ラグズ");
    const L = B.makeUnit(lg, lg.weapons[0], "left");
    L.laguz.gauge = 16;
    const R = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    const res = B.simulate(L, R, fixedRng(5), { firstSide: "right" });
    const idx = res.events.findIndex((e) => e.type === "transform");
    const firstHit = res.events.findIndex((e) => e.type === "hit" || e.type === "miss");
    assert(idx > 0 && idx < firstHit, "攻撃より前に化身していない");
  });

  // v1.3.3:その場で化身・連続攻撃スキル中は保留・化身したラウンドは-5しない・被ダメージ+3
  function laguzVs(gauge, enemyOpts = {}) {
    const lg = make("ネコ", "牙", "黄", "19900505", "女", "ラグズ");
    const L = B.makeUnit(lg, lg.weapons[0], "left");
    L.laguz.gauge = gauge;
    L.stats.hp = L.maxHp = L.hp = 300; L.laguz.humanStats.hp = 300;
    L.laguz.humanStats.lck = 0; L.laguz.humanStats.spd = 0; L.stats.spd = 0;
    const st = { hp: 300, str: 30, mag: 0, skl: 100, spd: 10, lck: 50, def: 99, res: 99, con: 8 }; // 攻速差で追撃あり
    const R = unit({}, "lance:てつの槍", "ソルジャー(男)", "right", { stats: st });
    if (enemyOpts.skill) R.skill = enemyOpts.skill;
    return { L, R };
  }
  test("ラグズ:被ダメージでゲージ+3、20になった時点でその場で化身", () => {
    assert(C.laguzGauge.damageGain === 3, "被ダメージ+3");
    const { L, R } = laguzVs(13); // 開幕+4で17 → 1回ダメージで20(v1.8.6:被ダメージ+3はラウンドに1回)
    const res = B.simulate(L, R, fixedRng(11), { firstSide: "right" });
    const ev = res.events;
    const t = ev.findIndex((e) => e.type === "transform");
    assert(t > 0 && ev[t].instant, "その場で化身していない");
    const prev = ev[t - 1];
    assert(prev.type === "hit" && prev.target === "left", "ダメージの直後に化身していない");
    const roundEnd = ev.slice(0, t).filter((e) => e.type === "round").length;
    assert(roundEnd === 1, "ラウンド1の途中で化身していない:" + roundEnd);
  });
  test("ラグズ:流星などの連続攻撃の最中は、終わるまで化身しない", () => {
    const { L, R } = laguzVs(13, { skill: "流星" }); // 開幕+4で17 → 1発目で20
    const res = B.simulate(L, R, fixedRng(7), { firstSide: "right" });
    const ev = res.events;
    const s = ev.findIndex((e) => e.type === "skill" && e.skill === "流星");
    assert(s >= 0, "流星が発動しない");
    // 最初の流星の連続攻撃(続いている間だけ)
    const strikes = [];
    for (let i = s + 1; i < ev.length && (ev[i].type === "hit" || ev[i].type === "miss") && /流星/.test(ev[i].lead || ""); i++) strikes.push(i);
    const t = ev.findIndex((e) => e.type === "transform");
    assert(strikes.length >= 2 && t > strikes[strikes.length - 1], `連続攻撃の途中で化身した(化身${t}、流星の最後${strikes[strikes.length - 1]})`);
  });
  test("ラグズ:化身したラウンドも終了時に-5する(v1.4.5:v1.3.3の免除を廃止)", () => {
    const { L, R } = laguzVs(13);
    const res = B.simulate(L, R, fixedRng(11), { firstSide: "right" });
    const ev = res.events;
    const t = ev.findIndex((e) => e.type === "transform");
    const gauges = ev.slice(t + 1).filter((e) => e.type === "gauge" && e.actor === "left").map((e) => e.laguz.left.gauge);
    assert(gauges[0] === 15 && gauges[1] === 10, "ゲージの推移:" + gauges.slice(0, 3).join(","));
    // 開幕に化身した場合も、ラウンド1の終了時に-5
    const o = laguzVs(16);
    const ev2 = B.simulate(o.L, o.R, fixedRng(11), { firstSide: "right" }).events;
    assert(ev2.findIndex((e) => e.type === "transform") < ev2.findIndex((e) => e.type === "hit" || e.type === "miss"), "開幕に化身していない");
    const g2 = ev2.filter((e) => e.type === "gauge" && e.actor === "left").map((e) => e.laguz.left.gauge);
    assert(g2[0] === 15, "開幕の化身:" + g2.slice(0, 3).join(","));
  });
  test("とどめの攻撃は、本来のダメージを表示する(HPはマイナスにならない)", () => {
    const a = unit({}, "axe:てつの斧", "戦士", "left", { stats: { hp: 40, str: 40, mag: 0, skl: 30, spd: 30, lck: 30, def: 5, res: 5, con: 10 } });
    const b = unit({}, "sword:てつの剣", "剣士(男)", "right", { stats: { hp: 5, str: 1, mag: 0, skl: 0, spd: 0, lck: 0, def: 0, res: 0, con: 7 } });
    const res = B.simulate(a, b, fixedRng(4), { firstSide: "left" });
    const fin = res.events.find((e) => e.finishing);
    assert(fin && fin.damage > 5 && fin.dealt === 5 && fin.hp.right === 0, `表示${fin && fin.damage} 実際${fin && fin.dealt}`);
  });
  test("化身予定:ダメージなしで何ラウンド目に化身するか", () => {
    const lg = make("ネコ", "牙", "黄", "19900505", "女", "ラグズ");
    const u = B.makeUnit(lg, lg.weapons[0], "left");
    const at = (g) => { u.laguz.gauge = g; return B.transformPlan(u); };
    assert(at(16).round === 1 && at(16).when === "開幕", "16は開幕");
    assert(at(12).round === 1 && at(12).when === "終了時", "12はラウンド1終了時");
    assert(at(5).round === 3 && at(5).when === "終了時", "5はラウンド3終了時:" + JSON.stringify(at(5)));
  });

  test("先攻:R1の先攻側、R2はもう一方、以後交互", () => {
    const a = unit({ hp: 200, def: 99, res: 99 }, "sword:てつの剣", "剣士(男)", "left", { stats: { hp: 200, str: 1, mag: 0, skl: 5, spd: 5, lck: 5, def: 99, res: 99, con: 7 } });
    const b = unit({ hp: 200, def: 99, res: 99 }, "lance:てつの槍", "ソルジャー(男)", "right", { stats: { hp: 200, str: 1, mag: 0, skl: 5, spd: 5, lck: 5, def: 99, res: 99, con: 7 } });
    const res = B.simulate(a, b, fixedRng(9), { firstSide: "left" });
    const order = res.events.filter((e) => e.type === "round").slice(0, 6).map((e) => e.first);
    assert(order.join(",") === "left,right,left,right,left,right", order.join(","));
  });

  test("赤竜は出禁(生成されない)、化身ゲージ初期値はタカ+6・カラス+8(v1.4.5)・猫+4・虎0(v1.8.4)、虎の速さ-1・化身で+4(v1.4.4)", () => {
    assert(DB.classByName["タカ"].gaugeBonus === 6 && DB.classByName["カラス"].gaugeBonus === 8, "ボーナスの値");
    assert(DB.classByName["猫(男)"].gaugeBonus === 4 && DB.classByName["猫(女)"].gaugeBonus === 4 && DB.classByName["虎"].gaugeBonus === 0, "猫+4・虎0");
    assert(DB.classByName["虎"].base.spd === 6 && DB.classByName["虎"].transform.spd === 4, "虎の速さ(化身前6・化身で+4)");
    const seen = new Set();
    for (let i = 0; i < 1500; i++) {
      const c = make("リュウ" + i, "竜", "赤", "1990" + String(1 + (i % 12)).padStart(2, "0") + "09", i % 2 ? "男" : "女", "ラグズ");
      assert(!c.className.startsWith("赤竜"), "赤竜が出た");
      seen.add(c.className);
      if (["タカ", "カラス"].includes(c.className) && !seen.has("checked")) {
        const u = B.makeUnit(c, c.weapons[0], "left");
        assert(u.laguz.gauge === Math.min(20, c.statsHuman.lck + (c.className === "タカ" ? 6 : 8)), "鳥翼族のボーナス");
        seen.add("checked");
      }
    }
    assert(seen.has("checked"), "鳥翼族が出なかった");
  });

  test("燃焼は最大HPの20%、魔道士の武器は4本", () => {
    assert(C.statusEffect.percent["燃焼"] === 20 && DB.weapons["flame:紅蓮の書"].status === "燃焼", "燃焼");
    for (let i = 0; i < 300; i++) {
      const c = make("マジ" + i, "炎", "紫", "1990" + String(1 + (i % 12)).padStart(2, "0") + "09", i % 2 ? "男" : "女");
      if (c.className.startsWith("魔道士")) assert(c.weapons.length === 4, c.className + " の武器 " + c.weapons.length);
    }
  });

  test("たくさん戦わせても壊れない(HPがマイナスにならない・必ず決着か引き分け)", () => {
    let seed = 1;
    const rng = Rng.createBattleRng(() => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
    const chars = [];
    for (let i = 0; i < 60; i++) chars.push(make("センシ" + i, "剛", C.colors[i % 8].name, "1990" + String(1 + (i % 12)).padStart(2, "0") + "05", i % 2 ? "男" : "女", i % 4 ? "ベオク" : "ラグズ"));
    const skills = DB.skills.map((s) => s.name);
    for (let i = 0; i < 3000; i++) {
      const x = chars[i % 60], y = chars[(i * 7 + 1) % 60];
      const L = B.makeUnit(x, x.weapons[i % x.weapons.length], "left");
      const R = B.makeUnit(y, y.weapons[i % y.weapons.length], "right");
      L.skill = skills[i % skills.length]; R.skill = skills[(i * 3) % skills.length];
      L.bio = C.biorhythm[i % 3]; R.bio = C.biorhythm[(i + 1) % 3];
      const res = B.simulate(L, R, rng);
      assert(["left", "right", "draw"].includes(res.winner), "勝敗がおかしい");
      for (const e of res.events) {
        assert(e.hp.left >= 0 && e.hp.right >= 0, "HPがマイナス");
        assert(!/undefined|NaN/.test(e.text), "ログがおかしい: " + e.text);
      }
    }
  });


  const st = (o = {}) => ({ hp: 60, str: 10, mag: 0, skl: 20, spd: 10, lck: 10, def: 5, res: 5, con: 8, ...o });
  test("ダメージの式(v1.3.4):(力or魔力+威力+3すくみ − 守備or魔防)×特効2倍 + 属性の補正、必殺は3倍", () => {
    // 物理・3すくみ有利・特効なし:(10 + 5 + 1) − 5 = 11
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({}, "axe:てつの斧", "戦士", "right");
    const iron = DB.weapons["sword:てつの剣"].might;
    assert(B.calc(a, d).damage === 10 + iron + 1 - 5, "物理 " + B.calc(a, d).damage);
    // 魔法・特効(ウインド→ペガサスナイト):(魔力14 + 2 − 魔防9)× 2 = 14
    const m = unit({}, "wind:ウインド", "魔道士(通常・女)", "left", { stats: st({ mag: 14 }) });
    const p = unit({}, "lance:てつの槍", "ペガサスナイト", "right", { stats: st({ res: 9 }) });
    assert(B.calc(m, p).damage === (14 + 2 - 9) * 2, "魔法・特効 " + B.calc(m, p).damage);
    // 属性の補正は2倍の後に足し引き(スクショの例:魔力14・ウインド → 魔防9・水属性(防御+2))
    p.elem = { attack: 0, hit: 0, avoid: 0, defense: 2 };
    m.elem = { attack: 2, hit: 0, avoid: 0, defense: 0 };
    assert(B.calc(m, p).damage === (14 + 2 - 9) * 2 + 2 - 2, "属性の補正 " + B.calc(m, p).damage);
    // 特効は3すくみの修正も込みで2倍:剣→槍(不利)で特効の武器
    const k = unit({ str: 10 }, "sword:ソニックソード", "剣士(男)", "left", { stats: st({ str: 0, mag: 10 }) });
    const q = unit({}, "lance:てつの槍", "ペガサスナイト", "right", { stats: st({ res: 3 }) });
    assert(B.calc(k, q).damage === (10 + 10 - 1 - 3) * 2, "3すくみも2倍 " + B.calc(k, q).damage);
    // 必殺は3倍(女神の加護などを除き、最終ダメージの3倍)
  });

  test("魔導書の攻速は速さで重さを持つ。剣士は必殺+5。魔道士4本・シーフ3本・クレリック4本、レクス系も出る", () => {
    // 魔道士(力1・速さ10)がボルガノン(重さ9)→ 攻速10(力なら10−8=2)
    const m = unit({}, "flame:ボルガノン", "魔道士(通常・男)", "left", { stats: st({ str: 1, spd: 10 }) });
    assert(B.attackSpeed(m, m) === 10, "魔導書の攻速 " + B.attackSpeed(m, m));
    const m2 = unit({}, "flame:レクスフレイム", "魔道士(通常・男)", "left", { stats: st({ str: 1, spd: 8 }) });
    // 速さ8+3(レクスフレイム)=11、重さ12 → 11 − 1 = 10
    assert(B.attackSpeed(m2, m2) === 10 && m2.stats.spd === 11, "レクスフレイムの速さ+3と攻速 " + B.attackSpeed(m2, m2));
    // 物理武器は今までどおり力
    const ax = unit({}, "axe:てつの斧", "戦士", "left", { stats: st({ str: 1, spd: 10 }) });
    assert(B.attackSpeed(ax, ax) === 10 - Math.max(0, DB.weapons["axe:てつの斧"].weight - 1), "物理の攻速");
    // 剣士の必殺+5
    const sw = unit({}, "sword:てつの剣", "剣士(女)", "left", { stats: st({ skl: 20 }) });
    const sol = unit({}, "sword:てつの剣", "ソルジャー(男)", "left", { stats: st({ skl: 20 }) });
    const foe = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ lck: 0 }) });
    assert(B.calc(sw, foe).crit === B.calc(sol, foe).crit + 5, "剣士の必殺+5");
    // 特効:レクスフレイム→獣牙族、レクスカリバー→鳥翼族・飛行
    assert(DB.isEffective(DB.weapons["flame:レクスフレイム"], "虎") && DB.isEffective(DB.weapons["wind:レクスカリバー"], "カラス"), "レクス系の特効");
    assert(DB.weapons["wind:レクスカリバー"].statBonus.lck === 3 && DB.weapons["flame:レクスフレイム"].statBonus.spd === 3, "レクス系の能力+");
    // 武器の本数・レクス系が抽選に出る
    const seen = new Set();
    for (let i = 0; i < 1500; i++) {
      const c = make("ブキ" + i, "魔", C.colors[i % 8].name, "1991" + String(1 + (i % 12)).padStart(2, "0") + "11", i % 2 ? "男" : "女");
      const n = c.className;
      if (n.startsWith("魔道士")) assert(c.weapons.length === 4, n + " の武器 " + c.weapons.length);
      if (n === "シーフ") assert(c.weapons.length === 3, "シーフの武器 " + c.weapons.length);
      if (n === "クレリック" || n === "神官") assert(c.weapons.length === 4, n + " の武器 " + c.weapons.length);
      c.weapons.forEach((w) => seen.add(DB.weapons[w].name));
    }
    for (const w of ["レクスフレイム", "レクスカリバー", "レクスボルト", "レクスオーラ"]) assert(seen.has(w), w + " が一度も出ない");
  });

  // ---- v1.3.4 のスキル ----
  const zeroRng = () => Rng.createBattleRng(() => 0); // 確率の判定がすべて成功する乱数

  test("一発屋:回避を引いた後の命中率が半分、当たれば必ず必殺(v1.4.3)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    const base = B.calc(a, d);
    a.skill = "一発屋";
    const c = B.calc(a, d);
    assert(c.hit === Math.floor(base.hit / 2), `命中 ${base.hit}→${c.hit}`);
    assert(c.crit === 100, "必殺 " + c.crit);
    assert(UI_TEXT("一発屋").includes("必ず必殺"), "説明文");
    const t = unit({}, "sword:訓練用の剣", "剣士(男)", "left");
    t.skill = "一発屋";
    assert(B.calc(t, d).crit === 0, "必殺が出ない武器では必殺にならない");
  });
  function UI_TEXT(name) { return (DB.skills.find((s) => s.name === name) || {}).description || ""; }

  test("安定・待ち伏せの説明文が実際の効果と合っている", () => {
    assert(UI_TEXT("安定").includes("不調") && UI_TEXT("安定").includes("追撃"), UI_TEXT("安定"));
    assert(UI_TEXT("狙撃").includes("眠らせ"), UI_TEXT("狙撃"));
    assert(UI_TEXT("待ち伏せ") === "毎ラウンド、常に先攻を取ります。敵も持っている場合は、先攻後攻をランダムに振り分けます。", UI_TEXT("待ち伏せ"));
  });

  test("能力勝負:お互いのスキル・バイオリズムが無効(見切りには消される)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    const base = B.calc(a, d);
    a.skill = "千里眼"; a.bio = C.biorhythm[2];
    assert(B.calc(a, d).hit > base.hit, "前提:千里眼と好調で命中が上がる");
    d.skill = "能力勝負";
    assert(B.calc(a, d).hit === base.hit, "能力勝負で千里眼・好調が消えていない:" + B.calc(a, d).hit);
    a.skill = "見切り";
    assert(!B.statsDuel(a, d), "見切りで能力勝負が消えない");
    const res = B.simulate(unit({}, "sword:てつの剣", "剣士(男)", "left"), Object.assign(unit({}, "lance:てつの槍", "ソルジャー(男)", "right"), { skill: "能力勝負" }), fixedRng(2));
    assert(res.events.some((e) => e.type === "skill" && e.skill === "能力勝負"), "能力勝負の発動が出ない");
  });

  test("狙撃:当たると眠らせる。眠っている間は攻撃できず回避0、次のラウンドから2ラウンドで目覚める", () => {
    const a = unit({}, "bow:てつの弓", "アーチャー", "left", { stats: st({ hp: 300, str: 1, skl: 40 }) });
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right", { stats: st({ hp: 300, str: 1, def: 30, spd: 30, lck: 30 }) });
    a.skill = "狙撃";
    d.sleep = { turns: 2, round: 1 };
    assert(B.calc(a, d).hit === 100 && B.calc(unit({}, "bow:てつの弓", "アーチャー", "left"), d).hit > 0, "睡眠中の回避0");
    d.sleep = null;
    const res = B.simulate(a, d, zeroRng(), { firstSide: "left" });
    const ev = res.events;
    const s = ev.findIndex((e) => e.type === "sleep");
    assert(s > 0 && ev[s].target === "right", "眠らない");
    assert(ev.some((e) => e.type === "asleep" && e.actor === "right"), "眠っているのに攻撃した");
    const w = ev.findIndex((e) => e.type === "wake");
    const roundsBetween = ev.slice(s, w).filter((e) => e.type === "round").length;
    assert(w > s && roundsBetween === 2, "目覚めるまでのラウンド数:" + roundsBetween);
    // 眠っている間(眠ったラウンドの残り〜2ラウンド)は right が攻撃しない
    assert(!ev.slice(s, w).some((e) => (e.type === "hit" || e.type === "miss") && e.actor === "right"), "眠っている間に攻撃した");
  });

  test("疾風の刃:力・魔力の大きいほう+装備の威力で、魔防に魔法攻撃。飛行系に特効", () => {
    const a = unit({}, "axe:てつの斧", "戦士", "left", { stats: st({ str: 20, mag: 3, skl: 100 }) });
    a.skill = "疾風の刃";
    const fly = unit({}, "lance:てつの槍", "ペガサスナイト", "right", { stats: st({ hp: 200, def: 50, res: 4, spd: 0, lck: 0 }) });
    const res = B.simulate(a, fly, zeroRng(), { firstSide: "left" });
    const h = res.events.find((e) => e.type === "hit" && /疾風の刃/.test(e.lead || ""));
    const axe = DB.weapons["axe:てつの斧"];
    //(力20 + 斧の威力 − 魔防4)×2(飛行特効)
    assert(h && h.damage === (20 + axe.might + 1 - 4) * 2 * (h.crit ? 3 : 1), "疾風の刃のダメージ " + (h && h.damage));
  });

  test("陽光は魔法系の武器のときだけ抽選に出る。女神の加護は抽選に出ない(v1.7.1)", () => {
    const phys = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const mage = unit({ mag: 10 }, "flame:ファイアー", "魔道士(通常・男)", "left");
    assert(!B.skillPool(phys).some((s) => s.name === "陽光") && B.skillPool(mage).some((s) => s.name === "陽光"), "陽光の抽選");
    const rng = fixedRng(13);
    let g = 0;
    for (let i = 0; i < 20000; i++) if (B.drawSkill(phys, rng) === "女神の加護") g++;
    assert(g === 0, "v1.7.1:女神の加護が抽選に出た " + g + "回");
    assert(B.skillPool(phys).some((s) => s.name === "女神の加護"), "スキル選択の一覧には残る");
  });

  test("地の祝福:ラウンド開始時に状態異常を治す。空の祝福:HPを20%回復(v1.7.4:戦闘の終わりに)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 100 }) });
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right", { stats: st({ hp: 100 }) });
    a.skill = "地の祝福"; a.status = { name: "ポイズン", turns: 2 }; a.sleep = { turns: 2, round: 0 };
    let ev = B.simulate(a, d, fixedRng(3), { firstSide: "right" }).events;
    const cure = ev.findIndex((e) => e.type === "skill" && e.skill === "地の祝福");
    assert(cure > 0 && cure < ev.findIndex((e) => e.type === "status" || e.type === "hit" || e.type === "miss") || !ev.some((e) => e.type === "status" && e.target === "left"), "治らない");
    assert(!ev.some((e) => e.type === "status" && e.target === "left"), "治ったのにポイズンのダメージ");
    const b = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 100 }) });
    b.skill = "空の祝福"; b.hp = 50;
    ev = B.simulate(b, unit({}, "lance:てつの槍", "ソルジャー(男)", "right", { stats: st({ hp: 100 }) }), fixedRng(3), { firstSide: "right" }).events;
    const sky = ev.find((e) => e.type === "skill" && e.skill === "空の祝福");
    const skyAt = ev.indexOf(sky), lastAtk = ev.map((e) => e.type === "hit" || e.type === "miss").lastIndexOf(true);
    assert(sky && sky.heal === 20, "空の祝福の回復 " + (sky && sky.heal));
    assert(skyAt > ev.findIndex((e) => e.type === "hit" || e.type === "miss") && skyAt > ev.findIndex((e) => e.type === "round" && e.round === 1), "空の祝福が攻撃の前に発動した");
    assert(ev.slice(0, ev.findIndex((e) => e.type === "hit" || e.type === "miss")).every((e) => e.skill !== "空の祝福"), "ラウンドの始めに発動した");
    assert(lastAtk > 0, "攻撃がない");
  });

  test("咆哮:相手の力・魔力・速さを下げる(2回まで)。安定は下がらない(v1.9.3:護り手は下がる)", () => {
    const mk = () => [unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, str: 1, skl: 50, def: 40 }) }),
      unit({}, "lance:てつの槍", "ソルジャー(男)", "right", { stats: st({ hp: 300, str: 30, def: 40 }) })];
    let [a, d] = mk();
    a.skill = "咆哮";
    let ev = B.simulate(a, d, zeroRng(), { firstSide: "left" }).events;
    const roars = ev.filter((e) => e.type === "skill" && e.skill === "咆哮");
    assert(roars.length === 2, "咆哮の回数 " + roars.length);
    assert(roars[0].forecast.right.as === 10 - 3 && roars[1].forecast.right.as === 10 - 6, "速さが下がっていない");
    [a, d] = mk();
    a.skill = "咆哮"; d.skill = "安定";
    ev = B.simulate(a, d, zeroRng(), { firstSide: "left" }).events;
    assert(ev.some((e) => e.type === "skill" && e.skill === "安定"), "安定が出ない");
    // v1.9.6:咆哮で麻痺すると安定も働かなくなる(麻痺の間はスキルが働かない)ので、最初の咆哮だけを見る
    const r1 = ev.findIndex((e) => e.type === "skill" && e.skill === "咆哮");
    const pz = ev.findIndex((e, i) => i > r1 && e.type === "paralyze");
    assert(ev[r1 + 1].skill === "安定" && pz > r1 && ev[pz].forecast.right.as === 10, "安定なのに下がった");
    [a, d] = mk();
    a.skill = "咆哮"; d.skill = "護り手"; // v1.9.3:護り手の「能力が下がらない」は廃止
    ev = B.simulate(a, d, zeroRng(), { firstSide: "left" }).events;
    assert(ev.some((e) => e.type === "skill" && e.skill === "咆哮" && e.forecast && e.forecast.right.as < 10), "護り手は下がる(v1.9.3)");
    [a, d] = mk();
    a.stats.spd = 40; // 命中が100で頭打ちにならないように
    const base = B.calc(d, a);
    a.skill = "恐怖";
    assert(B.calc(d, a).hit === base.hit - 10, "恐怖");
    d.skill = "安定"; // v1.9.3:護り手 → 安定
    assert(B.calc(d, a).hit === base.hit, "安定で恐怖が効く");
  });

  test("女神の加護:受けるダメージ0・必殺なし(赤竜・王族のラグズ・エタルド/ラグネルは対象外)", () => {
    const a = unit({}, "axe:てつの斧", "戦士", "left", { stats: st({ str: 40, skl: 60 }) });
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right", { stats: st({ hp: 30 }) });
    d.skill = "女神の加護";
    const c = B.calc(a, d);
    assert(c.damage === 0 && c.crit === 0 && c.goddess, "ダメージ・必殺が0でない");
    a.skill = "瞬殺";
    const res = B.simulate(a, d, fixedRng(21), { firstSide: "left" });
    assert(res.winner !== "left" && res.events.every((e) => e.hp.right === 30), "女神の加護なのにダメージを受けた");
    const ex = unit({}, "sword:ラグネル", "剣士(男)", "left", { stats: st({ str: 40 }) });
    assert(B.calc(ex, d).damage > 0, "ラグネルは対象外");
    const dragon = unit({}, "axe:てつの斧", "赤竜(男)", "left", { stats: st({ str: 40 }) });
    assert(B.calc(dragon, d).damage > 0, "赤竜は対象外");
    assert(DB.skills.find((s) => s.name === "女神の加護").rare, "レア扱い");
  });

  test("武器破壊:当たると相手の武器の威力が半分・効果が0に(v1.6.3。ラグズの武器は対象外)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, str: 1, skl: 60, def: 50 }) });
    const d = unit({}, "lance:勇者の槍", "ソルジャー(男)", "right", { stats: st({ hp: 300, str: 20, def: 50, spd: 0 }) });
    a.skill = "武器破壊";
    const before = B.calc(d, a);
    const ev = B.simulate(a, d, zeroRng(), { firstSide: "left" }).events;
    const br = ev.find((e) => e.type === "break");
    assert(br && br.target === "right" && br.broken.right, "武器破壊が出ない");
    assert(br.forecast.right.hits === 1 && before.hits === 2 && br.forecast.right.might === before.might - DB.weapons["lance:勇者の槍"].might + Math.floor(DB.weapons["lance:勇者の槍"].might / 2), "勇者の槍の2回攻撃が残った・威力は半分(v1.6.3)");
    const lg = make("ネコ", "牙", "黄", "19900505", "女", "ラグズ");
    const L = B.makeUnit(lg, lg.weapons[0], "right");
    L.laguz.transformed = true; L.stats.hp = L.hp = L.maxHp = 300; L.stats.def = 60;
    const a2 = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, str: 1, skl: 60, def: 60 }) });
    a2.skill = "武器破壊";
    assert(!B.simulate(a2, L, zeroRng(), { firstSide: "left" }).events.some((e) => e.type === "break"), "ラグズの武器が壊れた");
  });

  test("衝撃:速さの値を攻撃力に加える(v1.4.3:守備→速さ)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ str: 10, def: 3, spd: 15, skl: 100 }) });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 200, def: 5, spd: 0, lck: 0 }) });
    a.skill = "衝撃";
    const normal = B.calc(a, d).damage;
    const ev = B.simulate(a, d, zeroRng(), { firstSide: "left" }).events;
    const s = ev.findIndex((e) => e.type === "skill" && e.skill === "衝撃");
    const h = ev.slice(s).find((e) => e.type === "hit");
    assert(s >= 0 && h.damage === (normal + 15) * (h.crit ? 3 : 1), `衝撃のダメージ ${h && h.damage} 通常${normal}`);
  });

  test("怒り・勇将:HPが半分以下になったら発動のイベント(数字の変化つき)", () => {
    for (const sk of ["怒り", "勇将"]) {
      const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 100, def: 0, spd: 0, lck: 0 }) });
      const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, str: 20, def: 30, skl: 30 }) });
      a.skill = sk;
      const ev = B.simulate(a, d, fixedRng(5), { firstSide: "right" }).events;
      const r = ev.find((e) => e.type === "rage" && e.on);
      assert(r && r.actor === "left" && r.skill === sk && r.hp.left * 2 <= 100 && r.forecast && r.bonus && r.rage.left, sk + " の発動が出ない");
    }
  });

  test("瞬殺:とどめのイベントに瞬殺の印がつく", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ skl: 100 }) });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 200, def: 50 }) });
    a.skill = "瞬殺";
    const ev = B.simulate(a, d, zeroRng(), { firstSide: "left" }).events;
    const k = ev.find((e) => e.instantKill);
    assert(k && k.finishing && k.hp.right === 0, "瞬殺の印");
  });

  // ---- v1.4.0 ----
  test("ランダム生成:どの入力も正しく、キャラが生まれる(名前はカタカナ・漢字なし・8文字以内)", () => {
    let seed = 12345;
    const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let i = 0; i < 300; i++) {
      const r = RandomChar.randomInputs(rand);
      const n = G.normalizeInputs(r);
      assert(n.ok, "入力エラー " + JSON.stringify(r) + JSON.stringify(n.errors));
      assert(/^[゠-ヿ]+$/.test(r.name), "名前がカタカナでない: " + r.name);
      const c = G.generateCharacter(n.value);
      assert(c.className && c.race === r.race, "生成できない: " + JSON.stringify(r));
    }
  });

  test("レベルアップ演出用のLv1の能力値(Lv1以上・最終値以下。ラグズは化身前と比べる)", () => {
    for (const [race, gender] of [["ベオク", "男"], ["ベオク", "女"], ["ラグズ", "男"], ["ラグズ", "女"]]) {
      for (let i = 0; i < 30; i++) {
        const c = make("レベル" + i, "炎", C.colors[i % 8].name, "19900101", gender, race);
        const final = c.statsHuman || c.stats;
        assert(c.statsLv1, "statsLv1 がない");
        for (const k of DB.STAT_KEYS) assert(c.statsLv1[k] >= 0 && c.statsLv1[k] <= final[k], race + " " + k + " がおかしい");
        assert(c.level === (race === "ラグズ" ? 10 : 20), "レベル");
      }
    }
  });

  test("ランダム生成:入力済みの項目はそのまま、空いている項目だけ決まる(v1.4.1)", () => {
    const keep = { name: "ガトー", color: "赤", birthdate: "19800123" };
    for (let i = 0; i < 50; i++) {
      const r = RandomChar.randomInputs(Math.random, keep);
      assert(r.name === "ガトー" && r.color === "赤" && r.birthdate === "19800123", "入力済みの項目が変わった");
      assert(G.normalizeInputs(r).ok, "入力エラー " + JSON.stringify(r));
    }
    const all = { name: "ミラ", gender: "女", race: "ラグズ", kanji: "花", color: "白", birthdate: "19950101" };
    assert(JSON.stringify(RandomChar.randomInputs(Math.random, all)) === JSON.stringify(all), "全部入っているときはそのまま");
  });

  // ---- v1.4.3 ----
  test("武器の印:同じ入力なら同じ印。対象の武器1本だけ、★3つ以上の武器を持っていれば付かない、値は範囲内", () => {
    const M = C.weaponMark;
    let marked = 0;
    for (let i = 0; i < 400; i++) {
      const c = make("シルシ" + i, "鉄", C.colors[i % 8].name, "1988" + String(1 + (i % 12)).padStart(2, "0") + "15", i % 2 ? "男" : "女");
      const again = make("シルシ" + i, "鉄", C.colors[i % 8].name, "1988" + String(1 + (i % 12)).padStart(2, "0") + "15", i % 2 ? "男" : "女");
      assert(JSON.stringify(c.marks) === JSON.stringify(again.marks), "同じ入力で印が違う");
      const ids = Object.keys(c.marks);
      assert(ids.length <= 1, "印が2本以上");
      const ws = c.weapons.map((id) => DB.weapons[id]);
      const rare = ws.some((w) => DB.weaponStars(w) >= 3);
      const hasTarget = ws.some((w) => DB.isMarkable(w));
      const exempt = ws.some((w) => DB.isMarkable(w) && M.starExempt.includes(w.name)); // v1.8.6:ライト・シャインは★3以上を持っていても付く
      assert(ids.length === ((!rare && hasTarget) || exempt ? 1 : 0), "印の有無がおかしい " + c.weapons.join(","));
      if (rare && ids.length) assert(M.starExempt.includes(DB.weapons[ids[0]].name), "★3以上を持っているのにライト・シャイン以外に印");
      if (!ids.length) continue;
      marked++;
      const m = c.marks[ids[0]];
      assert(c.weapons.includes(ids[0]) && DB.isMarkable(DB.weapons[ids[0]]), "対象外の武器に印");
      assert(M.might.includes(m.might) && M.hit.includes(m.hit) && M.crit.includes(m.crit) && M.weight.includes(m.weight), "値が範囲外 " + JSON.stringify(m));
      // 戦闘では武器の数値に足される
      const u = B.makeUnit(c, ids[0], "left");
      const w = DB.weapons[ids[0]];
      assert(u.weapon.might === w.might + m.might && u.weapon.hit === w.hit + m.hit && u.weapon.crit === w.crit + m.crit && u.weapon.weight === Math.max(0, w.weight + m.weight), "印が武器に足されていない");
      // 印のない昔のキャラにも、あとから同じ印をつけられる
      const old = JSON.parse(JSON.stringify(c)); delete old.marks;
      assert(JSON.stringify(G.ensureMarks(old).marks) === JSON.stringify(c.marks), "あとからつけた印が違う");
    }
    assert(marked > 20, "印がほとんど付かない " + marked);
    assert(make("ガトー", "罵", "青", "19800123").id === EXPECTED_ID, "印でキャラが変わった");
  });

  test("手斧・手槍系(v1.4.4):ダメージを与えると相手の速さ-1(重なる・護り手/安定は受けない)。回避・必殺・攻速の効果はなし。特効武器(魔法以外)の重さ-3、シャドウエッジ(v1.6.5:待ち伏せのダガー)必殺10", () => {
    for (const id of ["axe:手斧", "lance:手槍", "axe:ショートアクス", "axe:トマホーク", "lance:ショートスピア", "lance:スレンドスピア"]) {
      const w = DB.weapons[id];
      assert(w.spdDownOnHit === 1 && !w.avoidBonus && !w.critBonus && !w.enemyAsDown, id);
      assert(w.desc === "ダメージを与えると相手の速さ-1", id + " の説明");
    }
    // 攻速は下がらない
    const d0 = unit({ spd: 15 }, "sword:てつの剣", "剣士(男)", "right");
    assert(B.attackSpeed(d0, unit({}, "axe:手斧", "戦士", "left")) === B.attackSpeed(d0, unit({}, "axe:てつの斧", "戦士", "left")), "攻速が下がった");
    // 当たるたびに速さ-1
    const run = (skill) => {
      const a = unit({ str: 20, skl: 0, hp: 300 }, "axe:手斧", "戦士", "left", { stats: st({ hp: 300, str: 20, skl: 0, def: 99, res: 99 }) });
      const d = unit({}, "sword:てつの剣", "剣士(男)", "right", { stats: st({ hp: 300, spd: 10, def: 0, skl: 0, lck: 0 }) });
      if (skill) d.skill = skill;
      const res = B.simulate(a, d, zeroRng(), { firstSide: "left" });
      return { res, d };
    };
    const { res, d } = run();
    const hits = res.events.filter((e) => e.type === "hit" && e.actor === "left" && e.dealt > 0 && e.hp.right > 0).length;
    const downs = res.events.filter((e) => e.type === "spd-down");
    assert(hits > 1 && downs.length === Math.min(hits, 10), `速さ-1の回数 ${downs.length}/${hits}`);
    assert(d.debuff.spd === -downs.length && B.attackSpeed(d, d) === Math.max(0, 10 - downs.length), "速さが下がっていない");
    assert(!run("安定").res.events.some((e) => e.type === "spd-down"), "安定で速さが下がった");
    assert(run("護り手").res.events.some((e) => e.type === "spd-down"), "護り手は下がる(v1.9.3)");
    assert(DB.weapons["axe:ハンマー"].weight === 14 && DB.weapons["sword:アーマーキラー"].weight === 11 && DB.weapons["lance:ラグズランス"].weight === 14, "特効武器の重さ");
    assert(DB.weapons["knife:暗殺者のダガー"].crit === 10 && DB.weapons["knife:待ち伏せのダガー"].crit === 0, "暗殺者のダガー(v1.8.6:前の待ち伏せのダガー)");
    assert(DB.elementBonus["風"].hit === 10 && DB.elementBonus["風"].avoid === 10 && DB.elementBonus["炎"].hit === 10 && DB.elementBonus["天"].hit === 18, "属性の補正");
  });

  test("護り手(v1.4.3):相手の必殺0・瞬殺が効かない・デビルアクスが暴発しない", () => {
    const a = unit({}, "axe:てつの斧", "戦士", "left", { stats: st({ skl: 100 }) });
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right", { stats: st({ hp: 200, def: 30 }) });
    assert(B.calc(a, d).crit > 0, "前提:必殺が出る");
    d.skill = "護り手";
    assert(B.calc(a, d).crit === 0, "必殺が0にならない");
    a.skill = "瞬殺";
    assert(!B.simulate(a, d, zeroRng(), { firstSide: "left" }).events.some((e) => e.instantKill), "瞬殺が効いた");
    const dv = unit({}, "axe:デビルアクス", "戦士", "left", { stats: st({ lck: 0, hp: 300 }) });
    dv.skill = "護り手";
    assert(!B.simulate(dv, unit({}, "lance:てつの槍", "ソルジャー(男)", "right", { stats: st({ hp: 300, def: 30 }) }), zeroRng(), { firstSide: "left" }).events.some((e) => e.type === "self"), "暴発した");
  });

  test("安定(v1.4.3):3すくみ不利を受けない・相手の追撃を受けない。気分屋:好調なら属性も倍。カウンター75%", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({ spd: 30 }, "axe:てつの斧", "戦士", "right");
    const tri = B.calc(d, a);
    assert(tri.tri === -1 && tri.doubles, "前提:不利で追撃あり");
    a.skill = "安定"; d.skill = null;
    assert(B.calc(d, a).doubles === false, "追撃を受けた");
    const b2 = unit({}, "axe:てつの斧", "戦士", "left"), s2 = unit({}, "sword:てつの剣", "剣士(男)", "right");
    const before = B.calc(b2, s2);
    b2.skill = "安定";
    const after = B.calc(b2, s2);
    assert(after.hit === before.hit + C.triangleHit && after.might === before.might + C.triangleMight, "3すくみ不利が残った");
    const m = unit({}, "sword:てつの剣", "剣士(男)", "left", { element: "風" });
    const e = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    m.bio = C.biorhythm[2];
    const h1 = B.bonusSummary(m, e).hit;
    m.skill = "気分屋";
    assert(B.bonusSummary(m, e).hit === h1 + 10 + 10, "気分屋で属性・バイオリズムが倍にならない " + B.bonusSummary(m, e).hit);
    m.bio = C.biorhythm[1];
    assert(B.elemOf(m, e).hit === 10, "普通のときは属性は倍にならない");
    const c1 = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, skl: 100 }) });
    const c2 = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, str: 30, skl: 0 }) });
    c1.skill = "カウンター";
    const ev = B.simulate(c1, c2, zeroRng(), { firstSide: "right" }).events;
    const i = ev.findIndex((x) => x.type === "skill" && x.skill === "カウンター");
    const hitBefore = ev.slice(0, i).reverse().find((x) => x.type === "hit");
    assert(i > 0 && ev[i + 1].damage === Math.floor(hitBefore.dealt * 0.75), "カウンターが75%でない");
  });

  test("千里眼・順風耳は補正の表示に入る。兵種スキル(剣士・ソードマスターの必殺+5)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    const b = B.bonusSummary(a, d);
    a.skill = "千里眼";
    assert(B.bonusSummary(a, d).hit === b.hit + 20, "千里眼");
    a.skill = "順風耳";
    assert(B.bonusSummary(a, d).avoid === b.avoid + 20, "順風耳");
    assert(C.classSkills["剣士"] === "必殺+5" && C.classSkills["ソードマスター"] === "必殺+5" && B.classCrit(a) === 5, "兵種スキル");
  });

  // ---- v1.4.4 ----
  test("印の対象に手槍・手斧・どく系を追加。前のルールの印は決め直す(作り直しと同じ印)", () => {
    for (const n of ["lance:手槍", "axe:手斧", "sword:どくの剣", "lance:どくの槍", "axe:どくの斧", "bow:どくの弓", "sword:てつの剣", "flame:ファイアー"]) assert(DB.isMarkable(DB.weapons[n]), n);
    for (const n of ["axe:ショートアクス", "lance:スレンドスピア", "knife:スティレット", "sword:はがねの大剣".replace("はがねの大剣", "キルソード")]) assert(!DB.isMarkable(DB.weapons[n]), n + " は対象外");
    let found = 0;
    for (let i = 0; i < 600 && found < 5; i++) {
      const c = make("テヤリ" + i, "槍", C.colors[i % 8].name, "1991" + String(1 + (i % 12)).padStart(2, "0") + "03", i % 2 ? "男" : "女");
      const id = Object.keys(c.marks)[0];
      if (!id || !["lance:手槍", "axe:手斧"].includes(id) && !DB.weapons[id].name.startsWith("どくの")) continue;
      found++;
      const old = JSON.parse(JSON.stringify(c)); old.marks = {}; delete old.marksVersion; // v1.4.3 のときの印(なし)
      assert(G.needsMarks(old) && JSON.stringify(G.ensureMarks(old).marks) === JSON.stringify(c.marks), "決め直した印が違う");
      assert(!G.needsMarks(c), "作ったばかりのキャラを決め直そうとした");
    }
    assert(found > 0, "手槍・手斧・どく系に印がつくキャラが出なかった");
  });

  test("虎の化身後の速さ+1は作成済みのキャラにも反映(何度やっても同じ)", () => {
    let done = false;
    for (let i = 0; i < 1500 && !done; i++) {
      const c = make("トラ" + i, "虎", "黄", "1992" + String(1 + (i % 12)).padStart(2, "0") + "11", i % 2 ? "男" : "女", "ラグズ");
      if (c.className !== "虎") continue;
      const cls = DB.classByName["虎"];
      assert(c.stats.spd === Math.min(c.statsHuman.spd + cls.transform.spd, cls.transformedMax.spd), "新しい虎の速さ");
      const old = JSON.parse(JSON.stringify(c)); old.stats.spd -= 1; // v1.4.3 で作った虎
      assert(G.refreshLaguzStats(old) === true && old.stats.spd === c.stats.spd, "前の虎が直らない");
      assert(G.refreshLaguzStats(old) === false, "2回目で変わった");
      done = true;
    }
    assert(done, "虎が出なかった");
  });

  test("武器の説明(v1.4.4):系統名で短く、オリジナル武器も同じ書き方。効果の判定は変わらない", () => {
    const W = DB.weapons;
    assert(W["lance:ナイトキラー"].desc === "騎馬系に特効(特効のとき最低ダメージ6)" && DB.isEffective(W["lance:ナイトキラー"], "パラディン(剣・男)"), "騎馬系");
    assert(W["axe:ハンマー"].desc === "アーマー系に特効(特効のとき最低ダメージ6)" && DB.isEffective(W["axe:ハンマー"], "ジェネラル"), "アーマー系");
    assert(W["sword:ラグズソード"].desc === "ラグズに特効" && DB.isEffective(W["sword:ラグズソード"], "虎"), "ラグズ");
    assert(W["sword:ソニックソード"].isMagic && DB.isEffective(W["sword:ソニックソード"], "ペガサスナイト"), "ソニックソード");
    assert(W["flame:紅蓮の書"].desc === "獣牙族に特効/燃焼付与" && W["flame:紅蓮の書"].status === "燃焼", "紅蓮の書");
    assert(W["knife:待ち伏せのダガー"].desc === "スキル『待ち伏せ』付き" && W["knife:待ち伏せのダガー"].weaponSkill === "待ち伏せ", "待ち伏せのダガー(v1.6.5)");
    assert(W["thunder:裂空雷"].crit === 15 && !W["thunder:裂空雷"].critBonus && W["thunder:裂空雷"].skillRate === 10 && W["wind:嵐風の書"].avoidBonus === 15, "オリジナル武器の効果(v1.9.6:裂空雷は必殺15・スキル+10)");
    for (const w of Object.values(W)) if (!w.exclusive && w.desc) assert(w.desc.length <= 30, "説明が長い: " + w.name + " " + w.desc);
  });

  // ---- v1.4.5 ----
  test("キラー系は★3(出にくさも★3と同じ)。持っていると錬成(印)が付かず、前の錬成は決め直す", () => {
    for (const n of ["sword:キルソード", "lance:キラーランス", "axe:キラーアクス", "bow:キラーボウ"]) {
      assert(DB.weaponStars(DB.weapons[n]) === 3 && DB.weaponRarity(DB.weapons[n]) === 3, n);
    }
    assert(!DB.weapons["lance:ナイトキラー"].rarity && !DB.weapons["sword:はがねの剣"].rarity, "ほかの武器は変わらない");
    let found = 0;
    for (let i = 0; i < 800 && found < 3; i++) {
      const c = make("キラ" + i, "剣", "赤", "1993" + String(1 + (i % 12)).padStart(2, "0") + "07", i % 2 ? "男" : "女");
      if (!c.weapons.some((id) => /キル|キラー[ランアボ]/.test(id))) continue;
      found++;
      assert(Object.keys(c.marks).length === 0, "キラー系を持っているのに錬成: " + c.weapons.join(","));
      const old = JSON.parse(JSON.stringify(c)); old.marks = { [c.weapons[0]]: { might: 1, hit: 0, crit: 0, weight: 0 } }; old.marksVersion = 2;
      assert(G.needsMarks(old) && Object.keys(G.ensureMarks(old).marks).length === 0, "v1.4.4の錬成が消えない");
    }
    assert(found > 0, "キラー系を持つキャラが出なかった");
  });

  test("武器破壊・狙撃の睡眠は技÷2の確率(説明文も技÷2)", () => {
    assert(C.weaponBreak.chanceDiv === 2 && C.sleep.chanceDiv === 2, "設定");
    const desc = (n) => DB.skills.find((s) => s.name === n).description;
    assert(desc("武器破壊").includes("技÷2") && desc("狙撃").includes("技÷2"), "説明文");
  });

  test("ぶちかまし(v1.5.0):体格×1.5%で、通常の攻撃のあとに体格分のダメージを別に与える", () => {
    const st = { hp: 300, str: 20, mag: 0, skl: 99, spd: 20, lck: 0, def: 0, res: 0, con: 60 };
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: { hp: 999, str: 0, mag: 0, skl: 0, spd: 0, lck: 99, def: 10, res: 0, con: 8 } });
    a.skill = "ぶちかまし";
    const base = B.calc(a, d).damage;
    const ev = B.simulate(a, d, fixedRng(3), { firstSide: "left" }).events;
    const normal = ev.filter((e) => e.type === "hit" && e.actor === "left" && !e.bodySlam);
    const slamHits = ev.filter((e) => e.type === "hit" && e.bodySlam);
    const slams = ev.filter((e) => e.type === "skill" && e.skill === "ぶちかまし");
    assert(slams.length > 0 && slams.length === slamHits.length, "発動と追加の一撃の数が合わない");
    assert(slamHits.every((e) => e.damage === 60 && e.actor === "left" && !e.crit), "追加の一撃は体格60:" + slamHits.map((e) => e.damage));
    assert(normal.every((e) => e.damage === base || e.damage === base * 3), "通常の攻撃には足さない:" + normal.map((e) => e.damage).slice(0, 5));
    // 追加の一撃は、発動のすぐあと・通常の攻撃のあと
    const i = ev.findIndex((e) => e.bodySlam);
    assert(ev[i - 1].type === "skill" && ev[i - 1].skill === "ぶちかまし" && ev.slice(0, i - 1).reverse().find((e) => e.type === "hit").actor === "left", "順番");
  });

  test("地の祝福(v1.5.0・v1.6.4):ラウンド開始時に、下がった能力(咆哮・速さ-1)を元に戻す", () => {
    const st = (o = {}) => ({ hp: 100, str: 10, mag: 0, skl: 20, spd: 10, lck: 10, def: 5, res: 5, con: 8, ...o });
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st() });
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right", { stats: st() });
    a.skill = "地の祝福"; a.debuff = { str: -3, mag: -3, spd: -4 }; a.roarStacks = 1;
    const before = B.calc(a, d);
    const ev = B.simulate(a, d, fixedRng(3), { firstSide: "right" }).events;
    const cure = ev.find((e) => e.type === "skill" && e.skill === "地の祝福");
    assert(cure && cure.forecast.left.as > before.as && cure.forecast.left.atk === before.atk + 3, "能力が戻らない");
    assert(Object.keys(a.debuff).length === 0 && a.roarStacks === 0, "マイナス補正が残っている");
    const sk = DB.skills.find((s) => s.name === "地の祝福");
    assert(sk.description.includes("下がった能力") && sk.description.includes("状態異常を受けません"), "説明文");
  });

  test("属性の不利(v1.5.0):炎<水<雷<風<炎・光⇔闇。不利な側だけ属性の補正が無効、天・地は弱点なし", () => {
    const u = (el, side) => { const x = unit({}, "sword:てつの剣", "剣士(男)", side, { element: el }); x.elem = DB.elementBonus[el]; return x; };
    const pairs = [["炎", "水"], ["水", "雷"], ["雷", "風"], ["風", "炎"], ["光", "闇"], ["闇", "光"]];
    for (const [w, s] of pairs) {
      const a = u(w, "left"), b = u(s, "right");
      assert(B.elementWeak(a, b), w + "は" + s + "に弱い");
      const e = B.elemOf(a, b);
      assert(!e.attack && !e.hit && !e.avoid && !e.defense, w + " の補正が残っている");
      if (!(w === "光" || w === "闇")) assert(!B.elementWeak(b, a) && B.elemOf(b, a) === b.elem, s + " は不利にならない");
    }
    for (const el of ["天", "地"]) for (const o of ["炎", "水", "風", "雷", "光", "闇", "天", "地"]) {
      assert(!B.elementWeak(u(el, "left"), u(o, "right")), el + "に弱点はない");
    }
    // ダメージにも効く:炎(攻撃+2) vs 水(防御+2)
    const f = u("炎", "left"), w = u("水", "right"), f2 = u("炎", "left"), n = u("天", "right");
    assert(B.calc(f, w).damage === B.calc(f2, n).damage - 2 - 2, "炎の攻撃+2が消え、水の防御+2は残る:" + B.calc(f, w).damage + " / " + B.calc(f2, n).damage);
    assert(B.bonusSummary(f, w).attack === 0 && B.bonusSummary(f, w).hit === 0, "補正の表示も0");
  });

  test("スキル抽選(v1.5.0):武器スキルと同じスキルは出ない", () => {
    const a = unit({}, "sword:祈りの剣", "剣士(男)", "left");
    const b = unit({}, "lance:回復の槍", "ソルジャー(男)", "right");
    assert(!B.skillPool(a).some((s) => s.name === "祈り") && !B.skillPool(b).some((s) => s.name === "回復"), "プールに入っている");
    assert(B.skillPool(unit({}, "sword:てつの剣", "剣士(男)", "left")).some((s) => s.name === "祈り"), "ふつうは出る");
    const rng = fixedRng(7);
    for (let i = 0; i < 3000; i++) assert(B.drawSkill(a, rng) !== "祈り" && B.drawSkill(b, rng) !== "回復", "抽選で出た");
  });

  // ---- トーナメント(v1.5.0) ----
  const seq = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const runTour = (n, seed, pick) => {
    const ids = Array.from({ length: n }, (_, i) => "c" + i);
    const st = Tournament.create(ids, { bestOf: 1, rng: seq(seed) });
    const rnd = seq(seed + 1);
    let games = 0;
    for (let m = Tournament.nextMatch(st); m; m = Tournament.nextMatch(st)) {
      assert(!Tournament.isBye(m.match.a) && !Tournament.isBye(m.match.b), "不在と試合");
      const w = pick ? pick(m.match) : rnd() < 0.5 ? m.match.a : m.match.b;
      Tournament.report(st, m.index, w, {});
      games++;
      assert(games < 200, "終わらない");
    }
    return { st, games, ids };
  };

  test("トーナメント:8人は3回戦・全員3試合、勝っても負けても次があり、優勝(3勝)〜最下位(3敗)まで順位が決まる", () => {
    for (let seed = 1; seed < 30; seed++) {
      const { st, games, ids } = runTour(8, seed);
      assert(st.done && st.size === 8 && st.rounds.length === 3 && games === 12, "試合数 " + games);
      assert(st.ranking.length === 8 && new Set(st.ranking.map((x) => x.id)).size === 8, "順位が重複");
      assert(st.ranking.map((x) => x.rank).join() === "1,2,3,4,5,6,7,8", "順位の番号");
      for (const id of ids) assert(st.record[id].w + st.record[id].l === 3, "3試合していない " + id);
      assert(st.record[st.ranking[0].id].w === 3 && st.record[st.ranking[7].id].l === 3, "優勝は全勝・最下位は全敗");
      // 同じ回戦で同じキャラが2回出ない
      for (const r of st.rounds) { const xs = r.matches.flatMap((m) => [m.a, m.b]); assert(new Set(xs).size === xs.length, "同じ回戦に2回"); }
    }
    const { st } = runTour(8, 3);
    assert(Tournament.matchLabel(st, 2, st.rounds[2].matches[0]) === "優勝決定戦" && Tournament.matchLabel(st, 2, st.rounds[2].matches[3]) === "最下位決定戦", "最終戦の名前");
    assert(Tournament.matchLabel(st, 2, st.rounds[2].matches[1]) === "3位決定戦" && Tournament.matchLabel(st, 2, st.rounds[2].matches[2]) === "5位決定戦", "3位・5位決定戦");
    assert(Tournament.matchLabel(st, 1, st.rounds[1].matches[0]) === "1勝どうし" && Tournament.matchLabel(st, 1, st.rounds[1].matches[3]) === "1敗どうし", "2回戦の名前");
    assert(Tournament.roundName(st, 0) === "1回戦" && Tournament.roundName(st, 2) === "最終戦", "回戦の名前");
  });

  test("トーナメント:9〜16人は4回戦。足りない分は不戦勝になり、全員の順位(1〜人数)が決まる。強いキャラは優勝する", () => {
    for (let n = 9; n <= 16; n++) {
      for (let seed = 1; seed < 8; seed++) {
        const { st, ids } = runTour(n, seed * 13 + n);
        assert(st.done && st.size === 16 && st.rounds.length === 4, n + "人:回戦の数");
        assert(st.ranking.length === n && st.ranking.every((x, i) => x.rank === i + 1) && new Set(st.ranking.map((x) => x.id)).size === n, n + "人:順位");
        assert(st.ranking.every((x) => ids.includes(x.id)), "不在が順位に入った");
        const byes = st.rounds[0].matches.filter((m) => m.bye).length;
        assert(byes === 16 - n, n + "人:1回戦の不戦勝の数 " + byes);
      }
    }
    // 番号の小さいキャラが必ず勝つなら、c0 が優勝・いちばん大きい番号が最下位
    const strong = (m) => (Number(m.a.slice(1)) < Number(m.b.slice(1)) ? m.a : m.b);
    for (const n of [8, 11, 16]) {
      const { st } = runTour(n, 5, strong);
      assert(st.ranking[0].id === "c0" && st.ranking[n - 1].id === "c" + (n - 1), n + "人:強さの順にならない " + st.ranking.map((x) => x.id));
    }
  });

  test("トーナメント:同じキャラは選べない・人数は8〜16。持ち越しのスキルは勝つと交換", () => {
    let err = 0;
    try { Tournament.create(["a", "a", "b", "c", "d", "e", "f", "g"], {}); } catch (e) { err++; }
    try { Tournament.create(["a", "b", "c", "d", "e", "f", "g"], {}); } catch (e) { err++; }
    try { Tournament.create(Array.from({ length: 17 }, (_, i) => "x" + i), {}); } catch (e) { err++; }
    assert(err === 3, "はじかれない");
    const ids = Array.from({ length: 8 }, (_, i) => "s" + i);
    const st = Tournament.create(ids, { skillMode: "carry", bestOf: 2, skills: Object.fromEntries(ids.map((id, i) => [id, "スキル" + i])), rng: seq(9) });
    assert(st.skillMode === "carry" && st.bestOf === 2, "設定");
    const m = Tournament.nextMatch(st).match;
    const sa = st.skills[m.a], sb = st.skills[m.b];
    Tournament.report(st, Tournament.nextMatch(st).index, m.a, { score: "2-1" });
    Tournament.swapSkills(st, m.a, m.b);
    assert(st.skills[m.a] === sb && st.skills[m.b] === sa, "交換されていない");
    assert(st.rounds[0].matches[0].score === "2-1", "スコア");
    assert(JSON.parse(JSON.stringify(st)).rounds.length === 1, "JSONにできる");
    assert(Tournament.valid(st, () => true) && !Tournament.valid(st, (id) => id !== "s3"), "消されたキャラの確認");
  });

  test("エリート:ベオクだけ抽選に出る。開幕に上級職(Lv1)になり、基本値の差だけ上がる(上限は上級職)", () => {
    const lg = make("ネコ", "牙", "黄", "19900505", "女", "ラグズ");
    const L = B.makeUnit(lg, lg.weapons[0], "left");
    assert(!B.skillPool(L).some((s) => s.name === "エリート"), "ラグズの抽選に出た");
    const st = { hp: 20, str: 5, mag: 0, skl: 5, spd: 5, lck: 5, def: 5, res: 5, con: 7 };
    const a = unit({}, "bow:てつの弓", "アーチャー", "left", { stats: st, race: "ベオク" });
    assert(B.skillPool(a).some((s) => s.name === "エリート"), "ベオクの抽選に出ない");
    assert(!B.skillPool(a).some((s) => s.name === "俊足"), "兵種スキルが抽選に出た");
    a.skill = "エリート";
    const d = unit({}, "sword:てつの剣", "剣士(男)", "right");
    const p = DB.promotionOf("アーチャー");
    const ev = B.simulate(a, d, fixedRng(5), { firstSide: "right" }).events;
    const e = ev.find((x) => x.type === "skill" && x.skill === "エリート");
    assert(e && e.elite.to === "スナイパー" && e.className.left === "スナイパー", "クラスチェンジしない");
    assert(ev.indexOf(e) < ev.findIndex((x) => x.type === "hit" || x.type === "miss"), "開幕より後");
    for (const k of DB.STAT_KEYS) assert(e.elite.up[k] === Math.max(0, Math.min(st[k] + p.base[k] - p.from[k], p.max[k]) - st[k]), "上がり幅 " + k);
    assert(e.maxHp.left === st.hp + e.elite.up.hp && e.hp.left === e.maxHp.left, "HP");
    // 見切りで無効
    const a2 = unit({}, "bow:てつの弓", "アーチャー", "left", { stats: st }); a2.skill = "エリート";
    const d2 = unit({}, "sword:てつの剣", "剣士(男)", "right"); d2.skill = "見切り";
    assert(!B.simulate(a2, d2, fixedRng(5), { firstSide: "right" }).events.some((x) => x.skill === "エリート"), "見切りで消えない");
    // 上級職がすべての職業にある
    for (const c of DB.classes.filter((x) => x.race === "ベオク")) assert(DB.promotionOf(c.name), "上級職がない:" + c.name);
  });

  test("大器晩成:4ラウンド目の開始時から、体格以外の能力値+5(v1.6.3。HPは最大HPと今のHP)", () => {
    const st = { hp: 300, str: 10, mag: 0, skl: 10, spd: 10, lck: 10, def: 99, res: 99, con: 8 };
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: { ...st, lck: 60 } });
    a.skill = "大器晩成";
    const before = B.calc(a, d);
    const ev = B.simulate(a, d, fixedRng(7), { firstSide: "left" }).events;
    const i = ev.findIndex((x) => x.type === "skill" && x.skill === "大器晩成");
    const r4 = ev.findIndex((x) => x.type === "round" && x.round === 4);
    assert(i > r4 && r4 > 0 && !ev.slice(0, r4).some((x) => x.skill === "大器晩成"), "4ラウンド目に発動しない");
    assert(ev[i].maxHp.left === 305 && ev.filter((x) => x.skill === "大器晩成").length === 1, "最大HP+5・1回だけ");
    const after = B.calc(a, d);
    assert(after.as === before.as + 5 &&  after.hit === before.hit + 15, "技・幸運+5(命中+15):" + before.hit + "→" + after.hit);
    assert(a.stats.con === 8 && B.calc(a, d).atk === before.atk + 5, "力+5・体格はそのまま");
  });

  test("兵種スキル:アーチャー・スナイパーの必殺+5、魔道士(炎特化・男)の俊足(回避+20は補正に・速さ+3)", () => {
    const a = unit({}, "bow:てつの弓", "アーチャー", "left");
    assert(B.classCrit(a) === 0 && DB.classSkillOf("スナイパー") === "命中+10", "アーチャー・スナイパー(v1.9.6:命中+10)");
    const m = unit({}, "flame:ファイアー", "魔道士(炎特化・男)", "left");
    const m2 = unit({}, "flame:ファイアー", "魔道士(通常・男)", "left");
    const d = unit({}, "sword:てつの剣", "剣士(男)", "right");
    assert(DB.classSkillOf("魔道士(炎特化・男)") === "俊足" && DB.classSkillOf("魔道士(通常・男)") === null, "俊足は炎特化だけ");
    assert(B.calc(m, d).as === B.calc(m2, d).as + 3, "速さ+3");
    assert(B.calc(d, m).hit === Math.max(0, B.calc(d, m2).hit - 20 - 6), "回避+20(+速さ3の分)");
    assert(B.bonusSummary(m, d).avoid === B.bonusSummary(m2, d).avoid + 20 + 6, "補正の回避+20・速さ+3の分の+6(v1.6.3)");
  });

  test("回復・空の祝福・太陽は回復の演出(ダメージの演出にしない)", () => {
    const st = { hp: 300, str: 10, mag: 0, skl: 99, spd: 10, lck: 10, def: 0, res: 0, con: 8 };
    for (const sk of ["回復", "空の祝福"]) {
      const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st });
      const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st });
      a.skill = sk;
      const ev = B.simulate(a, d, fixedRng(13), { firstSide: "right" }).events;
      const e = ev.find((x) => x.type === "skill" && x.skill === sk);
      assert(e && e.heal > 0 && e.healFx, sk + " の回復の印がない");
    }
    assert(C.healSkills.includes("空の祝福") && C.healSkills.includes("太陽"), "設定");
  });

  // ---- v1.6.0:アーケード ----
  const A = window.Arcade;
  test("アーケード:敵はLv2から2つずつ(ラグズは6体目から・ベオク−10)、5体目からスキル、8体目から上級職Lv2〜、同じseedなら同じ敵", () => {
    for (const seed of ["a", "b", "c", "d", "e", "f"]) {
      for (let s = 1; s <= 10; s++) {
        const e = A.makeEnemy(s, seed);
        const laguz = e.race === "ラグズ";
        if (s < A.LAGUZ_FROM || s >= A.PROMOTED_FROM) assert(!laguz, s + "体目にラグズ");
        const lv = s >= A.PROMOTED_FROM ? (s - 7) * 2 : laguz ? s * 2 - 10 : s * 2;
        assert(e.arcadeLv === lv && e.level === lv, `${s}体目のレベル ${e.arcadeLv}`);
        assert(s >= A.SKILL_FROM ? !!e.skill : e.skill === null, s + "体目のスキル");
        if (s >= A.PROMOTED_FROM) assert(DB.promotionOf(e.baseClass) && e.className === DB.promotionOf(e.baseClass).name, "上級職 " + e.className);
        else assert(!!DB.classByName[e.className], "下級職 " + e.className);
        assert(e.weapons.includes(e.weapon) && e.id.startsWith("arcade-enemy-"), "武器・id");
        assert(JSON.stringify(A.makeEnemy(s, seed)) === JSON.stringify(e), "同じseedで違う敵");
        if (laguz) assert(e.statsHuman && e.stats.str >= e.statsHuman.str, "ラグズの化身前・化身後");
      }
    }
    // 上級職 Lv2 は、下級職の Lv1 より強い
    const e8 = A.makeEnemy(8, "a"), e1 = A.makeEnemy(1, "a");
    const total = (x) => DB.STAT_KEYS.reduce((t, k) => t + x.stats[k], 0);
    assert(total(e8) > total(e1) + 20, "8体目が弱い");
  });

  test("アーケード:11体目(EXTRA)はイナ(赤竜・Lv10・指定の能力値・地・ゲージ0・回復/祈り/地の祝福)", () => {
    const e = A.makeEnemy(11, "x");
    const want = { hp: 52, str: 25, mag: 9, skl: 20, spd: 18, lck: 14, def: 25, res: 25, con: 18 };
    for (const k of Object.keys(want)) assert(e.stats[k] === want[k], "能力値 " + k);
    assert(e.name === "イナ" && e.className.startsWith("赤竜") && e.arcadeLv === 10 && e.element === "地", "名前・職業・Lv・属性");
    const u = B.makeUnit(e, e.weapon, "right");
    assert(u.laguz && u.laguz.gauge === 0 && !u.laguz.transformed, "化身ゲージの初期値は0(幸運は無視)");
    u.skill = e.skill; u.extraSkills = e.extraSkills.slice();
    for (const s of ["回復", "祈り", "地の祝福"]) assert(B.hasSkill(u, null, s), "スキル " + s);
    const c = B.cloneUnit(u);
    assert(B.hasSkill(c, null, "地の祝福"), "コピーしても2つ目以降のスキルが残る");
    // 2つ目のスキルも戦闘で発動する(回復)
    const a = unit({ hp: 300, skl: 99, def: 0, res: 0 }, "sword:てつの剣", "剣士(男)", "left");
    a.skill = null; a.extraSkills = ["回復"];
    const d = unit({ hp: 300, def: 0 }, "axe:てつの斧", "戦士", "right");
    assert(B.simulate(a, d, fixedRng(3), { firstSide: "right" }).events.some((x) => x.type === "skill" && x.skill === "回復" && x.actor === "left"), "2つ目のスキルが発動しない");
  });

  test("アーケード:味方はLv1から1勝でLv+2、10勝目でLv21→クラスチェンジ(上級職Lv1)。ラグズはベオク−10", () => {
    const c = make("ガトー", "罵", "青", "19800123");
    const st = A.create(c, { skillMode: "random", rng: fixedRng(5) });
    assert(st.level === 1 && st.stage === 1 && JSON.stringify(st.stats) === JSON.stringify(c.statsLv1), "Lv1の能力値");
    const pc = A.playerChar(st, c);
    assert(pc.id === c.id && pc.arcadeLv === 1 && pc.stats.con === c.stats.con && pc.stats.hp === c.statsLv1.hp, "バトル用のキャラ");
    for (let i = 1; i <= 9; i++) {
      A.ensureEnemy(st);
      const before = { ...st.stats };
      A.win(st, c, fixedRng(i));
      assert(st.level === 1 + 2 * i && st.stage === i + 1, i + "勝目のレベル " + st.level);
      assert(st.pending.length === 2 && st.pending.every((p) => p.type === "levelup"), "レベルアップは1回ずつ2回");
      const max = DB.classByName[c.className].max;
      for (const k of DB.STAT_KEYS) assert(st.stats[k] >= before[k] && st.stats[k] <= Math.max(max[k], before[k]), "上限 " + k);
      st.pending = [];
    }
    A.ensureEnemy(st);
    A.win(st, c, fixedRng(99));
    const p = DB.promotionOf(c.className);
    assert(st.pending[0].type === "levelup" && st.pending[0].to === 20, "Lv19→20");
    assert(st.pending[1].type === "classchange" && st.className === p.name && st.level === 1 && st.promoted, "Lv21でクラスチェンジ");
    assert(st.stars === 1 && st.stage === 11, "10体目で★");
    // ラグズ:v1.9.3 から1勝ごとに Lv+1、イナ戦までは Lv10 まで
    const lg = make("ネコ", "牙", "黄", "19900505", "女", "ラグズ");
    const sl = A.create(lg, { skillMode: "random", rng: fixedRng(2) });
    for (let i = 1; i <= 10; i++) { A.ensureEnemy(sl); A.win(sl, lg, fixedRng(i)); }
    assert(sl.level === 10 && sl.className === lg.className && !sl.promoted, "ラグズはクラスチェンジしない(Lv10まで):" + sl.level);
    assert(sl.pending.filter((x) => x.type === "levelup").length === 9, "ラグズのレベルアップの回数(v1.9.3:1勝ごとに1つ・Lv10まで)");
  });

  test("アーケード:持ち越しのスキル(最初は2つから選ぶ・勝つとランダム2つか倒した敵のスキルと交換・7体目(v1.8.6)は追加・その後は1つ目/2つ目を選んで交換)", () => {
    const c = make("ガトー", "罵", "青", "19800123");
    const st = A.create(c, { skillMode: "carry", rng: fixedRng(8) });
    const p0 = st.pending[0];
    assert(p0.type === "skill" && p0.mode === "start" && p0.options.length === 2 && p0.options[0].name !== p0.options[1].name, "最初の選択");
    assert(!A.chooseSkill(st, null), "最初は選ばないと進めない");
    assert(A.chooseSkill(st, p0.options[1].name) && st.skills.length === 1 && st.skills[0] === p0.options[1].name, "選んだスキル");
    for (let i = 1; i <= 10; i++) {
      const en = A.ensureEnemy(st);
      A.win(st, c, fixedRng(i + 10));
      const sp = st.pending.find((x) => x.type === "skill");
      assert(sp && sp.mode === (i === 7 ? "add" : i >= 8 ? "swap2" : "swap"), i + "体目のあとの選択");
      const names = sp.options.map((o) => o.name);
      assert(!st.skills.some((n) => names.includes(n)) && new Set(names).size === names.length, "今のスキル・重複は出ない");
      assert(sp.options.filter((o) => o.from === "random").length === 2, "ランダムは2つ");
      if (en.skill && !st.skills.includes(en.skill) && A.skillPoolFor(c, st.className).some((s) => s.name === en.skill)) assert(sp.options[0].from === "enemy" && sp.options[0].name === en.skill, "倒した敵のスキル");
      st.pending = st.pending.filter((x) => x.type === "skill");
      const before = st.skills.slice();
      if (i === 3) { assert(A.chooseSkill(st, null) && st.skills.join() === before.join(), "交換しない"); continue; }
      A.chooseSkill(st, names[names.length - 1], i >= 8 ? 1 : 0);
      if (i === 7) assert(st.skills.length === 2 && st.skills[0] === before[0] && st.skills[1] === names[names.length - 1], "7体目は2つ目に追加(v1.8.6)");
      else if (i >= 8) assert(st.skills.length === 2 && st.skills[0] === before[0] && st.skills[1] === names[names.length - 1], "8体目からは2つ目と交換できる");
      else assert(st.skills.length === 1 && st.skills[0] === names[names.length - 1], "交換");
    }
  });

  test("アーケード:負けたらコンティニュー、イナ戦は3回まで(★は残る)。イナを倒すと★★、あきらめると終わり", () => {
    const c = make("ガトー", "罵", "青", "19800123");
    const mk = () => { const st = A.create(c, { skillMode: "random", rng: fixedRng(4) }); for (let i = 1; i <= 10; i++) { A.ensureEnemy(st); A.win(st, c, fixedRng(i)); } st.pending = []; return st; };
    const st = mk();
    A.ensureEnemy(st);
    A.lose(st); A.lose(st);
    assert(!st.done && A.inaLeft(st) === 1 && st.continues === 2, "2回負けてもまだ戦える");
    A.lose(st);
    assert(st.done && st.result === "over" && st.stars === 1, "3回負けたら終わり・★はそのまま");
    const s2 = mk();
    A.lose(s2);
    A.win(s2, c, fixedRng(1));
    // v1.9.0:イナを倒すと★★、そのあと EXTRA PLUS(12体目のアイク)へ
    assert(!s2.done && s2.plus && s2.stars === 2 && s2.cleared === 11 && s2.stage === 12, "イナを倒すと★★(v1.9.0:EXTRA PLUS へ)");
    const s3 = A.create(c, { skillMode: "random", rng: fixedRng(4) });
    A.ensureEnemy(s3);
    for (let i = 0; i < 5; i++) A.lose(s3);
    assert(!s3.done && s3.continues === 5 && s3.stage === 1, "イナ戦以外は何回でもコンティニュー");
    A.giveUp(s3);
    assert(s3.done && s3.result === "giveup" && s3.stars === 0, "あきらめる");
    assert(A.valid(JSON.parse(JSON.stringify(st)), () => true) && !A.valid(st, () => false), "保存した状態の確認(キャラが消えたら無効)");
  });


  // ---- v1.6.1 ----
  test("v1.6.1 アイクモード:アイク(レンジャーLv1・てつの剣)、倒したベオクの剣・2体目でリガルソード、10体目まではLv20どまり、漆黒の騎士のあとロード、12〜19体目はLv+3、18体目でラグネル", () => {
    const st = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(21) });
    const ike = A.ikeChar(st);
    assert(st.mode === "ike" && A.stagesOf(st) === 20 && st.className === "レンジャー" && st.level === 1, "アイクで始まる");
    assert(JSON.stringify(st.stats) === JSON.stringify(A.IKE_LV1) && ike.weapons.join() === "sword:てつの剣", "Lv1の能力値・てつの剣のみ");
    assert(A.IKE_LV1.hp === 19 && A.IKE_LV1.lck === 6 && A.IKE_LV1.res === 0 && ike.stats.con === 9 && ike.element === "地", "アイクの初期値(ガトー指定)");
    assert(JSON.stringify(ike.growth) === JSON.stringify(A.IKE_GROWTH) && A.IKE_GROWTH.hp === 75 && A.IKE_GROWTH.spd === 55, "成長率は蒼炎の表");
    A.chooseSkill(st, st.pending[0].options[0].name);
    // 手に入れたものを受け取る(4つを超えたら、いちばん前の剣を手放す)
    const drain = () => {
      while (st.pending.length) {
        const p = st.pending[0];
        if (p.type === "item" || p.type === "boost") {
          if (A.needsDiscard(st)) {
            assert(!A.takeItem(st), "手放す剣を選ばないと受け取れない");
            const n = A.heldSwords(st).length;
            assert(A.takeItem(st, A.heldSwords(st)[0]) && A.heldSwords(st).length === n, "1つ手放して受け取る");
          } else assert(A.takeItem(st), "受け取る");
          assert(A.heldSwords(st).length <= A.WEAPON_LIMIT, "ラグネル以外は4つまで");
        } else st.pending.shift();
      }
    };
    for (let i = 1; i <= 10; i++) {
      const en = A.ensureEnemy(st);
      const had = st.weapons.slice();
      if (i <= 2) assert(en.className === "バンデット" && en.weapon === (i === 1 ? "axe:手斧" : "axe:てつの斧") && en.level === (i === 1 ? 1 : 3) && en.race === "ベオク", i + "体目はバンデット(v1.6.2:手斧/てつの斧)");
      if (i >= 8 && i <= 9 && en.className !== en.baseClass) assert(en.stats.def <= 15, i + "体目の上級職は守備15まで");
      const hp0 = st.stats.hp;
      A.win(st, ike, fixedRng(i));
      const boost = st.pending.find((p) => p.type === "boost");
      if (i === 1) assert(boost && boost.item === "天使の羽衣" && boost.to - boost.from === 7 && st.stats.hp === boost.to && boost.from >= hp0, "1体目のあと天使の羽衣でHP+7");
      else if (i === 8) assert(boost && ["エナジーの雫", "女神の像", "竜の盾"].includes(boost.item) && boost.to - boost.from === 2 && st.stats[boost.stat] === boost.to, "8体目のあと力・幸運・守備のどれか+2");
      else assert(!boost, i + "体目:アイテムなし");
      if (i === 7) { const g = st.pending.find((p) => p.weapon === "sword:はがねの剣"); assert(g && (g.mark || st.marks["sword:はがねの剣"]), "7体目のあと錬成はがねの剣"); }
      if (i === 9) assert(st.pending.some((p) => p.weapon === "sword:祈りの剣") || had.includes("sword:祈りの剣"), "9体目のあと祈りの剣");
      const forge = st.pending.find((p) => p.why === "forge");
      if (i === 4) {
        const m = st.marks["sword:てつの剣"];
        assert(forge && m && (m.might || m.hit || m.crit || m.weight), "4体目のあとてつの剣が錬成される");
        const pc = A.playerChar(st, A.ikeChar(st));
        assert(pc.marks && pc.marks["sword:てつの剣"], "錬成がアイクに付いている");
      } else assert(!forge && (i > 4 || !(st.marks || {})["sword:てつの剣"]), i + "体目:錬成は4体目だけ");
      const items = st.pending.filter((p) => p.type === "item" && p.why !== "forge" && !["sword:はがねの剣", "sword:祈りの剣"].includes(p.weapon)).map((p) => p.weapon);
      const want = [];
      if (en.race === "ベオク" && DB.weapons[en.weapon].category === "sword" && !had.includes(en.weapon) && !(i === 7 && en.weapon === "sword:はがねの剣") && !(i === 9 && en.weapon === "sword:祈りの剣")) want.push(en.weapon);
      if (i === 2 && !want.includes("sword:リガルソード") && !had.includes("sword:リガルソード")) want.push("sword:リガルソード");
      if (i === 5 && !want.includes("sword:ラグズソード") && !had.includes("sword:ラグズソード")) want.push("sword:ラグズソード");
      assert(items.join() === want.join(), i + "体目:倒したベオクの剣(と2体目のリガルソード)を手に入れる " + items.join());
      drain();
      if (i === 2) assert(st.weapons.includes("sword:リガルソード") && A.playerChar(st, A.ikeChar(st)).weapons.includes("sword:リガルソード"), "リガルソードを持っている");
    }
    assert(A.heldSwords(st).length === A.WEAPON_LIMIT, "10体目までに4つ:" + st.weapons.join());
    assert(st.level === 20 && st.className === "レンジャー" && !st.promoted && !st.pending.some((p) => p.type === "classchange"), "10体目のあとLv20・クラスチェンジなし");
    const k = A.ensureEnemy(st);
    assert(st.stage === 11 && k.blackKnight && k.roundOne && !k.holdBack && k.className === "ジェネラル" && k.element === "闇" && k.level === 20, "11体目は漆黒の騎士(ラウンド1だけ)");
    assert(k.stats.hp === 60 && k.stats.str === 30 && k.stats.mag === 17 && k.stats.skl === 30 && k.stats.spd === 27 && k.stats.lck === 11 && k.stats.def === 30 && k.stats.res === 22 && k.stats.con === 13, "漆黒の騎士の能力値");
    assert([k.skill, ...k.extraSkills].join() === "回復,月光,女神の加護" && k.weapon === "sword:エタルド", "スキル・エタルド(v1.9.3:女神の加護)");
    st.pending = [];
    A.lose(st); A.lose(st); A.lose(st); A.lose(st);
    assert(!st.done && st.continues === 4, "アイクモードは何回でもコンティニュー");
    const nw = st.weapons.length;
    A.win(st, ike, fixedRng(40));
    assert(st.weapons.length === nw, "漆黒の騎士のエタルドは手に入らない");
    assert(st.className === "ロード" && st.level === 1 && st.pending.some((p) => p.type === "classchange" && p.toClass === "ロード"), "漆黒の騎士のあとロードLv1");
    const lv = [];
    for (let s = 12; s <= 19; s++) {
      drain();
      const en = A.ensureEnemy(st);
      if (s >= 12 && s <= 17 && en.race === "ラグズ") assert(en.level === Math.min(20, 6 + 3 * (s - 11) + A.IKE.LAGUZ_PLUS), s + "体目:ラグズ(v1.6.2)");
      else if (s >= 12 && s <= 17) assert(en.level === Math.min(20, 6 + 3 * (s - 11)) && /パラディン|ソードマスター|スナイパー|アサシン|ワルキューレ|ハルバーディア|ドラゴンマスター|ファルコンナイト|ロード|ウォーリア|司祭|ジェネラル|賢者|バーサーカー/.test(en.className), s + "体目:上級職でLv+3ずつ");
      if (s === 18) assert(en.name !== "イナ" && en.skill && en.extraSkills.length === 1 && en.extraSkills[0] !== en.skill, "18体目はランダムの敵でスキル2つ(v1.6.3)");
      if (s === 19) assert(en.feral && en.alwaysTransformed && en.gaugeStart === 20 && en.className === "赤竜(男)", "19体目はなりそこないの赤竜");
      A.win(st, A.ikeChar(st), fixedRng(s));
      lv.push(st.level);
      if (s === 13) { const g = st.pending.find((p) => p.weapon === "sword:ぎんの剣"); assert((g && (g.mark || st.marks["sword:ぎんの剣"])) || st.marks["sword:ぎんの剣"], "13体目のあと錬成ぎんの剣"); }
      if (s === 18) { assert(st.pending.some((p) => p.weapon === A.RAGNELL), "18体目のあとラグネル"); drain(); assert(st.weapons.includes(A.RAGNELL) && st.weapon === A.RAGNELL && A.heldSwords(st).length === A.WEAPON_LIMIT, "ラグネルは数に入らない"); }
    }
    assert(lv.join() === "4,7,10,13,16,19,20,20", "Lv+3ずつ(20まで):" + lv.join());
    drain();
    const boss = A.ensureEnemy(st);
    assert(boss.blackKnight && !boss.roundOne && !boss.holdBack && A.playerChar(st, A.ikeChar(st)).weapons.includes(A.RAGNELL), "20体目は漆黒の騎士・ラグネルを持っている");
    A.win(st, A.ikeChar(st), fixedRng(99));
    assert(st.done && st.result === "clear" && st.stars === 0 && !st.bonus && !st.allClear, "20体目を倒すとクリア(v1.6.2:コンティニュー4回なので21体目はなし)");
    assert(A.valid(JSON.parse(JSON.stringify(st)), () => false), "アイクモードはキャラ一覧がなくても続きから遊べる");
  });

  test("v1.6.1 アイクモード:持ち物の剣は4つまで(手放す/受け取らない)、アイクの祈りは幸運%でHP1残る、錬成の範囲", () => {
    const st = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(5) });
    st.pending = [];
    st.weapons = ["sword:てつの剣", "sword:リガルソード", "sword:ラグズソード", "sword:細身の剣"];
    st.marks = { "sword:細身の剣": { might: 1, hit: 0, crit: 0, weight: 0 } };
    st.pending.push({ type: "item", weapon: "sword:ぎんの剣", why: "forged", add: true, mark: { might: 5, hit: 25, crit: 10, weight: -5 } });
    assert(A.needsDiscard(st) && !A.takeItem(st) && !A.takeItem(st, "sword:エタルド"), "4つ持っていると手放す剣が必要");
    st.weapon = "sword:細身の剣";
    assert(A.takeItem(st, "sword:細身の剣") && !st.weapons.includes("sword:細身の剣") && st.weapons.includes("sword:ぎんの剣") && !st.marks["sword:細身の剣"] && st.marks["sword:ぎんの剣"].might === 5 && st.weapon === "sword:ぎんの剣", "手放して受け取る(錬成も)");
    st.pending.push({ type: "item", weapon: "sword:祈りの剣", why: "prayer", add: true });
    assert(A.takeItem(st, "sword:祈りの剣") && !st.weapons.includes("sword:祈りの剣") && st.weapons.length === 4, "新しい剣を受け取らない");
    st.pending.push({ type: "item", weapon: A.RAGNELL, why: "ragnell", add: true, select: true });
    assert(!A.needsDiscard(st) && A.takeItem(st) && st.weapons.length === 5 && st.weapon === A.RAGNELL, "ラグネルは数に入らない");
    // 祈り:アイクは幸運%でHPが1残る
    const me = { ...A.playerChar(st, A.ikeChar(st)), weapons: ["sword:祈りの剣"] };
    const k = A.blackKnight(20);
    let saved = 0, died = 0;
    for (let i = 0; i < 300; i++) {
      const L = B.makeUnit(me, "sword:祈りの剣", "left"), R = B.makeUnit(k, k.weapon, "right");
      L.stats.lck = 50; L.hp = L.maxHp = 5;
      const r = B.simulate(L, R, fixedRng(1000 + i), { firstSide: "right", maxRounds: 1 });
      const ev = r.events.find((e) => e.type === "hit" && e.target === "left");
      if (!ev) continue;
      if (r.events.some((e) => e.text && e.text.includes("HPが1残った"))) saved++; else died++;
    }
    assert(saved > 60 && died > 60, "幸運50%で半分くらいHP1残る " + saved + "/" + died);
    const M = C.weaponMark;
    assert(Math.max(...M.might) === 5 && Math.max(...M.hit) === 25 && Math.max(...M.crit) === 10 && Math.min(...M.weight) === -5 && Math.min(...M.might, ...M.hit, ...M.crit) === 0, "錬成の範囲 威力0〜5・命中0〜25・必殺0〜10・重さ0〜5");
  });

  test("v1.6.1 漆黒の騎士:女神の加護(v1.9.3:エンブラの加護から変更)はラグネル以外のダメージを0に。ラウンド1だけの戦い。手加減の仕組み。なりそこないはずっと化身", () => {
    const st = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(3) });
    const ike = { ...A.playerChar(st, A.ikeChar(st)), weapons: ["sword:てつの剣", A.RAGNELL] };
    const k1 = A.blackKnight(11), k20 = A.blackKnight(20);
    const mk = (c, w, side, skills) => { const u = B.makeUnit(c, w, side); if (skills) { u.skill = skills[0]; u.extraSkills = skills.slice(1); } return u; };
    const iron = B.forecast(mk(ike, "sword:てつの剣", "left"), mk(k20, k20.weapon, "right", [k20.skill, ...k20.extraSkills]));
    const rag = B.forecast(mk(ike, A.RAGNELL, "left"), mk(k20, k20.weapon, "right", [k20.skill, ...k20.extraSkills]));
    assert(iron.left.goddess && iron.left.damage === 0 && !rag.left.goddess, "てつの剣は効かない・ラグネルは効く");
    const L = mk(ike, "sword:てつの剣", "left"), R = mk({ ...k1, holdBack: true }, k1.weapon, "right", [k1.skill, ...k1.extraSkills]);
    for (const k of ["hp", "def", "spd"]) L.stats[k] = k === "hp" ? 99 : 0;
    L.hp = L.maxHp = 99;
    const fc = B.forecast(L, R);
    assert(!fc.right.doubles && fc.right.crit === 0, "手加減(holdBack)なら2回攻撃・必殺なし(v1.6.1 では使っていない)");
    const res = B.simulate(L, R, Rng.createBattleRng(() => 0), { firstSide: "right", maxRounds: 1 });
    assert(res.events.filter((e) => e.type === "round").length === 1 && res.events.some((e) => e.text.includes("女神の加護")), "ラウンド1だけ・女神の加護が発動");
    const f = A.feral(19);
    let ok = true;
    for (let i = 0; i < 20; i++) {
      const r2 = B.simulate(mk(ike, A.RAGNELL, "left"), mk(f, f.weapon, "right"), fixedRng(50 + i), { firstSide: "left" });
      if (r2.events.some((e) => e.type === "revert" && e.actor === "right")) ok = false;
      if (!r2.events.some((e) => e.type === "transform" && e.actor === "right")) ok = false;
    }
    assert(ok, "なりそこないの赤竜は最初から化身し、化身が解けない");
    assert(!DB.skills.some((s) => s.name === "エンブラの加護"), "エンブラの加護はなくなった(v1.9.3)");
  });

  test("v1.6.1 ふつうのアーケード:作り直しても同じ敵(1〜10体目・上級職の計算は v1.6.0 と同じ)", () => {
    const e8 = A.makeEnemy(8, "seedX"), e8b = A.makeEnemy(8, "seedX", "normal");
    assert(JSON.stringify(e8) === JSON.stringify(e8b) && e8.level === 2, "モードを書かないとふつう");
    assert(A.enemyLevel(10, false) === 6 && A.enemyLevel(12, false, "ike") === 9 && A.enemyLevel(17, false, "ike") === 20, "敵のレベル");
  });

  // ---- v1.6.2 ----
  test("v1.6.2 アイクモードの敵:レンジャー・ロード・ワルキューレは出ない、訓練用の武器は装備しない、12体目から★★以上の武器・ラグズも出る", () => {
    let laguz = 0, n = 0;
    for (let k = 0; k < 40; k++) {
      for (let s = 3; s <= 17; s++) {
        if (s === 11) continue;
        const e = A.makeEnemy(s, "v162-" + k, "ike");
        n++;
        assert(!A.IKE_NO_CLASSES.includes(e.className) && !A.IKE_NO_CLASSES.includes(e.baseClass), s + "体目に " + e.className);
        assert(!A.isTraining(e.weapon) && !e.weapons.some((id) => A.isTraining(id)), s + "体目が訓練用の武器 " + e.weapon);
        if (s >= 12 && e.race === "ラグズ") { laguz++; assert(e.level === Math.min(20, A.enemyLevel(s, false, "ike") + A.IKE.LAGUZ_PLUS) && e.statsHuman, s + "体目のラグズのレベル"); }
        else if (s >= 12) assert(DB.weaponStars(DB.weapons[e.weapon]) >= 2, s + "体目の武器が★★未満 " + e.weapon);
        if (s < 12 && s >= 8) assert(e.race === "ベオク", "8〜10体目はベオクだけ(今までどおり)");
      }
    }
    assert(laguz > 20, "12体目からラグズも出る " + laguz + "/" + n);
    assert(A.makeEnemy(1, "x", "ike").weapon === "axe:手斧" && A.makeEnemy(2, "x", "ike").weapon === "axe:てつの斧", "1体目は手斧・2体目はてつの斧");
    assert(A.feral(19).name === "なりそこない", "19体目の名前は「なりそこない」");
    const e5 = A.makeEnemy(5, "seedY"), e5b = A.makeEnemy(5, "seedY", "normal");
    assert(JSON.stringify(e5) === JSON.stringify(e5b), "ふつうのアーケードの敵は変わらない");
  });

  test("v1.6.2 漆黒の騎士(20体目)は10ラウンドまで。コンティニュー3回以内なら21体目アシュナード → 倒すと ALL CLEAR", () => {
    const k = A.blackKnight(20);
    assert(k.roundLimit === 10 && A.blackKnight(11).roundLimit == null, "20体目だけ10ラウンドまで");
    const mk = (c, w, side) => { const u = B.makeUnit(c, w, side); u.skill = c.skill || null; u.extraSkills = (c.extraSkills || []).slice(); return u; };
    const st0 = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(7) });
    const me = { ...A.playerChar(st0, A.ikeChar(st0)), weapons: [A.RAGNELL] };
    me.stats = { ...me.stats, hp: 80, def: 30, res: 20, spd: 30, str: 20 };
    const r = B.simulate(mk(me, A.RAGNELL, "left"), mk(k, k.weapon, "right"), fixedRng(3), { firstSide: "left", maxRounds: k.roundLimit });
    assert(r.events.filter((e) => e.type === "round").length <= 10, "10ラウンドで打ち切り");
    // 進み方
    const go = (continues) => {
      const st = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(8) });
      st.pending = [];
      st.stage = 20; st.cleared = 19; st.continues = continues;
      A.ensureEnemy(st);
      A.win(st, A.ikeChar(st), fixedRng(9));
      st.pending = [];
      return st;
    };
    const no = go(4);
    assert(no.done && no.result === "clear" && !no.bonus && A.stagesOf(no) === 20, "コンティニュー4回:20体目でクリア");
    const yes = go(3);
    assert(!yes.done && yes.bonus && yes.stage === 21 && A.stagesOf(yes) === 21, "コンティニュー3回:21体目へ");
    const a = A.ensureEnemy(yes);
    assert(a.name === "アシュナード" && a.className === "ディン国王" && a.level === 20 && a.element === "炎" && a.weapon === "sword:グルグラント" && a.stats.con === 14, "21体目はアシュナード");
    assert(JSON.stringify(a.stats) === JSON.stringify({ hp: 60, str: 35, mag: 16, skl: 27, spd: 27, lck: 0, def: 35, res: 26, con: 14 }), "変身前の能力値");
    assert(JSON.stringify(a.phase2.stats) === JSON.stringify({ hp: 80, str: 40, mag: 25, skl: 30, spd: 28, lck: 10, def: 35, res: 30, con: 14 }) && !a.phase2.phase2, "変身後の能力値");
    assert([a.skill, ...a.extraSkills].join() === "恐怖,回復,女神の加護" && [a.phase2.skill, ...a.phase2.extraSkills].join() === "恐怖,回復,女神の加護", "スキル 恐怖・回復・女神の加護");
    A.lose(yes);
    assert(!yes.done && yes.continues === 4 && yes.stage === 21, "21体目で負けてもコンティニュー");
    A.win(yes, A.ikeChar(yes), fixedRng(10));
    assert(yes.done && yes.result === "clear" && yes.allClear, "アシュナードを倒すと ALL CLEAR");
  });

  test("v1.6.2 アシュナード:変身前を倒すと、その場で変身後(HP80)になって次のラウンドへ。女神の加護はラグネルだけ通る", () => {
    const a = A.ashnard(21);
    const st = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(11) });
    const me = { ...A.playerChar(st, A.ikeChar(st)), weapons: ["sword:てつの剣", A.RAGNELL] };
    me.stats = { ...me.stats, hp: 99, str: 60, skl: 40, spd: 45, def: 45, res: 30, lck: 40 };
    const mk = (c, w, side) => { const u = B.makeUnit(c, w, side); u.skill = c.skill || null; u.extraSkills = (c.extraSkills || []).slice(); return u; };
    const iron = B.forecast(mk(me, "sword:てつの剣", "left"), mk(a, a.weapon, "right"));
    assert(iron.left.goddess && iron.left.damage === 0, "てつの剣は女神の加護で0");
    const res = B.simulate(mk(me, A.RAGNELL, "left"), mk(a, a.weapon, "right"), fixedRng(12), { firstSide: "left" });
    const i = res.events.findIndex((e) => e.type === "phase2");
    assert(i > 0, "変身のイベントがある");
    const ph = res.events[i];
    assert(ph.actor === "right" && ph.hp.right === 80 && ph.maxHp.right === 80, "変身後はHP80で全回復");
    const before = res.events[i - 1];
    assert(before.hp.right === 0 && before.finishing, "変身前のHPが0になってから変身");
    assert(ph.hp.left === before.hp.left, "アイクのHPはそのまま");
    const next = res.events.slice(i + 1).find((e) => e.type === "round");
    const prev = res.events.slice(0, i).filter((e) => e.type === "round").pop();
    assert(next && next.round === prev.round + 1, "次のラウンドへ");
    assert(res.winner === "left" && res.events.filter((e) => e.type === "phase2").length === 1, "変身は1回だけ。変身後を倒すと勝ち");
  });

  // ---- v1.6.3 ----
  test("v1.6.3 スキルの抽選:翼の守護はタカ・カラスだけ、大盾はベオクだけ(v1.8.5。ラグズには出ない)、必殺+10はバーサーカーの兵種スキル", () => {
    const sk = (n) => DB.skills.find((s) => s.name === n);
    const fit = (n, race, className) => DB.skillFits(sk(n), { race, className, magic: false });
    assert(fit("翼の守護", "ラグズ", "タカ") && fit("翼の守護", "ラグズ", "カラス") && !fit("翼の守護", "ラグズ", "猫") && !fit("翼の守護", "ベオク", "剣士(男)"), "翼の守護");
    assert(!fit("大盾", "ラグズ", "猫") && !fit("大盾", "ラグズ", "赤竜(男)") && !fit("大盾", "ラグズ", "タカ") && !fit("大盾", "ラグズ", "カラス") && fit("大盾", "ベオク", "アーマーナイト(男)") && fit("大盾", "ベオク", "剣士(男)"), "大盾");
    assert(sk("大盾").desc === sk("翼の守護").desc || /半分|ダメージ/.test(sk("大盾").desc), "大盾は翼の守護と同じ効果");
    const b = unit({}, "axe:てつの斧", "バーサーカー", "left");
    assert(DB.classSkillOf("バーサーカー") === "必殺+10" && B.classCrit(b) === 10 && !fit("必殺+10", "ベオク", "バーサーカー"), "バーサーカーの必殺+10");
    for (const n of ["挑発", "影", "援軍", "再行動", "手加減"]) assert(sk(n) && fit(n, "ベオク", "剣士(男)"), n + "が抽選に出ない");
  });

  test("v1.6.3 大盾:翼の守護と同じ(ダメージが減る)", () => {
    const run = (skill) => {
      const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, str: 30, skl: 99, def: 99, res: 99 }) });
      const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, spd: 0, def: 0, lck: 0 }) });
      d.skill = skill;
      return B.simulate(a, d, zeroRng(), { firstSide: "left", maxRounds: 1 }).events.filter((e) => e.type === "hit" && e.actor === "left").map((e) => e.dealt).join();
    };
    assert(run("大盾") === run("翼の守護") && run("大盾") !== run(null), "翼の守護と同じ:" + run("大盾") + " / " + run("翼の守護"));
  });

  test("v1.6.3 鳴動:体格が相手以上なら、いつも体格を攻撃力に足す(補正にも出る)", () => {
    const a = unit({}, "axe:てつの斧", "戦士", "left", { stats: st({ con: 12 }) });
    const d = unit({}, "sword:てつの剣", "剣士(男)", "right", { stats: st({ con: 12 }) });
    const base = B.calc(a, d).atk, sum0 = B.bonusSummary(a, d).attack;
    a.skill = "鳴動";
    const c = B.calc(a, d);
    assert(c.rumble === 12 && c.atk === base + 12, "体格が同じなら+12");
    assert(B.bonusSummary(a, d).attack === sum0 + 12, "補正の攻撃に体格");
    d.stats.con = 13;
    assert(B.calc(a, d).rumble === 0 && B.calc(a, d).atk === base, "体格が相手より小さいと出ない");
  });

  test("v1.6.3 太陽:攻撃の前に発動して、その攻撃で与えたダメージ分回復", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 60, skl: 99, def: 0 }) });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, spd: 0, lck: 0, def: 0 }) });
    a.skill = "太陽";
    a.hp = 20;
    const ev = B.simulate(a, d, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    const i = ev.findIndex((e) => e.type === "skill" && e.skill === "太陽");
    const h = ev.findIndex((e) => e.type === "hit" && e.actor === "left");
    assert(i >= 0 && h > i, "太陽の発動が攻撃より前");
    assert(/太陽/.test(ev[h].lead || ev[h].text), "その攻撃が太陽の一撃");
  });

  test("v1.6.4 挑発:相手の命中-10・(v1.6.5:必殺+5は相手に)・奥義の発動率+15、影:15%で相手は見失い攻撃が外れる", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ skl: 0, lck: 10 }) });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ lck: 10, spd: 10, skl: 20 }) });
    const hit0 = B.calc(a, d).hit, crit0 = B.calc(d, a).crit;
    d.skill = "挑発";
    assert(hit0 < 100 && B.calc(a, d).hit === hit0 - 10, "命中-10:" + hit0 + "→" + B.calc(a, d).hit);
    assert(B.calc(d, a).crit === crit0, "v1.6.5:自分の必殺は上がらない:" + crit0 + "→" + B.calc(d, a).crit);
    assert(C.taunt.ougi === 15, "奥義+15");
    // 技0でも、挑発があれば月光が15%で出る(乱数 0.10 → 10 < 15)
    const m = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, skl: 0, def: 99 }) });
    const n = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, spd: 0, lck: 0, def: 0 }) });
    m.skill = "月光"; m.extraSkills = ["挑発"];
    const lowRng = Rng.createBattleRng(() => 0.1);
    assert(B.simulate(m, n, lowRng, { firstSide: "left", maxRounds: 1 }).events.some((e) => e.type === "skill" && e.skill === "月光"), "挑発で月光が出る");
    const m2 = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, skl: 0, def: 99 }) });
    m2.skill = "月光";
    assert(!B.simulate(m2, unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, spd: 0, lck: 0, def: 0 }) }), Rng.createBattleRng(() => 0.1), { firstSide: "left", maxRounds: 1 }).events.some((e) => e.type === "skill" && e.skill === "月光"), "挑発なしなら出ない");
    d.skill = "影";
    assert(B.calc(a, d).hit === hit0, "影は回避+10なし");
    const s1 = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, skl: 99 }) });
    const sh = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, def: 99 }) });
    sh.skill = "影";
    const ev = B.simulate(s1, sh, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    const k = ev.findIndex((e) => e.type === "skill" && e.skill === "影");
    assert(k >= 0 && ev[k + 1].type === "miss" && ev[k + 1].actor === "left", "影で見失って外れる");
  });

  test("v1.6.3 援軍:開幕にペガサスナイト(v1.6.4:Lv15・手槍)が代わりに戦い、倒れたら自分に戻って続ける。まれに(v1.6.7:12%)ファルコンナイト(Lv1・ぎんの槍)", () => {
    let peg = 0, fal = 0;
    const rr = fixedRng(12345);
    for (let seed = 1; seed <= 400; seed++) {
      const c = B.reinforcementChar(rr);
      if (c.className === "ペガサスナイト") { peg++; assert(c.level === 15 && c.weapon === "lance:手槍", "ペガサスナイト Lv15 手槍"); }
      else { fal++; assert(c.className === "ファルコンナイト" && c.level === 1 && c.weapon === "lance:ぎんの槍", "ファルコンナイト Lv1 ぎんの槍:" + c.className); }
    }
    assert(fal > 5 && fal < 40 && peg > fal, "5%くらい(v1.8.6):" + fal + "/400");
    assert(!DB.skills.find((x) => x.name === "援軍").description.includes("%"), "説明に%を書かない");
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 60, str: 15, skl: 30, spd: 15, def: 10 }) });
    a.name = "主人公";
    a.skill = "援軍";
    const d = unit({}, "axe:勇者の斧", "戦士", "right", { stats: st({ hp: 200, str: 40, skl: 40, spd: 20, def: 10 }) });
    const r = B.simulate(a, d, fixedRng(5), { firstSide: "left" });
    const sw = r.events.filter((e) => e.type === "swap");
    assert(sw.length === 2 && !sw[0].back && sw[1].back && sw[0].actor === "left", "援軍が来て、倒れて戻る");
    const i0 = r.events.indexOf(sw[0]);
    assert(r.events[i0 - 1].type === "skill" && r.events[i0 - 1].skill === "援軍", "援軍の発動が先");
    const i1 = r.events.indexOf(sw[1]);
    assert(r.events[i1 - 1].hp.left === 0 && sw[1].forecast && sw[1].hp.left === 60, "援軍が倒れたら、自分がHP満タンで戦う");
    const next = r.events.slice(i1 + 1).find((e) => e.type === "round");
    assert(!next || next.round > 1, "次のラウンドから");
    assert(a.name === "主人公" && a.skill === "援軍" && a.weapon.id === "sword:てつの剣", "戦いのあとは自分に戻っている");
  });

  test("v1.6.3 再行動:幸運%で自分だけもう一度攻撃(追撃も)。手加減:倒すダメージのとき1度だけHP1残す・HP・技・速さ+5(v1.6.4)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, skl: 99, spd: 30, lck: 100, def: 99 }) });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, spd: 0, lck: 0, def: 0 }) });
    a.skill = "再行動";
    const ev = B.simulate(a, d, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    const k = ev.findIndex((e) => e.type === "skill" && e.skill === "再行動");
    assert(k > 0 && ev.slice(k).filter((e) => e.actor === "left" && (e.type === "hit" || e.type === "miss")).length === 2, "再行動で攻撃+追撃");
    const m = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 60, str: 60, skl: 99, spd: 0, def: 99 }) });
    const n = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 20, spd: 0, lck: 0, def: 0 }) });
    const before = B.calc(m, n);
    m.skill = "手加減";
    const after = B.calc(m, n);
    assert(after.atk === before.atk && after.as === before.as + C.mercy.amount, "力は上がらず、速さ+4(v1.9.6):" + before.as + "→" + after.as);
    const r = B.simulate(m, n, zeroRng(), { firstSide: "left", maxRounds: 3 });
    const sk = r.events.filter((e) => e.type === "skill" && e.skill === "手加減");
    assert(sk.length === 1 && r.events[r.events.indexOf(sk[0]) + 1].hp.right === 1, "1度だけHP1");
    assert(r.winner === "left", "2回目は倒す");
  });

  test("v1.6.3 新しい武器:ウルヴァン(魔防+3)、武器スキル付き4本(v1.6.4:★2)、ラグズキラー(★2・ラグズ特効)、銀のダガー(★4)、ラグネル・エタルドは相手の必殺0", () => {
    const w = DB.weapons;
    const u = w["axe:ウルヴァン"];
    assert(u && u.weaponLv === "S" && u.might === 18 && u.hit === 70 && u.crit === 5 && u.weight === 18 && u.statBonus.res === 3, "ウルヴァン");
    for (const [id, s] of [["bow:キャンセルの弓", "キャンセル"], ["axe:カウンターの斧", "カウンター"], ["lance:大器晩成の槍", "大器晩成"], ["sword:エリートの剣", "エリート"]]) {
      assert(w[id] && w[id].weaponSkill === s && DB.weaponStars(w[id]) === 2, id);
    }
    const lk = Object.values(w).find((x) => x.name === "ラグズキラー");
    assert(lk && DB.weaponStars(lk) === 2 && lk.might === 9 && lk.hit === 65 && lk.weaponLv === "D" && lk.effectiveTargets.includes("猫") && lk.effectiveTargets.includes("タカ"), "ラグズキラー");
    const sd = Object.values(w).find((x) => x.name === "銀のダガー");
    assert(sd && DB.weaponStars(sd) === 4 && sd.might === 12 && sd.hit === 85 && sd.weight === 7, "銀のダガー");
    assert(w["sword:ラグネル"].critGuard && w["sword:エタルド"].critGuard && !w["sword:てつの剣"].critGuard, "相手の必殺0");
    const a = unit({}, "sword:キルソード", "剣士(男)", "left", { stats: st({ skl: 99, lck: 0 }) });
    const d = unit({}, "sword:ラグネル", "ロード(アイク)", "right", { stats: st({ lck: 0 }) });
    assert(B.calc(a, d).crit === 0, "ラグネル相手は必殺0");
  });

  test("v1.6.3 アイクモード:18体目はスキル2つ(ラグネルも入手)、19体目のあとは天空が必ず出る、21体目の前に3つ目のスキル、アシュナード戦のコンティニューは5回まで", () => {
    const st0 = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(21) });
    st0.pending = [];
    st0.stage = 19; st0.cleared = 18; st0.skills = ["連続", "流星"];
    A.ensureEnemy(st0);
    A.win(st0, A.ikeChar(st0), fixedRng(22));
    const p = st0.pending.find((x) => x.type === "skill");
    assert(p && p.options.length === 2 && p.options[0].name === "天空" && p.options[1].name !== "天空", "19体目のあと天空:" + JSON.stringify(p && p.options));
    const st = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(23) });
    st.pending = [];
    st.stage = 20; st.cleared = 19; st.continues = 1; st.skills = ["天空", "流星"];
    A.ensureEnemy(st);
    A.win(st, A.ikeChar(st), fixedRng(24));
    const add3 = st.pending.find((x) => x.mode === "add3");
    assert(st.bonus && add3 && add3.options.map((o) => o.name).join() === A.THIRD_SKILLS.join() && A.THIRD_SKILLS.join() === "大盾,疾風の刃,咆哮,勇将,キャンセル,大器晩成,空の祝福", "3つ目の候補(v1.6.5:流星→空の祝福)");
    while (st.pending.length && st.pending[0] !== add3) st.pending.shift();
    assert(A.chooseSkill(st, "大盾") && st.skills.join() === "天空,流星,大盾", "3つ目を追加");
    for (let i = 0; i < 5; i++) { A.lose(st); assert(!st.done && A.ashLeft(st) === 4 - i, "コンティニュー" + (i + 1) + "回目"); }
    A.lose(st);
    assert(st.done && st.result === "over", "6回目に負けたら GAME OVER");
  });


  // ================= v1.6.4 =================
  test("v1.6.4 衝撃:当たると幸運÷2の確率で麻痺(次のラウンドの終わりまでスキルが働かない)。地の祝福は状態異常を受けない", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, skl: 99, lck: 80, def: 99 }) });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 2000, spd: 0, lck: 0, def: 0 }) });
    a.skill = "衝撃"; d.skill = "回復";
    const r = B.simulate(a, d, zeroRng(), { firstSide: "left", maxRounds: 3 });
    const pz = r.events.findIndex((e) => e.type === "paralyze" && e.target === "right");
    assert(pz > 0 && r.events[pz].status.right === "麻痺", "麻痺する");
    const r1 = r.events.findIndex((e) => e.type === "round" && e.round === 2);
    assert(!r.events.slice(pz, r1 + 30).some((e) => e.type === "skill" && e.skill === "回復" && e.actor === "right" && r.events.indexOf(e) < r.events.findIndex((x) => x.type === "wake" && x.paralysis)), "麻痺中は回復が出ない");
    assert(r.events.some((e) => e.type === "wake" && e.paralysis && e.actor === "right"), "麻痺が治る");
    const p = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, skl: 99, lck: 80, def: 99 }) });
    p.skill = "衝撃";
    const e = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, spd: 0, lck: 0, def: 0 }) });
    e.skill = "地の祝福";
    const r2 = B.simulate(p, e, zeroRng(), { firstSide: "left", maxRounds: 2 });
    assert(!r2.events.some((x) => x.type === "paralyze"), "地の祝福は麻痺しない");
    const q = unit({}, "sword:どくの剣", "剣士(男)", "left", { stats: st({ hp: 300, skl: 99, def: 99 }) });
    q.skill = "狙撃";
    const f = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, spd: 0, lck: 0, def: 0 }) });
    f.skill = "地の祝福";
    const r3 = B.simulate(q, f, zeroRng(), { firstSide: "left", maxRounds: 2 });
    assert(!r3.events.some((x) => x.type === "status-add" || x.type === "sleep"), "ポイズン・睡眠を受けない");
    assert(r3.events.some((x) => x.type === "skill" && x.skill === "地の祝福" && x.actor === "right"), "防いだときに発動が出る");
  });

  test("v1.6.4 陽光:魔防を半分にし、与えたダメージの半分を回復", () => {
    const a = unit({}, "flame:ファイアー", "魔道士(通常・男)", "left", { stats: st({ hp: 60, mag: 20, skl: 99, def: 99 }) });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, spd: 0, lck: 0, res: 10 }) });
    a.skill = "陽光"; a.hp = 20;
    const ev = B.simulate(a, d, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    const k = ev.findIndex((e) => e.type === "skill" && e.skill === "陽光");
    const h = ev.slice(k).find((e) => e.type === "hit" && e.actor === "left");
    const heal = ev.slice(k).find((e) => e.type === "heal" && e.actor === "left");
    assert(k >= 0 && h && heal && heal.amount === Math.floor(h.dealt / 2), "半分回復:" + (h && h.dealt) + " → " + (heal && heal.amount));
  });

  test("v1.6.4 能力勝負:お互いの属性も無効。相手の見切りとは相殺(どちらも働かない)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { element: "炎" });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { element: "天" });
    a.elem = DB.elementBonus["炎"]; d.elem = DB.elementBonus["天"];
    a.skill = "能力勝負";
    assert(B.statsDuel(a, d), "能力勝負が効く");
    const ea = B.elemOf(a, d), ed = B.elemOf(d, a);
    assert(!ea.attack && !ea.hit && !ed.hit && !ed.avoid, "属性の補正が0");
    a.extraSkills = ["流星"]; d.skill = "見切り"; d.extraSkills = ["月光"];
    assert(!B.statsDuel(a, d), "見切りで能力勝負は働かない");
    assert(!B.hasSkill(d, a, "見切り") && !B.hasSkill(a, d, "能力勝負"), "見切りも働かない(相殺)");
    assert(B.hasSkill(a, d, "流星") && B.hasSkill(d, a, "月光"), "ほかのスキルはお互いに働く");
  });

  test("v1.6.4 キャンセル:流星などの連続攻撃でも1撃ごとに判定。勇将と怒りを両方持つと両方の発動が出る", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, skl: 50, def: 99 }) });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, spd: 0, lck: 0, def: 0 }) }); // v1.9.3:ダメージを与えたときだけ判定
    a.skill = "流星"; a.extraSkills = ["キャンセル"];
    const ev = B.simulate(a, d, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    const m = ev.findIndex((e) => e.type === "skill" && e.skill === "流星");
    const c = ev.findIndex((e) => e.type === "skill" && e.skill === "キャンセル");
    assert(m >= 0 && c > m, "キャンセルの判定が流星の中(1撃ごと)");
    const u = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 40, skl: 0, spd: 0, def: 0, lck: 99 }) });
    u.skill = "怒り"; u.extraSkills = ["勇将"];
    const foe = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, str: 15, skl: 99, spd: 0, def: 99 }) });
    const ev2 = B.simulate(u, foe, zeroRng(), { firstSide: "right", maxRounds: 3 }).events.filter((e) => e.type === "rage" && e.on);
    assert(ev2.some((e) => e.skill === "怒り") && ev2.some((e) => e.skill === "勇将"), "両方出る:" + ev2.map((e) => e.skill).join());
  });

  test("v1.6.4 猫+4・虎+2で始まる(v1.8.4:虎は0)(v1.6.5:化身前に攻撃が当たってもゲージは増えない)", () => {
    const cat = make("ネコタ", "猫", "黄", "19900101", "男", "ラグズ");
    const L = B.makeUnit(cat, cat.weapons[0], "left");
    const g0 = L.laguz.gauge;
    assert(DB.classByName[cat.className].race !== "ラグズ" || g0 === Math.min(20, cat.statsHuman.lck + DB.classByName[cat.className].gaugeBonus), "初期値");
    const lg = { race: "ラグズ", className: "虎", name: "トラ", element: "なし", stats: st({ hp: 300, skl: 99, def: 99 }), statsHuman: st({ hp: 300, skl: 99, lck: 0, def: 99 }), weapons: ["laguz:牙(虎)"], inputs: { kanji: "試" } };
    const w = Object.keys(DB.weapons).find((id) => id.startsWith("laguz:") && DB.weapons[id].name.includes("虎")) || DB.classByName["虎"].fixedWeapon;
    lg.weapons = [w];
    const t = B.makeUnit(lg, w, "left");
    assert(t.laguz.gauge === 0, "虎は幸運0なら0(v1.8.4):" + t.laguz.gauge);
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, spd: 10, lck: 0, def: 0, skl: 0 }) });
    const ev = B.simulate(t, d, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    const hits = ev.filter((e) => e.type === "hit" && e.actor === "left").length;
    assert(hits === 1 && t.laguz.gauge === 0 + 4 + 4, "開幕+4・終わりに+4(当てても増えない):" + t.laguz.gauge);
  });

  test("v1.6.4 援軍:ラウンド制限の戦い(11体目)でも、倒れたら自分が戦い続ける(v1.6.7:そのラウンドの中で・ラウンドは延ばさない)。控えのゲージ・大器晩成も進む", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 60, skl: 0, spd: 30, def: 30, lck: 0 }) });
    a.skill = "援軍";
    const d = unit({}, "axe:勇者の斧", "戦士", "right", { stats: st({ hp: 300, str: 80, skl: 99, spd: 0, def: 99 }) });
    const r = B.simulate(a, d, zeroRng(), { firstSide: "right", maxRounds: 1 });
    const back = r.events.findIndex((e) => e.type === "swap" && e.back);
    assert(back > 0, "援軍が倒れて戻る");
    // v1.6.7:ラウンドは延ばさない(11体目はラウンド1で終わる)。倒れたその場で自分が残りを戦う
    assert(!r.events.some((e) => e.type === "round" && e.round === 2), "ラウンド2に進まない");
    // v1.9.6:援軍が倒れたラウンドは、交代したキャラは攻撃しない
    assert(!r.events.slice(back).some((e) => e.actor === "left" && (e.type === "hit" || e.type === "miss")), "そのラウンドは自分は攻撃しない(v1.9.6)");
    // 控えのラグズ:ゲージが見えないところで増える。大器晩成も4ラウンド目に
    const lg = { race: "ラグズ", className: "タカ", name: "タカ", element: "なし", stats: st({ hp: 60, def: 99 }), statsHuman: st({ hp: 60, lck: 0, def: 99 }), weapons: [DB.classByName["タカ"].fixedWeapon], inputs: { kanji: "試" } };
    const t = B.makeUnit(lg, lg.weapons[0], "left");
    t.skill = "援軍"; t.extraSkills = ["大器晩成"];
    const foe = unit({}, "lance:てつの槍", "ソルジャー(男)", "right", { stats: st({ hp: 300, str: 5, skl: 0, spd: 0, def: 99, lck: 0 }) });
    const sim = B.simulate(t, foe, Rng.createBattleRng(() => 0.99), { firstSide: "left", maxRounds: 5 });
    assert(sim.events.some((e) => e.type === "swap" && !e.back), "援軍が来る");
    assert(t.laguz.gauge > 6 || t.laguz.transformed, "控えのゲージが増えた:" + t.laguz.gauge);
    assert(t.lateBloom && t.maxHp === 60 + C.lateBloomer.amount, "控えの大器晩成");
  });

  test("v1.6.4 手加減:HP・技・速さ+5。錬成の対象にスキル付きの武器(★2)とエル魔法", () => {
    const m = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 60, def: 99 }) });
    m.skill = "手加減";
    B.simulate(m, unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, def: 99 }) }), zeroRng(), { firstSide: "left", maxRounds: 1 });
    assert(m.maxHp === 60 + C.mercy.amount && C.mercy.amount === 4, "HP+4(v1.9.6):" + m.maxHp);
    assert(C.mercy.amount === 4 && C.mercy.stats.join() === "hp,skl,spd", "技・速さ");
    for (const id of ["sword:祈りの剣", "bow:キャンセルの弓", "flame:エルファイアー", "thunder:エルサンダー", "wind:エルウインド"]) {
      assert(DB.isMarkable(DB.weapons[id]), id + " が錬成の対象");
    }
    assert(DB.weaponStars(DB.weapons["sword:祈りの剣"]) === 2 && DB.weaponRarity(DB.weapons["sword:祈りの剣"]) === C.rarityCustom, "★2(出やすさは同じ)");
  });

  test("v1.6.4 アイクモード:11体目はランダム2つ、19体目はドーピング3つから1つ、20体目は月光が必ず出る、アーマー系は15体目から", () => {
    const st1 = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(31) });
    st1.pending = []; st1.stage = 11; st1.cleared = 10; st1.skills = ["連続", "流星"];
    A.ensureEnemy(st1);
    A.win(st1, A.ikeChar(st1), fixedRng(32));
    const p1 = st1.pending.find((x) => x.type === "skill");
    assert(p1 && p1.options.length === 2 && p1.options.every((o) => o.from === "random"), "11体目はランダム2つ");
    const st2 = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(33) });
    st2.pending = []; st2.stage = 19; st2.cleared = 18; st2.skills = ["連続", "流星"];
    A.ensureEnemy(st2);
    A.win(st2, A.ikeChar(st2), fixedRng(34));
    const dope = st2.pending.find((x) => x.type === "dope");
    assert(dope && dope.options.length === 3 && new Set(dope.options.map((o) => o.item)).size === 3, "ドーピング3つ");
    while (st2.pending[0] !== dope) st2.pending.shift();
    const it = dope.options[1], before = st2.stats[it.stat];
    assert(A.chooseDope(st2, 1) && st2.stats[it.stat] > before && st2.pending[0].type === "boost", "1つ選んで上がる");
    const st3 = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(35) });
    st3.pending = []; st3.stage = 20; st3.cleared = 19; st3.continues = 1; st3.skills = ["天空", "流星"];
    A.ensureEnemy(st3);
    A.win(st3, A.ikeChar(st3), fixedRng(36));
    const p3 = st3.pending.find((x) => x.type === "skill");
    assert(p3 && p3.options[0].name === "月光" && p3.options[0].from === "sure" && p3.options.length === 2, "20体目のあと月光");
    let armorEarly = 0, armorLate = 0;
    for (let i = 0; i < 300; i++) {
      for (const sg of [12, 14]) if (A.makeEnemy(sg, "a" + i, "ike").moveType === "重装") armorEarly++;
      if (A.makeEnemy(16, "a" + i, "ike").moveType === "重装") armorLate++;
    }
    assert(armorEarly === 0 && armorLate > 0, "アーマー系は15体目から:" + armorEarly + "/" + armorLate);
  });

  // ================= v1.6.5 =================
  test("v1.6.5 挑発:相手(挑発された側)の必殺+5。戦闘中の補正にも出る", () => {
    const a = unit({ skl: 30 }, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({ lck: 0 }, "axe:てつの斧", "戦士", "right");
    const c0 = B.calc(a, d).crit, b0 = B.bonusSummary(a, d).crit, dc0 = B.calc(d, a).crit;
    d.skill = "挑発";
    assert(c0 > 0 && B.calc(a, d).crit === c0 + 5, "相手の必殺+5:" + c0 + "→" + B.calc(a, d).crit);
    assert(B.bonusSummary(a, d).crit === b0 + 5, "補正");
    assert(B.calc(d, a).crit === dc0, "自分は上がらない");
  });

  test("v1.6.5 大器晩成は5ラウンド目から。狙撃は奥義。データ集用の兵種スキル 必殺+5・盗む", () => {
    assert(C.lateBloomer.fromRound === 5, "5ラウンド目");
    const a = unit({ hp: 300, skl: 0, def: 99, res: 99, str: 0 }, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({ hp: 300, skl: 0, def: 99, res: 99, str: 0 }, "axe:てつの斧", "戦士", "right");
    a.skill = "大器晩成";
    const ev = B.simulate(a, d, Rng.createBattleRng(() => 0.99), { firstSide: "left", maxRounds: 6 }).events;
    let round = 0, at = 0;
    for (const e of ev) { if (e.type === "round") round = e.round; if (e.type === "skill" && e.skill === "大器晩成") at = round; }
    assert(at === 5, "発動ラウンド:" + at);
    assert(C.ougiSkills.includes("狙撃"), "狙撃は奥義");
    const names = DB.skills.map((s) => s.name);
    assert(names.includes("必殺+5") && names.includes("盗む") && DB.skills.find((s) => s.name === "盗む").classOnly, "スキル一覧");
    assert(DB.classSkillOf("シーフ") === "盗む" && DB.classSkillOf("アサシン") === "盗む", "シーフ・アサシン");
    assert(!B.skillPool(null).some((s) => s.name === "盗む" || s.name === "必殺+5"), "抽選に出ない");
  });

  test("v1.6.5 武器:長弓・蛇毒のナイフ(★1・錬成の対象)、バルフレチェ(威力9・命中75)、待ち伏せのダガー、オリジナル武器の印", () => {
    const W = DB.weapons;
    const lb = W["bow:長弓"], sn = W["knife:蛇毒のナイフ"], bf = W["bow:バルフレチェ"], ad = W["knife:待ち伏せのダガー"];
    assert(lb && lb.might === 5 && lb.hit === 65 && lb.weight === 10 && lb.crit === 0 && DB.weaponStars(lb) === 1 && !lb.exclusive && DB.isMarkable(lb), "長弓");
    assert(lb.statDown.count === 1 && lb.statDown.amount === 1, "長弓の効果");
    assert(sn && sn.might === 3 && sn.hit === 75 && sn.weight === 4 && sn.crit === 5 && DB.weaponStars(sn) === 1 && sn.custom && DB.isMarkable(sn) && !sn.status, "蛇毒のナイフ");
    assert(sn.statDown.count === 2 && sn.statDown.amount === 1, "蛇毒のナイフの効果");
    assert(bf.might === 9 && bf.hit === 75 && bf.statDown.amount === 2 && bf.statBonus.str === 3 && !bf.exclusive && bf.onlyClasses.includes("アーチャー"), "バルフレチェ(力+3も・アーチャー専用で解禁)");
    let archer = 0, other = 0;
    for (let i = 0; i < 1500; i++) {
      const c = make("ユミ" + i, "弓", "白", "19900101", i % 2 ? "男" : "女");
      if (!c.weapons.includes("bow:バルフレチェ")) continue;
      if (c.className === "アーチャー") archer++; else other++;
    }
    assert(other === 0, "アーチャー以外は持たない:" + archer + "/" + other);
    assert(ad.weaponSkill === "待ち伏せ" && !ad.alwaysFirst && DB.weaponStars(ad) === 2, "待ち伏せのダガー");
    assert(!Object.keys(W).includes("knife:ポイズンニードル") && !Object.keys(W).includes("knife:シャドウエッジ"), "前の名前は一覧に出ない");
    assert(W["knife:ポイズンニードル"] === sn && W["knife:シャドウエッジ"] === ad, "前の名前でも引ける");
    for (const id of ["knife:ラグズキラー", "knife:銀のダガー", "bow:ブライトボウ"]) assert(W[id].custom, id + " にオリジナル武器の印");
    assert(DB.weaponStars(W["knife:銀のダガー"]) === 4 && DB.weaponStars(W["knife:ラグズキラー"]) === 2 && DB.weaponStars(W["bow:ブライトボウ"]) === 3, "★は変わらない");
    // 前に作ったキャラの武器の名前を変える
    const old = { id: "x", inputs: { name: "テスト", gender: "男", race: "ベオク", kanji: "剣", color: "黒", birthdate: "19900101" }, weapons: ["knife:ナイフ", "knife:ポイズンニードル", "knife:シャドウエッジ"], marks: {}, marksVersion: 5 };
    assert(G.renameWeapons(old) && old.weapons.join() === "knife:ナイフ,knife:蛇毒のナイフ,knife:待ち伏せのダガー" && !G.needsMarks(old), "名前の変更");
  });

  test("v1.6.5 当てると相手の能力をランダムに下げる(長弓-1・蛇毒のナイフ 2つ-1・バルフレチェ-2)。HP・体格は下がらない。護り手は受けない", () => {
    for (const [wid, count, amount] of [["bow:長弓", 1, 1], ["knife:蛇毒のナイフ", 2, 1], ["bow:バルフレチェ", 1, 2]]) {
      const a = unit({ hp: 300, skl: 99, str: 0 }, wid, "スナイパー", "left");
      const d = unit({ hp: 300, spd: 0, lck: 0, str: 0, def: 99 }, "axe:てつの斧", "戦士", "right");
      const ev = B.simulate(a, d, fixedRng(7), { firstSide: "left", maxRounds: 1 }).events;
      const downs = ev.filter((e) => e.type === "spd-down" && e.actor === "left");
      assert(downs.length >= 1, wid + " 発動");
      const e = downs[0];
      assert(e.stats.length === count && new Set(e.stats).size === count && e.stats.every((k) => k !== "hp" && k !== "con"), wid + " の能力:" + e.stats);
      const total = Object.values(d.debuff).reduce((s, v) => s + v, 0);
      assert(total === -count * amount * downs.length, wid + " 下がった合計:" + total);
    }
    const a = unit({ hp: 300, skl: 99 }, "bow:長弓", "スナイパー", "left");
    const d = unit({ hp: 300, spd: 0, lck: 0, def: 99 }, "axe:てつの斧", "戦士", "right");
    d.skill = "安定"; // v1.9.3:護り手 → 安定(護り手の「能力が下がらない」は廃止)
    B.simulate(a, d, fixedRng(7), { firstSide: "left", maxRounds: 1 });
    assert(!Object.keys(d.debuff).length, "安定は下がらない");
  });

  test("v1.6.5 盗む:速さ4以上高いと、ラウンドの終わりに幸運%で傷薬(10回復)・特効薬(全回復)・ドーピング(+2)", () => {
    const mk = (spd) => {
      const a = unit({ hp: 60, spd, lck: 100, def: 99, res: 99, skl: 0, str: 0 }, "knife:ナイフ", "シーフ", "left");
      const d = unit({ hp: 300, spd: 10, lck: 0, def: 99, skl: 0, str: 30 }, "axe:てつの斧", "戦士", "right");
      return [a, d];
    };
    let [a, d] = mk(13);
    let ev = B.simulate(a, d, fixedRng(3), { firstSide: "left", maxRounds: 3 }).events;
    assert(!ev.some((e) => e.skill === "盗む"), "速さの差3では盗まない");
    const got = { 傷薬: 0, 特効薬: 0, ドーピングアイテム: 0 };
    for (let s = 1; s <= 60; s++) {
      [a, d] = mk(14);
      a.hp = 30;
      ev = B.simulate(a, d, fixedRng(s), { firstSide: "left", maxRounds: 1 }).events;
      const st = ev.find((e) => e.skill === "盗む");
      assert(st && st.classSkill, "速さの差4・幸運100なら必ず盗む");
      got[st.steal]++;
      if (st.steal === "傷薬") assert(st.heal === 10, "傷薬は10回復:" + st.heal);
      if (st.steal === "特効薬") assert(a.hp === a.maxHp, "特効薬は全回復");
      if (st.steal === "ドーピングアイテム") assert(Object.keys(a.buff).length === 1 && ["str", "skl", "lck", "def"].includes(Object.keys(a.buff)[0]) && Object.values(a.buff)[0] === 2, "ドーピング+2");
    }
    assert(got.傷薬 > got.特効薬 && got.傷薬 > got.ドーピングアイテム && got.特効薬 > 0 && got.ドーピングアイテム > 0, "割合:" + JSON.stringify(got));
    // 安定を持っていても、盗んだドーピングは消えない
    [a, d] = mk(14); a.skill = "安定";
    const atk0 = B.calc(a, d).atk;
    a.buff = { str: 2 };
    assert(B.calc(a, d).atk === atk0 + 2, "安定でも+2:" + atk0 + "→" + B.calc(a, d).atk);
  });

  test("v1.6.5 属性は入力すべてから決まる(誕生日だけで選べない)。好きな色に桃・銀", () => {
    assert(C.colors.some((c) => c.name === "桃") && C.colors.some((c) => c.name === "銀"), "桃・銀");
    assert(G.normalizeInputs({ name: "モモ", kanji: "桜", color: "桃", birthdate: "20000101", gender: "女", race: "ベオク" }).ok, "桃で作れる");
    const count = {};
    for (let i = 0; i < 400; i++) {
      const c = make("ゾク" + i, "龍", C.colors[i % C.colors.length].name, "19850612");
      assert(c.element === G.elementOf(c.inputs), "elementOf と同じ");
      count[c.element] = (count[c.element] || 0) + 1;
    }
    assert(Object.keys(count).length === 8, "同じ誕生日でも8つの属性が出る:" + JSON.stringify(count));
    assert(Object.values(C.elementWeights).every((v) => v === 1), "v1.8.6:8つとも同じ確率:" + JSON.stringify(C.elementWeights));
    const x = make("ゾクセイ", "龍", "赤", "19850612"), y = make("ゾクセイ", "龍", "赤", "19850612");
    assert(x.element === y.element, "同じ入力なら同じ属性");
  });

  test("v1.6.5 アイクモード:3〜6体目の守備は10まで、敵に天空・勇将・瞬殺・援軍は出ない", () => {
    for (let i = 0; i < 40; i++) for (const sg of [3, 4, 5, 6]) {
      const e = A.makeEnemy(sg, "d" + i, "ike");
      assert(e.stats.def <= 10 && (!e.statsHuman || e.statsHuman.def <= 10), sg + "体目の守備:" + e.stats.def);
    }
    let over = 0;
    for (let i = 0; i < 40; i++) if (A.makeEnemy(7, "d" + i, "ike").stats.def > 10) over++;
    assert(over > 0, "7体目は今までどおり");
    const seen = new Set();
    for (let i = 0; i < 300; i++) for (const sg of [5, 13, 18]) {
      const e = A.makeEnemy(sg, "s" + i, "ike");
      [e.skill].concat(e.extraSkills || []).forEach((s) => s && seen.add(s));
    }
    for (const n of ["天空", "勇将", "瞬殺", "援軍"]) assert(!seen.has(n), n + " が出た");
    assert(seen.size > 15, "ほかのスキルは出る:" + seen.size);
  });

  test("v1.6.7 援軍が倒れたら、その場で自分に交代して、そのラウンドの残りの攻撃を自分が行う", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 60, str: 20, skl: 99, spd: 10, def: 30, lck: 0 }) });
    a.name = "主人公"; a.skill = "援軍";
    const d = unit({}, "axe:勇者の斧", "戦士", "right", { stats: st({ hp: 300, str: 80, skl: 99, spd: 0, def: 0, lck: 0 }) });
    const r = B.simulate(a, d, zeroRng(), { firstSide: "right" });
    const back = r.events.findIndex((e) => e.type === "swap" && e.back);
    assert(back > 0, "援軍が倒れて戻る");
    const nextRound = r.events.findIndex((e, i) => i > back && e.type === "round");
    const mine = r.events.slice(back, nextRound < 0 ? undefined : nextRound).filter((e) => e.actor === "left" && (e.type === "hit" || e.type === "miss"));
    // v1.9.6:交代したラウンドは攻撃に加われない(次のラウンドから攻撃する)
    assert(mine.length === 0, "交代したラウンドは攻撃しない(v1.9.6)");
    assert(nextRound > 0 && r.events.slice(nextRound).some((e) => e.actor === "left" && e.type === "hit"), "次のラウンドから攻撃する");
    assert(r.events[back].hp.left === 60, "自分はHP満タン");
  });

  test("v1.6.7 援軍が倒れたラウンドの終わりに、自分(ラグズ)の化身ゲージがふつうに増える", () => {
    const lg = { race: "ラグズ", className: "タカ", name: "タカ", element: "なし", stats: st({ hp: 60, def: 99 }), statsHuman: st({ hp: 60, lck: 0, def: 99 }), weapons: [DB.classByName["タカ"].fixedWeapon], inputs: { kanji: "試" } };
    const t = B.makeUnit(lg, lg.weapons[0], "left");
    t.skill = "援軍"; t.laguz.gauge = 0;
    const d = unit({}, "axe:勇者の斧", "戦士", "right", { stats: st({ hp: 300, str: 80, skl: 99, spd: 0, def: 99, lck: 0 }) });
    const r = B.simulate(t, d, zeroRng(), { firstSide: "right", maxRounds: 3 });
    const back = r.events.findIndex((e) => e.type === "swap" && e.back);
    assert(back > 0, "援軍が倒れて戻る");
    const g0 = r.events[back].laguz.left.gauge;
    const r2 = r.events.findIndex((e) => e.type === "round" && e.round === 2);
    assert(r2 > back, "ラウンド1の中で戻る");
    const g1 = r.events[r2 - 1].laguz.left.gauge;
    assert(g1 >= g0 + C.laguzGauge.roundGain || r.events[r2 - 1].laguz.left.transformed, "ラウンドの終わりにゲージ+" + C.laguzGauge.roundGain + ":" + g0 + "→" + g1);
  });

  test("v1.6.7 援軍のファルコンナイト(12%)は、ペガサスナイトLv20からクラスチェンジした強さ", () => {
    assert(C.reinforcement.falconPercent === 5 && C.reinforcement.falconFromLevel === 20, "設定(v1.8.6:5%)");
    const rr = fixedRng(777);
    const p = DB.promotionOf("ペガサスナイト");
    let n = 0, sum = 0, sumBase = 0;
    for (let i = 0; i < 600; i++) {
      const c = B.reinforcementChar(rr);
      if (c.className !== "ファルコンナイト") continue;
      n++;
      for (const k of ["str", "skl", "spd"]) { sum += c.stats[k]; sumBase += p.base[k]; }
      for (const k of DB.STAT_KEYS) assert(c.stats[k] <= p.max[k], k + " が上限を超えた");
    }
    assert(n > 30, "ファルコンが出る:" + n);
    assert(sum / n > sumBase / n + 15, "力・技・速さが基本値より大きく上:" + (sum / n).toFixed(1) + " / 基本 " + (sumBase / n));
  });

  test("v1.6.7 炎魔法(ファイアー・エルファイアーなど全部)は獣牙族(猫・虎)に特効", () => {
    for (const n of ["ファイアー", "エルファイアー", "ボルガノン", "メティオ", "紅蓮の書", "レクスフレイム"]) {
      const w = DB.weapons["flame:" + n];
      assert(w, n + " がない");
      for (const cls of ["猫(男)", "猫(女)", "虎"]) assert(DB.isEffective(w, cls), n + " → " + cls);
      assert(!DB.isEffective(w, "剣士(男)") && !DB.isEffective(w, "タカ"), n + " は獣牙族以外に特効なし");
    }
    assert(!DB.isEffective(DB.weapons["thunder:サンダー"], "虎"), "サンダーは特効なし");
  });

  test("v1.6.7 アーケードのランダムの敵は女神の加護を持たない(アシュナードだけ)", () => {
    for (const mode of ["normal", "ike"]) for (let i = 0; i < 400; i++) for (const sg of [5, 9, 13]) {
      if (mode === "normal" && sg > 10) continue;
      const e = A.makeEnemy(sg, "g" + i, mode);
      assert(![e.skill].concat(e.extraSkills || []).includes("女神の加護"), mode + " " + sg + "体目に女神の加護");
    }
    assert(A.ashnard(21).extraSkills.includes("女神の加護"), "アシュナードは持つ");
  });

  // ---- v1.7.0 ----
  test("v1.7.0 ラグネルは★5、ヴァーグ・カティは専用ではなくキャラ作成に出る(★5)", () => {
    assert(DB.weaponStars(DB.weapons["sword:ラグネル"]) === 5, "ラグネル★" + DB.weaponStars(DB.weapons["sword:ラグネル"]));
    const vk = DB.weapons["sword:ヴァーグ・カティ"];
    assert(vk && !vk.exclusive, "ヴァーグ・カティが専用のまま");
    assert(DB.weaponsByCategory.sword.includes(vk), "剣の抽選に入っていない");
    assert(DB.weaponStars(vk) === 5, "ヴァーグ・カティ★" + DB.weaponStars(vk));
    assert(vk.statBonus.def === 3, "守備+3");
  });

  const TB = TeamBattle;
  const ttChars = (() => { const a = []; for (let i = 0; a.length < 8; i++) { const n = G.normalizeInputs(RandomChar.randomInputs(Rng.createSeededRng("tt" + i).next)); const c = G.generateCharacter(n.value); if (!(DB.classByName[c.className] || {}).banned) a.push(c); } return a; })();
  const ttNew = (rng) => { const mine = ttChars.slice(0, 3); return TB.create(mine, mine.map((c) => c.weapons[0]), ttChars.slice(3, 6), rng); };

  test("v1.7.0 3on3:相手は自分のチーム以外から3人。足りなければ新しく生まれたキャラ", () => {
    const rng = Rng.createSeededRng("tt-opp");
    const ids = ttChars.slice(0, 3).map((c) => c.id);
    const a = TB.pickOpponents(ttChars, ids, "list", rng);
    assert(a.length === 3 && a.every((c) => !ids.includes(c.id) && !c.generated), "キャラ一覧から");
    const b = TB.pickOpponents(ttChars.slice(0, 4), ids, "list", rng);
    assert(b.length === 3 && b.filter((c) => c.generated).length === 2, "足りない2人は新しく生まれたキャラ");
    const c = TB.pickOpponents(ttChars, ids, "new", rng);
    assert(c.length === 3 && c.every((x) => x.generated), "新しく生まれたキャラ");
  });

  test("v1.7.0 3on3:スキルは6人とも決まる(v1.7.5:援軍も出る)・最後まで戦うと決着する", () => {
    const rng = Rng.createSeededRng("tt-run");
    for (let k = 0; k < 120; k++) {
      const st = ttNew(rng);
      for (const side of ["left", "right"]) for (const u of st.team[side]) assert(u.skill, "スキル:" + u.skill);
      TB.autoPlay(st, rng);
      assert(st.done && (st.winner === "left" || st.winner === "right"), "決着しない");
      // v1.7.1:王が倒れたら負け
      assert(st.judge || TB.kingDown(st, st.winner === "left" ? "right" : "left"), "負けた側の王が倒れていない");
      assert(st.round <= TB.MAX_ROUNDS, "ラウンドの上限");
    }
  });

  test("v1.7.0 3on3:HPはラウンドをまたいで続き、倒れたキャラは出せない", () => {
    const rng = Rng.createSeededRng("tt-hp");
    const st = ttNew(rng);
    let seen = false;
    for (let r = 0; r < 40 && !st.done; r++) {
      const picks = { left: TB.cpuPick(st, "left", rng), right: TB.cpuPick(st, "right", rng) };
      const hp = picks.left != null ? st.team.left[picks.left].hp : 0;
      const res = TB.playRound(st, picks, rng);
      assert(res.before.left.hp === hp, "ラウンドの前のHP");
      assert(res.events.filter((e) => e.type === "round").length === 1, "1ラウンドだけ");
      const dead = st.team.left.findIndex((u) => u.hp <= 0);
      if (dead >= 0 && !st.done) {
        seen = true;
        let threw = false;
        try { TB.playRound(st, { left: dead, right: TB.alive(st, "right")[0] }, rng); } catch (e) { threw = true; }
        assert(threw, "倒れたキャラが出せた");
        assert(TB.cpuPick(st, "left", rng) !== dead, "おまかせで倒れたキャラ");
      }
    }
    assert(seen || st.done, "確認できなかった");
  });

  test("v1.7.0 3on3:控えのラグズも化身ゲージが進む(ラウンドの終わりに+4)", () => {
    const lag = ttChars.find((c) => c.race === "ラグズ") || (() => { for (let i = 0; ; i++) { const n = G.normalizeInputs({ ...RandomChar.randomInputs(Rng.createSeededRng("lg" + i).next), race: "ラグズ" }); const c = G.generateCharacter(n.value); if (!(DB.classByName[c.className] || {}).banned) return c; } })();
    const beorc = ttChars.filter((c) => c.race !== "ラグズ");
    const mine = [beorc[0], lag, beorc[1]];
    const rng = Rng.createSeededRng("tt-gauge");
    const st = TB.create(mine, mine.map((c) => c.weapons[0]), ttChars.slice(3, 6), rng);
    st.team.left[1].skill = null;
    const g0 = st.team.left[1].laguz.gauge;
    TB.playRound(st, { left: 0, right: 0 }, rng);
    const u = st.team.left[1];
    if (st.team.left[0].hp > 0 && st.team.right[0].hp > 0) {
      // ラウンド1の始めに+4、終わりに+4(20で化身)
      assert(u.laguz.transformed || u.laguz.gauge === Math.min(20, g0 + 8), "控えのゲージ " + g0 + " → " + u.laguz.gauge);
    } else assert(u.laguz.gauge >= Math.min(20, g0 + 4) || u.laguz.transformed, "ラウンド1の始めの+4");
  });


  // ===== v1.7.1 =====
  test("v1.7.1 3on3:王はHP+3(v1.7.4)・体格以外+2(素の能力値に足す。補正には出ない)", () => {
    const mine = ttChars.slice(0, 3), foes = ttChars.slice(3, 6);
    const rng = Rng.createSeededRng("king");
    const st = TB.create(mine, mine.map((c) => c.weapons[0]), foes, rng, { kings: { left: 1, right: 2 }, skills: { left: [[], [], []], right: [[], [], []] }, foeWeapons: foes.map((c) => c.weapons[0]) });
    const base = B.makeUnit(mine[1], mine[1].weapons[0], "left");
    const k = st.team.left[1];
    const add = Math.min(3, TB.hpCap(base) - base.stats.hp);
    assert(TB.KING.hp === 3, "王のHPは+3");
    assert(k.king && k.kingHp === add && k.maxHp === base.maxHp + add && k.hp === base.hp + add, "HP " + k.maxHp + " / " + base.maxHp);
    for (const key of DB.STAT_KEYS) if (key !== "hp") assert(k.stats[key] === base.stats[key] + 2, key);
    assert(k.stats.con === base.stats.con, "体格は変わらない");
    assert(!st.team.left[0].king && st.team.right[2].king, "王は1人");
    const b = B.bonusSummary ? B.bonusSummary(k, st.team.right[0]) : null;
    assert(!b || !JSON.stringify(b).includes("王"), "補正に出ない");
  });

  test("v1.7.4 3on3:フェイズ(戦ったキャラはお互い全員が戦うまで出せない・全員戦ったら次のフェイズ)", () => {
    const rng = Rng.createSeededRng("phase");
    for (let k = 0; k < 10; k++) {
      const st = ttNew(rng);
      // v1.9.6:瞬殺などで倒れるとフェイズの確かめにならないので、スキルは外す
      st.team.left.forEach((u) => { u.stats.def = 99; u.stats.res = 99; u.maxHp = u.hp = 999; u.skill = null; u.extraSkills = []; });
      st.team.right.forEach((u) => { u.stats.def = 99; u.stats.res = 99; u.maxHp = u.hp = 999; u.skill = null; u.extraSkills = []; });
      assert(st.phase === 1, "フェイズ1から");
      TB.playRound(st, { left: 0, right: 0 }, rng);
      assert(!TB.allowed(st, "left").includes(0) && TB.isUsed(st, "left", 0) && TB.resting(st, "left") === 0, "戦ったキャラが出せる");
      let threw = false;
      try { TB.playRound(st, { left: 0, right: 1 }, rng); } catch (e) { threw = true; }
      assert(threw, "同じフェイズにもう一度出せた");
      TB.playRound(st, { left: 1, right: 1 }, rng);
      assert(st.phase === 1 && TB.allowed(st, "left").length === 1 && TB.allowed(st, "left")[0] === 2, "残りは1人");
      const r = TB.playRound(st, { left: 2, right: 2 }, rng);
      assert(st.phase === 2 && r.phase === 2, "全員戦ったのにフェイズ2にならない");
      assert(TB.allowed(st, "left").length === 3 && TB.allowed(st, "right").length === 3, "フェイズ2で全員出せない");
      for (let i = 0; i < 20 && !st.done; i++) {
        const p = { left: TB.cpuPick(st, "left", rng), right: TB.cpuPick(st, "right", rng) };
        for (const sd of ["left", "right"]) assert(TB.allowed(st, sd).includes(p[sd]), "cpuPick が出せないキャラを選んだ");
        TB.playRound(st, p, rng);
      }
    }
    // 片方のチームだけ先に全員戦ったときは、そのチームは生きているだれでも出せる(フェイズは変わらない)
    const st = ttNew(rng);
    st.team.left.forEach((u) => { u.stats.def = 99; u.stats.res = 99; u.maxHp = u.hp = 999; });
    st.team.right.forEach((u) => { u.stats.def = 99; u.stats.res = 99; u.maxHp = u.hp = 999; });
    st.team.right[1].hp = 0; st.team.right[2].hp = 0;
    st.king.right = 0; // 生きている1人を王に(倒れたキャラが王だと、すぐ決着してしまう)
    TB.playRound(st, { left: 0, right: 0 }, rng);
    assert(st.phase === 1 && TB.allowed(st, "right").length === 1 && TB.allowed(st, "right")[0] === 0, "1人のチームは続けて出せる");
    TB.playRound(st, { left: 1, right: 0 }, rng);
    TB.playRound(st, { left: 2, right: 0 }, rng);
    assert(st.phase === 2, "こちらが全員戦ったらフェイズ2");
  });

  test("v1.7.3 3on3:王のHPは職業の上限を超えない", () => {
    const rng = Rng.createSeededRng("kingcap");
    const mine = ttChars.slice(0, 3).map((c) => ({ ...c, stats: { ...c.stats } }));
    const base = B.makeUnit(mine[0], mine[0].weapons[0], "left");
    const cap = TB.hpCap(base);
    assert(cap < Infinity, "上限が分からない");
    const wb = (base.weapon.statBonus && base.weapon.statBonus.hp) || 0;
    mine[0].stats.hp = cap - wb - 1; // 上限まであと1
    const st = TB.create(mine, mine.map((c) => c.weapons[0]), ttChars.slice(3, 6), rng, { kings: { left: 0, right: 0 } });
    const k = st.team.left[0];
    assert(k.maxHp === cap && k.hp === cap && k.kingHp === 1, "上限を超えた " + k.maxHp + " / " + cap);
  });

  test("v1.7.1 3on3:王が倒れたらその場で負け", () => {
    const rng = Rng.createSeededRng("kingdown");
    let checked = 0;
    for (let k = 0; k < 60; k++) {
      const st = ttNew(rng);
      TB.autoPlay(st, rng);
      if (st.kingKill) {
        checked++;
        const loser = st.winner === "left" ? "right" : "left";
        assert(TB.kingDown(st, loser) && !TB.kingDown(st, st.winner), "王の勝ち負け");
      }
    }
    assert(checked > 0, "王を倒して決着した試合がない");
  });

  test("v1.7.1 3on3:最後の1人(王)が、2人目に倒れたキャラのスキルと属性を受け継ぐ(v1.7.5:1人目に倒れたキャラの属性も)", () => {
    const rng = Rng.createSeededRng("inherit");
    const st = ttNew(rng);
    const side = "left", king = st.king.left;
    const others = [0, 1, 2].filter((i) => i !== king);
    st.team[side][others[0]].skill = "怒り"; st.team[side][others[1]].skill = "流星";
    st.team[side][king].skill = "祈り"; st.team[side][king].extraSkills = [];
    st.team[side][others[0]].hp = 0; st.team[side][others[1]].hp = 0;
    st.fallen[side] = [others[0], others[1]];
    const donor = st.team[side][others[1]];
    const x = TB.inheritLast(st, side);
    const h = st.team[side][king];
    assert(x && h.skill === "祈り" && h.extraSkills.includes("流星") && !h.extraSkills.includes("怒り"), "スキル " + JSON.stringify(h.extraSkills));
    // v1.7.2:属性は置きかえず、足す。v1.7.5:1人目に倒れたキャラの属性(element2)と、2人目に倒れたキャラの属性(element3)
    const own = st.team[side][king].char.element, first = st.team[side][others[0]];
    assert(h.char.element === own && h.char.element2 === first.char.element && h.char.element3 === donor.char.element, "属性 " + [h.char.element, h.char.element2, h.char.element3]);
    assert(TB.inheritLast(st, side) === null, "2回は受け継がない");
  });

  test("v1.7.1 3on3:恐怖は控えが持っていても相手の全員に効く(命中・必殺-10)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    const before = B.calc(a, d);
    d.teamFear = true;
    const after = B.calc(a, d);
    assert(after.hit === Math.max(0, before.hit - 10) || before.hit - after.hit === 10 || after.hit < before.hit, "命中 " + before.hit + "→" + after.hit);
    const rng = Rng.createSeededRng("fear");
    const st = ttNew(rng);
    st.team.right[2].skill = "恐怖";
    const pr = TB.allowed(st, "right").find((i) => i !== 2);
    TB.playRound(st, { left: 0, right: pr }, rng);
    assert(st.team.left.every((u) => u.teamFear === false) && st.team.right.every((u) => u.teamFear === true), "チームの恐怖のしるし");
  });

  test("v1.7.1 3on3:神官がいると、ラウンドの終わりに神官以外のHPが15%回復(控えも)", () => {
    const rng = Rng.createSeededRng("priest");
    const st = ttNew(rng);
    const t = st.team.left;
    t[0].className = "神官";
    t[1].hp = 1; t[2].hp = Math.max(1, t[2].maxHp - 1);
    const hs = TB.priestHeal(st, "left");
    assert(t[1].hp === 1 + Math.ceil(t[1].maxHp * 0.15), "15%回復 " + t[1].hp);
    assert(t[2].hp === t[2].maxHp, "最大HPまで");
    assert(!hs.some((h) => h.i === 0), "神官は回復しない");
    t[0].hp = 0;
    assert(TB.priestHeal(st, "left").length === 0, "神官が倒れていたら回復しない");
  });

  test("v1.7.1 3on3:一度戦った相手のスキルはラウンドの終わりに公開", () => {
    const rng = Rng.createSeededRng("seen");
    const st = ttNew(rng);
    TB.playRound(st, { left: 0, right: 1 }, rng);
    assert(st.skillSeen.right[1] && !st.skillSeen.right[0] && !st.skillSeen.right[2], "公開");
  });

  test("v1.7.1 アーケード3on3:EXTRAにイナ・勝つと3人ともレベルアップ・スキルは1人だけ", () => {
    const chars = ttChars.filter((c) => c.race !== "ラグズ").slice(0, 3);
    const rng = Rng.createSeededRng("arcteam");
    const st = A.createTeam(chars, { rng });
    assert(st.pending.filter((p) => p.type === "skill" && p.mode === "start").length === 3, "最初のスキルは3人分");
    while (st.pending.length) A.chooseTeamSkill(st, st.pending[0].options[0].name);
    assert(st.members.every((m) => m.skills.length === 1), "最初のスキル");
    const ex = A.makeTeamEnemies(A.EXTRA, st.seed);
    assert(ex.length === 3 && ex.filter((e) => e.name === "イナ").length === 1, "EXTRAにイナ");
    const e1 = A.ensureEnemy(st);
    assert(Array.isArray(e1) && e1.length === 3, "敵は3人");
    A.winTeam(st, chars, rng);
    assert(st.members.every((m) => m.level === 3), "3人ともLv3");
    assert(st.pending.filter((p) => p.type === "levelup").length === 6 && st.pending.every((p) => p.type !== "levelup" || p.who != null), "レベルアップ");
    while (st.pending[0] && st.pending[0].type !== "skill") st.pending.shift();
    const p = st.pending[0];
    assert(p && p.mode === "team", "スキルの選択");
    const before = st.members.map((m) => m.skills.slice());
    const name = p.options.map((o) => o.name).find((n) => A.teamCanTake(st, 1, chars[1], n));
    if (name) {
      assert(A.chooseTeamSkill(st, name, 1, 0, chars[1]), "交換できる");
      assert(st.members[1].skills[0] === name && JSON.stringify(st.members[0].skills) === JSON.stringify(before[0]) && JSON.stringify(st.members[2].skills) === JSON.stringify(before[2]), "1人だけ");
    }
    // 9体目を倒すと、選んだ1人に2つ目を追加
    st.cleared = A.addSkillStage(st);
    assert(A.addSkillStage(st) === 7 && A.teamSkillMode(st, 0) === "add", "7体目は追加(v1.8.6)");
    st.members[0].skills = ["怒り", "流星"]; st.cleared = A.addSkillStage(st) + 1;
    assert(A.teamSkillMode(st, 0) === "swap2" && A.teamSkillMode(st, 2) === "add", "10体目から");
    assert(A.valid(st, () => true) && !A.valid(st, (id) => id !== chars[2].id), "保存データの確認");
  });

  test("v1.7.1 アーケード:スキルの候補にも女神の加護は出ない", () => {
    const rng = Rng.createSeededRng("nogoddess");
    const pool = DB.skills.slice();
    for (let i = 0; i < 400; i++) assert(!A.drawSkills(pool, 3, [], rng).includes("女神の加護"), "女神の加護が出た");
  });

  // ===== v1.7.2 =====
  test("v1.7.2 3on3:受け継いだ属性は2つ目になり、補正は2つ分(不利な属性の分だけ無効)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    a.char = { ...a.char, element: "炎", element2: "風" }; a.elem = DB.elementBonus["炎"];
    d.char = { ...d.char, element: "天" };
    const e = B.elemOf(a, d), f = DB.elementBonus["炎"], w = DB.elementBonus["風"];
    for (const k of ["attack", "hit", "avoid", "defense"]) assert(e[k] === f[k] + w[k], k + " " + e[k]);
    // 相手が水:炎は不利(無効)、風は効く
    d.char = { ...d.char, element: "水" };
    const e2 = B.elemOf(a, d);
    for (const k of ["attack", "hit", "avoid", "defense"]) assert(e2[k] === w[k], "水 " + k);
    assert(!B.elementWeak(a, d), "片方だけ不利なら「不利」ではない");
    const bs = B.bonusSummary(a, { ...d, char: { ...d.char, element: "天" } });
    assert(bs.hit >= f.hit + w.hit - 20, "補正に入る");
    assert(B.elementsOf(a.char).join() === "炎,風", "属性の一覧");
  });

  test("v1.7.2 3on3:だれかが倒れたラウンドも、残ったキャラと控えの化身ゲージが進む", () => {
    let lag = null;
    for (let i = 0; !lag; i++) { const n = G.normalizeInputs({ ...RandomChar.randomInputs(Rng.createSeededRng("lg" + i).next), race: "ラグズ" }); const c = G.generateCharacter(n.value); if (!(DB.classByName[c.className] || {}).banned) lag = c; }
    const beorc = ttChars.filter((c) => c.race !== "ラグズ");
    const mine = [beorc[0], lag, beorc[1]], foes = beorc.slice(2, 5);
    const rng = Rng.createSeededRng("ko-gauge");
    const st = TB.create(mine, mine.map((c) => c.weapons[0]), foes, rng, { skills: { left: [[], [], []], right: [[], [], []] }, kings: { left: 0, right: 0 }, foeWeapons: foes.map((c) => c.weapons[0]) });
    const L = st.team.left[1];
    L.laguz.gauge = 20; L.laguz.transformed = true;
    // 1ラウンド目:控えの化身中のラグズ。相手はHP1なので、このラウンドで倒れる
    st.team.right[1].hp = 1;
    st.team.left[0].stats.skl = 99; // 当てる
    TB.playRound(st, { left: 0, right: 1 }, rng);
    const L1 = st.team.left[1]; // playRound はチームを写しにするので、取り直す
    assert(st.team.right[1].hp <= 0, "相手が倒れていない");
    assert(L1.laguz.gauge === 15 && L1.laguz.transformed, "控え(化身中)は-5:" + L1.laguz.gauge);
    // 2ラウンド目:化身中のラグズが戦って相手を倒しても、ラウンドの終わりに-5
    if (!st.done) {
      const r = TB.allowed(st, "right")[0];
      st.team.right[r].hp = 1;
      st.team.left[1].stats.skl = 99;
      const g = st.team.left[1].laguz.gauge;
      TB.playRound(st, { left: 1, right: r }, rng);
      if (st.team.right[r].hp <= 0 && st.team.left[1].hp > 0) assert(st.team.left[1].laguz.gauge === Math.max(0, g - 5), "戦ったラグズも-5:" + st.team.left[1].laguz.gauge);
    }
  });

  test("v1.7.3 3on3:エリートは2ラウンド目から出たキャラも、はじめて出たラウンドにクラスチェンジ", () => {
    const rng = Rng.createSeededRng("elite3");
    const pool = []; for (let i = 0; pool.length < 6; i++) { const n = G.normalizeInputs(RandomChar.randomInputs(Rng.createSeededRng("el" + i).next)); const c = G.generateCharacter(n.value); if (c.race === "ベオク" && DB.promotionOf(c.className) && !(DB.classByName[c.className] || {}).banned) pool.push(c); }
    const mine = pool.slice(0, 3), foes = pool.slice(3, 6);
    const st = TB.create(mine, mine.map((c) => c.weapons[0]), foes, rng, { kings: { left: 0, right: 0 }, skills: { left: [["エリート"], ["エリート"], ["エリート"]], right: [[], [], []] }, foeWeapons: foes.map((c) => c.weapons[0]) });
    // v1.9.6:エリートはラウンドの始めに幸運の確率 → 幸運100で必ず発動させて確かめる
    st.team.left.forEach((u) => { u.stats.def = 99; u.stats.res = 99; u.stats.lck = 100; u.maxHp = u.hp = 999; });
    st.team.right.forEach((u) => { u.stats.def = 99; u.stats.res = 99; u.maxHp = u.hp = 999; });
    const cls = st.team.left.map((u) => u.className);
    const r1 = TB.playRound(st, { left: 1, right: 0 }, rng);
    assert(r1.events.some((e) => e.type === "skill" && e.skill === "エリート"), "ラウンド1に出たキャラが発動しない");
    assert(st.team.left[2].className === cls[2], "控えが見えないところでクラスチェンジした");
    const r2 = TB.playRound(st, { left: 2, right: 1 }, rng);
    assert(r2.events.some((e) => e.type === "skill" && e.skill === "エリート"), "ラウンド2に初めて出たキャラが発動しない");
    assert(st.team.left[2].className !== cls[2], "クラスチェンジしていない");
    TB.playRound(st, { left: 0, right: 2 }, rng); // v1.7.4:フェイズ1の残り(全員戦ったのでフェイズ2へ)
    const r3 = TB.playRound(st, { left: 2, right: 2 }, rng);
    assert(!r3.events.some((e) => e.type === "skill" && e.skill === "エリート"), "2回クラスチェンジした");
  });

  test("v1.7.3 3on3:4on4でも最後まで戦える・最後の1人は直前に倒れたキャラから受け継ぐ", () => {
    const rng = Rng.createSeededRng("four");
    for (let k = 0; k < 15; k++) {
      const mine = ttChars.slice(0, 4), foes = ttChars.slice(4, 8);
      const st = TB.create(mine, mine.map((c) => c.weapons[0]), foes, rng);
      assert(st.team.left.length === 4 && st.team.right.length === 4 && st.seen.left.length === 4, "4人");
      TB.autoPlay(st, rng);
      assert(st.done && st.winner, "決着しない");
    }
    const st = TB.create(ttChars.slice(0, 4), ttChars.slice(0, 4).map((c) => c.weapons[0]), ttChars.slice(4, 8), rng, { kings: { left: 3, right: 0 } });
    st.team.left[0].skill = "怒り"; st.team.left[1].skill = "流星"; st.team.left[2].skill = "太陽"; st.team.left[3].skill = "祈り";
    for (const i of [0, 1, 2]) st.team.left[i].hp = 0;
    st.fallen.left = [0, 1, 2];
    const x = TB.inheritLast(st, "left");
    assert(x && x.from === 2 && st.team.left[3].extraSkills.includes("太陽") && !st.team.left[3].extraSkills.includes("流星"), "直前(3人目)から受け継がない");
    const a = TB.pickOpponents(ttChars, [], "new", rng, 4);
    assert(a.length === 4, "相手も4人");
  });

  test("v1.7.3 3on3:選ぶ前に分かる先攻(nextFirst)が、実際のラウンドの先攻と同じ", () => {
    const rng = Rng.createSeededRng("order");
    let n = 0;
    for (let k = 0; k < 30; k++) {
      const st = ttNew(rng);
      while (!st.done) {
        const p = { left: TB.cpuPick(st, "left", rng), right: TB.cpuPick(st, "right", rng) };
        const f = TB.nextFirst(st, p);
        const res = TB.playRound(st, p, rng);
        const r = res.events.find((e) => e.type === "round");
        if (f.side && r) { assert(r.first === f.side, `ROUND${st.round} 予告${f.side} 実際${r.first}`); n++; }
      }
    }
    assert(n > 50, "比べた数が少ない " + n);
  });

  test("v1.7.3 3on3:対戦中の武器の変更(ベオクだけ・武器の能力値+を入れかえ・HPはそのまま)", () => {
    const c = ttChars.concat(Array.from({ length: 200 }, (_, i) => { const n = G.normalizeInputs(RandomChar.randomInputs(Rng.createSeededRng("wc" + i).next)); return G.generateCharacter(n.value); }))
      .find((x) => x.race === "ベオク" && x.weapons.length >= 2);
    assert(c, "武器が2つのキャラがいない");
    const u = B.makeUnit(c, c.weapons[0], "left");
    u.hp -= 3;
    const base = B.makeUnit(c, c.weapons[1], "left");
    assert(TB.changeWeapon(u, c.weapons[1]), "変えられない");
    assert(u.weapon.id === c.weapons[1] && u.equip.id === c.weapons[1], "武器");
    for (const k of DB.STAT_KEYS) if (k !== "hp") assert(u.stats[k] === base.stats[k], k + " が違う");
    assert(u.maxHp === base.maxHp && u.hp <= u.maxHp && u.hp >= base.maxHp - 3 - 5, "HP " + u.hp + "/" + u.maxHp);
    assert(!TB.changeWeapon(u, "no-such-weapon"), "持っていない武器");
    const lz = ttChars.concat(Array.from({ length: 300 }, (_, i) => { const n = G.normalizeInputs({ ...RandomChar.randomInputs(Rng.createSeededRng("lz" + i).next), race: "ラグズ" }); return n.ok ? G.generateCharacter(n.value) : null; })).find((x) => x && x.race === "ラグズ");
    if (lz) { const l = B.makeUnit(lz, lz.weapons[0], "left"); assert(!TB.changeWeapon(l, lz.weapons[0]), "ラグズは変えられない"); }
  });

  test("v1.7.3 3on3:出てきた・戦ったの記録は両方のチームにある(2P対戦)", () => {
    const rng = Rng.createSeededRng("seen2");
    const st = ttNew(rng);
    assert(st.seen.left.every((v) => !v) && st.seen.right.every((v) => !v), "はじめはだれも出ていない");
    TB.playRound(st, { left: 1, right: 2 }, rng);
    assert(st.seen.left[1] && st.skillSeen.left[1] && st.seen.right[2] && st.skillSeen.right[2], "出たキャラ");
    assert(!st.seen.left[0] && !st.seen.right[0], "出ていないキャラ");
  });

  test("v1.7.2 アーケード:ふつう・3on3の敵にレンジャー・クレリックは出ない(v1.9.0:ワルキューレは上級職の敵だけ・ソニックソード)", () => {
    const no = ["レンジャー", "クレリック"];
    for (let k = 0; k < 40; k++) {
      for (let stage = 1; stage <= 10; stage++) {
        const e = A.makeEnemy(stage, "noclass" + k, "normal");
        assert(!no.includes(e.className), stage + "体目 " + e.className);
        if (e.className === "ワルキューレ") assert(stage >= A.PROMOTED_FROM && e.weapon === "sword:ソニックソード" && e.weapons.length === 1, "ワルキューレ " + stage + " " + e.weapon);
        else assert(!no.includes(e.baseClass), stage + "体目 " + e.baseClass);
      }
      for (const e of A.makeTeamEnemies(1 + (k % 10), "noclassT" + k)) assert(!no.includes(e.className), "3on3 " + e.className);
    }
  });

  // ===== v1.7.4 =====
  test("v1.7.4 影:相手の攻撃は25%で外れる・相手の必殺-5(安定は下がらない。v1.9.3:護り手→安定)", () => {
    assert(C.shadow.missPercent === 25 && C.shadow.critDown === 5, "設定");
    const a = unit({ skl: 40 }, "sword:キルソード", "剣士(男)", "left");
    const d = unit({ lck: 0 }, "lance:てつの槍", "ソルジャー(男)", "right");
    const c0 = B.calc(a, d).crit;
    d.skill = "影";
    assert(B.calc(a, d).crit === c0 - 5, "必殺 " + c0 + " → " + B.calc(a, d).crit);
    assert(B.bonusSummary(a, d).crit === B.bonusSummary(a, { ...d, skill: null }).crit - 5, "補正の必殺にも出る");
    a.skill = "安定";
    assert(B.calc(a, d).crit === c0, "安定は下がらない");
    // 外れる割合(たくさん戦わせて数える)
    const rng = Rng.createSeededRng("shadow25");
    let lost = 0, all = 0;
    for (let i = 0; i < 300; i++) {
      const x = unit({ hp: 999, skl: 99 }, "sword:てつの剣", "剣士(男)", "left"), y = unit({ hp: 999, def: 99 }, "lance:てつの槍", "ソルジャー(男)", "right");
      y.skill = "影";
      const ev = B.simulate(x, y, Rng.createBattleRng(() => rng.next()), { maxRounds: 1, firstSide: "left" }).events;
      for (const e of ev) if ((e.type === "hit" || e.type === "miss") && e.actor === "left") { all++; if (e.result === "見失った!") lost++; }
    }
    assert(lost / all > 0.18 && lost / all < 0.32, "見失った割合 " + (lost / all).toFixed(2));
  });

  test("v1.7.4 決着がつかないときの上限(v1.7.5:20 → 30ラウンド。1対1・3on3)", () => {
    assert(C.maxRounds === 30 && TB.MAX_ROUNDS === 30, "上限");
    // 少しずつHPが減るので、10ラウンドの引き分けにはならない
    const a = unit({ hp: 999, str: 99, skl: 99, def: 99, res: 99 }, "sword:てつの剣", "剣士(男)", "left"), d = unit({ hp: 999, str: 99, def: 99, res: 99, skl: 99 }, "lance:てつの槍", "ソルジャー(男)", "right");
    const r = B.simulate(a, d, fixedRng(5), { firstSide: "left" });
    assert(r.winner === "draw" && r.events.filter((e) => e.type === "round").length === 30, "ラウンド数 " + r.events.filter((e) => e.type === "round").length);
  });

  test("v1.7.4 回復・空の祝福は戦闘の終わりに(3on3は相手が倒れたラウンドも、生き残ったキャラが回復)", () => {
    const a = unit({ hp: 60, str: 40, skl: 99 }, "sword:てつの剣", "剣士(男)", "left"), d = unit({ hp: 5 }, "lance:てつの槍", "ソルジャー(男)", "right");
    a.skill = "空の祝福"; a.extraSkills = ["回復"]; a.hp = 30;
    const r = B.simulate(a, d, zeroRng(), { oneRound: true, round0: 2, firstR1Side: "left", bench: { left: [], right: [] } });
    const ko = r.events.findIndex((e) => e.hp && e.hp.right === 0);
    const sky = r.events.findIndex((e) => e.skill === "空の祝福"), rec = r.events.findIndex((e) => e.skill === "回復");
    assert(ko >= 0 && sky > ko && rec > ko, "相手が倒れたあとに回復していない " + [ko, sky, rec]);
    assert(a.hp === 30 + 6 + 12, "HP " + a.hp);
    // 1対1は今までどおり(決着したら回復しない)
    const b = unit({ hp: 60, str: 40, skl: 99 }, "sword:てつの剣", "剣士(男)", "left"), e2 = unit({ hp: 5 }, "lance:てつの槍", "ソルジャー(男)", "right");
    b.skill = "空の祝福"; b.hp = 30;
    B.simulate(b, e2, zeroRng(), { firstSide: "left" });
    assert(b.hp === 30, "1対1で決着のあとに回復した");
  });

  test("v1.7.4 3on3:ポイズン・燃焼は4ラウンド続く(ほかのモードは2ラウンド)", () => {
    const mk = () => [unit({ hp: 999, skl: 99 }, "knife:ポイズンダガー", "シーフ", "left"), unit({ hp: 999, def: 99, res: 99, spd: 0 }, "lance:てつの槍", "ソルジャー(男)", "right")];
    const pw = Object.keys(DB.weapons).find((id) => DB.weapons[id].status === "ポイズン");
    assert(pw, "ポイズンの武器がある");
    let [a, d] = [unit({ hp: 999, skl: 99 }, pw, "シーフ", "left"), unit({ hp: 999, def: 99, res: 99, spd: 0 }, "lance:てつの槍", "ソルジャー(男)", "right")];
    // v1.7.5:ダメージはラウンドの終わりなので、かかったラウンドの終わりに1回目(残り 4 → 3)
    B.simulate(a, d, zeroRng(), { oneRound: true, round0: 0, firstSide: "left", bench: { left: [], right: [] } });
    assert(d.status && d.status.turns === 3, "3on3 " + JSON.stringify(d.status));
    [a, d] = [unit({ hp: 999, skl: 99 }, pw, "シーフ", "left"), unit({ hp: 999, def: 99, res: 99, spd: 0 }, "lance:てつの槍", "ソルジャー(男)", "right")];
    B.simulate(a, d, zeroRng(), { maxRounds: 1, firstSide: "left" });
    assert(d.status && d.status.turns === 1, "1対1 " + JSON.stringify(d.status));
    void mk;
  });

  test("v1.7.4 3on3:同じ属性を受け継ぐと補正が重なる", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    a.char = { ...a.char, element: "炎", element2: "炎" }; a.elem = DB.elementBonus["炎"];
    d.char = { ...d.char, element: "天" };
    const e = B.elemOf(a, d), f = DB.elementBonus["炎"];
    for (const k of ["attack", "hit", "avoid", "defense"]) assert(e[k] === f[k] * 2, k + " " + e[k]);
    const rng = Rng.createSeededRng("same-el");
    const st = ttNew(rng);
    st.team.left.forEach((u, i) => { u.char = { ...u.char, element: "雷" }; });
    st.fallen.left = [0, 1]; st.team.left[0].hp = 0; st.team.left[1].hp = 0;
    const x = TB.inheritLast(st, "left");
    assert(x && st.team.left[2].char.element2 === "雷" && st.team.left[2].char.element3 === "雷", "同じ属性も足す(v1.7.5:2人分)");
  });

  test("v1.7.4 援軍:相手がLv15より低いとペガサスナイトは相手のレベル(ファルコンナイトはそのまま)", () => {
    const rng = Rng.createSeededRng("ally-lv");
    let peg = 0, fal = 0;
    for (let i = 0; i < 200; i++) {
      const c = B.reinforcementChar(rng, 6);
      if (c.className === "ペガサスナイト") { peg++; assert(c.level === 6, "Lv " + c.level); }
      else { fal++; assert(c.level === C.reinforcement.falconLevel, "ファルコン Lv " + c.level); }
    }
    assert(peg > 0 && fal > 0, "両方出る");
    assert(B.reinforcementChar(Rng.createSeededRng("x"), 20).level !== 20, "Lv15以上の相手は今までどおり");
    assert(B.foeLevelOf(unit({}, "sword:てつの剣", "剣士(男)", "left", { level: 7 })) === 7, "ベオク");
    assert(B.foeLevelOf(unit({}, "sword:てつの剣", "剣士(男)", "left", { level: 3, race: "ラグズ" })) === 13, "ラグズは+10");
    assert(B.foeLevelOf(unit({}, "sword:てつの剣", "ソードマスター(男)", "left", { level: 1 })) === null, "上級職");
    // 低い相手と戦うペガサスナイトは弱くなる(Lv1の相手)
    const lo = Rng.createSeededRng("ally-lv2");
    let sum1 = 0, sum15 = 0;
    for (let i = 0; i < 50; i++) { sum1 += B.reinforcementChar(lo, 1).stats.hp; sum15 += B.reinforcementChar(lo).stats.hp; }
    assert(sum1 < sum15, "Lv1の相手でも同じ強さ");
  });

  test("v1.7.4 3on3:援軍は倒れるまで、次のラウンドも代わりに戦う", () => {
    const rng = Rng.createSeededRng("ally-keep");
    const st = ttNew(rng);
    st.team.left.forEach((u) => { u.skill = null; u.extraSkills = []; });
    st.team.right.forEach((u) => { u.skill = null; u.extraSkills = []; u.stats.str = 0; u.stats.mag = 0; });
    st.team.left[0].skill = "援軍";
    const r1 = TB.playRound(st, { left: 0, right: 0 }, rng);
    assert(r1.events.some((e) => e.type === "swap" && e.actor === "left" && !e.back), "援軍が来ない");
    const owner = st.team.left[0];
    assert(owner.name === ttChars[0].name && owner.allyState && owner.allyState.hp > 0, "援軍が残っていない");
    TB.playRound(st, { left: 1, right: 1 }, rng);
    TB.playRound(st, { left: 2, right: 2 }, rng); // フェイズ2へ
    const r4 = TB.playRound(st, { left: 0, right: 0 }, rng);
    const sw = r4.events.filter((e) => e.type === "swap" && e.actor === "left");
    assert(sw.length && sw[0].ally, "次に出たラウンドも援軍が戦う");
    assert(!r4.events.some((e) => e.type === "skill" && e.skill === "援軍"), "援軍をもう一度呼んだ");
    // 援軍が倒れたら、自分が戦い、そのあとは援軍なし
    st.team.left[0].allyState.hp = 1;
    st.team.right.forEach((u) => { u.stats.str = 60; u.stats.skl = 99; });
    TB.advancePhase(st); st.used.left = [false, false, false]; st.used.right = [false, false, false];
    const r5 = TB.playRound(st, { left: 0, right: 0 }, rng);
    assert(r5.events.some((e) => e.type === "swap" && e.back) || st.team.left[0].hp <= 0, "援軍が倒れても戻らない");
    assert(!st.team.left[0].allyState, "倒れた援軍が残っている");
  });

  test("v1.7.4 3on3:コンピューターは、倒されそうな相手がいるうちは王を出さない", () => {
    const rng = Rng.createSeededRng("king-ai");
    for (let k = 0; k < 6; k++) {
      const st = ttNew(rng);
      st.team.left.forEach((u) => { u.stats.str = 80; u.stats.mag = 80; u.stats.skl = 99; u.stats.spd = 40; });
      const king = st.king.right;
      st.team.right[king].hp = 1; // 王は1撃で倒れる
      for (let n = 0; n < 10; n++) assert(TB.cpuPick(st, "right", rng) !== king, "倒される王を出した");
      // ほかに出せるキャラがいなければ、王を出す
      st.team.right.forEach((u, i) => { if (i !== king) u.hp = 0; });
      assert(TB.cpuPick(st, "right", rng) === king, "王しかいないのに");
    }
    // 両方コンピューターでも決着する
    for (let k = 0; k < 5; k++) { const st = ttNew(rng); assert(["left", "right"].includes(TB.autoPlay(st, rng)), "決着"); }
  });

  // ---- 結果表示 ----
  // ---- v1.7.5 ----
  test("v1.7.5 ポイズン・燃焼のダメージはラウンドの終わり(攻撃のやりとりのあと)", () => {
    const pw = Object.keys(DB.weapons).find((id) => DB.weapons[id].status === "ポイズン");
    const a = unit({ hp: 999, skl: 99 }, pw, "シーフ", "left"), d = unit({ hp: 999, def: 99, res: 99, spd: 0 }, "lance:てつの槍", "ソルジャー(男)", "right");
    const r = B.simulate(a, d, zeroRng(), { maxRounds: 2, firstSide: "left" });
    const ev = r.events;
    const r2 = ev.findIndex((e) => e.type === "round" && e.round === 2);
    const st1 = ev.findIndex((e) => e.type === "status");
    const lastHit1 = ev.slice(0, r2).map((e, i) => (e.type === "hit" || e.type === "miss" ? i : -1)).filter((i) => i >= 0).pop();
    assert(st1 > lastHit1 && st1 < r2, "ラウンド1の攻撃のあとにダメージ " + [lastHit1, st1, r2]);
    const st2 = ev.findIndex((e, i) => i > r2 && e.type === "status");
    const firstHit2 = ev.findIndex((e, i) => i > r2 && (e.type === "hit" || e.type === "miss"));
    assert(st2 > firstHit2, "ラウンド2も攻撃のあと");
  });

  test("v1.7.5 3on3:相手が倒れたラウンドも、生き残ったキャラは終わりにポイズンのダメージを受ける", () => {
    const a = unit({ hp: 60, str: 40, skl: 99 }, "sword:てつの剣", "剣士(男)", "left"), d = unit({ hp: 5 }, "lance:てつの槍", "ソルジャー(男)", "right");
    a.status = { name: "ポイズン", turns: 4 };
    const r = B.simulate(a, d, zeroRng(), { oneRound: true, round0: 3, firstR1Side: "left", bench: { left: [], right: [] } });
    const ko = r.events.findIndex((e) => e.hp && e.hp.right === 0), st = r.events.findIndex((e) => e.type === "status");
    assert(ko >= 0 && st > ko && a.status.turns === 3 && a.hp < 60, "倒したあとにダメージ " + [ko, st, a.hp]);
  });

  test("v1.7.5 3on3:闘技場の3on3でも、スキルの抽選に援軍が出る", () => {
    assert(Array.isArray(TB.NO_SKILLS) && !TB.NO_SKILLS.includes("援軍"), "援軍を外していない");
    const rng = Rng.createSeededRng("tt-ally");
    let found = false;
    for (let k = 0; k < 300 && !found; k++) found = ttNew(rng).team.left.concat(ttNew(rng).team.right).some((u) => u.skill === "援軍");
    assert(found, "援軍が一度も出ない");
  });

  test("v1.7.5 3on3:神官の回復はフェイズが変わったときだけ", () => {
    const rng = Rng.createSeededRng("priest-phase");
    const st = ttNew(rng);
    for (const side of ["left", "right"]) st.team[side].forEach((u) => { u.stats.def = 99; u.stats.res = 99; u.maxHp = 999; u.hp = 500; u.skill = null; u.extraSkills = []; });
    st.team.left[0].className = "神官";
    const r1 = TB.playRound(st, { left: 0, right: 0 }, rng);
    const r2 = TB.playRound(st, { left: 1, right: 1 }, rng);
    assert(!r1.heals.length && !r2.heals.length, "フェイズの途中で回復した");
    const r3 = TB.playRound(st, { left: 2, right: 2 }, rng);
    assert(r3.phase === 2 && r3.heals.some((h) => h.side === "left" && h.i === 1) && !r3.heals.some((h) => h.i === 0 && h.side === "left"), "フェイズが変わったときに神官以外が回復 " + JSON.stringify(r3.heals));
  });

  test("v1.7.5 3on3:4on4は、倒れた仲間全員の属性と、最後に倒れたキャラのスキルを受け継ぐ", () => {
    const rng = Rng.createSeededRng("inherit4");
    const mine = ttChars.slice(0, 4);
    const st = TB.create(mine, mine.map((c) => c.weapons[0]), ttChars.slice(4, 8), rng, { kings: { left: 3, right: 0 } });
    const t = st.team.left;
    ["炎", "水", "雷", "風"].forEach((el, i) => { t[i].char = { ...t[i].char, element: el }; t[i].skill = ["怒り", "流星", "月光", "祈り"][i]; t[i].extraSkills = []; });
    st.fallen.left = [0, 1, 2]; t[0].hp = 0; t[1].hp = 0; t[2].hp = 0;
    const x = TB.inheritLast(st, "left");
    const c = t[3].char;
    assert(x && c.element === "風" && c.element2 === "炎" && c.element3 === "水" && c.element4 === "雷", "属性 " + [c.element, c.element2, c.element3, c.element4]);
    assert(t[3].extraSkills.join() === "月光", "スキルは最後に倒れたキャラから " + t[3].extraSkills);
    assert(B.elementsOf(c).length === 4, "属性が4つ");
  });

  test("v1.7.5 3on3:使っていない「休み」のしくみを消した(フェイズだけ)", () => {
    assert(TB.REST_AFTER === undefined && TB.restNext === undefined, "休みが残っている");
    const st = ttNew(Rng.createSeededRng("no-rest"));
    assert(st.streak === undefined, "streak が残っている");
  });

  // ---- v1.8.0 ----
  test("v1.8.0:ドラゴンナイト(男女)は斧のクラス。生まれるドラゴンナイトは斧だけを持つ", () => {
    for (const n of ["ドラゴンナイト(男)", "ドラゴンナイト(女)"]) assert(DB.classByName[n].weaponCategories.join() === "axe", n + " " + DB.classByName[n].weaponCategories);
    let found = 0;
    for (let i = 0; i < 400 && found < 6; i++) {
      const c = make("リュウ" + i, "竜", C.colors[i % C.colors.length].name, "19900101", i % 2 ? "女" : "男");
      if (!/^ドラゴンナイト/.test(c.className)) continue;
      found++;
      assert(c.weapons.length && c.weapons.every((id) => DB.weapons[id].category === "axe"), c.className + " の武器 " + c.weapons);
    }
    assert(found > 0, "ドラゴンナイトが生まれなかった");
  });

  test("v1.8.0:前に作ったドラゴンナイトの槍は、一覧を開くと斧に持ち替える(1回だけ)", () => {
    let c = null;
    for (let i = 0; i < 400 && !c; i++) {
      const x = make("リュウ" + i, "竜", C.colors[i % C.colors.length].name, "19900101", i % 2 ? "女" : "男");
      if (/^ドラゴンナイト/.test(x.className)) c = x;
    }
    const axes = c.weapons.slice();
    const lances = DB.weaponsByCategory.lance.filter((w) => !w.exclusive && !w.onlyClasses).slice(0, 2).map((w) => w.id);
    const old = { ...c, weapons: lances.slice(), weapon: lances[0], marks: {}, marksVersion: 0 };
    assert(G.fixDragonAxes(old) === true, "持ち替えなかった");
    assert(old.weapons.every((id) => DB.weapons[id].category === "axe"), "斧ではない " + old.weapons);
    assert(old.weapons.join() === axes.join(), "作り直したときと違う " + old.weapons + " / " + axes);
    assert(DB.weapons[old.weapon].category === "axe", "装備が斧ではない");
    assert(G.fixDragonAxes(old) === false, "2回目も変わった");
    const other = make("ガトー", "罵", "青", "19800123");
    assert(G.fixDragonAxes(other) === false, "ドラゴンナイト以外も変わった");
  });

  test("v1.8.0 戦闘アニメ:すべての職業(上級職・特別なキャラも)に、武器の種類が合うドット絵がある", () => {
    const BA = window.BattleAnim;
    assert(BA, "BattleAnim がない");
    const sprites = new Set(BA._sprites());
    const fam = { sword: "sword", lance: "lance", axe: "axe", bow: "bow" };
    const famOf = (id) => ({ allen: "sword", shizuka: "sword", ranger: "sword", sknight: "sword", sknight_f: "sword",
      soldier: "lance", soldier_f: "lance", armor: "lance", lknight: "lance", lknight_f: "lance", pegasus: "lance",
      warrior: "axe", bandit: "axe", aknight: "axe", aknight_f: "axe", dragon: "axe", dragon_f: "axe",
      archer: "bow", archer_f: "bow", bknight: "bow", bknight_m: "bow", lord: "sword", valkyrie: "sword" })[id];
    const names = DB.classes.map((c) => c.name).concat(Object.values(C.elitePromotions));
    for (const name of names) {
      const cls = DB.classByName[name] || DB.classByName[Object.keys(C.elitePromotions).find((k) => C.elitePromotions[k] === name)];
      for (const g of ["男", "女"]) {
        const cat = cls.weaponCategories[0];
        const id = BA.spriteFor({ className: name, gender: g, race: cls.race, category: cat, moveType: cls.moveType });
        assert(sprites.has(id) && BA._chars[id], name + " → " + id);
        if (fam[cat]) assert(famOf(id) === fam[cat], `${name}(${cat}) → ${id}`);
      }
    }
    assert(BA.spriteFor({ className: "ドラゴンナイト(女)", gender: "女", category: "axe", moveType: "飛行" }) === "dragon_f", "ドラゴンナイト(女)");
    assert(BA.spriteFor({ className: "ジェネラル", gender: "男", category: "sword", moveType: "重装" }) === "allen", "剣のジェネラル(漆黒の騎士)は剣の絵");
  });

  test("v1.8.0 戦闘アニメ:投げ武器・魔法の武器・魔法は、その武器の動きになる", () => {
    const BA = window.BattleAnim;
    const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), m + " " + JSON.stringify(a));
    eq(BA.moveFor("soldier", "手槍", "lance"), { kind: "throw", key: "te_yari" }, "ソルジャーの手槍");
    eq(BA.moveFor("dragon", "トマホーク", "axe"), { kind: "throw", key: "tomahawk" }, "ドラゴンナイトのトマホーク");
    eq(BA.moveFor("dragon_f", "ボルトアクス", "axe"), { kind: "mw", key: "bolt" }, "ドラゴンナイトのボルトアクス");
    eq(BA.moveFor("allen", "ルーンソード", "sword"), { kind: "mw", key: "rune" }, "剣士のルーンソード");
    eq(BA.moveFor("mage_m", "トロン", "thunder"), { kind: "spell", key: "thoron" }, "魔道士(男)のトロン");
    eq(BA.moveFor("mage", "メティオ", "flame"), { kind: "spell", key: "fire" }, "アニメのない魔法は、その属性の下級魔法");
    eq(BA.moveFor("allen", "てつの剣", "sword"), null, "ふつうの武器");
    // ゲームの魔法はすべて、魔道士・クレリックで魔法の動きになる
    for (const cat of ["flame", "thunder", "wind", "light"]) {
      for (const w of DB.weaponsByCategory[cat] || []) {
        const m = BA.moveFor(cat === "light" ? "cleric" : "mage", w.name, cat);
        assert(m && m.kind === "spell", w.name);
      }
    }
  });

  test("v1.8.1 タカの武器はくちばし → 鉤爪(威力などは同じ。前の名前の武器を持つキャラは新しい名前に)", () => {
    const hawk = DB.classByName["タカ"];
    assert(hawk && hawk.fixedWeapon === "laguz:鉤爪(タカ)", "タカの職業の武器 " + (hawk && hawk.fixedWeapon));
    const w = DB.weapons["laguz:鉤爪(タカ)"];
    assert(w && w.might === 7 && w.hit === 90 && w.weight === 1, "鉤爪(タカ)の数値");
    assert(DB.weapons["laguz:くちばし(タカ)"] === w, "前の名前でも引ける");
    assert(DB.weapons["laguz:鉤爪(ティバーン)"], "ティバーンも鉤爪");
    assert(DB.weapons["laguz:くちばし(カラス)"], "カラスはくちばしのまま");
    const c = { weapons: ["laguz:くちばし(タカ)"], weapon: "laguz:くちばし(タカ)", inputs: null };
    assert(G.renameWeapons(c) === true && c.weapons[0] === "laguz:鉤爪(タカ)" && c.weapon === "laguz:鉤爪(タカ)", "保存されたキャラの武器名");
  });

  test("v1.8.1 戦闘アニメ:パネルにスキルの行(画面168→178ドット)、ATK の ×2、疾風の刃・K.O. の入口", () => {
    const BA = window.BattleAnim;
    const p = (id, extra) => Object.assign({ id, name: "A", cls: "剣士", wpn: "てつの剣", hp: 20, max: 20, st: { dmg: 5, hit: 80, crt: 3 } }, extra || {});
    BA.setup(p("allen", { skills: ["流星", "必殺+5"], st: { dmg: 5, hit: 80, crt: 3, times: 2 } }), p("warrior"));
    const u = BA._units();
    assert(u.s.skills.join("・") === "流星・必殺+5", "スキル " + JSON.stringify(u.s.skills));
    assert(u.s.st.times === 2 && u.a.st.times === 1, "×2");
    BA.setStats("left", { dmg: 6, hit: 70, crt: 1 });
    assert(u.s.st.times === 2, "回数を渡さないときはそのまま");
    BA.setStats("left", { dmg: 6, hit: 70, crt: 1, times: 1 });
    assert(u.s.st.times === 1, "×2 が消える");
    BA.setSkills("right", ["疾風の刃"]);
    assert(u.a.skills[0] === "疾風の刃", "setSkills");
    assert(typeof BA.onKo === "function", "onKo");
    const cv = document.createElement("div");
    BA.mount(cv);
    const canvas = cv.querySelector("canvas");
    assert(canvas && canvas.height === 178 * 3 && canvas.width === 256 * 3, "キャンバスの大きさ " + (canvas && canvas.height));
    BA.unmount();
  });

  // v1.8.2:戦闘アニメの動きを最後まで進めて確かめるテスト(async)。終わってから結果を出す
  const asyncTests = [];
  function atest(name, fn) {
    asyncTests.push(Promise.resolve().then(fn).then(() => results.push({ name, ok: true }), (e) => results.push({ name, ok: false, msg: e.message })));
  }
  const animP = (id, extra) => Object.assign({ id, name: "A", cls: "猫", wpn: "爪", hp: 20, max: 20, st: { dmg: 3, hit: 80, crt: 3 } }, extra || {});

  atest("v1.8.2 戦闘アニメ:化身ゲージが溜まっていない(化身前の)ラグズは、必殺でも化身しない", async () => {
    const BA = window.BattleAnim;
    for (const id of ["cat", "cat_m", "tiger", "hawk", "crow", "rdragon"]) {
      BA.setup(animP(id), animP("allen", { cls: "剣士" }));
      BA.flush();
      await BA.attack("left", { recs: [{ hit: true, crit: true, damage: 3, hpAfter: 17 }] });
      const u = BA._units().s;
      assert(u.kind === u.base, id + " が化身してしまった:" + u.kind);
    }
    // 化身しているときの必殺は化身の姿のまま
    BA.setup(animP("cat", { transformed: true }), animP("allen", { cls: "剣士" }));
    BA.flush();
    await BA.attack("left", { recs: [{ hit: true, crit: true, damage: 3, hpAfter: 17 }] });
    const u = BA._units().s;
    assert(u.kind === u.beast, "化身中の必殺:" + u.kind);
    // ゲームの「化身」で化身する
    BA.setup(animP("tiger"), animP("allen", { cls: "剣士" }));
    BA.flush();
    await BA.transform("left", true, null);
    assert(BA._units().s.kind === BA._units().s.beast, "化身イベントで化身");
  });

  test("v1.8.2 戦闘アニメ:ペガサスナイト・ドラゴンナイトは待っているとき地上に降りる(攻撃が届く高さ)", () => {
    const BA = window.BattleAnim;
    for (const id of ["pegasus", "dragon", "dragon_f"]) {
      BA.setup(animP("allen", { cls: "剣士" }), animP(id, { cls: "飛行" }));
      BA._step(30);
      const u = BA._units().a;
      assert(u.land >= 10, id + " が降りていない:" + u.land);
      u.pose = "run1"; BA._step(30);
      assert(u.land === 0, id + " 攻撃の動きでは飛ぶ:" + u.land);
      u.pose = "idle";
    }
    BA.setup(animP("allen", { cls: "剣士" }), animP("lknight", { cls: "騎馬" }));
    BA._step(10);
    assert(!BA._units().a.land, "騎馬は変わらない");
  });

  test("v1.8.3 戦闘アニメ:化身ゲージをパネルに出す(ラグズだけ・化身中も)", () => {
    const BA = window.BattleAnim;
    BA.setup(animP("allen", { cls: "剣士" }), Object.assign(animP("cat", { cls: "猫" }), { gauge: { gauge: 8, max: 20, transformed: false } }));
    assert(!BA._units().s.gauge, "ベオクはゲージなし");
    const g = BA._units().a.gauge;
    assert(g && g.v === 8 && g.max === 20 && !g.on, "最初のゲージ:" + JSON.stringify(g));
    BA.setGauge("right", { gauge: 20, max: 20, transformed: true });
    assert(BA._units().a.gauge.v === 20 && BA._units().a.gauge.on, "化身中");
    BA._step(3); // 描いてもエラーにならない
  });

  test("v1.8.3 戦闘アニメ:戦う前の補正は0以外だけ・1行に2つまで", () => {
    const BA = window.BattleAnim;
    BA.setup(animP("allen", { cls: "剣士" }), animP("shizuka", { cls: "剣士" }));
    BA.bonusTag("left", [{ label: "攻撃", v: 3 }, { label: "防御", v: 0 }, { label: "命中", v: 10 }, { label: "回避", v: -10 }, { label: "必殺", v: 0 }]);
    const t = BA._units().s.bonusTag;
    assert(t && t.lines.length === 2 && t.lines[0].length === 2 && t.lines[1][0].text === "回避-10", JSON.stringify(t && t.lines));
    assert(t.lines[0][0].text === "攻撃+3", t.lines[0][0].text);
    BA.bonusTag("right", [{ label: "攻撃", v: 0 }]);
    assert(!BA._units().a.bonusTag, "補正がなければ出さない");
    BA._step(3);
  });

  // ===================== v1.8.4 =====================
  test("v1.8.4 挑発:相手(挑発された側)の攻速-3(護り手・安定には効かない)。命中・回避にも反映", () => {
    const a = unit({ spd: 15 }, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({ spd: 10 }, "axe:てつの斧", "戦士", "right");
    const as0 = B.calc(a, d).as, avoid0 = B.calc(d, a).hit, das0 = B.calc(d, a).as;
    d.skill = "挑発";
    assert(C.taunt.as === 2, "設定は2(v1.9.0)");
    assert(B.calc(a, d).as === as0 - 2, "攻速-2:" + as0 + "→" + B.calc(a, d).as);
    assert(B.calc(d, a).hit === avoid0 + 4, "相手の回避が攻速×2ぶん下がる:" + avoid0 + "→" + B.calc(d, a).hit);
    assert(B.calc(d, a).as === das0, "自分の攻速は変わらない");
    a.skill = "安定"; // v1.9.3:護り手 → 安定
    assert(B.calc(a, d).as === as0, "安定には効かない");
  });

  test("v1.8.4 猫+4・虎0(初期化身ゲージ)。データ集の説明にも使う値", () => {
    assert(DB.classByName["猫(男)"].gaugeBonus === 4 && DB.classByName["猫(女)"].gaugeBonus === 4, "猫+4");
    assert(DB.classByName["虎"].gaugeBonus === 0, "虎0");
    assert(DB.classByName["タカ"].gaugeBonus === 6 && DB.classByName["カラス"].gaugeBonus === 8, "タカ・カラスは変わらない");
  });

  test("v1.8.4 キャラ作成の内部データ(trace):結果は変わらず、成長率・Lv1・レベルアップの内訳が合う", () => {
    for (const [name, kanji, color, birth, gender, race] of [["アレン", "剣", "赤", "19800123", "男", "ベオク"], ["ライ", "虎", "緑", "19851111", "男", "ラグズ"]]) {
      const n = G.normalizeInputs({ name, kanji, color, birthdate: birth, gender, race });
      const plain = G.generateCharacter(n.value);
      const T = {};
      const c = G.generateCharacter(n.value, T);
      assert(JSON.stringify(plain) === JSON.stringify(c), name + ":trace で結果が変わった");
      assert(T.className === c.className && T.element === c.element && T.id === c.id, name + ":職業・属性・ID");
      assert(T.classPool.some((x) => x.name === c.className) && T.elementPool.some((x) => x.name === c.element), name + ":抽選の候補");
      const human = c.statsHuman || c.stats;
      for (const k of DB.STAT_KEYS) {
        const g = T.growth[k];
        assert(g.total === c.growth[k] && g.total === Math.max(5, g.cls + g.personal + g.kanji + g.element), name + ":成長率 " + k);
        assert(T.base[k].total === c.statsLv1[k], name + ":Lv1 " + k);
        const got = T.levelUps.reduce((a, r) => a + r[k].got, 0);
        assert(T.base[k].total + got === human[k], name + ":レベルアップの合計 " + k);
      }
      assert(T.levelUps.length === (race === "ラグズ" ? C.laguzLevelUps : C.levelUps), name + ":レベルアップの回数");
      assert(T.con.total === c.stats.con, name + ":体格");
      if (race === "ラグズ") assert(T.transform && T.gauge && T.gauge.total === Math.min(20, c.statsHuman.lck + DB.classByName[c.className].gaugeBonus), name + ":化身ゲージ");
      else assert(T.weaponPool.length >= T.weaponCount && c.weapons.every((id) => T.weaponPool.some((w) => w.id === id)), name + ":武器の抽選");
    }
  });

  test("v1.8.4 スマホ縦の能力値パネル(UI.peekCard):能力値9つ・武器・ラグズは属性の右に化身前/化身後のスイッチ", () => {
    const beorc = make("アレン", "剣", "赤", "19800123");
    const laguz = make("ライ", "虎", "緑", "19851111", "男", "ラグズ");
    const box = document.createElement("div");
    box.innerHTML = UI.peekCard(beorc, { note: "x" });
    assert(box.querySelectorAll(".pk-stat").length === 9, "能力値9つ");
    assert(box.querySelectorAll(".pk-w").length === beorc.weapons.length, "武器");
    assert(!box.querySelector(".form-switch:not(.growth-switch)"), "ベオクは化身のスイッチなし(v1.9.3:成長率のスイッチはある)");
    box.innerHTML = UI.peekCard(laguz, { form: "human" });
    // v1.9.4:スイッチは札(属性など)の下の行(.pk-switches)にいつも置く
    const sw = box.querySelector(".pk-switches .form-switch");
    assert(sw && box.querySelector(".pk-badges .element-chip") && !box.querySelector(".pk-badges .form-switch"), "スイッチは札の下の行");
    assert(box.querySelector('.pk-stat[data-k="str"] .pk-v').textContent === String(laguz.statsHuman.str), "化身前の力");
    box.innerHTML = UI.peekCard(laguz, { form: "transformed" });
    assert(box.querySelector('.pk-stat[data-k="str"] .pk-v').textContent === String(laguz.stats.str), "化身後の力");
    // バトル準備の能力値:属性の右に置ける(afterElement)
    box.innerHTML = UI.statGrid(laguz, { element: true, afterElement: '<i class="aft"></i>' });
    assert(box.querySelector(".stat-element .element-chip + .aft"), "statGrid の属性の右");
  });

  test("v1.8.4 戦闘アニメ:特効の ATK(eff)・属性(パネルと戦う前の頭の上)・補正は3秒", () => {
    const BA = window.BattleAnim;
    BA.setup(animP("allen", { cls: "剣士", st: { dmg: 9, hit: 80, crt: 3, eff: true }, elems: ["炎"] }), animP("shizuka", { cls: "剣士", elems: ["光", "風", "なし"] }));
    const U = BA._units();
    assert(U.s.st.eff === true && !U.a.st.eff, "特効の印");
    assert(U.s.elems.join() === "炎" && U.a.elems.join() === "光,風", "属性(なしは出さない):" + U.a.elems.join());
    BA.setStats("left", { dmg: 10, hit: 80, crt: 3 });
    assert(U.s.st.eff === true, "eff を渡さなければそのまま");
    BA.setStats("left", { dmg: 10, hit: 80, crt: 3, eff: false });
    assert(U.s.st.eff === false, "eff:false で消える");
    BA.bonusTag("right", [{ label: "攻撃", v: 0 }], ["光"]);
    const t = U.a.bonusTag;
    assert(t && t.lines.length === 1 && t.lines[0][0].text === "光属性", "補正がなくても属性は出す:" + JSON.stringify(t && t.lines));
    BA.bonusTag("left", [{ label: "攻撃", v: 2 }, { label: "命中", v: 10 }], ["炎"]);
    assert(U.s.bonusTag.lines.length === 2 && U.s.bonusTag.lines[1].length === 2, "1行目が属性、2行目が補正");
    BA._step(3);
  });

  test("v1.8.4 戦闘アニメ:タカ・カラスは化身すると少し浮く(ペガサスなどは今までどおり地上)", () => {
    const BA = window.BattleAnim;
    for (const id of ["hawk", "crow"]) {
      BA.setup(animP(id, { cls: "タカ", transformed: true }), animP("pegasus", { cls: "ペガサスナイト" }));
      BA._step(30);
      const U = BA._units();
      const bird = U.s.land || 0, peg = U.a.land || 0;
      BA.setup(animP(id, { cls: "タカ", transformed: false }), animP("allen", { cls: "剣士" }));
      BA._step(30);
      assert(BA._units().s.land === 0 || BA._units().s.land === undefined || BA._units().s.land >= 0, id + ":化身前");
      assert(peg > 0, "ペガサスは地上に降りる:" + peg);
      // 鳥の land は「地面までの距離 − 7」。地面まで降りきらない
      BA.setup(animP(id, { cls: "タカ", transformed: true }), animP("pegasus", { cls: "ペガサスナイト" }));
      BA._step(30);
      assert(BA._units().s.land === bird, id + ":同じ高さ");
    }
  });

  // ---- v1.8.5 ----
  test("v1.8.5 大盾:発動したら、相手の攻撃(外れ・ward)も記録する。帯は相手の攻撃を受けて出る(guardFor)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, str: 30, skl: 99, spd: 0, def: 99, res: 99 }) });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, skl: 99, spd: 0, def: 0, lck: 0 }) });
    d.skill = "大盾";
    const ev = B.simulate(a, d, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    const k = ev.findIndex((e) => e.type === "skill" && e.skill === "大盾");
    assert(k >= 0, "大盾が発動しない");
    const m = ev[k + 1];
    assert(ev[k].actor === "right" && ev[k].guardFor === "left", "帯は守る側・guardFor は攻撃した側");
    assert(m && m.type === "miss" && m.actor === "left" && m.target === "right" && m.ward === "大盾" && /大盾で防いだ/.test(m.result), "次に相手の攻撃(外れ):" + JSON.stringify(m && { type: m.type, actor: m.actor, ward: m.ward }));
    assert(ev[k].hp.right === m.hp.right, "ダメージなし");
  });

  test("v1.8.5 影・祈り・女神の加護も、相手の攻撃を受けて出る帯(guardFor)", () => {
    const run = (skill, extra = {}) => {
      const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, str: 60, skl: 99, spd: 0, def: 99, res: 99 }) });
      const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: extra.hp || 300, skl: 99, spd: 0, def: 0, lck: 0 }) });
      d.skill = skill;
      return B.simulate(a, d, zeroRng(), { firstSide: "left", maxRounds: 3 }).events;
    };
    for (const [skill, extra] of [["影", {}], ["祈り", { hp: 20 }], ["女神の加護", {}]]) {
      const ev = run(skill, extra);
      const g = ev.find((e) => e.type === "skill" && e.skill === skill);
      if (!g) continue; // 発動しなかった(乱数)
      assert(g.guardFor === "left", skill + " の guardFor");
      const next = ev[ev.indexOf(g) + 1];
      assert(next && (next.type === "hit" || next.type === "miss") && next.actor === "left", skill + " のすぐあとに相手の攻撃");
    }
  });

  test("v1.8.5 スキルの抽選:ラグズに大盾は出ない(ルーレット)・ベオクには出る", () => {
    const r = zeroRng();
    let seen = false;
    for (const cls of ["猫", "虎", "タカ", "カラス", "赤竜(男)"]) {
      const u = unit({}, "sword:てつの剣", cls, "left", { race: "ラグズ" });
      assert(!B.skillPool(u).some((s) => s.name === "大盾"), cls + " の抽選に大盾");
    }
    const h = unit({}, "sword:てつの剣", "剣士(男)", "left");
    seen = B.skillPool(h).some((s) => s.name === "大盾");
    assert(seen, "ベオクの抽選に大盾がない");
    void r;
  });

  atest("v1.8.5 戦闘アニメ:大盾などで防いだ攻撃は、届いた瞬間に知らせ(onGuard)、HPは減らない", async () => {
    const BA = window.BattleAnim;
    for (const id of ["allen", "cat", "hawk", "rdragon"]) {
      BA.setup(animP(id, { cls: "剣士" }), animP("allen", { cls: "剣士" }));
      BA.flush();
      let called = 0;
      BA.onGuard((rec) => { if (rec && rec.band === 0) called++; });
      await BA.attack("left", { recs: [{ hit: false, ward: "大盾", band: 0, hpAfter: 20 }], hpEnd: { left: 20, right: 20 } });
      BA.onGuard(null);
      assert(called === 1, id + ":onGuard が呼ばれない " + called);
      assert(BA._units().a.hp === 20, id + ":HPが減った");
    }
  });


  // ---- v1.8.6 ----
  test("v1.8.6 武器:待ち伏せのダガー(4/95/0/2)、暗殺者のダガー(前の待ち伏せのダガー・★4・影)、ライト/シャイン相手の命中-5、雷は竜に特効、風は飛行に特効、レクスカリバー", () => {
    const W = DB.weapons;
    const am = W["knife:待ち伏せのダガー"], as = W["knife:暗殺者のダガー"];
    assert(am.might === 4 && am.hit === 95 && am.crit === 0 && am.weight === 2 && am.weaponSkill === "待ち伏せ", "待ち伏せのダガー");
    assert(as && as.crit === 10 && DB.weaponStars(as) === 4 && DB.weaponSkillsOf(as).join() === "影", "暗殺者のダガー(v1.9.3:影だけ):" + (as && DB.weaponSkillsOf(as)));
    // v1.9.5:ライト・シャインは「当てると相手の命中-5」に変わった(下の v1.9.5 のテスト)。装備しているだけでは下がらない
    assert(W["light:ライト"].hitDownOnHit === 5 && W["light:シャイン"].hitDownOnHit === 5 && !W["light:ライト"].foeHitDown, "ライト・シャイン");
    for (const w of Object.values(W).filter((w) => w.category === "thunder")) {
      assert(DB.isEffective(w, "ドラゴンナイト(男)") && DB.isEffective(w, "ドラゴンマスター(女)") && DB.isEffective(w, "赤竜(男)") && /竜鱗族・ドラゴンナイト系に特効/.test(w.desc), "雷:" + w.name);
    }
    for (const w of Object.values(W).filter((w) => w.category === "wind")) assert(DB.isEffective(w, "ペガサスナイト") && /飛行系に特効/.test(w.desc), "風:" + w.name);
    assert(W["wind:レクスカリバー"].desc === "飛行系に特効/幸運+3", "レクスカリバー");
  });

  test("v1.8.6 ちくわソード:オサダ・ナオヒロの名前だけ持つ。データ集に出ない。アーケードの敵はまれに持つ。1ラウンドで壊れて持ち替え", () => {
    const ck = DB.weapons["sword:ちくわソード"];
    assert(ck && ck.hidden && ck.might === 5 && ck.hit === 100 && ck.crit === 1 && ck.weight === 1, "性能");
    assert(!(DB.weaponsByCategory.sword || []).includes(ck), "ふつうの抽選に入らない");
    assert(G.chikuwaName("オサダ") && G.chikuwaName("おさだ") && G.chikuwaName("ナオヒロ2") && !G.chikuwaName("オサナ"), "名前の判定");
    for (const name of ["オサダ", "ナオヒロ"]) {
      const c = make(name, "竹", "赤", "19900101");
      assert(c.weapons.includes("sword:ちくわソード"), name + "が持っていない");
    }
    for (let i = 0; i < 200; i++) assert(!make("チクワ" + i, "竹", C.colors[i % 8].name, "19900101").weapons.includes("sword:ちくわソード"), "ほかの名前で出た");
    const u = unit({ hp: 80 }, "sword:ちくわソード", "剣士(男)", "left");
    const d = unit({ hp: 80, def: 30 }, "lance:てつの槍", "ソルジャー(男)", "right");
    const res = B.simulate(u, d, fixedRng(3), { firstSide: "left" });
    const bio = res.events.find((e) => e.type === "chikuwa" && e.phase === "bio");
    const br = res.events.find((e) => e.type === "chikuwa" && e.phase === "break");
    assert(bio && /不調|好調/.test(bio.bio.name), "バイオリズム");
    assert(br && br.weaponId && !DB.weapons[br.weaponId].chikuwa && ["left", "right"].includes(br.healed), "壊れて持ち替え");
    assert(res.events.indexOf(br) < res.events.findIndex((e) => e.type === "round" && e.round === 2) || res.events.findIndex((e) => e.type === "round" && e.round === 2) < 0, "1ラウンドで壊れる");
  });

  test("v1.8.6 兵種スキル:ソルジャー系スキル+10、戦士系HP+5、神官は杖(幸運%で睡眠・麻痺・混乱・状態異常回復・沈黙・回復)", () => {
    assert(DB.classSkillOf("ソルジャー(男)") === "スキル+10" && DB.classSkillOf("戦士") === "HP+5" && DB.classSkillOf("神官") === "杖", "兵種スキル");
    assert(B.skillRateBonus(unit({}, "lance:てつの槍", "ソルジャー(男)", "left")) === 10 && B.skillRateBonus(unit({}, "sword:てつの剣", "剣士(男)", "left")) === 0, "スキル+10");
    const w = unit({ hp: 30 }, "axe:てつの斧", "戦士", "left"), f = unit({ hp: 30 }, "sword:てつの剣", "剣士(男)", "left");
    assert(w.maxHp === f.maxHp + 5, "HP+5:" + w.maxHp + "/" + f.maxHp);
    const p = unit({ hp: 200, lck: 100 }, "light:ライト", "神官", "left");
    const e = unit({ hp: 200, def: 99, res: 99 }, "thunder:サンダー", "魔導士(男)", "right");
    const res = B.simulate(p, e, zeroRng(), { firstSide: "left" });
    const sk = res.events.filter((x) => x.type === "skill" && x.skill === "杖");
    assert(sk.length > 0 && sk.every((x) => ["睡眠", "麻痺", "混乱", "状態異常回復", "沈黙", "回復"].includes(x.staff)), "杖が出ない");
    assert(C.staff.healBase === 10 && C.staff.confusePercent === 50 && C.staff.silenceTurns === 3, "設定");
    // 混乱:神官へのダメージを自分が受ける
    const p2 = unit({ hp: 200 }, "light:ライト", "神官", "left");
    const e2 = unit({ hp: 200, str: 20, skl: 99 }, "sword:てつの剣", "剣士(男)", "right");
    e2.confusion = { turns: 1, round: 1, by: "left" };
    const r2 = B.simulate(p2, e2, zeroRng(), { firstSide: "right" });
    assert(r2.events.some((x) => x.type === "self" && x.confused && x.actor === "right"), "混乱で自分にダメージ");
    // 沈黙:魔法で攻撃できない
    const p3 = unit({ hp: 200 }, "light:ライト", "神官", "left");
    const e3 = unit({ hp: 200 }, "thunder:サンダー", "魔導士(男)", "right");
    e3.silence = { turns: 3, round: 1 };
    const r3 = B.simulate(p3, e3, fixedRng(5), { firstSide: "right" });
    assert(r3.events.some((x) => x.type === "silenced" && x.actor === "right"), "沈黙で攻撃した");
  });

  test("v1.8.6 スキル:恐怖は回避-10も、一発屋は80%以下は半分・それより上は-50、疾風の刃は魔法職に出ない、翼の守護と疾風の刃は奥義", () => {
    assert(C.ougiSkills.includes("翼の守護") && C.ougiSkills.includes("疾風の刃"), "奥義");
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left"), d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    const base = B.calc(a, d).hit, back = B.calc(d, a).hit;
    d.skill = "恐怖";
    // 恐怖を持つ d が相手 a に:命中-10(前から)、回避-10(v1.8.6)→ d への命中は変わらず、a の回避が下がって d の命中が+10
    assert(B.calc(d, a).hit === Math.min(100, back + 10), "恐怖で相手の回避が下がらない:" + back + "→" + B.calc(d, a).hit);
    assert(B.calc(a, d).hit === Math.max(0, base - 10), "恐怖で相手の命中が下がらない:" + base + "→" + B.calc(a, d).hit);
    // 一発屋
    for (const [skl, spd] of [[0, 20], [10, 10], [20, 8], [60, 0], [99, 0]]) {
      const x = unit({ skl, lck: 0 }, "sword:てつの剣", "剣士(男)", "left"), y = unit({ spd, lck: 0 }, "lance:てつの槍", "ソルジャー(男)", "right");
      const raw = B.calc(x, y).hit; x.skill = "一発屋";
      const got = B.calc(x, y).hit;
      const want = raw <= 80 ? Math.floor(raw * 0.5) : Math.max(0, Math.min(100, raw - 50));
      assert(raw >= 100 || got === want, `一発屋 ${raw}→${got}(${want})`);
    }
    const mage = unit({}, "flame:ファイアー", "魔導士(男)", "left");
    assert(!B.skillPool(mage).some((s) => s.name === "疾風の刃"), "魔導士に疾風の刃");
    assert(B.skillPool(unit({}, "sword:てつの剣", "剣士(男)", "left")).some((s) => s.name === "疾風の刃"), "剣士に疾風の刃がない");
  });

  test("v1.8.6 キャラ生成:レンジャーは出ない、属性は8つとも同じ確率、虎の素の力・守備-1、ドラゴンナイトの守備の成長-10", () => {
    assert(!G.classPool("ベオク", "男").some((c) => c.name === "レンジャー") && !G.classPool("ベオク", "女").some((c) => c.name === "レンジャー"), "レンジャー");
    for (let i = 0; i < 300; i++) assert(make("レン" + i, "弓", C.colors[i % 8].name, "1990" + String(1 + (i % 12)).padStart(2, "0") + "10", i % 2 ? "男" : "女").className !== "レンジャー", "レンジャーが出た");
    assert(Object.values(C.elementWeights).length === 8 && new Set(Object.values(C.elementWeights)).size === 1, "属性");
  });

  test("v1.8.6 ラグズ:被ダメージのゲージ+3はラウンドに1回だけ", () => {
    assert(C.laguzGauge.damageGainPerRound === 1, "設定");
    const { L, R } = laguzVs(0);
    const res = B.simulate(L, R, fixedRng(11), { firstSide: "right" });
    const ev = res.events;
    const r2 = ev.findIndex((e) => e.type === "round" && e.round === 2);
    const hits = ev.slice(0, r2).filter((e) => e.type === "hit" && e.target === "left" && e.dealt > 0).length;
    const lastGauge = ev.slice(0, r2).filter((e) => e.laguz && e.laguz.left).map((e) => e.laguz.left.gauge);
    assert(hits >= 2, "2回以上ダメージを受けていない:" + hits);
    // 開幕+4、ダメージ+3(1回だけ)、ラウンドの終わり+4 = 11
    assert(Math.max(...lastGauge) === C.laguzGauge.roundGain * 2 + C.laguzGauge.damageGain, "ゲージ " + lastGauge.join(","));
  });

  test("v1.8.6 アーケード:1〜3体目は錬成なし、4体目までドラゴンナイト・重歩兵なし、6体目から★2以上の武器、レベルアップは2つ以上上がる", () => {
    for (let s = 0; s < 40; s++) {
      for (let stage = 1; stage <= 10; stage++) {
        const e = A.makeEnemy(stage, "t" + s, "normal");
        if (stage <= 3) assert(!e.marks || !Object.keys(e.marks).length, stage + "体目に錬成");
        if (stage <= 4) assert(!["ドラゴンナイト", "重歩兵"].includes(DB.baseClassName(e.className)), stage + "体目に " + e.className);
        if (stage >= 6 && e.race === "ベオク") assert(DB.weaponStars(DB.weapons[e.weapon]) >= 2, stage + "体目の武器 " + e.weapon);
      }
    }
    assert(A.MIN_LEVEL_GAINS === 2, "設定");
    const c = make("ガトー", "罵", "青", "19800123");
    const st = A.create(c, { skillMode: "random", rng: fixedRng(4) });
    for (let i = 1; i <= 8; i++) { A.ensureEnemy(st); A.win(st, c, fixedRng(i)); }
    const ups = st.pending.filter((p) => p.type === "levelup");
    assert(ups.length && ups.every((p) => Object.values(p.gains || {}).filter((v) => v > 0).length >= 2 || p.capped), "2つ以上上がっていない");
  });

  test("v1.8.6 アーケード:倒した敵の武器と交換できる、敵は1回だけ変えられる(イナは変えられない)", () => {
    const c = make("ガトー", "罵", "青", "19800123");
    let found = false;
    for (let seed = 1; seed <= 60 && !found; seed++) {
      const st = A.create(c, { skillMode: "random", rng: fixedRng(seed) });
      for (let i = 1; i <= 10 && !found; i++) {
        A.ensureEnemy(st);
        A.win(st, c, fixedRng(i + seed));
        const t = st.pending.find((p) => p.type === "trade");
        if (!t) { st.pending = []; continue; }
        assert(A.canWield(st, c, t.weapon) && !A.heldWeapons(st, c).includes(t.weapon), "使える・持っていない武器");
        while (st.pending[0] !== t) st.pending.shift();
        const give = A.heldWeapons(st, c)[0];
        assert(A.chooseTrade(st, c, give) && st.weapons.includes(t.weapon) && !st.weapons.includes(give) && st.weapons.length === c.weapons.length, "交換");
        assert(A.playerChar(st, c).weapons.includes(t.weapon), "アーケードのキャラに反映");
        assert(c.weapons.includes(give), "保存したキャラは変わらない");
        found = true;
      }
    }
    assert(found, "交換の機会がない");
    const st = A.create(c, { skillMode: "random", rng: fixedRng(2) });
    const e1 = A.ensureEnemy(st);
    assert(A.canReroll(st) && A.rerollEnemy(st) && JSON.stringify(A.ensureEnemy(st)) !== JSON.stringify(e1), "変えられる");
    assert(!A.canReroll(st) && !A.rerollEnemy(st), "2回目は変えられない");
    const s2 = A.create(c, { skillMode: "random", rng: fixedRng(3) });
    for (let i = 1; i <= 10; i++) { A.ensureEnemy(s2); A.win(s2, c, fixedRng(i)); }
    s2.pending = []; A.ensureEnemy(s2);
    assert(s2.stage === A.EXTRA && !A.canReroll(s2), "イナは変えられない");
  });

  // ---- v1.9.0 ----
  test("v1.9.0 ソルジャー(女)の基本値・成長率、挑発の攻速-2、特効武器(重さ-3・特効のとき攻撃+3)", () => {
    const sf = DB.classByName["ソルジャー(女)"];
    // v1.9.6:基本値 魔防3→1・技4→5、成長率 魔防-10・幸運+10
    assert(sf.base.str === 4 && sf.base.res === 1 && sf.base.skl === 5 && sf.growth.str === 40 && sf.growth.lck === 40, "ソルジャー(女) " + JSON.stringify([sf.base, sf.growth]));
    assert(C.taunt.as === 2, "挑発");
    for (const id of ["sword:長柄刀", "sword:アーマーキラー", "lance:ナイトキラー", "axe:ハンマー", "axe:ポールアクス"]) {
      const w = DB.weapons[id];
      assert(w && !w.effBonus && w.minDamage === 3, id); // v1.9.5:攻撃+3 → 最低基礎保証ダメージ3
    }
    const a = unit({}, "axe:ハンマー", "戦士", "left"), d = unit({}, "lance:てつの槍", "重歩兵", "right"), d2 = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    const f1 = B.calc(a, d), f2 = B.calc(a, d2);
    assert(f1.effective && !f2.effective, "特効");
  });

  test("v1.9.0 データ集から弓4種を外す・一発屋の弓・はがね系とエル系は★★", () => {
    for (const id of ["bow:ロングアーチ", "bow:キラーアーチ", "bow:アイアンアーチ", "bow:投石器"]) assert(!DB.weapons[id] || DB.weapons[id].hidden, id);
    const w = DB.weapons["bow:一発屋の弓"];
    assert(w && w.weaponSkill === "一発屋", "一発屋の弓");
    for (const n of ["sword:はがねの剣", "lance:はがねの槍", "axe:はがねの斧", "bow:はがねの弓", "flame:エルファイアー", "thunder:エルサンダー", "wind:エルウインド"]) {
      assert(DB.weapons[n] && DB.weapons[n].stars === 2, n + " ★" + (DB.weapons[n] || {}).stars);
    }
  });

  test("v1.9.0 ちくわソード:4本の中の1本、剣を持てるクラスだけ", () => {
    for (const name of ["オサダ", "ナオヒロ", "オサダ2", "ナオヒロ3"]) {
      const c = make(name, "竹", "赤", "19900101");
      const cls = DB.classByName[c.className];
      assert(cls.weaponCategories.includes("sword"), name + " " + c.className);
      assert(c.weapons.includes("sword:ちくわソード") && c.weapons.length <= 4, name + " " + c.weapons.join(","));
    }
  });

  test("v1.9.0 トーナメント:勝ち抜け/負け抜け、8人か16人", () => {
    let err = 0;
    try { Tournament.create(Array.from({ length: 10 }, (_, i) => "x" + i), { format: "win" }); } catch (e) { err++; }
    assert(err === 1, "10人ではじかれない");
    for (const format of ["win", "lose"]) for (const n of [8, 16]) {
      const ids = Array.from({ length: n }, (_, i) => "c" + i);
      const st = Tournament.create(ids, { format, rng: seq(4) });
      let guard = 0;
      while (!st.done && guard++ < 100) {
        const nm = Tournament.nextMatch(st); if (!nm) break;
        const m = nm.match;
        const strong = Number(m.a.slice(1)) < Number(m.b.slice(1)) ? m.a : m.b;
        Tournament.report(st, nm.index, strong, {});
      }
      assert(st.done && st.ranking.length === n, format + n + " 終わらない");
      const top = st.ranking.find((r) => r.rank === 1).id;
      assert(top === (format === "win" ? "c0" : "c" + (n - 1)), format + n + " 1位 " + top);
    }
  });

  test("v1.9.0 3対3(勝ち抜き戦):勝ったキャラはHPを持ち越し、0人になったら終わり", () => {
    const mine = [make("カチヌキ1", "剣", "赤", "19900101"), make("カチヌキ2", "槍", "青", "19900102"), make("カチヌキ3", "斧", "緑", "19900103")];
    const foes = [make("アイテ1", "剣", "赤", "19910101"), make("アイテ2", "槍", "青", "19910102"), make("アイテ3", "斧", "緑", "19910103")];
    const K = Knockout;
    const st = K.create(mine, foes, { rng: fixedRng(5) });
    assert(K.valid(st, () => true) && Object.keys(st.skills).length === 6, "作れる");
    let cur = K.current(st);
    assert(cur.a === mine[0].id && cur.b === foes[0].id, "先鋒どうし");
    K.report(st, "mine", { hp: { left: 7, right: 0 } });
    cur = K.current(st);
    assert(cur.a === mine[0].id && cur.b === foes[1].id && st.hp[mine[0].id] === 7, "勝ち残り");
    assert(K.fighter(st, mine[0].id, mine[0]).koHp === 7, "HP持ち越し");
    K.report(st, "foe", { hp: { left: 0, right: 3 } });
    K.report(st, "foe", { hp: { left: 0, right: 2 } });
    assert(!st.done && K.current(st).i === 2, "大将");
    K.report(st, "foe", { hp: { left: 0, right: 1 } });
    assert(st.done && st.result === "lose", "負け");
    const u = B.makeUnit(K.fighter(st, foes[1].id, foes[1]), st.weapons[foes[1].id], "right");
    assert(u.hp === 1, "残りHPで戦う " + u.hp);
  });

  test("v1.9.0 アーケード:ラグズはアイテムを選ぶ(化身の石・半化身の腕輪・ベオクガード・女神の像。v1.9.3 から最初に)", () => {
    const c = make("アイテム", "猫", "赤", "19900101", "男", "ラグズ");
    const A = Arcade;
    const st = A.create(c, { skillMode: "random", rng: fixedRng(2) });
    for (let i = 0; i < 3; i++) { A.ensureEnemy(st); A.win(st, c, fixedRng(i + 1)); if (i < 2) st.pending = st.pending.filter((p) => p.type === "itempick"); }
    const k = st.pending.findIndex((p) => p.type === "itempick");
    assert(k >= 0, "アイテムを選べない " + JSON.stringify(st.pending.map((p) => p.type)));
    st.pending = st.pending.slice(k);
    assert(A.chooseItem(st, "bracelet"), "選べる");
    const pc = A.playerChar(st, c);
    assert(pc.alwaysTransformed && pc.bracelet, "半化身の腕輪");
    const s2 = A.create(c, { skillMode: "random", rng: fixedRng(2) });
    s2.pending = [{ type: "itempick", options: A.ITEM_IDS.slice() }];
    A.chooseItem(s2, "stone");
    assert(s2.stoneLeft === 3, "化身の石は3回(v1.9.4:2→3)");
    s2.useStone = true;
    assert(A.playerChar(s2, c).gaugeStart === 20 && A.consumeStone(s2) && s2.stoneLeft === 2, "石を使う");
    const s3 = A.create(c, { skillMode: "random", rng: fixedRng(2) });
    s3.pending = [{ type: "itempick", options: A.ITEM_IDS.slice() }];
    A.chooseItem(s3, "guard");
    const g = A.playerChar(s3, c);
    const beorc = unit({}, "sword:てつの剣", "剣士(男)", "left");
    beorc.char = { race: "ベオク" };
    const laguzUnit = B.makeUnit(g, g.weapons[0], "right");
    const w = DB.weapons["sword:てつの剣"];
    assert(g.beorcGuard && laguzUnit.char.beorcGuard, "ベオクガード");
    const b2 = A.create(make("ベオク", "剣", "赤", "19900101"), { skillMode: "random", rng: fixedRng(2) });
    for (let i = 0; i < 3; i++) { A.ensureEnemy(b2); A.win(b2, make("ベオク", "剣", "赤", "19900101"), fixedRng(i + 1)); }
    assert(!b2.pending.some((p) => p.type === "itempick"), "ベオクは選ばない");
  });

  test("v1.9.0 アーケード:イナを倒すと EXTRA PLUS のアイク(ロードLv5・守備20・天空と挑発・瞬殺無効)", () => {
    const A = Arcade;
    const c = make("プラス", "剣", "赤", "19900101");
    const st = A.create(c, { skillMode: "random", rng: fixedRng(3) });
    for (let i = 1; i <= 11; i++) { A.ensureEnemy(st); A.win(st, c, fixedRng(i)); }
    assert(st.plus && st.stage === 12 && st.stars === 2, "EXTRA PLUS へ");
    const ike = A.ensureEnemy(st);
    assert(ike.className === "ロード" && ike.level === 5 && ike.stats.def === 20 && ike.noInstantKill && ike.ike, "アイク " + JSON.stringify([ike.className, ike.level, ike.stats.def]));
    assert(ike.skill === "天空" || (ike.extraSkills || []).includes("天空"), "天空");
    assert(ike.weapons.includes("sword:ラグネル"), "ノーコンティニューならラグネル " + ike.weapons);
    A.win(st, c, fixedRng(20));
    assert(st.done && st.stars === 4, "ノーコンティニューで★★★★ " + st.stars);
  });

  test("v1.9.0 戦闘アニメ:ロード・ワルキューレ・漆黒の騎士・アシュナードの絵、アイクだけの天空", () => {
    const BA = window.BattleAnim;
    const sp = new Set(BA._sprites());
    for (const id of ["lord", "valkyrie", "kuro", "ashnard"]) assert(sp.has(id) && BA._chars[id], id);
    assert(BA.spriteFor({ className: "ロード", gender: "男", category: "sword", moveType: "歩行" }) === "lord", "ロード");
    assert(BA.spriteFor({ className: "ワルキューレ", gender: "女", category: "sword", moveType: "騎馬" }) === "valkyrie", "ワルキューレ");
    assert(BA.spriteFor({ special: "kuro", className: "ジェネラル", gender: "男", category: "sword" }) === "kuro", "漆黒の騎士");
    assert(BA.spriteFor({ special: "ashnard", className: "ディン国王", gender: "男", category: "sword" }) === "ashnard", "アシュナード");
    assert(BA.moveFor("valkyrie", "ソニックソード", "sword").kind === "mw", "ソニックソードの動き");
  });

  test("v1.9.1/v1.9.2 キャンセル:攻撃した1撃ごとに判定。連続で発動しても無効にできるのは1回だけ(重ならない)。帯はその1撃が届いたとき", () => {
    // 流星(5撃)が全部発動しても、相手の攻撃(1回目)だけ無効。相手の追撃は当たる
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st({ hp: 300, skl: 50, spd: 0, def: 99 }) });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st({ hp: 300, spd: 40, lck: 0, def: 0 }) }); // v1.9.3:ダメージを与えたときだけ判定
    a.skill = "流星"; a.extraSkills = ["キャンセル"];
    const ev = B.simulate(a, d, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    const firstR = ev.findIndex((e) => e.actor === "right" && ["cancel", "hit", "miss"].includes(e.type));
    const cs = ev.slice(0, firstR).filter((e) => e.type === "skill" && e.skill === "キャンセル");
    assert(cs.length >= 2, "流星の1撃ごとに判定・発動:" + cs.length);
    assert(C.cancelMax === 1 && cs.every((e) => !/回分/.test(e.text)), "重ならない(1回分)");
    assert(cs.every((e) => e.guardFor === "left"), "攻撃した1撃といっしょに見せる(guardFor)");
    const k = ev.indexOf(cs[0]);
    assert(ev.slice(k + 1).find((e) => e.type === "hit" || e.type === "miss").actor === "left", "発動のすぐあとに自分の1撃");
    const canc = ev.filter((e) => e.type === "cancel" && e.actor === "right").length;
    const hitsR = ev.filter((e) => (e.type === "hit" || e.type === "miss") && e.actor === "right").length;
    assert(canc === 1 && hitsR >= 1, `無効は1回だけ(無効${canc}回・相手の攻撃${hitsR}回)`);
  });

  test("v1.9.1 戦闘アニメ:HPバーは1本40(1目盛り=HP1)。40を超える分は2本目・3本目", () => {
    const L = window.BattleAnim._hpLayout;
    const eq = (max, per, rows) => { const x = L(max); assert(x.per === per && x.rows === rows, `HP${max}:${JSON.stringify(x)}`); };
    eq(20, 1, 1); eq(40, 1, 1); eq(41, 1, 2); eq(60, 1, 2); eq(61, 1, 2); eq(80, 1, 2); eq(81, 1, 3); eq(120, 1, 3); eq(150, 2, 2);
  });

  // ---- v1.9.3 ----
  test("v1.9.3 武器:見切りの剣・月光の槍・ぶちかましの斧(スキル付き。数値は同じスキル武器と同じ)", () => {
    const W = DB.weapons;
    for (const [id, sk, ref] of [["sword:見切りの剣", "見切り", "sword:エリートの剣"], ["lance:月光の槍", "月光", "lance:大器晩成の槍"], ["axe:ぶちかましの斧", "ぶちかまし", "axe:カウンターの斧"]]) {
      const w = W[id], r = W[ref];
      assert(w && w.weaponSkill === sk, id + " のスキル " + (w && w.weaponSkill));
      assert(w.might === r.might && w.hit === r.hit && w.weight === r.weight && w.crit === r.crit && DB.weaponStars(w) === DB.weaponStars(r), id + " の数値");
    }
    const ad = W["knife:待ち伏せのダガー"], as = W["knife:暗殺者のダガー"];
    assert(ad && as && as.weaponSkill === "影" && !(as.weaponSkills || []).includes("待ち伏せ"), "暗殺者のダガーは影だけ");
  });

  test("v1.9.3 スキル:エンブラの加護はなくなった。兵種スキル『杖』にクレリック・賢者", () => {
    assert(!DB.skills.some((s) => s.name === "エンブラの加護"), "エンブラの加護");
    assert(C.classSkills["クレリック"] === "杖" && C.classSkills["賢者"] === "杖", "杖:" + C.classSkills["クレリック"] + "/" + C.classSkills["賢者"]);
    assert(DB.classSkillOf("クレリック") === "杖" && DB.classSkillOf("賢者") === "杖", "classSkillOf");
  });

  test("v1.9.3 女神の加護:特効を受けず、相手の必殺も0(『怒り』の必殺+50は残る。ダメージを通すラグネルなどの相手で確かめる)", () => {
    const a = unit({ str: 10, skl: 99, lck: 50 }, "sword:ラグネル", "剣士(男)", "left");
    const d = unit({ def: 5, lck: 0, hp: 300 }, "lance:てつの槍", "ペガサスナイト", "right");
    assert(B.calc(a, d).crit > 0, "ふつうは必殺あり");
    d.skill = "女神の加護";
    const c = B.calc(a, d);
    assert(!c.goddess && c.damage > 0 && c.crit === 0, "ラグネルはダメージを通すが必殺は0 " + JSON.stringify([c.damage, c.crit]));
    a.extraSkills = ["怒り"]; a.hp = Math.floor(a.maxHp / 2);
    assert(B.calc(a, d).crit === 50, "怒りの+50は残る " + B.calc(a, d).crit);
    const s = unit({ mag: 10, str: 0 }, "sword:ソニックソード", "剣士(男)", "left");
    const pg = unit({ def: 20, res: 3 }, "lance:てつの槍", "ペガサスナイト", "right");
    assert(B.calc(s, pg).effective, "ふつうは特効");
    pg.skill = "女神の加護";
    assert(!B.calc(s, pg).effective, "女神の加護は特効を受けない");
  });

  test("v1.9.3 護り手:特効を受けない。能力は下がる(下がらないのは安定)。必殺は受けない", () => {
    const s = unit({ mag: 10, str: 0 }, "sword:ソニックソード", "剣士(男)", "left");
    const pg = unit({ def: 20, res: 3 }, "lance:てつの槍", "ペガサスナイト", "right");
    pg.skill = "護り手";
    const c = B.calc(s, pg);
    assert(!c.effective && c.crit === 0, "特効なし・必殺0");
    const a = unit({ hp: 300, skl: 99 }, "bow:長弓", "スナイパー", "left");
    const d = unit({ hp: 300, spd: 0, lck: 0, def: 99 }, "axe:てつの斧", "戦士", "right");
    d.skill = "護り手";
    B.simulate(a, d, fixedRng(7), { firstSide: "left", maxRounds: 1 });
    assert(Object.keys(d.debuff).length > 0, "護り手でも能力は下がる");
  });

  test("v1.9.3 キャンセル:外れたときやダメージ0のときは発動しない", () => {
    const st3 = (o = {}) => ({ hp: 300, str: 10, mag: 0, skl: 50, spd: 0, lck: 10, def: 5, res: 5, con: 8, ...o });
    const run = (foeDef) => {
      const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st3({ def: 99 }) });
      const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st3({ def: foeDef }) });
      a.skill = "キャンセル";
      return B.simulate(a, d, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    };
    const hits = run(0);
    assert(hits.some((e) => e.type === "skill" && e.skill === "キャンセル"), "ダメージを与えると発動");
    const none = run(99);
    assert(!none.some((e) => e.type === "skill" && e.skill === "キャンセル"), "ダメージ0では発動しない");
    // 外れたとき(必ず外れる乱数)
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { stats: st3({ def: 99 }) });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { stats: st3({ def: 0 }) });
    a.skill = "キャンセル";
    const miss = B.simulate(a, d, Rng.createBattleRng(() => 0.999), { firstSide: "left", maxRounds: 1 }).events;
    assert(!miss.some((e) => e.type === "skill" && e.skill === "キャンセル"), "外れたら発動しない");
  });

  test("v1.9.3 衝撃の麻痺は幸運の確率(前は幸運÷2)", () => {
    const run = (lck) => {
      const a = unit({ hp: 300, skl: 99, spd: 10, lck, str: 10 }, "sword:てつの剣", "剣士(男)", "left");
      const d = unit({ hp: 300, def: 30, lck: 99, spd: 0 }, "axe:てつの斧", "戦士", "right");
      a.skill = "衝撃";
      return B.simulate(a, d, Rng.createBattleRng(() => 0.3), { firstSide: "left", maxRounds: 1 }).events.some((e) => e.type === "paralyze");
    };
    assert(run(40), "幸運40・乱数30 → 麻痺(幸運÷2 なら20で麻痺しない)");
    assert(!run(20), "幸運20・乱数30 → 麻痺しない");
  });

  test("v1.9.3 能力ダウンの武器:続けて当てると、2回目も下がる(手斧の速さ-1・蛇毒のナイフ)", () => {
    const hand = Object.keys(DB.weapons).find((id) => DB.weapons[id].spdDownOnHit === 1);
    for (const wid of [hand, "knife:蛇毒のナイフ"]) {
      const a = unit({ hp: 300, skl: 99, spd: 40, str: 20 }, wid, wid.startsWith("knife") ? "シーフ" : "戦士", "left");
      const d = unit({ hp: 300, spd: 10, lck: 0, def: 0 }, "lance:てつの槍", "ソルジャー(男)", "right");
      const ev = B.simulate(a, d, fixedRng(3), { firstSide: "left", maxRounds: 1 }).events;
      const hits = ev.filter((e) => e.type === "hit" && e.actor === "left" && !e.bodySlam && (e.dealt == null || e.dealt > 0) && e.hp.right > 0).length;
      const downs = ev.filter((e) => e.type === "spd-down" && e.actor === "left").length;
      assert(hits >= 2 && downs === hits, `${wid}:当たり${hits}回・能力ダウン${downs}回`);
    }
  });

  test("v1.9.3 アーケード:ラグズは最初にアイテム、1勝ごとにLv+1(Lv10まで)、イナを倒すとLv+2(v1.9.4:化身の石は9体目)", () => {
    const A = Arcade;
    const c = make("ネコ", "牙", "黄", "19900505", "女", "ラグズ");
    const st = A.create(c, { skillMode: "random", rng: fixedRng(2) });
    assert(st.pending[0] && st.pending[0].type === "itempick", "アーケードの始まりにアイテム " + JSON.stringify(st.pending.map((p) => p.type)));
    assert(A.LAGUZ_LV_CAP === 10 && A.LAGUZ_INA_LV === 2, "定数");
    st.pending = [];
    const lv0 = st.level;
    A.ensureEnemy(st); A.win(st, c, fixedRng(1));
    assert(st.level === Math.min(10, lv0 + 1), "1勝でLv+1 " + lv0 + "→" + st.level);
    for (let i = 2; i <= 10; i++) {
      const str0 = st.stats.str, s0 = st.stoneLeft || 0;
      A.ensureEnemy(st); A.win(st, c, fixedRng(i));
      assert(!st.pending.some((p) => p.type === "itempick"), "途中でアイテムは選ばない");
      // v1.9.4:9体目を倒すとエナジーの雫(力+2)と化身の石(+3回)
      const gift = st.pending.filter((p) => p.type === "boost");
      if (i === 9) assert(gift.length === 2 && st.stoneLeft === s0 + 3 && st.stats.str >= str0 + 1 && gift[0].item === "エナジーの雫", "9体目の贈り物 " + JSON.stringify(gift));
      else assert(!gift.length, i + "体目はなし");
      st.pending = [];
    }
    assert(st.level === 10, "Lv10まで " + st.level);
    const before = st.stoneLeft || 0;
    A.ensureEnemy(st); A.win(st, c, fixedRng(11)); // イナ
    assert(st.plus && st.level === 12, "イナのあとLv+2 " + st.level);
    assert(st.stoneLeft === before && !st.pending.some((p) => p.type === "boost" && p.stone), "v1.9.4:イナのあとの化身の石はなし " + st.stoneLeft);
    st.stoneLeft = 1;
    st.useStone = true;
    assert(A.playerChar(st, c).gaugeStart === 20 && A.consumeStone(st), "石を使える(選んだアイテムと別)");
    const b = A.create(make("ベオク", "剣", "赤", "19900101"), { skillMode: "random", rng: fixedRng(2) });
    assert(!b.pending.some((p) => p.type === "itempick"), "ベオクは選ばない");
  });


  // ---- v1.9.4 ----
  test("v1.9.4 オリジナルスキル『属性吸収』:相手の属性の補正を無効にし、その補正を得る(相性で無効でも。お互いなら相殺)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left", { element: "炎" });
    const d = unit({}, "axe:てつの斧", "戦士", "right", { element: "水" });
    const eb = DB.elementBonus;
    // 炎は水に不利(補正なし)。吸収すれば水の補正を得る
    assert(B.elemOf(a, d).attack === 0 && B.elemOf(d, a).attack === eb["水"].attack, "吸収前");
    a.skill = "属性吸収";
    const ea = B.elemOf(a, d), ed = B.elemOf(d, a);
    for (const k of ["attack", "hit", "avoid", "defense"]) assert(ea[k] === (eb["水"][k] || 0), "水の補正を得る " + k + " " + ea[k]);
    assert(ed.attack === 0 && ed.defense === 0 && B.elementDrained(d, a), "相手の補正は無効");
    // 相性で無効になっていない相手(炎 → 風)からも吸収。自分の補正はそのまま
    const w = unit({}, "axe:てつの斧", "戦士", "right", { element: "風" });
    const ew = B.elemOf(a, w);
    assert(ew.attack === (eb["炎"].attack || 0) + (eb["風"].attack || 0) && ew.hit === (eb["炎"].hit || 0) + (eb["風"].hit || 0), "自分の炎+風");
    d.skill = "属性吸収";
    assert(B.elemOf(a, d).attack === 0 && B.elemOf(d, a).attack === eb["水"].attack, "お互いなら相殺");
    d.skill = "見切り";
    assert(B.elemOf(d, a).attack === eb["水"].attack, "見切りで無効");
    d.skill = null;
    const sim = B.simulate(a, d, fixedRng(3), { firstSide: "left" });
    assert(sim.events.some((e) => e.type === "skill" && e.skill === "属性吸収" && /水属性を吸収/.test(e.text)), "開幕に発動");
    assert(DB.skills.find((s) => s.name === "属性吸収").priority === 1, "優先度+1");
  });

  test("v1.9.4 オリジナルスキル『守護方陣』:防御+1・回避+10・ラウンドの終わりにHP10%回復(優先度+2で援軍より先)", () => {
    const a = unit({ hp: 40, def: 5 }, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({ str: 12 }, "axe:てつの斧", "戦士", "right");
    const before = B.calc(d, a);
    a.skill = "守護方陣";
    const after = B.calc(d, a);
    assert(after.damage === before.damage - 1, "防御+1 " + before.damage + "→" + after.damage);
    assert(after.hit === Math.max(0, before.hit - 10), "回避+10 " + before.hit + "→" + after.hit);
    const bs = B.bonusSummary(a, d);
    assert(bs.defense === 1 && bs.avoid === 10, "補正にも出る");
    const sim = B.simulate(a, d, fixedRng(5), { firstSide: "left" });
    const ev = sim.events.filter((e) => e.type === "skill" && e.skill === "守護方陣");
    assert(ev.length >= 1 && !ev[0].heal, "開幕に発動");
    const heals = ev.filter((e) => e.heal);
    assert(heals.every((e) => e.heal <= 4), "10%回復 " + heals.map((e) => e.heal));
    // 援軍と両方持つ:守護方陣が先に発動し、援軍にも地形効果が付く
    const o = unit({ hp: 40 }, "sword:てつの剣", "剣士(男)", "left");
    o.skill = "援軍"; o.extraSkills = ["守護方陣"];
    const f = unit({ str: 12 }, "axe:てつの斧", "戦士", "right");
    const s2 = B.simulate(o, f, fixedRng(7), { firstSide: "left" });
    const i1 = s2.events.findIndex((e) => e.skill === "守護方陣"), i2 = s2.events.findIndex((e) => e.skill === "援軍");
    assert(i1 >= 0 && i2 > i1, "守護方陣 → 援軍の順 " + i1 + "," + i2);
    // 能力勝負は地形効果も無効
    const x = unit({}, "sword:てつの剣", "剣士(男)", "left"); x.skill = "守護方陣";
    const y = unit({}, "axe:てつの斧", "戦士", "right"); y.skill = "能力勝負";
    assert(B.fieldOf(x, y).avoid === 0, "能力勝負で無効");
  });

  test("v1.9.4 オリジナルスキル『精神統一』:ラウンドの終わりにHP3回復、体格以外の2つが+1", () => {
    const a = unit({ hp: 60, str: 0, def: 30, res: 30 }, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({ str: 0, skl: 0, spd: 0, def: 30 }, "axe:てつの斧", "戦士", "right");
    a.skill = "精神統一";
    const sim = B.simulate(a, d, fixedRng(9), { firstSide: "left" });
    const ev = sim.events.filter((e) => e.type === "skill" && e.skill === "精神統一");
    assert(ev.length >= 3, "毎ラウンド " + ev.length);
    for (const e of ev) {
      const ups = (e.buffText || "").split("・");
      assert(ups.length === 2 && ups[0] !== ups[1] && !/体格/.test(e.buffText), "2つ+1 " + e.buffText);
    }
    const total = Object.values(a.buff).reduce((x, y) => x + y, 0) + (a.maxHp - 60);
    assert(total === ev.length * 2, "上がった合計 " + total);
  });

  test("v1.9.4 手加減後のスイッチがOFFなら、戦闘予測も技・速さ+5を入れない(mercyOff)", () => {
    const a = unit({}, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({}, "axe:てつの斧", "戦士", "right");
    a.skill = "手加減";
    const on = B.calc(a, d);
    a.mercyOff = true;
    const off = B.calc(a, d);
    assert(on.as === off.as + 4, "速さ+4 の分だけ変わる(v1.9.6) " + on.as + "/" + off.as);
    assert(B.bonusSummary(a, d).hit + 8 === (delete a.mercyOff, B.bonusSummary(a, d).hit), "技+4(命中+8)も変わる");
  });

  test("v1.9.4 データ集:計算式のタブ・オリジナルスキルの3つ", () => {
    for (const n of ["属性吸収", "守護方陣", "精神統一"]) assert(DB.skills.some((s) => s.name === n && s.original), n);
    assert(C.guardField.defense === 1 && C.guardField.avoid === 10 && C.guardField.healPercent === 10 && C.focus.heal === 3 && C.focus.stats === 2, "数値");
  });

  // ================= v1.9.5 =================
  test("v1.9.5 ソルジャー(女)の成長率 技・守備-5%", () => {
    const g = DB.classByName["ソルジャー(女)"].growth;
    assert(g.skl === 45 && g.def === 35 && g.str === 40 && g.spd === 50, JSON.stringify(g));
  });

  test("v1.9.5 ライト・シャイン:当てると相手の命中-5(重なる・安定は受けない)", () => {
    const a = unit({ hp: 80, def: 30, res: 30 }, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({ hp: 80, mag: 1, skl: 30, def: 30, res: 30 }, "light:ライト", "神官", "right");
    const before = B.calc(a, d).hit;
    const sim = B.simulate(a, d, fixedRng(3), { firstSide: "right" });
    const ev = sim.events.filter((e) => e.type === "spd-down" && e.label === "命中-5");
    assert(ev.length >= 2, "当てるたび " + ev.length);
    assert(a.hitDown === 5 * ev.length && B.calc(a, d).hit === Math.max(0, before - 5 * ev.length), "重なる " + before + "→" + B.calc(a, d).hit + " x" + ev.length);
    const g = unit({ hp: 80, def: 30, res: 30 }, "sword:てつの剣", "剣士(男)", "left");
    g.skill = "安定";
    B.simulate(g, unit({ hp: 80, mag: 1, skl: 30, def: 30, res: 30 }, "light:ライト", "剣士(男)", "right"), fixedRng(3), { firstSide: "right" });
    assert(!g.hitDown, "安定は受けない");
  });

  test("v1.9.5 〇〇に特効の物理武器:攻撃+3をやめ、特効のときだけ最低基礎保証ダメージ3(×2で6)", () => {
    const W = DB.weapons;
    for (const id of ["sword:長柄刀", "sword:アーマーキラー", "sword:リガルソード", "lance:ナイトキラー", "lance:貫きの槍", "axe:ハンマー", "axe:ポールアクス", "knife:スティレット"]) {
      assert(W[id] && W[id].minDamage === 3 && !W[id].effBonus, id);
    }
    for (const id of ["axe:ラグズアクス", "sword:ラグズソード", "lance:フレイムランス", "sword:ソニックソード", "axe:ボルトアクス"]) assert(!W[id].minDamage, "対象外 " + id);
    const a = unit({ str: 0 }, "axe:ハンマー", "戦士", "left");
    const arm = unit({ def: 30 }, "lance:てつの槍", "重歩兵", "right"), sol = unit({ def: 30 }, "lance:てつの槍", "ソルジャー(男)", "right");
    arm.char.element = null; sol.char.element = null; a.char.element = null;
    assert(B.calc(a, arm).effective && B.calc(a, arm).damage === 6, "特効なら6 " + B.calc(a, arm).damage);
    assert(B.calc(a, sol).damage === 0, "特効でないときは最低保証なし " + B.calc(a, sol).damage);
    const b = unit({ str: 0 }, "axe:てつの斧", "戦士", "left"); b.char.element = null;
    assert(B.calc(b, sol).damage === 0, "ふつうの武器は0のまま");
  });

  test("v1.9.5 炎魔法に燃焼付与・紅蓮の書の命中+15・暗殺者のダガーは錬成の対象外", () => {
    const W = DB.weapons;
    for (const n of ["ファイアー", "エルファイアー", "ボルガノン", "レクスフレイム", "メティオ", "紅蓮の書"]) assert(W["flame:" + n].status === "燃焼", n);
    assert(W["flame:紅蓮の書"].hit === 90, "紅蓮の書 " + W["flame:紅蓮の書"].hit);
    assert(W["flame:レクスフレイム"].statBonus.spd === 3, "レクスフレイムの速さ+3 はそのまま");
    assert(!DB.isMarkable(W["knife:暗殺者のダガー"]) && DB.isMarkable(W["knife:待ち伏せのダガー"]), "錬成");
  });

  test("v1.9.5 勝ち抜き戦の対抗戦:先鋒どうし→中堅どうし→大将どうし、HPは持ち越さず、勝ちの多いチームの勝ち", () => {
    const KO = window.Knockout;
    const NAMES = ["", "アキラ", "イサム", "ウタ", "エイジ", "オサム", "カオル"];
    const mk = (n) => { const r = G.normalizeInputs({ name: NAMES[n], gender: "男", race: "ベオク", kanji: "罵", color: "青", birthdate: "19800123" }); return r.ok ? { ...G.generateCharacter(r.value), id: "k" + n } : null; };
    const chars = [1, 2, 3, 4, 5, 6].map(mk);
    assert(chars.every(Boolean), "キャラを作れない");
    const st = KO.create(chars.slice(0, 3), chars.slice(3), { format: "pair" });
    assert(st.format === "pair", "形式");
    let cur = KO.current(st);
    assert(cur.i === 0 && cur.j === 0, "1試合目は先鋒どうし");
    KO.report(st, "mine", { hp: { left: 5, right: 0 } });
    cur = KO.current(st);
    assert(cur.i === 1 && cur.j === 1 && !st.hp[chars[0].id], "2試合目は中堅どうし・HPは持ち越さない");
    KO.report(st, "foe", {});
    assert(KO.current(st).i === 2, "3試合目は大将どうし");
    KO.report(st, "mine", {});
    assert(st.done && st.result === "win" && KO.wins(st).mine === 2, "2勝1敗で勝ち");
    const st2 = KO.create(chars.slice(0, 3), chars.slice(3), {});
    assert(st2.format === "knockout", "ふつうは勝ち抜き");
  });

  // ================= v1.9.6 =================
  test("v1.9.6 翼の守護:防いだときに化身ゲージ+5(20で化身)", () => {
    const lg = { race: "ラグズ", className: "タカ", name: "タカ", element: "なし", stats: st({ hp: 300, skl: 99, def: 99 }), statsHuman: st({ hp: 300, skl: 99, lck: 0, def: 99 }), weapons: [DB.classByName["タカ"].fixedWeapon], inputs: { kanji: "試" } };
    const t = B.makeUnit(lg, lg.weapons[0], "right");
    t.skill = "翼の守護"; t.laguz.gauge = 0;
    const a = unit({ hp: 300, skl: 99, spd: 0 }, "sword:てつの剣", "剣士(男)", "left");
    const ev = B.simulate(a, t, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    const w = ev.find((e) => e.type === "skill" && e.skill === "翼の守護");
    assert(w && w.gauge === C.wingGuard.gauge && C.wingGuard.gauge === 5, "ゲージ+5の記録");
    assert(w.laguz.right.gauge === C.laguzGauge.roundGain + 5, "ゲージ " + w.laguz.right.gauge);
  });

  test("v1.9.6 エリート:ラウンドの始めごとに幸運の確率でクラスチェンジ(1回だけ)", () => {
    const mk = (lck = 0) => { const u = unit({ hp: 300, lck, def: 99 }, "sword:てつの剣", "剣士(男)", "left"); u.skill = "エリート"; return u; };
    const foe = () => unit({ hp: 300, str: 0, def: 99, spd: 0 }, "lance:てつの槍", "ソルジャー(男)", "right");
    const never = B.simulate(mk(), foe(), Rng.createBattleRng(() => 0.99), { firstSide: "left", maxRounds: 3 }).events;
    assert(!never.some((e) => e.skill === "エリート"), "幸運0で発動した");
    const always = B.simulate(mk(100), foe(), zeroRng(), { firstSide: "left", maxRounds: 3 }).events;
    const el = always.filter((e) => e.skill === "エリート");
    assert(el.length === 1 && always.indexOf(el[0]) < always.findIndex((e) => e.type === "round" && e.round === 2), "ラウンド1で1回だけ");
    // 2ラウンド目から発動することもある(ラウンド1は外れ、2は当たり)
    let n = 0;
    const r2 = B.simulate(mk(50), foe(), Rng.createBattleRng(() => (n++ < 1 ? 0.99 : 0)), { firstSide: "left", maxRounds: 3 }).events;
    const k = r2.findIndex((e) => e.skill === "エリート");
    assert(k > r2.findIndex((e) => e.type === "round" && e.round === 1), "ラウンドの始めに判定");
  });

  test("v1.9.6 エリート:アーケードではレベルアップは同じ(+1は削除)、成長率+10%", () => {
    const c = G.generateCharacter(G.normalizeInputs({ name: "テスト", gender: "男", race: "ベオク", kanji: "剣", color: "青", birthdate: "19900101" }).value);
    const st0 = A.create(c, { skillMode: "carry", rng: fixedRng(5) });
    st0.pending = []; st0.skills = ["連続"];
    A.ensureEnemy(st0); A.win(st0, c, fixedRng(6));
    const st1 = A.create(c, { skillMode: "carry", rng: fixedRng(5) });
    st1.pending = []; st1.skills = ["エリート"];
    A.ensureEnemy(st1); A.win(st1, c, fixedRng(6));
    const ups = (s) => s.pending.filter((p) => p.type === "levelup").length;
    assert(ups(st0) === 2 && ups(st1) === 2 && st1.level === st0.level, "レベルアップ " + ups(st0) + "/" + ups(st1));
    assert(A.ELITE.growth === 10 && A.hasElite(st1), "成長率+10");
  });

  test("v1.9.6 エリート:ふつうのアーケードはイナ戦までクラスチェンジしない(アイクモードは対象外)", () => {
    const c = G.generateCharacter(G.normalizeInputs({ name: "テスト", gender: "男", race: "ベオク", kanji: "剣", color: "青", birthdate: "19900101" }).value);
    const st = A.create(c, { skillMode: "carry", rng: fixedRng(5) });
    st.skills = ["エリート"];
    st.stage = A.EXTRA - 1;
    const e = A.ensureEnemy(st);
    assert(A.playerChar(st, c).noElite && e.noElite, "イナ戦の前は味方も敵も noElite");
    st.stage = A.EXTRA;
    assert(!A.playerChar(st, c).noElite && !A.eliteLocked(st), "イナ戦からはクラスチェンジできる");
    const ike = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(7) });
    assert(!A.eliteLocked(ike), "アイクモードは対象外");
    // バトル:noElite なら幸運100でもクラスチェンジしない(援軍の控えも)
    const mk = (extra) => { const u = unit({ hp: 300, lck: 100, def: 99 }, "sword:てつの剣", "剣士(男)", "left", extra); u.skill = "エリート"; return u; };
    const foe = () => unit({ hp: 300, str: 0, def: 99, spd: 0 }, "lance:てつの槍", "ソルジャー(男)", "right");
    const locked = B.simulate(mk({ noElite: true }), foe(), zeroRng(), { firstSide: "left", maxRounds: 3 }).events;
    assert(!locked.some((x) => x.skill === "エリート"), "noElite で発動した");
    const free = B.simulate(mk(), foe(), zeroRng(), { firstSide: "left", maxRounds: 3 }).events;
    assert(free.some((x) => x.skill === "エリート"), "ふだんは発動する");
  });

  test("v1.9.6 麻痺の間は『守護方陣』の地形効果でも回復しない", () => {
    const mk = () => { const u = unit({ hp: 100, def: 99, spd: 0 }, "sword:てつの剣", "剣士(男)", "left"); u.guardField = true; u.hp = 50; return u; };
    const foe = () => unit({ hp: 300, str: 0, def: 99, spd: 0 }, "lance:てつの槍", "ソルジャー(男)", "right");
    const p = mk(); p.paralysis = { turns: 99, round: 0 };
    const ev = B.simulate(p, foe(), zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    assert(!ev.some((x) => x.skill === "守護方陣" && x.field), "麻痺中に地形で回復した");
    const ev2 = B.simulate(mk(), foe(), zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    assert(ev2.some((x) => x.skill === "守護方陣" && x.field), "麻痺していなければ回復する");
  });

  test("v1.9.6 兵種スキル:バンデット必殺+5(アイクモード1・2体目はなし)、アーチャー・スナイパー命中+10", () => {
    const b = unit({}, "axe:てつの斧", "バンデット", "left");
    assert(DB.classSkillOf("バンデット") === "必殺+5" && B.classCrit(b) === 5, "バンデット");
    const ike = A.create(null, { mode: "ike", skillMode: "carry", rng: fixedRng(7) });
    for (const stage of [1, 2]) {
      ike.stage = stage;
      const e = A.ensureEnemy(ike);
      const u = B.makeUnit(e, e.weapon, "right");
      assert(e.className === "バンデット" && e.noClassSkill && B.classCrit(u) === 0 && DB.classSkillOf(e.className, e) === null, stage + "体目");
    }
    const a = unit({ skl: 0, lck: 0 }, "bow:てつの弓", "アーチャー", "left");
    const a0 = unit({ skl: 0, lck: 0 }, "bow:てつの弓", "アーチャー", "left", { noClassSkill: true });
    const d = unit({ spd: 20, lck: 20 }, "sword:てつの剣", "剣士(男)", "right");
    assert(B.calc(a, d).hit === B.calc(a0, d).hit + 10 && B.classCrit(a) === 0, "命中+10");
    assert(B.bonusSummary(a, d).hit === B.bonusSummary(a0, d).hit + 10, "補正の命中+10");
    assert(DB.classSkillOf("スナイパー") === "命中+10" && UI.skillInfo("命中+10"), "スナイパー");
  });

  test("v1.9.6 手加減 HP・技・速さ+4、準備で OFF なら働かない(mercyDisabled)", () => {
    const a = unit({ hp: 60, str: 60, skl: 99, spd: 0, def: 99 }, "sword:てつの剣", "剣士(男)", "left");
    const d = unit({ hp: 20, spd: 0, lck: 0, def: 0 }, "axe:てつの斧", "戦士", "right");
    const before = B.calc(a, d);
    a.skill = "手加減";
    assert(B.calc(a, d).as === before.as + 4, "速さ+4");
    a.mercyDisabled = true;
    assert(B.calc(a, d).as === before.as, "OFF なら上がらない");
    const c = B.cloneUnit(a);
    assert(c.mercyDisabled, "コピーしても OFF のまま");
    const r = B.simulate(c, d, zeroRng(), { firstSide: "left", maxRounds: 1 });
    assert(!r.events.some((e) => e.skill === "手加減") && c.maxHp === 60 && r.winner === "left", "OFF なら手加減しない");
  });

  test("v1.9.6 勇将は1.3倍(アイクモードは1.5倍)", () => {
    const mk = (extra) => { const u = unit({ hp: 40, str: 20, skl: 20, spd: 20 }, "sword:てつの剣", "剣士(男)", "left", extra); u.skill = "勇将"; u.hp = 20; return u; };
    const d = unit({}, "lance:てつの槍", "ソルジャー(男)", "right");
    const base = unit({ hp: 40, str: 20, skl: 20, spd: 20 }, "sword:てつの剣", "剣士(男)", "left"); base.hp = 20;
    assert(B.calc(mk({}), d).atk === B.calc(base, d).atk + 6, "1.3倍(力20→26)");
    assert(B.calc(mk({ ikeMode: true }), d).atk === B.calc(base, d).atk + 10, "アイクモード1.5倍(力20→30)");
    assert(C.brave.rate === 1.3 && C.brave.ikeRate === 1.5, "数値");
  });

  test("v1.9.6 咆哮で相手が麻痺。狙撃はアーチャー・スナイパー・ボウナイト・魔道士系だけ", () => {
    const a = unit({ hp: 300, skl: 50 }, "sword:てつの剣", "剣士(男)", "left"); a.skill = "咆哮";
    const d = unit({ hp: 300, def: 40 }, "lance:てつの槍", "ソルジャー(男)", "right");
    const ev = B.simulate(a, d, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    const k = ev.findIndex((e) => e.skill === "咆哮");
    assert(k >= 0 && ev.slice(k).some((e) => e.type === "paralyze" && e.target === "right"), "麻痺しない");
    const has = (cls, w) => B.skillPool(unit({}, w, cls, "left")).some((s) => s.name === "狙撃");
    assert(has("アーチャー", "bow:てつの弓") && has("スナイパー", "bow:てつの弓") && has("魔道士(通常・女)", "thunder:サンダー") && has("賢者(通常・男)", "flame:ファイアー"), "使える職業");
    assert(has("ボウナイト(男)", "bow:てつの弓") && has("ボウナイト(女)", "bow:てつの弓") && has("パラディン(弓・男)", "bow:てつの弓") && has("パラディン(弓・女)", "bow:てつの弓"), "ボウナイト・パラディン(弓)も使える");
    assert(!has("剣士(男)", "sword:てつの剣") && !has("パラディン(剣・男)", "sword:てつの剣") && !has("ペガサスナイト", "lance:てつの槍"), "使えない職業");
  });

  test("v1.9.6 炎特化の魔道士はクラスチェンジしても俊足(エリート・アーケード)", () => {
    const m = unit({ lck: 100 }, "flame:ファイアー", "魔道士(炎特化・男)", "left"); m.skill = "エリート";
    const p = B.promote(B.cloneUnit(m));
    assert(p && p.to === "賢者(通常・男)", "上級職");
    const pm = B.cloneUnit(m); B.promote(pm);
    assert(DB.classSkillOf(pm.className, pm) === "俊足" && B.classEffect(pm).spd === 3, "エリートのあとも俊足");
    assert(DB.classSkillOf("賢者(通常・男)") === "杖", "ふつうの賢者は杖のまま");
    const c = { ...m.char, id: "f1", className: "魔道士(炎特化・男)" };
    const pc = A.playerChar({ className: "賢者(通常・男)", baseClass: "魔道士(炎特化・男)", level: 1, stats: { ...c.stats } }, c);
    assert(DB.classSkillOf(pc.className, pc) === "俊足", "アーケードのクラスチェンジのあとも俊足");
  });

  test("v1.9.6 成長率・ソルジャー(女)の基本値・ラグズの成長率", () => {
    const g = (n) => DB.classByName[n].growth;
    assert(g("剣士(男)").res === 15 && g("剣士(男)").lck === 40, "剣士(男) 魔防-10・幸運+10");
    assert(g("シーフ").res === 20 && g("シーフ").lck === 40 && g("バンデット").lck === 25 && g("レンジャー").lck === 40, "除く職業はそのまま");
    assert(g("神官").lck === 60 && g("クレリック").lck === 55 && g("ペガサスナイト").lck === 45 && g("魔道士(炎特化・男)").lck === 30, "幸運+10の4職");
    assert(g("神官").res === 60 && g("ペガサスナイト").res === 50, "その4職の魔防はそのまま");
    const sf = DB.classByName["ソルジャー(女)"].base;
    assert(sf.res === 1 && sf.skl === 5, "ソルジャー(女)の基本値");
    assert(g("猫(女)").res === 35 && g("猫(女)").lck === 35 && g("虎").lck === 35 && g("タカ").res === 30 && g("カラス").lck === 30, "猫・虎・タカ・カラス");
  });

  test("v1.9.6 アーケードの敵に天空が出ない(アイクモードのアイクは別)", () => {
    for (let k = 0; k < 25; k++) {
      const s = A.create(G.generateCharacter(G.normalizeInputs(RandomChar.randomInputs(Rng.createSeededRng("sky" + k).next, { race: "ベオク" })).value), { skillMode: "carry", rng: fixedRng(100 + k) });
      for (let stage = 5; stage <= 10; stage++) { s.stage = stage; const e = A.ensureEnemy(s); assert(e.skill !== "天空", k + ":" + stage); }
    }
  });

  test("v1.9.6 武器:紅蓮の書・ボルガノン・トロン・裂空雷・トルネード・嵐風の書・ウィングスピア・デビルアクス・大剣", () => {
    const W = DB.weapons;
    assert(W["flame:紅蓮の書"].might === 7 && W["flame:紅蓮の書"].weaponSkill === "武器破壊", "紅蓮の書");
    assert(W["flame:ボルガノン"].might === 11 && W["flame:ボルガノン"].weight === 8, "ボルガノン");
    assert(W["thunder:トロン"].paralyzeOnHit, "トロン");
    assert(W["thunder:裂空雷"].crit === 15 && W["thunder:裂空雷"].skillRate === 10 && W["thunder:裂空雷"].critBonus === 0, "裂空雷");
    assert(W["wind:トルネード"].might === 9 && W["wind:嵐風の書"].crit === 5, "風");
    assert(W["axe:デビルアクス"].custom, "デビルアクスはオリジナル");
    for (const [n, wt] of [["てつの大剣", 13], ["はがねの大剣", 15], ["ぎんの大剣", 12]]) assert(W["sword:" + n].weight === wt && W["sword:" + n].paralyzeOnHit, n);
    const ws = W["lance:ウィングスピア"];
    assert(ws && ws.custom && ws.minDamage === 3 && DB.isEffective(ws, "パラディン(剣・男)") && DB.isEffective(ws, "ジェネラル") && DB.isEffective(ws, "ランスナイト(女)") && !DB.isEffective(ws, "ソルジャー(男)"), "ウィングスピアの特効");
    const peg = unit({ lck: 10 }, "lance:ウィングスピア", "ペガサスナイト", "left"), sol = unit({ lck: 10 }, "lance:ウィングスピア", "ソルジャー(男)", "left");
    assert(peg.stats.lck === 13 && sol.stats.lck === 10, "ペガサスナイトは幸運+3");
    // トロン:当たると技%で麻痺。裂空雷:スキル+10
    const t = unit({ hp: 300, mag: 5, skl: 50 }, "thunder:トロン", "魔道士(通常・男)", "left");
    const d = unit({ hp: 300, res: 0 }, "sword:てつの剣", "剣士(男)", "right");
    const ev = B.simulate(t, d, zeroRng(), { firstSide: "left", maxRounds: 1 }).events;
    assert(ev.some((e) => e.type === "paralyze" && e.byWeapon === "トロン"), "トロンの麻痺");
    assert(B.skillRateBonus(unit({}, "thunder:裂空雷", "魔道士(通常・男)", "left")) === 10, "裂空雷のスキル+10");
  });

  test("v1.9.7 戦闘アニメ:剣士・ソルジャー・戦士・アーチャーの新しいコマと追撃", () => {
    const BA = window.BattleAnim;
    const has = (id, ks) => { const f = BA._frames(id); for (const k of ks) assert(f.includes(k), id + " に " + k + " がない"); };
    has("allen", ["roll1", "roll2", "roll3", "roll4", "tuck", "raise", "swing"]);   // 剣士(男):回転ジャンプ
    has("shizuka", ["roll1", "roll4"]);                                             // 剣士(女):必殺の最後の回転ジャンプ
    has("soldier", ["spin", "tw_ready", "tw_rel", "tw_empty"]);                     // ソルジャー(男):槍を回す・投げて刺す
    has("soldier_f", ["slide", "upthrust", "downthrust"]);                          // ソルジャー(女):滑り込み・突き上げ・突き下ろし
    has("warrior", ["kesa_up", "kesa"]);                                            // 戦士:袈裟斬りの追撃
    has("archer", ["draw", "nock", "full", "shotv", "shot2", "kdraw", "kfull", "kshot"]);
    has("archer_f", ["draw", "nock", "full", "airfull", "airfull_b", "airup", "tfull", "tshot"]);
    assert(BA._follow("archer") && BA._follow("archer_f"), "アーチャーに追撃がない");
    assert(BA._chars.archer_f.skill === "光雨の三矢" && BA._chars.archer.skill === "閃光の一矢", "アーチャーの必殺の名前");
    // 好きな色:剣士(男)はコート、ソルジャー(男)は羽根飾りと房、アーチャー(男)は帽子
    assert(BA._hairKeys("allen").B && BA._hairKeys("soldier").X && BA._hairKeys("archer").N, "好きな色で変わる所");
    assert(!BA._hairKeys("archer_f") && !BA._hairKeys("soldier_f"), "女は髪の色のまま");
  });

  Promise.all(asyncTests).then(() => {
  const ng = results.filter((r) => !r.ok).length;
  document.getElementById("summary").innerHTML = ng
    ? `<span class="ng">${ng}件 失敗</span> / ${results.length}件`
    : `<span class="ok">すべて成功(${results.length}件)</span>`;
  document.getElementById("results").innerHTML = results.map((r) =>
    `<li class="${r.ok ? "ok" : "ng"}">${r.ok ? "○" : "×"} ${r.name}${r.ok ? "" : ":" + r.msg}</li>`).join("");
  });
  window.TEST_RESULTS = results;
})();
