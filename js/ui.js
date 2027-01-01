// 画面の部品(キャラカード・マーク・バイオリズムの波など)を HTML 文字列で作る。
(function (global) {
  "use strict";
  const DB = global.GameDB;

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  const MOVE = {
    歩行: { short: "歩", cls: "move-foot" },
    騎馬: { short: "騎", cls: "move-horse" },
    飛行: { short: "飛", cls: "move-fly" },
    重装: { short: "重", cls: "move-armor" },
  };
  const ELEMENT_CLASS = { 炎: "el-fire", 水: "el-water", 風: "el-wind", 雷: "el-thunder", 光: "el-light", 闇: "el-dark", 天: "el-heaven", 地: "el-earth" };
  const GENDER_MARK = { 男: '<span class="gender male" title="男">♂</span>', 女: '<span class="gender female" title="女">♀</span>' };

  // 武器の種類の表示(剣・斧…。ラグズは 獣・鳥・竜)
  function weaponTypeLabel(char, weaponId) {
    const w = DB.weapons[weaponId || char.weapons[0]];
    const cls = DB.classByName[char.className];
    if (!w) return "";
    return w.category === "laguz" && cls && cls.tribe ? cls.tribe[0] : w.categoryLabel;
  }

  // キャラのアイコン:名前の頭文字 + 右下に武器の種類(フェーズ4でドット絵に差し替える場所)
  // opts.noWeapon:右下の武器の種類を出さない(バトル準備では見出しの右に出す)
  function charIcon(char, size = "", opts = {}) {
    const light = ["#e8e8ee", "#e0b830"].includes(char.colorHex);
    const first = Array.from(char.name || "?")[0];
    const label = weaponTypeLabel(char);
    const chip = label && !opts.noWeapon ? `<span class="icon-weapon">${esc(label)}</span>` : "";
    return `<div class="char-icon ${size}" style="--c:${esc(char.colorHex)};color:${light ? "#222" : "#fff"}">${esc(first)}${chip}</div>`;
  }

  function moveBadge(moveType) {
    const m = MOVE[moveType] || { short: "?", cls: "" };
    return `<span class="badge move ${m.cls}" title="兵種:${esc(moveType)}">${m.short}</span>`;
  }

  // 属性で上がる数値(例:「攻撃+1・命中+5」)
  function elementText(element) {
    const b = DB.elementBonus[element] || {};
    return [["攻撃", b.attack], ["命中", b.hit], ["回避", b.avoid], ["防御", b.defense]].filter(([, v]) => v).map(([k, v]) => `${k}+${v}`).join("・");
  }

  // v2.0.9:補正を項目ごとの span にする(幅が狭いとき「・」のところで折り返せるように。iPad で風の補正が見切れていた)
  function elementTextHtml(element) {
    const parts = elementText(element).split("・").filter(Boolean);
    return parts.map((t, i) => `<span class="eb-p">${esc(t)}${i < parts.length - 1 ? "・" : ""}</span>`).join("");
  }

  function elementBadge(element) {
    return `<span class="badge element ${ELEMENT_CLASS[element] || ""}" title="属性:${esc(element)}">${esc(element)}</span>`;
  }

  // 属性アイコン + 上がる数値。v1.5.0:weakVs(相手の属性)に不利なら、補正に線を引いて「不利」と出す
  // v1.7.2:weakVs は配列でもよい(相手が属性を2つ持つとき)
  function elementChip(element, weakVs) {
    const vs = [].concat(weakVs || []).filter(Boolean);
    weakVs = vs.find((x) => (global.Config.elementWeakTo[element] || []).includes(x)) || null;
    const weak = !!weakVs;
    return `<span class="element-chip${weak ? " elem-weak" : ""}"${weak ? ` title="属性不利(${esc(weakVs)}に弱い):属性の補正が無効"` : ""}>${elementBadge(element)}<span class="element-bonus">${elementTextHtml(element)}</span>${weak ? '<span class="elem-weak-tag">不利</span>' : ""}</span>`;
  }

  const TRIBES = ["獣牙族", "鳥翼族", "竜鱗族"];
  // 特効注意のタグ。excludeTribe:種族(獣牙族など)のタグを出さない(バトル準備・バトル画面)
  function tagBadges(className, excludeTribe = false) {
    const cls = DB.classByName[className];
    if (!cls || !cls.effectivenessTags.length) return "";
    return cls.effectivenessTags.filter((t) => !(excludeTribe && TRIBES.includes(t))).map((t) => `<span class="badge weak" title="${esc(t)}への特効武器に弱い">特効注意:${esc(t.replace("系", ""))}</span>`).join("");
  }

  function raceBadge(char) {
    return char.race === "ラグズ" ? `<span class="badge race" title="ラグズ(化身する種族)">ラグズ</span>` : "";
  }

  // 兵種は職業データから(v1.3.0でレンジャーを歩行に変更したため、保存済みキャラにも反映)
  function moveTypeOf(char) {
    const cls = DB.classByName[char.className];
    return (cls && cls.moveType) || char.moveType;
  }

  function badges(char) {
    return `${moveBadge(moveTypeOf(char))}${raceBadge(char)}${elementChip(char.element)}${tagBadges(char.className)}`;
  }

  // 種族(ベオク・ラグズ)。名前の横に出す
  function raceChip(char) {
    const race = char.race || "ベオク";
    return `<span class="race-chip ${race === "ラグズ" ? "laguz" : "beorc"}">${race}</span>`;
  }

  // バトル準備・バトル画面の見出し:名前・性別 / 職業 / 兵種・部族 / 右にバイオリズム
  // v1.3.3:種族(ベオク・ラグズ)は顔グラ(アイコン)の下に出す(名前の長さで位置が変わらないように)
  function fighterHeader(char, opts = {}) {
    const cls = DB.classByName[char.className];
    const tribe = cls && cls.tribe ? `<span class="badge tribe" title="部族">${esc(cls.tribe)}</span>` : "";
    // v1.7.2:受け継いだ2つ目の属性(3on3)も並べる
    // v1.7.5:受け継いだ属性は2つ以上のこともある(element2・element3・element4)
    const elem = opts.element ? elementChip(char.element, opts.foeElement) + ["element2", "element3", "element4"].filter((k) => char[k]).map((k) => `<span class="elem-plus" title="受け継いだ属性">+</span>${elementChip(char[k], opts.foeElement)}`).join("") : "";
    return `<div class="char-head fighter-head"><div class="icon-col">${charIcon(char, opts.big ? "big" : "", { noWeapon: opts.noIconWeapon })}${raceChip(char)}</div><div class="char-title">
      <div class="char-name">${esc(char.name)}${genderMark(char)}${opts.nameExtra || ""}</div>
      <div class="char-class">${esc(char.className)}${char.arcadeLv ? `<small class="lv1">Lv${char.arcadeLv}</small>` : ""}</div>
      <div class="badges">${moveBadge(moveTypeOf(char))}${tribe}${elem}${opts.hideWeak ? "" : tagBadges(char.className, true)}</div></div>
      ${opts.bio ? `<div class="head-bio">${bioWave(opts.bio)}</div>` : ""}</div>`;
  }

  // 属性+バイオリズムの補正(2文字の項目名)
  function bonusText(v) {
    return v > 0 ? `+${v}` : v < 0 ? `${v}` : "±0";
  }
  function bonusRow(b) {
    return `<div class="bonus-row" title="補正の合計(属性・バイオリズム・3すくみ・特効・武器の効果)">${[["攻撃", b.attack], ["防御", b.defense], ["命中", b.hit], ["回避", b.avoid], ["必殺", b.crit]]
      .map(([k, v]) => `<span class="${v > 0 ? "up" : v < 0 ? "down" : ""}">${k}<b>${bonusText(v)}</b></span>`).join("")}</div>`;
  }

  // v1.6.0:名前の横の印 = 性別 + アーケード達成の★(10体目まで勝ち抜くと★、EXTRAのイナを倒すと★★)
  function genderMark(char) {
    return (GENDER_MARK[char.gender] || "") + arcadeMark(char);
  }
  // v1.9.5:性別の印だけ(アーケードの★なし)。アーケードの準備で、★をクラスの段に出すとき
  function genderOnly(char) { return GENDER_MARK[char.gender] || ""; }
  function arcadeMark(char) {
    const n = char && char.arcade;
    if (!n) return "";
    // v1.9.0:EXTRA PLUS のアイクを倒すと★★★、ノーコンティニューなら★★★★
    // v2.0.4:21戦版でヴォルグランを倒すと★★★★、第2部のコンティニュー3回以内なら★★★★★
    const title = n >= 5 ? "21戦 制覇(第2部のコンティニュー3回以内)" : n >= 4 ? "EXTRA PLUS ノーコンティニュー制覇 / 21戦 制覇" : n >= 3 ? "EXTRA PLUS 制覇(アイクを倒した)" : n >= 2 ? "アーケード完全制覇(EXTRAのイナを倒した)" : "アーケード達成(10体目まで勝ち抜いた)";
    return `<span class="arc-mark${n >= 5 ? " arc-champ" : n >= 3 ? " arc-plus" : n >= 2 ? " arc-full" : ""}" title="${title}">${"★".repeat(Math.min(5, n))}</span>`;
  }

  // 能力値と上限。ラグズは form="human"(化身前)/"transformed"(化身後)
  function formStats(char, form) {
    const cls = DB.classByName[char.className];
    const human = char.race === "ラグズ" && char.statsHuman && form === "human";
    return {
      stats: human ? char.statsHuman : char.stats,
      // v1.6.1:職業の表にない(漆黒の騎士など)ときは char.maxStats、上級職は上級職の上限
      max: cls ? (human ? cls.max : cls.transformedMax || cls.max) : char.maxStats || DB.classMaxOf(char.className),
    };
  }

  // コンパクトな能力値(バトル準備用)。体格はバーなし。opts.form でラグズの化身前/後を選ぶ
  function statGrid(char, opts = {}) {
    const { stats, max: maxes } = formStats(char, opts.form || "transformed");
    // v1.8.6:opts.compare(元のキャラ)があれば、上がった能力値を緑にして上がった分を出す(エリート・手加減のあと)
    const base = opts.compare ? formStats(opts.compare, opts.form || "transformed").stats : null;
    // v1.9.3:opts.growth = 成長率を出す(アーケードの準備・キャラ一覧のスイッチ)。バーは成長率(100%で端まで)
    if (opts.growth && char.growth) {
      const rowsG = DB.STAT_KEYS.map((k) => {
        const g = char.growth[k] || 0;
        return `<div class="stat stat-growth" data-k="${k}"><span class="stat-k">${DB.STAT_LABELS[k]}</span><span class="stat-bar"><i style="width:${Math.min(100, g)}%"></i></span><span class="stat-v">${g}%</span></div>`;
      });
      rowsG.push(`<div class="stat"><span class="stat-k">体格</span><span></span><span class="stat-v">―</span></div>`);
      if (opts.element) rowsG.push(`<div class="stat stat-element"><span class="stat-k">属性</span>${elementChip(char.element, opts.foeElement)}${opts.afterElement || ""}</div>`);
      return `<div class="stat-grid growth-grid">${rowsG.join("")}</div>`;
    }
    const rows = DB.STAT_KEYS.map((k) => {
      const v = stats[k];
      const max = maxes ? maxes[k] : 40;
      const pct = Math.min(100, Math.round((v / max) * 100));
      const up = base && v > base[k] ? v - base[k] : 0;
      const dn = base && v < base[k] ? base[k] - v : 0; // v2.1.8:死線の発動後(守備・魔防・幸運-5)は下がった数も出す
      return `<div class="stat${v >= max ? " capped" : ""}${up ? " boost-up" : ""}${dn ? " boost-down" : ""}" data-k="${k}"><span class="stat-k">${DB.STAT_LABELS[k]}</span><span class="stat-bar"><i style="width:${pct}%"></i></span><span class="stat-v${v >= max ? " capped" : ""}">${v}${up ? `<small class="boost-d">+${up}</small>` : ""}${dn ? `<small class="boost-d boost-dn">-${dn}</small>` : ""}</span></div>`;
    });
    rows.push(`<div class="stat"><span class="stat-k">体格</span><span></span><span class="stat-v">${char.stats.con}</span></div>`);
    // v2.1.8:『元素の調律』で選んだ2つ目の属性も並べる
    const tuned = char.elemTuned && char.element2 ? `<span class="elem-plus" title="元素の調律で選んだ属性">+</span>${elementChip(char.element2, opts.foeElement)}` : "";
    if (opts.element) rows.push(`<div class="stat stat-element${tuned ? " elem2" : ""}"><span class="stat-k">属性</span>${elementChip(char.element, opts.foeElement)}${tuned}${opts.afterElement || ""}</div>`); // v1.8.4:afterElement(スマホ縦のラグズの化身前/化身後のスイッチ)
    return `<div class="stat-grid">${rows.join("")}</div>`;
  }

  // v1.4.5:キャラ自身の成長率ボーナス(職業の成長率との差。個人差・好きな漢字・誕生月の属性の合計)
  function growthBonus(char, k) {
    const cls = DB.classByName[char.className];
    if (!cls || !cls.growth || !char.growth) return null;
    return char.growth[k] - cls.growth[k];
  }
  function growthBonusCell(char, k) {
    const d = growthBonus(char, k);
    if (d === null) return `<td class="gbonus"></td>`;
    const cls = d > 0 ? "up" : d < 0 ? "down" : "zero";
    return `<td class="gbonus ${cls}" title="このキャラだけの成長率ボーナス(職業の成長率 ${char.growth[k] - d}% との差)">${d > 0 ? "+" + d : d < 0 ? d : "±0"}</td>`;
  }

  // 詳しい能力値の表(値・バー・上限・成長率。ラグズは化身前の値も)
  // v1.4.5:成長率の右に、キャラ自身の成長率ボーナスを表示
  // v1.9.0:Lv1 のときの能力値(キャラ一覧の「Lv1」スイッチ)。ラグズは { stats:化身後, human:化身前 }
  function lv1Of(char) {
    let base = char.statsLv1 ? { ...char.statsLv1 } : null;
    if (!base && char.inputs && global.Generator) {
      try { const n = global.Generator.normalizeInputs(char.inputs); if (n.ok) { const g = global.Generator.generateCharacter(n.value); if (g.className === char.className) base = { ...g.statsLv1 }; } } catch (e) { base = null; }
    }
    if (!base) return null;
    const cls = DB.classByName[char.className];
    if (char.race === "ラグズ" && cls && cls.transform) {
      const t = { ...base };
      for (const k of DB.STAT_KEYS) t[k] = Math.min(base[k] + cls.transform[k], cls.transformedMax[k]);
      return { stats: t, human: base };
    }
    return { stats: base, human: null };
  }
  function statTable(char, opts = {}) {
    const cls = DB.classByName[char.className];
    const laguz = char.race === "ラグズ" && char.statsHuman;
    const L1 = opts.lv1 ? lv1Of(char) : null; // v1.9.0
    const rows = DB.STAT_KEYS.map((k) => {
      const v = L1 ? L1.stats[k] : char.stats[k];
      const max = char.maxStats && char.maxStats[k] ? char.maxStats[k] : cls ? (cls.transformedMax || cls.max)[k] : 40; // v2.1.3:アイクモードの記録はアイクの上限(maxStats)
      const capped = v >= max;
      const g = char.growth ? `${char.growth[k]}%` : "―";
      return `<tr class="${capped ? "capped" : ""}">
        <th>${DB.STAT_LABELS[k]}</th>
        <td class="num">${v}</td>
        <td class="bar"><div class="statbar"><div style="width:${Math.min(100, Math.round((v / max) * 100))}%"></div></div></td>
        <td class="cap">/ ${max}</td>
        ${laguz ? `<td class="human">${L1 && L1.human ? L1.human[k] : char.statsHuman[k]}</td>` : ""}
        <td class="growth">${g}</td>
        ${growthBonusCell(char, k)}
      </tr>`;
    }).join("");
    return `<table class="stats">
      <thead><tr><th></th><th>${laguz ? "化身" : "値"}</th><th></th><th>上限</th>${laguz ? '<th class="r">化身前</th>' : ""}<th class="r">成長率</th><th class="gbonus-h" title="このキャラだけの成長率ボーナス(職業の成長率との差)">ボーナス</th></tr></thead>
      <tbody>${rows}
        <tr><th>体格</th><td class="num">${char.stats.con}</td><td></td><td></td>${laguz ? "<td></td>" : ""}<td></td><td></td></tr>
      </tbody>
    </table>`;
  }

  function stars(w) {
    const n = DB.weaponStars(w);
    return n ? `<span class="stars" title="レア度">${"★".repeat(n)}</span>` : "";
  }

  function triMark(tri) {
    if (tri > 0) return `<span class="tri up" title="3すくみ有利(命中+10・威力+1)">▲</span>`;
    if (tri < 0) return `<span class="tri down" title="3すくみ不利(命中-10・威力-1)">▼</span>`;
    return "";
  }

  // 武器の効果の説明。v1.3.3:ラグズの武器には「化身前は威力0」を一律で付ける
  function weaponEffect(w) {
    const parts = [];
    const d = w.desc || w.effect; // v1.4.4:短い説明があればそちらを出す
    if (d) parts.push(d);
    if (w.category === "laguz") parts.push("化身前は威力0");
    // v2.0.4:ラグズの武器の錬成の特殊効果
    const fx = w.markFx && global.Config.laguzForge && global.Config.laguzForge.fx[w.markFx];
    if (fx) parts.push("錬成:" + fx.label);
    if (w.transferred) parts.push(`転写(${w.transferred})${w.transferDesc ? ":" + w.transferDesc : ""}`); // v2.1.1
    return parts.join("/");
  }

  // v1.4.3:キャラの持つ武器(印があれば印の分を足したもの)
  function charWeapon(char, id) {
    return DB.withMark(DB.weapons[id], char && char.marks && char.marks[id]);
  }
  // 印の印(武器名の横)。v1.4.4:印のボーナスの中身も右に書く(例:印 威+1 必+5)
  // v1.4.5:名前を「印」→「錬成」に変更(中身は同じ)
  function markBadge(w) {
    if (!w || !w.mark) return "";
    const m = w.mark, sg = (v) => (v > 0 ? "+" + v : String(v));
    const list = [["威力", "威", m.might], ["命中", "命", m.hit], ["必殺", "必", m.crit], ["重さ", "重", m.weight]].filter(([, , v]) => v);
    const full = list.map(([k, , v]) => k + sg(v)).join("・");
    const short = list.map(([, k, v]) => k + sg(v)).join(" ");
    return `<span class="w-mark" title="錬成:${esc(full)}">錬成<span class="w-mark-d">${esc(short)}</span></span>`;
  }
  // 武器の数値。錬成(印)で変わった数値は緑で表示する(v1.4.3)
  function weaponStatCell(w, key, label, sep = "") {
    const d = w.mark ? w.mark[key] || 0 : 0;
    const v = `${label}${sep}${w[key]}`;
    return d ? `<b class="mk" title="錬成 ${d > 0 ? "+" : ""}${d}">${v}</b>` : v;
  }

  // 武器1行(バトル準備・バトル)
  function weaponLine(w, opts = {}) {
    const effect = weaponEffect(w) ? `<span class="w-effect">${esc(weaponEffect(w))}</span>` : "";
    const st = (k, l) => weaponStatCell(w, k, l);
    // v1.4.5:錬成された武器は、名前も数値と同じ緑で表示
    return `<span class="w-name">${w.mark ? `<span class="forged">${esc(w.name)}</span>` : esc(w.name)}${w.custom ? '<span class="w-custom" title="オリジナル武器">◆</span>' : ""}${stars(w)}${markBadge(w)}${triMark(opts.tri || 0)}${opts.effective ? '<span class="danger" title="相手に特効">⚠特効</span>' : ""}</span>
      <span class="w-cat">${esc(w.categoryLabel)}${w.isMagic ? "・魔" : ""}</span>
      <span class="w-stats">${st("might", "威")} ${st("hit", "命")} ${st("crit", "必")} ${st("weight", "重")}</span>${effect}`;
  }

  // 武器カード(一覧・作成結果)
  function weaponCard(w) {
    return `<div class="weapon-card">
      <div class="wc-name">${w.mark ? `<span class="forged">${esc(w.name)}</span>` : esc(w.name)} <span class="wc-type">${esc(w.categoryLabel)}${w.isMagic ? "・魔" : ""}</span>${stars(w)}${w.custom ? '<span class="w-custom" title="オリジナル武器">◆</span>' : ""}${markBadge(w)}</div>
      <div class="wc-stats">${weaponStatCell(w, "might", "威力", " ")} / ${weaponStatCell(w, "hit", "命中", " ")} / ${weaponStatCell(w, "crit", "必殺", " ")} / ${weaponStatCell(w, "weight", "重さ", " ")}</div>
      ${weaponEffect(w) ? `<div class="wc-notes">${esc(weaponEffect(w))}</div>` : ""}
    </div>`;
  }

  function weaponCards(char) {
    return `<div class="weapon-cards">${char.weapons.map((id) => {
      const w = charWeapon(char, id);
      return w ? weaponCard(w) : `<div class="weapon-card missing">不明な武器(${esc(id)})</div>`;
    }).join("")}</div>`;
  }

  function charHeader(char) {
    return `<div class="char-head">${charIcon(char)}<div class="char-title">
      <div class="char-name">${esc(char.name)}${genderMark(char)}</div>
      <div class="char-class">${esc(char.className)}</div>
      <div class="badges">${badges(char)}</div></div></div>`;
  }

  function birthText(b) {
    return `${b.slice(0, 4)}.${b.slice(4, 6)}.${b.slice(6)}`;
  }

  // キャラの詳しいカード(作成結果・一覧の詳細)
  // v1.9.0:opts.lv1Toggle = Lv1 の基礎値に切り替えるスイッチを出す / opts.lv1 = Lv1 の値を表示中
  function charCard(char, footer = "", opts = {}) {
    const i = char.inputs;
    const level = opts.lv1 ? 1 : char.level || 20;
    const sw = opts.lv1Toggle && lv1Of(char) ? `<label class="form-switch lv1-switch" title="レベル1のときの基礎値と切り替える">
        <span class="fs-l">Lv${char.level || 20}</span><input type="checkbox" class="lv1-check" ${opts.lv1 ? "checked" : ""} aria-label="レベル1の基礎値を表示">
        <span class="fx-switch" aria-hidden="true"></span><span class="fs-r">Lv1(基礎値)</span></label>` : "";
    return `<article class="panel char-card">
      <div class="char-head big">
        ${charIcon(char, "large")}
        <div>
          <div class="char-name">${esc(char.name)}${genderMark(char)}</div>
          <div class="char-class gold">${esc(char.className)} Lv${level}${char.race === "ラグズ" ? `<small>(化身前:${esc(DB.classByName[char.className]?.untransformedName || "")})</small>` : ""}</div>
          <div class="badges">${badges(char)}</div>
          <div class="char-meta">属性 <b>${esc(char.element)}</b>(${esc(elementText(char.element))})/ 漢字「${esc(i.kanji)}」<b>${esc(char.kanjiType)}</b> / 色 <b>${esc(i.color)}</b> / ${esc(birthText(i.birthdate))}</div>
        </div>
      </div>
      ${sw}${/* v1.9.4:Lv1(基礎値)のときの説明文は削除(ガトー指示) */ ""}
      ${statTable(char, { lv1: !!(opts.lv1 && sw) })}
      ${weaponCards(char)}
      ${ysCard(char, opts)}
      ${footer}
    </article>`;
  }

  // v2.0.1:マイスキル(占い屋で決まる)。条件・効果・デメリットを行で出す
  const YS_TYPE = { 通常: "", 表裏: "表裏", トレードオフ: "トレードオフ", 特殊: "特殊" };
  function ysLines(y) {
    if (!y || !global.YourSkill) return "";
    const t = YS_TYPE[y.type] ? `<span class="ys-type ys-${y.type === "表裏" ? "two" : y.type === "特殊" ? "sp" : "trade"}">${esc(YS_TYPE[y.type])}</span>` : "";
    return `<dl class="ys-lines">${t ? `<dt>型</dt><dd>${t}</dd>` : ""}${global.YourSkill.lines(y).map((l) => `<dt>${esc(l.label)}</dt><dd class="${l.label === "デメリット" ? "ys-dem" : ""}">${esc(l.text)}</dd>`).join("")}</dl>`;
  }
  function ysCard(char, opts = {}) {
    const y = global.YourSkill && global.YourSkill.ofChar(char);
    if (y) return `<div class="ys-card"><h4 class="sub">マイスキル</h4>${ysLines(y)}</div>`;
    return opts.lv1Toggle && !opts.create && !char.enemy ? `<div class="ys-card none"><h4 class="sub">マイスキル</h4><p class="muted">まだ占っていません(タイトルの「占い屋」で決まります)</p></div>` : "";
  }
  // バイオリズムの波(好調=山、普通=中央、不調=谷に印)
  // v1.7.2:バイオリズムを矢印1文字で(3on3の選ぶ画面)。好調⤴・普通→・不調⤵
  const BIO_ARROW = { 好調: ["⤴", "bio-good"], 普通: ["→", "bio-normal"], 不調: ["⤵", "bio-bad"] };
  function bioArrow(bio) {
    if (!bio) return "";
    const [a, cls] = BIO_ARROW[bio.name] || ["→", "bio-normal"];
    return `<span class="bio-arrow ${cls}" title="バイオリズム:${esc(bio.name)}(${esc(bioText(bio))})" aria-label="バイオリズム ${esc(bio.name)}">${a}</span>`;
  }
  // v1.7.2:属性のバッジ。受け継いだ2つ目の属性があれば「+」でつなぐ
  function elementBadges(char) {
    return elementBadge(char.element) + ["element2", "element3", "element4"].filter((k) => char[k]).map((k) => `<span class="elem-plus" title="受け継いだ属性">+</span>${elementBadge(char[k])}`).join("");
  }
  function bioText(bio) {
    if (bio.name === "普通") return "補正なし";
    const parts = [`命中・回避${bio.hit > 0 ? "+" : ""}${bio.hit}`];
    if (bio.crit) parts.push(`必殺+${bio.crit}`);
    return parts.join(" ");
  }
  function bioWave(bio) {
    const w = 110, h = 34, mid = h / 2, amp = 12;
    let d = "";
    for (let x = 0; x <= w; x += 2) {
      const y = mid - Math.sin((x / w) * Math.PI * 2) * amp;
      d += (x === 0 ? "M" : "L") + x + " " + y.toFixed(1) + " ";
    }
    const pos = { 好調: [w / 4, mid - amp], 普通: [w / 2, mid], 不調: [(w * 3) / 4, mid + amp] }[bio.name];
    const cls = { 好調: "bio-good", 普通: "bio-normal", 不調: "bio-bad" }[bio.name];
    return `<div class="bio ${cls}" title="バイオリズム:${bio.name}(${bioText(bio)})">
      <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
        <line x1="0" y1="${mid}" x2="${w}" y2="${mid}" class="bio-axis"/>
        <path d="${d}" class="bio-line"/>
        <circle cx="${pos[0]}" cy="${pos[1]}" r="4.5" class="bio-dot"/>
      </svg><span class="bio-label">${bio.name}<small>${bioText(bio)}</small></span></div>`;
  }

  function skillInfo(name) {
    return DB.skills.find((s) => s.name === name) || null;
  }

  // スキル表示(武器スキルは緑の枠。v1.5.0:右上の「武器」の札は外した)
  function skillChip(name, fromWeapon) {
    if (!name) return "";
    const s = skillInfo(name);
    // v1.8.6:奥義のスキルは黄色の札(ガトー指示)
    const ougi = (global.Config.ougiSkills || []).includes(name);
    return `<span class="skill-chip${fromWeapon ? " weapon-skill" : ""}${ougi ? " ougi" : ""}${s && s.rare ? " rare" : ""}" title="${esc(s ? s.description : "")}">${esc(name)}</span>`;
  }

  // v1.4.3:兵種スキル(オレンジ色)。職業名の(男)(女)は除いて照合
  // v1.4.5:右上の「兵種」の札は外した(色で兵種スキルと分かる。説明はマウスを乗せると出る)。職業名そのままでも照合(魔道士(炎特化・男)の俊足)
  // v1.9.6:who(キャラかユニット)を渡すと、クラスチェンジしても持ち続ける兵種スキル(炎特化の俊足)・兵種スキルなしの敵も見る
  function classSkillChip(className, who) {
    const name = DB.classSkillOf(className, who);
    if (!name) return "";
    const s = skillInfo(name);
    return `<span class="skill-chip class-skill" title="兵種スキル:${esc(DB.baseClassName(className))}の${esc(name)}${s ? "(" + esc(s.description) + ")" : ""}">${esc(name)}</span>`;
  }


  // v1.8.4:スマホ縦の「その場の能力値パネル」(キャラ一覧・トーナメント・アーケード・3on3の準備で、画面の下に固定)。
  //   1枚に 名前・職業・兵種・属性(ラグズは属性の右に化身前/化身後のスイッチ)・能力値9つ(3列)・武器(1行ずつ)を入れる
  //   opts.form:"human"(化身前)/"transformed"(化身後)、opts.toggleClass:スイッチの class、opts.note:右上の小さな文字
  function formSwitch(form, cls) {
    return `<label class="form-switch pk-switch" data-view="${form}" title="能力値の表示(化身前/化身後)">
      <span class="fs-l">化身前</span><input type="checkbox" class="form-check ${cls}" ${form === "transformed" ? "checked" : ""} aria-label="化身後の能力値を表示">
      <span class="fx-switch" aria-hidden="true"></span><span class="fs-r">化身後</span></label>`;
  }
  // v1.9.3:能力値 ⇔ 成長率 のスイッチ
  function growthSwitch(on, cls) {
    return `<label class="form-switch growth-switch" data-view="${on ? "growth" : "stats"}" title="能力値と成長率を切り替える">
      <span class="fs-l">能力値</span><input type="checkbox" class="growth-check ${cls || ""}" ${on ? "checked" : ""} aria-label="成長率を表示">
      <span class="fx-switch" aria-hidden="true"></span><span class="fs-r">成長率</span></label>`;
  }
  function peekCard(char, opts = {}) {
    const laguz = char.race === "ラグズ" && !!char.statsHuman;
    const form = laguz ? opts.form || "human" : "transformed";
    const { stats, max } = formStats(char, form);
    const growth = !!(opts.growth && char.growth); // v1.9.3
    const cell = (k, label) => {
      if (growth) {
        const g = k === "con" ? null : char.growth[k] || 0;
        return `<div class="pk-stat pk-growth" data-k="${k}"><span class="pk-k">${label}</span><b class="pk-v">${g == null ? "―" : g + "%"}</b>${g == null ? '<span class="pk-bar pk-nobar"></span>' : `<span class="pk-bar"><i style="width:${Math.min(100, g)}%"></i></span>`}</div>`;
      }
      const v = k === "con" ? char.stats.con : stats[k];
      const m = k === "con" ? 0 : max ? max[k] : 40;
      const capped = m && v >= m;
      return `<div class="pk-stat${capped ? " capped" : ""}" data-k="${k}"><span class="pk-k">${label}</span><b class="pk-v">${v}</b>${m ? `<span class="pk-bar"><i style="width:${Math.min(100, Math.round((v / m) * 100))}%"></i></span>` : '<span class="pk-bar pk-nobar"></span>'}</div>`;
    };
    const keys = ["hp", "str", "mag", "skl", "spd", "lck", "def", "res"];
    const cells = keys.map((k) => cell(k, DB.STAT_LABELS[k])).join("") + cell("con", "体格");
    const cls = DB.classByName[char.className];
    const tribe = cls && cls.tribe ? `<span class="badge tribe">${esc(cls.tribe)}</span>` : "";
    const lv = char.arcadeLv ? `Lv${char.arcadeLv}` : `Lv${char.level || 20}`;
    const weapons = (opts.weapons || char.weapons).map((id) => {
      const w = charWeapon(char, id);
      if (!w) return "";
      const st = (k, l) => weaponStatCell(w, k, l);
      const eff = weaponEffect(w);
      return `<li class="pk-w"><span class="pk-wn">${w.mark ? `<span class="forged">${esc(w.name)}</span>` : esc(w.name)}${w.custom ? '<span class="w-custom">◆</span>' : ""}${stars(w)}</span>
        <span class="pk-ws">${st("might", "威")} ${st("hit", "命")} ${st("crit", "必")} ${st("weight", "重")}</span>${eff ? `<span class="pk-we">${esc(eff)}</span>` : ""}</li>`;
    }).join("");
    return `<div class="pk-card" data-id="${esc(char.id || "")}">
      <div class="pk-head">${charIcon(char, "small")}
        <div class="pk-title"><div class="pk-name">${esc(char.name)}${genderMark(char)}<small class="pk-class">${esc(char.className)} ${lv}</small></div>
          <div class="pk-badges">${moveBadge(moveTypeOf(char))}${raceChip(char)}${tribe}${elementChip(char.element)}</div>
          ${/* v1.9.4:スイッチは札の下の行にいつも置く(札が折り返すかどうかで位置が変わらないように。ガトー指示) */ ""}
          <div class="pk-switches">${laguz && !growth ? formSwitch(form, opts.toggleClass || "pk-form") : ""}${char.growth && opts.growthToggle !== false ? growthSwitch(growth, "pk-growth-check") : ""}</div></div>
        ${opts.note ? `<span class="pk-note">${opts.note}</span>` : ""}</div>
      <div class="pk-stats">${cells}</div>
      <ul class="pk-weapons">${weapons}</ul>
    </div>`;
  }

  global.UI = {
    peekCard, formSwitch, growthSwitch,
    charWeapon, markBadge, classSkillChip, growthBonus,
    arcadeMark, esc, charIcon, weaponTypeLabel, formStats, weaponEffect, moveBadge, moveTypeOf, raceChip, fighterHeader, bonusText, bonusRow, elementBadge, elementText, elementChip, tagBadges, badges, genderMark, genderOnly,
    statGrid, statTable, triMark, weaponLine, weaponCard, weaponCards, charHeader, charCard,
    bioWave, bioText, bioArrow, elementBadges, skillInfo, skillChip, ysLines, ysCard,
  };
})(window);
