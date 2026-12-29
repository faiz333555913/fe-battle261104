// キャラの保存(ブラウザの localStorage)と、JSONファイルへの書き出し・読み込み。
(function (global) {
  "use strict";
  const KEY = "arenaBattle.characters.v1";

  function list() {
    let arr;
    try {
      arr = JSON.parse(global.localStorage.getItem(KEY) || "[]");
      if (!Array.isArray(arr)) return [];
    } catch (e) {
      return [];
    }
    // v1.4.3:印がまだないキャラ(v1.4.2以前に作った・読み込んだキャラ)には、入力から決まる印をつけて保存し直す
    // v1.4.4:印の対象が増えたので、前のルールでつけた印も決め直す。ラグズの化身後の能力値(虎の速さ+1)も計算し直す
    const G = global.Generator;
    if (G) {
      let dirty = false;
      for (const c of arr) {
        if (G.renameWeapons && G.renameWeapons(c)) dirty = true; // v1.6.5:名前が変わった武器
        if (G.fixDragonAxes && G.fixDragonAxes(c)) dirty = true; // v1.8.0:ドラゴンナイトは斧
        if (G.fixChikuwa && G.fixChikuwa(c)) dirty = true; // v1.9.0:ちくわソードは4本のうちの1本・剣の職業だけ
        if (G.needsMarks(c)) { G.ensureMarks(c); dirty = true; }
        if (G.refreshLaguzStats(c)) dirty = true;
        if (G.boostCasters && G.boostCasters(c)) dirty = true; // v2.0.7:クレリック・神官・炎特化の魔道士の魔力
      }
      if (dirty) { try { write(arr); } catch (e) { /* 保存できなくても動く */ } }
    }
    return arr;
  }

  function write(arr) {
    global.localStorage.setItem(KEY, JSON.stringify(arr));
  }

  function find(id) {
    return list().find((c) => c.id === id) || null;
  }

  // v1.4.3:書き出していないキャラがいるか(作成・読み込みで保存したら印をつけ、書き出したら消す)
  const UNEXPORTED_KEY = "arenaBattle.unexported";
  function setUnexported(on) {
    try { global.localStorage.setItem(UNEXPORTED_KEY, on ? "1" : "0"); } catch (e) { /* 保存できなくても動く */ }
  }
  function hasUnexported() {
    try { return global.localStorage.getItem(UNEXPORTED_KEY) === "1" && list().length > 0; } catch (e) { return false; }
  }

  // 戻り値: "saved" | "exists"
  function save(char) {
    const arr = list();
    if (arr.some((c) => c.id === char.id)) return "exists";
    arr.push({ ...char, savedAt: new Date().toISOString() });
    write(arr);
    setUnexported(true);
    return "saved";
  }

  // v1.6.0:アーケード達成の★(1=10体目まで勝ち抜いた、2=EXTRAのイナも倒した)。今より多いときだけ書きかえる
  function markArcade(id, stars) {
    const arr = list();
    const c = arr.find((x) => x.id === id);
    if (!c || (c.arcade || 0) >= stars) return false;
    c.arcade = stars;
    write(arr);
    setUnexported(true); // 書き出し(JSON)にも★を残せるように
    return true;
  }

  // v2.0.7:アーケード(1対1)をクリアしたときのステータス・スキル・武器を残す(キャラ一覧の「アーケード」で見る)。
  //   ★が多いほうを残す(同じ★なら新しいほう)。rec = { stars, long, className, level, stats, statsHuman, skills, weapons, marks, equip, at }
  function setArcadeRecord(id, rec) {
    const arr = list();
    const c = arr.find((x) => x.id === id);
    if (!c || !rec) return false;
    if (c.arcRecord && (c.arcRecord.stars || 0) > (rec.stars || 0)) return false;
    c.arcRecord = rec;
    write(arr);
    setUnexported(true);
    return true;
  }

  // v2.0.1:占い屋の答え(5つ)を保存する。マイスキルは答えとキャラの入力から決まる(結果は保存しない)
  function setYourSkill(id, answers) {
    const arr = list();
    const c = arr.find((x) => x.id === id);
    if (!c) return false;
    c.yourSkill = { answers: answers.map(String), at: new Date().toISOString() };
    write(arr);
    setUnexported(true);
    return true;
  }

  function remove(id) {
    write(list().filter((c) => c.id !== id));
  }

  function exportJson() {
    setUnexported(false);
    return JSON.stringify({ app: "arena-battle", version: 1, characters: list() }, null, 2);
  }

  // v1.4.5:登録済みかの判定。キャラのID(入力から決まる)が同じか、入力(名前・性別・種族・漢字・色・生年月日)が同じなら登録済み
  const inputKey = (c) => {
    const i = c && c.inputs;
    return i ? [i.name, i.gender, i.race, i.kanji, i.color, i.birthdate].join("|") : null;
  };
  const isValid = (c) => !!(c && typeof c.id === "string" && c.stats && Array.isArray(c.weapons) && c.className);
  function parseIncoming(text) {
    const data = JSON.parse(text);
    const incoming = Array.isArray(data) ? data : data && data.characters;
    if (!Array.isArray(incoming)) throw new Error("キャラのデータが見つかりません");
    return incoming;
  }

  // v1.4.5:読み込む前の確認用。ファイルのキャラを「new(新しい)」「exists(登録済み)」「dup(ファイル内で重複)」「invalid(形式違い)」に分ける
  // 戻り値:{ items: [{ name, className, state }] }。形式がおかしいときは例外を投げる
  function importPlan(text) {
    const incoming = parseIncoming(text);
    const arr = list();
    const ids = new Set(arr.map((c) => c.id));
    const keys = new Set(arr.map(inputKey).filter(Boolean));
    const seenIds = new Set(), seenKeys = new Set();
    const items = incoming.map((c) => {
      const base = { name: (c && c.name) || "?", className: (c && c.className) || "" };
      if (!isValid(c)) return { ...base, state: "invalid" };
      const k = inputKey(c);
      if (ids.has(c.id) || (k && keys.has(k))) return { ...base, state: "exists" };
      if (seenIds.has(c.id) || (k && seenKeys.has(k))) return { ...base, state: "dup" };
      seenIds.add(c.id);
      if (k) seenKeys.add(k);
      return { ...base, state: "new" };
    });
    return { items };
  }

  // 戻り値: { added, skipped }。形式がおかしいときは例外を投げる
  // pick(v1.4.5):読み込むキャラの番号(ファイルの中の順番)。省略するとすべての新しいキャラ
  function importJson(text, pick) {
    const incoming = parseIncoming(text);
    const arr = list();
    const only = Array.isArray(pick) ? new Set(pick) : null;
    let added = 0, skipped = 0;
    incoming.forEach((c, idx) => {
      const k = isValid(c) ? inputKey(c) : null;
      const exists = isValid(c) && arr.some((x) => x.id === c.id || (k && inputKey(x) === k));
      if (!isValid(c) || exists || (only && !only.has(idx))) { skipped++; return; }
      if (global.Generator) { // 印(錬成)は入力から決まるので計算し直す。ラグズの化身後の能力値も今のルールで
        global.Generator.renameWeapons(c); // v1.6.5
        global.Generator.fixDragonAxes(c); // v1.8.0:ドラゴンナイトは斧
        if (global.Generator.fixChikuwa) global.Generator.fixChikuwa(c); // v1.9.0
        delete c.marksVersion; global.Generator.ensureMarks(c);
        global.Generator.refreshLaguzStats(c);
      }
      arr.push(c);
      added++;
    });
    write(arr);
    return { added, skipped };
  }

  // v2.1.3:アイクモードのいちばん良いクリア評価 { score, rank, title, continues, allClear, at }
  const IKE_BEST_KEY = "arenaBattle.ikeBest";
  function ikeBest() {
    try { const b = JSON.parse(global.localStorage.getItem(IKE_BEST_KEY) || "null"); return b && typeof b.score === "number" ? b : null; } catch (e) { return null; }
  }
  function setIkeBest(rec) {
    try { global.localStorage.setItem(IKE_BEST_KEY, JSON.stringify(rec)); } catch (e) { /* 保存できなくても動く */ }
  }
  // v2.1.3:アイクモードのいちばん速いクリアタイム(ミリ秒){ all: ALL CLEAR, clear: 漆黒の騎士まで }
  const IKE_TIME_KEY = "arenaBattle.ikeBestTime";
  function ikeBestTime() {
    try { const b = JSON.parse(global.localStorage.getItem(IKE_TIME_KEY) || "null"); return b && typeof b === "object" ? b : {}; } catch (e) { return {}; }
  }
  function setIkeBestTime(rec) {
    try { global.localStorage.setItem(IKE_TIME_KEY, JSON.stringify(rec)); } catch (e) { /* 保存できなくても動く */ }
  }

  // v2.1.3:アイクモードの記録(終えるたびに1件。評価・タイム・そのときのアイクのデータ)。点数の高い順に IKE_REC_MAX 件まで
  //   rec = { id, at, score, rank, title, parts, wins, perfect, playMs, allClear, result, continues, cleared, className, level, stats, skills, weapons, marks }
  const IKE_REC_KEY = "arenaBattle.ikeRecords", IKE_REC_MAX = 10;
  const recOk = (r) => !!(r && typeof r.id === "string" && typeof r.score === "number" && r.stats && typeof r.stats === "object" && Array.isArray(r.weapons));
  const recSort = (arr) => arr.sort((a, b) => b.score - a.score || String(a.at || "").localeCompare(String(b.at || "")));
  function ikeRecords() {
    try { const a = JSON.parse(global.localStorage.getItem(IKE_REC_KEY) || "[]"); return Array.isArray(a) ? recSort(a.filter(recOk)) : []; } catch (e) { return []; }
  }
  function writeIkeRecords(arr) {
    try { global.localStorage.setItem(IKE_REC_KEY, JSON.stringify(recSort(arr).slice(0, IKE_REC_MAX))); } catch (e) { /* 保存できなくても動く */ }
  }
  // 戻り値:10件に残ったか(10件いっぱいで、いちばん低い記録より低いと残らない)
  function addIkeRecord(rec) {
    if (!recOk(rec)) return false;
    const arr = ikeRecords().filter((r) => r.id !== rec.id);
    arr.push(rec);
    writeIkeRecords(arr);
    return ikeRecords().some((r) => r.id === rec.id);
  }
  function removeIkeRecord(id) {
    const arr = ikeRecords(), next = arr.filter((r) => r.id !== id);
    if (next.length === arr.length) return false;
    writeIkeRecords(next);
    return true;
  }
  function exportIkeJson() {
    return JSON.stringify({ app: "arena-battle", kind: "ike-records", version: 1, records: ikeRecords() }, null, 2);
  }
  // 読み込み:同じ記録(id)はとばす。合わせて点数の高い順に10件まで
  function importIkeJson(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { return { ok: false, added: 0, skipped: 0 }; }
    const incoming = data && Array.isArray(data.records) ? data.records : Array.isArray(data) ? data : null;
    if (!incoming) return { ok: false, added: 0, skipped: 0 };
    const arr = ikeRecords();
    let added = 0, skipped = 0;
    for (const r of incoming) {
      if (!recOk(r) || arr.some((x) => x.id === r.id)) { skipped++; continue; }
      arr.push(r); added++;
    }
    writeIkeRecords(arr);
    return { ok: true, added, skipped };
  }

  global.Storage_ = { list, IKE_REC_MAX, ikeRecords, addIkeRecord, removeIkeRecord, exportIkeJson, importIkeJson, find, save, remove, markArcade, setArcadeRecord, ikeBest, setIkeBest, ikeBestTime, setIkeBestTime, setYourSkill, exportJson, importJson, importPlan, hasUnexported };
})(window);
