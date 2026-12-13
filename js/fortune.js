// v2.0.1:占い屋(占いの館)。タイトルの「占い屋」から入る別の画面。
//   入ると幕が開く演出 → グラフィックウィンドウ(占い師と水晶玉)とメッセージウィンドウが出てくる →
//   キャラを選んで5つの質問に答える → 水晶玉が光って、そのキャラのマイスキルが決まる(js/yourskill.js)。
//   占うには占い券が1枚いる。占い券はアーケードで★を取ると、★の数だけもらえる(main.js arcTickets)。
(function (global) {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const YS = () => global.YourSkill;
  const S = () => global.Storage_;
  const UI = () => global.UI;

  // ---- グラフィックウィンドウ(192×108 のドット絵を拡大して出す) ----
  const W = 192, H = 108;
  const gfx = { cv: null, ctx: null, t: 0, glow: 0.25, glowTo: 0.25, flash: 0, sparks: [], raf: 0, last: 0, eyes: 0, mood: "idle" };
  const PAL = {
    bg0: "#120a1e", bg1: "#1b1030", bg2: "#24163e", drape: "#3a1f5c", drapeD: "#2a1546", drapeL: "#4d2a78", gold: "#d8b04a", goldD: "#9a7a2a",
    robe: "#2b2466", robeD: "#1c1848", robeL: "#3d3488", face: "#0c0a16", skin: "#d9b08c", skinD: "#a97f60",
    table: "#4a2a1a", tableD: "#2e190f", cloth: "#5a1f4a", clothD: "#3e1434", clothL: "#7a2d63",
  };
  function px(x, y, c) { gfx.ctx.fillStyle = c; gfx.ctx.fillRect(x | 0, y | 0, 1, 1); }
  function rect(x, y, w, h, c) { gfx.ctx.fillStyle = c; gfx.ctx.fillRect(x | 0, y | 0, w | 0, h | 0); }
  function ellipse(cx, cy, rx, ry, c, yMin = -1e9, yMax = 1e9) {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
      if (y < yMin || y > yMax) continue;
      const d = 1 - ((y - cy) / ry) ** 2;
      if (d < 0) continue;
      const hw = rx * Math.sqrt(d);
      rect(Math.round(cx - hw), y, Math.round(hw * 2) + 1, 1, c);
    }
  }
  // 背景:天幕のテントの中(ひだのある垂れ幕・金のふさ・星の飾り)
  function drawBack() {
    for (let y = 0; y < H; y++) rect(0, y, W, 1, y < 30 ? PAL.bg0 : y < 70 ? PAL.bg1 : PAL.bg2);
    // 垂れ幕のひだ
    for (let x = 0; x < W; x++) {
      const k = (x % 16);
      const c = k < 2 ? PAL.drapeD : k < 6 ? PAL.drape : k < 9 ? PAL.drapeL : k < 13 ? PAL.drape : PAL.drapeD;
      const len = 10 + Math.round(3 * Math.sin((x / 16) * Math.PI));
      rect(x, 0, 1, len, c);
      // 左右の幕(すそが広がる)
      if (x < 26 || x > W - 27) {
        const edge = x < 26 ? x : W - 1 - x;
        rect(x, 0, 1, 80 - edge, c);
      }
    }
    // 金のふさ
    for (let x = 4; x < W; x += 16) { rect(x, 12, 2, 2, PAL.gold); px(x, 14, PAL.goldD); px(x + 1, 15, PAL.goldD); }
    // 星の飾り(またたく)
    const stars = [[40, 22], [62, 30], [150, 20], [130, 34], [86, 18], [112, 26], [52, 44], [142, 46]];
    stars.forEach(([x, y], i) => {
      const on = Math.sin(gfx.t * 2.2 + i * 1.7) > 0.2;
      px(x, y, on ? "#fff4c0" : "#6a5a90");
      if (on) { px(x - 1, y, "#8a7ab8"); px(x + 1, y, "#8a7ab8"); px(x, y - 1, "#8a7ab8"); px(x, y + 1, "#8a7ab8"); }
    });
    // 月の飾り(左上)
    ellipse(36, 32, 5, 5, "#e8d890"); ellipse(38, 31, 4, 4, PAL.bg0);
  }
  // 占い師:深いフードのローブ。顔は影で、目だけが光る
  function drawTeller() {
    const cx = 96, by = 0;
    const sway = Math.round(Math.sin(gfx.t * 1.3) * 0.6);
    // 肩とローブ
    for (let y = 46; y <= 76; y++) {
      const hw = 14 + (y - 46) * 0.75;
      rect(cx - hw + sway, y + by, hw * 2, 1, y % 7 === 0 ? PAL.robeD : PAL.robe);
      px(cx - hw + sway, y + by, PAL.robeD); px(cx + hw - 1 + sway, y + by, PAL.robeD);
    }
    // ローブの金のふち(前の合わせ目)
    for (let y = 50; y <= 76; y++) { px(cx - 1 + sway, y, PAL.goldD); px(cx + sway, y, PAL.gold); }
    // フード
    ellipse(cx + sway, 38, 15, 17, PAL.robeL, 20, 52);
    ellipse(cx + sway, 38, 13, 15, PAL.robe, 22, 52);
    // フードのとがった先
    for (let i = 0; i < 6; i++) rect(cx - 2 + i * 0.3 + sway, 20 - i, 4 - i * 0.6, 1, PAL.robeL);
    // 顔の影
    ellipse(cx + sway, 42, 9, 10, PAL.face, 32, 52);
    // フードのふちの金の刺しゅう
    for (let a = 0; a <= 20; a++) {
      const th = Math.PI * (0.1 + a * 0.04);
      px(cx + sway + Math.cos(th) * 11, 42 - Math.sin(th) * 12, a % 2 ? PAL.gold : PAL.goldD);
    }
    // 目(ときどきまばたき。占いのときは強く光る)
    const blink = (gfx.t % 4.3) < 0.12;
    const eyeC = gfx.mood === "reveal" ? "#fff6a0" : gfx.mood === "focus" ? "#ffe070" : "#d8b04a";
    if (!blink) {
      rect(cx - 5 + sway, 42, 2, 1, eyeC); rect(cx + 3 + sway, 42, 2, 1, eyeC);
      if (gfx.mood !== "idle") { px(cx - 6 + sway, 42, "#806020"); px(cx + 5 + sway, 42, "#806020"); }
    }
    // 両手(水晶玉にかざす)
    const lift = gfx.mood === "focus" || gfx.mood === "reveal" ? -3 : 0;
    for (const s of [-1, 1]) {
      const hx = cx + s * 17, hy = 70 + lift;
      ellipse(hx, hy, 3, 2, PAL.skin); px(hx + s * 2, hy + 1, PAL.skinD);
      rect(hx - (s < 0 ? 0 : 5), hy - 4, 6, 3, PAL.robe); // そで
    }
  }
  // 水晶玉と台・テーブル・ろうそく
  function drawTable() {
    // テーブルクロス
    for (let y = 76; y < H; y++) {
      const c = y === 76 ? PAL.clothL : (y - 76) % 9 === 0 ? PAL.clothD : PAL.cloth;
      rect(16, y, W - 32, 1, c);
    }
    for (let x = 16; x < W - 16; x += 6) { px(x, 77, PAL.gold); px(x + 3, 78, PAL.goldD); }
    // 星座の模様
    [[40, 90], [46, 86], [52, 92], [140, 88], [148, 94], [154, 86]].forEach(([x, y]) => px(x, y, "#b090d0"));
    // 台
    rect(84, 72, 24, 5, PAL.goldD); rect(86, 72, 20, 2, PAL.gold); rect(88, 77, 16, 1, PAL.tableD);
    // 水晶玉(光の強さ gfx.glow)
    const g = gfx.glow + 0.08 * Math.sin(gfx.t * 3);
    const halo = Math.max(0, g);
    for (let r = 26; r > 14; r -= 2) {
      gfx.ctx.globalAlpha = Math.min(0.5, halo * 0.12 * (27 - r) / 6);
      ellipse(96, 61, r, r, "#b98cff");
    }
    gfx.ctx.globalAlpha = 1;
    ellipse(96, 61, 12, 12, "#3a2c78");
    ellipse(96, 61, 11, 11, lerpC("#4a3a9a", "#d8c8ff", Math.min(1, g)));
    ellipse(95, 62, 7, 7, lerpC("#6a58c0", "#ffffff", Math.min(1, g)));
    // 中で渦をまく光
    for (let i = 0; i < 6; i++) {
      const a = gfx.t * (1.4 + g) + i * (Math.PI / 3);
      const r = 4 + 3 * Math.sin(gfx.t * 0.8 + i);
      px(96 + Math.cos(a) * r, 61 + Math.sin(a) * r * 0.8, g > 0.6 ? "#fff8d0" : "#c8b8ff");
    }
    rect(90, 55, 2, 2, "#ffffff"); px(92, 54, "#e8e0ff"); // つや
    // ろうそく(左右)
    for (const x of [30, 160]) {
      rect(x, 64, 5, 12, "#e8dcc0"); rect(x, 64, 1, 12, "#c8b898"); rect(x - 2, 76, 9, 2, PAL.goldD);
      const f = Math.sin(gfx.t * 9 + x) > 0 ? 1 : 0;
      ellipse(x + 2 + f * 0.4, 60, 2, 3, "#ffb040"); rect(x + 2, 59 + f, 1, 2, "#fff4c0");
      gfx.ctx.globalAlpha = 0.12; ellipse(x + 2, 60, 9, 9, "#ffc060"); gfx.ctx.globalAlpha = 1;
    }
  }
  function lerpC(a, b, t) {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = p(a), B = p(b);
    return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
  }
  function drawSparks() {
    gfx.sparks = gfx.sparks.filter((s) => s.life > 0);
    for (const s of gfx.sparks) {
      s.x += s.vx; s.y += s.vy; s.vy += 0.02; s.life--;
      px(s.x, s.y, s.life > 10 ? "#fff8d0" : "#b98cff");
    }
    if (gfx.flash > 0) {
      gfx.ctx.globalAlpha = Math.min(1, gfx.flash);
      rect(0, 0, W, H, "#fffaf0");
      gfx.ctx.globalAlpha = 1;
      gfx.flash -= 0.05;
    }
  }
  function burst(n = 40) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 0.4 + Math.random() * 1.4;
      gfx.sparks.push({ x: 96, y: 61, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.4, life: 20 + Math.floor(Math.random() * 30) });
    }
  }
  function frame(now) {
    if (!gfx.cv) return;
    const dt = Math.min(0.1, (now - (gfx.last || now)) / 1000);
    gfx.last = now;
    gfx.t += dt;
    gfx.glow += (gfx.glowTo - gfx.glow) * Math.min(1, dt * 2.5);
    if (gfx.mood === "focus" && Math.random() < 0.3) gfx.sparks.push({ x: 84 + Math.random() * 24, y: 66, vx: 0, vy: -0.3 - Math.random() * 0.3, life: 30 });
    drawBack(); drawTeller(); drawTable(); drawSparks();
    gfx.raf = requestAnimationFrame(frame);
  }
  function startGfx() {
    gfx.cv = $("#ft-canvas");
    if (!gfx.cv) return;
    gfx.ctx = gfx.cv.getContext("2d");
    cancelAnimationFrame(gfx.raf);
    gfx.last = 0; gfx.glow = gfx.glowTo = 0.25; gfx.mood = "idle"; gfx.sparks = []; gfx.flash = 0;
    gfx.raf = requestAnimationFrame(frame);
  }
  function stopGfx() { cancelAnimationFrame(gfx.raf); gfx.raf = 0; }
  // テスト・スクリーンショット用:1コマ描く
  function drawOnce(t) { if (!gfx.ctx) { gfx.cv = $("#ft-canvas"); gfx.ctx = gfx.cv && gfx.cv.getContext("2d"); } if (!gfx.ctx) return; if (t != null) gfx.t = t; drawBack(); drawTeller(); drawTable(); drawSparks(); }

  // ---- メッセージウィンドウ ----
  let token = 0; // 画面を出たら、進行中の文字送り・待ちを止める
  let typing = null; // { done() }
  const wait = (ms, tk) => new Promise((res) => setTimeout(() => res(tk === token), ms));
  function say(text, tk) {
    const el = $("#ft-text");
    $("#ft-choices").innerHTML = "";
    $("#ft-next").hidden = true;
    return new Promise((res) => {
      let i = 0;
      const chars = Array.from(text);
      el.textContent = "";
      const finish = () => { clearInterval(iv); el.textContent = text; typing = null; res(tk === token); };
      const iv = setInterval(() => {
        if (tk !== token) { clearInterval(iv); typing = null; res(false); return; }
        i++;
        el.textContent = chars.slice(0, i).join("");
        if (i >= chars.length) finish();
      }, 28);
      typing = { done: finish };
    });
  }
  // 選択肢を出して、押されたものの値を返す(画面を出たら null)
  function choose(items, tk, cls = "") {
    const box = $("#ft-choices");
    box.className = "ft-choices " + cls;
    box.innerHTML = items.map((it, i) => `<button type="button" class="ft-choice${it.sub ? " has-sub" : ""}${it.cls ? " " + it.cls : ""}" data-i="${i}">${it.html || UI().esc(it.label)}${it.sub ? `<small>${it.sub}</small>` : ""}</button>`).join("");
    const first = $(".ft-choice", box);
    if (first) first.focus({ preventScroll: true });
    return new Promise((res) => {
      let chk = 0;
      const on = (e) => {
        const b = e.target.closest(".ft-choice");
        if (!b) return;
        clearInterval(chk);
        box.removeEventListener("click", on);
        box.innerHTML = "";
        res(tk === token ? items[+b.dataset.i].value : null);
      };
      box.addEventListener("click", on);
      chk = setInterval(() => { if (tk !== token) { clearInterval(chk); box.removeEventListener("click", on); res(null); } }, 300);
    });
  }
  // v2.0.3:キャラ選択(キャラ一覧と同じ並び順+「占っていない順」・昇順/降順。main.js の CharSort を使う)
  let ftSort = "new", ftDir = "asc";
  function chooseChar(tk) {
    const box = $("#ft-choices");
    box.className = "ft-choices chars";
    const CS = global.CharSort;
    return new Promise((res) => {
      let chk = 0;
      const draw = () => {
        const all = S().list();
        const o = CS ? CS.options(all, ftSort) : null;
        if (o) ftSort = o.key;
        const list = CS ? CS.sort(all, ftSort, ftDir) : all;
        box.innerHTML = (o ? `<div class="ft-sortbar"><label>並び順 <select class="ft-sort" aria-label="キャラの並び順">${o.html}</select></label><button type="button" class="ft-dir">${ftDir === "desc" ? "降順 ▼" : "昇順 ▲"}</button></div>` : "")
          + list.map((c) => `<button type="button" class="ft-choice has-sub ft-char" data-id="${UI().esc(c.id)}">${UI().charIcon(c, "small")}<span class="ft-cn"><span>${UI().esc(c.name)}${UI().genderMark(c)}</span><small>${UI().esc(c.className)}${YS().ofChar(c) ? " ・ 占いずみ" : ""}</small></span></button>`).join("")
          + `<button type="button" class="ft-choice ft-leave" data-id="leave">館を出る</button>`;
        const sel = $(".ft-sort", box);
        if (sel) sel.value = ftSort;
      };
      const off = () => { clearInterval(chk); box.removeEventListener("click", on); box.removeEventListener("change", onCh); };
      const on = (e) => {
        if (e.target.closest(".ft-dir")) { ftDir = ftDir === "desc" ? "asc" : "desc"; draw(); return; }
        const b = e.target.closest(".ft-choice");
        if (!b) return;
        off(); box.innerHTML = "";
        res(tk === token ? b.dataset.id : null);
      };
      const onCh = (e) => { if (e.target.matches(".ft-sort")) { ftSort = e.target.value; draw(); } };
      box.addEventListener("click", on); box.addEventListener("change", onCh);
      chk = setInterval(() => { if (tk !== token) { off(); res(null); } }, 300);
      draw();
    });
  }
  // 「▼」を出して、押すまで待つ
  function next(tk) {
    const n = $("#ft-next");
    n.hidden = false;
    return new Promise((res) => {
      const mw = $("#ft-mwin");
      const on = () => { mw.removeEventListener("click", on); n.hidden = true; res(tk === token); };
      mw.addEventListener("click", on);
    });
  }
  function setTicket() {
    const t = YS() ? YS().tickets() : 0;
    const el = $("#ft-ticket");
    if (el) el.innerHTML = `占い券 <b>${t}</b>枚`;
  }

  // ---- 進行 ----
  const QUESTION_LINES = [
    "では、聞かせておくれ。戦いで、いちばん大事なものは何だい?",
    "ふむ……。あなたは朝型かい?それとも夜型かい?",
    "戦いのさなか、いちばん気になるのはどれだい?",
    "目の前に危ない橋がある。あなたは渡るかい?",
    "最後だよ。好きな数字をひとつ、思い浮かべておくれ。",
  ];
  const TYPE_LINES = {
    通常: "素直な星だね。条件がそろえば、きっと力を貸してくれるよ。",
    表裏: "光と影、両方を背負う星だね。条件がそろわないときは、裏目に出るから気をつけな。",
    トレードオフ: "いつも働く力だけど、そのぶん代償もいつも付いてくる星だよ。",
    特殊: "……これは、めったに見ない、とんがった星だ。使いこなせるかは、あなたしだいだね。",
  };
  async function run() {
    const tk = ++token;
    const stage = $("#ft-stage");
    stage.classList.remove("open", "shown", "leaving");
    $("#ft-result").hidden = true;
    $("#ft-text").textContent = "";
    $("#ft-choices").innerHTML = "";
    setTicket();
    // 入場:暗い中に看板 → 幕が開く → グラフィックウィンドウ → メッセージウィンドウ
    // v2.0.3:入場の演出は、画面をタップ(クリック)すると飛ばせる(ガトー指示)
    void stage.offsetWidth;
    stage.classList.remove("skip");
    stage.classList.add("entering");
    startGfx();
    let skipped = false, wake = null;
    introSkip = () => { skipped = true; stage.classList.add("skip", "open", "shown"); if (wake) wake(); };
    const waitI = (ms) => (skipped ? Promise.resolve(tk === token) : new Promise((res) => { const id = setTimeout(() => { wake = null; res(tk === token); }, ms); wake = () => { clearTimeout(id); wake = null; res(tk === token); }; }));
    const steps = [[1300, "open"], [900, "shown"], [700, null]];
    for (const [ms, cls] of steps) { if (!(await waitI(ms))) { introSkip = null; return; } if (cls) stage.classList.add(cls); }
    introSkip = null;
    await talk(tk);
  }
  async function talk(tk) {
    if (!(await say("……ようこそ、占いの館へ。あなたの仲間の運命を、この水晶玉で占ってあげよう。", tk))) return;
    if (!(await next(tk))) return;
    for (;;) {
      setTicket();
      const chars = S().list();
      if (!YS() || YS().tickets() < 1) {
        if (!(await say("……おや、占い券をお持ちでないようだね。アーケードで★を手にしたら、★の数だけ占い券がもらえるよ。またおいで。", tk))) return;
        const v = await choose([{ label: "館を出る", value: "leave" }], tk);
        if (v) leave();
        return;
      }
      if (!chars.length) {
        if (!(await say("……占う相手がいないようだね。まずはキャラ作成で、仲間を作っておいで。", tk))) return;
        const v = await choose([{ label: "館を出る", value: "leave" }], tk);
        if (v) leave();
        return;
      }
      if (!(await say(`占い券は${YS().tickets()}枚あるね。だれの運命を占おうか?`, tk))) return;
      const id = await chooseChar(tk);   // v2.0.3:並び順つき
      if (!id) return;
      if (id === "leave") { leave(); return; }
      const c = S().find(id);
      if (!c) continue;
      if (YS().ofChar(c)) {
        if (!(await say(`おや、${c.name}はもう占ってあるね。占い直すと、今のマイスキルは消えて、新しい星に変わるよ。`, tk))) return;
        const v = await choose([{ label: "占い直す", value: "go" }, { label: "やめる", value: "back" }], tk);
        if (!v) return;
        if (v === "back") continue;
      }
      if (!(await say(`${c.name}だね。占い券を1枚いただくよ。いいかい?`, tk))) return;
      const ok = await choose([{ label: "お願いします", value: "go" }, { label: "やめる", value: "back" }], tk);
      if (!ok) return;
      if (ok === "back") continue;
      const answers = await ask(c, tk);
      if (!answers) return;
      if (!(await reveal(c, answers, tk))) return;
      const more = YS().tickets() > 0;
      const v = await choose([...(more ? [{ label: "ほかの仲間も占う", value: "more" }] : []), { label: "館を出る", value: "leave" }], tk);
      if (!v) return;
      $("#ft-result").hidden = true;
      gfx.mood = "idle"; gfx.glowTo = 0.25;
      if (v === "leave") { leave(); return; }
    }
  }
  async function ask(c, tk) {
    const Q = YS().Q, ans = [];
    gfx.mood = "focus"; gfx.glowTo = 0.4;
    for (let i = 0; i < Q.length; i++) {
      if (!(await say(QUESTION_LINES[i], tk))) return null;
      const opts = Q[i].a ? Object.keys(Q[i].a).map((k) => ({ label: k, value: k })) : Array.from({ length: 9 }, (_, k) => ({ label: String(k + 1), value: String(k + 1) }));
      const v = await choose(opts, tk, Q[i].a ? (opts.length > 3 ? "q6" : "q3") : "nums");
      if (!v) return null;
      ans.push(v);
      gfx.glowTo = 0.4 + 0.12 * (i + 1);
    }
    return ans;
  }
  async function reveal(c, answers, tk) {
    // 占い券はここで使う(質問の途中でやめたら使わない)
    if (!YS().useTicket()) { await say("……おや、占い券が足りないようだね。", tk); return true; }
    S().setYourSkill(c.id, answers);
    setTicket();
    if (!(await say("……では、水晶玉をのぞいてみよう……", tk))) return false;
    gfx.mood = "focus"; gfx.glowTo = 1.3;
    $("#ft-stage").classList.add("charging");
    if (!(await wait(1600, tk))) return false;
    gfx.mood = "reveal"; gfx.flash = 1.2; burst(60);
    $("#ft-stage").classList.remove("charging");
    $("#ft-stage").classList.add("revealed");
    setTimeout(() => $("#ft-stage").classList.remove("revealed"), 900);
    if (!(await wait(700, tk))) return false;
    const saved = S().find(c.id);
    const y = YS().ofChar(saved);
    const box = $("#ft-result");
    box.innerHTML = `<div class="ft-rh">${UI().charIcon(saved, "small")}<span><b>${UI().esc(saved.name)}</b>のマイスキル</span></div>${UI().ysLines(y)}`;
    box.hidden = false;
    if (!(await say(`見えた……!${saved.name}の星は、これだよ。`, tk))) return false;
    if (!(await next(tk))) return false;
    if (!(await say(TYPE_LINES[y.type] || TYPE_LINES.通常, tk))) return false;
    if (!(await next(tk))) return false;
    if (!(await say("マイスキルは、バトル準備でキャラごとに ON・OFF できるよ。うまく使っておくれ。", tk))) return false;
    return true;
  }
  let leaveHook = null;
  let introSkip = null; // v2.0.3:入場の演出の途中ならタップで飛ばす
  async function leave() {
    const tk = ++token;
    const stage = $("#ft-stage");
    stage.classList.remove("skip");
    stage.classList.add("leaving");
    stage.classList.remove("shown");
    await wait(700, tk);
    if (tk !== token) return;
    if (leaveHook) leaveHook();
  }
  function enter(onLeave) { leaveHook = onLeave || leaveHook; run(); }
  function exit() { token++; introSkip = null; stopGfx(); const st = $("#ft-stage"); if (st) st.classList.remove("entering", "open", "shown", "leaving", "charging", "revealed", "skip"); }
  // メッセージウィンドウを押すと、文字送りを最後まで
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#ft-exit")) { leave(); return; } if (introSkip && e.target.closest && e.target.closest("#ft-stage")) { introSkip(); return; } if (typing && e.target.closest && e.target.closest("#ft-mwin") && !e.target.closest(".ft-choice")) typing.done(); });

  global.Fortune = { enter, exit, drawOnce, _gfx: gfx, _skipIntro: () => introSkip && introSkip(), _chooseChar: chooseChar };
})(window);
