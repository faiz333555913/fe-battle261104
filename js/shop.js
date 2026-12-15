// v2.0.5:アーケードの店(武器屋・道具屋・錬成)を、占いの館(js/fortune.js)と同じ「画面いっぱいの別の画面」に。
//   入ると幕が開く → 看板 → グラフィックウィンドウ(店の中+店のお姉さんの顔グラ)とメッセージウィンドウ。
//   お姉さんと話して、武器をもらう・錬成する・品物を選ぶ。店の決まり(いつ出るか・何が並ぶか・錬成の範囲・1回だけ)は今までと同じ。
//   中身の処理は main.js(shopApi)→ arcade.js(buyWeapon / forgeWeapon / buyShopItem / leaveShop)で、この画面は見せ方だけ。
//   顔グラは assets/faces/shop_f_*.png(96×96・16色・背景透明。ガトーが Gemini で作った絵を tools/make_shop_faces.py で加工)。
(function (global) {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const UI = () => global.UI;

  // ---- 顔グラ(表情) ----
  const FACES = { normal: "normal", smile: "smile", wink: "wink", serious: "serious", trouble: "trouble" };
  const faceImg = {};
  function loadFaces() {
    for (const k of Object.keys(FACES)) {
      if (faceImg[k]) continue;
      const im = new Image();
      im.src = `assets/faces/shop_f_${FACES[k]}.png`;
      faceImg[k] = im;
    }
  }

  // ---- グラフィックウィンドウ(192×108。店の中。まん中にお姉さん、手前にカウンター) ----
  const W = 192, H = 108;
  const gfx = { cv: null, ctx: null, t: 0, raf: 0, last: 0, face: "normal", laguz: false, sparks: [], flash: 0, hammer: 0, bob: 0 };
  const PAL = {
    wall: "#2a1c18", wallD: "#1d1310", wallL: "#3a2820", beam: "#4a2e1c", beamD: "#2e1c10",
    shelf: "#6a4426", shelfD: "#43291a", shelfL: "#8a5c34", gold: "#d8b75a", goldD: "#9a7a2a",
    steel: "#c8d0dc", steelD: "#7d8898", wood: "#8a5a30", counter: "#5a3420", counterL: "#7a4a2a", counterD: "#3a2014",
    navy: "#0d1220", navyL: "#1a2340",
  };
  function px(x, y, c) { gfx.ctx.fillStyle = c; gfx.ctx.fillRect(x | 0, y | 0, 1, 1); }
  function rect(x, y, w, h, c) { gfx.ctx.fillStyle = c; gfx.ctx.fillRect(x | 0, y | 0, w | 0, h | 0); }
  function ellipse(cx, cy, rx, ry, c) {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
      const d = 1 - ((y - cy) / ry) ** 2;
      if (d < 0) continue;
      const hw = rx * Math.sqrt(d);
      rect(Math.round(cx - hw), y, Math.round(hw * 2) + 1, 1, c);
    }
  }
  // 壁(板張り)・はり・ランプ
  function drawBack() {
    for (let y = 0; y < H; y++) rect(0, y, W, 1, PAL.wall);
    for (let x = 0; x < W; x += 12) { rect(x, 0, 1, H, PAL.wallD); rect(x + 1, 0, 1, H, PAL.wallL); }
    for (let x = 6; x < W; x += 24) for (let y = 18; y < H; y += 22) px(x, y, PAL.wallD); // 板のふし
    rect(0, 0, W, 6, PAL.beam); rect(0, 6, W, 1, PAL.beamD);
    // ランプの明かり(上から、ゆらぐ)
    for (let i = 0; i < 4; i++) {
      gfx.ctx.globalAlpha = 0.025 + 0.008 * Math.sin(gfx.t * 5);
      ellipse(96, 8, 90 - i * 18, 34 - i * 7, "#ffc060");
    }
    gfx.ctx.globalAlpha = 1;
  }
  // 棚(左右)。武器屋は武器、道具屋はびんと袋
  function drawShelves() {
    for (const [x0, x1] of [[2, 44], [148, 190]]) {
      for (const y of [30, 52, 74]) {
        rect(x0, y, x1 - x0, 3, PAL.shelf); rect(x0, y, x1 - x0, 1, PAL.shelfL); rect(x0, y + 3, x1 - x0, 1, PAL.shelfD);
      }
      rect(x0, 24, 2, 70, PAL.shelfD); rect(x1 - 2, 24, 2, 70, PAL.shelfD);
      if (!gfx.laguz) {
        // 剣・槍・斧・弓(立てかけ)
        const items = [
          (x, y) => { rect(x, y - 18, 2, 14, PAL.steel); px(x, y - 19, PAL.steel); rect(x - 2, y - 4, 6, 1, PAL.gold); rect(x, y - 3, 2, 3, PAL.wood); },
          (x, y) => { rect(x, y - 20, 1, 20, PAL.wood); rect(x - 1, y - 23, 3, 3, PAL.steel); px(x, y - 24, PAL.steel); },
          (x, y) => { rect(x, y - 18, 1, 18, PAL.wood); rect(x + 1, y - 18, 5, 6, PAL.steelD); rect(x + 1, y - 18, 4, 5, PAL.steel); },
          (x, y) => { for (let i = 0; i < 18; i++) px(x + Math.round(3 * Math.sin((i / 17) * Math.PI)), y - 18 + i, PAL.wood); rect(x, y - 18, 1, 18, "#e8dcc0"); },
        ];
        [30, 52, 74].forEach((y, r) => { for (let i = 0; i < 4; i++) items[(i + r + (x0 > 100 ? 2 : 0)) % 4](x0 + 6 + i * 9, y); });
      } else {
        const cols = ["#5ab0e0", "#e05a7a", "#7ad070", "#e0c050", "#b080e0"];
        [30, 52, 74].forEach((y, r) => {
          for (let i = 0; i < 5; i++) {
            const x = x0 + 4 + i * 8, c = cols[(i + r + (x0 > 100 ? 1 : 0)) % cols.length];
            if ((i + r) % 3 === 2) { ellipse(x + 2, y - 4, 3, 4, "#a07848"); rect(x + 1, y - 9, 3, 2, "#7a5430"); continue; } // 袋
            rect(x, y - 8, 5, 8, c); rect(x + 1, y - 10, 3, 2, "#e8dcc0"); px(x + 1, y - 7, "#ffffff");
          }
        });
      }
    }
  }
  // お姉さん(顔グラ 96×96 を 1:1 で。息をするように1ドットだけ上下)
  function drawKeeper() {
    const im = faceImg[gfx.face] || faceImg.normal;
    const bob = Math.sin(gfx.t * 1.6) > 0.6 ? -1 : 0;
    if (im && im.complete && im.naturalWidth) gfx.ctx.drawImage(im, 48, 12 + bob, 96, 96);
  }
  // カウンター(手前)と金床・天秤
  function drawCounter() {
    rect(0, 94, W, 14, PAL.counter); rect(0, 94, W, 2, PAL.counterL); rect(0, 96, W, 1, PAL.counterD);
    for (let x = 8; x < W; x += 32) rect(x, 98, 1, 10, PAL.counterD);
    // 金床(右)
    rect(150, 88, 20, 3, "#5a6070"); rect(148, 86, 24, 3, "#7a8090"); rect(148, 86, 24, 1, "#a0a8b8"); rect(155, 91, 10, 3, "#4a505e");
    // つち(錬成のときに振る)
    const a = gfx.hammer > 0 ? Math.abs(Math.sin(gfx.hammer * 6)) : 0;
    const hx = 166, hy = 78 - Math.round(a * 8);
    rect(hx, hy, 2, 10, PAL.wood); rect(hx - 3, hy - 2, 8, 4, "#8a90a0"); rect(hx - 3, hy - 2, 8, 1, "#c0c8d4");
    // 天秤(左)
    rect(30, 80, 1, 14, PAL.goldD); rect(22, 80, 17, 1, PAL.gold);
    for (const x of [23, 37]) { rect(x - 3, 86, 7, 1, PAL.gold); px(x - 3, 85, PAL.gold); px(x + 3, 85, PAL.gold); }
    rect(27, 93, 7, 1, PAL.goldD);
  }
  function drawSparks() {
    gfx.sparks = gfx.sparks.filter((s) => s.life > 0);
    for (const s of gfx.sparks) {
      s.x += s.vx; s.y += s.vy; s.vy += 0.06; s.life--;
      px(s.x, s.y, s.life > 12 ? "#fff8d0" : "#ffb040");
    }
    if (gfx.flash > 0) {
      gfx.ctx.globalAlpha = Math.min(1, gfx.flash);
      rect(0, 0, W, H, "#fff6e0");
      gfx.ctx.globalAlpha = 1;
      gfx.flash -= 0.05;
    }
  }
  function burst(n = 24, x = 160, y = 86) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * Math.random(), v = 0.6 + Math.random() * 1.6;
      gfx.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 14 + Math.floor(Math.random() * 20) });
    }
  }
  function drawAll() { drawBack(); drawShelves(); drawKeeper(); drawCounter(); drawSparks(); }
  function frame(now) {
    if (!gfx.cv) return;
    const dt = Math.min(0.1, (now - (gfx.last || now)) / 1000);
    gfx.last = now; gfx.t += dt;
    if (gfx.hammer > 0) {
      const before = Math.floor(gfx.hammer * 6 / Math.PI);
      gfx.hammer += dt;
      if (Math.floor(gfx.hammer * 6 / Math.PI) !== before) burst(10);
    }
    drawAll();
    gfx.raf = requestAnimationFrame(frame);
  }
  function startGfx() {
    gfx.cv = $("#sp-canvas");
    if (!gfx.cv) return;
    gfx.ctx = gfx.cv.getContext("2d");
    cancelAnimationFrame(gfx.raf);
    gfx.last = 0; gfx.sparks = []; gfx.flash = 0; gfx.hammer = 0; gfx.face = "normal";
    gfx.raf = requestAnimationFrame(frame);
  }
  function stopGfx() { cancelAnimationFrame(gfx.raf); gfx.raf = 0; }
  function drawOnce(t) { if (!gfx.ctx) { gfx.cv = $("#sp-canvas"); gfx.ctx = gfx.cv && gfx.cv.getContext("2d"); } if (!gfx.ctx) return; if (t != null) gfx.t = t; drawAll(); }

  // ---- メッセージウィンドウ(占いの館と同じしくみ) ----
  let token = 0;
  let typing = null;
  const wait = (ms, tk) => new Promise((res) => setTimeout(() => res(tk === token), ms));
  function say(text, tk, face) {
    if (face) gfx.face = face;
    const el = $("#sp-text");
    $("#sp-choices").innerHTML = "";
    $("#sp-next").hidden = true;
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
      }, 26);
      typing = { done: finish };
    });
  }
  // 選択肢。items: { label | html, value, sub, cls, disabled }
  function choose(items, tk, cls = "") {
    const box = $("#sp-choices");
    box.className = "ft-choices sp-choices " + cls;
    box.innerHTML = items.map((it, i) => `<button type="button" class="ft-choice${it.sub ? " has-sub" : ""}${it.cls ? " " + it.cls : ""}" data-i="${i}"${it.disabled ? " disabled" : ""}>${it.html || UI().esc(it.label)}${it.sub ? `<small>${it.sub}</small>` : ""}</button>`).join("");
    const first = $(".ft-choice:not([disabled])", box);
    if (first) first.focus({ preventScroll: true });
    box.scrollTop = 0;
    return new Promise((res) => {
      let chk = 0;
      const on = (e) => {
        const b = e.target.closest(".ft-choice");
        if (!b || b.disabled) return;
        clearInterval(chk);
        box.removeEventListener("click", on);
        box.innerHTML = "";
        res(tk === token ? items[+b.dataset.i].value : null);
      };
      box.addEventListener("click", on);
      chk = setInterval(() => { if (tk !== token) { clearInterval(chk); box.removeEventListener("click", on); res(null); } }, 300);
    });
  }
  function next(tk) {
    const n = $("#sp-next");
    n.hidden = false;
    return new Promise((res) => {
      const mw = $("#sp-mwin");
      const on = (e) => { if (e.target.closest(".ft-choice")) return; mw.removeEventListener("click", on); n.hidden = true; res(tk === token); };
      mw.addEventListener("click", on);
    });
  }
  // 右上の札(持っている武器の数・もらった/錬成した)
  function setInfo(s) {
    const el = $("#sp-info");
    if (!el || !s) return;
    // v2.0.7:道具屋も武器屋と同じ札(もらう・錬成)
    el.innerHTML = s.laguz
      ? `もらう <b>${s.bought ? "済" : "1つ"}</b>${s.forgeList.length ? ` ・ 錬成 <b>${s.forged ? "済" : "1回"}</b>` : ""}`
      : `武器 <b>${s.held.length}</b>/${s.limit} ・ もらう <b>${s.bought ? "済" : "1つ"}</b>${s.gearItems && s.gearItems.length ? ` ・ 道具 <b>${s.gearBought ? "済" : "1つ"}</b>` : ""} ・ 錬成 <b>${s.forged ? "済" : "1本"}</b>`;
    el.hidden = !el.innerHTML;
  }
  function showResult(html) {
    const box = $("#sp-result");
    box.innerHTML = html; box.hidden = !html;
  }

  // ---- 進行 ----
  let api = null;
  let leaveHook = null;
  let introSkip = null;
  const S = () => (api ? api.state() : null);
  async function run() {
    const tk = ++token;
    const stage = $("#sp-stage");
    stage.classList.remove("open", "shown", "leaving", "skip", "forging", "forged");
    showResult("");
    $("#sp-text").textContent = "";
    $("#sp-choices").innerHTML = "";
    const s = S();
    if (!s) { if (leaveHook) leaveHook(); return; }
    gfx.laguz = !!s.laguz;
    $("#sp-sign").innerHTML = s.laguz ? "<small>― Item Shop ―</small>道具屋" : "<small>― Weapon Shop ―</small>武器屋";
    $("#sp-exit").hidden = false; // v2.0.7:道具屋も「店を出る」で出る(品物を選んでも出ない)
    setInfo(s);
    loadFaces();
    void stage.offsetWidth;
    stage.classList.add("entering");
    startGfx();
    let skipped = false, wake = null;
    introSkip = () => { skipped = true; stage.classList.add("skip", "open", "shown"); if (wake) wake(); };
    const waitI = (ms) => (skipped ? Promise.resolve(tk === token) : new Promise((res) => { const id = setTimeout(() => { wake = null; res(tk === token); }, ms); wake = () => { clearTimeout(id); wake = null; res(tk === token); }; }));
    for (const [ms, cls] of [[1300, "open"], [900, "shown"], [600, null]]) { if (!(await waitI(ms))) { introSkip = null; return; } if (cls) stage.classList.add(cls); }
    introSkip = null;
    if (s.laguz) await talkLaguz(tk); else await talkBeorc(tk);
  }

  async function talkBeorc(tk, greet = true) {
    let s = S();
    if (greet) {
    const hello = s.part2
      ? `いらっしゃい!${s.stage}体目まで勝ち抜くなんて、さすがだね。今日は★3〜5のいい品を出しておいたよ。`
      : `いらっしゃい!${s.stage}体目突破、おめでとう。ここは闘技場のそばの武器屋だよ。`;
    if (!(await say(hello, tk, "smile"))) return;
    if (!(await next(tk))) return;
    if (!(await say(`並べた${s.options.length}つの武器から、1つだけタダで持っていっていいよ。錬成も1本だけしてあげる。`, tk, "normal"))) return;
    if (!(await next(tk))) return;
    if (s.gearItems.length) {
      if (!(await say("それと、魔法を使う人には道具屋の品物も1つあげてるの。指輪や腕輪、見ていってね。", tk, "wink"))) return;
      if (!(await next(tk))) return;
    }
    }
    for (;;) {
      s = S(); if (!s) return;
      setInfo(s);
      if (!(await say(s.bought && s.forged && (!s.gearItems.length || s.gearBought) ? "ほかに用はあるかな?" : "さあ、何にする?", tk, "normal"))) return;
      const v = await choose([
        { label: "武器をもらう", value: "buy", sub: s.bought ? "もらいました" : `${s.options.length}つから1つ` },
        ...(s.gearItems.length ? [{ label: "道具をもらう", value: "gear", sub: s.gearBought ? "もらいました" : `${s.gearItems.length}つから1つ` }] : []),
        { label: "錬成する", value: "forge", sub: s.forged ? "錬成しました" : `★${s.forgeMax}以下を1本` },
        { label: "店を出る", value: "leave", cls: "ft-leave", sub: "次の戦いへ" },
      ], tk, "q3");
      if (!v) return;
      if (v === "buy" && !(await buyFlow(tk))) return;
      if (v === "gear" && !(await itemFlow(tk, true))) return;
      if (v === "forge" && !(await forgeFlow(tk))) return;
      if (v === "leave") { if (await leaveFlow(tk)) return; if (tk !== token) return; }
    }
  }
  const back = { label: "もどる", value: "back", cls: "ft-leave" };
  async function buyFlow(tk) {
    let s = S();
    if (s.bought) { if (!(await say("武器は1つまでなの。ごめんね、決まりだから。", tk, "trouble"))) return false; return next(tk); }
    if (!s.options.length) { if (!(await say("あれ……今は並べられる武器がないみたい。", tk, "trouble"))) return false; return next(tk); }
    if (!(await say("どれでも1つ、持っていっていいよ。", tk, "smile"))) return false;
    const id = await choose([...s.options.map((o) => ({ html: o.html, value: o.id, cls: "sp-wcard" })), back], tk, "wcards");
    if (!id) return false;
    if (id === "back") return true;
    const name = s.options.find((o) => o.id === id).name;
    let give = null;
    if (s.full) {
      if (!(await say(`持てる武器は${s.limit}つまでだね。${name}の代わりに、どれを置いていく?`, tk, "trouble"))) return false;
      give = await choose([...s.held.map((o) => ({ html: o.html, value: o.id, cls: "sp-wcard" })), back], tk, "wcards");
      if (!give) return false;
      if (give === "back") return true;
    }
    const gname = give ? s.held.find((o) => o.id === give).name : "";
    if (!(await say(give ? `${gname}を置いて、${name}を持っていくね。いい?` : `${name}だね。いい?`, tk, "normal"))) return false;
    const ok = await choose([{ label: "これにする", value: "go" }, { label: "やめる", value: "back" }], tk);
    if (!ok) return false;
    if (ok === "back") return true;
    if (!api.buy(id, give)) { if (!(await say("あれ、うまくいかなかったみたい。", tk, "trouble"))) return false; return next(tk); }
    setInfo(S());
    if (!(await say(`まいどあり!${name}、大事に使ってね。`, tk, "wink"))) return false;
    return next(tk);
  }
  async function forgeFlow(tk) {
    let s = S();
    if (s.forged) { if (!(await say("錬成は1本だけなの。また今度ね。", tk, "trouble"))) return false; return next(tk); }
    const list = s.forgeList;
    if (!list.some((o) => o.ok)) { if (!(await say(s.laguz ? "錬成できる牙や爪がないみたい。" : `錬成できるのは★${s.forgeMax}以下で、まだ錬成していない武器だけなの。今の持ち物だと……ちょっと無理かな。`, tk, "trouble"))) return false; return next(tk); }
    const rule = s.laguz
      ? `どれを鍛える?威力・命中・必殺・重さのどれかと、特殊効果が1つ(${s.fxList})付くよ。錬成ずみでも、やり直せるからね。`
      : `どれを鍛える?★${s.forgeMax}以下の武器を1本だけ。威力・命中・必殺・重さのどれが伸びるかは、打ってみてのお楽しみ。`;
    if (!(await say(rule, tk, "serious"))) return false;
    const id = await choose([...list.map((o) => ({ html: o.html, value: o.id, cls: "sp-wcard", sub: o.why, disabled: !o.ok })), back], tk, "wcards");
    if (!id) return false;
    if (id === "back") return true;
    const o = list.find((x) => x.id === id);
    if (!(await say(o.redo ? `${o.name}を錬成しなおすね。今の錬成は消えて、新しく決まるよ。いい?` : `${o.name}を錬成するね。いい?`, tk, "serious"))) return false;
    const ok = await choose([{ label: "お願いします", value: "go" }, { label: "やめる", value: "back" }], tk);
    if (!ok) return false;
    if (ok === "back") return true;
    const r = api.forge(id);
    if (!r) { if (!(await say("あれ、うまくいかなかったみたい。", tk, "trouble"))) return false; return next(tk); }
    setInfo(S());
    // 錬成の演出:つちを振って火花 → 光る
    const stage = $("#sp-stage");
    if (!(await say("……えいっ!", tk, "serious"))) return false;
    gfx.hammer = 0.001; stage.classList.add("forging");
    if (!(await wait(1500, tk))) return false;
    gfx.hammer = 0; gfx.flash = 1.1; burst(40);
    stage.classList.remove("forging"); stage.classList.add("forged");
    setTimeout(() => stage.classList.remove("forged"), 900);
    if (!(await wait(500, tk))) return false;
    showResult(`<p class="sp-rh">錬成した武器</p>${r.html}<p class="sp-parts">${UI().esc(r.parts)}</p>`);
    if (!(await say(`できた!${r.parts}。いい仕上がりでしょ?`, tk, "wink"))) return false;
    const go = await next(tk);
    showResult("");
    return go;
  }
  // 店を出る。true=出た(または画面を離れた)
  async function leaveFlow(tk) {
    const s = S();
    const notYet = s && ((!s.bought && (s.laguz ? s.items.length : s.options.length)) || (s.gearItems && s.gearItems.length && !s.gearBought));
    if (notYet) {
      if (!(await say(`まだ${s.laguz ? "品物" : !s.bought && s.options.length ? "武器" : "道具"}を持っていってないけど、本当に出る?`, tk, "trouble"))) return true;
      const v = await choose([{ label: "店を出る", value: "go" }, { label: "もどる", value: "back" }], tk);
      if (!v) return true;
      if (v === "back") return false;
    }
    if (!(await say("またね!次の戦いも応援してるよ。", tk, "smile"))) return true;
    await wait(700, tk);
    if (tk !== token) return true;
    api.leave();
    leave();
    return true;
  }

  // v2.0.7:道具屋もベオクの武器屋と同じ画面の流れ(品物をもらう・錬成する・店を出る)。品物を選んでも店を出ない(ガトー指示)
  async function talkLaguz(tk, greet = true) {
    let s = S();
    if (greet) {
      if (!(await say(`いらっしゃい!${s.stage}体目突破、おめでとう。ここは闘技場のそばの道具屋だよ。`, tk, "smile"))) return;
      if (!(await next(tk))) return;
      const fl = s.forgeList.length;
      if (!(await say(`並べた${s.items.length}つの品物から、1つだけタダで持っていっていいよ。${fl ? "牙や爪の錬成も1回だけしてあげる。" : ""}`, tk, "normal"))) return;
      if (!(await next(tk))) return;
    }
    for (;;) {
      s = S(); if (!s) return;
      setInfo(s);
      if (!(await say(s.bought && (s.forged || !s.forgeList.length) ? "ほかに用はあるかな?" : "さあ、何にする?", tk, "normal"))) return;
      const v = await choose([
        { label: "品物をもらう", value: "item", sub: s.bought ? "もらいました" : `${s.items.length}つから1つ` },
        ...(s.forgeList.length ? [{ label: "錬成する", value: "forge", sub: s.forged ? "錬成しました" : "1回だけ・やり直しも可" }] : []),
        { label: "店を出る", value: "leave", cls: "ft-leave", sub: "次の戦いへ" },
      ], tk, "q3");
      if (!v) return;
      if (v === "item" && !(await itemFlow(tk, false))) return;
      if (v === "forge" && !(await forgeFlow(tk))) return;
      if (v === "leave") { if (await leaveFlow(tk)) return; if (tk !== token) return; }
    }
  }
  // 品物を1つもらう(ラグズの道具屋 / gear=true:炎特化の魔道士・クレリック・神官の道具)
  async function itemFlow(tk, gear) {
    const s = S();
    const done = gear ? s.gearBought : s.bought;
    const list = gear ? s.gearItems : s.items;
    if (done) { if (!(await say(`${gear ? "道具" : "品物"}は1つまでなの。ごめんね、決まりだから。`, tk, "trouble"))) return false; return next(tk); }
    if (!(await say("どれにする?", tk, "smile"))) return false;
    const id = await choose([...list.map((it) => ({ html: `<b class="sp-iname">${UI().esc(it.name)}</b><span class="sp-idesc">${UI().esc(it.desc)}</span>`, sub: it.sub, value: it.id, cls: "sp-item" })), back], tk, "items");
    if (!id) return false;
    if (id === "back") return true;
    const it = list.find((x) => x.id === id);
    if (!(await say(`${it.name}だね。いい?`, tk, "normal"))) return false;
    const ok = await choose([{ label: "これにする", value: "go" }, { label: "やめる", value: "back" }], tk);
    if (!ok) return false;
    if (ok === "back") return true;
    if (!(gear ? api.pickGear(id) : api.pickItem(id))) { if (!(await say("あれ、うまくいかなかったみたい。", tk, "trouble"))) return false; return next(tk); }
    setInfo(S());
    if (!(await say(`まいどあり!${it.name}、役に立つといいな。`, tk, "wink"))) return false;
    return next(tk);
  }

  async function leave() {
    const tk = ++token;
    const stage = $("#sp-stage");
    stage.classList.remove("skip");
    stage.classList.add("leaving");
    stage.classList.remove("shown");
    await wait(700, tk);
    if (tk !== token) return;
    if (leaveHook) leaveHook();
  }
  // a: main.js の shopApi()(state / buy / forge / pickItem / leave)。onLeave: 店を出たあと(アーケードの画面へ)
  function enter(a, onLeave) { api = a; leaveHook = onLeave || leaveHook; run(); }
  function exit() { token++; introSkip = null; stopGfx(); const st = $("#sp-stage"); if (st) st.classList.remove("entering", "open", "shown", "leaving", "forging", "forged", "skip"); }
  document.addEventListener("click", (e) => {
    if (!e.target.closest) return;
    if (e.target.closest("#sp-exit")) {
      if (introSkip) return;
      const tk = ++token;
      showResult(""); gfx.hammer = 0;
      leaveFlow(tk).then((out) => { const s = S(); if (!out && tk === token) (s && s.laguz ? talkLaguz : talkBeorc)(tk, false); });
      return;
    }
    if (introSkip && e.target.closest("#sp-stage")) { introSkip(); return; }
    if (typing && e.target.closest("#sp-mwin") && !e.target.closest(".ft-choice")) typing.done();
  });

  global.Shop = { enter, exit, drawOnce, FACES, _gfx: gfx, _skipIntro: () => introSkip && introSkip() };
})(window);
