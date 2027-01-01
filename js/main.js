// 画面の切り替えと操作。
(function (global) {
  "use strict";
  const C = global.Config;
  const DB = global.GameDB;
  const G = global.Generator;
  const B = global.Battle;
  const S = global.Storage_;
  const UI = global.UI;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const battleRng = global.Rng.createBattleRng();
  // v2.0.6:スキル『検閲』は『分身』に置きかえた。保存してあるアーケード・トーナメントなどの『検閲』を『分身』に書きかえる
  (function renameCensor() {
    try {
      const ls = global.localStorage;
      for (let i = 0; i < ls.length; i++) {
        const k = ls.key(i);
        if (!k || !k.startsWith("arenaBattle.")) continue;
        const v = ls.getItem(k);
        if (v && v.includes("検閲")) ls.setItem(k, v.split("検閲").join("分身"));
      }
    } catch (e) { /* 保存できなくても動く */ }
  })();
  const T_ = global.Tournament;
  // v1.5.0:トーナメント。tourState:進行中のトーナメント(ブラウザに保存)/ tourMatch:いまバトル準備をしている試合
  let tourState = null;
  let tourMatch = null;
  // v1.6.0:アーケード。arcState:進行中のアーケード(ブラウザに保存)/ arcMatch:いまバトル準備をしている試合 { stage }
  const A_ = global.Arcade;
  let arcState = null;
  let arcMatch = null;
  // v1.9.0:3対3(勝ち抜き戦)。koState:進行中(ブラウザに保存)/ koMatch:いまバトル準備をしている試合
  const KO = global.Knockout;
  let koState = null, koMatch = null;
  const KO_KEY = "arenaBattle.knockout";
  // v2.1.7:連勝チャレンジ(原作の闘技場のように、HPが0になるまで連戦)。勝ち抜き戦のしくみ(koState・koMatch)を使い、保存先だけ別にする
  const GT_KEY = "arenaBattle.gauntlet", GT_BEST_KEY = "arenaBattle.gauntletBest", GT_NAME = "連勝チャレンジ";
  let koMode = "ko"; // "ko"(勝ち抜き戦)/ "gt"(連勝チャレンジ)
  const koKey = () => (koMode === "gt" ? GT_KEY : KO_KEY);
  function setKoMode(m) { if (koMode !== m) { koMode = m; koState = null; koMatch = null; } }
  const isGt = () => koMode === "gt";
  // v1.7.0:3on3(計算は js/teambattle.js)
  const TB = global.TeamBattle;

  // ================= 画面切り替え =================
  function goto(name) {
    stopBattle();
    if (name !== "prep" && name !== "battle") { tourMatch = null; arcMatch = null; koMatch = null; } // トーナメント・アーケードの試合の準備をやめた
    $$(".screen").forEach((s) => s.classList.toggle("active", s.id === "screen-" + name));
    $("#nav-home").hidden = name === "title";
    $("#btn-prep-pick").hidden = true; // v2.0.7:バトル準備(闘技場の1対1)だけ出す(renderPrep)
    $("#nav-arcstart").hidden = name !== "asetup"; // v1.8.5
    if (name === "title") enterMenu();
    if (name === "list") renderList();
    if (name === "prep") renderPrep();
    if (name === "apick") renderAPick(); // v2.0.7
    if (name === "tsetup") renderTourSetup();
    if (name === "tour") renderTour();
    if (name === "asetup") renderArcSetup();
    if (name === "arcade") renderArcade();
    if (name === "ttsetup") renderTTSetup(); // v1.7.0
    if (name === "ko") { setKoMode("ko"); renderKo(); } // v1.9.0
    if (name === "gauntlet") { setKoMode("gt"); renderGt(); } // v2.1.7
    if (name !== "battle") battle.team = null;
    $("#tt-topnext").hidden = true; // v1.7.4
    arcStatsSync(); // v1.8.2
    if (name === "howto") $("#screen-howto").scrollTop = 0;
    if (name === "data") renderData(); // v1.6.4
    if (global.Fortune) { if (name === "fortune") global.Fortune.enter(() => goto("title")); else global.Fortune.exit(); } // v2.0.1:占い屋
    if (global.Shop) { if (name === "shop") global.Shop.enter(shopApi(), () => goto("arcade")); else global.Shop.exit(); } // v2.0.5:アーケードの店
    $("#screen-list").classList.remove("pk-detail-open");
    if (typeof pkRefresh === "function") pkRefresh(); // v1.8.4:スマホ縦の能力値パネル
    window.scrollTo(0, 0);
  }

  // ================= v1.6.4:データ集(武器・スキル・職業・ラグズ・属性) =================
  // 中身はすべて data/*.json(GameDB)と config.js から作る(数値を変えれば、データ集も変わる)
  const dataView = { tab: "weapon", weapon: "sword", cls: "base", laguz: "base", skill: "all" };
  const STAT_HEAD = (keys) => keys.map((k) => `<th>${DB.STAT_LABELS[k]}</th>`).join("");
  const STAT_KEYS_CON = DB.STAT_KEYS.concat(["con"]);
  function dataFilterHtml(key, items) {
    return `<div class="data-chips" data-key="${key}">${items.map(([v, label]) =>
      `<button type="button" class="data-chip${dataView[key] === v ? " on" : ""}" data-val="${UI.esc(v)}">${UI.esc(label)}</button>`).join("")}</div>`;
  }
  // スキルの「出る相手・条件」の札
  function skillTags(s) {
    const tags = [];
    if (s.bossOnly) tags.push("ボス専用");
    else if (s.classOnly) {
      const who = Object.entries(C.classSkills || {}).filter(([, n]) => n === s.name).map(([c]) => c);
      tags.push(`兵種スキル:${who.join("・")}`);
    }
    if (C.ougiSkills.includes(s.name)) tags.push("奥義");
    if (s.original) tags.push("オリジナル"); // v1.9.4
    if (s.priority) tags.push(`優先度+${s.priority}`); // v1.9.4:開幕に発動する順
    if (s.rare) tags.push("レア");
    // v1.6.5:「◯◯だけ」の「だけ」を削除(ガトー指示)
    if (s.magicOnly) tags.push("魔法を使うキャラ");
    if (s.beorcOnly) tags.push("ベオク");
    if (s.raceOnly) tags.push(s.raceOnly); // v1.8.5:大盾はベオクだけ
    if (s.arcEnemyOnly) tags.push("アーケードの敵専用"); // v2.0.8:慧眼
    if (s.onlyClasses) tags.push(`${s.onlyClasses.join("・")}`);
    if (s.laguzOnly) tags.push(s.excludeClasses ? `${s.excludeClasses.join("・")}以外のラグズ` : "ラグズ");
    const weapons = Object.values(DB.weapons).filter((w) => !w.hidden && DB.weaponSkillsOf(w).includes(s.name)).map((w) => w.name);
    if (weapons.length) tags.push(`武器:${weapons.join("・")}`);
    return tags;
  }
  function renderData() {
    const tab = dataView.tab;
    $$("#screen-data .data-tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    const filter = $("#data-filter"), body = $("#data-body");
    let f = "", html = "";
    if (tab === "weapon") {
      const cats = Object.keys(DB.CATEGORY_LABELS).map((k) => [k, DB.CATEGORY_LABELS[k]]);
      f = dataFilterHtml("weapon", cats);
      const list = Object.values(DB.weapons).filter((w) => w.category === dataView.weapon && !w.hidden); // v1.8.6:ちくわソードは載せない
      html = `<h3>武器:${UI.esc(DB.CATEGORY_LABELS[dataView.weapon])}<small>${list.length}種類</small></h3>
        <p class="data-note">★はレア度(★が多いほど出にくい)。◆はオリジナル武器、「専用」はキャラ作成では出ない武器です。${dataView.weapon === "laguz" ? "化身前は威力0です。" : ""}</p>
        <div class="data-scroll"><table class="data-table weapon-table"><thead><tr><th class="l">名前</th><th>★</th><th>威力</th><th>命中</th><th>必殺</th><th>重さ</th><th class="l">効果</th></tr></thead><tbody>
        ${list.map((w) => `<tr><td class="l"><b>${UI.esc(w.name)}</b>${w.custom ? '<span class="w-custom" title="オリジナル武器">◆</span>' : ""}${w.exclusive ? '<span class="data-tag">専用</span>' : ""}${w.isMagic && !C.magicCategories.includes(w.category) ? '<span class="data-tag">魔</span>' : ""}</td>
          <td class="star">${DB.weaponStars(w) ? "★".repeat(DB.weaponStars(w)) : "-"}</td><td>${w.might}</td><td>${w.hit}</td><td>${w.crit}</td><td>${w.weight}</td>
          <td class="l eff">${UI.esc(UI.weaponEffect(w) || "")}${DB.isMarkable(w) ? '<span class="data-tag forge">錬成の対象</span>' : ""}</td></tr>`).join("")}
        </tbody></table></div>`;
    } else if (tab === "skill") {
      f = dataFilterHtml("skill", [["all", "すべて"], ["draw", "抽選に出る"], ["ougi", "奥義"], ["original", "オリジナル"], ["class", "兵種・ボス"]]);
      const all = DB.skills.filter((s) => {
        if (dataView.skill === "draw") return !s.classOnly;
        if (dataView.skill === "ougi") return C.ougiSkills.includes(s.name);
        if (dataView.skill === "original") return !!s.original; // v1.9.4
        if (dataView.skill === "class") return !!s.classOnly;
        return true;
      });
      html = `<h3>スキル<small>${all.length}種類</small></h3>
        <p class="data-note">多くのスキルは、技の数値%の確率で発動します。抽選のスキルは、対戦のはじめにルーレットで1人1つ決まります。</p>
        <div class="data-skills">${all.map((s) => `<div class="data-skill"><div class="ds-top">${s.classOnly && !s.bossOnly ? `<span class="skill-chip class-skill">${UI.esc(s.name)}</span>` : UI.skillChip(s.name, false)}${skillTags(s).map((t) => `<span class="data-tag">${UI.esc(t)}</span>`).join("")}</div>
          <p>${UI.esc(s.description)}</p></div>`).join("")}</div>`;
    } else if (tab === "class") {
      f = dataFilterHtml("cls", [["base", "基本値(Lv1)"], ["growth", "成長率(%)"], ["max", "上限"]]);
      const list = DB.classes.filter((c) => c.race === "ベオク");
      const val = (c, k) => (k === "con" ? c.con : dataView.cls === "growth" ? c.growth[k] : dataView.cls === "max" ? c.max[k] : c.base[k]);
      const keys = dataView.cls === "base" ? STAT_KEYS_CON : DB.STAT_KEYS;
      html = `<h3>職業(ベオク)<small>${list.length}種類</small></h3>
        <p class="data-note">キャラ作成では、職業の基本値に個人差(0〜2)を足し、成長率でLv20まで育ちます。エリート・アーケードでは右の上級職にクラスチェンジします。</p>
        <div class="data-scroll"><table class="data-table"><thead><tr><th class="l">職業</th><th>移動</th><th class="l">武器</th>${STAT_HEAD(keys)}<th class="l">上級職</th></tr></thead><tbody>
        ${list.map((c) => { const p = DB.promotionOf(c.name); const cs = DB.classSkillOf(c.name); return `<tr><td class="l"><b>${UI.esc(c.name)}</b>${cs ? `<span class="skill-chip class-skill mini">${UI.esc(cs)}</span>` : ""}</td><td>${UI.esc(c.moveType)}</td>
          <td class="l">${c.weaponCategories.map((k) => DB.CATEGORY_LABELS[k]).join("・")}</td>${keys.map((k) => `<td>${val(c, k)}</td>`).join("")}<td class="l">${p ? UI.esc(p.name) : "-"}</td></tr>`; }).join("")}
        </tbody></table></div>`;
    } else if (tab === "laguz") {
      f = dataFilterHtml("laguz", [["base", "化身前の基本値"], ["transform", "化身で上がる分"], ["growth", "成長率(%)"]]);
      const list = DB.classes.filter((c) => c.race === "ラグズ" && !c.banned);
      const keys = dataView.laguz === "base" ? STAT_KEYS_CON : DB.STAT_KEYS;
      const val = (c, k) => (k === "con" ? c.con : dataView.laguz === "growth" ? c.growth[k] : dataView.laguz === "transform" ? `+${c.transform[k]}` : c.base[k]);
      html = `<h3>ラグズ<small>${list.length}種類</small></h3>
        <p class="data-note">ラグズはLv10まで育った状態で生まれます。化身ゲージの初期値は幸運+部族の分。化身前はラウンドごとに+4、ダメージを受けると+${C.laguzGauge.damageGain}。20で化身し、化身中はラウンドの終わりに-${C.laguzGauge.decay}されます。</p>
        <div class="data-scroll"><table class="data-table"><thead><tr><th class="l">種類</th><th>部族</th><th>移動</th><th>ゲージ</th><th class="l">武器</th>${STAT_HEAD(keys)}</tr></thead><tbody>
        ${list.map((c) => `<tr><td class="l"><b>${UI.esc(c.name)}</b></td><td>${UI.esc(c.tribe || "")}</td><td>${UI.esc(c.moveType)}</td><td>幸運${c.gaugeBonus ? "+" + c.gaugeBonus : ""}</td>
          <td class="l">${UI.esc((DB.weapons[c.fixedWeapon] || {}).name || "")}</td>${keys.map((k) => `<td>${val(c, k)}</td>`).join("")}</tr>`).join("")}
        </tbody></table></div>`;
    } else if (tab === "item") {
      html = itemDataHtml(); // v2.0.8
    } else if (tab === "ailment") {
      html = ailmentHtml(); // v1.9.5
    } else if (tab === "formula") {
      html = formulaHtml(); // v1.9.4
    } else if (tab === "update") {
      // v1.8.6:アップデートの内容(js/updates.js)。最新の版は項目ごと、前の版は1行のまとめ
      const U = global.UPDATES || { latest: null, history: [] };
      const L = U.latest;
      html = `<h3>アップデート<small>最新 ${UI.esc(L ? L.v : "")}</small></h3>
        <p class="data-note">新しい版で変わったところです。前の版は短いまとめです。</p>
        ${L ? `<div class="upd-latest"><p class="upd-ver"><b>${UI.esc(L.v)}</b><span>${UI.esc(L.date || "")}</span></p>${L.groups.map((g) => `<h4 class="upd-g">${UI.esc(g.title)}</h4><ul class="upd-list">${g.items.map((t) => `<li>${UI.esc(t)}</li>`).join("")}</ul>`).join("")}</div>` : ""}
        <h4 class="upd-g">前の版</h4>
        <div class="upd-history">${(U.history || []).map((h) => `<details class="upd-old"><summary><b>${UI.esc(h.v)}</b></summary><p>${UI.esc(h.text)}</p></details>`).join("")}</div>`;
    } else {
      // v1.6.5:属性は入力すべてからランダム。出やすさ(12分のいくつ)を出す
      const wsum = Object.values(C.elementWeights).reduce((a, b) => a + b, 0);
      const months = (el) => `${C.elementWeights[el] || 0}/${wsum}`;
      const sg = (v) => (v ? "+" + v : "-");
      html = `<h3>属性<small>入力からランダムで決まる</small></h3>
        <p class="data-note">属性の補正は、いつも能力に足されます。不利な相手(炎→水、水→雷、雷→風、風→炎、光⇔闇)と戦うときは、補正がなくなります。『能力勝負』でも無効になります。</p>
        <div class="data-scroll"><table class="data-table"><thead><tr><th class="l">属性</th><th>出やすさ</th><th>攻撃</th><th>防御</th><th>命中</th><th>回避</th><th>伸びやすい能力</th><th>苦手な属性</th></tr></thead><tbody>
        ${Object.entries(DB.elementBonus).map(([el, b]) => `<tr><td class="l">${UI.elementBadge ? UI.elementBadge(el) : UI.esc(el)}</td><td>${months(el)}</td><td>${sg(b.attack)}</td><td>${sg(b.defense)}</td><td>${sg(b.hit)}</td><td>${sg(b.avoid)}</td>
          <td>${DB.STAT_LABELS[C.elementGrowthBonus[el]] || ""}</td><td>${(C.elementWeakTo[el] || []).join("・") || "なし"}</td></tr>`).join("")}
        </tbody></table></div>`;
    }
    filter.innerHTML = f;
    filter.hidden = !f;
    body.innerHTML = html;
  }
  // v1.9.4:データ集「計算式」。数値は config.js から作る(数値を変えれば、ここも変わる。ガトー指示)
  function formulaHtml() {
    const bio = C.biorhythm, G = C.laguzGauge;
    const row = (k, v, note = "") => `<tr><th class="l">${k}</th><td class="l"><b class="fm-v">${v}</b>${note ? `<small class="fm-n">${note}</small>` : ""}</td></tr>`;
    const table = (title, rows) => `<h4 class="fm-h">${title}</h4><div class="data-scroll"><table class="data-table fm-table"><tbody>${rows.join("")}</tbody></table></div>`;
    const tri = `${C.triangleAdvantage.sword === "axe" ? "剣→斧→槍→剣" : ""}、炎→風→雷→炎`;
    const crits = Object.entries(C.classCritBonus).map(([c, v]) => `${c}+${v}`).join("・");
    return `<h3>計算式<small>戦闘予測の数字の出し方</small></h3>
      <p class="data-note">バトル準備の「戦闘予測」と同じ計算です。スキル・武器の効果は、スキルと武器のページを見てください。</p>
      ${table("ダメージ", [
        row("攻撃力", "力 + 武器の威力 + 3すくみ", `魔法の武器は力のかわりに魔力。3すくみは有利+${C.triangleMight}・不利-${C.triangleMight}。ラグズの化身前は武器の威力0`),
        row("防御力", "守備", "魔法の武器で攻撃されたときは魔防"),
        row("ダメージ", "(攻撃力 − 防御力) + 属性の攻撃 − 相手の属性の防御", "0より小さくならない。特効は(攻撃力 − 防御力)を2倍。〇〇に特効の物理武器(ハンマー・長柄刀など)は、特効のとき(攻撃力 − 防御力)が3より小さくても3として2倍。属性の補正などをすべて計算したあとも最低6"),
        row("必殺のダメージ", "ダメージ × 3", ""),
      ])}
      ${table("命中・回避", [
        row("命中", "武器の命中 + 技×2 + 幸運 + バイオリズム + 3すくみ + 属性の命中 + 兵種", `3すくみは有利+${C.triangleHit}・不利-${C.triangleHit}。兵種:${UI.esc(Object.entries(C.classHitBonus || {}).map(([c, v]) => `${c}+${v}`).join("・"))}`),
        row("回避", "攻速×2 + 幸運 + バイオリズム + 属性の回避 + 武器の回避", "眠っているときは回避0"),
        row("命中率(予測の数字)", "命中 − 相手の回避", "0〜100%"),
      ])}
      ${table("必殺", [
        row("必殺", "武器の必殺 + 技÷2(切り捨て) + バイオリズム + 兵種", `兵種:${UI.esc(crits)}`),
        row("必殺率(予測の数字)", "必殺 − 相手の幸運", "0〜100%"),
      ])}
      ${table("攻速・追撃", [
        row("攻速", "速さ − (武器の重さ − 力)", "重さが力以下なら速さのまま。魔導書(炎・雷・風・光)は力のかわりに速さで持つ"),
        row("追撃", `攻速が相手より${C.doubleAttackThreshold}以上高い`, "1ラウンドにもう1回攻撃(勇者の武器は1回に2回攻撃)"),
      ])}
      ${table("バイオリズム", bio.map((b) => row(b.name, `命中${UI.bonusText(b.hit)}・回避${UI.bonusText(b.avoid)}・必殺${UI.bonusText(b.crit)}`, "")))}
      ${table("スキル・その他", [
        row("スキルの発動率", "多くは技%", "スキルごとの確率はスキルのページ。兵種スキル『スキル+10』は+10%"),
        row("化身ゲージ", "はじめ:幸運 + 種類ごとの分", `種類ごとの分はラグズのページの「ゲージ」。ラウンド1のはじめとラウンドの終わりに+${G.roundGain}、ダメージを受けると+${G.damageGain}(1ラウンドに1回)。${G.max}で化身、化身中はラウンドの終わりに-${G.decay}`),
        row("レベルアップ", "能力ごとに成長率%で+1", "上限をこえない"),
        row("3すくみ", UI.esc(tri), "左が右に有利"),
        row("引き分け", `${C.maxRounds}ラウンドで決着がつかない`, `${C.stalemateRounds}ラウンド続けてお互いのHPが減らないときも`),
      ])}`;
  }
  $("#screen-data").addEventListener("click", (e) => {
    const tab = e.target.closest(".data-tab");
    if (tab) { dataView.tab = tab.dataset.tab; renderData(); return; }
    const chip = e.target.closest(".data-chip");
    if (chip) { dataView[chip.closest(".data-chips").dataset.key] = chip.dataset.val; renderData(); }
  });

  // ================= タイトル(v1.4.0) =================
  // PRESS START → 押すと速く点滅 → ゆっくり暗転 → メニューが左右からスライドして中央で止まる
  const titleScreen = $("#screen-title");
  // v1.8.1:端末の「視差効果を減らす」がONでも演出は出す(iPhone でタイトルの演出が出なかった)
  const reduceMotion = () => false;
  const wait_ = (ms) => new Promise((r) => setTimeout(r, ms));
  function enterMenu() {
    if (titleScreen.dataset.stage === "press") return;
    titleScreen.dataset.stage = "menu"; // v1.5.0:モード選択から戻ったときもメニューに
    modeBusy = false;
    const menu = $(".title-menu", titleScreen);
    $$(".exit", titleScreen).forEach((b) => b.classList.remove("exit", "exit-l", "exit-r"));
    $$(".title-menu .btn", titleScreen).forEach((b) => { b.style.animationDelay = ""; });
    menu.classList.remove("enter");
    void menu.offsetWidth; // アニメーションをやり直す
    menu.classList.add("enter");
  }
  // v1.8.2:起動したとき、背景だけが下から上へスクロールして今の位置で止まり、そのあと紋章とロゴ、残りの文字が出る。
  //         途中で押すと(クリック・Enter)最後の形まで飛ばす
  let introTimers = [];
  const titleBg = $(".title-bg");
  function endIntro() {
    introTimers.forEach(clearTimeout); introTimers = [];
    titleScreen.classList.remove("intro", "show"); titleBg.classList.remove("intro", "show");
  }
  function startIntro() {
    if (!titleScreen.classList.contains("active")) { endIntro(); return; }
    titleScreen.classList.add("intro"); titleBg.classList.add("intro");
    // v1.9.6:背景のスクロールは最初の表示から始まっているので、ロゴを出すまでの時間は読み込みにかかった分だけ短くする
    const t0 = startIntro.first ? Math.min(3200, Math.max(0, Math.round(performance.now()))) : 0;
    startIntro.first = false;
    introTimers.push(setTimeout(() => { titleScreen.classList.add("show"); titleBg.classList.add("show"); }, 3200 - t0));
    introTimers.push(setTimeout(endIntro, 3200 - t0 + 1800));
  }
  startIntro.first = true;
  startIntro();
  let pressing = false;
  async function pressStart() {
    if (titleScreen.classList.contains("intro")) { endIntro(); return; }
    if (pressing || titleScreen.dataset.stage !== "press") return;
    pressing = true;
    const fade = $("#title-fade");
    if (!reduceMotion()) {
      // v1.4.1:押すと点滅し、同時に2秒かけて少しずつ暗転
      $("#press-start").classList.add("pressed");
      fade.classList.remove("out");
      fade.classList.add("on");
      await wait_(2000);
    }
    titleScreen.dataset.stage = "menu";
    enterMenu();
    fade.classList.add("out");
    fade.classList.remove("on");
    pressing = false;
  }
  // ================= モード選択(v1.5.0) =================
  // 「バトル」を押すと、メニューの項目が左右の端へ引っ込み(左から来た項目は左へ、右から来た項目は右へ)、
  // そのあと「闘技場」「トーナメント」「アーケード」「もどる」が左右の端から出てくる。原作の流れだけを参考にした、オリジナルの見た目
  // v1.6.0:出てくる動きは、タイトルのメニュー(キャラ作成〜遊び方)とまったく同じ(同じ動き・同じ速さ)。
  //         引っ込むときも出てくるときも、すべての項目が同じタイミングでスライドする(前は1つずつずらしていた)
  let modeBusy = false;
  async function slideOut(buttons) {
    if (reduceMotion()) return;
    buttons.forEach((b) => {
      b.style.animationDelay = "";
      b.classList.add("exit", b.classList.contains("slide-r") ? "exit-r" : "exit-l");
    });
    await wait_(330);
  }
  function slideIn(nav) {
    $$(".btn", nav).forEach((b) => { b.style.animationDelay = ""; b.classList.remove("exit", "exit-l", "exit-r"); });
    nav.classList.remove("enter");
    void nav.offsetWidth;
    nav.classList.add("enter");
  }
  async function openModeMenu() {
    if (modeBusy || titleScreen.dataset.stage !== "menu") return;
    modeBusy = true;
    await slideOut($$(".title-menu .btn", titleScreen));
    if (titleScreen.dataset.stage !== "menu") { modeBusy = false; return; }
    updateTourButton();
    updateArcButton();
    updateTTButton();
    showModeGroup("main");
    titleScreen.dataset.stage = "mode";
    slideIn($(".mode-menu", titleScreen));
    modeBusy = false;
  }
  async function closeModeMenu() {
    if (modeBusy || titleScreen.dataset.stage !== "mode") return;
    modeBusy = true;
    await slideOut(modeButtons());
    if (titleScreen.dataset.stage !== "mode") { modeBusy = false; return; }
    showModeGroup("main");
    enterMenu();
  }
  // v1.7.4:モードの中の選択(闘技場 → 1対1 / 3on3、アーケード → 1対1 / 3on3 / アイクモード)。
  //   同じメニューの中でボタンを入れかえ、タイトルのメニューと同じ動き(引っ込む → 左右から出てくる)で出す
  const modeButtons = () => $$(".mode-menu .btn", titleScreen).filter((b) => !b.hidden);
  function showModeGroup(group) {
    $$(".mode-menu .btn", titleScreen).forEach((b) => { b.hidden = b.dataset.group !== group; });
    $(".mode-menu", titleScreen).dataset.group = group;
  }
  async function switchModeGroup(group) {
    if (modeBusy || titleScreen.dataset.stage !== "mode") return;
    modeBusy = true;
    await slideOut(modeButtons());
    if (titleScreen.dataset.stage !== "mode") { modeBusy = false; return; }
    updateTTButton();
    updateArcSubButtons();
    showModeGroup(group);
    slideIn($(".mode-menu", titleScreen));
    modeBusy = false;
  }
  // トーナメントは、出られるキャラが8人以上いないと選べない(途中のトーナメントがあれば続きから)
  function updateTourButton() {
    const n = S.list().filter((c) => !isBanned(c)).length;
    const btn = $("#btn-mode-tour");
    const saved = loadTour();
    btn.disabled = n < global.Tournament.MIN && !saved;
    $("#tour-mode-note").textContent = saved ? (saved.done ? "結果を見る" : "続きから") : n < global.Tournament.MIN ? `キャラが8人以上必要(いま${n}人)` : "8人か16人で勝ち抜き・負け抜き";
  }
  // v1.6.0:アーケードは、出られるキャラが1人いれば選べる(途中のアーケードがあれば続きから)
  function updateArcButton() {
    const n = S.list().filter((c) => !isBanned(c)).length;
    const saved = loadArc();
    // v1.6.1:アイクモードはキャラがいなくても遊べる
    $("#btn-mode-arcade").disabled = false;
    $("#arc-mode-note").textContent = saved ? (saved.done ? "結果を見る" : `続きから(${A_.isIke(saved) ? "アイク・" : A_.isTeam(saved) ? "チーム戦・" : ""}${A_.stageName(saved.stage, saved)})`) : n < 1 ? "アイクモードで遊べる" : "1人で連戦を勝ち抜く・アイクモード";
  }
  // v1.7.4:アーケードの中の 1対1(キャラ1人以上)/ 3on3(3人以上)/ アイクモード(いつでも)
  function updateArcSubButtons() {
    const n = S.list().filter((c) => !isBanned(c)).length;
    $("#btn-arc-normal").disabled = n < 1;
    $("#arc-normal-note").textContent = n < 1 ? "キャラが1人以上必要" : "1人で11連戦を勝ち抜く";
  }
  // v1.7.0:3on3は、出られるキャラが3人以上いないと選べない
  function updateTTButton() {
    const n = S.list().filter((c) => !isBanned(c)).length;
    $("#btn-mode-ko").disabled = n < KO.SIZE; // v1.9.0
    const peek = (key) => { try { return JSON.parse(global.localStorage.getItem(key) || "null"); } catch (e) { return null; } };
    const ko = peek(KO_KEY), gt = peek(GT_KEY);
    $("#ko-mode-note").textContent = n < KO.SIZE ? `キャラが3人以上必要(いま${n}人)` : ko ? (ko.done ? "結果を見る" : "続きから") : "3人が1人ずつ順番に1対1。勝てばHPそのまま次の相手へ";
    // v2.1.7:チーム戦(3on3)のかわりに連勝チャレンジ
    $("#btn-mode-gauntlet").disabled = n < 1;
    $("#gt-mode-note").textContent = n < 1 ? "キャラが1人以上必要" : gt && !gt.done ? `続きから(${gt.wins || 0}連勝中)` : "HPが0になるまで連戦。何連勝できるか";
  }
  $("#btn-battle-mode").addEventListener("click", openModeMenu);
  $("#btn-mode-back").addEventListener("click", closeModeMenu);
  // v1.6.6:縦向きのバトルでは、スキルの説明はスキルの札をタップすると開く(もう一度タップで閉じる)
  $("#arena").addEventListener("click", (e) => {
    const row = e.target.closest(".fighter-row");
    if (row) row.closest(".fighter").classList.toggle("desc-open");
  });
  // v1.7.4:闘技場 → 1対1 / 3on3 を選ぶ
  $("#btn-mode-arena").addEventListener("click", () => switchModeGroup("arena"));
  $("#btn-arena-1v1").addEventListener("click", () => { if (!modeBusy) { tourMatch = null; goto("apick"); } }); // v2.0.7:先にキャラ選択
  $("#btn-arena-back").addEventListener("click", () => switchModeGroup("main"));
  $("#btn-arcsub-back").addEventListener("click", () => switchModeGroup("main"));
  $("#btn-mode-tour").addEventListener("click", () => {
    if (modeBusy) return;
    tourMatch = null;
    goto(loadTour() ? "tour" : "tsetup");
  });
  // v1.7.4:アーケード → 1対1 / 3on3 / アイクモード を選ぶ(途中のアーケードがあれば、今までどおり続きから)
  $("#btn-mode-arcade").addEventListener("click", () => {
    if (modeBusy) return;
    arcMatch = null;
    if (loadArc()) goto("arcade");
    else switchModeGroup("arcade");
  });
  $$("[data-arc]", titleScreen).forEach((b) => b.addEventListener("click", () => {
    if (modeBusy || b.disabled) return;
    arcMatch = null;
    asetup.mode = b.dataset.arc;
    goto(loadArc() ? "arcade" : "asetup");
  }));
  $("#btn-mode-gauntlet").addEventListener("click", () => { if (!modeBusy) goto("gauntlet"); }); // v2.1.7:チーム戦(3on3)のかわり
  $("#btn-mode-ko").addEventListener("click", () => { if (!modeBusy) goto("ko"); }); // v1.9.0

  // 画面のどこを押しても始まる
  document.addEventListener("click", () => { if (titleScreen.classList.contains("active")) pressStart(); });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && titleScreen.classList.contains("active") && titleScreen.dataset.stage === "press") { e.preventDefault(); pressStart(); }
  });
  // 背景の光の粒
  $("#title-sparks").innerHTML = Array.from({ length: 22 }, (_, i) => {
    const left = (i * 37) % 100, dur = 7 + (i * 5) % 9, delay = -((i * 3.1) % dur), dx = ((i * 13) % 60) - 30, size = 2 + (i % 3);
    return `<i style="left:${left}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s;--dx:${dx}px"></i>`;
  }).join("");
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-goto]");
    if (t) goto(t.dataset.goto);
  });

  // ================= キャラ作成 =================
  const form = $("#create-form");
  $("#color-picker").innerHTML = C.colors.map((c, i) => `
    <label class="swatch" title="${c.name}">
      <input type="radio" name="color" value="${c.name}">
      <span style="--c:${c.hex}"></span><em>${c.name}</em>
    </label>`).join("");
  $("#gender-picker").innerHTML = C.genders.map((g, i) => `
    <label class="choice"><input type="radio" name="gender" value="${g}"><span>${g === "男" ? "♂ 男" : "♀ 女"}</span></label>`).join("");
  $("#race-picker").innerHTML = C.races.map((r, i) => `
    <label class="choice"><input type="radio" name="race" value="${r.name}"><span>${r.name}</span></label>`).join("");
  function updateRaceNote() {
    const r = C.races.find((x) => x.name === form.elements.race.value);
    $("#race-note").textContent = r ? r.note : "";
  }
  form.addEventListener("change", (e) => { if (e.target.name === "race") updateRaceNote(); });
  updateRaceNote();

  // v1.4.1:ランダムで生み出す。自分で入力・選択した項目はそのまま使い、空いている項目だけランダムに決める
  // (前回ランダムで入った項目は、自分で変えていなければ次もランダムに引き直す)
  const randomFilled = new Set();
  const markUser = (e) => { if (e.target.name) randomFilled.delete(e.target.name); };
  form.addEventListener("input", markUser);
  form.addEventListener("change", markUser);
  form.addEventListener("click", (e) => { if (e.target.matches('input[type="radio"]')) randomFilled.delete(e.target.name); });
  // v1.4.3:「ランダムで生み出す」はすべての項目をランダムに、「空欄をランダムで生み出す」(v1.4.3の「一部ランダムで生み出す」を v1.4.4 で改名)は空いている項目だけ
  // v1.4.5:「ランダムで生み出す」は「空欄をランダムで生み出す」と役割がかぶるため削除(空欄が全部なら同じ動き)
  $("#btn-random-part").addEventListener("click", () => randomCreate(true));
  function randomCreate(partial) {
    const fd = new FormData(form);
    const current = {};
    for (const k of ["name", "gender", "race", "kanji", "color", "birthdate"]) {
      const v = String(fd.get(k) ?? "").trim();
      if (partial && v && !randomFilled.has(k)) current[k] = v;
    }
    const r = global.RandomChar.randomInputs(Math.random, current);
    for (const k of ["name", "kanji", "birthdate"]) {
      if (k in current) continue;
      form.elements[k].value = r[k];
      randomFilled.add(k);
    }
    for (const k of ["gender", "race", "color"]) {
      if (k in current) continue;
      $$(`input[name="${k}"]`, form).forEach((x) => { x.checked = x.value === r[k]; });
      randomFilled.add(k);
    }
    updateRaceNote();
    if (form.requestSubmit) form.requestSubmit();
    else form.dispatchEvent(new Event("submit", { cancelable: true }));
  }

  // v1.4.1:レベルアップ演出のON/OFF(OFFは v1.3.4 と同じく結果をすぐ表示)。ブラウザに覚えておく
  const LU_KEY = "arenaBattle.levelUpFx";
  const luToggle = $("#toggle-levelup");
  try { luToggle.checked = global.localStorage.getItem(LU_KEY) !== "off"; } catch (e) { luToggle.checked = true; }
  luToggle.addEventListener("change", () => {
    try { global.localStorage.setItem(LU_KEY, luToggle.checked ? "on" : "off"); } catch (e) { /* 保存できなくても動く */ }
  });

  let lastGenerated = null;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const res = G.normalizeInputs({
      name: fd.get("name"), gender: fd.get("gender"), race: fd.get("race"),
      kanji: fd.get("kanji"), color: fd.get("color"), birthdate: fd.get("birthdate"),
    });
    $$("[data-error]", form).forEach((el) => { el.textContent = (res.errors && res.errors[el.dataset.error]) || ""; });
    if (!res.ok) return;
    // 正規化した値を入力欄に戻す(全角数字などを統一して見せる)
    form.elements.name.value = res.value.name;
    form.elements.kanji.value = res.value.kanji;
    form.elements.birthdate.value = res.value.birthdate;
    lastGenerated = G.generateCharacter(res.value);
    createLv1 = false;
    renderCreated(true);
    if (luToggle.checked) playLevelUp(lastGenerated);
  });
  // v2.0.7:キャラ作成でも、Lv1 の初期値(基礎値)をスイッチで切り替えて確認できる(キャラ一覧と同じスイッチ。ガトー指示)
  let createLv1 = false;
  function renderCreated(reveal) {
    if (!lastGenerated) return;
    const saved = !!S.find(lastGenerated.id);
    const msg = $("#save-message") ? $("#save-message").textContent : "";
    $("#create-result").innerHTML = `<div class="${reveal ? "reveal" : ""}">${UI.charCard(lastGenerated, `
      <div class="card-actions">
        <button type="button" class="btn btn-main" id="btn-save" ${saved ? "disabled" : ""}>${saved ? "保存済み" : "このキャラを保存"}</button>
        <span class="message" id="save-message">${reveal ? "" : UI.esc(msg)}</span>
      </div>`, { lv1Toggle: true, lv1: createLv1, create: true })}</div>`;
  }
  $("#create-result").addEventListener("change", (e) => { if (e.target.classList.contains("lv1-check")) { createLv1 = e.target.checked; renderCreated(false); } });

  // v1.8.4:入力のリセット(名前・性別・種族・漢字・色・生年月日を消し、結果も消す)
  $("#btn-create-reset").addEventListener("click", () => {
    form.reset();
    randomFilled.clear();
    $$("[data-error]", form).forEach((el) => { el.textContent = ""; });
    updateRaceNote();
    lastGenerated = null;
    $("#create-result").innerHTML = `<p class="hint">4つの項目を入力すると、キャラが生まれます。<br>同じ入力からは、いつも同じキャラが生まれます。</p>`;
    listMessage("入力をリセットしました。");
    try { luToggle.checked = global.localStorage.getItem(LU_KEY) !== "off"; } catch (e) { /* そのまま */ }
  });

  // v1.8.6:キャラ作成の「詳しい内部データ」(v1.8.4)は削除(ガトー指示)。キャラが生まれるしくみは別のPDF資料「キャラ生成の内部データ」にまとめた。
  //   generator.js の trace(どう決まったか)はそのまま残してある

  // ================= レベルアップ演出(v1.4.0) =================
  // Lv1 → Lv20(ラグズはLv10)。上がった能力を1つずつ「+N ▲」で見せる。タップで飛ばす/閉じる
  let luRun = 0;
  async function playLevelUp(char) {
    const ov = $("#levelup");
    const from = char.statsLv1;
    const to = char.statsHuman || char.stats;
    if (!from) return;
    const run = ++luRun;
    let skip = reduceMotion();
    let wake = null; // タップしたら、待っている途中でもすぐ飛ばす(v1.4.1)
    const wait = async (ms) => {
      if (!skip) await new Promise((r) => { wake = r; setTimeout(r, ms); });
      return run === luRun;
    };
    $("#lu-name").textContent = char.name;
    $("#lu-class").textContent = char.className;
    $(".lu-banner", ov).textContent = "LEVEL UP!"; // v1.6.0:アーケードのクラスチェンジで書きかえるため
    const lvEl = $("#lu-lv");
    lvEl.textContent = 1;
    $("#lu-stats").innerHTML = DB.STAT_KEYS.map((k) =>
      `<div class="lu-stat" data-k="${k}"><span class="k">${DB.STAT_LABELS[k]}</span><span class="v">${from[k]}</span><span class="up">+${to[k] - from[k]}</span></div>`).join("");
    $("#lu-hint").textContent = "タップで飛ばす";
    ov.dataset.done = "0";
    ov.hidden = false;
    ov.onclick = () => { if (ov.dataset.done === "1") { ov.hidden = true; luRun++; } else { skip = true; if (wake) wake(); } };
    if (!(await wait(700))) return;
    // レベルの数字を数え上げる
    for (let lv = 2; lv <= char.level; lv++) {
      lvEl.textContent = lv;
      if (!skip) { lvEl.classList.remove("bump"); void lvEl.offsetWidth; lvEl.classList.add("bump"); }
      if (!(await wait(45))) return;
    }
    if (!(await wait(400))) return;
    // 上がった能力を1つずつ
    for (const k of DB.STAT_KEYS) {
      if (to[k] <= from[k]) continue;
      const row = $(`.lu-stat[data-k="${k}"]`, ov);
      $(".v", row).textContent = to[k];
      row.classList.add("got");
      if (!(await wait(330))) return;
    }
    ov.dataset.done = "1";
    $("#lu-hint").textContent = "タップで閉じる";
  }
  $("#create-result").addEventListener("click", (e) => {
    if (e.target.id !== "btn-save" || !lastGenerated) return;
    const r = S.save(lastGenerated);
    e.target.disabled = true;
    e.target.textContent = "保存済み";
    $("#save-message").textContent = r === "saved" ? "保存しました。キャラ一覧・バトルで使えます。" : "このキャラはすでに保存されています。";
  });

  // ================= v1.9.5:データ集「状態異常」 =================
  // ガトー指示「データ集に状態異常の項目を追加」。かかる原因・効果・続く長さ・防ぎ方。数値は config.js から、かける武器は武器のデータから
  // v2.0.8:データ集「アイテム」(アーケードの道具・装備品・敵の持ち物。ガトー指示)。中身は arcade.js の表から作る
  function itemDataHtml() {
    const A = global.Arcade;
    if (!A) return "";
    const WHO = { laguz: "ラグズ", beorc: "ベオク", caster: "炎特化の魔道士・クレリック・神官", knight: "騎馬系・アーマー系・ソルジャー系" };
    const kindOf = (x) => (x.gear ? kindOf(A.GEAR[x.gear]) : x.kind === "equip" ? "装備" : x.kind === "dope" || x.stat ? "すぐ使う" : x.kind === "stone" || x.stone ? "化身の石" : x.uses || x.holy ? `使う(${x.uses || x.holy}回分)` : "使う");
    const whoOf = (x) => (x.gear ? whoOf(A.GEAR[x.gear]) : WHO[x.who] || "だれでも");
    const desc = (x) => String(x.gear ? A.GEAR[x.gear].desc : x.desc || "").replace(/^(ラグズ|ベオク|炎特化の魔道士・クレリック・神官|騎馬系・アーマー系・ソルジャー系)専用。/, "");
    const table = (title, note, list) => `<h4 class="sub">${title}</h4>${note ? `<p class="data-note">${note}</p>` : ""}<div class="data-scroll"><table class="data-table item-table"><thead><tr><th class="l">名前</th><th>種類</th><th class="l">使える</th><th class="l">効果</th></tr></thead><tbody>
      ${list.map((x) => `<tr><td class="l"><b>${UI.esc(x.name)}</b></td><td>${UI.esc(kindOf(x))}</td><td class="l">${UI.esc(whoOf(x))}</td><td class="l eff">${UI.esc(desc(x))}</td></tr>`).join("")}</tbody></table></div>`; // v2.0.9:効果は折り返す(武器の表と同じ eff)
    const start = A.START_ITEMS.map((id) => ({ ...A.ITEMS[id], who: "laguz", kind: id === "statue" ? "dope" : undefined }));
    const shop = A.LAGUZ_SHOP.map((id) => ({ ...A.SHOP_ITEMS[id], who: "laguz" }));
    const mage = A.MAGE_SHOP.map((id) => A.GEAR[id]);
    const drops = Object.values(A.GEAR).filter((g) => g.drop);
    return `<h3>アイテム<small>アーケード1対1</small></h3>
      <p class="data-note">アーケード1対1で手に入るアイテムです。装備品は持ち物に入り、バトル準備の「アイテム」で1つだけ装備できます。「使う」の道具は、バトル準備で使う試合を選びます(試合を始めると1回減ります)。</p>
      ${table("アーケードの始まり(ラグズ)", "2つから1つ選びます。", start)}
      ${table("道具屋(ラグズ)", `${A.SHOP.STAGE}体目を倒したあと(21戦版は${A.LONG.SHOP}体目のあとも)。1つもらえます。持っている装備品は並びません。`, shop)}
      ${table("店の道具(炎特化の魔道士・クレリック・神官)", "武器屋で、武器とは別に1つもらえます。だれでも使えます。", mage)}
      ${table("敵の持ち物", `ボス以外の敵が${A.DROP.percent}%で1つ持っています(自分が使えるものから。装備品は敵も装備していることがあります)。倒すと必ず手に入ります。バトル準備では敵の欄に小豆色で出ます。`, drops)}`;
  }
  function ailmentHtml() {
    const pct = C.statusEffect.percent, turns = C.statusEffect.turns, teamTurns = (C.team && C.team.statusTurns) || turns;
    const ws = (name) => Object.values(DB.weapons).filter((w) => w.status === name && !w.hidden && !w.exclusive).map((w) => w.name);
    const mark = (n, k, bg, fg) => `<span class="ail-mark" style="background:${bg};color:${fg}">${k}</span><b>${UI.esc(n)}</b>`;
    const rows = [
      [mark("ポイズン", "毒", "#8a3cc8", "#e8c8ff"), `武器:${ws("ポイズン").join("・")}`, `ラウンドの終わりに最大HPの${pct.ポイズン}%のダメージ`, `${turns}ラウンド(チーム戦は${teamTurns})。かかっているときに当てられると延びる`],
      [mark("燃焼", "炎", "#e0601c", "#ffe0b0"), `武器:${ws("燃焼").join("・")}`, `ラウンドの終わりに最大HPの${pct.燃焼}%のダメージ`, `${turns}ラウンド(チーム戦は${teamTurns})。かかっているときに当てられると延びる`],
      [mark("睡眠", "眠", "#3a62d0", "#d0e0ff"), `スキル『狙撃』(技÷${C.sleep.chanceDiv}%)・兵種スキル『杖』`, "攻撃できない・回避0", `${C.sleep.turns}ラウンド`],
      [mark("麻痺", "麻", "#c8a010", "#fff6b0"), "スキル『衝撃』(幸運%)・『咆哮』・兵種スキル『杖』・武器(トロン・大剣。技%)", "すべてのスキル(武器スキル・兵種スキルも)が働かない", "かかったラウンドの終わりまで(ラウンドの終わりの『杖』でかかったときは次のラウンドの終わりまで)"],
      [mark("混乱", "混", "#d04a90", "#ffd0ea"), "兵種スキル『杖』", `攻撃のたびに${C.staff.confusePercent}%で、相手に与えるはずのダメージを自分が受ける`, `${C.staff.confuseTurns}ラウンド(かかったラウンドは数えない)`],
      [mark("沈黙", "沈", "#5a6070", "#e0e4ec"), "兵種スキル『杖』(魔法の武器を持つ相手だけ)", "魔法の武器で攻撃できない", `${C.staff.silenceTurns}ラウンド(かかったラウンドは数えない)`],
    ];
    const downs = [
      ["速さダウン", "手斧・手槍など(ダメージを与えると)", "速さ-1。重なる"],
      ["能力ダウン", "長弓・蛇毒のナイフ・バルフレチェ(当てると)", "HP・体格以外の能力がランダムに下がる。重なる"],
      ["命中ダウン", "ライト・シャイン(当てると)", "命中-5。重なる"],
      ["咆哮", "スキル『咆哮』(ラウンドの始めに技%)", `相手の力・魔力・速さ-${C.roar.amount}(${C.roar.maxStacks}回まで重なる)。麻痺もする`],
    ];
    return `<h3>状態異常<small>${rows.length}種類</small></h3>
      <p class="data-note">状態異常は、戦闘アニメでは情報の窓のすぐ上の札(状態異常ごとの色)で分かります。『地の祝福』を持つキャラはポイズン・燃焼・睡眠・麻痺を受けず、下がった能力もラウンドの始めに戻ります。兵種スキル『杖』は状態異常を治すこともあります。</p>
      <div class="data-scroll"><table class="data-table ail-table"><thead><tr><th class="l">状態異常</th><th class="l">かかる原因</th><th class="l">効果</th><th class="l">続く長さ</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td class="l ail-name">${r[0]}</td><td class="l">${UI.esc(r[1])}</td><td class="l">${UI.esc(r[2])}</td><td class="l">${UI.esc(r[3])}</td></tr>`).join("")}
      </tbody></table></div>
      <h4 class="sub">能力ダウン(戦闘のあいだずっと。『安定』を持つキャラは受けない)</h4>
      <div class="data-scroll"><table class="data-table ail-table"><thead><tr><th class="l">種類</th><th class="l">原因</th><th class="l">効果</th></tr></thead><tbody>
      ${downs.map((r) => `<tr><td class="l"><b>${UI.esc(r[0])}</b></td><td class="l">${UI.esc(r[1])}</td><td class="l">${UI.esc(r[2])}</td></tr>`).join("")}
      </tbody></table></div>`;
  }

  // ================= v1.9.5:戦績(キャラ一覧の「くわしく」の戦績ページ) =================
  // ガトー指示:「くわしくの欄に戦績ページを追加。X勝、Y敗(FE恒例の勝敗)、最大ダメージ、奥義発動回数、スキル採用率ベスト10(2回目の指示でベスト5)、アーケードの実績」
  //   記録するのは、キャラ一覧に保存したキャラが戦った1対1の試合(闘技場の1対1・勝ち抜き戦・トーナメント・アーケードの1対1。おまかせも)。
  //   チーム戦(3on3)は1ラウンドずつの戦いで勝ち負けがないので入れない。N本先取は1試合ずつ数える。
  //   最大ダメージ = 1撃で出したダメージ(相手の残りHPより多くても、計算のダメージ)。奥義 = 奥義の札(黄色)のスキルが発動した回数。
  //   スキル採用率 = 試合で持っていたスキル(抽選・選択・持ち越し・2つ目。武器スキル・兵種スキルは入れない)÷試合数。
  //   アーケード:挑戦回数・最高で何体目まで倒したか・10体目クリア・EXTRA(イナ)・EXTRA PLUS(アイク)を倒した回数と★。
  //   保存は localStorage(arenaBattle.records)。この版から記録を始める(前の対戦は入らない)
  const REC_KEY = "arenaBattle.records";
  let recCache = null;
  function recAll() {
    if (recCache) return recCache;
    try { recCache = JSON.parse(global.localStorage.getItem(REC_KEY) || "{}") || {}; } catch (e) { recCache = {}; }
    return recCache;
  }
  function recSave() { try { global.localStorage.setItem(REC_KEY, JSON.stringify(recAll())); } catch (e) { /* 保存できなくても動く */ } }
  function recOf(id, make) {
    const all = recAll();
    if (!all[id] && make) all[id] = { win: 0, lose: 0, draw: 0, maxDmg: 0, ougi: 0, ougiBy: {}, skills: {}, arc: { plays: 0, best: 0, clear: 0, extra: 0, plus: 0 } };
    return all[id] || null;
  }
  // 1試合ぶん。winner は "left"/"right"/"draw"
  function recMatch(L, R, sim, winner) {
    if (!sim || !sim.events) return;
    let changed = false;
    for (const [u, side] of [[L, "left"], [R, "right"]]) {
      const id = u.char && u.char.id;
      if (!id || u.char.generated || u.char.enemy || u.char.ike || !S.find(id)) continue;
      const r = recOf(id, true);
      if (winner === "draw") r.draw++; else if (winner === side) r.win++; else r.lose++;
      for (const e of sim.events) {
        if (e.type === "hit" && e.actor === side && e.damage > r.maxDmg) { r.maxDmg = e.damage; }
        if (e.type === "skill" && e.actor === side && e.ougi) { r.ougi++; r.ougiBy[e.skill] = (r.ougiBy[e.skill] || 0) + 1; }
      }
      for (const n of new Set([u.skill, ...(u.extraSkills || [])].filter(Boolean))) r.skills[n] = (r.skills[n] || 0) + 1;
      changed = true;
    }
    if (changed) recSave();
  }
  function recArcStart(ids, team) {
    for (const id of ids) { const r = recOf(id, true); r.arc.plays++; if (team) r.arc.team = (r.arc.team || 0) + 1; }
    recSave();
  }
  // v2.0.4:long(21戦版)の12体目からは、21戦版の記録(longBest・アイク・ヴォルグラン)に数える
  function recArcWin(ids, stage, team, long) {
    for (const id of ids) {
      if (!S.find(id)) continue;
      const r = recOf(id, true);
      if (long && stage > A_.EXTRA) {
        r.arc.longBest = Math.max(r.arc.longBest || 0, stage);
        if (stage === A_.LONG.IKE) r.arc.plus++;
        if (stage === A_.LONG.BOSS) r.arc.final = (r.arc.final || 0) + 1;
        continue;
      }
      r.arc.best = Math.max(r.arc.best, stage);
      if (stage === A_.STAR_STAGE) r.arc.clear++;
      if (stage === A_.EXTRA) r.arc.extra++;
      if (A_.PLUS && stage === A_.PLUS.STAGE) r.arc.plus++;
    }
    recSave();
  }
  // 戦績ページの中身
  // v2.0.7:アーケード(1対1)をクリアしたときのステータス・スキル・持っていた武器
  function arcRecordHtml(c) {
    const r = c.arcRecord;
    if (!r) return `<div class="card rec-card">${UI.fighterHeader(c, {})}<p class="muted">まだアーケード(1対1)をクリアしていません。イナを倒すと、そのときのステータス・スキル・武器がここに残ります(★が多いときの記録)。</p></div>`;
    const snap = { ...c, className: r.className, level: r.level, stats: r.stats, statsHuman: r.statsHuman || c.statsHuman, weapons: r.weapons, marks: r.marks || {} };
    const g = r.equip && A_.GEAR[r.equip];
    const d = r.at ? new Date(r.at) : null;
    const when = d && !isNaN(d) ? `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}` : "";
    return `<article class="panel char-card arc-record">
      <div class="char-head big">${UI.charIcon(snap, "large")}<div>
        <div class="char-name">${UI.esc(c.name)}${UI.genderMark(c)}</div>
        <div class="char-class gold">${UI.esc(r.className)} Lv${r.level}</div>
        <div class="char-meta">アーケード${r.long ? "21戦" : "11戦"}をクリアしたとき <i class="arc-mark${r.stars >= 3 ? " arc-plus" : " arc-full"}">${"★".repeat(r.stars)}</i>${when ? ` ・ ${when}` : ""}</div>
      </div></div>
      ${UI.statTable(snap)}
      <h4 class="sub">スキル</h4><div class="arc-rec-skills">${r.skills.length ? r.skills.map((n) => UI.skillChip(n, false)).join("") : '<span class="muted">なし</span>'}</div>
      ${g ? `<h4 class="sub">装備品</h4><p class="arc-item-desc"><b>${UI.esc(g.name)}</b> ${UI.esc(g.desc)}</p>` : ""}
      <h4 class="sub">持っていた武器</h4>${UI.weaponCards(snap)}
    </article>`;
  }
  function recordHtml(c) {
    const r = recOf(c.id, false) || { win: 0, lose: 0, draw: 0, maxDmg: 0, ougi: 0, ougiBy: {}, skills: {}, arc: { plays: 0, best: 0, clear: 0, extra: 0, plus: 0 } };
    const games = r.win + r.lose + r.draw;
    const pct = (n) => (games ? Math.round((n / games) * 100) : 0);
    const skills = Object.entries(r.skills).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ja")).slice(0, 5);
    const ougiBy = Object.entries(r.ougiBy || {}).sort((a, b) => b[1] - a[1]).map(([n, k]) => `${UI.esc(n)} ${k}回`).join("・");
    const stars = c.arcade ? UI.arcadeMark(c) : '<span class="muted">なし</span>';
    const a = r.arc;
    const bestText = !a.best ? "―" : a.best >= A_.PLUS.STAGE ? "EXTRA PLUS(アイク)まで" : a.best >= A_.EXTRA ? "EXTRA(イナ)まで" : `${a.best}体目まで`;
    return `<div class="rec-page">
      <div class="rec-wl"><span class="rec-win"><b>${r.win}</b>勝</span><span class="rec-lose"><b>${r.lose}</b>敗</span>${r.draw ? `<span class="rec-draw"><b>${r.draw}</b>分</span>` : ""}<small>${games ? `勝率 ${pct(r.win)}%(${games}試合)` : "まだ試合がありません"}</small></div>
      <dl class="rec-list">
        <dt>最大ダメージ</dt><dd><b>${r.maxDmg}</b></dd>
        <dt>奥義発動回数</dt><dd><b>${r.ougi}</b>回${ougiBy ? `<small>(${ougiBy})</small>` : ""}</dd>
      </dl>
      <h4 class="sub rec-h">スキル採用率ベスト5</h4>
      ${skills.length ? `<ol class="rec-skills">${skills.map(([n, k]) => `<li>${UI.skillChip(n, false)}<span class="rec-bar"><i style="width:${pct(k)}%"></i></span><b>${pct(k)}%</b><small>${k}試合</small></li>`).join("")}</ol>` : '<p class="muted rec-none">まだ試合がありません</p>'}
      <h4 class="sub rec-h">アーケードの実績</h4>
      <dl class="rec-list">
        <dt>★</dt><dd>${stars}</dd>
        <dt>挑戦</dt><dd><b>${a.plays}</b>回${a.team ? `<small>(うちチーム戦 ${a.team}回)</small>` : ""}</dd>
        <dt>最高記録</dt><dd>${bestText}</dd>
        <dt>10体目クリア</dt><dd><b>${a.clear}</b>回</dd>
        <dt>EXTRA(イナ)</dt><dd><b>${a.extra}</b>回</dd>
        <dt>EXTRA PLUS(アイク)</dt><dd><b>${a.plus}</b>回</dd>
        <dt>21戦版の最高記録</dt><dd>${!a.longBest ? "―" : a.longBest >= A_.LONG.BOSS ? "FINAL(ヴォルグラン)まで" : `${a.longBest}体目まで`}</dd>
        <dt>21戦版 制覇(ヴォルグラン)</dt><dd><b>${a.final || 0}</b>回</dd>
      </dl>
      <h4 class="sub rec-h">連勝チャレンジ</h4>
      <dl class="rec-list"><dt>最高記録</dt><dd><b>${gtBest(c.id)}</b>連勝</dd><dt>挑戦</dt><dd><b>${(gtBestAll()[c.id] || {}).plays || 0}</b>回</dd></dl>
      <p class="muted rec-note">記録は v1.9.5 から。1対1の試合(闘技場・勝ち抜き戦・トーナメント・アーケード)を1試合ずつ数えます(チーム戦(3on3)は入りません)。</p></div>`;
  }
  let listTab = "status"; // くわしくのページ:"status"(能力値)/"record"(戦績)

  // ================= キャラ一覧(左:リスト / 右:詳細) =================
  // 剣士(男)の戦闘アニメの見た目(新/旧)。キャラ一覧の「くわしく」でキャラごとに切りかえ(ガトー指示)。
  //   旧 = v1.9.6 までの剣士(短髪・鉢巻・青い服)と その動き(流星・追撃の必殺だけ新しい動き)。ブラウザに覚えておく(キャラのデータは変えない)
  const OLDSW_KEY = "arenaBattle.animOldSword";
  let oldSwordIds = {};
  try { const v = JSON.parse(global.localStorage.getItem(OLDSW_KEY) || "{}"); oldSwordIds = v && typeof v === "object" ? v : {}; } catch (e) { oldSwordIds = {}; }
  const isOldSword = (id) => !!(id && oldSwordIds[id]);
  function setOldSword(id, on) {
    if (on) oldSwordIds[id] = 1; else delete oldSwordIds[id];
    try { global.localStorage.setItem(OLDSW_KEY, JSON.stringify(oldSwordIds)); } catch (e) { /* 保存できなくても動く */ }
  }
  const isSwordM = (c) => /剣士|ソードマスター/.test(c.className || "") && c.gender === "男";
  function oldSwordRow(c) {
    if (!isSwordM(c)) return "";
    const old = isOldSword(c.id);
    const b = (v, t) => `<button type="button" class="bo-btn${old === v ? " on" : ""}" data-oldsword="${v ? 1 : 0}" aria-pressed="${old === v}">${t}</button>`;
    return `<div class="bo-row oldsword-row" role="group" aria-label="戦闘アニメの見た目"><span class="bo-label">戦闘アニメの見た目</span>${b(false, "新")}${b(true, "旧")}</div>`;
  }
  let selectedId = null;
  // v1.4.3:並び順。"new"=新着(保存した順・これまでと同じ)/"class"=クラス順/"c:職業名"=そのクラスだけ
  let listSort = "new";
  let listLv1 = false; // v1.9.0:くわしくの Lv1(基礎値)表示
  const classOrder = DB.classes.map((c) => c.name);
  // v1.8.6:アーケード・トーナメントのキャラ選択でも使う(key を渡す)。名前順・★順を追加
  // v1.9.0:昇順・降順(降順は並びを逆にする)。dir は "asc" / "desc"
  let listDir = "asc";
  function sortedChars(all, key = listSort, dir) {
    const out = sortedChars0(all, key);
    return dir === "desc" ? out.slice().reverse() : out;
  }
  function sortedChars0(all, key) {
    if (key === "name") return all.slice().sort((a, b) => a.name.localeCompare(b.name, "ja"));
    if (key === "star") return all.map((c, i) => ({ c, i })).sort((a, b) => (b.c.arcade || 0) - (a.c.arcade || 0) || a.i - b.i).map((x) => x.c);
    if (key === "class") {
      return all.map((c, i) => ({ c, i })).sort((a, b) => {
        const ca = classOrder.indexOf(a.c.className), cb = classOrder.indexOf(b.c.className);
        return ca !== cb ? ca - cb : a.i - b.i;
      }).map((x) => x.c);
    }
    if (key.startsWith("c:")) return all.filter((c) => c.className === key.slice(2));
    // v2.0.3:占いの館の「占っていない順」(まだマイスキルがないキャラが先。同じなら新着の順)
    if (key === "ys0") { const has = (c) => !!(global.YourSkill && global.YourSkill.ofChar(c)); return all.map((c, i) => ({ c, i })).sort((a, b) => has(a.c) - has(b.c) || a.i - b.i).map((x) => x.c); }
    return all;
  }
  // 並び順の選択肢を作り、使える並び順を返す(クラス指定のクラスがいなくなったら新着に)
  function sortOptionsHtml(all, key, ys = false) {   // ys:占いの館(「占っていない順」も出す。v2.0.3)
    const classes = classOrder.filter((n) => all.some((c) => c.className === n));
    const ok = key.startsWith("c:") ? classes.includes(key.slice(2)) : ["new", "class", "name", "star", ...(ys ? ["ys0"] : [])].includes(key);
    return { key: ok ? key : "new", html: `<option value="new">新着</option><option value="class">クラス順</option><option value="name">名前順</option><option value="star">★(アーケード)順</option>${ys ? `<option value="ys0">占っていない順</option>` : ""}`
      + (classes.length ? `<optgroup label="クラス指定">${classes.map((n) => `<option value="c:${UI.esc(n)}">${UI.esc(n)}(${all.filter((c) => c.className === n).length})</option>`).join("")}</optgroup>` : "") };
  }
  function renderSortOptions(all) {
    const sel = $("#list-sort");
    const o = sortOptionsHtml(all, listSort);
    listSort = o.key;
    sel.innerHTML = o.html;
    sel.value = listSort;
  }
  // v1.8.6:アーケード・トーナメントのキャラ選択の並び順(ガトー指示)
  // v1.9.0:昇順・降順のボタン
  function sortDirSync(id, dir) {
    const b = $(id);
    if (!b) return;
    b.textContent = dir === "desc" ? "降順 ▼" : "昇順 ▲";
    b.setAttribute("aria-label", dir === "desc" ? "降順(押すと昇順)" : "昇順(押すと降順)");
  }
  function pickSort(selId, all, key) {
    const sel = $(selId);
    sortDirSync(selId === "#as-sort" ? "#as-dir" : "#ts-dir", selId === "#as-sort" ? asetup.dir : tsetup.dir);
    const o = sortOptionsHtml(all, key);
    if (sel) { sel.innerHTML = o.html; sel.value = o.key; }
    return o.key;
  }
  // v2.0.3:占いの館のキャラ選択でも同じ並び順を使う(js/fortune.js)
  global.CharSort = { options: (all, key) => sortOptionsHtml(all, key, true), sort: (all, key, dir) => sortedChars(all, key, dir) };
  function renderList() {
    const all = S.list();
    renderSortOptions(all);
    const chars = sortedChars(all, listSort, listDir);
    sortDirSync("#list-dir", listDir);
    if (!chars.some((c) => c.id === selectedId)) selectedId = chars.length ? chars[0].id : null;
    $("#list-count").textContent = `保存しているキャラ:${all.length}体${chars.length !== all.length ? `(表示:${chars.length}体)` : ""}`;
    $("#char-list").innerHTML = chars.length
      ? chars.map((c) => `<li data-id="${UI.esc(c.id)}" class="${c.id === selectedId ? "selected" : ""}" tabindex="0">
          ${UI.charIcon(c, "small")}
          <div class="li-text"><div class="li-name">${UI.esc(c.name)}${UI.genderMark(c)}</div>
          <div class="li-sub">${UI.esc(c.className)}</div></div>
        </li>`).join("")
      : `<li class="empty">まだキャラがいません。<button type="button" class="link-btn" data-goto="create">キャラ作成</button>から作ってみましょう。</li>`;
    const sel = chars.find((c) => c.id === selectedId);
    // v1.8.4:そのキャラで闘技場(1対1)・アーケード(1対1)へ行けるボタン。スマホ縦では、下の能力値パネルの「くわしく」でこの詳細が開く(閉じるボタンつき)
    const go = sel && !isBanned(sel) ? `<button type="button" class="btn btn-main" data-golist="arena">このキャラで闘技場(1対1)</button><button type="button" class="btn btn-main" data-golist="arcade">このキャラでアーケード(1対1)</button>` : "";
    $("#char-detail").innerHTML = sel
      ? `<button type="button" class="btn pk-detail-close">✕ 閉じる</button>${detailTabs()}${oldSwordRow(sel)}${listTab === "record" ? `<div class="card rec-card">${UI.fighterHeader(sel, {})}${recordHtml(sel)}</div>` : listTab === "arcade" ? arcRecordHtml(sel) : UI.charCard(sel, "", { lv1Toggle: true, lv1: listLv1 })}<div class="card-actions list-go">${go}</div><div class="card-actions"><button type="button" class="btn btn-danger" id="btn-delete" data-id="${UI.esc(sel.id)}">このキャラを削除</button></div>`
      : "";
    pkRefresh();
  }
  // v1.9.5:くわしくのページの切りかえ(能力値/戦績)
  function detailTabs() {
    const b = (k, t) => `<button type="button" class="bo-btn${listTab === k ? " on" : ""}" data-listtab="${k}" aria-pressed="${listTab === k}">${t}</button>`;
    return `<div class="bo-row detail-tabs" role="group" aria-label="くわしくのページ">${b("status", "能力値")}${b("record", "戦績")}${b("arcade", "アーケード")}</div>`;
  }
  // v1.8.4:キャラ作成の画面にも書き出し・読み込みがあるので、メッセージは両方の画面に出す
  function listMessage(text) {
    for (const m of [$("#list-message"), $("#create-message")]) {
      if (!m) continue;
      m.textContent = text;
      m.hidden = !text;
    }
  }
  $("#list-sort").addEventListener("change", (e) => { listSort = e.target.value; renderList(); });
  // v1.9.0:くわしく(キャラの詳細)で、レベル1の基礎値に切り替える
  $("#char-detail").addEventListener("change", (e) => { if (e.target.classList.contains("lv1-check")) { listLv1 = e.target.checked; renderList(); } });
  $("#list-dir").addEventListener("click", () => { listDir = listDir === "desc" ? "asc" : "desc"; renderList(); }); // v1.9.0
  $("#char-list").addEventListener("click", (e) => {
    const li = e.target.closest("li[data-id]");
    if (!li) return;
    selectedId = li.dataset.id;
    renderList();
  });
  $("#char-list").addEventListener("keydown", (e) => {
    const li = e.target.closest("li[data-id]");
    if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); selectedId = li.dataset.id; renderList(); }
  });
  $("#char-detail").addEventListener("click", (e) => {
    const ob = e.target.closest("[data-oldsword]");
    if (ob) { setOldSword(selectedId, ob.dataset.oldsword === "1"); renderList(); return; }
    const tb = e.target.closest("[data-listtab]"); // v1.9.5
    if (tb) { listTab = tb.dataset.listtab; renderList(); return; }
    const go = e.target.closest("[data-golist]");
    if (go) { goFromList(go.dataset.golist, selectedId); return; }
    const btn = e.target.closest("#btn-delete");
    if (!btn) return;
    if (btn.dataset.confirm !== "1") { // 1回目は確認
      btn.dataset.confirm = "1";
      btn.textContent = "本当に削除する?(もう一度押す)";
      return;
    }
    const c = S.find(btn.dataset.id);
    S.remove(btn.dataset.id);
    listMessage(`${c ? c.name : "キャラ"}を削除しました。`);
    renderList();
  });
  // v1.8.4:キャラ作成の右上の「キャラ書き出し」もキャラ一覧の「書き出し」と同じ
  $("#btn-export-c").addEventListener("click", () => $("#btn-export").click());
  $("#btn-export").addEventListener("click", () => {
    if (!S.list().length) { listMessage("書き出すキャラがいません。"); return; }
    exportFile();
    listMessage("書き出しました(ダウンロードフォルダを確認してください)。");
  });
  function exportFile() {
    const blob = new Blob([S.exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    const d = new Date();
    a.href = URL.createObjectURL(blob);
    // v1.9.5:ファイル名に日付と時刻(時・分・秒)を数字で入れる(ガトー指示)。例:arena-characters-20261205-235812.json
    const p2 = (n) => String(n).padStart(2, "0");
    a.download = `arena-characters-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // v1.4.3:キャラを作って書き出しをしていないまま、キャラ一覧から「タイトルへ戻る」を押したら確認する
  const warnBox = $("#export-warn");
  $("#nav-home").addEventListener("click", (e) => {
    // v1.8.4:キャラ作成の画面から戻るときも同じ確認(ガトー指示)
    if (!($("#screen-list").classList.contains("active") || $("#screen-create").classList.contains("active")) || !S.hasUnexported()) return;
    e.stopPropagation(); // タイトルへはまだ戻らない
    warnBox.hidden = false;
  }, true);
  warnBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-warn]");
    if (!b && e.target !== warnBox) return;
    const act = b ? b.dataset.warn : "cancel";
    warnBox.hidden = true;
    if (act === "export") exportFile();
    if (act === "export" || act === "skip") goto("title");
  });
  // v1.4.5:読み込む前に、ファイルの中のキャラを「新しいキャラ」「登録済み」に分けて見せる。
  // 登録済みかどうかはキャラのID(入力から決まる)と、入力(名前・性別・種族・漢字・色・生年月日)で判定。
  // 新しいキャラだけにチェックが入っていて、外すと読み込まない
  const importBox = $("#import-check");
  let importText = null;
  // v1.8.4:キャラ作成の右上の「キャラ読み込み」(#input-import-c)も同じ
  const onImportFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      e.target.value = "";
      let plan;
      try {
        plan = S.importPlan(reader.result);
      } catch (err) {
        listMessage("読み込みに失敗しました:ファイルの形式が正しくありません。");
        return;
      }
      importText = reader.result;
      showImportPlan(plan);
    };
    reader.readAsText(file);
  };
  $("#input-import").addEventListener("change", onImportFile);
  $("#input-import-c").addEventListener("change", onImportFile);
  function showImportPlan(plan) {
    const fresh = plan.items.filter((x) => x.state === "new").length;
    const cnt = (st) => plan.items.filter((x) => x.state === st).length;
    const other = cnt("dup") + cnt("invalid");
    $("#import-summary").textContent = `ファイルのキャラ:${plan.items.length}体(新しいキャラ ${fresh}体・登録済み ${cnt("exists")}体${other ? `・重複など ${other}体` : ""})`;
    const label = { new: "新しいキャラ", exists: "登録済み", dup: "ファイル内で重複", invalid: "形式違い" };
    $("#import-items").innerHTML = plan.items.map((x, i) => `<li class="imp-${x.state}">
        <label><input type="checkbox" data-i="${i}" ${x.state === "new" ? "checked" : "disabled"}>
        <span class="imp-name">${UI.esc(x.name)}<small>${UI.esc(x.className)}</small></span>
        <span class="imp-state">${label[x.state]}</span></label></li>`).join("");
    updateImportButton();
    importBox.hidden = false;
  }
  function updateImportButton() {
    const n = $$('#import-items input:checked').length;
    const b = $("#import-ok");
    b.textContent = `${n}体を読み込む`;
    b.disabled = n === 0;
  }
  $("#import-items").addEventListener("change", updateImportButton);
  importBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-imp]");
    if (!b && e.target !== importBox) return;
    if (b && b.disabled) return;
    const act = b ? b.dataset.imp : "cancel";
    importBox.hidden = true;
    if (act !== "ok" || importText == null) { importText = null; return; }
    const pick = $$('#import-items input:checked').map((x) => Number(x.dataset.i));
    try {
      const r = S.importJson(importText, pick);
      listMessage(`${r.added}体を新しく読み込みました。${r.skipped ? `(${r.skipped}体は登録済み・選ばなかった等のため読み込んでいません)` : ""}`);
    } catch (err) {
      listMessage("読み込みに失敗しました:ファイルの形式が正しくありません。");
    }
    importText = null;
    renderList();
  });

  // ================= v2.0.7:闘技場(1対1)のキャラ選択 =================
  // 誰が戦うかを先に決める画面(並び順で探しやすく)。スキルの設定(抽選・選択・2つ)と選ぶスキル、何本先取もここで。そのあと今までのバトル準備へ
  const apick = { slot: "left", sort: "new", dir: "asc" };
  function apSideInit(side, idx) {
    const chars = eligibleChars();
    const p = prep[side];
    if (p && (p.gen || (!p.arc && !p.ko && S.find(p.charId) && !isBanned(S.find(p.charId))))) return;
    const c = chars[Math.min(idx, chars.length - 1)];
    prep[side] = c ? { charId: c.id, weaponId: c.weapons[0], bio: null, view: "human" } : null;
  }
  // v2.0.8:スマホで重かったので、描くあいだはキャラの一覧を1回だけ読む(S.find は毎回 localStorage を読み直して直す処理が走る)
  let apCache = null;
  const apChar = (side) => (prep[side] ? prep[side].gen || (apCache ? apCache.get(prep[side].charId) || null : S.find(prep[side].charId)) : null);
  function renderAPick() {
    const chars = eligibleChars();
    apCache = new Map(chars.map((c) => [c.id, c]));
    try { renderAPick0(chars); } finally { apCache = null; }
    pkRefresh(); // v2.0.8:スマホ縦は、押したキャラの能力値を画面の下に(キャラ一覧・アーケードと同じ)
  }
  function renderAPick0(chars) {
    tourMatch = null; arcMatch = null; koMatch = null;
    apSideInit("left", 0); apSideInit("right", 1);
    const slot = (side) => {
      const c = apChar(side);
      return `<button type="button" class="ap-slot${apick.slot === side ? " on" : ""}" data-apslot="${side}" aria-pressed="${apick.slot === side}">
        <span class="ap-k">${side === "left" ? "1P" : "2P"}</span>${c ? `${UI.charIcon(c, "small")}<span class="li-text ap-text"><span class="li-name">${UI.esc(c.name)}${UI.genderOnly(c)}</span><span class="li-sub">${UI.esc(c.className)}${prep[side].gen ? " ※ランダム" : ""}</span></span>` : '<span class="muted">未選択</span>'}</button>`;
    };
    $("#ap-slots").innerHTML = `${slot("left")}<b class="tn-v">VS</b>${slot("right")}`;
    $("#ap-target").innerHTML = `<b>${apick.slot === "left" ? "1P" : "2P"}</b>のキャラを選ぶ`;
    apick.sort = (() => { const o = sortOptionsHtml(chars, apick.sort); const sel = $("#ap-sort"); sel.innerHTML = o.html; sel.value = o.key; return o.key; })();
    sortDirSync("#ap-dir", apick.dir);
    const cur = prep[apick.slot];
    $("#ap-chars").innerHTML = chars.length ? sortedChars(chars, apick.sort, apick.dir).map((c) => {
      const on = cur && !cur.gen && cur.charId === c.id;
      const other = prep[apick.slot === "left" ? "right" : "left"];
      const tag = other && !other.gen && other.charId === c.id ? `<small class="ap-tag">${apick.slot === "left" ? "2P" : "1P"}</small>` : "";
      return `<li data-id="${UI.esc(c.id)}" class="${on ? "picked" : ""}" tabindex="0" role="radio" aria-checked="${!!on}">${UI.charIcon(c, "small")}${arcLiText(c)}${tag}</li>`;
    }).join("") : `<li class="empty">バトルに出せるキャラがいません。<button type="button" class="link-btn" data-goto="create">キャラ作成</button>から作ってください。</li>`;
    $("#ap-gen").hidden = apick.slot !== "right";
    renderAPSet();
    $("#ap-go").disabled = !(apChar("left") && apChar("right"));
  }
  // 対戦の設定(バトル準備の⚙設定と同じスイッチ)と、スキル選択のときの選ぶスキル
  function renderAPSet() {
    const sw = (id, label, on, title) => `<label class="fx-toggle" title="${UI.esc(title)}"><input type="checkbox" data-apopt="${id}" ${on ? "checked" : ""}><span class="fx-switch" aria-hidden="true"></span><span>${label}</span></label>`;
    const bo = [1, 2, 3].map((n) => `<button type="button" class="bo-btn${battleOpts.bestOf === n ? " on" : ""}" data-apbest="${n}" aria-pressed="${battleOpts.bestOf === n}">${n}本先取</button>`).join("");
    let skills = "";
    if (battleOpts.skillPick && apChar("left") && apChar("right")) {
      const row = (side) => {
        const c = apChar(side), u = B.makeUnit(c, (prep[side].weaponId && c.weapons.includes(prep[side].weaponId)) ? prep[side].weaponId : c.weapons[0], side);
        const list = pickableSkills(u);
        const cur = pickedSkill(side, u), cur2 = pickedSkill2(side, u);
        const o1 = list.map((n) => `<option value="${UI.esc(n)}" ${n === cur ? "selected" : ""}>${UI.esc(n)}</option>`).join("");
        const o2 = battleOpts.skillPick2 ? `<option value="" ${cur2 ? "" : "selected"}>なし</option>` + list.filter((n) => n !== cur).map((n) => `<option value="${UI.esc(n)}" ${n === cur2 ? "selected" : ""}>${UI.esc(n)}</option>`).join("") : "";
        const d = [cur, cur2].filter(Boolean).map((n) => `${UI.esc(n)}:${UI.esc((UI.skillInfo(n) || {}).description || "")}`).join("<br>");
        return `<div class="ap-skill"><span class="ap-k">${side === "left" ? "1P" : "2P"}</span><select class="ap-skill1" data-side="${side}">${o1}</select>${battleOpts.skillPick2 ? `<select class="ap-skill2" data-side="${side}">${o2}</select>` : ""}<p class="sp-desc">${d}</p></div>`;
      };
      skills = `<h4 class="sub">選ぶスキル</h4>${row("left")}${row("right")}`;
    }
    $("#ap-set").innerHTML = `<p class="side-label">対戦の設定</p>
      <div class="bo-row" role="group" aria-label="何本先取">${bo}</div>
      <div class="bo-row">${sw("skills", "スキル抽選", battleOpts.skills, "スキルをルーレットで決める")}${sw("skillpick", "スキル選択", battleOpts.skillPick, "好きなスキルを選んで戦う")}${sw("skillpick2", "スキル2つ", battleOpts.skillPick2, "スキルを2つ持って戦う")}</div>${skills}`;
  }
  function apPick(c, gen) {
    if (!c) return;
    prep[apick.slot] = { charId: c.id, weaponId: c.weapons[0], bio: null, view: "human", skill: null, gen: gen || null };
    if (apick.slot === "left") apick.slot = "right"; // 1Pを選んだら2Pへ
    renderAPick();
  }
  $("#ap-slots").addEventListener("click", (e) => { const b = e.target.closest("[data-apslot]"); if (b) { apick.slot = b.dataset.apslot; pkFocus.apick = null; renderAPick(); } });
  $("#ap-chars").addEventListener("click", (e) => { const li = e.target.closest("li[data-id]"); if (li) apPick(eligibleChars().find((c) => c.id === li.dataset.id)); });
  $("#ap-chars").addEventListener("keydown", (e) => { if (e.key !== "Enter" && e.key !== " ") return; const li = e.target.closest("li[data-id]"); if (li) { e.preventDefault(); apPick(S.find(li.dataset.id)); } });
  $("#ap-sort").addEventListener("change", (e) => { apick.sort = e.target.value; renderAPick(); });
  $("#ap-dir").addEventListener("click", () => { apick.dir = apick.dir === "desc" ? "asc" : "desc"; renderAPick(); });
  $("#ap-random").addEventListener("click", () => { const c = pickRandomChar(apick.slot); pkFocus.apick = c ? c.id : null; apPick(c); });
  $("#ap-gen").addEventListener("click", () => { const g = randomFoeChar(); pkFocus.apick = null; if (g) { const sl = apick.slot; apPick(g, g); apick.slot = sl; renderAPick(); } });
  $("#ap-set").addEventListener("click", (e) => {
    const b = e.target.closest("[data-apbest]");
    if (b) { battleOpts.bestOf = Number(b.dataset.apbest); saveOpts(); renderOpts(); renderAPSet(); }
  });
  $("#ap-set").addEventListener("change", (e) => {
    const o = e.target.dataset.apopt;
    if (o) { const real = $({ skills: "#opt-skills", skillpick: "#opt-skillpick", skillpick2: "#opt-skillpick2" }[o]); real.checked = e.target.checked; real.dispatchEvent(new Event("change")); renderAPSet(); return; }
    if (e.target.matches(".ap-skill1")) { prep[e.target.dataset.side].skill = e.target.value; renderAPSet(); }
    if (e.target.matches(".ap-skill2")) { prep[e.target.dataset.side].skill2 = e.target.value || null; renderAPSet(); }
  });
  $("#ap-go").addEventListener("click", () => { if (apChar("left") && apChar("right")) goto("prep"); });
  $("#btn-prep-pick").addEventListener("click", () => goto("apick"));

  // ================= バトル準備 =================
  const prep = { left: null, right: null }; // { charId, weaponId, bio, view }  view:ラグズの表示 "human"(化身前)/"transformed"(化身後)
  const rollBio = () => battleRng.pick(C.biorhythm);

  // 出禁の職業(赤竜など)はバトルに出せない
  const isBanned = (c) => !!(DB.classByName[c.className] && DB.classByName[c.className].banned);

  function renderPrep() {
    $("#screen-prep").classList.remove("pt-set-open"); // v1.6.6:縦向きの⚙設定は閉じて始める
    $("#btn-prep-pick").hidden = !!(arcMatch || koMatch || tourMatch); // v2.0.7:闘技場の1対1だけ、キャラ選択に戻れる
    const chars = S.list().filter((c) => !isBanned(c));
    $("#prep-empty").hidden = chars.length > 0;
    $("#prep-body").hidden = chars.length === 0;
    renderTourInfo();
    // v1.6.0:アーケードの試合は、自分のキャラ(今のレベル)と敵が決まっている。敵の武器も決まっている
    if (arcMatch) {
      $("#prep-empty").hidden = true;
      $("#prep-body").hidden = false;
      const me = arcPlayer(), en = arcEnemy();
      const keep = prep.left && prep.left.charId === me.id && prep.left.arc;
      const w = (keep && prep.left.weaponId) || arcState.weapon;
      prep.left = { charId: me.id, weaponId: me.weapons.includes(w) ? w : me.weapons[0], bio: rollBio(), view: keep ? prep.left.view : "human", skill: null, arc: true };
      // v1.6.1:なりそこない(v1.6.1 の名前は「なりそこないの赤竜」)はずっと化身しているので、化身後を見せる
      prep.right = { charId: en.id, weaponId: en.weapon, bio: rollBio(), view: en.alwaysTransformed || en.gaugeStart >= 20 ? "transformed" : "human", skill: null, arc: true };
      renderPrepSides();
      return;
    }
    if (!chars.length) return;
    // v1.9.0:3対3(勝ち抜き戦)の試合。戦う2人が決まっている(相手の武器も決まっている)
    if (koMatch) {
      const me = koChar("mine"), en = koChar("foe");
      const keep = prep.left && prep.left.charId === me.id && prep.left.ko;
      const w = (keep && prep.left.weaponId) || koState.weapons[me.id];
      const lv = (c) => (c.koGauge && c.koGauge.transformed ? "transformed" : "human");
      prep.left = { charId: me.id, weaponId: me.weapons.includes(w) ? w : me.weapons[0], bio: rollBio(), view: lv(me), skill: null, ko: true };
      prep.right = { charId: en.id, weaponId: koState.weapons[en.id] || en.weapons[0], bio: rollBio(), view: lv(en), skill: null, ko: true };
      renderPrepSides();
      return;
    }
    // v1.5.0:トーナメントの試合は、戦う2人が決まっている(武器は前の試合で選んだもの)
    if (tourMatch) {
      const T = tourState;
      ["left", "right"].forEach((side) => {
        const id = side === "left" ? tourMatch.match.a : tourMatch.match.b;
        const c = S.find(id);
        const keep = prep[side] && prep[side].charId === id;
        const w = (keep && prep[side].weaponId) || T.weapons[id];
        prep[side] = { charId: id, weaponId: c.weapons.includes(w) ? w : c.weapons[0], bio: rollBio(), view: keep ? prep[side].view : "human", skill: null };
      });
      renderPrepSides();
      return;
    }
    ["left", "right"].forEach((side, idx) => {
      const p = prep[side];
      if (p && p.gen && !p.arc) { prep[side].bio = rollBio(); return; } // v1.8.3:ランダムに生まれた相手はそのまま
      if (!p || p.arc || !S.find(p.charId) || isBanned(S.find(p.charId))) {
        const c = chars[Math.min(idx, chars.length - 1)];
        prep[side] = { charId: c.id, weaponId: c.weapons[0], bio: null, view: "human" };
      }
      prep[side].bio = rollBio(); // バイオリズムは対戦ごとに引き直し
    });
    renderPrepSides();
  }

  // v1.6.0:バトル準備のキャラ(アーケードは今のレベルの自分のキャラと、敵)
  function charFor(side) {
    if (arcMatch) return side === "left" ? arcPlayer() : arcEnemy();
    if (koMatch) return koChar(side === "left" ? "mine" : "foe"); // v1.9.0
    if (prep[side].gen) return prep[side].gen; // v1.8.3:ランダムに生まれた相手(キャラ一覧には入らない)
    return S.find(prep[side].charId);
  }
  // v1.8.3:闘技場の1対1でも、3on3と同じように相手(2P)をランダムに生み出せる。
  //   2Pのキャラ選択の「🎲 ランダムに生まれたキャラ」を選ぶと、だれも知らないキャラが生まれる(キャラ一覧には入らない)。
  //   もう一度選ぶと、別のキャラに生まれ変わる
  const RANDOM_FOE = "__random", GEN_FOE = "__gen";
  function randomFoeChar() {
    for (let guard = 0; guard < 100; guard++) {
      const n = G.normalizeInputs(global.RandomChar.randomInputs(Math.random));
      if (!n.ok) continue;
      const c = G.generateCharacter(n.value);
      if (isBanned(c)) continue;
      c.generated = true;
      return c;
    }
    return null;
  }
  function randomFoeOptions(side, char) {
    if (tourMatch || arcMatch || koMatch) return "";
    const pick = `<option value="${PICK_RANDOM}">🎲 キャラ一覧からランダムに選ぶ</option>`; // v1.9.5
    if (side !== "right") return pick;
    const g = prep.right.gen;
    return pick + `<option value="${RANDOM_FOE}">${g ? "🎲 別のキャラをランダムで生み出す" : "🎲 ランダムに生まれたキャラ"}</option>`
      + (g ? `<option value="${GEN_FOE}" selected>${UI.esc(char.name)}(${UI.esc(char.className)})※ランダム</option>` : "");
  }
  // v1.9.5:闘技場の1対1で、戦うキャラをキャラ一覧からランダムに選ぶ(1P・2Pどちらも。ガトー指示)。
  //   出禁のキャラは選ばない。できれば、今のキャラと相手のキャラ以外から選ぶ(選ぶたびに変わる)
  const PICK_RANDOM = "__pick";
  function pickRandomChar(side) {
    const other = side === "left" ? "right" : "left";
    const ok = S.list().filter((c) => !isBanned(c));
    const avoid = [prep[side] && prep[side].charId, prep[other] && !prep[other].gen && prep[other].charId];
    const pool = ok.filter((c) => !avoid.includes(c.id));
    const from = pool.length ? pool : ok;
    return from.length ? from[Math.floor(Math.random() * from.length)] : null;
  }
  function prepUnits() {
    const l = charFor("left"), r = charFor("right");
    const L = B.makeUnit(l, prep.left.weaponId, "left");
    const R = B.makeUnit(r, prep.right.weaponId, "right");
    L.bio = prep.left.bio;
    R.bio = prep.right.bio;
    // v1.5.0:スキル選択ON(闘技場)・トーナメントの持ち越しは、スキルが先に決まっているので予測にも入れる
    const fixed = fixedSkills(L, R);
    if (fixed) { L.skill = fixed.left; R.skill = fixed.right; setSkill2(L, R, fixed); }
    if (arcMatch) arcSkills(L, R, false);
    // v2.0.7:転写(バトル準備で選んだ武器の効果を、使う武器にコピー。選ばなければ効果の多い武器)
    L.transferFrom = transferPick("left"); R.transferFrom = transferPick("right");
    newSkillPrep(L, "left"); newSkillPrep(R, "right"); // v2.1.8
    return { L, R };
  }
  // v2.1.8:新スキル『絶好調』(バイオリズムはいつも好調)・『元素の調律』(バトル準備で2つ目の属性を選ぶ)
  const ownSkills = (u) => [u.skill, ...(u.extraSkills || []), ...DB.weaponSkillsOf(u.weapon), ...((u.char && u.char.accSkills) || [])].filter(Boolean);
  const ELEMS = () => Object.keys(DB.elementBonus);
  function newSkillPrep(u, side) {
    const own = ownSkills(u);
    if (own.includes("絶好調")) u.bio = C.biorhythm.find((x) => x.name === "好調");
    if (!own.includes("元素の調律") || !u.char || u.char.element2) return;
    const p = prep[side] || {};
    const list = ELEMS().filter((x) => x !== u.char.element);
    let el = list.includes(p.elem2) ? p.elem2 : null;
    if (!el) { // 選んでいないとき(抽選で付いたとき・敵)はランダム。バトル準備と戦闘で同じにするため prep にしまう
      if (!list.includes(p.elem2Auto)) p.elem2Auto = list[Math.floor(Math.random() * list.length)];
      el = p.elem2Auto;
    }
    u.char = { ...u.char, element2: el, elemTuned: true };
  }
  function elemTuneHtml(side, u) {
    if (!ownSkills(u).includes("元素の調律") || !u.char || !u.char.elemTuned || (arcMatch && side !== "left")) return "";
    const base = u.char.element, cur = prep[side] && prep[side].elem2;
    const opts = ELEMS().filter((x) => x !== base).map((x) => `<option value="${UI.esc(x)}" ${x === cur ? "selected" : ""}>${UI.esc(x)}</option>`).join("");
    return `<div class="skill-pick carry elemtune-pick"><label><span class="sp-k">元素の調律</span><select class="elemtune-select" data-side="${side}"><option value="" ${cur ? "" : "selected"}>おまかせ(${UI.esc(u.char.element2)})</option>${opts}</select></label>
      <p class="sp-desc">2つ目の属性を選びます(${UI.esc(base)}と同じ属性は選べません)</p></div>`;
  }
  // v2.0.7:転写の武器選び(味方専用。アーケードの敵は転写を持たない)
  function transferPick(side) {
    if (arcMatch) return side === "left" ? arcState.transfer || null : null;
    return (prep[side] && prep[side].transfer) || null;
  }
  const hasTransfer = (u) => [u.skill, ...(u.extraSkills || []), ...((u.char && u.char.accSkills) || [])].includes("転写");
  function transferHtml(side, u) {
    if (!hasTransfer(u) || (arcMatch && side !== "left")) return "";
    const list = (u.char.weapons || []).filter((id) => id !== u.weapon.id && DB.weapons[id] && DB.weapons[id].category !== "laguz");
    if (!list.length) return `<div class="skill-pick carry transfer-pick"><span class="sp-k">転写</span><span class="muted">ほかの武器がないので、コピーできません</span></div>`;
    const cur = transferPick(side);
    const auto = B.transferSource({ char: u.char, weapon: u.weapon });
    const opt = (id) => { const w = UI.charWeapon(u.char, id) || DB.weapons[id]; const n = B.transferFx(w); return `<option value="${UI.esc(id)}" ${id === cur ? "selected" : ""}>${UI.esc(w.name)}${n ? `(効果${n})` : "(効果なし)"}</option>`; };
    return `<div class="skill-pick carry transfer-pick"><label><span class="sp-k">転写</span><select class="transfer-select" data-side="${side}"><option value="" ${cur ? "" : "selected"}>おまかせ${auto ? `(${UI.esc(auto.name)})` : ""}</option>${list.map(opt).join("")}</select></label>
      <p class="sp-desc">選んだ武器の効果(特効・状態異常・勇者・武器のスキル・幸運+3などの能力値)を、この対戦で使う武器にコピーします</p></div>`;
  }

  // v1.5.0:先に決まっているスキル { left, right }(なければ null)
  function fixedSkills(L, R) {
    if (arcMatch) return null; // アーケードは arcSkills で決める
    if (koMatch && KO.isGauntlet(koState)) return { left: koState.skills[L.char.id] || null, right: koState.skills[R.char.id] || null, left2: (koState.skills2 || {})[L.char.id] || null, right2: null }; // v2.1.7:連勝チャレンジは最初に選んだ2つ
    if (koMatch) return { left: koState.skills[L.char.id] || null, right: koState.skills[R.char.id] || null }; // v1.9.0:最初に決めたスキル
    if (tourMatch) {
      return tourState.skillMode === "carry" ? { left: tourState.skills[L.char.id] || null, right: tourState.skills[R.char.id] || null } : null;
    }
    if (!battleOpts.skillPick) return null;
    return { left: pickedSkill("left", L), right: pickedSkill("right", R), left2: pickedSkill2("left", L), right2: pickedSkill2("right", R) };
  }
  // v1.9.3:スキル選択で2つまで選ぶ(闘技場の設定「スキル2つ」)。2つ目は extraSkills に入れる
  function pickedSkill2(side, u) {
    if (!battleOpts.skillPick2) return null;
    const cur = prep[side].skill2, first = pickedSkill(side, u);
    return cur && cur !== first && pickableSkills(u).includes(cur) ? cur : null;
  }
  function setSkill2(L, R, fixed) {
    if (!fixed || !("left2" in fixed)) return;
    L.extraSkills = fixed.left2 ? [fixed.left2] : [];
    R.extraSkills = fixed.right2 ? [fixed.right2] : [];
  }
  // スキル選択:選べるスキル(抽選と同じ。武器スキルとかぶるもの・使えないもの(陽光・エリート)は出さない)
  function pickableSkills(u) {
    return B.skillPool(u).map((s) => s.name);
  }
  function pickedSkill(side, u) {
    const list = pickableSkills(u);
    const cur = prep[side].skill;
    return list.includes(cur) ? cur : list[0];
  }
  function skillPickHtml(side, u) {
    if (tourMatch || arcMatch || koMatch || !battleOpts.skillPick) return "";
    const cur = pickedSkill(side, u);
    const opts = pickableSkills(u).map((n) => `<option value="${UI.esc(n)}" ${n === cur ? "selected" : ""}>${UI.esc(n)}</option>`).join("");
    const info = UI.skillInfo(cur);
    // v1.9.3:「スキル2つ」がONなら2つ目も選べる(なしでもよい)
    const two = !!battleOpts.skillPick2, cur2 = pickedSkill2(side, u), info2 = cur2 ? UI.skillInfo(cur2) : null;
    const opts2 = two ? `<option value="" ${cur2 ? "" : "selected"}>なし</option>` + pickableSkills(u).filter((n) => n !== cur).map((n) => `<option value="${UI.esc(n)}" ${n === cur2 ? "selected" : ""}>${UI.esc(n)}</option>`).join("") : "";
    const sel2 = two ? `<label class="sp-2"><span class="sp-k">2つ目</span><select class="skill-select2" data-side="${side}">${opts2}</select></label>` : "";
    const desc = (info ? (two && cur2 ? `${cur}:` : "") + info.description : "") + (info2 ? ` / ${cur2}:${info2.description}` : "");
    return `<div class="skill-pick${two ? " two" : ""}${ptInfoOpen[side] ? " info-open" : ""}"><label><span class="sp-k">スキル</span><select class="skill-select" data-side="${side}">${opts}</select></label>${sel2}${extraSkillChips(u)}${ptInfoBtn(side)}
      <p class="sp-desc">${UI.esc(desc)}</p>${ptInfoBox(u, [cur, cur2])}</div>`;
  }
  // v1.6.1:アイクモードのアイクの祈りは効果が違う
  const IKE_PRAYER_DESC = "当たればHPが0となる攻撃を受けた時、幸運の確率でHPが1残ります(アイクモード)";
  const arcSkillDesc = (n, ike) => (ike && n === "祈り" ? IKE_PRAYER_DESC : (UI.skillInfo(n) || {}).description || "");
  // トーナメントの持ち越しスキル(バトル準備で見せる)
  function carrySkillHtml(u) {
    if (arcMatch) {
      // v1.6.0:アーケード。敵のスキルは決まっている。自分は持ち越しなら決まっている、毎回ルーレットなら対戦開始のときに決まる
      const list = [u.skill, ...(u.extraSkills || [])].filter(Boolean);
      const random = u.side === "left" && arcState.skillMode !== "carry";
      const chips = random ? `<span class="muted">対戦開始のときにルーレットで決まる${arcState.stage === A_.EXTRA ? "(イナ戦は2つ)" : ""}</span>` : list.length ? list.map((n) => UI.skillChip(n, false)).join("") : '<span class="muted">なし</span>';
      const desc = random ? "" : list.map((n) => { const s = UI.skillInfo(n); return s ? `${UI.esc(n)}:${UI.esc(arcSkillDesc(n, u.side === "left" && A_.isIke(arcState)))}` : ""; }).filter(Boolean).join("<br>");
      return `<div class="skill-pick carry${ptInfoOpen[u.side] ? " info-open" : ""}"><span class="sp-k">スキル</span>${chips}${extraSkillChips(u)}${ptInfoBtn(u.side)}${desc ? `<p class="sp-desc">${desc}</p>` : ""}${ptInfoBox(u, random ? [] : list)}</div>`;
    }
    if (koMatch) {
      // v1.9.0:3対3は最初に決めたスキル
      const list = [u.skill, ...(KO.isGauntlet(koState) ? u.extraSkills || [] : [])].filter(Boolean); // v2.1.7:連勝チャレンジはスキル2つ
      const desc = list.map((n) => { const x = UI.skillInfo(n); return x ? `${list.length > 1 ? `${n}:` : ""}${x.description}` : ""; }).filter(Boolean).join("\n");
      return `<div class="skill-pick carry${ptInfoOpen[u.side] ? " info-open" : ""}"><span class="sp-k">スキル</span>${list.length ? list.map((n) => UI.skillChip(n, false)).join("") : '<span class="muted">なし</span>'}${extraSkillChips(u)}${ptInfoBtn(u.side)}<p class="sp-desc">${UI.esc(desc).replace(/\n/g, "<br>")}</p>${ptInfoBox(u, list)}</div>`;
    }
    if (!tourMatch || tourState.skillMode !== "carry") return ptOnlySkillHtml(u);
    const info = UI.skillInfo(u.skill);
    return `<div class="skill-pick carry${ptInfoOpen[u.side] ? " info-open" : ""}"><span class="sp-k">スキル</span>${UI.skillChip(u.skill, false)}${extraSkillChips(u)}${ptInfoBtn(u.side)}<p class="sp-desc">${UI.esc(info ? info.description : "")}</p>${ptInfoBox(u, [u.skill])}</div>`;
  }
  // v1.9.0:バトル準備のスキルの行に、武器スキル・兵種スキルの札も並べる(札を押すと効果。PCも)
  // v2.0.9:スキルが付いた持ち物(神官の指輪・魔道士の指輪など、char.accSkills)も武器スキルとして見せる(ガトー指示)
  function wsNames(u) {
    const ws = u && u.weapon ? DB.weaponSkillsOf(u.weapon) : [];
    const acc = ((u && u.char && u.char.accSkills) || []).concat(u && u.char && u.char.roarStone ? ["咆哮"] : []); // v2.0.9:王者の咆哮石は咆哮
    return Array.from(new Set([...ws, ...acc])).filter((n) => n && n !== u.skill && !(u.extraSkills || []).includes(n));
  }
  function extraSkillChips(u) {
    const wss = wsNames(u);
    return wss.map((n) => UI.skillChip(n, true)).join("") + UI.classSkillChip(u.className, u);
  }
  // v1.6.7:スマホ縦向きのバトル準備。スキルの効果は ⓘ ボタンで開く(PC・横向きでは出さない)
  //   中身:スキル(選んだ・持ち越し・敵のスキル)・武器スキル・兵種スキルの効果
  const ptInfoOpen = { left: false, right: false };
  function ptInfoBtn(side) {
    return `<button type="button" class="pt-info" data-side="${side}" aria-label="スキルの効果" aria-expanded="${ptInfoOpen[side] ? "true" : "false"}">i</button>`;
  }
  function ptInfoBox(u, names) {
    const ike = !!(u.char && u.char.ike);
    const parts = names.filter(Boolean).map((n) => `<b>${UI.esc(n)}</b>:${UI.esc(arcSkillDesc(n, ike))}`);
    const wss = wsNames(u).map((n) => UI.skillInfo(n)).filter(Boolean);
    const cs = UI.skillInfo(DB.classSkillOf(u.className, u));
    for (const ws of wss) parts.push(`<span class="ws-desc">武器:<b>${UI.esc(ws.name)}</b>:${UI.esc(arcSkillDesc(ws.name, ike))}</span>`);
    if (cs) parts.push(`<span class="ws-desc cs-desc">兵種:<b>${UI.esc(cs.name)}</b>:${UI.esc(cs.description)}</span>`);
    return `<p class="pt-sdesc">${parts.join("<br>") || "スキルはありません"}</p>`;
  }
  // 闘技場(スキルは対戦開始のときに決まる)でも、武器スキル・兵種スキルがあれば行を出す(v1.9.0:PCも)
  function ptOnlySkillHtml(u) {
    if (arcMatch || tourMatch || koMatch || battleOpts.skillPick) return "";
    const wss = wsNames(u);
    const cs = DB.classSkillOf(u.className, u);
    if (!wss.length && !cs) return "";
    const chips = wss.map((n) => UI.skillChip(n, true)).join("") + UI.classSkillChip(u.className, u);
    return `<div class="skill-pick carry pt-only${ptInfoOpen[u.side] ? " info-open" : ""}"><span class="sp-k">スキル</span>${chips}${ptInfoBtn(u.side)}${ptInfoBox(u, [])}</div>`;
  }

  // 予測用のユニット:ラグズは切り替えボタンの表示(化身前/化身後)に合わせる
  function viewUnit(u, side) {
    const c = B.cloneUnit(u);
    if (prep[side] && prep[side].ys === false) c.ys = null; // v2.0.1:マイスキルを OFF にしたら、戦闘予測にも入れない
    if (hasTransfer(c) && !(arcMatch && side !== "left")) B.applyTransfer(c); // v2.1.1:転写の効果(能力値も)を戦闘予測にも入れる
    if (prep[side] && prep[side].oneShot === false) c.oneShotDisabled = true; // v2.1.1:一発屋 OFF
    if (c.laguz) c.laguz.transformed = prep[side].view === "transformed";
    // v1.9.2:エリート・手加減のスイッチが ON なら、戦闘予測も発動したあと(エリートはクラスチェンジ後・手加減はHP+5)で出す(ガトー指示)
    //   (技・速さ+5 は手加減を持っていればいつも予測に入っている)。戦闘そのものは変わらない
    // v2.1.6:エリート・勇将は「発動後」のスイッチ(最初は OFF = 発動前)で、手加減は今までのスイッチ(最初は ON)
    const names = prep[side] ? activeBoosts(side, boostSkillsOf(u)) : [];
    if (names.includes("エリート") && !c.elited) B.promote(c);
    if (names.includes("勇将")) c.braveView = true; // v2.1.6:HPが半分以下になって勇将が発動したときの戦闘予測
    // v2.1.8:死線(HP1で耐えたあと)・大器晩成(5ラウンド目から)の発動後も見られる(表示だけ。ガトー指示)
    if (names.includes("死線")) c.deathLine = true;
    if (names.includes("大器晩成") && !c.lateBloom) { c.lateBloom = true; c.maxHp += C.lateBloomer.amount; c.hp += C.lateBloomer.amount; }
    if (prep[side] && boostOn(side)) {
      if (names.includes("手加減") && !c.mercyHp && C.mercy.stats.includes("hp")) { c.maxHp += C.mercy.amount; c.hp += C.mercy.amount; }
    } else if (prep[side] && boostSkillsOf(u).includes("手加減")) {
      // v1.9.4:スイッチが OFF(いま)なら、戦闘予測も手加減の技・速さ+5 を入れない(前は OFF でも入っていて、ON にしても HP しか変わらなかった)
      c.mercyOff = true;
    }
    return c;
  }

  // 化身前/化身後の切り替え(ラグズのみ)。v1.4.3:トグル式にして「1P」の横に置く
  function formToggle(side, char) {
    if (char.race !== "ラグズ" || !char.statsHuman) return "";
    const v = prep[side].view;
    return `<label class="form-switch" data-view="${v}" title="能力値の表示(化身前/化身後)">
      <span class="fs-l">化身前</span>
      <input type="checkbox" class="form-check" data-side="${side}" ${v === "transformed" ? "checked" : ""} aria-label="化身後の能力値を表示">
      <span class="fx-switch" aria-hidden="true"></span>
      <span class="fs-r">化身後</span>
    </label>`;
  }

  // v1.8.6:『エリート』『手加減』を持っているときは、上がったあとの能力値をスイッチで見比べられる(ガトー指示)
  function boostSkillsOf(u) {
    const own = [u.skill, ...(u.extraSkills || []), ...DB.weaponSkillsOf(u.weapon)].filter(Boolean);
    const out = [];
    if (own.includes("エリート") && u.char.race !== "ラグズ" && !u.char.noElite && DB.promotionOf(u.className)) out.push("エリート");
    if (own.includes("手加減")) out.push("手加減");
    if (own.includes("勇将")) out.push("勇将"); // v2.1.6
    if (own.includes("死線")) out.push("死線"); // v2.1.8:一定の条件で能力値が変わるスキル(ガトー指示)
    if (own.includes("大器晩成")) out.push("大器晩成");
    return out;
  }
  // v2.1.6:いま表示に入れるもの。手加減はスイッチ ON(最初から ON)、エリート・勇将は「発動後」スイッチ ON(最初は OFF)のとき
  const VIEW_BOOSTS = ["エリート", "勇将", "死線", "大器晩成"]; // v2.1.8:死線・大器晩成も(最初は OFF)
  const activeBoosts = (side, names) => names.filter((n) => (VIEW_BOOSTS.includes(n) ? boostViewOn(side) : boostOn(side)));
  function boostedChar(char, names) {
    const c = { ...char, stats: { ...char.stats }, statsHuman: char.statsHuman ? { ...char.statsHuman } : char.statsHuman };
    const p = names.includes("エリート") ? DB.promotionOf(char.className) : null;
    if (p) {
      for (const k of DB.STAT_KEYS) c.stats[k] = Math.max(c.stats[k], Math.min(c.stats[k] + (p.base[k] - p.from[k]), p.max[k]));
      c.className = p.name; c.maxStats = p.max; c.arcadeLv = c.arcadeLv ? 1 : c.arcadeLv;
    }
    // v2.1.8:大器晩成(5ラウンド目から体格以外+5)。戦闘と同じく、手加減・勇将より前に足す
    if (names.includes("大器晩成")) {
      for (const k of DB.STAT_KEYS) if (k !== "con") { c.stats[k] += C.lateBloomer.amount; if (c.statsHuman) c.statsHuman[k] += C.lateBloomer.amount; }
    }
    if (names.includes("手加減")) {
      for (const k of C.mercy.stats) { c.stats[k] += C.mercy.amount; if (c.statsHuman) c.statsHuman[k] += C.mercy.amount; }
    }
    // v2.1.6:勇将(HPが半分以下で力・技・速さ×1.3。アイクモードは×1.5)。戦闘と同じく、ほかの上がり分のあとにかける
    if (names.includes("勇将")) {
      const m = char.ike || char.ikeMode ? C.brave.ikeRate : C.brave.rate;
      for (const k of ["str", "skl", "spd"]) { c.stats[k] = Math.floor(c.stats[k] * m); if (c.statsHuman) c.statsHuman[k] = Math.floor(c.statsHuman[k] * m); }
    }
    // v2.1.8:死線(HP1で耐えたあと 力・速さ+5、守備・魔防・幸運-5)
    if (names.includes("死線")) {
      for (const [k, v] of Object.entries(C.deathLine.stats)) { c.stats[k] = Math.max(0, c.stats[k] + v); if (c.statsHuman) c.statsHuman[k] = Math.max(0, c.statsHuman[k] + v); }
    }
    return c;
  }
  // v1.9.6:スイッチは最初から ON(ガトー指示)。OFF にしたときだけ prep[side].boost === false
  const boostOn = (side) => !!prep[side] && prep[side].boost !== false;
  // v2.1.6:エリート・勇将の「発動後」を見るスイッチ(最初は OFF。ON にしたときだけ prep[side].boostView === true。ガトー指示)
  const boostViewOn = (side) => !!prep[side] && prep[side].boostView === true;
  function boostToggle(side, names) {
    if (!names.length) return "";
    let html = "";
    if (names.includes("手加減")) {
      const on = boostOn(side);
      html += `<label class="form-switch boost-switch" title="『手加減』で上がったあとの能力値と戦闘予測を見る(OFF にすると、この戦いでは手加減が働きません)">
      <span class="fs-l">いま</span><input type="checkbox" class="boost-check" data-side="${side}" ${on ? "checked" : ""} aria-label="手加減後の能力値を表示">
      <span class="fx-switch" aria-hidden="true"></span><span class="fs-r">手加減後</span></label>`;
    }
    const vn = names.filter((n) => VIEW_BOOSTS.includes(n));
    if (vn.length) {
      const on = boostViewOn(side), label = vn.length > 1 ? "発動後" : `${vn[0]}後`;
      html += `<label class="form-switch boost-switch" title="『${vn.join("』『")}』が発動したあとの能力値と戦闘予測を見る(表示だけ。戦闘は変わりません)">
      <span class="fs-l">発動前</span><input type="checkbox" class="boostview-check" data-side="${side}" ${on ? "checked" : ""} aria-label="${label}の能力値を表示">
      <span class="fx-switch" aria-hidden="true"></span><span class="fs-r">${label}</span></label>`;
    }
    return html;
  }

  // v2.0.1:マイスキル(占い屋で決めたキャラだけ)。バトル準備でキャラごとに ON/OFF(最初は ON。OFF のときだけ prep[side].ys === false)
  const ysOn = (side) => !!prep[side] && prep[side].ys !== false;
  function ysPrepHtml(side, u) {
    const y = global.YourSkill && global.YourSkill.ofChar(u.char);
    if (!y) return "";
    const on = ysOn(side);
    return `<div class="ys-prep${on ? "" : " off"}"><h4 class="sub ys-head">マイスキル<label class="form-switch ys-switch" title="この対戦でマイスキルを使うか">
      <span class="fs-l">OFF</span><input type="checkbox" class="ys-check" data-side="${side}" ${on ? "checked" : ""} aria-label="マイスキルを使う">
      <span class="fx-switch" aria-hidden="true"></span><span class="fs-r">ON</span></label></h4>${UI.ysLines(y)}</div>`;
  }
  // v2.1.1:『一発屋』を持っているときは、バトル準備で ON/OFF(最初は ON。OFF のときだけ prep[side].oneShot === false。ガトー指示)
  const hasOneShot = (u) => [u.skill, ...(u.extraSkills || []), ...DB.weaponSkillsOf(u.weapon), ...((u.char && u.char.accSkills) || [])].includes("一発屋");
  function oneShotHtml(side, u) {
    if (!hasOneShot(u) || (arcMatch && side !== "left")) return "";
    const on = !(prep[side] && prep[side].oneShot === false);
    return `<div class="ys-prep oneshot-prep${on ? "" : " off"}"><h4 class="sub ys-head">一発屋<label class="form-switch ys-switch" title="この対戦で一発屋を使うか">
      <span class="fs-l">OFF</span><input type="checkbox" class="oneshot-check" data-side="${side}" ${on ? "checked" : ""} aria-label="一発屋を使う">
      <span class="fx-switch" aria-hidden="true"></span><span class="fs-r">ON</span></label></h4><p class="sp-desc">OFF にすると、この対戦では一発屋が働きません(命中も下がりません)</p></div>`;
  }
  function renderPrepSides() {
    const chars = S.list();
    const { L, R } = prepUnits();
    for (const side of ["left", "right"]) {
      const me = side === "left" ? L : R;
      const foe = side === "left" ? R : L;
      const char = me.char;
      const options = koMatch ? `<option selected>${UI.esc(char.name)}(${UI.esc(char.className)})${side === "right" ? " ※相手" : ""}</option>` : arcMatch ? `<option selected>${UI.esc(char.name)}(${UI.esc(char.className)} Lv${char.arcadeLv})${side === "right" ? " ※敵" : ""}</option>` : randomFoeOptions(side, char) + (tourMatch ? chars.filter((c) => c.id === char.id) : chars).map((c) => isBanned(c)
        ? `<option value="${UI.esc(c.id)}" disabled>${UI.esc(c.name)}(${UI.esc(c.className)})※出禁</option>`
        : `<option value="${UI.esc(c.id)}" ${c.id === char.id && !prep[side].gen ? "selected" : ""}>${UI.esc(c.name)}(${UI.esc(c.className)})</option>`).join(""); // v1.8.4:「🎲 ランダム」は一番上に(ガトー指示)
      // v1.6.0:アーケードの敵は武器が決まっている(その武器だけ出す)
      const tSrc = hasTransfer(me) && !(arcMatch && side !== "left") ? B.transferSource(me) : null; // v2.1.1:転写で写す武器
      const weapons = char.weapons.filter((id) => !((arcMatch || koMatch) && side === "right" && id !== me.weapon.id)).map((id) => {
        let w = UI.charWeapon(char, id);
        if (w && tSrc && id === me.weapon.id && B.transferFx(tSrc)) w = B.transferWeapon(w, tSrc); // v2.1.1:選んだ武器の効果の文字を、使う武器の欄に出す
        if (!w) return "";
        const tri = B.triangle(w, foe.weapon);
        const eff = DB.isEffective(w, foe.className);
        return `<label class="weapon weapon-choice ${id === me.weapon.id ? "selected" : ""}">
          <input type="radio" name="weapon-${side}" value="${UI.esc(id)}" ${id === me.weapon.id ? "checked" : ""}>
          ${UI.weaponLine(w, { tri, effective: eff })}</label>`;
      }).join("");
      const view = char.race === "ラグズ" ? prep[side].view : "transformed";
      const boosts = boostSkillsOf(me);
      const act = activeBoosts(side, boosts);
      const shown = act.length ? boostedChar(char, act) : char;
      $(`#pt-name-${side}`).textContent = char.name; // v1.6.6:縦向きのタブに名前
      $(`.prep-side[data-side="${side}"]`).innerHTML = `
        <div class="panel">
          <div class="side-top"><p class="side-label">${side === "left" ? "1P" : "2P"}</p>${formToggle(side, char)}${boostToggle(side, boosts)}</div>
          <select class="char-select" data-side="${side}" ${tourMatch || arcMatch || koMatch ? "disabled" : ""}>${options}</select>
          ${UI.fighterHeader(shown, { bio: me.bio, hideWeak: true, noIconWeapon: true })}
          ${UI.statGrid(shown, { element: true, form: view, foeElement: foe.char.element, afterElement: formToggle(side, char), compare: shown !== char ? char : null })}
          <h4 class="sub weapon-head">この対戦で使う武器<span class="wtype${Array.from(UI.weaponTypeLabel(char, me.weapon.id)).length > 1 ? " w2" : ""}" title="武器の種類">${UI.esc(UI.weaponTypeLabel(char, me.weapon.id))}</span></h4>
          <div class="weapon-list">${weapons}</div>${arcItemHtml(side)}${koMatch && isGt() && koState && side === "left" ? gtItemsHtml(koState, "prep") : ""}
          ${skillPickHtml(side, me)}${carrySkillHtml(me)}${transferHtml(side, me)}${elemTuneHtml(side, me)}${oneShotHtml(side, me)}${ysPrepHtml(side, me)}
        </div>`;
    }
    // 予測:ラグズは切り替えボタンの表示(化身前/化身後)で計算する
    renderForecast($("#forecast"), viewUnit(L, "left"), viewUnit(R, "right"), { L, R });
    $("#btn-start").disabled = false;
    prepAlign();
  }
  // v1.8.4:PC・iPad横向きで、1Pと2Pの欄の高さをそろえる(ガトー指示「1Pと2Pの画面が一致していない」)。
  //   武器の数・バイオリズムの文の長さ・ラグズのスイッチの有無で、見出し・能力値・武器・スキルの位置が左右でずれていた。
  //   それぞれの段の高さを、左右の高いほうに合わせる(スマホ縦は1人ずつ見るので合わせない)
  const PREP_ROWS = [".side-top", ".fighter-head", ".stat-grid", ".weapon-head", ".weapon-list"];
  // v2.0.3:スマホ縦は画面の下に固定の欄(アーケードの案内・小さな予測・対戦開始)があり、高さが決まった余白(150px)だと、
  //   スキルが多いときに下の説明が固定の欄に隠れてスクロールで見られなかった(ガトー報告)。固定の欄の高さぶん下に余白をとる
  function prepPad() {
    const scr = $("#screen-prep"), pc = $("#screen-prep .prep-center");
    if (!scr || !pc) return;
    scr.style.paddingBottom = "";
    if (global.getComputedStyle(pc).position !== "fixed") return;
    scr.style.paddingBottom = Math.ceil(pc.getBoundingClientRect().height + 16) + "px";
  }
  if (global.ResizeObserver) { const pc0 = document.querySelector("#screen-prep .prep-center"); if (pc0) new global.ResizeObserver(() => prepPad()).observe(pc0); }
  function prepAlign() {
    prepPad();
    const sides = ["left", "right"].map((sd) => $(`.prep-side[data-side="${sd}"] .panel`));
    if (sides.some((x) => !x)) return;
    const portrait = global.matchMedia && global.matchMedia("(orientation: portrait) and (max-width: 600px)").matches;
    for (const sel of PREP_ROWS) {
      const els = sides.map((x) => $(sel, x));
      els.forEach((e) => { if (e) { e.style.minHeight = ""; e.style.display = ""; } });
      if (portrait || els.some((e) => !e)) continue;
      // v1.9.5:スマホ横向きなどでは、スイッチ(化身前/後・エリート・手加減)がない側の段は隠れている。
      //   片方だけスイッチがあると、名前(クラス)の欄の高さが左右でずれていた(ガトー指示)。片方に段があれば、もう片方も空の段を出す
      if (sel === ".side-top") {
        const shown = els.map((e) => global.getComputedStyle(e).display !== "none");
        if (shown.some(Boolean)) els.forEach((e, i) => { if (!shown[i]) e.style.display = "flex"; });
      }
      const h = Math.max(...els.map((e) => e.getBoundingClientRect().height));
      els.forEach((e) => { e.style.minHeight = Math.ceil(h) + "px"; });
    }
  }
  global.addEventListener("resize", () => { if ($("#screen-prep").classList.contains("active")) prepAlign(); });

  // 化身前/化身後の切り替え:能力値のバーと数字を動かし、予測を更新する
  function switchView(side, view) {
    if (prep[side].view === view) return;
    prep[side].view = view;
    const panel = $(`.prep-side[data-side="${side}"]`);
    // v1.8.4:スイッチは2つ(PC・横向きは「1P」の横、スマホ縦は属性の右)
    $$(".form-switch", panel).forEach((sw) => { sw.dataset.view = view; $(".form-check", sw).checked = view === "transformed"; });
    // v2.0.9:手加減・エリートのスイッチが ON なら、上がったあとの能力値で切り替える(前は元の能力値に戻っていた。猫の手加減などで見えた不具合)
    const me0 = side === "left" ? prepUnits().L : prepUnits().R;
    const char = me0.char;
    const boosts = boostSkillsOf(me0);
    const act = activeBoosts(side, boosts);
    const shownC = act.length ? boostedChar(char, act) : char;
    const { stats, max } = UI.formStats(shownC, view);
    const base = shownC !== char ? UI.formStats(char, view).stats : null;
    for (const k of DB.STAT_KEYS) {
      const row = $(`.stat[data-k="${k}"]`, panel);
      if (!row) continue;
      const v = stats[k], m = max ? max[k] : 40;
      const valEl = $(".stat-v", row);
      const old = parseInt(valEl.textContent, 10);
      const up = base && v > base[k] ? v - base[k] : 0;
      row.classList.toggle("boost-up", !!up);
      valEl._boost = up;
      $(".stat-bar i", row).style.width = Math.min(100, Math.round((v / m) * 100)) + "%";
      row.classList.toggle("capped", v >= m);
      valEl.classList.toggle("capped", v >= m);
      if (v !== old) {
        // v1.4.3:数えている間は、上がる数字を緑・下がる数字を赤で表示(上限の色より優先)
        const cls = v > old ? "counting-up" : "counting-down";
        valEl.classList.remove("counting-up", "counting-down");
        valEl.classList.add(cls);
        clearTimeout(valEl._ct);
        valEl._ct = setTimeout(() => valEl.classList.remove(cls), 900);
        countTo(valEl, old, v, 500);
        flash(row, v > old ? "stat-up" : "stat-down");
      } else if (up) valEl.innerHTML = `${v}<small class="boost-d">+${up}</small>`;
      else valEl.textContent = v;
    }
    const { L, R } = prepUnits();
    renderForecast($("#forecast"), viewUnit(L, "left"), viewUnit(R, "right"), { L, R });
  }

  // 数字を from → to まで数える演出
  function countTo(el, from, to, ms) {
    const start = performance.now();
    (function step() {
      const p = Math.min(1, (performance.now() - start) / ms);
      el.textContent = Math.round(from + (to - from) * p);
      if (p >= 1 && el._boost) el.innerHTML = `${to}<small class="boost-d">+${el._boost}</small>`; // v2.0.9
      if (p < 1) requestAnimationFrame(step);
    })();
  }

  $("#prep-body").addEventListener("change", (e) => {
    if (e.target.matches(".ys-check")) { // v2.0.1:マイスキルの ON/OFF
      prep[e.target.dataset.side].ys = e.target.checked;
      renderPrepSides(); // 戦闘予測も変わる
    } else if (e.target.matches(".oneshot-check")) { // v2.1.1:一発屋の ON/OFF
      prep[e.target.dataset.side].oneShot = e.target.checked;
      renderPrepSides();
    } else if (e.target.matches(".boost-check")) { // v1.8.6:エリート・手加減のあとの能力値
      prep[e.target.dataset.side].boost = e.target.checked;
      renderPrepSides();
    } else if (e.target.matches(".boostview-check")) { // v2.1.6:エリート・勇将の発動後の能力値(表示だけ)
      prep[e.target.dataset.side].boostView = e.target.checked;
      renderPrepSides();
    } else if (e.target.matches(".form-check")) {
      switchView(e.target.dataset.side, e.target.checked ? "transformed" : "human");
    } else if (e.target.matches(".char-select")) {
      const side = e.target.dataset.side;
      if (e.target.value === GEN_FOE) return;
      const gen = e.target.value === RANDOM_FOE ? randomFoeChar() : null;
      const c = gen || (e.target.value === PICK_RANDOM ? pickRandomChar(side) : S.find(e.target.value));
      if (!c) { renderPrepSides(); return; }
      prep[side] = { charId: c.id, weaponId: c.weapons[0], bio: rollBio(), view: "human", skill: null, gen };
      renderPrepSides();
    } else if (e.target.matches(".skill-select")) {
      prep[e.target.dataset.side].skill = e.target.value; // v1.5.0:スキル選択
      renderPrepSides();
    } else if (e.target.matches(".elemtune-select")) { // v2.1.8:元素の調律の2つ目の属性
      prep[e.target.dataset.side].elem2 = e.target.value || null;
      renderPrepSides();
    } else if (e.target.matches(".transfer-select")) { // v2.0.7:転写する武器
      const side = e.target.dataset.side, v = e.target.value || null;
      if (arcMatch) { arcState.transfer = v; saveArc(); } else prep[side].transfer = v;
      renderPrepSides();
    } else if (e.target.matches(".skill-select2")) {
      prep[e.target.dataset.side].skill2 = e.target.value || null; // v1.9.3:2つ目のスキル
      renderPrepSides();
    } else if (e.target.matches('input[type="radio"]')) {
      const side = e.target.name.replace("weapon-", "");
      if (arcMatch && side === "right") return; // 敵の武器は変えられない
      prep[side].weaponId = e.target.value;
      if (tourMatch) { tourState.weapons[prep[side].charId] = e.target.value; saveTour(); }
      if (arcMatch) { arcState.weapon = e.target.value; saveArc(); }
      if (koMatch && side === "left") { koState.weapons[prep.left.charId] = e.target.value; saveKo(); } // v1.9.0
      renderPrepSides();
    }
  });

  // 威力の表示:「12 ×2」(追撃・勇者武器で回数が増えるとき)。×2・×4 は円を描くように動く(原作風)
  // v1.9.3:戦闘予測の右側(2P)は「×2 12」と数字の左に出す(右の端を数字でそろえる)。×4 は緑(ガトー指示)
  const timesMark = (c, before = false) => (c.times > 1 ? `<b class="x2${c.times >= 4 ? " x4" : ""}${before ? " x2-l" : ""}"><i>×${c.times}</i></b>` : "");
  function dmgText(c, right = false) {
    return right ? `${timesMark(c, true)}${c.damage}` : `${c.damage}${timesMark(c)}`;
  }
  // v1.7.0:3on3の相手のスキルは、発動するまで「？？？」(hideSkill)
  const hiddenSkillChip = '<span class="skill-chip tt-hidden" title="発動するか、一度戦うと分かります">？？？</span>';
  // v2.0.8:『呪癒』で書きかわったスキルを画面(キャラ枠・戦闘アニメの情報ウィンドウ)にも出す。battle.swaps は対戦ごとに空にする
  function swappedView(u) {
    const list = (battle.swaps || []).filter((w) => u && w.side === u.side && w.name === u.name);
    if (!list.length) return u;
    const v = { ...u, extraSkills: (u.extraSkills || []).slice() };
    for (const w of list) {
      if (w.set) { v.skill = w.skill; v.extraSkills = w.extraSkills.slice(); continue; } // v2.1.1:幽体(まるごと入れ替え)
      if (v.skill === w.from) v.skill = w.to;
      else v.extraSkills = v.extraSkills.map((n) => (n === w.from ? w.to : n));
    }
    return v;
  }
  function skillSwapView(sw) {
    battle.swaps = (battle.swaps || []).concat([sw]);
    const u = sw.side === "left" ? battle.L : battle.R;
    if (!u || u.name !== sw.name) return;
    const el = fighterEl(sw.side);
    const tmp = { ...u, className: (battle.cls && battle.cls[sw.side]) || u.className };
    const sk = $(".skills", el), ds = $(".skill-desc", el);
    if (sk) { sk.innerHTML = skillCells(tmp); flash(sk, "fc-up"); }
    if (ds) ds.innerHTML = skillDescHtml(tmp);
    if (BA && anim.shown) BA.setSkills(sw.side, animSkills(sw.side));
  }
  function skillCells(u) {
    u = swappedView(u);
    return (u.hideSkill ? hiddenSkillChip : UI.skillChip(u.skill, false)) + (u.extraSkills || []).map((n) => UI.skillChip(n, false)).join("") + wsNames(u).map((n) => UI.skillChip(n, true)).join("") + UI.classSkillChip(u.className, u);
  }
  // v1.4.5:スキルの説明(抽選のスキル・武器スキル・俊足などの兵種スキル)
  function skillDescHtml(u) {
    u = swappedView(u); // v2.0.8
    const s = u.hideSkill ? null : UI.skillInfo(u.skill);
    const wss = wsNames(u).map((n) => UI.skillInfo(n)).filter(Boolean); // v1.8.6:武器スキルが2つの武器も / v2.0.9:持ち物のスキルも
    const cs = UI.skillInfo(DB.classSkillOf(u.className, u));
    const parts = [];
    const ike = !!(u.char && u.char.ike);
    if (s) parts.push((u.extraSkills && u.extraSkills.length ? `${UI.esc(s.name)}:` : "") + UI.esc(arcSkillDesc(s.name, ike)));
    // v1.6.0:2つ目以降のスキル(アーケード)
    for (const n of u.extraSkills || []) { const x = UI.skillInfo(n); if (x) parts.push(`${UI.esc(n)}:${UI.esc(arcSkillDesc(n, ike))}`); }
    for (const ws of wss) parts.push(`<span class="ws-desc">武器:${wss.length > 1 ? `${UI.esc(ws.name)}:` : ""}${UI.esc(arcSkillDesc(ws.name, ike))}</span>`);
    if (cs) parts.push(`<span class="ws-desc cs-desc">兵種:${UI.esc(cs.name)}(${UI.esc(cs.description)})</span>`);
    return parts.join("<br>");
  }

  // 化身予定の表示
  function planText(p) {
    if (!p) return '<span class="fc-none">―</span>';
    if (p.when === "化身中") return "化身中";
    return `ラウンド${p.round}<small>${p.when}</small>`;
  }

  // 戦闘予測(原作の戦闘予測風)。base:化身予定を計算する元のユニット(開始時の状態)
  function renderForecast(el, L, R, base) {
    // 前の数字を覚えておき、変わったところを光らせる
    const before = {};
    $$("[data-fk]", el).forEach((n) => { before[n.dataset.fk] = n.textContent; });
    const f = B.forecast(L, R);
    const danger = (c) => (c.effective ? '<span class="danger">⚠特効</span>' : "");
    const row = (label, a, b, cls = "", key = "") => `<div class="fc-row ${cls}"><span class="fc-v"${key ? ` data-fk="${key}-l"` : ""}>${a}</span><span class="fc-k">${label}</span><span class="fc-v"${key ? ` data-fk="${key}-r"` : ""}>${b}</span></div>`;
    // 補正の合計(属性・バイオリズム・3すくみ・特効・武器の効果)
    const bl = B.bonusSummary(L, R), br = B.bonusSummary(R, L);
    const bonus = (label, k) => {
      const cell = (v) => `<span class="${v > 0 ? "up" : v < 0 ? "down" : "zero"}">${UI.bonusText(v)}</span>`;
      return row(label, cell(bl[k]), cell(br[k]), "fc-bonus");
    };
    const pl = B.transformPlan(base.L), pr = B.transformPlan(base.R);
    const plan = pl || pr ? `${row("化身<br>予定", planText(pl), planText(pr), "fc-plan")}<p class="fc-note">※ダメージを受けると早まります</p>` : "";
    el.innerHTML = `
      <div class="fc-head">
        <span class="fc-name">${UI.esc(L.name)}${f.right.effective ? '<span class="danger" title="相手の武器が特効">⚠</span>' : ""}${fcFormBtn(el, "left", L)}</span>
        <span class="fc-k">戦闘予測</span>
        <span class="fc-name">${fcFormBtn(el, "right", R)}${f.left.effective ? '<span class="danger" title="相手の武器が特効">⚠</span>' : ""}${UI.esc(R.name)}</span>
      </div>
      ${row("武器", `${fcWeaponName(el, "left", L)}${UI.triMark(f.left.tri)}`, `${UI.triMark(f.right.tri)}${fcWeaponName(el, "right", R)}`, "fc-small")}
      ${row("HP", L.hp, R.hp)}
      ${row("威力", dmgText(f.left) + danger(f.left), danger(f.right) + dmgText(f.right, true), "", "mt")}
      ${row("命中", f.left.hit, f.right.hit, "", "hit")}
      ${row("必殺", f.left.crit, f.right.crit, "", "crit")}
      ${row("攻速", f.left.as, f.right.as, "", "as")}
      ${plan}
      <div class="fc-section">補正</div>
      ${bonus("攻撃", "attack")}
      ${bonus("防御", "defense")}
      ${bonus("命中", "hit")}
      ${bonus("回避", "avoid")}
      ${bonus("必殺", "crit")}`;
    if (el.id === "forecast") renderPtMini(L, R, f);
    $$("[data-fk]", el).forEach((n) => {
      const old = before[n.dataset.fk];
      if (old === undefined || old === n.textContent) return;
      const up = parseFloat(n.textContent) > parseFloat(old);
      flash(n, up ? "fc-up" : "fc-down");
    });
  }

  // v1.8.3:戦闘予測の武器の名前を押すと、その場で武器を変えられる(バトル準備の戦闘予測だけ)。
  //   変えられないとき(武器が1つだけ・アーケードの敵)は、今までどおりの文字
  function fcCanChange(side) {
    if (!prep[side] || (arcMatch && side === "right")) return false;
    const c = charFor(side);
    return !!c && c.weapons.filter((id) => UI.charWeapon(c, id)).length > 1;
  }
  function fcWeaponName(el, side, u) {
    if (el.id !== "forecast" || !fcCanChange(side)) return UI.esc(u.weapon.name);
    return `<button type="button" class="fc-wbtn" data-side="${side}" title="押すと次の武器に変わります">${UI.esc(u.weapon.name)}<i aria-hidden="true">⇄</i></button>`;
  }
  function fcCloseMenu() { $$("#forecast .fc-wmenu").forEach((m) => m.parentNode.removeChild(m)); }
  function fcOpenMenu(btn) {
    const side = btn.dataset.side;
    const had = $(`#forecast .fc-wmenu[data-side="${side}"]`);
    fcCloseMenu();
    if (had) return; // もう一度押したら閉じる
    const { L, R } = prepUnits();
    const me = side === "left" ? L : R, foe = side === "left" ? R : L;
    const c = me.char;
    const items = c.weapons.map((id) => {
      const w = UI.charWeapon(c, id);
      if (!w) return "";
      const tri = B.triangle(w, foe.weapon);
      return `<button type="button" class="fc-witem${id === me.weapon.id ? " on" : ""}" role="option" aria-selected="${id === me.weapon.id}" data-side="${side}" data-id="${UI.esc(id)}">${UI.esc(w.name)}${UI.triMark(tri)}<small>威力${w.might} 命中${w.hit} 必殺${w.crit} 重さ${w.weight}</small></button>`;
    }).join("");
    const menu = document.createElement("div");
    menu.className = `fc-wmenu ${side}`;
    menu.dataset.side = side;
    menu.setAttribute("role", "listbox");
    menu.innerHTML = items;
    const fc = $("#forecast");
    fc.appendChild(menu);
    const fr = fc.getBoundingClientRect(), br = btn.getBoundingClientRect();
    menu.style.top = `${br.bottom - fr.top + 2}px`;
  }
  // v2.1.6:武器の名前を押すたびに、持っている武器を順番に装備する(ガトー指示。前は一覧から選んだ)
  function fcNextWeapon(side) {
    if (!fcCanChange(side)) return;
    const { L, R } = prepUnits();
    const me = side === "left" ? L : R, c = me.char;
    const ids = [...new Set(c.weapons.filter((id) => UI.charWeapon(c, id)))];
    const i = ids.indexOf(me.weapon.id);
    fcChooseWeapon(side, ids[(i + 1) % ids.length]);
  }
  function fcChooseWeapon(side, id) {
    fcCloseMenu();
    if (!fcCanChange(side) || prep[side].weaponId === id) return;
    prep[side].weaponId = id;
    if (tourMatch) { tourState.weapons[prep[side].charId] = id; saveTour(); }
    if (arcMatch && side === "left") { arcState.weapon = id; saveArc(); }
    renderPrepSides();
  }
  $("#forecast").addEventListener("click", (e) => {
    const item = e.target.closest(".fc-witem");
    if (item) { e.preventDefault(); fcChooseWeapon(item.dataset.side, item.dataset.id); return; }
    const b = e.target.closest(".fc-wbtn");
    if (b) { e.preventDefault(); fcNextWeapon(b.dataset.side); return; }
    // v1.8.4:ラグズの名前の横の「化身」ボタンで、化身後/化身前の戦闘予測を切りかえる(能力値のスイッチと同じ)
    const t = e.target.closest(".fc-form");
    if (t) { e.preventDefault(); switchView(t.dataset.side, prep[t.dataset.side].view === "transformed" ? "human" : "transformed"); }
  });
  // v1.8.4:戦闘予測の名前の横の「化身」ボタン(ラグズだけ。ずっと化身しているキャラ・アーケードの敵の化身中は出さない)
  function fcFormBtn(el, side, u) {
    if (el.id !== "forecast" || !u.laguz || !prep[side]) return "";
    const c = charFor(side);
    if (!c || !c.statsHuman || c.alwaysTransformed) return "";
    const on = prep[side].view === "transformed";
    return `<button type="button" class="fc-form${on ? " on" : ""}" data-side="${side}" aria-pressed="${on}" title="${on ? "押すと化身前の戦闘予測" : "押すと化身後の戦闘予測"}">${on ? "化身中" : "化身"}</button>`;
  }
  document.addEventListener("click", (e) => { if (!e.target.closest("#forecast .fc-wmenu, #forecast .fc-wbtn")) fcCloseMenu(); });

  // ================= v1.6.6:スマホ縦向きのバトル準備 =================
  // 1P・2P・対戦(戦闘予測)のタブ、画面の下に固定する小さな戦闘予測、武器の「変更」、⚙設定。
  // どれも縦向きのときだけ見える(PC・横向きでは CSS で隠している)
  let ptTab = "left";
  function setPtTab(tab) {
    ptTab = tab;
    $("#screen-prep").dataset.ptab = tab; prepPad(); // v2.0.3
    $$("#pt-tabs .pt-tab").forEach((b) => { b.classList.toggle("on", b.dataset.ptab === tab); b.setAttribute("aria-selected", b.dataset.ptab === tab ? "true" : "false"); });
  }
  setPtTab("left");
  $("#pt-tabs").addEventListener("click", (e) => {
    const b = e.target.closest(".pt-tab");
    if (b) { setPtTab(b.dataset.ptab); window.scrollTo(0, 0); }
  });
  function renderPtMini(L, R, f) {
    const cell = (v) => `<b>${v}</b>`;
    $("#pt-mini").innerHTML = `<span></span><span>HP</span><span>威力</span><span>命中</span><span>必殺</span><span>攻速</span>
      <span class="pm-name l">${UI.esc(L.name)}</span>${cell(L.hp)}${cell(pmDmg(f.left))}${cell(f.left.hit)}${cell(f.left.crit)}${cell(f.left.as)}
      <span class="pm-name r">${UI.esc(R.name)}</span>${cell(R.hp)}${cell(pmDmg(f.right))}${cell(f.right.hit)}${cell(f.right.crit)}${cell(f.right.as)}`;
  }
  // v1.9.5:小さな戦闘予測の威力は、数字をほかの欄と同じ中央に置き、×2・×4 は数字の右に添える
  //   (前は「18 ×2」をまとめて中央にしていたので、×2 があると数字が左にずれていた。ガトー指示)
  function pmDmg(c) {
    return `<span class="pm-dmg">${c.damage}${timesMark(c)}</span>`;
  }
  // v1.6.7:武器は縦向きでも最初から全部見せる(「変更」ボタンは削除)。スキルの効果は ⓘ で開く
  // v1.8.6:スマホでは ⓘ ではなく、スキルの札(ボタン)を押すと効果が開く(ガトー指示)。ⓘ はスキルを選ぶ欄(札がない)のときだけ
  $("#prep-body").addEventListener("click", (e) => {
    // v1.9.0:アーケードのアイテム(化身の石を使う・半化身の腕輪の着け外し)
    // v2.0.7:装備品の着けかえ(1つだけ)
    const ae = e.target.closest("[data-arcequip]");
    if (ae && arcMatch && arcState) {
      A_.equipGear(arcState, arcState.equip === ae.dataset.arcequip ? null : ae.dataset.arcequip);
      saveArc(); renderPrepSides();
      return;
    }
    const ai = e.target.closest("[data-arcitem]");
    if (ai && arcMatch && arcState) {
      if (ai.dataset.arcitem === "stone") arcState.useStone = !arcState.useStone;
      if (ai.dataset.arcitem === "holy") arcState.useHoly = !arcState.useHoly; // v2.0.0
      if (A_.USE_ITEMS[ai.dataset.arcitem]) A_.toggleUseItem(arcState, ai.dataset.arcitem); // v2.0.6:野生の血・潜伏の香・王者の咆哮石
      if (ai.dataset.arcitem === "bracelet") arcState.braceletOn = !arcState.braceletOn;
      const lag = charFor("left");
      if (lag.alwaysTransformed || lag.gaugeStart >= 20) prep.left.view = "transformed";
      saveArc(); renderPrepSides();
      return;
    }
    const chip = e.target.closest(".skill-pick .skill-chip");
    const b = e.target.closest(".pt-info") || (chip && $(".pt-info", chip.closest(".skill-pick")));
    if (!b) return;
    e.preventDefault();
    const side = b.dataset.side;
    ptInfoOpen[side] = !ptInfoOpen[side];
    const row = b.closest(".skill-pick");
    row.classList.toggle("info-open", ptInfoOpen[side]);
    b.setAttribute("aria-expanded", ptInfoOpen[side] ? "true" : "false");
  });
  const ptSetting = (open) => $("#screen-prep").classList.toggle("pt-set-open", open);
  $("#btn-pt-gear").addEventListener("click", () => ptSetting(true));
  $("#btn-pt-close").addEventListener("click", () => ptSetting(false));
  // 設定の外側(暗いところ)をタップしても閉じる
  $("#battle-options").addEventListener("click", (e) => { if (e.target === e.currentTarget && $("#screen-prep").classList.contains("pt-set-open")) ptSetting(false); });

  // ================= ルーレット(スキル 3秒 → 先攻・後攻 1秒) =================
  // v1.4.3:ルーレットはタップで飛ばせる(rouletteSkip が true の間は待たない)
  let rouletteSkip = false;
  let rouletteWake = null;
  const sleep = (ms) => new Promise((r) => {
    if (rouletteSkip) return r();
    const t = setTimeout(done, ms);
    function done() { clearTimeout(t); rouletteWake = null; r(); }
    rouletteWake = done;
  });
  $("#roulette").addEventListener("click", () => { rouletteSkip = true; if (rouletteWake) rouletteWake(); });

  function spin(durationMs, onTick) {
    return new Promise((resolve) => {
      const start = performance.now();
      (function tick() {
        const t = performance.now() - start;
        if (t >= durationMs || rouletteSkip) return resolve();
        onTick();
        const p = t / durationMs;
        setTimeout(tick, 50 + p * p * 260); // だんだん遅くなる
      })();
    });
  }

  // keepSkills:スキルはそのまま(抽選しない)。noSkills(v1.4.3):スキル抽選OFF(先攻・後攻だけ)
  // spinSides(v1.6.0):ルーレットを回す側(アーケードは自分だけ。敵のスキルは決まっている)。省略すると両方
  const skillLabel = (u) => [u.skill, ...(u.extraSkills || [])].filter(Boolean).join("・") || "なし";
  // choose(v1.6.1):アーケード。先攻・後攻は「選ぶ権利」を決めて選ぶ(choose が先攻を返す)
  async function roulette(L, R, first, keepSkills, noSkills, spinSides, choose) {
    const ov = $("#roulette");
    const slots = { left: $('.roulette-slot[data-side="left"]', ov), right: $('.roulette-slot[data-side="right"]', ov) };
    const units = { left: L, right: R };
    rouletteSkip = false;
    for (const side of ["left", "right"]) {
      $(".r-name", slots[side]).textContent = units[side].name;
      slots[side].classList.remove("done", "first", "second", "lit", "rare");
    }
    ov.hidden = false;
    if (noSkills) {
      // スキルなし:すぐ先攻・後攻へ
    } else if (keepSkills || (spinSides && !spinSides.length)) {
      $("#roulette-title").textContent = spinSides ? "スキル" : "スキル(そのまま)";
      for (const side of ["left", "right"]) {
        $(".r-skill", slots[side]).textContent = skillLabel(units[side]);
        slots[side].classList.add("done");
        slots[side].classList.toggle("rare", isRare(units[side].skill));
      }
      await sleep(800);
    } else {
      $("#roulette-title").textContent = "スキル抽選";
      const spinning = spinSides || ["left", "right"];
      for (const side of ["left", "right"]) {
        if (spinning.includes(side)) continue;
        $(".r-skill", slots[side]).textContent = skillLabel(units[side]); // 決まっている側(アーケードの敵)
        slots[side].classList.add("done");
      }
      // v1.3.4:回っている間も本番と同じ抽選(陽光は魔法系だけ・女神の加護はめったに出ない)
      // v1.9.5:スキル2つ(抽選)のときは、回っている間も2つ
      await spin(C.rouletteMs, () => { for (const side of spinning) { const u = units[side], a = B.drawSkill(u, battleRng); $(".r-skill", slots[side]).textContent = u.extraSkills && u.extraSkills.length && !spinSides ? `${a}・${B.drawSkill(u, battleRng, [a])}` : a; } });
      for (const side of ["left", "right"]) {
        $(".r-skill", slots[side]).textContent = skillLabel(units[side]);
        slots[side].classList.add("done");
        slots[side].classList.toggle("rare", isRare(units[side].skill)); // レアスキルは虹色
      }
      await sleep(900);
    }

    if (choose) {
      const f = await choose(slots, units);
      ov.hidden = true;
      return f;
    }
    // 先攻・後攻
    $("#roulette-title").textContent = "先攻・後攻";
    for (const side of ["left", "right"]) {
      slots[side].classList.remove("done", "rare");
      $(".r-skill", slots[side]).textContent = "?";
    }
    let lit = "left";
    await spin(C.firstRouletteMs, () => {
      lit = lit === "left" ? "right" : "left";
      for (const side of ["left", "right"]) slots[side].classList.toggle("lit", side === lit);
    });
    for (const side of ["left", "right"]) {
      const isFirst = side === first.side;
      slots[side].classList.remove("lit");
      slots[side].classList.add(isFirst ? "first" : "second", "done");
      $(".r-skill", slots[side]).textContent = isFirst ? "先攻" : "後攻";
    }
    await sleep(1000);
    ov.hidden = true;
    return first;
  }

  // ---- v1.6.1:アーケードの先攻・後攻(選ぶ権利をルーレットで決める) ----
  // 待ち伏せ・必ず先攻の武器があるときは、今までどおり(選べない)
  async function arcChooseFirst(L, R, slots, units, fx) {
    const choiceText = $("#roulette-choice-text"), choiceBox = $("#roulette-choice");
    const lp = B.hasSkill(L, R, "待ち伏せ") || L.weapon.alwaysFirst, rp = B.hasSkill(R, L, "待ち伏せ") || R.weapon.alwaysFirst;
    const reset = () => { for (const side of ["left", "right"]) { slots[side].classList.remove("done", "rare", "first", "second", "lit"); $(".r-skill", slots[side]).textContent = "?"; } };
    const show = (firstSide) => {
      for (const side of ["left", "right"]) {
        const isFirst = side === firstSide;
        slots[side].classList.remove("lit", "first", "second");
        slots[side].classList.add(isFirst ? "first" : "second", "done");
        $(".r-skill", slots[side]).textContent = isFirst ? "先攻" : "後攻";
      }
    };
    reset();
    if (lp || rp) {
      const d = B.decideFirst(L, R, battleRng);
      $("#roulette-title").textContent = "先攻・後攻";
      show(d.side);
      choiceText.hidden = false;
      choiceText.textContent = `${units[d.side].name}が先攻${d.reason}`;
      await sleep(1400);
      choiceText.hidden = true;
      return d;
    }
    $("#roulette-title").textContent = "先攻・後攻を選ぶ権利";
    let lit = "left";
    if (fx) {
      await spin(C.firstRouletteMs, () => {
        lit = lit === "left" ? "right" : "left";
        for (const side of ["left", "right"]) slots[side].classList.toggle("lit", side === lit);
      });
    }
    const holder = battleRng.next() < 0.5 ? "left" : "right";
    for (const side of ["left", "right"]) {
      slots[side].classList.remove("lit");
      slots[side].classList.toggle("first", side === holder);
      slots[side].classList.toggle("second", side !== holder);
      slots[side].classList.add("done");
      $(".r-skill", slots[side]).textContent = side === holder ? "選ぶ権利!" : "―";
    }
    choiceText.hidden = false;
    let firstSide;
    if (holder === "left") {
      choiceText.textContent = `${L.name}が選べます。先攻にしますか?後攻にしますか?`;
      choiceBox.hidden = false;
      firstSide = await new Promise((resolve) => {
        choiceBox.onclick = (e) => {
          e.stopPropagation();
          const b = e.target.closest("[data-first]");
          if (!b) return;
          choiceBox.onclick = null;
          resolve(b.dataset.first === "me" ? "left" : "right");
        };
      });
      choiceBox.hidden = true;
      rouletteSkip = false;
    } else {
      // 敵は、先攻・後攻のどちらが勝ちやすいかを試してから選ぶ
      const wantFirst = enemyWantsFirst(L, R);
      firstSide = wantFirst ? "right" : "left";
      choiceText.textContent = `${R.name}が選びます…`;
      await sleep(900);
    }
    const chooser = holder === "left" ? L : R;
    const pickedFirst = firstSide === holder;
    show(firstSide);
    choiceText.textContent = `${chooser.name}は${pickedFirst ? "先攻" : "後攻"}を選んだ`;
    await sleep(1100);
    choiceText.hidden = true;
    return { side: firstSide, reason: `(${chooser.name}が${pickedFirst ? "先攻" : "後攻"}を選んだ)` };
  }
  // 敵の選び方:先攻・後攻でそれぞれ何回か戦わせて、勝ちが多いほう(同じなら先攻)
  function enemyWantsFirst(L, R) {
    const extra = battleExtra();
    let first = 0, second = 0;
    // v1.6.2:ラウンドの制限(20体目の漆黒の騎士)は、引き分け = 敵の勝ち
    const enemyWins = (w) => w === "right" || (extra.timeLimit && w === "draw");
    for (let i = 0; i < 100; i++) {
      if (enemyWins(B.simulate(B.cloneUnit(L), B.cloneUnit(R), battleRng, { firstSide: "right", ...extra }).winner)) first++;
      if (enemyWins(B.simulate(B.cloneUnit(L), B.cloneUnit(R), battleRng, { firstSide: "left", ...extra }).winner)) second++;
    }
    return first >= second;
  }
  // v1.6.1:アイクモードの11体目(漆黒の騎士)はラウンド1だけ
  // v1.6.2:20体目の漆黒の騎士は10ラウンドまで(倒せなければ負け)
  function battleExtra(arc = arcMatch) {
    const en = arc && arcState ? arcState.enemies[arc.stage] : null;
    if (en && en.roundOne) return { maxRounds: 1, drawText: "ラウンド1が終わった", roundOne: true };
    if (en && en.roundLimit) return { maxRounds: en.roundLimit, drawText: `${en.roundLimit}ラウンドまでに${en.name}を倒せなかった…`, timeLimit: true };
    return {};
  }

  const isRare = (name) => { const s = UI.skillInfo(name); return !!(s && s.rare); };

  // ================= バトル =================
  const battle = { L: null, R: null, events: [], idx: 0, token: 0, speed: 1, skip: false, wake: null, lastSkills: null };

  function stopBattle() {
    battle.token++;
    battle.skip = false;
    animStop(); // v1.8.0:戦闘アニメの途中なら最後まで進めて止める
    if (battle.wake) battle.wake();
    $("#roulette").hidden = true;
    $("#tt-pick").hidden = true; // v1.7.0
    if (ttPickResolve) { const r = ttPickResolve; ttPickResolve = null; r(null); }
    if (ttCoverResolve) ttCoverResolve(false); // v1.7.3:2P対戦の交代の幕
    $("#arena").classList.remove("slowmo", "ko-dim");
    $$(".fighter").forEach((f) => f.classList.remove("attacking", "desc-open"));
  }

  // 待つ(スキップ・画面移動で即終了)。中断されたら false
  function wait(ms, token) {
    return new Promise((resolve) => {
      if (battle.skip || token !== battle.token) return resolve(token === battle.token);
      const t = setTimeout(done, ms * battle.speed);
      function done() { clearTimeout(t); battle.wake = null; resolve(token === battle.token); }
      battle.wake = done;
    });
  }

  // ================= バトルのオプション(v1.4.3) =================
  // bestOf:何本先取か(1〜3)/ skills:スキル抽選のON/OFF / rouletteFx:抽選・先攻後攻の演出のON/OFF
  const OPT_KEY = "arenaBattle.battleOptions";
  const battleOpts = { bestOf: 1, skills: true, rouletteFx: true, skillPick: false, skillPick2: false }; // v1.9.3:skillPick2 = スキル2つ
  try { Object.assign(battleOpts, JSON.parse(global.localStorage.getItem(OPT_KEY) || "{}")); } catch (e) { /* 初期値のまま */ }
  battleOpts.bestOf = [1, 2, 3].includes(battleOpts.bestOf) ? battleOpts.bestOf : 1;
  function saveOpts() {
    try { global.localStorage.setItem(OPT_KEY, JSON.stringify(battleOpts)); } catch (e) { /* 保存できなくても動く */ }
  }
  function renderOpts() {
    $$(".bo-btn").forEach((b) => { const on = Number(b.dataset.bestof) === battleOpts.bestOf; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    $("#opt-skills").checked = battleOpts.skills;
    $("#opt-roulette").checked = battleOpts.rouletteFx;
    // v1.5.0:スキル選択がONのときは、スキル抽選・抽選の演出は使わない(スイッチを薄く)
    $("#opt-skillpick").checked = battleOpts.skillPick;
    $("#opt-skillpick2").checked = !!battleOpts.skillPick2; // v1.9.3
    for (const id of ["#opt-skills", "#opt-roulette"]) {
      $(id).disabled = battleOpts.skillPick;
      $(id).closest(".fx-toggle").classList.toggle("off", battleOpts.skillPick);
    }
  }
  $("#battle-options").addEventListener("click", (e) => {
    const b = e.target.closest(".bo-btn");
    if (!b) return;
    battleOpts.bestOf = Number(b.dataset.bestof);
    saveOpts(); renderOpts();
  });
  $("#opt-skills").addEventListener("change", (e) => { battleOpts.skills = e.target.checked; saveOpts(); });
  $("#opt-roulette").addEventListener("change", (e) => { battleOpts.rouletteFx = e.target.checked; saveOpts(); });
  $("#opt-skillpick").addEventListener("change", (e) => {
    battleOpts.skillPick = e.target.checked;
    // v1.9.5:スキル2つはスキル選択と別のスイッチに(OFF にしてもスキル2つはそのまま。スキル2つ+抽選ができる)
    saveOpts(); renderOpts();
    if ($("#screen-prep").classList.contains("active") && prep.left) renderPrepSides();
  });
  // v1.9.3:スキル2つ(スキル選択で2つまで選べる)。ONにするとスキル選択もONになる
  $("#opt-skillpick2").addEventListener("change", (e) => {
    battleOpts.skillPick2 = e.target.checked;
    // v1.9.5:前は ON にするとスキル選択も ON になっていた。今はスキル抽選のままでも2つ(ガトー指示)
    saveOpts(); renderOpts();
    if ($("#screen-prep").classList.contains("active") && prep.left) renderPrepSides();
  });
  renderOpts();

  // ================= v1.8.0:戦闘アニメ =================
  // 設定で「戦闘アニメ」をONにすると、バトル画面のキャラ枠の上に、ドット絵の戦闘アニメ(js/battleanim.js)を重ねて見せる。
  // 攻撃(流星・天空などの連続攻撃、勇者の武器・ぶちかましの2回目も1回の動きにまとめる)・奥義・化身はアニメで見せ、
  // 命中・必殺・ダメージ・回復はゲームの計算のまま。ROUND・スキルの帯・K.O. などは今までどおりアニメの上に出る。OFFなら今までどおり
  const BA = global.BattleAnim || null;
  const ANIM_KEY = "arenaBattle.battleAnim";
  let animPref = false;
  try { animPref = global.localStorage.getItem(ANIM_KEY) === "1"; } catch (e) { /* 初期値のまま(OFF) */ }
  const anim = { pend: {}, quiet: new WeakSet(), shown: false, syncing: false, guardQ: [] };
  const animActive = () => !!BA && animPref && anim.shown;
  // ゲームの奥義 → アニメの奥義
  const ANIM_OUGI = { 流星: "meteor", 月光: "luna", 太陽: "sol", 天空: "aether", 瞬殺: "lethal", 陽光: "sunray", 鳴動: "quake", 衝撃: "impact", 狙撃: "snipe", 咆哮: "roar", 地の祝福: "earth", 空の祝福: "sky" };
  const ANIM_SELF = new Set(["roar", "earth", "sky"]);
  function animSaveRender() {
    try { global.localStorage.setItem(ANIM_KEY, animPref ? "1" : "0"); } catch (e) { /* 保存できなくても動く */ }
    const box = $("#opt-anim");
    if (box) box.checked = animPref;
    const btn = $("#btn-anim");
    if (btn) { btn.textContent = animPref ? "戦闘アニメ:ON" : "戦闘アニメ:OFF"; btn.classList.toggle("on", animPref); }
    hudRender();
  }
  // v1.9.9:戦闘アニメの情報ウィンドウ(下のパネル)を閉じる/開く。閉じると、パネルに隠れていた背景(地面・天候)が見える。
  //   バトル画面の「情報:表示/閉じる」ボタンで切りかえ。戦闘アニメがONのときだけボタンを出す。設定は保存(次の対戦もそのまま)
  const HUD_KEY = "arenaBattle.animHud";
  let hudPref = true;
  try { hudPref = global.localStorage.getItem(HUD_KEY) !== "0"; } catch (e) { /* 初期値のまま(表示) */ }
  function hudRender() {
    if (BA && BA.setHud) BA.setHud(hudPref);
    const b = $("#btn-hud");
    if (b) { b.textContent = hudPref ? "情報:表示" : "情報:閉じる"; b.setAttribute("aria-pressed", hudPref ? "false" : "true"); b.hidden = !BA || !animPref; }
    // スマホ縦は下のボタンの列に入りきらないので、アニメの右上(絵の外の黒いところ)に小さいボタン(▼情報=押すと閉じる/▲情報=押すと開く)
    $$(".ba-hud-tab").forEach((t) => { t.textContent = hudPref ? "▼情報" : "▲情報"; t.setAttribute("aria-pressed", hudPref ? "false" : "true"); });
    if (typeof frameRender === "function") frameRender(); // v2.0.7
  }
  function hudToggle() {
    hudPref = !hudPref;
    try { global.localStorage.setItem(HUD_KEY, hudPref ? "1" : "0"); } catch (e) { /* 保存できなくても動く */ }
    hudRender();
  }
  $("#btn-hud") && $("#btn-hud").addEventListener("click", hudToggle);
  // v2.0.7:情報ウィンドウの枠。"normal"(いつもの枠)/"gold"(金の飾り枠)。バトル画面の「枠」ボタン・背景の設定で切りかえ、保存する(ガトー指示)
  const FRAME_KEY = "arenaBattle.animFrame";
  var framePref = "normal"; // var:hudRender から先に呼ばれても動くように
  try { framePref = global.localStorage.getItem(FRAME_KEY) === "gold" ? "gold" : "normal"; } catch (e) { /* いつもの枠 */ }
  function frameRender() {
    if (BA && BA.setFrame) BA.setFrame(framePref);
    const b = $("#btn-frame");
    if (b) { b.textContent = framePref === "gold" ? "枠:金" : "枠:いつもの"; b.hidden = !BA || !animPref; }
    $$("#bg-frame .bo-btn").forEach((x) => { const on = x.dataset.frame === framePref; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
  }
  function frameSet(v) {
    framePref = v === "gold" ? "gold" : "normal";
    try { global.localStorage.setItem(FRAME_KEY, framePref); } catch (e) { /* 保存できなくても動く */ }
    frameRender();
  }
  $("#btn-frame") && $("#btn-frame").addEventListener("click", () => frameSet(framePref === "gold" ? "normal" : "gold"));
  function hudTab(arena) {
    const wrap = $(".ba-wrap", arena);
    if (!wrap || $(".ba-hud-tab", wrap)) return hudRender();
    const t = document.createElement("button");
    t.type = "button"; t.className = "btn btn-small ba-hud-tab"; t.title = "戦闘アニメの情報ウィンドウ(名前・HPなど)を閉じる/開く";
    t.addEventListener("click", (e) => { e.stopPropagation(); hudToggle(); });
    wrap.appendChild(t);
    hudRender();
  }

  const oldSwordId = (id, c) => (id === "allen" && c && isOldSword(c.id) ? "allen_old" : id);
  // 画面に出ているキャラ枠から、アニメの2人を作る(HP・威力・命中・必殺は画面の数字のまま)
  function animDesc(side) {
    const u = side === "left" ? battle.L : battle.R;
    const el = fighterEl(side);
    const c = u.char || {};
    const w = u.weapon || {};
    const num = (sel, d) => { const n = $(sel, el); const v = n ? Number(n.textContent) : NaN; return Number.isFinite(v) ? v : d; };
    const colorName = (c.inputs && c.inputs.color) || ((C.colors || []).find((x) => x.hex === c.colorHex) || {}).name || "";
    const className = (battle.cls && battle.cls[side]) || u.className || c.className || "";
    const moveType = u.moveType || c.moveType || (DB.classByName[className] || {}).moveType || "";
    return {
      // v1.8.6:ちくわソードはどの職業も持てるので、見た目は職業のいつもの武器で決める(槍の騎馬が剣の騎馬に変わらない)
      id: oldSwordId(BA.spriteFor({ special: c.blackKnight ? "kuro" : c.ashnard ? "ashnard" : "", className, gender: c.gender, race: c.race, category: w.chikuwa ? ((DB.classByName[className] || {}).weaponCategories || [w.category])[0] : w.category, moveType }), c),
      name: u.name, cls: className, wpn: w.name || "",
      hp: num(".hp-cur", u.hp), max: (battle.maxHp && battle.maxHp[side]) || u.maxHp,
      st: { dmg: num('[data-k="damage"] .n', 0), hit: num('[data-k="hit"] .n', 0), crt: num('[data-k="crit"] .n', 0), times: animTimes(el), eff: animEff(side) },
      elems: animElems(side), // v1.8.4:属性(パネルの名前の右・戦う前の頭の上)
      skills: animSkills(side),
      gauge: u.laguz ? { gauge: u.laguz.gauge, max: C.laguzGauge.max, transformed: !!u.laguz.transformed } : null, // v1.8.3
      color: colorName, transformed: el.classList.contains("transformed"), move: { category: w.category },
      ike: !!c.ike, // v1.9.0:アイクだけの天空
      ashForm: c.ashnard || 0, // v2.0.9:アシュナードの変身前(1)は人の肌の色
      skin: c.skin || "", // v2.1.0:ブライスは色黒
    };
  }
  // v1.8.4:特効(ATK の数字を光沢のある緑に)・属性(受け継いだ属性も)
  function animEff(side) {
    const u = side === "left" ? battle.L : battle.R, foe = side === "left" ? battle.R : battle.L;
    try { return !!(u && foe && u.weapon && DB.isEffective(u.weapon, foe.className)); } catch (e) { return false; }
  }
  function animElems(side) {
    const u = side === "left" ? battle.L : battle.R;
    const c = (u && u.char) || {};
    return [c.element, c.element2, c.element3, c.element4].filter((x) => x && x !== "なし");
  }
  // v1.8.1:ATK の「×2」(追撃・勇者の武器で2回以上攻撃できるとき)。キャラ枠の威力の表示から読む
  function animTimes(el) {
    const x = $('[data-k="damage"] .x2 i', el);
    const n = x ? Number(String(x.textContent).replace(/[^0-9]/g, "")) : 1;
    return n > 1 ? n : 1;
  }
  // v1.8.1:パネルのクラス/武器の下に出すスキル。キャラ枠に見えているスキル(3on3の相手のまだ出ていないスキルは出さない)
  function animSkills(side) {
    return $$(".fighter-row .skills .skill-chip", fighterEl(side)).map((c) => c.textContent.trim()).filter(Boolean);
  }
  // v2.0.9:ボス戦の背景を固定(ガトー指示)。漆黒の騎士 = 玉座の間・夜、アシュナード = 城の中庭・昼・曇り(変身後は雷雨)
  //   背景の設定(ランダムなど)より優先する。描き直すたび(援軍・変身も)に見るので、変身すると雷雨に変わる
  function bossScene() {
    const cs = [battle.L, battle.R].map((u) => (u && u.char) || {});
    if (cs.some((c) => c.ashnard === 2)) return { stage: "courtyard", time: "day", weather: "storm" };
    if (cs.some((c) => c.ashnard)) return { stage: "courtyard", time: "day", weather: "cloudy" };
    if (cs.some((c) => c.blackKnight && c.roundOne)) return { stage: "harbor", time: "day", weather: "none" }; // v2.1.1:11体目は港町(通称しっこくハウス。ガトー指示)
    if (cs.some((c) => c.blackKnight)) return { stage: "throne", time: "night", weather: "none" };
    // v2.1.0:アシュナードの前の4戦(21〜24体目。v2.1.2:5戦 21〜25体目)も、城の中庭・昼・曇りに固定(ガトー指示)
    if (cs.some((c) => c.ikeBonus)) return { stage: "courtyard", time: "day", weather: "cloudy" };
    if (cs.some((c) => c.glomel)) return { stage: "mountain", time: "day", weather: "none" }; // v2.1.4:16体目のグローメルは山・昼・天候なし(ガトー指示)
    return null;
  }
  // v2.1.6:撃破後の会話がある敵(アイクモードの16体目グローメル・20体目漆黒の騎士・25体目ブライス)
  function defeatTalkFoe() {
    if (!battle.arc || !arcState || !A_.isIke(arcState)) return false;
    const I = A_.IKE;
    if (battle.R && battle.R.char && battle.R.char.ashnard) return true; // v2.1.7:アシュナードは倒れても消えない(変身前はそのまま変身、変身後は竜だけ残る)
    return [I.GLOMEL, I.BOSS, I.BRYCE].includes(battle.arc.stage);
  }
  // 会話が終わったら消す(アニメなし=カードの表示のときは、カードをふっと消す)
  async function animVanish(side) {
    if (BA && anim.shown && BA.vanish) { await BA.vanish(side); return; }
    const el = fighterEl(side);
    if (el && el.classList.contains("loser")) { flash(el, "vanish-fx"); await new Promise((r) => setTimeout(r, 2600)); el.classList.add("vanished"); }
  }
  function animSetup() {
    const arena = $("#arena");
    if (!BA || !animPref || !battle.L || !battle.R) {
      if (anim.shown && BA) BA.unmount();
      anim.shown = false;
      arena.classList.remove("ba-on");
      return;
    }
    anim.pend = {};
    anim.guardQ = []; // v1.8.5
    const bs = bossScene(); // v2.0.9:漆黒の騎士・アシュナード戦は背景を固定
    if (bs && BA.setScene) BA.setScene(bs);
    BA.setSpeed(battle.speed);
    BA.setup(animDesc("left"), animDesc("right"));
    if (BA.holdKo) BA.holdKo("right", defeatTalkFoe()); // v2.1.6:撃破後の会話がある敵は、会話が終わるまで消えない
    if (BA.holdKo) BA.holdKo("left", !!(battle.L && battle.L.char && battle.L.char.ashAlly)); // v2.1.7:援軍は散り際のセリフが終わるまで消えない
    BA.mount(arena);
    hudTab(arena); // v1.9.9
    anim.bonusPending = !battle.idx; // v1.8.3:戦う前(最初のラウンド)に補正を出す
    anim.shown = true;
    arena.classList.add("ba-on");
  }
  function animStop() { if (BA && anim.shown) BA.flush(); }
  // v1.8.5:預かっていた防ぐスキルの記録(結果まで飛ばしたとき)
  function animFlushGuards() { for (const g of anim.guardQ.splice(0)) applyState(g); }
  // 化身などで威力・命中・必殺が変わったら、アニメの下の数字も合わせる
  function animStats(f) {
    if (!f) return;
    for (const side of ["left", "right"]) if (f[side]) BA.setStats(side, { dmg: f[side].damage, hit: f[side].hit, crt: f[side].crit, times: f[side].times || 1, eff: f[side].effective != null ? !!f[side].effective : animEff(side) });
  }
  function animSkillsSync() { for (const side of ["left", "right"]) BA.setSkills(side, animSkills(side)); }
  // 1つのイベントをアニメで見せる。true:見せ終わった(いつもの演出はしない)/ false:いつもの演出も続ける
  async function animEvent(e, token) {
    if (e.type === "round") { anim.pend = {}; animTurnTags(e.first); animBonusTags(); return false; }
    // v1.8.5:相手の攻撃を防ぐスキル(大盾・翼の守護・影)は、相手の攻撃が当たる瞬間に帯を出す
    //   (前は帯が先に出て、相手の攻撃は動かなかった)。ここでは預かるだけ
    if (e.type === "skill" && e.guardFor) { anim.guardQ.push(e); return true; }
    // v1.8.5:『キャンセル』で無効にされた攻撃も、攻撃の動きを見せてから「無効」→ v2.0.3:動きは出さず「無効」だけ
    if (e.type === "cancel") return animCancel(e, token);
    // v1.8.3:『空の祝福』は奥義の演出をやめて、『回復』と同じ回復の演出(緑の光と +の数字)にする
    if (e.type === "skill" && e.skill === "空の祝福" && e.heal) { animNote(e); return false; }
    if (e.type === "hit" || e.type === "miss") return animStrike(e, token);
    if (e.type === "skill" && e.ougi && ANIM_OUGI[e.skill]) {
      const k = ANIM_OUGI[e.skill];
      // v1.8.1:回復する奥義(空の祝福)は、先に回復したHPをアニメに送ると、アニメの回復と2回分増えてから元に戻って見えた。
      //   キャラ枠だけ先に合わせ、アニメのHPはアニメの回復で増やす(最後にゲームのHPにそろえる)
      anim.syncing = true;
      try { applyState(e); } finally { anim.syncing = false; }
      animSkillsSync();
      if (anim.quiet.has(e)) return true; // 狙撃:攻撃といっしょに見せた
      if (ANIM_SELF.has(k)) {
        BA.setSpeed(battle.speed);
        await BA.ougiSelf(e.actor, k, { heal: e.heal != null ? e.heal : null, down: !!e.target });
        for (const side of ["left", "right"]) BA.setHp(side, e.hp[side]);
        animStats(e.forecast);
        return token === battle.token;
      }
      anim.pend[e.actor] = k; // 次の攻撃を奥義の演出で見せる
      return true;
    }
    if (e.type === "transform" || e.type === "revert") {
      applyState(e);
      BA.setSpeed(battle.speed);
      await BA.transform(e.actor, e.type === "transform", null);
      animStats(e.forecast);
      return true;
    }
    animNote(e);
    return false;
  }
  // v1.8.2:ラウンドの最初に、アニメの画面の左と右へ「先攻」「後攻」を数秒(2.6秒)出す
  //         (キャラ枠の上の札はアニメに隠れて見えないため。左右から入ってきて、少しして消える)
  function animTurnTags(firstSide) {
    if (!firstSide || battle.skip) return;
    const arena = $("#arena");
    $$(".ba-turn", arena).forEach((t) => t.remove());
    // v1.9.3:札は画面の端ではなく、アニメの絵の左半分・右半分のまん中に(中央ぞろえ。ガトー指示)
    let pos = null;
    const cv = $(".ba-canvas", arena);
    if (cv) {
      const ar = arena.getBoundingClientRect(), r = cv.getBoundingClientRect();
      const sc = Math.min(r.width / 256, r.height / 178);
      if (sc > 0) {
        const dw = 256 * sc, dh = 178 * sc, x0 = r.left - ar.left + (r.width - dw) / 2, y0 = r.top - ar.top + (r.height - dh) / 2;
        pos = { left: x0 + dw * 0.25, right: x0 + dw * 0.75, top: y0 + dh * 0.06 };
      }
    }
    for (const side of ["left", "right"]) {
      const tag = document.createElement("div");
      const isFirst = side === firstSide;
      tag.className = `ba-turn ${side} ${isFirst ? "first" : "second"}${pos ? " centered" : ""}`;
      tag.textContent = isFirst ? "先攻" : "後攻";
      if (pos) { tag.style.left = Math.round(pos[side]) + "px"; tag.style.right = "auto"; tag.style.top = Math.round(pos.top) + "px"; }
      arena.appendChild(tag);
      setTimeout(() => tag.remove(), 2700);
    }
  }
  // v1.8.3:戦う前に、キャラの頭の上へ補正(バトル準備の戦闘予測の「補正」と同じ数字)を約1.5秒。待たずに戦いは進む
  // v1.8.4:3秒に(1.5秒延長)。1行目に属性も出す
  function animBonusTags() {
    if (!anim.bonusPending || battle.skip) return;
    anim.bonusPending = false;
    const L = battle.L, R = battle.R;
    if (!L || !R) return;
    const LABELS = [["attack", "攻撃"], ["defense", "防御"], ["hit", "命中"], ["avoid", "回避"], ["crit", "必殺"]];
    for (const [side, u, foe] of [["left", L, R], ["right", R, L]]) {
      let b;
      try { b = B.bonusSummary(u, foe); } catch (err) { continue; }
      // v1.9.3:属性の補正が無効(相性の不利・能力勝負)なら、無効と分かるように出す(ガトー指示)
      // v1.9.4:相手の『属性吸収』で吸収されたときも無効
      const off = !animElems(side).length ? null : B.statsDuel(u, foe) ? "能力勝負" : B.elementDrained(u, foe) ? "属性吸収" : B.elementWeak(u, foe) ? "相性" : null;
      BA.bonusTag(side, LABELS.map(([k, label]) => ({ label, v: b[k] || 0 })), animElems(side), off); // v1.8.4:属性も
      if (BA.elemOff) BA.elemOff(side, !!off);
    }
  }
  // v2.0.9:属性の補正が無効かどうかを、アニメの情報ウィンドウの属性の札だけに入れ直す(頭の上の補正は出さない)
  function animElemOffSync() {
    if (!BA || !anim.shown || !BA.elemOff || !battle.L || !battle.R) return;
    for (const [side, u, foe] of [["left", battle.L, battle.R], ["right", battle.R, battle.L]]) {
      let off = null;
      try { off = !animElems(side).length ? null : B.statsDuel(u, foe) ? "能力勝負" : B.elementDrained(u, foe) ? "属性吸収" : B.elementWeak(u, foe) ? "相性" : null; } catch (err) { off = null; }
      BA.elemOff(side, !!off);
    }
  }
  // 攻撃以外のイベント:アニメの上にも数字・文字を出す
  function animNote(e) {
    animStats(e.forecast);
    if (e.type === "skill") animSkillsSync(); // v1.8.1:3on3で公開されたスキルなど
    switch (e.type) {
      case "status": BA.hurt(e.target, e.damage, e.hp[e.target], "#c890ff"); if (e.finishing) BA.ko(e.target); break;
      case "self": BA.hurt(e.target, e.damage, e.hp[e.target], "#ff9080"); if (e.finishing) BA.ko(e.target); break;
      case "heal": BA.heal(e.target, e.amount); break;
      case "skill":
        if (e.heal) BA.heal(e.actor, e.heal);
        if (e.buffText) BA.popAt(e.actor, e.buffText, "#ffe080", 8);
        if (e.elite) BA.popAt(e.actor, "クラスチェンジ", "#ffe080", 8);
        if (e.skill === "大器晩成") BA.popAt(e.actor, "能力アップ", "#ffe080", 8);
        if (e.target && e.skill === "咆哮") BA.popAt(e.target, "能力ダウン", "#ff9080", 8);
        break;
      case "crouch": BA.popAt(e.actor, e.lost ? "溜めが消えた" : "溜め…", e.lost ? "#c0c0c8" : "#ffd860", 8); break; // v2.0.3:雌伏
      case "sleep": BA.sleep(e.target, true); break;
      case "asleep": BA.popAt(e.actor, "Zzz…", "#c8d8ff", 8); break;
      case "wake": BA.sleep(e.actor, false); BA.popAt(e.actor, e.paralysis ? "麻痺が治った" : "目覚めた!", "#b0ffc0", 8); break;
      case "paralyze": BA.popAt(e.target, "麻痺", "#fff060", 10); break;
      case "break": BA.popAt(e.target, "武器破壊", "#ff9080", 8); break;
      case "spd-down": BA.popAt(e.target, e.label || `速さ-${e.amount}`, "#ff9080", 8); break;
      case "cancel": BA.popAt(e.actor, "無効", "#a8d8ff", 9); break;
      case "rage": if (e.on) BA.glow(e.actor, 60); break;
      case "ys": BA.popAt(e.actor, ysTag(e), /裏目/.test(e.text) ? "#ff9080" : /働かない/.test(e.text) ? "#c0c0c8" : "#ffd860", 8); break; // v2.0.1
      default: break;
    }
  }
  // v2.0.1:マイスキルの短い札
  const ysTag = (e) => /裏目/.test(e.text) ? "裏目……" : /働かない/.test(e.text) ? "マイスキル無効" : "マイスキル";
  // v1.8.5:『キャンセル』で無効にされた攻撃:攻撃の動き → 当たる瞬間に「無効」
  async function animCancel(e, token) {
    const T = e.actor === "left" ? "right" : "left";
    BA.setSpeed(battle.speed);
    // v2.0.3:キャンセルで無効になった攻撃は、攻撃の動きを出さない(ガトー指示)。攻撃する側に「無効」の札だけ出す
    void T;
    BA.popAt(e.actor, "無効", "#a8d8ff", 9);
    applyState(e);
    if (!battle.skip) await wait(700, token);
    return true;
  }
  // 攻撃をアニメで見せる。同じキャラの続けての攻撃(流星・天空・勇者の武器・ぶちかまし)は1回の動きにまとめる
  async function animStrike(e, token) {
    const evs = battle.events, start = battle.idx - 1;
    const A = e.actor, T = e.target;
    const att = A === "left" ? battle.L : battle.R;
    const fxGroup = e.fx === "meteor" || e.fx === "aether";
    const brave = !!(att && att.weapon && att.weapon.brave);
    // v1.8.1:『疾風の刃』の攻撃は、どの職業でもウインドの動き
    const isWind = (x) => typeof x.lead === "string" && x.lead.endsWith("の疾風の刃!");
    const wind = isWind(e);
    // v1.8.1:追撃(攻速の差)。勇者の武器以外で、同じキャラの攻撃が相手の攻撃をはさまずに続いたら(後攻の「攻撃+追撃」など)、
    //   1回の動きにまとめ、追撃はその場で続けて攻撃する(サンプル4の追撃の動き)
    let follows = 0;
    const isGuard = (x) => x.type === "skill" && x.guardFor === A; // v1.8.5:大盾・翼の守護・影
    // v1.8.5:流星・天空の途中で相手の『怒り』『勇将』が発動しても、奥義の動きを途中で切らない(前は残りの攻撃がふつうの攻撃になっていた)
    const between = (x) => ["heal", "spd-down", "status-add", "gauge"].includes(x.type) || isGuard(x) || (fxGroup && (x.type === "rage" || (x.type === "skill" && !x.ougi)));
    const strikes = [e];
    let last = start;
    for (let j = start + 1; j < evs.length; j++) {
      const x = evs[j], prev = strikes[strikes.length - 1];
      const isStrike = (x.type === "hit" || x.type === "miss") && x.actor === A && x.target === T && !prev.finishing;
      if (isStrike && ((fxGroup && x.fx === e.fx) || x.bodySlam || (brave && !x.fx && !e.fx && !x.instantKill && strikes.length < 2))) { strikes.push(x); last = j; continue; }
      if (isStrike && !brave && !fxGroup && !wind && !e.instantKill && !x.fx && !x.instantKill && !isWind(x) && !follows && !anim.pend[A]
        && evs.slice(start + 1, j).every((y) => y.type !== "skill" || isGuard(y))) { follows++; strikes.push(x); last = j; continue; }
      if (between(x)) continue;
      break;
    }
    // 攻撃のあとの回復(太陽・リザイア・ルーンソードなど)もまとめる
    // v2.1.0:当てたあとの能力ダウン(ライト・シャインの命中-5、手斧の速さ-1など)もまとめ、当たった瞬間にアニメの情報ウィンドウへ反映する
    //   (前は攻撃の動きが終わってから命中などが下がっていた。ガトー指示)
    for (let j = last + 1; j < evs.length && between(evs[j]); j++) if ((evs[j].type === "heal" && evs[j].actor === A) || (evs[j].type === "spd-down" && evs[j].actor === A && evs[j].target === T)) last = j;
    // 狙撃:当たったあとに発動するので、先に見つけて攻撃といっしょに見せる
    let ougi = e.instantKill ? "lethal" : anim.pend[A] || null;
    for (let j = last + 1; j < evs.length && j <= last + 8; j++) {
      const x = evs[j];
      if (["hit", "miss", "round", "end", "swap", "phase2"].includes(x.type)) break;
      if (x.type === "skill" && x.skill === "狙撃" && x.actor === A && !ougi) { ougi = "snipe"; anim.quiet.add(x); }
    }
    delete anim.pend[A];
    const group = evs.slice(start, last + 1);
    const recs = strikes.map((x) => ({ hit: x.type === "hit", crit: !!x.crit, damage: x.damage || 0, hpAfter: x.hp[T], guarded: !!x.guarded, ward: x.ward || null, lost: x.result === "見失った!" }));
    // v1.8.5:相手の攻撃を受けて発動するスキル(大盾・翼の守護・影・祈り・女神の加護)の帯は、その攻撃が届いた瞬間に出す
    //   (前は帯が先に出てから攻撃していた。大盾は攻撃の記録がなく、攻撃の動きもなかった)
    const stashed = anim.guardQ.splice(0);
    const guards = stashed.concat(group.filter(isGuard));
    const bandsOf = strikes.map(() => []);
    for (const g of stashed) bandsOf[0].push(g);
    for (const g of group.filter(isGuard)) {
      const k = strikes.findIndex((x) => group.indexOf(x) > group.indexOf(g));
      if (k >= 0) bandsOf[k].push(g);
    }
    // v1.9.3:まとめた攻撃(追撃・勇者の武器など)の2撃目以降でも、能力ダウン(手斧・長弓など)を当たった瞬間に見せる
    //   (前はまとめた中の能力ダウンは記録だけで、アニメに「速さ-1」などが出ず、2回目に付いていないように見えた)
    const notesOf = strikes.map(() => []);
    for (const n of group.filter((x) => x.type === "spd-down" && x.target === T)) {
      let k = -1;
      strikes.forEach((x, i) => { if (group.indexOf(x) < group.indexOf(n)) k = i; });
      if (k >= 0) notesOf[k].push(n);
    }
    recs.forEach((r, k) => { if (bandsOf[k].length || notesOf[k].length) r.band = k; });
    BA.onGuard((rec) => {
      const list = rec && rec.band != null ? bandsOf[rec.band] : [];
      const notes = rec && rec.band != null ? notesOf[rec.band] : [];
      if (battle.skip || token !== battle.token) return;
      for (const g of list) animate(g);
      notes.forEach((n, i) => setTimeout(() => { if (!battle.skip && token === battle.token) animNote(n); }, 320 + i * 200));
    });
    const heals = group.filter((x) => x.type === "heal" && x.actor === A).map((x) => x.amount);
    const lastEv = group[group.length - 1];
    $$(".fighter").forEach((f) => f.classList.toggle("attacking", f === fighterEl(A)));
    BA.setSpeed(battle.speed);
    // v1.8.1:とどめは、HPが0になった瞬間に K.O. を出す(アニメはスローになって、そのまま倒れたキャラが消えるまで進む)
    let koAt = 0, koDiv = null;
    const finisher = group.find((x) => (x.type === "hit" || x.type === "miss") && x.finishing);
    BA.onKo((side) => {
      if (!finisher || side !== finisher.target || koAt || battle.skip || token !== battle.token) return;
      koAt = Date.now();
      koDiv = koLetters(finisher, 9000); // 倒れたキャラが消えるまで出しておく
    });
    try {
      await BA.attack(A, { recs, heals, ougi, wind, hpEnd: { left: lastEv.hp.left, right: lastEv.hp.right } });
    } finally { BA.onKo(null); BA.onGuard(null); }
    battle.idx = last + 1;
    if (token !== battle.token) { endKo(); return true; }
    // 記録(ログ・キャラ枠のHPなど)はアニメのあとにまとめて。とどめはいつもの K.O. の演出
    // (途中のHPをアニメに戻すと、HPが一度増えてからまた減って見え、倒れたキャラが出てきてしまうので、アニメのHPはそのまま)
    anim.syncing = true;
    try {
      // v1.8.5:攻撃の前に預かった防ぐスキル(大盾など)の記録
      for (const g of guards) if (!group.includes(g)) { applyState(g); animSkillsSync(); }
      for (const x of group) {
        if (battle.skip) { applyState(x); continue; }
        if ((x.type === "hit" || x.type === "miss") && x.finishing) {
          logLine(x);
          if (koAt) {
            // K.O. はもう出ている。文字が出終わるまで待つ
            for (const side of ["left", "right"]) { setHp(side, x.hp[side]); setStatus(side, x.status[side]); setGauge(side, x.laguz[side]); }
            // 倒れたキャラが消えたあと、少しだけ K.O. を残してから消す(最低でも文字が出そろう 1.6秒)
            const ok = await wait(Math.max(350, 1600 - (Date.now() - koAt)), token);
            if (koDiv) koDiv.remove();
            endKo();
            if (!ok && token !== battle.token) return true;
            continue;
          }
          if (!(await koSequence(x.target, token, x)) && token !== battle.token) return true;
          continue;
        }
        applyState(x);
        animStats(x.forecast);
        // v1.8.5:まとめた中の『怒り』『勇将』は、攻撃のあとに発動の帯を出す
        if (x.type === "rage") { animNote(x); if (!(await wait(animate(x), token)) && token !== battle.token) return true; }
      }
    } finally { anim.syncing = false; }
    if (!battle.skip && !lastEv.finishing) await wait(250, token);
    return true;
  }
  $("#opt-anim") && $("#opt-anim").addEventListener("change", (e) => { animPref = e.target.checked; animSaveRender(); });
  $("#btn-anim") && $("#btn-anim").addEventListener("click", () => {
    animPref = !animPref;
    animSaveRender();
    // 対戦の途中でも切りかえられる(次の攻撃から)
    if ($("#screen-battle").classList.contains("active") && battle.L && battle.R) animSetup();
  });
  animSaveRender();

  // ================= v1.9.8:戦闘アニメの背景 =================
  // 場所(闘技場・村・草原・砂浜・渓谷・砂漠・玉座の間)・時間帯(昼・夕方・夜)・天候(なし・曇り・雨・雷雨・雪・霧・砂嵐・花吹雪・落ち葉)。
  // それぞれ「ランダム」も選べる(対戦を始めるたびに決める。3on3は1試合の間は同じ)。最初は 闘技場・昼・なし(今までの背景)。
  // どのモードでも使う。1対1の「⚙対戦の設定」・3on3の「その他の設定」・バトル画面の「背景」ボタンから同じ設定を開く
  const BG_KEY = "arenaBattle.battleBg";
  const bgPref = { stage: "arena", time: "day", weather: "none" };
  try { Object.assign(bgPref, JSON.parse(global.localStorage.getItem(BG_KEY) || "{}")); } catch (e) { /* 初期値のまま */ }
  let bgNow = null; // いま使っている背景(ランダムを決めたあと)
  const bgLabels = () => (BA && BA.SCENE_LABELS) || { stage: {}, time: {}, weather: {} };
  const bgOptions = (k) => ["random", ...Object.keys(bgLabels()[k] || {})];
  const bgName = (k, v) => (v === "random" ? "ランダム" : (bgLabels()[k] || {})[v] || v);
  const bgIndoor = () => !!(BA && BA.INDOOR && BA.INDOOR.includes(bgPref.stage)); // 屋内(玉座の間・城内):天候は出ない
  function bgSave() { try { global.localStorage.setItem(BG_KEY, JSON.stringify(bgPref)); } catch (e) { /* 保存できなくても動く */ } }
  // 設定ボタンの文字(例「背景:草原・夕方・雨」。天候なしは書かない)
  function bgRenderButtons() {
    const txt = `背景:${bgName("stage", bgPref.stage)}・${bgName("time", bgPref.time)}${bgPref.weather === "none" || bgIndoor() ? "" : "・" + bgName("weather", bgPref.weather)}`;
    $$("[data-bgopen]").forEach((b) => { if (b.dataset.bgopen !== "short") b.textContent = txt; else b.title = txt; });
  }
  // ランダムを決めてアニメに渡す(対戦を始めるとき・設定を変えたとき)
  function bgRoll() {
    if (!BA || !BA.setScene) return;
    bgNow = BA.resolveScene(bgPref, Math.random);
    BA.setScene(bgNow);
  }
  function bgPanelRender() {
    for (const row of $$("#bg-panel [data-bgk]")) {
      const k = row.dataset.bgk;
      const off = k === "weather" && bgIndoor(); // 屋内は天候を選べない
      row.innerHTML = bgOptions(k).map((v) => `<button type="button" class="bo-btn${bgPref[k] === v ? " on" : ""}" data-v="${v}" aria-pressed="${bgPref[k] === v}"${off ? " disabled" : ""}>${UI.esc(bgName(k, v))}</button>`).join("");
    }
    const rnd = ["stage", "time", "weather"].some((k) => bgPref[k] === "random");
    $("#bg-note").textContent = (animPref ? "" : "戦闘アニメがONのときの背景です(いまはOFF)。") + (bgIndoor() ? bgName("stage", bgPref.stage) + "は屋内なので天候はありません(時間帯は窓の光で変わります)。" : "") + (rnd ? "ランダムは対戦を始めるたびに決まります(見本は一例)。" : "");
    const cv = $("#bg-preview");
    if (BA && BA.previewScene && cv) BA.previewScene(bgNow || BA.resolveScene(bgPref, Math.random), cv);
  }
  function bgOpen() { if (!bgNow) bgRoll(); bgPanelRender(); frameRender(); $("#bg-panel").hidden = false; }
  $$("[data-bgopen]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); bgOpen(); }));
  $("#bg-panel").addEventListener("click", (e) => {
    if (e.target === e.currentTarget || e.target.id === "btn-bg-close") { $("#bg-panel").hidden = true; return; }
    const b = e.target.closest(".bo-btn");
    if (!b) return;
    if (b.dataset.frame) { frameSet(b.dataset.frame); return; } // v2.0.7:枠
    const k = b.closest("[data-bgk]").dataset.bgk;
    bgPref[k] = b.dataset.v;
    bgSave(); bgRoll(); bgRenderButtons(); bgPanelRender(); // 対戦の途中でも、すぐに背景が変わる
  });
  bgRenderButtons();
  bgRoll();

  async function startBattle(opts = {}) {
    const { L, R } = prepUnits();
    // v1.5.0:スキル選択ON(闘技場)・トーナメントの持ち越しは、決まったスキルで戦う
    // v1.9.5:スキル選択ONでも、「もう一度(スキル引き直し)」はスキルを抽選する(前は選んだスキルのまま戦っていた。ガトー指示)。
    //   そのあとの「スキルそのままでもう一度」は、抽選したスキルのまま
    const plain = !arcMatch && !tourMatch && !koMatch;
    const redraw = plain && battleOpts.skillPick && !!opts.redraw;
    const keepLast = plain && battleOpts.skillPick && !!(opts.keepSkills && battle.lastSkills && battle.lastSkills.drawn);
    const fixed = redraw || keepLast ? null : fixedSkills(L, R);
    const arc = !!arcMatch; // v1.6.0:アーケード(1本先取。スキルは arcSkills で決める)
    const tourRandom = !!tourMatch && !fixed && !koMatch;
    const noSkills = !arc && !fixed && !tourRandom && !redraw && !keepLast && !battleOpts.skills;
    const keepSkills = !arc && !fixed && !tourRandom && !noSkills && !!(opts.keepSkills && battle.lastSkills);
    const two = plain && !!battleOpts.skillPick2; // v1.9.5:スキル2つは抽選でも2つ
    const bestOf = arc || koMatch ? 1 : tourMatch ? tourState.bestOf : battleOpts.bestOf;
    // スキル選択ON:抽選と演出はなし(引き直しは抽選の演出あり)。トーナメントの持ち越し:スキルは「そのまま」で見せる
    const fx = battleOpts.rouletteFx && (redraw || keepLast || !(battleOpts.skillPick && !tourMatch && !arc));
    if (arc) {
      arcSkills(L, R, true);
    } else if (fixed) {
      L.skill = fixed.left;
      R.skill = fixed.right;
      setSkill2(L, R, fixed); // v1.9.3
    } else if (noSkills) {
      L.skill = null; // v1.4.3:スキル抽選OFF(武器スキル・兵種スキルはそのまま)
      R.skill = null;
    } else if (keepSkills) {
      L.skill = battle.lastSkills.left;
      R.skill = battle.lastSkills.right;
      if (two) { L.extraSkills = [...(battle.lastSkills.left2 || [])]; R.extraSkills = [...(battle.lastSkills.right2 || [])]; } // v1.9.5
    } else {
      // スキルを先に決めてから先攻を決める(『待ち伏せ』の判定のため)。画面ではルーレットで見せる
      L.skill = B.drawSkill(L, battleRng);
      R.skill = B.drawSkill(R, battleRng);
      // v1.9.5:「スキル2つ」がONなら、抽選でも1人2つ(2つ目は1つ目と違うスキル)
      if (two) { L.extraSkills = [drawSecond(L)]; R.extraSkills = [drawSecond(R)]; }
    }
    // v1.9.6:『手加減』はバトル準備のスイッチで ON/OFF。OFF なら、この戦いでは手加減が働かない
    for (const [u, side] of [[L, "left"], [R, "right"]]) {
      if (prep[side] && prep[side].boost === false && boostSkillsOf(u).includes("手加減")) u.mercyDisabled = true;
      if (!ysOn(side)) u.ys = null; // v2.0.1:マイスキルを OFF にした
      if (prep[side] && prep[side].oneShot === false && hasOneShot(u)) u.oneShotDisabled = true; // v2.1.1:一発屋を OFF にした
      newSkillPrep(u, side); // v2.1.8:抽選で付いた絶好調・元素の調律も
    }
    $("#btn-start").disabled = true;
    $$(".btn-rematch").forEach((b) => (b.disabled = true));
    stopBattle();
    let first = B.decideFirst(L, R, battleRng);
    if (koMatch && KO.isGauntlet(koState)) first = { side: "left", reason: "(いつも先攻)" }; // v2.1.7:連勝チャレンジはいつも自分が先攻
    const arcNow = arc ? { ...arcMatch } : null;
    if (arc && A_.consumeStone(arcState)) saveArc(); // v1.9.0:化身の石を使った
    if (arc && A_.consumeHoly(arcState)) saveArc(); // v2.0.0:聖水を使った
    if (arc && A_.consumeUseItems(arcState).length) saveArc(); // v2.0.6:野生の血・潜伏の香・王者の咆哮石を使った
    // v1.6.2:20体目の前のイベント(イナと漆黒の騎士・アイクと漆黒の騎士の会話)は削除。戦いの前の会話だけ残す(下の arcOpening)
    if (arc) {
      // v1.6.1:アーケードは、先攻・後攻を選ぶ権利を決める(演出OFFでも選ぶ画面は出す)
      const spinSides = arcState.skillMode === "carry" ? [] : ["left"];
      first = await roulette(L, R, first, false, !fx, fx ? spinSides : [], (slots, units) => arcChooseFirst(L, R, slots, units, fx));
    } else if (fx) await roulette(L, R, first, keepSkills || !!fixed, noSkills, null);
    goto("battle");
    bgRoll(); // v1.9.8:背景のランダムは対戦ごとに決める
    if (arc) arcMatch = arcNow;
    const token = battle.token;
    battle.L = L;
    battle.R = R;
    if (!noSkills) battle.lastSkills = { left: L.skill, right: R.skill, left2: [...(L.extraSkills || [])], right2: [...(R.extraSkills || [])], drawn: !fixed }; // v1.9.5:2つ目と、抽選したかどうかも
    battle.skip = false;
    $("#battle-log").innerHTML = "";
    $("#battle-result").hidden = true;
    $("#btn-skip").disabled = false;
    $$(".btn-rematch").forEach((b) => (b.disabled = false));
    $("#tour-result").hidden = true;
    $("#arc-result").hidden = true;
    $("#ko-result").hidden = true; // v1.9.0
    $("#tt-result").hidden = true; // v1.7.0
    $("#tt-strip").hidden = true;
    battle.team = null;
    battle.ko = koMatch ? { ...koMatch, gt: isGt() } : null; // v1.9.0 v2.1.7:gt=連勝チャレンジ
    battle.tour = tourMatch ? { ...tourMatch } : null;
    battle.arc = arcMatch ? { ...arcMatch, roundOne: !!battleExtra().roundOne, timeLimit: !!battleExtra().timeLimit } : null;
    // v1.6.1:アイクモードの11体目(漆黒の騎士)は、戦いの前にセリフ
    // v1.6.2:20体目の漆黒の騎士・21体目のアシュナードも、戦いの前に会話(毎回。スキップできる)
    const opening = battle.arc ? arcOpening() : null;
    if (opening) {
      showBattleScreen(L, R);
      await runTalk(opening);
      if (token !== battle.token) return;
    }
    runSet(token, first, bestOf);
  }
  // v1.9.5:2つ目のスキルの抽選(1つ目と違うスキル。アーケードのイナ戦と同じ作り方)
  function drawSecond(u) {
    let s2 = null;
    for (let i = 0; i < 40 && (!s2 || s2 === u.skill); i++) s2 = B.drawSkill(u, battleRng, [u.skill]);
    return s2 && s2 !== u.skill ? s2 : null;
  }
  // バトル画面に2人を出す(試合の前の会話・イベントのため)
  function showBattleScreen(L, R) {
    battle.L = L;
    battle.R = R;
    $("#battle-log").innerHTML = "";
    $("#battle-result").hidden = true;
    $("#round-label").textContent = "";
    setScore(1, { left: 0, right: 0 }, 1);
    renderFighters(B.forecast(L, R));
    setHp("left", L.hp);
    setHp("right", R.hp);
  }

  // v1.4.3:N本先取。2試合目からは、前の試合で後攻だったキャラが先攻(シャドウエッジ・待ち伏せは今までどおり先攻)
  async function runSet(token, first, need) {
    const L = battle.L, R = battle.R;
    const wins = { left: 0, right: 0 };
    const maxMatches = need * 2 + 1; // 引き分けが続いたときの上限
    let firstSide = first.side, reason = first.reason;
    let last = null;
    setScore(need, wins, 1);
    for (let match = 1; match <= maxMatches; match++) {
      battle.L = L; battle.R = R; battle.owner = {}; // v1.6.3:援軍・変身で入れ替わった枠を元に戻す
      if (match > 1) {
        const lp = B.hasSkill(L, R, "待ち伏せ") || L.weapon.alwaysFirst, rp = B.hasSkill(R, L, "待ち伏せ") || R.weapon.alwaysFirst;
        if (lp !== rp) {
          firstSide = lp ? "left" : "right";
          reason = (lp ? L : R).weapon.alwaysFirst ? `(${(lp ? L : R).weapon.name}の効果)` : "(『待ち伏せ』発動)";
        } else {
          firstSide = firstSide === "left" ? "right" : "left";
          reason = "(前の試合で後攻)";
        }
      }
      const simOpts = { firstSide, firstReason: reason, ...(battle.arc ? battleExtra(battle.arc) : {}), ...(battle.ko && battle.ko.gt ? { alwaysFirst: "left" } : {}) };
      let sim;
      battle.ashVariants = null; battle.ashChosen = null;
      if (ashAllyBattle(L, R)) {
        // v2.1.7:アシュナード戦の援軍。変身のあとに選ぶ援軍(呼ばない・ティバーン・ネサラ・ジフカ)ごとに、同じ乱数の列で先に計算しておく。
        //   変身までの流れはどれも同じで、選んだところから選んだ援軍の計算に切りかえる(battle.events を入れかえる)
        const seed = `ash|${Date.now()}|${battleRng.next()}`;
        const run = (ally) => B.simulate(B.cloneUnit(L), B.cloneUnit(R), global.Rng.createSeededRng(seed), { ...simOpts, ashAlly: ally });
        sim = run(null);
        battle.ashVariants = { none: sim.events };
        for (const k of A_.ASH_ALLY_KEYS) battle.ashVariants[k] = run(A_.ashAlly(k)).events;
      } else sim = B.simulate(B.cloneUnit(L), B.cloneUnit(R), battleRng, simOpts);
      battle.events = sim.events;
      battle.idx = 0;
      battle.swaps = []; // v2.0.8
      renderFighters(B.forecast(L, R));
      $("#round-label").textContent = "";
      setScore(need, wins, match);
      // v1.4.5:最終試合(1-1・2-2 のようにどちらも次に勝てば決着、または最大の試合数)は、カウントダウンの前に演出
      const final = need > 1 && ((wins.left === need - 1 && wins.right === need - 1) || match === maxMatches);
      if (need > 1) logLine({ type: "match" }, `━━ 第${match}試合${final ? "(最終試合)" : ""} ━━`);
      setScore(need, wins, match, final);
      last = await play(token, need > 1 ? match : 0, final);
      if (!last) return; // 中断(画面移動など)
      recMatch(L, R, battle.ashChosen ? { ...sim, events: battle.events } : sim, last.winner); // v1.9.5:戦績
      if (last.winner !== "draw") wins[last.winner]++;
      setScore(need, wins, match);
      if (wins.left >= need || wins.right >= need) break;
      if (match === maxMatches) break;
      if (battle.arc && battle.arc.roundOne) break; // v1.6.1:漆黒の騎士(ラウンド1だけ)は1試合で終わり
      // 試合の結果を見せてから次の試合へ
      const w = last.winner === "draw" ? null : last.winner === "left" ? L : R;
      if (!battle.skip) {
        arenaFx(w ? `<small>第${match}試合</small>${UI.esc(w.name)} ${wins[last.winner]}本目` : `<small>第${match}試合</small>引き分け`, "fx-match", 1800);
        flash($("#set-score"), "score-pop");
      }
      if (!(await wait(2000, token))) return;
    }
    let winner = "draw";
    if (wins.left !== wins.right) winner = wins.left > wins.right ? "left" : "right";
    if (need === 1) winner = last.winner;
    // v1.5.0:トーナメントは引き分けにしない。最後の試合で残ったHPの割合が多いほうの判定勝ち(同じならランダム)
    let judge = false;
    // v1.6.0:アーケードも同じ(引き分けなし)
    // v1.6.1:漆黒の騎士(ラウンド1だけ)は、アイクが倒れていなければクリア
    if (battle.arc && battle.arc.roundOne) winner = last.hp.left > 0 ? "left" : "right";
    // v1.6.2:20体目の漆黒の騎士は、10ラウンドまでに倒せなければ負け(判定勝ちはなし)
    let timeOut = false;
    if (battle.arc && battle.arc.timeLimit && winner === "draw") { winner = "right"; timeOut = true; }
    if ((battle.tour || battle.arc || battle.ko) && winner === "draw") { winner = judgeWinner(last, battleRng); judge = true; }
    battle.lastEnd = last; // v1.9.0:3対3で残りのHP・化身ゲージを引き継ぐ
    // v2.1.3:アイクモードのクリア評価のため、最後の試合のラウンド数と、左(自分)の残りHPの割合
    const rounds = (battle.events || []).filter((x) => x.type === "round").length;
    const hpRate = last.hp && last.maxHp ? Math.max(0, last.hp.left) / Math.max(1, last.maxHp.left) : null;
    finish({ winner, judge, timeOut, rounds, hpRate }, need > 1 ? wins : null);
  }

  // 判定勝ち:最後の試合の残りHPの割合 → 同じならランダム
  function judgeWinner(end, rng) {
    const r = (side) => end.hp[side] / Math.max(1, end.maxHp ? end.maxHp[side] : 1);
    if (r("left") !== r("right")) return r("left") > r("right") ? "left" : "right";
    return rng.next() < 0.5 ? "left" : "right";
  }

  // 先取の表示(1本先取のときは出さない)
  function setScore(need, wins, match, final = false) {
    const el = $("#set-score");
    el.hidden = need <= 1;
    if (need <= 1) return;
    el.classList.toggle("final", final);
    el.innerHTML = `<small>${need}本先取・${final ? "最終試合" : `第${match}試合`}</small><b>${wins.left}</b><i>-</i><b>${wins.right}</b>`;
  }

  function miniFcHtml(calc) {
    return `<span data-k="damage">威力<b><em class="n">${calc.damage}</em>${timesMark(calc)}</b></span>
      <span data-k="hit">命中<b><em class="n">${calc.hit}</em></b></span><span data-k="crit">必殺<b><em class="n">${calc.crit}</em></b></span><span data-k="as">攻速<b><em class="n">${calc.as}</em></b></span>`;
  }

  function fighterHtml(u, foe, calc, foeCalc) {
    const gauge = u.laguz
      ? `<div class="gauge"><span class="gauge-k">化身前</span><span class="gauge-bar"><i class="gauge-fill"></i></span><b class="gauge-num">${u.laguz.gauge}</b></div>`
      : `<div class="gauge placeholder" aria-hidden="true"></div>`;
    const danger = foeCalc.effective ? '<span class="danger" title="相手の武器が特効">⚠特効</span>' : "";
    // v1.3.3:特効注意のタグは出さない
    return `
      ${UI.fighterHeader(u.char, { big: true, bio: u.bio, element: true, foeElement: B.elementsOf(foe.char), nameExtra: danger, hideWeak: true })}
      <div class="hp"><span class="hp-num"><b class="hp-cur">${u.hp}</b> / <span class="hp-max">${u.maxHp}</span><span class="status-chip" hidden></span></span><span class="hp-bar"><i class="hp-fill" style="width:100%"></i></span></div>
      ${gauge}
      <div class="fighter-weapon weapon">${UI.weaponLine(u.weapon, { tri: calc.tri, effective: calc.effective })}</div>
      <div class="fighter-row"><div class="skills">${skillCells(u)}</div></div>
      <p class="skill-desc">${skillDescHtml(u)}</p>
      <div class="mini-fc">${miniFcHtml(calc)}</div>
      ${UI.bonusRow(B.bonusSummary(u, foe))}
      <span class="atk-tag" aria-hidden="true">攻撃</span>
      <div class="float-layer"></div>`;
  }

  // now:戦いの途中で描き直すとき(変身・援軍)の、そのときのHP・最大HP(イベント)。
  // v1.6.4:前は一度HPが満タンで描かれてから元に戻っていた(アシュナードの変身でアイクのHPが満タンに見えた)
  function renderFighters(f, now) {
    battle.maxHp = { left: battle.L.maxHp, right: battle.R.maxHp }; // v1.4.5:エリート・大器晩成で変わる
    if (now && now.maxHp) battle.maxHp = { ...now.maxHp };
    battle.cls = { left: battle.L.className, right: battle.R.className };
    const fl = fighterEl("left"), fr = fighterEl("right");
    fl.className = "fighter";
    fr.className = "fighter";
    fl.innerHTML = fighterHtml(battle.L, battle.R, f.left, f.right);
    fr.innerHTML = fighterHtml(battle.R, battle.L, f.right, f.left);
    if (now && now.hp) for (const side of ["left", "right"]) { $(".hp-max", fighterEl(side)).textContent = battle.maxHp[side]; setHp(side, now.hp[side]); }
    for (const side of ["left", "right"]) {
      const u = side === "left" ? battle.L : battle.R;
      // v1.8.5:戦いの途中で描き直すとき(援軍・変身)は、そのときの化身ゲージ・化身の状態(now.laguz)で。
      //   前は戦う前の状態(化身前)で描いていたので、戦闘アニメでは化身しているラグズが元の姿に戻っていた(数字は化身のまま)
      const g = now && now.laguz && now.laguz[side] ? now.laguz[side] : u.laguz ? { gauge: u.laguz.gauge, transformed: u.laguz.transformed } : null;
      if (g) setGauge(side, g);
    }
    $("#arena-fx").innerHTML = "";
    endKo();
    animSetup(); // v1.8.0:戦闘アニメ
    if (now) animElemOffSync(); // v2.0.9:援軍・変身で入れ替わったとき、属性の相性(不利で補正が無効)をアニメの情報ウィンドウにもすぐ出す
  }

  const fighterEl = (side) => $(`.fighter[data-side="${side}"]`);

  // slowMs:HPをゆっくり減らす(とどめの演出)
  function setHp(side, hp, slowMs = 0) {
    const maxHp = battle.maxHp ? battle.maxHp[side] : (side === "left" ? battle.L : battle.R).maxHp;
    const el = fighterEl(side);
    const cur = $(".hp-cur", el);
    if (slowMs) countTo(cur, Number(cur.textContent), hp, slowMs);
    else cur.textContent = hp;
    const pct = Math.max(0, (hp / maxHp) * 100);
    const fill = $(".hp-fill", el);
    fill.style.width = pct + "%";
    fill.classList.toggle("low", pct <= 30);
    if (animActive() && !anim.syncing) BA.setHp(side, hp, maxHp); // v1.8.0(攻撃のあとにまとめて記録するときは、アニメのHPはもう合っている)
  }

  function setStatus(side, name) {
    const chip = $(".status-chip", fighterEl(side));
    chip.hidden = !name;
    chip.textContent = name ? `${name}状態` : "";
    if (animActive()) BA.setAilments(side, name ? String(name).split("・") : []); // v1.9.3:アニメでは頭の上にマーク
  }

  // v1.3.4:怒り・勇将の発動中(赤いスパーク)・武器破壊
  function setRage(side, on) { fighterEl(side).classList.toggle("raging", !!on); }
  function setBroken(side, on) {
    const w = $(".fighter-weapon", fighterEl(side));
    if (w) w.classList.toggle("broken", !!on);
  }
  // 補正の表示を更新(変わったところを光らせる)
  function setBonus(bonus, changed) {
    if (!bonus) return;
    for (const side of ["left", "right"]) {
      const old = $(".bonus-row", fighterEl(side));
      if (!old) continue;
      const before = $$("b", old).map((b) => b.textContent);
      const tmp = document.createElement("div");
      tmp.innerHTML = UI.bonusRow(bonus[side]);
      const row = tmp.firstElementChild;
      old.replaceWith(row);
      if (!changed) continue;
      $$("span", row).forEach((s, i) => {
        const now = $("b", s).textContent;
        if (before[i] === undefined || before[i] === now) return;
        flash(s, parseInt(now, 10) > parseInt(before[i], 10) ? "fc-up" : "fc-down");
      });
    }
  }

  function setGauge(side, g) {
    if (!g) return;
    const el = fighterEl(side);
    const fill = $(".gauge-fill", el);
    if (!fill) return;
    fill.style.width = (g.gauge / C.laguzGauge.max) * 100 + "%";
    $(".gauge-num", el).textContent = g.gauge;
    $(".gauge-k", el).textContent = g.transformed ? "化身中" : "化身前";
    if (BA && anim.shown) BA.setGauge(side, { gauge: g.gauge, max: C.laguzGauge.max, transformed: g.transformed }); // v1.8.3:アニメにも化身ゲージ
    el.classList.toggle("transformed", g.transformed);
    el.classList.toggle("human", !g.transformed);
  }

  // 化身・化身解除のときに、威力などの表示を更新する。
  // v1.3.3:changed(化身した側)は、数字が変わる様子を見せる(上がると緑、下がると赤に光る)
  function setMiniFc(f, changed) {
    if (!f) return;
    for (const side of ["left", "right"]) {
      const box = $(".mini-fc", fighterEl(side));
      const old = {};
      $$("[data-k]", box).forEach((n) => { old[n.dataset.k] = Number($(".n", n).textContent); });
      box.innerHTML = miniFcHtml(f[side]);
      if (!changed) continue;
      $$("[data-k]", box).forEach((n) => {
        const k = n.dataset.k, v = f[side][k];
        if (old[k] === undefined || old[k] === v) return;
        countTo($(".n", n), old[k], v, 700);
        flash(n, v > old[k] ? "fc-up" : "fc-down");
      });
    }
  }

  // 攻撃が当たったときの演出(斬撃の線と光)
  // kind:"crit" / "black"(瞬殺の黒い斬撃)/ "guard"(女神の加護で弾かれた)
  function impact(side, kind) {
    const layer = $(".float-layer", fighterEl(side));
    const span = document.createElement("span");
    span.className = "impact" + (kind === true ? " crit" : kind ? " " + kind : "");
    span.innerHTML = '<i class="slash"></i><i class="slash s2"></i><i class="burst"></i>';
    layer.appendChild(span);
    setTimeout(() => span.remove(), 700);
  }

  // v1.4.5:回復の演出(緑の光・上にのぼる光の粒・HPバーが緑に光る)。ダメージの演出とはっきり分ける
  function healFx(side, amount) {
    const el = fighterEl(side);
    flash(el, "heal-fx");
    const fill = $(".hp-fill", el);
    if (fill) flash(fill, "hp-heal");
    const layer = $(".float-layer", el);
    const box = document.createElement("span");
    box.className = "heal-burst";
    box.innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="left:${8 + i * 9}%;animation-delay:${(i % 4) * 0.08}s"></i>`).join("");
    layer.appendChild(box);
    setTimeout(() => box.remove(), 1200);
    if (amount) floatText(side, `+${amount}`, "heal big-heal");
  }

  // v1.6.4:太陽・天空の回復。黄色い閃光が自分を包んで、HPが回復する
  function sunHeal(side, amount, keepPose) {
    const el = fighterEl(side);
    if (keepPose) { el.classList.remove("sol-glow"); void el.offsetWidth; el.classList.add("sol-glow"); setTimeout(() => el.classList.remove("sol-glow"), 900); }
    else flash(el, "sol-glow");
    const fill = $(".hp-fill", el);
    if (fill) flash(fill, "hp-heal");
    const layer = $(".float-layer", el);
    const box = document.createElement("span");
    box.className = "sun-burst";
    box.innerHTML = `<i class="sb-ring"></i><i class="sb-ring r2"></i>${Array.from({ length: 10 }, (_, i) => `<i class="sb-p" style="left:${8 + i * 9}%;animation-delay:${(i % 4) * 0.08}s"></i>`).join("")}`;
    layer.appendChild(box);
    setTimeout(() => box.remove(), 1300);
    if (amount) floatText(side, `+${amount}`, "heal big-heal sun");
  }

  // v1.5.0:化身解除のとき、キャラ枠からオレンジのかけらが割れて落ちる
  function revertShards(side) {
    const layer = $(".float-layer", fighterEl(side));
    const box = document.createElement("span");
    box.className = "revert-shards";
    box.innerHTML = Array.from({ length: 14 }, (_, i) => {
      const x = 6 + ((i * 41) % 88), dx = ((i * 29) % 70) - 35, rot = ((i * 67) % 360) - 180, d = (i % 5) * 0.05;
      return `<i style="left:${x}%;top:${10 + ((i * 23) % 50)}%;--dx:${dx}px;--rot:${rot}deg;animation-delay:${d}s"></i>`;
    }).join("");
    layer.appendChild(box);
    setTimeout(() => box.remove(), 1500);
  }

  function floatText(side, text, cls) {
    const layer = $(".float-layer", fighterEl(side));
    const span = document.createElement("span");
    span.className = "float " + cls;
    span.textContent = text;
    layer.appendChild(span);
    setTimeout(() => span.remove(), 1100);
  }

  // v1.4.4:キャラ枠に残った「lunge」(攻撃の踏み込み)は指定の強いCSSなので、残っていると
  // 被ダメージの赤い光・揺れ(hit)などが効かなくなる(2ラウンド目以降に光らなかった原因)。ほかの演出の前に外す
  // v1.5.0:回復の演出(heal-fx)などが残っていると、あとのダメージの演出が緑のままになっていた
  // (heal-fx の指定が hit より後ろにあるため)。キャラ枠に新しい演出を出すときは、前の演出をすべて外す
  // v1.6.4:奥義の動き(rise-up・dive-down・charge・charge-luna・leap・hover・sol-glow)を追加
  const FIGHTER_FX = ["lunge", "hit", "crit-hit", "heal-fx", "skill", "transform-fx", "revert-fx", "rage-fx", "sleep-fx", "poison", "ko",
    "rise-up", "dive-down", "charge", "charge-luna", "leap", "hover", "sol-glow", "vanish-fx"];
  function flash(el, cls) {
    if (el.classList.contains("fighter")) {
      if (cls === "lunge") el.classList.remove("lunge");
      else el.classList.remove(...FIGHTER_FX);
    }
    el.classList.remove(cls);
    void el.offsetWidth; // アニメーションをやり直す
    el.classList.add(cls);
  }

  // アリーナ全体の演出(カウントダウン・ROUND・必殺・奥義・K.O.)
  function arenaFx(html, cls, ms) {
    const fx = $("#arena-fx");
    const div = document.createElement("div");
    div.className = "fx " + cls;
    div.innerHTML = html;
    fx.appendChild(div);
    setTimeout(() => div.remove(), ms);
    return div;
  }

  // v1.9.3:戦闘が終わったあと、ログを最後まで見られるように。スマホでは結果の枠がログの上に重なるので、
  //   「ログを見る」で結果の枠をたたむ(ログの下に小さな帯だけ残す。もう一度押すと戻る)。たたんだらログを最後の行へ送る
  function fitLogToResult() {
    const log = $("#battle-log");
    if (log) log.scrollTop = log.scrollHeight;
  }
  function setResultPeek(on) {
    const res = $("#battle-result"), b = $("#btn-result-log");
    res.classList.toggle("log-peek", !!on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.textContent = on ? "結果に戻る ▲" : "ログを見る ▼";
    fitLogToResult();
  }
  $("#btn-result-log").addEventListener("click", () => setResultPeek(!$("#battle-result").classList.contains("log-peek")));
  new MutationObserver(() => { if (!$("#battle-result").hidden) setResultPeek(false); })
    .observe($("#battle-result"), { attributes: true, attributeFilter: ["hidden"] });

  function logLine(e, text) {
    const li = document.createElement("li");
    li.className = "log-" + e.type + (e.crit ? " log-crit" : "") + (e.fromWeapon ? " log-weapon" : "");
    li.textContent = text ?? e.text;
    const log = $("#battle-log");
    log.appendChild(li);
    log.scrollTop = log.scrollHeight;
    return li;
  }

  // v1.4.5:エリート(職業が変わる)・大器晩成(最大HPが変わる)を画面に反映
  function setMaxHp(side, maxHp) {
    if (!battle.maxHp || battle.maxHp[side] === maxHp) return;
    battle.maxHp[side] = maxHp;
    const num = $(".hp-max", fighterEl(side));
    if (num) { num.textContent = maxHp; flash(num, "fc-up"); }
  }
  function setClass(side, className) {
    if (!battle.cls || battle.cls[side] === className) return;
    battle.cls[side] = className;
    const el = fighterEl(side);
    const c = $(".char-class", el);
    if (c) { c.innerHTML = `${UI.esc(className)}<small class="lv1">Lv1</small>`; flash(c, "fc-up"); }
    const u = side === "left" ? battle.L : battle.R;
    const tmp = { ...u, className };
    $(".skills", el).innerHTML = skillCells(tmp);
    $(".skill-desc", el).innerHTML = skillDescHtml(tmp);
    if (BA && anim.shown && BA.setClass) BA.setClass(side, className); // v2.0.9:戦闘アニメの情報ウィンドウのクラスも変える(エリート)
  }

  function applyState(e, withLog = true) {
    if (withLog && !e.quiet) logLine(e);
    if (e.skillSwap) skillSwapView(e.skillSwap); // v2.0.8:呪癒で太陽に変わったスキル
    if (e.skillSwap2) skillSwapView(e.skillSwap2); // v2.1.1:幽体(2人ぶん)
    if (e.transferWeapon) { // v2.1.1:転写で写した武器の効果を、キャラ枠の武器の欄にも出す
      const wEl = $(".fighter-weapon", fighterEl(e.actor));
      if (wEl) { wEl.innerHTML = UI.weaponLine(e.transferWeapon, {}); flash(wEl, "fc-up"); }
    }
    for (const side of ["left", "right"]) {
      if (e.maxHp) setMaxHp(side, e.maxHp[side]);
      if (e.className) setClass(side, e.className[side]);
      setHp(side, e.hp[side]);
      setStatus(side, e.status[side]);
      setGauge(side, e.laguz[side]);
      if (e.rage) setRage(side, e.rage[side]);
      if (e.broken) setBroken(side, e.broken[side]);
    }
    // 数字が変わる様子を見せるイベント(化身・怒り/勇将・睡眠・武器破壊・咆哮など)
    const changed = ["transform", "revert", "rage", "sleep", "wake", "break", "skill", "spd-down", "heal", "paralyze"].includes(e.type);
    if (e.forecast) setMiniFc(e.forecast, changed);
    if (e.bonus) setBonus(e.bonus, changed);
    if (battle.team && e.type === "skill") ttRevealSkill(e); // v1.7.0
  }

  // とどめ(v1.3.3):命中 → スローモーション → グレーに暗転 → HPがゆっくり0に → 「K」「.」「O」「.」
  // e:HPを0にするイベント(ここでゆっくりHPを減らす)
  async function koSequence(target, token, e) {
    const arena = $("#arena");
    const el = fighterEl(target);
    // v1.4.3:HPが0になるときも、ふだんと同じ速さでHPを減らす(前はゆっくり減らしていた)
    if (e) {
      for (const side of ["left", "right"]) { setHp(side, e.hp[side]); setStatus(side, e.status[side]); setGauge(side, e.laguz[side]); }
    }
    flash(arena, "hard-hit");
    arena.classList.add("slowmo");
    if (!(await wait(500, token))) { endKo(); return false; }
    arena.classList.add("ko-dim");
    if (e && e.instantKill) arena.classList.add("ss-dim"); // 瞬殺:赤黒く暗転
    el.classList.add("ko-target");
    if (!(await wait(700, token))) { endKo(); return false; }
    flash(el, "ko");
    koLetters(e);
    const ok = await wait(KO_TEXT_MS, token);
    endKo();
    return ok;
  }
  // 「K」「.」「O」「.」の文字(v1.3.4:瞬殺のときは「瞬・殺。」)。v1.8.1:戦闘アニメでも使うので関数に
  const KO_TEXT_MS = 2200;
  function koLetters(e, ms = 2400) {
    const ss = !!(e && e.instantKill);
    const letters = (ss ? ["瞬", "・", "殺", "。"] : ["K", ".", "O", "."]).map((ch, i) => `<span class="ko-l" style="animation-delay:${0.1 + i * 0.35}s">${ch}</span>`).join("");
    return arenaFx(letters, ss ? "fx-ko ss" : "fx-ko", ms);
  }
  function endKo() {
    $("#arena").classList.remove("slowmo", "ko-dim", "ss-dim");
    $$(".fighter").forEach((f) => f.classList.remove("hp-slow", "ko-target"));
  }

  // ================= v1.6.4:奥義(流星・月光・太陽・天空)の演出 =================
  // 背景:アリーナ全体に、奥義ごとの背景(流星=緑の星、月光=青い月の光、太陽=黄色い太陽、天空=空と光の柱)を重ねる。
  // 攻撃の1撃ごとに背景の時間を延ばし、最後の1撃のあとに消える
  const OUGI_BG = {
    meteor: () => `<i class="ob-glow"></i>${Array.from({ length: 14 }, (_, i) => `<i class="ob-star" style="left:${(i * 37) % 100}%;top:${-20 + ((i * 23) % 50)}%;animation-delay:${(i % 7) * 0.13}s;--s:${0.6 + (i % 4) * 0.25}"></i>`).join("")}`,
    luna: () => `<i class="ob-glow"></i><i class="ob-moon"></i><i class="ob-ray"></i><i class="ob-ray r2"></i><i class="ob-ray r3"></i>`,
    sol: () => `<i class="ob-glow"></i><i class="ob-sun"></i><i class="ob-sunrays"></i>`,
    aether: () => `<i class="ob-glow"></i><i class="ob-emblem"><b class="sun"></b><b class="moon"></b></i><i class="ob-pillar"></i>${Array.from({ length: 12 }, (_, i) => `<i class="ob-spark" style="left:${8 + ((i * 41) % 84)}%;animation-delay:${(i % 6) * 0.15}s"></i>`).join("")}`,
  };
  function ougiBg(kind, side) {
    if (battle.skip || !OUGI_BG[kind]) return;
    const arena = $("#arena");
    // v1.7.5:2回続けて発動したとき、消えかけの背景(.out。0.5秒後に消す予約あり)を使い回していたので、
    //   2回目の背景がすぐ消えて演出が出なかった。消えかけの背景は使わず、新しく作る
    let bg = $(".ougi-bg:not(.out)", arena);
    if (!bg) { bg = document.createElement("div"); arena.appendChild(bg); }
    bg.className = `ougi-bg ${kind} ${side}`;
    bg.innerHTML = OUGI_BG[kind]();
    ougiKeep(3200);
  }
  function ougiKeep(ms) {
    clearTimeout(battle.ougiTimer);
    battle.ougiTimer = setTimeout(ougiEnd, ms * (battle.speed || 1));
  }
  function ougiEnd() {
    clearTimeout(battle.ougiTimer);
    $$(".ougi-bg").forEach((bg) => { bg.classList.add("out"); setTimeout(() => bg.remove(), 500); });
  }
  // 攻撃の前の動き(踏み込み・タメ・上昇)。戻り値:待ち時間(ms)。null なら中断
  async function strikeLead(e, token) {
    const el = fighterEl(e.actor), n = e.n || 0;
    $$(".fighter").forEach((f) => f.classList.toggle("attacking", f === el)); // v1.6.6:攻撃している側(縦向きで枠が光る)
    switch (e.fx) {
      case "meteor":
        // 流星:1〜3撃目は3連符(たたたん)、4撃目は上昇斬り、5撃目は少しタメてから振り下ろし
        if (n <= 3) { flash(el, "lunge"); return 170; }
        if (n === 4) { flash(el, "rise-up"); return 260; }
        flash(el, "charge");
        if (!(await wait(700, token))) return null;
        flash(el, "dive-down");
        return 200;
      case "luna":
        // 月光:青い光をためてから、一撃
        flash(el, "charge-luna");
        if (!(await wait(900, token))) return null;
        flash(el, "lunge");
        return 260;
      case "sol":
        flash(el, "lunge");
        return 420;
      case "aether":
        // 天空:1撃目(太陽)は高く跳び上がりながら斬り上げる → 2撃目(月光)は空中でためてから、まっすぐ落ちて斬り下ろす
        if (n <= 1) { flash(el, "leap"); return 560; }
        el.classList.add("hover");
        if (!(await wait(650, token))) return null;
        el.classList.remove("hover", "leap");
        flash(el, "dive-down");
        return 180;
      default:
        flash(el, "lunge");
        return 500;
    }
  }
  // 攻撃の演出の種類(斬撃の色・向き)
  function strikeImpact(e) {
    const n = e.n || 0;
    const kind = e.fx === "meteor" ? (n === 4 ? "meteor rise" : n === 5 ? "meteor down" : "meteor")
      : e.fx === "aether" ? (n <= 1 ? "aether rise" : "aether down") : e.fx || "";
    return (kind + (e.crit ? " crit" : "")).trim() || e.crit;
  }
  // 当たったあとの待ち時間
  function strikeAfter(e) {
    const n = e.n || 0;
    if (e.fx === "meteor") return n <= 2 ? 240 : n === 3 ? 520 : n === 4 ? 420 : 1100;
    if (e.fx === "luna") return 1050;
    if (e.fx === "aether") return n <= 1 ? 700 : 1150;
    return e.crit ? 1100 : 900;
  }

  // 攻撃:「○○の攻撃!」→ 一拍 →(必殺なら画面が揺れる)→「○○にダメージ!」→ 演出 → HPバーが減る
  // v1.6.4:奥義(e.fx)のときは、奥義ごとのテンポと斬撃
  async function playStrike(e, token) {
    if (e.fx) ougiKeep(3200);
    const li = logLine(e, e.lead);
    const lead = await strikeLead(e, token);
    if (lead == null || !(await wait(lead, token))) return false;
    if (e.type === "miss") {
      li.textContent = `${e.lead}……${e.result}`;
      floatText(e.target, e.result === "見失った!" ? "見失った" : e.ward ? "無効" : "MISS", "miss"); // v1.8.5:大盾・翼の守護は「無効」
      applyState(e, false);
      if (e.fx && (e.fx !== "meteor" || e.n === 5) && (e.fx !== "aether" || e.n === 2)) ougiKeep(700);
      return wait(e.fx === "meteor" && e.n < 5 ? 260 : 600, token);
    }
    if (e.guarded) {
      // 女神の加護:弾かれてダメージ0
      impact(e.target, "guard");
      if (!(await wait(160, token))) return false;
      li.textContent = `${li.textContent}${e.result}`;
      floatText(e.target, "0", "guard");
      applyState(e, false);
      return wait(700, token);
    }
    if (e.instantKill) {
      // 瞬殺:黒い斬撃 → とどめの演出(瞬・殺。)
      impact(e.target, "black");
      flash($("#arena"), "rattle");
      if (!(await wait(260, token))) return false;
      li.textContent = `${li.textContent}${e.result}`;
      return koSequence(e.target, token, e);
    }
    // v1.6.4:流星の1〜4撃目はテンポを崩さないように、必殺の大きな文字を出さない(斬撃と数字は必殺のまま)
    const quickCrit = e.fx === "meteor" && (e.n || 0) <= 4;
    if (e.crit) {
      li.textContent = `${e.lead}必殺の一撃!`;
      li.classList.add("log-crit");
      if (!quickCrit) {
        arenaFx("必殺の一撃!!", "fx-crit", C.bigEffectMs);
        flash($("#arena"), "rattle");
        if (!(await wait(C.bigEffectMs, token))) return false;
      }
    }
    // 命中:斬撃の演出 → ダメージの数字 → HPバーが減る
    // v1.4.3:斬撃からHPが減るまでを早くした(前は 0.16秒後に数字 → さらに0.3秒後にHP)
    impact(e.target, strikeImpact(e));
    flash(fighterEl(e.target), e.crit ? "crit-hit" : "hit");
    if (e.fx === "luna" || (e.fx === "meteor" && e.n === 5) || (e.fx === "aether" && e.n === 2)) flash($("#arena"), "hard-hit");
    if (!(await wait(120, token))) return false;
    li.textContent = `${li.textContent}${e.result}`;
    floatText(e.target, `-${e.damage}`, e.crit ? "crit" : "dmg");
    // 最後の1撃のあと、背景は少しして消える(太陽・天空の1撃目は、このあと回復があるので長め)
    if (e.fx) ougiKeep((e.fx === "aether" && (e.n || 0) <= 1) || (e.fx === "meteor" && e.n < 5) ? 2400 : e.fx === "sol" ? 1800 : 1000);
    if (e.finishing) { ougiEnd(); return koSequence(e.target, token, e); } // とどめ:HPを減らしてからK.O.の演出
    applyState(e, false); // ここでHPバーが減る
    return wait(strikeAfter(e), token);
  }

  // その他のイベントの演出。戻り値:次までの待ち時間(ms)
  function animate(e) {
    switch (e.type) {
      case "round":
        // v1.3.3:すべてのラウンドで同じ演出
        $("#round-label").innerHTML = `ROUND <b>${e.round}</b>`;
        arenaFx(`ROUND ${e.round}`, "fx-round big", 1000);
        turnTags(e.first); // v1.4.3:キャラ枠の上に先攻・後攻をスライドで出す
        return 1000;
      case "self":
        flash(fighterEl(e.target), "hit"); floatText(e.target, `-${e.damage}`, "dmg");
        return C.strikeDelayMs;
      case "status":
        flash(fighterEl(e.target), "poison"); floatText(e.target, `-${e.damage}`, "poison");
        return 800;
      case "status-add":
        if (e.ailment) { floatText(e.target, e.ailment, "debuff"); return 800; } // v1.8.6:混乱・沈黙(杖)
        return 550;
      case "silenced": floatText(e.actor, "沈黙", "miss"); return 750; // v1.8.6
      case "recover": floatText(e.actor, `${e.ailment}が治った`, "revert"); return 700; // v1.8.6
      case "heal":
        // v1.6.4:太陽・天空の回復は、黄色い閃光が自分を包む(天空は空中のまま)
        if (e.fx) { sunHeal(e.target, e.amount, e.fx === "aether"); return e.fx === "aether" ? 800 : 1200; }
        healFx(e.target, e.amount); return 900; // v1.4.5:太陽・天空・リザイアなどの吸収も回復の演出
      case "paralyze": // v1.6.4:衝撃の麻痺
        flash(fighterEl(e.target), "hit");
        floatText(e.target, "麻痺", "debuff");
        if (e.item) { arenaFx(`<small>アイテム</small>${UI.esc(e.item)}`, `fx-skill buff ${e.actor}`, C.skillEffectMs + 300); return C.skillEffectMs + 400; } // v2.0.6:王者の咆哮石
        return 900;
      case "item": // v2.0.6:王者の咆哮石が効かなかった
        if (e.float) { floatText(e.actor, e.float, "debuff"); return 750; } // v2.0.8:魔力の枷の反動・闘志の薬が切れた(前は「効かない」と出ていた)
        floatText(e.target || e.actor, "効かない", "miss"); return 750;
      case "skill": {
        // v1.4.5:回復するスキル(回復・空の祝福)は回復の演出。前はスキルの光と同時に数字だけ出ていた
        if (e.heal) healFx(e.actor, e.heal);
        else flash(fighterEl(e.actor), "skill");
        if (e.elite) floatText(e.actor, "クラスチェンジ", "elite");
        if (e.skill === "大器晩成") floatText(e.actor, "能力アップ", "elite");
        if (e.buffText) floatText(e.actor, e.buffText, "elite"); // v1.6.5:『盗む』のドーピング
        if (e.skill === "瞬殺") {
          // v1.3.4:瞬殺専用の演出(背景が赤く、黒い斬撃)
          arenaFx(`<i class="ss-slash"></i><i class="ss-slash s2"></i><i class="ss-slash s3"></i><b><small>奥義</small>瞬殺</b>`, `fx-shunsatsu ${e.actor}`, 1400);
          return 1400;
        }
        if (e.rare) {
          arenaFx(`<small>レアスキル</small>${UI.esc(e.skill)}`, `fx-skill rare ${e.actor}`, C.bigEffectMs + 200);
          return C.bigEffectMs + 300;
        }
        if (e.target && e.skill === "咆哮") floatText(e.target, "能力ダウン", "debuff");
        if (e.ougi) {
          // v1.6.4:流星・月光・太陽・天空は、奥義ごとの背景と色の帯
          if (e.fx) ougiBg(e.fx, e.actor);
          $$(".fighter").forEach((f) => f.classList.toggle("attacking", f === fighterEl(e.actor))); // v1.6.6:奥義を出す側を光らせる
          arenaFx(`<small>奥義</small>${UI.esc(e.skill)}`, `fx-ougi ${e.actor}${e.healFx ? " heal" : ""}${e.fx ? " ob-" + e.fx : ""}`, C.bigEffectMs + (e.fx ? 200 : 0));
          return C.bigEffectMs + (e.healFx ? 400 : 100) + (e.fx ? 200 : 0);
        }
        // v1.3.3:通常スキルもカットイン。防御は青、回復・祈りは淡い緑、それ以外(バフ系)は橙
        const kind = C.skillKinds.guard.includes(e.skill) ? "guard" : C.skillKinds.heal.includes(e.skill) || ((e.steal || e.staff) && e.heal != null) ? "heal" : "buff";
        // v1.6.5:兵種スキル(盗む)は「兵種スキル」と、盗んだ物の名前を出す
        arenaFx(`<small>${e.behind ? "本体のスキル" : e.fromWeapon ? "武器スキル" : e.classSkill ? "兵種スキル" : "通常スキル"}</small>${UI.esc(e.skill)}${e.steal ? `<em>${UI.esc(e.steal)}を盗んだ!</em>` : e.staff ? `<em>${UI.esc(e.staff === "回復" || e.staff === "状態異常回復" ? e.staff : e.staff + "の杖")}</em>` : ""}`, `fx-skill ${kind} ${e.actor}`, C.skillEffectMs + (e.steal || e.staff ? 300 : 0));
        return C.skillEffectMs + (e.heal || e.elite ? 400 : 100);
      }
      case "cancel": floatText(e.actor, "無効", "miss"); return 750;
      case "crouch": floatText(e.actor, e.lost ? "溜めが消えた" : "溜め…", e.lost ? "miss" : "elite"); return 750; // v2.0.3:雌伏
      case "transform": {
        const u = e.actor === "left" ? battle.L : battle.R;
        flash(fighterEl(e.actor), "transform-fx");
        arenaFx(`<small>化身</small>${UI.esc(u.name)}`, `fx-transform ${e.actor}`, 1100);
        return 1400; // 威力・命中などの数字が変わる様子も見せる
      }
      case "revert": {
        // v1.5.0:化身解除の演出を強化(オーラが砕けて落ちる → 灰色の帯で「化身解除」→ 数字が下がる様子)
        const u = e.actor === "left" ? battle.L : battle.R;
        const el = fighterEl(e.actor);
        flash(el, "revert-fx");
        revertShards(e.actor);
        arenaFx(`<small>化身解除</small>${UI.esc(u.name)}<em>ゲージ0 ― 元の姿に戻った</em>`, `fx-revert ${e.actor}`, 1400);
        floatText(e.actor, "化身解除", "revert");
        return 1700;
      }
      // v1.3.4:怒り・勇将の発動(化身と同じように数字が変わる様子を見せる。発動中は赤いスパーク)
      case "rage":
        if (!e.on) { floatText(e.actor, "効果切れ", "revert"); return 900; }
        flash(fighterEl(e.actor), "rage-fx");
        arenaFx(`<small>HP半分で発動</small>${UI.esc(e.skill)}`, `fx-skill rage ${e.actor}`, 1100);
        return 1400;
      case "sleep":
        flash(fighterEl(e.target), "sleep-fx");
        floatText(e.target, "Zzz…", "sleep");
        return 900;
      case "asleep":
        floatText(e.actor, "Zzz…", "sleep");
        return 800;
      case "wake":
        floatText(e.actor, e.paralysis ? "麻痺が治った" : "目覚めた!", "revert");
        return 800;
      case "break":
        flash(fighterEl(e.target), "hit");
        floatText(e.target, "武器破壊", "debuff");
        return 1000;
      case "spd-down": // v1.4.4:手斧・手槍系で相手の速さ-1
        floatText(e.target, e.label || `速さ-${e.amount}`, "debuff"); // v1.6.5:長弓などは下がった能力の名前
        return 650;
      case "gauge": return 200;
      case "ys": // v2.0.1:マイスキル(金色の文字)
        if (!/裏目|働かない/.test(e.text)) flash(fighterEl(e.actor), "skill");
        floatText(e.actor, ysTag(e), /裏目|働かない/.test(e.text) ? "debuff" : "elite");
        return 800;
      default: return 300;
    }
  }

  // v1.4.3:ラウンドの最初に、キャラ枠の上へ「先攻」「後攻」を1秒ほど出す
  function turnTags(firstSide) {
    for (const side of ["left", "right"]) {
      const el = fighterEl(side);
      $$(".turn-tag", el).forEach((t) => t.remove());
      const tag = document.createElement("div");
      const isFirst = side === firstSide;
      tag.className = "turn-tag " + (isFirst ? "first" : "second");
      tag.textContent = isFirst ? "先攻" : "後攻";
      el.appendChild(tag);
      setTimeout(() => tag.remove(), 1300);
    }
  }

  // 1試合を再生する。戻り値:最後のイベント(end)。中断されたら undefined
  // match:N本先取のときの試合の番号(0なら出さない)
  async function play(token, match = 0, final = false, noCount = false) {
    // v1.4.5:最終試合の演出(画面が暗くなり、赤い帯で「FINAL MATCH」→ 勝ち数)
    if (final && !battle.skip) {
      const arena = $("#arena");
      arena.classList.add("final-dim");
      arenaFx(`<small>第${match}試合</small><b>FINAL MATCH</b><em>最終試合 ― 勝ったほうが優勝</em>`, "fx-final", 2600);
      flash($("#set-score"), "score-pop");
      const ok = await wait(2600, token);
      arena.classList.remove("final-dim");
      $$(".fx-final").forEach((x) => x.remove()); // 速度:はやい のときも、カウントダウンと重ならないように
      if (!ok) return;
    }
    // 3, 2, 1, BATTLE!!(v1.6.1:イベントの戦いは出さない)
    for (const n of noCount ? [] : ["3", "2", "1"]) {
      arenaFx(n, "fx-count", 700);
      if (!(await wait(700, token))) return;
    }
    if (!noCount) {
      arenaFx(match ? `<small>第${match}試合</small>BATTLE!!` : "BATTLE!!", "fx-count battle", 900);
      if (!(await wait(900, token))) return;
    }

    while (battle.idx < battle.events.length) {
      if (token !== battle.token) return;
      const e = battle.events[battle.idx++];
      if (e.type === "end") { ougiEnd(); applyState(e); return e; }
      // v1.6.2:変身(アシュナード)。スキップ中は会話も飛ばして、変身後の姿にするだけ
      if (e.type === "phase2") { if (!(await playPhase2(e, token)) && token !== battle.token) return; continue; }
      // v1.6.3:『援軍』が参戦する/倒れて元のキャラに戻る
      if (e.type === "swap") { if (!(await playSwap(e, token)) && token !== battle.token) return; continue; }
      // v1.8.6:ちくわソード(相手のバイオリズムが変わる/壊れて持ち替える)。キャラ枠を描き直す
      if (e.type === "chikuwa") { if (!(await playChikuwa(e, token)) && token !== battle.token) return; continue; }
      if (battle.skip) { animFlushGuards(); applyState(e); continue; }
      // v1.8.0:戦闘アニメ(ONのとき)。攻撃・奥義・化身はアニメで見せる。それ以外はいつもどおり(アニメにも数字などを出す)
      if (animActive()) {
        const r = await animEvent(e, token);
        if (token !== battle.token) return;
        if (r) continue;
        if (battle.skip) { applyState(e); continue; }
      }
      if (e.type === "hit" || e.type === "miss") {
        if (!(await playStrike(e, token)) && token !== battle.token) return;
        continue;
      }
      if (e.finishing) {
        // 継続ダメージ・暴発でHPが0になるとき:HPはとどめの演出でゆっくり減らす
        if (!e.quiet) logLine(e);
        animate(e);
        if (!(await wait(400, token)) && token !== battle.token) return;
        await koSequence(e.target, token, e);
        continue;
      }
      applyState(e);
      const ms = animate(e);
      if (!(await wait(ms, token)) && token !== battle.token) return;
    }
  }

  // v1.6.2:変身前のアシュナードを倒した → 戦闘画面のまま会話 → 変身の演出 → 変身後の会話 → 次のラウンドへ
  async function playPhase2(e, token) {
    const side = e.actor;
    const old = side === "left" ? battle.L : battle.R;
    const p = old.char.phase2;
    const talk = !battle.skip;
    endKo();
    const vol = !!(old.char && old.char.volgran); // v2.0.4:ヴォルグランは「本気を出した」
    // v2.0.8:ヴォルグランの会話は、2回目の戦いからは飛ばす。本気の姿の会話は、はじめて本気の姿にしたときは出す
    const volDown = vol && volFirst, volRise = vol && !volSeen().rise;
    if (vol) volSeenSet("rise");
    if (talk && (!vol || volDown)) { await runTalk(vol ? volgranDownScript() : ashnardDownScript()); if (token !== battle.token) return false; }
    if (p) {
      const nu = B.makeUnit(p, DB.weapons[p.weapon] ? p.weapon : old.weapon.id, side);
      nu.bio = old.bio;
      nu.skill = p.skill !== undefined ? p.skill : old.skill;
      nu.extraSkills = (p.extraSkills || old.extraSkills || []).slice();
      if (side === "left") battle.L = nu; else battle.R = nu;
    }
    const arena = $("#arena");
    if (talk) {
      // 変身の演出:画面が赤黒く暗転 → 大きく揺れて、化身と同じ光 → HPが満タンになる
      arena.classList.add("ko-dim", "ss-dim");
      if (!(await wait(900, token))) { arena.classList.remove("ko-dim", "ss-dim"); return false; }
      flash(arena, "hard-hit");
    }
    renderFighters(e.forecast || B.forecast(battle.L, battle.R), e);
    applyState(e);
    if (talk) {
      arena.classList.add("ko-dim", "ss-dim");
      flash(fighterEl(side), "transform-fx");
      arenaFx(`<small>${vol ? "覇者の本気" : "メダリオンの力"}</small>${UI.esc((side === "left" ? battle.L : battle.R).name)}`, `fx-transform ${side}`, 1600);
      const ok = await wait(1800, token);
      arena.classList.remove("ko-dim", "ss-dim");
      if (!ok) return false;
      if (!vol || volRise) await runTalk(vol ? volgranRiseScript() : ashnardRiseScript());
      if (token !== battle.token) return false;
    }
    // v2.1.7:アシュナードの変身のあと、ナーシルの会話 → 援軍を選ぶ(ガトー指示)。結果まで飛ばしているときも、選ぶ窓は出す
    if (battle.ashVariants && !battle.ashChosen && !vol) {
      const key = await ashAllyEvent(talk);
      if (token !== battle.token) return false;
      battle.ashChosen = key;
      const ev = battle.ashVariants[key] || battle.ashVariants.none;
      battle.events = ev;
    }
    return true;
  }

  // v1.6.3:『援軍』。参戦したら、その側のキャラ枠を援軍に入れ替える(倒れたら元のキャラに戻す)
  // v1.8.6:ちくわソード
  async function playChikuwa(e, token) {
    const key = (side) => (side === "left" ? "L" : "R");
    if (e.phase === "bio") battle[key(e.target)].bio = e.bio;
    else {
      const u = battle[key(e.actor)];
      const w = DB.weapons[e.weaponId];
      if (w) { u.weapon = w; u.equip = w; }
    }
    renderFighters(e.forecast || B.forecast(battle.L, battle.R), e);
    applyState(e);
    if (battle.skip) return true;
    if (e.phase === "bio") {
      flash(fighterEl(e.target), "skill");
      floatText(e.target, e.bio.name, e.bio.name === "好調" ? "elite" : "debuff");
      arenaFx(`<small>武器の効果</small>ちくわソード<em>${UI.esc(e.bio.name)}になった</em>`, `fx-skill buff ${e.actor}`, 1200);
    } else {
      flash(fighterEl(e.actor), "hit");
      if (e.amount > 0) healFx(e.healed, e.amount);
      arenaFx(`<small>武器の効果</small>ちくわソードが壊れた<em>${UI.esc((DB.weapons[e.weaponId] || {}).name || "")}に持ち替え</em>`, `fx-skill buff ${e.actor}`, 1300);
    }
    return wait(1400, token);
  }
  async function playSwap(e, token) {
    const side = e.actor, key = side === "left" ? "L" : "R";
    // v2.1.7:アシュナード戦の援軍が来た:来たときのセリフ → 入れかわる → (はじめてなら)アシュナードとの会話
    if (e.ashAlly && !battle.skip) { await runTalk(ashAllyArriveScript(e.char.ashAlly)); if (token !== battle.token) return false; }
    // v2.1.7:援軍が倒れた:散り際のセリフ → アイクに交代
    const fallen = e.back && battle[key] && battle[key].char && battle[key].char.ashAlly;
    if (fallen && !battle.skip) { await runTalk(ashAllyFallScript(fallen)); if (token !== battle.token) return false; }
    battle.owner = battle.owner || {};
    if (e.back) {
      if (battle.owner[side]) battle[key] = battle.owner[side];
      delete battle.owner[side];
    } else {
      battle.owner[side] = battle[key];
      const nu = B.makeUnit(e.char, e.weaponId, side);
      nu.bio = C.biorhythm[1];
      // v2.1.7:援軍のスキル(ティバーン・ネサラ・ジフカ)を画面にも出す(前はバトルの中では働いていたが、表示に付いていなかった)
      if (e.char.skill) { nu.skill = e.char.skill; nu.extraSkills = (e.char.extraSkills || []).slice(); }
      battle[key] = nu;
    }
    renderFighters(e.forecast || B.forecast(battle.L, battle.R), e);
    applyState(e);
    if (battle.skip) return true;
    const u = battle[key];
    flash(fighterEl(side), "transform-fx");
    arenaFx(`<small>${e.back ? "交代" : e.clone ? "分身" : "援軍"}</small>${UI.esc(u.name)}`, `fx-transform ${side}`, 1300);
    const ok = await wait(1500, token);
    if (ok && e.ashAlly) {
      const k = e.char.ashAlly;
      const seen = (arcState && arcState.ashAllyTalk) || {};
      if (!seen[k]) {
        if (arcState) { arcState.ashAllyTalk = { ...seen, [k]: true }; saveArc(); }
        await runTalk(ashAllyVsScript(k));
        if (token !== battle.token) return false;
      }
    }
    return ok;
  }
  // v2.1.7:アシュナード戦の援軍のイベントを出す戦いか(アイクモードの変身前のアシュナードと、アイク)
  function ashAllyBattle(L, R) {
    return !!(battle.arc && arcState && A_.isIke(arcState) && R && R.char && R.char.ashnard === 1 && L && L.char && L.char.ike && A_.ashAlly);
  }
  // ナーシルの会話 → 中央の窓で選ぶ → 呼ばないときはナーシルの返事。戻り値:none / tibarn / naesala / giffca
  async function ashAllyEvent(talk) {
    let key = "none";
    const opts = [["tibarn", "ティバーン"], ["naesala", "ネサラ"], ["giffca", "ジフカ"], ["none", "呼ばない"]];
    await runTalk([
      ...(talk ? ashAllyCallScript() : []),
      { choice: opts.map((o) => o[1]), pick: (i) => { key = opts[i][0]; } },
    ]);
    if (key === "none" && talk) await runTalk(ashAllyDeclineScript());
    return key;
  }

  // wins:N本先取のときの勝ち数(1本先取なら null)
  function finish(e, wins) {
    $("#btn-skip").disabled = true;
    endKo();
    const text = $("#result-text");
    const score = wins ? `(${wins.left}-${wins.right})` : "";
    if (e.winner === "draw") {
      text.textContent = "引き分け" + score;
    } else {
      // v1.6.3:援軍が戦っていても、勝ったのは援軍を呼んだキャラ
      const winner = (battle.owner && battle.owner[e.winner]) || (e.winner === "left" ? battle.L : battle.R);
      text.textContent = `${winner.name} の${e.judge ? "判定勝ち(残りHPの割合)" : "勝利"}!${score}`;
      if (battle.arc && battle.arc.roundOne && e.winner === "left") text.textContent = `${winner.name}は${battle.R.name}の攻撃に耐えた!`;
      if (e.timeOut) text.textContent = `${battleExtra(battle.arc).maxRounds}ラウンドまでに${battle.R.name}を倒せなかった…`;
      fighterEl(e.winner).classList.add("winner");
      fighterEl(e.winner === "left" ? "right" : "left").classList.add("loser");
    }
    // v1.5.0:トーナメントの試合なら、結果を記録してトーナメント表へ(もう一度は出さない)
    $$(".fighter").forEach((f) => f.classList.remove("attacking"));
    const inTour = !!battle.tour;
    const inArc = !!battle.arc; // v1.6.0:アーケードの試合(コンティニュー・次へ)
    const inKo = !!battle.ko; // v1.9.0:3対3(勝ち抜き戦)
    $$(".btn-rematch").forEach((b) => (b.hidden = inTour || inArc || inKo));
    $("#btn-back-prep").hidden = inTour || inArc || inKo;
    $("#ko-result").hidden = !inKo;
    $("#btn-ko-next").textContent = inKo && battle.ko.gt ? `${GT_NAME}の画面へ` : "勝ち抜き戦の画面へ"; // v2.1.7
    if (inKo) koFinished(e);
    $("#tour-result").hidden = !inTour;
    $("#arc-result").hidden = !inArc;
    $("#tt-result").hidden = true; // v1.7.0
    // v1.8.3:アーケードの1対1の結果に、前に遊んだアーケード3on3の相手チームが出ていた(3on3の結果の中身が残っていた)
    $("#tt-arc-reveal").innerHTML = "";
    if (inTour) tourFinished(e, wins);
    const seq = inArc ? arcFinished(e) : null;
    // v1.6.1:アーケードのクリア・ゲームオーバーなどの演出のあとで、結果のボタンを出す
    if (seq) {
      $("#battle-result").hidden = true;
      const token = battle.token;
      seq().then(() => { if (token === battle.token) $("#battle-result").hidden = false; });
      return;
    }
    $("#battle-result").hidden = false;
  }

  // ================= v1.9.0:3対3(勝ち抜き戦) =================
  // 計算は js/knockout.js。1試合ずつ、ふつうの1対1のバトル準備・バトル画面で戦う(1本先取。引き分けは判定勝ち)

  const kosetup = { picks: [], foe: "list", format: "knockout", weapons: {} }; // v1.9.5:format(勝ち抜き/対抗戦)・weapons(自分の武器)
  function loadKo() {
    if (koState) return koState;
    let st = null;
    try { st = JSON.parse(global.localStorage.getItem(koKey()) || "null"); } catch (e) { st = null; }
    if (st && !KO.valid(st, (id) => !!S.find(id))) { st = null; clearKo(); }
    if (st && koMode === "gt" && !KO.isGauntlet(st)) { st = null; clearKo(); }
    koState = st;
    return st;
  }
  function saveKo() { try { global.localStorage.setItem(koKey(), JSON.stringify(koState)); } catch (e) { /* 保存できなくても動く */ } }
  function clearKo() { koState = null; koMatch = null; try { global.localStorage.removeItem(koKey()); } catch (e) { /* なし */ } }
  // チームの i 人目のキャラ(相手は、キャラ一覧のキャラか新しく生まれたキャラ)
  function koSaved(team, i) {
    if (team === "mine") return S.find(koState.mine[i]);
    const f = koState.foes[i];
    return typeof f === "string" ? S.find(f) : f;
  }
  // いま戦うキャラ(残りのHP・化身ゲージつき)
  function koChar(team) {
    const cur = KO.current(koState);
    const i = team === "mine" ? cur.i : cur.j;
    const c = koSaved(team, i);
    return KO.fighter(koState, c.id, c);
  }
  function koPrepInfo() {
    const cur = KO.current(koState);
    if (KO.isGauntlet(koState)) { // v2.1.7
      $("#tour-info").innerHTML = `<p class="ti-round">${GT_NAME} ・ ${cur.j + 1}人目の相手(いま${koState.wins || 0}連勝)</p>
        <p class="ti-rule">1本先取 ・ いつも自分が先攻 ・ HPは回復しないまま次の相手へ ・ 引き分けは判定</p>
        <button type="button" class="link-btn" data-goto="gauntlet">${GT_NAME}の画面へ戻る</button>`;
      return;
    }
    const pair = KO.isPair(koState); // v1.9.5:対抗戦
    $("#tour-info").innerHTML = `<p class="ti-round">${pair ? `勝ち抜き戦(対抗戦) ・ ${cur.i + 1}試合目 ${KO.ORDER_NAMES[cur.i]}どうし` : `勝ち抜き戦 ・ ${KO.ORDER_NAMES[cur.i]} vs 相手の${KO.ORDER_NAMES[cur.j]}`}</p>
      <p class="ti-rule">${pair ? "1本先取 ・ 3試合して勝ちの多いチームの勝ち ・ 引き分けは判定" : "1本先取 ・ 勝ったキャラは残りのHPのまま次の相手へ ・ 引き分けは判定"}</p>
      <button type="button" class="link-btn" data-goto="ko">勝ち抜き戦の画面へ戻る</button>`;
  }
  function koHpOf(team, i) {
    const c = koSaved(team, i);
    const u = B.makeUnit(KO.fighter(koState, c.id, c), koState.weapons[c.id] || c.weapons[0], "left");
    return { hp: u.hp, max: u.maxHp };
  }
  function koTeamHtml(team) {
    const cur = KO.current(koState);
    const rows = [0, 1, 2].map((i) => {
      const c = koSaved(team, i);
      const out = KO.isOut(koState, team, i);
      const now = cur && (team === "mine" ? cur.i : cur.j) === i;
      const { hp, max } = out ? { hp: 0, max: 1 } : koHpOf(team, i);
      const pairWon = KO.isPair(koState) && koState.log[i] && koState.log[i].winner === team; // v1.9.5:対抗戦で勝った
      const sk = koState.skills[c.id];
      return `<li class="ko-m${out ? " out" : ""}${now ? " now" : ""}"><span class="ko-ord">${KO.ORDER_NAMES[i]}</span>${UI.charIcon(c, "small")}
        <div class="li-text"><div class="li-name">${UI.esc(c.name)}${UI.genderMark(c)}</div><div class="li-sub">${UI.esc(c.className)}${sk ? ` ・ ${UI.esc(sk)}` : ""}</div>
        <div class="ko-hp"><i style="width:${Math.round((hp / max) * 100)}%"></i></div><small class="ko-hpn">${out ? (KO.isPair(koState) ? "負け" : "倒れた") : pairWon ? "勝ち" : `HP ${hp}/${max}`}</small></div></li>`;
    }).join("");
    return `<div class="panel ko-team ${team}"><h3 class="sub">${team === "mine" ? "自分のチーム" : "相手のチーム"}</h3><ol class="ko-list">${rows}</ol></div>`;
  }
  function renderKo() {
    const st = loadKo();
    if (!st) { renderKoSetup(); return; }
    const pair = KO.isPair(st); // v1.9.5
    $("#ko-rule").textContent = pair ? "対抗戦:先鋒どうし・中堅どうし・大将どうしの3試合。HPは試合ごとに満タン。勝ちの多いチームの勝ち"
      : "3人ずつ順番に1対1で戦う勝ち抜き戦。勝ったキャラは残りのHPのまま次の相手と戦い、相手を0人にしたチームの勝ち";
    const cur = KO.current(st);
    let main;
    if (st.done) {
      main = `<div class="panel tour-next done"><p class="tn-head">勝ち抜き戦 終了</p><p class="ko-res ${st.result}">${pair ? koPairResult(st) : st.result === "win" ? "勝利!相手のチームを全員倒した" : "敗北…自分のチームが全員倒れた"}</p>
        <p class="arc-note">${st.log.map((x, k) => `${k + 1}試合目:${UI.esc(koName(x.a))} vs ${UI.esc(koName(x.b))} → ${UI.esc(koName(x.winner === "mine" ? x.a : x.b))}の${x.judge ? "判定" : ""}勝ち`).join("<br>")}</p>
        <div class="card-actions"><button type="button" class="btn btn-main" id="btn-ko-new">新しい勝ち抜き戦</button></div></div>`;
    } else {
      const a = koSaved("mine", cur.i), b = koSaved("foe", cur.j);
      main = `<div class="panel tour-next"><p class="tn-head">次の試合<span>${st.log.length + 1}試合目 ・ ${KO.ORDER_NAMES[cur.i]} vs 相手の${KO.ORDER_NAMES[cur.j]}</span></p>
        <div class="tn-vs">${arcFighter({ ...a, arcadeLv: a.level || 20 }, UI.skillChip(st.skills[a.id], false), null)}<b class="tn-v">VS</b>${arcFighter({ ...b, arcadeLv: b.level || 20 }, UI.skillChip(st.skills[b.id], false), st.weapons[b.id])}</div>
        <div class="card-actions tn-buttons"><button type="button" class="btn btn-main" id="btn-ko-prep">バトル準備へ</button><button type="button" class="btn" id="btn-ko-auto" title="演出なしで、すぐに結果を出します">結果だけ見る(おまかせ)</button></div>${koMsg ? `<p class="tn-msg">${koMsg}</p>` : ""}</div>`;
    }
    $("#ko-body").innerHTML = `${main}<div class="ko-teams">${koTeamHtml("mine")}<b class="tn-v">VS</b>${koTeamHtml("foe")}</div>
      <div class="card-actions"><button type="button" class="btn" id="btn-ko-quit">${st.done ? "結果を消して最初から" : "勝ち抜き戦をやめる"}</button></div>`;
  }
  // v1.9.5:対抗戦の結果の文
  function koPairResult(st) {
    const w = KO.wins(st);
    return `${st.result === "win" ? "勝利!" : "敗北…"}${w.mine}勝${w.foe}敗`;
  }
  let koMsg = "";
  const koName = (key) => { const m = koState.mine.indexOf(key); if (m >= 0) return koSaved("mine", m).name; const j = koState.foes.findIndex((f) => (typeof f === "string" ? f : f.id) === key); return j >= 0 ? koSaved("foe", j).name : "?"; };
  // v1.9.5:キャラ選択の画面を、チーム戦(3on3)の準備と同じ形に(ガトー指示「他のモードで採用されているUIを流用」)。
  //   左:相手・形式(勝ち抜き/対抗戦)とルール、まん中:キャラ一覧、右:自分のチーム(先鋒・中堅・大将。武器と能力値)。スマホ縦は下に能力値パネル
  function renderKoSetup() {
    const chars = S.list().filter((c) => !isBanned(c));
    kosetup.picks = kosetup.picks.filter((id) => chars.some((c) => c.id === id));
    const pair = kosetup.format === "pair";
    $("#ko-rule").textContent = pair ? "自分のキャラを3人、順番に選んでください(1人目=先鋒・2人目=中堅・3人目=大将)。先鋒どうし・中堅どうし・大将どうしで戦い、勝ちの多いチームの勝ち"
      : "自分のキャラを3人、戦う順番に選んでください(1人目=先鋒・2人目=中堅・3人目=大将)。相手も3人。勝ち抜き戦で、相手を0人にしたら勝ち";
    const list = chars.map((c) => {
      const n = kosetup.picks.indexOf(c.id);
      return `<li data-id="${UI.esc(c.id)}" class="${n >= 0 ? "picked" : ""}" tabindex="0" role="checkbox" aria-checked="${n >= 0}">${UI.charIcon(c, "small")}
        <div class="li-text"><div class="li-name">${UI.esc(c.name)}${UI.genderMark(c)}</div><div class="li-sub">${UI.esc(c.className)}</div></div>${n >= 0 ? `<b class="ts-no ko-no">${KO.ORDER_NAMES[n]}</b>` : ""}</li>`;
    }).join("");
    const left = KO.SIZE - kosetup.picks.length;
    const slots = Array.from({ length: KO.SIZE }, (_, i) => {
      const c = kosetup.picks[i] && S.find(kosetup.picks[i]);
      if (!c) return `<div class="tt-slot empty"><b class="ts-no ko-no">${KO.ORDER_NAMES[i]}</b><span class="muted">キャラを選んでください</span></div>`;
      const w = c.weapons.includes(kosetup.weapons[c.id]) ? kosetup.weapons[c.id] : c.weapons[0];
      const opts = c.weapons.map((id) => { const x = UI.charWeapon(c, id); return x ? `<option value="${UI.esc(id)}" ${id === w ? "selected" : ""}>${UI.esc(x.name)}(威力${x.might}・命中${x.hit}・必殺${x.crit}・重さ${x.weight})</option>` : ""; }).join("");
      return `<div class="tt-slot"><b class="ts-no ko-no">${KO.ORDER_NAMES[i]}</b>${UI.charIcon(c, "small")}<div class="tt-slot-body"><div class="li-name">${UI.esc(c.name)}${UI.genderMark(c)}<small>${UI.esc(c.className)}</small>${UI.elementBadge ? UI.elementBadge(c.element) : ""}</div>
        <select class="ko-weapon" data-id="${UI.esc(c.id)}" ${c.weapons.length < 2 ? "disabled" : ""} aria-label="${UI.esc(c.name)}の武器">${opts}</select>${ttStatsHtml(c, null, [w])}</div></div>`;
    }).join("");
    $("#ko-body").innerHTML = `<div class="tsetup ttsetup kosetup"><div class="panel tsetup-rules">
        <div class="ts-row"><span class="ts-k">相手</span><div class="ts-v bo-row" id="ko-foe">
          <button type="button" class="bo-btn${kosetup.foe === "list" ? " on" : ""}" data-kofoe="list">キャラ一覧から</button><button type="button" class="bo-btn${kosetup.foe === "new" ? " on" : ""}" data-kofoe="new">新しく生まれたキャラ</button></div></div>
        <div class="ts-row"><span class="ts-k">形式</span><div class="ts-v bo-row" id="ko-format">
          <button type="button" class="bo-btn${pair ? "" : " on"}" data-koformat="knockout" title="勝ったキャラが残りのHPのまま次の相手と戦う">勝ち抜き</button><button type="button" class="bo-btn${pair ? " on" : ""}" data-koformat="pair" title="先鋒どうし・中堅どうし・大将どうしの3試合">対抗戦</button></div></div>
        <p class="ts-note">${kosetup.foe === "list" ? "相手はキャラ一覧から、自分のチーム以外の3人をランダムに選びます(足りなければ新しく生まれたキャラ)。" : "相手は、ランダムに生まれた、だれも知らないキャラ3人です(キャラ一覧には入りません)。"}スキルは開始のときに6人とも抽選し、最後まで同じです。</p>
        <p class="ts-note">${pair ? "対抗戦:1試合目は先鋒どうし、2試合目は中堅どうし、3試合目は大将どうし。HPは試合ごとに満タン。3試合して勝ちの多いチームの勝ち。" : "勝ち抜き:勝ったキャラは残りのHPのまま次の相手と戦います。相手を0人にしたチームの勝ち。"}</p></div>
      <div class="panel tsetup-pick"><div class="ts-pick-head"><span class="ts-picked">選んだキャラ <b>${kosetup.picks.length}</b> / ${KO.SIZE}人</span><div class="spacer"></div>
        <button type="button" class="btn btn-small" id="ko-random"${left > 0 ? "" : " disabled"}>残りをランダムで選ぶ</button><button type="button" class="btn btn-small" id="ko-clear">選び直す</button></div>
        <ul class="ts-chars" id="ko-chars">${list}</ul></div>
      <div class="panel tt-team"><p class="side-label">自分のチーム<small>武器を選べます</small></p>${slots}</div>
      <div class="ts-start"><button type="button" class="btn btn-main" id="ko-start"${left === 0 ? "" : " disabled"}>勝ち抜き戦 開始</button><p class="muted">${left > 0 ? `あと${left}人選んでください` : "相手は開始のときに決まります"}</p></div></div>`;
    pkRefresh();
  }
  function koStart() {
    const mine = kosetup.picks.map((id) => S.find(id));
    let foes = [];
    if (kosetup.foe === "list") {
      const rest = S.list().filter((c) => !isBanned(c) && !kosetup.picks.includes(c.id)).map((c) => c.id);
      T_.shuffle(rest, () => battleRng.next());
      foes = rest.slice(0, KO.SIZE).map((id) => S.find(id));
    }
    let k = 0;
    while (foes.length < KO.SIZE && k++ < 50) { const g = randomFoeChar(); if (g) { g.id = `ko-foe-${foes.length}-${Math.floor(battleRng.next() * 1e9)}`; foes.push(g); } }
    koState = KO.create(mine, foes, { foeType: kosetup.foe === "list" && foes.every((f) => !f.generated) ? "list" : "new", rng: battleRng, format: kosetup.format, weapons: kosetup.weapons });
    // キャラ一覧の相手と新しく生まれた相手がまざったら、中身ごと持つ
    koState.foes = foes.map((f) => (f.generated ? { ...f } : f.id));
    saveKo();
    koMsg = "";
    renderKo();
  }
  // おまかせ:演出なしで、すぐに結果を出す
  function koAuto() {
    const cur = KO.current(koState);
    const a = koChar("mine"), b = koChar("foe");
    const L = B.makeUnit(a, koState.weapons[a.id] || a.weapons[0], "left"), R = B.makeUnit(b, koState.weapons[b.id] || b.weapons[0], "right");
    L.bio = rollBio(); R.bio = rollBio();
    L.skill = koState.skills[a.id] || null; R.skill = koState.skills[b.id] || null;
    const first = B.decideFirst(L, R, battleRng);
    const sim = B.simulate(L, R, battleRng, { firstSide: first.side, firstReason: first.reason });
    recMatch(L, R, sim, sim.winner); // v1.9.5:戦績(おまかせも)
    const end = sim.events[sim.events.length - 1];
    let w = sim.winner, judge = false;
    if (w === "draw") { w = judgeWinner(end, battleRng); judge = true; }
    KO.report(koState, w === "left" ? "mine" : "foe", end, judge);
    koMsg = `${UI.esc(a.name)} vs ${UI.esc(b.name)}:${UI.esc((w === "left" ? a : b).name)}の${judge ? "判定" : ""}勝ち(おまかせ)`;
    saveKo();
    void cur;
  }
  function koFinished(e) {
    const st = loadKo();
    if (!st || st.done || !battle.ko) return;
    if (KO.isGauntlet(st)) { gtFinished(st, e); battle.ko = null; return; } // v2.1.7
    const end = battle.lastEnd || {};
    const a = koChar("mine"), b = koChar("foe");
    KO.report(st, e.winner === "left" ? "mine" : "foe", end, e.judge);
    saveKo();
    // v1.9.5:対抗戦は「N試合目」と勝ち数
    if (KO.isPair(st)) {
      const w = KO.wins(st);
      $("#ko-result-text").textContent = st.done ? `対抗戦 ${koPairResult(st)}` : `${e.winner === "left" ? a.name : b.name}の勝ち(${w.mine}勝${w.foe}敗)。次は${KO.ORDER_NAMES[st.log.length]}どうしです`;
    } else
    $("#ko-result-text").textContent = st.done ? (st.result === "win" ? "相手のチームを全員倒した!勝ち抜き戦の勝利" : "自分のチームが全員倒れた…勝ち抜き戦の敗北")
      : `${e.winner === "left" ? a.name : b.name}の勝ち。${e.winner === "left" ? `${a.name}は残りのHPのまま次の相手と戦います` : `次は${KO.ORDER_NAMES[st.at.mine]}の出番です`}`;
    battle.ko = null;
  }
  $("#btn-ko-next").addEventListener("click", () => goto(isGt() ? "gauntlet" : "ko"));
  $("#screen-ko").addEventListener("click", (e) => {
    const t = e.target;
    const li = t.closest("#ko-chars li[data-id]");
    if (li) {
      const id = li.dataset.id, i = kosetup.picks.indexOf(id);
      if (i >= 0) kosetup.picks.splice(i, 1); else if (kosetup.picks.length < KO.SIZE) kosetup.picks.push(id);
      renderKoSetup(); return;
    }
    const fb = t.closest("[data-kofoe]");
    if (fb) { kosetup.foe = fb.dataset.kofoe; renderKoSetup(); return; }
    const ff = t.closest("[data-koformat]"); // v1.9.5:形式(勝ち抜き/対抗戦)
    if (ff) { kosetup.format = ff.dataset.koformat; renderKoSetup(); return; }
    if (t.id === "ko-random") {
      const rest = S.list().filter((c) => !isBanned(c) && !kosetup.picks.includes(c.id)).map((c) => c.id);
      T_.shuffle(rest, () => battleRng.next());
      kosetup.picks.push(...rest.slice(0, KO.SIZE - kosetup.picks.length));
      renderKoSetup(); return;
    }
    if (t.id === "ko-clear") { kosetup.picks = []; renderKoSetup(); return; }
    if (t.id === "ko-start") { if (kosetup.picks.length === KO.SIZE) koStart(); return; }
    if (t.id === "btn-ko-prep") { koMatch = { n: koState.log.length + 1 }; goto("prep"); return; }
    if (t.id === "btn-ko-auto") { koAuto(); renderKo(); return; }
    if (t.id === "btn-ko-new") { clearKo(); renderKo(); return; }
    if (t.id === "btn-ko-quit") {
      if (t.dataset.confirm !== "1") { t.dataset.confirm = "1"; t.textContent = "本当にやめる?(もう一度押す)"; return; }
      clearKo(); renderKo();
    }
  });

  // v1.9.5:自分のチームの武器(準備の画面で選ぶ。試合のバトル準備でも変えられる)
  $("#screen-ko").addEventListener("change", (e) => {
    if (!e.target.matches(".ko-weapon")) return;
    kosetup.weapons[e.target.dataset.id] = e.target.value;
    renderKoSetup();
  });
  $("#screen-ko").addEventListener("keydown", (e) => {
    const li = e.target.closest && e.target.closest("#ko-chars li[data-id]");
    if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); li.click(); }
  });

  // ================= v2.1.7:連勝チャレンジ(原作の闘技場モード。ガトー指示) =================
  //   キャラを1人選び、最初だけ好きなスキルを2つ選ぶ。HPが0になるまで、新しく生まれた相手と1対1で連戦する(HP・化身ゲージは持ち越し)。
  //   いつも自分が先攻。何連勝できたかをキャラごとに記録する(arenaBattle.gauntletBest)
  const gtsetup = { pick: null, weapons: {}, skill1: {}, skill2: {}, step: "pick", sort: "new", dir: "asc", view: "human" }; // v2.1.8:step = "pick"(キャラ選択)→ "skill"(スキル選択)
  let gtMsg = "";
  // v2.1.8:連勝チャレンジの道具(傷薬・特効薬。それぞれ3回まで)・敵の変更(10連勝ごとに1回)・ドロップ(10%)。ガトー指示
  const GT_ITEMS = {
    vulnerary: { name: "傷薬", heal: 10, desc: "HPを10回復" },
    elixir: { name: "特効薬", full: true, desc: "HPを全回復" },
  };
  const GT = { itemMax: 3, rerollEvery: 10, dropPercent: 10, dropElixir: 30, noSkills: ["女神の加護"] };
  function gtInit(st) { // v2.1.7 の途中の記録にも、道具と敵の変更を足す
    if (!st) return st;
    if (!st.items) st.items = { vulnerary: GT.itemMax, elixir: GT.itemMax };
    if (!st.rerolled) st.rerolled = {};
    return st;
  }
  const gtBlock = (st) => Math.floor((st.wins || 0) / GT.rerollEvery);
  const gtCanReroll = (st) => !!st && !st.done && !!KO.current(st) && !gtInit(st).rerolled[gtBlock(st)];
  function gtMaxHp(st) {
    const me = S.find(st.mine[0]);
    return me ? B.makeUnit(me, st.weapons[me.id] || me.weapons[0], "left").maxHp : 0;
  }
  function gtHpNow(st) { const id = st.mine[0], max = gtMaxHp(st); return { hp: st.hp[id] != null ? Math.min(max, st.hp[id]) : max, max }; }
  function gtUseItem(st, key) {
    const it = GT_ITEMS[key];
    gtInit(st);
    if (!it || !(st.items[key] > 0)) return false;
    const { hp, max } = gtHpNow(st);
    if (hp >= max) return false;
    const to = it.full ? max : Math.min(max, hp + it.heal);
    st.items[key]--;
    st.hp[st.mine[0]] = to;
    gtMsg = `${it.name}を使った!HPが${to - hp}回復(${to}/${max})`;
    saveKo();
    return true;
  }
  function gtItemsHtml(st, where) {
    gtInit(st);
    const { hp, max } = gtHpNow(st);
    const rows = Object.entries(GT_ITEMS).map(([k, it]) => {
      const left = st.items[k] || 0;
      const ctl = left > 0 ? `<button type="button" class="btn btn-small" data-gtitem="${k}"${hp >= max ? " disabled" : ""}>使う</button><small>残り${left}回</small>` : `<small class="muted">使い切りました</small>`;
      return `<div class="arc-item-row"><b>${UI.esc(it.name)}</b>${ctl}<p class="arc-item-desc">${UI.esc(it.desc)}(${GT.itemMax}回まで)</p></div>`;
    }).join("");
    return `<h4 class="sub item-head">アイテム<small class="muted gt-hpnow">HP ${hp}/${max}</small></h4>${rows}${where === "prep" && gtMsg ? `<p class="tn-msg gt-itemmsg">${gtMsg}</p>` : ""}`;
  }
  // 勝ったとき 10% でドロップ(傷薬 70%・特効薬 30%。持てるのは3回まで。いっぱいのときはもう一方)
  function gtDrop(st) {
    gtInit(st);
    if (battleRng.next() * 100 >= GT.dropPercent) return null;
    let k = battleRng.next() * 100 < GT.dropElixir ? "elixir" : "vulnerary";
    if (st.items[k] >= GT.itemMax) k = k === "elixir" ? "vulnerary" : "elixir";
    if (st.items[k] >= GT.itemMax) return null;
    st.items[k]++;
    return GT_ITEMS[k].name;
  }
  function gtReroll(st) {
    if (!gtCanReroll(st)) return false;
    const me = S.find(st.mine[0]);
    const g = randomFoeChar();
    if (!g || !me) return false;
    g.id = `gt-foe-${st.foes.length}-${Math.floor(battleRng.next() * 1e9)}`;
    const old = st.foes[st.at.foe];
    st.foes.splice(st.at.foe, 1);
    if (old) { delete st.weapons[old.id]; delete st.skills[old.id]; }
    KO.addFoe(st, g, me, battleRng);
    st.foes.splice(st.at.foe, 0, st.foes.pop()); // 今の相手の場所に入れる
    st.rerolled[gtBlock(st)] = true;
    gtMsg = "相手を変えた!";
    saveKo();
    return true;
  }
  function gtBestAll() { try { return JSON.parse(global.localStorage.getItem(GT_BEST_KEY) || "{}") || {}; } catch (e) { return {}; } }
  const gtBest = (id) => (gtBestAll()[id] || {}).best || 0;
  function gtRecord(id, wins) {
    const all = gtBestAll(), r = all[id] || { best: 0, plays: 0 };
    if (wins > r.best) { r.best = wins; r.at = Date.now(); }
    all[id] = r;
    try { global.localStorage.setItem(GT_BEST_KEY, JSON.stringify(all)); } catch (e) { /* 保存できなくても動く */ }
    return r;
  }
  function gtPlayCount(id) {
    const all = gtBestAll(), r = all[id] || { best: 0, plays: 0 };
    r.plays = (r.plays || 0) + 1; all[id] = r;
    try { global.localStorage.setItem(GT_BEST_KEY, JSON.stringify(all)); } catch (e) { /* なし */ }
  }
  function gtNextFoe(st) {
    const me = S.find(st.mine[0]);
    const g = randomFoeChar();
    if (!g || !me) return;
    g.id = `gt-foe-${st.foes.length}-${Math.floor(battleRng.next() * 1e9)}`;
    KO.addFoe(st, g, me, battleRng);
  }
  // v2.1.8:スキルの候補から『女神の加護』を外す(ガトー指示)
  function gtSkillPool(c, w) { return pickableSkills(B.makeUnit(c, w, "left")).filter((n) => !GT.noSkills.includes(n)); }
  function gtPicked(c) {
    const w = c.weapons.includes(gtsetup.weapons[c.id]) ? gtsetup.weapons[c.id] : c.weapons[0];
    const pool = gtSkillPool(c, w);
    const s1 = pool.includes(gtsetup.skill1[c.id]) ? gtsetup.skill1[c.id] : pool[0] || null;
    const rest = pool.filter((n) => n !== s1);
    const s2 = rest.includes(gtsetup.skill2[c.id]) ? gtsetup.skill2[c.id] : rest[0] || null;
    return { w, pool, s1, s2 };
  }
  // v2.1.8:挑戦するキャラの能力値は、アーケードのキャラ選択と同じ横線のグラフ(ラグズは化身前/化身後のスイッチ)
  function gtCharPanel(c, opts = {}) {
    const laguz = c.race === "ラグズ" && c.statsHuman;
    const view = laguz ? gtsetup.view : "transformed";
    const toggle = laguz ? `<label class="form-switch" data-view="${view}" title="能力値の表示(化身前/化身後)">
      <span class="fs-l">化身前</span><input type="checkbox" class="form-check gt-form" ${view === "transformed" ? "checked" : ""} aria-label="化身後の能力値を表示">
      <span class="fx-switch" aria-hidden="true"></span><span class="fs-r">化身後</span></label>` : "";
    return `<div class="side-top"><p class="side-label">${opts.label || "挑戦するキャラ"}${opts.small ? `<small>${opts.small}</small>` : ""}</p><div class="side-switches">${toggle}</div></div>
      ${UI.fighterHeader(c, { element: true })}
      ${UI.statGrid(c, { element: true, form: view })}
      ${opts.weapons === false ? "" : `<h4 class="sub weapon-head">武器</h4>${UI.weaponCards(c)}`}`;
  }
  function renderGt() {
    const st = gtInit(loadKo());
    $("#gt-rule").textContent = "原作の闘技場のように、HPが0になるまで連戦します。最初だけスキルを2つ選び、いつも自分が先攻。HPは回復しないまま次の相手へ";
    if (!st) { renderGtSetup(); return; }
    const me = S.find(st.mine[0]);
    const best = gtBest(me.id);
    if (st.done || !KO.current(st)) {
      $("#gt-body").innerHTML = `<div class="panel tour-next done"><p class="tn-head">${GT_NAME} 終了</p>
        <p class="ko-res lose">${UI.esc(me.name)}は <b class="gt-wins">${st.wins || 0}連勝</b> で力尽きた${st.quit ? "(途中でやめた)" : ""}</p>
        <p class="arc-note">${UI.esc(me.name)}の最高記録:<b>${best}連勝</b>${(st.wins || 0) >= best && (st.wins || 0) > 0 ? " ― 記録更新!" : ""}</p>
        ${gtLogHtml(st)}
        <div class="card-actions"><button type="button" class="btn btn-main" id="btn-gt-new">新しい${GT_NAME}</button></div></div>`;
      return;
    }
    const cur = KO.current(st);
    const a = KO.fighter(st, me.id, me), b = koSaved("foe", cur.j);
    const u = B.makeUnit(a, st.weapons[me.id] || me.weapons[0], "left");
    const sk = [st.skills[me.id], (st.skills2 || {})[me.id]].filter(Boolean).map((n) => UI.skillChip(n, false)).join("");
    const rr = gtCanReroll(st);
    const nextR = (gtBlock(st) + 1) * GT.rerollEvery;
    $("#gt-body").innerHTML = `<div class="gt-play"><div class="panel tour-next"><p class="tn-head">次の相手<span>${cur.j + 1}人目 ・ いま <b class="gt-wins">${st.wins || 0}連勝</b> 中(最高記録 ${best}連勝)</span></p>
        <div class="tn-vs">${arcFighter({ ...a, arcadeLv: a.level || 1 }, sk, st.weapons[me.id])}<b class="tn-v">VS</b>${arcFighter({ ...b, arcadeLv: b.level || 1 }, UI.skillChip(st.skills[b.id], false), st.weapons[b.id])}</div>
        <div class="gt-hp"><span>${UI.esc(me.name)}のHP</span><div class="ko-hp"><i style="width:${Math.round((u.hp / u.maxHp) * 100)}%"></i></div><b>${u.hp}/${u.maxHp}</b></div>
        <div class="card-actions tn-buttons"><button type="button" class="btn btn-main" id="btn-gt-prep">バトル準備へ</button>
          <button type="button" class="btn" id="btn-gt-reroll"${rr ? "" : " disabled"} title="今の相手を別の相手に変える(${GT.rerollEvery}連勝ごとに1回)">敵の変更${rr ? "(1回)" : `(次は${nextR}連勝から)`}</button></div>${gtMsg ? `<p class="tn-msg">${gtMsg}</p>` : ""}
        <div class="gt-items">${gtItemsHtml(st, "gt")}</div></div>
      <div class="panel as-detail gt-detail">${gtCharPanel(a, { small: `いま${st.wins || 0}連勝中` })}</div></div>
      ${gtLogHtml(st)}
      <div class="card-actions"><button type="button" class="btn" id="btn-gt-quit">ここでやめる(記録して終わる)</button></div>`;
  }
  function gtLogHtml(st) {
    if (!st.log.length) return "";
    const name = (key) => { const f = st.foes.find((x) => x.id === key); return f ? f.name : "?"; };
    return `<details class="panel gt-log"><summary>戦いの記録(${st.log.length}戦)</summary><ol>${st.log.map((x) => `<li>${UI.esc(name(x.b))} に${x.winner === "mine" ? `${x.judge ? "判定" : ""}勝ち` : `${x.judge ? "判定" : ""}負け`}${x.drop ? `(${UI.esc(x.drop)}を手に入れた)` : ""}</li>`).join("")}</ol></details>`;
  }
  const GT_RULES = [
    "キャラ一覧から1人を選び、次の画面で武器とスキルを2つ選ぶ(スキルは最後まで同じ。女神の加護は選べない)",
    "相手はランダムに生まれた、だれも知らないキャラ(1人ずつ。キャラ一覧には入らない)",
    "いつも自分が先攻。1本先取で、勝てば残りのHP(ラグズは化身ゲージも)のまま次の相手へ",
    `傷薬(HP10回復)・特効薬(HP全回復)をそれぞれ${GT.itemMax}回まで持つ。バトル準備で使える。勝つと${GT.dropPercent}%でドロップ`,
    `敵の変更は${GT.rerollEvery}連勝ごとに1回(アーケードと同じ)`,
    "HPが0になったら終わり。何連勝できたかが、キャラごとの最高記録になる(途中で「ここでやめる」もできる)",
  ];
  function renderGtSetup() {
    const chars = S.list().filter((c) => !isBanned(c));
    if (gtsetup.pick && !chars.some((c) => c.id === gtsetup.pick)) gtsetup.pick = null;
    const c = gtsetup.pick && S.find(gtsetup.pick);
    if (!c) gtsetup.step = "pick";
    if (gtsetup.step === "skill" && c) { renderGtSkill(c); return; }
    // v2.1.8:キャラ選択はアーケードのキャラ選択と同じ作り(左:説明、まん中:キャラ一覧、右:能力値のグラフと武器)
    const o = sortOptionsHtml(chars, gtsetup.sort);
    gtsetup.sort = o.key;
    const list = chars.length ? sortedChars(chars, gtsetup.sort, gtsetup.dir).map((x) => {
      const on = gtsetup.pick === x.id, bst = gtBest(x.id);
      return `<li data-id="${UI.esc(x.id)}" class="${on ? "picked" : ""}" tabindex="0" role="radio" aria-checked="${on}">${UI.charIcon(x, "small")}
        <div class="li-text"><div class="li-name">${UI.esc(x.name)}${UI.genderOnly(x)}</div><div class="li-sub">${UI.esc(x.className)}${bst ? ` ・ 最高${bst}連勝` : ""}</div></div></li>`;
    }).join("") : `<li class="empty">バトルに出せるキャラがいません。<button type="button" class="link-btn" data-goto="create">キャラ作成</button>から作ってください。</li>`;
    $("#gt-body").innerHTML = `<div class="tsetup asetup gtsetup gt-pickstep">
      <div class="panel tsetup-rules"><p class="ts-note">自分のキャラを1人選んで、HPが0になるまで連戦します。</p>
        <ul class="ts-note as-rules">${GT_RULES.map((t) => `<li>${UI.esc(t)}</li>`).join("")}</ul></div>
      <div class="panel tsetup-pick"><div class="ts-pick-head"><span class="ts-picked">${c ? `選んだキャラ <b>${UI.esc(c.name)}</b>(${UI.esc(c.className)})` : "キャラを1人選んでください"}</span>
          <select id="gt-sort" class="list-sort pick-sort" aria-label="並び順">${o.html}</select>
          <button type="button" class="btn btn-small sort-dir" id="gt-dir">${gtsetup.dir === "desc" ? "降順 ▼" : "昇順 ▲"}</button>
          <div class="spacer"></div><button type="button" class="btn btn-small" id="gt-random">ランダムで選ぶ</button></div>
        <ul class="ts-chars" id="gt-chars">${list}</ul></div>
      <div class="panel as-detail gt-detail">${c ? gtCharPanel(c, { label: "選んだキャラ", small: c ? `最高記録 ${gtBest(c.id)}連勝` : "" }) : `<p class="muted as-detail-empty">キャラを選ぶと、ここに能力値と武器が出ます</p>`}</div>
      <div class="ts-start"><button type="button" class="btn btn-main" id="gt-next"${c ? "" : " disabled"}>次へ(スキルを選ぶ)</button><p class="muted">${c ? "次の画面で、武器とスキルを2つ選びます。キャラをダブルタップしても進めます" : "キャラを選んでください"}</p></div></div>`;
    const sel = $("#gt-sort"); if (sel) sel.value = gtsetup.sort;
  }
  // v2.1.8:キャラを選んだあとのスキル選択の画面(ガトー指示)
  function renderGtSkill(c) {
    const p = gtPicked(c);
    const wopts = c.weapons.map((id) => { const x = UI.charWeapon(c, id); return x ? `<option value="${UI.esc(id)}" ${id === p.w ? "selected" : ""}>${UI.esc(x.name)}(威力${x.might}・命中${x.hit}・必殺${x.crit}・重さ${x.weight})</option>` : ""; }).join("");
    const sopt = (cur, skip) => p.pool.filter((n) => n !== skip).map((n) => `<option value="${UI.esc(n)}" ${n === cur ? "selected" : ""}>${UI.esc(n)}</option>`).join("");
    const desc = (n) => { const x = n && UI.skillInfo(n); return x ? `<p class="sp-desc gt-sdesc"><b>${UI.esc(n)}</b>:${UI.esc(x.description)}</p>` : ""; };
    $("#gt-body").innerHTML = `<div class="tsetup asetup gtsetup gt-skillstep">
      <div class="panel as-detail gt-detail">${gtCharPanel(c, { small: `最高記録 ${gtBest(c.id)}連勝`, weapons: false })}</div>
      <div class="panel gt-skillpanel"><p class="side-label">武器とスキル<small>スキルは最後まで同じです</small></p>
        <label class="gt-skill"><span class="sp-k">武器</span><select class="gt-weapon" ${c.weapons.length < 2 ? "disabled" : ""} aria-label="武器">${wopts}</select></label>
        ${UI.weaponCard ? `<div class="gt-wcard">${UI.weaponCard(UI.charWeapon(c, p.w))}</div>` : ""}
        <label class="gt-skill"><span class="sp-k">スキル1</span><select class="gt-skill1">${sopt(p.s1, null)}</select></label>${desc(p.s1)}
        <label class="gt-skill"><span class="sp-k">スキル2</span><select class="gt-skill2">${sopt(p.s2, p.s1)}</select></label>${desc(p.s2)}
        <h4 class="sub item-head">持っていくアイテム</h4>
        ${Object.values(GT_ITEMS).map((it) => `<div class="arc-item-row"><b>${UI.esc(it.name)}</b><small>${GT.itemMax}回</small><p class="arc-item-desc">${UI.esc(it.desc)}。バトル準備で使える</p></div>`).join("")}
      </div>
      <div class="ts-start"><button type="button" class="btn btn-main" id="gt-start">${GT_NAME} 開始</button>
        <button type="button" class="btn" id="gt-back">キャラを選び直す</button><p class="muted">相手は開始のときに決まります</p></div></div>`;
  }
  function gtStart() {
    const c = gtsetup.pick && S.find(gtsetup.pick);
    if (!c) return;
    const p = gtPicked(c);
    koState = gtInit(KO.createGauntlet(c, { weapon: p.w, skill: p.s1, skill2: p.s2 }));
    gtNextFoe(koState);
    gtPlayCount(c.id);
    saveKo();
    gtMsg = "";
    gtsetup.step = "pick";
    renderGt();
  }
  function gtFinished(st, e) {
    const me = S.find(st.mine[0]);
    const end = battle.lastEnd || {};
    gtInit(st);
    KO.report(st, e.winner === "left" ? "mine" : "foe", end, e.judge);
    const r = gtRecord(me.id, st.wins || 0);
    const drop = !st.done ? gtDrop(st) : null; // v2.1.8:勝ったとき10%でドロップ
    if (drop && st.log.length) st.log[st.log.length - 1].drop = drop;
    if (!st.done) gtNextFoe(st);
    gtMsg = drop ? `相手が${drop}を落とした!(${drop}+1)` : "";
    saveKo();
    $("#ko-result-text").textContent = st.done ? `${me.name}は力尽きた…${st.wins || 0}連勝(最高記録 ${r.best}連勝)`
      : `${st.wins}連勝!${me.name}は残りのHPのまま次の相手と戦います${st.wins >= r.best && st.wins > 0 ? "(記録更新中)" : ""}${drop ? `。相手が${drop}を落とした!` : ""}${st.wins % GT.rerollEvery === 0 ? `。敵の変更が1回使えるようになった` : ""}`;
  }
  let gtTapAt = 0, gtTapId = null;
  $("#screen-gauntlet").addEventListener("click", (e) => {
    const t = e.target;
    const li = t.closest("#gt-chars li[data-id]");
    if (li) {
      const now = Date.now(), dbl = gtTapId === li.dataset.id && now - gtTapAt < 400;
      gtTapAt = now; gtTapId = li.dataset.id;
      if (dbl) { gtsetup.pick = li.dataset.id; gtsetup.step = "skill"; renderGtSetup(); global.scrollTo(0, 0); return; } // ダブルタップで次へ
      gtsetup.pick = li.dataset.id; renderGtSetup(); return;
    }
    if (t.id === "gt-random") { const l = S.list().filter((c) => !isBanned(c)); if (l.length) gtsetup.pick = l[Math.floor(battleRng.next() * l.length)].id; renderGtSetup(); return; }
    if (t.id === "gt-dir") { gtsetup.dir = gtsetup.dir === "desc" ? "asc" : "desc"; renderGtSetup(); return; }
    if (t.id === "gt-next") { if (gtsetup.pick) { gtsetup.step = "skill"; renderGtSetup(); global.scrollTo(0, 0); } return; }
    if (t.id === "gt-back") { gtsetup.step = "pick"; renderGtSetup(); return; }
    if (t.id === "gt-start") { gtStart(); return; }
    if (t.id === "btn-gt-prep") { koMatch = { n: koState.log.length + 1 }; gtMsg = ""; goto("prep"); return; }
    if (t.id === "btn-gt-reroll") { if (gtReroll(gtInit(koState))) renderGt(); return; }
    const gi = t.closest("[data-gtitem]");
    if (gi) { if (gtUseItem(koState, gi.dataset.gtitem)) renderGt(); return; }
    if (t.id === "btn-gt-new") { clearKo(); renderGt(); return; }
    if (t.id === "btn-gt-quit") {
      if (t.dataset.confirm !== "1") { t.dataset.confirm = "1"; t.textContent = "本当にやめる?(もう一度押す)"; return; }
      koState.done = true; koState.quit = true; koState.result = "quit";
      gtRecord(koState.mine[0], koState.wins || 0);
      saveKo(); renderGt();
    }
  });
  $("#screen-gauntlet").addEventListener("change", (e) => {
    if (e.target.matches(".gt-form")) { gtsetup.view = e.target.checked ? "transformed" : "human"; if (loadKo()) renderGt(); else renderGtSetup(); return; }
    if (e.target.matches("#gt-sort")) { gtsetup.sort = e.target.value; renderGtSetup(); return; }
    const c = gtsetup.pick && S.find(gtsetup.pick);
    if (!c) return;
    if (e.target.matches(".gt-weapon")) gtsetup.weapons[c.id] = e.target.value;
    if (e.target.matches(".gt-skill1")) gtsetup.skill1[c.id] = e.target.value;
    if (e.target.matches(".gt-skill2")) gtsetup.skill2[c.id] = e.target.value;
    renderGtSetup();
  });
  $("#screen-gauntlet").addEventListener("keydown", (e) => {
    const li = e.target.closest && e.target.closest("#gt-chars li[data-id]");
    if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); li.click(); }
  });
  // v2.1.8:バトル準備で傷薬・特効薬を使う
  $("#prep-body").addEventListener("click", (e) => {
    const gi = e.target.closest("[data-gtitem]");
    if (!gi || !koMatch || !isGt() || !koState) return;
    if (gtUseItem(koState, gi.dataset.gtitem)) renderPrepSides();
  });

  // ================= トーナメント(v1.5.0) =================
  const TOUR_KEY = "arenaBattle.tournament";
  function loadTour() {
    if (tourState) return tourState;
    let st = null;
    try { st = JSON.parse(global.localStorage.getItem(TOUR_KEY) || "null"); } catch (e) { st = null; }
    if (st && !T_.valid(st, (id) => !!S.find(id))) { st = null; clearTour(); } // キャラが消された
    tourState = st;
    return st;
  }
  function saveTour() {
    try { global.localStorage.setItem(TOUR_KEY, JSON.stringify(tourState)); } catch (e) { /* 保存できなくても動く(ページを閉じると消える) */ }
  }
  function clearTour() {
    tourState = null;
    tourMatch = null;
    try { global.localStorage.removeItem(TOUR_KEY); } catch (e) { /* なし */ }
  }
  // 「2回戦 ・ 1勝どうし」(1回戦は「1回戦」だけ)
  const matchTitle = (st, r, m) => { const l = T_.matchLabel(st, r, m); return UI.esc(T_.roundName(st, r) + (l ? ` ・ ${l}` : "")); };
  const skillModeText = (m) => (m === "carry" ? "最初に決めて持ち越し" : "毎回ランダム");

  // ---- 準備:人数・キャラ・ルール ----
  const tsetup = { count: 8, picked: [], bestOf: 1, skillMode: "random", format: "win" }; // v1.9.0:format(勝ち抜け/負け抜け)
  const eligibleChars = () => S.list().filter((c) => !isBanned(c));
  function renderTourSetup() {
    const chars = eligibleChars();
    const max = Math.min(T_.MAX, chars.length);
    if (chars.length < T_.MIN) {
      $("#ts-count").innerHTML = `<span class="muted">キャラが${T_.MIN}人以上必要です(いま${chars.length}人)</span>`;
    } else {
      // v1.9.0:人数は8人か16人(16人はキャラが16人以上いるとき)
      const sizes = T_.SIZES.filter((n) => n <= max);
      if (!sizes.includes(tsetup.count)) tsetup.count = sizes[0];
      $("#ts-count").innerHTML = `<div class="bo-row" id="ts-count-row">${T_.SIZES.map((n) => `<button type="button" class="bo-btn${n === tsetup.count ? " on" : ""}" data-count="${n}"${n <= max ? "" : ` disabled title="キャラが${n}人以上必要です"`}>${n}人</button>`).join("")}</div>`;
    }
    tsetup.picked = tsetup.picked.filter((id) => chars.some((c) => c.id === id)).slice(0, tsetup.count);
    $$("#ts-bestof .bo-btn").forEach((b) => b.classList.toggle("on", Number(b.dataset.v) === tsetup.bestOf));
    $$("#ts-skill .bo-btn").forEach((b) => b.classList.toggle("on", b.dataset.v === tsetup.skillMode));
    $$("#ts-format .bo-btn").forEach((b) => b.classList.toggle("on", b.dataset.v === tsetup.format)); // v1.9.0
    $("#ts-skill-note").textContent = tsetup.skillMode === "carry"
      ? "開始のときに全員のスキルを抽選し、最後まで持ち越します。勝つと、相手のスキルと交換できます(自分の前のスキルは相手へ)。"
      : "試合ごとに、ふだんの闘技場と同じようにスキルを抽選します。";
    tsetup.sort = pickSort("#ts-sort", chars, tsetup.sort || "new");
    $("#ts-chars").innerHTML = sortedChars(chars, tsetup.sort, tsetup.dir).map((c) => {
      const n = tsetup.picked.indexOf(c.id);
      return `<li data-id="${UI.esc(c.id)}" class="${n >= 0 ? "picked" : ""}" tabindex="0" role="checkbox" aria-checked="${n >= 0}">
        ${UI.charIcon(c, "small")}<div class="li-text"><div class="li-name">${UI.esc(c.name)}${UI.genderMark(c)}</div><div class="li-sub">${UI.esc(c.className)}</div></div>
        ${n >= 0 ? `<b class="ts-no">${n + 1}</b>` : ""}</li>`;
    }).join("");
    const left = tsetup.count - tsetup.picked.length;
    $("#ts-picked").innerHTML = `選んだキャラ <b>${tsetup.picked.length}</b> / ${tsetup.count}人`;
    $("#ts-start").disabled = chars.length < T_.MIN || left !== 0;
    $("#ts-random").disabled = left <= 0 || chars.length < T_.MIN;
    $("#ts-start-note").textContent = chars.length < T_.MIN ? "" : left > 0 ? `あと${left}人選んでください(「残りをランダムで選ぶ」で埋められます)` : "組み合わせは開始のときにランダムで決まります。";
    pkRefresh(); // v1.8.4
  }
  function togglePick(id) {
    const i = tsetup.picked.indexOf(id);
    if (i >= 0) tsetup.picked.splice(i, 1);
    else if (tsetup.picked.length < tsetup.count) tsetup.picked.push(id);
    renderTourSetup();
  }
  $("#ts-chars").addEventListener("click", (e) => { const li = e.target.closest("li[data-id]"); if (li) togglePick(li.dataset.id); });
  $("#ts-chars").addEventListener("keydown", (e) => {
    const li = e.target.closest("li[data-id]");
    if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); togglePick(li.dataset.id); }
  });
  $("#screen-tsetup").addEventListener("click", (e) => {
    const b = e.target.closest("[data-count]"); // v1.9.0:8人 / 16人
    if (b && !b.disabled) { tsetup.count = Number(b.dataset.count); renderTourSetup(); }
  });
  $("#ts-format").addEventListener("click", (e) => { const b = e.target.closest(".bo-btn"); if (b) { tsetup.format = b.dataset.v; renderTourSetup(); } });
  $("#ts-bestof").addEventListener("click", (e) => { const b = e.target.closest(".bo-btn"); if (b) { tsetup.bestOf = Number(b.dataset.v); renderTourSetup(); } });
  $("#ts-skill").addEventListener("click", (e) => { const b = e.target.closest(".bo-btn"); if (b) { tsetup.skillMode = b.dataset.v; renderTourSetup(); } });
  // 残りをランダムで選ぶ(選んだキャラと同じキャラは選ばない)
  $("#ts-random").addEventListener("click", () => {
    const rest = eligibleChars().map((c) => c.id).filter((id) => !tsetup.picked.includes(id));
    T_.shuffle(rest, () => battleRng.next());
    tsetup.picked.push(...rest.slice(0, tsetup.count - tsetup.picked.length));
    renderTourSetup();
  });
  $("#ts-clear").addEventListener("click", () => { tsetup.picked = []; renderTourSetup(); });
  $("#ts-start").addEventListener("click", () => {
    const skills = {};
    if (tsetup.skillMode === "carry") {
      for (const id of tsetup.picked) {
        const c = S.find(id);
        skills[id] = B.drawSkill(B.makeUnit(c, c.weapons[0], "left"), battleRng);
      }
    }
    tourState = T_.create(tsetup.picked.slice(), { bestOf: tsetup.bestOf, skillMode: tsetup.skillMode, skills, format: tsetup.format, rng: () => battleRng.next() });
    saveTour();
    tourMsg = "";
    goto("tour");
  });

  // ---- トーナメント表 ----
  let tourMsg = "";
  const tName = (id) => { const c = S.find(id); return c ? c.name : "?"; };
  function tourFighter(id) {
    const c = S.find(id);
    const rec = tourState.record[id];
    const sk = tourState.skillMode === "carry" ? `<div class="tn-skill">${UI.skillChip(tourState.skills[id], false)}</div>` : "";
    return `<div class="tn-fighter">${UI.charIcon(c)}<div class="tn-text"><div class="tn-name">${UI.esc(c.name)}${UI.genderMark(c)}</div>
      <div class="tn-sub">${UI.esc(c.className)} ・ ${rec.w}勝${rec.l}敗</div>${sk}</div></div>`;
  }
  function renderTour() {
    const st = loadTour();
    if (!st) { goto("tsetup"); return; }
    $("#tour-rule").textContent = `${st.ids.length}人 ・ ${st.bestOf}本先取 ・ スキル:${skillModeText(st.skillMode)} ・ ${st.format === "win" ? "勝ち抜け(勝ったキャラだけが次の試合へ)" : st.format === "lose" ? "負け抜け(負けたキャラだけが次の試合へ。最後に負けたキャラが1位)" : "勝っても負けても次の試合があり、全員の順位が決まります"}`;
    const next = T_.nextMatch(st);
    const box = $("#tour-next");
    if (st.done) {
      const champ = S.find(st.ranking[0].id);
      box.className = "tour-next panel done";
      box.innerHTML = `<p class="tn-head">トーナメント終了</p>
        <div class="tn-champ">${UI.charIcon(champ, "large")}<div><small>${st.format === "lose" ? "負け抜け 1位" : "優勝"}</small><b>${UI.esc(champ.name)}</b><span>${UI.esc(champ.className)}</span></div></div>
        <div class="card-actions"><button type="button" class="btn btn-main" id="btn-tour-new">新しいトーナメント</button></div>`;
    } else if (next) {
      const m = next.match;
      box.className = "tour-next panel";
      box.innerHTML = `<p class="tn-head">次の試合<span>${matchTitle(st, next.round, m)}</span></p>
        <div class="tn-vs">${tourFighter(m.a)}<b class="tn-v">VS</b>${tourFighter(m.b)}</div>
        <div class="card-actions tn-buttons">
          <button type="button" class="btn btn-main" id="btn-tour-prep">バトル準備へ</button>
          <button type="button" class="btn" id="btn-tour-auto" title="演出なしで、すぐに結果を出します">結果だけ見る(おまかせ)</button>
          <button type="button" class="btn" id="btn-tour-auto-all" title="残りの試合を全部おまかせで進めます">最後までおまかせ</button>
        </div>${tourMsg ? `<p class="tn-msg">${tourMsg}</p>` : ""}`;
    }
    renderBracket(st, next);
    renderEntries(st);
    const q = $("#btn-tour-quit");
    q.dataset.confirm = "";
    q.textContent = st.done ? "結果を消して最初から" : "トーナメントをやめる";
  }
  function renderBracket(st, next) {
    const R = T_.totalRounds(st);
    const cols = [];
    for (let r = 0; r < R; r++) {
      const round = st.rounds[r];
      let body;
      if (!round) {
        body = `<p class="tb-wait">前の回戦が終わると、組み合わせが決まります</p>`;
      } else {
        body = round.matches.filter((m) => !(T_.isBye(m.a) && T_.isBye(m.b))).map((m) => {
          const i = round.matches.indexOf(m);
          const cur = next && next.round === r && next.index === i;
          const side = (id) => {
            if (T_.isBye(id)) return `<div class="tb-p bye">(不在)</div>`;
            const win = m.winner === id, lose = m.loser === id;
            return `<div class="tb-p${win ? " win" : ""}${lose ? " lose" : ""}"><span>${UI.esc(tName(id))}</span>${win ? `<em>${m.bye ? "不戦勝" : m.judge ? "判定" : m.score || "勝"}</em>` : ""}</div>`;
          };
          const label = m.bye ? "不戦勝" : T_.matchLabel(st, r, m);
          return `<div class="tb-m${cur ? " current" : ""}${m.bye ? " is-bye" : ""}">${label ? `<small>${UI.esc(label)}</small>` : ""}${side(m.a)}${side(m.b)}</div>`;
        }).join("");
      }
      cols.push(`<div class="tb-col${round && r === st.round && !st.done ? " now" : ""}"><p class="tb-h">${T_.roundName(st, r)}</p>${body}</div>`);
    }
    $("#tour-bracket").innerHTML = cols.join("");
  }
  function renderEntries(st) {
    const rankOf = st.ranking ? Object.fromEntries(st.ranking.map((x) => [x.id, x.rank])) : null;
    const ids = st.ids.slice().sort((a, b) => rankOf ? rankOf[a] - rankOf[b] : (st.record[b].w - st.record[a].w) || (st.record[a].l - st.record[b].l));
    const carry = st.skillMode === "carry";
    $("#tour-entries").innerHTML = `<h3 class="sub">${rankOf ? "最終順位" : "参加キャラ(成績順)"}${st.format ? `<span class="muted">(${T_.formatName(st)})</span>` : ""}</h3>
      <table class="tour-table"><thead><tr>${rankOf ? "<th>順位</th>" : ""}<th>キャラ</th><th>クラス</th><th>成績</th>${carry ? "<th>スキル</th>" : ""}</tr></thead><tbody>
      ${ids.map((id) => {
        const c = S.find(id), rec = st.record[id], rk = rankOf ? rankOf[id] : 0;
        const medal = rk === 1 ? " gold" : rk === 2 ? " silver" : rk === 3 ? " bronze" : rk === st.ids.length ? " last" : "";
        return `<tr class="${medal}">${rankOf ? `<td class="rk">${rk === st.ids.length ? `${rk}位<small>最下位</small>` : `${rk}位`}</td>` : ""}<td class="nm">${UI.esc(c.name)}${UI.genderMark(c)}</td><td class="cl">${UI.esc(c.className)}</td><td class="rec">${rec.w}勝${rec.l}敗</td>${carry ? `<td class="sk">${UI.skillChip(st.skills[id], false)}</td>` : ""}</tr>`;
      }).join("")}</tbody></table>`;
  }
  $("#screen-tour").addEventListener("click", (e) => {
    const id = e.target.id;
    if (id === "btn-tour-prep") {
      tourMatch = T_.nextMatch(tourState);
      if (tourMatch) goto("prep");
    } else if (id === "btn-tour-auto") {
      autoNext();
      renderTour();
    } else if (id === "btn-tour-auto-all") {
      let n = 0;
      while (!tourState.done && n < 64) { autoNext(); n++; }
      tourMsg = `${n}試合をおまかせで進めました。`;
      renderTour();
    } else if (id === "btn-tour-new") {
      clearTour();
      goto("tsetup");
    } else if (id === "btn-tour-quit") {
      const b = e.target;
      if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "本当にやめる?(もう一度押す)"; return; }
      clearTour();
      goto("tsetup");
    }
  });

  // その試合で一番強そうな武器(おまかせ用):1ラウンドに与えるダメージの期待値が大きいもの
  function bestWeapon(char, foe, foeWeapon) {
    let best = char.weapons[0], score = -1;
    for (const w of char.weapons) {
      if (!DB.weapons[w]) continue;
      const me = B.makeUnit(char, w, "left"), en = B.makeUnit(foe, foeWeapon, "right");
      if (me.laguz) me.laguz.transformed = true;
      if (en.laguz) en.laguz.transformed = true;
      const c = B.calc(me, en);
      const v = c.damage * c.times * c.hit + c.crit;
      if (v > score) { score = v; best = w; }
    }
    return best;
  }
  // 結果だけ見る:演出なしで1試合(N本先取)を計算し、記録する
  function autoNext() {
    const st = tourState;
    const nm = T_.nextMatch(st);
    if (!nm) return;
    const m = nm.match;
    const ca = S.find(m.a), cb = S.find(m.b);
    const wa = st.weapons[m.a] || bestWeapon(ca, cb, cb.weapons[0]);
    const wb = st.weapons[m.b] || bestWeapon(cb, ca, wa);
    const L = B.makeUnit(ca, wa, "left"), R = B.makeUnit(cb, wb, "right");
    L.bio = rollBio(); R.bio = rollBio();
    if (st.skillMode === "carry") { L.skill = st.skills[m.a] || null; R.skill = st.skills[m.b] || null; }
    else { L.skill = B.drawSkill(L, battleRng); R.skill = B.drawSkill(R, battleRng); }
    const need = st.bestOf, wins = { left: 0, right: 0 };
    let first = B.decideFirst(L, R, battleRng).side, last = null;
    for (let match = 1; match <= need * 2 + 1; match++) {
      if (match > 1) {
        const lp = B.hasSkill(L, R, "待ち伏せ") || L.weapon.alwaysFirst, rp = B.hasSkill(R, L, "待ち伏せ") || R.weapon.alwaysFirst;
        first = lp !== rp ? (lp ? "left" : "right") : first === "left" ? "right" : "left";
      }
      const sim = B.simulate(B.cloneUnit(L), B.cloneUnit(R), battleRng, { firstSide: first });
      recMatch(L, R, sim, sim.winner); // v1.9.5:戦績(おまかせも)
      last = sim.events[sim.events.length - 1];
      if (sim.winner !== "draw") wins[sim.winner]++;
      if (wins.left >= need || wins.right >= need) break;
    }
    let side = wins.left === wins.right ? "draw" : wins.left > wins.right ? "left" : "right";
    let judge = false;
    if (side === "draw") { side = judgeWinner(last, battleRng); judge = true; }
    const winId = side === "left" ? m.a : m.b, loseId = side === "left" ? m.b : m.a;
    T_.report(st, nm.index, winId, { score: need > 1 ? `${Math.max(wins.left, wins.right)}-${Math.min(wins.left, wins.right)}` : null, judge });
    // 持ち越し:おまかせのときは、交換すると強くなりそうなら交換する…のではなく、交換しない(選ぶのはプレイヤー)
    saveTour();
    tourMsg = `${UI.esc(tName(winId))} が ${UI.esc(tName(loseId))} に${judge ? "判定" : ""}勝ちました(おまかせ)。`;
  }

  // ---- バトル準備・バトルとのつなぎ ----
  function renderTourInfo() {
    const on = !!tourMatch || !!arcMatch || !!koMatch;
    $("#battle-options").hidden = on;
    $("#tour-info").hidden = !on;
    $("#prep-title").textContent = arcMatch ? "アーケード ― バトル準備" : tourMatch ? "トーナメント ― バトル準備" : koMatch ? `${isGt() ? GT_NAME : "勝ち抜き戦"} ― バトル準備` : "バトル準備";
    if (!on) return;
    if (arcMatch) { arcPrepInfo(); return; }
    if (koMatch) { koPrepInfo(); return; } // v1.9.0
    const st = tourState, m = tourMatch.match;
    $("#tour-info").innerHTML = `<p class="ti-round">${matchTitle(st, tourMatch.round, m)}</p>
      <p class="ti-rule">${st.bestOf}本先取 ・ スキル:${skillModeText(st.skillMode)}</p>
      <button type="button" class="link-btn" data-goto="tour">トーナメント表へ戻る</button>`;
  }
  // 試合が終わったら記録する。持ち越しなら、勝ったキャラは相手のスキルと交換できる
  let tourSwap = null;
  function tourFinished(e, wins) {
    const t = battle.tour;
    battle.tour = null;
    tourMatch = null;
    const st = loadTour();
    const swapBtn = $("#btn-tour-swap"), text = $("#tour-swap-text");
    swapBtn.hidden = true; text.textContent = ""; tourSwap = null;
    $("#btn-tour-next").textContent = "トーナメント表へ";
    if (!st || st.round !== t.round || st.rounds[t.round].matches[t.index].winner) return; // もう記録済み
    const winId = e.winner === "left" ? t.match.a : t.match.b, loseId = e.winner === "left" ? t.match.b : t.match.a;
    const score = wins ? `${Math.max(wins.left, wins.right)}-${Math.min(wins.left, wins.right)}` : null;
    T_.report(st, t.index, winId, { score, judge: !!e.judge });
    saveTour();
    tourMsg = "";
    if (st.skillMode !== "carry") return;
    const mine = st.skills[winId], theirs = st.skills[loseId];
    if (!theirs || mine === theirs) return;
    // エリートはラグズ・上級職のない職業には使えない
    const wc = S.find(winId);
    const usable = UI.skillInfo(theirs) && !(UI.skillInfo(theirs).beorcOnly && (wc.race === "ラグズ" || !DB.promotionOf(wc.className)));
    text.innerHTML = usable
      ? `勝った <b>${UI.esc(wc.name)}</b> は、${UI.esc(tName(loseId))}のスキル${UI.skillChip(theirs, false)}と、自分の${UI.skillChip(mine, false)}を交換できます。`
      : `${UI.esc(tName(loseId))}のスキル『${UI.esc(theirs)}』は ${UI.esc(wc.name)} には使えないため、交換できません。`;
    if (usable) { swapBtn.hidden = false; tourSwap = { winId, loseId }; }
    $("#btn-tour-next").textContent = usable ? "交換せずにトーナメント表へ" : "トーナメント表へ";
  }
  $("#btn-tour-swap").addEventListener("click", () => {
    if (tourSwap && tourState) {
      T_.swapSkills(tourState, tourSwap.winId, tourSwap.loseId);
      saveTour();
      tourMsg = `${UI.esc(tName(tourSwap.winId))} は『${UI.esc(tourState.skills[tourSwap.winId])}』を手に入れました。`;
    }
    tourSwap = null;
    goto("tour");
  });
  $("#btn-tour-next").addEventListener("click", () => { tourSwap = null; goto("tour"); });

  // ================= アーケード(v1.6.0) =================
  // 計算は js/arcade.js。ここは画面(準備・勝ち抜きの表・スキルの選択・レベルアップの演出・結果)とバトルとのつなぎ
  // v1.6.1:スキルは持ち越しだけ・選んだキャラの能力値と武器・先攻後攻を選ぶ権利・クリア/ゲームオーバーの演出・アイクモード(会話とイベント)
  const ARC_KEY = "arenaBattle.arcade";
  function loadArc() {
    if (arcState && !A_.valid(arcState, (id) => !!S.find(id))) clearArc(); // キャラが削除された(v1.7.1:3on3は3人とも見る)
    if (arcState) return arcState;
    let st = null;
    try { st = JSON.parse(global.localStorage.getItem(ARC_KEY) || "null"); } catch (e) { st = null; }
    if (st && !A_.valid(st, (id) => !!S.find(id))) { st = null; clearArc(); }
    arcState = st;
    return st;
  }
  function saveArc() {
    try { global.localStorage.setItem(ARC_KEY, JSON.stringify(arcState)); } catch (e) { /* 保存できなくても動く */ }
  }
  function clearArc() {
    arcState = null;
    arcMatch = null;
    try { global.localStorage.removeItem(ARC_KEY); } catch (e) { /* なし */ }
  }
  // 自分のキャラ(保存されたもの。アイクモードならアイク)
  const arcSaved = (st = arcState) => A_.savedChar(st, (id) => S.find(id));
  const arcPlayer = () => A_.playerChar(arcState, arcSaved());
  const arcEnemy = () => { const e = A_.ensureEnemy(arcState); if (e && e.yourSkill) delete e.yourSkill; return e; }; // v2.0.3:前の版で保存した敵のマイスキルも外す
  const arcSkillModeText = (m) => (m === "carry" ? "最初に選んで持ち越し" : "毎回ルーレット");
  const chips = (list) => list.filter(Boolean).map((n) => UI.skillChip(n, false)).join("");
  // 敵の呼び名(勝ち抜きの表・次の敵)
  function arcStageLabel(st, stage) {
    if (A_.isIke(st)) {
      const I = A_.IKE;
      // v1.6.3:18体目はイナではなく、ふつうの敵
      return { [I.KNIGHT1]: "漆黒の騎士", [I.FERAL]: "赤竜", [I.BOSS]: "漆黒の騎士", [I.PRIEST]: "司祭", [I.WARRIOR]: "ウォーリア", [I.SWORDMASTER]: "ソードマスター", [I.BRYCE]: "ブライス", [I.ASHNARD]: "アシュナード" }[stage] || (stage >= A_.PROMOTED_FROM ? "上級職" : "");
    }
    // v2.0.4:21戦版。16体目・FINAL は戦うまで ???
    if (A_.isLong(st) && stage > A_.EXTRA) return stage === A_.LONG.IKE || stage === A_.LONG.BOSS ? "???" : "上級職";
    if (stage === A_.PLUS.STAGE) return "???"; // v1.9.0:EXTRA PLUS(アイク)
    return stage === A_.EXTRA ? "イナ" : stage >= A_.PROMOTED_FROM ? "上級職" : "";
  }
  function arcNextTitle(st, en) {
    const stage = st.stage;
    if (A_.isIke(st)) {
      const I = A_.IKE;
      const extra = { [I.KNIGHT1]: " ― 漆黒の騎士(ラウンド1だけ)", [I.FERAL]: " ― なりそこない", [I.BOSS]: " ― 漆黒の騎士との決戦", [I.PRIEST]: " ― アシュナードの精鋭(司祭)", [I.WARRIOR]: " ― アシュナードの精鋭(ウォーリア)", [I.SWORDMASTER]: " ― アシュナードの精鋭(ソードマスター)", [I.BRYCE]: " ― ブライス", [I.ASHNARD]: " ― 狂王アシュナード" }[stage] || "";
      return `${A_.stageName(stage, st)}${extra} ・ Lv${en.arcadeLv}${!extra && stage >= A_.PROMOTED_FROM ? " ・ 上級職" : ""}`;
    }
    const ex = stage === A_.EXTRA;
    if (A_.isLong(st) && stage === A_.LONG.IKE) return `${stage}体目 ― 蒼炎の勇者アイク ・ ロード Lv${en.arcadeLv}`; // v2.0.4
    if (A_.isLong(st) && stage === A_.LONG.BOSS) return `FINAL ― ${A_.VOLGRAN.TITLE}${A_.VOLGRAN.NAME} ・ ソードマスター Lv${en.arcadeLv}`; // v2.0.4
    if (A_.isLong(st) && stage > A_.EXTRA) return `${stage}体目(第2部) ・ Lv${en.arcadeLv} ・ ${en.race === "ラグズ" ? "ラグズ" : "上級職"}`; // v2.0.4
    if (stage === A_.PLUS.STAGE && st.plus) return `EXTRA PLUS ― 蒼炎の勇者アイク ・ ロード Lv${en.arcadeLv}`; // v1.9.0
    return `${A_.stageName(stage, st)}${ex ? " ― 赤竜イナ" : ""} ・ Lv${en.arcadeLv}${!ex && stage >= A_.PROMOTED_FROM ? " ・ 上級職" : ""}`;
  }
  const inaLimited = (st) => !A_.isIke(st) && st.stage === A_.EXTRA;
  const plusLimited = (st) => A_.isPlusIke(st) && st.plus && st.stage === A_.PLUS.STAGE; // v1.9.0:アイク戦はコンティニュー5回まで(v2.0.4:21戦版は除く)
  const bossLimited = (st) => A_.isLong(st) && st.stage === A_.LONG.BOSS; // v2.0.4:ヴォルグラン戦はコンティニュー5回まで
  // v1.6.3:アシュナード戦はコンティニュー5回まで
  const ashLimited = (st) => A_.isIke(st) && st.stage === A_.IKE.ASHNARD;

  // スキルを決める。敵は決まっている。自分は持ち越しなら決まっている、毎回ルーレット(v1.6.0 の保存データだけ)なら draw のときに抽選
  function arcSkills(L, R, draw) {
    const en = arcEnemy();
    R.skill = en.skill || null;
    R.extraSkills = (en.extraSkills || []).slice();
    if (arcState.skillMode === "carry") {
      L.skill = arcState.skills[0] || null;
      L.extraSkills = arcState.skills.slice(1);
    } else if (draw) {
      L.extraSkills = [];
      L.skill = B.drawSkill(L, battleRng);
      if (arcState.stage === A_.EXTRA) {
        let s2 = null;
        for (let i = 0; i < 40 && (!s2 || s2 === L.skill); i++) s2 = B.drawSkill(L, battleRng);
        if (s2 && s2 !== L.skill) L.extraSkills = [s2];
      }
    } else {
      L.skill = null;
      L.extraSkills = [];
    }
  }

  // v1.9.3:能力値 ⇔ 成長率 のスイッチ(アーケードの準備・キャラ一覧などの能力値パネル。ブラウザに覚えておく)
  const GROWTH_KEY = "arenaBattle.growthView";
  var growthView = (() => { try { return global.localStorage.getItem(GROWTH_KEY) === "1"; } catch (e) { return false; } })();
  function setGrowthView(on) {
    growthView = !!on;
    try { global.localStorage.setItem(GROWTH_KEY, growthView ? "1" : "0"); } catch (e) { /* 保存できなくても動く */ }
  }
  // ---- 準備:モード・キャラ(v1.6.1:スキルは持ち越しだけ。選んだキャラの能力値と武器を出す) ----
  const asetup = { pick: null, mode: "normal", view: "human", picks: [], long: false }; // v1.7.1:picks は3on3の3人。v2.0.4:long = 21戦版
  const ARC_LEN_KEY = "arenaBattle.arcLength"; // v2.0.4:1対1の戦数(11戦 / 21戦)をブラウザに覚えておく
  try { asetup.long = global.localStorage.getItem(ARC_LEN_KEY) === "21"; } catch (e) { /* 11戦のまま */ }
  const AS_RULES = {
    normal: [
      "11連戦を勝ち抜く。敵はランダムに生まれたキャラ",
      "自分はLv1から。1勝でLv+2、Lv21でクラスチェンジ(ラグズは1勝でLv+1、イナ戦まではLv10まで。9体目を倒すとエナジーの雫と化身の石)。10体目を倒すと、さらにLv+3(ラグズはLv+2)。イナを倒してもLvは上がらない",
      "敵はLv2から2つずつ上がる。5体目からスキル、8体目から上級職",
      "戦う前に敵のステータスを確認してから、スキルを選ぶ。イナ以外の敵を1度だけ変えられる",
      "スキルは最初に2つから1つ。勝つと交換できる。7体目を倒すと2つ目を追加",
      "倒した敵の武器が自分でも使えるなら、持っている武器と交換して手に入れられる",
      "先攻・後攻は、選ぶ権利をルーレットで決める",
      "11体目(EXTRA)は赤竜のイナ。10体目を倒すと★、イナを倒すと★★",
      "負けてもコンティニューできる(イナ戦は3回まで)",
      "ラグズは開幕に、アイテム(化身の石・女神の像)を1つ選ぶ。半化身の腕輪・ベオクガードは道具屋に",
      "ボス以外の敵はまれ(5%)に道具や装備品を持っていて、倒すと必ず手に入る",
      "炎特化の魔道士・クレリック・神官は、店で道具(指輪・枷・腕輪)も1つもらえる",
    ],
    ike: [
      "アイク(レンジャー Lv1・てつの剣)で全20面",
      "10体目まではふつうと同じ。ただしLv20まで(クラスチェンジなし)",
      "倒した敵の剣などを手に入れる。剣はラグネルのほかに4つまで(5つ目は1つ手放す)",
      "11体目は漆黒の騎士。ラウンド1を耐えればクリア → ロードにクラスチェンジ",
      "12〜19体目はLv+3ずつ。18・19体目の敵はスキル2つ",
      "20体目は漆黒の騎士(10ラウンドまでに倒せないとゲームオーバー)",
      "6体目を倒すと2つ目のスキル。天空は11体目を倒すまで候補に出ない",
      "戦う敵は1〜10体目で1度、12〜19体目でもう1度だけ変えられる(20体目からは変えられない)",
      "ボス以外の敵はまれ(5%)に道具や装備品を持っていて、倒すと必ず手に入る",
      "スキル・先攻後攻はふつうと同じ。負けてもコンティニューできる(回数の制限なし)",
    ],
    // v2.0.4:1対1の21戦版(1〜11体目は11戦と同じ)
    long: [
      "1〜11体目(イナまで)は11戦と同じ。イナを倒すと第2部へ進み、全21戦",
      "イナを倒すと第2部へ(Lvは上がらない。ラグズは化身の石3回分)。3つ目のスキルは15体目を倒したとき(アイク戦の前)",
      "第2部の敵は上級職(Lv12から2つずつ)とラグズ。スキルは2つ、17体目からは3つで★3以上の武器",
      "15体目を倒すと2回目の店(武器屋は★3〜5・錬成は★3以下)。16体目には強敵が待つ(倒すと★★★)",
      "21体目(FINAL)は闘技場の覇者。倒すと★★★★、第2部のコンティニュー3回以内なら★★★★★",
      "第2部でも戦う敵を1度だけ変えられる。FINALのコンティニューは5回まで(ほかは回数の制限なし)",
      "自分はLv20で打ち止め(ラグズは第2部で1勝ごとにLv+2)",
    ],
    // v1.7.1:アーケードの3on3
    team: [
      "キャラを3人選んで11連戦。敵も毎回3人(ランダムに生まれたキャラ)",
      "3人ともLv1から。1勝でLv+2、Lv21でクラスチェンジ(ふつうと同じ)",
      "バトルはチーム戦(3on3)と同じ(王・フェイズ・継承・神官など)。相手の王を倒せば勝ち",
      "スキルは最初に1人ずつ2つから選ぶ。勝つと、3人のうち1人だけ交換・追加できる(7体目を倒すと2つ目を追加)",
      "11体目(EXTRA)は、敵の3人の中に必ず赤竜のイナがいる。10体目を倒すと★、EXTRAに勝つと★★(3人とも)",
      "負けてもコンティニューできる(EXTRAは3回まで)",
    ],
  };
  // v1.9.5:アーケードの準備のキャラの並び。名前が長いと★が入りきらないので、2行目を「クラス」と「★の数」で切りかえる(ガトー指示)。
  //   名前の行には★を出さない。★の数のときは、まだ★がないキャラは「―」
  const ARC_SUB_KEY = "arenaBattle.arcSubView";
  let arcSubStar = false;
  try { arcSubStar = global.localStorage.getItem(ARC_SUB_KEY) === "star"; } catch (e) { /* クラスのまま */ }
  function arcLiText(c) {
    const sub = arcSubStar ? (c.arcade ? UI.arcadeMark(c).replace('class="arc-mark', 'class="arc-mark as-sub-star') : '<span class="muted">―</span>') : UI.esc(c.className);
    return `<div class="li-text"><div class="li-name">${UI.esc(c.name)}${UI.genderOnly(c)}</div><div class="li-sub">${sub}</div></div>`;
  }
  function arcSubSync() {
    const ck = $("#as-subview");
    if (ck) { ck.checked = arcSubStar; ck.closest(".form-switch").dataset.view = arcSubStar ? "star" : "class"; }
  }
  $("#as-subview").addEventListener("change", (e) => {
    arcSubStar = e.target.checked;
    try { global.localStorage.setItem(ARC_SUB_KEY, arcSubStar ? "star" : "class"); } catch (err) { /* 保存できなくても動く */ }
    renderArcSetup();
  });
  function renderArcSetup() {
    arcSubSync();
    if (asetup.mode === "team") { renderArcTeamSetup(); return; } // v1.7.1
    $("#asetup").classList.remove("team");
    const ike = asetup.mode === "ike";
    const chars = eligibleChars();
    if (!chars.some((c) => c.id === asetup.pick)) asetup.pick = null;
    $$("#as-mode .bo-btn").forEach((b) => b.classList.toggle("on", b.dataset.v === asetup.mode));
    $("#asetup").classList.toggle("ike", ike);
    $("#as-pick").hidden = ike;
    // v2.0.4:1対1は 11戦 / 21戦 を選べる
    const long = !ike && asetup.long;
    $("#as-len-row").hidden = ike;
    $$("#as-len .bo-btn").forEach((b) => b.classList.toggle("on", b.dataset.v === (long ? "21" : "11")));
    $("#as-mode-note").textContent = ike ? "アイクで全20面を勝ち抜く、物語つきのモードです。" : long ? "自分のキャラを1人選んで、21連戦を勝ち抜きます(イナのあとに第2部)。" : "自分のキャラを1人選んで、11連戦を勝ち抜きます。";
    $("#as-rules").innerHTML = (long ? AS_RULES.normal.slice(0, 1).map(() => "21連戦を勝ち抜く。敵はランダムに生まれたキャラ").concat(AS_RULES.normal.slice(1), AS_RULES.long) : AS_RULES[asetup.mode]).map((t) => `<li>${UI.esc(t)}</li>`).join("");
    asetup.sort = pickSort("#as-sort", chars, asetup.sort || "new");
    $("#as-chars").innerHTML = chars.length ? sortedChars(chars, asetup.sort, asetup.dir).map((c) => `<li data-id="${UI.esc(c.id)}" class="${c.id === asetup.pick ? "picked" : ""}" tabindex="0" role="radio" aria-checked="${c.id === asetup.pick}">
        ${UI.charIcon(c, "small")}${arcLiText(c)}</li>`).join("")
      : `<li class="empty">バトルに出せるキャラがいません。<button type="button" class="link-btn" data-goto="create">キャラ作成</button>から作ってください。</li>`;
    const c = ike ? A_.ikeChar(null) : asetup.pick ? S.find(asetup.pick) : null;
    $("#as-picked").innerHTML = c && !ike ? `選んだキャラ <b>${UI.esc(c.name)}</b>(${UI.esc(c.className)})` : "キャラを1人選んでください";
    renderArcDetail(c, ike);
    $("#as-start").disabled = !c;
    $("#as-start-note").textContent = !c ? "" : (ike ? "Lv1から始まります。最初に、ランダムの2つのスキルから1つを選びます。" : "Lv1から始まります。最初の敵のステータスを見てから、ランダムの2つのスキルから1つを選びます。(キャラ一覧の能力値は変わりません)キャラをダブルタップしても始められます。");
    pkRefresh(); // v1.8.4
  }
  // 選んだキャラの能力値(アーケードの始まりの Lv1)と武器。ラグズは化身前/化身後の切り替えつき
  function renderArcDetail(c, ike) {
    const box = $("#as-detail");
    box.classList.remove("ike-char");
    if (!c) { box.innerHTML = `<p class="muted as-detail-empty">キャラを選ぶと、ここに能力値と武器が出ます</p>`; return; }
    const st = A_.create(c, { mode: ike ? "ike" : "normal", rng: global.Rng.createSeededRng("asetup") });
    const me = { ...A_.playerChar(st, ike ? A_.ikeChar(st) : c), arcadeLv: 1 };
    const laguz = me.race === "ラグズ" && me.statsHuman;
    const view = laguz ? asetup.view : "transformed";
    const toggle = laguz && !growthView ? `<label class="form-switch" data-view="${view}" title="能力値の表示(化身前/化身後)">
      <span class="fs-l">化身前</span><input type="checkbox" class="form-check as-form" ${view === "transformed" ? "checked" : ""} aria-label="化身後の能力値を表示">
      <span class="fx-switch" aria-hidden="true"></span><span class="fs-r">化身後</span></label>` : "";
    // v1.9.3:能力値 ⇔ 成長率のスイッチ(キャラ一覧のスマホの能力値パネルと同じ設定)
    const gsw = me.growth ? UI.growthSwitch(growthView, "as-growth") : "";
    // v2.1.3:アイクモードは「アイク / 記録」のタブ(記録 = 終えたときの評価とアイクのデータ)
    const nRec = ike ? S.ikeRecords().length : 0;
    box.classList.toggle("ike-char", ike && asetup.ikeTab !== "rec"); // スマホ縦ではアイクの中身は下のパネルにあるので、タブだけ出す
    const tabs = ike ? `<div class="bo-row ike-rec-tabs"><button type="button" class="bo-btn${asetup.ikeTab !== "rec" ? " on" : ""}" data-iketab="char">アイク</button><button type="button" class="bo-btn${asetup.ikeTab === "rec" ? " on" : ""}" data-iketab="rec">記録(${nRec}件)</button></div>` : "";
    if (ike && asetup.ikeTab === "rec") { box.innerHTML = `${tabs}<div class="side-top"><p class="side-label">アイクモードの記録<small>点数の高い${S.IKE_REC_MAX}件</small></p></div>${ikeRecordsHtml()}`; return; }
    box.innerHTML = `${tabs}<div class="side-top"><p class="side-label">${ike ? "アイクモードのキャラ" : "選んだキャラ"}<small>アーケードの始まり(Lv1)</small></p><div class="side-switches">${toggle}${gsw}</div></div>
      ${UI.fighterHeader(me, { element: true })}
      ${UI.statGrid(me, { element: true, form: view, growth: growthView })}
      <h4 class="sub weapon-head">武器</h4>
      ${UI.weaponCards(me)}`;
  }
  // v1.7.1:アーケードの3on3の準備(3人を選ぶ。選んだ順に 1・2・3)
  function renderArcTeamSetup() {
    const chars = eligibleChars();
    asetup.picks = asetup.picks.filter((id) => chars.some((c) => c.id === id));
    $$("#as-mode .bo-btn").forEach((b) => b.classList.toggle("on", b.dataset.v === asetup.mode));
    $("#asetup").classList.remove("ike");
    $("#asetup").classList.add("team");
    $("#as-len-row").hidden = true; // v2.0.4:チーム戦は11戦だけ
    $("#as-pick").hidden = false;
    $("#as-mode-note").textContent = "自分のキャラを3人選んで、チーム戦(3on3)で11連戦を勝ち抜きます(アイクモードは1人だけ)。";
    $("#as-rules").innerHTML = AS_RULES.team.map((t) => `<li>${UI.esc(t)}</li>`).join("");
    asetup.sort = pickSort("#as-sort", chars, asetup.sort || "new");
    $("#as-chars").innerHTML = chars.length ? sortedChars(chars, asetup.sort, asetup.dir).map((c) => {
      const n = asetup.picks.indexOf(c.id);
      return `<li data-id="${UI.esc(c.id)}" class="${n >= 0 ? "picked" : ""}" tabindex="0" role="checkbox" aria-checked="${n >= 0}">
        ${UI.charIcon(c, "small")}${arcLiText(c)}${n >= 0 ? `<b class="ts-no">${n + 1}</b>` : ""}</li>`;
    }).join("") : `<li class="empty">バトルに出せるキャラがいません。<button type="button" class="link-btn" data-goto="create">キャラ作成</button>から作ってください。</li>`;
    $("#as-picked").innerHTML = `選んだキャラ <b>${asetup.picks.length}</b> / ${A_.TEAM_SIZE}人`;
    $("#as-random").disabled = asetup.picks.length >= A_.TEAM_SIZE || chars.length < A_.TEAM_SIZE;
    $("#as-clear").disabled = !asetup.picks.length;
    const rows = asetup.picks.map((id, i) => {
      const c = S.find(id);
      if (!c) return "";
      const st = A_.create(c, { mode: "normal", rng: global.Rng.createSeededRng("asetup") });
      const me = { ...A_.playerChar(st, c), arcadeLv: 1 };
      // v1.7.4:能力値(アーケードの始まりの Lv1)と武器も出す
      return `<div class="tt-arc-member"><b class="ts-no">${i + 1}</b><div class="tt-slot-body">${UI.fighterHeader(me, { element: true })}${ttStatsHtml(me, me.stats, me.weapons)}</div></div>`;
    }).join("");
    $("#as-detail").innerHTML = `<div class="side-top"><p class="side-label">自分のチーム<small>アーケードの始まり(Lv1)</small></p></div>
      <div class="tt-arc-team">${rows || '<p class="muted as-detail-empty">キャラを3人選ぶと、ここに出ます</p>'}</div>`;
    const ok = asetup.picks.length === A_.TEAM_SIZE;
    $("#as-start").disabled = !ok;
    $("#as-start-note").textContent = ok ? "Lv1から始まります。最初に、1人ずつランダムの2つのスキルから1つを選びます。(キャラ一覧の能力値は変わりません)"
      : chars.length < A_.TEAM_SIZE ? `キャラが3人以上必要です(いま${chars.length}人)。` : `あと${A_.TEAM_SIZE - asetup.picks.length}人選んでください。`;
    pkRefresh(); // v1.8.4
  }
  const pickArc = (id) => {
    if (asetup.mode === "team") {
      const i = asetup.picks.indexOf(id);
      if (i >= 0) asetup.picks.splice(i, 1);
      else if (asetup.picks.length < A_.TEAM_SIZE) asetup.picks.push(id);
    } else asetup.pick = id;
    renderArcSetup();
  };
  // v1.8.4:アーケードの1対1は、キャラをダブルタップ(2回続けて押す)すると、そのキャラでそのまま始まる(3on3の選ぶ画面と同じ0.45秒)
  let asLastTap = { id: null, t: 0 };
  $("#as-chars").addEventListener("click", (e) => {
    const li = e.target.closest("li[data-id]");
    if (!li) return;
    const id = li.dataset.id, now = Date.now();
    const dbl = asetup.mode === "normal" && asLastTap.id === id && now - asLastTap.t < 450;
    asLastTap = dbl ? { id: null, t: 0 } : { id, t: now };
    pickArc(id);
    if (dbl && !$("#as-start").disabled) $("#as-start").click();
  });
  $("#as-chars").addEventListener("keydown", (e) => {
    const li = e.target.closest("li[data-id]");
    if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pickArc(li.dataset.id); }
  });
  // v1.6.7:スマホ:モードの説明は ▼ ボタンで下にスライドして開く
  $("#as-more").addEventListener("click", () => {
    const open = !$("#asetup").classList.contains("explain-open");
    $("#asetup").classList.toggle("explain-open", open);
    $("#as-more").setAttribute("aria-expanded", open ? "true" : "false");
  });
  // v1.7.5:アーケードの3on3:残りをランダムで選ぶ・選び直す(3on3の準備と同じ)
  $("#as-random").addEventListener("click", () => {
    const rest = eligibleChars().filter((c) => !asetup.picks.includes(c.id));
    while (asetup.picks.length < A_.TEAM_SIZE && rest.length) asetup.picks.push(rest.splice(battleRng.int(0, rest.length - 1), 1)[0].id);
    renderArcSetup();
  });
  $("#as-clear").addEventListener("click", () => { asetup.picks = []; renderArcSetup(); });
  $("#as-sort").addEventListener("change", (e) => { asetup.sort = e.target.value; renderArcSetup(); }); // v1.8.6
  $("#ts-sort").addEventListener("change", (e) => { tsetup.sort = e.target.value; renderTourSetup(); }); // v1.8.6
  // v1.9.0:昇順・降順
  $("#as-dir").addEventListener("click", () => { asetup.dir = asetup.dir === "desc" ? "asc" : "desc"; renderArcSetup(); });
  $("#ts-dir").addEventListener("click", () => { tsetup.dir = tsetup.dir === "desc" ? "asc" : "desc"; renderTourSetup(); });
  $("#as-mode").addEventListener("click", (e) => { const b = e.target.closest(".bo-btn"); if (b) { asetup.mode = b.dataset.v; renderArcSetup(); } });
  // v2.0.4:1対1の戦数(11戦 / 21戦)
  $("#as-len").addEventListener("click", (e) => {
    const b = e.target.closest(".bo-btn");
    if (!b) return;
    asetup.long = b.dataset.v === "21";
    try { global.localStorage.setItem(ARC_LEN_KEY, asetup.long ? "21" : "11"); } catch (err) { /* 覚えられなくても動く */ }
    renderArcSetup();
  });
  // v2.1.3:アイクモードの記録(タブ・一覧・消す・書き出し)
  $("#as-detail").addEventListener("click", (e) => {
    const t = e.target.closest ? e.target.closest("[data-iketab], [data-ikerec], #btn-ike-rec-export, #btn-ike-rec-del") : null;
    if (!t) return;
    if (t.dataset.iketab) { asetup.ikeTab = t.dataset.iketab; asetup.ikeRecMsg = ""; renderArcSetup(); return; }
    if (t.dataset.ikerec) { asetup.ikeRec = t.dataset.ikerec; asetup.ikeRecMsg = ""; renderArcSetup(); return; }
    if (t.id === "btn-ike-rec-del") {
      if (t.dataset.confirm !== "1") { t.dataset.confirm = "1"; t.textContent = "本当に消す?(もう一度押す)"; return; }
      S.removeIkeRecord(t.dataset.id); asetup.ikeRec = null; asetup.ikeRecMsg = "記録を1件消しました。"; renderArcSetup(); return;
    }
    if (t.id === "btn-ike-rec-export") {
      const blob = new Blob([S.exportIkeJson()], { type: "application/json" });
      const a = document.createElement("a"), d = new Date(), p2 = (n) => String(n).padStart(2, "0");
      a.href = URL.createObjectURL(blob);
      a.download = `arena-ike-records-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      asetup.ikeRecMsg = "書き出しました(ダウンロードフォルダを確認してください)。"; renderArcSetup();
    }
  });
  $("#as-detail").addEventListener("change", (e) => {
    if (e.target.id === "input-ike-rec") {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        const r = S.importIkeJson(String(rd.result || ""));
        asetup.ikeRecMsg = !r.ok ? "アイクモードの記録のファイルではありません。" : `${r.added}件を読み込みました${r.skipped ? `(${r.skipped}件は同じ記録などでとばしました)` : ""}。点数の高い${S.IKE_REC_MAX}件まで残ります。`;
        renderArcSetup();
      };
      rd.readAsText(f);
      return;
    }
    if (e.target.classList.contains("as-growth")) { setGrowthView(e.target.checked); renderArcSetup(); return; } // v1.9.3
    if (!e.target.classList.contains("as-form")) return;
    asetup.view = e.target.checked ? "transformed" : "human";
    renderArcSetup();
  });
  // v1.8.5:上の段の「アーケード開始」は、下の開始ボタンと同じ(押せる・押せないも同じ)
  const arcTopSync = () => { $("#nav-arcstart").disabled = $("#as-start").disabled; };
  new MutationObserver(arcTopSync).observe($("#as-start"), { attributes: true, attributeFilter: ["disabled"] });
  arcTopSync();
  $("#nav-arcstart").addEventListener("click", () => { if (!$("#as-start").disabled) $("#as-start").click(); });
  $("#as-start").addEventListener("click", () => {
    if (asetup.mode === "team") {
      const chars = asetup.picks.map((id) => S.find(id)).filter(Boolean);
      if (chars.length !== A_.TEAM_SIZE) return;
      arcState = A_.createTeam(chars, { rng: battleRng });
      recArcStart(chars.map((x) => x.id), true); // v1.9.5:戦績
      A_.ensureEnemy(arcState);
      saveArc();
      arcMsg = "";
      goto("arcade");
      return;
    }
    const ike = asetup.mode === "ike";
    const c = ike ? A_.ikeChar(null) : asetup.pick && S.find(asetup.pick);
    if (!c) return;
    arcState = A_.create(c, { mode: asetup.mode, skillMode: "carry", rng: battleRng, long: !ike && asetup.mode === "normal" && asetup.long }); // v2.0.4:long = 21戦版
    if (!ike) recArcStart([c.id], false); // v1.9.5:戦績(アーケードの挑戦回数)
    A_.ensureEnemy(arcState);
    saveArc();
    arcMsg = "";
    goto("arcade");
  });

  // ---- アーケードの画面 ----
  let arcMsg = "";
  let arcPlaying = false;
  let arcSwapName = null; // v1.6.1:交換するスキル(1つ目・2つ目のどちらと交換するかを選ぶ間)
  function renderArcade() {
    const st = loadArc();
    if (!st) { goto("asetup"); return; }
    const saved = arcSaved(st);
    $("#arc-rule").textContent = A_.isIke(st)
      ? `アイクモード(全${A_.stagesOf(st)}面) ・ スキル:${arcSkillModeText(st.skillMode)} ・ コンティニュー${st.continues}回`
      : A_.isTeam(st) ? `チーム戦(${arcTeamSaved(st).map((c) => c.name).join("・")}) ・ コンティニュー${st.continues}回 ・ 10体目を倒すと★、EXTRAに勝つと★★`
      : A_.isLong(st) ? `${saved.name} ・ 21戦 ・ コンティニュー${st.continues}回 ・ 10体目で★、イナで★★、16体目で★★★、FINALで★★★★` // v2.0.4
      : `${saved.name} ・ スキル:${arcSkillModeText(st.skillMode)} ・ コンティニュー${st.continues}回 ・ 10体目を倒すと★、EXTRAのイナを倒すと★★`;
    renderLadder(st);
    renderArcMe(st);
    $("#arc-me").hidden = false;
    arcStatsSync(); // v1.8.2
    const q = $("#btn-arc-quit");
    q.dataset.confirm = "";
    q.textContent = st.done ? "結果を消して最初から" : "アーケードをやめる";
    q.hidden = false;
    const box = $("#arc-main");
    box.className = "tour-next panel";
    // 勝ったあとのレベルアップ(1回ずつ)→ 手に入れたもの → スキルの選択 → 次の敵
    const head = st.pending[0];
    if (head && arcIsLevelStep(head)) {
      box.innerHTML = `<p class="tn-head">レベルアップ<span>画面をタップすると次へ進みます</span></p>`;
      playArcPending();
      return;
    }
    if (head && head.type === "item") { renderArcItem(st, head); return; }
    if (head && head.type === "boost") { renderArcBoost(st, head); return; }
    if (head && head.type === "dope") { renderArcDope(st, head); return; }
    if (head && head.type === "trade") { renderArcTrade(st, head); return; } // v1.8.6
    if (head && head.type === "itempick") { renderArcItemPick(st, head); return; } // v1.9.0
    if (head && head.type === "star5") { renderArcStar5(st, head); return; } // v1.9.0
    if (head && head.type === "shop") { renderArcShop(st, head); return; } // v2.0.0
    // v1.8.6:ふつうのアーケード(1対1)は、スキルを選ぶ前に、次の敵のステータスを確認する
    if (head && arcScoutFirst(st)) { renderArcNext(st, true); return; }
    if (head) { renderSkillChoice(st); return; }
    if (st.done) { renderArcResult(st); return; }
    // v1.8.6:敵を確認してスキルを選んだら、そのままバトル準備へ
    if (arcAutoPrep && scoutView(st) && st.scouted === st.stage) {
      arcAutoPrep = false;
      arcMatch = { stage: st.stage };
      arcMsg = "";
      setTimeout(() => goto("prep"), 0);
      return;
    }
    arcAutoPrep = false;
    renderArcNext(st);
  }
  let arcAutoPrep = false;
  // v1.9.1:レベルアップ・クラスチェンジの演出で見せるもの(それ以外の pending は画面で選ぶもの)。
  //   前は「選ぶもの」の一覧が場所ごとに違い、交換(trade)・アイテム(itempick)・★5(star5)をレベルアップとして見せようとして止まっていた
  const arcIsLevelStep = (p) => !!p && (p.type === "levelup" || p.type === "classchange");
  // v1.9.4:敵の一覧の開け閉め(ブラウザに覚える)
  const LADDER_KEY = "arenaBattle.arcLadderOpen";
  let arcLadderOpen = true;
  try { arcLadderOpen = global.localStorage.getItem(LADDER_KEY) !== "0"; } catch (e) { /* 開いたまま */ }
  function syncLadderBtn(st) {
    const btn = $("#arc-ladder-btn");
    $("#arc-ladder").hidden = !arcLadderOpen;
    btn.setAttribute("aria-expanded", arcLadderOpen ? "true" : "false");
    btn.classList.toggle("closed", !arcLadderOpen);
    btn.title = arcLadderOpen ? "敵の一覧を閉じる" : "敵の一覧を開く";
    const n = A_.stagesOf(st);
    $("#arc-ladder-now").textContent = arcLadderOpen ? "" : st.done ? `${st.cleared}体を倒した(全${n}体)` : `いま${st.stage}体目(全${n}体)`;
  }
  $("#arc-ladder-btn").addEventListener("click", () => {
    arcLadderOpen = !arcLadderOpen;
    try { global.localStorage.setItem(LADDER_KEY, arcLadderOpen ? "1" : "0"); } catch (e) { /* 覚えられなくても動く */ }
    const st = loadArc();
    if (st) syncLadderBtn(st);
  });
  function renderLadder(st) {
    const n = A_.stagesOf(st), ike = A_.isIke(st);
    const ol = $("#arc-ladder");
    syncLadderBtn(st);
    ol.classList.toggle("ike", ike);
    ol.innerHTML = Array.from({ length: n }, (_, i) => {
      const k = i + 1;
      const e = st.enemies[k];
      const done = k <= st.cleared, now = k === st.stage && !st.done;
      const sub = done && e ? (Array.isArray(e) ? "撃破" : UI.esc(e.name)) : arcStageLabel(st, k);
      // v2.0.4:21戦版は 16体目(アイク)に★★★、FINAL に★★★★。ボスの枠は EX・16・FINAL
      const long = A_.isLong(st), L = A_.LONG;
      const boss = ike ? [A_.IKE.KNIGHT1, A_.IKE.FERAL, A_.IKE.BOSS, A_.IKE.BRYCE, A_.IKE.ASHNARD].includes(k) : long ? [A_.EXTRA, L.IKE, L.BOSS].includes(k) : k >= A_.EXTRA;
      const mark = ike ? "" : k === A_.STAR_STAGE ? '<i class="arc-mark">★</i>' : k === A_.EXTRA ? '<i class="arc-mark arc-full">★★</i>'
        : long ? (k === L.IKE ? '<i class="arc-mark arc-plus">★★★</i>' : k === L.BOSS ? '<i class="arc-mark arc-champ">★★★★</i>' : "")
        : k === A_.PLUS.STAGE ? '<i class="arc-mark arc-plus">★★★</i>' : "";
      const bonus = (ike && k === A_.IKE.ASHNARD) || (!ike && !long && k === A_.PLUS.STAGE) || (long && k === L.BOSS); // v1.6.2:21体目は横いっぱいの枠(v1.9.0:EXTRA PLUS も)
      const label = !ike && k === A_.EXTRA ? "EX" : long && k === L.BOSS ? "FINAL" : !ike && !long && k === A_.PLUS.STAGE ? "EX+" : k;
      return `<li class="${done ? "done" : ""}${now ? " now" : ""}${boss ? " extra" : ""}${bonus ? " bonus" : ""}"><b>${label}</b><small>${sub}</small>${mark}</li>`;
    }).join("");
  }
  function renderArcMe(st) {
    if (A_.isTeam(st)) { renderArcTeamMe(st); return; } // v1.7.1
    const me = arcPlayer();
    const skills = st.skillMode === "carry" ? (chips(st.skills) || '<span class="muted">まだ選んでいない</span>') : '<span class="muted">毎回ルーレット</span>';
    $("#arc-me").innerHTML = `<h3 class="sub">自分のキャラ<span class="muted">(アーケードの中だけのレベル・能力値)</span></h3>
      <div class="arc-me-body">${UI.fighterHeader(me, {})}<div class="arc-me-skill"><span class="sp-k">スキル</span>${skills}</div>${UI.statGrid(me, {})}</div>`;
  }
  function arcFighter(c, skillHtml, weaponId) {
    const w = weaponId ? UI.charWeapon(c, weaponId) : null;
    return `<div class="tn-fighter">${UI.charIcon(c)}<div class="tn-text"><div class="tn-name">${UI.esc(c.name)}${UI.genderMark(c)}</div>
      <div class="tn-sub">${UI.esc(c.className)} ・ Lv${c.arcadeLv}${w ? ` ・ ${UI.esc(w.name)}` : ""}</div><div class="tn-skill">${skillHtml}</div></div></div>`;
  }
  // v1.8.6:ふつうのアーケード(1対1)は「敵のステータス確認 → スキル選択 → バトル準備 → バトル」
  const scoutMode = (st) => !A_.isTeam(st); // v2.1.1:アイクモードも敵を変えられる
  // v1.9.3:敵のステータス確認の画面(敵⇄自分・武器・スキル)はアイクモードも同じ(流れ・敵の変更はふつうのアーケードだけ)
  const scoutView = (st) => !A_.isTeam(st);
  // v1.9.4:アイクモードも、次の敵の情報とスキルの選択を同じ画面で(アーケードと同じ。ガトー指示)
  const arcScoutFirst = (st) => scoutView(st) && st.scouted !== st.stage && !!st.pending[0] && st.pending[0].type === "skill";
  // 敵のステータス(名前・職業・能力値・武器・スキル)
  // v1.9.0:名前の右端のボタンで「敵 ⇔ 自分」を切り替えて見比べる(下の自分のキャラの表示はやめた)。スキルはボタンで開く
  let arcScoutView = "enemy", arcScoutSkills = false;
  // v1.9.2:特効注意の札は出さない(敵と自分を切り替えたときに能力値の高さがそろい、見比べやすいように。ガトー指示)
  function arcScoutHtml(en, me) {
    const mine = arcScoutView === "me" && me;
    const c = mine ? me : en;
    const laguz = c.race === "ラグズ" && c.statsHuman;
    // v1.9.3:化身前/化身後はスイッチで切り替える(敵・自分とも。いつも化身しているキャラは化身後だけ)
    // v2.0.8:自分のキャラは、能力値 ⇔ 成長率(アーケードでの成長率。エリート・大器晩成・装備品の分も)を切りかえて見られる(ガトー指示)
    const growthOn = !!(mine && growthView);
    const gc = growthOn ? { ...c, growth: A_.growthOf(arcState, arcSaved()) || c.growth } : c;
    const gsw = mine && c.growth ? `<div class="scout-form-row scout-growth-row">${UI.growthSwitch(growthView, "scout-growth")}</div>` : "";
    const canForm = laguz && !(c.alwaysTransformed || c.gaugeStart >= 20) && !growthOn;
    const form = canForm ? arcScoutForm : "transformed";
    const formSw = canForm ? `<label class="form-switch scout-form" data-view="${form}" title="能力値の表示(化身前/化身後)">
      <span class="fs-l">化身前</span><input type="checkbox" class="form-check scout-form-check" ${form === "transformed" ? "checked" : ""} aria-label="化身後の能力値を表示">
      <span class="fx-switch" aria-hidden="true"></span><span class="fs-r">化身後</span></label>` : "";
    const list = (mine ? arcState.skills || [] : [c.skill, ...(c.extraSkills || [])]).filter(Boolean);
    const wid = mine ? (arcState.weapon && me.weapons.includes(arcState.weapon) ? arcState.weapon : me.weapons[0]) : c.weapon;
    const w = UI.charWeapon(c, wid);
    const skills = list.length ? list.map((n) => `<p class="scout-skill">${UI.skillChip(n, false)}<span>${UI.esc(arcSkillDesc(n, false))}</span></p>`).join("") : `<p class="muted">${mine ? "まだ選んでいない" : "スキルなし"}</p>`;
    const ws = w ? DB.weaponSkillsOf(w).map((n) => `<p class="scout-skill">${UI.skillChip(n, true)}<span>${UI.esc(arcSkillDesc(n, false))}</span></p>`).join("") : "";
    const cs = DB.classSkillOf(c.className, c);
    const csHtml = cs ? `<p class="scout-skill">${UI.classSkillChip(c.className, c)}<span>${UI.esc((UI.skillInfo(cs) || {}).description || "")}</span></p>` : "";
    // v2.0.7:敵の持ち物(倒すと必ず手に入る)・自分の装備品
    const gid = mine ? arcState.equip : c.drop;
    const gg = gid && A_.GEAR[gid];
    const gearHtml = gg ? `<h4 class="sub">${mine ? "装備品" : "持ち物"}</h4><p class="scout-skill${mine ? "" : " scout-drop"}"><b class="dope-name">${UI.esc(gg.name)}</b><span>${mine ? "" : c.dropEquip ? "(装備中)" : "(持っている)"}${UI.esc(gg.desc)}${mine ? "" : "。倒すと必ず手に入る"}</span></p>` : "";
    const swap = me ? `<button type="button" class="scout-swap${mine ? " on" : ""}" id="btn-scout-swap" aria-pressed="${mine ? "true" : "false"}"><span class="${mine ? "" : "now"}">敵</span><i>⇄</i><span class="${mine ? "now" : ""}">自分</span></button>` : "";
    const weapons = mine ? `<div class="scout-weapons">${me.weapons.map((id) => { const x = UI.charWeapon(me, id); return x ? UI.weaponCard(x) : ""; }).join("")}</div>` : w ? UI.weaponCard(w) : "";
    // v2.0.3:「スキルを見る」ボタンをやめて、スキルはいつも表示(ガトー指示)
    // v1.9.3:属性は名前の下の札だけ(体格の横の属性は重なるので出さない)。能力値のバーの長さをそろえる(css .arc-scout .stat-grid)
    return `<div class="arc-scout${mine ? " mine" : ""}"><div class="scout-main">${swap}${UI.fighterHeader(c, { element: true, hideWeak: true })}${UI.statGrid(gc, { form, growth: growthOn })}${formSw ? `<div class="scout-form-row">${formSw}</div>` : laguz && !growthOn ? `<p class="scout-note">化身後の能力値(いつも化身)</p>` : ""}${gsw}</div>
      <div class="scout-side"><h4 class="sub">${mine ? "持っている武器" : "武器"}</h4>${weapons}<h4 class="sub">スキル</h4>${skills + ws + csHtml}${gearHtml}</div></div>`;
  }
  let arcScoutForm = "human"; // v1.9.3:敵・自分で共通のスイッチ(最初は化身前)
  function renderArcNext(st, beforeSkill = false) {
    if (A_.isTeam(st)) { renderArcTeamNext(st); return; } // v1.7.1
    const me = arcPlayer(), en = arcEnemy();
    saveArc();
    const ex = inaLimited(st);
    const mine = st.skillMode === "carry" ? chips(st.skills) : `<span class="muted">毎回ルーレット${ex ? "(2つ)" : ""}</span>`;
    const theirs = chips([en.skill, ...(en.extraSkills || [])]) || '<span class="muted">スキルなし</span>';
    const note = en.roundOne ? "ラウンド1だけ戦います。アイクが倒れなければクリア"
      : en.roundLimit ? `${en.roundLimit}ラウンドまでに倒せないとゲームオーバー(負け1回)`
        : en.phase2 ? "倒しても、まだ終わらない……"
          : en.feral ? "ずっと化身している(化身ゲージ20のまま)" : "";
    // v1.8.6:ふつうのアーケード(1対1)は、次の敵のステータスを確認する画面。イナ以外の敵を1度だけ変えられる
    const scout = scoutMode(st), view = scoutView(st);
    const ikeFixed = A_.isIke(st) && (st.stage === A_.IKE.KNIGHT1 || st.stage === A_.IKE.GLOMEL || st.stage >= A_.IKE.BOSS); // v2.1.1:漆黒の騎士・20体目から v2.1.4:16体目のグローメルも
    const fixedFoe = A_.isIke(st) ? ikeFixed : st.stage === A_.EXTRA || (A_.isLong(st) && (st.stage === A_.LONG.IKE || st.stage === A_.LONG.BOSS)) || (A_.isPlusIke(st) && st.plus && st.stage === A_.PLUS.STAGE);
    const rerolledNow = st.rerolled === st.stage || st.rerolled2 === st.stage; // v2.0.4:第2部の1回
    const reroll = scout && !fixedFoe
      ? `<button type="button" class="btn" id="btn-arc-reroll"${A_.canReroll(st) ? "" : " disabled"}>${A_.canReroll(st) ? "戦う敵を変える(1回だけ)" : rerolledNow ? "敵を変えました" : "敵の変更は使用済み"}</button>` : "";
    // v1.9.0:スキルの選択も同じ画面で(相手と見比べながら選ぶ)。選んだらバトル準備へ
    const go = beforeSkill ? "" : `<button type="button" class="btn btn-main" id="btn-arc-prep">バトル準備へ</button>`;
    $("#arc-me").hidden = view; // v1.9.0:下の自分のキャラは出さない(比べるときは名前の右のボタン)
    // v1.9.3:敵のステータス確認では、上の「自分 VS 敵」の枠を出さない(下と同じ内容なので。スクロールを減らす。ガトー指示)
    $("#arc-main").innerHTML = `<p class="tn-head">${view ? "敵のステータス確認" : "次の敵"}<span>${arcNextTitle(st, en)}</span></p>
      ${view ? "" : `<div class="tn-vs">${arcFighter(me, mine, null)}<b class="tn-v">VS</b>${arcFighter(en, theirs, en.weapon)}</div>`}
      ${view ? arcScoutHtml(en, me) : ""}
      ${beforeSkill ? `<div class="scout-pick">${skillChoiceHtml(st)}</div>` : ""}
      ${scout && A_.canReroll(st) ? `<p class="tn-msg">${A_.isIke(st) ? (st.stage > A_.IKE.KNIGHT1 ? "「戦う敵を変える」は12〜19体目の間に1回だけ使えます(20体目からは変えられません)。" : "「戦う敵を変える」は1〜10体目の間に1回だけ使えます(11体目を倒すと、12〜19体目でもう1回使えます)。") : A_.isLong(st) && st.stage > A_.EXTRA ? "「戦う敵を変える」は第2部の間に1回だけ使えます(16体目・FINALは変えられません)。" : "「戦う敵を変える」はアーケードの間に1回だけ使えます(イナは変えられません)。"}</p>` : ""}
      <div class="card-actions tn-buttons">${reroll}${go}</div>
      ${ex ? `<p class="tn-msg">イナ戦は3回まで(残り${A_.inaLeft(st)}回)</p>` : ""}${bossLimited(st) ? `<p class="tn-msg">${A_.VOLGRAN.NAME}戦のコンティニューは${A_.LONG.BOSS_CONTINUES}回まで(残り${A_.bossLeft(st)}回)。勝つと★★★★、第2部のコンティニュー${A_.LONG.STAR5_CONTINUES}回以内なら★★★★★(いま${A_.part2Continues(st)}回)</p>` : ""}${plusLimited(st) ? `<p class="tn-msg">アイク戦のコンティニューは${A_.PLUS.CONTINUES}回まで(残り${A_.plusLeft(st)}回)。勝つと★★★、ここまでノーコンティニューなら★★★★</p>` : ""}${ashLimited(st) ? `<p class="tn-msg">アシュナード戦のコンティニューは${A_.IKE.ASH_CONTINUES}回まで(残り${A_.ashLeft(st)}回)</p>` : ""}${note ? `<p class="tn-msg">${note}</p>` : ""}${arcMsg ? `<p class="tn-msg">${arcMsg}</p>` : ""}`;
  }
  function renderSkillChoice(st) {
    const p = st.pending[0];
    if (A_.isTeam(st)) { renderArcTeamSkill(st, p); return; } // v1.7.1
    $("#arc-main").innerHTML = skillChoiceHtml(st);
  }
  // v1.9.0:スキルの選択(敵のステータス確認の画面にも入れる)
  function skillChoiceHtml(st) {
    const p = st.pending[0];
    if (p.mode === "swap2" && arcSwapName) {
      // v1.6.1:1つ目・2つ目のどちらと交換するか
      const slotBtn = (i) => `<button type="button" class="arc-skill arc-slot" data-slot="${i}"><span class="as-top">${UI.skillChip(st.skills[i], false)}<small>${i + 1}つ目</small></span>
        <span class="as-desc">${UI.esc(arcSkillDesc(st.skills[i], A_.isIke(st)))}</span></button>`;
      return `<p class="tn-head">スキルを交換する</p>
        <p class="arc-note">${chips([arcSwapName])}を、${p.three ? "どの" : "どちらの"}スキルと交換しますか?</p>
        <div class="arc-skills">${slotBtn(0)}${slotBtn(1)}${p.three && st.skills[2] ? slotBtn(2) : ""}</div>
        <div class="card-actions tn-buttons"><button type="button" class="btn" id="btn-arc-swap-back">選び直す</button></div>`;
    }
    const head = { start: "最初のスキルを選ぶ", swap: "スキルを交換する", swap2: "スキルを交換する", add: "2つ目のスキルを追加する", add3: "3つ目のスキルを追加する" }[p.mode];
    const note = p.mode === "start" ? "どちらか1つを選んでください。このスキルを持ち越して戦います。"
      : p.mode === "add3" ? `${p.long && p.random3 ? "アイク戦の前に、3つ目のスキルをランダムな3つから1つ選べます" : p.long ? "アイク戦の前に、3つ目のスキルを好きなものから1つ選べます(女神の加護は除く)" : p.plus && A_.isLong(st) ? "第2部の前に、3つ目のスキルを好きなものから1つ選べます(女神の加護は除く)" : p.plus ? "EXTRA PLUS の前に、3つ目のスキルを好きなものから1つ選べます(女神の加護は除く)" : "ブライスとの戦いの前に、3つ目のスキルを1つ選べます"}(いまの${chips(st.skills)}はそのまま)。`
      : p.mode === "add" ? `${st.cleared === A_.addSkillStage(st) ? `${A_.addSkillStage(st)}体目を倒したので、` : ""}2つ目のスキルとして追加できます(いまの${chips(st.skills)}はそのまま)。`
        : p.mode === "swap2" ? `いまのスキル${chips(st.skills)}の、${p.three ? "どれか(3つ目も)" : "どちらか"}と交換できます。交換しなくてもかまいません。`
          : `いまのスキル${chips(st.skills)}と交換できます。交換しなくてもかまいません。`;
    const opts = p.options.map((o) => {
      const s = UI.skillInfo(o.name);
      return `<button type="button" class="arc-skill${s && s.rare ? " rare" : ""}" data-skill="${UI.esc(o.name)}">
        <span class="as-top">${UI.skillChip(o.name, false)}<small>${o.from === "enemy" ? "倒した敵のスキル" : o.from === "third" ? "3つ目" : o.from === "sure" ? "必ず出る" : "ランダム"}</small></span>
        <span class="as-desc">${UI.esc(s ? arcSkillDesc(o.name, A_.isIke(st)) : "")}</span></button>`;
    }).join("");
    const skip = p.mode === "start" ? "" : `<div class="card-actions tn-buttons"><button type="button" class="btn" id="btn-arc-skip">${p.mode === "add" || p.mode === "add3" ? "追加しない" : "交換しない"}</button></div>`;
    // v1.6.4:2つ目(3つ目)のスキルを追加できるときは、目立つ枠で知らせる(最初の1回は画面に大きく出す)
    const adding = p.mode === "add" || p.mode === "add3";
    const notice = adding ? `<div class="arc-add-notice"><b>${p.mode === "add3" ? "3" : "2"}つ目のスキルを追加できます!</b><span>いまのスキルはそのままで、スキルが1つ増えます。下から1つ選んでください。</span></div>` : "";
    if (adding && !p.noticed) {
      p.noticed = true;
      saveArc();
      setTimeout(() => runTalk([{ dark: "dim", ms: 300 }, { banner: "SKILL UP!", sub: `${p.mode === "add3" ? "3" : "2"}つ目のスキルを手に入れられる!`, cls: "clear skillup" }], { skippable: false }), 0);
    }
    return `<p class="tn-head">${head}</p>${notice}<p class="arc-note">${note}</p><div class="arc-skills">${opts}</div>${skip}`;
  }
  // v1.6.1:手に入れた武器(アイクモードのラグネル)
  let arcDiscard = null; // v1.6.1:手放す剣(4つを超えるとき)
  function renderArcItem(st, p) {
    const pc = arcPlayer();
    const w = (p.mark ? DB.withMark(DB.weapons[p.weapon], p.mark) : UI.charWeapon(pc, p.weapon)) || DB.weapons[p.weapon];
    const name = UI.esc(w ? w.name : "");
    const forge = p.why === "forge";
    const head = forge ? `${name}が錬成武器にパワーアップ!` : p.mark ? `${name}(錬成)を手に入れた!` : `${name}を手に入れた!`;
    const note = forge ? "錬成されました(名前が緑・錬成の数値はランダム)。次の試合から使えます。"
      : p.why === "ragnell" ? "神剣ラグネル。漆黒の騎士の鎧(女神の加護)を打ち破れる剣です。次の試合から使えます。"
        : p.why === "regal" ? "アイク専用の剣。次の試合から使えます。"
          : p.why === "laguz" ? "ラグズに特効の剣。次の試合から使えます。"
            : p.why === "prayer" ? "スキル『祈り』付き。アイクの祈りは、HPが0になる攻撃を受けるとき、幸運の確率でHPが1残ります。"
              : p.why === "forged" ? "錬成された剣です(錬成の数値はランダム)。次の試合から使えます。" : "倒した敵が使っていた武器です。次の試合から使えます。";
    if (A_.needsDiscard(st)) {
      // ラグネル以外の剣は4つまで:手放す剣を1つ選ぶ(新しい剣を選ぶと受け取らない)
      // v2.0.9:ラグネルも数に入れる。ラグネルを手に入れるときも1つ手放す(ラグネルは受け取らないを選べない)
      const ids = A_.heldSwords(st).concat(p.weapon === A_.RAGNELL ? [] : [p.weapon]);
      if (!ids.includes(arcDiscard)) arcDiscard = null;
      const card = (id) => {
        const x = id === p.weapon ? w : UI.charWeapon(pc, id) || DB.weapons[id];
        return `<button type="button" class="arc-discard${arcDiscard === id ? " on" : ""}" data-discard="${UI.esc(id)}">${id === p.weapon ? "<small>新しい剣</small>" : ""}${x ? UI.weaponCard(x) : ""}</button>`;
      };
      $("#arc-main").innerHTML = `<p class="tn-head">${head}</p>
        <p class="arc-note">剣は${A_.WEAPON_LIMIT}つまで持てます。手放す剣を1つ選んでください${p.weapon === A_.RAGNELL ? "" : "(新しい剣を選ぶと受け取りません)"}。</p>
        <div class="arc-discards">${ids.map(card).join("")}</div>
        <div class="card-actions tn-buttons"><button type="button" class="btn btn-main" id="btn-arc-item"${arcDiscard ? "" : " disabled"}>${arcDiscard === p.weapon ? "受け取らない" : arcDiscard ? "手放して受け取る" : "手放す剣を選んでください"}</button></div>`;
      return;
    }
    $("#arc-main").innerHTML = `<p class="tn-head">${head}</p>
      <p class="arc-note">${note}</p>
      <div class="arc-item">${w ? UI.weaponCard(w) : ""}</div>
      <div class="card-actions tn-buttons"><button type="button" class="btn btn-main" id="btn-arc-item">次へ</button></div>`;
  }
  // v1.6.4:19体目のあと、ドーピングアイテム3つから1つを選ぶ
  function renderArcDope(st, p) {
    const cards = p.options.map((o, i) => {
      const label = DB.STAT_LABELS[o.stat] || "HP";
      const now = st.stats[o.stat];
      return `<button type="button" class="arc-skill arc-dope" data-dope="${i}"><span class="as-top"><b class="dope-name">${UI.esc(o.item)}</b><small>${o.stat === "hp" ? "最大HP" : label}+${o.n}</small></span>
        <span class="as-desc">${label} ${now} → <b class="up">${Math.min(now + o.n, (A_.capOf(st) || {})[o.stat] || 99)}</b></span></button>`;
    }).join("");
    $("#arc-main").innerHTML = `<p class="tn-head">ドーピングアイテムを1つ選ぶ</p>
      <p class="arc-note">${UI.esc(A_.stageName(st.cleared, st))}を倒した!3つのアイテムから、1つだけ選んで使えます。</p>
      <div class="arc-skills">${cards}</div>`;
  }
  // v1.6.1:能力値が上がるアイテム(天使の羽衣・エナジーの雫・女神の像・竜の盾)
  function renderArcBoost(st, p) {
    // v2.0.7:装備品(敵の持ち物・店でもらう)
    if (p.gear && p.equip) {
      const g = A_.GEAR[p.gear];
      $("#arc-main").innerHTML = `<p class="tn-head">${UI.esc(p.item)}を手に入れた!</p>
        <p class="arc-note">${p.drop ? `${UI.esc(p.drop)}が持っていた` : p.shop ? "道具屋で" : ""}${UI.esc(p.item)}を手に入れました。${UI.esc(g ? g.desc : "")}。${p.equipped ? "いま装備しています" : "バトル準備の「アイテム」で装備を切りかえられます"}(装備できるのは1つだけ)。</p>
        <div class="card-actions tn-buttons"><button type="button" class="btn btn-main" id="btn-arc-item">次へ</button></div>`;
      return;
    }
    // v1.9.3:ラグズがイナを倒すと化身の石 → v1.9.4:9体目を倒すと(エナジーの雫も)
    if (p.stone || p.holy || p.use) {
      $("#arc-main").innerHTML = `<p class="tn-head">${UI.esc(p.item)}を手に入れた!</p>
        <p class="arc-note">${p.drop ? `${UI.esc(p.drop)}が持っていた` : p.shop ? "道具屋で" : `${A_.LAGUZ_GIFT_STAGE}体目を倒した!`}${p.use ? UI.esc(p.item) : p.holy ? "聖水" : "化身の石"}を手に入れました(バトル準備の武器の下の「アイテム」で使えます)。</p>
        <div class="arc-boost"><span>残り</span><b>${p.from}回</b><span>→</span><b class="up">${p.to}回</b></div>
        <div class="card-actions tn-buttons"><button type="button" class="btn btn-main" id="btn-arc-item">次へ</button></div>`;
      return;
    }
    const label = DB.STAT_LABELS[p.stat] || "HP";
    $("#arc-main").innerHTML = `<p class="tn-head">${UI.esc(p.item)}を手に入れた!</p>
      <p class="arc-note">${p.drop ? `${UI.esc(p.drop)}が持っていた${UI.esc(p.item)}を使った。` : ""}${p.stat === "hp" ? "最大HP" : label}が${p.to - p.from}上がった!</p>
      <div class="arc-boost"><span>${label}</span><b>${p.from}</b><span>→</span><b class="up">${p.to}</b></div>
      <div class="card-actions tn-buttons"><button type="button" class="btn btn-main" id="btn-arc-item">次へ</button></div>`;
  }
  // v1.9.0:EXTRA PLUS の前に、★5の武器と交換できる(もらう武器と手放す武器を選ぶ。交換しなくてもよい)
  let arcTake5 = null;
  function renderArcStar5(st, p) {
    const pc = arcPlayer();
    if (!p.options.includes(arcTake5)) arcTake5 = null;
    const held = pc.weapons.slice();
    if (!held.includes(arcGive)) arcGive = null;
    const opt = (id) => { const x = DB.weapons[id]; return `<button type="button" class="arc-discard${arcTake5 === id ? " on" : ""}" data-take5="${UI.esc(id)}">${x ? UI.weaponCard(x) : ""}</button>`; };
    const card = (id) => { const x = UI.charWeapon(pc, id) || DB.weapons[id]; return `<button type="button" class="arc-discard${arcGive === id ? " on" : ""}" data-give="${UI.esc(id)}">${x ? UI.weaponCard(x) : ""}</button>`; };
    const ok = arcTake5 && arcGive;
    $("#arc-main").innerHTML = `<p class="tn-head">★★★★★の武器と交換<span>EXTRA PLUS の前に</span></p>
      <p class="arc-note">★5の武器(専用の武器は除く)から1つ選び、持っている武器と交換できます(アーケードの中だけ)。交換しなくてもかまいません。</p>
      <h4 class="sub">もらう武器</h4><div class="arc-discards">${p.options.map(opt).join("")}</div>
      <h4 class="sub">手放す武器</h4><div class="arc-discards">${held.map(card).join("")}</div>
      <div class="card-actions tn-buttons"><button type="button" class="btn" id="btn-arc-no5">交換しない</button><button type="button" class="btn btn-main" id="btn-arc-take5"${ok ? "" : " disabled"}>${ok ? "交換する" : "もらう武器と手放す武器を選んでください"}</button></div>`;
  }
  // v1.9.0:アイテムを1つ選ぶ(ラグズ・3体目を倒したとき → v1.9.3:アーケードの開幕)
  function renderArcItemPick(st, p) {
    const cards = p.options.map((id) => {
      const it = A_.ITEMS[id];
      return `<button type="button" class="arc-skill arc-itempick" data-itempick="${id}"><span class="as-top"><b class="dope-name">${UI.esc(it.name)}</b><small>${id === "stone" ? `${it.uses}回まで` : id === "bracelet" ? "装備" : id === "guard" ? "装備" : "すぐ使う"}</small></span>
        <span class="as-desc">${UI.esc(it.desc)}</span></button>`;
    }).join("");
    $("#arc-main").innerHTML = `<p class="tn-head">アイテムを1つ選ぶ</p>
      <p class="arc-note">アーケードの始まりに、${p.options.length}つのアイテムから1つだけ選んで手に入れられます(バトル準備の武器の下の「アイテム」に入ります)。</p>
      <div class="arc-skills arc-items4">${cards}</div>`;
  }
  // v2.0.8:バトル準備の敵の欄に、敵の持ち物(倒すと手に入る)を小豆色で出す。装備しているか、持っているだけか(ガトー指示)
  function arcDropHtml() {
    const e = arcEnemy();
    const g = e && !Array.isArray(e) && e.drop ? A_.GEAR[e.drop] : null;
    if (!g) return "";
    return `<h4 class="sub item-head">アイテム</h4><div class="arc-item-row arc-drop-row"><b>${UI.esc(g.name)}</b><small class="arc-drop-tag">${e.dropEquip ? "装備中" : "所持"}</small><p class="arc-item-desc">${UI.esc(g.desc)}。倒すと必ず手に入る</p></div>`;
  }
  // v1.9.0:バトル準備(アーケード・自分)のアイテム欄
  // v1.9.3:イナを倒して手に入れた化身の石は、選んだアイテムとは別の行に出す(v1.9.4:9体目を倒して手に入れた石)
  function arcItemHtml(side) {
    if (arcMatch && side === "right" && arcState && !A_.isTeam(arcState)) return arcDropHtml(); // v2.0.8
    if (!arcMatch || side !== "left" || !arcState || A_.isTeam(arcState)) return "";
    const st = arcState;
    const stoneRow = () => {
      const it = A_.ITEMS.stone;
      const ctl = (st.stoneLeft || 0) > 0
        ? `<button type="button" class="btn btn-small${st.useStone ? " on" : ""}" data-arcitem="stone">${st.useStone ? "この試合で使う ✓" : "使う"}</button><small>残り${st.stoneLeft}回</small>`
        : `<small class="muted">使い切りました</small>`;
      return `<div class="arc-item-row"><b>${UI.esc(it.name)}</b>${ctl}<p class="arc-item-desc">${UI.esc(it.desc)}</p></div>`;
    };
    const rows = [];
    const it = st.item ? A_.ITEMS[st.item] : null;
    // v2.0.9:ドーピングアイテム(女神の像など。手に入れたときに使う)は装備欄に出さない(前は「使用済み」でずっと出ていた)
    if (it && st.item !== "stone" && !it.stat) {
      let ctl = "";
      if (st.item === "bracelet") ctl = `<button type="button" class="btn btn-small${st.braceletOn ? " on" : ""}" data-arcitem="bracelet">${st.braceletOn ? "装備中(外す)" : "装備する"}</button>`;
      else if (st.item === "guard") ctl = `<small>装備中</small>`;
      else ctl = `<small class="muted">使用済み</small>`;
      rows.push(`<div class="arc-item-row"><b>${UI.esc(it.name)}</b>${ctl}<p class="arc-item-desc">${UI.esc(it.desc)}</p></div>`);
    }
    if (st.item === "stone" || st.stoneLeft != null) rows.push(stoneRow());
    // v2.0.0:聖水(道具屋)
    if (st.holyLeft != null) {
      const h = A_.SHOP_ITEMS.holywater;
      const ctl = st.holyLeft > 0
        ? `<button type="button" class="btn btn-small${st.useHoly ? " on" : ""}" data-arcitem="holy">${st.useHoly ? "この試合で使う ✓" : "使う"}</button><small>残り${st.holyLeft}回</small>`
        : `<small class="muted">使い切りました</small>`;
      rows.push(`<div class="arc-item-row"><b>${UI.esc(h.name)}</b>${ctl}<p class="arc-item-desc">${UI.esc(h.desc)}</p></div>`);
    }
    // v2.0.6:野生の血・潜伏の香・王者の咆哮石(道具屋。聖水と同じく使う試合を選ぶ)
    for (const it of Object.values(A_.SHOP_ITEMS)) {
      const left = (st.itemLeft || {})[it.use];
      if (!it.use || left == null) continue;
      const on = !!(st.itemUse || {})[it.use];
      const ctl = left > 0
        ? `<button type="button" class="btn btn-small${on ? " on" : ""}" data-arcitem="${it.use}">${on ? "この試合で使う ✓" : "使う"}</button><small>残り${left}回</small>`
        : `<small class="muted">使い切りました</small>`;
      rows.push(`<div class="arc-item-row"><b>${UI.esc(it.name)}</b>${ctl}<p class="arc-item-desc">${UI.esc(it.desc)}</p></div>`);
    }
    // v2.0.7:魔力の枷(使う試合を選ぶ)
    if ((st.itemLeft || {}).shackle != null) {
      const left = st.itemLeft.shackle, on = !!(st.itemUse || {}).shackle, g = A_.GEAR.shackle;
      const ctl = left > 0
        ? `<button type="button" class="btn btn-small${on ? " on" : ""}" data-arcitem="shackle">${on ? "この試合で使う ✓" : "使う"}</button><small>残り${left}回</small>`
        : `<small class="muted">使い切りました</small>`;
      rows.push(`<div class="arc-item-row"><b>${UI.esc(g.name)}</b>${ctl}<p class="arc-item-desc">${UI.esc(g.desc)}</p></div>`);
    }
    // v2.0.7:装備品(1つだけ装備できる)
    for (const id of st.gear || []) {
      const g = A_.GEAR[id];
      if (!g) continue;
      const on = st.equip === id;
      rows.push(`<div class="arc-item-row"><b>${UI.esc(g.name)}</b><button type="button" class="btn btn-small${on ? " on" : ""}" data-arcequip="${UI.esc(id)}">${on ? "装備中(外す)" : "装備する"}</button><p class="arc-item-desc">${UI.esc(g.desc)}</p></div>`);
    }
    if (!rows.length) return "";
    return `<h4 class="sub item-head">アイテム</h4>${rows.join("")}`;
  }
  // v1.8.6:倒した敵の武器と、持っている武器を交換する(手放す武器を選ぶ。受け取らなくてもよい)
  let arcGive = null;
  // v2.0.0:店(ふつうのアーケードの1対1、5体目を倒したあと)。買い物と錬成
  let arcBuy = null, shopMsg = "";
  // v2.0.5:店は占いの館と同じ「画面いっぱいの別の画面」(js/shop.js)。ここは入口だけ(すぐに店の画面へ)
  function renderArcShop(st, p) {
    const kind = p.laguz ? "道具屋" : "武器屋";
    $("#arc-main").innerHTML = `<p class="tn-head">${kind}<span>${p.part2 ? A_.LONG.SHOP : A_.SHOP.STAGE}体目を倒した!</span></p>
      <p class="arc-note">${kind}に入ります。</p>
      <div class="card-actions tn-buttons"><button type="button" class="btn btn-main" id="btn-arc-shopin">${kind}に入る</button></div>`;
    if (!arcShopShown) { arcShopShown = true; setTimeout(() => { if ($("#screen-arcade").classList.contains("active") && arcState && arcState.pending[0] === p) goto("shop"); }, 0); }
  }
  let arcShopShown = false;
  // v2.0.5:店の画面(js/shop.js)に渡す中身。店の決まりは arcade.js(buyWeapon / forgeWeapon / buyShopItem / leaveShop)のまま
  function shopApi() {
    const head = () => (arcState && arcState.pending[0] && arcState.pending[0].type === "shop" ? arcState.pending[0] : null);
    if (!head()) return null;
    const wcard = (pc, id) => { const x = UI.charWeapon(pc, id) || DB.weapons[id]; return x ? UI.weaponCard(x) : ""; };
    const wname = (id) => (DB.weapons[id] || {}).name || "";
    const state = () => {
      const p = head();
      if (!p) return null;
      const st = arcState, pc = arcPlayer(), saved = arcSaved();
      const forged = (p.forged || []).length >= A_.SHOP.FORGE_LIMIT;
      const forgeMax = p.part2 ? A_.LONG.FORGE_MAX_STARS : A_.SHOP.FORGE_MAX_STARS;
      const base = { laguz: !!p.laguz, part2: !!p.part2, stage: p.part2 ? A_.LONG.SHOP : A_.SHOP.STAGE, forged, forgeMax, limit: A_.SHOP.LIMIT };
      if (p.laguz) {
        const lw = pc.weapons.filter((id) => A_.canForgeLaguz(st, saved, id));
        return { ...base,
          items: p.options.map((id) => { const it = A_.SHOP_ITEMS[id]; return { id, name: it.name, desc: it.desc, sub: it.gear ? "装備品" : it.use ? `${it.uses}回分` : it.stone ? "2回分" : it.holy ? "3回分" : "すぐ使う" }; }),
          forgeList: lw.map((id) => {
            const done = (p.forged || []).includes(id), redo = !!(pc.marks || {})[id];
            return { id, name: wname(id), html: wcard(pc, id), ok: !forged, redo, why: done ? "錬成しました" : forged ? "" : redo ? "錬成しなおす(抽選をやり直す)" : "錬成する" };
          }),
          fxList: Object.values(C.laguzForge.fx).map((x) => x.label).join("・"),
          options: [], held: [], bought: (p.sold || []).length >= A_.SHOP.BUY_LIMIT, full: false, gearItems: [], gearBought: false };
      }
      const held = pc.weapons.slice();
      return { ...base,
        bought: p.sold.length >= A_.SHOP.BUY_LIMIT, full: held.length >= A_.SHOP.LIMIT,
        options: p.options.map((id) => ({ id, name: wname(id), html: DB.weapons[id] ? UI.weaponCard(DB.weapons[id]) : "" })),
        held: held.map((id) => ({ id, name: wname(id), html: wcard(pc, id) })),
        forgeList: held.map((id) => {
          const ok = A_.canForge(st, saved, id) && !forged;
          const why = p.forged.includes(id) ? "錬成しました" : (pc.marks || {})[id] ? "錬成ずみ" : DB.weaponStars(DB.weapons[id]) > forgeMax ? `★${forgeMax + 1}以上は錬成できません` : !A_.canForge(st, saved, id) ? "錬成できません" : forged ? "" : "錬成できる";
          return { id, name: wname(id), html: wcard(pc, id), ok, redo: false, why };
        }),
        items: [], fxList: "",
        // v2.0.7:炎特化の魔道士・クレリック・神官は道具屋の品物(装備品・魔力の枷)も1つ
        gearItems: (p.gear || []).map((id) => { const g = A_.GEAR[id]; return { id, name: g.name, desc: g.desc, sub: g.kind === "use" ? `${g.uses}回分` : "装備品" }; }),
        gearBought: (p.gearSold || []).length >= A_.SHOP.BUY_LIMIT };
    };
    return {
      state,
      buy(id, give) {
        const full = arcPlayer().weapons.length >= A_.SHOP.LIMIT;
        const gname = give ? wname(give) : "";
        if (!A_.buyWeapon(arcState, arcSaved(), id, full ? give : null)) return false;
        shopMsg = full ? `${UI.esc(gname)}を手放して、${UI.esc(wname(id))}を手に入れました。` : `${UI.esc(wname(id))}を手に入れました。`;
        saveArc();
        return true;
      },
      forge(id) {
        const m = A_.forgeWeapon(arcState, arcSaved(), id);
        if (!m) return null;
        const fxl = m.fx && C.laguzForge.fx[m.fx] ? C.laguzForge.fx[m.fx].label : "";
        const parts = [m.might && `威力+${m.might}`, m.hit && `命中+${m.hit}`, m.crit && `必殺+${m.crit}`, m.weight && `重さ${m.weight}`, fxl && `特殊効果:${fxl}`].filter(Boolean).join("・");
        const forgedMsg = `${UI.esc(wname(id))}を錬成しました(${parts})。`;
        shopMsg = shopMsg && !/錬成/.test(shopMsg) ? `${shopMsg}${forgedMsg}` : forgedMsg;
        saveArc();
        return { parts, html: wcard(arcPlayer(), id) };
      },
      // v2.0.7:道具屋で品物を選んでも店を出ない(武器屋と同じ。ガトー指示)
      pickItem(id) {
        if (!A_.buyShopItem(arcState, id)) return false;
        saveArc();
        return true;
      },
      pickGear(id) {
        if (!A_.buyGear(arcState, id)) return false;
        saveArc();
        return true;
      },
      leave() {
        if (A_.leaveShop(arcState)) { arcMsg = shopMsg || ""; shopMsg = ""; arcBuy = null; arcGive = null; arcShopShown = false; saveArc(); }
      },
    };
  }

  function renderArcTrade(st, p) {
    const pc = arcPlayer();
    const w = (p.mark ? DB.withMark(DB.weapons[p.weapon], p.mark) : DB.weapons[p.weapon]);
    const held = pc.weapons.slice();
    if (!held.includes(arcGive)) arcGive = null;
    const card = (id) => { const x = UI.charWeapon(pc, id) || DB.weapons[id]; return `<button type="button" class="arc-discard${arcGive === id ? " on" : ""}" data-give="${UI.esc(id)}">${x ? UI.weaponCard(x) : ""}</button>`; };
    $("#arc-main").innerHTML = `<p class="tn-head">敵の武器を手に入れる<span>${UI.esc(p.from || "")}が使っていた武器</span></p>
      <div class="arc-item">${w ? UI.weaponCard(w) : ""}</div>
      <p class="arc-note">この武器は${UI.esc(pc.name)}も使えます。持っている武器と交換すると手に入ります(アーケードの中だけ。キャラ一覧の武器は変わりません)。手放す武器を1つ選んでください。</p>
      <div class="arc-discards">${held.map(card).join("")}</div>
      <div class="card-actions tn-buttons"><button type="button" class="btn" id="btn-arc-notrade">交換しない</button><button type="button" class="btn btn-main" id="btn-arc-trade"${arcGive ? "" : " disabled"}>${arcGive ? "交換して手に入れる" : "手放す武器を選んでください"}</button></div>`;
  }
  // v2.0.1:アーケードで★を取ったら、★の数だけ占い券(占い屋で使う)。1回のアーケードで1度だけ
  function arcTickets(st) {
    if (!st || A_.isIke(st) || !st.stars || !global.YourSkill) return "";
    if (!st.ysTickets) { st.ysTickets = st.stars; global.YourSkill.addTickets(st.stars); saveArc(); }
    return `<p class="arc-note ys-ticket-note">占い券を${st.ysTickets}枚手に入れた!(タイトルの「占い屋」でマイスキルを占えます)</p>`;
  }
  // v2.1.3:アイクモードのタイム(遊んだ時間)。アーケードの画面・バトル準備・バトル・店を開いているあいだだけ、1秒ずつ数える
  //   (タブが裏にあるとき・タイトルなどほかの画面・アイクモードが終わったあとは数えない。スリープなどで間があいたら5秒までしか足さない)
  let ikeClockAt = Date.now(), ikeClockSaved = 0;
  function ikeClockActive() {
    const st = arcState;
    if (!st || st.done || !A_.isIke(st) || typeof st.playMs !== "number") return false;
    if (global.document.visibilityState === "hidden") return false;
    const scr = $(".screen.active");
    const id = scr ? scr.id : "";
    return id === "screen-arcade" || id === "screen-shop" || ((id === "screen-prep" || id === "screen-battle") && !!(arcMatch || battle.arc));
  }
  function ikeClockTick() {
    const now = Date.now(), dt = Math.min(5000, Math.max(0, now - ikeClockAt));
    ikeClockAt = now;
    if (!ikeClockActive()) return;
    arcState.playMs += dt;
    if (now - ikeClockSaved > 10000) { ikeClockSaved = now; saveArc(); }
  }
  global.setInterval(ikeClockTick, 1000);
  global.document.addEventListener("visibilitychange", () => { ikeClockTick(); ikeClockAt = Date.now(); });
  const fmtTime = (ms) => {
    const t = Math.floor((ms || 0) / 1000), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
    const p2 = (n) => String(n).padStart(2, "0");
    return h ? `${h}時間${p2(m)}分${p2(sec)}秒` : `${m}分${p2(sec)}秒`;
  };

  // v2.1.3:アイクモードのクリア評価(結果画面)。いちばん良い評価は S.setIkeBest に残す(1回のアイクモードで1度だけ記録)
  function ikeRatingHtml(st) {
    const r = A_.ikeRating(st);
    if (!r) return "";
    if (!st.rated) {
      // v2.1.6:評価が出たら、記録に書き込むか書き込まないかを聞く(ガトー指示)。ここでは比べるだけで、まだ書き込まない
      const prev = S.ikeBest();
      st.rated = { score: r.score, newBest: !prev || r.score > prev.score, prev, ask: true, choice: null };
      // タイム(評価とは別)。ALL CLEAR と、漆黒の騎士まで(アシュナードに届かなかった)を分けて、いちばん速いタイムを残す
      if (r.playMs != null && (st.allClear || st.result === "clear")) {
        const kind = st.allClear ? "all" : "clear", bt = S.ikeBestTime();
        st.rated.timeKind = kind; st.rated.prevTime = bt[kind] || null;
        st.rated.newTime = !bt[kind] || r.playMs < bt[kind];
      }
      saveArc();
    }
    const isNew = st.rated.newBest, best = isNew ? st.rated.prev : S.ikeBest();
    const rows = r.parts.map((p) => `<tr><th>${UI.esc(p.name)}</th><td>${UI.esc(p.value)}</td><td class="ike-rate-pts">${p.pts}<small>/${p.max}</small></td><td><i class="ike-grade g-${p.grade}">${p.grade}</i></td></tr>`).join("");
    const kindName = st.rated.timeKind === "all" ? "ALL CLEAR" : "クリア";
    const time = r.playMs == null ? "" : `<p class="ike-rate-time">${st.rated.timeKind ? `${kindName}タイム` : "プレイ時間"} <b>${fmtTime(r.playMs)}</b>${st.rated.newTime ? '<em class="ike-rate-new">BEST TIME</em>' : st.rated.prevTime ? `<small>(最速 ${fmtTime(st.rated.prevTime)})</small>` : ""}</p>`;
    return `<div class="ike-rating">
      <p class="ike-rate-head">クリア評価</p>
      <div class="ike-rate-total"><i class="ike-grade big g-${r.rank}">${r.rank}</i><div><b>${UI.esc(r.title)}</b><span>${r.score}点 / 100点</span>${isNew ? '<em class="ike-rate-new">NEW RECORD</em>' : ""}</div></div>
      <table class="ike-rate-table">${rows}</table>
      <p class="ike-rate-sub">勝った戦い ${r.wins}回(ノーダメージ ${r.perfect}回)${best ? ` ・ これまでの最高 ${UI.esc(best.rank)}(${best.score}点)` : ""}</p>${time}
      ${ikeWriteHtml(st)}
    </div>`;
  }

  // v2.1.6:記録に書き込むか書き込まないか(ask が無いのは v2.1.5 までに出た評価=もう書き込んである)
  const ikeAsking = (st) => !!(st && st.rated && st.rated.ask && !st.rated.choice);
  function ikeWriteHtml(st) {
    const rt = st.rated;
    if (ikeAsking(st)) {
      return `<div class="ike-rate-ask"><p>この結果を記録に書き込みますか?<small>(最高記録・ベストタイム・記録${S.IKE_REC_MAX}件)</small></p>
        <div class="card-actions"><button type="button" class="btn btn-main" data-ikewrite="1">書き込む</button><button type="button" class="btn" data-ikewrite="0">書き込まない</button></div></div>`;
    }
    if (rt.choice === "skip") return '<p class="ike-rate-sub ike-rate-saved">この結果は記録に書き込みませんでした</p>';
    return `<p class="ike-rate-sub ike-rate-saved">${rt.kept ? "この回の記録とアイクのデータを保存しました(アーケードの準備 → アイクモードの「記録」で見られます)" : `記録は点数の高い${S.IKE_REC_MAX}件まで残ります(今回は入りませんでした)`}</p>`;
  }
  function ikeWrite(st, yes) {
    if (!ikeAsking(st)) return;
    const r = A_.ikeRating(st), rt = st.rated;
    rt.choice = yes ? "write" : "skip";
    if (yes && r) {
      if (rt.newBest) S.setIkeBest({ score: r.score, rank: r.rank, title: r.title, continues: st.continues, allClear: !!st.allClear, at: new Date().toISOString() });
      if (rt.newTime && rt.timeKind) S.setIkeBestTime({ ...S.ikeBestTime(), [rt.timeKind]: r.playMs });
      rt.kept = S.addIkeRecord(ikeRecordOf(st, r));
    } else { rt.newBest = false; rt.newTime = false; }
    saveArc();
  }
  global.document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-ikewrite]");
    if (!b || !arcState) return;
    e.stopPropagation();
    ikeWrite(arcState, b.dataset.ikewrite === "1");
    const ov = b.closest(".ike-reveal");
    if (ov) { ov.classList.add("out"); global.setTimeout(() => ov.remove(), 400); }
    renderArcade();
  }, true);
  // v2.1.3:アイクモードの記録(1件)。そのときのアイクのクラス・レベル・能力値・スキル・持っていた武器と錬成も残す(ガトー指示)
  function ikeRecordOf(st, r) {
    const pc = A_.playerChar(st, A_.ikeChar(st));
    const cp = (o) => (o ? JSON.parse(JSON.stringify(o)) : null);
    const at = new Date().toISOString();
    return {
      id: `ike-${st.seed}-${Date.now().toString(36)}`, at,
      score: r.score, rank: r.rank, title: r.title, parts: cp(r.parts), wins: r.wins, perfect: r.perfect, playMs: r.playMs,
      allClear: !!st.allClear, result: st.result, continues: st.continues || 0, cleared: st.cleared || 0,
      className: pc.className, level: st.level, stats: cp(pc.stats), maxStats: cp(A_.capOf(st)), skills: (st.skills || []).slice(), weapons: (pc.weapons || []).slice(), marks: cp(pc.marks) || {},
    };
  }
  const ikeRecWhen = (r) => { const d = r.at ? new Date(r.at) : null; return d && !isNaN(d) ? `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}` : ""; };
  const ikeRecGoal = (r) => (r.allClear ? "ALL CLEAR" : r.result === "over" ? "アシュナードに敗北" : r.result === "giveup" ? `${r.cleared}体目まで` : "クリア");
  // アーケードの準備(アイクモード)の「記録」:一覧と、選んだ記録の中身
  function ikeRecordsHtml() {
    const recs = S.ikeRecords();
    if (!recs.some((r) => r.id === asetup.ikeRec)) asetup.ikeRec = recs.length ? recs[0].id : null;
    const list = recs.length ? `<ol class="ike-rec-list">${recs.map((r, i) => `<li><button type="button" class="ike-rec-item${r.id === asetup.ikeRec ? " on" : ""}" data-ikerec="${UI.esc(r.id)}">
        <span class="ike-rec-no">${i + 1}</span><i class="ike-grade g-${UI.esc(r.rank)}">${UI.esc(r.rank)}</i><b>${r.score}点</b>
        <span class="ike-rec-goal">${UI.esc(ikeRecGoal(r))}</span><span class="ike-rec-time">${r.playMs != null ? fmtTime(r.playMs) : "―"}</span><small>${UI.esc(ikeRecWhen(r))}</small></button></li>`).join("")}</ol>`
      : `<p class="muted ike-rec-empty">まだ記録がありません。アイクモードで20体目の漆黒の騎士を倒すと、評価とそのときのアイクのデータがここに残ります(点数の高い${S.IKE_REC_MAX}件まで)。</p>`;
    const sel = recs.find((r) => r.id === asetup.ikeRec);
    const io = `<div class="card-actions ike-rec-io"><button type="button" class="btn btn-small" id="btn-ike-rec-export"${recs.length ? "" : " disabled"}>記録を書き出す(JSON)</button><label class="btn btn-small">記録を読み込む<input type="file" id="input-ike-rec" accept=".json,application/json" hidden></label></div>
      ${asetup.ikeRecMsg ? `<p class="arc-note ike-rec-msg">${UI.esc(asetup.ikeRecMsg)}</p>` : ""}`;
    return `${list}${io}${sel ? ikeRecordDetail(sel) : ""}`;
  }
  function ikeRecordDetail(r) {
    const snap = { ...A_.ikeChar(null), className: r.className, level: r.level, stats: { ...r.stats }, maxStats: r.maxStats || null, weapons: r.weapons.slice(), marks: { ...(r.marks || {}) } };
    const rows = (r.parts || []).map((p) => `<tr><th>${UI.esc(p.name)}</th><td>${UI.esc(p.value)}</td><td class="ike-rate-pts">${p.pts}<small>/${p.max}</small></td><td><i class="ike-grade g-${UI.esc(p.grade)}">${UI.esc(p.grade)}</i></td></tr>`).join("");
    return `<article class="panel char-card arc-record ike-rec-detail">
      <div class="char-head big">${UI.charIcon(snap, "large")}<div>
        <div class="char-name">アイク${UI.genderMark(snap)}</div>
        <div class="char-class gold">${UI.esc(r.className)} Lv${r.level}</div>
        <div class="char-meta">${UI.esc(ikeRecGoal(r))} ・ コンティニュー${r.continues}回${r.playMs != null ? ` ・ ${fmtTime(r.playMs)}` : ""}${ikeRecWhen(r) ? ` ・ ${UI.esc(ikeRecWhen(r))}` : ""}</div>
      </div></div>
      <div class="ike-rating"><div class="ike-rate-total"><i class="ike-grade big g-${UI.esc(r.rank)}">${UI.esc(r.rank)}</i><div><b>${UI.esc(r.title)}</b><span>${r.score}点 / 100点</span></div></div>
        <table class="ike-rate-table">${rows}</table>
        <p class="ike-rate-sub">勝った戦い ${r.wins}回(ノーダメージ ${r.perfect}回)</p></div>
      ${UI.statTable(snap)}
      <h4 class="sub">スキル</h4><div class="arc-rec-skills">${r.skills.length ? r.skills.map((n) => UI.skillChip(n, false)).join("") : '<span class="muted">なし</span>'}</div>
      <h4 class="sub">持っていた武器</h4>${UI.weaponCards(snap)}
      <div class="card-actions"><button type="button" class="btn btn-small btn-danger" id="btn-ike-rec-del" data-id="${UI.esc(r.id)}">この記録を消す</button></div>
    </article>`;
  }

  // v2.1.3:評価が出るときの演出(ガトー指示「演出を強化」)。画面を暗くして、項目を1つずつ数え上げ → 合計 → ためて → ランクの字が落ちてくる → 称号。
  //   タップで最後まで飛ばす → もう一度タップで閉じる。1回のアイクモードで1度だけ(st.rated.shown)
  function playIkeReveal(st) {
    const r = A_.ikeRating(st);
    if (!r || !st.rated || st.rated.shown) return;
    st.rated.shown = true; saveArc();
    const ov = global.document.createElement("div");
    ov.className = `ike-reveal r-${r.rank}`;
    const rows = r.parts.map((p, i) => `<li class="ir-row"><span class="ir-name">${UI.esc(p.name)}</span><span class="ir-val">${UI.esc(p.value)}</span><span class="ir-pts"><b data-to="${p.pts}">0</b><small>/${p.max}</small></span><i class="ike-grade g-${p.grade}">${p.grade}</i></li>`).join("");
    const time = r.playMs != null && st.rated.timeKind ? `<p class="ir-time">${st.rated.timeKind === "all" ? "ALL CLEAR" : "クリア"}タイム ${fmtTime(r.playMs)}${st.rated.newTime ? " <em>BEST TIME</em>" : ""}</p>` : "";
    ov.innerHTML = `<div class="ir-rays"></div><div class="ir-flash"></div><div class="ir-box">
      <p class="ir-head"><span>CLEAR RANK</span>クリア評価</p>
      <ul class="ir-rows">${rows}</ul>
      <div class="ir-total"><span>合計</span><b data-to="${r.score}">0</b><small>/ 100</small></div>
      <div class="ir-rank"><i class="ike-grade g-${r.rank}">${r.rank}</i></div>
      <p class="ir-title">${UI.esc(r.title)}</p>
      ${st.rated.newBest ? '<p class="ir-new">NEW RECORD</p>' : ""}${time}
      ${ikeAsking(st) ? `<div class="ir-ask"><p>この結果を記録に書き込みますか?</p><div><button type="button" class="btn btn-main" data-ikewrite="1">書き込む</button><button type="button" class="btn" data-ikewrite="0">書き込まない</button></div></div>` : ""}
      <p class="ir-tap">タップで閉じる</p></div>`;
    global.document.body.appendChild(ov);
    const timers = [];
    const later = (ms, f) => timers.push(global.setTimeout(f, ms));
    const count = (el, ms) => {
      const to = +el.dataset.to, t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / ms);
        el.textContent = ov.classList.contains("done") ? to : Math.round(to * k);
        if (k < 1 && !ov.classList.contains("done")) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const rowsEl = [...ov.querySelectorAll(".ir-row")];
    const finishAll = () => {
      timers.forEach((t) => global.clearTimeout(t));
      ov.classList.remove("s-drum");
      ov.classList.add("show", "done", "s-total", "s-rank", "s-title", "skip");
      rowsEl.forEach((x) => x.classList.add("in"));
      ov.querySelectorAll("[data-to]").forEach((el) => (el.textContent = el.dataset.to));
    };
    const close = () => { ov.classList.add("out"); global.setTimeout(() => ov.remove(), 400); };
    ov.addEventListener("click", () => { if (ov.classList.contains("done")) close(); else finishAll(); });
    const reduce = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { finishAll(); return; }
    later(30, () => ov.classList.add("show"));
    rowsEl.forEach((row, i) => later(800 + i * 650, () => { row.classList.add("in"); count(row.querySelector("[data-to]"), 450); }));
    const tTotal = 800 + rowsEl.length * 650 + 250;
    later(tTotal, () => { ov.classList.add("s-total"); count(ov.querySelector(".ir-total b"), 900); });
    later(tTotal + 1300, () => ov.classList.add("s-drum"));
    later(tTotal + 2300, () => { ov.classList.remove("s-drum"); ov.classList.add("s-rank"); });
    later(tTotal + 3100, () => ov.classList.add("s-title", "done"));
  }
  function renderArcResult(st) {
    if (A_.isTeam(st)) { renderArcTeamResult(st); return; } // v1.7.1
    const c = arcSaved(st);
    const ike = A_.isIke(st);
    const box = $("#arc-main");
    box.className = "tour-next panel done";
    let title, text;
    if (ike) {
      // v1.6.2:アシュナードを倒すと ALL CLEAR。コンティニューが4回以上のクリアには、21体目のヒント
      title = st.allClear ? "アイクモード ALL CLEAR" : st.result === "clear" || st.result === "over" ? "アイクモード制覇" : "アイクモード終了";
      text = st.allClear ? "狂王アシュナードを倒しました!アイクモード完全制覇です。"
        : st.result === "over" ? `漆黒の騎士は倒しましたが、アシュナードに${A_.IKE.ASH_CONTINUES + 1}回負けました(アイクモード クリア)。`
        : st.result === "clear" ? `漆黒の騎士を倒しました!アイクモード クリアです。<br><small class="muted">(コンティニュー${A_.IKE.BONUS_CONTINUES}回以内でクリアすると……?)</small>`
          : `${A_.stageName(st.stage, st)}であきらめました(${st.cleared}体を倒した)。`;
    } else {
      const long = A_.isLong(st), VN = A_.VOLGRAN.NAME; // v2.0.4:21戦版
      if (long && (st.result === "clear" || st.result === "bossover" || st.stars >= 3)) {
        title = st.result === "clear" ? "21戦 制覇" : "21戦 アーケード達成";
        text = st.result === "clear" ? `FINALの${A_.VOLGRAN.TITLE}${VN}を倒しました!21戦を勝ち抜き、${UI.esc(c.name)}の名前に${"★".repeat(st.stars)}が付きました。${st.stars >= 5 ? `(第2部のコンティニュー${A_.LONG.STAR5_CONTINUES}回以内)` : ""}`
          : st.result === "bossover" ? `${VN}に${A_.LONG.BOSS_CONTINUES + 1}回負けました。16体目までは勝ち抜いたので、${UI.esc(c.name)}の名前の${"★".repeat(st.stars)}はそのままです。`
            : `${A_.stageName(st.stage, st)}であきらめました。${UI.esc(c.name)}の名前の${"★".repeat(st.stars)}はそのままです。`;
      } else {
      title = st.result === "clear" && st.stars >= 3 ? "EXTRA PLUS 制覇" : st.result === "clear" ? "完全制覇" : st.stars ? "アーケード達成" : "アーケード終了";
      text = st.result === "clear" && st.stars >= 3 ? `EXTRA PLUS のアイクを倒しました!${UI.esc(c.name)}の名前に${"★".repeat(st.stars)}が付きました。`
        : st.result === "plusover" ? `アイクに${A_.PLUS.CONTINUES + 1}回負けました。イナは倒したので、${UI.esc(c.name)}の名前の★★はそのままです。`
        : st.result === "clear" ? `EXTRAのイナを倒しました!${UI.esc(c.name)}の名前に★★が付きました。`
        : st.result === "over" ? `イナに3回負けました。10体目まで勝ち抜いたので、${UI.esc(c.name)}の名前に★が付きました。`
          : st.stars ? `${A_.stageName(st.stage, st)}であきらめました。${st.stars >= 2 ? "イナを倒したので、★★" : "10体目まで勝ち抜いたので、★"}が付いています。`
            : `${A_.stageName(st.stage, st)}であきらめました(${st.cleared}体を倒した)。`;
      }
    }
    box.innerHTML = `<p class="tn-head">アーケード終了</p>
      <div class="tn-champ arc-champ"><div class="arc-champ-icons">${UI.charIcon(c, "large")}</div><div><small>${title}</small><b>${UI.esc(c.name)}</b><span>${st.stars ? `<i class="arc-mark${st.stars >= 4 && A_.isLong(st) ? " arc-champ" : st.stars >= 3 ? " arc-plus" : st.stars >= 2 ? " arc-full" : ""}">${"★".repeat(st.stars)}</i> ` : ""}<em class="nw">${st.cleared}体を倒した</em> ・ <em class="nw">コンティニュー${st.continues}回</em></span></div></div>
      <p class="arc-note">${text}</p>${ike ? ikeRatingHtml(st) : ""}${arcTickets(st)}
      <div class="card-actions"><button type="button" class="btn btn-main" id="btn-arc-new">新しいアーケード</button>${st.ysTickets ? '<button type="button" class="btn" data-goto="fortune">占い屋へ</button>' : ""}</div>`;
    if (ike) playIkeReveal(st); // v2.1.3:評価の演出(はじめて結果を見たときだけ)
  }

  // ================= v1.7.1:アーケードの3on3(画面) =================
  // 計算は js/arcade.js(createTeam / winTeam / chooseTeamSkill)。バトルは 3on3 と同じ(ttStart に arc を渡す)
  function arcTeamSaved(st = arcState) { return st.members.map((m) => S.find(m.charId)); }
  let arcTeamWho = null; // スキルを渡すキャラ(3人の何番目か)を選んだあと(1つ目・2つ目のどちらと交換するかを選ぶ間)
  function renderArcTeamMe(st) {
    const saved = arcTeamSaved(st);
    const html = st.members.map((m, k) => {
      const me = A_.playerChar(m, saved[k], st);
      return `<div>${UI.fighterHeader(me, {})}<div class="arc-me-skill"><span class="sp-k">スキル</span>${chips(m.skills) || '<span class="muted">まだ選んでいない</span>'}</div>${UI.statGrid(me, {})}</div>`;
    }).join("");
    $("#arc-me").innerHTML = `<h3 class="sub">自分のチーム<span class="muted">(アーケードの中だけのレベル・能力値)</span></h3><div class="arc-team-me">${html}</div>`;
  }
  function renderArcTeamNext(st) {
    const saved = arcTeamSaved(st), foes = A_.ensureEnemy(st);
    saveArc();
    const mine = st.members.map((m, k) => {
      const c = A_.playerChar(m, saved[k], st);
      const w = c.weapons.includes(m.weapon) ? m.weapon : c.weapons[0];
      const opts = c.weapons.map((id) => { const x = UI.charWeapon(c, id); return x ? `<option value="${UI.esc(id)}" ${id === w ? "selected" : ""}>${UI.esc(x.name)}(威力${x.might}・命中${x.hit}・必殺${x.crit}・重さ${x.weight})</option>` : ""; }).join("");
      return `<div class="tn-fighter">${UI.charIcon(c)}<div class="tn-text"><div class="tn-name">${UI.esc(c.name)}${UI.genderMark(c)}</div>
        <div class="tn-sub">${UI.elementBadge(c.element)} ${UI.esc(c.className)} ・ Lv${m.level}</div><div class="tn-skill">${chips(m.skills) || '<span class="muted">スキルなし</span>'}</div>
        <select class="tt-weapon tt-arc-weapon" data-k="${k}" ${c.weapons.length < 2 ? "disabled" : ""} aria-label="${UI.esc(c.name)}の武器">${opts}</select></div></div>`;
    }).join("");
    // 相手は 3on3 と同じく、職業と属性だけ(名前・武器・スキルは出てくるまで分からない)
    const theirs = foes.map((e) => `<div class="tn-fighter"><div class="char-icon tt-q">？</div><div class="tn-text"><div class="tn-name">？？？</div>
      <div class="tn-sub">${UI.elementBadge(e.element)} ${UI.esc(e.className)} ・ Lv${e.arcadeLv}</div></div></div>`).join("");
    const ex = inaLimited(st);
    $("#arc-main").innerHTML = `<p class="tn-head">次の敵<span>${A_.stageName(st.stage, st)}${ex ? " ― 赤竜イナと2人" : ""} ・ 3人${!ex && st.stage >= A_.PROMOTED_FROM ? " ・ 上級職" : ""}</span></p>
      <div class="tn-vs team"><div class="tn-team">${mine}</div><b class="tn-v">VS</b><div class="tn-team">${theirs}</div></div>
      <div class="card-actions tn-buttons"><button type="button" class="btn btn-main" id="btn-arc-tt">チーム戦開始</button></div>
      <p class="tn-msg">武器を選んでから始めてください。王はバトルの始めにランダムで決まります。</p>
      ${ex ? `<p class="tn-msg">EXTRAは3回まで(残り${A_.inaLeft(st)}回)</p>` : ""}${arcMsg ? `<p class="tn-msg">${arcMsg}</p>` : ""}`;
  }
  function renderArcTeamSkill(st, p) {
    const saved = arcTeamSaved(st);
    const optBtn = (o) => {
      const s = UI.skillInfo(o.name);
      return `<button type="button" class="arc-skill${s && s.rare ? " rare" : ""}" data-skill="${UI.esc(o.name)}">
        <span class="as-top">${UI.skillChip(o.name, false)}<small>${o.from === "enemy" ? "倒した敵のスキル" : "ランダム"}</small></span>
        <span class="as-desc">${UI.esc(s ? arcSkillDesc(o.name, false) : "")}</span></button>`;
    };
    if (p.mode === "start") {
      const c = saved[p.who];
      $("#arc-main").innerHTML = `<p class="tn-head">最初のスキルを選ぶ<span>${p.who + 1} / ${A_.TEAM_SIZE}人目</span></p>
        <div class="tn-vs">${arcFighter({ ...c, arcadeLv: 1 }, "", null)}</div>
        <p class="arc-note"><b>${UI.esc(c.name)}</b>のスキルを、どちらか1つ選んでください。このスキルを持ち越して戦います。</p>
        <div class="arc-skills">${p.options.map(optBtn).join("")}</div>`;
      return;
    }
    if (arcSwapName && arcTeamWho != null) {
      // 1つ目・2つ目のどちらと交換するか
      const m = st.members[arcTeamWho];
      const slotBtn = (i) => `<button type="button" class="arc-skill arc-slot" data-slot="${i}"><span class="as-top">${UI.skillChip(m.skills[i], false)}<small>${i + 1}つ目</small></span>
        <span class="as-desc">${UI.esc(arcSkillDesc(m.skills[i], false))}</span></button>`;
      $("#arc-main").innerHTML = `<p class="tn-head">スキルを交換する<span>${UI.esc(saved[arcTeamWho].name)}</span></p>
        <p class="arc-note">${chips([arcSwapName])}を、どちらのスキルと交換しますか?</p>
        <div class="arc-skills">${slotBtn(0)}${slotBtn(1)}</div>
        <div class="card-actions tn-buttons"><button type="button" class="btn" id="btn-arc-swap-back">選び直す</button></div>`;
      return;
    }
    if (arcSwapName) {
      // 3人のうち、だれに渡すか(1人だけ)
      const btns = st.members.map((m, k) => {
        const ok = A_.teamCanTake(st, k, saved[k], arcSwapName);
        const mode = A_.teamSkillMode(st, k);
        const why = m.skills.includes(arcSwapName) ? "もう持っている" : !ok ? "このキャラは使えない" : mode === "add" ? "2つ目として追加" : mode === "swap2" ? "1つ目か2つ目と交換" : "いまのスキルと交換";
        return `<button type="button" class="arc-skill arc-who-btn" data-who="${k}" ${ok ? "" : "disabled"}>
          <span class="as-top"><b>${UI.esc(saved[k].name)}</b><small>${UI.esc(m.className)}</small></span>
          <span class="as-desc">${chips(m.skills)}<br>${why}</span></button>`;
      }).join("");
      $("#arc-main").innerHTML = `<p class="tn-head">だれに渡す?</p>
        <p class="arc-note">${chips([arcSwapName])}を渡すキャラを1人選んでください(3人のうち1人だけ)。</p>
        <div class="arc-who">${btns}</div>
        <div class="card-actions tn-buttons"><button type="button" class="btn" id="btn-arc-swap-back">選び直す</button></div>`;
      return;
    }
    const notice = p.add ? `<div class="arc-add-notice"><b>2つ目のスキルを追加できます!</b><span>3人のうち1人に、スキルを1つ追加できます。下から1つ選んでください。</span></div>` : "";
    $("#arc-main").innerHTML = `<p class="tn-head">${p.add ? "2つ目のスキルを追加する" : "スキルを交換・追加する"}</p>${notice}
      <p class="arc-note">スキルを1つ選んで、3人のうち<b>1人だけ</b>に渡せます(2つ目のないキャラは追加${st.cleared > A_.ADD_SKILL_STAGE ? "、2つあるキャラはどちらかと交換" : st.cleared < A_.ADD_SKILL_STAGE ? "ではなく交換" : ""})。渡さなくてもかまいません。</p>
      <div class="arc-skills">${p.options.map(optBtn).join("")}</div>
      <div class="card-actions tn-buttons"><button type="button" class="btn" id="btn-arc-skip">${p.add ? "追加しない" : "交換・追加しない"}</button></div>`;
    if (p.add && !p.noticed) {
      p.noticed = true;
      saveArc();
      runTalk([{ dark: "dim", ms: 300 }, { banner: "SKILL UP!", sub: "2つ目のスキルを手に入れられる!", cls: "clear skillup" }], { skippable: false });
    }
  }
  function renderArcTeamResult(st) {
    const saved = arcTeamSaved(st);
    const box = $("#arc-main");
    box.className = "tour-next panel done";
    const title = st.result === "clear" ? "完全制覇" : st.stars ? "アーケード達成" : "アーケード終了";
    const text = st.result === "clear" ? "EXTRA(赤竜イナのチーム)に勝ちました!3人の名前に★★が付きました。"
      : st.result === "over" ? "EXTRAで3回負けました。10体目まで勝ち抜いたので、3人の名前に★が付きました。"
        : st.stars ? `${A_.stageName(st.stage, st)}であきらめました。10体目まで勝ち抜いたので、★が付いています。`
          : `${A_.stageName(st.stage, st)}であきらめました(${st.cleared}体目まで勝った)。`;
    box.innerHTML = `<p class="tn-head">アーケード終了(チーム戦)</p>
      <div class="tn-champ arc-champ team"><div class="arc-champ-icons">${saved.map((c) => UI.charIcon(c, "large")).join("")}</div><div><small>${title}</small><b>${saved.map((c) => `<em class="nw">${UI.esc(c.name)}</em>`).join("・")}</b><span>${st.stars ? `<i class="arc-mark${st.stars >= 2 ? " arc-full" : ""}">${"★".repeat(st.stars)}</i> ` : ""}<em class="nw">${st.cleared}体目まで勝った</em> ・ <em class="nw">コンティニュー${st.continues}回</em></span></div></div>
      <p class="arc-note">${text}</p>${arcTickets(st)}
      <div class="card-actions"><button type="button" class="btn btn-main" id="btn-arc-new">新しいアーケード</button>${st.ysTickets ? '<button type="button" class="btn" data-goto="fortune">占い屋へ</button>' : ""}</div>`;
  }
  function arcTeamApply(k, slot) {
    const saved = arcTeamSaved(arcState)[k];
    const m = arcState.members[k];
    const mode = A_.teamSkillMode(arcState, k);
    const old = mode === "swap2" ? m.skills[slot] : m.skills[0];
    const name = arcSwapName;
    if (!A_.chooseTeamSkill(arcState, name, k, slot, saved)) return;
    arcMsg = mode === "add" ? `${UI.esc(saved.name)}に『${UI.esc(name)}』を2つ目のスキルとして追加しました。` : `${UI.esc(saved.name)}の『${UI.esc(old)}』を『${UI.esc(name)}』に交換しました。`;
    arcSwapName = null; arcTeamWho = null;
    saveArc();
    renderArcade();
  }
  // アーケード画面のクリック(3on3のときだけ。扱ったら true)
  function arcTeamClick(e) {
    const t = e.target;
    if (t.id === "btn-arc-tt") { arcTeamStart(); return true; }
    const p = arcState.pending[0];
    if (!p || p.type !== "skill") return false;
    const sk = t.closest(".arc-skill[data-skill]");
    if (sk) {
      const name = sk.dataset.skill;
      if (p.mode === "start") {
        const c = arcTeamSaved(arcState)[p.who];
        if (A_.chooseTeamSkill(arcState, name)) { arcMsg = `${UI.esc(c.name)}は『${UI.esc(name)}』で戦います。`; saveArc(); renderArcade(); }
        return true;
      }
      arcSwapName = name; arcTeamWho = null;
      renderArcade();
      return true;
    }
    const w = t.closest("[data-who]");
    if (w) {
      if (w.disabled || !arcSwapName) return true;
      const k = Number(w.dataset.who);
      if (A_.teamSkillMode(arcState, k) === "swap2") { arcTeamWho = k; renderArcade(); } else arcTeamApply(k, 0);
      return true;
    }
    const sl = t.closest("[data-slot]");
    if (sl && arcTeamWho != null) { arcTeamApply(arcTeamWho, Number(sl.dataset.slot)); return true; }
    if (t.id === "btn-arc-swap-back") {
      if (arcTeamWho != null) arcTeamWho = null; else arcSwapName = null;
      renderArcade();
      return true;
    }
    if (t.id === "btn-arc-skip") {
      if (p.add && t.dataset.confirm !== "1") { t.dataset.confirm = "1"; t.textContent = "本当に追加しない?(もう一度押す)"; return true; }
      arcSwapName = null; arcTeamWho = null;
      if (A_.chooseTeamSkill(arcState, null)) { arcMsg = "スキルはそのままです。"; saveArc(); renderArcade(); }
      return true;
    }
    return false;
  }
  $("#screen-arcade").addEventListener("change", (e) => {
    const sel = e.target.closest(".tt-arc-weapon");
    if (!sel || !arcState || !A_.isTeam(arcState)) return;
    arcState.members[Number(sel.dataset.k)].weapon = sel.value;
    saveArc();
  });
  // アーケードの3on3のバトルを始める(コンティニューも同じ相手)
  function arcTeamStart() {
    const st = arcState;
    if (!st || st.done || !A_.isTeam(st)) return;
    const saved = arcTeamSaved(st);
    const chars = st.members.map((m, k) => A_.playerChar(m, saved[k], st));
    const weapons = st.members.map((m, k) => (chars[k].weapons.includes(m.weapon) ? m.weapon : chars[k].weapons[0]));
    const foes = A_.ensureEnemy(st);
    saveArc();
    arcMsg = "";
    ttStart({
      mine: chars, weapons, foes, arc: { stage: st.stage },
      opts: { foeWeapons: foes.map((e) => e.weapon), skills: { left: st.members.map((m) => m.skills.slice()), right: foes.map((e) => [e.skill, ...(e.extraSkills || [])]) } },
    });
  }

  // v1.8.2:アーケードの3on3のとき、「タイトルへ戻る」の右に「3人のステータス」ボタン。押すと3人のレベル・能力値・スキル・武器
  //         (アーケードの画面と、3on3のバトル(出すキャラを選ぶ画面の上にも出る))
  function arcStatsOn() {
    const st = arcState;
    if (!st || !A_.isTeam(st) || st.done) return false;
    const scr = ($(".screen.active") || {}).id;
    if (scr === "screen-arcade") return true;
    return scr === "screen-battle" && !!(battle.team && battle.ttCfg && battle.ttCfg.arc);
  }
  function arcStatsPlace() {
    const btn = $("#nav-arcstats"), home = $("#nav-home");
    if (btn.hidden || home.hidden) return;
    const r = home.getBoundingClientRect();
    btn.style.top = Math.round(r.top) + "px";
    btn.style.left = Math.round(r.right + 10) + "px";
    btn.style.height = Math.round(r.height) + "px";
  }
  function arcStatsSync() {
    const on = arcStatsOn();
    $("#nav-arcstats").hidden = !on;
    if (!on) $("#arc-stats").hidden = true;
    else global.requestAnimationFrame(arcStatsPlace);
  }
  function arcStatsOpen() {
    const st = arcState;
    if (!st || !A_.isTeam(st)) return;
    const saved = arcTeamSaved(st);
    $("#arc-stats-body").innerHTML = st.members.map((m, k) => {
      const me = A_.playerChar(m, saved[k], st);
      if (!me) return "";
      const wid = me.weapons.includes(m.weapon) ? m.weapon : me.weapons[0];
      const w = wid ? UI.charWeapon(me, wid) : null;
      return `<div>${UI.fighterHeader(me, {})}<div class="arc-me-skill"><span class="sp-k">スキル</span>${chips(m.skills) || '<span class="muted">まだ選んでいない</span>'}</div>${UI.statGrid(me, {})}${w ? `<div class="weapon-line tt-wline">${UI.weaponLine(w)}</div>` : ""}</div>`;
    }).join("");
    $("#arc-stats").hidden = false;
    $(".arc-stats-box", $("#arc-stats")).scrollTop = 0;
  }
  $("#nav-arcstats").addEventListener("click", (e) => { e.stopPropagation(); arcStatsOpen(); });
  $("#arc-stats").addEventListener("click", (e) => {
    e.stopPropagation();
    if (e.target.id === "arc-stats" || e.target.closest("#arc-stats-close")) $("#arc-stats").hidden = true;
  });
  global.addEventListener("resize", () => arcStatsSync());

  // 勝ったあとのレベルアップ・クラスチェンジを1回ずつ見せる(タップで次へ)
  async function playArcPending() {
    if (arcPlaying) return;
    arcPlaying = true;
    try { await playArcPendingSteps(); } catch (err) { console.error(err); } // v1.9.1:途中で止まっても arcPlaying を戻す
    arcPlaying = false;
    if ($("#screen-arcade").classList.contains("active")) renderArcade();
  }
  async function playArcPendingSteps() {
    const saved = arcSaved();
    // v1.7.4:3on3は、3人分のレベルアップ・クラスチェンジをまとめて1回で見せる
    if (arcState && A_.isTeam(arcState)) {
      const n = arcState.pending.findIndex((p) => !arcIsLevelStep(p));
      const steps = arcState.pending.slice(0, n < 0 ? arcState.pending.length : n);
      if (steps.length) {
        await levelTeamStep(steps, arcTeamSaved(arcState));
        if (arcState) { arcState.pending.splice(0, steps.length); saveArc(); }
      }
    }
    while (arcState && arcIsLevelStep(arcState.pending[0])) {
      const step = arcState.pending[0];
      // v1.7.1:3on3は、だれのレベルアップか(who)
      await levelStep(step, A_.isTeam(arcState) && step.who != null ? arcTeamSaved(arcState)[step.who] : saved);
      if (!arcState) break;
      arcState.pending.shift();
      saveArc();
    }
  }
  // v1.7.4:3on3のレベルアップ。3人分の上がった数値を1回で見せる(1人ずつのレベルアップを合わせた分。クラスチェンジもいっしょに)
  function levelTeamStep(steps, chars) {
    return new Promise((resolve) => {
      const ov = $("#levelup");
      const run = ++luRun;
      let skip = reduceMotion();
      let wake = null;
      const wait = async (ms) => {
        if (!skip) await new Promise((r) => { wake = r; setTimeout(r, ms); });
        return run === luRun;
      };
      const who = [...new Set(steps.map((s) => s.who))].filter((k) => k != null);
      const cols = who.map((k) => {
        const mine = steps.filter((s) => s.who === k);
        const first = mine[0], last = mine[mine.length - 1];
        const gains = {};
        for (const key of DB.STAT_KEYS) gains[key] = mine.reduce((a, s) => a + (s.gains[key] || 0), 0);
        const cc = mine.find((s) => s.type === "classchange");
        const c = chars[k] || {};
        return { k, name: c.name || "", laguz: c.race === "ラグズ", cc, from: first.type === "classchange" ? first.from : first.from, to: last.to, before: first.before, after: last.after, gains,
          cls: cc ? `${cc.fromClass} → ${cc.toClass}` : `${first.className || ""}${c.race === "ラグズ" ? "(化身前)" : ""}` };
      });
      const anyCc = cols.some((c) => c.cc);
      $(".lu-banner", ov).textContent = anyCc ? "CLASS CHANGE!" : "LEVEL UP!";
      $("#lu-name").textContent = `${cols.length}人`;
      $("#lu-class").textContent = "まとめてレベルアップ";
      $("#lu-lv").textContent = "";
      ov.classList.add("lu-team-mode");
      $("#lu-stats").innerHTML = `<div class="lu-team">${cols.map((c) => `<div class="lu-col" data-k="${c.k}">
        <p class="lu-col-name">${UI.esc(c.name)}</p><p class="lu-col-class">${UI.esc(c.cls)}</p><p class="lu-col-lv">Lv <b>${c.from}</b> → <b class="lu-col-to">${c.cc && c.to === 1 ? "1" : c.to}</b></p>
        ${DB.STAT_KEYS.map((key) => `<div class="lu-stat" data-k="${key}"><span class="k">${DB.STAT_LABELS[key]}</span><span class="v">${c.before[key]}</span><span class="up">${c.gains[key] > 0 ? "+" + c.gains[key] : ""}</span></div>`).join("")}</div>`).join("")}</div>`;
      $("#lu-hint").textContent = "タップで飛ばす";
      ov.dataset.done = "0";
      ov.hidden = false;
      const close = () => { ov.hidden = true; ov.classList.remove("lu-team-mode"); luRun++; resolve(); };
      ov.onclick = () => {
        if (ov.dataset.done === "1") close();
        else { skip = true; if (wake) wake(); }
      };
      (async () => {
        if (!(await wait(450))) return;
        // 能力値は、3人とも同じ行を同時に上げる(HP → 力 → …)
        for (const key of DB.STAT_KEYS) {
          let any = false;
          for (const c of cols) {
            if (!(c.gains[key] > 0)) continue;
            const row = $(`.lu-col[data-k="${c.k}"] .lu-stat[data-k="${key}"]`, ov);
            $(".v", row).textContent = c.after[key];
            row.classList.add("got");
            any = true;
          }
          if (any && !(await wait(260))) return;
        }
        ov.dataset.done = "1";
        $("#lu-hint").textContent = "タップで次へ";
      })();
    });
  }
  function levelStep(step, char) {
    return new Promise((resolve) => {
      const ov = $("#levelup");
      const run = ++luRun;
      let skip = reduceMotion();
      let wake = null;
      const wait = async (ms) => {
        if (!skip) await new Promise((r) => { wake = r; setTimeout(r, ms); });
        return run === luRun;
      };
      const cc = step.type === "classchange";
      const laguz = char.race === "ラグズ";
      $(".lu-banner", ov).textContent = cc ? "CLASS CHANGE!" : "LEVEL UP!";
      // v1.9.0:クラスチェンジの演出を強化(光の柱 → キャラが光に包まれる → 新しい職業の名前 → 能力値)
      ov.classList.toggle("cc", cc);
      ov.classList.remove("cc-show");
      let intro = $(".cc-intro", ov);
      if (!intro) { intro = document.createElement("div"); intro.className = "cc-intro"; ov.prepend(intro); }
      intro.innerHTML = cc ? `<div class="cc-rays"></div><div class="cc-pillar"></div><div class="cc-ring r1"></div><div class="cc-ring r2"></div><div class="cc-ring r3"></div>
        <div class="cc-icon">${UI.charIcon(char, "large")}</div><div class="cc-flash"></div>
        <p class="cc-title">CLASS CHANGE</p><p class="cc-classes"><span class="cc-from">${UI.esc(step.fromClass)}</span><i>▶</i><span class="cc-to">${UI.esc(step.toClass)}</span></p>` : "";
      $("#lu-name").textContent = char.name;
      $("#lu-class").textContent = cc ? `${step.fromClass} → ${step.toClass}` : `${step.className}${laguz ? "(化身前)" : ""}`;
      const lvEl = $("#lu-lv");
      lvEl.textContent = step.from;
      $("#lu-stats").innerHTML = DB.STAT_KEYS.map((k) =>
        `<div class="lu-stat" data-k="${k}"><span class="k">${DB.STAT_LABELS[k]}</span><span class="v">${step.before[k]}</span><span class="up">+${step.gains[k]}</span></div>`).join("");
      $("#lu-hint").textContent = "タップで飛ばす";
      ov.dataset.done = "0";
      ov.hidden = false;
      ov.onclick = () => {
        if (ov.dataset.done === "1") { ov.hidden = true; luRun++; resolve(); }
        else { skip = true; if (wake) wake(); }
      };
      (async () => {
        if (cc) {
          // v1.9.0:クラスチェンジの前ぶれ(約2.6秒。タップで飛ばせる)
          if (!(await wait(2600))) return;
          ov.classList.add("cc-show");
          if (!(await wait(300))) return;
        }
        if (!(await wait(450))) return;
        lvEl.textContent = step.to;
        if (!skip) { lvEl.classList.remove("bump"); void lvEl.offsetWidth; lvEl.classList.add("bump"); }
        if (!(await wait(350))) return;
        for (const k of DB.STAT_KEYS) {
          if (!(step.gains[k] > 0)) continue;
          const row = $(`.lu-stat[data-k="${k}"]`, ov);
          $(".v", row).textContent = step.after[k];
          row.classList.add("got");
          if (!(await wait(cc ? 200 : 300))) return;
        }
        ov.dataset.done = "1";
        $("#lu-hint").textContent = "タップで次へ";
      })();
    });
  }

  $("#screen-arcade").addEventListener("click", (e) => {
    const t = e.target;
    const sk = t.closest(".arc-skill");
    const dope = t.closest(".arc-dope");
    const t5 = t.closest("[data-take5]"); // v1.9.0
    if (t5) { arcTake5 = t5.dataset.take5; renderArcade(); return; }
    if (t.id === "btn-arc-take5" || t.id === "btn-arc-no5") {
      const take = t.id === "btn-arc-take5" ? arcTake5 : null, give = t.id === "btn-arc-take5" ? arcGive : null;
      if (t.id === "btn-arc-take5" && !(take && give)) return;
      if (A_.chooseStar5(arcState, arcSaved(), take, give)) {
        arcMsg = take ? `${UI.esc((DB.weapons[give] || {}).name || "")}を手放して、${UI.esc((DB.weapons[take] || {}).name || "")}を手に入れました。` : "武器はそのままです。";
        arcTake5 = null; arcGive = null; saveArc(); renderArcade();
      }
      return;
    }
    if (t.id === "btn-arc-shopin") { goto("shop"); return; } // v2.0.5:店の画面へ
    // v2.0.0:店(v2.0.5 からは店の画面 js/shop.js で選ぶ。下は前の画面のしくみ)
    const buy = t.closest("[data-buy]");
    if (buy) { if (!buy.disabled) { arcBuy = buy.dataset.buy; renderArcade(); } return; }
    if (t.id === "btn-arc-buy") {
      const id = arcBuy, name = (DB.weapons[id] || {}).name || "", gname = arcGive ? (DB.weapons[arcGive] || {}).name : "";
      const full = arcPlayer().weapons.length >= A_.SHOP.LIMIT;
      if (A_.buyWeapon(arcState, arcSaved(), id, full ? arcGive : null)) {
        shopMsg = full ? `${UI.esc(gname)}を手放して、${UI.esc(name)}を手に入れました。` : `${UI.esc(name)}を手に入れました。`;
        arcBuy = null; arcGive = null; saveArc(); renderArcade();
      }
      return;
    }
    const si = t.closest("[data-shopitem]");
    if (si) { if (A_.buyShopItem(arcState, si.dataset.shopitem)) { shopMsg = ""; saveArc(); renderArcade(); } return; }
    const fg = t.closest("[data-forge]");
    if (fg) {
      const id = fg.dataset.forge, m = A_.forgeWeapon(arcState, arcSaved(), id);
      if (m) {
        const fxl = m.fx && C.laguzForge.fx[m.fx] ? C.laguzForge.fx[m.fx].label : ""; // v2.0.4:ラグズの武器の特殊効果
        const parts = [m.might && `威力+${m.might}`, m.hit && `命中+${m.hit}`, m.crit && `必殺+${m.crit}`, m.weight && `重さ${m.weight}`, fxl && `特殊効果:${fxl}`].filter(Boolean).join("・");
        shopMsg = `${UI.esc((DB.weapons[id] || {}).name || "")}を錬成しました(${parts})。`;
        saveArc(); renderArcade();
      }
      return;
    }
    if (t.id === "btn-arc-shopout") {
      if (A_.leaveShop(arcState)) { arcMsg = shopMsg || ""; shopMsg = ""; arcBuy = null; arcGive = null; saveArc(); renderArcade(); }
      return;
    }
    const ip = t.closest("[data-itempick]"); // v1.9.0
    if (ip) {
      if (A_.chooseItem(arcState, ip.dataset.itempick)) { arcMsg = `『${UI.esc(A_.ITEMS[ip.dataset.itempick].name)}』を手に入れました。`; saveArc(); renderArcade(); }
      return;
    }
    if (dope) {
      if (A_.chooseDope(arcState, Number(dope.dataset.dope))) { saveArc(); renderArcade(); }
      return;
    }
    if (A_.isTeam(arcState) && arcTeamClick(e)) return; // v1.7.1
    if (t.id === "btn-arc-prep") {
      if (!arcState || arcState.done) return;
      arcMatch = { stage: arcState.stage };
      arcMsg = "";
      goto("prep");
    } else if (t.id === "btn-arc-scout") {
      // v1.8.6:敵のステータスを確認した → スキルの選択へ
      arcState.scouted = arcState.stage;
      saveArc();
      renderArcade();
    } else if (t.matches && t.matches(".scout-growth")) {
      setGrowthView(t.checked); // v2.0.8:能力値 ⇔ 成長率(アーケードの準備・キャラ一覧と同じ設定)
      renderArcade();
    } else if (t.matches && t.matches(".scout-form-check")) {
      // v1.9.3:化身前/化身後のスイッチ
      arcScoutForm = t.checked ? "transformed" : "human";
      renderArcade();
    } else if (t.closest && t.closest("#btn-scout-swap")) {
      // v1.9.0:敵 ⇔ 自分 の切り替え
      arcScoutView = arcScoutView === "me" ? "enemy" : "me";
      renderArcade();
    } else if (t.id === "btn-scout-skills") {
      arcScoutSkills = !arcScoutSkills;
      renderArcade();
    } else if (t.id === "btn-arc-reroll") {
      if (t.dataset.confirm !== "1") { t.dataset.confirm = "1"; t.textContent = "本当に変える?(もう一度押す・1回だけ)"; return; }
      if (A_.rerollEnemy(arcState)) { arcMsg = "戦う敵を変えました(敵の変更は、このアーケードではもう使えません)。"; saveArc(); renderArcade(); }
    } else if (t.closest && t.closest("[data-give]")) {
      arcGive = t.closest("[data-give]").dataset.give;
      renderArcade();
    } else if (t.id === "btn-arc-trade" || t.id === "btn-arc-notrade") {
      const p0 = arcState.pending[0];
      const give = t.id === "btn-arc-trade" ? arcGive : null;
      if (t.id === "btn-arc-trade" && !give) return;
      const gName = give ? (DB.weapons[give] || {}).name : "";
      if (A_.chooseTrade(arcState, arcSaved(), give)) {
        arcMsg = give ? `${UI.esc(gName)}を手放して、${UI.esc((DB.weapons[p0.weapon] || {}).name || "")}を手に入れました。` : "武器はそのままです。";
        arcGive = null; saveArc(); renderArcade();
      }
    } else if (sk && sk.dataset.slot != null) {
      // v1.6.1:1つ目・2つ目のどちらと交換するか
      const slot = Number(sk.dataset.slot);
      const old = arcState.skills[slot];
      if (scoutView(arcState)) arcState.scouted = arcState.stage; // v1.9.0:確認の画面で選んだ(v1.9.4:アイクモードも)
      if (A_.chooseSkill(arcState, arcSwapName, slot)) {
        arcMsg = `『${UI.esc(old)}』を『${UI.esc(arcSwapName)}』に交換しました。`;
        arcSwapName = null;
        arcAutoPrep = true;
        saveArc();
        renderArcade();
      }
    } else if (sk) {
      const name = sk.dataset.skill;
      const mode = arcState.pending[0] && arcState.pending[0].mode;
      if (mode === "swap2") { arcSwapName = name; renderArcade(); return; }
      if (scoutView(arcState)) arcState.scouted = arcState.stage; // v1.9.0:確認の画面で選んだ(v1.9.4:アイクモードも)
      if (A_.chooseSkill(arcState, name)) {
        arcAutoPrep = true;
        arcMsg = mode === "add3" ? `『${UI.esc(name)}』を3つ目のスキルとして追加しました。` : mode === "add" ? `『${UI.esc(name)}』を2つ目のスキルとして追加しました。` : mode === "swap" ? `『${UI.esc(name)}』に交換しました。` : `『${UI.esc(name)}』で戦います。`;
        saveArc();
        renderArcade();
      }
    } else if (t.id === "btn-arc-swap-back") {
      arcSwapName = null;
      renderArcade();
    } else if (t.id === "btn-arc-skip") {
      // v1.6.2:「追加しない」は、もう一度押すまで確かめる(2つ目のスキルは、あとから追加できないため)
      const p0 = arcState.pending[0];
      if (p0 && (p0.mode === "add" || p0.mode === "add3") && t.dataset.confirm !== "1") {
        t.dataset.confirm = "1";
        t.textContent = "本当に追加しない?(もう一度押す)";
        return;
      }
      arcSwapName = null;
      if (scoutView(arcState)) arcState.scouted = arcState.stage; // v1.9.0(v1.9.4:アイクモードも)
      if (A_.chooseSkill(arcState, null)) { arcMsg = "スキルはそのままです。"; arcAutoPrep = true; saveArc(); renderArcade(); }
    } else if (t.id === "btn-arc-item") {
      if (A_.takeItem(arcState, arcDiscard)) {
        arcDiscard = null; saveArc(); renderArcade();
      }
    } else if (t.closest && t.closest("[data-discard]")) {
      arcDiscard = t.closest("[data-discard]").dataset.discard;
      renderArcade();
    } else if (t.id === "btn-arc-new") {
      clearArc();
      goto("asetup");
    } else if (t.id === "btn-arc-quit") {
      if (t.dataset.confirm !== "1") { t.dataset.confirm = "1"; t.textContent = "本当にやめる?(もう一度押す)"; return; }
      clearArc();
      goto("asetup");
    }
  });

  // 試合が終わったら記録する。勝てば次へ(レベルアップ)、負ければコンティニュー/あきらめる
  // v1.6.1:クリア・ゲームオーバー・会話の演出があれば、その演出(Promise を返す関数)を返す
  // v2.0.7:アーケードをクリアしたときのキャラ(キャラ一覧の「アーケード」で見る。ガトー指示)
  function saveArcRecord(st, saved) {
    const pc = A_.playerChar(st, saved);
    const cp = (o) => (o ? JSON.parse(JSON.stringify(o)) : null);
    S.setArcadeRecord(st.charId, {
      stars: st.stars, long: !!A_.isLong(st), stage: st.stage - 1, className: pc.className, level: st.level,
      stats: cp(pc.stats), statsHuman: cp(pc.statsHuman), skills: (st.skills || []).slice(),
      weapons: (pc.weapons || []).slice(), marks: cp(pc.marks) || {}, equip: st.equip || null, at: new Date().toISOString(),
    });
  }
  function arcFinished(e) {
    const t = battle.arc;
    battle.arc = null;
    arcMatch = null;
    const st = loadArc();
    const text = $("#arc-result-text");
    const btnC = $("#btn-arc-continue"), btnN = $("#btn-arc-next"), btnG = $("#btn-arc-giveup");
    btnC.hidden = true; btnG.hidden = true; btnN.hidden = false;
    btnG.dataset.confirm = ""; btnG.textContent = "あきらめる";
    btnN.textContent = "アーケード画面へ";
    text.textContent = "";
    if (!st || st.done || st.stage !== t.stage) return null; // もう記録済み
    const saved = arcSaved(st);
    const stage = t.stage;
    const ike = A_.isIke(st), I = A_.IKE;
    let seq = null;
    const team = A_.isTeam(st); // v1.7.1:3on3
    const who = team ? "3人" : saved.name;
    if (e.winner === "left") {
      // v2.1.3:アイクモードのクリア評価の記録(勝った戦いのラウンド数・残りHP。11体目の漆黒の騎士は入れない)
      if (ike && stage !== I.KNIGHT1 && e.rounds != null) (st.ikeLog = st.ikeLog || []).push({ stage, rounds: e.rounds, hp: e.hpRate == null ? null : Math.round(e.hpRate * 1000) / 1000 });
      if (team) A_.winTeam(st, arcTeamSaved(st), battleRng);
      else A_.win(st, saved, battleRng);
      if (team && st.stars) st.members.forEach((m) => S.markArcade(m.charId, st.stars));
      else if (!ike && st.stars) S.markArcade(st.charId, st.stars);
      if (!ike && !team && st.stars >= 2) saveArcRecord(st, saved); // v2.0.7:イナを倒した(クリアした)ときのステータス・スキル・武器
      if (!ike) recArcWin(team ? st.members.map((m) => m.charId) : [st.charId], stage, team, A_.isLong(st)); // v1.9.5:戦績(アーケードの実績)。v2.0.4:21戦版
      const ups = st.pending.filter((p) => p.type === "levelup").length;
      const cc = st.pending.some((p) => p.type === "classchange");
      const upText = team ? (cc ? "クラスチェンジ・レベルアップします" : ups ? "3人ともレベルが上がります" : "") : cc ? `${st.className}にクラスチェンジします` : ups ? `レベルが${ups}つ上がります` : "";
      if (ike) {
        text.innerHTML = stage === I.KNIGHT1 ? `漆黒の騎士の攻撃に耐えた!ステージクリア。${upText}`
          : stage === I.ASHNARD ? "アシュナードを倒した!アイクモード ALL CLEAR"
          : stage === I.BOSS ? (st.bonus ? `漆黒の騎士を倒した!コンティニュー${I.BONUS_CONTINUES}回以内のクリアで、21体目に挑戦できます` : "漆黒の騎士を倒した!アイクモード クリア")
            : `${A_.stageName(stage, st)}を倒した!${st.pending.filter((p) => p.type === "item" || p.type === "boost").map((p) => p.type === "boost" ? `${p.item}を手に入れた。` : p.mark ? `${DB.weapons[p.weapon].name}(錬成)を手に入れた。` : p.why === "forge" ? `${DB.weapons[p.weapon].name}が錬成された。` : `${DB.weapons[p.weapon].name}を手に入れた。`).join("")}${upText}`;
        if (stage === I.KNIGHT1) seq = () => runTalk(knightSurviveScript());
        if (stage === I.BOSS) seq = () => runTalk(bossDefeatScript(st.bonus));
        if (stage === I.BRYCE) seq = () => runTalk(bryceDefeatScript()); // v2.1.0
        if (stage === I.GLOMEL) seq = () => runTalk(glomelDefeatScript()); // v2.1.4
        if (stage === I.ASHNARD) seq = () => runTalk(ashnardEndScript(), { skippable: false });
      } else if (A_.isLong(st) && stage >= A_.EXTRA) {
        // v2.0.4:21戦版(イナ・第2部・アイク・ヴォルグラン)
        const L = A_.LONG, VN = A_.VOLGRAN.NAME;
        const shop = st.pending.some((p) => p.type === "shop") ? "2回目の店に寄れます。" : "";
        text.innerHTML = stage === A_.EXTRA ? `イナを倒した!<i class="arc-mark arc-full">★★</i> ……第2部へ。闘技場の奥から、さらなる強敵が現れる!`
          : stage === L.IKE ? `アイクを倒した!<i class="arc-mark arc-plus">★★★</i> ${upText}`
          : stage === L.BOSS ? `${VN}を倒した!21戦 制覇 <i class="arc-mark arc-champ">${"★".repeat(st.stars)}</i>${st.stars >= 5 ? `(第2部のコンティニュー${L.STAR5_CONTINUES}回以内)` : ""}`
            : `${A_.stageName(stage, st)}を倒した!${shop}${upText}`;
        if (stage === A_.EXTRA) seq = () => runTalk(clearScript("STAGE CLEAR", `EXTRAのイナを撃破!${who}に ★★`).concat([{ dark: "dim" }, { banner: "第2部", sub: "闘技場の奥へ ― 残り10戦", cls: "clear plus" }]), { skippable: false });
        if (stage === L.IKE) seq = () => runTalk(clearScript("STAGE CLEAR", `アイクを撃破!${who}に ★★★`), { skippable: false });
        if (stage === L.BOSS) seq = () => runTalk(volgranEndScript(who, st.stars), { skippable: false });
      } else {
        text.innerHTML = stage === A_.PLUS.STAGE ? `アイクを倒した!EXTRA PLUS クリア <i class="arc-mark arc-plus">${"★".repeat(st.stars)}</i>${st.stars >= 4 ? "(ノーコンティニュー)" : ""}`
          : stage === A_.EXTRA && st.plus ? `イナを倒した!アーケード完全制覇 <i class="arc-mark arc-full">★★</i> ……EXTRA PLUS に挑戦者が現れた!`
          : stage === A_.EXTRA ? `${team ? "EXTRAに勝った" : "イナを倒した"}!アーケード完全制覇 <i class="arc-mark arc-full">★★</i>`
          : stage === A_.STAR_STAGE ? `10体目を倒した!${UI.esc(who)}の名前に<i class="arc-mark">★</i>が付きました。次はEXTRA(赤竜イナ)`
            : `${A_.stageName(stage, st)}を倒した!${upText}`;
        // v1.6.1:10体目・EXを倒したときのクリア演出
        if (stage === A_.STAR_STAGE) seq = () => runTalk(clearScript("STAGE CLEAR", `10体目を撃破!${who}に ★`), { skippable: false });
        if (stage === A_.EXTRA) seq = () => runTalk(clearScript("ALL CLEAR", `EXTRA${team ? "" : "のイナ"}を撃破!${who}に ★★`).concat(st.plus ? [{ dark: "dim" }, { banner: "EXTRA PLUS", sub: "新たな挑戦者が現れた!", cls: "clear plus" }] : []), { skippable: false });
        if (stage === A_.PLUS.STAGE) seq = () => runTalk(clearScript("EXTRA PLUS CLEAR", `アイクを撃破!${who}に ${"★".repeat(st.stars)}`), { skippable: false }); // v1.9.0
      }
      btnN.textContent = st.done ? "結果を見る" : "次へ";
    } else {
      A_.lose(st);
      if (st.done) {
        text.textContent = st.result === "bossover" ? `${A_.VOLGRAN.NAME}に${A_.LONG.BOSS_CONTINUES + 1}回負けました。アーケード終了(${"★".repeat(st.stars)}はそのまま)` : st.result === "plusover" ? `アイクに${A_.PLUS.CONTINUES + 1}回負けました。アーケード終了(★★はそのまま)` : ike ? `アシュナードに${A_.IKE.ASH_CONTINUES + 1}回負けました。アイクモード終了(${A_.IKE.ASHNARD - 1}体目まではクリア)` : `${team ? "EXTRAで" : "イナに"}3回負けました。アーケード終了(10体目までの★はそのまま)`;
        btnN.textContent = "結果を見る";
        // v1.6.4:アシュナード戦で負けたときは、アイクの散り際のセリフ
        seq = () => runTalk([...(ike && stage === I.ASHNARD ? ikeFallScript() : []), ...gameOverScript()], { skippable: false });
      } else {
        text.textContent = bossLimited(st) ? `負けてしまった…(${A_.VOLGRAN.NAME}戦 コンティニュー残り${A_.bossLeft(st)}回)` : plusLimited(st) ? `負けてしまった…(アイク戦 コンティニュー残り${A_.plusLeft(st)}回)` : inaLimited(st) ? `負けてしまった…(イナ戦 残り${A_.inaLeft(st)}回)` : ashLimited(st) ? `負けてしまった…(アシュナード戦 コンティニュー残り${A_.ashLeft(st)}回)` : "負けてしまった…コンティニューできます(同じ敵ともう一度)";
        btnC.hidden = false; btnG.hidden = false; btnN.hidden = true;
        if (ike && stage === I.KNIGHT1) seq = () => runTalk(knightDefeatScript());
        if (ike && stage === I.ASHNARD) seq = () => runTalk(ikeFallScript()); // v1.6.4:アイクの散り際のセリフ
        // v1.6.2:20体目の漆黒の騎士を10ラウンドまでに倒せなかった → ゲームオーバー(負け1回。コンティニューできる)
        if (ike && e.timeOut) {
          text.textContent = `${I.BOSS_ROUNDS}ラウンドまでに漆黒の騎士を倒せなかった…コンティニューできます(同じ敵ともう一度)`;
          seq = () => runTalk(gameOverScript(), { skippable: false });
        }
      }
    }
    saveArc();
    return seq;
  }
  $("#btn-arc-continue").addEventListener("click", () => {
    if (!arcState || arcState.done) { goto("arcade"); return; }
    if (A_.isTeam(arcState)) { arcTeamStart(); return; } // v1.7.1
    arcMatch = { stage: arcState.stage };
    goto("prep");
  });
  $("#btn-arc-next").addEventListener("click", () => goto("arcade"));
  // v1.6.1:あきらめる → 画面はそのまま、暗転して GAME OVER → タップでアーケード画面(結果)へ
  $("#btn-arc-giveup").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    // v1.9.4:スマホでボタンからはみ出していたので、2行に分ける(ガトー指示)
    if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.innerHTML = "本当にあきらめる?<small>(もう一度押す)</small>"; return; }
    if (!arcState || arcState.done) { goto("arcade"); return; }
    A_.giveUp(arcState);
    saveArc();
    $("#battle-result").hidden = true;
    await runTalk(gameOverScript(), { skippable: false, keepDark: true });
    goto("arcade");
    await talkDark(false);
    $("#talk").hidden = true;
  });

  // ================= v1.6.1:会話・暗転・クリア/ゲームオーバーの演出 =================
  // 台本(steps)の1つ1つ:
  //   { who, text }   … 会話(タップで次へ)
  //   { dark: true|false|"dim", ms } … 暗転(dim は半分暗く)/ 暗転から戻る
  //   { wait: ms }    … 待つ
  //   { banner, sub, cls } … STAGE CLEAR などの大きな文字(タップで次へ)
  //   { fn, hide }    … 関数を実行(hide:演出の幕を外して、後ろの画面を見せる。スキップすると実行しない)
  // スキップ:会話・イベントを飛ばす(暗転・大きな文字は出す)
  const talkEl = $("#talk");
  let talkWake = null, talkSkip = false;
  talkEl.addEventListener("click", (e) => {
    if (e.target.id === "talk-skip") { talkSkip = true; $("#talk-skip").hidden = true; }
    if (talkWake) talkWake();
  });
  // v1.6.3:キーボードでも会話を進める・飛ばす(Enter・スペースで次へ、Esc でスキップ)
  document.addEventListener("keydown", (e) => {
    if (talkEl.hidden) return;
    if (e.key === "Escape" && !$("#talk-skip").hidden) { talkSkip = true; $("#talk-skip").hidden = true; if (talkWake) talkWake(); }
    else if ((e.key === "Enter" || e.key === " ") && talkWake) { e.preventDefault(); talkWake(); }
  });
  function talkWait(ms) {
    return new Promise((resolve) => {
      let t = null;
      const done = () => { clearTimeout(t); talkWake = null; resolve(); };
      talkWake = ms == null ? done : null; // 時間で進むものはタップで早めない(暗転など)
      if (ms != null) t = setTimeout(done, reduceMotion() ? Math.min(ms, 200) : ms);
    });
  }
  // v2.1.7:会話の途中で、画面のまん中に選ぶ窓を出す。戻り値:選んだ番号
  function talkChoice(list) {
    const el = $("#talk-choice");
    $("#talk-skip").hidden = true;
    return new Promise((resolve) => {
      el.innerHTML = list.map((t, i) => `<button type="button" class="talk-choice-btn" data-i="${i}">${UI.esc(t)}</button>`).join("");
      el.hidden = false;
      talkWake = null;
      const btns = $$(".talk-choice-btn", el);
      if (btns[0]) btns[0].focus();
      btns.forEach((b) => b.addEventListener("click", (ev) => {
        ev.stopPropagation();
        el.hidden = true; el.innerHTML = "";
        resolve(Number(b.dataset.i));
      }));
    });
  }
  async function talkDark(on, ms = 700) {
    const d = $("#talk-dark");
    talkEl.hidden = false;
    d.classList.toggle("dim", on === "dim");
    d.classList.toggle("on", !!on);
    await talkWait(ms);
  }
  // v2.0.9:会話ウィンドウはバトルウィンドウ(戦闘アニメの下の情報パネル/キャラ枠)に重ねて出す(ガトー指示。前は画面のまん中でキャラに重なっていた)
  //   バトル画面が出ていないとき(暗転だけの場面など)は、今までどおり画面のまん中
  function talkTargetRect() {
    if (!$("#screen-battle").classList.contains("active")) return null;
    const cv = $("#arena .ba-wrap canvas");
    if (cv && anim.shown) {
      const r = cv.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        // キャンバスは縦横の比を保って表示(左右に黒い帯)。絵が出ている幅に合わせる
        const dw = Math.min(r.width, r.height * (256 / 178)), dh = dw * (178 / 256);
        const top0 = r.top + (r.height - dh) / 2, top = top0 + dh * (120 / 178);
        return { left: r.left + (r.width - dw) / 2, top, width: dw, height: top0 + dh - top, hud: true };
      }
    }
    const els = ["left", "right"].map((s) => fighterEl(s)).filter((e) => e && e.offsetParent);
    if (!els.length) return null;
    const rs = els.map((e) => e.getBoundingClientRect());
    const left = Math.min(...rs.map((r) => r.left)), right = Math.max(...rs.map((r) => r.right));
    const top = Math.min(...rs.map((r) => r.top)), bottom = Math.max(...rs.map((r) => r.bottom));
    return { left, top, width: right - left, height: bottom - top };
  }
  function placeTalkBox(box) {
    box.classList.remove("on-hud");
    box.style.left = box.style.top = box.style.width = "";
    const r = talkTargetRect();
    const vh = global.innerHeight, vw = global.innerWidth;
    if (!r || r.width < 200 || r.top < 0 || r.top + 40 > vh) return;
    const w = r.hud ? r.width - 8 : Math.min(r.width - 8, 760);
    box.classList.add("on-hud");
    box.style.width = Math.max(200, Math.min(w, vw - 16)) + "px";
    const cy = Math.min(r.top + r.height / 2, vh - box.offsetHeight / 2 - 8); // v2.1.4:重ねたときの大きさで位置を決める(1行のときも位置がずれない)
    box.style.left = (r.left + r.width / 2) + "px";
    box.style.top = Math.max(box.offsetHeight / 2 + 20, cy) + "px";
  }
  global.addEventListener("resize", () => { const b = $("#talk-box"); if (b && !b.hidden && !talkEl.hidden) placeTalkBox(b); });
  async function runTalk(steps, opts = {}) {
    steps = splitTalk(steps); // v1.6.4:3行ずつ
    const skippable = opts.skippable !== false;
    talkSkip = false;
    talkEl.hidden = false;
    talkEl.classList.remove("hide");
    $("#talk-skip").hidden = !skippable;
    const box = $("#talk-box"), banner = $("#talk-banner");
    for (const st of steps) {
      if (st.who !== undefined) {
        if (talkSkip) continue;
        box.hidden = false;
        box.classList.toggle("narration", !st.who);
        $("#talk-name").textContent = st.who;
        $("#talk-name").hidden = !st.who;
        const p = $("#talk-text");
        p.textContent = st.text;
        placeTalkBox(box); // v2.0.9:バトルウィンドウに重ねる v2.1.4:セリフを入れてから位置を決める
        p.classList.remove("in"); void p.offsetWidth; p.classList.add("in");
        await talkWait(null);
        continue;
      }
      box.hidden = true;
      if (st.dark !== undefined) { await talkDark(st.dark, st.ms ?? 700); continue; }
      if (st.wait) { if (!talkSkip) await talkWait(st.wait); continue; }
      // v2.1.7:選ぶ窓(画面のまん中)。会話をスキップしていても出す
      if (st.choice) { const i = await talkChoice(st.choice); if (st.pick) st.pick(i); continue; }
      if (st.banner) {
        banner.className = "talk-banner " + (st.cls || "");
        banner.innerHTML = `<b>${UI.esc(st.banner)}</b>${st.sub ? `<small>${UI.esc(st.sub)}</small>` : ""}<em>タップで次へ</em>`;
        banner.hidden = false;
        $("#talk-skip").hidden = true;
        await talkWait(900);
        await talkWait(null);
        banner.hidden = true;
        $("#talk-skip").hidden = !skippable || talkSkip;
        continue;
      }
      if (st.fn) {
        if (talkSkip && st.skippable !== false) continue;
        if (st.hide) talkEl.classList.add("hide");
        await st.fn();
        talkEl.classList.remove("hide");
      }
    }
    box.hidden = true;
    banner.hidden = true;
    $("#talk-skip").hidden = true;
    if (opts.keepDark) return;
    await talkDark(false, 500);
    talkEl.hidden = true;
  }
  const say = (who, text) => ({ who, text });
  // v1.6.4:セリフは3行ずつに区切る(4行以上のセリフは、行数がなるべく同じになるように2つ以上の箱に分ける)
  function splitLines(text) {
    const lines = String(text).split("\n");
    if (lines.length <= 3) return [text];
    const n = Math.ceil(lines.length / 3), out = [];
    let i = 0;
    for (let k = 0; k < n; k++) {
      const size = Math.ceil((lines.length - i) / (n - k));
      out.push(lines.slice(i, i + size).join("\n"));
      i += size;
    }
    return out;
  }
  const splitTalk = (steps) => steps.flatMap((st) => (st && st.who !== undefined ? splitLines(st.text).map((text) => ({ ...st, text })) : [st]));
  const KNIGHT = "漆黒の騎士", IKE_ = "アイク", ASH = "アシュナード";
  const clearScript = (title, sub) => [{ dark: "dim" }, { banner: title, sub, cls: "clear" }];
  const gameOverScript = () => [{ dark: true, ms: 1200 }, { banner: "GAME OVER", cls: "over" }];
  // 11体目:漆黒の騎士(戦いの前のセリフ。パターン1は50%、2は10%、3・4は20%)
  function knightOpeningScript() {
    const r = battleRng.next();
    if (r < 0.1) {
      return [
        say(KNIGHT, "やあ、(´・ω・`)ようこそ、しっこくハウスへ。"),
        say(KNIGHT, "このエタルドはサービスだから、まずは喰らって死んで欲しい。"),
        say(KNIGHT, "うん、「絶対に勝てない」んだ。済まない。"),
        say(KNIGHT, "仏の顔もって言うしね、謝って許してもらおうとも思っていない。"),
        say(KNIGHT, "でも、このパラメータを見たとき、君は、\nきっと言葉では言い表せない 「絶望」みたいなものを感じてくれたと思う。"),
        say(KNIGHT, "殺伐とした世の中でそういう気持ちを忘れないで欲しい、\nそう思ってこの攻撃をしかけたんだ。"),
        say(KNIGHT, "______________じゃあ、リセットしようか。"),
      ];
    }
    if (r < 0.3) return [say(KNIGHT, "…貴様ごときに\n私の相手が務まると思ったか？\n身の程をわきまえよ。")];
    if (r < 0.5) return [say(KNIGHT, "…この程度の兵力に、てこずるとは…\n私の見込み違いということか？"), say(IKE_, "…！！\nあいつは…！")];
    return [
      say(KNIGHT, "また会ったな、小僧。"),
      say(IKE_, "……"),
      say(KNIGHT, "何故、仕掛けてくる？\nおまえでは私の敵にはならん。\n全力で逃げるべきではないのか？"),
      say(IKE_, "うっ…\nうおおおおおお！"),
      say(KNIGHT, "…愚か者め。"),
    ];
  }
  // v1.6.2:アイクとミストの会話(11体目のあと)は削除
  // 11体目:ラウンド1を耐えた(パターン1は80%、パターン2は20%)
  function knightSurviveScript() {
    const talk = battleRng.next() < 0.2
      ? [say(IKE_, "…っ…なぜだ…\nオレの攻撃が…きかない…？"), say(KNIGHT, "かなり、やる。\nだが、私の敵ではないな。")]
      : [say(KNIGHT, "……ほぅ　かわしたか。\nだが…次はどうだ？"), say(IKE_, "！！")];
    return [...talk, { dark: true, ms: 900 }, { banner: "STAGE CLEAR", sub: "漆黒の騎士の攻撃に耐えた", cls: "clear" }];
  }
  // 11体目:アイクが倒された
  const knightDefeatScript = () => [
    say(IKE_, "ぐっうっ…\n……俺の…力では………\n…………ま………だ………"),
    say(KNIGHT, "……その程度の腕で、\n私に敵うとでも思ったか？\n時に退くことも知らぬようでは……\nどのみち、生き残れなかったろうがな。"),
    ...gameOverScript(),
  ];
  // v1.6.2:戦いの前の会話(11体目・20体目の漆黒の騎士、21体目のアシュナード)。ないときは null
  function arcOpening() {
    if (arcState && A_.isLong(arcState) && arcState.stage === A_.LONG.BOSS) { // v2.0.4
      // v2.0.8:2回目からの戦いでは、ヴォルグランの会話は飛ばす(FINALの帯だけ。ガトー指示)
      const seen = volSeen();
      volFirst = !seen.open;
      if (seen.open) return volgranOpeningScript().filter((x) => x.banner);
      volSeenSet("open");
      return volgranOpeningScript();
    }
    if (!arcState || !A_.isIke(arcState)) return null;
    const en = arcEnemy(), I = A_.IKE;
    if (en.roundOne) return knightOpeningScript();
    if (arcState.stage === I.BOSS) return bossOpeningScript();
    if (arcState.stage === I.ASHNARD) return ashnardOpeningScript();
    // v2.1.0:21体目の前にアシュナードが現れるイベント(1回だけ)・24体目のブライスの会話(毎回)
    if (arcState.stage === I.PRIEST && !arcState.ashEvent) { arcState.ashEvent = true; saveArc(); return ashnardEventScript(); }
    if (arcState.stage === I.BRYCE) return bryceOpeningScript();
    if (arcState.stage === I.GLOMEL && en.glomel) return glomelOpeningScript(); // v2.1.4
    return null;
  }
  // v2.1.0:21体目の前のイベント。会話の途中でアシュナードが現れ(相手の枠をアシュナードに)、終わると21体目の敵に戻す
  function ashnardEventScript() {
    let keep = null;
    const appear = () => {
      keep = { L: battle.L, R: battle.R };
      const c = A_.ashnard(A_.IKE.ASHNARD);
      delete c.phase2;
      showBattleScreen(keep.L, B.makeUnit(c, c.weapon, "right"));
      const el = fighterEl("right");
      if (el) flash(el, "skill");
    };
    const back = () => { if (keep) showBattleScreen(keep.L, keep.R); };
    return [
      { dark: "dim" },
      say(IKE_, "！　なんだ…！？"),
      { fn: appear, skippable: false },
      { dark: false, ms: 600 },
      say(IKE_, "こいつがデイン王か…っ！"),
      say(ASH, "ガウェインの息子というのは、\nおまえのことか？"),
      say(IKE_, "デイン王アシュナード！\n貴様の野望は、俺の手で止める！！"),
      say(ASH, "くくくくく"),
      say(ASH, "おまえの手にある剣…\nそれは、神剣だな？\n我が鎧に唯一傷を与えうる武器だ。"),
      say(ASH, "だがしかし、どんな名剣とて、\n持ち主にそれを使う才がなくば\nただのなまくら同然だ。"),
      say(IKE_, "なまくらかどうか…\nその身で確かめるがいい！！"),
      say(ASH, "…期待しているぞ、\nガウェインの息子。"),
      say(ASH, "ここにいるのは…\n我が手塩にかけて育て上げた\n精鋭ばかりだ。"),
      say(ASH, "おまえたちが、どのように戦うか…\nしばらくは見物させてもらおう。\n我を、存分に楽しませてみせよ！"),
      { dark: true, ms: 900 },
      { fn: back, skippable: false },
      { dark: false, ms: 500 },
    ];
  }
  // v2.1.0:24体目 ブライス(戦いの前・倒したあと)
  const BRY = "ブライス";
  const bryceOpeningScript = () => [
    say(BRY, "おまえが、敵将か。\n……想像以上に若い。"),
    say(IKE_, "ここは、何がなんでも勝たせてもらう。"),
    say(BRY, "こちらも、負けるわけにはいかん。\n……名を聞いておこうか。\nわしはブライスだ。"),
    say(IKE_, "グレイル傭兵団のアイクだ。\n…行くぞっ！"),
  ];
  const bryceDefeatScript = () => [
    say(IKE_, "ブライス将軍だったな。\nあんたの戦い…見事だった。"),
    say(BRY, "……ア…イク、といったな。\nおまえの…その剣は……\n誰に教わったものだ？"),
    say(IKE_, "グレイル。\n俺の…親父だ。"),
    say(BRY, "！　…そ、そうか……\nガウェインの……"),
    say(BRY, "…なる…ほど…………\n…よく……似て………"),
    say(IKE_, "…………"),
    { fn: () => animVanish("right"), hide: true, skippable: false }, // v2.1.6:会話が終わってから消える
  ];
  // v2.1.4:16体目 グローメル(ガトー指示)。戦いの前の会話は2つのうちどちらか(50%ずつ)
  const GLO = "グローメル";
  const glomelOpeningScript = () => (battleRng.next() < 0.5
    ? [say(GLO, "うぬ、ここまで登ってきたか！\nならばここから叩き落としてくれる！")]
    : [
      say(GLO, "我が軍の待ち伏せを知りながら、\n正面突破を図ってきたか……"),
      say(GLO, "我らを侮ったこと後悔させてやるぞ！"),
      say(IKE_, "悪いが…今のところ\nその手の後悔ってのはしたことがない。"),
    ]);
  const glomelDefeatScript = () => [
    say(GLO, "ふふ……ははは……\n弱者がいくら寄り集まったところで、\n何ができる……"),
    say(GLO, "この地上に生きる誰一人として、\n陛下には敵わぬというのに……"),
    { fn: () => animVanish("right"), hide: true, skippable: false }, // v2.1.6:会話が終わってから消える
  ];
  // 20体目:戦いの前の会話(v1.6.2:イナと漆黒の騎士・そのあとのアイクとの会話、イナが倒されるイベントは削除。ここだけ残す)
  const bossOpeningScript = () => [
    say(KNIGHT, "奇妙な縁だな……\n貴様との勝負はこれが３度目か。\n１度目はガリアの森……\n２度目はクリミアのデルブレー……"),
    say(IKE_, "ああ。\n俺は２度戦い、２度負けた。\nだが――\nこの３度目は、違う。"),
    say(KNIGHT, "ほう……"),
    say(IKE_, "…幼い頃から、親父に基礎を\n叩き込まれた俺の剣技は……\n極めれば…誰にも負けるはずがない。"),
    say(KNIGHT, "…貴様の父親を倒した私に、\n同じ剣技は通用しないと……\n考えなかったのか？"),
    say(IKE_, "親父は……！\n利き手を封じていた。\nそうでなければ…おまえに\n負けはしなかったはずだ……"),
    say(KNIGHT, "……フッ　そういうことか。\nでは、試してみよう。\nガウェインの剣技の後継者よ…\nその力、この私に見せてみよ！"),
  ];
  // v1.6.2:21体目 アシュナード(戦いの前の会話)
  const ashnardOpeningScript = () => [
    say(IKE_, "………"),
    say(ASH, "くくく　その構え…\nよく覚えておるぞ……\n父親の剣技を継いだか。\n実に良いぞ……"),
    say(IKE_, "狂王アシュナード！\nこの剣で…おまえを倒し…\n戦いを終わらせる。"),
    say(ASH, "おまえが我を…\n力持って制するというなら、\n望むところだ……\nそれこそが我の理想とする\n世界の在りかたというものだからな。"),
    say(IKE_, "…なんだと？"),
  ];
  // v2.0.4:21戦版 FINAL の闘技場の覇者ヴォルグラン(オリジナル)。会話は覇者だけが話す(自分のキャラにはセリフがないため)
  const VOL = "ヴォルグラン";
  // v2.0.8:ヴォルグランの会話を見たか(open:戦う前・down:1つ目の姿を倒した・rise:本気の姿)。アーケードの状態に残す
  let volFirst = true; // いまのヴォルグラン戦が1回目か
  const volSeen = () => (arcState && arcState.volTalk) || {};
  const volSeenSet = (k) => { if (!arcState) return; arcState.volTalk = { ...(arcState.volTalk || {}), [k]: true }; saveArc(); };
  const volgranOpeningScript = () => [
    { banner: "FINAL", sub: "闘技場の覇者 ヴォルグラン", cls: "clear plus" },
    say(VOL, "……二十の戦いを越えて、\nここまで登ってきたか。"),
    say(VOL, "この闘技場で、\n俺に膝をつかせた者はいない。\n名も、記録も、すべて俺のものだ。"),
    say(VOL, "さあ、剣を取れ。\n最後の一戦だ。"),
  ];
  const volgranDownScript = () => [
    say(VOL, "……ほう。\n俺に一太刀、届かせたか。"),
    say(VOL, "面白い。\nならば、ここからが本当の勝負だ。"),
  ];
  const volgranRiseScript = () => [
    say(VOL, "この剣を抜くのは、\n何年ぶりか……\n受けてみろ。"),
  ];
  const volgranEndScript = (who, stars) => [
    say(VOL, "……見事だ。\n今日からは、おまえが\nこの闘技場の覇者だ。"),
    { dark: "dim" },
    { banner: "21戦 制覇", sub: `闘技場の覇者を撃破!${who}に ${"★".repeat(stars)}`, cls: "clear" },
  ];
  // v1.6.2:変身前のアシュナードを倒した(戦闘画面のまま)
  const ashnardDownScript = () => [
    say(ASH, "……我が敗れる、か。\nく…"),
    say(ASH, "くくくくくくくく\nだが、まだだ。\nまだ、おまえの力、見尽くしてはおらぬ。"),
    say(IKE_, "……何をする気だ？"),
    say(ASH, "今こそ、これを使う時ぞ……"),
    say(IKE_, "まさか……"),
  ];
  // v1.6.2:変身後のアシュナード(そのまま戦いの前の会話 → 次のラウンドへ)
  const ashnardRiseScript = () => [
    say(ASH, "…ふしゅぅぅぅうううう…\n……………………\n………よい心地だ………"),
    say(IKE_, "メダリオンを手にして…\nまだ、正気を……？"),
    say(ASH, "くくくくくくく\n……………参る……"),
  ];
  // v2.1.7:変身後のアシュナード戦の援軍(ガトー指示のセリフ)
  const NASIR = "ナーシル", TIBARN = "ティバーン", NAESALA = "ネサラ", GIFFCA = "ジフカ";
  const ashAllyCallScript = () => [
    say(NASIR, "……アイク！\nこのままでは勝てない。"),
    say(NASIR, "他の部隊にまわっている\n強靭な戦い手を…\nここに呼び寄せるんだ！"),
  ];
  const ashAllyDeclineScript = () => [
    say(NASIR, "……本気かい？\n……………………\n………わかったよ。"),
    say(NASIR, "それが君の選んだ道なら…\n私は何も言わない。"),
    say(NASIR, "…………君を信じる。"),
  ];
  const ASH_ALLY_ARRIVE = {
    tibarn: () => [
      say(TIBARN, "…よぉ、待たせたな。"),
      say(TIBARN, "……こいつがデイン王か？\nとんだ化け物になっちまったな。\n全身から負の気が… 溢れ出てやがるぜ。"),
      say(TIBARN, "まぁ、まかせておけよ。\n俺が必ず…\nこいつを仕留めてやる！"),
    ],
    naesala: () => [
      say(NAESALA, "…来たぜ。"),
      say(NAESALA, "！！"),
      say(NAESALA, "……まさか…\nこいつが…デイン王か！？\nすっかり化物になっちまって……"),
      say(NAESALA, "なぁ…これと戦えって？\n本気で？"),
      say(NAESALA, "…勘弁願いたいぜ……"),
      say(NAESALA, "………ったく！"),
    ],
    giffca: () => [
      say(GIFFCA, "…待たせたな。"),
      say(GIFFCA, "……これは…\n自らにメダリオンを使ったか……\n…………愚かな………"),
    ],
  };
  const ashAllyArriveScript = (k) => (ASH_ALLY_ARRIVE[k] ? ASH_ALLY_ARRIVE[k]() : []);
  // v2.1.7:援軍が倒れたときの散り際のセリフ(ガトー指示。▼で区切り)
  const ASH_ALLY_FALL = {
    tibarn: () => [
      say(TIBARN, "くそっ……！\n退くしかねえのか！？\n…………すまん！"),
    ],
    naesala: () => [
      say(NAESALA, "…っ！\n詰めが甘いな、俺も。"),
      say(NAESALA, "無償の善行ってのには\n向いてないのかね。\nさーて、退散するかな……"),
    ],
    giffca: () => [
      say(GIFFCA, "負の気に満たされし\nデイン王の力…\nこれほどまでか………"),
      say(GIFFCA, "……すまぬが退かせてもらう…\n…………王に…伝えねば……"),
    ],
  };
  const ashAllyFallScript = (k) => (ASH_ALLY_FALL[k] ? [...ASH_ALLY_FALL[k](), { fn: () => animVanish("left"), hide: true, skippable: false }] : []);
  const ASH_ALLY_VS = {
    tibarn: () => [
      say(ASH, "タカ王か！\nここで貴様に会えるとはな……"),
      say(ASH, "実に！\n実に嬉しいぞ！"),
      say(TIBARN, "ああ……俺もだぜ。"),
      say(TIBARN, "てめえを潰してえ衝動を\nこれ以上は抑えられねえからな。"),
      say(ASH, "ふはははははははは\nそれでいい！\nそれでこそ戦だ！"),
      say(TIBARN, "さあ、\nとっとと始めようぜ？"),
    ],
    naesala: () => [
      say(NAESALA, "その状態のあんたとってだけで\nやる気が失せる話だな……"),
      say(NAESALA, "たいした報酬があるわけじゃなし……\nなあ、俺を雇わないか？"),
      say(ASH, "ほう…　再びデインに寝返ると？"),
      say(NAESALA, "たんまり\nはずんでくれるんなら、な。"),
      say(ASH, "今さら戯言はよせ、カラス。\n貴様の目は今も\n我の隙を狙っておるではないか？"),
      say(NAESALA, "……参ったね。\nじゃ　小細工なしでやるとするか。"),
      say(NAESALA, "逝けよ、狂王。\nあんたを生かしといても…\nろくなことにはならない。"),
    ],
    giffca: () => [
      say(ASH, "貴様が…\n噂に聞く獅子王の影か……"),
      say(ASH, "影が実体を離れてどうする？\n獅子王は、我が恐ろしくて\n姿を現せんとでもいうつもりか？"),
      say(GIFFCA, "……デイン王の力…\n侮れぬからこそ、私が来たのだ。"),
      say(GIFFCA, "ここで止められなくば、\n次におまえと戦うことになるのは――\nガリアにおわす、我が王だ……"),
      say(GIFFCA, "まずは、この偽者で\nおまえの戦力…測らせてもらうぞ！"),
      say(ASH, "ふっ\n獅子王のため捨石となる覚悟か。"),
      say(ASH, "獣の分際で…\n小賢しい策を弄しおるわ！"),
    ],
  };
  const ashAllyVsScript = (k) => (ASH_ALLY_VS[k] ? ASH_ALLY_VS[k]() : []);
  // v1.6.4:変身後のアシュナードを倒した → アシュナードのセリフ → 消滅の演出 → アイクのセリフ → フェードアウト → ALL CLEAR
  const ashnardEndScript = () => [
    say(ASH, "くく……良い……\n良いぞ、実に良い！\nもっと……もっとだ……！"),
    say(ASH, "この至上の時は、\nまだ……まだ……"),
    { fn: () => ashnardVanish(), hide: true, skippable: false },
    say(IKE_, "……これで本当に終わりだ。"),
    { dark: true, ms: 1600 },
    { banner: "ALL CLEAR", sub: "狂王アシュナードを撃破!アイクモード完全制覇", cls: "clear" },
  ];
  // v1.6.4:アシュナード戦でアイクが倒れたときの、散り際のセリフ
  const ikeFallScript = () => [say(IKE_, "畜生……っ！　俺は……\nここまで来て……！\n……すまない、エリンシア……")];
  // v1.6.4:アシュナードの消滅の演出(赤黒い光に包まれ、灰のように崩れて消える)
  async function ashnardVanish() {
    // v2.1.7:戦闘アニメのときは、アシュナードだけが消え、竜(ラジャイオン)は倒れて残る(ガトー指示)
    if (BA && anim.shown && BA.ashFall) { await BA.ashFall("right"); return; }
    const el = fighterEl("right");
    if (!el) return;
    const arena = $("#arena");
    arena.classList.remove("slowmo", "ko-dim", "ss-dim");
    el.classList.remove("loser", "ko-target");
    flash(el, "vanish-fx");
    const layer = $(".float-layer", el);
    if (layer) {
      const box = document.createElement("span");
      box.className = "vanish-ash";
      box.innerHTML = Array.from({ length: 24 }, (_, i) => `<i style="left:${4 + ((i * 37) % 92)}%;top:${10 + ((i * 53) % 70)}%;--dx:${((i * 29) % 80) - 40}px;animation-delay:${(i % 8) * 0.12}s"></i>`).join("");
      layer.appendChild(box);
    }
    await new Promise((r) => setTimeout(r, reduceMotion() ? 300 : 2600));
    el.classList.add("vanished");
  }
  // 20体目:漆黒の騎士を倒した(v1.6.2:コンティニュー3回以内なら STAGE CLEAR → 21体目へ)
  const bossDefeatScript = (bonus) => [
    say(KNIGHT, "…強くなったな……\n褒めてやろう……"),
    say(IKE_, "………親父………\n……俺は……やった……\nあいつを倒した……\n親父…………"),
    { fn: () => animVanish("right"), hide: true, skippable: false }, // v2.1.6:会話が終わってから消える
    { dark: true, ms: 1200 },
    bonus ? { banner: "STAGE CLEAR", sub: "漆黒の騎士を撃破 ― 21体目へ", cls: "clear" } : { banner: "CLEAR", sub: "アイクモード クリア", cls: "clear" },
  ];
  // ---- バトル準備・バトルとのつなぎ(アーケード) ----
  function arcPrepInfo() {
    const st = arcState, ex = inaLimited(st);
    const en = arcEnemy();
    const extra = A_.isIke(st) ? (en.roundOne ? "(漆黒の騎士・ラウンド1だけ)" : st.stage === A_.IKE.BOSS ? "(漆黒の騎士・10ラウンドまで)" : st.stage === A_.IKE.ASHNARD ? "(狂王アシュナード)" : st.stage === A_.IKE.FERAL ? "(なりそこない)" : st.stage === A_.IKE.BRYCE ? "(ブライス)" : "") : ex ? "(赤竜イナ)"
      : A_.isLong(st) && st.stage === A_.LONG.IKE ? "(蒼炎の勇者アイク)" : bossLimited(st) ? `(${A_.VOLGRAN.TITLE}${A_.VOLGRAN.NAME})` : ""; // v2.0.4
    $("#tour-info").innerHTML = `<p class="ti-round">${A_.isIke(st) ? "アイクモード ・ " : ""}${A_.stageName(st.stage, st)}${extra} / 全${A_.stagesOf(st)}戦</p>
        <p class="ti-rule">1本先取 ・ スキル:${arcSkillModeText(st.skillMode)} ・ ${bossLimited(st) ? `${A_.VOLGRAN.NAME}戦 コンティニュー残り${A_.bossLeft(st)}回` : plusLimited(st) ? `アイク戦 コンティニュー残り${A_.plusLeft(st)}回` : ex ? `イナ戦 残り${A_.inaLeft(st)}回` : ashLimited(st) ? `コンティニュー 残り${A_.ashLeft(st)}回` : `コンティニュー${st.continues}回`}</p>
        <button type="button" class="link-btn" data-goto="arcade">アーケード画面へ戻る</button>`;
  }

  // ================= v1.7.0:3on3(3体どうしのチーム戦) =================
  // 準備:自分のチーム3人と武器、相手(キャラ一覧から/新しく生まれたキャラ)を選ぶ。
  // バトル:ラウンドの前に、出すキャラを選ぶ(相手も同時に選ぶ)→ 1ラウンド戦う → また選ぶ。相手を全員倒したら勝ち
  // v1.7.3:設定で4on4(モードの名前は3on3のまま)・対戦中の武器の変更・2P対戦(1台を交代で使う)
  //   2P対戦:1Pがチームを選ぶ →「2Pに渡してください」の画面 → 2Pがチームを選ぶ。ラウンドごとに
  //   「1Pの番」→ 1Pが選ぶ →「2Pの番」→ 2Pが選ぶ → 2人で戦いを見る。選ぶ画面は、選ぶ人から見た情報だけ
  //   (相手のまだ出ていないキャラの能力値・HP・武器・スキル・王は見えない)。交代の画面は、何も見えない幕
  const TT_OPT_KEY = "arenaBattle.ttOptions";
  const ttsetup = { picks: [], weapons: {}, foe: "list", size: 3, wchange: false, stage: 1, p1: null };
  try {
    const o = JSON.parse(global.localStorage.getItem(TT_OPT_KEY) || "{}");
    if (["list", "new", "2p"].includes(o.foe)) ttsetup.foe = o.foe;
    if (TB.SIZES.includes(o.size)) ttsetup.size = o.size;
    ttsetup.wchange = !!o.wchange;
  } catch (e) { /* 初期値のまま */ }
  const saveTTOpts = () => { try { global.localStorage.setItem(TT_OPT_KEY, JSON.stringify({ foe: ttsetup.foe, size: ttsetup.size, wchange: ttsetup.wchange })); } catch (e) { /* 保存できなくても動く */ } };
  let ttPickResolve = null;
  let ttCoverResolve = null;
  const ttVs = () => ttsetup.foe === "2p";
  // v1.7.1:王・休み・スキルの公開・継承・恐怖・神官を追加
  // v1.7.3:人数・休み・王のHP・2P対戦・武器の変更
  // v1.7.5:3on3ルールの整理案(ガトー承認)。「王を倒せば勝ち」「フェイズ」「控えも時間は進む」を柱に、短い文で。
  //   細かいことは後ろの「くわしく」の行(tt-rule-more)に
  function ttRules() {
    const n = ttsetup.size;
    return [
      ttVs() ? `1Pと2Pが、キャラ一覧から${n}人ずつと、それぞれの武器を選ぶ(1台を交代で使う。同じキャラを選んでもよい)` : `キャラ一覧から${n}人と、それぞれの武器を選ぶ。相手はコンピューターの${n}人`,
      `勝ち方:${n}人のうち1人が「王」(少し強い)。相手の王を倒したら勝ち、自分の王が倒れたら負け。相手の王がだれかは、終わるまで分からない`,
      "出し方:ラウンドごとに1人を選んで「決定」。相手も同時に選ぶ。一度戦ったキャラは、全員が戦い終わるまで出せない(フェイズ)。出せるのが1人なら、選ばずにそのまま戦う",
      "続くもの:HP・状態異常・下がった能力は、控えに戻ってもそのまま。化身ゲージや回復は、控えでも時間どおり進む",
      "見えるもの:相手の名前・職業・属性・調子(⤴→⤵)は最初から。武器・HP・スキル・補正・戦闘予測は、一度出てきたら。能力値と王は終わるまで秘密",
      "逆転:王がひとりになると、1人目に倒れた仲間の属性と、2人目に倒れた仲間の属性とスキルを受け継ぐ。神官がいると、フェイズが変わるたびに仲間のHPが15%回復",
      `${TB.MAX_ROUNDS}ラウンドで決着しないときは、チームの残りHPの割合で判定`,
      { more: true, text: `くわしく:王はHP+${TB.KING.hp}(職業の上限まで)・体格以外+${TB.KING.stats}。スキルは対戦の前に全員ランダムで1つずつ(援軍も出る。援軍は倒れるまで代わりに戦う)。『恐怖』はチームのだれかが持てば相手の全員に。ポイズン・燃焼は3on3では4ラウンド(出たラウンドで数える)。先攻・後攻は選ぶ画面に出る。『エリート』は、はじめて出たときにクラスチェンジ。先に全員が戦ったチームは、生きているだれでも出せる` },
      { more: true, text: ttsetup.wchange ? "その他の設定:対戦中の武器の変更 ON(選ぶ画面で、出すキャラ(ベオク)の武器を変えられる)" : `その他の設定:人数(3on3/4on4)・対戦中の武器の変更(いまはOFF)` },
    ];
  }
  // v1.7.4:3on3でキャラを選ぶとき、能力値と武器が見えるように(ガトー指示:「ステータスが見れないと選出しずらい」)
  //   能力値は1行(ラグズは化身後。化身前は title に)。武器は選んだ武器の数値と効果(アーケードは持っている武器ぜんぶ)
  function ttStatsHtml(c, stats, weaponIds) {
    const s = stats || c.stats;
    const lz = c.race === "ラグズ" && c.statsHuman;
    const cells = DB.STAT_KEYS.map((k) => `<span>${DB.STAT_LABELS[k]}<b>${s[k]}</b></span>`).join("") + `<span>体格<b>${c.stats.con}</b></span>`;
    const human = lz ? DB.STAT_KEYS.map((k) => `${DB.STAT_LABELS[k]}${c.statsHuman[k]}`).join(" ") : "";
    const ws = (weaponIds || []).map((id) => UI.charWeapon(c, id)).filter(Boolean).map((w) => `<div class="weapon-line tt-wline">${UI.weaponLine(w)}</div>`).join("");
    return `<div class="tt-stats"${lz ? ` title="化身前:${UI.esc(human)}"` : ""}>${lz ? "<em>化身後</em>" : ""}${cells}</div>${ws}`;
  }
  function renderTTSetup() {
    const chars = eligibleChars();
    const N = ttsetup.size;
    if (!ttVs()) { ttsetup.stage = 1; ttsetup.p1 = null; }
    ttsetup.picks = ttsetup.picks.filter((id) => chars.some((c) => c.id === id)).slice(0, N);
    $$("#tt-foe .bo-btn").forEach((b) => b.classList.toggle("on", b.dataset.v === ttsetup.foe));
    $$("#tt-size .bo-btn").forEach((b) => b.classList.toggle("on", Number(b.dataset.v) === N));
    $$("#tt-wchange .bo-btn").forEach((b) => b.classList.toggle("on", (b.dataset.v === "on") === ttsetup.wchange));
    // v1.7.5:「その他の設定」(人数・武器変更)は閉じていても、いまの設定が見出しに出る
    $("#tt-moreopts-now").textContent = `${N}on${N} ・ 武器変更${ttsetup.wchange ? "ON" : "OFF"}`;
    // 2Pがチームを選んでいる間は、設定を変えない(1Pの選んだ人数のまま)
    $$("#tt-foe .bo-btn, #tt-size .bo-btn, #tt-wchange .bo-btn").forEach((b) => { b.disabled = ttsetup.stage === 2; });
    const others = chars.length - ttsetup.picks.length;
    $("#tt-foe-note").textContent = ttVs()
      ? "2P対戦:1台のスマホ・iPadを交代で使います。選ぶときは「交代」の画面が出るので、相手に画面を見せないで渡してください。"
      : ttsetup.foe === "new"
        ? `相手は、ランダムに生まれた${N}人です(キャラ一覧には入りません)。`
        : `相手は、キャラ一覧から自分のチーム以外の${N}人をランダムに選びます。${others < N && ttsetup.picks.length === N ? "足りない分は、新しく生まれたキャラです。" : ""}`;
    $("#tt-rules").innerHTML = ttRules().map((t) => (typeof t === "string" ? `<li>${UI.esc(t)}</li>` : `<li class="tt-rule-more">${UI.esc(t.text)}</li>`)).join("");
    $("#tt-chars").innerHTML = chars.map((c) => {
      const n = ttsetup.picks.indexOf(c.id);
      return `<li data-id="${UI.esc(c.id)}" class="${n >= 0 ? "picked" : ""}" tabindex="0" role="checkbox" aria-checked="${n >= 0}">
        ${UI.charIcon(c, "small")}<div class="li-text"><div class="li-name">${UI.esc(c.name)}${UI.genderMark(c)}</div><div class="li-sub">${UI.esc(c.className)}</div></div>${n >= 0 ? `<b class="ts-no">${n + 1}</b>` : ""}</li>`;
    }).join("");
    const who = ttVs() ? (ttsetup.stage === 2 ? "2P" : "1P") : "";
    $("#tt-picked").innerHTML = `${who ? `<em class="tt-who">${who}</em>` : ""}選んだキャラ <b>${ttsetup.picks.length}</b> / ${N}人`;
    $("#tt-team").innerHTML = `<p class="side-label">${who ? `${who}の` : "自分の"}チーム<small>武器を選べます</small></p>` + Array.from({ length: N }, (_, i) => {
      const c = ttsetup.picks[i] && S.find(ttsetup.picks[i]);
      if (!c) return `<div class="tt-slot empty"><b class="ts-no">${i + 1}</b><span class="muted">キャラを選んでください</span></div>`;
      const w = c.weapons.includes(ttsetup.weapons[c.id]) ? ttsetup.weapons[c.id] : c.weapons[0];
      const opts = c.weapons.map((id) => { const x = UI.charWeapon(c, id); return x ? `<option value="${UI.esc(id)}" ${id === w ? "selected" : ""}>${UI.esc(x.name)}(威力${x.might}・命中${x.hit}・必殺${x.crit}・重さ${x.weight})</option>` : ""; }).join("");
      return `<div class="tt-slot"><b class="ts-no">${i + 1}</b>${UI.charIcon(c, "small")}<div class="tt-slot-body"><div class="li-name">${UI.esc(c.name)}${UI.genderMark(c)}<small>${UI.esc(c.className)}</small>${UI.elementBadge ? UI.elementBadge(c.element) : ""}</div>
        <select class="tt-weapon" data-id="${UI.esc(c.id)}" ${c.weapons.length < 2 ? "disabled" : ""} aria-label="${UI.esc(c.name)}の武器">${opts}</select>${ttStatsHtml(c, null, [w])}</div></div>`;
    }).join("");
    const ok = ttsetup.picks.length === N;
    $("#tt-start").disabled = !ok;
    $("#tt-start").textContent = ttVs() && ttsetup.stage === 1 ? "2Pに交代" : `${N}on${N}開始`;
    $("#tt-random").disabled = ok || chars.length < N;
    $("#tt-start-note").textContent = !ok ? `あと${N - ttsetup.picks.length}人選んでください。${chars.length < N ? `(キャラが${N}人以上必要です)` : ""}`
      : ttVs() && ttsetup.stage === 1 ? "次は2Pがチームを選びます。2Pに渡す前に、画面が隠れます。" : "スキルは対戦の前にランダムで決まります。";
    $("#ttsetup").classList.toggle("p2", ttsetup.stage === 2);
    $("#screen-ttsetup .screen-title").textContent = ttsetup.stage === 2 ? "チーム戦(3on3)の準備(2Pのチーム)" : ttVs() ? "チーム戦(3on3)の準備(1Pのチーム)" : "チーム戦(3on3)の準備";
    pkRefresh(); // v1.8.4
  }
  function toggleTT(id) {
    const i = ttsetup.picks.indexOf(id);
    if (i >= 0) ttsetup.picks.splice(i, 1);
    else if (ttsetup.picks.length < ttsetup.size) ttsetup.picks.push(id);
    renderTTSetup();
  }
  $("#tt-chars").addEventListener("click", (e) => { const li = e.target.closest("li[data-id]"); if (li) toggleTT(li.dataset.id); });
  $("#tt-chars").addEventListener("keydown", (e) => {
    const li = e.target.closest("li[data-id]");
    if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggleTT(li.dataset.id); }
  });
  $("#tt-foe").addEventListener("click", (e) => { const b = e.target.closest(".bo-btn"); if (b && !b.disabled) { ttsetup.foe = b.dataset.v; saveTTOpts(); renderTTSetup(); } });
  $("#tt-size").addEventListener("click", (e) => { const b = e.target.closest(".bo-btn"); if (b && !b.disabled) { ttsetup.size = Number(b.dataset.v); saveTTOpts(); renderTTSetup(); } });
  $("#tt-wchange").addEventListener("click", (e) => { const b = e.target.closest(".bo-btn"); if (b && !b.disabled) { ttsetup.wchange = b.dataset.v === "on"; saveTTOpts(); renderTTSetup(); } });
  $("#tt-team").addEventListener("change", (e) => { if (e.target.classList.contains("tt-weapon")) { ttsetup.weapons[e.target.dataset.id] = e.target.value; renderTTSetup(); } });
  $("#tt-random").addEventListener("click", () => {
    const rest = eligibleChars().filter((c) => !ttsetup.picks.includes(c.id));
    while (ttsetup.picks.length < ttsetup.size && rest.length) ttsetup.picks.push(rest.splice(battleRng.int(0, rest.length - 1), 1)[0].id);
    renderTTSetup();
  });
  $("#tt-clear").addEventListener("click", () => { ttsetup.picks = []; renderTTSetup(); });
  $("#tt-more").addEventListener("click", () => {
    const open = !$("#ttsetup").classList.contains("explain-open");
    $("#ttsetup").classList.toggle("explain-open", open);
    $("#tt-more").setAttribute("aria-expanded", open ? "true" : "false");
  });
  // v1.7.3:2P対戦は、1Pが選んだら幕を出して2Pに交代 → 2Pが選んだら開始
  $("#tt-start").addEventListener("click", async () => {
    if (ttVs() && ttsetup.stage === 1) {
      const chars = ttsetup.picks.map((id) => S.find(id)).filter(Boolean);
      if (chars.length !== ttsetup.size) return;
      ttsetup.p1 = { picks: ttsetup.picks.slice(), weapons: chars.map((c) => (c.weapons.includes(ttsetup.weapons[c.id]) ? ttsetup.weapons[c.id] : c.weapons[0])) };
      ttsetup.picks = [];
      ttsetup.stage = 2;
      renderTTSetup();
      window.scrollTo(0, 0);
      await ttCover("2Pの番", "1Pのチームが決まりました。画面を2Pに渡してください", "2Pがチームを選ぶ");
      return;
    }
    ttStart();
  });
  $("#btn-tt-again").addEventListener("click", () => {
    const cfg = battle.ttCfg;
    if (cfg && cfg.versus) ttStart({ ...cfg, opts: { foeWeapons: cfg.opts.foeWeapons } });
    else ttStart();
  });
  $("#btn-tt-setup").addEventListener("click", () => { ttsetup.stage = 1; ttsetup.p1 = null; goto("ttsetup"); });

  // v1.7.3:交代の幕(2P対戦)。ボタンを押すまで、うしろの画面は見えない
  function ttCover(title, sub, btn) {
    $("#tt-cover-title").textContent = title;
    $("#tt-cover-sub").textContent = sub;
    $("#tt-cover-btn").textContent = btn;
    $("#tt-cover").hidden = false;
    $("#tt-cover-btn").focus();
    return new Promise((resolve) => {
      ttCoverResolve = (ok) => { ttCoverResolve = null; $("#tt-cover").hidden = true; resolve(ok); };
    });
  }
  $("#tt-cover-btn").addEventListener("click", () => { if (ttCoverResolve) ttCoverResolve(true); });

  // ---- 画面の部品 ----
  // ttView:いま画面を見ている人。"left"(1P。コンピューター戦はずっと)/"right"(2P)/null(2P対戦で2人で見ている)
  let ttView = "left";
  const ttStatus = (u) => [u.status && u.status.name, u.sleep && "睡眠", u.paralysis && "麻痺", u.confusion && "混乱", u.silence && "沈黙"].filter(Boolean).join("・") || null;
  const ttKnown = (st, side, i, view = ttView) => side === view || !!st.seen[side][i];
  const ttPct = (u) => Math.max(0, Math.round((u.hp / Math.max(1, u.maxHp)) * 100));
  const ttSideName = (st, side) => (st.versus ? (side === "left" ? "1P" : "2P") : side === "left" ? "1P" : "相手");
  // v1.7.1:王の印(自分の王はいつも、相手の王は終わってから)
  const ttIsKing = (st, side, i, view = ttView) => st.king && st.king[side] === i && (side === view || st.done);
  const ttKingTitle = () => `王:HP+${TB.KING.hp}(職業の上限まで)・体格以外の能力値+${TB.KING.stats}。王が倒れたらチームの負け`;
  const ttKingTag = (st, side, i, view = ttView) => (ttIsKing(st, side, i, view) ? `<b class="tt-king" title="${ttKingTitle()}">王</b>` : "");
  // 相手から見た武器(出てきたときの武器。対戦中に変えても、次に出るまでは前の武器)
  const ttWeaponName = (st, side, i, view = ttView) => (side === view || !st.seenWeapon || !st.seenWeapon[side][i] ? st.team[side][i].weapon.name : st.seenWeapon[side][i]);
  // 上の帯:チームの3人(相手はまだ出ていないキャラは「？」)。2P対戦は2人で見るので、どちらも出てきたキャラだけ
  function ttRenderStrip(st, picks) {
    const view = st.versus ? null : "left";
    const html = (side) => st.team[side].map((u, i) => {
      const known = ttKnown(st, side, i, view) || (picks && picks[side] === i);
      const dead = u.hp <= 0, on = (picks ? picks[side] : st.active[side]) === i;
      const icon = known ? UI.charIcon(u.char, "small", { noWeapon: true }) : '<div class="char-icon small tt-q">？</div>';
      const king = ttIsKing(st, side, i, view) ? '<b class="tt-crown" aria-label="王">王</b>' : "";
      return `<div class="tt-mini${dead ? " dead" : ""}${on ? " on" : ""}" title="${UI.esc(u.name)}${known ? "" : "(まだ出ていない)"}${ttIsKing(st, side, i, view) ? "(王)" : ""}">${icon}${king}${dead ? "" : UI.bioArrow(u.bio)}<span class="tt-mhp"><i style="width:${known ? ttPct(u) : 100}%"></i></span></div>`;
    }).join("");
    $("#tt-strip").innerHTML = `<div class="tt-side" data-side="left"><small>1P</small>${html("left")}</div><div class="tt-side" data-side="right">${html("right")}<small>${ttSideName(st, "right")}</small></div>`;
  }
  // 選ぶ画面のカード。v1.7.1:属性・職業は最初から見える(相手のまだ出ていないキャラも)。
  //   自分のキャラは選ぶ(決定ボタンで決まる)、相手のキャラは選ぶと戦闘予測が出る
  // v1.7.3:相手の名前も最初から見える。回復したキャラは回復の演出(v1.7.4:休み → フェイズの「出撃済み」)
  let ttSel = { left: null, right: null };
  let ttHealLive = false;
  function ttCardHtml(st, side, i, pickable) {
    const u = st.team[side][i];
    const dead = u.hp <= 0;
    const mine = side === ttView;
    // v1.7.4:フェイズ。このフェイズにもう戦ったキャラは「出撃済み」(相手のキャラも)
    const rest = pickable && !dead && TB.isUsed(st, side, i);
    const sel = pickable && ttSel[side] === i;
    // v1.7.2:受け継いだ属性は2つ並べる。バイオリズムは全員に矢印で(⤴好調・→普通・⤵不調)
    const elem = UI.elementBadges(u.char);
    const bio = UI.bioArrow(u.bio);
    const restTag = rest ? '<span class="tt-rest" title="このフェイズはもう戦った。お互いの全員が戦うと次のフェイズで、また出せる">出撃済み</span>' : "";
    const attrs = pickable ? ` type="button" data-side="${side}" data-i="${i}"${dead || (mine && rest) ? " disabled" : ""} aria-pressed="${sel}"` : "";
    const tag = pickable ? "button" : "div";
    if (!ttKnown(st, side, i)) {
      return `<${tag} class="tt-card unknown${sel ? " sel" : ""}${rest ? " rest" : ""}"${attrs}><div class="char-icon small tt-q">？</div><div class="tt-c-body"><b>${UI.esc(u.name)}${bio}</b><small>${UI.esc(u.className)}</small>
        <span class="tt-c-skill">${elem}<span class="tt-unseen">まだ出ていない</span></span></div>${restTag}</${tag}>`;
    }
    const names = TB.skillsOf(u);
    const skill = mine || st.skillSeen[side][i] ? (names.map((n) => UI.skillChip(n, false)).join("") || '<span class="muted">スキルなし</span>') : hiddenSkillChip;
    const gauge = u.laguz ? `<span class="tt-gauge${u.laguz.transformed ? " on" : ""}">${u.laguz.transformed ? "化身中" : "化身前"} ${u.laguz.gauge}</span>` : "";
    const stat = ttStatus(u) ? `<span class="tt-st">${UI.esc(ttStatus(u))}</span>` : "";
    // v1.7.4:援軍が残っていれば、次に出たときも援軍が戦う
    const al = u.allyState && u.allyState.hp > 0 ? u.allyState : null;
    const ally = al && !dead ? `<span class="tt-ally" title="次に出たときも、援軍が代わりに戦う">援軍 ${UI.esc(al.className)} HP${al.hp}/${al.maxHp}</span>` : "";
    // v1.7.3:前のラウンドの終わり(神官・回復スキル)に回復したキャラは、HPのバーが伸びる演出(ttHealAnimate)
    const hl = ttHealLive && !dead && battle.ttHeal && battle.ttHeal[side] && battle.ttHeal[side][i];
    const pct = ttPct(u);
    const from = hl ? Math.max(0, Math.round(((u.hp - hl.amount) / Math.max(1, u.maxHp)) * 100)) : pct;
    const healPop = hl ? `<span class="tt-heal-pop" aria-label="HP${hl.amount}回復"><small>${UI.esc(hl.src)}</small>+${hl.amount}</span>` : "";
    const inner = `${UI.charIcon(u.char, "small", { noWeapon: true })}<div class="tt-c-body"><b>${ttKingTag(st, side, i)}${UI.esc(u.name)}${bio}</b><small>${elem}${UI.esc(u.className)} ・ ${UI.esc(ttWeaponName(st, side, i))}</small>
      <span class="tt-hp"><span class="tt-hpbar"><i style="width:${from}%"${hl ? ` data-to="${pct}"` : ""}></i></span><em>${Math.max(0, u.hp)}/${u.maxHp}</em></span>
      <span class="tt-c-skill">${skill}${gauge}${stat}${ally}</span>${!dead ? ttBonusHtml(u, mine) : ""}</div>${dead ? '<span class="tt-ko">撃破</span>' : restTag}${healPop}`;
    const cls = `tt-card${dead ? " dead" : ""}${st.active[side] === i ? " last" : ""}${sel ? " sel" : ""}${rest ? " rest" : ""}${hl ? " tt-healed" : ""}`;
    return `<${tag} class="${cls}"${attrs}>${inner}</${tag}>`;
  }
  // v1.7.3:回復の演出(HPのバーを、回復する前から今の長さへ伸ばす)。1ラウンドに1回だけ(選ぶ人ごと)
  function ttHealAnimate() {
    const bars = $$("#tt-pick .tt-hpbar i[data-to]");
    if (!bars.length) return;
    requestAnimationFrame(() => requestAnimationFrame(() => bars.forEach((b) => { b.style.width = b.dataset.to + "%"; })));
  }
  // v1.7.2:自分のキャラに付いている補正(属性・バイオリズム・武器・兵種・下がった能力・受け継いだ属性)。
  //   相手によって変わる分(3すくみ・属性の不利・相手のスキル)は入れない。±0以外だけ
  // v1.7.5:相手のキャラ(出てきたキャラ)にも出す。王の分は、自分のキャラだけ足す(相手の王は分からないので入れない)
  //   王:体格以外+s → 攻撃+s・防御+s・命中+3s(技×2+幸運)・回避+3s(速さ×2+幸運)・必殺(技÷2の増えた分)
  function ttKingBonus(u) {
    const s = TB.KING.stats, skl = u.stats.skl;
    return { attack: s, defense: s, hit: s * 3, avoid: s * 3, crit: Math.floor(skl / 2) - Math.floor((skl - s) / 2) };
  }
  function ttBonusHtml(u, mine = true) {
    // 比べる相手:同じ武器・属性なし・スキルなし(鳴動は相手の体格しだいなので入れない)
    const plain = { ...u, char: { ...u.char, element: null, element2: null, element3: null, element4: null }, skill: null, extraSkills: [], weapon: { ...u.weapon, weaponSkill: null, weaponSkills: [], foeHitDown: 0 }, teamFear: false,
      laguz: null, stats: { ...u.stats, con: 999 }, debuff: {}, buff: {} };
    const b = { ...B.bonusSummary(u, plain) };
    const king = mine && u.king;
    if (king) { const k = ttKingBonus(u); for (const key of Object.keys(k)) b[key] = (b[key] || 0) + k[key]; }
    const parts = [["攻撃", b.attack], ["防御", b.defense], ["命中", b.hit], ["回避", b.avoid], ["必殺", b.crit]].filter(([, v]) => v);
    const body = parts.map(([k, v]) => `<span class="${v > 0 ? "up" : "down"}">${k}<b>${UI.bonusText(v)}</b></span>`).join("") || '<span class="muted">なし</span>';
    const title = mine ? `付いている補正(属性・バイオリズム・武器など${king ? "・王" : ""}。3すくみ・相手のスキルは入らない)` : "相手に付いている補正(属性・バイオリズム・武器など。王の分は入らない。3すくみ・こちらのスキルは入らない)";
    return `<span class="tt-bonus" title="${title}"><em>補正</em>${body}</span>`;
  }
  // v1.7.3:このラウンドの先攻・後攻(選ぶ人から見て)。選んだ2人に先攻の武器・待ち伏せがあると変わる
  function ttOrderHtml(st) {
    const me = ttView, foe = me === "left" ? "right" : "left";
    const base = TB.nextFirst(st);
    const word = (side) => (side === me ? "あなたのチームが先攻" : "相手が先攻");
    // v1.7.4:いまのフェイズ(お互いの全員が戦うと次のフェイズ)
    let html = `<span class="tt-phase" title="1度戦ったキャラは、お互いの全員が戦うまで出せない">PHASE ${st.phase || 1}</span><span class="tt-order-tag ${base.side === me ? "first" : "second"}">${base.side === me ? "先攻" : "後攻"}</span>ROUND ${st.round + 1}は<b>${word(base.side)}</b>`;
    if (ttSel[me] != null && ttSel[foe] != null) {
      const p = TB.nextFirst(st, { [me]: ttSel[me], [foe]: ttSel[foe] });
      if (p.random) html += `<small>(この組み合わせは、両方に先攻の効果があるのでランダム)</small>`;
      else if (p.fixed && p.side !== base.side) html += `<small>(この組み合わせは${UI.esc(p.reason.replace(/[()]/g, ""))}で${p.side === me ? "あなたが先攻" : "相手が先攻"})</small>`;
    }
    return html;
  }
  // v1.7.1:選んだ自分のキャラと相手のキャラが戦ったときの戦闘予測(いまのHP・化身・下がった能力のまま)
  // v1.7.2:まだ戦っていない(出てきていない)相手の戦闘予測は見えない
  function ttFcHtml(st) {
    const me = ttView, foe = me === "left" ? "right" : "left";
    const l = ttSel[me], r = ttSel[foe];
    if (l == null || r == null) return `<p class="tt-fc-empty">${l == null ? "出すキャラを選んでください。" : ""}一度戦った相手のキャラを選ぶと、戦闘予測が出ます</p>`;
    if (!ttKnown(st, foe, r)) return `<p class="tt-fc-empty">まだ戦っていない相手の戦闘予測は見えません</p>`;
    // v1.7.4:援軍が残っていれば、戦うのは援軍
    const L = TB.fighterOf(st.team[me][l]), R = TB.fighterOf(st.team[foe][r]);
    const f = B.forecast(L, R);
    const form = (u) => (u.laguz ? `<span class="tt-gauge${u.laguz.transformed ? " on" : ""}">${u.laguz.transformed ? "化身中" : "化身前"}</span>` : "");
    const side = (u, c, name, hp) => `<div class="tt-fc-side"><p class="tt-fc-name"><b>${name}</b><small>HP ${hp}</small>${form(u)}</p><div class="mini-fc">${miniFcHtml(c)}</div></div>`;
    return `<p class="tt-fc-title">戦闘予測</p><div class="tt-fc-body">${side(L, f.left, UI.esc(L.name), `${L.hp}/${L.maxHp}`)}<b class="tt-fc-vs">VS</b>${side(R, f.right, UI.esc(R.name), `${R.hp}/${R.maxHp}`)}</div>`;
  }
  // v1.7.3:武器の変更(設定がONのとき。選んだ自分のキャラがベオクで、武器が2つ以上)
  function ttWeaponHtml(st) {
    const me = ttView, i = ttSel[me];
    if (!st.wchange || i == null) return "";
    const u = st.team[me][i];
    if (u.laguz || u.char.weapons.length < 2) return `<p class="tt-wc-note muted">${u.laguz ? "ラグズは武器を変えられません" : "武器は1つだけです"}</p>`;
    const cur = u.equip ? u.equip.id : u.weapon.id;
    const opts = u.char.weapons.map((id) => { const x = UI.charWeapon(u.char, id); return x ? `<option value="${UI.esc(id)}" ${id === cur ? "selected" : ""}>${UI.esc(x.name)}(威力${x.might}・命中${x.hit}・必殺${x.crit}・重さ${x.weight})</option>` : ""; }).join("");
    return `<label class="tt-wc"><span>${UI.esc(u.name)}の武器</span><select id="tt-wc-select" class="tt-weapon" aria-label="${UI.esc(u.name)}の武器を変える">${opts}</select>${u.broken ? '<small class="tt-st">壊れている</small>' : ""}</label>`;
  }
  function ttRenderPick(st, title, sub, pickable = true) {
    const me = ttView, foe = me === "left" ? "right" : "left";
    $("#tt-pick-title").textContent = title;
    $("#tt-pick-sub").textContent = sub;
    const n4 = Math.max(st.team.left.length, st.team.right.length) > 3;
    $("#tt-pick-mine").classList.toggle("n4", n4);
    $("#tt-pick-foe").classList.toggle("n4", n4);
    $("#tt-pick-mine").innerHTML = st.team[me].map((u, i) => ttCardHtml(st, me, i, pickable)).join("");
    $("#tt-pick-foe").innerHTML = st.team[foe].map((u, i) => ttCardHtml(st, foe, i, pickable)).join("");
    $("#tt-pick-mine").dataset.label = st.versus ? `${ttSideName(st, me)}(あなた)` : "";
    $("#tt-pick-foe").dataset.label = st.versus ? ttSideName(st, foe) : "";
    $("#tt-fc").hidden = !pickable;
    $("#tt-decide").hidden = !pickable;
    $("#tt-order").hidden = !pickable;
    $("#tt-wc-box").hidden = !pickable || !st.wchange;
    $("#tt-skipall").hidden = !pickable;
    if (pickable) {
      $("#tt-order").innerHTML = ttOrderHtml(st);
      $("#tt-fc").innerHTML = ttFcHtml(st);
      $("#tt-wc-box").innerHTML = ttWeaponHtml(st);
      const ok = ttSel[me] != null && TB.allowed(st, me).includes(ttSel[me]);
      $("#tt-decide").disabled = !ok;
      $("#tt-decide").textContent = ok ? `決定(${st.team[me][ttSel[me]].name})` : "決定";
    }
  }
  // 自分の出すキャラ(1人しか出せない・結果まで飛ばす のときは選ばない)
  // v1.7.3:side = 選ぶ側(2P対戦では "right" も)。前のラウンドの回復は、選ぶ画面を開いたときに演出
  function ttMyPick(st, token, side = "left") {
    const mine = TB.allowed(st, side);
    if (battle.skip) return Promise.resolve(ttAutoPick(st, side));
    // v1.7.5:出せるキャラが1人だけなら、選ぶ画面を出さずにそのまま戦う(2P対戦・回復の演出があるときも)
    if (mine.length === 1) return Promise.resolve(mine[0]);
    ttView = side;
    // v1.7.4:最初から自分のキャラ(出せるいちばん左)と相手のキャラにカーソルを合わせ、戦闘予測も出しておく。
    //   相手は、戦闘予測が見られる(一度出てきた)・このフェイズに出てこられる いちばん左のキャラ。いなければ、いちばん左の倒れていないキャラ
    const foeSide = side === "left" ? "right" : "left";
    const foeAlive = st.team[foeSide].map((u, i) => i).filter((i) => st.team[foeSide][i].hp > 0);
    const foeOk = TB.allowed(st, foeSide);
    const foeSeen = foeAlive.filter((i) => ttKnown(st, foeSide, i, side));
    const foeFirst = foeSeen.find((i) => foeOk.includes(i)) ?? foeSeen[0] ?? foeOk[0] ?? foeAlive[0];
    ttSel = { left: null, right: null };
    ttLastTap = null; // v1.8.2
    ttSel[side] = mine[0];
    ttSel[foeSide] = foeFirst == null ? null : foeFirst;
    const who = st.versus ? `${ttSideName(st, side)}が` : "";
    const sub = st.round ? "相手も同時に選びます。戦ったキャラは、お互いの全員が戦うまで出撃済み(フェイズ)。一度戦った相手を選ぶと戦闘予測" : "相手も同時に選びます。戦闘予測は、一度戦った相手だけ見られます";
    const render = () => ttRenderPick(st, `ROUND ${st.round + 1} ・ ${who}出すキャラを選ぶ`, sub);
    ttHealLive = true; // 回復の演出は、選ぶ画面を開いたときの1回だけ(カードを選んで描き直すときは出さない)
    render();
    ttHealLive = false;
    ttHealAnimate();
    $("#tt-pick").hidden = false;
    $("#tt-auto").hidden = false;
    $(".tt-box", $("#tt-pick")).scrollTop = 0;
    $("#tt-pick").scrollTop = 0;
    return new Promise((resolve) => {
      ttPickResolve = (i) => { ttPickResolve = null; ttPickRender = null; $("#tt-pick").hidden = true; resolve(token === battle.token ? i : null); };
      ttPickRender = render;
    });
  }
  // おまかせ(コンピューターと同じ選び方)。武器の変更がONなら、武器もコンピューターが選ぶ
  function ttAutoPick(st, side) {
    const i = TB.cpuPick(st, side, battleRng);
    if (st.wchange) { const w = TB.cpuWeapon(st, side, i); if (w) TB.changeWeapon(st.team[side][i], w); }
    return i;
  }
  let ttPickRender = null;
  let ttLastTap = null; // v1.8.2:ダブルタップの判定(最後に押したカードと時刻)
  $("#tt-pick").addEventListener("click", (e) => {
    if (!ttPickResolve || !battle.team) return;
    const st = battle.team;
    const me = ttView, foe = me === "left" ? "right" : "left";
    const b = e.target.closest("button.tt-card[data-i]");
    if (b && !b.disabled) {
      const side = b.dataset.side, i = Number(b.dataset.i);
      // v1.8.2:相手のキャラをもう一度押しても、カーソル(戦闘予測)を外さない(前は外れていた)
      ttSel[side] = i;
      // v1.8.2:自分のキャラをダブルタップ(すばやく2回押す)すると、そのキャラを出す(「決定」と同じ)
      const now = Date.now(), lt = ttLastTap;
      ttLastTap = { side, i, t: now };
      if (side === me && lt && lt.side === side && lt.i === i && now - lt.t < 450 && TB.allowed(st, me).includes(i)) {
        ttLastTap = null;
        ttPickResolve(i);
        return;
      }
      // v1.7.2:自分のキャラを選んだら、相手のいちばん左の(倒れていない)キャラに自動でカーソルを合わせる
      if (side === me && ttSel[foe] == null) {
        const first = st.team[foe].findIndex((u) => u.hp > 0);
        if (first >= 0) ttSel[foe] = first;
      }
      if (ttPickRender) ttPickRender();
      return;
    }
    if (e.target.closest("#tt-decide")) {
      if (ttSel[me] != null && TB.allowed(st, me).includes(ttSel[me])) ttPickResolve(ttSel[me]);
    } else if (e.target.closest("#tt-auto")) ttPickResolve(ttAutoPick(st, me));
    else if (e.target.closest("#tt-skipall")) {
      // v1.7.3:結果まで飛ばす(ここから先は、両方ともおまかせで最後まで)
      battle.skip = true;
      ttPickResolve(ttAutoPick(st, me));
    }
  });
  // v1.7.3:武器の変更(選んだ自分のキャラの武器をすぐ変える。戦闘予測・補正も変わる)
  $("#tt-pick").addEventListener("change", (e) => {
    if (e.target.id !== "tt-wc-select" || !battle.team || !ttPickResolve) return;
    const st = battle.team, me = ttView, i = ttSel[me];
    if (i == null) return;
    if (TB.changeWeapon(st.team[me][i], e.target.value)) {
      st.weaponLog = st.weaponLog || [];
      st.weaponLog.push({ side: me, i, name: st.team[me][i].weapon.name });
    }
    if (ttPickRender) ttPickRender();
  });
  // 最初のスキル抽選(自分の3人だけ回して見せる。相手は分からない)
  async function ttSkillDraw(st, token) {
    ttView = "left";
    ttRenderPick(st, "スキル抽選", "6人ともランダムで1つずつ。相手のスキルは、発動するか一度戦うと分かります".replace("6人", `${st.team.left.length + st.team.right.length}人`), false);
    $("#tt-auto").hidden = true;
    $("#tt-pick").classList.add("drawing"); // 抽選の間は選べない
    $("#tt-pick").hidden = false;
    const chips = $$("#tt-pick-mine .tt-c-skill .skill-chip");
    if (battleOpts.rouletteFx && !battle.skip) {
      chips.forEach((c) => c.classList.add("spinning"));
      await spinTT(1500, () => chips.forEach((c, i) => { c.textContent = B.drawSkill(st.team.left[i], battleRng, TB.NO_SKILLS); }), token);
      chips.forEach((c, i) => { c.classList.remove("spinning"); c.textContent = st.team.left[i].skill; c.classList.toggle("rare", isRare(st.team.left[i].skill)); flash(c, "score-pop"); });
    }
    const ok = await wait(battle.skip ? 0 : 1300, token);
    $("#tt-pick").hidden = true;
    $("#tt-pick").classList.remove("drawing");
    return ok;
  }
  function spinTT(ms, onTick, token) {
    return new Promise((resolve) => {
      const start = performance.now();
      (function tick() {
        const t = performance.now() - start;
        if (t >= ms || battle.skip || token !== battle.token) return resolve();
        onTick();
        setTimeout(tick, 50 + (t / ms) * (t / ms) * 220);
      })();
    });
  }
  // 相手のスキルが発動したら、札を「？？？」から本当の名前に
  function ttRevealSkill(e) {
    const u = e.actor === "right" ? battle.R : null;
    if (!u || !u.hideSkill || e.skill !== u.skill) return;
    u.hideSkill = false;
    const el = fighterEl("right");
    $(".skills", el).innerHTML = skillCells(u);
    $(".skill-desc", el).innerHTML = skillDescHtml(u);
  }
  // ラウンドの前の2人を画面に出す
  function ttShowFighters(L, R) {
    battle.L = L; battle.R = R;
    battle.owner = {}; // v1.7.4:前のラウンドの援軍の記録は使わない
    renderFighters(B.forecast(L, R));
    for (const [side, u] of [["left", L], ["right", R]]) {
      $(".hp-max", fighterEl(side)).textContent = u.maxHp;
      setHp(side, u.hp); setStatus(side, ttStatus(u)); setRage(side, u.rageOn); setBroken(side, u.broken);
      // v1.7.3:前のラウンドまでにエリートでクラスチェンジしていれば、その職業を出す(見出しは元の職業のままだった)
      if (u.className !== u.char.className) {
        const c = $(".char-class", fighterEl(side));
        if (c) c.innerHTML = `${UI.esc(u.className)}<small class="lv1">Lv1</small>`;
        battle.cls[side] = u.className;
      }
    }
  }
  // v1.7.3:ラウンドのあいだに回復した分(控えの回復スキル・空の祝福、ラウンドの終わりの神官)。選ぶ画面で演出する
  //   hp0:ラウンドの前のHP・最大HP / shown:戦いの画面で最後に見せたHP(戦った2人)
  // v1.7.5:そのラウンドを援軍が戦ったまま終わったか(援軍が来て、自分に戻らなかった)
  function allyEnded(events, side) {
    const sw = events.filter((e) => e.type === "swap" && e.actor === side);
    return sw.length > 0 && !sw[sw.length - 1].back;
  }
  function ttHealsOf(st, hp0, picks, shown, res) {
    const out = { left: [], right: [] };
    let any = false;
    for (const side of ["left", "right"]) {
      st.team[side].forEach((u, i) => {
        if (u.hp <= 0) return;
        // v1.7.5:援軍が戦ったまま終わったときは、戦いの画面で最後に見せたHPは援軍のもの。呼んだキャラは控えと同じく、ラウンドの前のHPと比べる
        //   (前は援軍のHPと比べていたので、呼んだキャラが回復したように見えていた)
        const fought = picks[side] === i && !allyEnded(res.events, side);
        const was = fought ? shown[side] : hp0[side][i];
        const grow = u.maxHp - (fought ? shown.max[side] : hp0.max[side][i]); // 大器晩成などで最大HPが増えた分は回復に入れない
        const amount = u.hp - was - Math.max(0, grow);
        if (amount <= 0) return;
        const priest = res.heals.some((h) => h.side === side && h.i === i);
        const sk = TB.skillsOf(u).filter((n) => n === "回復" || n === "空の祝福");
        const src = priest && sk.length && !fought ? "回復" : priest ? "神官" : sk[0] || "回復";
        out[side][i] = { amount, src };
        any = true;
      });
    }
    return any ? out : null;
  }

  // ---- 3on3の始まりから終わりまで ----
  // cfg:なし = 3on3の準備画面から / { mine, weapons, foes, opts, arc:{ stage } } = v1.7.1 アーケードの3on3(スキルは決まっている)
  // v1.7.3:cfg.versus = 2P対戦(1台を交代で使う)。cfg.wchange = 対戦中の武器の変更
  async function ttStart(cfg = null) {
    if (!cfg) {
      const N = ttsetup.size;
      if (ttVs()) {
        const p1 = ttsetup.p1;
        const mine = p1 ? p1.picks.map((id) => S.find(id)).filter(Boolean) : [];
        const foes = ttsetup.picks.map((id) => S.find(id)).filter(Boolean);
        if (mine.length !== N || foes.length !== N) { ttsetup.stage = 1; ttsetup.p1 = null; goto("ttsetup"); return; }
        cfg = { mine, weapons: p1.weapons, foes, opts: { foeWeapons: foes.map((c) => (c.weapons.includes(ttsetup.weapons[c.id]) ? ttsetup.weapons[c.id] : c.weapons[0])) }, arc: null, versus: true, wchange: ttsetup.wchange };
        ttsetup.stage = 1; ttsetup.p1 = null; ttsetup.picks = p1.picks.slice();
      } else {
        const mine = ttsetup.picks.map((id) => S.find(id)).filter(Boolean);
        if (mine.length !== N) { goto("ttsetup"); return; }
        cfg = { mine, weapons: mine.map((c) => ttsetup.weapons[c.id] || c.weapons[0]), foes: TB.pickOpponents(eligibleChars(), ttsetup.picks, ttsetup.foe, battleRng, N), opts: {}, arc: null, wchange: ttsetup.wchange };
      }
    }
    const st = TB.create(cfg.mine, cfg.weapons, cfg.foes, battleRng, cfg.opts);
    st.versus = !!cfg.versus;
    st.wchange = !!cfg.wchange;
    // 2P対戦で同じキャラを選んだときは、2Pのほうに(2P)を付けて見分ける
    if (st.versus) for (const u of st.team.right) if (st.team.left.some((x) => x.name === u.name)) u.name += "(2P)";
    st.seenWeapon = { left: [], right: [] };
    tourMatch = null; arcMatch = null;
    goto("battle");
    bgRoll(); // v1.9.8:背景のランダムは3on3の1試合ごとに決める
    battle.team = st; battle.ttCfg = cfg; battle.tour = null; battle.arc = null; battle.owner = {}; battle.skip = false; battle.ttHeal = null;
    arcStatsSync(); // v1.8.2
    ttView = "left";
    const token = battle.token;
    $("#battle-log").innerHTML = "";
    $("#battle-result").hidden = true;
    $("#tt-topnext").hidden = true; // v1.7.4
    $("#btn-skip").disabled = false;
    $("#set-score").hidden = true;
    $("#round-label").textContent = "";
    $("#arena-fx").innerHTML = "";
    for (const side of ["left", "right"]) { const el = fighterEl(side); el.className = "fighter tt-empty"; el.innerHTML = '<p class="tt-wait">？</p>'; }
    $("#tt-strip").hidden = false;
    ttRenderStrip(st);
    logLine({ type: "match" }, "━━ PHASE 1 ━━");
    if (st.versus) logLine({ type: "match" }, `2P対戦(${st.team.left.length}on${st.team.right.length})。王はそれぞれの選ぶ画面で分かる。王が倒れたら負け`);
    else {
      const k = st.team.left[st.king.left];
      logLine({ type: "match" }, `王は${k.name}(HP+${k.kingHp}${k.kingHp < TB.KING.hp ? "・上限まで" : ""}・体格以外+${TB.KING.stats})。王が倒れたら負け`);
    }
    if (!cfg.arc && !st.versus && !(await ttSkillDraw(st, token))) return;
    const shown = { left: null, right: null };
    while (!st.done) {
      let picks;
      if (st.versus && !battle.skip) {
        // v1.7.3:2P対戦。幕 → 1Pが選ぶ → 幕 → 2Pが選ぶ
        // v1.7.5:出せるキャラが1人だけの側は、選ぶ画面(と交代の幕)を出さない
        const only = (side) => TB.allowed(st, side).length === 1;
        if (!only("left") && !(await ttCover("1Pの番", `ROUND ${st.round + 1}。2Pは画面を見ないでください`, "1Pが選ぶ"))) return;
        const a = await ttMyPick(st, token, "left");
        if (a == null || token !== battle.token) return;
        let b;
        if (battle.skip) b = ttAutoPick(st, "right");
        else {
          if (!only("right") && !(await ttCover("2Pの番", "画面を2Pに渡してください。1Pは画面を見ないでください", "2Pが選ぶ"))) return;
          b = await ttMyPick(st, token, "right");
        }
        if (b == null || token !== battle.token) return;
        picks = { left: a, right: b };
        ttView = null;
      } else {
        const myPick = await ttMyPick(st, token, "left");
        if (myPick == null || token !== battle.token) return;
        // v1.7.3:武器の変更がONなら、コンピューターも出すキャラの武器を選び直す
        const cp = st.versus ? ttAutoPick(st, "right") : TB.cpuPick(st, "right", battleRng);
        if (st.wchange && !st.versus) { const w = TB.cpuWeapon(st, "right", cp); if (w) TB.changeWeapon(st.team.right[cp], w); }
        picks = { left: myPick, right: cp };
      }
      // v1.7.2:ROUNDの始めに、戦う相手のスキルを見せる(前は発動するまで「？？？」)
      const hide = false;
      const roundNo = st.round + 1;
      ttRenderStrip(st, picks);
      const hp0 = { left: st.team.left.map((u) => u.hp), right: st.team.right.map((u) => u.hp), max: { left: st.team.left.map((u) => u.maxHp), right: st.team.right.map((u) => u.maxHp) } };
      const res = TB.playRound(st, picks, battleRng);
      for (const side of ["left", "right"]) st.seenWeapon[side][picks[side]] = res.before[side].weapon.name;
      res.before.right.hideSkill = hide;
      logLine({ type: "match" }, `━━ ROUND ${roundNo}:${res.before.left.name} VS ${res.before.right.name} ━━`);
      ttShowFighters(res.before.left, res.before.right);
      $("#round-label").innerHTML = `ROUND <b>${roundNo}</b>`;
      for (const side of st.versus ? ["left", "right"] : ["right"]) { const fs = TB.skillsOf(res.before[side]); logLine({ type: "skill" }, `${res.before[side].name}のスキル:${fs.length ? fs.map((n) => `『${n}』`).join("") : "なし"}`); }
      // 前のラウンドと違うキャラが出てきたら、入れ替わりの演出(ラウンド1は両方が登場)
      if (!battle.skip) {
        const fx = ["left", "right"].filter((side) => shown[side] !== picks[side]);
        for (const side of fx) {
          flash(fighterEl(side), "transform-fx");
          arenaFx(`<small>${shown[side] == null ? "登場" : "交代"}</small>${UI.esc(side === "left" ? battle.L.name : battle.R.name)}`, `fx-transform ${side}`, 1100);
          if (!(await wait(1100, token))) return;
        }
      }
      shown.left = picks.left; shown.right = picks.right;
      battle.events = res.events;
      battle.idx = 0;
      battle.swaps = []; // v2.0.8
      const last = await play(token, 0, false, roundNo > 1);
      if (!last || token !== battle.token) return;
      for (const side of res.ko) fighterEl(side).classList.add("tt-down");
      // v1.7.1:最後の1人が受け継ぐ・神官の回復
      // v1.7.5:1人目に倒れたキャラの属性と、2人目(最後)に倒れたキャラの属性とスキル
      for (const x of res.inherit) {
        const skills = x.skills.length ? `スキル${x.skills.map((n) => `『${n}』`).join("")}と` : "";
        const others = (x.gained || []).slice(0, -1).map((g) => `${g.name}の属性(${g.element})`).join("・");
        const all = [x.fromElement].concat(x.elements || []).filter(Boolean);
        logLine({ type: "skill" }, `${x.toName}は${others ? others + "と、" : ""}${x.fromName}の${skills}属性(${x.element})を受け継いだ!(属性は${all.join("+")}の${all.length}つに)`);
        if (!battle.skip) {
          arenaFx(`<small>継承</small>${UI.esc(x.toName)}`, `fx-transform ${x.side}`, 1300);
          if (!(await wait(1300, token))) return;
        }
      }
      const pubView = st.versus ? null : "left";
      for (const side of ["left", "right"]) {
        const hs = res.heals.filter((h) => h.side === side);
        if (hs.length) logLine({ type: "heal" }, `神官の癒し(${hs[0].priest}):${hs.map((h) => `${ttKnown(st, side, h.i, pubView) ? h.name : "？？？"} HP+${h.amount}`).join("・")}`);
      }
      // v1.7.3:回復した分は、次の選ぶ画面で演出する
      const ev = res.events.slice().reverse().find((e) => e.hp);
      const shownHp = { left: ev ? ev.hp.left : res.before.left.hp, right: ev ? ev.hp.right : res.before.right.hp, max: { left: ev && ev.maxHp ? ev.maxHp.left : res.before.left.maxHp, right: ev && ev.maxHp ? ev.maxHp.right : res.before.right.maxHp } };
      battle.ttHeal = st.done ? null : ttHealsOf(st, hp0, picks, shownHp, res);
      // v1.7.4:お互いの全員が戦ったら、次のフェイズ
      if (res.phase) {
        logLine({ type: "match" }, `━━ PHASE ${res.phase}:お互いの全員が戦ったので、また全員出せる ━━`);
        if (!battle.skip) arenaFx(`<small>NEXT</small>PHASE ${res.phase}`, "fx-match", 1200);
      }
      ttRenderStrip(st);
      if (!st.done && !(await wait(res.phase && !battle.skip ? 1300 : res.ko.length ? 900 : 500, token))) return;
    }
    ttFinish(st);
  }

  function ttFinish(st) {
    $("#btn-skip").disabled = true;
    endKo();
    $$(".fighter").forEach((f) => f.classList.remove("attacking"));
    ttView = st.versus ? null : "left";
    ttRenderStrip(st);
    const win = st.winner === "left";
    const pct = (side) => Math.round(TB.ratio(st, side) * 100);
    const left = TB.alive(st, "left").length, right = TB.alive(st, "right").length;
    const kingOf = (side) => st.team[side][st.king[side]].name;
    const why = st.judge ? `(判定:${st.endText}。残りHP ${pct("left")}% 対 ${pct("right")}%)`
      : st.kingKill ? (st.versus ? `(${win ? "2P" : "1P"}の王 ${kingOf(win ? "right" : "left")} を倒した)` : win ? `(相手の王 ${kingOf("right")} を倒した)` : `(王 ${kingOf("left")} が倒れた)`) : `(残り ${left} 対 ${right})`;
    const winName = st.versus ? (win ? "1P" : "2P") : win ? "1Pチーム" : "相手チーム";
    $("#result-text").textContent = `${st.versus ? `${winName}の勝利!` : win ? "1Pチームの勝利!" : "相手チームの勝利…"}${why}`;
    logLine({ type: "end" }, `${winName}の${st.judge ? "判定" : ""}勝利!(${st.round}ラウンド)`);
    // 終わったら、相手のチームを全部見せる(王も)。2P対戦は両方のチーム
    const rows = (side) => st.team[side].map((u, i) => {
      const s = u.stats;
      return `<li>${UI.charIcon(u.char, "small", { noWeapon: true })}<div><b>${ttKingTag(st, side, i)}${UI.esc(u.name)}</b><small>${UI.esc(u.className)} ・ ${UI.esc(u.weapon.name)}${u.char.generated ? " ・ 新しく生まれたキャラ" : ""}</small>
        <span class="tt-rv-skill">${TB.skillsOf(u).map((n) => UI.skillChip(n, false)).join("") || '<span class="muted">スキルなし</span>'}<span class="muted">HP${u.maxHp} 力${s.str} 魔力${s.mag} 技${s.skl} 速さ${s.spd} 幸運${s.lck} 守備${s.def} 魔防${s.res}</span></span></div>${u.hp <= 0 ? '<span class="tt-ko">撃破</span>' : ""}</li>`;
    }).join("");
    // v1.7.4:相手のチームの情報は、最初は閉じておく(押すと開く)
    const fold = (title, body) => `<details class="tt-rv-fold"><summary class="tt-rv-title">${title}<small>(押すと開く)</small></summary><ul class="tt-rv">${body}</ul></details>`;
    $("#tt-reveal").innerHTML = st.versus
      ? fold("1Pのチーム", rows("left")) + fold("2Pのチーム", rows("right"))
      : fold("相手のチーム", rows("right"));
    $("#btn-tt-again").textContent = st.versus ? "同じチームでもう一度(1Pと2P)" : "同じチームで次の相手と戦う";
    $$(".btn-rematch").forEach((b) => (b.hidden = true));
    $("#btn-back-prep").hidden = true;
    $("#tour-result").hidden = true;
    const cfg = battle.ttCfg || {};
    // v1.7.1:アーケードの3on3は、アーケードの結果(コンティニュー・次へ)
    if (cfg.arc) {
      $("#tt-result").hidden = true;
      $("#arc-result").hidden = false;
      $("#tt-arc-reveal").innerHTML = $("#tt-reveal").innerHTML;
      battle.arc = cfg.arc;
      const seq = arcFinished({ winner: st.winner });
      if (seq) {
        $("#battle-result").hidden = true;
        const token = battle.token;
        seq().then(() => { if (token === battle.token) { $("#battle-result").hidden = false; ttTopNext(st); } });
        return;
      }
      $("#battle-result").hidden = false;
      ttTopNext(st);
      return;
    }
    $("#tt-arc-reveal").innerHTML = "";
    $("#arc-result").hidden = true;
    $("#tt-result").hidden = false;
    $("#battle-result").hidden = false;
    ttTopNext(st);
  }
  // v1.7.4:相手のチームを倒したら(1Pの勝ち)、「次へ」を速度・結果まで飛ばすの上にも出す。押すと下の「次へ」と同じ
  //   アーケードの3on3:下の「次へ」(結果を見る)と同じ / 3on3:「同じチームで次の相手と戦う」と同じ。2P対戦は出さない
  function ttTopNext(st) {
    const box = $("#tt-topnext"), btn = $("#btn-tt-topnext");
    const arc = !$("#arc-result").hidden;
    const target = arc ? $("#btn-arc-next") : $("#btn-tt-again");
    box.hidden = st.versus || st.winner !== "left" || !target || target.hidden;
    if (box.hidden) return;
    btn.textContent = arc ? target.textContent : "次の相手と戦う";
    btn.onclick = () => target.click();
  }

  $("#btn-start").addEventListener("click", () => startBattle());
  $("#btn-skip").addEventListener("click", () => {
    battle.skip = true;
    if (BA) BA.flush(); // v1.8.0:戦闘アニメも最後まで進める
    $("#arena-fx").innerHTML = "";
    ougiEnd(); // v1.6.4
    endKo();
    if (battle.wake) battle.wake();
  });
  // v1.8.1:速度は ふつう → はやい → おそい の3つ。おそい = v1.8.0 の戦闘アニメの速さ(1秒に38コマ。ふつうは49コマ)。選んだ速度は覚えておく
  const SPEEDS = [{ v: 1, label: "ふつう" }, { v: 0.45, label: "はやい" }, { v: 54 / 38, label: "おそい" }]  // v1.8.2:ふつう 49→54コマ。おそいは v1.8.0 の38コマのまま;
  const SPEED_KEY = "arenaBattle.speed";
  function speedRender() {
    const sp = SPEEDS.find((x) => x.v === battle.speed) || SPEEDS[0];
    $("#btn-speed").textContent = `速度:${sp.label}`;
    if (BA) BA.setSpeed(battle.speed); // v1.8.0
  }
  try { let v = Number(global.localStorage.getItem(SPEED_KEY)); if (Math.abs(v - 49 / 38) < 1e-9) v = 54 / 38; /* v1.8.1 の おそい */ if (SPEEDS.some((x) => x.v === v)) battle.speed = v; } catch (e) { /* ふつうのまま */ }
  speedRender();
  $("#btn-speed").addEventListener("click", () => {
    const i = SPEEDS.findIndex((x) => x.v === battle.speed);
    battle.speed = SPEEDS[(i + 1) % SPEEDS.length].v;
    try { global.localStorage.setItem(SPEED_KEY, String(battle.speed)); } catch (e) { /* 保存できなくても動く */ }
    speedRender();
  });
  // もう一度:同じキャラ・武器で、バイオリズムと先攻は引き直し。スキルは引き直し or そのまま
  function rematch(keepSkills) {
    prep.left.bio = rollBio();
    prep.right.bio = rollBio();
    startBattle({ keepSkills, redraw: !keepSkills }); // v1.9.5:redraw = スキル選択ONでも引き直す
  }
  $("#btn-rematch").addEventListener("click", () => rematch(false));
  $("#btn-rematch-keep").addEventListener("click", () => rematch(true));


  // ================= v1.8.4:スマホ縦の「その場の能力値パネル」 =================
  // ガトー指示(最優先):「スマホ縦で、キャラ一覧・トーナメント・アーケードで、スクロールせずにキャラのステータスを常に確認しながら選択できるように」
  //   画面の下に能力値パネル(#pk-dock)を固定し、押したキャラの能力値と武器をその場で出す(別のページに移らない)。
  //   キャラの並びはスマホ縦では2列にして、多くのキャラが1画面に入るように。PC・横向きは今までどおり(パネルは出さない)
  //   出すキャラ:キャラ一覧=選んだキャラ / トーナメント・3on3の準備=最後に押したキャラ / アーケード=選んだキャラ(Lv1の能力値)
  var pkFocus = { tsetup: null, asetup: null, ttsetup: null, ko: null, apick: null };
  var pkView = "human"; // ラグズの表示(化身前/化身後)。属性の右のスイッチで切りかえる
  var PK_SCREENS = { list: "#char-list", tsetup: "#ts-chars", asetup: "#as-chars", ttsetup: "#tt-chars", ko: "#ko-body", apick: "#ap-chars" }; // v2.0.8:闘技場のキャラ選択も // v1.9.5:勝ち抜き戦の準備も
  function pkScreen() {
    const a = $(".screen.active");
    const name = a ? a.id.replace("screen-", "") : "";
    return PK_SCREENS[name] ? name : null;
  }
  // 押したキャラを覚える(それぞれの画面の「選ぶ」処理より先に)
  for (const [name, sel] of Object.entries(PK_SCREENS)) {
    $(sel).addEventListener("click", (e) => { const li = e.target.closest("li[data-id]"); if (li && name !== "list") pkFocus[name] = li.dataset.id; }, true);
  }
  // アーケードの始まり(Lv1)のキャラ
  function arcStartChar(c, ike) {
    const st = A_.create(c, { mode: ike ? "ike" : "normal", rng: global.Rng.createSeededRng("asetup") });
    return { ...A_.playerChar(st, ike ? A_.ikeChar(st) : c), arcadeLv: 1 };
  }
  function pkTarget(name) {
    const pickOrFirst = (focus, picks) => {
      const all = eligibleChars();
      const id = [focus, ...(picks || []).slice().reverse()].find((x) => x && all.some((c) => c.id === x));
      return id ? S.find(id) : all[0] || null;
    };
    if (name === "list") {
      const c = selectedId && S.find(selectedId);
      return c ? { char: c, note: "", list: true } : null;
    }
    if (name === "tsetup") {
      const c = pickOrFirst(pkFocus.tsetup, tsetup.picked);
      if (!c) return null;
      const n = tsetup.picked.indexOf(c.id);
      return { char: c, note: n >= 0 ? `<b>${n + 1}番目</b>に選択中` : "選んでいない" };
    }
    if (name === "ko") {
      if (loadKo()) return null; // v1.9.5:勝ち抜き戦の準備(キャラを選ぶ画面)だけ
      const c = pickOrFirst(pkFocus.ko, kosetup.picks);
      if (!c) return null;
      const n = kosetup.picks.indexOf(c.id);
      return { char: c, note: n >= 0 ? `<b>${KO.ORDER_NAMES[n]}</b>に選択中` : "選んでいない" };
    }
    if (name === "ttsetup") {
      const c = pickOrFirst(pkFocus.ttsetup, ttsetup.picks);
      if (!c) return null;
      const n = ttsetup.picks.indexOf(c.id);
      return { char: c, note: n >= 0 ? `<b>${n + 1}番目</b>に選択中` : "選んでいない" };
    }
    // v2.0.8:闘技場(1対1)のキャラ選択。押したキャラ(なければ選んでいる枠のキャラ)
    if (name === "apick") {
      const all = eligibleChars();
      const sideOf = (id) => ["left", "right"].filter((sd) => prep[sd] && !prep[sd].gen && prep[sd].charId === id);
      const f = pkFocus.apick && all.find((c) => c.id === pkFocus.apick);
      const c = f || (prep[apick.slot] && (prep[apick.slot].gen || all.find((x) => x.id === prep[apick.slot].charId))) || null;
      if (!c) return null;
      const sides = c.gen || (prep[apick.slot] && prep[apick.slot].gen === c) ? [apick.slot] : sideOf(c.id);
      return { char: c, note: sides.length ? `<b>${sides.map((sd) => (sd === "left" ? "1P" : "2P")).join("・")}</b>に選択中` : "選んでいない" };
    }
    if (name === "asetup") {
      if (asetup.mode === "ike") return { char: arcStartChar(A_.ikeChar(null), true), note: "アイクモード(Lv1)" };
      const team = asetup.mode === "team";
      const c = team ? pickOrFirst(pkFocus.asetup, asetup.picks) : (asetup.pick && S.find(asetup.pick)) || pickOrFirst(pkFocus.asetup, []);
      if (!c) return null;
      const n = team ? asetup.picks.indexOf(c.id) : c.id === asetup.pick ? 0 : -1;
      const note = team ? (n >= 0 ? `<b>${n + 1}番目</b>に選択中` : "選んでいない") : n >= 0 ? "<b>選択中</b>・始まりのLv1" : "始まりのLv1";
      return { char: arcStartChar(c, false), note };
    }
    return null;
  }
  function pkRefresh() {
    const dock = $("#pk-dock");
    if (!dock) return;
    const name = pkScreen();
    // v2.1.3:アイクモードの「記録」を見ているときは、下のパネル(Lv1のアイク)を出さない
    const t = name && !(name === "asetup" && asetup.mode === "ike" && asetup.ikeTab === "rec") && pkTarget(name);
    apPeekRender(name === "apick" ? t : null);
    document.body.classList.toggle("pk-on", !!t);
    if (!t) { dock.innerHTML = ""; dock.hidden = true; pkPad(); return; }
    dock.hidden = false;
    const actions = t.list ? `<div class="pk-actions">
        <button type="button" class="btn btn-small" id="pk-more">くわしく</button>
        <button type="button" class="btn btn-small btn-main" data-golist="arena" ${isBanned(t.char) ? "disabled" : ""}>闘技場(1対1)</button>
        <button type="button" class="btn btn-small btn-main" data-golist="arcade" ${isBanned(t.char) ? "disabled" : ""}>アーケード(1対1)</button></div>` : "";
    dock.innerHTML = UI.peekCard(t.char, { form: pkView, note: t.note, growth: growthView }) + actions;
    pkPad();
    global.requestAnimationFrame(pkPad);
  }
  // v2.1.6:闘技場のキャラ選択の右のパネル(iPad・PC。スマホ縦は CSS で隠して、下のパネルを使う)。ガトー指示
  let apHover = null;
  function apPeekRender(t) {
    const box = $("#ap-peek");
    if (!box) return;
    if (apHover) {
      const c = eligibleChars().find((x) => x.id === apHover);
      if (c) {
        const sides = ["left", "right"].filter((sd) => prep[sd] && !prep[sd].gen && prep[sd].charId === c.id);
        t = { char: c, note: sides.length ? `<b>${sides.map((sd) => (sd === "left" ? "1P" : "2P")).join("・")}</b>に選択中` : "選んでいない" };
      }
    }
    box.innerHTML = t ? UI.peekCard(t.char, { form: pkView, note: t.note, growth: growthView })
      : '<p class="muted ap-peek-empty">キャラを押すと、ここに能力値と武器が出ます</p>';
  }
  $("#ap-peek").addEventListener("change", (e) => {
    if (e.target.classList.contains("pk-growth-check")) { setGrowthView(e.target.checked); pkRefresh(); return; }
    if (!e.target.classList.contains("pk-form")) return;
    pkView = e.target.checked ? "transformed" : "human";
    pkRefresh();
  });
  // マウスでは、乗せたキャラを右に出す(押すと選ぶ。はなれると選んでいるキャラに戻る)
  $("#ap-chars").addEventListener("mouseover", (e) => {
    if (!global.matchMedia || !global.matchMedia("(hover: hover)").matches) return;
    const li = e.target.closest("li[data-id]");
    const id = li ? li.dataset.id : null;
    if (id && id !== apHover) { apHover = id; apPeekRender(pkTarget("apick")); }
  });
  $("#ap-chars").addEventListener("mouseleave", () => { if (apHover) { apHover = null; apPeekRender(pkTarget("apick")); } });
  // パネルの高さだけ、画面の下に余白をあける(一番下のキャラ・開始ボタンがパネルに隠れないように)
  function pkPad() {
    const dock = $("#pk-dock");
    const h = dock && !dock.hidden && getComputedStyle(dock).display !== "none" ? Math.ceil(dock.getBoundingClientRect().height) : 0;
    document.documentElement.style.setProperty("--pk-h", h + "px");
  }
  global.addEventListener("resize", () => { pkRefresh(); });
  $("#pk-dock").addEventListener("change", (e) => {
    if (e.target.classList.contains("pk-growth-check")) { setGrowthView(e.target.checked); pkRefresh(); return; } // v1.9.3
    if (!e.target.classList.contains("pk-form")) return;
    pkView = e.target.checked ? "transformed" : "human";
    pkRefresh();
  });
  $("#pk-dock").addEventListener("click", (e) => {
    if (e.target.closest("#pk-more")) { $("#screen-list").classList.add("pk-detail-open"); return; }
    const b = e.target.closest("[data-golist]");
    if (b) goFromList(b.dataset.golist, selectedId);
  });
  $("#char-detail").addEventListener("click", (e) => {
    if (e.target.closest(".pk-detail-close")) $("#screen-list").classList.remove("pk-detail-open");
  });

  // v1.8.4:キャラ一覧から、そのキャラで闘技場(1対1)・アーケード(1対1)へ(ガトー指示)
  function goFromList(where, id) {
    const c = id && S.find(id);
    if (!c || isBanned(c)) return;
    $("#screen-list").classList.remove("pk-detail-open");
    tourMatch = null; arcMatch = null;
    if (where === "arena") {
      const keepRight = prep.right && !prep.right.arc && (prep.right.gen || (S.find(prep.right.charId) && prep.right.charId !== c.id));
      prep.left = { charId: c.id, weaponId: c.weapons[0], bio: null, view: "human" };
      if (!keepRight) {
        const foe = S.list().find((x) => x.id !== c.id && !isBanned(x));
        if (foe) prep.right = { charId: foe.id, weaponId: foe.weapons[0], bio: null, view: "human" };
      }
      goto("prep");
      return;
    }
    // v1.9.6:途中のアーケードがあるときは、終わらせてから、このキャラで始めるかを聞く(前は途中のアーケードに進むだけで、選んだキャラで始められなかった)
    //   終わっている(結果を見るだけの)アーケードは、聞かずに片付けて始める
    const st = loadArc();
    if (st && !st.done) { arcEndAsk(st, c); return; }
    if (st) clearArc();
    arcStartFromList(c);
  }
  function arcStartFromList(c) {
    asetup.mode = "normal";
    asetup.pick = c.id;
    goto("asetup");
  }
  const arcEndBox = $("#arc-end-warn");
  let arcEndChar = null;
  function arcEndAsk(st, c) {
    arcEndChar = c;
    const who = A_.isIke(st) ? "アイクモード" : A_.isTeam(st) ? "チーム戦(3on3)" : `${(arcSaved(st) || {}).name || ""}の1対1`;
    $("#arc-end-text").innerHTML = `${UI.esc(who)}のアーケード(${UI.esc(A_.stageName(st.stage, st))})が途中です。<br>終わらせて、${UI.esc(c.name)}で新しくアーケードを始めますか?`;
    arcEndBox.hidden = false;
  }
  arcEndBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-arcend]");
    if (!b && e.target !== arcEndBox) return;
    const act = b ? b.dataset.arcend : "cancel";
    arcEndBox.hidden = true;
    const c = arcEndChar;
    arcEndChar = null;
    if (act === "end" && c) { clearArc(); arcStartFromList(c); }
    else if (act === "resume") goto("arcade");
  });

  goto("title");
})(window);
