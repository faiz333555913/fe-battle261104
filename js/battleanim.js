// v1.8.0:戦闘アニメ(設定で「戦闘アニメ」をONにしたときだけ使う)。
// v1.9.8:背景は 場所(闘技場・村・草原・砂浜・渓谷・砂漠・玉座の間。玉座の間は屋内なので天候なし)×時間帯(昼・夕方・夜)×天候(なし・曇り・雨・雷雨・雪・霧・砂嵐・花吹雪・落ち葉)。setScene で切りかえ(main.js の「背景の設定」)。
// 中身は「戦闘アニメ サンプル8」(samples/battle_anim/v8_weapons/tools/template.html)のアニメをそのまま持ってきて、
// ゲームの結果(命中・必殺・ダメージ・回復)どおりに動くようにしたもの。ドット絵は js/battleanim_sprites.js。
// 内部 256×178 ドット(下の58ドットが名前・クラス/武器・スキル・HP・ATK/HIT/CRT のパネル。v1.8.1 でスキルの行を足して 168→178)を、キャンバスで拡大して表示する。
// 使い方は main.js の「v1.8.0:戦闘アニメ」。外から使うのは window.BattleAnim(このファイルの最後)。
(function (global) {
'use strict';
let fast = false;   // 飛ばすとき:1コマ待ちをせずに最後まで進める
function decodeSprites(src) {
  const out = {};
  for (const [k, v] of Object.entries(src)) {
    const frames = {};
    for (const [p, g] of Object.entries(v.frames)) frames[p] = g.map((r) => r.replace(/\{(.)(\d+)\}/g, (m, c, n) => c.repeat(+n)));
    out[k] = Object.assign({}, v, { frames });
  }
  return out;
}
const SPR = decodeSprites(global.BATTLE_ANIM_SPRITES || {});
// v1.9.5:竜鱗族(赤竜)の女の化身は、薄い赤(ガトー指示「龍の色を薄い赤に(原作と同じ)」)。
//   形は男と同じ二足の赤竜(rdragon_b)のコマを使い、色(パレット)だけ変える。腹・目・ブレスの色はそのまま
const DRAGON_F_PAL = { '1': '#ffc0b4', '2': '#f08880', '3': '#c85462', '&': '#842c3c', '4': '#4c1824' };
if (SPR.rdragon_b) SPR.rdragon_fb = Object.assign({}, SPR.rdragon_b, { pal: Object.assign({}, SPR.rdragon_b.pal, DRAGON_F_PAL) });

/* ===== 基本設定 ===== */
const W = 256, H = 178, S = 3, FLOOR = 106;
const cv = document.createElement('canvas'); cv.className = 'ba-canvas';
cv.width = W * S; cv.height = H * S;
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
let camX = 0, camY = 0;
function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect((Math.round(x) + camX) * S, (Math.round(y) + camY) * S, w * S, h * S); }
function rng(seed) { return () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; }

/* ===== 背景（闘技場） ===== */
// v1.9.8案:昼(day)・夕方(evening)・夜(night)の3つ。形は昼と同じで、色と空・明かりだけ変える。setTime(mode) で切りかえ
const bg = document.createElement('canvas');
bg.width = W * S; bg.height = H * S;   // v1.9.9:情報ウィンドウ(下の58ドット)に隠れるところまで背景を描く(窓を閉じると見える)
let hudOff = false;   // v1.9.9:情報ウィンドウを閉じている
let frameStyle = 'normal';   // v2.0.7:情報ウィンドウの枠。'normal'(今までの枠)/ 'gold'(金の飾り枠。ガトー指示)
const VH = () => (hudOff ? H : 120);   // 背景が見えている高さ
const OY = (p) => (hudOff ? [0, p] : [0]);   // 上から降る粒:窓を閉じているときは、1周ぶん下にもう1つ描いて画面の下まで降らせる
// 窓の下(120より下)だけに描く(見えている部分は変えない)
const lowR = (r) => (x, y, w, h, c) => { if (y < 120) { h -= 120 - y; y = 120; } if (h > 0) r(x, y, w, h, c); };
let timeOfDay = 'day';
let weather = 'none';   // 時間帯と組み合わせられる天気。WEATHERS の名前
const WEATHERS = ['none', 'cloudy', 'rain', 'storm', 'snow', 'fog', 'sandstorm', 'sakura', 'leaves', 'fire'];   // fire:炎上(サンプル)
// 空と全体の色を変える天気(花吹雪・落ち葉は空を変えない=太陽・月・星もそのまま)
const WXDEF = {
  cloudy:    { tint: '#707884', k: 0.22, sky: ['#5c6472', '#68707e', '#747c8a', '#828a96', '#9098a4'], clouds: true },   // 曇り
  rain:      { tint: '#4a5260', k: 0.32, sky: ['#3a404c', '#454c58', '#505864', '#5c6470', '#687080'], clouds: true },   // 雨
  storm:     { tint: '#3a404e', k: 0.42, sky: ['#1e222a', '#262a34', '#2e343e', '#383e4a', '#424a56'], clouds: true },   // 雷雨
  snow:      { tint: '#d8e0ec', k: 0.18, sky: ['#7c8698', '#8a94a6', '#98a2b4', '#a8b0c0', '#b8c0ce'], clouds: true },   // 雪
  fog:       { tint: '#c8ccd4', k: 0.20, sky: ['#9ca2ac', '#a8aeb6', '#b4b8c0', '#c0c4ca', '#cacdd2'] },                 // 霧
  sandstorm: { tint: '#b08850', k: 0.32, sky: ['#7c5e38', '#8e6e42', '#a07e4c', '#b28e58', '#c09c64'] },                 // 砂嵐
  fire:      { tint: '#a83a1c', k: 0.30, sky: ['#2a0e10', '#4a1612', '#7a2416', '#b0401a', '#e06a24'] },                 // 炎上(サンプル):赤黒い空・煙・火の粉
};
let FLAGCOL = null;
let stage = 'arena';   // 戦う場所:arena(闘技場)・village(村。訪ねられる民家がある)
const STAGES = ['arena', 'outside', 'village', 'plains', 'beach', 'canyon', 'desert', 'forest', 'mountain', 'throne', 'castle', 'courtyard', 'wallbridge', 'harbor', 'building', 'ruin'];   // v2.1.1:harbor 港町(アイクモード11体目の漆黒の騎士戦。戸の開いた古い家)   // 見本v42:wallbridge 城壁の橋   // 見本v41:courtyard 城の中庭(外、噴水)   // 見本v40:forest 森・mountain 山・castle 城内(アシュナード戦用、屋内)   // outside:闘技場（OP）=闘技場の外(タイトル画面の背景の場所)
//   // ruin:？？？(台風のあと、鉄骨むき出しで倒壊。サンプル)   // building:？？？(写真の建物のトレス。サンプル)   // desert:砂漠   // throne:城の玉座の間(屋内なので天候なし)
const INDOOR = ['throne', 'castle'];   // 屋内の場所:天候は出さない(時間帯は窓の光の色で変わる)   // canyon:赤茶色の地層の崖が並ぶ渓谷   // beach:海沿いの砂浜   // plains:奥に山が見える草原
// 草原の草の株(ゆれる)・ホタル
const PLAIN_TUFT = [];
(function () { const rp = rng(83); for (let i = 0; i < 26; i++) PLAIN_TUFT.push([(rp() * W) | 0, 86 + ((rp() * 32) | 0), rp()]); })();
// 村の家(煙突の煙・夜の窓あかりで使う)
const VIL = {
  chim: [[58, 34], [190, 43]],
  win: [[22, 62, 8, 7], [56, 62, 8, 7], [160, 65, 8, 6], [232, 67, 7, 6]],
  lamp: [33, 66],
};   // 砂嵐のときに動かす旗の色(背景を描くときに決める)
const hex2 = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixC = (c, t, k) => { const a = hex2(c), b = hex2(t); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
// 昼の色を、時間帯の光の色へ寄せる(k:どれだけ寄せるか)
const TOD = {
  morning: { tint: '#ffe2c0', k: 0.10, sky: ['#4c6c9e', '#6c8aba', '#98b0d2', '#c8d0d8', '#f0dcbc'] },   // 朝(サンプル):淡い青から地平の淡い金
  day:     { tint: null, k: 0 },
  evening: { tint: '#c0603a', k: 0.28, sky: ['#2c2050', '#55306a', '#8c4466', '#c8604e', '#ec9450'] },
  night:   { tint: '#141c40', k: 0.58, sky: ['#04061a', '#080c26', '#0c1432', '#121c40', '#1a284e'] },
  midnight: { tint: '#0a0e28', k: 0.68, sky: ['#010210', '#030616', '#050a1e', '#080e26', '#0c1430'] },   // 深夜:夜よりさらに暗く、星が多い。明かりは減る
};
const THRONE_TORCH = [[29, 44], [77, 44], [179, 44], [227, 44]];   // 玉座の間:柱の燭台(x, 炎の根もとのy)
const TORCH_X = [];   // 夜のたいまつの位置(柱のあいだ)
for (let tx = 32; tx < W; tx += 40) TORCH_X.push(tx);
const STARS = [];
(function () { const rs = rng(31); for (let i = 0; i < 46; i++) STARS.push([(rs() * W) | 0, (rs() * 33) | 0, rs() < 0.2 ? 2 : 1, (rs() * 60) | 0]); })();
// ===== 城の玉座の間(屋内)。形はオリジナル。シリアス寄りの色 =====
// 時間帯は窓の外の色と、差しこむ光の色で変わる(昼=白っぽい金、夕方=だいだい、夜=青い月あかり+たいまつ)
function drawThrone(b, r, glowAt) {
  const tm = timeOfDay, m = TOD[tm] || TOD.day;
  const kk = (tm === 'night' || tm === 'midnight') ? 0.62 : tm === 'evening' ? 0.24 : tm === 'morning' ? 0.08 : 0;
  const Ti = (c) => { c = mixC(c, '#24242e', 0.14); return m.tint ? mixC(c, m.tint, kk) : c; };
  const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  // 奥の壁(石積み)
  r(0, 0, W, 82, Ti('#4e4a54'));
  for (let y = 0; y < 80; y += 5) {
    r(0, y, W, 1, Ti('#36323c'));
    const off = (y / 5) % 2 ? 0 : 6;
    for (let x = off; x < W; x += 12) { r(x, y, 1, 5, Ti('#36323c')); const n = fr(x * 3.1 + y * 7.7); r(x + 1, y + 1, 11, 4, Ti(n < 0.3 ? '#46424c' : n > 0.8 ? '#5a5660' : '#4e4a54')); r(x + 1, y + 1, 10, 1, Ti('#5e5a64')); }
  }
  // 天井のアーチ(柱から柱へ)
  r(0, 0, W, 4, Ti('#1e1c24'));
  const PX = [22, 70, 172, 220];   // 柱の左はし(幅14)
  const archs = [[-26, 22], [36, 70], [84, 172], [186, 220], [234, 282]];
  for (const [a0, a1] of archs) {
    const cx = (a0 + a1) / 2, hw = (a1 - a0) / 2;
    for (let x = Math.max(0, a0); x < Math.min(W, a1); x++) { const d = (x - cx) / hw, h = Math.round(4 + 10 * (1 - Math.sqrt(Math.max(0, 1 - d * d)))); r(x, 0, 1, h, Ti('#26242c')); r(x, h, 1, 1, Ti('#6a6670')); r(x, h + 1, 1, 1, Ti('#3a3640')); }
  }
  // 窓の外の色
  const out = (tm === 'night' || tm === 'midnight') ? ['#0a1030', '#121a40', '#1c2850'] : tm === 'evening' ? ['#5a3068', '#c05a4a', '#f0a050'] : tm === 'morning' ? ['#90aed4', '#cad2da', '#f2deba'] : ['#8aa4c8', '#a8bed8', '#c8d6e4'];
  // 両わきの細長い窓(先がとがったアーチ)
  const lancet = (x0, y0, w, h) => {
    for (let y = 0; y < h; y++) {
      const tip = w / 2, k = y < tip * 1.6 ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - y / (tip * 1.6), 2))) : 1, ww = Math.max(1, Math.round(w * k));
      const xs = x0 + Math.round((w - ww) / 2);
      r(xs - 1, y0 + y, ww + 2, 1, Ti('#2a2630'));
      r(xs, y0 + y, ww, 1, out[Math.min(2, Math.floor(y / h * 3))]);
    }
    r(x0 + Math.floor(w / 2), y0 + 2, 1, h - 2, Ti('#2a2630'));   // 縦の桟
    for (let y = y0 + 10; y < y0 + h; y += 8) r(x0, y, w, 1, Ti('#2a2630'));
    r(x0 - 2, y0 + h, w + 4, 2, Ti('#6a6670'));   // 窓台
  };
  lancet(44, 16, 10, 30); lancet(202, 16, 10, 30);
  if ((tm === 'night' || tm === 'midnight')) for (const [x, y] of [[46, 20], [51, 27], [204, 22], [209, 31], [47, 36]]) r(x, y, 1, 1, '#c8d0f0');
  // 奥のステンドグラス(大きなとがりアーチ、色ガラスと鉛の線)
  const gx = 110, gy = 6, gw = 36, gh = 40;
  const glass = ['#2e4a8a', '#7a2030', '#b8902e', '#2e6a4a', '#5a3a86', '#3a6aa0'];
  const lit = (tm === 'night' || tm === 'midnight') ? 0.62 : tm === 'evening' ? 0.12 : 0;
  for (let y = 0; y < gh; y++) {
    const tip = gw / 2, k = y < tip * 1.5 ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - y / (tip * 1.5), 2))) : 1, ww = Math.max(1, Math.round(gw * k));
    const xs = gx + Math.round((gw - ww) / 2);
    r(xs - 2, gy + y, ww + 4, 1, Ti('#6a6670'));
    for (let x = xs; x < xs + ww; x++) {
      const dx = x - (gx + gw / 2), dy = y - 16, ang = Math.atan2(dy, dx), rad = Math.sqrt(dx * dx + dy * dy);
      let c;
      if (rad < 9) c = Math.floor((ang + Math.PI) / (Math.PI / 4)) % 2 ? glass[2] : glass[1];   // まん中のバラ窓
      else if (rad < 10.5) c = '#1a1820';
      else c = glass[(Math.floor(x / 6) + Math.floor(y / 7) * 2) % glass.length];
      const lead = rad >= 9 && rad < 10.5 || (rad < 9 && Math.abs(Math.sin(ang * 4)) < 0.12) || (rad >= 10.5 && ((x - gx) % 6 === 0 || y % 7 === 0));
      if (lead) c = '#1a1820';
      else { if (tm === 'evening') c = mixC(c, '#ff9040', 0.25); c = mixC(c, '#06081a', lit); if (fr(x * 1.3 + y * 2.1) > 0.85) c = mixC(c, '#ffffff', (tm === 'night' || tm === 'midnight') ? 0.08 : 0.2); }
      r(x, gy + y, 1, 1, c);
    }
  }
  r(gx - 3, gy + gh, gw + 6, 2, Ti('#6a6670')); r(gx - 3, gy + gh + 2, gw + 6, 1, Ti('#2a2630'));
  // 垂れ幕(深い赤に金の紋。紋はオリジナル:剣を囲む輪)
  const banner = (x0) => {
    const w = 12, y0 = 10, h = 34;
    r(x0 - 2, y0 - 1, w + 4, 2, Ti('#6a5228'));
    for (let y = 0; y < h; y++) { const notch = y > h - 5 ? Math.abs(y - (h - 5)) : 0; for (let x = 0; x < w; x++) { if (notch && Math.abs(x - w / 2 + 0.5) < notch) continue; let c = x === 0 ? '#3a1018' : x === w - 1 ? '#3a1018' : (x + y) % 9 === 0 ? '#5a1a24' : '#4e1620'; if (x === 1 || x === w - 2) c = '#8a6a30'; r(x0 + x, y0 + 1 + y, 1, 1, Ti(c)); } }
    const cx = x0 + w / 2, cy = y0 + 13;
    for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2; r(Math.round(cx - 0.5 + Math.cos(t) * 4), Math.round(cy + Math.sin(t) * 4), 1, 1, Ti('#b08a3a')); }
    r(cx - 0.5, cy - 7, 1, 13, Ti('#c8a04a')); r(cx - 2.5, cy + 2, 5, 1, Ti('#c8a04a'));
  };
  banner(94); banner(150);
  // 石の柱(柱頭・柱身のみぞ・柱礎)
  for (const px of PX) {
    for (let x = 0; x < 14; x++) {
      const c = x < 2 ? '#8e8a94' : x > 11 ? '#3a3640' : x % 4 === 1 ? '#56525c' : x < 6 ? '#78747e' : '#66626c';
      r(px + x, 10, 1, 64, Ti(c));
    }
    for (let y = 14; y < 72; y += 9) { const n = fr(px + y); if (n > 0.5) r(px + 3, y, 8, 1, Ti('#4a4650')); }
    r(px - 3, 8, 20, 3, Ti('#7e7a84')); r(px - 2, 11, 18, 1, Ti('#4a4650')); r(px - 3, 7, 20, 1, Ti('#9a96a0'));
    r(px - 3, 72, 20, 3, Ti('#76727c')); r(px - 4, 75, 22, 5, Ti('#605c66')); r(px - 4, 75, 22, 1, Ti('#8a8690')); r(px - 4, 79, 22, 1, Ti('#3a3640'));
  }
  // 燭台(柱の正面)
  for (const [tx, ty] of THRONE_TORCH) { r(tx - 2, ty + 1, 5, 1, Ti('#5a4630')); r(tx - 1, ty + 2, 3, 1, Ti('#3a2a20')); r(tx, ty + 3, 1, 4, Ti('#3a2a20')); r(tx - 1, ty + 7, 3, 1, Ti('#5a4630')); }
  // 床(石だたみ。奥へすぼまる線)
  const VX = 128, VY = 30;
  const fl = ['#4a4852', '#52505a', '#4e4c56'];
  r(0, 80, W, 40, Ti(fl[0]));
  const rows = [80, 83, 87, 92, 98, 105, 113, 121];
  for (let i = 0; i < rows.length - 1; i++) {
    const y0 = rows[i], y1 = rows[i + 1];
    for (let y = y0; y < y1; y++) {
      const k = (y - VY) / (80 - VY);
      for (let x = 0; x < W; x++) { const u = (x - VX) / k, col = Math.floor(u / 22); let c = fl[(col + i + 100) % 2 ? 1 : 2]; const n = fr(x * 2.7 + y * 9.1); if (n > 0.9) c = '#5a5862'; else if (n < 0.08) c = '#403e48'; r(x, y, 1, 1, Ti(c)); }
    }
    r(0, y0, W, 1, Ti('#36343e'));
  }
  for (let col = -14; col <= 14; col++) { for (let y = 80; y < 120; y++) { const k = (y - VY) / (80 - VY), x = Math.round(VX + col * 22 * k); if (x >= 0 && x < W) r(x, y, 1, 1, Ti('#36343e')); } }
  {   // v1.9.9:窓の下の床(同じ石だたみが手前へ続く)
    const rows2 = [113, 121, 130, 140, 151, 163, 176, 190];
    for (let j = 0; j < rows2.length - 1; j++) {
      const i = 6 + j;
      for (let y = Math.max(120, rows2[j]); y < Math.min(H, rows2[j + 1]); y++) {
        const k = (y - VY) / (80 - VY);
        for (let x = 0; x < W; x++) { const u = (x - VX) / k, col = Math.floor(u / 22); let c = fl[(col + i + 100) % 2 ? 1 : 2]; const n = fr(x * 2.7 + y * 9.1); if (n > 0.9) c = '#5a5862'; else if (n < 0.08) c = '#403e48'; r(x, y, 1, 1, Ti(c)); }
      }
      if (rows2[j] >= 120 && rows2[j] < H) r(0, rows2[j], W, 1, Ti('#36343e'));
    }
    for (let col = -8; col <= 8; col++) for (let y = 120; y < H; y++) { const k = (y - VY) / (80 - VY), x = Math.round(VX + col * 22 * k); if (x >= 0 && x < W) r(x, y, 1, 1, Ti('#36343e')); }
  }
  r(0, 80, W, 1, Ti('#2a2832'));
  // 玉座の壇(3段)
  const steps = [[86, 76, 84, 4], [94, 72, 68, 4], [102, 68, 52, 4]];
  for (const [x0, y0, w, h] of steps) { r(x0, y0, w, h, Ti('#5e5a64')); r(x0, y0, w, 1, Ti('#86828c')); r(x0, y0 + h - 1, w, 1, Ti('#3a3640')); }
  // 玉座(高い背もたれ、金のふち、赤いクッション)
  const tx0 = 116, tw = 24;
  for (let y = 34; y < 68; y++) {
    const top = y < 40 ? Math.round((40 - y) * 1.6) : 0;
    for (let x = top; x < tw - top; x++) {
      let c = x <= top + 1 || x >= tw - top - 2 ? '#a8843a' : '#5e1820';
      if (y > 56) c = x < 3 || x > tw - 4 ? '#8a6a2e' : y < 60 ? '#7a2028' : '#5a4628';
      if (y >= 40 && y < 56 && x > 3 && x < tw - 4 && (x + y) % 6 === 0) c = '#6e1e28';
      if (y === 34 + (top ? 0 : 0) && x === tw / 2) c = '#e0c060';
      r(tx0 + x, y, 1, 1, Ti(c));
    }
  }
  r(tx0 + tw / 2 - 1, 30, 2, 4, Ti('#c8a04a')); r(tx0 + tw / 2 - 2, 31, 4, 1, Ti('#c8a04a'));
  r(tx0 - 3, 54, 4, 2, Ti('#a8843a')); r(tx0 + tw - 1, 54, 4, 2, Ti('#a8843a')); r(tx0 - 2, 56, 2, 12, Ti('#6a5228')); r(tx0 + tw, 56, 2, 12, Ti('#6a5228'));
  // 赤いじゅうたん(壇をのぼって玉座の前まで、手前へ広がる)
  const cr = ['#6a1820', '#5a141c', '#b08a3a'];
  for (let y = 68; y < H; y++) {   // v1.9.9:窓の下まで
    const half = y < 80 ? 8 : 8 + (y - 80) * 0.55, cx = 128;
    const xl = Math.round(cx - half), xr = Math.round(cx + half);
    for (let x = xl; x < xr; x++) { let c = (x - xl) < 2 || (xr - 1 - x) < 2 ? cr[2] : (x - xl) === 2 || (xr - 1 - x) === 2 ? cr[1] : cr[0]; if (fr(x * 4.1 + y * 3.3) > 0.9) c = mixC(c, '#000000', 0.2); r(x, y, 1, 1, Ti(c)); }
    if (y < 80 && (y === 72 || y === 76)) r(xl, y - 1, xr - xl, 1, Ti('#3a0c12'));
  }
  // 差しこむ光(ステンドグラスと両わきの窓から、左下へななめ)
  const beamC = (tm === 'night' || tm === 'midnight') ? '#6a88d8' : tm === 'evening' ? '#ffa050' : tm === 'morning' ? '#fff4dc' : '#fff0c8';
  const beamA = (tm === 'night' || tm === 'midnight') ? 0.08 : tm === 'evening' ? 0.16 : 0.12;
  const beam = (x0, y0, w, len, sl) => { b.globalAlpha = beamA; for (let y = y0; y < y0 + len && y < 120; y++) { const t = (y - y0); r(Math.round(x0 - t * sl), y, Math.round(w + t * 0.25), 1, beamC); } b.globalAlpha = 1; };
  beam(112, gy + gh, 30, 66, 0.55); beam(45, 46, 8, 60, 0.4); beam(203, 46, 8, 60, 0.4);
  // 床に落ちた色ガラスの光
  if ((tm !== 'night' && tm !== 'midnight')) { const rs = rng(77); b.globalAlpha = tm === 'evening' ? 0.2 : 0.16; for (let i = 0; i < 40; i++) { const y = 98 + ((rs() * 14) | 0), x = 76 + ((rs() * 40) | 0) - (y - 98) * 0.4; r(x, y, 2, 1, glass[(rs() * glass.length) | 0]); } b.globalAlpha = 1; }
  // 夜:全体を暗く、たいまつの明かり
  if ((tm === 'night' || tm === 'midnight')) {
    for (const [tx, ty] of THRONE_TORCH) { glowAt(tx, ty - 2, 22, '#ff9a40', 0.3); glowAt(tx, 90, 20, '#ff9a40', 0.14, 0.3); }
    glowAt(128, 52, 18, '#ffb060', 0.12);
  } else for (const [tx, ty] of THRONE_TORCH) glowAt(tx, ty - 2, 10, '#ffb060', tm === 'evening' ? 0.18 : 0.1);
  // 天井のすみの暗がり
  for (let i = 0; i < 6; i++) { b.globalAlpha = 0.16 - i * 0.025; r(0, i * 3, W, 3, '#08080e'); }
  b.globalAlpha = 1;
}

// ===== ？？？(サンプル):ガトーの写真の近代的なビルをトレス。建物の名前の文字は入れない。マークは実在の会社のマークではなくオリジナルの仮 =====
// 写真(1200×630)の点 → 絵のドット:x = 26 + (px - 175) × 0.2、y = 3 + (py - 50) × 0.14
const BLD_FIRE = [];   // 炎上のとき燃えている窓(x, 炎の根もとのy)
function drawBuilding(b, r, glowAt, T, T0, sky, WX) {
  const tm = timeOfDay, night = (tm === 'night' || tm === 'midnight'), fire = weather === 'fire', sn = weather === 'snow';
  const mid = tm === 'midnight';   // 深夜:上のガラスの右から6〜10列目と守衛所だけ明かり
  const sak = weather === 'sakura', lv = weather === 'leaves';
  const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  const skyAt = (y) => sky[Math.max(0, Math.min(sky.length - 1, Math.floor(y / 7)))];
  // 空の下のほう(地平へ明るく)
  const hz = mixC(sky[sky.length - 1], night ? '#1a2440' : '#ffffff', night ? 0.2 : 0.18);
  r(0, 35, W, 47, hz); for (let i = 0; i < 6; i++) { b.globalAlpha = (i + 1) / 7; r(0, 29 + i, W, 1, hz); } b.globalAlpha = 1;
  // 遠くの林(建物の向こう)
  for (let x = 0; x < W; x++) { const h = Math.round(64 + Math.sin(x / 7) * 2 + Math.sin(x / 3.1) * 1.2 + (fr(x * 1.7) < 0.3 ? -1 : 0)); r(x, h, 1, 82 - h, T(sn ? (h % 2 ? '#c8d0dc' : '#9aa6b4') : '#3a523a')); r(x, h, 1, 1, T(sn ? '#eef2f8' : '#4a6a48')); }
  // 右の倉庫(白っぽい波板)
  r(214, 58, 42, 24, T('#c4c8cc')); for (let x = 215; x < W; x += 2) r(x, 60, 1, 22, T('#b2b6ba'));
  r(214, 58, 42, 2, T(sn ? '#f4f6fa' : '#dde0e4')); r(214, 80, 42, 2, T('#8e9296'));
  // ---- 建物:右の長い面(上の帯・マークの面・ガラスのカーテンウォール) ----
  const glassAt = (x, y, u) => {
    let c = mixC(skyAt(y - 4), '#ffffff', night ? 0 : 0.28);
    const n = fr(Math.floor(x / 3) * 3.7 + Math.floor(y / 2) * 1.9 + u);
    if (!night && n > 0.72) c = mixC(c, '#ffffff', 0.35);   // 雲の映りこみ
    if (night) {
      c = '#1a2234';
      if (!mid && fr(Math.floor(x / 4) * 7.1 + Math.floor(y / 4) * 3.3) > 0.72) c = '#ffd890';
      if (u === 1 && Math.floor(x / 4) >= 40 && Math.floor(x / 4) <= 44) c = '#ffd890';   // 上のガラス(縦に3枚)の右から6〜10列目は夜も深夜も明かり(ガトー指示)
    }
    if (x % 4 === 0 || y % 4 === 0) c = mixC(c, '#3a4a5c', 0.45);   // 窓わく
    return c;
  };
  BLD_FIRE.length = 0;
  for (let x = 60; x <= 198; x++) {
    const u = (x - 60) / 138, top = 3 + u * 38.5, bot = 79.3 - u * 5.6;
    for (let y = Math.ceil(top); y < bot; y++) {
      const t = (y - top) / (bot - top);
      let c;
      if (t < 0.05) c = T(y === Math.ceil(top) ? (sn ? '#ffffff' : '#f0f2f4') : '#d4d8dc');
      else if (u < 0.37 && t < 0.36) c = T((y % 2) ? '#8a8478' : '#7c766a');                 // マークの面(横じまの外壁)
      else if (t < 0.31) c = glassAt(x, y, 1);                                                   // 上のガラス
      else if (t < 0.36) c = T(t < 0.33 ? '#d8dcdf' : '#a8acb0');                                 // 上と下のあいだの帯
      else if (t < 0.93) {
        if (u < 0.27) {
          const strip = (t > 0.40 && t < 0.50) || (t > 0.62 && t < 0.70);
          c = strip ? glassAt(x, y, 2) : T(x % 6 === 0 || (y % 7 === 0) ? '#bdb4a0' : '#d2c9b4');   // ベージュの外壁と横長の窓
        } else c = glassAt(x, y, 3);                                                              // 大きなガラス面
      } else c = T('#c6beaa');
      if (u > 0.04 && u < 0.52 && t > 0.86 && t < 0.89) c = T(t < 0.875 ? '#ececea' : '#8a8a88');   // 入口のひさし
      if (u > 0.07 && u < 0.45 && t >= 0.89) c = mid ? (x % 3 ? '#1e2432' : '#2e3440') : night ? (x % 3 ? '#e8c878' : '#6a5a3a') : T(x % 3 ? '#4a5a6a' : '#c8d0d8');   // 入口のガラス
      r(x, y, 1, 1, c);
    }
  }
  // マーク(オリジナルの仮:赤い四角に白い輪と点)
  r(64, 11, 10, 10, T('#d0202c')); r(65, 12, 8, 1, T('#e83a40'));
  for (const [dx, dy] of [[3, 2], [4, 2], [5, 2], [2, 3], [6, 3], [2, 4], [6, 4], [2, 5], [6, 5], [3, 6], [4, 6], [5, 6], [4, 4]]) r(64 + dx + 1, 11 + dy, 1, 1, '#ffffff');
  // ---- 建物:左の短い面 ----
  for (let x = 26; x < 60; x++) {
    const v = (x - 26) / 34, top = 38.7 - v * 35.7, bot = 75.8 + v * 3.5;
    for (let y = Math.ceil(top); y < bot; y++) {
      const t = (y - top) / (bot - top);
      let c;
      if (t < 0.04) c = sn ? '#ffffff' : '#e4e6e8';
      else if (t < 0.33) c = (t > 0.14 && t < 0.2) ? (night ? (!mid && fr(x * 2.3) > 0.6 ? '#ffd890' : '#1a2234') : (x % 3 ? '#3e4a58' : '#8a96a2')) : (x % 2 ? '#b4b8bc' : '#aaaeb2');
      else {
        c = '#c0b8a4';
        if (v > 0.34 && v < 0.42 && t > 0.42 && t < 0.9) c = night ? '#2a2e38' : '#3a3e44';           // 縦長の窓
        if ((v > 0.68 && v < 0.76) && ((t > 0.40 && t < 0.46) || (t > 0.56 && t < 0.62))) c = '#2a2e34';   // 小さい窓
        if (v > 0.1 && v < 0.24 && t > 0.5 && t < 0.56) c = mid ? '#2a2e38' : night ? '#e8c878' : '#5a6a7a';
      }
      r(x, y, 1, 1, T(mixC(c, '#000000', 0.08)));
    }
  }
  r(60, 3, 1, 77, T('#eceeef'));   // 角
  if (sn) {
    // 雪:屋上(ふくらんだ吹きだまり)・左の面の屋上・ひさし・横の帯・窓の下のふち
    const sw = T0('#f4f8ff'), ss = T0('#c8d4e8');
    for (let x = 60; x <= 199; x++) { const u = (x - 60) / 138, top = Math.ceil(3 + u * 38.5), h = 3 + (fr(Math.floor(x / 5) * 3.1) < 0.4 ? 1 : 0); r(x, top - h, 1, h + 1, sw); r(x, top + 1, 1, 1, ss); if (fr(x * 7.7) < 0.12) r(x, top + 2, 1, 1 + ((fr(x * 3.3) * 3) | 0), sw); }   // 屋上と、ふちから垂れたつらら状の雪
    for (let x = 26; x < 60; x++) { const top = Math.ceil(38.7 - (x - 26) / 34 * 35.7); r(x, top - 3, 1, 4, sw); r(x, top + 1, 1, 1, ss); }
    for (let x = 60; x <= 198; x++) {
      const u = (x - 60) / 138, top = 3 + u * 38.5, bot = 79.3 - u * 5.6, at = (t) => Math.round(top + (bot - top) * t);
      if (u >= 0.37) r(x, at(0.31) - 1, 1, 1, sw);                       // 上と下のあいだの帯
      if (u < 0.37) r(x, at(0.36) - 1, 1, 1, sw);                        // マークの面の下のふち
      if (u > 0.04 && u < 0.52) { r(x, at(0.86) - 1, 1, 2, sw); }        // 入口のひさし
      if (u < 0.27) { r(x, at(0.50), 1, 1, sw); r(x, at(0.70), 1, 1, sw); }   // 横長の窓の下のふち
    }
    for (let x = 26; x < 60; x++) { const top = 38.7 - (x - 26) / 34 * 35.7, bot = 75.8 + (x - 26) / 34 * 3.5; r(x, Math.round(top + (bot - top) * 0.33) - 1, 1, 1, sw); }
  }
  // 炎上:上の階の窓がいくつか燃えている(すすと赤い光)
  const soot = (cx, y, w, h) => { for (let i = 0; i < h; i++) { const ww = Math.round(w * (1 - i / h * 0.55)); b.globalAlpha = 0.42 * (1 - i / h); r(Math.round(cx - ww / 2), y - i, ww, 1, '#2a1a18'); } b.globalAlpha = 0.5; r(Math.round(cx - w / 2 + 1), y, w - 2, 2, '#ff6a20'); b.globalAlpha = 0.7; r(Math.round(cx - 1), y, 3, 1, '#ffd060'); b.globalAlpha = 1; };   // 炎のまわりのすす(透ける)と火の根もと
  if (fire) {
    for (const [x, uy] of [[104, 0.2], [150, 0.15], [176, 0.55], [128, 0.6], [86, 0.7], [70, 0.45], [120, 0.12], [164, 0.32], [188, 0.2], [140, 0.42], [96, 0.5], [182, 0.75]]) {
      const u = (x - 60) / 138, top = 3 + u * 38.5, bot = 79.3 - u * 5.6, y = Math.round(top + (bot - top) * uy);
      soot(x + 1, y, 12, 10);
      glowAt(x + 1, y, 16, '#ff7030', 0.45);
      BLD_FIRE.push([x - 3, y + 3, 9]);
    }
    for (const x of [70, 96, 124, 152, 180]) { const u = (x - 60) / 138, top = Math.round(3 + u * 38.5); BLD_FIRE.push([x - 6, top + 1, 14]); glowAt(x, top, 18, '#ff7030', 0.4); }   // 屋上から上がる大きな炎
    for (let x = 60; x <= 198; x++) { const u = (x - 60) / 138, top = 3 + u * 38.5; if (fr(x * 3.3) < 0.5) r(x, Math.round(top), 1, 2, '#2a1a18'); }   // 焦げた屋根のふち
  }
  // ---- 手前:低いコンクリートの塀・石の看板・旗・若い木・芝生 ----
  r(150, 73, 18, 8, T('#6e7074')); r(151, 74, 16, 5, T('#e8e8e6')); r(152, 75, 4, 3, T('#d0202c')); r(153, 76, 2, 1, '#ffffff');   // 石の看板(マークだけ)
  for (const [px, fc] of [[170, '#ffffff'], [174, '#ffffff'], [178, '#d8ecd8']]) { r(px, 50, 1, 30, T('#d8dadc')); r(px + 1, 51, 5, 4, T(fc)); if (px === 170) r(px + 3, 52, 1, 2, T('#d02030')); }
  r(120, 77, 136, 5, T(sn ? '#e8eef6' : '#4e7a36')); for (let x = 120; x < W; x += 3) r(x, 76, 2, 1, T(sn ? '#ffffff' : '#5e8c42'));
  {   // 芝生の花壇(レンガのふち・土・色とりどりの花)
    const rf = rng(417), fl = ['#d83a3a', '#f0c840', '#f4f0e8', '#e870a0', '#8a5ac8', '#f08a30'];
    for (const [x0, w] of [[124, 22], [182, 22], [214, 18]]) {
      r(x0, 79, w, 1, T(sn ? '#e8eef6' : '#4a3a2a'));
      for (let x = x0; x < x0 + w; x++) { r(x, 80, 1, 2, T((x - x0) % 4 === 3 ? '#6a4a3a' : '#9a5e44')); }
      r(x0, 80, w, 1, T('#b07a5a'));
      if (sn) { r(x0, 78, w, 2, T0('#f4f8ff')); r(x0, 80, w, 1, T0('#eef2fa')); }
      for (let x = x0 + 1; x < x0 + w - 1; x++) {
        if (rf() < 0.25) continue;
        const h = 1 + ((rf() * 2) | 0), c = fl[(rf() * fl.length) | 0];
        r(x, 79 - h, 1, h, T('#3e7a30'));
        if (!sn || rf() < 0.4) r(x, 78 - h, 1, 1, T(c));
      }
    }
  }
  const rt = rng(411), lc = (sak ? ['#f8c0d0', '#e890b0', '#ffe0ea'] : lv ? ['#e07028', '#c84a1c', '#f0b040'] : ['#4e8a3a', '#3a6e2c', '#6aa04a']).map(T);
  const tree = (cx, cy, rad) => {
    r(cx, cy + rad - 2, 2, 82 - cy - rad + 2, T('#5a4632'));
    for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y) * 0.9); for (let x = -w; x < w; x++) { if (rt() < 0.18) continue; const v = rt(); r(cx + x, cy + y, 1, 1, sn && y < -rad / 3 ? '#f4f8ff' : y < -rad / 3 && v < 0.5 ? lc[2] : v < 0.5 ? lc[0] : lc[1]); } }
  };
  tree(12, 46, 12); tree(30, 58, 7); tree(208, 56, 9); tree(236, 60, 8);
  // ---- 左:守衛所(平屋根の小さな詰所)と門(門柱・半分開いた伸縮門)。黄色の遮断機はガトー指示で削除 ----
  r(0, 59, 24, 2, T(sn ? '#f4f8ff' : '#5a5e64')); r(0, 61, 24, 1, T('#3a3e44'));
  r(1, 62, 21, 20, T('#e2e0da')); r(1, 62, 1, 20, T('#f0eee8')); r(21, 62, 1, 20, T('#b8b6b0'));
  r(1, 79, 21, 3, T('#a4a4a0'));
  const win = night ? '#ffe0a0' : fire ? '#ff9a50' : '#7a98b4';
  r(3, 64, 11, 8, T('#6a6e74')); r(4, 65, 9, 6, night ? win : T(win)); r(8, 65, 1, 6, T('#6a6e74')); if (!night) r(4, 65, 4, 1, T('#c8d8e8'));
  r(4, 72, 9, 1, T('#c8c6c0'));   // 窓の下の受け渡し台
  r(15, 65, 5, 14, T('#8a9098')); r(16, 66, 3, 5, night ? '#e8c878' : T('#a8b8c8')); r(19, 72, 1, 1, T('#e0e0e0'));   // とびら
  r(5, 62, 7, 1, T('#2a4a7a'));   // 名札(文字なし)
  if (night) glowAt(8, 68, 12, '#ffd080', 0.25);
  // 門柱
  for (const px of [25, 50]) { r(px, 68, 4, 14, T('#b0aea8')); r(px - 1, 67, 6, 1, T(sn ? '#ffffff' : '#d0cec8')); r(px + 3, 68, 1, 14, T('#8e8c86')); }
  // 伸縮門(半分開いている)
  r(29, 74, 13, 1, T('#d8dce0')); r(29, 81, 13, 1, T('#9ca0a4'));
  for (let x = 29; x < 42; x++) for (let y = 75; y < 81; y++) if ((x + y) % 4 === 0 || ((x - y) % 4 + 4) % 4 === 0) r(x, y, 1, 1, T('#c4c8cc'));
  r(41, 73, 2, 9, T('#9ca0a4'));   // 先の車輪つきの柱(灰色)
  // ---- 地面:歩道(タイル)とアスファルトの広場(戦うところ) ----
  const pave = (sn ? ['#d8dee8', '#dee4ec', '#e4e8f0', '#e8ecf2', '#eceff4'] : ['#5e6064', '#64666a', '#6a6c70', '#707276', '#76787c']).map(T);
  r(0, 82, W, 4, T(sn ? '#f0f4f8' : '#a8a49c')); for (let x = 0; x < W; x += 6) r(x, 82, 1, 4, T(sn ? '#d0d8e2' : '#8e8a84'));
  pave.forEach((c, i) => r(0, 86 + i * 7, W, 7, c)); r(0, 86, W, 1, T('#4a4c50'));
  const rs = rng(413);
  for (let i = 0; i < 260; i++) { const y = 87 + ((rs() * 33) | 0), x = (rs() * W) | 0; r(x, y, 1, 1, T(sn ? (rs() < 0.5 ? '#c4ccd8' : '#ffffff') : rs() < 0.5 ? '#54565a' : '#84868a')); }
  {   // 窓の下(120〜178)
    const q = lowR(r), rl = rng(415);
    q(0, 120, W, H - 120, pave[4]);
    for (let i = 0; i < 440; i++) { const y = 120 + ((rl() * 58) | 0), x = (rl() * W) | 0; q(x, y, 1, 1, T(sn ? (rl() < 0.5 ? '#c4ccd8' : '#ffffff') : rl() < 0.5 ? '#5a5c60' : '#8a8c90')); }
  }
}

// ===== 闘技場（OP）(闘技場の外。タイトル画面の背景):石造りの円形闘技場の外の広場。奥に弧を描く観客席の外壁、まん中と右に闘技場の外壁(アーチの列)、左手前に地面に刺さった剣と槍 =====
const OUT_TORCH = [[106, 62], [146, 60], [236, 46]];   // たいまつ(x, 炎の根もとのy)。夕方・夜に灯る
function drawOutside(b, r, glowAt, T, T0, sky, WX) {
  const tm = timeOfDay, night = (tm === 'night' || tm === 'midnight'), eve = tm === 'evening', fire = weather === 'fire', sn = weather === 'snow';
  const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  const lit = night || eve;
  // 空の下のほう(地平へ明るく)
  const hz = mixC(sky[sky.length - 1], night ? '#1a2440' : '#ffffff', night ? 0.2 : 0.2);
  r(0, 35, W, 47, hz); for (let i = 0; i < 6; i++) { b.globalAlpha = (i + 1) / 7; r(0, 29 + i, W, 1, hz); } b.globalAlpha = 1;
  if (!WX && tm === 'day') {   // 昼:白い雲
    const cloud = (x, y, w) => { r(x + 4, y, w - 10, 1, '#ffffff'); r(x + 1, y + 1, w - 3, 2, '#f4f8fc'); r(x, y + 3, w, 1, '#d8e4f0'); r(x + 3, y + 4, w - 8, 1, '#c4d4e6'); };
    cloud(4, 8, 40); cloud(34, 14, 54); cloud(108, 22, 44); cloud(150, 12, 26); cloud(72, 30, 30);
  }
  // 石の色(昼の色。T で時間帯・天候へ寄せる)
  const ST = { hi: '#bcae94', mid: '#998b74', lo: '#786a56', dk: '#56493a', void: '#26201a', in: '#383028', line: '#665a48' };
  const stone = (c, x, y, shade) => {   // 石のざらつきと、明るさ(shade:-1 陰〜+1 日なた)
    const n = fr(x * 12.9898 + y * 78.233);
    if (n < 0.1) c = mixC(c, '#000000', 0.18); else if (n > 0.92) c = mixC(c, '#ffffff', 0.14);
    if (shade > 0) c = mixC(c, '#fff0d0', shade * 0.22); else if (shade < 0) c = mixC(c, '#1a1410', -shade * 0.4);
    return T(c);
  };
  // ---- 左:奥へ弧を描いて遠ざかる観客席の外壁(低い2段、小さな窓) ----
  for (let x = 0; x < 100; x++) {
    const k = x / 100, top = Math.round(40 + k * k * 22 + k * 6), bot = 82;
    for (let y = top; y < bot; y++) {
      const t = (y - top) / (bot - top);
      let c = t < 0.08 ? ST.hi : ST.mid;
      if (Math.abs(t - 0.34) < 0.03 || Math.abs(t - 0.64) < 0.03) c = ST.hi;          // 段のふち
      if (Math.abs(t - 0.38) < 0.02 || Math.abs(t - 0.68) < 0.02) c = ST.lo;
      const pitch = Math.max(4, Math.round(12 - k * 8)), wx = x % pitch;
      if (t > 0.16 && t < 0.28 && wx >= 1 && wx < 1 + Math.max(1, pitch / 3)) c = night ? (fr(Math.floor(x / pitch) * 3.3) > 0.4 ? '#ffd080' : ST.void) : ST.void;   // 上の小窓
      if (t > 0.44 && t < 0.62 && wx >= 1 && wx < 1 + Math.max(2, pitch / 2)) c = ST.void;   // 中段のアーチ
      if (t > 0.74 && wx >= 1 && wx < 1 + Math.max(2, pitch / 2)) c = ST.in;               // 下の入口
      if (c === '#ffd080') r(x, y, 1, 1, c); else r(x, y, 1, 1, stone(c, x, y, -k * 0.5 - 0.1));
    }
    if (sn) { r(x, top - 1, 1, 2, T0('#f4f8ff')); }
  }
  // ---- 円い外壁(アーチの列)を描く:cx 中心、R 半径、x0〜x1 の範囲、上下のy、段 ----
  // tiers: [上のt, 下のt, 種類] 種類 'attic'=四角い小窓の壁、'arch'=アーチの列
  const colos = (cx, R, x0, x1, topAt, botAt, tiers, nArch, light) => {
    for (let x = x0; x < x1; x++) {
      if (x < 0 || x >= W) continue;
      const sn0 = Math.max(-0.999, Math.min(0.999, (x + 0.5 - cx) / R)), th = Math.asin(sn0), co = Math.cos(th);
      const top = Math.round(topAt(co, th)), bot = Math.round(botAt(co, th));
      const shade = light(th);
      const a = (th / Math.PI + 0.5) * nArch, ai = Math.floor(a), f = a - ai;   // 何番目のアーチか、その中の位置(0〜1)
      for (let y = top; y < bot; y++) {
        if (y < 0) continue;
        const t = (y - top) / (bot - top);
        let c = ST.mid, sh = shade;
        let tier = null;
        for (const tr of tiers) if (t >= tr[0] && t < tr[1]) tier = tr;
        if (!tier) { c = ST.hi; if (tiers.some((tr) => Math.abs(t - tr[0]) < 0.012)) c = ST.lo; }   // 段のあいだの帯(コーニス)
        else {
          const s = (t - tier[0]) / (tier[1] - tier[0]);
          if (tier[2] === 'attic') {
            c = (Math.floor(y / 3) + ai) % 2 ? ST.mid : mixC(ST.mid, ST.hi, 0.3);
            if (s > 0.35 && s < 0.6 && f > 0.4 && f < 0.6 && ai % 2 === 0) c = night ? (fr(ai * 2.7 + cx) > 0.5 ? '#ffd890' : ST.void) : ST.void;   // 四角い小窓
            if (s < 0.08) c = ST.hi;
          } else {
            const pw = 0.22;   // 柱の太さ(アーチの幅に対して)
            if (f < pw || f > 1 - pw) {   // 柱(半円柱:左ふちが明るく、右ふちが暗い)
              const g = f < pw ? f / pw : (f - (1 - pw)) / pw;
              c = f < pw ? (g < 0.5 ? ST.mid : ST.lo) : (g < 0.5 ? ST.hi : ST.mid);
              if (s < 0.06) c = ST.hi;
            } else {
              const u = (f - pw) / (1 - 2 * pw), dx = (u - 0.5) * 2, archTop = 0.2 + 0.3 * (1 - Math.sqrt(Math.max(0, 1 - dx * dx)));
              if (s >= archTop) {   // アーチの中(奥は暗い。少しだけ奥のアーチが見える)
                const inner = Math.abs(dx) < 0.55 && s > archTop + 0.18;
                c = inner ? ST.void : ST.in;
                if (night && tier[3]) c = inner ? '#4a3020' : '#5a3c26';
                r(x, y, 1, 1, T(mixC(c, '#000000', 0.1)));
                continue;
              }
              c = s < archTop - 0.08 ? ST.mid : ST.hi;   // アーチの上のふち(迫石)
              if (s < 0.06) c = ST.hi;
            }
          }
        }
        r(x, y, 1, 1, stone(c, x, y, sh));
      }
      if (sn) { r(x, top - 1, 1, 2, T0('#f4f8ff')); for (const tr of tiers) { const yy = Math.round(top + (bot - top) * tr[0]); r(x, yy - 1, 1, 1, T0('#eef2fa')); } }
      else r(x, top, 1, 1, T(ST.hi));
      if (fr(x * 3.7 + cx) < 0.25) r(x, top - 1, 1, 1, stone(ST.mid, x, top, shade));   // 上のふちのでこぼこ(欠けた石)
    }
  };
  // まん中の闘技場(遠い)
  colos(140, 56, 86, 196, (co) => 38 + (1 - co) * 14, (co) => 82 - (1 - co) * 2,
    [[0.06, 0.26, 'attic'], [0.30, 0.62, 'arch', 0], [0.66, 1.0, 'arch', 1]], 22, (th) => (night ? -0.3 : 0.2 - th * 0.4));
  // 右の闘技場(近い、大きい)
  colos(300, 132, 168, 256, (co) => 2 + (1 - co) * 38, (co) => 86 - (1 - co) * 3,
    [[0.04, 0.28, 'attic'], [0.32, 0.63, 'arch', 0], [0.67, 1.0, 'arch', 1]], 26, (th) => (night ? -0.2 : 0.35 + th * 0.2));
  // 右の闘技場の左の角の影(手前に出っぱった壁の陰)
  for (let x = 168; x < 171; x++) { const top = Math.round(2 + (1 - Math.cos(Math.asin((x + 0.5 - 300) / 132))) * 38); b.globalAlpha = 0.3 - (x - 168) * 0.08; r(x, top, 1, 86 - top, '#000000'); } b.globalAlpha = 1;
  // ---- 炎上:アーチの中が燃えている ----
  BLD_FIRE.length = 0;
  const soot = (cx, y, w, h) => { for (let i = 0; i < h; i++) { const ww = Math.round(w * (1 - i / h * 0.55)); b.globalAlpha = 0.42 * (1 - i / h); r(Math.round(cx - ww / 2), y - i, ww, 1, '#2a1a18'); } b.globalAlpha = 0.5; r(Math.round(cx - w / 2 + 1), y, w - 2, 2, '#ff6a20'); b.globalAlpha = 0.7; r(Math.round(cx - 1), y, 3, 1, '#ffd060'); b.globalAlpha = 1; };   // 炎のまわりのすす(透ける)と火の根もと
  if (fire) {
    for (const [x, y, w] of [[100, 60, 8], [126, 56, 9], [150, 68, 8], [176, 50, 10], [204, 44, 12], [232, 66, 12], [196, 70, 10], [244, 30, 10], [40, 64, 7], [70, 70, 6]]) { soot(x + w / 2, y, w + 2, 9); BLD_FIRE.push([x, y + 1, w]); glowAt(x + w / 2, y, 16, '#ff7030', 0.4); }
  }
  // ---- たいまつ(柱の上の火皿。夕方と夜は灯る) ----
  for (const [tx, ty] of OUT_TORCH) {
    const near = tx > 200;
    r(tx, ty + 2, 1, near ? 40 : 22, T('#3a2c20')); r(tx + 1, ty + 2, 1, near ? 40 : 22, T('#241a12'));
    r(tx - 2, ty, 6, 2, T('#5a4630')); r(tx - 1, ty + 2, 4, 1, T('#3a2a20'));
    if (lit) { glowAt(tx + 1, ty - 3, near ? 24 : 18, '#ff9a40', night ? 0.36 : 0.2); glowAt(tx + 1, 88, 18, '#ff9a40', night ? 0.14 : 0.08, 0.3); }
  }
  // ---- 地面:砂の広場(戦うところ)。日の当たる明るいまだらと、右の闘技場の影 ----
  const sand = (sn ? ['#d4dae4', '#dce2ea', '#e2e6ee', '#e8ecf2', '#eceff4'] : ['#766852', '#80725a', '#8a7c62', '#92846a', '#988a70']).map(T);
  sand.forEach((c, i) => r(0, 82 + i * 8, W, 8, c));
  r(0, 82, W, 1, T(sn ? '#b8c0cc' : '#4e4030'));
  const rs = rng(421);
  if (!sn) {
    const sunC = night ? '#6a7090' : eve ? '#e8a868' : '#d8c08c';
    b.globalAlpha = night ? 0.25 : 0.45;
    for (let i = 0; i < 26; i++) { const y = 86 + ((rs() * 32) | 0), x = ((rs() * 170) | 0) - 10, w = 10 + ((rs() * 30) | 0); r(x, y, w, 1, T(sunC)); r(x + 3, y + 1, w - 6, 1, T(sunC)); }
    b.globalAlpha = 1;
  }
  for (let i = 0; i < 240; i++) { const y = 84 + ((rs() * 36) | 0), x = (rs() * W) | 0; r(x, y, rs() < 0.5 ? 2 : 1, 1, T(sn ? (rs() < 0.5 ? '#c4ccd8' : '#ffffff') : rs() < 0.5 ? '#6a5840' : '#b8a27a')); }
  for (let y = 82; y < 100; y++) { b.globalAlpha = 0.3 * (1 - (y - 82) / 18); r(170 + (y - 82), y, W, 1, '#1a1410'); } b.globalAlpha = 1;   // 右の闘技場の根もとの影
  {   // 窓の下(120〜178)
    const q = lowR(r), rl = rng(423);
    q(0, 120, W, H - 120, sand[4]);
    if (!sn) { b.globalAlpha = night ? 0.2 : 0.35; for (let i = 0; i < 30; i++) { const y = 120 + ((rl() * 56) | 0), x = ((rl() * 200) | 0) - 10, w = 14 + ((rl() * 40) | 0); q(x, y, w, 1, T(night ? '#6a7090' : eve ? '#e8a868' : '#d8c08c')); } b.globalAlpha = 1; }
    for (let i = 0; i < 440; i++) { const y = 120 + ((rl() * 58) | 0), x = (rl() * W) | 0; q(x, y, rl() < 0.5 ? 2 : 1, 1, T(sn ? (rl() < 0.5 ? '#c4ccd8' : '#ffffff') : rl() < 0.5 ? '#6a5840' : '#b8a27a')); }
    for (const [x, y] of [[60, 146], [150, 166], [214, 134], [110, 132]]) { q(x, y, 4, 2, T('#6e5c46')); q(x + 1, y - 1, 2, 1, T('#8e7a60')); q(x, y + 2, 5, 1, T('#4e4030')); }
  }
  // ---- 左手前:地面に刺さって交差する剣と槍(オリジナルの形) ----
  const line = (x0, y0, x1, y1, fn) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) fn(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), i / n); };
  b.globalAlpha = night ? 0.2 : 0.32; for (let i = 0; i < 4; i++) { r(26 + i * 6, 104 + i * 2, 8, 2, '#1a1208'); r(10 + i * 6, 105 + i * 2, 7, 2, '#1a1208'); } b.globalAlpha = 1;   // 影
  // 槍(左下から右上へ):太い木の柄と、葉っぱ形の鉄の穂先
  line(12, 104, 40, 42, (x, y) => { r(x, y, 3, 1, T('#4a3420')); r(x, y, 1, 1, T('#7a5a36')); });
  r(37, 41, 6, 3, T('#5e5a52')); r(37, 41, 6, 1, T('#8a867c'));   // 口金
  for (let i = 0; i < 16; i++) { const k = i / 15, w = Math.round(k < 0.45 ? 2 + k * 8 : (1 - k) * 10), x = 41 + Math.round(i * 0.45), y = 40 - i; r(x - (w >> 1), y, Math.max(1, w), 1, T('#8a929a')); r(x, y, 1, 1, T('#e0e6ec')); if (w > 2) r(x + (w >> 1) - 1, y, 1, 1, T('#5a6068')); }
  // 剣(右下から左上へ):幅広の刃・溝・つば・柄・柄頭
  line(34, 104, 15, 62, (x, y) => { r(x - 1, y, 4, 1, T('#7e868e')); r(x, y, 1, 1, T('#c8d0d8')); r(x + 1, y, 1, 1, T('#a8b0b8')); r(x + 2, y, 1, 1, T('#5a6068')); });
  line(4, 66, 26, 56, (x, y) => { r(x, y, 2, 3, T('#6a5634')); r(x, y, 1, 1, T('#b09a6a')); });   // つば
  line(14, 58, 10, 47, (x, y) => { r(x, y, 3, 1, T('#3a281a')); if (y % 2) r(x + 1, y, 1, 1, T('#5a4028')); });   // 柄(巻き革)
  r(7, 42, 5, 5, T('#7a6a48')); r(8, 43, 2, 2, T('#c8b48a')); r(7, 46, 5, 1, T('#4a3a26'));   // 柄頭
  r(28, 102, 12, 3, T(sn ? '#e8ecf2' : '#5e4c36')); r(8, 102, 10, 3, T(sn ? '#e8ecf2' : '#5e4c36')); r(30, 102, 8, 1, T(sn ? '#ffffff' : '#7a6448'));   // 刺さったところの盛り土
  if (sn) { r(5, 65, 8, 1, T0('#f4f8ff')); r(6, 41, 6, 1, T0('#f4f8ff')); }
  if (night) for (const [tx, ty] of OUT_TORCH) glowAt(tx + 1, ty - 3, 10, '#ffc070', 0.2);
}

// ===== ？？？(倒壊)(サンプル):台風が通り過ぎたあと。？？？の建物の外壁とガラスが飛ばされ、鉄骨がむき出しになり、右側は崩れ落ちてがれきの山 =====
function drawRuin(b, r, glowAt, T, T0, sky, WX) {
  const tm = timeOfDay, night = (tm === 'night' || tm === 'midnight'), fire = weather === 'fire', sn = weather === 'snow';
  const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  const rs = rng(511);
  // 空の下のほう
  const hz = mixC(sky[sky.length - 1], night ? '#1a2440' : '#ffffff', night ? 0.2 : 0.18);
  r(0, 35, W, 47, hz); for (let i = 0; i < 6; i++) { b.globalAlpha = (i + 1) / 7; r(0, 29 + i, W, 1, hz); } b.globalAlpha = 1;
  // 台風一過:ちぎれて流れる細い雲のすじ
  if (!WX && !night) { b.globalAlpha = 0.55; for (const [x, y, w] of [[10, 6, 60], [90, 12, 80], [170, 4, 70], [40, 22, 50], [150, 26, 64]]) { r(x, y, w, 1, '#ffffff'); r(x + 8, y + 1, w - 20, 1, '#e8eef6'); } b.globalAlpha = 1; }
  // 遠くの林(風で枝が折れて、まばら)
  for (let x = 0; x < W; x++) { const h = Math.round(66 + Math.sin(x / 7) * 2 + Math.sin(x / 3.1) * 1.4 + (fr(x * 1.7) < 0.35 ? 2 : 0)); r(x, h, 1, 82 - h, T(sn ? '#9aa6b4' : '#3a4a36')); if (fr(x * 4.1) < 0.12) r(x, h - 4, 1, 4, T('#3a3228')); }
  // 右の倉庫(屋根と壁の波板がはがれて骨組みが見える)
  r(214, 62, 42, 20, T('#b8bcc0')); for (let x = 215; x < W; x += 2) r(x, 63, 1, 19, T('#a6aaae'));
  for (const [x0, w0] of [[220, 10], [238, 8]]) { r(x0, 62, w0, 12, T('#3a3c40')); for (let x = x0; x < x0 + w0; x += 4) r(x, 62, 1, 12, T('#6a5a4a')); r(x0, 66, w0, 1, T('#6a5a4a')); }
  for (let i = 0; i < 6; i++) r(214 + i * 3, 60 - i, 3, 1, T('#c8ccd0'));   // めくれた屋根の板
  const rustC = T('#8a5232');
  // ---- 建物:左の短い面(v2:ガトー指示「側面の倒壊にリアリティを」) ----
  //   柱(3つの区画)と各階の床で区切り、外壁のパネルは区画ごとに:残る/はがれて室内が見える/下半分だけ残る/外れて傾いて垂れる。
  //   上の階は左ほど崩れて床が折れ、鉄筋が飛び出す。割れた窓・雨のしみ・ひび・ふもとに落ちたがれき
  {
    const FLs = [0.04, 0.33, 0.5, 0.68, 0.86, 1];
    const sideTop = (x) => 38.7 - (x - 26) / 34 * 35.7, sideBot = (x) => 75.8 + (x - 26) / 34 * 3.5;
    // ここより上は崩れ落ちた:区画ごとに階の高さで折れる(左の区画は3階より上、まん中は4階より上がなく、角の区画は残る)。きわはぎざぎざ
    const cutT = (x) => { const base = x < 37 ? 0.5 : x < 48 ? 0.33 : 0.035; const edge = x < 37 ? 37 - x : x < 48 ? Math.min(x - 37, 48 - x) : 99; return Math.max(0, base - (edge < 3 ? (3 - edge) * 0.03 : 0) + (fr(Math.floor(x) * 5.3) - 0.5) * 0.05); };
    const bayOf = (x) => (x < 37 ? 0 : x < 48 ? 1 : 2);
    const floorOf = (t) => { for (let i = 0; i < FLs.length - 1; i++) if (t < FLs[i + 1]) return i; return FLs.length - 2; };
    const cell = (bay, fl) => { const n = fr(bay * 17.3 + fl * 31.7 + 2.1); return fl === 0 ? (bay === 2 ? 0 : 1) : n < 0.32 ? 1 : n < 0.5 ? 2 : n < 0.62 ? 3 : 0; };   // 0残る 1はがれた 2下半分 3垂れた
    const interior = (x, y, t, fl) => { const ft = (t - FLs[fl]) / (FLs[fl + 1] - FLs[fl]); let c = ft < 0.15 ? '#1a1a1e' : mixC('#2a2a2e', '#3e3c3a', fr(Math.floor(x / 3) * 2.3 + fl * 7)); if (((x * 7 + fl * 3) % 13) === 0 && ft > 0.2) c = '#4a4844'; if (ft > 0.85) c = '#34322e'; return c; };   // 室内:天井の影・仕切り壁・床のがれき
    const panelC = (x, y, t) => {
      let c = t < 0.33 ? (x % 2 ? '#a8acb0' : '#9ea2a6') : ((y % 6 === 0 || x % 6 === 0) ? '#a69e8a' : '#b4ac98');
      if (t > 0.14 && t < 0.2) c = fr(x * 3.1 + y) < 0.55 ? '#141518' : '#5a6876';   // 割れた窓
      if (fr(x * 0.37) < 0.18 && t > 0.33) c = mixC(c, '#5a5246', 0.35);   // 雨のしみのすじ
      if (fr(x * 7.3 + y * 1.9) < 0.04) c = '#6a6252';   // 欠け
      return c;
    };
    const hang = [];
    for (let x = 26; x < 60; x++) {
      const top = sideTop(x), bot = sideBot(x), hgt = bot - top, ct = cutT(x);
      for (let y = Math.ceil(top); y < bot; y++) {
        const t = (y - top) / hgt;
        if (t < ct) continue;   // 崩れ落ちて空
        const fl = floorOf(t), bay = bayOf(x), st = cell(bay, fl);
        const ft = (t - FLs[fl]) / (FLs[fl + 1] - FLs[fl]);
        let c;
        if (st === 1 || (st === 2 && ft < 0.45 + fr(x * 2.7) * 0.2) || st === 3) c = interior(x, y, t, fl);
        else c = panelC(x, y, t);
        if (st === 0 && Math.abs((x - 28) * 1.1 - (y - 58)) < 0.6) c = '#4a443c';   // 大きなひび
        r(x, y, 1, 1, T(mixC(c, '#000000', 0.1)));
        if (st === 3 && ft > 0.1) hang.push([x, y, t, fl, ft]);
      }
    }
    // 外れて垂れ下がったパネル(片方の留め金だけで止まり、傾いて下へずれる)
    for (const [x, y, t, fl, ft] of hang) { const bx = x - (x < 37 ? 26 : x < 48 ? 37 : 48), dy = Math.round(3 + bx * 0.55); r(x, y + dy, 1, 1, T(mixC(panelC(x, y, t), '#000000', 0.2 + (bx > 8 ? 0.1 : 0)))); }
    // 各階の床スラブ(折れた先は下へ垂れる)・柱・飛び出した鉄筋
    for (let i = 1; i < FLs.length - 1; i++) for (let x = 26; x < 60; x++) {
      const top = sideTop(x), bot = sideBot(x), ct = cutT(x);
      if (FLs[i] < ct - 0.06) continue;
      let y = Math.round(top + (bot - top) * FLs[i]), droop = 0;
      if (FLs[i] < ct + 0.02) { droop = Math.round((ct - FLs[i] + 0.06) * 30); }   // 崩れたきわの床は折れて垂れる
      r(x, y + droop, 1, 2, T(fr(x * 4.4 + i) < 0.15 ? '#6a6862' : '#8e8c86')); r(x, y + droop + 2, 1, 1, T('#4a4844'));
      if (droop && fr(x * 3.9 + i) < 0.4) { r(x, y + droop - 2, 1, 2, rustC); }   // 鉄筋
    }
    for (const cx of [26, 37, 48]) { const top = sideTop(cx), bot = sideBot(cx), ct = cutT(cx + 1); r(cx, Math.round(top + (bot - top) * ct), 2, Math.round((bot - top) * (1 - ct)), T('#7e7a72')); }
    // 崩れたふち:折れた床と鉄筋がとげのように飛び出す
    for (let x = 26; x < 60; x += 2) { const top = sideTop(x), bot = sideBot(x), y = Math.round(top + (bot - top) * cutT(x)); if (fr(x * 1.7) < 0.55) { const h = 2 + ((fr(x * 9.1) * 4) | 0); for (let k = 0; k < h; k++) r(x + (fr(x) < 0.5 ? -(k >> 1) : (k >> 1)), y - k, 1, 1, rustC); } else r(x, y, 2, 1, T('#9a9890')); }
    // 上の階の床が折れて、ななめに崩れ落ちたまま引っかかっている(まん中の区画から左の区画へ)
    { const yA = (x, t) => Math.round(sideTop(x) + (sideBot(x) - sideTop(x)) * t); const x0 = 47, y0 = yA(47, 0.33), x1 = 27, y1 = yA(27, 0.5) + 6; const n = x0 - x1; for (let k = 0; k <= n; k++) { const x = x0 - k, y = Math.round(y0 + (y1 - y0) * k / n); r(x, y, 1, 3, T(k % 5 === 0 ? '#6a6862' : '#8e8c86')); r(x, y + 3, 1, 1, T('#3a3836')); if (k % 3 === 0) r(x, y - 1, 1, 1, rustC); } }
    // ふもとに落ちたがれき(外壁の板・コンクリート)
    for (let x = 20; x < 66; x++) { const h = Math.max(0, Math.round(Math.sin(Math.PI * (x - 20) / 46) * 9 + (fr(x * 2.3) - 0.5) * 3)); for (let y = 82 - h; y < 82; y++) { const n = fr(Math.floor(x / 2) * 3.1 + Math.floor(y / 2) * 5.7); r(x, y, 1, 1, T(n < 0.3 ? '#b4ac98' : n < 0.5 ? '#9ea2a6' : n < 0.75 ? '#8e8c86' : n < 0.9 ? '#5e5c58' : '#3a3836')); } }
    for (const [x0, y0, x1, y1] of [[30, 80, 24, 70], [44, 78, 52, 68], [56, 80, 50, 73]]) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= n; k++) r(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), 1, 1, rustC); }
  }
  // ---- 建物:右の長い面 → 外壁とガラスは飛ばされ、鉄骨の柱・はり・床だけ。右へいくほど崩れ落ちている ----
  const steel = T('#4a4642'), rust = T('#8a5232'), slab = T('#8e8c86'), slabD = T('#5e5c58');
  const FL = [0.05, 0.31, 0.5, 0.68, 0.86];   // 各階の床・はりの高さ(上から)
  const standTop = (u) => (u < 0.22 ? 0 : u < 0.55 ? 0.02 : Math.min(1, (u - 0.55) / 0.45 * 0.85 + 0.02));   // 鉄骨が残っている一番上(割合)
  for (let x = 60; x <= 198; x++) {
    const u = (x - 60) / 138, top = 3 + u * 38.5, bot = 79.3 - u * 5.6, hgt = bot - top;
    const st = standTop(u) + (u > 0.55 ? (fr(x * 1.3) - 0.5) * 0.06 : 0);
    const col = ((x - 60) % 14) < 2;   // 柱
    for (let y = Math.ceil(top); y < bot; y++) {
      const t = (y - top) / hgt;
      if (t < st) continue;   // 崩れて何もない(空が見える)
      let c = null;
      if (u < 0.22 && t < 0.36) c = T((y % 2) ? '#7e786c' : '#706a5e');   // マークの面は残った(すすけた)
      else {
        const fi = FL.findIndex((f) => Math.abs(t - f) < 0.018);
        // 奥:下の階は室内の暗がり、上の階は奥の壁も飛ばされて空が見える
        if (t > 0.5 && !(u > 0.7 && t < 0.75)) c = T(mixC('#2a2a2e', '#4a4a50', fr(Math.floor(x / 5) + Math.floor(t * 9) * 3)));
        if (fi >= 0) c = fr(x * 0.71 + fi * 9) < 0.12 && u > 0.3 ? null : (t - FL[fi] > 0.006 ? slabD : slab);   // 床のはしと、ところどころ抜けた床
        if (col) c = (x - 60) % 14 === 0 ? steel : rust;
        // ななめのすじかい(1つおきの区画)
        const bay = Math.floor((x - 60) / 14), bx = ((x - 60) % 14) / 14, fl = FL.findIndex((f, i) => t >= f && t < (FL[i + 1] || 0.93));
        if (fl >= 0 && (bay + fl) % 3 === 0) { const ft = (t - FL[fl]) / ((FL[fl + 1] || 0.93) - FL[fl]); if (Math.abs(bx - ft) < 0.07 || Math.abs(1 - bx - ft) < 0.07) c = steel; }
        // 残ったガラスの破片と、はがれかけた外壁の板
        if (c !== steel && c !== rust && fr(x * 3.7 + y * 5.3) < 0.035) c = mixC(skyAt0(sky, y), '#ffffff', 0.3);
        if (t > 0.88 && u < 0.6) c = T(fr(x * 1.1 + y) < 0.3 ? '#9a9282' : '#b0a890');   // 一階のこし壁は少し残る
      }
      if (c) r(x, y, 1, 1, c);
    }
    if (u > 0.55 && u < 0.98) { const y0 = Math.round(top + hgt * st); r(x, y0, 1, 1, rust); }   // 折れたはしのささくれ
  }
  // 雨のとき水滴がしたたる場所(はりの下・垂れた鉄骨の先)→ RUIN_DRIP [x, したたる y, 落ちる先の y]
  RUIN_DRIP.length = 0;
  for (let x = 62; x <= 198; x += 7) {
    const u = (x - 60) / 138, top = 3 + u * 38.5, bot = 79.3 - u * 5.6, hgt = bot - top, st = standTop(u);
    for (let i = 1; i < FL.length; i++) {
      if (FL[i] < st + 0.02 || fr(x * 1.9 + i * 5) < 0.45) continue;
      const y0 = Math.round(top + hgt * FL[i]) + 2, y1 = i + 1 < FL.length ? Math.round(top + hgt * FL[i + 1]) : Math.round(bot);
      RUIN_DRIP.push([x, y0, y1]);
    }
  }
  for (let x = 63; x <= 196; x += 8) {   // 最上階の鉄骨(残っている一番上のはり)からもしたたる(ガトー指示)
    const u = (x - 60) / 138, top = 3 + u * 38.5, bot = 79.3 - u * 5.6, hgt = bot - top, st = standTop(u);
    if (st > 0.8) continue;
    const nx = FL.find((f) => f > st + 0.08), y0 = Math.round(top + hgt * st) + 2, y1 = nx ? Math.round(top + hgt * nx) : Math.round(bot);
    if (y1 - y0 >= 5) RUIN_DRIP.push([x, y0, y1]);
  }
  const beam = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) r(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 2, c); };
  beam(136, 36, 160, 52, steel); beam(150, 30, 168, 58, rust); beam(172, 52, 196, 44, steel); beam(118, 26, 142, 40, rust); beam(180, 58, 204, 70, steel);
  for (const [x, y] of [[160, 54], [168, 60], [142, 42], [204, 72], [196, 46], [112, 60], [140, 50], [190, 48]]) RUIN_DRIP.push([x, y, 82 - Math.max(0, Math.round(Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 104) / 112))) * 26))]);   // 垂れた鉄骨・突き出た鉄骨の先
  if (weather === 'rain' || weather === 'storm') for (const [x0, y0, x1, y1] of [[136, 36, 160, 52], [150, 30, 168, 58], [172, 52, 196, 44], [118, 26, 142, 40], [180, 58, 204, 70]]) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); b.globalAlpha = 0.5; for (let i = 0; i <= n; i += 2) r(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, night ? '#7890b0' : '#c8d8e8'); b.globalAlpha = 1; }   // ぬれて光る鉄骨
  // マーク(仮):傾いて半分はがれている
  r(64, 12, 10, 10, T('#a81822')); r(65, 13, 8, 1, T('#c8282e'));
  for (const [dx, dy] of [[3, 2], [4, 2], [5, 2], [2, 3], [6, 3], [2, 4], [6, 4], [2, 5], [6, 5], [3, 6], [4, 6], [5, 6], [4, 4]]) r(64 + dx + 1, 12 + dy, 1, 1, '#e8e8e8');
  r(70, 18, 4, 4, T('#706a5e'));   // 右下がはがれた
  // ---- がれきの山(右の崩れ落ちたところ。コンクリート・ガラス・鉄骨・外壁の板) ----
  const pile = (x) => 82 - Math.max(0, Math.round(Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 104) / 112))) * 26 + Math.sin(x / 3.3) * 2 + (fr(x * 2.9) - 0.5) * 3));
  const rubC = ['#7a7872', '#8e8c86', '#a4a29a', '#5e5c58', '#c6beaa', '#d2c9b4', '#6a7a8a'];
  for (let x = 104; x < 216; x++) for (let y = pile(x); y < 82; y++) { const n = fr(Math.floor(x / 2) * 3.3 + Math.floor(y / 2) * 7.7); r(x, y, 1, 1, T(n < 0.04 ? '#a8c4dc' : rubC[Math.floor(n * rubC.length)])); }
  for (const [x0, y0, x1, y1] of [[120, 74, 112, 58], [150, 66, 140, 48], [176, 62, 190, 46], [200, 72, 214, 60], [164, 70, 158, 54], [134, 72, 128, 62]]) beam(x0, y0, x1, y1, fr(x0) < 0.5 ? rust : steel);   // がれきから突き出た鉄骨
  for (const [x, y, w] of [[128, 64, 12], [168, 60, 10], [190, 66, 9]]) { r(x, y, w, 3, T('#c6beaa')); r(x, y + 3, w, 1, T('#8a8270')); }   // 割れた外壁のパネル
  // ---- 手前:折れた木・倒れた旗ざお・こわれた守衛所と門・傾いた看板 ----
  r(10, 60, 3, 22, T('#5a4632')); r(9, 58, 2, 3, T('#7a6248')); r(12, 57, 2, 4, T('#7a6248'));   // 折れた幹
  { const lc = ['#4e7a36', '#3a6228', '#5e8c42'].map(T); for (let i = 0; i < 70; i++) { const x = 14 + ((rs() * 26) | 0), y = 76 + ((rs() * 6) | 0); r(x, y, 1, 1, lc[i % 3]); } r(14, 79, 22, 2, T('#5a4632')); }   // 倒れた枝と葉
  r(206, 52, 2, 30, T('#5a4632')); for (let i = 0; i < 18; i++) r(204 + ((rs() * 10) | 0), 50 + ((rs() * 10) | 0), 1, 1, T('#4e7a36'));   // 葉が飛ばされた木
  beam(236, 81, 250, 62, T('#5a4632'));   // 根こそぎ傾いた木
  beam(170, 80, 186, 56, T('#c8cacc')); beam(176, 80, 198, 66, T('#c8cacc')); r(182, 50, 1, 30, T('#c8cacc')); r(183, 51, 4, 2, T('#e8e8e8')); r(185, 53, 2, 1, T('#e8e8e8'));   // 倒れた旗ざおと、ちぎれた旗
  r(150, 75, 18, 7, T('#6e7074')); for (let i = 0; i < 14; i++) r(151 + i, 76 + (i >> 2), 1, 4, T('#d8d8d6')); r(152, 76, 3, 2, T('#a81822'));   // 傾いた石の看板
  // 守衛所:屋根がめくれ、窓とガラスが割れた
  r(1, 64, 21, 18, T('#d4d2cc')); r(1, 79, 21, 3, T('#9a9a96'));
  for (let i = 0; i < 24; i++) r(-2 + i, 56 + Math.round(i * 0.35), 1, 2, T('#5a5e64'));   // めくれて傾いた屋根
  r(3, 66, 11, 7, T('#2a2c30')); for (const [x, y] of [[4, 67], [6, 70], [10, 68], [12, 71]]) r(x, y, 1, 1, T('#a8c0d4'));   // 割れた窓
  r(15, 67, 5, 12, T('#1e2024'));   // とびらがない
  // 門:門柱は残り、伸縮門は倒れている
  for (const px of [25, 50]) { r(px, 68, 4, 14, T('#a8a6a0')); r(px + 3, 68, 1, 14, T('#86847e')); }
  for (let x = 30; x < 48; x++) r(x, 80 + ((x % 4) < 2 ? 0 : 1), 1, 1, T('#c4c8cc'));
  // 炎上:がれきの中から火の手
  BLD_FIRE.length = 0;
  if (fire) for (const [x, y, w] of [[112, 76, 10], [140, 66, 12], [166, 60, 14], [190, 64, 12], [80, 40, 8], [96, 50, 8], [44, 60, 7]]) { BLD_FIRE.push([x, y, w]); glowAt(x + w / 2, y, 18, '#ff7030', 0.4); }
  if (sn) {
    // 雪:残った床・はりの上、がれきの山の上、側面の崩れたふちと各階の床、守衛所のめくれた屋根
    const sw = T0('#f4f8ff'), ss = T0('#c8d4e8');
    for (let x = 60; x <= 198; x++) {
      const u = (x - 60) / 138, top = 3 + u * 38.5, bot = 79.3 - u * 5.6, hgt = bot - top, st = standTop(u);
      for (const f of FL) if (f >= st && fr(x * 1.3 + f * 50) < 0.85) r(x, Math.round(top + hgt * f) - 1, 1, 1, sw);
      if (u < 0.22) r(x, Math.ceil(top) - 2, 1, 2, sw);
      else if (st < 1) r(x, Math.round(top + hgt * Math.max(st, 0.02)) - 1, 1, 1, sw);
    }
    for (let x = 104; x < 216; x++) { const y = pile(x); r(x, y - 1, 1, 2, sw); if (fr(x * 2.1) < 0.4) r(x, y + 1, 1, 1, ss); }
    for (let x = 26; x < 60; x++) { const top = 38.7 - (x - 26) / 34 * 35.7, bot = 75.8 + (x - 26) / 34 * 3.5; const base = x < 37 ? 0.5 : x < 48 ? 0.33 : 0.035; r(x, Math.round(top + (bot - top) * base) - 1, 1, 1, sw); for (const f of [0.68, 0.86]) if (f > base) r(x, Math.round(top + (bot - top) * f) - 1, 1, 1, sw); }
    for (let i = 0; i < 24; i++) r(-2 + i, 55 + Math.round(i * 0.35), 1, 1, sw);
    for (let x = 20; x < 66; x++) { const h = Math.max(0, Math.round(Math.sin(Math.PI * (x - 20) / 46) * 9)); if (h > 1) r(x, 82 - h - 1, 1, 1, sw); }
  }
  // ---- 地面:ひび割れた舗装・水たまり・散らばったがれき・ガラス・枝 ----
  const pave = (sn ? ['#d8dee8', '#dee4ec', '#e4e8f0', '#e8ecf2', '#eceff4'] : ['#54565a', '#5a5c60', '#606266', '#66686c', '#6c6e72']).map(T);
  r(0, 82, W, 4, T(sn ? '#f0f4f8' : '#9a968e')); for (let x = 0; x < W; x += 6) r(x, 82, 1, 4, T('#7e7a74'));
  pave.forEach((c, i) => r(0, 86 + i * 7, W, 7, c)); r(0, 86, W, 1, T('#3e4044'));
  const debris = (q, y0, y1, n, seed) => {
    const rd = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = (rd() * W) | 0, y = y0 + ((rd() * (y1 - y0)) | 0), k = rd();
      if (k < 0.35) { q(x, y, 2 + ((rd() * 3) | 0), 2, T(['#8e8c86', '#a4a29a', '#6e6c66'][i % 3])); q(x, y + 2, 3, 1, T('#3e3c38')); }   // コンクリート片
      else if (k < 0.5) q(x, y, 1, 1, '#d8ecff');   // ガラスのかけら(光る)
      else if (k < 0.62) { q(x, y, 6, 1, T('#5a4632')); q(x + 2, y - 1, 1, 1, T('#4e7a36')); }   // 枝
      else if (k < 0.7) { q(x, y, 7, 2, T('#c6beaa')); q(x + 1, y + 2, 6, 1, T('#8a8270')); }   // 外壁の板
      else if (k < 0.76) q(x, y, 8, 1, rust);   // 鉄の棒
      else q(x, y, 1, 1, T(rd() < 0.5 ? '#46484c' : '#8a8c90'));
    }
  };
  const puddles = (q, y0, y1, n, seed) => { const rp = rng(seed); for (let i = 0; i < n; i++) { const y = y0 + ((rp() * (y1 - y0)) | 0), x = (rp() * (W - 30)) | 0, w = 16 + ((rp() * 26) | 0); const pc = mixC(sky[2], '#2a3040', 0.35), ph = mixC(sky[4], '#ffffff', 0.2); q(x + 3, y, w - 6, 1, pc); q(x, y + 1, w, 2, pc); q(x + 3, y + 3, w - 6, 1, pc); q(x + 4, y + 1, w / 3, 1, ph); } };
  if (!sn) puddles(r, 88, 116, 7, 517);
  debris(r, 86, 119, 150, 519);
  for (const [x0, y0, len] of [[30, 90, 26], [140, 100, 34], [200, 92, 22]]) { let x = x0, y = y0; for (let i = 0; i < len; i++) { r(x, y, 1, 1, T('#36383c')); x += 1; y += fr(x0 + i) < 0.3 ? 1 : fr(x0 + i * 2) < 0.3 ? -1 : 0; } }   // 舗装のひび
  {   // 窓の下(120〜178)
    const q = lowR(r);
    q(0, 120, W, H - 120, pave[4]);
    if (!sn) puddles(q, 122, 172, 9, 521);
    debris(q, 120, 177, 260, 523);
    for (const [x0, y0, len] of [[60, 140, 40], [180, 160, 30]]) { let x = x0, y = y0; for (let i = 0; i < len; i++) { q(x, y, 1, 1, T('#36383c')); x += 1; y += fr(x0 + i) < 0.3 ? 1 : fr(x0 + i * 2) < 0.3 ? -1 : 0; } }
  }
}
const RUIN_DRIP = [];
const skyAt0 = (sky, y) => sky[Math.max(0, Math.min(sky.length - 1, Math.floor(y / 7)))];

// ===== 砂漠(重なる砂丘と、半ば埋もれた古い石柱)。形はオリジナル。シリアス寄りの色 =====
function drawDesert(b, r, glowAt, T, sky, WX) {
  const sn = weather === 'snow';
  { b.globalAlpha = 0.2; r(0, 0, W, 35, '#2e2a34'); b.globalAlpha = 1; }
  const Td = (c) => T(mixC(c, '#4a4448', 0.2));
  const haze = mixC(sky[sky.length - 1], (timeOfDay === 'night' || timeOfDay === 'midnight') ? '#4a4450' : '#a8906e', (timeOfDay === 'night' || timeOfDay === 'midnight') ? 0.3 : 0.5);   // 地平のかすみ(砂ぼこりの色)
  r(0, 35, W, 47, haze);
  for (let i = 0; i < 8; i++) { b.globalAlpha = (i + 1) / 10; r(0, 27 + i, W, 1, haze); } b.globalAlpha = 1;   // 空から地平へなめらかに
  if (!WX && timeOfDay === 'evening') glowAt(196, 34, 22, '#ffb060', 0.3);
  const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  const SNOWY = (c) => (sn ? mixC(c, '#e8ecf4', 0.7) : c);
  // 遠くの岩山(かすむ)
  for (let x = 0; x < W; x++) {
    const h = Math.round(Math.min(44 + Math.abs(x - 150) * 0.45, 52 + Math.abs(x - 214) * 0.6, 60) + Math.sin(x / 3.1) * 0.8);
    for (let y = h; y < 64; y++) r(x, y, 1, 1, Td(mixC(SNOWY(x > 150 && x < 214 ? '#7a6658' : '#8a7462'), haze, 0.55)));
    if (h < 60) r(x, h, 1, 1, Td(mixC(SNOWY('#9a8470'), haze, 0.45)));
  }
  // 砂丘:なだらかな風上(左)と、急な風下(右)。稜線から左下へ下りる影の境目で、三日月形の砂丘になる
  const dune = (list, cols, far) => {
    for (const [cx, cy, wL, wR, dp] of list) {
      for (let x = Math.max(0, Math.floor(cx - wL)); x < Math.min(W, Math.ceil(cx + wR)); x++) {
        const t = x < cx ? (cx - x) / wL : (x - cx) / wR;
        const h = Math.round(cy + dp * (x < cx ? t * t * 0.9 + t * 0.1 : Math.pow(t, 0.8)));
        for (let y = h; y < 82; y++) {
          const edge = cx - (y - cy) * 0.55 + Math.sin(y / 3 + cx) * 1.2;   // 影の境目
          const sh = x > edge;
          let c = sh ? cols[2] : y - h < 6 ? cols[0] : cols[1];
          if (sh && x < edge + 2) c = mixC(cols[2], '#1e140c', 0.25);       // 境目のくっきりした影
          if (!sh && y === h) c = mixC(cols[0], '#f8e8c0', 0.35);            // 稜線の光
          const n = fr(x * 5.3 + y * 11.7 + cx);
          if (!sh && (y + Math.round(Math.sin(x / 5 + cx) * 2)) % 4 === 0 && n > 0.45 && y > h + 2) c = mixC(c, '#5a3e28', 0.16);   // 風紋
          if (n > 0.95) c = mixC(c, '#f0d8a8', 0.2);
          r(x, y, 1, 1, Td(mixC(SNOWY(c), haze, far)));
        }
      }
    }
  };
  r(0, 62, W, 20, Td(mixC(SNOWY('#b4906a'), haze, 0.42)));   // 砂丘のすき間を埋める
  dune([[30, 52, 40, 30, 16], [118, 50, 55, 35, 18], [204, 54, 45, 40, 14], [262, 52, 40, 30, 16]], ['#c8a072', '#b4906a', '#7e6046'], 0.42);
  // 半ば埋もれた古い石柱(中くらいの砂丘の上)
  const stone = (x, y, w, h) => { for (let i = 0; i < h; i++) { r(x, y + i, w, 1, Td(mixC(SNOWY(i % 5 === 0 ? '#5e5650' : '#7a7068'), haze, 0.28))); r(x, y + i, 1, 1, Td(mixC('#9a9086', haze, 0.28))); r(x + w - 1, y + i, 1, 1, Td(mixC('#4a423e', haze, 0.28))); } };
  stone(40, 50, 4, 20); stone(48, 56, 4, 14); stone(58, 46, 4, 24); r(38, 49, 8, 1, Td(mixC('#8a8078', haze, 0.28))); r(56, 45, 8, 1, Td(mixC('#8a8078', haze, 0.28)));
  r(39, 47, 25, 2, Td(mixC('#6a625c', haze, 0.28))); r(39, 47, 25, 1, Td(mixC('#8a8078', haze, 0.28)));   // 柱にのった梁(片側がくずれている)
  stone(206, 52, 5, 18); r(204, 51, 9, 1, Td(mixC('#8a8078', haze, 0.2)));
  dune([[-10, 62, 30, 40, 14], [86, 60, 60, 40, 16], [176, 63, 50, 45, 14], [252, 61, 40, 40, 14]], ['#c09468', '#a8845c', '#6e5038'], 0.2);
  stone(66, 70, 7, 3);   // 倒れた柱
  dune([[46, 72, 60, 50, 10], [156, 70, 66, 50, 12], [240, 73, 40, 40, 9]], ['#b88c60', '#a07a52', '#66492f'], 0.04);
  // 手前の砂地(戦うところ):風紋と小石・枯れた草
  const sand = (sn ? ['#d0d4dc', '#d8dce4', '#dfe3ea', '#e4e8ee', '#e8ebf0'] : ['#a07a52', '#a88058', '#ae875e', '#b48d62', '#b89066']).map(Td);
  sand.forEach((c, i) => r(0, 82 + i * 8, W, 8, c));
  for (let y = 84; y < 120; y += 3) for (let x = 0; x < W; x++) { const yy = y + Math.round(Math.sin(x / (6 + (y - 84) / 6) + y) * 1.3); if (fr(x * 0.9 + y) > 0.3) r(x, yy, 1, 1, Td(sn ? '#c0c6d0' : mixC('#7e5e40', '#a07a52', (y - 84) / 60))); }
  const rs = rng(161);
  for (let i = 0; i < 120; i++) { const y = 84 + ((rs() * 35) | 0), x = (rs() * W) | 0; r(x, y, rs() < 0.6 ? 1 : 2, 1, Td(sn ? '#f4f6fa' : rs() < 0.5 ? '#c8a478' : '#6e543a')); }
  for (const [x, y] of [[24, 112], [96, 90], [176, 116], [232, 94]]) { r(x, y, 4, 2, Td('#6a6058')); r(x + 1, y - 1, 2, 1, Td('#8a8076')); r(x, y + 2, 5, 1, Td('#4a3e30')); }
  for (const [x, y] of [[140, 92], [12, 96], [214, 110]]) { const c = Td(sn ? '#5a5048' : '#5e4a32'); r(x, y, 1, 1, c); r(x - 1, y - 1, 1, 1, c); r(x - 2, y - 2, 1, 1, c); r(x + 1, y - 1, 1, 1, c); r(x + 2, y - 3, 1, 1, c); r(x, y - 2, 1, 1, c); r(x, y - 3, 1, 1, c); }
  {   // v1.9.9:窓の下の砂地(風紋・小石・枯れ草が手前へ続く)
    const q = lowR(r);
    q(0, 120, W, H - 120, sand[4]);
    for (let y = 120; y < H; y += 3) for (let x = 0; x < W; x++) { const yy = y + Math.round(Math.sin(x / (6 + Math.min(36, y - 84) / 6) + y) * 1.3); if (fr(x * 0.9 + y) > 0.3) q(x, yy, 1, 1, Td(sn ? '#c0c6d0' : '#a07a52')); }
    const rl = rng(163);
    for (let i = 0; i < 200; i++) { const y = 120 + ((rl() * 58) | 0), x = (rl() * W) | 0; q(x, y, rl() < 0.6 ? 1 : 2, 1, Td(sn ? '#f4f6fa' : rl() < 0.5 ? '#c8a478' : '#6e543a')); }
    for (const [x, y] of [[58, 136], [150, 160], [226, 142], [8, 168], [104, 172]]) { q(x, y, 5, 2, Td('#6a6058')); q(x + 1, y - 1, 3, 1, Td('#8a8076')); q(x, y + 2, 6, 1, Td('#4a3e30')); }
    for (const [x, y] of [[36, 150], [188, 132], [246, 164], [124, 146]]) { const c = Td(sn ? '#5a5048' : '#5e4a32'); q(x, y, 1, 1, c); q(x - 1, y - 1, 1, 1, c); q(x - 2, y - 2, 1, 1, c); q(x + 1, y - 1, 1, 1, c); q(x + 2, y - 3, 1, 1, c); q(x, y - 2, 1, 1, c); q(x, y - 3, 1, 1, c); }
  }
}
// 見本v40:キャラの手前に描く背景(山の下の中央の岩山)。drawBG で描き、毎コマ キャラのあとに重ねる
const fg = document.createElement('canvas'); fg.width = W * S; fg.height = H * S;
let fgOn = false;
function drawStageFront() { if (fgOn) ctx.drawImage(fg, camX * S, camY * S); }
// ===== 見本 v40:森(深い森の中の小道)。形はオリジナル。シリアス寄りの深い緑 =====
const FOREST_MUSH = [[22, 86], [27, 87], [236, 85], [100, 82], [62, 132], [214, 150]];   // きのこ(夜はうっすら光る)
function drawForest(b, r, glowAt, T, T0, sky, WX) {
  const tm = timeOfDay, night = (tm === 'night' || tm === 'midnight');
  const sak = weather === 'sakura', lv = weather === 'leaves', sn = weather === 'snow';
  const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  const Tf = (c) => T(mixC(c, '#1a2620', 0.16));
  const haze = mixC(mixC(sky[sky.length - 1], night ? '#0a1216' : '#3e5446', night ? 0.35 : 0.72), '#24342a', 0.15);   // 森の奥のかすみ(緑がかる)
  { b.globalAlpha = 0.3; r(0, 0, W, 35, '#1a2a22'); b.globalAlpha = 1; }   // 葉ごしの空は少し暗く
  r(0, 35, W, 47, haze);
  for (let i = 0; i < 8; i++) { b.globalAlpha = (i + 1) / 10; r(0, 27 + i, W, 1, haze); } b.globalAlpha = 1;
  if (!WX && tm === 'evening') glowAt(196, 34, 22, '#ffb060', 0.3);
  // 葉の色 [明るい, 中, 暗い, いちばん暗い]
  const LEAF = sak ? ['#c898ac', '#a87488', '#845a6c', '#4e3440'] : lv ? ['#c07834', '#a05426', '#74381c', '#442212'] : ['#557446', '#3c5c36', '#2a462a', '#182c1e'];
  const SNOWC = '#e8eef6', SNOWS = '#b4c0d0';
  // 1) 遠くの木立(針葉樹の先がならぶ。かすむ)
  const farTip = []; { const rf = rng(401); for (let x = -6; x < W + 6; x += 5 + ((rf() * 4) | 0)) farTip.push([x, 30 + ((rf() * 12) | 0)]); }
  for (let x = 0; x < W; x++) {
    let h = 82; for (const [tx, ty] of farTip) h = Math.min(h, ty + Math.abs(x - tx) * 2.2 + ((Math.abs(x - tx) % 3 === 2) ? 1 : 0));
    h = Math.round(h);
    for (let y = h; y < 82; y++) { let c = mixC(LEAF[2], haze, 0.62); if (sn && y < h + 2) c = mixC(SNOWC, haze, 0.5); r(x, y, 1, 1, Tf(c)); }
  }
  // 2) 中くらいの木(幹と、こんもりした葉)
  const crown = (cx, cy, rad, far, seed) => {
    for (let y = -rad - 2; y <= rad + 1; y++) for (let x = -rad - 3; x <= rad + 3; x++) {
      const a = Math.atan2(y, x), d = Math.sqrt(x * x / 1.3 + y * y), e = rad + Math.sin(a * 5 + seed) * 1.6 + Math.sin(a * 11 + seed * 2) * 0.8;
      if (d > e) continue;
      const n = fr((cx + x) * 3.7 + (cy + y) * 9.1 + seed), sh = (x * 0.6 + y) / rad;
      let c = sh < -0.55 ? LEAF[0] : sh < 0.1 ? LEAF[1] : sh < 0.6 ? LEAF[2] : LEAF[3];
      if (n > 0.86) c = LEAF[Math.max(0, LEAF.indexOf(c) - 1)]; else if (n < 0.1) c = LEAF[3];   // 葉のかたまりのむら
      if (sn && sh < -0.2 && n > 0.25) c = sh < -0.6 ? SNOWC : SNOWS;
      r(cx + x, cy + y, 1, 1, Tf(mixC(c, haze, far)));
    }
  };
  const trunk = (x0, top, w, base, far) => { for (let y = top; y < base; y++) for (let x = 0; x < w; x++) { const c = x === 0 ? '#5a4a3a' : x === w - 1 ? '#1e1812' : fr((x0 + x) * 5.1 + Math.floor(y / 3)) < 0.3 ? '#2c241c' : '#3c3226'; r(x0 + x, y, 1, 1, Tf(mixC(c, haze, far))); } };
  for (const [x, w, cy, rad] of [[44, 3, 46, 10], [86, 2, 50, 8], [128, 3, 44, 11], [176, 2, 49, 9], [204, 3, 45, 10]]) { trunk(x, cy, w, 84, 0.4); crown(x + 1, cy, rad, 0.4, x); }
  for (const [x, w, cy, rad] of [[22, 4, 40, 12], [66, 4, 36, 13], [108, 3, 42, 10], [154, 4, 38, 12], [190, 3, 42, 10], [222, 4, 36, 12]]) { trunk(x, cy, w, 86, 0.18); crown(x + 2, cy, rad, 0.18, x * 2.1); }
  // 地平の茂み(木の根もとを隠す)
  for (let x = -4; x < W + 4; x += 6) { const cy = 80 + ((x * 7) % 3), rad = 4 + ((x * 3) % 3); crown(x, cy, rad, 0.08, x * 0.7); }
  // 3) 木もれ日(葉のすき間から、左下へななめの光の帯)
  if (!night && !(WX && WX.clouds)) {
    const bc = tm === 'evening' ? '#ffb070' : tm === 'morning' ? '#fff0c8' : '#f0f0c0', ba = weather === 'fog' ? 0.14 : tm === 'evening' ? 0.12 : 0.1;
    b.globalAlpha = ba;
    for (const [x0, w0] of [[78, 6], [138, 9], [190, 5]]) for (let y = 12; y < 112; y++) { const t = y - 12; r(Math.round(x0 - t * 0.42), y, Math.round(w0 + t * 0.18), 1, bc); }
    b.globalAlpha = 1;
  }
  // 4) 地面:落ち葉と苔の土(奥ほど暗い)、まん中にふみ固められた小道
  const soil = (sn ? ['#c8d0dc', '#d0d8e2', '#d8dee8', '#dee4ec', '#e2e8ef'] : lv ? ['#4a3020', '#543624', '#5c3c26', '#624028', '#66442a'] : ['#26301e', '#2c3620', '#323c22', '#384024', '#3c4426']).map(Tf);
  soil.forEach((c, i) => r(0, 82 + i * 8, W, 8, c));
  const rs = rng(403);
  for (let i = 0; i < 340; i++) { const y = 82 + ((rs() * 38) | 0), x = (rs() * W) | 0; r(x, y, rs() < 0.6 ? 1 : 2, 1, Tf(sn ? (rs() < 0.5 ? '#ffffff' : '#a8b4c4') : lv ? (rs() < 0.5 ? '#a8542a' : '#c88a3a') : sak ? (rs() < 0.3 ? '#c898ac' : rs() < 0.6 ? '#1e2818' : '#4e6a3a') : (rs() < 0.5 ? '#1e2818' : '#4e6a3a'))); }
  const path = (sn ? ['#bcc4d0', '#c8d0da', '#a8b0bc'] : ['#4e4230', '#5a4c36', '#3a3024']).map(Tf);
  for (let y = 92; y < 120; y++) {
    const k = 1 - Math.abs(y - 106) / 14;
    for (let x = 0; x < W; x++) { const edge = Math.sin(x / 11 + y * 0.7) * 0.1 + fr(x * 0.41 + y * 1.7) * 0.14; if (k + edge > 0.34) r(x, y, 1, 1, k + edge > 0.56 ? path[1] : path[0]); }
  }
  for (let i = 0; i < 80; i++) { const y = 95 + ((rs() * 22) | 0), x = (rs() * W) | 0; r(x, y, 1, 1, path[2]); }
  // 倒れた苔むした木(奥)
  for (let x = 146; x < 196; x++) { const top = 77 + Math.round((x - 146) * 0.04); for (let y = top; y < top + 6; y++) { let c = y === top ? (sn ? SNOWC : '#4e6a36') : y === top + 1 ? (sn ? SNOWS : '#3a5a2c') : fr(x * 2.3 + y) < 0.3 ? '#2a2018' : '#3a2e22'; if (y === top + 5) c = '#1a140e'; r(x, y, 1, 1, Tf(c)); } }
  for (let y = -3; y <= 3; y++) { const w = Math.round(Math.sqrt(9 - y * y)); for (let x = -w; x <= w; x++) { const d = Math.sqrt(x * x + y * y); r(196 + x, 80 + y, 1, 1, Tf(d > 2.4 ? '#3a2e22' : Math.round(d) % 2 ? '#8a7454' : '#a48a64')); } }   // 切り口の年輪
  // 5) 手前の大きな木(左右)。根を張り、苔がつく。上は葉のおおい
  const bigTrunk = (x0, w, side) => {
    for (let y = 0; y < 90; y++) {
      const flare = y > 70 ? Math.round(Math.pow((y - 70) / 20, 2) * 10) : 0, xl = x0 - (side > 0 ? 0 : flare), xr = x0 + w + (side > 0 ? flare : 0);
      for (let x = xl; x < xr; x++) {
        const u = (x - xl) / (xr - xl), col = Math.floor((x - x0) / 3 + fr(Math.floor(y / 7) + x0) * 2);
        let c = u < 0.12 ? '#584a3a' : u > 0.82 ? '#16120e' : fr(col * 7.3 + Math.floor(y / 4) * 1.3) < 0.35 ? '#2a221a' : '#382e24';
        if (fr(x * 3.1 + y * 0.7) > 0.93) c = '#1a140e';
        const mossSide = side > 0 ? u < 0.35 : u > 0.6;   // 森の内側に苔
        if (!sn && mossSide && fr(x * 1.7 + y * 2.9) < (y > 60 ? 0.45 : 0.2)) c = lv ? '#5a5a2a' : '#3e5a2a';
        if (sn && u < 0.3 && y > 4 && fr(x + y * 3.3) < 0.15) c = SNOWS;
        r(x, y, 1, 1, Tf(c));
      }
    }
    // 地面をはう根
    for (let k = 0; k < 3; k++) { let x = side > 0 ? x0 + w + 6 : x0 - 6, y = 86 + k * 2; for (let i = 0; i < 18 + k * 6; i++) { r(x, y, 2, 1, Tf(i % 5 === 0 ? '#584a3a' : '#2e261c')); x += side; if (fr(i * 1.9 + k) < 0.3) y++; } }
  };
  bigTrunk(0, 16, 1); bigTrunk(236, 20, -1);
  // 葉のおおい(画面の上。すき間から空が見える)
  for (let x = -4; x < W + 6; x += 9) { const near = x < 40 || x > 210, cy = near ? 4 + ((x * 7) % 6) : -2 + ((x * 13) % 7), rad = near ? 10 + ((x * 3) % 4) : 6 + ((x * 5) % 4); if (!near && fr(x * 0.37) < 0.25) continue; crown(x, cy, rad, 0, x * 1.3); }
  // 下草:シダ(手前の小道のふち)
  const fern = (x, y, s, dir) => {
    for (let i = 0; i < s; i++) {
      const fx = x + dir * Math.round(i * 0.9), fy = y - Math.round(i * 0.8 - i * i * 0.04);
      r(fx, fy, 1, 1, Tf(sn ? '#8a9aa8' : lv ? '#6a5a28' : '#2e4a24'));
      if (i > 1 && i % 2 === 0) { const l = Math.max(1, Math.round((s - i) * 0.5)); for (let j = 1; j <= l; j++) { r(fx - j, fy - Math.round(j * 0.5) + 1, 1, 1, Tf(sn ? (j < 2 ? '#e8eef6' : '#9aa8b6') : lv ? '#8a6a30' : j % 2 ? '#4a6c34' : '#3a5a2c')); r(fx + j, fy - Math.round(j * 0.5) + 1, 1, 1, Tf(sn ? '#c8d0dc' : lv ? '#7a5a28' : '#3a5a2c')); } }
    }
  };
  for (const [x, y, s, d] of [[20, 92, 9, 1], [26, 93, 7, -1], [64, 90, 7, 1], [110, 88, 6, -1], [150, 89, 7, 1], [214, 92, 9, -1], [228, 93, 7, 1], [6, 118, 10, 1]]) fern(x, y, s, d);
  // きのこ(茶色のかさ)・石
  for (const [x, y] of FOREST_MUSH) if (y < 120) { r(x, y - 1, 1, 2, Tf('#c8bca0')); r(x - 1, y - 2, 3, 1, Tf(sn ? SNOWC : '#7a4a2c')); r(x - 1, y - 3, 2, 1, Tf(sn ? SNOWC : '#9a623a')); }
  for (const [x, y] of [[90, 100], [176, 112], [40, 108]]) { r(x, y, 4, 2, Tf('#5a5c58')); r(x + 1, y - 1, 2, 1, Tf(sn ? SNOWC : '#4a6a3a')); r(x, y + 2, 5, 1, Tf('#2a2c28')); }
  if (night) {   // 夜:きのこがうっすら青白く光る
    for (const [x, y] of FOREST_MUSH) if (y < 120) glowAt(x, y - 2, 5, '#80e0c0', 0.25);
  }
  {   // 窓の下:土と落ち葉・シダ・根・石が手前へ続く
    const q = lowR(r), rl = rng(405);
    for (let i = 0; i < 8; i++) q(0, 120 + i * 8, W, 8, sn ? soil[4] : mixC(soil[4], '#000000', Math.min(0.18, i * 0.025)));
    for (let i = 0; i < 520; i++) { const y = 120 + ((rl() * 58) | 0), x = (rl() * W) | 0; q(x, y, rl() < 0.6 ? 1 : 2, 1, Tf(sn ? (rl() < 0.5 ? '#ffffff' : '#a8b4c4') : lv ? (rl() < 0.5 ? '#a8542a' : '#c88a3a') : (rl() < 0.5 ? '#1e2818' : '#4e6a3a'))); }
    for (let y = 120; y < 132; y++) { const k = 1 - (y - 106) / 26; for (let x = 0; x < W; x++) if (k + fr(x * 0.41 + y * 1.7) * 0.14 + Math.sin(x / 11 + y * 0.7) * 0.1 > 0.34) q(x, y, 1, 1, path[0]); }
    for (const [x0, y0, len, dx, th] of [[8, 122, 60, 1, 4], [2, 140, 40, 1, 3], [244, 124, 64, -1, 4], [252, 146, 36, -1, 3]]) for (let i = 0; i < len; i++) { const x = x0 + dx * i, y = Math.round(y0 + i * 0.35 + Math.sin(i / 7 + x0) * 3), t = Math.max(1, Math.round(th * (1 - i / len) + 0.5)); q(x, y, 1, t, Tf('#2e261c')); q(x, y, 1, 1, Tf(sn ? '#e8eef6' : '#5a4a3a')); q(x, y + t, 1, 1, Tf('#14100c')); }
    const fq = (x, y, s, dir) => { for (let i = 0; i < s; i++) { const fx = x + dir * Math.round(i * 0.9), fy = y - Math.round(i * 0.8 - i * i * 0.04); q(fx, fy, 1, 1, Tf(sn ? '#8a9aa8' : '#2e4a24')); if (i > 1 && i % 2 === 0) { const l = Math.max(1, Math.round((s - i) * 0.5)); for (let j = 1; j <= l; j++) { q(fx - j, fy - Math.round(j * 0.5) + 1, 1, 1, Tf(sn ? '#e8eef6' : lv ? '#8a6a30' : '#4a6c34')); q(fx + j, fy - Math.round(j * 0.5) + 1, 1, 1, Tf(sn ? '#c8d0dc' : lv ? '#7a5a28' : '#3a5a2c')); } } } };
    for (const [x, y, s, d] of [[60, 160, 12, 1], [70, 162, 10, -1], [180, 172, 12, -1], [140, 150, 9, 1], [250, 176, 12, -1]]) fq(x, y, s, d);
    for (const [x, y] of FOREST_MUSH) if (y >= 120) { q(x, y - 1, 1, 2, Tf('#c8bca0')); q(x - 1, y - 2, 3, 1, Tf(sn ? SNOWC : '#7a4a2c')); q(x - 1, y - 3, 2, 1, Tf(sn ? SNOWC : '#9a623a')); }
    for (const [x, y] of [[110, 140], [200, 132], [30, 168]]) { q(x, y, 5, 2, Tf('#5a5c58')); q(x + 1, y - 1, 3, 1, Tf(sn ? SNOWC : '#4a6a3a')); q(x, y + 2, 6, 1, Tf('#2a2c28')); }
    if (night) for (const [x, y] of FOREST_MUSH) if (y >= 120) glowAt(x, y - 2, 5, '#80e0c0', 0.25);
  }
}

// ===== 見本 v40:山(高い山の峠道。雲海の向こうに雪の峰)。形はオリジナル。シリアス寄りの岩の色 =====
const MT_CAIRN = [150, 79];
function drawMountain(b, r, glowAt, T, T0, sky, WX) {
  const tm = timeOfDay, night = (tm === 'night' || tm === 'midnight'), sn = weather === 'snow';
  const sak = weather === 'sakura', lv = weather === 'leaves';
  const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  const Tm = (c) => T(mixC(c, '#3a3e46', 0.16));
  const haze = mixC(sky[sky.length - 1], night ? '#1a2030' : '#9aa4b2', night ? 0.25 : 0.4);
  r(0, 35, W, 47, haze);
  for (let i = 0; i < 8; i++) { b.globalAlpha = (i + 1) / 10; r(0, 27 + i, W, 1, haze); } b.globalAlpha = 1;
  if (!WX && tm === 'evening') glowAt(196, 34, 22, '#ffb060', 0.3);
  // 遠くの峰:とがった頂・左が日なた/右が日かげ・岩のすじ(雪の谷)・雪は頂から下へぎざぎざに
  const peak = (px, py, wl, wr, base, far, seed) => {
    for (let x = Math.max(0, px - wl); x < Math.min(W, px + wr); x++) {
      const t = x < px ? (px - x) / wl : (x - px) / wr;
      const top = Math.round(py + (base - py) * (t * 0.75 + t * t * 0.25) + Math.sin(x * 1.3 + seed) * 0.7 + (fr(x * 0.7 + seed) < 0.2 ? 1 : 0));
      const lit = x < px;
      const snowLine = py + (base - py) * 0.42 + Math.sin(x / 2.1 + seed) * 2.5 + fr(x * 1.9 + seed) * 3;
      for (let y = top; y < base; y++) {
        const gully = Math.abs(((x - px) * (lit ? 1 : -1) * 0.9 + (y - py) * 0.55 + seed) % 11) < 1.2;   // 頂から下りる谷すじ
        let c;
        if (y < snowLine || (gully && y < snowLine + 8)) c = lit ? (gully ? '#c4ccd8' : '#eef2f8') : (gully ? '#8a96aa' : '#aab4c4');
        else { const n = fr(x * 7.3 + y * 3.1 + seed); c = lit ? (n < 0.2 ? '#6a6c72' : '#82848a') : (n < 0.2 ? '#40444e' : '#50545e'); if (gully) c = lit ? '#5a5c64' : '#363a44'; }
        if (sn) c = mixC(c, '#e8ecf4', 0.35);
        if (y === top) c = lit ? '#ffffff' : '#c8d0dc';
        r(x, y, 1, 1, Tm(mixC(c, haze, far)));
      }
    }
  };
  peak(30, 22, 44, 34, 64, 0.5, 1); peak(206, 18, 38, 40, 64, 0.5, 7); peak(250, 26, 30, 30, 64, 0.5, 11);
  peak(112, 8, 54, 46, 64, 0.38, 3); peak(160, 20, 30, 36, 64, 0.42, 5);
  // 雲海(谷をうめる雲。上はもくもく)
  const cl = night ? ['#4a5068', '#3a4058', '#2e3448'] : tm === 'evening' ? ['#f0c0a0', '#c89890', '#a07a84'] : ['#f0f2f6', '#d4dae4', '#b4bccb'];
  for (let x = 0; x < W; x++) {
    const top = Math.round(56 + Math.sin(x / 9) * 1.8 + Math.sin(x / 4 + 1) * 1.2 + Math.sin(x / 23) * 2);
    for (let y = top; y < 84; y++) { const k = y - top, puff = Math.sin(x / 9 + Math.floor(y / 5) * 2.3) * 3 + (y % 5); let c = k < 1 ? cl[0] : k < 4 ? (fr(x * 0.9 + y) < 0.6 ? cl[0] : cl[1]) : puff < 1 ? cl[0] : puff > 4.5 ? cl[2] : cl[1]; if (k > 14) c = mixC(c, cl[2], 0.5); r(x, y, 1, 1, T(c)); }
  }
  // 手前の崖(左):高くそびえる岩壁。横の層と縦のひび
  const rock = (c) => Tm(sn ? mixC(c, '#dfe4ec', 0.3) : c);
  const FS = []; { const rf = rng(417); for (let i = 0; i < 90; i++) FS.push([rf() * 80 - 2, rf() * 84, rf()]); for (let i = 0; i < 40; i++) FS.push([194 + rf() * 64, 20 + rf() * 66, rf()]); }
  const facet = (x, y) => { let best = 0, bd = 1e9; for (let i = 0; i < FS.length; i++) { const dx = (x - FS[i][0]) * 1.25, dy = y - FS[i][1], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } } return best; };   // 岩の面(不ぞろいな多角形)
  const RK = ['#3e3a36', '#4c4842', '#5c5750', '#6c665e', '#7e776c'];
  for (let x = 0; x < 76; x++) {
    const top = Math.round(6 + x * 0.38 + Math.pow(Math.max(0, x - 38) / 38, 2) * 40 + Math.sin(x / 3) * 1.5 + fr(x * 1.1) * 2);
    for (let y = top; y < 84; y++) {
      const f = facet(x, y), v = FS[f][2], edgeF = facet(x + 1, y) !== f || facet(x, y + 1) !== f;
      const lit = 1 - (x / 76) * 0.6 - (y - top) / 160;   // 左上ほど明るい
      let i = Math.max(0, Math.min(4, Math.round(v * 2 + lit * 2.2)));
      let c = RK[i];
      if (edgeF) c = v < 0.5 ? '#26231f' : RK[Math.min(4, i + 1)];   // 面のさかい:影か光
      const n = fr(x * 9.7 + y * 4.3); if (n < 0.05) c = '#24211d';
      if (x > 72 - (y - top) * 0.06) c = mixC(c, '#141210', 0.45);   // 崖のはしの陰
      if (y < top + 2) c = sn ? '#f4f8ff' : '#847c6e';
      if (sn && !edgeF && v > 0.45 && facet(x, y - 2) !== f) c = '#e8ecf4';   // 面の上に雪
      r(x, y, 1, 1, rock(c));
    }
  }
  // 手前の岩(右)と、風に曲がった松
  for (let x = 196; x < W; x++) {
    const top = Math.round(66 - (x - 196) * 0.6 + Math.sin(x / 4) * 1.5 + (fr(x * 2.3) < 0.3 ? 1 : 0));
    for (let y = top; y < 84; y++) {
      const f = facet(x, y), v = FS[f][2], edgeF = facet(x + 1, y) !== f || facet(x, y + 1) !== f;
      let c = RK[Math.max(0, Math.min(4, Math.round(v * 2 + 0.6 - (y - top) / 30)))];
      if (edgeF) c = v < 0.5 ? '#26231f' : RK[3];
      if (y < top + 2) c = sn ? '#f4f8ff' : '#7a7466';
      r(x, y, 1, 1, rock(c));
    }
  }
  { const ndl = sak ? ['#c898ac', '#a87488', '#6a4a58'] : lv ? ['#b06a2c', '#8a4a20', '#5a2e14'] : ['#3e5e3a', '#2c4a2e', '#1a3020'];   // 松:岩から生え、幹は左上へ曲がる。枝葉は平たい雲形で左へなびく
    const pts = []; for (let i = 0; i < 22; i++) pts.push([Math.round(228 - i * 0.5 - Math.pow(i / 22, 2) * 8), 49 - i]);
    for (const [x, y] of pts) { r(x, y, 2, 1, Tm('#3a2a1e')); r(x, y, 1, 1, Tm('#5a4430')); }
    const pad = (cx, cy, rw) => { for (let y = -3; y <= 1; y++) { const w = Math.round(rw * Math.sqrt(Math.max(0, 1 - Math.pow((y + 1) / 2.8, 2)))); for (let x = -w; x <= w; x++) { const n = fr((cx + x) * 2.1 + y * 5.3); if (Math.abs(x) > w - 2 && n < 0.5) continue; if (y === -3 && (x + cx) % 3) continue; r(cx + x, cy + y, 1, 1, Tm(sn && y < -0.5 ? (n < 0.6 ? '#f4f8ff' : '#c8d0dc') : y < -1 ? ndl[0] : y > 0 ? ndl[2] : n < 0.3 ? ndl[0] : ndl[1])); } } };
    for (const [i, dx, rw] of [[7, -5, 5], [12, -8, 7], [17, -6, 6], [21, -2, 4]]) { const [px, py] = pts[i]; for (let k = 0; k < -dx; k++) r(px - k, py + (k > 3 ? 1 : 0), 1, 1, Tm('#3a2a1e')); pad(px + dx, py, rw); }
  }
  // 地面:砂利の峠道。平たい岩・小石・高山の草
  const grav = (sn ? ['#c8ced8', '#d0d6de', '#d6dce4', '#dce1e8', '#e0e5ec'] : ['#58544c', '#5e5a50', '#646054', '#6a6458', '#6e685a']).map(Tm);
  grav.forEach((c, i) => r(0, 82 + i * 8, W, 8, c));
  r(0, 82, W, 1, Tm(sn ? '#b8c0cc' : '#3e3a34'));
  const rs = rng(411);
  for (let i = 0; i < 360; i++) { const y = 83 + ((rs() * 37) | 0), x = (rs() * W) | 0; r(x, y, rs() < 0.5 ? 2 : 1, 1, Tm(sn ? (rs() < 0.5 ? '#ffffff' : '#a8b0bc') : rs() < 0.5 ? '#45423c' : '#86806e')); }
  const trail = (sn ? ['#b8bec8', '#c4cad2'] : ['#7a7262', '#847c6a']).map(Tm);
  {   // 足場の悪い道(ガトー指示):でこぼこの岩盤(不ぞろいの面が盛り上がる・沈む)、割れ目、ばらけた小石
    const GS = []; { const rf = rng(463); for (let i = 0; i < 120; i++) GS.push([rf() * W, 82 + rf() * 40, rf(), rf()]); }
    const gf = (x, y) => { let best = 0, bd = 1e9; for (let i = 0; i < GS.length; i++) { const dx = (x - GS[i][0]) * (0.55 + (y - 82) / 80), dy = (y - GS[i][1]) * 1.2, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } } return best; };
    for (let y = 83; y < 120; y++) for (let x = 0; x < W; x++) {
      const id = gf(x, y), [sx, sy, v, h] = GS[id];
      const up = gf(x, y - 1) !== id, dn = gf(x, y + 1) !== id, side = gf(x + 1, y) !== id;
      let c = sn ? ['#b8c0cc', '#c8d0da', '#d6dce4', '#e4e8ee'][Math.min(3, Math.floor(v * 4))] : ['#4e4a42', '#5a564c', '#68625a', '#76705f'][Math.min(3, Math.floor(v * 4))];
      if (h > 0.55) { if (up) c = sn ? '#f4f8ff' : '#948c7c'; else if (dn) c = '#1e1c18'; else if (y < sy) c = mixC(c, '#ffffff', 0.08); else c = mixC(c, '#000000', 0.12); }   // 盛り上がった岩:上のふちが光り、下に影
      else { if (dn) c = mixC(c, '#ffffff', 0.1); if (up) c = '#24221e'; }   // 沈んだところ:上のふちが影
      if (side && !sn) c = mixC(c, '#14120f', 0.5);
      if (fr(x * 7.1 + y * 3.9) > 0.94) c = mixC(c, '#ffffff', 0.12); else if (fr(x * 2.3 + y * 8.7) < 0.05) c = '#2a2824';
      r(x, y, 1, 1, Tm(c));
    }
    const rc = rng(467);   // 割れ目
    for (let i = 0; i < 9; i++) { let x = rc() * W, y = 86 + rc() * 30; const dx = rc() < 0.5 ? 1 : -1; for (let k = 0; k < 10 + rc() * 14; k++) { r(Math.round(x), Math.round(y), 1, 1, Tm('#100e0c')); if (k % 3 === 0) r(Math.round(x) + 1, Math.round(y), 1, 1, Tm('#2a2622')); x += dx * (0.6 + rc() * 0.8); y += rc() < 0.4 ? 1 : 0; } }
    for (let i = 0; i < 70; i++) { const x = (rc() * W) | 0, y = 84 + ((rc() * 35) | 0), s = rc() < 0.7 ? 1 : 2; r(x, y, s + 1, s, Tm(sn ? '#f4f8ff' : '#8a8274')); r(x, y + s, s + 1, 1, Tm('#1e1c18')); }   // 小石
    for (const [x, y, h] of [[40, 100, 6], [70, 112, 5], [146, 96, 7], [204, 114, 6], [232, 92, 5], [118, 117, 4]]) for (let k = 0; k < h; k++) { const w = Math.max(1, Math.round((h - k) * 0.7)); r(x - w, y - k, w * 2, 1, Tm(k === h - 1 ? (sn ? '#f4f8ff' : '#9a9484') : k % 2 ? '#5a564e' : '#6e685e')); r(x + w - 1, y - k, 1, 1, Tm('#2e2a26')); }   // とがって突き出た岩
  }
  const slab = (x, y, w, h) => { r(x + 1, y, w - 2, 1, Tm(sn ? '#f4f8ff' : '#8e887a')); r(x, y + 1, w, h - 1, Tm('#6a6458')); r(x + 1, y + 1, (w >> 1), 1, Tm(sn ? '#e0e6ee' : '#9a9484')); r(x, y + h, w, 1, Tm('#2e2a26')); };
  for (const [x, y, w, h] of [[84, 86, 14, 3], [180, 88, 10, 3], [10, 100, 12, 4], [236, 104, 14, 4], [120, 84, 7, 2]]) slab(x, y, w, h);
  { const [cx, cy] = MT_CAIRN;   // 積み石(道しるべ)
    for (const [dx, dy, w] of [[-5, 0, 11], [-4, -3, 9], [-3, -6, 7], [-2, -8, 5], [-1, -10, 3]]) { r(cx + dx, cy + dy, w, 3, Tm(dy % 2 ? '#7a746a' : '#6a645a')); r(cx + dx, cy + dy, w, 1, Tm(sn ? '#f4f8ff' : '#9a9484')); r(cx + dx + w - 1, cy + dy + 1, 1, 2, Tm('#3a3632')); }
  }
  if (!sn) { const rg = rng(413); for (let i = 0; i < 40; i++) { const x = (rg() * W) | 0, y = 84 + ((rg() * 10) | 0) + (rg() < 0.5 ? 0 : 24); if (y > 118) continue; const c = Tm(lv ? '#a87a3a' : sak ? '#8a7a5a' : rg() < 0.5 ? '#7a8040' : '#5a6a34'); r(x, y, 1, 1, c); r(x + 1, y - 1, 1, 2, c); r(x - 1, y - 1, 1, 1, c); } for (const [x, y] of [[64, 86], [70, 88], [196, 92], [30, 90]]) { r(x, y, 1, 1, Tm('#e8e4d4')); r(x - 1, y, 1, 1, Tm('#c8c4b4')); r(x + 1, y, 1, 1, Tm('#c8c4b4')); r(x, y - 1, 1, 1, Tm('#c8c4b4')); } }
  {   // 窓の下(ガトー指示):道のふちから切り立った崖が落ちこみ、はるか下に谷の雲。とがった岩の峰がつき出る
    const q = lowR(r);
    const edgeY = (x) => Math.round(127 + Math.sin(x / 11) * 2 + Math.sin(x / 4.3) * 1 + (fr(x * 0.9) < 0.2 ? 1 : 0));
    // 谷の底:雲と霧(上ほど深い青灰、下に雲の海)
    for (let y = 120; y < H; y++) { const k = (y - 120) / 58; q(0, y, W, 1, T(mixC(mixC(haze, '#2a3040', night ? 0.5 : 0.45), cl[2], Math.min(0.7, k * 0.8)))); }
    for (let x = 0; x < W; x++) { const top = Math.round(160 + Math.sin(x / 8) * 2 + Math.sin(x / 19 + 2) * 3); for (let y = top; y < H; y++) q(x, y, 1, 1, T(mixC(y - top < 1 ? cl[0] : (Math.sin(x / 9 + Math.floor(y / 4) * 2.1) * 3 + (y % 4)) < 1 ? cl[1] : cl[2], '#3a4050', 0.25))); }
    // 遠い岩の峰(谷の向こうから、かすんでつき出る)
    const spire = (cx, top, hw, far, seed) => { for (let y = top; y < H; y++) { const t = (y - top) / (H - top), w = Math.max(0, Math.round(hw * Math.pow(t, 0.9) + Math.sin(y / 2.3 + seed) * 1.4 * t)); for (let x = -w; x <= w; x++) { const lit = x < 0, n = fr((cx + x) * 3.3 + y * 1.7 + seed); let c = lit ? (n < 0.3 ? '#6a665e' : '#7e786e') : (n < 0.3 ? '#3a3632' : '#4a4640'); if (Math.abs(x) === w) c = '#24221e'; if (y < top + 2 + (n * 2 | 0)) c = sn ? (lit ? '#eef2f8' : '#b8c0cc') : (lit ? '#8a847a' : '#5a5650'); q(cx + x, y, 1, 1, Tm(mixC(c, cl[2], far))); } } };
    spire(90, 128, 14, 0.3, 1); spire(116, 146, 9, 0.4, 2); spire(172, 124, 16, 0.26, 3); spire(146, 150, 8, 0.45, 4);
    // 手前の崖:道のふちの下は切り立った岩の面(不ぞろいな多角形の面、左右は深く落ちる岩の壁)
    const FS2 = []; { const rf = rng(457); for (let i = 0; i < 70; i++) FS2.push([rf() * W, 120 + rf() * 60, rf()]); }
    const facet2 = (x, y) => { let best = 0, bd = 1e9; for (let i = 0; i < FS2.length; i++) { const dx = (x - FS2[i][0]) * 1.3, dy = y - FS2[i][1], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } } return best; };
    const bottomY = (x) => { const side = x < 46 ? 1 : x > 212 ? 1 : 0; return side ? H : Math.round(edgeY(x) + 9 + Math.abs(Math.sin(x / 6)) * 10 + fr(x * 1.7) * 5 + (x < 70 ? (70 - x) * 1.6 : x > 188 ? (x - 188) * 1.6 : 0)); };
    for (let x = 0; x < W; x++) {
      const e = edgeY(x), bot = Math.min(H, bottomY(x));
      for (let y = 120; y < e; y++) q(x, y, 1, 1, Tm(sn ? (fr(x + y * 3) < 0.5 ? '#ffffff' : '#c8ced8') : fr(x * 2.1 + y * 5.3) < 0.5 ? '#5a564c' : '#6e685a'));   // 道の残り
      q(x, e, 1, 1, Tm(sn ? '#f4f8ff' : '#8e887a'));   // 崖のふち(光)
      for (let y = e + 1; y < bot; y++) {
        const f = facet2(x, y), v = FS2[f][2], edgeF = facet2(x + 1, y) !== f || facet2(x, y + 1) !== f;
        const deep = (y - e) / 50;
        let c = ['#3a3632', '#4a4640', '#5a5650', '#6a645c'][Math.max(0, Math.min(3, Math.round(v * 3 - deep * 1.5)))];
        if (edgeF) c = v < 0.5 ? '#1a1816' : '#6e685e';
        if (fr(x * 9.7 + y * 4.3) < 0.04) c = '#1a1816';
        if (sn && !edgeF && v > 0.5 && facet2(x, y - 2) !== f) c = '#e8ecf4';   // 岩の面の上に雪
        if (sn) c = mixC(c, '#c8d0dc', 0.3);   // 雪の日は岩も白っぽい
        q(x, y, 1, 1, Tm(mixC(c, '#14141a', Math.min(0.45, deep * 0.4))));
      }
      if (bot < H) { q(x, bot, 1, 1, Tm('#1a1816')); }
    }
    // 崖のふちのでっぱり岩と、しがみつく草
    for (const [x, w] of [[24, 10], [130, 7], [228, 12]]) { const e = edgeY(x); q(x, e - 2, w, 2, Tm(sn ? '#f4f8ff' : '#8a8478')); q(x + 1, e, w - 2, 3, Tm('#4a4640')); }
    if (!sn) for (const x of [8, 60, 112, 188, 246]) { const e = edgeY(x); q(x, e + 2, 1, 2, Tm('#5a6a34')); q(x + 1, e + 1, 1, 2, Tm('#7a8040')); }
  }
  {   // キャラの手前の岩山(ガトー指示「下の中央は山で、キャラが少し見えなくなるくらいまで覆う」)。足もとが少し隠れる高さ
    const fc = fg.getContext('2d'), f = (x, y, w, h, c) => { fc.fillStyle = c; fc.fillRect(x * S, y * S, w * S, h * S); };
    fgOn = true;
    const FS3 = []; { const rf = rng(461); for (let i = 0; i < 150; i++) FS3.push([10 + rf() * 236, 88 + rf() * 92, rf()]); }
    const facet3 = (x, y) => { let best = 0, bd = 1e9; for (let i = 0; i < FS3.length; i++) { const dx = (x - FS3[i][0]) * 1.2, dy = y - FS3[i][1], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } } return best; };
    const topY = (x) => { const d = Math.abs(x - 128); return Math.round(Math.min(92 + d * 0.3 + Math.sin(x / 5) * 1.6 + fr(x * 1.3) * 1.5, 100 + Math.abs(x - 96) * 0.5, 101 + Math.abs(x - 162) * 0.55)); };   // まん中の峰と、左右の小さな峰
    for (let x = 16; x < 241; x++) {
      const t = topY(x); if (t >= H) continue;
      for (let y = t; y < H; y++) {
        const id = facet3(x, y), v = FS3[id][2], edgeF = facet3(x + 1, y) !== id || facet3(x, y + 1) !== id;
        const lit = x < 128 - (y - t) * 0.2;   // 左が日なた
        let c = ['#2e2b28', '#3e3a36', '#4e4a44', '#625d55', '#777166'][Math.max(0, Math.min(4, Math.round(v * 2 + (lit ? 2 : 0.6) - (y - 92) / 60)))];
        if (edgeF) c = v < 0.5 ? '#161412' : '#6e685e';
        if (y < t + 2) c = sn ? '#f4f8ff' : lit ? '#8a8478' : '#4a4640';
        if (sn && !edgeF && v > 0.45 && facet3(x, y - 2) !== id) c = '#e8ecf4';
        if (sn) c = mixC(c, '#c8d0dc', 0.2);
        f(x, y, 1, 1, Tm(c));
      }
      f(x, t - 1, 1, 1, Tm('#14120f'));   // 輪郭
    }
  }
}

// ===== 見本 v40:城内(アシュナード戦用)。黒い石の大広間、鉄の落とし格子・鎖・火鉢・黒と深紅の旗。形と紋はオリジナル =====
// 玉座の間(明るい石・ステンドグラス・赤じゅうたん)と分けて、暗く重く、戦の城らしく。屋内なので天候なし
const CASTLE_FIRE = [[86, 63, 12], [170, 63, 12]];   // 火鉢(x のまん中, 炎の根もとのy, 幅)
const CASTLE_TORCH = [[45, 38], [211, 38]];           // 柱のたいまつ
function drawCastle(b, r, glowAt) {
  const tm = timeOfDay, m = TOD[tm] || TOD.day, night = (tm === 'night' || tm === 'midnight');
  const kk = night ? (tm === 'midnight' ? 0.6 : 0.5) : tm === 'evening' ? 0.08 : tm === 'morning' ? 0.04 : 0;   // 昼も夕方も暗い城(色はあまり寄せない)
  const Ti = (c) => { c = mixC(c, '#140e12', 0.2); return night ? mixC(c, '#06040a', tm === 'midnight' ? 0.5 : 0.4) : m.tint ? mixC(c, m.tint, kk) : c; };   // 夜は青くせず、黒く沈める
  const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  // 奥の壁:大きな黒い石のブロック(ひび・すす)
  r(0, 0, W, 82, Ti('#2a262e'));
  for (let y = 4, row = 0; y < 82; y += 8, row++) {
    r(0, y, W, 1, Ti('#16131a'));
    for (let x = (row % 2) * 9 - 9; x < W; x += 18) {
      r(x, y + 1, 1, 7, Ti('#16131a'));
      const n = fr(x * 2.3 + y * 5.1);
      r(x + 1, y + 1, 17, 7, Ti(n < 0.25 ? '#262229' : n > 0.8 ? '#36313a' : '#2e2a32'));
      r(x + 1, y + 1, 16, 1, Ti('#3c3640'));
      if (n > 0.9) for (let k = 0; k < 6; k++) r(x + 4 + k, y + 2 + ((k * 7) % 5), 1, 1, Ti('#121014'));   // ひび
    }
  }
  for (let i = 0; i < 10; i++) { b.globalAlpha = 0.3 - i * 0.03; r(0, i * 3, W, 3, '#060408'); } b.globalAlpha = 1;   // 上はすすけて暗い
  // 天井の太い梁
  r(0, 0, W, 5, Ti('#1a1416')); for (let x = 0; x < W; x += 2) r(x, 5, 1, 1, Ti('#2a2024'));
  for (const bx of [0, 64, 128, 192]) { r(bx + 24, 0, 16, 7, Ti('#241a18')); r(bx + 24, 7, 16, 1, Ti('#100a0a')); r(bx + 25, 1, 1, 5, Ti('#3a2c26')); }
  // 細い矢狭間(外の色は時間帯で変わる)
  const out = tm === 'midnight' ? ['#04061a', '#0a1030', '#121a40'] : tm === 'night' ? ['#0a1030', '#121a40', '#1c2850'] : tm === 'evening' ? ['#6a2c3a', '#c0503a', '#f09048'] : tm === 'morning' ? ['#90aed4', '#c8d0d8', '#f0dcb8'] : ['#7890b0', '#98aec8', '#b8c8d8'];
  const slit = (x0, y0, h) => { r(x0 - 2, y0 - 2, 7, h + 4, Ti('#141016')); for (let y = 0; y < h; y++) r(x0, y0 + y, 3, 1, out[Math.min(2, Math.floor(y / h * 3))]); r(x0 + 1, y0 - 1, 1, 1, out[0]); r(x0 - 3, y0 + h + 2, 9, 2, Ti('#3a343e')); };
  slit(15, 16, 26); slit(238, 16, 26); slit(74, 14, 18); slit(179, 14, 18);
  if (!night) {   // 矢狭間からの細い光
    b.globalAlpha = tm === 'evening' ? 0.14 : 0.09; const bc = tm === 'evening' ? '#ff9050' : '#e8e0d0';
    for (const [x0, y0] of [[15, 44], [238, 44]]) for (let y = y0; y < 104; y++) r(Math.round(x0 - (y - y0) * 0.45), y, 3 + Math.round((y - y0) * 0.12), 1, bc);
    b.globalAlpha = 1;
  }
  // まん中の大きなアーチと、鉄の落とし格子(半分上がっている)。奥は暗く、赤い火の照り返し
  const ACX = 128, ACY = 46, RO = 32, RI = 24;
  for (let y = ACY - RO; y < 82; y++) for (let x = ACX - RO; x < ACX + RO; x++) {
    const dx = x - ACX, dy = Math.min(0, y - ACY), d = Math.sqrt(dx * dx + dy * dy);
    if (d >= RO) continue;
    if (d < RI && y < 82) {   // 開いたところ(奥の闇)
      const k = (y - (ACY - RI)) / (82 - (ACY - RI));
      r(x, y, 1, 1, mixC('#060406', '#3a0c08', Math.max(0, k - 0.3) * 0.9));
      continue;
    }
    const ang = Math.atan2(y - ACY, dx), seg = y < ACY ? Math.floor((ang + Math.PI) / (Math.PI / 9)) : Math.floor((y - ACY) / 6) + 20;   // 迫石・側柱の石
    const edge = y < ACY ? Math.abs(((ang + Math.PI) % (Math.PI / 9)) - 0) < 0.03 : (y - ACY) % 6 === 0;
    let c = seg % 2 ? '#3a3440' : '#322c38';
    if (edge || Math.abs(d - RI) < 1) c = '#16121a'; else if (d > RO - 1.5) c = '#4a4450';
    if (Math.abs(d - RI - 1.5) < 0.8) c = '#4e4854';
    r(x, y, 1, 1, Ti(c));
  }
  r(ACX - 4, ACY - RO - 2, 8, 6, Ti('#3a3440')); r(ACX - 3, ACY - RO - 1, 6, 1, Ti('#5a5260'));   // かなめ石
  r(ACX - 1, ACY - RO, 2, 3, Ti('#6a1818'));
  const grateBot = 60;
  for (let x = ACX - RI + 2; x < ACX + RI; x += 5) {   // 格子の縦の棒(下はとがる)
    const dx = x - ACX, topY = Math.round(ACY - Math.sqrt(Math.max(0, RI * RI - dx * dx))) + 1;
    r(x, topY, 2, grateBot - topY, Ti('#3c3a42')); r(x, topY, 1, grateBot - topY, Ti('#5e5a66'));
    r(x, grateBot, 2, 2, Ti('#3c3a42')); r(x, grateBot + 2, 1, 2, Ti('#5e5a66'));
  }
  for (let y = ACY - RI + 8; y < grateBot; y += 7) { const hw = Math.round(Math.sqrt(Math.max(0, RI * RI - Math.min(0, y - ACY) ** 2))); r(ACX - hw + 1, y, hw * 2 - 2, 2, Ti('#34323a')); r(ACX - hw + 1, y, hw * 2 - 2, 1, Ti('#54505c')); }
  glowAt(ACX, 76, 18, '#a02a10', night ? 0.28 : 0.18, 0.5);   // 奥の火の照り返し
  // 太い四角い柱(鉄の帯)
  for (const px of [34, 200]) {
    for (let x = 0; x < 22; x++) { const c = x < 2 ? '#4a444e' : x > 18 ? '#141016' : x < 7 ? '#38323c' : '#2e2a32'; r(px + x, 8, 1, 72, Ti(c)); }
    for (let y = 12; y < 78; y += 8) r(px + 2, y, 18, 1, Ti('#1e1a20'));
    for (const by of [18, 54]) { r(px - 1, by, 24, 3, Ti('#3a3a40')); r(px - 1, by, 24, 1, Ti('#6a6670')); for (let k = 1; k < 22; k += 5) r(px + k, by + 1, 1, 1, Ti('#8a8690')); }   // 鉄の帯と鋲
    r(px - 3, 6, 28, 3, Ti('#3a343e')); r(px - 3, 6, 28, 1, Ti('#4e4854'));
    r(px - 3, 76, 28, 6, Ti('#2a2630')); r(px - 3, 76, 28, 1, Ti('#4a4450'));
  }
  for (const [tx, ty] of CASTLE_TORCH) { r(tx - 3, ty + 1, 7, 1, Ti('#3a3a40')); r(tx - 2, ty + 2, 5, 2, Ti('#24222a')); r(tx, ty + 4, 1, 5, Ti('#24222a')); r(tx - 1, ty + 9, 3, 1, Ti('#3a3a40')); }
  // 天井から垂れる鎖(たるんだ鎖と、かぎのついた鎖)
  const chainPt = (x, y, i) => { r(x, y, 1, 1, Ti(i % 2 ? '#5a5862' : '#2a2830')); if (i % 2 === 0) r(x, y + 1, 1, 1, Ti('#1a181e')); };
  for (const [x0, y0, x1, y1, sag] of [[0, 8, 34, 10, 9], [56, 10, 96, 14, 12], [160, 14, 200, 10, 12], [222, 10, 256, 8, 9]]) {
    for (let i = 0; i <= (x1 - x0); i++) { const t = i / (x1 - x0); chainPt(x0 + i, Math.round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)), i); }
  }
  for (const [cx, len] of [[66, 26], [190, 22]]) { for (let i = 0; i < len; i++) chainPt(cx, 6 + i, i); r(cx - 1, 6 + len, 3, 1, Ti('#5a5862')); r(cx + 1, 6 + len + 1, 1, 2, Ti('#5a5862')); r(cx, 6 + len + 3, 1, 1, Ti('#5a5862')); }
  // 黒と深紅の旗(すそが裂けている)。紋はオリジナル:深紅の輪と3本の爪あと
  const banner = (x0) => {
    const w = 13, y0 = 12, h = 44;
    r(x0 - 2, y0 - 2, w + 4, 2, Ti('#3a3a40')); r(x0 - 3, y0 - 2, 1, 2, Ti('#6a6670')); r(x0 + w + 2, y0 - 2, 1, 2, Ti('#6a6670'));
    for (let x = 0; x < w; x++) {
      const tear = Math.round(fr(x * 3.7 + x0) * 7) + (x % 4 === 1 ? 3 : 0);
      for (let y = 0; y < h - tear; y++) {
        let c = (x === 0 || x === w - 1) ? '#6a1418' : x === 1 || x === w - 2 ? '#2a0a0e' : (x + y) % 11 === 0 ? '#1a1418' : '#141016';
        if (y > h - tear - 2) c = mixC(c, '#000000', 0.3);
        r(x0 + x, y0 + y, 1, 1, Ti(c));
      }
    }
    const cx = x0 + 6, cy = y0 + 16;
    for (let a = 0; a < 28; a++) { const t = a / 28 * Math.PI * 2; r(Math.round(cx + Math.cos(t) * 5), Math.round(cy + Math.sin(t) * 5), 1, 1, Ti('#8a1a1e')); }
    for (let k = -1; k <= 1; k++) for (let i = 0; i < 7; i++) r(cx + k * 2 + 2 - Math.round(i * 0.6), cy - 3 + i, 1, 1, Ti('#b0242a'));
  };
  banner(58); banner(185);
  // 床:黒い石だたみ(奥へすぼまる)。ひび・飛竜の爪あと・がれき
  const VX = 128, VY = 30, fl = ['#1e1a22', '#26222a', '#221e26'];
  const floorRows = [80, 83, 87, 92, 98, 105, 113, 122, 132, 143, 155, 168, 182];
  for (let i = 0; i < floorRows.length - 1; i++) {
    for (let y = floorRows[i]; y < Math.min(H, floorRows[i + 1]); y++) {
      const k = (y - VY) / (80 - VY);
      for (let x = 0; x < W; x++) { const u = (x - VX) / k, col = Math.floor(u / 24); let c = fl[(col + i + 100) % 2 ? 1 : 2]; const n = fr(x * 2.7 + y * 9.1); if (n > 0.92) c = '#2e2a32'; else if (n < 0.08) c = '#16121a'; r(x, y, 1, 1, Ti(c)); }
    }
    if (floorRows[i] < H) r(0, floorRows[i], W, 1, Ti('#0e0c10'));
  }
  for (let col = -14; col <= 14; col++) for (let y = 80; y < H; y++) { const k = (y - VY) / (80 - VY), x = Math.round(VX + col * 24 * k); if (x >= 0 && x < W) r(x, y, 1, 1, Ti('#0e0c10')); }
  r(0, 80, W, 1, Ti('#08060a'));
  const claw = (x0, y0, len, dx) => { for (let k = 0; k < 3; k++) for (let i = 0; i < len; i++) { const x = x0 + k * 4 + Math.round(i * dx), y = y0 + i; r(x, y, 1, 1, Ti('#08060a')); r(x + 1, y, 1, 1, Ti('#3a3440')); } };
  claw(30, 96, 12, 0.8); claw(204, 108, 10, -0.9); claw(150, 134, 16, 0.7); claw(40, 150, 14, -0.6);
  const crack = (x0, y0, len, seed) => { let x = x0, y = y0; for (let i = 0; i < len; i++) { r(x, y, 1, 1, Ti('#08060a')); x += 1; y += fr(seed + i) < 0.3 ? 1 : fr(seed + i * 2) < 0.3 ? -1 : 0; } };
  crack(90, 108, 30, 1); crack(170, 92, 22, 5); crack(60, 160, 40, 9); crack(190, 170, 30, 13);
  for (const [x, y, s] of [[18, 112, 3], [112, 90, 2], [236, 96, 3], [82, 140, 4], [220, 150, 3], [130, 168, 3]]) { r(x, y, s + 2, s, Ti('#34303a')); r(x, y, s + 1, 1, Ti('#4a4450')); r(x + 1, y + s, s + 2, 1, Ti('#08060a')); }
  // 火鉢(三本足の鉄の鉢)。下の床は焦げて、赤く照らされる
  for (const [cx, fy, w] of CASTLE_FIRE) {
    b.globalAlpha = 0.5; for (let y = 82; y < 90; y++) { const hw = 12 - Math.abs(y - 86) * 1.5; r(Math.round(cx - hw), y, Math.round(hw * 2), 1, '#060406'); } b.globalAlpha = 1;   // 焦げ
    const bx = cx - w / 2 - 2;
    r(bx, fy, w + 4, 2, Ti('#3a3a40')); r(bx, fy, w + 4, 1, Ti('#6a6670'));
    r(bx + 1, fy + 2, w + 2, 2, Ti('#24222a')); r(bx + 3, fy + 4, w - 2, 1, Ti('#1a181e'));
    r(cx - 1, fy + 5, 2, 3, Ti('#24222a'));
    for (let i = 0; i < 12; i++) { r(Math.round(cx - 2 - i * 0.6), fy + 6 + i, 1, 1, Ti('#2a2830')); r(Math.round(cx + 1 + i * 0.6), fy + 6 + i, 1, 1, Ti('#2a2830')); }
    r(cx, fy + 6, 1, 13, Ti('#2a2830'));
    r(bx + 2, fy - 1, w, 1, '#ff7a28'); r(bx + 4, fy - 2, w - 4, 1, '#c84a20');   // 燃える炭
    glowAt(cx, fy - 6, 26, '#ff6a20', night ? 0.42 : 0.28);
    glowAt(cx, 92, 22, '#ff5a18', night ? 0.24 : 0.14, 0.35);
  }
  for (const [tx, ty] of CASTLE_TORCH) glowAt(tx, ty - 2, night ? 18 : 10, '#ff8a30', night ? 0.3 : 0.16);
  // まわりの暗がり(左右と手前のすみ)
  for (let i = 0; i < 8; i++) { b.globalAlpha = 0.22 - i * 0.025; r(i * 2, 0, 2, H, '#050306'); r(W - 2 - i * 2, 0, 2, H, '#050306'); }
  b.globalAlpha = 1;
}
// ===== 見本 v41:城の中庭(外)。まん中に噴水。形・紋はオリジナル =====
// 奥に城の本館(塔と青灰色の屋根)、手前に回廊のアーチ、生け垣と花壇、石だたみの広場。夕方・夜は街灯がともる
const CY_LAMP = [[52, 62], [204, 62]];   // 街灯(x, 灯りのy)
const CY_FOUNT = { x: 128, top: 52, water: 80 };   // 噴水(まん中のx、いちばん上の皿のy、水盤の水面y)
function drawCourtyard(b, r, glowAt, T, T0, sky, WX) {
  const tm = timeOfDay, night = (tm === 'night' || tm === 'midnight'), sn = weather === 'snow';
  const sak = weather === 'sakura', lv = weather === 'leaves';
  const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  const Tc = (c) => T(mixC(c, '#3a3e48', 0.14));
  const haze = mixC(sky[sky.length - 1], night ? '#141a2a' : '#8a96a8', 0.35);
  r(0, 35, W, 47, haze);
  if (!WX && tm === 'evening') glowAt(196, 34, 22, '#ffb060', 0.3);
  const SNOWC = '#eef2f8';
  // 石の壁(ブロックの目地つき)
  const wall = (x0, y0, w, h, base, seed) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      if (x < 0 || x >= W) continue;
      const row = Math.floor((y - y0) / 4), off = row % 2 ? 4 : 0, n = fr(x * 3.3 + y * 7.1 + seed);
      let c = (y - y0) % 4 === 3 || (x + off - x0) % 8 === 0 ? mixC(base, '#1a1a20', 0.35) : n < 0.2 ? mixC(base, '#1a1a20', 0.12) : n > 0.85 ? mixC(base, '#ffffff', 0.08) : base;
      r(x, y, 1, 1, Tc(c));
    }
  };
  // とがった屋根(青灰色のスレート)
  const roof = (cx, y0, hw, h) => { for (let i = 0; i < h; i++) { const w = Math.max(1, Math.round(hw * i / h)); for (let x = -w; x <= w; x++) { let c = x < 0 ? '#4a5a74' : '#34405a'; if ((i + (x & 1)) % 3 === 0) c = mixC(c, '#1a2030', 0.3); if (sn && (i < 3 || (i % 4 === 0 && fr(x + i) > 0.4))) c = x < 0 ? SNOWC : '#c4ccd8'; r(cx + x, y0 + i, 1, 1, Tc(c)); } } r(cx, y0 - 3, 1, 3, Tc('#6a6a70')); };
  const battle = (x0, y, w) => { for (let x = x0; x < x0 + w; x += 4) { r(x, y - 3, 2, 3, Tc('#8a8a90')); if (sn) r(x, y - 4, 2, 1, T0(SNOWC)); } };
  // 0) 城壁:本館の左右から画面のはしまで続く、狭間のある高い壁と、はしの見張り塔(ガトー指示で追加)
  const cwall = (x0, x1) => { wall(x0, 30, x1 - x0, 22, '#76746e', x0 + 9); battle(x0 + 1, 30, x1 - x0 - 1); r(x0, 30, x1 - x0, 1, Tc('#9a988e')); for (let x = x0 + 6; x < x1 - 2; x += 14) { r(x, 38, 2, 6, Tc('#24242a')); } };   // 壁と矢狭間
  cwall(0, 54); cwall(202, W);
  for (const [tx, tw] of [[-6, 16], [246, 16]]) { wall(tx, 18, tw, 34, '#6e6c66', tx + 3); battle(tx + 1, 18, tw - 1); r(tx, 18, tw, 1, Tc('#9a988e')); r(tx + 6, 26, 3, 7, Tc('#24242a')); }
  // 1) 奥の本館:左右の円塔と、まん中の高い館(窓)
  wall(70, 22, 116, 40, '#8a8880', 1);
  roof(128, 4, 34, 18); battle(70, 22, 116);
  for (const [tx, tw, ty] of [[52, 22, 14], [182, 22, 14]]) { wall(tx, ty, tw, 48, '#7e7c76', tx); roof(tx + tw / 2, ty - 18, 14, 18); }
  const winC = night ? '#ffd070' : tm === 'evening' ? '#e8a060' : '#3a4660';
  const winLit = (i) => !night || tm !== 'midnight' || i % 3 === 0;
  let wi = 0;
  for (const [x, y] of [[84, 30], [100, 30], [150, 30], [166, 30], [84, 44], [100, 44], [150, 44], [166, 44], [59, 26], [189, 26], [59, 42], [189, 42]]) {
    const lit = winLit(wi++);
    r(x - 1, y - 2, 6, 11, Tc('#5a5850')); r(x, y - 1, 4, 1, Tc('#5a5850'));
    r(x, y, 4, 8, lit ? winC : Tc('#2a3040')); r(x + 1, y - 1, 2, 1, lit ? winC : Tc('#2a3040'));
    r(x + 2, y, 1, 8, Tc('#3a3830')); r(x, y + 4, 4, 1, Tc('#3a3830'));
    if (night && lit) glowAt(x + 2, y + 4, 6, '#ffc060', 0.18);
  }
  // 館のまん中:大きなバラ窓(石の輪とガラス)と、旗(紋はオリジナル:白い盾に青い星)
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = Math.sqrt(x * x + y * y); if (d > 7.5) continue; const c = d > 6.3 ? '#5a5850' : (Math.abs(Math.atan2(y, x) * 4 / Math.PI % 1) < 0.18 || d < 1.5) ? '#5a5850' : night ? '#e8c070' : ['#4a6a9a', '#7a3a4a', '#b89a4a'][Math.floor(d / 2.2) % 3]; r(128 + x, 36 + y, 1, 1, Tc(c)); }
  for (const fx of [104, 150]) { r(fx, 0, 1, 22, Tc('#3a3a40')); for (let k = 0; k < 9; k++) r(fx + 1 + k, 2 + Math.round(Math.sin(k / 2) * 0.5), 1, 7 - (k >> 2), Tc('#2e4a8a')); r(fx + 4, 4, 3, 3, Tc('#e8e8f0')); r(fx + 5, 5, 1, 1, Tc('#2e4a8a')); }
  // 2) 回廊(石のアーチの列)。奥は日かげ
  const AY = 50, AH = 30;
  wall(0, AY, W, 6, '#9a968c', 5);
  for (let x = 0; x < W; x++) {
    const k = ((x + 8) % 22), inArch = k > 3;
    for (let y = AY + 6; y < AY + AH; y++) {
      if (!inArch) { r(x, y, 1, 1, Tc(k === 0 ? '#b0aca2' : k === 3 ? '#6a665e' : '#8e8a80')); continue; }   // 柱
      const ax = k - 3.5 - 9, top = AY + 6 + Math.round(9 - Math.sqrt(Math.max(0, 81 - ax * ax)));
      if (y < top) r(x, y, 1, 1, Tc('#9a968c'));
      else if (y === top) r(x, y, 1, 1, Tc('#6a665e'));
      else r(x, y, 1, 1, Tc(mixC('#3a3a40', '#22222a', (y - top) / 30)));   // 回廊の奥の暗がり
    }
  }
  if (sn) r(0, AY - 1, W, 1, T0(SNOWC));
  r(0, AY + AH - 1, W, 2, Tc('#7a766c'));
  // 3) 生け垣と花壇(回廊の前)
  const hedge = (sak ? ['#c898ac', '#a87488', '#6a4a58'] : lv ? ['#b06a2c', '#8a4a20', '#5a2e14'] : ['#4a6a3a', '#38582e', '#243c20']);
  for (let x = 0; x < W; x++) { if (Math.abs(x - 128) < 44) continue; const top = 74 + (fr(x * 1.7) < 0.3 ? 1 : 0); for (let y = top; y < 82; y++) { const n = fr(x * 4.1 + y * 2.9); let c = y === top ? hedge[0] : n < 0.3 ? hedge[2] : hedge[1]; if (sn && y < top + 2) c = SNOWC; r(x, y, 1, 1, Tc(c)); } }
  if (!sn) { const rf = rng(431); for (let i = 0; i < 40; i++) { const x = (rf() * W) | 0; if (Math.abs(x - 128) < 46) continue; r(x, 75 + ((rf() * 5) | 0), 1, 1, Tc(['#d84a4a', '#f0e0e8', '#e8c040', '#c870b0'][i % 4])); } }
  // 4) 広場:石だたみ(噴水をかこむ輪の模様)
  const pv = (sn ? ['#c8ced8', '#d2d8e0', '#bcc2cc'] : ['#8a867c', '#96928a', '#7a766e']);
  for (let y = 82; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = (x - 128) / 2.2, dy = (y - 86), d = Math.sqrt(dx * dx + dy * dy), ring = Math.floor(d / 5), a = Math.atan2(dy, dx), seg = Math.floor(a * (ring + 2) * 1.2);
      let c = pv[(((ring + seg) % 2) + 2) % 2];
      if (d % 5 < 0.6 || ((a * (ring + 2) * 1.2) % 1 + 1) % 1 < 0.08) c = pv[2];   // 目地
      if (ring % 4 === 3) c = mixC(c, '#5a5a62', 0.15);   // 濃い石の輪
      if (fr(x * 2.3 + y * 5.9) > 0.94) c = mixC(c, '#ffffff', 0.1);
      r(x, y, 1, 1, Tc(c));
    }
  }
  r(0, 82, W, 1, Tc('#5a564e'));
  // 5) 噴水:八角の水盤、2段の皿、上の飾り
  const F = CY_FOUNT, wc = night ? '#2a3a60' : tm === 'evening' ? '#6a6a8a' : '#4a7a9a';
  for (let y = F.water - 3; y < F.water + 9; y++) {   // 水盤のふち(楕円)と水
    const hw = Math.round(42 * Math.sqrt(Math.max(0, 1 - Math.pow((y - F.water - 3) / 7, 2))));
    for (let x = -hw; x <= hw; x++) { const edge = Math.abs(x) > hw - 2 || y > F.water + 6; let c = edge ? (y > F.water + 6 ? '#8a867c' : '#b4b0a6') : mixC(wc, '#ffffff', fr(x * 1.3 + y * 3.1) > 0.85 ? 0.25 : 0); if (y === F.water - 3) c = '#c8c4ba'; r(F.x + x, y, 1, 1, Tc(c)); }
  }
  for (let y = F.water + 7; y < F.water + 12; y++) { const hw = 42 - (y - F.water - 7); r(F.x - hw, y, hw * 2 + 1, 1, Tc(y % 2 ? '#7a766c' : '#9a968c')); }   // 水盤の側面
  r(F.x - 4, F.top + 6, 9, F.water - F.top - 6, Tc('#a8a49a')); r(F.x - 4, F.top + 6, 1, F.water - F.top - 6, Tc('#c8c4ba')); r(F.x + 4, F.top + 6, 1, F.water - F.top - 6, Tc('#6a665e'));   // 柱
  const dish = (y, hw) => { r(F.x - hw, y, hw * 2 + 1, 1, Tc('#c8c4ba')); r(F.x - hw + 1, y + 1, hw * 2 - 1, 1, Tc('#9a968c')); r(F.x - hw + 3, y + 2, hw * 2 - 5, 1, Tc('#7a766c')); r(F.x - hw + 1, y, hw * 2 - 1, 1, Tc(mixC(wc, '#c8c4ba', 0.4))); };
  dish(F.top + 12, 15); dish(F.top + 3, 9);
  r(F.x - 1, F.top - 4, 3, 6, Tc('#b4b0a6')); r(F.x - 2, F.top - 5, 5, 1, Tc('#c8c4ba')); r(F.x, F.top - 7, 1, 2, Tc('#c8c4ba'));
  if (sn) { r(F.x - 15, F.top + 11, 31, 1, T0(SNOWC)); r(F.x - 9, F.top + 2, 19, 1, T0(SNOWC)); r(F.x - 42, F.water - 4, 85, 1, T0(SNOWC)); }
  // 6) 手前の鉢の木(左右)と街灯
  const tree = (cx, cy) => {
    const L = (sak ? ['#f0b8cc', '#d08aa8', '#a86080'] : lv ? ['#d87a30', '#b04e20', '#7a3414'] : ['#5a8a44', '#406c34', '#2a4a24']);
    r(cx - 1, cy + 6, 3, 24, Tc('#5a4030')); r(cx - 4, cy + 29, 9, 1, Tc('#4a3a2a'));
    for (let y = -10; y <= 8; y++) for (let x = -11; x <= 11; x++) { const d = Math.sqrt(x * x / 1.2 + y * y) + Math.sin(Math.atan2(y, x) * 6) * 1.2; if (d > 9.5) continue; const n = fr((cx + x) * 3.3 + y * 7.7); let c = (x * 0.6 + y) < -4 ? L[0] : (x * 0.6 + y) > 4 ? L[2] : L[1]; if (n > 0.85) c = L[0]; if (sn && y < -3 && n > 0.3) c = SNOWC; r(cx + x, cy + y, 1, 1, Tc(c)); }
  };
  tree(14, 60); tree(242, 60);
  for (const [lx, ly] of CY_LAMP) { r(lx, ly + 3, 1, 24, Tc('#2a2a30')); r(lx - 1, ly + 26, 3, 2, Tc('#2a2a30')); r(lx - 2, ly - 2, 5, 1, Tc('#2a2a30')); r(lx - 2, ly + 3, 5, 1, Tc('#2a2a30')); r(lx - 1, ly - 1, 3, 4, (night || tm === 'evening') ? '#ffd070' : Tc('#8a9aa8')); if (night || tm === 'evening') { glowAt(lx, ly + 1, night ? 18 : 10, '#ffc060', night ? 0.3 : 0.15); glowAt(lx, 92, 16, '#ffc060', night ? 0.12 : 0.06, 0.3); } }
  if (!WX && tm === 'day') { b.globalAlpha = 0.1; r(0, 82, W, H - 82, '#fff8e0'); b.globalAlpha = 1; }   // 昼の明るい広場
}
// ===== v2.1.1:港町(通称しっこくハウス)。左に海と桟橋、右(相手の側)の少し遠くに木目の板張りの古い家(オレンジの屋根・戸は閉まっている)と、戸口からの短い橋・柵。形はオリジナル =====
function drawHarbor(b, r, glowAt, T, T0, sky, WX) {
  // v2.1.1:港町(通称しっこくハウス)。ガトーの参考画像の雰囲気(川と石のアーチ橋・岩の崖・草の高台・オレンジ屋根の木の家・木の柵・手前の木の桟橋)を横から見たオリジナルのドット絵
  const tm = timeOfDay, night = (tm === 'night' || tm === 'midnight'), sn = weather === 'snow', rough = weather === 'storm' || weather === 'rain';
  const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  const Th = (c) => T(mixC(c, '#3a3e48', 0.12));
  const SNOWC = '#eef2f8';
  const haze = mixC(sky[sky.length - 1], night ? '#141a2a' : '#8a96a8', 0.3);
  r(0, 30, W, 16, haze);
  if (!WX && tm === 'evening') glowAt(150, 30, 22, '#ffb060', 0.3);
  // 色
  const R1 = '#f8b060', R2 = '#ec9840', R3 = '#cc7a2c', R4 = '#8e4c1c';     // 屋根のオレンジ
  const W1 = '#b8885a', W2 = '#a0744a', W3 = '#80583a', W4 = '#4e3422';     // 木の板
  const K1 = '#9a9284', K2 = '#7e776a', K3 = '#5e584e', K4 = '#3e3a34';     // 岩・石
  const GR = sn ? ['#e6eaf0', '#d2d8e2', '#b8c0cc'] : ['#7aa046', '#62883a', '#4a6c2e'];   // 草
  const WA = (rough ? ['#30495c', '#3a5468', '#4a6478'] : ['#2e6a86', '#3a7c98', '#4e94ac']);   // 川の水
  // 1) 遠くの山なみ(かすむ)と、奥の海
  for (let x = 0; x < W; x++) {
    const h = Math.round(30 + Math.sin(x / 17) * 4 + Math.sin(x / 7 + 1) * 1.5 + (x < 60 ? (60 - x) * 0.12 : 0));
    r(x, h, 1, 46 - h, Th(mixC(sn ? '#c0c8d4' : '#4e6a5a', haze, 0.5)));
  }
  r(0, 42, W, 16, T(mixC(WA[0], haze, 0.35)));
  for (let i = 0; i < 30; i++) { const x = (fr(i * 7.1) * W) | 0, y = 44 + ((fr(i * 3.3) * 12) | 0); r(x, y, 3, 1, T(mixC(WA[2], haze, 0.2))); }
  r(0, 42, W, 1, T(mixC(WA[2], '#ffffff', 0.3)));
  // 2) 草の高台(右と左奥)。ふちは岩の崖で、下を川が流れる
  const topY = (x) => x < 92 ? 47 + Math.round(Math.sin(x / 9) * 1.2) : 52 + Math.round(Math.sin(x / 11) * 1.5);
  for (let x = 0; x < W; x++) {
    const t0 = topY(x);
    for (let y = t0; y < 76; y++) {
      const n = fr(x * 1.7 + y * 3.9);
      let c = y < t0 + 2 ? GR[0] : n < 0.25 ? GR[2] : n > 0.85 ? GR[0] : GR[1];
      r(x, y, 1, 1, Th(c));
    }
  }
  // 3) 川:奥から手前へ、岩の谷を流れる(左より)
  const rx = (y) => 34 + Math.round((y - 44) * 0.55 + Math.sin(y / 5) * 1.5), rwd = (y) => 6 + Math.round((y - 44) * 0.45);
  const rwv = rng(77);
  for (let y = 44; y < 76; y++) {
    const x0 = rx(y), w = rwd(y);
    // 岩の岸(左右)
    for (let k = 1; k <= 5; k++) { const n = fr(y * 2.3 + k * 7.7); r(x0 - k, y, 1, 1, Th(n < 0.3 ? K3 : n > 0.8 ? K1 : K2)); r(x0 + w + k - 1, y, 1, 1, Th(n > 0.7 ? K3 : n < 0.2 ? K1 : K2)); }
    r(x0 - 6, y, 1, 1, Th(K4)); r(x0 + w + 5, y, 1, 1, Th(K4));
    for (let x = x0; x < x0 + w; x++) r(x, y, 1, 1, T(WA[(x + y) % 7 === 0 ? 2 : (y >> 2) % 2]));
    if (rwv() < 0.6) r(x0 + ((rwv() * w) | 0), y, 2, 1, T(night ? '#6a8aa0' : '#a8d4e4'));
  }
  // 石のアーチ橋(川の上)
  { const bx = 18, bw = 52, by = 52;
    for (let x = bx; x < bx + bw; x++) {
      const u = (x - bx - bw / 2) / (bw / 2 - 6), arch = Math.abs(u) < 1 ? Math.round(by + 4 + (1 - u * u) * -0 + 6 - Math.sqrt(Math.max(0, 1 - u * u)) * 6) : by + 10;
      for (let y = by; y < arch; y++) { const row = (y - by) >> 1, off = row % 2 ? 2 : 0; r(x, y, 1, 1, Th((y - by) % 2 === 1 || (x + off) % 5 === 0 ? K3 : fr(x * 3.1 + y) > 0.75 ? K1 : K2)); }
      r(x, arch, 1, 1, Th(K4));
    }
    r(bx, by - 1, bw, 1, Th(K1)); r(bx, by, bw, 1, Th(K4));
    for (let x = bx; x < bx + bw; x += 3) r(x, by - 3, 2, 2, Th(K2));   // らんかん
    if (sn) r(bx, by - 4, bw, 1, T0(SNOWC));
  }
  // 4) 奥の家(小さく)と木
  const roof = (cx, top, bot, half0, half1) => { for (let y = top; y < bot; y++) { const t = (y - top) / Math.max(1, bot - top - 1), half = Math.round(half0 + t * (half1 - half0)); for (let x = -half; x <= half; x++) { let c = (y - top) % 3 === 2 ? R3 : ((x + ((y - top) / 3 | 0) * 2) % 5 === 0 ? R3 : x < 0 ? R1 : R2); if (y === bot - 1) c = R4; if (sn && ((y - top) % 3 === 0 || y < top + 2)) c = SNOWC; r(cx + x, y, 1, 1, Th(c)); } } r(cx - half0 - 1, top - 1, half0 * 2 + 3, 1, Th(sn ? SNOWC : R4)); };
  const planks = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const row = Math.floor((y - y0) / 3), iy = (y - y0) % 3, tone = fr(row * 5.7 + x0); const grain = iy === 1 && Math.sin(x * 0.45 + row * 2.1 + Math.sin(x * 0.13 + row) * 2.5) > 0.82; let c = iy === 2 ? W4 : grain ? W3 : tone < 0.35 ? W2 : W1; if (fr(x * 3.3 + row * 9.1) > 0.985 && iy === 1) c = W4; r(x, y, 1, 1, Th(c)); } r(x0, y0, 1, h, Th(W4)); r(x0 + w - 1, y0, 1, h, Th(W4)); };
  { const x0 = 110, w = 26, eave = 46; roof(x0 + w / 2, 38, eave, 4, w / 2 + 3); planks(x0, eave, w, 9); r(x0 + 10, eave + 3, 5, 6, Th(W4)); r(x0 + 3, eave + 2, 4, 3, night ? '#ffc870' : Th('#22242a')); r(x0 + 19, eave + 2, 4, 3, night ? '#ffc870' : Th('#22242a')); }
  const tree = (cx, by, s) => { r(cx - 1, by - s, 2, s, Th('#5a3e26')); for (let k = 0; k < 3; k++) { const yy = by - s - 4 - k * 4, rr = s - k * 2; for (let dy = -rr / 2; dy < rr / 2; dy++) { const ww = Math.round(Math.sqrt(Math.max(0, rr * rr / 4 - dy * dy)) * 1.4); for (let x = -ww; x <= ww; x++) r(cx + x, yy + dy, 1, 1, Th(sn ? (x < 0 ? '#e6eaf0' : '#b8c4cc') : fr(x * 2.1 + dy * 3.3 + k) > 0.7 ? '#4e7a34' : x < 0 ? '#3e6a2c' : '#2e5222')); } } };
  tree(160, 60, 7); tree(100, 55, 5);
  // 5) 右(相手の側):木目の板張りの古い家(明るいオレンジの屋根・戸は閉まっている)
  const hx = 186, hw = 56, eave = 42, floorY = 63;
  roof(hx + hw / 2, 26, eave, 6, hw / 2 + 4);
  r(hx + hw - 14, 29, 5, 8, Th(K2)); r(hx + hw - 15, 28, 7, 1, Th(K3));   // 石の煙突
  planks(hx, eave, hw, floorY - eave);
  r(hx, eave, hw, 1, Th(W4)); r(hx + 1, eave, 1, floorY - eave, Th(W3)); r(hx + hw - 2, eave, 1, floorY - eave, Th(W3));
  const dw = 10, dx = hx + Math.round(hw / 2) - dw / 2, dy = eave + 6;
  r(dx - 1, dy - 2, dw + 2, floorY - dy + 2, Th(W4));
  for (let y = dy; y < floorY; y++) for (let x = dx; x < dx + dw; x++) r(x, y, 1, 1, Th((x - dx) % 3 === 2 ? '#3a2618' : (y - dy) % 6 === 5 ? '#2e2e34' : fr(x * 1.7 + y * 0.9) > 0.8 ? '#5a3c26' : '#684630'));
  r(dx + dw - 3, dy + 7, 1, 2, Th('#9a9aa2'));   // 取っ手
  r(dx - 2, dy - 3, dw + 4, 1, Th(W3));
  for (const wx of [hx + 7, hx + hw - 16]) {
    r(wx - 1, eave + 6, 11, 9, Th(W4));
    r(wx, eave + 7, 9, 7, night ? '#ffc870' : Th('#22242a'));
    r(wx + 4, eave + 7, 1, 7, Th(W4)); r(wx, eave + 10, 9, 1, Th(W4));
    if (night) glowAt(wx + 4, eave + 10, 7, '#ffc060', 0.18);
  }
  r(hx - 2, floorY, hw + 4, 1, Th(K4));   // 家の土台
  // 6) 高台のふち:岩の崖(手前の水路へ落ちる)と水路
  for (let x = 0; x < W; x++) {
    if (x >= rx(70) - 6 && x < rx(70) + rwd(70) + 6) continue;
    for (let y = 66; y < 72; y++) { const n = fr(x * 2.9 + y * 1.3); r(x, y, 1, 1, Th(y === 66 ? K1 : n < 0.3 ? K3 : n > 0.8 ? K1 : K2)); }
    if (fr(x * 0.7) > 0.6) r(x, 66, 1, 1, Th(GR[2]));
  }
  for (let x = 0; x < W; x++) r(x, 72, 1, 4, T(WA[(x >> 3) % 2]));
  for (let i = 0; i < 40; i++) { const x = (rwv() * W) | 0; r(x, 72 + ((rwv() * 4) | 0), 3, 1, T(night ? '#6a8aa0' : '#cfe8f0')); }
  // 戸口から手前の桟橋へ、短い木の橋(手すりつき)
  const bx0 = dx - 2, bw = dw + 4, by0 = floorY, by1 = 77;
  for (let y = by0; y < by1; y++) { const k = (y - by0) / (by1 - by0), ext = Math.round(k * 3); for (let x = bx0 - ext; x < bx0 + bw + ext; x++) r(x, y, 1, 1, Th(y % 2 ? W2 : W1)); r(bx0 - ext - 1, y, 1, 1, Th(W4)); r(bx0 + bw + ext, y, 1, 1, Th(W4)); }
  for (const [px, py, h] of [[bx0 - 1, by0 - 5, 6], [bx0 + bw, by0 - 5, 6], [bx0 - 4, by1 - 7, 8], [bx0 + bw + 3, by1 - 7, 8]]) r(px, py, 1, h, Th(W4));
  for (const sd of [0, 1]) for (let k = 0; k <= 12; k++) { const t = k / 12; const x = sd ? bx0 + bw + t * 3 : bx0 - 1 - t * 3, y = by0 - 5 + t * (by1 - by0 + 1); r(Math.round(x), Math.round(y), 1, 1, Th(W3)); r(Math.round(x), Math.round(y) + 2, 1, 1, Th(W3)); }
  // 高台のふちの木の柵(橋のたもとの左右と、左の高台)
  const fence = (x0, x1, fy) => { for (let x = x0; x < x1; x += 7) { r(x, fy - 7, 2, 8, Th(W4)); r(x, fy - 8, 2, 1, Th(W2)); } r(x0, fy - 6, x1 - x0, 1, Th(W2)); r(x0, fy - 3, x1 - x0, 1, Th(W3)); if (sn) r(x0, fy - 7, x1 - x0, 1, T0(SNOWC)); };
  fence(96, bx0 - 6, 66); fence(bx0 + bw + 6, W, 66); fence(2, rx(66) - 8, 66);
  // 7) 手前:木の桟橋(横板。ここで戦う)
  for (let y = 76; y < H; y++) for (let x = 0; x < W; x++) {
    const row = Math.floor((y - 76) / 4), iy = (y - 76) % 4, seg = Math.floor((x + row * 13) / 40);
    const tone = fr(row * 3.7 + seg * 1.9), grain = iy === 1 && Math.sin(x * 0.3 + row * 1.7 + Math.sin(x * 0.09 + row) * 3) > 0.85;
    let c = iy === 3 ? '#5a4028' : (x + row * 13) % 40 === 0 ? '#5a4028' : grain ? '#8a6640' : tone < 0.3 ? '#9a7650' : tone > 0.8 ? '#b89068' : '#a8825a';
    if (sn) c = iy === 3 ? '#a8b0bc' : fr(x * 1.3 + y * 2.1) < 0.2 ? '#c8ced8' : '#dde2ea';
    r(x, y, 1, 1, Th(c));
  }
  r(0, 76, W, 1, Th('#4a3420'));
  if (!WX && tm === 'day') { b.globalAlpha = 0.08; r(0, 76, W, H - 76, '#fff8e0'); b.globalAlpha = 1; }
}
// ===== 見本 v42:城壁の橋。堀にかかる石橋の上で戦う。奥に城壁と城門(門塔2つ)。形・紋はオリジナル =====
const WB_LAMP = [[30, 70], [226, 70]];   // 欄干の灯り(x, 灯りのy)
function drawWallBridge(b, r, glowAt, T, T0, sky, WX) {
  const tm = timeOfDay, night = (tm === 'night' || tm === 'midnight'), sn = weather === 'snow';
  const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
  const Tc = (c) => T(mixC(c, '#3a3e48', 0.16));
  const haze = mixC(sky[sky.length - 1], night ? '#141a2a' : '#8a96a8', 0.35);
  r(0, 35, W, 47, haze);
  if (!WX && tm === 'evening') glowAt(196, 34, 22, '#ffb060', 0.3);
  const SNOWC = '#eef2f8';
  const wall = (x0, y0, w, h, base, seed) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      if (x < 0 || x >= W) continue;
      const row = Math.floor((y - y0) / 4), off = row % 2 ? 4 : 0, n = fr(x * 3.3 + y * 7.1 + seed);
      const c = (y - y0) % 4 === 3 || (x + off - x0) % 8 === 0 ? mixC(base, '#1a1a20', 0.35) : n < 0.2 ? mixC(base, '#1a1a20', 0.12) : n > 0.85 ? mixC(base, '#ffffff', 0.08) : base;
      r(x, y, 1, 1, Tc(c));
    }
  };
  const battle = (x0, y, w) => { for (let x = x0; x < x0 + w; x += 4) { r(x, y - 3, 2, 3, Tc('#8a8a90')); if (sn) r(x, y - 4, 2, 1, T0(SNOWC)); } };
  const roof = (cx, y0, hw, h) => { for (let i = 0; i < h; i++) { const w = Math.max(1, Math.round(hw * i / h)); for (let x = -w; x <= w; x++) { let c = x < 0 ? '#4a5a74' : '#34405a'; if ((i + (x & 1)) % 3 === 0) c = mixC(c, '#1a2030', 0.3); if (sn && i < 3) c = SNOWC; r(cx + x, y0 + i, 1, 1, Tc(c)); } } r(cx, y0 - 3, 1, 3, Tc('#6a6a70')); };
  // 1) 奥の景色:高い橋から見下ろす遠くの地上。畑・森・川・道、小さな村が点々と(ガトー指示:城ではなく地上が点在)
  const HZ = 34, lv = weather === 'leaves', sak = weather === 'sakura';
  for (let x = 0; x < W; x++) {   // 地平の遠い山なみ(かすむ)
    const h = Math.round(HZ - 4 - Math.abs(Math.sin(x / 23)) * 4 - Math.sin(x / 7) * 1.2);
    for (let y = h; y < HZ; y++) r(x, y, 1, 1, Tc(mixC(sn ? '#c8d0dc' : '#6a7484', haze, 0.55)));
  }
  const FIELD = sn ? ['#d8dee8', '#e2e6ee', '#ccd4de', '#e8ecf2'] : lv ? ['#8a7a3a', '#a08a44', '#7a5a2a', '#6a7a3a'] : ['#6a8a4a', '#8a9a52', '#a89a5a', '#5a7a44', '#9aa86a', '#7a6a44'];
  const depth = (y) => (y - HZ) / (82 - HZ);   // 0=地平 1=橋のすぐ下
  for (let y = HZ; y < 82; y++) {
    const k = depth(y), cw = 6 + k * 26, ch = 1.5 + k * 7;
    for (let x = 0; x < W; x++) {
      const u = (x - 128) / (0.4 + k * 0.6) + 128, row = Math.floor((y - HZ) / ch + Math.pow(k, 0.5) * 2), col = Math.floor((u + row * 9) / cw);
      const id = fr(col * 12.9 + row * 78.2);
      let c = FIELD[Math.floor(id * FIELD.length)];
      if (((u + row * 9) % cw) < 0.6 + k * 0.6 || ((y - HZ) / ch + Math.pow(k, 0.5) * 2) % 1 < 0.12 + k * 0.05) c = mixC(c, sn ? '#a8b0bc' : '#3a4a2a', 0.35);   // 畑のさかい(あぜ・生け垣)
      if (!sn && id > 0.9) c = '#2e4a2a';   // 森のかたまり
      if (fr(x * 3.7 + y * 1.3) > 0.93) c = mixC(c, '#000000', 0.15);
      r(x, y, 1, 1, Tc(mixC(c, haze, 0.6 * (1 - k) + 0.12)));
    }
  }
  // 森(こんもりした点の集まり)
  const rw = rng(451);
  for (let i = 0; i < 26; i++) { const y = HZ + 2 + rw() * 44, k = depth(y), x = rw() * W, n = 3 + ((rw() * 6) | 0); for (let j = 0; j < n * (1 + k * 3); j++) { const px = x + (rw() - 0.5) * (6 + k * 20), py = y + (rw() - 0.5) * (2 + k * 5), s = k > 0.6 ? 2 : 1; r(Math.round(px), Math.round(py), s, s, Tc(mixC(sn ? (rw() < 0.5 ? '#f0f4fa' : '#3a5040') : lv ? (rw() < 0.5 ? '#b0602a' : '#8a4a20') : sak ? (rw() < 0.5 ? '#d8a0b8' : '#2e4a2a') : (rw() < 0.5 ? '#2a4426' : '#3a5a30'), haze, 0.5 * (1 - k)))); } }
  // 川(地平から手前へ、くねりながら広がる)と道
  for (let y = HZ; y < 82; y++) { const k = depth(y), cx = 70 + Math.sin(y / 5) * (4 + k * 18) + k * 30, w = 1 + k * 7; r(Math.round(cx - w / 2), y, Math.max(1, Math.round(w)), 1, Tc(mixC(sn ? '#b8c4d4' : night ? '#3a4a70' : tm === 'evening' ? '#c89a7a' : '#7a9ab8', haze, 0.5 * (1 - k)))); }
  for (let y = HZ + 1; y < 82; y++) { const k = depth(y), cx = 190 - k * 40 + Math.sin(y / 7 + 1) * (2 + k * 8); r(Math.round(cx), y, k > 0.6 ? 2 : 1, 1, Tc(mixC(sn ? '#c0c4cc' : '#b4a47a', haze, 0.5 * (1 - k)))); }
  // 小さな村(家の点が集まる)。夜は窓の灯りが点々と
  let li = 0;
  for (const [vx, vy, nh] of [[34, 38, 5], [112, 40, 6], [168, 37, 4], [224, 44, 6], [146, 52, 7], [18, 58, 6], [92, 64, 8], [206, 68, 7], [238, 54, 4]]) {
    const k = depth(vy), sc = 1 + Math.round(k * 2), rv = rng(vx * 7 + vy);
    for (let i = 0; i < nh; i++) {
      const hx = Math.round(vx + (rv() - 0.5) * (8 + k * 26)), hy = Math.round(vy + (rv() - 0.5) * (2 + k * 6));
      const roofC = sn ? '#f0f4fa' : ['#9a4a34', '#6a5a5a', '#8a6a3a'][(rv() * 3) | 0];
      r(hx, hy, sc + 1, sc, Tc(mixC(roofC, haze, 0.4 * (1 - k)))); r(hx, hy + sc, sc + 1, Math.max(1, sc - 1), Tc(mixC('#c8bca0', haze, 0.4 * (1 - k))));
      if (night && (tm !== 'midnight' || (li++) % 4 === 0)) { r(hx + (sc >> 1), hy + sc, 1, 1, '#ffd070'); if (k > 0.4) glowAt(hx + 1, hy + sc, 3, '#ffc060', 0.25); }
    }
    if (k > 0.3) { r(vx, vy - 2 - sc * 2, 1, 2 + sc * 2, Tc(mixC('#8a8478', haze, 0.3))); r(vx - 1, vy - 3 - sc * 2, 3, 1, Tc(mixC(sn ? '#f0f4fa' : '#6a5a5a', haze, 0.3))); }   // 村の塔(教会の鐘楼)
  }
  // 遠くの地上ほどかすむ(高いところから見ている感じ)
  for (let i = 0; i < 10; i++) { b.globalAlpha = 0.22 - i * 0.02; r(0, HZ + i * 2, W, 2, haze); } b.globalAlpha = 1;
  const wcol = night ? ['#141c34', '#1c2640', '#24304c'] : ['#5a6a4a', '#6a7a54', '#7a8a62'];   // 窓の下のアーチから見える地上の色
  // 4) 橋の奥の欄干(低い石の手すり、柱の上に灯り)
  for (let x = 0; x < W; x++) { for (let y = 76; y < 86; y++) { let c = y === 76 ? '#b4b0a6' : y === 77 ? '#9a968c' : (x % 12 < 2 ? '#8e8a80' : (y > 79 && x % 12 > 3 && x % 12 < 10) ? '#4a4840' : '#86827a'); r(x, y, 1, 1, Tc(c)); } if (sn) r(x, 75, 1, 1, T0(SNOWC)); }
  for (const [lx, ly] of WB_LAMP) { r(lx - 2, ly + 4, 5, 3, Tc('#9a968c')); r(lx, ly + 2, 1, 2, Tc('#2a2a30')); r(lx - 2, ly - 2, 5, 1, Tc('#2a2a30')); r(lx - 1, ly - 1, 3, 3, (night || tm === 'evening') ? '#ffd070' : Tc('#8a9aa8')); if (night || tm === 'evening') { glowAt(lx, ly, night ? 16 : 9, '#ffc060', night ? 0.3 : 0.15); glowAt(lx, 92, 14, '#ffc060', night ? 0.12 : 0.06, 0.3); } }
  // 5) 橋の上:石だたみ(横長の石)。まん中は車輪のわだち
  const pv = sn ? ['#c8ced8', '#d2d8e0', '#aab0ba'] : ['#7a766c', '#86827a', '#58544c'];
  for (let y = 86; y < 120; y++) {
    const row = Math.floor((y - 86) / 5), off = (row % 2) * 7;
    for (let x = 0; x < W; x++) {
      let c = (y - 86) % 5 === 4 || (x + off) % 14 === 0 ? pv[2] : fr(Math.floor((x + off) / 14) * 7.1 + row * 3.7) < 0.5 ? pv[0] : pv[1];
      if ((y === 98 || y === 110) && fr(x * 0.3) < 0.7) c = mixC(c, '#4a463e', 0.3);   // わだち
      if (fr(x * 2.3 + y * 5.9) > 0.95) c = mixC(c, '#ffffff', 0.1);
      r(x, y, 1, 1, Tc(c));
    }
  }
  r(0, 86, W, 1, Tc('#4a4840'));
  // 6) 窓の下:橋の手前の側面(石のアーチ2つ)と、その下の堀の水
  const q = lowR(r);
  for (let y = 120; y < H; y++) for (let x = 0; x < W; x++) {
    const ax = ((x + 64) % 128) - 64, archTop = 140 + Math.round(Math.sqrt(Math.max(0, 2500 - ax * ax)) * -0.4 + 20);
    const inArch = Math.abs(ax) < 50 && y > archTop;
    let c;
    if (y < 124) c = y === 120 ? '#b4b0a6' : '#8e8a80';   // 橋のへり(手前の縁石)
    else if (inArch) { const id = fr(Math.floor((x + Math.sin(y / 9) * 8) / 34) * 12.9 + Math.floor((y + Math.sin(x / 13) * 5) / 16) * 7.7); c = sn ? (id < 0.5 ? '#d8dee8' : '#c8d0da') : FIELD[Math.floor(id * FIELD.length)]; const n = fr(x * 5.3 + y * 2.9); if (!sn && n > 0.95) c = '#2e4a2a'; c = mixC(c, haze, 0.45); } // アーチの下:はるか下の地上の畑
    else { const row = Math.floor((y - 124) / 4), off = row % 2 ? 4 : 0; c = (y - 124) % 4 === 3 || (x + off) % 8 === 0 ? '#5a5850' : fr(x * 3.1 + y * 1.7) < 0.2 ? '#6e6c64' : '#7e7b72'; if (Math.abs(ax) < 52 && Math.abs(ax) >= 50 && y > archTop - 2) c = '#9a968c'; if (y === archTop && Math.abs(ax) < 50) c = '#9a968c'; }
    q(x, y, 1, 1, Tc(c));
  }
  if (sn) q(0, 120, W, 1, T0(SNOWC));
}
function drawBG() {
  const b = bg.getContext('2d');
  const m = TOD[timeOfDay] || TOD.day;
  const T0 = (c) => (m.tint ? mixC(c, m.tint, m.k) : c);
  const WX = WXDEF[weather];
  const T = (c) => T0(WX ? mixC(c, WX.tint, WX.k) : c);
  const r = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(x * S, y * S, w * S, h * S); };
  const glowAt = (cx, cy, rad, col, a, sq = 1) => {   // ドットの段で広がる明かり(外ほど薄い)
    for (let k = 4; k >= 1; k--) {
      const rr = rad * k / 4; b.fillStyle = col; b.globalAlpha = a / (k * 1.3);
      for (let y = -Math.round(rr * sq); y <= Math.round(rr * sq); y += 1) { const yy = y / sq, w = Math.round(Math.sqrt(Math.max(0, rr * rr - yy * yy))) * 2; r(Math.round(cx - w / 2), Math.round(cy + y), w, 1, col); }
    }
    b.globalAlpha = 1;
  };
  b.clearRect(0, 0, bg.width, bg.height);
  fgOn = false; fg.getContext('2d').clearRect(0, 0, fg.width, fg.height);   // 見本v40:手前の背景
  if (stage === 'throne') { drawThrone(b, r, glowAt); FLAGCOL = null; return; }
  if (stage === 'castle') { drawCastle(b, r, glowAt); FLAGCOL = null; return; }   // 見本v40:城内(屋内)   // 屋内:空・天候なし
  const rand = rng(7);
  let sky = m.sky || ['#1c2458', '#25306c', '#2f3e82', '#3b4f98', '#4a62ad'];
  if (WX) sky = WX.sky.map((c, i) => (m.tint && timeOfDay !== 'morning' ? mixC(c, (timeOfDay === 'night' || timeOfDay === 'midnight') ? '#060a1c' : mixC(m.sky[i], '#000000', 0.25), (timeOfDay === 'night' || timeOfDay === 'midnight') ? 0.8 : 0.55) : c));
  sky.forEach((c, i) => r(0, i * 7, W, 7, c));
  for (let i = 1; i < sky.length; i++) for (let x = 0; x < W; x += 2) r(x + (i % 2), i * 7 - 1, 1, 1, sky[i]);
  if (WX && WX.clouds) {
    // 低くたれこめた雲のすじ
    const rc = rng(13);
    for (let i = 0; i < 26; i++) { const y = (rc() * 32) | 0, x = (rc() * W) | 0, w = 20 + ((rc() * 50) | 0); b.globalAlpha = 0.25; r(x, y, w, 1, i % 2 ? '#000000' : '#ffffff'); r(x + 4, y + 1, w - 8, 1, i % 2 ? '#000000' : '#ffffff'); }
    b.globalAlpha = 1;
  }
  if (!WX && timeOfDay === 'evening') {
    // 沈みかけの太陽(観客席の向こう)と、下から照らされた雲
    glowAt(196, 34, 22, '#ffb060', 0.45);
    for (let y = -9; y <= 0; y++) { const w = Math.round(Math.sqrt(81 - y * y)) * 2; r(196 - w / 2, 34 + y, w, 1, y > -3 ? '#ffd890' : '#ffc070'); }
    const cloud = (x, y, w) => { r(x + 3, y, w - 6, 1, '#f0a070'); r(x, y + 1, w, 2, '#a85468'); r(x + 2, y + 3, w - 4, 1, '#ffc080'); };
    cloud(20, 9, 34); cloud(62, 6, 22); cloud(118, 13, 40); cloud(214, 8, 30); cloud(160, 20, 18);
  }
  if (!WX && timeOfDay === 'morning') {
    // 昇ったばかりの太陽(左の低いところ)と、うすい朝もや・淡い桃色の雲
    glowAt(38, 30, 24, '#fff0c0', 0.4);
    for (let y = -7; y <= 7; y++) { const w = Math.round(Math.sqrt(49 - y * y)) * 2; r(38 - w / 2, 30 + y, w, 1, y < -3 ? '#fff8e0' : '#ffe8b0'); }
    const cloud = (x, y, w) => { r(x + 3, y, w - 6, 1, '#fbe8e0'); r(x, y + 1, w, 2, '#e8c8c8'); r(x + 2, y + 3, w - 4, 1, '#fff4e8'); };
    cloud(70, 8, 30); cloud(140, 14, 44); cloud(206, 6, 26);
  }
  if (!WX && (timeOfDay === 'night' || timeOfDay === 'midnight')) {
    // 月(左上)と星
    glowAt(46, 12, 14, '#8aa0e0', 0.35);
    for (let y = -5; y <= 5; y++) { const w = Math.round(Math.sqrt(30 - y * y)) * 2; r(46 - w / 2, 12 + y, w, 1, '#f4f0d8'); }
    r(43, 10, 2, 2, '#d8d4b8'); r(48, 14, 2, 1, '#d8d4b8'); r(47, 8, 1, 1, '#d8d4b8');
    for (const [x, y, s] of STARS) if (Math.abs(x - 46) > 9 || y > 20) r(x, y, 1, 1, s === 2 ? '#ffffff' : '#9aa8d8');
    if (timeOfDay === 'midnight') for (const [x, y, s] of STARS) { const xx = (x * 7 + 13) % W, yy = (y * 3 + 5) % 33; if (Math.abs(xx - 46) > 9 || yy > 20) r(xx, yy, 1, 1, s === 2 ? '#c8d0f0' : '#5a6898'); }   // 深夜:星がふえる
  }
  if (stage === 'outside') {
    drawOutside(b, r, glowAt, T, T0, sky, WX);
    FLAGCOL = null;
  } else if (stage === 'building') {
    drawBuilding(b, r, glowAt, T, T0, sky, WX);
    FLAGCOL = null;
  } else if (stage === 'ruin') {
    drawRuin(b, r, glowAt, T, T0, sky, WX);
    FLAGCOL = null;
  } else if (stage === 'desert') {
    drawDesert(b, r, glowAt, T, sky, WX);
    FLAGCOL = null;
  } else if (stage === 'wallbridge') {
    drawWallBridge(b, r, glowAt, T, T0, sky, WX);
    FLAGCOL = null;
  } else if (stage === 'harbor') {
    drawHarbor(b, r, glowAt, T, T0, sky, WX);
    FLAGCOL = null;
  } else if (stage === 'courtyard') {
    drawCourtyard(b, r, glowAt, T, T0, sky, WX);
    FLAGCOL = null;
  } else if (stage === 'forest') {
    drawForest(b, r, glowAt, T, T0, sky, WX);
    FLAGCOL = null;
  } else if (stage === 'mountain') {
    drawMountain(b, r, glowAt, T, T0, sky, WX);
    FLAGCOL = null;
  } else if (stage === 'canyon') {
    // ===== 渓谷(赤茶色の地層の切り立った崖と台地、草地と土の道)。構図はオリジナル。シリアス寄りの色 =====
    const sak = weather === 'sakura', lv = weather === 'leaves', sn = weather === 'snow';
    { b.globalAlpha = 0.34; r(0, 0, W, 35, '#262a34'); b.globalAlpha = 1; }   // さらに重い空
    const Tg = (c) => T(mixC(c, '#34343a', 0.24));
    const haze = mixC(sky[sky.length - 1], '#2a2e38', 0.34);
    r(0, 35, W, 47, haze);
    if (!WX && timeOfDay === 'evening') glowAt(196, 34, 22, '#ffb060', 0.3);
    const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
    // 遠くの山(かすむ)
    for (let x = 0; x < W; x++) {
      const h = Math.round(Math.min(30 + Math.abs(x - 124) * 0.38, 48 + Math.abs(x - 40) * 0.1, 50) + Math.sin(x / 6) * 1.5 + Math.sin(x / 2.3) * 0.5);
      for (let y = h; y < 68; y++) { const ridge = ((x - 124) * (x > 124 ? 1 : -1) + (y - h) * 1.5) % 9 < 1.5 && y - h > 2; r(x, y, 1, 1, Tg(mixC(sn && y - h < 8 ? '#e8ecf2' : (x > 124 ? (ridge ? '#6e6c70' : '#848286') : (ridge ? '#8a8682' : '#a6a29c')), haze, 0.5))); }
    }
    // 台地(メサ):[左x, 右x, 頂上y, ふもとy, 遠さ]。上は平ら、横は切り立ち、横じまの地層と縦の浸食のすじ
    // 地層の色(重く、くすんだ赤茶)
    const STR = ['#7e4a36', '#8e5840', '#683a2a', '#9a6648', '#74442f', '#86543c'];
    const BAND = [3, 2, 4, 2, 3, 5, 2, 3, 4, 2];   // 地層の厚さ(不ぞろい)
    const bandOf = (yy) => { let acc = 0, i = 0; while (acc + BAND[i % BAND.length] <= yy) { acc += BAND[i % BAND.length]; i++; } return [i, yy - acc, BAND[i % BAND.length]]; };
    const mesa = (L, Rr, top, base, far, seed) => {
      for (let x = L; x < Rr; x++) {
        if (x < 0 || x >= W) continue;
        const eL = x - L, eR = Rr - 1 - x;
        let t = top + (eL < 4 ? 4 - eL : 0) + (eR < 4 ? 4 - eR : 0) + (fr(x * 1.7 + seed) < 0.3 ? 1 : 0) + (fr(Math.floor(x / 5) + seed) < 0.2 ? 1 : 0);
        if (eL < 10) t += Math.round(Math.max(0, 6 - eL) * 0.6); if (eR < 10) t += Math.round(Math.max(0, 6 - eR) * 0.6);
        // 縦の柱(岩の面):幅5〜8ドット。左のふちが光り、右のふちが陰る
        const cw = 6, col = Math.floor((x + Math.round(fr(seed) * 6)) / cw), cx = (x + Math.round(fr(seed) * 6)) % cw;
        const colShift = (fr(col * 5.1 + seed) * 3) | 0;   // 柱ごとに地層が少しずれる
        const crack = fr(col * 2.9 + seed * 1.3) < 0.35, crackLen = 6 + ((fr(col * 7.7 + seed) * (base - top)) | 0);
        for (let y = t; y < base; y++) {
          const yy = y - top + colShift + Math.round(Math.sin(x / 13 + seed) * 1.2);
          const [bi, by, bh] = bandOf(Math.max(0, yy));
          let c = STR[bi % STR.length];
          const n = fr(x * 12.9898 + y * 78.233 + seed);
          if (n < 0.12) c = mixC(c, '#2a1810', 0.35); else if (n > 0.9) c = mixC(c, '#e0b088', 0.2);   // ざらついた岩肌
          if (by === 0 && bi % 3 === 1) c = mixC(c, '#e8c098', 0.3);                     // 張り出した段の上の光
          if (by === bh - 1 && bi % 3 === 1) c = mixC(c, '#1e1210', 0.45);               // 段の下の影
          if (cx === 0) c = mixC(c, '#e8c098', 0.22); else if (cx === cw - 1) c = mixC(c, '#1e1210', 0.38);   // 柱のふち
          if (crack && cx === 2 && y > t + 3 && y < t + crackLen) { c = mixC(c, '#140c0a', 0.6); }          // ひび
          if (crack && cx === 3 && y > t + 3 && y < t + crackLen) { c = mixC(c, '#d8a880', 0.18); }
          if (y === t) c = sn ? '#f4f8ff' : '#4a5634';                                   // 上の草
          else if (y === t + 1 && !sn) c = mixC(c, '#4a5634', 0.5);
          const lit = eL < 7, dark = eR < 10;
          if (lit) c = mixC(c, '#e8c098', 0.18); else if (dark) c = mixC(c, '#1e1210', 0.4);
          if (y > base - 5) c = mixC(c, sn ? '#c8d0dc' : '#4a4030', 0.4);                // ふもとのがれ場
          if (sn && y > t + 1 && ((by === 0 && bi % 2 === 0) || n > 0.93)) c = mixC(c, '#e8ecf4', 0.8);   // 雪:段に積もる
          if (sn && y <= t + 1) c = '#f4f8ff';
          r(x, y, 1, 1, Tg(mixC(c, haze, far)));
        }
      }
      // ふもとに落ちた岩
      for (let i = 0; i < 5; i++) { const bx = L + ((fr(i * 3.7 + seed) * (Rr - L)) | 0), bw = 2 + ((fr(i * 9.1 + seed) * 3) | 0); if (bx > 0 && bx < W) { r(bx, base - 2, bw, 2, Tg(mixC('#5a4034', haze, far))); r(bx, base - 2, 1, 1, Tg(mixC('#8a6a54', haze, far))); } }
    };
    mesa(-6, 62, 40, 70, 0.12, 1);
    mesa(84, 122, 52, 70, 0.3, 5);
    mesa(150, 182, 50, 70, 0.32, 9);
    mesa(176, 262, 38, 70, 0.1, 13);
    // 崖のすその土(がれ場)
    for (let x = 0; x < W; x++) { const h = 66 + Math.round(Math.sin(x / 9) * 1.5); r(x, h, 1, 72 - h, Tg(sn ? '#d4dae4' : '#7a6a48')); }
    // 地面:草地(奥ほど細い横すじ)と、曲がりくねる土の道
    const grass = (sn ? ['#d8dee8', '#e0e6ee', '#e6ebf2', '#ecf0f6', '#f0f3f8', '#f4f6fa'] : ['#3a5a30', '#36542c', '#325028', '#2e4a24', '#2a4420', '#26401e']).map(Tg);
    [[70, 4], [74, 6], [80, 8], [88, 10], [98, 10], [108, 12]].forEach(([y, h], i) => r(0, y, W, h, grass[i]));
    const rs = rng(131);
    for (let i = 0; i < 160; i++) { const y = 71 + ((rs() * 48) | 0), x = (rs() * W) | 0, w = 2 + ((y - 70) / 8 | 0) + ((rs() * 6) | 0); r(x, y, w, 1, Tg(sn ? (rs() < 0.5 ? '#c4ccd8' : '#ffffff') : rs() < 0.5 ? '#36502a' : '#6a8a4a')); }
    const dirt = (sn ? ['#c8ccd4', '#d4d8e0', '#bcc0c8'] : ['#7e6c52', '#8e7c60', '#6a5a42']).map(Tg);
    // 奥の細い道(斜め)
    for (let y = 72; y < 96; y++) { const k = (y - 72) / 24, cx = 200 - k * 90 + Math.sin(y / 4) * 2, w = 3 + k * 10; r(Math.round(cx - w / 2), y, Math.round(w), 1, dirt[k < 0.5 ? 0 : 1]); }
    // 手前の広い道(戦うところ)。ふちはでこぼこ
    for (let y = 96; y < 116; y++) {
      const k = 1 - Math.abs(y - 106) / 11;
      for (let x = 0; x < W; x++) { const edge = Math.sin(x / 13 + y) * 0.08 + fr(x * 0.37 + y * 1.3) * 0.12; if (k + edge > 0.32) r(x, y, 1, 1, k + edge > 0.5 ? dirt[1] : dirt[0]); }
    }
    for (let i = 0; i < 90; i++) { const y = 97 + ((rs() * 18) | 0), x = (rs() * W) | 0; r(x, y, 1, 1, dirt[2]); }
    // 小石と、草むら・低い木
    for (const [x, y] of [[30, 99], [118, 112], [220, 104], [160, 97]]) { r(x, y, 3, 1, Tg('#8a8478')); r(x + 1, y - 1, 1, 1, Tg('#a8a294')); }
    const leaf = (sak ? ['#c890a8', '#a8708a', '#e0b0c4'] : lv ? ['#b85a28', '#8a3a1c', '#d08a38'] : sn ? ['#2c4838', '#203828', '#f0f4fa'] : ['#2e5228', '#22401e', '#3e6a34']).map(Tg);
    for (const [cx, cy, rad] of [[70, 68, 4], [77, 69, 3], [140, 70, 3], [236, 68, 4], [244, 70, 3]]) {
      r(cx, cy + rad - 1, 1, 3, Tg('#4a3424'));
      for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y) * 1.2); for (let x = -w; x < w; x++) r(cx + x, cy + y, 1, 1, leaf[y < -rad / 3 ? 2 : (x + y) % 3 === 0 ? 1 : 0]); }
    }
    {   // v1.9.9:窓の下の草地(手前へ続く)と小石・草むら
      const q = lowR(r), rl = rng(331);
      q(0, 120, W, H - 120, grass[5]);
      for (let i = 0; i < 260; i++) { const y = 120 + ((rl() * 58) | 0), x = (rl() * W) | 0, w = 3 + ((rl() * 8) | 0); q(x, y, w, 1, Tg(sn ? (rl() < 0.5 ? '#c4ccd8' : '#ffffff') : rl() < 0.5 ? '#36502a' : '#6a8a4a')); }
      for (const [x, y] of [[40, 132], [196, 150], [100, 166], [244, 128], [150, 174]]) { q(x, y, 4, 2, Tg('#8a8478')); q(x + 1, y - 1, 2, 1, Tg('#a8a294')); q(x, y + 2, 5, 1, Tg('#5a564e')); }
      for (const [cx, cy, rad] of [[8, 150, 5], [16, 153, 4], [250, 166, 5]]) for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y) * 1.2); for (let x = -w; x < w; x++) q(cx + x, cy + y, 1, 1, leaf[y < -rad / 3 ? 2 : (x + y) % 3 === 0 ? 1 : 0]); }
    }
    FLAGCOL = null;
  } else if (stage === 'beach') {
    // ===== 海沿いの砂浜。形はオリジナル =====
    const sn = weather === 'snow', rough = weather === 'storm' || weather === 'rain';
    // 少しシリアスに:空と景色を灰色がかった暗い青へ寄せる(ガトー指示)
    { b.globalAlpha = 0.22; r(0, 0, W, 35, '#2a3040'); b.globalAlpha = 1; }
    const T1 = T; const Tg = (c) => T1(mixC(c, '#3a4250', 0.2));
    r(0, 35, W, 15, mixC(sky[sky.length - 1], '#2a3040', 0.22));
    if (!WX && timeOfDay === 'evening') glowAt(196, 34, 22, '#ffb060', 0.3);
    const haze = sky[sky.length - 1];
    // 海の向こうの岬と、古い石の塔(オリジナル。遠いのでかすむ)
    const far = (c) => Tg(mixC(c, haze, 0.36));
    for (let x = 52; x < 176; x++) {
      const h = Math.round(Math.min(50, 34 + Math.abs(x - 110) * 0.3 + Math.sin(x / 5) * 1.2 + (x > 136 ? (x - 136) * 0.25 : 0)));
      r(x, h, 1, 50 - h, far(sn ? '#c0c8d4' : (x % 5 === 0 ? '#3e4a48' : '#46524e')));
      if (h < 46) r(x, h, 1, 1, far(sn ? '#f0f4fa' : '#5a6a52'));
    }
    // 塔:石積みの円塔。上は欠けた狭間、細い窓、横に崩れかけた城壁
    const tx = 110, tw = 11, ttop = 7;
    for (let y = ttop; y < 37; y++) {
      const w = tw + Math.floor((y - ttop) / 8);   // 下ほど少し太い
      const x0 = tx - (w >> 1);
      for (let x = x0; x < x0 + w; x++) {
        const lit = x < x0 + 3, joint = (y % 4 === 0) || ((y % 4 === 2) && ((x + (Math.floor(y / 4) % 2) * 3) % 6 === 0));
        r(x, y, 1, 1, far(joint ? (lit ? '#6a6c70' : '#4a4c50') : lit ? '#8a8c8e' : x > x0 + w - 3 ? '#4c4e52' : '#6a6c70'));
      }
    }
    for (let k = 0; k < tw + 2; k += 3) r(tx - (tw >> 1) - 1 + k, ttop - 2, 2, 2, far('#6a6c70'));   // 狭間
    r(tx - (tw >> 1) - 1, ttop, tw + 2, 1, far('#4c4e52'));
    r(tx + 3, ttop - 2, 2, 2, sky[0]); r(tx + 4, ttop, 1, 1, sky[0]);   // 欠けたところ
    const night = (timeOfDay === 'night' || timeOfDay === 'midnight');
    r(tx - 1, 12, 1, 3, night ? '#ffc870' : far('#202226')); r(tx + 2, 20, 1, 3, far('#202226')); r(tx - 2, 27, 1, 3, far('#202226')); r(tx + 1, 32, 1, 2, far('#202226'));
    if (night) glowAt(tx - 1, 13, 6, '#ffb060', 0.25);
    for (let x = tx + 5; x < tx + 22; x++) { const h = 32 + ((x * 3) % 4 === 0 ? -1 : 0) + Math.max(0, x - tx - 15); r(x, h, 1, 36 - h, far(x % 4 === 0 ? '#3a3c40' : '#5a5c60')); }   // 崩れかけた城壁
    for (let x = tx - 16; x < tx - 5; x++) { const h = 33 + Math.max(0, (tx - 9 - x)) * 0.4 | 0; r(x, h, 1, 36 - h, far(x % 4 === 0 ? '#3a3c40' : '#5a5c60')); }
    // 海:沖ほど濃い。波のすじ
    const sea = (rough ? ['#263c50', '#2c4658', '#344f62', '#3c596a', '#456272'] : ['#22405a', '#2a4c66', '#335872', '#3e647c', '#4a7086']).map(T);   // 落ち着いた暗い海
    const rows = [[50, 5], [55, 6], [61, 7], [68, 8], [76, 8]];
    rows.forEach(([y, h], i) => r(0, y, W, h, sea[i]));
    const rw = rng(103);
    for (let i = 0; i < 90; i++) { const y = 51 + ((rw() * 32) | 0), x = (rw() * W) | 0, w = 2 + ((y - 50) / 5 | 0) + ((rw() * 4) | 0); r(x, y, w, 1, T(rw() < 0.5 ? (rough ? '#6e8696' : '#6a90a8') : (rough ? '#1e3040' : '#1c3448'))); }
    // 日・月の光の道(海に映る)
    if (!WX && (timeOfDay === 'evening' || (timeOfDay === 'night' || timeOfDay === 'midnight'))) {
      const cx = timeOfDay === 'evening' ? 196 : 46, col = timeOfDay === 'evening' ? '#ffc878' : '#d8e0ff';
      for (let y = 51; y < 84; y += 2) { const w = 4 + (y - 50) / 2.5; for (let k = 0; k < 3; k++) { const x = cx - w / 2 + rw() * w; r(Math.round(x), y, 2 + ((rw() * 3) | 0), 1, col); } }
    }
    r(0, 50, W, 1, T(mixC(sea[0], '#ffffff', 0.25)));   // 水平線
    // 右の岬(岩の崖と、上の草)。ふもとに岩
    const rk = ['#6e665e', '#54504a', '#8a8278', '#3a3632'].map(Tg);   // 暗い灰色の岩
    const fr = (v) => { v = Math.sin(v) * 43758.5453; return v - Math.floor(v); };
    for (let x = 212; x < W; x++) {
      const top = Math.round(32 + Math.max(0, (240 - x)) * 1.1 + Math.sin(x / 5) * 1.5 + (fr(x * 3.1) < 0.3 ? 1 : 0));
      for (let y = top; y < 88; y++) {
        const yy = y - 28 + Math.round(Math.sin(x / 7) * 2 + Math.sin(x / 3) * 0.6), row = Math.floor(yy / 7);
        let c = rk[0];
        const v = fr(row * 91.3 + Math.floor((x + row * 2) / 5) * 12.9);
        if (v < 0.3) c = mixC(rk[0], rk[1], 0.5); else if (v > 0.8) c = mixC(rk[0], rk[2], 0.5);   // 岩の色むら
        if (yy % 7 === 0) c = rk[1];                                   // 波うつ地層
        const ck = fr(Math.floor(x / 2) * 7.7 + row * 13.1);
        if (ck < 0.1 && x % 2 === 0) c = rk[3]; else if (ck < 0.1) c = rk[2];   // ところどころの縦のひび
        if (x - 212 < (y - top) * 0.25 + 2 && x < 244) c = rk[2];     // 崖の左の面(日なた)
        if (y > 82) c = mixC(c, rk[3], 0.6);                           // 波でぬれた足もと
        r(x, y, 1, 1, c);
      }
      r(x, top - 2, 1, 3, Tg(sn ? '#f0f4fa' : (x % 3 ? '#4a6a3c' : '#3a5a30')));
    }
    for (const [x, y, w] of [[200, 80, 10], [208, 76, 8], [188, 82, 6]]) { r(x + 1, y, w - 2, 1, rk[2]); r(x, y + 1, w, 4, rk[0]); r(x, y + 4, w, 1, rk[3]); }
    // 波打ちぎわ(ぬれた砂)と砂浜
    const sand = (sn ? ['#dfe4ec', '#e8ecf2', '#eef1f6', '#f2f5f9', '#f5f7fa'] : ['#8e8270', '#a89a82', '#b0a288', '#b6a88e', '#bcae94']).map(Tg);   // 灰色がかった砂
    r(0, 84, W, 6, sand[0]);
    sand.slice(1).forEach((c, i) => r(0, 90 + i * 8, W, 8, c));
    for (let i = 0; i < 260; i++) { const y = 86 + ((rand() * 34) | 0), x = (rand() * W) | 0; r(x, y, 1, 1, Tg(sn ? (rand() < 0.5 ? '#c8d0dc' : '#ffffff') : rand() < 0.5 ? '#8a7c66' : '#c8bca4')); }
    if (!sn) {
      // 貝がら・ヒトデ・流木
      for (const [x, y, c] of [[22, 100, '#d8d0c8'], [66, 112, '#c8c0b8'], [148, 116, '#d8d0c8'], [236, 104, '#c8c0b8']]) { r(x, y, 3, 1, Tg(c)); r(x + 1, y - 1, 1, 1, Tg(c)); }
      r(30, 92, 16, 2, Tg('#5a4a3a')); r(28, 93, 3, 1, Tg('#3e3228')); r(44, 91, 3, 1, Tg('#3e3228'));
    }
    {   // v1.9.9:窓の下の砂浜(手前へ続く)と貝がら・流木
      const q = lowR(r), rl = rng(333);
      q(0, 120, W, H - 120, sand[4]);
      for (let i = 0; i < 440; i++) { const y = 120 + ((rl() * 58) | 0), x = (rl() * W) | 0; q(x, y, 1, 1, Tg(sn ? (rl() < 0.5 ? '#c8d0dc' : '#ffffff') : rl() < 0.5 ? '#8a7c66' : '#c8bca4')); }
      if (!sn) {
        for (const [x, y, c] of [[48, 134, '#d8d0c8'], [120, 158, '#c8c0b8'], [204, 140, '#d8d0c8'], [242, 170, '#c8c0b8'], [12, 164, '#d8d0c8']]) { q(x, y, 3, 1, Tg(c)); q(x + 1, y - 1, 1, 1, Tg(c)); }
        q(170, 162, 20, 2, Tg('#5a4a3a')); q(168, 163, 3, 1, Tg('#3e3228')); q(188, 161, 3, 1, Tg('#3e3228'));
      }
    }
    FLAGCOL = null;
  } else if (stage === 'plains') {
    // ===== 草原(奥に山)。形はオリジナル =====
    // シリアス寄り(ガトー指示):空を暗く灰色がかった色に、景色全体も少し灰色に寄せる。草は深い緑
    { b.globalAlpha = 0.22; r(0, 0, W, 35, '#2a3040'); b.globalAlpha = 1; }
    const Tg = (c) => T(mixC(c, '#34404a', 0.18));
    const sak = weather === 'sakura', lv = weather === 'leaves', sn = weather === 'snow';
    r(0, 35, W, 47, mixC(sky[sky.length - 1], '#2a3040', 0.22));
    if (!WX && timeOfDay === 'evening') glowAt(196, 34, 22, '#ffb060', 0.3);
    const rp = rng(91);
    // 山なみ:峰の位置と高さ。1ドットずつ山肌を描く
    //   上=岩(灰茶)、中=茶色の山肌、下=黄色い山肌(枯れ草)。峰から下りる尾根(明るい線)と谷(暗い線)、岩のすじ
    //   遠い山ほど空の色にかすむ。高い峰は雪をかぶる
    const hsh = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
    const noise = (x, y, sc) => { const gx = x / sc, gy = y / sc, i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
      const a = hsh(i, j), b2 = hsh(i + 1, j), c = hsh(i, j + 1), d = hsh(i + 1, j + 1), ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      return a + (b2 - a) * ux + (c - a) * uy + (a - b2 - c + d) * ux * uy; };
    const MAT = { rock: ['#928a82', '#6c645c', '#4c4640'], brown: ['#86664a', '#644a32', '#46321e'], yellow: ['#b8a05a', '#907c3e', '#685a2c'], green: ['#3e6a3a', '#2e5430', '#203e22'], snow: ['#f4f8ff', '#c8d4e4', '#a0aec4'] };
    const haze = mixC(sky[sky.length - 1], '#2a3040', 0.22);
    const range = (peaks, base, hz, capY, seed, near) => {
      for (let x = 0; x < W; x++) {
        let top = base, pk = null;
        for (const p of peaks) { const h = p[1] + Math.abs(x - p[0]) * p[2]; if (h < top) { top = h; pk = p; } }
        top = Math.round(top);
        if (top >= base) continue;
        const shade = x > pk[0], dx = Math.abs(x - pk[0]);
        for (let y = top; y < 82; y++) {
          const d = y - top, h = y - pk[1], n = noise(x + seed, y, 14), n2 = noise(x + seed * 3, y, 5);
          // 材質:峰からの深さで帯に分ける(境目はゆるく波うつ)
          let mat;
          if (near) mat = h < 10 + n * 6 ? 'brown' : n > 0.62 ? 'brown' : n < 0.38 ? 'green' : 'yellow';
          else mat = h < 12 + n * 6 ? 'rock' : h < 24 + n * 8 ? 'brown' : n > 0.66 ? 'brown' : 'yellow';
          if (sn) mat = (n2 > 0.8 || (!near && h > 30 && n > 0.7)) ? 'rock' : 'snow';
          if (capY && h < capY - pk[1] + n * 4 - (shade ? 2 : 0)) mat = 'snow';
          // 面:峰から斜めに下りる尾根で区切った面。面の中で、尾根の際は明るく、谷の際は暗い
          const f = Math.atan2(dx, h + 3) / (Math.PI / 2) * 6 + n * 1.2 + pk[0] * 0.13, fi = Math.floor(f), fp = f - fi;   // 峰から放射状に下りる尾根
          let k = shade ? 1 : 0;
          if (dx > 2 && fp > 0.84) k = shade ? 2 : 1;      // 谷のかげ
          if (!shade && fp > 0.5 && fp <= 0.84 && fi % 2) k = 0; else if (!shade && fi % 2 === 0 && fp > 0.4 && dx > 3) k = 1;   // 面ごとの明暗
          if (shade && fi % 2 && fp < 0.5) k = 2;
          if (n2 > 0.88 && mat !== 'snow') k = Math.min(2, k + 1);   // ところどころの岩のくぼみ
          let c = MAT[mat][k];
          if (y >= 78) c = mixC(c, MAT[mat][2], 0.25);
          r(x, y, 1, 1, Tg(mixC(c, haze, hz)));
        }
      }
    };
    range([[40, 16, 0.9], [92, 10, 1.0], [150, 18, 0.85], [214, 8, 0.95], [262, 20, 0.9]], 64, 0.38, sn ? 40 : 24, 0, false);
    range([[10, 32, 0.7], [70, 28, 0.6], [128, 34, 0.65], [186, 30, 0.6], [246, 33, 0.7]], 68, 0.1, sn ? 44 : 0, 57, true);
    // なだらかな丘
    for (let x = 0; x < W; x++) {
      const h = 56 + Math.round(Math.sin(x / 26 + 1) * 4 + Math.sin(x / 9) * 1.2);
      r(x, h, 1, 82 - h, Tg(sn ? '#dce4ee' : '#2e5a30'));
      const h2 = 66 + Math.round(Math.sin(x / 34 + 3) * 3);
      r(x, h2, 1, 82 - h2, Tg(sn ? '#e8eef6' : '#285030'));
    }
    // 丘の上の木立
    const leaf = sak ? ['#f0b0c8', '#d888a8', '#ffd8e4', '#a8607c'] : lv ? ['#d86828', '#b84418', '#eca838', '#7a2c10'] : sn ? ['#3c5a48', '#2c4838', '#f0f4fa', '#22382c'] : ['#285a2a', '#1e4a22', '#3a6e36', '#163a1a'];
    const L = leaf.map(T);
    const crown = (cx, cy, rad) => { r(cx, cy + rad - 1, 1, 4, Tg('#4a3424')); for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y) * 1.1); for (let x = -w; x < w; x++) { const v = rp(); r(cx + x, cy + y, 1, 1, y < -rad / 3 && v < 0.5 ? L[2] : y > rad / 3 && v < 0.6 ? L[3] : v < 0.55 ? L[0] : L[1]); } } };
    for (const [cx, cy, rad] of [[24, 56, 4], [31, 58, 3], [118, 58, 4], [126, 60, 3], [200, 62, 5], [208, 64, 3], [70, 66, 3]]) crown(cx, cy, rad);
    // 地面:草原(手前ほど濃い)、少しふみ固められた戦うところ
    const grass = (sn ? ['#dfe6ef', '#e6ecf4', '#edf2f8', '#f2f6fb', '#f6f9fc'] : ['#2e5e2c', '#2a5828', '#265224', '#224c20', '#1e461c']).map(T);
    grass.forEach((c, i) => r(0, 82 + i * 8, W, 8, c));
    b.globalAlpha = 0.16; for (let y = 96; y < 116; y++) { const k = 1 - Math.abs(y - 106) / 10, w = Math.round(190 * Math.sqrt(Math.max(0, k))); r(128 - w / 2 + ((y * 13) % 5), y, w, 1, Tg(sn ? '#c8d0dc' : '#6a6a44')); } b.globalAlpha = 1;
    for (let i = 0; i < 300; i++) {
      const y = 83 + ((rand() * 36) | 0), x = (rand() * W) | 0;
      r(x, y - 1, 1, 2, Tg(sn ? (rand() < 0.5 ? '#b8c4d4' : '#ffffff') : (rand() < 0.5 ? '#183a18' : '#4a7c3c')));
    }
    if (!sn) { const rf = rng(97); for (let i = 0; i < 12; i++) { const x = (rf() * W) | 0, y = 84 + ((rf() * 34) | 0); r(x, y, 1, 1, Tg(['#c8c070', '#d0d0c8', '#9080a8'][i % 3])); } }
    // 岩
    for (const [x, y, w] of [[12, 88, 9], [232, 92, 11], [150, 84, 5]]) { r(x + 1, y, w - 2, 1, Tg('#9a9a90')); r(x, y + 1, w, 3, Tg('#7a7a72')); r(x + 1, y + 1, (w >> 1), 1, Tg('#b4b4aa')); if (sn) r(x + 1, y, w - 2, 1, T0('#f4f8ff')); }
    {   // v1.9.9:窓の下の草原(手前ほど少し濃く)・草・花・岩
      const q = lowR(r), rl = rng(335);
      for (let i = 0; i < 8; i++) q(0, 120 + i * 8, W, 8, sn ? grass[4] : mixC(grass[4], '#000000', Math.min(0.2, i * 0.03)));
      for (let i = 0; i < 520; i++) { const y = 121 + ((rl() * 57) | 0), x = (rl() * W) | 0; q(x, y - 1, 1, 2, Tg(sn ? (rl() < 0.5 ? '#b8c4d4' : '#ffffff') : (rl() < 0.5 ? '#183a18' : '#4a7c3c'))); }
      if (!sn) for (let i = 0; i < 20; i++) { const x = (rl() * W) | 0, y = 122 + ((rl() * 54) | 0); q(x, y, 1, 1, Tg(['#c8c070', '#d0d0c8', '#9080a8'][i % 3])); }
      for (const [x, y, w] of [[60, 140, 12], [196, 160, 9], [118, 170, 7]]) { q(x + 1, y, w - 2, 1, Tg('#9a9a90')); q(x, y + 1, w, 3, Tg('#7a7a72')); q(x + 1, y + 1, (w >> 1), 1, Tg('#b4b4aa')); if (sn) q(x + 1, y, w - 2, 1, T0('#f4f8ff')); }
    }
    FLAGCOL = null;
  } else if (stage === 'village') {
    // ===== 村(民家のある野外)。形はオリジナル =====
    const sak = weather === 'sakura', lv = weather === 'leaves', sn = weather === 'snow';
    // 空を地平線まで(闘技場は観客席で隠れている部分)
    r(0, 35, W, 47, sky[sky.length - 1]);
    if (!WX && timeOfDay === 'evening') glowAt(196, 34, 22, '#ffb060', 0.3);
    // 遠くの丘(2段)
    const rh = rng(71);
    for (let x = 0; x < W; x++) {
      const h1 = 44 + Math.round(Math.sin(x / 30) * 4 + Math.sin(x / 11) * 1.5), h2 = 52 + Math.round(Math.sin(x / 19 + 2) * 3);
      r(x, h1, 1, 82 - h1, T(sn ? '#a8b4c4' : '#5a7c6a')); r(x, h2, 1, 82 - h2, T(sn ? '#c8d0dc' : '#4a6c4c'));
    }
    // 森の列(丘の上の木々)
    const leaf = sak ? ['#f0b0c8', '#d888a8', '#ffd8e4', '#a8607c'] : lv ? ['#d86828', '#b84418', '#eca838', '#7a2c10'] : sn ? ['#3c5a48', '#2c4838', '#f0f4fa', '#22382c'] : ['#4c8a3c', '#3a7030', '#6aa848', '#28502a'];
    const L = leaf.map(T);
    const crown = (cx, cy, rad) => {
      for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y) * 1.15); for (let x = -w; x < w; x++) { const v = rh(); r(cx + x, cy + y, 1, 1, y < -rad / 3 && v < 0.5 ? L[2] : y > rad / 3 && v < 0.6 ? L[3] : v < 0.55 ? L[0] : L[1]); } }
    };
    for (let x = 4; x < W; x += 13) crown(x, 52 + ((x * 7) % 5), 6);
    // 家を描く:x,幅,壁の上y,屋根の高さ,屋根色[明,暗],壁色
    // 家を描く(中世ヨーロッパ風のレンガ造り):x,幅,壁の上y,屋根の高さ,屋根色[明,暗,線],レンガ色[地,暗,明,目地]
    const rb = rng(73);
    const house = (x, w, wy, rhgt, roof, brick) => {
      // 急な屋根(瓦の段)
      for (let i = 0; i < rhgt; i++) { const ins = Math.round((rhgt - i) * 0.62) - 2; r(x + ins - 3, wy - rhgt + i, w - ins * 2 + 6, 1, T(i % 3 === 2 ? roof[2] : i % 3 === 1 ? roof[1] : roof[0])); }
      for (let i = 2; i < rhgt; i += 3) { const ins = Math.round((rhgt - i) * 0.62) - 2; for (let tx = x + ins - 1 + (i % 2) * 2; tx < x + w - ins + 2; tx += 4) r(tx, wy - rhgt + i - 1, 1, 1, T(roof[2])); }
      if (sn) for (let i = 0; i < 3; i++) { const ins = Math.round((rhgt - i) * 0.62) - 2; r(x + ins - 3, wy - rhgt + i, w - ins * 2 + 6, 1, T0('#f4f8ff')); }
      r(x - 3, wy, w + 6, 1, T(roof[2]));
      // レンガの壁(3ドットごとに目地、互い違いの縦目地、色むら)
      r(x, wy + 1, w, 79 - wy, T(brick[3]));
      for (let y = wy + 1, row = 0; y < 80; y += 3, row++) for (let bx = x - (row % 2) * 3; bx < x + w; bx += 6) {
        const x0 = Math.max(x, bx), x1 = Math.min(x + w, bx + 5), v = rb();
        if (x1 > x0) r(x0, y, x1 - x0, Math.min(2, 80 - y), T(v < 0.2 ? brick[1] : v > 0.85 ? brick[2] : brick[0]));
      }
      // 角の石(交互に積む)と石の土台
      for (let y = wy + 1, k = 0; y < 80; y += 4, k++) { const qw = k % 2 ? 3 : 4; r(x, y, qw, 3, T('#c8c0b0')); r(x + w - qw, y, qw, 3, T('#c8c0b0')); r(x, y + 3, qw, 1, T('#8a8274')); r(x + w - qw, y + 3, qw, 1, T('#8a8274')); }
      r(x, 79, w, 3, T('#8a8274')); for (let sx = x; sx < x + w; sx += 5) r(sx, 79, 4, 2, T('#a49c8c'));
    };
    const BRICK = ['#a8543c', '#843e2c', '#c46a4c', '#6a4a3c'];
    house(14, 60, 52, 20, ['#5a5a6a', '#4a4a58', '#36363e'], BRICK);                                  // 訪ねられる家(スレート屋根)
    house(150, 52, 56, 17, ['#a8482e', '#8c3a24', '#6a2a18'], ['#b0644a', '#8a4a36', '#c87c5c', '#6a4e40']);  // 赤瓦の家
    house(216, 44, 58, 15, ['#6a4e36', '#5a4030', '#40301e'], ['#9a5a44', '#7a4434', '#b47058', '#5e4438']);  // こげ茶の屋根の家
    for (const [cx, cy] of VIL.chim) { r(cx, cy, 5, 9, T('#843e2c')); for (let y = cy + 1; y < cy + 9; y += 3) r(cx, y, 5, 1, T('#6a4a3c')); r(cx - 1, cy, 7, 2, T('#8a8274')); if (sn) r(cx - 1, cy - 1, 7, 1, T0('#f4f8ff')); }
    // 窓:石の枠・上が丸い・木のよろい戸(夜は閉じずに明かり)
    const night0 = (timeOfDay === 'night' || timeOfDay === 'midnight');
    VIL.win.forEach(([wx, wy, ww, wh], wi) => {
      const night = night0 && (timeOfDay !== 'midnight' || wi === 0);   // 深夜は1軒だけ起きている
      r(wx - 1, wy - 2, ww + 2, wh + 3, T('#c8c0b0')); r(wx, wy - 3, ww, 1, T('#c8c0b0'));
      r(wx, wy - 1, ww, wh + 1, T('#3a2a20'));
      r(wx + 1, wy - 1, ww - 2, 1, night ? '#ffd070' : T('#7aa0c0')); r(wx, wy, ww, wh, night ? '#ffd070' : T('#7aa0c0'));
      r(wx + (ww >> 1), wy - 1, 1, wh + 1, T('#3a2a20')); r(wx, wy + (wh >> 1), ww, 1, T('#3a2a20'));
      if (!night) r(wx + 1, wy, 1, 2, T('#c8e0f0'));
      r(wx - 2, wy + wh + 1, ww + 4, 1, T('#a49c8c'));   // 窓台
      r(wx - 4, wy - 1, 3, wh + 1, T('#4a6a3a')); r(wx + ww + 1, wy - 1, 3, wh + 1, T('#4a6a3a'));   // よろい戸
      r(wx - 3, wy + 1, 1, wh - 2, T('#3a5a2c')); r(wx + ww + 2, wy + 1, 1, wh - 2, T('#3a5a2c'));
    });
    // 訪ねられる家の扉:石のアーチ・木の扉に鉄の帯・ランプの腕木・看板
    const arch = (dx, dy, dw, dh) => {
      r(dx - 2, dy + 2, dw + 4, 82 - dy - 2, T('#c8c0b0')); r(dx, dy, dw, 2, T('#c8c0b0')); r(dx - 1, dy + 1, dw + 2, 1, T('#c8c0b0'));
      for (let k = 0; k < dw + 4; k += 3) r(dx - 2 + k, dy + 1 + (k > 1 && k < dw + 1 ? -1 : 1), 1, 2, T('#8a8274'));
      r(dx, dy + 2, dw, 82 - dy - 2, T('#3a2418')); r(dx + 1, dy + 1, dw - 2, 1, T('#3a2418'));
      r(dx + 1, dy + 3, dw - 2, 82 - dy - 3, T('#7a4a2a')); r(dx + 2, dy + 2, dw - 4, 1, T('#7a4a2a'));
      for (let k = dx + 3; k < dx + dw - 1; k += 3) r(k, dy + 3, 1, 82 - dy - 3, T('#5a3420'));
      r(dx + 1, dy + 7, dw - 2, 1, T('#3a3a40')); r(dx + 1, 77, dw - 2, 1, T('#3a3a40'));
      r(dx + dw - 3, dy + 11, 1, 2, T('#e8c86a'));
    };
    arch(38, 64, 13, 18);
    arch(180, 67, 10, 15);
    arch(240, 69, 9, 13);
    r(30, 64, 6, 1, T('#3a3a40'));   // ランプの腕木
    r(58, 66, 1, 2, T('#3a3a40')); r(56, 66, 9, 1, T('#3a3a40')); r(57, 68, 7, 5, T('#3a2418')); r(58, 69, 5, 3, T('#c8a068')); r(59, 70, 3, 1, T('#6a4426'));   // 看板(鉄の腕木から下げる)
    // 家のあいだの木(手前)と柵
    for (const [cx, cy, rad] of [[100, 56, 10], [124, 60, 8], [140, 54, 9], [208, 62, 7]]) { r(cx - 1, cy + rad - 2, 3, 82 - cy - rad + 2, T('#5a3e28')); crown(cx, cy, rad); if (sn) for (let x = -rad + 2; x < rad - 2; x++) r(cx + x, cy - rad + 1 + (Math.abs(x) > rad / 2 ? 1 : 0), 1, 1, T0('#f4f8ff')); }
    for (let fx = 78; fx < 150; fx += 6) r(fx, 73, 2, 9, T('#7a5a3a'));
    r(76, 75, 74, 1, T('#8a6a48')); r(76, 79, 74, 1, T('#8a6a48'));
    // 地面:草と、戦う道(土)。家の扉から道へ小道
    const grass = (sn ? ['#d8e0ea', '#e4eaf2', '#eef2f8', '#f4f8fc', '#e8eef6'] : ['#5a8a3c', '#64943f', '#6c9c44', '#74a44a', '#6a9a46']).map(T);
    grass.forEach((c, i) => r(0, 82 + i * 8, W, 8, c));
    const dirt = (sn ? ['#c8ccd4', '#d0d4dc'] : ['#a88a5c', '#b49668']).map(T);
    r(0, 95, W, 21, dirt[0]); r(0, 97, W, 17, dirt[1]);
    for (let y = 82; y < 95; y++) { const k = (y - 82) / 13; r(Math.round(38 - k * 6), y, Math.round(14 + k * 12), 1, dirt[1]); }
    for (let i = 0; i < 220; i++) {
      const y = 83 + ((rand() * 36) | 0), x = (rand() * W) | 0, onPath = y >= 95 && y < 116;
      r(x, y, 1, 1, T(onPath ? (rand() < 0.5 ? '#8a6c44' : '#c8ae80') : sn ? (rand() < 0.5 ? '#b8c4d4' : '#ffffff') : (rand() < 0.5 ? '#4a7a30' : '#8cbc5a')));
    }
    if (!sn) { const rf = rng(77); for (let i = 0; i < 26; i++) { const x = (rf() * W) | 0, y = 83 + ((rf() * 11) | 0) + (rf() < 0.4 ? 33 : 0); if (y < 120) r(x, y, 1, 1, T(['#f0e060', '#ffffff', '#e070a0', '#80a0f0'][i % 4])); } }
    {   // v1.9.9:窓の下の草地(手前へ続く)・花・石
      const q = lowR(r), rl = rng(337);
      q(0, 120, W, H - 120, grass[4]);
      for (let i = 0; i < 380; i++) { const y = 120 + ((rl() * 58) | 0), x = (rl() * W) | 0; q(x, y, 1, 1, T(sn ? (rl() < 0.5 ? '#b8c4d4' : '#ffffff') : (rl() < 0.5 ? '#4a7a30' : '#8cbc5a'))); }
      if (!sn) for (let i = 0; i < 40; i++) { const x = (rl() * W) | 0, y = 121 + ((rl() * 56) | 0); q(x, y, 1, 1, T(['#f0e060', '#ffffff', '#e070a0', '#80a0f0'][i % 4])); }
      for (const [x, y] of [[30, 146], [176, 136], [220, 168], [96, 162]]) { q(x, y, 4, 2, T('#8a8478')); q(x + 1, y - 1, 2, 1, T('#a8a294')); q(x, y + 2, 5, 1, T('#5a564e')); }
    }
    FLAGCOL = null;
  } else {
  if (weather === 'sakura' || weather === 'leaves') {
    // 観客席の向こうに見える桜・紅葉の木(左右と真ん中)
    const sak = weather === 'sakura';
    const tc = (sak ? ['#f8c0d0', '#e890b0', '#ffe0ea', '#c86a90'] : ['#e07028', '#c84a1c', '#f0b040', '#8a2c14']).map(T0);
    const rt = rng(sak ? 61 : 67);
    const crown = (cx, cy, rad) => {
      for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y) * 1.3); for (let x = -w; x < w; x++) { const v = rt(); r(cx + x, cy + y, 1, 1, y < -rad / 3 && v < 0.5 ? tc[2] : y > rad / 3 && v < 0.6 ? tc[3] : v < 0.55 ? tc[0] : tc[1]); } }
    };
    for (const [cx, cy, rad] of [[6, 27, 10], [26, 31, 8], [-4, 32, 8], [118, 31, 6], [134, 29, 7], [230, 26, 10], [250, 30, 9], [210, 32, 7]]) crown(cx, cy, rad);
  }
  r(0, 35, W, 14, T('#2a2238'));
  const crowd = ['#c05050', '#d8b060', '#5a7cc8', '#e0d0c0', '#6ca060', '#9a60b0', '#d08850'].map(T);
  for (let y = 36; y < 48; y += 3) for (let x = (y % 2) * 2; x < W; x += 4)
    if (rand() < 0.85) { r(x, y, 2, 1, crowd[(rand() * crowd.length) | 0]); r(x, y + 1, 2, 1, T('#e8c09a')); }
  r(0, 49, W, 33, T('#8c7a66')); r(0, 49, W, 2, T(timeOfDay === 'evening' ? '#e0b888' : '#b8a48a'));
  for (let y = 51; y < 82; y += 5) { r(0, y + 4, W, 1, T('#6c5c4c')); for (let x = ((y / 5) % 2) * 8; x < W; x += 16) r(x, y, 1, 4, T('#6c5c4c')); }
  for (let ax = 8; ax < W; ax += 40) {
    const d = T('#2e2420');
    r(ax, 60, 16, 22, d); r(ax + 2, 57, 12, 3, d); r(ax + 4, 55, 8, 2, d);
    r(ax - 1, 60, 1, 22, T(timeOfDay === 'evening' ? '#e0b888' : '#b8a48a')); r(ax + 16, 60, 1, 22, T('#6c5c4c'));
  }
  for (let fx = 28; fx < W; fx += 40) {
    const c = T(fx % 80 === 28 ? '#b83a3a' : '#3a5ab8');
    r(fx, 40, 1, 12, T('#3a2a20'));
    if (weather !== 'sandstorm') { r(fx + 1, 41, 7, 8, c); r(fx + 1, 49, 3, 2, c); r(fx + 3, 43, 3, 3, T('#e8c86a')); }   // 砂嵐の旗は drawWeatherFx で強くはためかせる
  }
  FLAGCOL = [T('#b83a3a'), T('#3a5ab8'), T('#e8c86a')];
  const sand = ['#b48c58', '#c09862', '#caa46c', '#d2ac76', '#d8b480'].map(T);
  sand.forEach((c, i) => r(0, 82 + i * 8, W, 8, c));
  r(0, 82, W, 1, T('#7a5e3a'));
  for (let i = 0; i < 260; i++) {
    const y = 84 + ((rand() * 36) | 0), x = (rand() * W) | 0;
    r(x, y, rand() < 0.5 ? 2 : 1, 1, T(rand() < 0.5 ? '#9c7848' : '#e4c494'));
  }
  {   // v1.9.9:窓の下の砂地(手前へ続く)
    const q = lowR(r), rl = rng(339);
    q(0, 120, W, H - 120, sand[4]);
    for (let i = 0; i < 440; i++) { const y = 120 + ((rl() * 58) | 0), x = (rl() * W) | 0; q(x, y, rl() < 0.5 ? 2 : 1, 1, T(rl() < 0.5 ? '#9c7848' : '#e4c494')); }
    for (const [x, y] of [[44, 140], [160, 166], [230, 132], [100, 150]]) { q(x, y, 4, 2, T('#8a7a66')); q(x + 1, y - 1, 2, 1, T('#a8987e')); q(x, y + 2, 5, 1, T('#6a5a46')); }
  }
  }   // 闘技場ここまで
  if (!WX && timeOfDay === 'evening') {
    // 夕日の照り返し(砂の右手前が明るい)と、闘技場の壁の長い影
    b.globalAlpha = 0.18; r(0, 82, W, 6, '#2a1030'); b.globalAlpha = 1;
    for (let i = 0; i < 5; i++) { b.globalAlpha = 0.10 - i * 0.015; r(0, 83 + i * 2, W, 2, '#ffc080'); }
    b.globalAlpha = 0.12; for (let i = 0; i < 12; i++) r(150 + i * 5 - i * i, 84 + i, 60 + i * 3, 1, '#ffd0a0'); b.globalAlpha = 1;
  }
  if (weather === 'snow') {
    // 積もった雪:壁の上・アーチの上・旗ざおの先・観客席の段・砂地のまだら
    const sw = T0('#f4f8ff'), ss = T0('#c8d4e8');
    if (stage === 'arena') {
      r(0, 48, W, 2, sw); for (let x = 0; x < W; x += 7) r(x, 50, 3, 1, ss);
      for (let y = 38; y < 48; y += 3) for (let x = (y * 5) % 9; x < W; x += 9) r(x, y, 3, 1, ss);
      for (let ax = 8; ax < W; ax += 40) { r(ax + 4, 54, 8, 1, sw); r(ax + 2, 56, 2, 1, sw); r(ax + 12, 56, 2, 1, sw); }
      for (let fx = 28; fx < W; fx += 40) r(fx - 1, 39, 3, 1, sw);
      b.globalAlpha = 0.28; r(0, 82, W, 38, sw); b.globalAlpha = 1;
    }
    if (stage === 'arena' || stage === 'outside' || stage === 'building') r(0, 82, W, 2, sw);   // 壁ぎわの白い線(ほかの場所では線に見えた)
    const rs = rng(21);
    for (let i = 0; i < 70; i++) { const y = 84 + ((rs() * 34) | 0), x = (rs() * W) | 0, w = 3 + ((rs() * 10) | 0); r(x, y, w, 1, rs() < 0.7 ? sw : ss); if (rs() < 0.5) r(x + 1, y + 1, w - 2, 1, ss); }
  }
  if (weather === 'rain' || weather === 'storm') {
    // ぬれた砂:水たまりに空が映る、壁の上から流れる雨のすじ
    const rs = rng(23), pw = T0('#7a8496'), ph = T0('#a8b4c4');
    for (let i = 0; i < 9; i++) { const y = 88 + ((rs() * 28) | 0), x = (rs() * (W - 30)) | 0, w = 14 + ((rs() * 18) | 0); r(x + 2, y, w - 4, 1, pw); r(x, y + 1, w, 2, pw); r(x + 2, y + 3, w - 4, 1, pw); r(x + 3, y + 1, w / 3, 1, ph); }
    if (stage === 'arena') { b.globalAlpha = 0.35; for (let x = 3; x < W; x += 11) r(x, 51, 1, 10 + (x % 7), '#2a3040'); b.globalAlpha = 1; }
  }
  if (weather === 'sakura' || weather === 'leaves') {
    // 地面に落ちた花びら・葉
    const rs = rng(29), cols = weather === 'sakura' ? ['#ffd0dc', '#f8a8c0', '#ffe8ee'] : ['#d84a20', '#e88a28', '#e8c040', '#a83418'];
    for (let i = 0; i < (weather === 'sakura' ? 90 : 70); i++) {
      const y = 83 + ((rs() * 36) | 0), x = (rs() * W) | 0, c = T0(cols[(rs() * cols.length) | 0]);
      r(x, y, weather === 'leaves' && rs() < 0.5 ? 2 : 1, 1, c);
    }
    // 壁ぎわの吹きだまり
    if (stage === 'arena') for (let x = 0; x < W; x += 2) if (rs() < 0.55) r(x, 82 + ((rs() * 2) | 0), 2, 1, T0(cols[(rs() * cols.length) | 0]));
  }
  if (weather === 'sandstorm') {
    // 舞い上がった砂で遠くがかすむ。壁ぎわに吹き寄せられた砂
    const hz = T0('#c8a064');
    b.globalAlpha = 0.42; r(0, 0, W, 49, hz); b.globalAlpha = 0.28; r(0, 49, W, 33, hz);
    for (let i = 0; i < 6; i++) { b.globalAlpha = 0.16 - i * 0.02; r(0, 82 + i * 6, W, 6, hz); }
    b.globalAlpha = 1;
    const rs = rng(41);
    if (stage === 'arena') for (let i = 0; i < 40; i++) { const x = (rs() * W) | 0, w = 6 + ((rs() * 16) | 0); r(x, 83, w, 1, T0('#e0c088')); }   // 壁ぎわの吹き寄せは闘技場だけ(ほかの場所では肌色の線に見えた)
  }
  if ((timeOfDay === 'night' || timeOfDay === 'midnight')) {
    // たいまつ(柱のあいだ)の明かりが壁と砂を照らす
    if (stage === 'village') {
      // 窓あかりと、訪ねられる家の扉のランプ
      for (const [wx, wy, ww, wh] of VIL.win.slice(0, timeOfDay === 'midnight' ? 1 : 9)) { glowAt(wx + ww / 2, wy + wh / 2, 12, '#ffb050', 0.28); glowAt(wx + ww / 2, 88, 10, '#ffb050', 0.12, 0.3); }
      glowAt(VIL.lamp[0], VIL.lamp[1], 16, '#ffa040', 0.35); glowAt(VIL.lamp[0] + 10, 90, 18, '#ffa040', 0.16, 0.3);
      r(VIL.lamp[0] - 1, VIL.lamp[1] - 2, 3, 1, '#3a2a20'); r(VIL.lamp[0] - 1, VIL.lamp[1] - 1, 3, 3, '#ffd070'); r(VIL.lamp[0] - 1, VIL.lamp[1] + 2, 3, 1, '#3a2a20');
    }
    if (stage === 'arena') for (const tx of TORCH_X) {
      glowAt(tx + 1, 62, 20, '#ff9a40', 0.32);
      glowAt(tx + 1, 86, 18, '#ff9a40', 0.16, 0.3);
      r(tx, 63, 3, 1, '#3a2a20'); r(tx + 1, 64, 1, 5, '#3a2a20'); r(tx - 1, 62, 5, 1, '#5a4030');
    }
    // 観客席の上に月の光
    if (stage === 'arena') { b.globalAlpha = 0.12; r(0, 35, W, 1, '#c0d0ff'); b.globalAlpha = 1; }
  }
  if (weather === 'fog') {
    // 霧:遠く(観客席)ほど白くかすむ
    const fg = T0('#e4e8ee');
    b.globalAlpha = 0.55; r(0, 0, W, 49, fg); b.globalAlpha = 0.36; r(0, 49, W, 33, fg);
    for (let i = 0; i < 6; i++) { b.globalAlpha = 0.24 - i * 0.03; r(0, 82 + i * 6, W, 6, fg); }
    b.globalAlpha = 1;
  }
  if (weather === 'fire') {
    // 炎上:地平から立ちのぼる煙の柱、地平の赤い照り返し、地面の焦げあと
    const rs = rng(301);
    for (const [sx, wd] of [[10, 12], [62, 10], [118, 16], [176, 12], [232, 14]]) for (let y = 80; y >= 0; y--) {
      const k = (80 - y) / 80, w = Math.round(wd + k * 34), x = sx + Math.round(Math.sin(y / 9 + sx) * 4 + k * 26);
      b.globalAlpha = 0.45 - k * 0.2; r(x - (w >> 1), y, w, 1, (timeOfDay === 'night' || timeOfDay === 'midnight') ? '#120a0c' : '#2a1c1c');
    }
    for (let i = 0; i < 12; i++) { b.globalAlpha = 0.04 + i * 0.03; r(0, 34 + i * 4, W, 4, i > 8 ? '#ffa040' : '#ff5a18'); }
    b.globalAlpha = 1;
    for (let i = 0; i < 26; i++) { const y = 84 + ((rs() * 34) | 0), x = (rs() * W) | 0, w = 3 + ((rs() * 8) | 0); r(x, y, w, 1, '#1e1412'); if (rs() < 0.3) r(x + 1, y, 1, 1, '#ff7a28'); }
  }
  drawLowerWeather(b, lowR(r), T0);
}
// v1.9.9:窓の下(120〜178)の地面の天候(積もった雪・水たまり・落ちた花びらや葉)
function drawLowerWeather(b, q, T0) {
  if (weather === 'sandstorm') { b.globalAlpha = 0.06; q(0, 120, W, H - 120, T0('#c8a064')); b.globalAlpha = 1; }   // 窓の上の一番下のかすみと同じ濃さ
  if (weather === 'fog') { b.globalAlpha = 0.09; q(0, 120, W, H - 120, T0('#e4e8ee')); b.globalAlpha = 1; }
  if (weather === 'fire') { const rs = rng(303); for (let i = 0; i < 40; i++) { const y = 120 + ((rs() * 58) | 0), x = (rs() * W) | 0, w = 3 + ((rs() * 10) | 0); q(x, y, w, 1, '#1e1412'); if (rs() < 0.3) q(x + 1, y, 1, 1, '#ff7a28'); } }
  if (weather === 'snow') {
    const sw = T0('#f4f8ff'), ss = T0('#c8d4e8');
    if (stage === 'arena') { b.globalAlpha = 0.28; q(0, 120, W, H - 120, sw); b.globalAlpha = 1; }
    const rs = rng(221);
    for (let i = 0; i < 120; i++) { const y = 120 + ((rs() * 58) | 0), x = (rs() * W) | 0, w = 3 + ((rs() * 12) | 0); q(x, y, w, 1, rs() < 0.7 ? sw : ss); if (rs() < 0.5) q(x + 1, y + 1, w - 2, 1, ss); }
  }
  if (weather === 'rain' || weather === 'storm') {
    const rs = rng(223), pw = T0('#7a8496'), ph = T0('#a8b4c4');
    for (let i = 0; i < 12; i++) { const y = 122 + ((rs() * 52) | 0), x = (rs() * (W - 40)) | 0, w = 18 + ((rs() * 22) | 0); q(x + 2, y, w - 4, 1, pw); q(x, y + 1, w, 2, pw); q(x + 2, y + 3, w - 4, 1, pw); q(x + 3, y + 1, w / 3, 1, ph); }
  }
  if (weather === 'sakura' || weather === 'leaves') {
    const rs = rng(229), cols = weather === 'sakura' ? ['#ffd0dc', '#f8a8c0', '#ffe8ee'] : ['#d84a20', '#e88a28', '#e8c040', '#a83418'];
    for (let i = 0; i < (weather === 'sakura' ? 150 : 120); i++) { const y = 120 + ((rs() * 58) | 0), x = (rs() * W) | 0, c = T0(cols[(rs() * cols.length) | 0]); q(x, y, weather === 'leaves' && rs() < 0.5 ? 2 : 1, 1, c); }
  }
}
drawBG();
// 動く部分(たいまつの炎・星のまたたき)。背景の上、キャラの下に毎コマ描く
function drawBGFx() {
  if (stage === 'village' && weather !== 'storm' && weather !== 'sandstorm') {
    // 煙突の煙(ゆっくり上って消える)
    const sc = (timeOfDay === 'night' || timeOfDay === 'midnight') ? 'rgba(150,155,170,' : 'rgba(225,225,230,';
    for (const [cx, cy] of VIL.chim) for (let k = 0; k < 6; k++) {
      const t = (T * 0.25 + k * 5) % 30, y = cy - 2 - t, x = cx + 2 + Math.sin((t + k) / 6) * 2 + t * 0.45, s = 2 + (t / 12 | 0);
      ctx.fillStyle = sc + (0.55 * (1 - t / 30)).toFixed(2) + ')'; ctx.fillRect(Math.round(x + camX) * S, Math.round(y + camY) * S, s * S, s * S);
    }
  }
  if (stage === 'beach') {
    // 寄せては返す波(波打ちぎわの白い泡)と、海のきらめき・カモメ
    const rough = weather === 'storm' || weather === 'rain', night = (timeOfDay === 'night' || timeOfDay === 'midnight');
    const foam = night ? 'rgba(150,165,190,0.75)' : 'rgba(225,232,238,0.85)';
    const sw = Math.sin(T / (rough ? 22 : 40));
    const edge = 85 + sw * 3;
    R(0, edge - 1, W, 1, night ? 'rgba(60,90,130,0.55)' : 'rgba(120,180,210,0.55)');
    for (let x = 0; x < W; x += 2) { const y = Math.round(edge + Math.sin(x / 9 + T / 25) * 1.2); R(x, y, 2, 1, foam); if ((x + (T >> 2)) % 14 < 3) R(x, y + 1, 2, 1, foam); }
    if (sw < -0.3) { ctx.globalAlpha = (-sw - 0.3); for (let x = 3; x < W; x += 7) R(x, 89 + (x % 3), 3, 1, 'rgba(120,100,70,0.5)'); ctx.globalAlpha = 1; }   // 引いたあとのぬれた跡
    for (let i = 0; i < (rough ? 30 : 18); i++) { const y = 52 + ((i * 17) % 30), x = ((i * 53 + T * (0.2 + (i % 3) * 0.1)) % (W + 10)) - 5, ph = (T + i * 11) % 40; if (ph < 14) R(x, y, ph < 7 ? 2 : 3, 1, rough ? 'rgba(220,230,240,0.7)' : night ? 'rgba(200,210,255,0.6)' : 'rgba(255,255,255,0.8)'); }
    if (!WXDEF[weather] && (timeOfDay === 'evening' || night)) {
      // 日・月の光の道のてかり:波にゆられて、きらめきが生まれては消え、少しずつ流れる
      const cx = timeOfDay === 'evening' ? 196 : 46, col = timeOfDay === 'evening' ? '255,214,140' : timeOfDay === 'midnight' ? '190,200,240' : '226,232,255';
      for (let i = 0; i < 34; i++) {
        const y = 51 + ((i * 11) % 33), w = 4 + (y - 50) / 2.5, ph = (T * 0.8 + i * 23) % 50, a = ph < 25 ? ph / 25 : (50 - ph) / 25;
        const k = (((i * 37 + Math.floor((T + i * 23) / 50) * 29) % 100) / 100), x = cx - w / 2 + k * w + Math.sin(T / 18 + y / 3) * 1.5;
        R(Math.round(x), y, 1 + (i % 3) + (a > 0.7 ? 1 : 0), 1, `rgba(${col},${(0.9 * a).toFixed(2)})`);
      }
      for (let y = 52; y < 84; y += 3) { const w = 4 + (y - 50) / 2.5, sh = Math.sin(T / 22 + y / 4) * w * 0.3; R(Math.round(cx + sh - 1), y, 2, 1, `rgba(${col},0.35)`); }   // ゆれる光のすじ
    }
    if (!night && weather !== 'storm' && weather !== 'rain' && weather !== 'snow' && weather !== 'fire') for (let i = 0; i < 2; i++) { const x = ((T * 0.45 + i * 120) % (W + 40)) - 20, y = 22 + i * 8 + Math.sin(T / 15 + i) * 3, f = ((T >> 3) + i) % 2; const c = '#f8f8f8'; R(x, y, 1, 1, c); R(x - 1 - f, y - 1 + f, 1, 1, c); R(x + 1 + f, y - 1 + f, 1, 1, c); R(x - 2, y - f, 1, 1, '#5a6070'); R(x + 2, y - f, 1, 1, '#5a6070'); }
  }
  if (stage === 'plains' || stage === 'canyon') {
    // 風にゆれる草の株
    const gc = weather === 'snow' ? '#c8d4e4' : (timeOfDay === 'night' || timeOfDay === 'midnight') ? '#1a3418' : '#24502a', gh = weather === 'snow' ? '#ffffff' : (timeOfDay === 'night' || timeOfDay === 'midnight') ? '#2e5030' : '#4a7c40';
    const wind = weather === 'sandstorm' || weather === 'storm' ? 2 : 1;
    for (const [x, y, ph] of PLAIN_TUFT) {
      const sw = Math.round(Math.sin(T / 14 + ph * 6) * wind + (wind > 1 ? 1 : 0));
      R(x, y - 2, 1, 3, gc); R(x - 1 + sw, y - 4, 1, 2, gc); R(x + 1 + sw, y - 5, 1, 3, gh); R(x + 2 + sw, y - 3, 1, 2, gc);
    }
    if ((timeOfDay === 'night' || timeOfDay === 'midnight') && (weather === 'none' || weather === 'cloudy')) {
      // ホタル
      for (let i = 0; i < 12; i++) { const [x0, y0, ph] = PLAIN_TUFT[i]; const on = ((T + ph * 120) % 80) < 50; if (on) { const x = x0 + Math.sin(T / 30 + i) * 6, y = 70 + (y0 % 30) + Math.cos(T / 24 + i) * 4; R(x, y, 1, 1, '#f0ff90'); ctx.globalAlpha = 0.3; R(x - 1, y - 1, 3, 3, '#d0ff60'); ctx.globalAlpha = 1; } }
    }
    if ((timeOfDay !== 'night' && timeOfDay !== 'midnight') && (weather === 'none' || weather === 'cloudy')) {
      // 遠くを飛ぶ鳥
      for (let i = 0; i < 3; i++) { const x = ((T * 0.3 + i * 70) % (W + 40)) - 20, y = 14 + i * 5 + Math.sin(T / 20 + i) * 2, f = ((T >> 3) + i) % 2; const c = timeOfDay === 'evening' ? '#3a2030' : '#2a3040'; R(x, y, 1, 1, c); R(x - 1 - f, y - 1 + f, 1, 1, c); R(x + 1 + f, y - 1 + f, 1, 1, c); }
    }
  }
  if (stage === 'wallbridge') {
    // 見本v42:橋より下を流れる小さな雲(高さを感じる)と、昼は遠くを飛ぶ鳥
    const night = (timeOfDay === 'night' || timeOfDay === 'midnight');
    const cc = night ? 'rgba(90,100,130,0.45)' : timeOfDay === 'evening' ? 'rgba(250,206,180,0.5)' : 'rgba(250,252,255,0.55)';
    for (let i = 0; i < 5; i++) { const w = 18 + (i * 11) % 18, x = ((T * (0.06 + (i % 3) * 0.03) + i * 71) % (W + w)) - w, y = 44 + i * 6; R(x + 3, y, w - 6, 1, cc); R(x, y + 1, w, 2, cc); }
    if (hudOff) for (let i = 0; i < 3; i++) { const w = 22 + i * 8, x = ((T * (0.08 + i * 0.03) + i * 97) % (W + w)) - w, y = 150 + i * 8; R(x + 3, y, w - 6, 1, cc); R(x, y + 1, w, 2, cc); }
    if (!night && (weather === 'none' || weather === 'cloudy')) for (let i = 0; i < 2; i++) { const x = ((T * 0.3 + i * 110) % (W + 40)) - 20, y = 40 + i * 8 + Math.sin(T / 20 + i) * 2, f = ((T >> 3) + i) % 2, c = '#2a3040'; R(x, y, 1, 1, c); R(x - 1 - f, y - 1 + f, 1, 1, c); R(x + 1 + f, y - 1 + f, 1, 1, c); }
  }
  if (stage === 'courtyard') {
    // 見本v41:噴水の水。上の皿から下の皿へ、下の皿から水盤へ、しぶきと水面の波紋
    const F = CY_FOUNT, night = (timeOfDay === 'night' || timeOfDay === 'midnight'), frz = weather === 'snow';
    const wc = night ? 'rgba(170,190,230,0.75)' : 'rgba(225,240,255,0.85)', wd = night ? 'rgba(120,140,190,0.6)' : 'rgba(170,205,230,0.7)';
    if (!frz) {
      R(F.x, F.top - 9 - ((T >> 2) % 2), 1, 2, wc);   // てっぺんの吹き上げ
      for (const [y0, hw, y1] of [[F.top + 3, 9, F.top + 12], [F.top + 12, 15, F.water - 1]]) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
        const t = ((T * 0.9 + k * 6) % 18) / 18, x = F.x + sd * (hw + t * 3), y = y0 + 1 + (y1 - y0) * t * t;
        R(x, y, 1, 2, k % 2 ? wd : wc);
      }
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const ph = (T + i * 9) % 24; if (ph < 8) R(F.x + sd * (19 + i * 3) + sd * (ph >> 1), F.water - (ph < 4 ? 1 : 0), 1, 1, wc); }   // しぶき
      for (let i = 0; i < 3; i++) { const ph = ((T * 0.5 + i * 20) % 60) / 60, w = Math.round(8 + ph * 56); ctx.globalAlpha = 0.5 * (1 - ph); R(F.x - w / 2, F.water + 2 + i, w, 1, '#e8f4ff'); ctx.globalAlpha = 1; }   // 波紋
    }
  }
  if (stage === 'forest') {
    // 見本v40:森。夜はホタル、昼は木もれ日の中を舞う小さな光の粒
    const night = (timeOfDay === 'night' || timeOfDay === 'midnight');
    if (night && (weather === 'none' || weather === 'cloudy' || weather === 'fog')) for (let i = 0; i < 16; i++) { const [x0, y0, a] = WXP[i]; if (((T + a * 120) % 90) < 55) { const x = (x0 + Math.sin(T / 34 + i) * 8 + W) % W, y = 60 + (y0 % 50) + Math.cos(T / 26 + i * 2) * 5; R(x, y, 1, 1, '#e8ff90'); ctx.globalAlpha = 0.28; R(x - 1, y - 1, 3, 3, '#c8ff60'); ctx.globalAlpha = 1; } }
    if (!night && !(WXDEF[weather] && WXDEF[weather].clouds) && weather !== 'sandstorm' && weather !== 'fire') for (let i = 0; i < 12; i++) { const [x0, y0, a] = WXP[i + 30]; const y = 14 + ((y0 * 0.8 + T * (0.06 + a * 0.05)) % 90), x0b = [78, 138, 190][i % 3], x = x0b + (x0 % 8) - (y - 12) * 0.42 + Math.sin(T / 30 + i) * 2; if ((T + i * 17) % 100 < 70) R(x, y, 1, 1, timeOfDay === 'evening' ? 'rgba(255,200,150,0.7)' : 'rgba(255,250,210,0.7)'); }
  }
  if (stage === 'mountain') {
    // 見本v40:山。雲海の上をゆっくり流れる雲のかたまり、昼は大きな鳥が輪をえがく
    const night = (timeOfDay === 'night' || timeOfDay === 'midnight');
    const cc = night ? 'rgba(90,98,130,0.55)' : timeOfDay === 'evening' ? 'rgba(250,206,180,0.6)' : 'rgba(250,252,255,0.65)';
    for (let i = 0; i < 6; i++) { const w = 26 + (i * 13) % 24, x = ((T * (0.05 + (i % 3) * 0.03) + i * 61) % (W + w)) - w, y = 53 + (i % 3) * 2; R(x + 4, y, w - 8, 1, cc); R(x, y + 1, w, 2, cc); R(x + 3, y + 3, w - 6, 1, cc); }
    if (!night && (weather === 'none' || weather === 'cloudy')) { const t = T / 90, x = 150 + Math.cos(t) * 40, y = 22 + Math.sin(t) * 7, f = ((T >> 4) % 2), c = '#24242c'; R(x - 1, y, 3, 1, c); R(x - 3, y - f, 2, 1, c); R(x + 2, y - f, 2, 1, c); R(x - 5, y + 1 - f * 2, 2, 1, c); R(x + 4, y + 1 - f * 2, 2, 1, c); }
  }
  if (stage === 'castle') {
    // 見本v40:城内。火鉢の大きな炎と舞い上がる火の粉、柱のたいまつ
    for (let i = 0; i < CASTLE_FIRE.length; i++) { const [cx, fy, w] = CASTLE_FIRE[i]; flame(cx - w / 2, fy, w, i * 5 + 2, 1.5); }
    for (let i = 0; i < CASTLE_TORCH.length; i++) {
      const [tx, ty] = CASTLE_TORCH[i], f = ((T >> 2) + i * 3) % 4, h = [5, 6, 5, 4][f], sway = [0, 1, 0, -1][f];
      R(tx - 2, ty - 1, 5, 2, '#c84a20'); R(tx - 1, ty - h + 1, 3, h - 1, '#ff8a30'); R(tx + sway, ty - h - 1, 1, 2, '#ffd060'); R(tx, ty - 3, 1, 2, '#fff4b0');
    }
    for (let i = 0; i < 26; i++) { const [x0, y0, a, z] = WXP[i + 60], [cx, fy] = CASTLE_FIRE[i % 2], ph = (T * (0.35 + z * 0.3) + y0 * 3) % 70; const x = cx + ((x0 % 14) - 7) + Math.sin((T + a * 300) / 12) * 3 + ph * (a - 0.5) * 0.4, y = fy - 4 - ph; if (ph < 60 && ((T + i * 7) % 30) < 24) R(x, y, 1, 1, z > 0.6 ? '#ffd060' : z > 0.3 ? '#ffa030' : '#ff5a18'); }
  }
  if (stage === 'throne') {
    // 燭台の炎(昼も夜も灯っている)
    for (let i = 0; i < THRONE_TORCH.length; i++) {
      const [tx, ty] = THRONE_TORCH[i], f = ((T >> 2) + i * 3) % 4, h = [5, 6, 5, 4][f], sway = [0, 1, 0, -1][f];
      R(tx - 2, ty - 1, 5, 2, '#c84a20'); R(tx - 1, ty - h + 1, 3, h - 1, '#ff8a30'); R(tx + sway, ty - h - 1, 1, 2, '#ffd060'); R(tx, ty - 3, 1, 2, '#fff4b0');
      if (f === 1) R(tx + sway + 1, ty - h - 3, 1, 1, '#ffb040');
    }
    // 光の中を舞うほこり
    const dc = (timeOfDay === 'night' || timeOfDay === 'midnight') ? 'rgba(170,190,240,0.5)' : timeOfDay === 'evening' ? 'rgba(255,200,140,0.6)' : 'rgba(255,245,210,0.6)';
    for (let i = 0; i < 14; i++) { const [x0, y0, a] = WXP[i]; const y = 50 + ((y0 * 0.5 + T * (0.05 + a * 0.05)) % 56), x = 92 + (x0 % 40) - (y - 50) * 0.55 + Math.sin(T / 40 + i) * 3; if ((T + i * 13) % 120 < 90) R(x, y, 1, 1, dc); }
  }
  if (stage === 'desert' && weather !== 'rain' && weather !== 'storm' && weather !== 'snow') {
    // 砂丘の稜線から吹き流される砂
    const c = (timeOfDay === 'night' || timeOfDay === 'midnight') ? 'rgba(150,140,130,0.45)' : 'rgba(240,220,180,0.55)';
    for (let i = 0; i < 24; i++) { const [x0, y0, a] = WXP[i + 20]; const ph = (T * (0.4 + a * 0.3) + i * 17) % 40, x = (x0 + ph * 1.2) % W, y = 60 + (i % 3) * 9 + Math.sin(x / 20) * 2 - ph * 0.15; if (ph < 30) R(x, y, ph < 15 ? 2 : 1, 1, c); }
  }
  if (stage === 'ruin' && (weather === 'rain' || weather === 'storm')) {
    // 倒壊した鉄骨から水滴がしたたる:ふくらむ → 落ちる(だんだん速く) → 下のはり・がれきで小さくはねる
    const c = (timeOfDay === 'night' || timeOfDay === 'midnight') ? 'rgba(160,185,220,0.9)' : 'rgba(215,232,250,0.95)', hi = (timeOfDay === 'night' || timeOfDay === 'midnight') ? '#b8d0f0' : '#ffffff';
    const fast = weather === 'storm' ? 0.7 : 1;
    for (let i = 0; i < RUIN_DRIP.length; i++) {
      const [x, y0, y1] = RUIN_DRIP[i], P = Math.round((34 + (i * 13) % 34) * fast), t = (T + i * 23) % P, grow = Math.round(16 * fast);
      R(x, y0 - 1, 1, 1, c);   // はりの下にたまった水
      if (t < grow) { const big = t > grow * 0.5; R(x, y0, 1, big ? 2 : 1, c); if (big) { R(x - 1, y0 + 1, 3, 1, c); R(x, y0 + 1, 1, 1, hi); } continue; }   // ふくらむ水滴
      const k = t - grow, y = y0 + 2 + 0.09 * k * k;
      if (y < y1 - 1) { const yy = Math.round(y); R(x, yy - 2, 1, 2, 'rgba(215,232,250,0.45)'); R(x, yy, 1, 2, c); R(x, yy + 1, 1, 1, hi); continue; }   // 落ちる(うすい尾を引く)
      const land = k - Math.sqrt((y1 - y0) / 0.09);
      if (land < 6) { const d = Math.ceil(land); const yy = y1 - 1 - (d < 3 ? 2 : d < 5 ? 1 : 0); R(x - 1 - d, yy, 1, 1, hi); R(x + 1 + d, yy, 1, 1, hi); if (d < 2) R(x - 1, y1 - 1, 3, 1, c); }   // はねる
    }
  }
  if (stage === 'outside' && ((timeOfDay === 'night' || timeOfDay === 'midnight') || timeOfDay === 'evening')) {
    // 闘技場（OP）:たいまつの炎
    for (let i = 0; i < OUT_TORCH.length; i++) {
      const [tx, ty] = OUT_TORCH[i], f = ((T >> 2) + i * 3) % 4, big = tx > 200 ? 1 : 0, h = [5, 6, 5, 4][f] + big * 2, sway = [0, 1, 0, -1][f];
      R(tx - 1, ty - 1, 4, 2, '#c84a20'); R(tx, ty - h + 1, 2 + big, h - 1, '#ff8a30'); R(tx + sway + 1, ty - h - 1, 1, 2, '#ffd060'); R(tx + 1, ty - 3, 1, 2, '#fff4b0');
      if (f === 1) R(tx + sway + 1, ty - h - 3, 1, 1, '#ffb040');
    }
  }
  if ((stage === 'building' || stage === 'ruin' || stage === 'outside') && weather === 'fire') for (let i = 0; i < BLD_FIRE.length; i++) { const [x, y, w] = BLD_FIRE[i]; flame(x, y, w || 4, i * 3, 1.6); }
  if ((timeOfDay === 'night' || timeOfDay === 'midnight') && stage === 'arena') {
    if (!WXDEF[weather]) for (const [x, y, s, ph] of STARS) if ((T + ph) % 90 < 6 && (Math.abs(x - 46) > 9 || y > 20)) R(x, y, 1, 1, '#2a3260');
    for (let i = 0; i < TORCH_X.length; i++) {
      const tx = TORCH_X[i], f = ((T >> 2) + i * 3) % 4;
      const h = [5, 6, 5, 4][f], sway = [0, 1, 0, -1][f];
      R(tx - 1, 61 - 1, 5, 2, '#c84a20');
      R(tx, 61 - h + 2, 3, h - 1, '#ff8a30');
      R(tx + sway + 1, 61 - h, 1, 2, '#ffd060');
      R(tx + 1, 59, 1, 2, '#fff4b0');
      if (f === 1) R(tx + sway + 2, 61 - h - 2, 1, 1, '#ffb040');
    }
  }
}
const WXP = [];   // 雨つぶ・雪の粒(位置はコマ数から決める)
(function () { const rw = rng(57); for (let i = 0; i < 150; i++) WXP.push([rw() * W, rw() * 120, rw(), rw()]); })();
// 雷雨の稲光:200コマに1回(ピカッ→少しして小さくもう1回)。返すのは明るさ 0〜1
function boltA() { if (weather !== 'storm') return 0; const c = T % 200; return c < 3 ? 1 : c < 6 ? 0.5 : (c >= 10 && c < 12) ? 0.6 : 0; }
// 背景の上、キャラの下に毎コマ描く天気(雨・雪・砂・花びら・葉・旗)
function drawWeatherFx() {
  if (weather === 'rain' || weather === 'storm') {
    const st = weather === 'storm';
    const ba = boltA();
    if (ba) {
      // 空が光り、稲妻が落ちる(形は1回ごとに変わる)
      ctx.fillStyle = `rgba(220,228,255,${0.45 * ba})`; ctx.fillRect(0, 0, cv.width, 35 * S);
      const rb = rng(((T / 200) | 0) * 7 + 3); let x = 40 + rb() * 176, y = 0;
      while (y < 34) { const nx = x + (rb() * 8 - 4), ny = y + 2 + rb() * 3; for (let k = 0; k <= ny - y; k++) R(x + (nx - x) * k / (ny - y), y + k, 1, 1, '#ffffff'); if (rb() < 0.15) { let bx = nx, by = ny; for (let j = 0; j < 5; j++) { bx += rb() < 0.5 ? 1 : -1; by += 1; R(bx, by, 1, 1, '#c8d8ff'); } } x = nx; y = ny; }
    }
    const c = (timeOfDay === 'night' || timeOfDay === 'midnight') ? 'rgba(150,170,210,0.55)' : 'rgba(200,215,235,0.6)';
    for (let i = 0; i < WXP.length; i++) {
      const [x0, y0, a, z] = WXP[i], sp = (st ? 9 : 7) + z * 4;
      const y0b = (y0 + T * sp) % 124 - 4, x = ((x0 - T * sp * (st ? 0.4 : 0.25)) % W + W) % W;
      const len = z < 0.5 ? 4 : 7;
      for (const oy of OY(124)) { const y = y0b + oy; if (y - len > H) continue; const h1 = len >> 1; R(x, y - h1 + 1, 1, h1, c); R(x + 1, y - len + 1, 1, len - h1, c); }   // 斜めの線を2本の短い線で(軽くするため)
      // 地面に落ちたところで小さくはねる
      if (i % 3 === 0) { const ph = (T + i * 7) % 18; if (ph < 4) { const sx = (i * 37) % W, sy = 86 + (i * 13) % 32; R(sx - 1 - (ph >> 1), sy - (ph < 2 ? 1 : 0), 1, 1, c); R(sx + 1 + (ph >> 1), sy - (ph < 2 ? 1 : 0), 1, 1, c); } }
      if (hudOff && i % 3 === 1) { const ph = (T + i * 7) % 18; if (ph < 4) { const sx = (i * 41) % W, sy = 122 + (i * 17) % 54; R(sx - 1 - (ph >> 1), sy - (ph < 2 ? 1 : 0), 1, 1, c); R(sx + 1 + (ph >> 1), sy - (ph < 2 ? 1 : 0), 1, 1, c); } }   // v1.9.9:窓の下の地面でも
    }
  } else if (weather === 'snow') {
    const c = (timeOfDay === 'night' || timeOfDay === 'midnight') ? '#c8d4f0' : '#ffffff';
    for (let i = 0; i < 70; i++) {
      const [x0, y0, a, z] = WXP[i], sp = 0.35 + z * 0.5;
      const y = (y0 + T * sp) % 124 - 4, x = ((x0 + Math.sin((T + a * 200) / 22) * 4 - T * 0.15) % W + W) % W;
      for (const oy of OY(124)) if (y + oy < H) R(x, y + oy, z > 0.75 ? 2 : 1, z > 0.75 ? 2 : 1, c);
    }
  } else if (weather === 'sandstorm') {
    // 旗が強くはためく(布が波打って横に伸びる)
    if (FLAGCOL) for (let fx = 28; fx < W; fx += 40) {
      const c = FLAGCOL[fx % 80 === 28 ? 0 : 1];
      for (let k = 0; k < 9; k++) {
        const dy = Math.round(Math.sin(T * 0.6 - k * 0.7) * Math.min(k, 5) * 0.3), h = 8 - (k >> 2);
        R(fx + 1 + k, 41 + dy, 1, h, c);
        if (k >= 2 && k <= 4) R(fx + 1 + k, 43 + dy, 1, 3, FLAGCOL[2]);
      }
    }
    const cols = (timeOfDay === 'night' || timeOfDay === 'midnight') ? ['rgba(170,145,110,0.7)', 'rgba(70,55,40,0.6)'] : ['rgba(250,230,180,0.85)', 'rgba(130,90,50,0.6)'];
    // 風のすじ(長くうすい線)
    for (let i = 0; i < 10; i++) { const [x0, y0, a, z] = WXP[i + 100]; const x = (x0 * 2 + T * (10 + z * 6)) % (W + 40) - 40, y = 10 + (y0 % 104); R(x, y, 18 + ((z * 20) | 0), 1, 'rgba(240,215,160,0.3)'); if (hudOff && y < 68) R(x, y + 110, 18 + ((z * 20) | 0), 1, 'rgba(240,215,160,0.3)'); }
    for (let i = 0; i < 100; i++) {
      const [x0, y0, a, z] = WXP[i], sp = 5 + z * 6;
      const x = (x0 + T * sp) % (W + 10) - 10, y = (y0 + Math.sin((T + a * 300) / 9) * 2 + T * 0.3) % 120;
      for (const oy of OY(120)) if (y + oy < H) R(x, y + oy, 2 + ((z * 4) | 0), 1, cols[i & 1]);
    }
  } else if (weather === 'fire') {
    fireFx();
  } else if (weather === 'sakura' || weather === 'leaves') {
    leafFx(0, 60);
  }
}
// 花びら・葉(from〜toの粒)。ひらひら回る(横長→点→縦長)
function leafFx(from, to) {
  const sak = weather === 'sakura';
  const cols = sak ? ['#ffd0dc', '#f8a8c0', '#ffe8ee', '#f090b0'] : ['#d84a20', '#e88a28', '#e8c040', '#a83418'];
  const dim = (timeOfDay === 'night' || timeOfDay === 'midnight') ? 0.6 : 1;
  ctx.globalAlpha = dim;
  for (let i = from; i < to; i++) {
    const [x0, y0, a, z] = WXP[i], sp = (sak ? 0.45 : 0.55) + z * 0.5;
    const y0b = (y0 + T * sp) % 124 - 4, x = ((x0 + Math.sin((T + a * 300) / (sak ? 16 : 24)) * (sak ? 6 : 9) + T * (sak ? 0.5 : 0.2)) % W + W) % W;
    const f = ((T >> 3) + i) % 4, c = cols[i % cols.length];
    for (const oy of OY(124)) {
      const y = y0b + oy; if (y >= H) continue;
      if (sak) { if (f === 0) R(x, y, 2, 1, c); else if (f === 2) R(x, y, 1, 2, c); else R(x, y, 1, 1, c); }
      else { if (f === 0) { R(x, y, 3, 1, c); R(x + 1, y + 1, 1, 1, c); } else if (f === 2) { R(x, y, 1, 3, c); R(x + 1, y + 1, 1, 1, c); } else R(x, y, 2, 2, c); }
    }
  }
  ctx.globalAlpha = 1;
}
// キャラの手前に描く天気(手前のもや・砂・花びら・稲光の白い光)
// 炎上:奥の地面でゆれる炎と、舞い上がる火の粉
const FIRE_SPOT = [[-4, 86, 18], [16, 84, 10], [60, 83, 8], [96, 82, 7], [140, 83, 8], [168, 82, 9], [200, 84, 10], [222, 85, 14], [240, 86, 18]];
function flame(x, y, w, ph, tall = 2.2) {
  // 炎の舌:ゆらゆら横にゆれながら、上へいくほど細く。外から 暗い赤→赤→だいだい→黄→白っぽい芯
  for (let k = 0; k < w; k++) {
    const base = (w / 2 - Math.abs(k - w / 2 + 0.5)) / (w / 2);
    const h = Math.round(base * w * tall * (0.75 + 0.25 * Math.sin((T + ph * 7 + k * 5) / 3.5)) + Math.sin((T * 1.7 + ph * 13 + k * 9) / 5) * 2.5);
    if (h <= 0) continue;
    const sway = Math.round(Math.sin((T + ph * 5) / 6) * Math.min(3, h / 6));
    const col = (f, c) => { const hh = Math.round(h * f); if (hh > 0) R(x + k + Math.round(sway * f), y - hh, 1, hh, c); };
    col(1, '#8a1a10'); col(0.88, '#d8381a'); col(0.66, '#ff7a28'); col(0.42, '#ffc040'); if (h > 6) col(0.2, '#fff0b0');
  }
  if (((T + ph * 17) % 9) < 2) R(x + (ph * 7 % Math.max(1, w)), y - Math.round(w * tall) - 3, 1, 1, '#ffd060');   // ちぎれて飛ぶ炎のかけら
}
function fireFx() {
  FIRE_SPOT.forEach(([x, y, w], i) => flame(x, y, w, i));
  const vh = VH();
  if (hudOff) [[-6, 179, 22], [30, 179, 12], [214, 179, 14], [238, 179, 24]].forEach(([x, y, w], i) => flame(x, y, w, i + 20, 2.6));   // 窓を閉じているときは画面の下の手前にも炎
  for (let i = 0; i < 140; i++) {
    const [x0, y0, a, z] = WXP[i], sp = 0.4 + z * 0.6;
    const y = vh - ((y0 * vh / 120 + T * sp) % (vh + 6)), x = ((x0 + Math.sin((T + a * 300) / 14) * 5 + T * 0.15) % W + W) % W;
    const on = ((T + i * 11) % 40) < 30;
    if (on) R(x, y, z > 0.85 ? 2 : 1, z > 0.85 ? 2 : 1, z > 0.6 ? '#ffd060' : z > 0.3 ? '#ffa030' : '#ff5a18');
  }
}
function drawWeatherFront() {
  if (weather === 'fog') {
    // ゆっくり流れる白いもや(手前の低いところ)
    const fc = (timeOfDay === 'night' || timeOfDay === 'midnight') ? '120,130,150' : '235,238,244';
    for (let i = 0; i < 4; i++) {
      const w = 150 + i * 30, x = ((T * (0.15 + i * 0.07) + i * 90) % (W + w)) - w, y = 70 + i * 11;
      ctx.fillStyle = `rgba(${fc},${0.10 + (i & 1) * 0.04})`;
      R(x + 10, y, w - 20, 3, ctx.fillStyle); R(x, y + 3, w, 6, ctx.fillStyle); R(x + 14, y + 9, w - 28, 3, ctx.fillStyle);
    }
    if (hudOff) for (let i = 4; i < 9; i++) {   // v1.9.9:窓を閉じているときは、窓の下にももや
      const w = 150 + (i - 4) * 30, x = ((T * (0.15 + (i - 4) * 0.06) + i * 70) % (W + w)) - w, y = 70 + i * 11;
      ctx.fillStyle = `rgba(${fc},${0.10 + (i & 1) * 0.04})`;
      R(x + 10, y, w - 20, 3, ctx.fillStyle); R(x, y + 3, w, 6, ctx.fillStyle); R(x + 14, y + 9, w - 28, 3, ctx.fillStyle);
    }
  } else if (weather === 'sandstorm') {
    const c = (timeOfDay === 'night' || timeOfDay === 'midnight') ? 'rgba(110,90,70,0.5)' : 'rgba(225,190,130,0.55)';
    for (let i = 130; i < 150; i++) { const [x0, y0, a, z] = WXP[i]; const x = (x0 + T * (8 + z * 4)) % (W + 10) - 10, y = 60 + (y0 % 58); R(x, y, 4 + ((z * 4) | 0), 1, c); if (hudOff) R(x - 30, y + 58, 4 + ((z * 4) | 0), 1, c); }
    const ph = (T % 160) / 160; ctx.fillStyle = `rgba(200,160,100,${0.10 + 0.08 * Math.sin(ph * Math.PI * 2)})`; ctx.fillRect(0, 0, cv.width, VH() * S);   // 強い風が来るたびに砂っぽくなる
  } else if (weather === 'fire') {
    const ph = Math.sin(T / 11) * 0.5 + Math.sin(T / 5) * 0.3; ctx.fillStyle = `rgba(255,90,24,${0.11 + 0.05 * ph})`; ctx.fillRect(0, 0, cv.width, VH() * S);   // 炎の照り返しがゆらぐ
    const vh = VH(); for (let i = 0; i < 10; i++) { ctx.fillStyle = `rgba(255,${60 + i * 8},20,${(0.06 - i * 0.005) * (1 + 0.3 * ph)})`; ctx.fillRect(0, (vh - 4 - i * 4) * S, cv.width, 4 * S); ctx.fillRect(0, 0, (20 - i * 2) * S, vh * S); ctx.fillRect((W - 20 + i * 2) * S, 0, (20 - i * 2) * S, vh * S); }   // 画面のふちが赤く燃える
  } else if (weather === 'sakura' || weather === 'leaves') {
    leafFx(60, 75);
  } else if (weather === 'storm') {
    const ba = boltA(); if (ba) { ctx.fillStyle = `rgba(255,255,255,${0.35 * ba})`; ctx.fillRect(0, 0, cv.width, VH() * S); }
  }
}
function setTime(mode) { timeOfDay = TOD[mode] ? mode : 'day'; drawBG(); }
function setStage(st) { stage = STAGES.includes(st) ? st : 'arena'; if (INDOOR.includes(stage)) weather = 'none'; drawBG(); }
// v1.9.8:場所・時間帯・天候をまとめて変える(背景を描くのは1回だけ)
function setScene(sc) {
  sc = sc || {};
  stage = STAGES.includes(sc.stage) ? sc.stage : 'arena';
  timeOfDay = TOD[sc.time] ? sc.time : 'day';
  weather = WEATHERS.includes(sc.weather) && !INDOOR.includes(stage) ? sc.weather : 'none';
  drawBG();
}
const TIMES = ['morning', 'day', 'evening', 'night', 'midnight'];
// 設定の名前(画面に出す)
const SCENE_LABELS = {
  stage: { arena: '闘技場', outside: '闘技場（OP）', village: '村', plains: '草原', beach: '砂浜', canyon: '渓谷', desert: '砂漠', forest: '森', mountain: '山', throne: '玉座の間', castle: '城内', courtyard: '城の中庭', wallbridge: '城壁の橋', harbor: '港町', building: '？？？', ruin: '？？？(倒壊)' },
  time: { morning: '朝', day: '昼', evening: '夕方', night: '夜', midnight: '深夜' },
  weather: { none: 'なし', cloudy: '曇り', rain: '雨', storm: '雷雨', snow: '雪', fog: '霧', sandstorm: '砂嵐', sakura: '花吹雪', leaves: '落ち葉', fire: '炎上' },
};
// 設定(random を含む)から、実際に使う背景を決める。天候のランダムは「なし」が出やすい(3回に1回)
function resolveScene(pref, rnd) {
  rnd = rnd || Math.random;
  pref = pref || {};
  const pick = (list) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
  const st = STAGES.includes(pref.stage) ? pref.stage : pref.stage === 'random' ? pick(STAGES) : 'arena';
  const tm = TIMES.includes(pref.time) ? pref.time : pref.time === 'random' ? pick(TIMES) : 'day';
  let wx = WEATHERS.includes(pref.weather) ? pref.weather : 'none';
  if (pref.weather === 'random') wx = rnd() < 1 / 3 ? 'none' : pick(WEATHERS.filter((w) => w !== 'none'));
  if (INDOOR.includes(st)) wx = 'none';   // 屋内は天候なし
  return { stage: st, time: tm, weather: wx };
}
// 設定画面の見本:その背景を小さなキャンバスに描く(今の背景は元に戻す)
function previewScene(sc, canvas) {
  const keep = { stage, time: timeOfDay, weather };
  setScene(sc);
  const c = canvas.getContext('2d'); c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.drawImage(bg, 0, 0, bg.width, 120 * S, 0, 0, canvas.width, canvas.height);   // 見本は窓の上の部分(今までと同じ)
  setScene(keep);
}
function setWeather(w) { weather = WEATHERS.includes(w) && !INDOOR.includes(stage) ? w : 'none'; drawBG(); }

/* ===== キャラ（文字のドット絵をそのまま描く） ===== */
// pose → 絵の名前（無い絵は近いものを使う）
// 走りは run1(右足前)→run2(空中)→run3(左足前)→run4(空中) の4コマ
const POSE_ALIAS = { bash: 'thrust', aim: 'idle', shot: 'idle', kneel: 'crouch', follow: 'swing', ready: 'crouch', plunge: 'thrust', cast: 'idle', raise: 'idle', swing: 'idle', thrust: 'idle' };
function poseOf(sp, p) { while (!sp.frames[p] && POSE_ALIAS[p]) p = POSE_ALIAS[p]; return p; }
const CHARS = {
  allen:   { name: 'アレン', cls: '剣士', wpn: '鉄の剣', hp: 26, st: { hit: 84, dmg: 9, crt: 14 }, range: 30, accent: '#c42a36', tint: '#ff9a9a', skill: '瞬速の連撃', style: 'slash' },
  // 旧剣士(男):v1.9.6 までの見た目と動き。設定「旧剣士(男)」がONのとき剣士(男)のかわりに使う(ガトー指示)
  allen_old: { name: 'アレン', cls: '剣士', wpn: '鉄の剣', hp: 26, st: { hit: 84, dmg: 9, crt: 14 }, range: 30, accent: '#3a64c8', tint: '#7ab0ff', skill: '瞬速の連撃', style: 'slash_old' },
  shizuka: { name: 'シズカ', cls: '剣士', wpn: '細身の剣', hp: 24, st: { hit: 90, dmg: 8, crt: 18 }, range: 32, accent: '#9a50d8', tint: '#d0a0ff', skill: '紫電の五連突き', style: 'thrust' },
  soldier: { name: 'トマス', cls: 'ソルジャー', wpn: '鉄の槍', hp: 27, st: { hit: 80, dmg: 10, crt: 5 }, range: 50, accent: '#4c8c48', tint: '#9ae08a', skill: '天落の槍', style: 'lance' },
  warrior: { name: 'ボルグ', cls: '戦士', wpn: '鉄の斧', hp: 32, st: { hit: 70, dmg: 11, crt: 6 }, range: 38, accent: '#3c9a44', tint: '#e0b080', skill: '大地割り', style: 'axe' },
  archer:  { name: 'ロイド', cls: 'アーチャー', wpn: '鉄の弓', hp: 25, st: { hit: 85, dmg: 9, crt: 6 }, range: 0, accent: '#3e7a3a', tint: '#c8e890', skill: '閃光の一矢', style: 'bow' },
  thief:   { name: 'ジン', cls: 'シーフ', wpn: '鉄のナイフ', hp: 22, st: { hit: 92, dmg: 7, crt: 15 }, range: 26, accent: '#d04040', tint: '#b0b8e0', skill: '影走り', style: 'knife' },
  archer_f: { name: 'フィオ', cls: 'アーチャー', wpn: '鉄の弓', hp: 23, st: { hit: 88, dmg: 8, crt: 7 }, range: 0, accent: '#3e8a3a', tint: '#d8f0a0', skill: '光雨の三矢', style: 'bow' },
  thief_f: { name: 'ミア', cls: 'シーフ', wpn: '鉄のナイフ', hp: 21, st: { hit: 94, dmg: 6, crt: 16 }, range: 26, accent: '#d04040', tint: '#a0e0e8', skill: '影走り', style: 'knife' },
  cleric:  { name: 'セラ', cls: 'クレリック', wpn: 'ライト', hp: 19, st: { hit: 90, dmg: 8, crt: 6 }, range: 0, accent: '#4a6ad8', tint: '#fff4b0', skill: '聖光の十字', style: 'light' },
  priest:  { name: 'オルテ', cls: '神官', wpn: 'ライト', hp: 21, st: { hit: 88, dmg: 8, crt: 5 }, range: 0, accent: '#3a9a6a', tint: '#d8f8c0', skill: '聖光の十字', style: 'light' },
  armor:   { name: 'ガルド', cls: '重歩兵', wpn: '鉄の槍', hp: 30, st: { hit: 75, dmg: 12, crt: 3 }, range: 48, accent: '#3a5ab0', tint: '#c8d4f0', skill: '鉄壁突撃', style: 'armor' },
  bandit:  { name: 'ゴズ', cls: 'バンデット', wpn: '鋼の斧', hp: 31, st: { hit: 68, dmg: 12, crt: 5 }, range: 38, accent: '#c83030', tint: '#f0b080', skill: '大旋風', style: 'bandit' },
  soldier_f: { name: 'ミラ', cls: 'ソルジャー', wpn: '鉄の槍', hp: 25, st: { hit: 85, dmg: 9, crt: 8 }, range: 50, accent: '#3a6ab0', tint: '#a8c8f0', skill: '疾風の連槍', style: 'lance2' },
  mage_m:  { name: 'ユーリ', cls: '魔道士', wpn: 'エルファイアー', hp: 21, st: { hit: 85, dmg: 11, crt: 6 }, range: 0, accent: '#a83a2a', tint: '#ffb080', skill: '焦熱の流星', style: 'fire2' },
  sknight: { name: 'アルド', cls: 'ソードナイト', wpn: '鉄の剣', hp: 28, st: { hit: 82, dmg: 10, crt: 8 }, range: 34, accent: '#c03a3a', tint: '#ffb0a0', skill: '疾風の騎馬斬り', style: 'cav_sword' },
  lknight: { name: 'ハロルド', cls: 'ランスナイト', wpn: '鉄の槍', hp: 29, st: { hit: 80, dmg: 11, crt: 6 }, range: 42, accent: '#3a8a4a', tint: '#b0e8b0', skill: '怒涛の突撃', style: 'cav_lance' },
  aknight: { name: 'ダリオ', cls: 'アクスナイト', wpn: '鉄の斧', hp: 30, st: { hit: 72, dmg: 12, crt: 6 }, range: 34, accent: '#3a5ab0', tint: '#b0c0f0', skill: '黒嵐の大斧', style: 'cav_axe' },
  bknight: { name: 'エルナ', cls: 'ボウナイト', wpn: '鋼の弓', hp: 26, st: { hit: 85, dmg: 10, crt: 6 }, range: 0, accent: '#7a3cb4', tint: '#e0c8ff', skill: '光迅の一矢', style: 'cav_bow' },
  sknight_f: { name: 'ロゼ', cls: 'ソードナイト', wpn: '鉄の剣', hp: 26, st: { hit: 84, dmg: 9, crt: 9 }, range: 34, accent: '#c03a3a', tint: '#ffb0b8', skill: '疾風の騎馬斬り', style: 'cav_sword' },
  lknight_f: { name: 'マリカ', cls: 'ランスナイト', wpn: '鉄の槍', hp: 27, st: { hit: 82, dmg: 10, crt: 7 }, range: 42, accent: '#3a8a4a', tint: '#e8f0a0', skill: '怒涛の突撃', style: 'cav_lance' },
  aknight_f: { name: 'イルゼ', cls: 'アクスナイト', wpn: '鉄の斧', hp: 28, st: { hit: 74, dmg: 11, crt: 7 }, range: 34, accent: '#3a5ab0', tint: '#d0d8f0', skill: '黒嵐の大斧', style: 'cav_axe' },
  bknight_m: { name: 'テオ', cls: 'ボウナイト', wpn: '鋼の弓', hp: 28, st: { hit: 83, dmg: 11, crt: 5 }, range: 0, accent: '#7a3cb4', tint: '#e0c8ff', skill: '光迅の一矢', style: 'cav_bow' },
  ranger:  { name: 'カイ', cls: 'レンジャー', wpn: '鋼の剣', hp: 28, st: { hit: 86, dmg: 11, crt: 10 }, range: 30, accent: '#2e6a64', tint: '#a8e0d8', skill: '烈空斬', style: 'hero' },
  pegasus: { name: 'ルナ', cls: 'ペガサスナイト', wpn: '鉄の槍', hp: 23, st: { hit: 85, dmg: 9, crt: 8 }, range: 36, accent: '#3a9ab0', tint: '#c8f0ff', skill: '天翔ける槍', style: 'fly_lance' },
  dragon:  { name: 'ヴァルド', cls: 'ドラゴンナイト', wpn: '鋼の斧', hp: 32, st: { hit: 72, dmg: 13, crt: 5 }, range: 30, accent: '#b02a2a', tint: '#a8e0a8', skill: '竜墜撃', style: 'fly_axe' },
  dragon_f: { name: 'ベルナ', cls: 'ドラゴンナイト', wpn: '鋼の斧', hp: 30, st: { hit: 74, dmg: 12, crt: 6 }, range: 30, accent: '#b02a2a', tint: '#a8e0a8', skill: '竜墜撃', style: 'fly_axe' },
  cat:     { name: 'リコ', cls: '猫', wpn: '爪', hp: 24, st: { hit: 82, dmg: 3, crt: 0 }, range: 24, accent: '#e0883a', tint: '#ffd0a0', skill: '乱れ爪', style: 'laguz',
             beast: 'cat_b', bst: { hit: 92, dmg: 10, crt: 10 }, brange: 40 },
  tiger:   { name: 'ガロウ', cls: '虎', wpn: '牙', hp: 34, st: { hit: 74, dmg: 4, crt: 0 }, range: 24, accent: '#d8782a', tint: '#ffc080', skill: '猛虎咆哮撃', style: 'laguz',
             beast: 'tiger_b', bst: { hit: 82, dmg: 14, crt: 6 }, brange: 48 },
  cat_m:   { name: 'ノワ', cls: '猫', wpn: '爪', hp: 25, st: { hit: 80, dmg: 3, crt: 0 }, range: 24, accent: '#6a6a8a', tint: '#d0d4f0', skill: '乱れ爪', style: 'laguz', kin: 'cat',
             beast: 'cat_mb', bst: { hit: 90, dmg: 11, crt: 10 }, brange: 40 },
  tiger_f: { name: 'ヤエ', cls: '虎', wpn: '牙', hp: 32, st: { hit: 76, dmg: 4, crt: 0 }, range: 24, accent: '#d8782a', tint: '#ffc080', skill: '猛虎咆哮撃', style: 'laguz', kin: 'tiger',
             beast: 'tiger_fb', bst: { hit: 84, dmg: 13, crt: 6 }, brange: 48 },
  hawk:    { name: 'ソラン', cls: 'タカ', wpn: '爪', hp: 27, st: { hit: 84, dmg: 3, crt: 0 }, range: 24, accent: '#b07a40', tint: '#f0d8a8', skill: '烈風の鉤爪', style: 'laguz',
             beast: 'hawk_b', bst: { hit: 90, dmg: 11, crt: 8 }, brange: 28 },
  crow:    { name: 'ネリ', cls: 'カラス', wpn: 'くちばし', hp: 23, st: { hit: 86, dmg: 3, crt: 0 }, range: 24, accent: '#6a3a8a', tint: '#b0a8d8', skill: '黒羽の嵐', style: 'laguz',
             beast: 'crow_b', bst: { hit: 92, dmg: 9, crt: 12 }, brange: 28 },
  rdragon: { name: 'ドルガ', cls: '赤竜', wpn: 'ブレス', hp: 40, st: { hit: 76, dmg: 4, crt: 0 }, range: 24, accent: '#c0302a', tint: '#ffb0a0', skill: '紅蓮の咆哮', style: 'laguz',
             beast: 'rdragon_b', bst: { hit: 80, dmg: 16, crt: 3 }, brange: 80 },
  hawk_f:  { name: 'セイラ', cls: 'タカ', wpn: '爪', hp: 26, st: { hit: 86, dmg: 3, crt: 0 }, range: 24, accent: '#b07a40', tint: '#e0f0ff', skill: '烈風の鉤爪', style: 'laguz', kin: 'hawk',
             beast: 'hawk_b', bst: { hit: 90, dmg: 11, crt: 8 }, brange: 28 },
  crow_m:  { name: 'ヨル', cls: 'カラス', wpn: 'くちばし', hp: 24, st: { hit: 84, dmg: 3, crt: 0 }, range: 24, accent: '#6a3a8a', tint: '#b0a8d8', skill: '黒羽の嵐', style: 'laguz', kin: 'crow',
             beast: 'crow_b', bst: { hit: 90, dmg: 10, crt: 12 }, brange: 28 },
  rdragon_f: { name: 'カリナ', cls: '赤竜', wpn: 'ブレス', hp: 38, st: { hit: 78, dmg: 4, crt: 0 }, range: 24, accent: '#c0302a', tint: '#ffb0b8', skill: '紅蓮の咆哮', style: 'laguz', kin: 'rdragon',
             beast: 'rdragon_fb', bst: { hit: 82, dmg: 15, crt: 3 }, brange: 80 }, // v1.9.5:化身は薄い赤
  // v2.1.7:獅子(ジフカ。アイクモードのアシュナード戦の援軍)。動きは虎と同じ(kin)、絵は新しく作った獅子
  lion:    { name: 'ジフカ', cls: '獅子', wpn: '爪', hp: 40, st: { hit: 80, dmg: 4, crt: 0 }, range: 24, accent: '#c8964a', tint: '#ffe0a0', skill: '獅子王の牙', style: 'laguz', kin: 'tiger',
             beast: 'lion_b', bst: { hit: 86, dmg: 16, crt: 6 }, brange: 48 },
  // v1.9.0:ロード(アイク)・ワルキューレ・漆黒の騎士・アシュナード
  lord:    { name: 'アイク', cls: 'ロード', wpn: 'ラグネル', hp: 30, st: { hit: 88, dmg: 12, crt: 10 }, range: 34, accent: '#2a4a8a', tint: '#a8c0ff', skill: '蒼天一閃', style: 'ike' }, // v1.9.10:専用の動き(大剣ラグネル)
  lord_sword: { name: 'アイク', cls: 'ロード', wpn: 'リガルソード', hp: 30, st: { hit: 88, dmg: 12, crt: 10 }, range: 34, accent: '#2a4a8a', tint: '#a8c0ff', skill: '蒼天一閃', style: 'ike' }, // v1.9.10:ラグネル以外の剣。v2.0.1:ラグネルと同じ動き(衝撃波だけはラグネルのとき)
  valkyrie: { name: 'ワルキューレ', cls: 'ワルキューレ', wpn: 'ソニックソード', hp: 26, st: { hit: 86, dmg: 10, crt: 8 }, range: 34, accent: '#3a6ab0', tint: '#fff2a8', skill: '疾風の騎馬斬り', style: 'cav_sword' },
  kuro:    { name: '漆黒の騎士', cls: 'ジェネラル', wpn: 'エタルド', hp: 40, st: { hit: 90, dmg: 16, crt: 5 }, range: 36, accent: '#a01820', tint: '#b8a8ff', skill: '闇の大剣', style: 'kuro' },
  ashnard: { name: 'アシュナード', cls: 'ディン国王', wpn: 'グルグラント', hp: 42, st: { hit: 88, dmg: 17, crt: 5 }, range: 38, accent: '#9a1420', tint: '#ffb080', skill: '紅蓮の大剣', style: 'ash' },
  mage:    { name: 'リーネ', cls: '魔道士', wpn: 'ファイアー', hp: 20, st: { hit: 88, dmg: 10, crt: 8 }, range: 0, accent: '#c0402c', tint: '#ffa080', skill: '紅蓮の火柱', style: 'magic' },
};
function makeUnit(id, home, dir) {
  const c = CHARS[id];
  return Object.assign({ pose: 'idle', dy: 0, flash: 0, glow: 0, alpha: 1, ghosts: [] },
    c, { kind: id, base: id, home, x: home, dir, max: c.hp, disp: c.hp, st: Object.assign({}, c.st) });
}
const units = { s: null, a: null };
// 追撃（2回攻撃の2撃目）のモーションがあるキャラ
// ラグズの種類（男女で別のキャラでも、同じ種類なら同じ動き）
const kin = u => CHARS[u.base].kin || u.base;
const FOLLOW = new Set(['pegasus', 'dragon', 'dragon_f', 'sknight', 'sknight_f', 'valkyrie', 'lknight', 'lknight_f', 'aknight', 'aknight_f', 'bknight', 'bknight_m', 'archer', 'archer_f', 'allen', 'allen_old', 'shizuka', 'soldier', 'soldier_f', 'warrior', 'thief', 'thief_f', 'ranger', 'cat', 'cat_m', 'tiger', 'tiger_f', 'hawk', 'hawk_f', 'crow', 'crow_m', 'rdragon', 'rdragon_f', 'lion', 'lord', 'lord_sword', 'kuro', 'ashnard', 'armor']); // v33見本:重歩兵にも追撃
let T = 0;
const GLOW = ['#fff6a0', '#ffc040', '#ff7030'];
function drawSprite(u, x, y, alpha, opt = {}) {
  const sp = SPR[u.kind];
  let pz = opt.pose || u.pose;
  if (pz === 'idle' && sp.frames.fly1) pz = 'fly' + (((T >> 3) & 3) + 1);   // 飛ぶクラスは待機中もはばたく
  const g = sp.frames[poseOf(sp, pz)] || sp.frames.idle; // v2.0.3:コマがないときは待機のコマ(止まらないように)
  const sc = opt.scale || 1, fx = sp.foot[0], fy = sp.foot[1];
  const bob = (opt.pose || u.pose) === 'idle' && !sp.frames.fly1 && (T % 48) >= 24 ? 1 : 0;
  const white = !opt.ghost && u.flash > 0 && (u.flash % 4) < 2;
  const glow = u.glow > 0 ? GLOW[((T / 3) | 0) % 3] : null;
  const tint = opt.tint;
  ctx.globalAlpha = alpha;
  for (let r = 0; r < g.length; r++) {
    const row = g[r];
    for (let i = 0; i < row.length; i++) {
      const c = row[i]; if (c === '.') continue;
      const lx = i - fx, ly = r - fy;
      const ov = u.palOv && u.palOv[u.kind];
      let col = white ? '#ffffff' : (c === 'o' && glow) ? glow : (ov && ov[c]) || sp.pal[c];
      if (tint) col = c === 'o' ? (opt.sil ? tint : '#0c1030') : tint; // v2.1.6:瞬殺のシルエットはふちも黒
      const px = (opt.dir || u.dir) > 0 ? x + lx * sc : x - lx * sc - (sc - 1);   // v1.9.7:opt.dir=分身の向き
      R(px, y + ly * sc + (bob && ly < -12 ? sc : 0), sc, sc, col);
    }
  }
  ctx.globalAlpha = 1;
}
function drawUnit(u, x, alpha, ghost) {
  if (alpha <= 0) return;
  // v1.8.4:浮いている鳥は、待っているあいだ ゆっくり上下(±1ドット)
  const hover = isBird(u) && u.pose === 'idle' && u.dy >= 0 ? Math.round(Math.sin(T / 14)) : 0;
  // 浮いているのが分かるように、地面に小さな影
  if (isBird(u) && !ghost && u.dy >= 0 && (u.land || 0) < groundGap(u.kind, u.pose)) {
    ctx.globalAlpha = 0.28 * alpha;
    R(x - 9, FLOOR - 1, 18, 2, '#1a1208'); R(x - 6, FLOOR - 2, 12, 1, '#1a1208'); R(x - 6, FLOOR + 1, 12, 1, '#1a1208');
    ctx.globalAlpha = 1;
  }
  drawSprite(u, x, FLOOR + u.dy + (u.land || 0) + hover, alpha, lethalFx ? { ghost, tint: SIL, sil: true } : { ghost, tint: ghost ? u.tint : null });
}


/* ===== 好きな色（髪・猫と虎の化身の毛なみ）=====
   ドットは髪を専用の色番号（K=暗い・H=中・h=明るい）で描いているので、表示するときにその色だけ差し替える。
   色は本体 v1.7.5 の「好きな色」10色。どの色も 暗い・中・明るい の3段を手で決めた */
const HAIR_COLORS = {
  赤: ['#5a1010', '#b02a2a', '#e05a4a'], 青: ['#14244a', '#2e5ab0', '#6a9ae8'], 緑: ['#14381e', '#2e8048', '#6ac080'],
  黄: ['#7a5418', '#e0b030', '#fff0a0'], 白: ['#6a6a80', '#d8d8e8', '#ffffff'], 黒: ['#0e0e16', '#2a2a3a', '#55556e'],
  紫: ['#2a1440', '#7040a8', '#a878d8'], 橙: ['#5a2a10', '#d8782a', '#f6b060'], 桃: ['#7a2a4a', '#e07aa8', '#ffc0dc'],
  銀: ['#4a4e5a', '#a8b0bc', '#e8ecf4'],
};
// 髪の色番号 → 段（d=暗い・m=中・l=明るい）。猫は耳・しっぽ・素足の毛も髪と同じ色。虎は黒いしまの K と t は変えない
const HAIR_KEYS = { K: 'd', H: 'm', h: 'l' };
const HAIR_KEYS_BY = {
  cat:   { K: 'd', H: 'm', h: 'l', T: 'm', t: 'd', W: 'm', w: 'd', V: 'd' },
  tiger: { H: 'm', h: 'l', T: 'm' },
  // 兜・フードで髪が隠れるキャラは、かわりに兜・フード・バンダナ・鉢巻の色を変える（ガトー指示 2026-11-23）
  warrior: { N: 'm', n: 'd' }, bandit: { R: 'm', r: 'd' }, mage_m: { N: 'm', n: 'd' }, thief: { N: 'm', n: 'd' },
  // v1.9.0:アーマーは頭だけでなく全身(鎧・腕・脚・靴)の色を変える(ガトー指示)。[段, 段, 割合] は2つの段の間の色
  armor: { U: 'm', u: 'd', v: 'l', I: 'm', i: 'd', e: 'l', k: ['d', '#000000', 0.4], P: ['m', 'd', 0.25], p: ['m', 'd', 0.75], Q: ['d', '#000000', 0.3],
    W: ['m', 'd', 0.5], w: 'd', V: ['d', '#000000', 0.4] },
  // v1.9.7:剣士(男)は髪(黒)ではなく赤いコート(袖も)の色を変える(ガトー指示)
  allen: { B: 'm', b: 'd', L: 'l' },
  // v1.9.7:ソルジャー(男)は兜で髪が隠れたので、兜の羽根飾り(と槍の房)の色を変える
  soldier: { X: 'm', x: 'd' },
  // v1.9.7:アーチャー(男)は髪のかわりに帽子の色を変える(ガトー指示)。女はふつうに髪の色
  archer: { N: 'm', n: 'd' },
  kuro: {}, ashnard: {},   // v1.9.0:ボスは色を変えない
  dragon: { U: 'm', u: 'd', v: 'l' },   // 見本v37:アクスナイトはかぶとを外したので、ふつうに髪の色(K/H/h)
};
function mixHex(a, b, t) {
  const p = x => [1, 3, 5].map(i => parseInt(x.substr(i, 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
// 化身の毛なみ（猫・虎だけ）：1=明るい・2=中・3=暗い・&=いちばん暗い。猫のしま(4)も色に合わせ、虎の黒いしま(4)はそのまま
function furMap(c, kn) {
  const [d, m, l] = HAIR_COLORS[c];
  const o = { 1: l, 2: m, 3: mixHex(m, d, 0.55), '&': mixHex(d, '#000000', 0.35) };
  if (kn === 'cat') o[4] = mixHex(m, d, 0.4);
  return o;
}
function applyColor(u, c) {
  u.colorName = c; u.palOv = {};
  if (!HAIR_COLORS[c]) return;
  const [d, m, l] = HAIR_COLORS[c], R3 = { d, m, l };
  const kn = CHARS[u.base].kin || u.base;
  const keys = HAIR_KEYS_BY[kn] || HAIR_KEYS, pal = SPR[u.base].pal, ov = {};
  const tone = (r) => (Array.isArray(r) ? mixHex(R3[r[0]] || r[0], R3[r[1]] || r[1], r[2]) : R3[r]);
  for (const [k, r] of Object.entries(keys)) if (pal[k]) ov[k] = tone(r);
  u.palOv[u.base] = ov;
  /* 猫・虎の化身の毛なみは今回なし（ガトー指示 2026-11-23）。furMap は試作として残す */
}

/* ===== エフェクト ===== */
const fx = [], texts = [], marks = [];
// v1.9.7:分身(剣士(女)の必殺)。{ u, x, dy, a, pose, dir, tint, fade }。fade のものは少しずつ消える
const clones = [];
let flashA = 0, shake = 0, shakeAmp = 0, hShake = 0, darkA = 0, darkTarget = 0, cut = null;
function addPx(x, y, life, colors, vx = 0, vy = 0, size = 1, grav = 0) { fx.push({ x, y, life, max: life, colors, vx, vy, size, grav }); }
const HOT = ['#ffffff', '#fff2a0', '#ffc040', '#ff7a30', '#c03a20'];
const COOL = ['#ffffff', '#d8f4ff', '#88c8ff', '#4878d8', '#283c90'];
// v1.8.2:倒れたキャラが消えるときのアワ。前はキャラのまん中の細い範囲(横16・高さ34ドット)だけだったのを、
//         キャラの絵の大きさ(騎馬・飛行・化身も)いっぱいに、たくさん出して、ゆらゆら上っていく
const _boxCache = {};
function bodyBox(u) {
  const key = u.kind;
  if (!_boxCache[key]) {
    const sp = SPR[u.kind], g = sp.frames[poseOf(sp, sp.frames.fly1 ? 'fly1' : 'idle')];
    let l = 1e9, r = -1e9, t = 1e9;
    g.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); } });
    _boxCache[key] = l > r ? { l: -8, r: 8, h: 34 } : { l: l - sp.foot[0], r: r - sp.foot[0], h: Math.max(16, sp.foot[1] - t) };
  }
  return _boxCache[key];
}
function koBubbles(d, i) {
  if (d.koHold) return; // v2.1.6:撃破後の会話があるキャラは、会話が終わるまで消えない(vanish で消す)
  const b = bodyBox(d), n = i < 30 ? 3 : 1;
  for (let k = 0; k < n; k++) {
    const ox = b.l + Math.random() * (b.r - b.l), x = d.x + (d.dir < 0 ? -ox : ox);
    const y = FLOOR + d.dy - Math.random() * b.h;
    const big = Math.random() < 0.35;
    fx.push({ x, y, life: 26 + (Math.random() * 18 | 0), max: 44, colors: COOL, vx: (Math.random() - 0.5) * 0.5, vy: -0.25 - Math.random() * 0.35,
      size: big ? 4 : 3, grav: -0.025, bubble: true });
  }
}
const DUST = ['#f0dcb0', '#d8bc88', '#b89a68', '#8c7050'];
const ROCK = ['#a08060', '#a08060', '#806448', '#5e4a36'];

async function slashArc(cx, cy, dir, r, big, a0 = -125, a1 = 45) {
  const steps = 6;
  for (let s = 0; s < steps; s++) {
    const from = a0 + (a1 - a0) * s / steps, to = a0 + (a1 - a0) * (s + 1) / steps;
    const st = to > from ? 3 : -3;
    for (let a = from; st > 0 ? a < to : a > to; a += st) {
      const rad = a * Math.PI / 180;
      for (let k = 0; k < (big ? 4 : 3); k++) addPx(cx + dir * Math.cos(rad) * (r - k), cy + Math.sin(rad) * (r - k), 10 + k * 2, big ? HOT : COOL);
    }
    await frame();
  }
}
// 斧の振り下ろしの軌跡（上から前下へ）
async function chopArc(cx, cy, dir, r, big) {
  const a0 = -150, a1 = 30, steps = 4;
  for (let s = 0; s < steps; s++) {
    const from = a0 + (a1 - a0) * s / steps, to = a0 + (a1 - a0) * (s + 1) / steps;
    for (let a = from; a < to; a += 2.5) {
      const rad = a * Math.PI / 180;
      for (let k = 0; k < (big ? 6 : 4); k++) addPx(cx + dir * Math.cos(rad) * (r - k), cy + Math.sin(rad) * (r - k), 9 + k * 2, big ? HOT : ['#ffffff', '#fff0d0', '#e8c890', '#b08850']);
    }
    await frame();
  }
}
function spark(x, y, big) {
  const n = big ? 18 : 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, sp = (big ? 2.6 : 1.6) * (0.7 + Math.random() * 0.5);
    addPx(x, y, big ? 16 : 11, HOT, Math.cos(a) * sp, Math.sin(a) * sp, big ? 2 : 1);
  }
  for (let i = 0; i < 6; i++) addPx(x + (Math.random() * 6 - 3), y + (Math.random() * 6 - 3), 8, HOT, 0, 0, 2);
}
function dust(x, n, spread) {
  for (let i = 0; i < n; i++) {
    const s = Math.random() < 0.5 ? -1 : 1;
    addPx(x + s * Math.random() * 4, FLOOR - 1 - Math.random() * 3, 18 + (Math.random() * 10 | 0), DUST, s * (0.5 + Math.random() * spread), -Math.random() * 0.8, 2);
  }
}
function rocks(x, n) {
  for (let i = 0; i < n; i++) {
    const s = Math.random() < 0.5 ? -1 : 1;
    addPx(x + s * Math.random() * 10, FLOOR - 2, 30, ROCK, s * (0.6 + Math.random() * 2.2), -(2.2 + Math.random() * 2.6), 2, 0.28);
  }
}
function popText(str, x, y, color, size = 11) { texts.push({ str, x, y, color, size, life: 46, t: 0 }); }

/* ===== コルーチン ===== */
let waiters = [];
const frame = () => fast ? (update(), Promise.resolve()) : new Promise(r => waiters.push(r));
async function wait(n) { for (let i = 0; i < n; i++) await frame(); }

function update() {
  T++;
  for (const u of Object.values(units)) {
    if (u.flash > 0) u.flash--;
    if (u.glow > 0) { u.glow--; if (T % 2 === 0) addPx(u.x + (Math.random() * 24 - 12), FLOOR + u.dy - 2 - Math.random() * 30, 14, HOT, 0, -0.8); }
    // HPの数字：減るたびに一瞬大きくなって赤くなる（減っているあいだは赤のまま、止まると白へ戻る）
    if (u.hpPop > 0) u.hpPop--;
    if (u.disp > u.hp && u.hpFast) { u.hpRed = 16; u.disp = Math.max(u.hp, u.disp - Math.max(1, Math.ceil((u.disp - u.hp) / 5))); u.hpPop = 8; if (u.disp === u.hp) u.hpFast = false; }
    // v1.8.2:ふつうの減り方を少し速く(3コマに1 → 2コマに1。差が大きいときは1コマに1)。数字もバーも同じ u.disp なのでそろって減る
    else if (u.disp > u.hp) { u.hpRed = 16; if (T % 2 === 0 || u.disp - u.hp > 12) { u.disp--; u.hpPop = u.hpPop > 0 ? 5 : 8; } }
    else if (u.hpRed > 0) u.hpRed--;
    u.ghosts.forEach(g => g.a -= 0.05); u.ghosts = u.ghosts.filter(g => g.a > 0);
    if (u === units.s) { for (const c of clones) if (c.fade) c.a -= 0.06; for (let i = clones.length - 1; i >= 0; i--) if (clones[i].a <= 0) clones.splice(i, 1); }
    landStep(u);
    if (u.pose !== u._lp) { u.prevPose = u._lp; u._lp = u.pose; }        // ひとつ前のポーズ（奥義の連撃で使う）
    if (u.sleep > 0) { u.sleep--; if (u.sleep % 18 === 0) popText('Z', u.x + 8 - (u.sleep % 36 ? 0 : 4), FLOOR + u.dy - 40, '#c8d8ff', 8); }
  }
  if (ougiBg) ougiBg.t++;
  for (let i = frameTimers.length - 1; i >= 0; i--) if (--frameTimers[i].n <= 0) { const f = frameTimers[i].f; frameTimers.splice(i, 1); f(); }
  for (const p of fx) {
    p.x += p.vx; p.y += p.vy; p.vy += p.grav;
    if (p.grav) { if (p.y > FLOOR) { p.y = FLOOR; p.vy *= -0.3; p.vx *= 0.5; } }
    else { p.vx *= 0.9; p.vy *= 0.9; }
    p.life--;
  }
  for (let i = fx.length - 1; i >= 0; i--) if (fx[i].life <= 0) fx.splice(i, 1);
  for (const t of texts) { t.t++; t.life--; }
  if (lethalFx) { lethalFx.t++; if (lethalFx.word) lethalFx.word++; }
  for (let i = texts.length - 1; i >= 0; i--) if (texts[i].life <= 0) texts.splice(i, 1);
  for (const m of marks) m.life--;
  for (let i = marks.length - 1; i >= 0; i--) if (marks[i].life <= 0) marks.splice(i, 1);
  if (flashA > 0) flashA = Math.max(0, flashA - 0.1);
  darkA += (darkTarget - darkA) * 0.15;
  if (shake > 0) shake--;
  if (hShake > 0) hShake--;
  if (cut) cut.t++;
}

function draw() {
  camX = shake > 0 ? ((shake % 2) ? 1 : -1) * shakeAmp : 0;
  camY = shake > 0 ? ((shake % 4) < 2 ? 1 : 0) * Math.ceil(shakeAmp / 2) : 0;
  // 必殺を受けた瞬間：画面を横だけに大きく揺らす（だんだん小さく）
  if (hShake > 0) { camX = ((hShake % 4) < 2 ? 1 : -1) * Math.ceil(6 * hShake / 16); camY = 0; }
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(bg, camX * S, camY * S);
  if (!ougiBg) { drawBGFx(); drawWeatherFx(); }
  if (darkA > 0.01) { ctx.fillStyle = `rgba(10,6,30,${darkA})`; ctx.fillRect(0, 0, cv.width, VH() * S); }
  if (ougiBg) drawOugiBg();
  if (lethalFx) drawLethalBg(); // v2.1.6:瞬殺の赤い背景
  if (darkA > 0.3 && !ougiBg) for (let i = 0; i < 14; i++) R(((i * 53 + T * 11) % W), (i * 37 + T * 5) % 116, 10 + (i % 3) * 6, 1, 'rgba(255,230,150,0.35)');
  // 地割れ・斬撃の跡
  for (const m of marks) {
    ctx.globalAlpha = Math.min(1, m.life / 20);
    if (m.k === 'crack') for (const [x, y, c] of m.px) R(x, y, 1, 1, c);
    if (m.k === 'x' || m.k === 'blood') for (const [x, y, c] of m.px) R(x, y, 1, 1, c);
    ctx.globalAlpha = 1;
  }
  for (const u of Object.values(units)) for (const g of u.ghosts) drawSprite(u, g.x, FLOOR + g.dy, g.a * u.alpha, { ghost: true, pose: g.pose, tint: lethalFx ? SIL : u.tint, sil: !!lethalFx, dir: g.dir });
  for (const c of clones) drawSprite(c.u, c.x, FLOOR + c.dy, c.a, { ghost: true, pose: c.pose, dir: c.dir, tint: lethalFx ? SIL : c.tint || null, sil: !!lethalFx });
  const order = Object.values(units).sort((a, b) => (a.front ? 1 : 0) - (b.front ? 1 : 0));
  for (const u of order) if (u.mcircle && u.alpha > 0) { u.mcircle.t++; drawMageCircle(u); } // v31見本
  for (const u of order) {
    // v2.1.7:変身後のアシュナードを倒した:乗り手だけ消え、竜(ラジャイオン)は倒れて残る(ashFall)
    if (u.ashFall) {
      const f = u.ashFall;
      drawSprite(u, u.x, FLOOR + f.dy, 1, { pose: f.pose });
      if (f.rider > 0) drawSprite(u, u.x, FLOOR + f.dy, f.rider, { pose: 'hurt' });
      continue;
    }
    drawUnit(u, u.x, u.koHold && u.hp <= 0 ? 1 : u.alpha); // v2.1.6:koHold は倒れても残す
  }
  for (const u of order) if (u.fbook && u.alpha > 0) drawFloatBook(u);
  if (!ougiBg) { drawStageFront(); drawWeatherFront(); }
  for (const f of projs) f();
  for (const p of fx) {
    const k = Math.min(p.colors.length - 1, Math.floor((1 - p.life / p.max) * p.colors.length));
    if (p.bubble) {
      // アワ:ふちだけの丸(角を抜いた四角)+光るところ
      const x = Math.round(p.x + Math.sin((p.life + p.y) * 0.3) * 0.8), y = Math.round(p.y), s = p.size, c = p.colors[k];
      ctx.globalAlpha = Math.min(1, p.life / 10);
      R(x + 1, y, s - 2, 1, c); R(x + 1, y + s - 1, s - 2, 1, c); R(x, y + 1, 1, s - 2, c); R(x + s - 1, y + 1, 1, s - 2, c); R(x + 1, y + 1, 1, 1, '#ffffff');
      ctx.globalAlpha = 1;
      continue;
    }
    R(p.x, p.y, p.size, p.size, p.colors[k]);
  }
  camX = 0; camY = 0;
  if (!cut) for (const u of Object.values(units)) { drawBonus(u); } // v1.8.3:補正の表示(v1.9.5:状態異常は頭の上ではなく、パネルのすぐ上 drawAilBar)
  if (cut) drawCutIn();
  if (!hudOff) drawHUD();   // v1.9.9:情報ウィンドウを閉じているときは描かない(隠れていた背景が見える)
  for (const t of texts) {
    const rise = Math.min(t.t, 10), bounce = t.t < 6 ? -Math.round(Math.sin(t.t / 6 * Math.PI) * 3) : 0;
    ctx.globalAlpha = t.life < 10 ? t.life / 10 : 1;
    ctx.font = `bold ${t.size * S}px "Arial Black","Hiragino Kaku Gothic ProN","Meiryo",sans-serif`;
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = S * 2; ctx.strokeStyle = '#180c10';
    const x = t.x * S, y = (t.y - rise + bounce) * S;
    ctx.strokeText(t.str, x, y); ctx.fillStyle = t.color; ctx.fillText(t.str, x, y);
    ctx.globalAlpha = 1;
  }
  if (lethalFx && lethalFx.word) drawLethalWord(); // v2.1.6:瞬殺の文字
  if (flashA > 0) { ctx.fillStyle = `rgba(255,255,255,${flashA})`; ctx.fillRect(0, 0, cv.width, cv.height); }
}

/* ----- 必殺のカットイン：帯がすべり込み、キャラを2倍で大きく見せる ----- */
function drawCutIn() {
  const u = cut.u, t = cut.t, n = cut.len;
  const open = Math.min(1, t / 6), close = t > n - 6 ? (n - t) / 6 : 1;
  const h = Math.round(44 * Math.min(open, close));
  if (h <= 0) return;
  const y0 = 58 - (h >> 1);
  R(0, y0, W, h, cut.bg || '#0a0c24');
  R(0, y0, W, 1, '#e8c86a'); R(0, y0 + h - 1, W, 1, '#e8c86a');
  // 流れる線（攻撃側の向きと逆へ流れる）
  for (let i = 0; i < 18; i++) {
    const yy = y0 + 2 + ((i * 7) % Math.max(1, h - 4));
    const xx = ((i * 41 - t * 9 * u.dir) % (W + 40) + W + 40) % (W + 40) - 20;
    R(xx, yy, 8 + (i % 4) * 5, 1, i % 3 ? (cut.band || '#2a3a80') : (cut.accent || u.accent));
  }
  // キャラ（2倍・上半身）
  ctx.save();
  ctx.beginPath(); ctx.rect(0, (y0 + 1) * S, W * S, (h - 2) * S); ctx.clip();
  const slide = Math.max(0, 14 - t) * 6;
  const cx = (u.dir > 0 ? 70 - slide : 186 + slide) + (SPR[u.kind].cutx || 0) * u.dir;
  const saveDir = u.dir, saveFlash = u.flash; u.flash = 0;
  drawSprite(u, cx, 58 + 52 + (SPR[u.kind].cut || 0) * 2, 1, { scale: 2, pose: cut.pose });
  u.dir = saveDir; u.flash = saveFlash;
  ctx.restore();
  // 技名
  if (t > 8 && h > 30) {
    ctx.font = `bold ${13 * S}px "Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif`;
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = S * 2; ctx.strokeStyle = '#180c10';
    const tx = (u.dir > 0 ? 170 : 86) * S, ty = 56 * S;
    const title = cut.title || u.skill, sub = cut.sub || '必殺の一撃';
    ctx.strokeText(title, tx, ty); ctx.fillStyle = cut.color || '#ffe070'; ctx.fillText(title, tx, ty);
    ctx.font = `bold ${7 * S}px "Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif`;
    ctx.strokeText(sub, tx, ty + 12 * S); ctx.fillStyle = '#ffffff'; ctx.fillText(sub, tx, ty + 12 * S);
  }
}

/* ----- 下部パネル ----- */
function txt(str, x, y, size, color, align = 'left', maxW) {
  ctx.font = `bold ${size * S}px "Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = '#05060f';
  const mw = maxW ? maxW * S : undefined;
  ctx.fillText(str, x * S + S, y * S + S, mw);
  ctx.fillStyle = color; ctx.fillText(str, x * S, y * S, mw);
}
const HP_ROW = 40, HP_ROWS_MAX = 3; // v1.9.1:HPバー1本の目盛りの数・本数の上限
// v1.9.1:HPバーの形。per = 1目盛りのHP、ticks = 目盛りの数、rows = 本数
function hpLayout(max) {
  const per = Math.max(1, Math.ceil(max / (HP_ROW * HP_ROWS_MAX))), ticks = Math.ceil(max / per);
  return { per, ticks, rows: Math.ceil(ticks / HP_ROW) };
}
function panel(u, x0) {
  // v1.8.1:パネルを10ドット高くして、クラス/武器の下にスキルを出す(HPの行は下へ)
  const PB = H - 1;
  if (frameStyle === 'gold') goldFrame(x0);
  else {
  R(x0, 120, 128, H - 120, '#0e1636');
  R(x0, 120, 128, 1, '#d8cca0'); R(x0, PB, 128, 1, '#d8cca0'); R(x0, 120, 1, H - 120, '#d8cca0'); R(x0 + 127, 120, 1, H - 120, '#d8cca0');
  R(x0 + 2, 122, 124, 1, u.accent); R(x0 + 2, PB - 2, 124, 1, u.accent);
  }
  txt(u.name, x0 + 6, 132, 8, '#ffffff', 'left', 84);
  elemChips(u, x0, 132); // v1.8.4
  txt(`${u.cls}／${u.wpn}`, x0 + 6, 142, 6, '#b8c4ff', 'left', 84);
  const two = skillRows(u, x0); // v1.9.3:スキルが多いときは ATK・HIT・CRT の列にはみ出さないように(小さく・2行に)
  const hy = 170;
  txt('HP', x0 + 6, hy, 7, '#f0d060');
  const pop = u.hpPop > 0 ? u.hpPop : 0, red = (u.hpRed || 0) / 16;
  txt(String(Math.max(0, u.disp)), x0 + 23, hy + Math.round(pop * 0.25), 9 + pop * 0.5, red > 0 ? mixHex('#ffffff', '#ff3a30', Math.min(1, red * 1.5)) : '#ffffff', 'center');
  const gx = x0 + 32, gy = hy - 7;
  // v1.8.0:HPが60より多いときは、1目盛りを2以上にして2段に収める
  // v1.9.1:原作どおり、バー1本 = HP40(1目盛り = HP1)。40を超える分は下に2本目・3本目(120まで)。それより多いときだけ1目盛りを2以上に
  const ROW = HP_ROW, { per, ticks } = hpLayout(u.max);
  const dispT = Math.ceil(u.disp / per), hpT = Math.ceil(u.hp / per);
  for (let i = 0; i < ticks; i++) {
    const on = i < dispT, lost = i >= hpT && i < dispT;
    // 光沢のある淡い緑：上の1ドットは白に近いハイライト、まん中は淡い緑、下は少し濃い緑（減った分は赤、空は暗い色）
    const bx = gx + (i % ROW) * 2, by = gy + ((i / ROW) | 0) * 4;
    const c3 = on ? (lost ? ['#ffb0a0', '#ff6050', '#c03a30'] : ['#f0fff4', '#a8f0c0', '#62c88a']) : ['#2e2826', '#3a2a28', '#3a2a28'];
    for (let k = 0; k < 3; k++) R(bx, by + k, 1, 1, c3[k]);
    // すき間も少し暗い同じ色でうめて、1本のつやのあるバーに見せる（目盛りの線は濃い緑で見えるように）
    const nxt = i + 1 < ticks && (i % ROW) < ROW - 1, on2 = i + 1 < dispT, lost2 = i + 1 >= hpT && i + 1 < dispT;
    if (nxt) { const g3 = on && on2 ? (lost || lost2 ? ['#d87060', '#b83228', '#7a1a14'] : ['#a8d8b4', '#4ea870', '#2e7a4e']) : ['#241e1e', '#2e2424', '#2e2424'];
      for (let k = 0; k < 3; k++) R(bx + 1, by + k, 1, 1, g3[k]); }
  }
  // 威力・命中・必殺は英大文字3文字で（ATK・HIT・CRT）。v1.8.1:2回以上攻撃できるときは ATK の数字の左に「×2」など
  [['ATK', u.st.dmg], ['HIT', u.st.hit], ['CRT', u.st.crt]].forEach(([k, v], i) => {
    txt(k, x0 + 94, 133 + i * 11, 6, '#9ab0e8');
    // v1.8.4:特効のときは ATK の数字を、光沢のある緑(能力値が上限のときの数字の色)に
    if (i === 0 && u.st.eff) effText(String(v), x0 + 123, 133, 6);
    else txt(String(v), x0 + 123, 133 + i * 11, 6, '#ffffff', 'right');
  });
  if (u.st.times > 1) txt(`×${u.st.times}`, x0 + 93, 133, 6, u.st.times >= 4 ? '#60e890' : '#ffd040', 'right'); // v1.9.3:×4 は緑
  gaugeBar(u, x0, two); // v1.8.3
}
// v2.0.7:金の飾り枠(オリジナル)。地は1Pが濃い青・2Pが濃い赤の、ひし形の織り模様。
//   枠は金の2本線(明るい線・暗い線)、四すみに渦巻きの飾り、上と下のまん中に小さなひし形の飾り。中の文字の位置は今までの枠と同じ
const GOLD = { hi: '#fff0a8', mid: '#e0b040', lo: '#8a5a14', dark: '#2a1804' };
function goldFrame(x0) {
  const y0 = 120, w = 128, h = H - 120, red = x0 >= 128;
  const base = red ? '#3a0c14' : '#0c1640', lite = red ? '#4e1420' : '#16225a', dot = red ? '#6a2030' : '#24347a';
  R(x0, y0, w, h, base);
  // ひし形の織り模様(8ドットごと)
  for (let y = y0 + 3; y < y0 + h - 3; y++) for (let x = x0 + 3; x < x0 + w - 3; x += 1) {
    const a = (x - x0) % 8, b = (y - y0) % 8, d = Math.abs(a - 4) + Math.abs(b - 4);
    if (d === 4) R(x, y, 1, 1, lite); else if (d === 0) R(x, y, 1, 1, dot);
  }
  // 内がわを少し暗く(文字を読みやすく)
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect((x0 + 4 + camX) * S, (y0 + 4 + camY) * S, (w - 8) * S, (h - 8) * S);
  // 金の枠(外:暗い縁 → 明るい線 → 金 → 暗い金)
  const box = (i, c) => { R(x0 + i, y0 + i, w - i * 2, 1, c); R(x0 + i, y0 + h - 1 - i, w - i * 2, 1, c); R(x0 + i, y0 + i, 1, h - i * 2, c); R(x0 + w - 1 - i, y0 + i, 1, h - i * 2, c); };
  box(0, GOLD.dark); box(1, GOLD.hi); box(2, GOLD.mid); box(3, GOLD.lo);
  // 四すみの渦巻き(5×5)
  const SCROLL = ['.###.', '#...#', '#.##.', '#.#..', '.#...'];
  const corner = (cx, cy, fx, fy) => SCROLL.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '#') return;
    const px = cx + (fx ? 4 - i : i), py = cy + (fy ? 4 - j : j);
    R(px, py, 1, 1, j === 0 || i === 0 ? GOLD.hi : GOLD.mid);
  }));
  corner(x0 + 2, y0 + 2, false, false); corner(x0 + w - 7, y0 + 2, true, false);
  corner(x0 + 2, y0 + h - 7, false, true); corner(x0 + w - 7, y0 + h - 7, true, true);
  // 上と下のまん中のひし形
  const gem = (cx, cy) => { R(cx - 1, cy - 2, 3, 1, GOLD.hi); R(cx - 2, cy - 1, 5, 1, GOLD.mid); R(cx - 3, cy, 7, 1, GOLD.mid); R(cx - 2, cy + 1, 5, 1, GOLD.lo); R(cx - 1, cy + 2, 3, 1, GOLD.lo); R(cx, cy - 1, 1, 2, red ? '#ff6070' : '#70a0ff'); };
  gem(x0 + w / 2, y0 + 1); gem(x0 + w / 2, y0 + h - 2);
}
// v1.9.3:パネルのスキルの行。左の欄(幅86ドット。右は ATK・HIT・CRT の列)に収める。
//   1行に入るならそのまま → 字を小さくして1行 → 小さい字で2行(左右の長さがそろうように分ける)。2行なら true
const SKILL_W = 86;
function textW(str, size) {
  ctx.font = `bold ${size * S}px "Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif`;
  return ctx.measureText(str).width / S;
}
function skillRows(u, x0) {
  const list = u.skills || [];
  if (!list.length) return false;
  const one = list.join('・'), col = '#ffe08a';
  if (textW(one, 6) <= SKILL_W) { txt(one, x0 + 6, 151, 6, col); return false; }
  if (textW(one, 5) <= SKILL_W) { txt(one, x0 + 6, 150, 5, col); return false; }
  if (list.length === 1) { txt(one, x0 + 6, 150, 5, col, 'left', SKILL_W); return false; }
  let best = 1, bestW = Infinity;
  for (let k = 1; k < list.length; k++) {
    const w = Math.max(textW(list.slice(0, k).join('・'), 5), textW(list.slice(k).join('・'), 5));
    if (w < bestW) { bestW = w; best = k; }
  }
  txt(list.slice(0, best).join('・'), x0 + 6, 148, 5, col, 'left', SKILL_W);
  txt(list.slice(best).join('・'), x0 + 6, 154, 5, col, 'left', SKILL_W);
  return true;
}
// v1.8.4:特効の ATK の数字。上が白っぽく下が濃い緑のグラデーション(つや)+ 緑の光
function effText(str, x, y, size) {
  ctx.font = `bold ${size * S}px "Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#05060f'; ctx.fillText(str, x * S + S, y * S + S);
  const g = ctx.createLinearGradient(0, (y - size) * S, 0, y * S);
  g.addColorStop(0, '#f4ffd8'); g.addColorStop(0.45, '#c6f24a'); g.addColorStop(1, '#7cc22a');
  ctx.save();
  ctx.shadowColor = 'rgba(198, 242, 74, ' + (0.55 + 0.35 * Math.sin(T / 8)) + ')'; ctx.shadowBlur = 4 * S;
  ctx.fillStyle = g; ctx.fillText(str, x * S, y * S);
  ctx.restore();
}
// v1.8.4:属性(ガトー指示「属性と補正を表記」)。パネルの名前の右に、属性の色の小さな札(受け継いだ属性も並べる)
const ELEM_COL = { 炎: ['#d9452f', '#fff'], 水: ['#2f6fd9', '#fff'], 風: ['#2fa36a', '#fff'], 雷: ['#d9b32f', '#222'], 光: ['#f3edd0', '#6b5a12'], 闇: ['#4b2a6e', '#fff'], 天: ['#5aa0e8', '#fff'], 地: ['#8a6a3a', '#fff'] };
function elemChips(u, x0, y) {
  if (!u.elems || !u.elems.length) return;
  ctx.font = `bold ${8 * S}px "Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif`;
  let x = x0 + 6 + Math.min(84, Math.ceil(ctx.measureText(u.name).width / S)) + 3;
  for (const e of u.elems) {
    if (x + 9 > x0 + 92) break;
    const [bg, fg] = ELEM_COL[e];
    R(x + 1, y - 7, 7, 9, bg); R(x, y - 6, 9, 7, bg);
    // v1.8.5:字が札の下にずれていた(下ぞろえで書いていた)。札のまん中に字のまん中をそろえる
    elemTxt(e, x + 4.5, y - 2.5, fg);
    // v1.9.3:属性の補正が無効のときは、札を暗くして赤い斜線
    if (u.elemOff) {
      ctx.save(); ctx.globalAlpha = 0.55; R(x, y - 7, 9, 9, '#05060f'); ctx.restore();
      for (let k = 0; k < 9; k++) R(x + k, y + 1 - k, 1, 1, '#ff5a4a');
    }
    x += 11;
  }
}
function elemTxt(str, cx, cy, color) {
  ctx.save();
  ctx.font = `bold ${6 * S}px "Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // 字の実際の高さで、上下のまん中を合わせる(フォントによる差をなくす)
  const m = ctx.measureText(str);
  const dy = (m.actualBoundingBoxAscent != null && m.actualBoundingBoxDescent != null) ? (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 : 0;
  ctx.textBaseline = 'alphabetic';
  const by = cy * S + (dy || 3 * S * 0.8);
  ctx.fillStyle = color; ctx.fillText(str, cx * S, by);
  ctx.restore();
}
function drawHUD() { panel(units.s, 0); panel(units.a, 128); drawAilBar(units.s, 0); drawAilBar(units.a, 128); }
// v1.9.5:状態異常は、情報の窓(パネル)のすぐ上に、状態異常の色の札と名前で出す(ガトー指示)。
//   前の頭の上のマーク(v1.9.3)の代わり。名前が入りきらないときは1文字(毒・炎・眠など)にする
const AIL_FULL = { 毒: 'ポイズン' };
function drawAilBar(u, x0) {
  if (!u || !u.ail || !u.ail.length) return;
  const names = u.ail.map((n) => AIL_FULL[n] || n);
  const ms = ailmentMarks(u.ail);
  const gap = 2, padX = 3, size = 6, maxW = 124;
  let short = names.reduce((a, n) => a + textW(n, size) + padX * 2 + gap, 0) > maxW;
  let x = x0 + 2;
  const y = 111;
  names.forEach((n, i) => {
    const [k, bg, hi] = ms[i];
    const label = short ? k : n;
    const w = Math.ceil(textW(label, size)) + padX * 2;
    if (x + w > x0 + 126) return;
    R(x + 1, y - 1, w - 2, 1, '#0a0a18'); R(x + 1, y + 8, w - 2, 1, '#0a0a18'); R(x - 1, y + 1, 1, 6, '#0a0a18'); R(x + w, y + 1, 1, 6, '#0a0a18');
    R(x + 1, y, w - 2, 8, bg); R(x, y + 1, w, 6, bg); R(x + 1, y, w - 2, 1, hi);
    elemTxtSize(label, x + w / 2, y + 4.5, '#ffffff', size);
    x += w + gap;
  });
}
function elemTxtSize(str, cx, cy, color, size) {
  ctx.save();
  ctx.font = `bold ${size * S}px "Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif`;
  ctx.textAlign = 'center';
  const m = ctx.measureText(str);
  const dy = (m.actualBoundingBoxAscent != null && m.actualBoundingBoxDescent != null) ? (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 : 0;
  ctx.fillStyle = '#05060f'; ctx.fillText(str, cx * S + S * 0.6, cy * S + (dy || 3 * S * 0.8) + S * 0.6);
  ctx.fillStyle = color; ctx.fillText(str, cx * S, cy * S + (dy || 3 * S * 0.8));
  ctx.restore();
}
// v1.8.3:化身ゲージ(ラグズだけ)。スキルの行とHPの行のあいだに、20目盛りのバー。
//   たまっていく間は橙、化身中は赤(化身中はだんだん減る)。いっぱいのときは少し光る
function gaugeBar(u, x0, low = false) {
  const g = u.gauge;
  if (!g) return;
  const y = low ? 157 : 154, n = Math.max(1, g.max || 20), v = Math.max(0, Math.min(n, g.v)); // v1.9.3:スキルが2行のときは3ドット下へ
  txt(g.on ? '化身中' : '化身', x0 + 6, y + 4, 5, g.on ? '#ff9a80' : '#ffc870');
  const bx = x0 + (g.on ? 26 : 20), full = v >= n && !g.on && (T % 20) < 10;
  for (let i = 0; i < n; i++) {
    const on = i < v;
    const c3 = on ? (g.on ? ['#ffd0c0', '#ff6a48', '#b83020'] : full ? ['#ffffff', '#fff0a0', '#ffc040'] : ['#fff0b0', '#ffb030', '#c07010']) : ['#2e2826', '#3a2a28', '#3a2a28'];
    for (let k = 0; k < 3; k++) R(bx + i * 3, y + k, 2, 1, c3[k]);
  }
}
// v1.9.3:状態異常をマークで表示(ガトー指示)。かかっているあいだ、キャラの頭の上に色つきの小さな札を並べる
//   毒(ポイズン)=紫、炎(燃焼)=橙、眠(睡眠)=青、麻(麻痺)=黄、混(混乱)=桃、沈(沈黙)=灰
const AIL_MARK = {
  ポイズン: ['毒', '#8a3cc8', '#e8c8ff'], 毒: ['毒', '#8a3cc8', '#e8c8ff'], 燃焼: ['炎', '#e0601c', '#ffe0b0'],
  睡眠: ['眠', '#3a62d0', '#d0e0ff'], 麻痺: ['麻', '#c8a010', '#fff6b0'], 混乱: ['混', '#d04a90', '#ffd0ea'], 沈黙: ['沈', '#5a6070', '#e0e4ec'],
};
function ailmentMarks(list) {
  // v2.0.7:精神攻撃のカウンター(「精神3」など)は紫の札
  return (list || []).map((n) => AIL_MARK[n] || (/^精神\d/.test(String(n)) ? [String(n).slice(2), '#7a3aa0', '#d8a8ff'] : [String(n).slice(0, 1), '#5a6070', '#ffffff']));
}
function drawAilments(u) {
  const ms = ailmentMarks(u.ail);
  if (!ms.length || u.alpha <= 0 || u.bonusTag) return;
  const n = ms.length, w = 9, gap = 2, tw = n * w + (n - 1) * gap;
  const bob = Math.round(Math.sin(T / 12));
  const y = Math.max(2, FLOOR + u.dy - bodyBox(u).h - 12 + bob);
  let x = Math.round(u.x - tw / 2);
  ctx.save(); ctx.globalAlpha = Math.min(1, u.alpha);
  for (const [k, bg, hi] of ms) {
    R(x + 1, y - 1, w - 2, 1, '#0a0a18'); R(x + 1, y + w, w - 2, 1, '#0a0a18'); R(x - 1, y + 1, 1, w - 2, '#0a0a18'); R(x + w, y + 1, 1, w - 2, '#0a0a18');
    R(x, y, 1, 1, '#0a0a18'); R(x + w - 1, y, 1, 1, '#0a0a18'); R(x, y + w - 1, 1, 1, '#0a0a18'); R(x + w - 1, y + w - 1, 1, 1, '#0a0a18');
    R(x + 1, y, w - 2, w, bg); R(x, y + 1, w, w - 2, bg); R(x + 1, y, w - 2, 1, hi);
    elemTxt(k, x + w / 2, y + w / 2 + 0.5, '#ffffff');
    x += w + gap;
  }
  ctx.restore();
}
// v1.8.3:戦う前に、キャラの頭の上へ補正(攻撃+3 など)を約1.5秒。だんだん透明になって消える(時間で消える。アニメは止めない)
// v1.8.4:1.5秒 → 3秒(1.5秒延長。ガトー指示)。消え始めるまでも長く
const BONUS_MS = 3000, BONUS_HOLD = 0.6;
function drawBonus(u) {
  const b = u.bonusTag;
  if (!b) return;
  const el = Date.now() - b.at;
  if (el >= BONUS_MS || u.alpha <= 0) { u.bonusTag = null; return; }
  const p = el / BONUS_MS;
  const a = p < BONUS_HOLD ? 1 : 1 - (p - BONUS_HOLD) / (1 - BONUS_HOLD);
  const lift = Math.round(p * 4);
  ctx.save();
  ctx.globalAlpha = Math.max(0, a);
  ctx.font = `bold ${7 * S}px "Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif`;
  ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = S * 2; ctx.strokeStyle = '#0a0a18';
  const top = Math.max(2, FLOOR + u.dy - bodyBox(u).h - 3 - b.lines.length * 9 - lift);
  b.lines.forEach((line, i) => {
    // 1行に2つまで。プラスは緑、マイナスは赤
    let x = u.x * S - ctx.measureText(line.map((t) => t.text).join(' ')).width / 2;
    ctx.textAlign = 'left';
    for (const t of line) {
      const yy = (top + i * 9 + 7) * S;
      ctx.strokeText(t.text, x, yy); ctx.fillStyle = t.col || (t.v > 0 ? '#8cf0a0' : '#ff8a7a'); ctx.fillText(t.text, x, yy);
      x += ctx.measureText(t.text + ' ').width;
    }
  });
  ctx.restore();
}


/* ===== 動き ===== */
async function moveTo(u, tx, speed, run = true) {
  while (u.x !== tx) {
    const d = tx - u.x; u.x += Math.sign(d) * Math.min(speed, Math.abs(d));
    if (run) u.pose = 'run' + (((T >> 2) & 3) + 1);
    await frame();
  }
}
async function hopTo(u, tx, n = 12, hgt = 6) {
  const sx = u.x; u.pose = 'idle';
  for (let i = 1; i <= n; i++) { u.x = Math.round(sx + (tx - sx) * i / n); u.dy = -Math.round(Math.sin(i / n * Math.PI) * hgt); await frame(); }
  u.dy = 0; u.x = tx;
}
async function cutIn(u, pose, opt = {}) {
  cut = Object.assign({ u, t: 0, len: 46, pose }, opt);
  flashA = 0.5;
  await wait(46); cut = null;
}

// 命中・回避の処理（共通）
async function resolve(a, d, o, impX, impY) {
  // 奥義：当たる瞬間を奥義の演出に置きかえる（1回だけ）
  if (o.ougi && OUGI_HIT[o.ougi] && !o._ougiDone) { o._ougiDone = true; return OUGI_HIT[o.ougi](a, d, o, impX, impY); }
  return resolve0(a, d, o, impX, impY);
}
async function resolve0(a, d, o, impX, impY) {
  // v1.8.0:ゲームの結果の記録(o.q)を1つずつ使う。命中・必殺・ダメージ・HPはゲームの計算のまま
  let rec = null;
  if (o.q) {
    rec = o.q.length ? o.q.shift() : { hit: false, none: true };
    if (rec.none) return;
    o = Object.assign({}, o, { hit: rec.hit, crit: !!rec.crit });
  }
  // v1.8.5:大盾・翼の守護・キャンセル:攻撃が届いた瞬間に防ぐ(青い光の盾 →「無効」)。影:見失って外れる
  //   ゲームに知らせて、スキルの帯をこの瞬間に出す(onGuard)
  if (rec && rec.band != null && onGuard) { try { onGuard(rec); } catch (e) { /* 演出だけ */ } }
  if (rec && rec.ward) {
    d.flash = 6; d.pose = 'idle';
    spark(impX, impY, false);
    ring(d.x, midY(d), 14, WARD, 24, 1);
    popText('無効', d.x - d.dir * 4, FLOOR - 44, '#a8d8ff', 11);
    shake = 4; shakeAmp = 1;
    for (let i = 0; i < 4; i++) { d.x -= d.dir; await frame(); }
    await wait(6);
    return;
  }
  if (rec && rec.guarded) {   // 女神の加護:弾かれて0
    spark(impX, impY, false); d.flash = 6;
    popText('0', d.x, FLOOR - 42, '#a8d8ff', 11);
    await wait(8);
    return;
  }
  if (o.hit) {
    const dmg = rec ? rec.damage : (o.crit ? o.dmg * 3 : o.dmg);
    const hpBefore = d.hp;
    d.hp = rec ? Math.max(0, rec.hpAfter) : Math.max(0, d.hp - dmg);
    // v1.8.1:HPが0になった瞬間にスローにして、ゲームに知らせる(K.O. の文字を出す)。動きはそのまま続く
    //   (HPの数字は少しずつ減るので、表示が0になったとき。step の koWatch)
    //   とどめはHPの数字を必殺と同じように一気に減らす(倒れて消える前に K.O. を出すため)
    if (hpBefore > 0 && d.hp <= 0 && !fast) { koWatch = d; d.hpFast = true; }
    d.pose = 'hurt'; d.flash = o.crit ? 18 : 10;
    spark(impX, impY, o.crit);
    shake = o.shake || (o.crit ? 18 : 7); shakeAmp = o.amp || (o.crit ? 3 : 1);
    if (o.crit) { flashA = 0.9; hShake = 16; shake = 0; d.hpFast = true; }   // 必殺：横揺れ＋HPがぎゅーんと減る
    popText(String(dmg), d.x + (o.numDx || 0), FLOOR - 42 + (o.numDy || 0), o.numCol || (o.crit ? '#ffd040' : '#ffffff'), o.crit || o.numCol ? 15 : 11);
    const kb = o.kb !== undefined ? o.kb : (o.crit ? 10 : 3);
    const away = Math.sign(d.x - a.x) || -d.dir;   // 攻撃した側から離れる向きへ飛ぶ
    for (let i = 0; i < kb; i++) { d.x += away; if (o.crit && i < 5) d.dy = -Math.round(Math.sin(i / 5 * Math.PI) * 4); await frame(); }
    d.dy = 0;
  } else if (ARMOR_NEW_ON && d.base === 'armor' && SPR[d.kind] && SPR[d.kind].frames.block) {
    // v33見本(2回目・ガトー指示):重歩兵は跳ばずに、腰を落として盾で受け止める(火花・少しだけ押し下げられる)
    d.pose = 'block';
    popText(rec && rec.lost ? '見失った' : 'MISS', d.x - d.dir * 6, FLOOR - 44, '#a8d8ff', 9);
    const sx = d.x + d.dir * 12, sy = FLOOR - 26;
    for (let i = 0; i < 12; i++) { const g = (Math.random() - 0.5) * 2.2 + (d.dir > 0 ? 0 : Math.PI); addPx(sx, sy, 10, ['#ffffff', '#c8e0ff', '#7aa0e0'], Math.cos(g) * 2.2, Math.sin(g) * 1.6 - 0.4); }
    shake = Math.max(shake, 4); shakeAmp = 1;
    for (let i = 0; i < 5; i++) { d.x -= d.dir; if (i % 2 === 0) dust(d.x - d.dir * 4, 2, 0.6); await frame(); }
    await wait(18);
  } else {
    // 回避：残像を残して後ろへ跳ぶ
    d.pose = 'dodge';
    popText(rec && rec.lost ? '見失った' : 'MISS', d.x - d.dir * 6, FLOOR - 44, '#a8d8ff', 9); // v1.8.5:影
    const bk = a.behind ? (Math.sign(d.x - a.x) || -d.dir) : -d.dir;   // 見本v34:猫が背後から攻撃したときは、猫から離れる向きへ
    for (let i = 0; i < 7; i++) { d.ghosts.push({ x: d.x, dy: d.dy, a: 0.5, pose: 'dodge' }); d.x += bk * 3; d.dy = -Math.round(Math.sin(i / 6 * Math.PI) * 4); await frame(); }
    d.dy = 0;
  }
}
async function finish(a, d) {
  if (ARMOR_NEW_ON && a.base === 'armor') return armorFinishAny(a, d);   // v33見本:重歩兵は跳ばずに踏みしめて戻る
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) {
      d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40;
      koBubbles(d, i);
      await frame();
    }
    d.alpha = 0;
  }
  const ret = d.hp > 0 ? (async () => { d.pose = 'idle'; await wait(6); await moveTo(d, d.home, 2, false); })() : null;
  await hopTo(a, a.home);
  if (ret) await ret;
  a.pose = 'idle'; a.front = false;
  await wait(12);
}

/* ----- 剣士 ----- */
// v1.9.7:通常攻撃は 円を描くように回転ジャンプ → 上から相手に振り下ろす(ガトー指示)
async function swordAttack(a, d, o) {
  a.front = true;
  const far = d.x - a.dir * (a.range + 44);   // 跳ぶ位置(すでに近いときは その場から)
  if ((far - a.x) * a.dir > 0) await moveTo(a, far, 4);
  a.pose = 'crouch'; await wait(5);
  const sx = a.x, tx = d.x - a.dir * a.range, N = 32, top = 58;   // ガトー「高さが欲しい」で高く
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    a.x = Math.round(sx + (tx - sx) * (1 - Math.cos(Math.PI * t)) / 2);
    a.dy = -Math.round(Math.sin(Math.PI * t) * top);
    a.pose = t < 0.72 ? 'roll' + ((((i - 1) / 3 | 0) & 3) + 1) : 'raise';
    if (i % 2 === 0 && t < 0.8) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.4, pose: a.pose });
    await frame();
  }
  a.dy = 0;
  a.pose = 'swing'; shake = 3; shakeAmp = 1;
  slashArc(a.x + a.dir * 9, FLOOR - 18, a.dir, 20, false);
  await wait(3);
  await resolve(a, d, o, d.x + d.dir * 5, FLOOR - 20);
  if (o.two && d.hp > 0) {
    await swordFollow(a, d, o.two);
    await wait(10);
    await finishSword(a, d);     // 追撃のあとはジャンプして戻る
    return;
  }
  await wait(10); await wait(14);
  await finish(a, d);
}
// 追撃（アレン）v1.9.7:一瞬 腰を低くして → 相手の背後まで駆け抜けながら一閃 → ジャンプで相手を越えて元の位置へ(ガトー指示。戻るのは swordAttack の finishSword)
//   必殺と見分けるため、残像は使わない
async function swordFollow(a, d, o) {
  if (o.crit && SPR[a.kind].frames.roll1) return swordFollowCrit(a, d, o);   // 追撃が必殺のときは専用の動き(ガトー指示)
  a.pose = 'crouch'; await wait(8);
  a.pose = 'swing';
  const past = d.x + a.dir * 26;
  let cut = false;
  while (a.x !== past) {
    a.x += a.dir * Math.min(9, Math.abs(past - a.x));
    for (let k = 0; k < 4; k++) addPx(a.x - a.dir * (4 + k * 3), FLOOR - 19, 5, COOL);
    if (!cut && (a.x - d.x) * a.dir > 0) {
      cut = true;
      const px = [];
      for (let k = -16; k <= 16; k++) { px.push([d.x + k, FLOOR - 19, '#ffffff']); px.push([d.x + k, FLOOR - 18, '#88c8ff']); }
      marks.push({ k: 'x', px, life: 12 });
    }
    await frame();
  }
  await wait(4);
  await resolve(a, d, o, d.x, FLOOR - 19);
}
// 必殺「瞬速の連撃」：消えるような踏み込み → 3回切り抜ける → 最後に背後から一閃 → 残像を見せながら所定の位置へ(v1.9.7)
async function swordCrit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 48, 4);
  a.pose = 'raise'; a.glow = 60; darkTarget = 0.65;
  await cutIn(a, 'raise');
  await wait(10);
  // 3回切り抜ける（往復）
  const passes = [d.x + a.dir * 26, d.x - a.dir * 24, d.x + a.dir * 30];
  for (let p = 0; p < passes.length; p++) {
    const tx = passes[p], dir = Math.sign(tx - a.x);
    a.dir = dir; a.pose = 'swing';
    while (a.x !== tx) {
      a.ghosts.push({ x: a.x, dy: 0, a: 0.55, pose: 'swing' });
      a.x += dir * Math.min(12, Math.abs(tx - a.x));
      for (let k = 0; k < 6; k++) addPx(a.x - dir * k * 2, FLOOR - 18 + (k % 3) - 1, 6, COOL);
      await frame();
    }
    // 切り抜けた瞬間：相手に細い光
    for (let k = -12; k <= 12; k++) addPx(d.x + k, FLOOR - 20 - k * (p % 2 ? 0.8 : -0.8), 10, HOT);
    d.flash = 4; shake = 4; shakeAmp = 1;
    await wait(4);
  }
  // v1.9.7:最後は相手の背後から一閃 → 残像を見せながら所定の位置まで戻る(ガトー指示。前は背を向けて×の斬撃→飛び越えて戻る)
  await swordCritEnd(a, d, o);
}
async function swordCritEnd(a, d, o) {
  // v1.9.7:背後から 残像を残して相手を通り抜け、そのまま所定の位置へ → 背を向けたまま、相手に斬撃が次々に走る(ガトー指示)
  a.dir = d.x > a.x ? 1 : -1;               // 相手の背中に向き直る(この向きが元の位置の側)
  a.pose = 'raise'; await wait(14);
  const y = FLOOR - 20;
  a.pose = 'swing';
  let crossed = false;
  while (a.x !== a.home) {
    a.ghosts.push({ x: a.x, dy: 0, a: 0.6, pose: 'swing' });
    a.x += a.dir * Math.min(10, Math.abs(a.home - a.x));
    for (let k = 0; k < 8; k++) addPx(a.x - a.dir * k * 2, y + (k % 3) - 1, 7, HOT);
    if (!crossed && (a.x - d.x) * a.dir > 0) { crossed = true; for (let k = -14; k <= 14; k++) addPx(d.x + k, y, 8, ['#ffffff', '#fff6c8']); }
    await frame();
  }
  await wait(12);                            // 静寂 → 遅れて斬撃が走る
  const rec = o.q && o.q[0];
  const blocked = rec && (rec.ward || rec.guarded || !rec.hit);
  if (!blocked) {
    const angs = [0.5, -0.7, 1.4, -0.2, 0.9, -1.2];
    for (let p = 0; p < angs.length; p++) {
      const t = angs[p], cy = y + ((p * 5) % 9) - 4;
      const px = [];
      for (let k = -13; k <= 13; k++) { px.push([d.x + k, Math.round(cy + k * t * 0.6), '#ffffff']); px.push([d.x + k + 1, Math.round(cy + k * t * 0.6), '#ffe070']); }
      marks.push({ k: 'x', px, life: 10 });
      spark(d.x + ((p * 7) % 11) - 5, cy, false);
      d.flash = 3; d.pose = 'hurt'; shake = 4; shakeAmp = 1;
      await wait(5);
    }
  }
  flashA = 0.6;
  await resolve(a, d, o, d.x, y);            // 最後の斬撃でダメージ
  darkTarget = 0;
  await wait(10);
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) { d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40; koBubbles(d, i); await frame(); }
    d.alpha = 0;
  } else { d.pose = 'idle'; await wait(6); await moveTo(d, d.home, 2, false); }
  a.dir = a.home < d.home ? 1 : -1;          // 相手のほうへ向き直る
  a.pose = 'idle'; a.front = false;
  await wait(12);
}
async function finishSword(a, d) {
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) {
      d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40;
      koBubbles(d, i);
      await frame();
    }
    d.alpha = 0;
  }
  const ret = d.hp > 0 ? (async () => { d.pose = 'idle'; await wait(6); await moveTo(d, d.home, 2, false); })() : null;
  // 相手の後ろにいるので、飛び越えて戻る
  a.dir = a.home < d.home ? 1 : -1;
  await hopTo(a, a.home, 20, 22);
  if (ret) await ret;
  a.pose = 'idle'; a.front = false;
  await wait(12);
}

// 追撃が必殺のとき(ガトー指示で専用の動き)。o.q の先頭がこの追撃の結果
const blockedRec = (o) => { const r = o.q && o.q[0]; return r ? (!r.hit || r.ward || r.guarded) : !o.hit; };
// 剣士(男)「烈空落斬」:剣を下段に引いてためる → 斬り上げで相手を宙へ打ち上げる → 回転ジャンプで追いかけ、上から叩き落とす
async function swordFollowCrit(a, d, o) {
  const face = a.dir;
  await cutIn(a, 'raise', { title: '烈空落斬', sub: '追撃 必殺の一撃' });
  a.pose = 'low'; a.glow = 30;
  for (let i = 0; i < 10; i++) { addPx(a.x + face * (14 + Math.random() * 6), FLOOR - 4 - Math.random() * 6, 10, HOT, 0, -0.6); await frame(); }
  for (let i = 0; i < 3; i++) { a.x += face * 3; await frame(); }
  a.pose = 'upcut';
  slashArc(a.x + face * 8, FLOOR - 22, face, 24, true, 70, -120);
  await wait(2);
  if (blockedRec(o)) { a.glow = 0; await resolve(a, d, o, d.x, FLOOR - 26); return; }
  // 打ち上げ:相手が宙へ浮く。追いかけて跳ぶ
  spark(d.x, FLOOR - 26, false); d.pose = 'hurt'; d.flash = 6; shake = 4; shakeAmp = 1;
  const top = -46, ax0 = a.x, ax1 = d.x - face * 8;
  a.pose = 'crouch'; dust(a.x, 8, 1.2);
  for (let i = 1; i <= 16; i++) {
    const t = i / 16;
    d.dy = Math.round(top * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2));
    if (i > 3) {
      const u = (i - 3) / 13;
      a.x = Math.round(ax0 + (ax1 - ax0) * u); a.dy = Math.round((top - 14) * Math.sin(u * Math.PI / 2));
      a.pose = 'roll' + ((((i - 4) / 2 | 0) & 3) + 1);
      if (i % 2) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.4, pose: a.pose, dir: a.dir });
    }
    if (i % 2 === 0) addPx(d.x + (Math.random() * 10 - 5), FLOOR + d.dy - 10, 10, HOT, 0, 0.6);
    await frame();
  }
  // 頂点で振りかぶる → 一気に叩き落とす
  a.pose = 'raise'; await wait(6);
  a.pose = 'swing';
  slashArc(a.x + face * 8, FLOOR + a.dy - 18, face, 22, true);
  const ady = a.dy, ddy = d.dy;
  for (let i = 1; i <= 5; i++) {
    a.dy = Math.round(ady * (1 - i / 5)); d.dy = Math.round(ddy * (1 - i / 5));
    a.ghosts.push({ x: a.x, dy: a.dy, a: 0.5, pose: 'swing', dir: a.dir });
    for (let k = 0; k < 4; k++) addPx(d.x + (Math.random() * 8 - 4), FLOOR + d.dy - 30 - k * 4, 8, HOT);
    await frame();
  }
  a.dy = 0; d.dy = 0; a.glow = 0;
  dust(d.x, 16, 2); rocks(d.x, 8); ring(d.x, FLOOR - 2, 10, HOT, 22, 1.6);
  await resolve(a, d, o, d.x, FLOOR - 14);
}
// 剣士(女)「紫電天突」:身を沈め、回転しながら相手の頭上へ跳ぶ → 真上で逆さに構え、剣先を真下へ突き下ろす → 宙返りで相手の向こうへ降りる
async function thrustFollowCrit(a, d, o) {
  const face = a.dir;
  await cutIn(a, 'thrust', { title: '紫電天突', sub: '追撃 必殺の一撃' });
  a.pose = 'crouch'; a.glow = 30;
  for (let i = 0; i < 8; i++) { addPx(a.x + (Math.random() * 16 - 8), FLOOR - 2, 12, PURPLE, 0, -1.2); await frame(); }
  dust(a.x, 8, 1.2);
  const x0 = a.x, x1 = d.x, top = -64;
  for (let i = 1; i <= 14; i++) {
    const t = i / 14;
    a.x = Math.round(x0 + (x1 - x0) * t); a.dy = Math.round(top * Math.sin(t * Math.PI / 2));
    a.pose = 'roll' + ((((i - 1) / 2 | 0) & 3) + 1);
    if (i % 2) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.4, pose: a.pose, dir: a.dir });
    await frame();
  }
  // 頭上で止まり、剣先が光る
  a.pose = 'cthr90';
  for (let i = 0; i < 10; i++) { if (i % 3 === 0) addPx(a.x, FLOOR + a.dy + 2, 8, ['#ffffff', '#f0dcff'], 0, 0, 2); await frame(); }
  // 突き下ろし
  const blocked = blockedRec(o), stop = blocked ? 0 : -38, y0 = a.dy;
  for (let i = 1; i <= 4; i++) {
    a.dy = Math.round(y0 + (stop - y0) * i / 4);
    a.ghosts.push({ x: a.x, dy: a.dy, a: 0.5, pose: 'cthr90', dir: a.dir });
    for (let k = 0; k < 6; k++) addPx(a.x, FLOOR + a.dy - 40 + k * 6, 8, PURPLE);
    await frame();
  }
  const px = [];
  for (let k = -20; k <= 20; k++) { px.push([d.x, FLOOR - 24 + k, '#ffffff']); px.push([d.x + 1, FLOOR - 24 + k, '#c8a0ff']); }
  if (!blocked) marks.push({ k: 'x', px, life: 18 });
  await resolve(a, d, o, d.x, FLOOR - 30);
  if (blocked) ring(a.x, FLOOR - 2, 10, PURPLE, 20, 1.4);
  // 宙返りで相手の向こう側へ降りる
  const sx = a.x, sy = a.dy, ex = d.x + face * 28;
  for (let i = 1; i <= 12; i++) {
    const t = i / 12;
    a.x = Math.round(sx + (ex - sx) * t); a.dy = Math.round(sy * (1 - t) - Math.sin(t * Math.PI) * 18);
    a.pose = 'roll' + ((((i - 1) / 2 | 0) & 3) + 1);
    await frame();
  }
  a.dy = 0; a.pose = 'crouch'; a.glow = 0; dust(a.x, 8, 1.2);
  await wait(6);
}

/* ----- 旧剣士(男)(v1.9.6 までの動きのまま。追撃が必殺のときだけ新しい烈空落斬) ----- */
async function swordAttackOld(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * a.range, 4);
  a.pose = 'raise'; await wait(9);
  a.pose = 'swing';
  slashArc(a.x + a.dir * 9, FLOOR - 18, a.dir, 18, false);
  await wait(3);
  await resolve(a, d, o, d.x + d.dir * 5, FLOOR - 20);
  if (o.two && d.hp > 0) await swordFollowOld(a, d, o.two);
  await wait(10); await wait(14);
  if (a.x * a.dir > d.x * a.dir) await finishSword(a, d);   // 烈空落斬のあとなど、相手の向こう側にいるとき
  else await finish(a, d);
}
// 追撃:振り下ろした剣を下段で返し、踏み込みながら下から斬り上げる
async function swordFollowOld(a, d, o) {
  if (o.crit && SPR[a.kind].frames.roll1) return swordFollowCrit(a, d, o);   // 追撃が必殺のときは新しい動き(ガトー指示)
  a.pose = 'low'; await wait(7);
  for (let i = 0; i < 3; i++) { a.x += a.dir * 2; await frame(); }
  a.pose = 'upcut';
  slashArc(a.x + a.dir * 9, FLOOR - 20, a.dir, 19, false, 60, -115);
  await wait(3);
  await resolve(a, d, o, d.x + d.dir * 5, FLOOR - 24);
}
// 必殺「瞬速の連撃」(v1.9.6):消えるような踏み込み → 相手の後ろへ抜ける → 一拍おいて × の斬撃
async function swordCritOld(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 48, 4);
  a.pose = 'raise'; a.glow = 60; darkTarget = 0.65;
  await cutIn(a, 'raise');
  await wait(10);
  const passes = [d.x + a.dir * 26, d.x - a.dir * 24, d.x + a.dir * 30];
  for (let p = 0; p < passes.length; p++) {
    const tx = passes[p], dir = Math.sign(tx - a.x);
    a.dir = dir; a.pose = 'swing';
    while (a.x !== tx) {
      a.ghosts.push({ x: a.x, dy: 0, a: 0.55, pose: 'swing' });
      a.x += dir * Math.min(12, Math.abs(tx - a.x));
      for (let k = 0; k < 6; k++) addPx(a.x - dir * k * 2, FLOOR - 18 + (k % 3) - 1, 6, COOL);
      await frame();
    }
    for (let k = -12; k <= 12; k++) addPx(d.x + k, FLOOR - 20 - k * (p % 2 ? 0.8 : -0.8), 10, HOT);
    d.flash = 4; shake = 4; shakeAmp = 1;
    await wait(4);
  }
  a.dir = d.x > a.x ? 1 : -1; a.dir = -a.dir;
  a.pose = 'idle'; await wait(16);
  a.dir = d.x > a.x ? 1 : -1;
  const xp = [];
  for (let k = -14; k <= 14; k++) { xp.push([d.x + k, FLOOR - 20 + k, '#ffffff']); xp.push([d.x + k, FLOOR - 20 - k, '#ffffff']); xp.push([d.x + k + 1, FLOOR - 20 + k, '#ffe070']); xp.push([d.x + k + 1, FLOOR - 20 - k, '#ffe070']); }
  marks.push({ k: 'x', px: xp, life: 30 });
  await resolve(a, d, o, d.x, FLOOR - 20);
  darkTarget = 0;
  await wait(18);
  a.dir = a.home < units[a === units.s ? 'a' : 's'].home ? 1 : -1;
  if (d.hp <= 0) { a.dir = a.home < d.home ? 1 : -1; }
  await finishSword(a, d);
}

/* ----- 女剣士 ----- */
// 光の突きの線（手元から前へ）
function thrustLine(x0, x1, y, hot) {
  const d = Math.sign(x1 - x0) || 1;
  for (let x = x0; x !== x1; x += d) { addPx(x, y, 8, hot ? HOT : ['#ffffff', '#f0dcff', '#c8a0ff', '#8a50d0']); }
}
// 通常攻撃：腰をためて鋭く突く
async function thrustAttack(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * a.range, 4);
  a.pose = 'crouch'; await wait(8);
  a.pose = 'thrust';
  for (let i = 0; i < 3; i++) { a.x += a.dir * 2; await frame(); }
  thrustLine(a.x + a.dir * 20, d.x + a.dir * 8, FLOOR - 21, false);
  await resolve(a, d, o, d.x + d.dir * 5, FLOOR - 21);
  if (o.two && d.hp > 0) await thrustFollow(a, d, o.two);
  await wait(20);
  if ((a.x - d.x) * a.dir > 0) await finishSword(a, d);   // 追撃の必殺で相手の向こうへ降りたときは、飛び越えて戻る
  else await finish(a, d);
}
// 追撃（シズカ）：突いた剣を素早く引き上げ、踏み込みながら袈裟に斬り下ろす
async function thrustFollow(a, d, o) {
  if (o.crit && SPR[a.kind].frames.cthr90) return thrustFollowCrit(a, d, o);   // 追撃が必殺のときは専用の動き(ガトー指示)
  a.pose = 'crouch'; await wait(3);
  a.pose = 'raise'; await wait(6);
  for (let i = 0; i < 3; i++) { a.x += a.dir * 2; await frame(); }
  a.pose = 'swing';
  slashArc(a.x + a.dir * 9, FLOOR - 18, a.dir, 18, false);
  await wait(3);
  await resolve(a, d, o, d.x + d.dir * 5, FLOOR - 20);
}
// 必殺「紫電の五連突き」v1.9.7(ガトー指示で作り直し):5体に分身して相手を囲む → 分身が1体ずつ斬り抜ける → 分身が消え、本体が後ろへ跳んで突きの構え → ふっと消えて突いてとどめ
const PURPLE = ['#ffffff', '#f0dcff', '#c8a0ff', '#8a50d0'];
async function thrustCrit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 48, 4);
  a.pose = 'crouch'; a.glow = 80; darkTarget = 0.7;
  await cutIn(a, 'thrust');
  await wait(4);
  // 分身の前に:相手に背を向け、剣を顔の前に立ててポーズ → ふっと消える(ガトー指示)
  const face = a.dir;
  a.dir = -face; a.pose = SPR[a.kind].frames.backpose ? 'backpose' : 'idle';
  for (let i = 0; i < 30; i++) {
    if (i === 12) { const tx = a.x + a.dir * 5, ty = FLOOR - 37; for (let k = -4; k <= 4; k++) { addPx(tx + k, ty, 8, ['#ffffff', '#f0dcff']); addPx(tx, ty + k, 8, ['#ffffff', '#f0dcff']); } }
    if (i % 5 === 0) addPx(a.x + (Math.random() * 20 - 10), FLOOR - 2 - Math.random() * 34, 10, PURPLE, 0, -0.6);
    await frame();
  }
  for (let i = 0; i < 6; i++) { a.alpha = 1 - (i + 1) / 6; if (i % 2 === 0) addPx(a.x + (Math.random() * 14 - 7), FLOOR - 4 - Math.random() * 30, 12, PURPLE, 0, -0.6); await frame(); }
  a.alpha = 0; a.dir = face;
  for (let k = 0; k < 8; k++) addPx(a.x + (Math.random() * 20 - 10), FLOOR - 4 - Math.random() * 30, 14, PURPLE, 0, -0.6);
  await wait(10);
  // 分身が5体、相手のまわり(地上の前後・斜め上の前後・真上)に1体ずつ現れる
  const spots = [[-36, 0], [36, 0], [-26, -30], [26, -30], [-4, -50]];
  const cs = spots.map((sp) => { const x = d.x + sp[0] * face; return { u: a, x, dy: sp[1], a: 0, pose: 'crouch', dir: Math.sign(d.x - x) || face }; });
  for (let n = 0; n < cs.length; n++) {
    const c = cs[n];
    c.a = 0.05; clones.push(c);
    for (let k = 0; k < 8; k++) addPx(c.x + (Math.random() * 16 - 8), FLOOR + c.dy - 4 - Math.random() * 28, 12, PURPLE, 0, -0.5);
    for (let i = 1; i <= 5; i++) { c.a = 0.85 * i / 5; await frame(); }
    await wait(2);
  }
  await wait(6);
  // 分身はそれぞれ相手に剣先を向けて構える(ガトー指示)。通り抜ける先は相手の向こう側の地面
  const aimPose = (deg) => { const c = [0, 27, 45, 63, 90].reduce((b, v) => (Math.abs(v - deg) < Math.abs(b - deg) ? v : b), 0); return c ? 'cthr' + c : 'thrust'; };
  const hasC = !!SPR[a.kind].frames.cthr45;
  const paths = cs.map((c) => {
    const tx = d.x + Math.round((d.x - c.x) * 0.6), ty = 0;
    const deg = Math.atan2(ty - c.dy, Math.abs(tx - c.x)) * 180 / Math.PI;
    return { tx, ty, pose: hasC ? aimPose(deg) : 'thrust', dir: Math.sign(tx - c.x) || a.dir };
  });
  cs.forEach((c, n) => { c.pose = paths[n].pose; c.dir = paths[n].dir; });
  await wait(8);
  // 1体ずつ、剣先から相手を突き抜けて反対側へ
  for (let n = 0; n < cs.length; n++) {
    const c = cs[n], { tx, ty } = paths[n];
    const sx = c.x, sy = c.dy;
    for (let i = 1; i <= 5; i++) {
      c.x = Math.round(sx + (tx - sx) * i / 5); c.dy = Math.round(sy + (ty - sy) * i / 5);
      clones.push({ u: a, x: c.x, dy: c.dy, a: 0.5, pose: c.pose, dir: c.dir, tint: a.tint, fade: true });
      await frame();
    }
    // 突きの線(分身の通った向き)
    const px = [], L = 18, ang = Math.atan2(ty - sy, tx - sx);
    for (let k = -L; k <= L; k++) {
      const x = Math.round(d.x + Math.cos(ang) * k), y = Math.round(FLOOR - 20 + Math.sin(ang) * k);
      px.push([x, y, '#ffffff']); px.push([x, y + 1, '#c8a0ff']);
    }
    marks.push({ k: 'x', px, life: 22 });
    spark(d.x, FLOOR - 20, false); d.flash = 3; d.pose = 'hurt'; shake = 3; shakeAmp = 1;
    c.dir = -c.dir; c.pose = 'crouch';
    await wait(3);
  }
  // v2.0候補(ガトー指示):分身が消える → 本体が現れ、ジャンプで後ろへ下がる → 突きの構えでためる → ふっと消えて、相手の目の前に現れ突いてとどめ(ここでダメージ)
  await wait(8);
  cs.forEach((c) => { c.fade = true; });
  a.x = d.x - a.dir * 56; a.alpha = 1; a.pose = 'crouch';
  for (let k = 0; k < 10; k++) addPx(a.x + (Math.random() * 16 - 8), FLOOR - 4 - Math.random() * 30, 12, PURPLE, 0, -0.5);
  await wait(10);
  // ジャンプで後ろへ下がる(相手のほうを向いたまま)
  const bx = Math.max(24, Math.min(W - 24, d.x - a.dir * 104)), sx = a.x, NB = 16;
  a.pose = 'dodge';
  for (let i = 1; i <= NB; i++) {
    const t = i / NB;
    a.x = Math.round(sx + (bx - sx) * (1 - (1 - t) * (1 - t)));
    a.dy = -Math.round(Math.sin(Math.PI * t) * 22);
    if (i % 3 === 0) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.4, pose: 'dodge' });
    await frame();
  }
  a.dy = 0; a.pose = 'crouch'; dust(a.x, 3, 1); await wait(6);
  // 突きの構え:剣を顔の横まで引き、奥の手を刃先に添えて狙いを定める
  const hasG = !!SPR[a.kind].frames.gatotsu;
  a.pose = hasG ? 'gatotsu' : 'crouch';
  const tipX = () => a.x + a.dir * 13, tipY = FLOOR - 20;
  for (let i = 0; i < 40; i++) {
    if (i % 4 === 0) addPx(a.x + a.dir * (Math.random() * 30 - 14), FLOOR - 2 - Math.random() * 36, 10, PURPLE, 0, -0.7);
    if (i === 26) { for (let k = -4; k <= 4; k++) { addPx(tipX() + k, tipY, 8, ['#ffffff', '#f0dcff']); addPx(tipX(), tipY + k, 8, ['#ffffff', '#f0dcff']); } }
    await frame();
  }
  // 牙突を放つように踏み出し、その勢いのまま、ふっと消える(ガトー指示)
  a.pose = 'thrust';
  for (let i = 0; i < 5; i++) {
    a.ghosts.push({ x: a.x, dy: 0, a: 0.5 - i * 0.08, pose: 'thrust' });
    a.x += a.dir * 5; a.alpha = 1 - (i + 1) / 5;
    for (let k = 0; k < 4; k++) addPx(a.x - a.dir * k * 3, FLOOR - 21 + (k % 2), 6, PURPLE);
    await frame();
  }
  a.alpha = 0;
  for (let k = 0; k < 6; k++) addPx(a.x + (Math.random() * 12 - 6), FLOOR - 6 - Math.random() * 28, 10, PURPLE, 0, -0.4);
  await wait(8);
  // 相手の目の前に現れて突く
  const x0 = a.x;
  a.x = d.x - a.dir * 22; a.alpha = 1; a.pose = 'thrust'; a.ghosts.push({ x: a.x - a.dir * 8, dy: 0, a: 0.5, pose: 'thrust' });
  thrustLine(x0 + a.dir * 14, a.x + a.dir * 12, FLOOR - 21, true);   // 消えた場所から一直線の光(移動の跡)
  const r0 = o.q && o.q[0];
  if (r0 && r0.hit && !r0.ward && !r0.guarded) {                       // 当たるときだけ、相手を貫く光
    const xp = [];
    for (let k = -18; k <= 26; k++) { xp.push([d.x + k * a.dir, FLOOR - 21, '#ffffff']); xp.push([d.x + k * a.dir, FLOOR - 20, '#d8b0ff']); }
    marks.push({ k: 'x', px: xp, life: 26 });
  }
  flashA = 0.6; shake = 6; shakeAmp = 2;
  await resolve(a, d, o, d.x, FLOOR - 21);
  darkTarget = 0;
  await wait(18);
  await finish(a, d);
}

/* ----- ソルジャー（槍） ----- */
// 通常攻撃：槍を引いてため → 踏み込んで突く
// v1.9.7:ソルジャー男は 手の中で槍を2回まわす → 腰だめに引く → 大きく踏み込んで突く(ガトー指示。女の二段突き・剣士と被らないように)
async function lanceSpin(a, turns = 2, n = 14) {
  const w = { pal: {}, fly: {} };
  a.pose = 'spin';
  for (let i = 0; i < n; i++) {
    const ang = -(i + 1) / n * Math.PI * 2 * turns, cx = a.x + a.dir * 9, cy = FLOOR + a.dy - 22;
    projs.length = 0; projs.push(() => drawWeaponRot(cx, cy, a, w, ang));
    if (i % 2 === 0) { const r = 15, t = ang - 0.4; addPx(cx + Math.cos(t) * r * a.dir, cy + Math.sin(t) * r, 6, ['#ffffff', '#e8e0c8', '#b8a890']); }
    await frame();
  }
  projs.length = 0;
}
async function lanceAttack(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * (a.range + 10), 4);
  if (SPR[a.kind].frames.spin) await lanceSpin(a);
  a.pose = 'ready'; await wait(7);
  a.pose = 'thrust';
  for (let i = 0; i < 4; i++) { a.x += a.dir * 3; await frame(); }
  thrustLine(a.x + a.dir * 34, d.x + a.dir * 6, FLOOR - 20, false);
  await resolve(a, d, o, d.x + d.dir * 5, FLOOR - 20);
  if (o.two && d.hp > 0) await ((SOLDIER_FOLLOW_ON && SPR[a.kind].frames.whirl) ? lanceFollowNew : lanceFollow)(a, d, o.two);
  await wait(20);
  await finish(a, d);
}
// 追撃（ソルジャー男）：突いた槍を頭上へ振り上げ、踏み込んで穂先を叩きつける打ち下ろし
async function lanceFollow(a, d, o) {
  for (let i = 0; i < 3; i++) { a.x -= a.dir * 2; await frame(); }
  a.pose = 'lift'; await wait(8);
  for (let i = 0; i < 3; i++) { a.x += a.dir * 2; await frame(); }
  a.pose = 'smash';
  chopArc(a.x + a.dir * 10, FLOOR - 28, a.dir, 30, false);
  await wait(3);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 26);
  dust(d.x, 4, 1);
}
// 見本v35:追撃(ソルジャー男、ガトー指示)「槍を持った手を頭上へ上げ → 横に回転 → 振り下ろす」
//   SOLDIER_FOLLOW_ON=false(BattleAnim._soldierFollow(false))で今までの lanceFollow
let SOLDIER_FOLLOW_ON = true;
function drawWeaponYaw(x, y, u, k) {
  // 手持ちの槍(SPR[u.base].proj、右向き)を、頭上で水平に回したように横だけ k 倍(負なら左右反転)して (x,y) を中心に描く
  const g = SPR[u.base].proj, gh = g.length, gw = g[0].length, cx = (gw - 1) / 2, cy = (gh - 1) / 2;
  const P = Object.assign({}, SPR[u.base].pal, (u.palOv || {})[u.base] || {}), m = new Map();
  const kk = Math.abs(k) < 0.07 ? 0.07 * (k < 0 ? -1 : 1) : k, half = Math.ceil(cx * Math.abs(kk)) + 1;
  for (let oy = 0; oy < gh; oy++) for (let ox = -half; ox <= half; ox++) {
    const sx = Math.round(cx + ox / kk); if (sx < 0 || sx >= gw) continue;
    const ch = g[oy][sx]; if (ch === '.') continue;
    m.set(Math.round(x + ox) + ',' + Math.round(y + oy - cy), P[ch]);
  }
  drawPxSet(m);
}
async function lanceFollowNew(a, d, o) {
  const dir0 = a.dir;
  for (let i = 0; i < 3; i++) { a.x -= dir0 * 2; await frame(); }
  a.pose = 'lift'; await wait(7);                              // 槍を持った手を頭の上へ
  const N = 28, R = 15;
  for (let i = 1; i <= N; i++) {                               // 横に回転:体は1回転、頭上の槍は2回転
    const tb = i / N * Math.PI * 2, tw = i / N * Math.PI * 4;
    a.dir = Math.cos(tb) < 0 ? -dir0 : dir0;
    a.pose = (i >> 2) % 2 ? 'whirl2' : 'whirl';
    a.dy = -Math.round(Math.sin(i / N * Math.PI) * 5);
    if (i <= N / 2) a.x += dir0;                                // 回りながら少し間合いを詰める
    const hx = a.x + a.dir * 2, hy = FLOOR + a.dy - 39;
    projs.length = 0; projs.push(() => drawWeaponYaw(hx, hy, a, Math.cos(tw) * dir0));
    for (const s of [1, -1]) {                                  // 穂先と石突きが描く輪
      const t = tw + (s < 0 ? Math.PI : 0);
      addPx(hx + Math.cos(t) * R * dir0, hy + Math.sin(t) * 3, s > 0 ? 9 : 5, ['#ffffff', '#e8f0ff', '#b8c8e8', '#8090b0']);
    }
    if (i % 4 === 0) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.3, pose: a.pose, dir: a.dir });
    await frame();
  }
  projs.length = 0; a.dir = dir0; a.dy = 0;
  a.pose = 'hoist'; await wait(5);                              // 勢いのまま後ろへ振りかぶる
  for (let i = 0; i < 2; i++) { a.x += dir0 * 3; await frame(); }
  a.pose = 'smash';                                             // 振り下ろす
  chopArc(a.x + dir0 * 10, FLOOR - 30, dir0, 32, false);
  await wait(3);
  dust(d.x, 6, 1.4); shake = Math.max(shake, 5); shakeAmp = 2;
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 24);
}
// 必殺「天落の槍」v1.9.7(ガトー指示で作り直し):槍を投げて相手に突き刺す → 駆け寄って槍をつかみ、一気に引き抜いてダメージ
async function lanceCrit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 70, 4);
  a.pose = 'tw_ready'; a.glow = 80; darkTarget = 0.65;
  await cutIn(a, 'tw_ready');
  await wait(10);
  // 投げる:ほぼまっすぐ、速く
  const w = { pal: {}, fly: {} };
  a.pose = 'tw_rel';
  const p0 = handPos(a, 'tw_rel'), tgt = [d.x + d.dir * 2, chestY(d)];
  const halfL = SPR[a.base].proj[0].length / 2, tgtC = [tgt[0] - a.dir * (halfL - 6), tgt[1]];
  const n = Math.max(5, Math.round(Math.abs(tgtC[0] - p0[0]) / 10));
  let prev = p0;
  for (let i = 1; i <= n; i++) {
    const p = arcPt(p0, tgtC, 3, i / n), la = Math.atan2(p[1] - prev[1], (p[0] - prev[0]) * a.dir);
    for (let k = 0; k < 3; k++) addPx(prev[0] - a.dir * k * 3, prev[1], 6, HOT);
    projs.length = 0; projs.push(() => drawWeaponRot(p[0], p[1], a, w, la));
    if (i === 2) a.pose = 'tw_empty';
    prev = p; await frame();
  }
  // 突き刺さる:相手がのけぞり、槍は刺さったまま
  const stuck = [tgtC[0], tgtC[1], 0.08];
  const drawStuck = () => { projs.length = 0; projs.push(() => drawWeaponRot(stuck[0], stuck[1], a, w, stuck[2])); };
  drawStuck();
  spark(tgt[0], tgt[1], false); d.flash = 6; d.pose = 'hurt'; shake = 6; shakeAmp = 2;
  await wait(14);
  // 駆け寄って槍をつかむ
  const grab = d.x - a.dir * 30;
  a.pose = 'tw_empty';
  while (a.x !== grab) {
    a.ghosts.push({ x: a.x, dy: 0, a: 0.4, pose: 'tw_empty' });
    a.x += a.dir * Math.min(7, Math.abs(grab - a.x));
    drawStuck(); await frame();
  }
  projs.length = 0; a.pose = 'thrust';         // 柄をにぎる
  for (let i = 0; i < 6; i++) { if (i % 2 === 0) addPx(tgt[0], tgt[1], 10, HOT, 0, 0, 2); await frame(); }
  // 一気に引き抜く(ここでダメージ)
  a.pose = 'ready';
  for (let i = 0; i < 5; i++) { a.x -= a.dir * 3; await frame(); }
  for (let k = 0; k < 14; k++) addPx(tgt[0], tgt[1], 16, HOT, -a.dir * (0.6 + Math.random() * 2.4), Math.random() * 3 - 1.5, 2);
  flashA = 0.6;
  await resolve(a, d, o, tgt[0], tgt[1]);
  darkTarget = 0;
  await wait(20);
  await finish(a, d);
}

/* ----- 戦士（斧） ----- */
async function axeAttack(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * a.range, 3);
  a.pose = 'raise';
  for (let i = 0; i < 4; i++) { a.dy = -i; await frame(); }
  await wait(10);
  a.dy = 0; a.pose = 'swing';
  chopArc(a.x + a.dir * 6, FLOOR - 22, a.dir, 24, false);
  await wait(3);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 18);
  a.pose = 'follow'; dust(a.x + a.dir * 18, 8, 1.2); shake = Math.max(shake, 4);
  if (o.two && d.hp > 0) await axeFollow(a, d, o.two);
  await wait(22);
  await finish(a, d);
}
// 追撃（戦士）v1.9.7(ガトー指示で変更):その場で斧を肩の上に斜めに構え → 袈裟斬り(斜め上から斜め下へ)
async function axeFollow(a, d, o) {
  await wait(4);
  a.pose = 'kesa_up'; await wait(12);
  a.pose = 'kesa';
  const px = [];
  for (let k = -16; k <= 16; k++) { const x = d.x + Math.round(k * 0.8) * -a.dir, y = FLOOR - 22 + k; px.push([x, y, '#ffffff']); px.push([x + 1, y, '#e8c890']); }
  marks.push({ k: 'x', px, life: 14 });
  chopArc(a.x + a.dir * 6, FLOOR - 22, a.dir, 24, false);
  shake = Math.max(shake, 4);
  await wait(2);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 22);
}
// 必殺「大地割り」：ため → 高く跳ぶ → 真上から叩きつけ、地面が割れて岩が飛ぶ
async function axeCrit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 56, 3);
  a.pose = 'crouch'; a.glow = 70; darkTarget = 0.65;
  await cutIn(a, 'raise');
  dust(a.x, 10, 1);
  await wait(8);
  a.pose = 'raise';
  const sx = a.x, tx = d.x - a.dir * 34, n = 20;
  for (let i = 1; i <= n; i++) {
    a.x = Math.round(sx + (tx - sx) * i / n);
    a.dy = -Math.round(Math.sin(i / n * Math.PI * 0.62) * 52);
    if (i % 2) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.4, pose: 'raise' });
    await frame();
  }
  await wait(6);
  a.pose = 'swing';
  const top = a.dy;
  for (let i = 1; i <= 5; i++) { a.dy = Math.round(top * (1 - i / 5)); if (i % 2) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.35, pose: 'swing' }); await frame(); }
  a.dy = 0; a.pose = 'follow';
  const cx = a.x + a.dir * 20, px = [];
  for (const s of [-1, 1]) {
    let y = 0, x = 0;
    for (let k = 0; k < 34; k++) { x += s; if (Math.random() < 0.4) y += Math.random() < 0.5 ? -1 : 1; y = Math.max(-1, Math.min(4, y)); px.push([cx + x, FLOOR + 1 + y, '#3a2614']); px.push([cx + x, FLOOR + 2 + y, '#ffd070']); }
  }
  marks.push({ k: 'crack', px, life: 60 });
  rocks(cx, 22); dust(cx, 26, 2.4);
  shake = 16; shakeAmp = 3;
  await resolve(a, d, o, d.x + d.dir * 2, FLOOR - 16);
  darkTarget = 0;
  await wait(26);
  await finish(a, d);
}

/* ----- 魔道士（魔道書） ----- */
const FIRE = ['#ffffff', '#fff2a0', '#ffc040', '#ff7a30', '#c03a20', '#5a1a10'];
function fireBurst(x, y, n, sp) {
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2, v = sp * (0.4 + Math.random() * 0.8);
    addPx(x, y, 14 + (Math.random() * 10 | 0), FIRE, Math.cos(ang) * v, Math.sin(ang) * v - 0.4, 2);
  }
}
// 通常攻撃：その場で本を開いて詠唱 → 火の玉が飛ぶ
async function magicAttack(a, d, o) {
  a.front = true;
  await moveTo(a, a.x + a.dir * 10, 2);
  a.pose = 'cast'; a.glow = 20;
  // 本の前に火が集まる
  const bx = a.x + a.dir * 17, by = FLOOR - 24;
  for (let i = 0; i < 14; i++) {
    const ang = Math.random() * Math.PI * 2, r = 12;
    addPx(bx + Math.cos(ang) * r, by + Math.sin(ang) * r, 8, FIRE, -Math.cos(ang) * 1.4, -Math.sin(ang) * 1.4, 1);
    await frame();
  }
  // 火の玉（3×3）が飛ぶ。外れたら相手の後ろまで抜ける
  let x = bx;
  const end = o.hit ? d.x + d.dir * 4 : d.x - a.dir * -40;
  let dodged = false;
  while ((end - x) * a.dir > 0) {
    x += a.dir * 6;
    for (let k = 0; k < 4; k++) addPx(x - a.dir * k * 2 + (Math.random() * 2 - 1), by + (Math.random() * 3 - 1.5), 10, FIRE, 0, -0.2, 2);
    addPx(x, by - 1, 4, ['#ffffff'], 0, 0, 3);
    if (!o.hit && !dodged && Math.abs(x - d.x) < 26) { dodged = true; resolve(a, d, o, 0, 0); }
    await frame();
  }
  if (o.hit) { fireBurst(d.x + d.dir * 4, by + 2, 26, 2); await resolve(a, d, o, d.x + d.dir * 4, by + 2); }
  else await wait(8);
  a.pose = 'idle';
  await wait(20);
  await finish(a, d);
}
// 必殺「紅蓮の火柱」：本を高く掲げる → 相手の足元に魔法陣 → 巨大な火柱
async function magicCrit(a, d, o) {
  a.front = true;
  await moveTo(a, a.x + a.dir * 10, 2);
  a.pose = 'raise'; a.glow = 110; darkTarget = 0.7;
  await cutIn(a, 'raise');
  // 魔法陣（足元の楕円が広がる）
  const ring = [];
  for (let t = 0; t < 18; t++) {
    const r = Math.min(22, 4 + t * 1.5);
    for (let k = 0; k < 40; k++) { const ang = k / 40 * Math.PI * 2; addPx(d.x + Math.cos(ang) * r, FLOOR + 1 + Math.sin(ang) * r * 0.25, 3, ['#ffe070', '#ff9040']); }
    if (t % 3 === 0) addPx(a.x + a.dir * 6, FLOOR - 40, 10, FIRE, 0, -0.5, 2);
    await frame();
  }
  // 火柱
  shake = 30; shakeAmp = 2;
  for (let t = 0; t < 34; t++) {
    const w = Math.min(14, t * 2);
    const hgt = Math.min(100, t * 9);
    for (let k = 0; k < 16; k++) {
      const yy = Math.random() * hgt, ww = w * (1 - yy / 140);
      addPx(d.x + (Math.random() * 2 - 1) * ww, FLOOR - yy, 8 + (Math.random() * 8 | 0), FIRE, 0, -1.2, 2);
    }
    for (let k = 0; k < 3; k++) addPx(d.x + (Math.random() * 2 - 1) * 3, FLOOR - Math.random() * hgt, 6, ['#ffffff', '#fff2a0'], 0, -1, 2);
    if (t === 10) { flashA = 0.8; }
    if (t === 12) resolve(a, d, o, d.x, FLOOR - 24);
    await frame();
  }
  await wait(10);
  darkTarget = 0;
  a.pose = 'idle';
  await wait(18);
  await finish(a, d);
}

/* ----- アーチャー（弓） ----- */
const ARROW_COOL = ['#ffffff', '#fff6d0', '#e8d090', '#b09050'];
function drawArrowFx(x, y, dir, hot) {
  // 飛んでいる矢：柄と矢じり（1コマだけ残る点で描く）
  for (let k = 0; k < 10; k++) addPx(x - dir * k, y, 2, k < 2 ? ['#f4f8ff'] : ['#a07848']);
  addPx(x - dir * 9, y - 1, 2, ['#d03a3a']); addPx(x - dir * 9, y + 1, 2, ['#7a1e22']);
  if (hot) for (let k = 0; k < 6; k++) addPx(x - dir * (10 + k * 3), y + (Math.random() * 2 - 1), 10, HOT, 0, 0, 2);
}
async function bowAttack(a, d, o) {
  if (SPR[a.kind] && SPR[a.kind].frames.full) return bowAttack2(a, d, o);
  a.front = true;
  a.pose = 'aim'; await wait(14);
  a.pose = 'shot';
  const y = FLOOR - 21;
  let x = a.x + a.dir * 20;
  const end = o.hit ? d.x + d.dir * 4 : d.x + a.dir * 60;
  let dodged = false;
  while ((end - x) * a.dir > 0) {
    x += a.dir * 9; drawArrowFx(x, y, a.dir, false);
    if (!o.hit && !dodged && Math.abs(x - d.x) < 30) { dodged = true; resolve(a, d, o, 0, 0); }
    await frame();
  }
  if (o.hit) await resolve(a, d, o, d.x + d.dir * 4, y);
  await wait(20);
  a.pose = 'idle';
  await finish(a, d);
}
// v1.9.7:アーチャーの通常攻撃(ガトー採用 案B)
// 矢筒から矢を抜く → つがえる → ほおまで引き絞る → 放す(弦がふるえ、体が少し後ろへ)
// 男:その場でどっしり構え、ゆっくり引き絞る。女:一歩踏み込んで、素早く引いて射る
async function bowAttack2(a, d, o) {
  a.front = true;
  const quick = a.base === 'archer_f';
  const T1 = quick ? [6, 4, 8, 10] : [12, 9, 20, 16];   // 抜く・つがえる・引き絞る・残心
  if (quick) {                                          // 一歩踏み込む
    const tx = a.x + a.dir * 16;
    for (let i = 0; i < 8; i++) { a.x = Math.round(a.x + (tx - a.x) / (8 - i)); a.pose = i < 4 ? 'run1' : 'run3'; await frame(); }
    a.x = tx; dust(a.x, 3, 1);
  }
  a.pose = 'draw'; await wait(T1[0]);
  a.pose = 'nock'; await wait(T1[1]);
  a.pose = 'full';
  for (let i = 0; i < T1[2]; i++) { if (!quick && i > T1[2] - 8 && i % 2 === 0) addPx(a.x + a.dir * 22, FLOOR - 24, 6, ['#fff6d0'], 0, 0, 1); await frame(); }
  // 放す
  const y = FLOOR - 24;
  let x = a.x + a.dir * 22;
  const end = o.hit ? d.x + d.dir * 4 : d.x + a.dir * 60;
  const sp = quick ? 11 : 10;
  let dodged = false, n = 0;
  a.x -= a.dir * (quick ? 1 : 2);
  while ((end - x) * a.dir > 0) {
    a.pose = n < 6 ? (n % 2 ? 'shot2' : 'shotv') : 'shot2';
    x += a.dir * sp; drawArrowFx(x, y, a.dir, false);
    if (!o.hit && !dodged && Math.abs(x - d.x) < 30) { dodged = true; resolve(a, d, o, 0, 0); }
    n++; await frame();
  }
  for (; n < 6; n++) { a.pose = n % 2 ? 'shot2' : 'shotv'; await frame(); }
  if (o.hit) await resolve(a, d, o, d.x + d.dir * 4, y);
  a.pose = 'shot2'; await wait(o.two && d.hp > 0 ? 6 : T1[3]);
  if (o.two && d.hp > 0) { await (quick ? bowFollowF : bowFollowM)(a, d, o.two); a.pose = 'shot2'; await wait(12); }
  a.pose = 'idle';
  await finish(a, d);
}
// 斜めに飛ぶ矢(dx,dy の向き)
function drawArrowD(x, y, dx, dy) {
  const L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  for (let k = 0; k < 10; k++) addPx(x - ux * k, y - uy * k, 2, k < 2 ? ['#f4f8ff'] : ['#a07848']);
  addPx(x - ux * 9 + uy, y - uy * 9 - ux, 2, ['#d03a3a']); addPx(x - ux * 9 - uy, y - uy * 9 + ux, 2, ['#7a1e22']);
}
// v1.9.7:追撃(アーチャー男) 左にくるりとターン → かがんだまま2射(2本目でダメージ)(ガトー指示)
async function bowFollowM(a, d, o) {
  const dir0 = a.dir;
  a.pose = 'idle';
  for (let i = 0; i < 12; i++) {                 // その場で1回転(背を向けて、また前へ)
    a.dir = (i >= 3 && i < 9) ? -dir0 : dir0;
    a.pose = (i % 6 < 3) ? 'dodge' : 'idle';
    a.dy = -Math.round(Math.sin(i / 11 * Math.PI) * 4);
    if (i % 3 === 0) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.3, pose: a.pose, dir: a.dir });
    await frame();
  }
  a.dir = dir0; a.dy = 0;
  a.pose = 'kdraw'; dust(a.x, 4, 1); await wait(4);
  const y = FLOOR - 16;
  for (let s = 0; s < 2; s++) {
    a.pose = 'kdraw'; await wait(4);
    a.pose = 'kfull'; await wait(5);
    let x = a.x + a.dir * 22, n = 0, dodged = false;
    const last = s === 1, ay = y + (s ? 2 : -1);
    const end = o.hit ? d.x + d.dir * 4 : d.x + a.dir * 60;
    while ((end - x) * a.dir > 0) {
      a.pose = n < 4 ? (n % 2 ? 'kshot' : 'kshotv') : 'kshot';
      x += a.dir * 12; drawArrowFx(x, ay, a.dir, false);
      if (last && !o.hit && !dodged && Math.abs(x - d.x) < 30) { dodged = true; resolve(a, d, o, 0, 0); }
      n++; await frame();
    }
    if (o.hit && !last) { spark(d.x + d.dir * 4, ay, false); d.flash = 3; d.pose = 'hurt'; }
  }
  if (o.hit) await resolve(a, d, o, d.x + d.dir * 4, y + 2);
  a.pose = 'kshot'; await wait(6);
}
// v1.9.7:追撃(アーチャー女) 後ろへ跳び、空中で引き絞って斜め下へ射る
async function bowFollowF(a, d, o) {
  const fl = (p) => p + ((T >> 2) & 1 ? '_b' : '');   // スカートがふわっと波打つ(2コマを交互に)
  const sx = a.x, tx = a.x - a.dir * 26, N = 22, H = 30;
  let shotAt = -1, arrow = null, dodged = false;
  for (let i = 1; i <= N + 18; i++) {
    if (i <= N) {
      const t = i / N;
      a.x = Math.round(sx + (tx - sx) * t); a.dy = -Math.round(Math.sin(t * Math.PI) * H);
      a.pose = fl(i < 4 ? 'airup' : (i < 11 ? 'airfull' : 'airshot'));
      if (i === 11) {
        const x0 = a.x + a.dir * 22, y0 = FLOOR - 24 + a.dy;
        const ex = o.hit ? d.x + d.dir * 4 : d.x + a.dir * 40, ey = o.hit ? FLOOR - 20 : FLOOR - 2;
        arrow = { x: x0, y: y0, vx: (ex - x0) / 8, vy: (ey - y0) / 8, n: 0 };
        addPx(x0, y0, 6, ['#fff6d0'], 0, 0, 2);
      }
      if (i === N) { dust(a.x, 4, 1); a.pose = 'crouch'; }
    }
    if (arrow && arrow.n < 8) {
      arrow.x += arrow.vx; arrow.y += arrow.vy; arrow.n++;
      drawArrowD(arrow.x, arrow.y, arrow.vx, arrow.vy);
      if (!o.hit && !dodged && arrow.n >= 5) { dodged = true; resolve(a, d, o, 0, 0); }
      if (arrow.n === 8) {
        if (o.hit) resolve(a, d, o, d.x + d.dir * 4, FLOOR - 20);
        else for (let k = 0; k < 4; k++) addPx(arrow.x, FLOOR - 1, 10, ['#c8a46a', '#a07848'], (Math.random() - 0.5), -1, 1);
      }
    }
    if (i > N && (!arrow || arrow.n >= 8)) break;
    await frame();
  }
  a.dy = 0; a.pose = 'crouch'; await wait(8);
}
// 必殺「閃光の一矢」：片ひざをついて狙いを定め、光る矢を放つ（相手を貫いて画面の外へ）
async function bowCrit(a, d, o) {
  if (SPR[a.kind] && SPR[a.kind].frames.kfull) return a.base === 'archer_f' ? bowCritF(a, d, o) : bowCritM(a, d, o);
  a.front = true;
  a.pose = 'kneel'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'aim');
  const y = FLOOR - 19;
  for (let i = 0; i < 18; i++) {      // 矢じりに光が集まる
    const ang = Math.random() * Math.PI * 2;
    addPx(a.x + a.dir * 20 + Math.cos(ang) * 10, y + Math.sin(ang) * 10, 8, HOT, -Math.cos(ang) * 1.2, -Math.sin(ang) * 1.2);
    await frame();
  }
  a.pose = 'shot'; flashA = 0.4;
  let x = a.x + a.dir * 20, hit = false;
  while (x > -20 && x < W + 20) {
    x += a.dir * 14; drawArrowFx(x, y, a.dir, true);
    if (!hit && (x - d.x) * a.dir > -4) { hit = true; resolve(a, d, o, d.x, y); const xp = []; for (let k = -40; k <= 40; k++) { xp.push([d.x + k, y, '#ffffff']); xp.push([d.x + k, y + 1, '#ffe070']); } marks.push({ k: 'x', px: xp, life: 24 }); }
    await frame();
  }
  await wait(30);
  darkTarget = 0;
  a.pose = 'idle';
  await finish(a, d);
}

// v1.9.7:必殺(アーチャー男)「閃光の一矢」 片ひざをつき、光をためてから放つ。光の矢は相手を貫いて画面の外へ(ガトー採用 案D)
async function bowCritM(a, d, o) {
  a.front = true;
  a.pose = 'kdraw'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'kfull');
  a.pose = 'kdraw'; await wait(6);
  a.pose = 'kfull';
  const y = FLOOR - 16, tx = a.x + a.dir * 22;
  for (let i = 0; i < 36; i++) {                 // 矢じりに光が集まる(だんだん強く)
    const r = 18 - i * 0.35;
    for (let k = 0; k < 2; k++) { const g = Math.random() * Math.PI * 2; addPx(tx + Math.cos(g) * r, y + Math.sin(g) * r, 8, HOT, -Math.cos(g) * r / 9, -Math.sin(g) * r / 9, 1); }
    if (i > 20) addPx(tx, y, 3, ['#ffffff', '#fff6c8'], 0, 0, 2 + (i % 3));
    if (i % 8 === 0) ring(tx, y, 3, ['#ffffff', '#fff2a0', '#f0c040'], 10, 1.2);
    await frame();
  }
  flashA = 0.5; a.x -= a.dir * 3;
  let x = tx, hit = false, n = 0;
  while (x > -20 && x < W + 20) {
    a.pose = n < 6 ? (n % 2 ? 'kshot' : 'kshotv') : 'kshot';
    x += a.dir * 14; drawArrowFx(x, y, a.dir, true);
    if (!hit && (x - d.x) * a.dir > -4) { hit = true; resolve(a, d, o, d.x, y); const xp = []; for (let k = -40; k <= 40; k++) { xp.push([d.x + k, y, '#ffffff']); xp.push([d.x + k, y + 1, '#ffe070']); } marks.push({ k: 'x', px: xp, life: 24 }); }
    n++; await frame();
  }
  await wait(30);
  darkTarget = 0;
  a.pose = 'idle';
  await finish(a, d);
}
// v1.9.7:必殺(アーチャー女)「光雨の三矢」 真上へ高く跳び、空中で光をため、光の矢を3本、扇の形に降らせる(3本目でダメージ)
async function bowCritF(a, d, o) {
  const fl = (p) => p + ((T >> 2) & 1 ? '_b' : '');   // スカートがふわっと波打つ
  a.front = true;
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'tfull');
  a.pose = 'crouch'; await wait(6); dust(a.x, 6, 1);
  const H = 62, sx = a.x;
  for (let i = 1; i <= 12; i++) { a.dy = -Math.round(H * Math.sin(i / 12 * Math.PI / 2)); a.pose = fl('airup'); if (i % 3 === 0) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.35, pose: a.pose }); await frame(); }
  a.pose = fl('tfull');
  const hx = () => a.x + a.dir * 24, hy = () => FLOOR - 15 + a.dy;   // 斜め右下に向けた弓の矢じり
  for (let i = 0; i < 22; i++) {                 // 空中で止まって光をためる
    a.dy = -H + Math.round(Math.sin(i / 6) * 1); a.pose = fl('tfull');
    const g = Math.random() * Math.PI * 2, r = 14;
    addPx(hx() + Math.cos(g) * r, hy() + Math.sin(g) * r, 8, HOT, -Math.cos(g) * 1.6, -Math.sin(g) * 1.6, 1);
    if (i % 7 === 0) ring(hx(), hy(), 3, ['#ffffff', '#fff2a0', '#f0c040'], 10, 1.1);
    await frame();
  }
  const rec = o.q && o.q[0];
  const blocked = rec && (rec.ward || rec.guarded || !rec.hit);
  const offs = [-14, 0, 14];
  const arrows = [];
  let fired = 0, landed = 0, t = 0;
  while (landed < 3) {
    if (fired < 3 && t % 5 === 0) {                // 5コマごとに1本ずつ
      a.pose = fl('tshot'); flashA = 0.25;
      const x0 = hx(), y0 = hy(), ex = d.x + offs[fired] + (blocked && fired === 2 ? a.dir * 30 : 0), ey = FLOOR - 4;
      arrows.push({ x: x0, y: y0, vx: (ex - x0) / 7, vy: (ey - y0) / 7, n: 0, last: fired === 2 });
      fired++;
    } else if (t % 5 === 2) a.pose = fl('tfull'); else if (t % 5 !== 0) a.pose = a.pose.startsWith('tshot') ? fl('tshot') : fl('tfull');
    for (const ar of arrows) {
      if (ar.n >= 7) continue;
      ar.x += ar.vx; ar.y += ar.vy; ar.n++;
      drawArrowD(ar.x, ar.y, ar.vx, ar.vy);
      for (let k = 0; k < 3; k++) addPx(ar.x - ar.vx * k * 0.4, ar.y - ar.vy * k * 0.4, 8, HOT, 0, 0, 2);
      if (ar.n === 7) {
        landed++;
        ring(ar.x, FLOOR - 3, 2, ['#ffffff', '#fff2a0', '#f0c040'], 12, 1.6);
        for (let k = -6; k <= 6; k++) addPx(ar.x + k, FLOOR - 2, 10, ['#ffffff', '#ffe070']);
        if (ar.last) resolve(a, d, o, d.x, FLOOR - 20);
        else if (!blocked) { spark(ar.x, FLOOR - 18, false); d.flash = 4; d.pose = 'hurt'; shake = 4; shakeAmp = 1; }
      }
    }
    t++; await frame();
  }
  for (let i = 0; i < 12; i++) { a.pose = fl('tshot'); await frame(); }
  for (let i = 1; i <= 10; i++) { a.dy = -Math.round(H * (1 - i / 10)); a.pose = fl('airup'); await frame(); }
  a.dy = 0; a.x = sx; a.pose = 'crouch'; dust(a.x, 6, 1); await wait(16);
  darkTarget = 0;
  a.pose = 'idle';
  await finish(a, d);
}

/* ----- シーフ（ナイフ） ----- */
async function knifeAttack(a, d, o) {
  // 通常攻撃：低く構えて一気に駆け抜け、すれちがいざまにダガーで斬る（相手の後ろへ抜ける）
  a.front = true;
  await moveTo(a, d.x - a.dir * 46, 6);
  a.pose = 'crouch'; await wait(6);
  a.pose = 'swing';
  const tx = d.x + a.dir * 30;
  let cut = false;
  while (a.x !== tx) {
    a.ghosts.push({ x: a.x, dy: 0, a: 0.45, pose: 'swing' });
    a.x += a.dir * Math.min(10, Math.abs(tx - a.x));
    for (let k = 0; k < 5; k++) addPx(a.x - a.dir * k * 2, FLOOR - 17 + (k % 2), 6, COOL);
    if (!cut && (a.x - d.x) * a.dir > 4) {
      cut = true;
      if (o.hit) for (let k = -10; k <= 10; k++) addPx(d.x + k, FLOOR - 20 - k * 0.5, 10, COOL);
      resolve(a, d, o, d.x + d.dir * 2, FLOOR - 19);
    }
    await frame();
  }
  a.pose = 'crouch'; dust(a.x, 6, 1);
  if (o.two && d.hp > 0) await knifeFollow(a, d, o.two);
  await wait(24);
  await finishSword(a, d);
}
// 追撃（シーフ）：切り抜けた先で振り向かず、後ろへ下がりながら左手の逆手ダガーで背後の相手を突き刺す
async function knifeFollow(a, d, o) {
  await wait(4);
  const tx = d.x + a.dir * 20;            // 背中合わせの位置まで後ろ向きに下がる
  a.pose = 'crouch';
  while ((a.x - tx) * a.dir > 0) { a.x -= a.dir * Math.min(4, (a.x - tx) * a.dir); await frame(); }
  a.pose = 'backstab';
  for (let i = 0; i < 2; i++) { a.x -= a.dir; await frame(); }
  thrustLine(a.x - a.dir * 14, d.x - a.dir * 4, FLOOR - 19, false);
  const sx = d.x - a.dir * 4, sy = FLOOR - 19;
  if (o.hit) {
    // 突き刺したまましばらく止める（相手は小刻みにふるえる）
    d.pose = 'hurt'; d.flash = 3;
    for (let i = 0; i < 18; i++) {
      if (i % 4 === 0) { d.x += (i % 8 === 0 ? 1 : -1); addPx(sx + (Math.random() * 4 - 2), sy + (Math.random() * 4 - 2), 6, ['#ffffff', '#e0c8ff']); }
      await frame();
    }
    // 刃をひねる：刺した所から放射状に影の刃が走り、閃光
    flashA = 0.5;
    for (let k = 0; k < 8; k++) {
      const ang = k / 8 * Math.PI * 2 + Math.PI / 8;
      for (let r = 2; r < 16; r++) addPx(sx + Math.cos(ang) * r, sy + Math.sin(ang) * r, 6 + (16 - r), ['#ffffff', '#e8d0ff', '#b080f0', '#6a30b0', '#2a1040']);
    }
    for (let i = 0; i < 16; i++) { const ang = Math.random() * Math.PI * 2, v = 1 + Math.random() * 1.6; addPx(sx, sy, 14, ['#ffffff', '#c8a0ff', '#7a40c0', '#2a1040'], Math.cos(ang) * v, Math.sin(ang) * v, 2); }
    await wait(3);
  }
  await resolve(a, d, o, sx, sy);
  await wait(10);
  a.pose = 'crouch';
}
// 必殺「影走り」：一瞬で消える → 相手の懐に現れる → 一閃 → 静止の後、とどめ
async function knifeCrit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 56, 6);
  a.pose = 'crouch'; a.glow = 80; darkTarget = 0.75;
  await cutIn(a, 'crouch');
  await wait(6);
  // 一瞬で消える（残像だけが残る）
  a.ghosts.push({ x: a.x, dy: 0, a: 0.7, pose: 'crouch' });
  a.alpha = 0; dust(a.x, 6, 1.4);
  await wait(7);
  // 相手の懐に現れる
  a.x = d.x - a.dir * 14; a.pose = 'crouch'; a.alpha = 1;
  for (let k = 0; k < 8; k++) addPx(a.x + (Math.random() * 10 - 5), FLOOR - Math.random() * 30, 8, ['#ffffff', '#c8d0ff', '#6a70a0'], 0, -0.4);
  await wait(5);
  // 一閃：横一文字の光が走り、相手の後ろへ抜ける
  a.pose = 'swing'; flashA = 0.5;
  const y = FLOOR - 18, x0 = a.x;
  const tx = d.x + a.dir * 26;
  while (a.x !== tx) { a.ghosts.push({ x: a.x, dy: 0, a: 0.5, pose: 'swing' }); a.x += a.dir * Math.min(14, Math.abs(tx - a.x)); await frame(); }
  const xp = [];
  for (let x = Math.min(x0, tx) - 10; x <= Math.max(x0, tx) + 10; x++) { xp.push([x, y, '#ffffff']); xp.push([x, y + 1, '#c8d0ff']); }
  marks.push({ k: 'x', px: xp, life: 34 });
  // 背中を向けたまま静止 → 斬られたことに気づく
  a.pose = 'crouch';
  await wait(22);
  await resolve(a, d, o, d.x, y);
  darkTarget = 0;
  await wait(18);
  await finishSword(a, d);
}

/* ----- クレリック（光魔法） ----- */
const LIGHT = ['#ffffff', '#fffbe0', '#fff0a0', '#e8d070', '#a0a8e0'];
async function lightAttack(a, d, o) {
  a.front = true;
  await moveTo(a, a.x + a.dir * 10, 2);
  a.pose = 'cast'; a.glow = 20;
  // 相手の頭上に光の粒が集まり、まとめて降りそそぐ
  const tx = d.x, ty = FLOOR - 56;
  for (let i = 0; i < 16; i++) {
    const ang = Math.random() * Math.PI * 2;
    addPx(tx + Math.cos(ang) * 16, ty + Math.sin(ang) * 8, 10, LIGHT, -Math.cos(ang) * 1.5, -Math.sin(ang) * 0.8, 2);
    await frame();
  }
  if (!o.hit) resolve(a, d, o, 0, 0);
  for (let i = 0; i < 8; i++) {
    for (let k = 0; k < 6; k++) addPx(tx + (Math.random() * 6 - 3), ty + i * 6 + Math.random() * 6, 10, LIGHT, 0, 1.5, 2);
    await frame();
  }
  for (let i = 0; i < 20; i++) { const ang = i / 20 * Math.PI * 2; addPx(tx, FLOOR - 18, 14, LIGHT, Math.cos(ang) * 2, Math.sin(ang) * 1.4, 2); }
  if (o.hit) await resolve(a, d, o, tx, FLOOR - 20); else await wait(10);
  a.pose = 'idle';
  await wait(20);
  await finish(a, d);
}
// 必殺「聖光の十字」：本を掲げる → 天から光の柱 → 横にも光が走って十字になる
async function lightCrit(a, d, o) {
  a.front = true;
  await moveTo(a, a.x + a.dir * 10, 2);
  a.pose = 'raise'; a.glow = 110; darkTarget = 0.75;
  await cutIn(a, 'raise');
  const cx = d.x, cy = FLOOR - 22;
  for (let t = 0; t < 14; t++) {     // 光の柱が上から降りる
    const yb = Math.min(FLOOR, t * 8);
    for (let y = 0; y < yb; y += 2) addPx(cx + (Math.random() * 4 - 2), y, 3, LIGHT, 0, 0, 2);
    await frame();
  }
  for (let t = 0; t < 12; t++) {     // 横に走る
    const w = t * 4;
    for (let x = -w; x <= w; x += 2) addPx(cx + x, cy + (Math.random() * 2 - 1), 3, LIGHT, 0, 0, 2);
    for (let y = 0; y < FLOOR; y += 2) addPx(cx + (Math.random() * 4 - 2), y, 3, LIGHT, 0, 0, 2);
    await frame();
  }
  flashA = 0.9;
  const xp = [];
  for (let k = -40; k <= 40; k++) { xp.push([cx + k, cy, '#ffffff']); xp.push([cx + k, cy + 1, '#fff0a0']); }
  for (let y = 10; y < FLOOR; y++) { xp.push([cx, y, '#ffffff']); xp.push([cx + 1, y, '#fff0a0']); }
  marks.push({ k: 'x', px: xp, life: 30 });
  for (let i = 0; i < 30; i++) { const ang = Math.random() * Math.PI * 2, v = 1 + Math.random() * 2.5; addPx(cx, cy, 20, LIGHT, Math.cos(ang) * v, Math.sin(ang) * v, 2); }
  shake = 14; shakeAmp = 2;
  await resolve(a, d, o, cx, cy);
  darkTarget = 0;
  a.pose = 'idle';
  await wait(26);
  await finish(a, d);
}

/* ----- 重歩兵（槍と大盾） ----- */
// 重いので歩いて近づく
async function walkTo(u, tx, speed) {
  while (u.x !== tx) {
    const d = tx - u.x; u.x += Math.sign(d) * Math.min(speed, Math.abs(d));
    u.pose = 'run' + (((T >> 3) & 3) + 1);
    if ((T & 15) === 0) { shake = Math.max(shake, 2); shakeAmp = 1; }
    await frame();
  }
}
// 通常攻撃：盾を前に出して歩み寄り、盾の横から槍を突き出す
async function armorAttack(a, d, o) {
  a.front = true;
  await walkTo(a, d.x - a.dir * a.range, 2);
  a.pose = 'ready'; await wait(10);
  a.pose = 'thrust';
  for (let i = 0; i < 3; i++) { a.x += a.dir * 2; await frame(); }
  thrustLine(a.x + a.dir * 32, d.x + a.dir * 6, FLOOR - 18, false);
  await resolve(a, d, o, d.x + d.dir * 5, FLOOR - 18);
  await wait(20);
  await armorFinish(a, d);
}
// 重歩兵は跳ばずに歩いて戻る
async function armorFinish(a, d) {
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) {
      d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40;
      koBubbles(d, i);
      await frame();
    }
    d.alpha = 0;
  }
  const ret = d.hp > 0 ? (async () => { d.pose = 'idle'; await wait(6); await moveTo(d, d.home, 2, false); })() : null;
  const dir = a.dir; a.dir = a.home < d.home ? 1 : -1;
  if (a.x !== a.home) { a.dir = Math.sign(a.home - a.x); await walkTo(a, a.home, 3); }
  a.dir = dir; a.pose = 'idle';
  if (ret) await ret;
  a.front = false;
  await wait(12);
}
// 必殺「鉄壁突撃」：盾を構えて突進し体当たり → よろけた相手を槍で貫く
async function armorCrit(a, d, o) {
  a.front = true;
  await walkTo(a, d.x - a.dir * 64, 2);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'bash');
  a.pose = 'bash';
  const tx = d.x - a.dir * 22;
  while (a.x !== tx) {
    a.ghosts.push({ x: a.x, dy: 0, a: 0.4, pose: 'bash' });
    a.x += a.dir * Math.min(6, Math.abs(tx - a.x));
    dust(a.x - a.dir * 6, 2, 1);
    await frame();
  }
  // 盾の体当たり
  spark(d.x - a.dir * 4, FLOOR - 22, false); shake = 10; shakeAmp = 2; d.flash = 6;
  for (let i = 0; i < 6; i++) { d.x += a.dir * 2; await frame(); }
  d.pose = 'hurt';
  a.pose = 'ready'; await wait(8);
  a.pose = 'thrust';
  for (let i = 0; i < 3; i++) { a.x += a.dir * 3; await frame(); }
  thrustLine(a.x + a.dir * 32, d.x + a.dir * 10, FLOOR - 18, true);
  await resolve(a, d, o, d.x, FLOOR - 18);
  darkTarget = 0;
  await wait(24);
  await armorFinish(a, d);
}

/* ----- v33見本:重歩兵の新しいモーション(ガトー:シリアスに・アーマーらしく重く) -----
   一歩一歩 大地を踏みしめて歩く(漆黒の騎士と同じ脚の動き。少しだけ早足)。攻撃のあとは戻らず、その場で待機する。
   通常=低い構えのまま腰を落として槍を引き、力を溜める → 踏み込んで下から突き上げる
   追撃=盾で押し込んで体勢を崩す → 槍を低く構え直す → 下から突き上げる
   必殺「鉄壁突撃」=片ひざをつき盾を地面に打ち据えて力をためる → 盾を構えて重い突進 → 激突 → 渾身の突きで貫く
   ARMOR_NEW_ON=false(BattleAnim._armorNew(false))で今までの動き */
let ARMOR_NEW_ON = true;
const ARMOR_STEP = 16, ARMOR_PH = [4, 8, 12];
async function armorWalk(u, tx) {
  const dir = Math.sign(tx - u.x);
  if (!dir) return;
  const back = dir !== u.dir;   // 近すぎるときは前を向いたまま下がる
  let leg = back ? 2 : 1;
  while (u.x !== tx) {
    const rem = Math.abs(tx - u.x), sc = Math.min(1, rem / ARMOR_STEP);
    const x0 = u.x, ph = back ? [3, 2, 1] : [1, 2, 3], wt = [5, 7, 5];
    for (let j = 0; j < 3; j++) {
      const i = ph[j];
      u.pose = 's' + leg + '_' + i;
      const off = back ? ARMOR_STEP - ARMOR_PH[i - 1] : ARMOR_PH[i - 1];
      u.x = x0 + dir * Math.round(off * sc);
      await wait(wt[j]);
    }
    u.x = x0 + dir * Math.round(ARMOR_STEP * sc);
    if (Math.abs(tx - u.x) < 1 || sc < 1) u.x = tx;
    u.pose = back ? (leg === 1 ? 'stA' : 'stB') : (leg === 1 ? 'stB' : 'stA');
    shake = Math.max(shake, 3); shakeAmp = 1;   // ずしん
    dust(u.x + u.dir * (back ? -8 : 8), 5, 0.8);
    await wait(9);
    leg = leg === 1 ? 2 : 1;
  }
}
// 攻撃のあと:元の場所へは戻らず、相手と間合いを取り直してその場で構える(漆黒の騎士に近い)
async function armorStay(a, d) {
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) { d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40; koBubbles(d, i); await frame(); }
    d.alpha = 0;
  }
  // 突きで踏み込んだぶん、前を向いたまま踏みしめて下がり、間合いを取り直す(そこを新しい立ち位置にする)。
  //   相手はそのあとで元の位置へ戻る(重なって見えないように)
  if (d.hp > 0) { d.pose = 'idle'; await armorWalk(a, d.home - a.dir * a.range); }
  a.pose = 'idle'; a.home = a.x;
  if (d.hp > 0) await moveTo(d, d.home, 2, false);
  a.front = false;
  await wait(12);
}
// 外れたとき:盾を高く構え直して、ひと呼吸
async function armorRegroup(a, d) {
  if (d.pose !== 'dodge') return;
  a.pose = 'guard'; await wait(14);
}
// 通常の1段目(5回目・ガトー指示):歩きと同じ低い構えから、腰を深く落として槍を後ろへ引き、力を溜める → 踏み込んで下から突き上げる
async function armorLowThrust(a, d, o) {
  a.pose = 'tame'; shake = Math.max(shake, 3); shakeAmp = 1; dust(a.x - a.dir * 4, 6, 1);
  const cols = ['#ffffff', '#c8d4f0', '#7a96e0'];
  for (let i = 0; i < 24; i++) {          // 槍の穂先へ力が集まる
    if (i % 2 === 0) { const g = Math.random() * Math.PI * 2; addPx(a.x + a.dir * 18 + Math.cos(g) * 12, FLOOR - 24 + Math.sin(g) * 9, 10, cols, -Math.cos(g) * 1.1, -Math.sin(g) * 0.8); }
    if (i === 18) addPx(a.x + a.dir * 18, FLOOR - 24, 8, ['#ffffff']);
    await frame();
  }
  a.pose = 'rise';
  for (let i = 0; i < 4; i++) { a.x += a.dir * 3; a.ghosts.push({ x: a.x, dy: 0, a: 0.35, pose: 'rise' }); await frame(); }
  dust(a.x - a.dir * 6, 8, 1.2); shake = Math.max(shake, 4); shakeAmp = 1;
  for (let k = 0; k < 12; k++) addPx(d.x - d.dir * 6 + k * a.dir, FLOOR - 12 - k, 8, ['#ffffff', '#f0dcff', '#c8a0ff', '#8a50d0']);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 24);
}
async function armorAttackNew(a, d, o) {
  a.front = true;
  await armorWalk(a, d.x - a.dir * a.range);
  await armorLowThrust(a, d, o);
  await wait(18);
  await armorRegroup(a, d);
  if (o.two && d.hp > 0) await armorFollow(a, d, o.two);
  await wait(16);
  await armorStay(a, d);
}
// 追撃:盾で押し込む → 低く構え直す → 下から突き上げる
async function armorFollow(a, d, o) {
  // 近すぎるときは、前を向いたまま踏みしめて下がり、間合いを取り直す
  if (Math.abs(d.x - a.x) < a.range - 8) await armorWalk(a, d.x - a.dir * (a.range - 6));
  a.pose = 'brace'; await wait(8);
  a.pose = 'shove';
  for (let i = 0; i < 4; i++) { a.x += a.dir * 2; await frame(); }
  if (d.pose !== 'dodge') {
    spark(d.x - d.dir * 6, FLOOR - 24, false); d.flash = 4; d.pose = 'hurt';
    shake = 5; shakeAmp = 1;
    for (let i = 0; i < 6; i++) { d.x += a.dir; await frame(); }
  }
  await wait(6);
  a.pose = 'lowr';
  for (let i = 0; i < 14; i++) { if (i % 3 === 0) addPx(a.x + a.dir * 16, FLOOR - 16, 8, ['#ffffff', '#c8d4f0'], -a.dir * 0.5, 0); await frame(); }
  a.pose = 'upth';
  for (let i = 0; i < 3; i++) { a.x += a.dir * 3; a.ghosts.push({ x: a.x, dy: 0, a: 0.3, pose: 'upth' }); await frame(); }
  for (let k = 0; k < 10; k++) addPx(d.x - d.dir * 4 + k * a.dir, FLOOR - 14 - k, 8, o.crit ? HOT : ['#ffffff', '#f0dcff', '#c8a0ff']);
  dust(a.x, 6, 1);
  await resolve(a, d, Object.assign({}, o, { kb: o.crit ? 10 : 3 }), d.x + d.dir * 4, FLOOR - 24);
  await wait(14);
  await armorRegroup(a, d);
  a.pose = 'idle';
}
// 必殺「鉄壁突撃」
async function armorCritNew(a, d, o) {
  a.front = true;
  await armorWalk(a, d.x - a.dir * 72);
  // 片ひざをつき、盾を地面に打ち据える(地面が割れて小石が跳ねる)→ 力をためる
  a.pose = 'plant'; shake = 8; shakeAmp = 2; rocks(a.x + a.dir * 10, 8); dust(a.x + a.dir * 10, 12, 1.4);
  await wait(10);
  a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'charge');
  const cols = ['#ffffff', '#c8d4f0', '#7a96e0', '#3a5ab0'];
  for (let i = 0; i < 26; i++) {
    const g = Math.random() * Math.PI * 2;
    addPx(a.x + a.dir * 10 + Math.cos(g) * 18, FLOOR - 12 + Math.sin(g) * 12, 10, cols, -Math.cos(g) * 1.4, -Math.sin(g) * 1.0);
    await frame();
  }
  // 盾を構えて突進:重い足音がだんだん速くなる
  a.pose = 'charge';
  const tx = d.x - a.dir * 26;
  let v = 1, t = 0;
  while (a.x !== tx) {
    a.x += a.dir * Math.min(Math.round(v), Math.abs(tx - a.x));
    v = Math.min(7, v + 0.35); t++;
    if (v > 3) a.ghosts.push({ x: a.x, dy: 0, a: 0.35, pose: 'charge' });
    if (t % Math.max(3, 10 - Math.round(v)) === 0) { shake = Math.max(shake, 3); shakeAmp = 1; dust(a.x - a.dir * 6, 3, 1); }
    await frame();
  }
  // 盾ごと激突:相手がよろける
  spark(d.x - a.dir * 6, FLOOR - 24, true); shake = 12; shakeAmp = 2; d.flash = 8; flashA = 0.5;
  d.pose = 'hurt';
  for (let i = 0; i < 8; i++) { d.x += a.dir * 2; await frame(); }
  a.pose = 'lowr'; await wait(6);
  // 渾身の突き:槍が相手を貫き、光が背中へ抜ける
  a.pose = 'drive';
  for (let i = 0; i < 4; i++) { a.x += a.dir * 3; a.ghosts.push({ x: a.x, dy: 0, a: 0.4, pose: 'drive' }); await frame(); }
  thrustLine(a.x + a.dir * 30, d.x + a.dir * 30, FLOOR - 18, true);
  for (let k = 0; k < 14; k++) addPx(d.x, FLOOR - 18, 16, cols, a.dir * (1.5 + Math.random() * 2.5), Math.random() * 1.6 - 0.8, 2);
  await resolve(a, d, o, d.x, FLOOR - 18);
  darkTarget = 0; a.glow = 0;
  await wait(24);
  await armorRegroup(a, d);
  if (o.two && d.hp > 0) await armorFollow(a, d, o.two);
  await wait(12);
  await armorStay(a, d);
}
// 7回目(ガトー「必殺や手槍モーションも今のアーマーと違和感なく」):手槍・魔法の槍・奥義など、ほかの動きのあと。
//   跳んで戻らず、元の立ち位置の近くなら前を向いたまま踏みしめて下がり、遠くまで出ていたら間合いを取り直してそこで構える
async function armorFinishAny(a, d) {
  if (Math.abs(a.x - a.home) > 24) return armorStay(a, d);
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) { d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40; koBubbles(d, i); await frame(); }
    d.alpha = 0;
  }
  const ret = d.hp > 0 ? (async () => { d.pose = 'idle'; await wait(6); await moveTo(d, d.home, 2, false); })() : null;
  if (a.x !== a.home) await armorWalk(a, a.home);
  a.pose = 'idle';
  if (ret) await ret;
  a.front = false;
  await wait(12);
}
// 手槍などを投げる前:重く一歩踏み出す
async function armorThrowStep(a) { await armorWalk(a, a.x + a.dir * ARMOR_STEP); }
const armorAttackSel = (a, d, o) => (ARMOR_NEW_ON ? armorAttackNew : armorAttack)(a, d, o);
const armorCritSel = (a, d, o) => (ARMOR_NEW_ON ? armorCritNew : armorCrit)(a, d, o);

/* ----- バンデット（斧） ----- */
// 通常攻撃：駆け寄って頭の上まで振りかぶり、全身で振り下ろす
async function banditAttack(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * a.range, 4);
  a.pose = 'raise';
  for (let i = 0; i < 4; i++) { a.dy = -i; await frame(); }
  await wait(12);
  a.dy = 0; a.pose = 'swing';
  chopArc(a.x + a.dir * 6, FLOOR - 22, a.dir, 26, false);
  await wait(3);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 18);
  a.pose = 'follow'; dust(a.x + a.dir * 20, 10, 1.4); shake = Math.max(shake, 5); shakeAmp = Math.max(shakeAmp, 1);
  await wait(22);
  await finish(a, d);
}
// 必殺「大旋風」：斧を振り回して回転しながら突進 → 2回斬りつけ → 跳んで真上から叩き割る
async function banditCrit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 62, 4);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'raise');
  const dir0 = a.dir, tx = d.x - dir0 * 22;
  let k = 0;
  while (a.x !== tx) {
    a.x += dir0 * Math.min(4, Math.abs(tx - a.x));
    a.dir = ((k >> 1) & 1) ? -dir0 : dir0; a.pose = 'swing';
    a.ghosts.push({ x: a.x, dy: 0, a: 0.35, pose: 'swing' });
    dust(a.x, 2, 1.6);
    k++; await frame();
  }
  for (let h = 0; h < 2; h++) {
    for (let j = 0; j < 6; j++) { a.dir = (j & 1) ? -dir0 : dir0; await frame(); }
    a.dir = dir0; spark(d.x - dir0 * 4, FLOOR - 20, false); d.flash = 4; shake = 4; shakeAmp = 1;
    await wait(3);
  }
  a.dir = dir0; a.pose = 'raise';
  const sx = a.x;
  for (let i = 1; i <= 12; i++) { a.dy = -Math.round(Math.sin(i / 12 * Math.PI / 2) * 40); a.x = Math.round(sx - dir0 * 4 * i / 12); await frame(); }
  await wait(5);
  a.pose = 'swing';
  const top = a.dy;
  for (let i = 1; i <= 4; i++) { a.dy = Math.round(top * (1 - i / 4)); a.ghosts.push({ x: a.x, dy: a.dy, a: 0.35, pose: 'swing' }); await frame(); }
  a.dy = 0; a.pose = 'follow';
  const cx = a.x + a.dir * 20, px = [];
  for (const s of [-1, 1]) {
    let y = 0, x = 0;
    for (let q = 0; q < 30; q++) { x += s; if (Math.random() < 0.4) y += Math.random() < 0.5 ? -1 : 1; y = Math.max(-1, Math.min(4, y)); px.push([cx + x, FLOOR + 1 + y, '#3a2614']); px.push([cx + x, FLOOR + 2 + y, '#ffd070']); }
  }
  marks.push({ k: 'crack', px, life: 60 });
  rocks(cx, 18); dust(cx, 22, 2.2); shake = 16; shakeAmp = 3;
  await resolve(a, d, o, d.x + d.dir * 2, FLOOR - 16);
  darkTarget = 0;
  await wait(26);
  await finish(a, d);
}

/* ----- 女ソルジャー（両手槍） ----- */
// 通常攻撃：両手で構えた槍で、すばやく二段突き
// v1.9.7:ソルジャー女の通常攻撃(ガトー指示で男と差別化):身を低くして相手の懐へ滑り込み → 下から斜め上へ突き上げる
async function lance2Attack(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * (a.range + 22), 4);
  a.pose = 'slide';
  const tx = d.x - a.dir * (a.range - 6);
  while (a.x !== tx) {
    a.x += a.dir * Math.min(5, Math.abs(tx - a.x));
    if (T % 2 === 0) dust(a.x - a.dir * 6, 2, 0.8);
    await frame();
  }
  await wait(3);
  a.pose = 'upthrust';
  for (let i = 0; i < 2; i++) { a.x += a.dir * 2; a.dy = -i; await frame(); }
  for (let k = 0; k < 22; k++) addPx(a.x + a.dir * (16 + k), FLOOR - 24 - k, 8, ['#ffffff', '#e0ecff', '#a8c8f0', '#5a8ad0']);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 26);
  a.dy = 0;
  if (o.two && d.hp > 0) await lance2Follow(a, d, o.two);
  await wait(20);
  await finish(a, d);
}
// 追撃（ソルジャー女）v1.9.7(ガトー指示で男と差別化):後ろへ小さく跳び退く → 着地の反動で跳び込み、空中から斜め下へ突き下ろす
async function lance2Follow(a, d, o) {
  a.pose = 'dodge';
  const bx = a.x - a.dir * 18;
  for (let i = 1; i <= 7; i++) { a.x = Math.round(a.x + (bx - a.x) * 0.5); a.dy = -Math.round(Math.sin(i / 7 * Math.PI) * 8); await frame(); }
  a.x = bx; a.dy = 0; a.pose = 'crouch'; dust(a.x, 4, 1); await wait(4);
  const sx = a.x, tx = d.x - a.dir * 30;
  a.pose = 'downthrust';
  for (let i = 1; i <= 9; i++) {
    const t = i / 9;
    a.x = Math.round(sx + (tx - sx) * t); a.dy = -Math.round(Math.sin(t * Math.PI) * 22);
    if (i % 2) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.35, pose: 'downthrust' });
    await frame();
  }
  a.dy = 0;
  for (let k = 0; k < 14; k++) addPx(d.x - a.dir * (14 - k), FLOOR - 30 + k, 8, ['#ffffff', '#e0ecff', '#a8c8f0', '#5a8ad0']);
  dust(a.x, 4, 1);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 18);
}
// 必殺「疾風の連槍」：低く構えて駆け込み、三連突き → 体ごと相手を貫いて後ろへ抜ける
async function lance2Crit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 64, 4);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'thrust');
  const near = d.x - a.dir * a.range;
  while (a.x !== near) { a.ghosts.push({ x: a.x, dy: 0, a: 0.45, pose: 'ready' }); a.x += Math.sign(near - a.x) * Math.min(8, Math.abs(near - a.x)); a.pose = 'ready'; await frame(); }
  const ys = [-21, -16, -19];
  for (let p = 0; p < 3; p++) {
    a.pose = 'ready'; a.x -= a.dir * 2; await wait(2);
    a.pose = 'thrust'; a.x += a.dir * 2;
    thrustLine(a.x + a.dir * 34, d.x + a.dir * 6, FLOOR + ys[p], true);
    spark(d.x + d.dir * 4, FLOOR + ys[p], false); d.flash = 3; shake = 3; shakeAmp = 1;
    await wait(4);
  }
  a.pose = 'ready';
  for (let i = 0; i < 6; i++) { a.x -= a.dir; await frame(); }
  await wait(8);
  const tx = d.x + a.dir * 30;
  a.pose = 'thrust';
  while (a.x !== tx) {
    a.ghosts.push({ x: a.x, dy: 0, a: 0.55, pose: 'thrust' });
    a.x += a.dir * Math.min(12, Math.abs(tx - a.x));
    for (let k = 0; k < 8; k++) addPx(a.x - a.dir * k * 2, FLOOR - 19 + (k % 3) - 1, 7, HOT);
    await frame();
  }
  const xp = [];
  for (let k = -24; k <= 24; k++) { xp.push([d.x + k, FLOOR - 19, '#ffffff']); xp.push([d.x + k, FLOOR - 18, '#ffe070']); }
  marks.push({ k: 'x', px: xp, life: 26 });
  await wait(8);
  await resolve(a, d, o, d.x, FLOOR - 19);
  darkTarget = 0;
  await wait(18);
  await finishSword(a, d);
}

/* ----- 男魔道士（炎） ----- */
// 通常攻撃「エルファイアー」：足元から炎の波が地をはって走り、相手の足元で燃え上がる
async function fire2Attack(a, d, o) {
  a.front = true;
  await moveTo(a, a.x + a.dir * 10, 2);
  a.pose = 'cast'; a.glow = 20;
  for (let i = 0; i < 10; i++) { addPx(a.x + a.dir * 17 + (Math.random() * 6 - 3), FLOOR - 24 + (Math.random() * 6 - 3), 10, FIRE, 0, -0.5); await frame(); }
  let x = a.x + a.dir * 12;
  const end = d.x;
  let dodged = false;
  while ((end - x) * a.dir > 0) {
    x += a.dir * 5;
    for (let k = 0; k < 5; k++) addPx(x + (Math.random() * 6 - 3), FLOOR - Math.random() * 3, 14 + (Math.random() * 6 | 0), FIRE, 0, -(0.8 + Math.random() * 1.4), 2);
    if (!o.hit && !dodged && Math.abs(x - d.x) < 26) { dodged = true; resolve(a, d, o, 0, 0); }
    await frame();
  }
  for (let t = 0; t < 10; t++) {
    for (let k = 0; k < 8; k++) addPx(end + (Math.random() * 14 - 7), FLOOR - Math.random() * 4, 16, FIRE, (Math.random() - 0.5) * 0.4, -(1.5 + Math.random() * 2.5), 2);
    if (t === 3 && o.hit) resolve(a, d, o, d.x, FLOOR - 16);
    await frame();
  }
  a.pose = 'idle';
  await wait(24);
  await finish(a, d);
}
// 必殺「焦熱の流星」：本を掲げる → 空が赤く光り、燃える岩が3つ斜めに降りそそぐ
async function fire2Crit(a, d, o) {
  a.front = true;
  await moveTo(a, a.x + a.dir * 10, 2);
  a.pose = 'raise'; a.glow = 120; darkTarget = 0.75;
  await cutIn(a, 'raise');
  await wait(8);
  for (let m = 0; m < 3; m++) {
    const ex = d.x + (m - 1) * 10, ey = FLOOR - 14;
    let x = ex - a.dir * 70, y = -10;
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const px = x + (ex - x) * i / n, py = y + (ey - y) * i / n;
      for (let k = 0; k < 12; k++) addPx(px + (Math.random() * 8 - 4), py + (Math.random() * 8 - 4), 16, FIRE, 0, -0.3, 3);
      addPx(px - 2, py - 2, 3, ['#5a1a10'], 0, 0, 6);
      addPx(px - 1, py - 1, 3, ['#ffe080'], 0, 0, 4);
      await frame();
    }
    fireBurst(ex, ey, 30, 2.4); rocks(ex, 6); shake = 8; shakeAmp = 2; d.flash = 4;
    if (m === 2) { flashA = 0.7; await resolve(a, d, o, d.x, FLOOR - 18); }
    else await wait(3);
  }
  darkTarget = 0;
  a.pose = 'idle';
  await wait(26);
  await finish(a, d);
}

/* ----- レンジャー（剣） ----- */
// 通常：剣を後ろに流して駆け込み、肩の上まで引いてから体ごとひねって大きく横に斬る
async function heroAttack(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * a.range, 5);
  a.pose = 'raise'; await wait(8);
  a.pose = 'swing'; a.x += a.dir * 3;
  slashArc(a.x + a.dir * 6, FLOOR - 22, a.dir, 22, false, -70, 50);
  await wait(2);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 21);
  a.pose = 'follow';
  if (o.two && d.hp > 0) await heroFollow(a, d, o.two);
  await wait(22);
  await finish(a, d);
}
// 追撃（レンジャー）：振り抜いた剣を下に返し、もう一歩踏み込んで下から斜めに斬り上げる
async function heroFollow(a, d, o) {
  await wait(4);
  a.pose = 'low'; await wait(6);
  for (let i = 0; i < 3; i++) { a.x += a.dir * 2; await frame(); }
  a.pose = 'upcut';
  slashArc(a.x + a.dir * 8, FLOOR - 22, a.dir, 22, false, 60, -115);
  await wait(3);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 26);
}
/* ----- v1.9.10:ロード(アイク)の大剣ラグネル(ガトー指示で専用の動き) ----- */
const IKE_GOLD = ['#ffffff', '#fff6c8', '#ffd860', '#e8a020'];
const IKE_BLUE = ['#ffffff', '#d8ecff', '#7ab8ff', '#3a6ad8'];
// 横に薙ぐ軌跡:体の前に、横長の平たい弧(後ろ → 前 → 少し上へ抜ける)
async function flatArc(cx, cy, dir, rx, ry, cols, big, a0 = 200, a1 = 350, steps = 5) {
  for (let s = 0; s < steps; s++) {
    const from = a0 + (a1 - a0) * s / steps, to = a0 + (a1 - a0) * (s + 1) / steps;
    for (let g = from; g < to; g += 2.5) {
      const r = g * Math.PI / 180;
      for (let k = 0; k < (big ? 4 : 3); k++) addPx(cx - dir * Math.cos(r) * (rx - k * 1.5), cy - Math.sin(r) * (ry - k), 10 + k * 2, cols);
    }
    await frame();
  }
}
// 通常(ガトー指示:大剣を横に薙ぐ強攻撃):駆け寄る → 体をひねって大剣を後ろへ水平に引く(タメ)
//   → 一歩踏み込みながら体ごと前へ大きく横に振り抜く → 振り切って剣先が少し上がる
// v1.9.10(ガトー指示・原作再現):魔法・弓・手槍・手斧(と魔法剣)の相手には、離れたまま振って衝撃波を飛ばす
const RANGED_CAT = new Set(['bow', 'flame', 'thunder', 'wind', 'light']);
function rangedFoe(d) {
  const c = d.move && d.move.category, w = String(d.wpn || '');
  if (THROW_BY_NAME[w] || MW_BY_NAME[w]) return true;
  if (c) return RANGED_CAT.has(c);
  return ['bow', 'magic', 'light'].includes(famOf(d.base));   // ゲームから武器の種類が来ないとき(見本など)は職業で
}
// 衝撃波:金色の三日月形の波が地面をはって相手へ飛ぶ(tall=斬り上げの縦長の波)。相手に届いたら resolve
async function ikeWave(a, d, o, tall) {
  const dir = a.dir, y0 = FLOOR - (tall ? 24 : 20), h = tall ? 20 : 13;
  let x = a.x + dir * 22;
  const tx = d.x - dir * 6;
  while ((tx - x) * dir > 0) {
    for (let k = -h; k <= h; k++) {
      const bend = Math.round((1 - (k / h) * (k / h)) * 6);   // 前へふくらむ三日月
      addPx(x + dir * bend, y0 + k, 4, Math.abs(k) < h * 0.5 ? ['#ffffff', '#fff6c8'] : IKE_GOLD);
      if ((k & 3) === 0) addPx(x + dir * (bend - 4), y0 + k, 8, IKE_GOLD, -dir * 0.6, 0);
    }
    if (!tall) addPx(x - dir * 2, FLOOR - 1, 14, DUST, -dir * 0.5, -0.4, 2);
    x += dir * 7;
    await frame();
  }
  await resolve(a, d, Object.assign({}, o, { kb: o.kb || 3 }), d.x + d.dir * 4, y0);
}
async function ikeAttack(a, d, o) {
  a.front = true;
  const wave = a.kind === 'lord' && rangedFoe(d);   // v2.0.1:衝撃波はラグネルだけ(ふつうの剣は近づいて薙ぐ)
  if (wave) { const far = d.x - a.dir * (a.range + 50); if ((far - a.x) * a.dir > 0) await moveTo(a, far, 5); }
  else await moveTo(a, d.x - a.dir * a.range, 5);
  a.pose = 'wind'; a.x -= a.dir * 2;
  for (let i = 0; i < 12; i++) { if (i === 6) addPx(a.x - a.dir * 26, FLOOR - 21, 6, ['#ffffff', '#fff6c8']); await frame(); }
  a.pose = 'sweep';
  for (let i = 0; i < 2; i++) { a.ghosts.push({ x: a.x, dy: 0, a: 0.35, pose: 'wind' }); a.x += a.dir * 4; await frame(); }
  flatArc(a.x - a.dir * 2, FLOOR - 21, a.dir, 32, 9, IKE_GOLD, false);
  dust(a.x + a.dir * 4, 6, 1.0); shake = 4; shakeAmp = 1;
  await wait(1);
  if (wave) await ikeWave(a, d, o, false);
  else await resolve(a, d, Object.assign({}, o, { kb: o.kb || 4 }), d.x + d.dir * 4, FLOOR - 21);
  a.pose = 'sweep2'; await wait(10);
  if (o.two && d.hp > 0) await ikeFollow(a, d, o.two);
  await wait(18);
  await finish(a, d);
}
// 追撃(ガトー指示:構えたあと切り上げて、バク転する):大剣を下段の後ろに引いて構える(少しタメ)
//   → 踏み込んで下から真上へ大きく斬り上げる → そのまま後ろへバク転して離れ、着地
async function ikeFollow(a, d, o) {
  await wait(4);
  a.pose = 'kamae';
  for (let i = 0; i < 12; i++) { if (i % 3 === 0) addPx(a.x - a.dir * (18 - i), FLOOR - 4, 10, IKE_GOLD, 0, -0.5); await frame(); }
  for (let i = 0; i < 2; i++) { a.x += a.dir * 4; await frame(); }
  a.pose = 'upcut';
  slashArc(a.x + a.dir * 4, FLOOR - 24, a.dir, 28, false, 70, -100);
  await wait(2);
  if (a.kind === 'lord' && Math.abs(d.x - a.x) > a.range + 16 && rangedFoe(d)) await ikeWave(a, d, o, true);   // 離れているときは縦長の衝撃波
  else await resolve(a, d, Object.assign({}, o, { kb: o.kb || 3 }), d.x + d.dir * 4, FLOOR - 28);
  a.pose = 'upcut2'; await wait(6);
  // バク転:後ろへ高く跳んで1回転(bflip1〜4)
  const sx = a.x, tx = a.x - a.dir * 34, N = 20, top = 30;
  dust(a.x, 8, 1.0);
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    a.x = Math.round(sx + (tx - sx) * t);
    a.dy = -Math.round(Math.sin(Math.PI * t) * top);
    a.pose = 'bflip' + Math.min(4, (t * 4 | 0) + 1);
    if (i % 3 === 0) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.35, pose: a.pose });
    await frame();
  }
  a.dy = 0; a.pose = 'land2'; dust(a.x, 8, 1.0);
  await wait(8);
  a.pose = 'idle';
}
// 必殺(ガトー指示:大剣を構えて相手に一閃、ポーズを取る):
//   少し離れて止まり、大剣を腰の後ろに寝かせて低く構える → 蒼い光をためる(カットイン)
//   → 一瞬で相手を駆け抜けざまに一閃(残像)→ 相手の向こうで振り抜いた形のまま止まる(背中ごしに静寂)
//   → 一拍おいて相手に横一文字の光が走り、ダメージ → 大剣をかかげてから地面に突き立てる決めポーズ → 飛び越えて戻る
async function ikeCrit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 60, 5);
  a.pose = 'iai'; a.glow = 90; darkTarget = 0.7;
  await cutIn(a, 'iai');
  const face = a.dir;
  for (let i = 0; i < 18; i++) {
    const g = Math.random() * Math.PI * 2, bx = a.x - face * 14, by = FLOOR - 16;
    addPx(bx + Math.cos(g) * 14, by + Math.sin(g) * 8, 9, IKE_BLUE, -Math.cos(g) * 1.0, -Math.sin(g) * 0.6);
    await frame();
  }
  // 駆け抜ける(相手の向こうまで一瞬で)
  a.pose = 'dash';
  const sx = a.x, tx = d.x + face * 34, n = 5;
  for (let i = 1; i <= n; i++) {
    a.x = Math.round(sx + (tx - sx) * i / n);
    a.ghosts.push({ x: a.x, dy: 0, a: 0.5, pose: 'dash' });
    for (let k = 0; k < 6; k++) addPx(a.x - face * (k * 4), FLOOR - 20 + (Math.random() * 2 - 1), 12, IKE_BLUE);
    await frame();
  }
  a.pose = 'zan'; a.glow = 0; dust(a.x, 12, 1.6);
  shake = 3; shakeAmp = 1;
  // 静寂:振り抜いた形のまま止まる
  await wait(22);
  // 一拍おいて横一文字の光が相手に走る
  const xp = [];
  for (let k = -36; k <= 36; k++) { xp.push([d.x + k, FLOOR - 21, '#ffffff']); xp.push([d.x + k, FLOOR - 20, '#7ab8ff']); xp.push([d.x + k, FLOOR - 22, '#d8ecff']); }
  marks.push({ k: 'x', px: xp, life: 30 });
  for (let q = 0; q < 16; q++) addPx(d.x + (Math.random() * 20 - 10), FLOOR - 21 + (Math.random() * 6 - 3), 16, IKE_BLUE, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2);
  flashA = 0.7;
  await resolve(a, d, Object.assign({}, o, { kb: 0 }), d.x, FLOOR - 21);
  darkTarget = 0;
  await wait(8);
  // 決めポーズ:大剣を目の前にかかげ → 地面に突き立てる
  a.pose = 'pose1'; addPx(a.x + face * 6, FLOOR - 58, 10, IKE_GOLD); await wait(14);
  a.pose = 'pose'; dust(a.x + face * 11, 8, 0.8); shake = 2; shakeAmp = 1;
  for (let i = 0; i < 6; i++) addPx(a.x + face * 11 + (Math.random() * 6 - 3), FLOOR - 2, 14, IKE_GOLD, 0, -0.6);
  await wait(36);
  a.pose = 'idle';
  if (o.two && d.hp > 0) {
    // 追撃は相手のほうへ向き直ってから
    a.dir = -face; await wait(6);
    await ikeFollow(a, d, o.two);
    await wait(10);
  }
  if ((d.x - a.x) * a.dir < 0 || a.dir !== face) await finishSword(a, d);   // 相手の向こうにいるので、飛び越えて戻る
  else await finish(a, d);
}
/* ----- v1.9.0:アイクの天空 -----
   斬り上げながら剣を真上へ投げ上げる(1撃目=太陽)→ 回る剣を追って跳ぶ → 頂点でつかむ(背景が月に)
   → 剣先を真下にして落ち、相手に突き立てる(2撃目=月光)→ 着地の衝撃。見た目はオリジナルのドット
   v1.9.10(ガトー指示):2撃目は突き下ろしではなく、振りかぶって降りてきて斬り下ろす */
function spinSword(x, y, ang, len, gold = false) {
  const c = Math.cos(ang), s = Math.sin(ang);
  // v1.9.10:ラグネルは金の刃・黒鉄のつば
  for (let k = -5; k <= len; k++) addPx(x + c * k, y + s * k, 2, k < 0 ? [gold ? '#3a3e46' : '#6a4a2a'] : k <= 1 ? [gold ? '#6a7078' : '#e0c060'] : [gold ? (k % 2 ? '#e8c860' : '#fff2b8') : '#f4f8ff']);
  addPx(x + c * (len + 1), y + s * (len + 1), 2, [gold ? '#8a6a28' : '#9aa6c0']);
}
// 女剣士の流星(ガトー指示):本体は突きの構えのまま、分身4体が正面から順に突撃して突き抜ける(たたたん → 4体目 → タメ)
//   → 本体が瞬間移動で相手の背後へ回り、背中から突いてトドメ。ダメージは流星と同じ(半分×5回)
async function shizukaMeteor(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 64, 4);
  a.pose = SPR[a.kind].frames.gatotsu ? 'gatotsu' : 'crouch';
  await wait(10);
  const h = Math.max(1, Math.round(o.dmg / 2)), face = a.dir;
  const beat = [2, 2, 10, 14];                                  // 次までの間(1〜3体目は たたたん、4体目のあと少しタメて本体)
  for (let n = 0; n < 4 && d.hp > 0; n++) {
    // 分身:本体の少し前に現れ、正面からまっすぐ突撃して相手を突き抜ける
    const sx = a.x + face * 10, tx = d.x + face * 30;
    const c = { u: a, x: sx, dy: 0, a: 0.05, pose: 'thrust', dir: face, tint: a.tint };
    clones.push(c);
    for (let k = 0; k < 5; k++) addPx(sx + (Math.random() * 12 - 6), FLOOR - 4 - Math.random() * 26, 10, STAR, 0, -0.5);
    for (let i = 1; i <= 2; i++) { c.a = 0.85 * i / 2; await frame(); }
    for (let i = 1; i <= 5; i++) {
      c.x = Math.round(sx + (tx - sx) * i / 5);
      clones.push({ u: a, x: c.x, dy: 0, a: 0.45, pose: 'thrust', dir: face, tint: a.tint, fade: true });
      for (let k = 0; k < 3; k++) addPx(c.x - face * (8 + k * 3), FLOOR - 21, 6, STAR);
      await frame();
    }
    const px = [];
    for (let k = -16; k <= 16; k++) { px.push([d.x + k, FLOOR - 21 + (n % 2), '#ffffff']); px.push([d.x + k, FLOOR - 20 + (n % 2), '#70e090']); }
    marks.push({ k: 'x', px, life: 16 });
    for (let q = 0; q < 6; q++) addPx(d.x + (Math.random() * 10 - 5), FLOOR - 20 + (Math.random() * 10 - 5), 10, STAR, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2);
    c.fade = true;
    await hit1(a, d, o, d.x, FLOOR - 20, { dmg: h, numDx: [0, -8, 8, -4][n], numDy: -n * 4, numCol: '#a0ffb0', kb: 1, shake: 4 });
    await wait(beat[n]);
  }
  // 本体:正面から突くと見せかけるフェイント(踏み込む → 相手が身構える → 前にいたのは残像)→ 瞬間移動で背後へ(ガトー指示)
  let behind = false;
  if (d.hp > 0) {
    a.pose = 'thrust';
    const fx = d.x - face * 40;
    while (a.x !== fx) { a.ghosts.push({ x: a.x, dy: 0, a: 0.4, pose: 'thrust' }); a.x += face * Math.min(8, Math.abs(fx - a.x)); await frame(); }
    d.pose = 'dodge';                                           // 相手が正面に身構える
    clones.push({ u: a, x: a.x, dy: 0, a: 0.9, pose: 'thrust', dir: face, tint: a.tint, fade: true });   // 正面のは残像:うすれて消える
    a.alpha = 0;
    for (let k = 0; k < 6; k++) addPx(a.x + (Math.random() * 12 - 6), FLOOR - 6 - Math.random() * 28, 10, STAR, 0, -0.4);
    await wait(8);
    a.x = d.x + face * 26; a.dir = -face; a.alpha = 1; behind = true;
    for (let k = 0; k < 6; k++) addPx(a.x + (Math.random() * 12 - 6), FLOOR - 6 - Math.random() * 28, 10, STAR, 0, -0.4);
    a.pose = SPR[a.kind].frames.gatotsu ? 'gatotsu' : 'crouch';
    await wait(6);
    a.pose = 'thrust';
    for (let i = 0; i < 2; i++) { a.ghosts.push({ x: a.x, dy: 0, a: 0.5, pose: 'thrust' }); a.x += a.dir * 2; await frame(); }
    thrustLine(a.x + a.dir * 14, d.x - a.dir * 18, FLOOR - 21, true);
    const xp = [];
    for (let k = -18; k <= 26; k++) { xp.push([d.x + k * a.dir, FLOOR - 21, '#ffffff']); xp.push([d.x + k * a.dir, FLOOR - 20, '#70e090']); }
    marks.push({ k: 'x', px: xp, life: 26 });
    for (let q = 0; q < 10; q++) addPx(d.x + (Math.random() * 12 - 6), FLOOR - 21 + (Math.random() * 12 - 6), 12, STAR, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
    flashA = 0.5;
    await hit1(a, d, o, d.x, FLOOR - 21, { dmg: h, numDx: 4, numDy: -16, numCol: '#a0ffb0', kb: 0, shake: 12 });
  }
  a.alpha = 1;
  await wait(18);
  if (behind) await finishSword(a, d);   // 相手の後ろにいるので、飛び越えて戻る
  else await finish(a, d);
}
// 剣士(男)の流星(ガトー指示で新規):剣に星の光をためる → 空高く跳んで画面の上へ消える
//   → 流れ星になって斜めに降り、相手を斬り抜けては空へ跳ね返る(左右から交互に4回:たたたん → 4撃目 → タメ)
//   → 夜空の一点で剣がきらりと光り、真上から落ちて叩き斬る(5撃目)。ダメージは流星と同じ(半分×5回)
//   女剣士の流星(分身で突く)と見分けるため、分身は使わず本体が回りながら降る
function meteorTail(x, y, vx, vy, big) {
  // 流れ星の尾:頭は白く大きく、うしろへ長く緑の光が伸びる
  const l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l, len = big ? 40 : 28;
  for (let k = 0; k < len; k++) {
    const w = k < 6 ? 1 : 0;
    addPx(x - ux * k + (Math.random() - 0.5) * w * 2, y - uy * k + (Math.random() - 0.5) * w * 2, Math.max(2, 12 - (k / 3 | 0)), k < 3 ? ['#ffffff'] : k < 10 ? ['#ffffff', '#c8ffd0'] : STAR, 0, 0, big && k < 8 ? 2 : 1);
  }
  for (let q = 0; q < (big ? 4 : 2); q++) addPx(x + (Math.random() * 10 - 5), y + (Math.random() * 10 - 5), 14, STAR, -ux * 0.4 + (Math.random() - 0.5) * 0.6, -uy * 0.4 + (Math.random() - 0.5) * 0.6);
}
function starTwinkle(x, y, r) {
  for (let q = -r; q <= r; q++) { addPx(x + q, y, 2, Math.abs(q) < 2 ? ['#ffffff'] : STAR); addPx(x, y + q, 2, Math.abs(q) < 2 ? ['#ffffff'] : STAR); }
  const s = Math.round(r * 0.45);
  for (let q = -s; q <= s; q++) { addPx(x + q, y + q, 2, ['#c8ffd0']); addPx(x + q, y - q, 2, ['#c8ffd0']); }
}
async function allenMeteor(a, d, o) {
  a.front = true;
  const face = a.dir, h = Math.max(1, Math.round(o.dmg / 2)), SKYY = -126;
  await moveTo(a, d.x - face * 60, 4);
  // ため:剣を下段に構え、まわりから緑の光が剣へ集まる
  a.pose = 'low';
  for (let i = 0; i < 24; i++) {
    const g = Math.random() * Math.PI * 2, r = 18 + Math.random() * 8, bx = a.x + face * 12, by = FLOOR - 10;
    addPx(bx + Math.cos(g) * r, by + Math.sin(g) * r, 9, STAR, -Math.cos(g) * r / 9, -Math.sin(g) * r / 9, 1);
    if (i % 6 === 5) starTwinkle(bx + face * 4, by + 2, 3);
    await frame();
  }
  // 斬り上げながら真上へ跳び、画面の上へ消える
  a.pose = 'crouch'; await wait(4);
  dust(a.x, 12, 1.6); shake = 4; shakeAmp = 1;
  a.pose = 'upcut';
  for (let i = 1; i <= 10; i++) {
    a.dy = Math.round(SKYY * (1 - (1 - i / 10) * (1 - i / 10)));
    a.ghosts.push({ x: a.x, dy: a.dy, a: 0.45, pose: 'upcut', dir: a.dir });
    meteorTail(a.x + face * 4, FLOOR + a.dy - 30, 0, -10, false);
    await frame();
  }
  darkTarget = 0.7;
  await wait(8);
  // 流れ星になって降る(左右から交互に4回)
  const beat = [3, 3, 10, 22];
  for (let n = 0; n < 4 && d.hp > 0; n++) {
    const s = n % 2 ? -1 : 1, dir = face * s;          // 1・3回目は手前から、2・4回目は相手の向こうから
    const sx = d.x - dir * 74, cx = d.x - dir * 12, ex = d.x + dir * 26;
    const N = n < 3 ? 9 : 13;
    a.dir = dir; a.x = sx; a.dy = SKYY;
    for (let i = 1; i <= N; i++) {
      const t = i / N, px = a.x, py = a.dy;
      a.x = Math.round(sx + (cx - sx) * t); a.dy = Math.round(SKYY + (-6 - SKYY) * t);
      a.pose = 'roll' + (((i - 1) & 3) + 1);
      a.ghosts.push({ x: a.x, dy: a.dy, a: 0.35, pose: a.pose, dir: a.dir });
      meteorTail(a.x, FLOOR + a.dy - 18, a.x - px, a.dy - py, n === 3);
      await frame();
    }
    // 当たる瞬間:振り抜いて斜めの光の線
    a.pose = 'swing'; a.dy = 0;
    const px = [];
    for (let k = -18; k <= 18; k++) { const y = Math.round(FLOOR - 20 + k * 0.9 * dir); /* 降りてきた向きの斜め線 */ px.push([d.x + k, y, '#ffffff']); px.push([d.x + k, y + 1, '#70e090']); }
    marks.push({ k: 'x', px, life: 14 });
    for (let q = 0; q < 8; q++) addPx(d.x + (Math.random() * 10 - 5), FLOOR - 20 + (Math.random() * 10 - 5), 10, STAR, (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.4);
    await hit1(a, d, o, d.x, FLOOR - 20, { dmg: h, numDx: [0, -8, 8, -4][n], numDy: -n * 4, numCol: '#a0ffb0', kb: 1, shake: n === 3 ? 8 : 4 });
    // 斬り抜けて着地
    for (let i = 1; i <= 3; i++) { a.x = Math.round(cx + (ex - cx) * i / 3); a.ghosts.push({ x: a.x, dy: 0, a: 0.4, pose: 'swing', dir: a.dir }); await frame(); }
    a.pose = 'crouch'; dust(a.x, 8, 1.4);
    await wait(2);
    if (d.hp <= 0) break;
    // 空へ跳ね返る
    a.pose = 'upcut';
    const bx = a.x;
    for (let i = 1; i <= 6; i++) {
      a.dy = Math.round(SKYY * i / 6); a.x = Math.round(bx + dir * 8 * i / 6);
      a.ghosts.push({ x: a.x, dy: a.dy, a: 0.35, pose: 'upcut', dir: a.dir });
      meteorTail(a.x, FLOOR + a.dy - 30, 0, -12, false);
      await frame();
    }
    await wait(beat[n]);
  }
  // 5撃目:相手の真上の夜空で星がきらりと光り、まっすぐ落ちて叩き斬る
  if (d.hp > 0) {
    const tx = d.x - face * 14;
    for (let i = 0; i < 30; i++) {
      const r = i < 20 ? 2 + (i >> 1) : 12 - ((i - 20) >> 1);   // 星がふくらんで、きらりと光る
      starTwinkle(tx + face * 6, 14, r);
      if (i % 5 === 0) ring(tx + face * 6, 14, 4, STAR, 12, 0.6);
      await frame();
    }
    flashA = 0.35;
    a.dir = face; a.x = tx; a.dy = SKYY; a.pose = 'raise'; a.glow = 30;
    for (let i = 1; i <= 7; i++) {
      const py = a.dy;
      a.dy = Math.round(SKYY * (1 - i / 7));
      a.ghosts.push({ x: a.x, dy: a.dy, a: 0.5, pose: 'raise', dir: a.dir });
      meteorTail(a.x + face * 4, FLOOR + a.dy - 34, 0, a.dy - py, true);
      meteorTail(a.x - face * 4, FLOOR + a.dy - 30, 0, a.dy - py, true);
      await frame();
    }
    a.dy = 0; a.pose = 'swing'; a.glow = 0;
    const px = [];
    for (let k = -26; k <= 22; k++) { const x = Math.round(d.x - face * k * 0.25); px.push([x, FLOOR - 20 + k, '#ffffff']); px.push([x + 1, FLOOR - 20 + k, '#70e090']); }
    marks.push({ k: 'x', px, life: 24 });
    ring(d.x, FLOOR - 4, 10, STAR, 28, 2); dust(a.x + face * 12, 16, 2); rocks(d.x, 8);
    for (let q = 0; q < 14; q++) addPx(d.x + (Math.random() * 14 - 7), FLOOR - 20 + (Math.random() * 14 - 7), 14, STAR, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
    flashA = 0.55;
    await hit1(a, d, o, d.x, FLOOR - 20, { dmg: h, numDx: 4, numDy: -16, numCol: '#a0ffb0', kb: 6, shake: 14, amp: 3 });
  } else if (a.dy < 0) {
    // 途中で倒したとき:空にいれば降りてくる
    a.pose = 'tuck';
    const y0 = a.dy; for (let i = 1; i <= 8; i++) { a.dy = Math.round(y0 * (1 - i / 8)); await frame(); }
    a.dy = 0;
  }
  darkTarget = 0; a.glow = 0;
  await wait(18);
  a.pose = 'idle';
  if ((a.x - d.x) * face > 0) await finishSword(a, d);   // 相手の向こう側にいれば、飛び越えて戻る
  else { a.dir = face; await finish(a, d); }
}
async function ikeAether(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 30, 5);
  a.pose = 'low'; await wait(7);
  a.pose = 'toss'; a.x += a.dir * 3;
  slashArc(a.x + a.dir * 8, FLOOR - 24, a.dir, 22, false, 60, -115);
  // 投げた剣:相手の前から回りながら真上へ
  const sw = { x: d.x - a.dir * 6, y: FLOOR - 30, ang: -Math.PI / 2, vy: -4.5, on: true };
  const fly = (async () => {
    while (sw.on) { spinSword(sw.x, sw.y, sw.ang, a.kind === 'lord' ? 24 : 17, a.kind === 'lord'); sw.ang += 0.55 * a.dir; sw.y = Math.max(FLOOR - 104, sw.y + sw.vy); sw.vy = Math.min(sw.vy + 0.12, 2); await frame(); }
  })();
  ring(d.x, FLOOR - 30, 10, SUN, 18, 1.2);
  const got = await hit1(a, d, o, d.x + d.dir * 4, FLOOR - 30, { numCol: '#ffe070', kb: 2 });
  if (got) { await wait(4); healUp(a, got); }
  // 剣を追って跳ぶ
  a.pose = 'crouch'; await wait(5); dust(a.x, 10, 1.2);
  a.pose = 'jump';
  const sx = a.x, tx = d.x - a.dir * 12, n = 16;
  for (let i = 1; i <= n; i++) {
    a.x = Math.round(sx + (tx - sx) * i / n);
    a.dy = -Math.round(Math.sin(i / n * Math.PI / 2) * 56);
    if (i % 2) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.4, pose: 'jump' });
    sw.x += (a.x + a.dir * 4 - sw.x) * 0.3;
    await frame();
  }
  // 頂点で剣をつかむ
  for (let i = 0; i < 6; i++) { sw.x += (a.x + a.dir * 4 - sw.x) * 0.5; sw.y += (FLOOR + a.dy - 44 - sw.y) * 0.5; await frame(); }
  sw.on = false; await fly;
  a.pose = 'leap'; a.glow = 30; flashA = 0.5;
  if (ougiBg) ougiBg.phase = 2;
  for (let i = 0; i < 14; i++) {
    const g = Math.random() * Math.PI * 2, bx = a.x + a.dir * 3, by = FLOOR + a.dy - 50;
    addPx(bx + Math.cos(g) * 12, by + Math.sin(g) * 12, 8, MOON, -Math.cos(g) * 1.2, -Math.sin(g) * 1.2);
    await frame();
  }
  // v1.9.10(ガトー指示):月光は真下への突き下ろしではなく、斬り下ろし。
  //   頭の後ろへ大きく振りかぶったまま相手の前へ降り → 着地と同時に上から前下へ斜めに斬り下ろす(月の光の弧)
  a.pose = 'raise';
  await wait(6);
  const top = a.dy, x0 = a.x, x1 = d.x - a.dir * 28;
  for (let i = 1; i <= 6; i++) {
    a.dy = Math.round(top * (1 - i / 6)); a.x = Math.round(x0 + (x1 - x0) * i / 6);
    a.ghosts.push({ x: a.x, dy: a.dy, a: 0.45, pose: 'raise' });
    for (let k = 0; k < 3; k++) addPx(a.x - a.dir * (6 + k * 3), FLOOR + a.dy - 40 + k * 2, 10, MOON);
    await frame();
  }
  a.dy = 0; a.glow = 0;
  a.pose = 'swing'; a.x += a.dir * 3;
  for (let g = -120; g <= 60; g += 3) {
    const rad = g * Math.PI / 180;
    for (let k = 0; k < 5; k++) addPx(a.x + a.dir * (4 + Math.cos(rad) * (30 - k)), FLOOR - 26 + Math.sin(rad) * (30 - k), 14 + k * 2, MOON);
  }
  await wait(2);
  a.pose = SPR[a.kind].frames.dive ? 'dive' : 'follow';
  shake = 10; shakeAmp = 2; dust(a.x + a.dir * 14, 14, 1.6);
  ring(a.x + a.dir * 14, FLOOR - 2, 12, MOON, 26, 1.6);
  if (d.hp > 0) {
    crescent(d.x, FLOOR - 24, a.dir, 16, MOON);
    await hit1(a, d, o, d.x + d.dir * 4, FLOOR - 22, { dmg: Math.round(o.dmg * 1.6), numCol: '#b8d8ff', kb: 6, shake: 16, amp: 3 });
  }
  await wait(16);
  a.pose = 'idle';
  if (o.two && d.hp > 0) await (a.style === 'ike' ? ikeFollow : heroFollow)(a, d, o.two);
  await wait(10);
  await finish(a, d);
}

/* ----- v1.9.0:両手の大剣(漆黒の騎士・アシュナード) ----- */
const DARKP = ['#ffffff', '#e0d0ff', '#9a70e8', '#4a2a90'];
const greatCols = (a) => (a.kind === 'ashnard' ? HOT : DARKP);
// 通常:重い足どりで近づき、頭の上へ振りかぶって、体重をのせて叩き下ろす
async function greatAttack(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * a.range, 3);
  a.pose = 'raise'; await wait(12);
  a.pose = 'swing'; a.x += a.dir * 4;
  slashArc(a.x + a.dir * 6, FLOOR - 26, a.dir, 26, false, -100, 60);
  await wait(2);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 20);
  a.pose = 'follow'; dust(a.x + a.dir * 20, 6, 1);
  if (o.two && d.hp > 0) await greatFollow(a, d, o.two);
  await wait(22);
  await finish(a, d);
}
// 追撃:下段に返して、踏み込みながら斬り上げる
async function greatFollow(a, d, o) {
  await wait(5);
  a.pose = 'low'; await wait(8);
  for (let i = 0; i < 3; i++) { a.x += a.dir * 2; await frame(); }
  a.pose = 'upcut';
  slashArc(a.x + a.dir * 8, FLOOR - 24, a.dir, 26, false, 60, -115);
  await wait(3);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 26);
}
// 必殺:大剣に力(漆黒の騎士=紫の光・アシュナード=炎)をためて跳び、地面ごと叩き割る
async function greatCrit(a, d, o) {
  const cols = greatCols(a);
  a.front = true;
  await moveTo(a, d.x - a.dir * 46, 3);
  a.pose = 'raise'; a.glow = 90; darkTarget = 0.7;
  await cutIn(a, 'raise');
  for (let i = 0; i < 20; i++) {
    const g = Math.random() * Math.PI * 2;
    addPx(a.x + Math.cos(g) * 18, FLOOR - 52 + Math.sin(g) * 12, 10, cols, -Math.cos(g) * 1.4, -Math.sin(g) * 1.0);
    await frame();
  }
  dust(a.x, 12, 1.2);
  const sx = a.x, tx = d.x - a.dir * 20, n = 14;
  a.pose = 'leap';
  for (let i = 1; i <= n; i++) {
    a.x = Math.round(sx + (tx - sx) * i / n);
    a.dy = -Math.round(Math.sin(i / n * Math.PI / 2) * 34);
    if (i % 2) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.4, pose: 'leap' });
    await frame();
  }
  a.pose = 'dive';
  const top = a.dy;
  for (let i = 1; i <= 4; i++) { a.dy = Math.round(top * (1 - i / 4)); a.ghosts.push({ x: a.x, dy: a.dy, a: 0.45, pose: 'dive' }); await frame(); }
  a.dy = 0; a.pose = 'follow';
  slashArc(a.x + a.dir * 6, FLOOR - 30, a.dir, 28, true, -100, 70);
  for (let x = -30; x <= 30; x += 2) addPx(d.x + x, FLOOR - 1, 22, cols, 0, -1.5 - Math.random() * 1.5, 2, 0.05);
  rocks(d.x, 10); flashA = 0.7;
  await resolve(a, d, o, d.x, FLOOR - 22);
  a.glow = 0; darkTarget = 0;
  await wait(24);
  await finish(a, d);
}
/* ----- v1.9.10:漆黒の騎士(ガトー指示:アーマーらしく重く、ゆっくり) ----- */
// ふだんは構えず、腕をまっすぐ斜め下に伸ばして大剣を下ろしている(コマ idle)
// 攻撃のあとは戻らず、その場で待機する(立ち位置 home をそこに移す。ラウンドが変わると setup で元に戻る)
async function kuroFinish(a, d) {
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) {
      d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40;
      koBubbles(d, i);
      await frame();
    }
    d.alpha = 0;
  }
  const ret = d.hp > 0 ? (async () => { d.pose = 'idle'; await wait(6); await moveTo(d, d.home, 2, false); })() : null;
  // v1.9.10(4回目・ガトー指示):歩いて戻らず、その場で待機する(ここを新しい立ち位置にする)
  a.pose = 'idle'; a.home = a.x;
  if (ret) await ret;
  a.pose = 'idle'; a.front = false;
  await wait(12);
}
// 1歩ずつ ゆっくり、しかし確実に大地を踏みしめて進む(ガトー指示)。立ち足は地面から動かさず、
//   振り出す足を持ち上げて前へ運び、ずしんと下ろす(着地で地面が揺れて砂ぼこり、少しのあいだ踏みしめて止まる)。
//   体は上下に揺らさず水平に進む(4回目・ガトー指示)。1歩=16ドット。コマ:stA(手前の足が前)→ s1_1〜3(奥の足を振り出す)→ stB → s2_1〜3 → stA
//   back=true は同じコマを逆に流して、前を向いたまま後ろへ下がる
const KURO_STEP = 16, KURO_PH = [4, 8, 12];   // 振り出しの3コマで、体が前へ出る量
async function kuroWalk(u, tx, back = false) {
  const dir = Math.sign(tx - u.x);
  if (!dir) return;
  if (dir !== u.dir) back = true;   // すでに近すぎるときは、前を向いたまま下がる
  // 前へ進むときは stA から、後ろへ下がるときは(逆に流すので)stA で終わる歩みから始める
  let leg = back ? 2 : 1;
  while (u.x !== tx) {
    const rem = Math.abs(tx - u.x), sc = Math.min(1, rem / KURO_STEP);   // 最後は歩幅を小さく
    const x0 = u.x;
    const ph = back ? [3, 2, 1] : [1, 2, 3];
    const wt = [6, 9, 6];
    for (let j = 0; j < 3; j++) {
      const i = ph[j];
      u.pose = 's' + leg + '_' + i;
      const off = back ? KURO_STEP - KURO_PH[i - 1] : KURO_PH[i - 1];
      u.x = x0 + dir * Math.round(off * sc);
      await wait(wt[back ? 2 - j : j]);
    }
    u.x = x0 + dir * Math.round(KURO_STEP * sc);
    if (Math.abs(tx - u.x) < 1 || sc < 1) u.x = tx;
    // 着地:ずしん
    u.pose = back ? (leg === 1 ? 'stA' : 'stB') : (leg === 1 ? 'stB' : 'stA');
    shake = Math.max(shake, 3); shakeAmp = 1;
    dust(u.x + u.dir * (back ? -8 : 8), 6, 0.8);
    await wait(12);
    leg = leg === 1 ? 2 : 1;
  }
}
// 片手で大剣を持ち上げる → 頭上でタメ(cut=必殺のカットイン) → 力強く振り下ろす
async function kuroSmash(a, d, o, crit) {
  const cols = greatCols(a);
  a.pose = 'lift'; await wait(14);
  a.pose = 'hold';
  if (crit) {
    a.glow = 90; darkTarget = 0.7;
    await cutIn(a, 'hold');
    for (let i = 0; i < 30; i++) {
      const g = Math.random() * Math.PI * 2;
      addPx(a.x + a.dir * -2 + Math.cos(g) * 16, FLOOR - 64 + Math.sin(g) * 10, 10, cols, -Math.cos(g) * 1.2, -Math.sin(g) * 0.9);
      await frame();
    }
  } else {
    // タメ:頭上で少し止まる
    for (let i = 0; i < 18; i++) { if (i === 8) addPx(a.x - a.dir * 2, FLOOR - 66, 8, ['#ffffff', '#c8ced8']); await frame(); }
  }
  a.pose = 'smash'; a.x += a.dir * 4;
  slashArc(a.x + a.dir * 6, FLOOR - 28, a.dir, 28, crit, -100, 40);
  dust(a.x + a.dir * 24, crit ? 16 : 8, crit ? 1.6 : 1.1); shake = crit ? 0 : 6; shakeAmp = 2;
  if (crit) {
    for (let x = -30; x <= 30; x += 2) addPx(d.x + x, FLOOR - 1, 22, cols, 0, -1.5 - Math.random() * 1.5, 2, 0.05);
    rocks(d.x, 10); flashA = 0.7;
  }
  await wait(2);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 20);
}
// 通常:ゆっくり歩いて近づく → 片手で持ち上げ、タメて、振り下ろす
async function kuroAttack(a, d, o) {
  a.front = true;
  await kuroWalk(a, d.x - a.dir * a.range);
  a.pose = 'idle'; await wait(8);
  await kuroSmash(a, d, o, false);
  await wait(16);
  if (o.two && d.hp > 0) await kuroFollow(a, d, o.two);
  await wait(22);
  await kuroFinish(a, d);
}
// 追撃:一歩後ろへ下がる → 大剣を横に寝かせ、腰を後ろへ引いてタメる → 踏み込んで突き刺す → 引き抜く
async function kuroFollow(a, d, o) {
  a.pose = 'stepb';
  for (let i = 0; i < 12; i++) { if (i % 2 === 0) a.x -= a.dir; await frame(); }
  shake = 2; shakeAmp = 1;
  a.pose = 'pull'; await wait(6);
  for (let i = 0; i < 18; i++) {
    if (i % 3 === 0) addPx(a.x + a.dir * (8 + i), FLOOR - 17, 10, ['#ffffff', '#c8ced8', '#8a92a4'], -a.dir * 0.6, 0);
    await frame();
  }
  a.pose = 'stab';
  for (let i = 0; i < 4; i++) { a.x += a.dir * 4; a.ghosts.push({ x: a.x, dy: 0, a: 0.35, pose: 'stab' }); await frame(); }
  dust(a.x, 8, 1.2);
  for (let k = 0; k < 8; k++) addPx(d.x - d.dir * 2, FLOOR - 18, 14, ['#ffffff', '#ffe0e0', '#c8ced8'], a.dir * (1 + Math.random() * 2), Math.random() * 2 - 1);
  const kb = o.crit ? 10 : 2;
  await resolve(a, d, Object.assign({}, o, { kb }), d.x + d.dir * 4, FLOOR - 18);
  await wait(18);   // 突き刺したまま止まる
  a.pose = 'pull';
  for (let i = 0; i < 6; i++) { a.x -= a.dir; await frame(); }
  a.pose = 'idle';
}
// 必殺:通常と同じ流れで、頭上のタメに闇の力をためて、地面ごと叩き割る(跳ばない)
async function kuroCrit(a, d, o) {
  a.front = true;
  await kuroWalk(a, d.x - a.dir * a.range);
  a.pose = 'idle'; await wait(8);
  await kuroSmash(a, d, o, true);
  a.glow = 0; darkTarget = 0;
  await wait(20);
  if (o.two && d.hp > 0) await kuroFollow(a, d, o.two);
  await wait(16);
  await kuroFinish(a, d);
}
// 漆黒の騎士の月光:大剣を体の前でゆっくり3回転(青い光の輪が残る)→ 頭上から叩き下ろす
const SPIN_ANG = [0, -45, -90, -135, 180, 135, 90, 45];
async function kuroLuna(a, d, o) {
  a.front = true;
  await kuroWalk(a, d.x - a.dir * 34);   // v1.9.10:ゆっくり歩いて近づく
  // 大剣を体の前でゆっくり回す。3回転目は真上まで回ったところで止める
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 8; i++) {
      if (r === 2 && i > 2) break;
      a.pose = 'spin' + i;
      const g = SPIN_ANG[i] * Math.PI / 180, cx = a.x + a.dir * 3, cy = FLOOR - 31;
      for (let k = 9; k <= 28; k += 3) addPx(cx + a.dir * Math.cos(g) * k, cy + Math.sin(g) * k, 12 + r * 5, MOON);
      if (i === 0) { shake = 2 + r; shakeAmp = 1; }
      await wait(r === 0 ? 7 : r === 1 ? 6 : 5);
    }
  }
  // v1.9.10(5回目・ガトー指示):3回転目で腰を落とし、両手で頭上に力強く構える(月の光が大剣に集まる)
  a.pose = 'lraise'; a.glow = 40; shake = 5; shakeAmp = 1; dust(a.x, 8, 1);
  for (let i = 0; i < 30; i++) {
    const g = Math.random() * Math.PI * 2;
    addPx(a.x - a.dir * 6 + Math.cos(g) * 16, FLOOR - 62 + Math.sin(g) * 12, 10, MOON, -Math.cos(g) * 1.3, -Math.sin(g) * 1.0);
    await frame();
  }
  flashA = 0.5; await wait(4);
  // 高速で縦に叩き割る(残像)
  a.ghosts.push({ x: a.x, dy: 0, a: 0.5, pose: 'lraise' });
  a.x += a.dir * 4; a.ghosts.push({ x: a.x, dy: 0, a: 0.5, pose: 'spin2' });
  a.pose = 'vsplit'; a.x += a.dir * 4;
  slashArc(a.x + a.dir * 6, FLOOR - 30, a.dir, 34, true, -95, 85);
  for (let y = 0; y < 110; y += 2) { addPx(d.x, FLOOR - y, 14, MOON, 0, 0, 2); if (y % 6 === 0) addPx(d.x + 2, FLOOR - y, 10, ['#ffffff', '#d8f0ff'], 0, 0, 1); }
  crescent(d.x, FLOOR - 22, a.dir, 18, MOON);
  rocks(d.x, 14); dust(d.x, 18, 2); flashA = 0.8;
  await hit1(a, d, o, d.x + d.dir * 4, FLOOR - 22, { dmg: Math.round(o.dmg * 1.6), numCol: '#b8d8ff', kb: 6, shake: 22, amp: 3 });
  a.glow = 0;
  await wait(14);
  a.pose = 'idle';
  if (o.two && d.hp > 0) await kuroFollow(a, d, o.two);
  await wait(24);
  await kuroFinish(a, d);
}

// 必殺「烈空斬」：高く跳んで剣を真上にかかげ、光を集める → 真上から落ちて斬り下ろす（光の柱）
async function heroCrit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 50, 5);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'raise');
  dust(a.x, 12, 1.2);
  const sx = a.x, tx = d.x - a.dir * 22, n = 16;
  a.pose = 'leap';
  for (let i = 1; i <= n; i++) {
    a.x = Math.round(sx + (tx - sx) * i / n);
    a.dy = -Math.round(Math.sin(i / n * Math.PI / 2) * 42);
    if (i % 2) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.4, pose: 'leap' });
    await frame();
  }
  // 頂点で剣に光が集まる
  for (let i = 0; i < 14; i++) {
    const ang = Math.random() * Math.PI * 2, bx = a.x + a.dir * 2, by = FLOOR + a.dy - 52;
    addPx(bx + Math.cos(ang) * 10, by + Math.sin(ang) * 10, 8, HOT, -Math.cos(ang) * 1.1, -Math.sin(ang) * 1.1);
    await frame();
  }
  a.pose = 'dive';
  const top = a.dy;
  for (let i = 1; i <= 5; i++) {
    a.dy = Math.round(top * (1 - i / 5));
    a.ghosts.push({ x: a.x, dy: a.dy, a: 0.45, pose: 'dive' });
    for (let k = 0; k < 4; k++) addPx(a.x + a.dir * (12 + k), FLOOR + a.dy - 26 - k * 3, 9, HOT);
    await frame();
  }
  a.dy = 0;
  slashArc(a.x + a.dir * 6, FLOOR - 30, a.dir, 26, true, -100, 70);
  for (let y = 0; y < 120; y += 2) { addPx(d.x, FLOOR - y, 16, HOT, 0, 0, 2); if (y % 6 === 0) addPx(d.x + 3, FLOOR - y, 12, ['#ffffff', '#fff2a0'], 0, 0, 1); }
  rocks(d.x, 12); dust(d.x, 22, 2.2);
  await resolve(a, d, o, d.x, FLOOR - 20);
  darkTarget = 0;
  await wait(24);
  await finish(a, d);
}

/* ----- 騎馬（ソードナイト・ランスナイト） ----- */
// 馬は跳ばずに、足踏みしながら後ずさりして戻る
async function backTo(u, tx, speed = 2) {
  while (u.x !== tx) {
    const d = tx - u.x; u.x += Math.sign(d) * Math.min(speed, Math.abs(d));
    u.pose = 'run' + (4 - ((T >> 3) & 3));
    await frame();
  }
  u.pose = 'idle';
}
async function cavFinish(a, d) {
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) {
      d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40;
      koBubbles(d, i);
      await frame();
    }
    d.alpha = 0;
  }
  const ret = d.hp > 0 ? (async () => { d.pose = 'idle'; await wait(6); await moveTo(d, d.home, 2, false); })() : null;
  await backTo(a, a.home, 3);
  if (ret) await ret;
  a.pose = 'idle'; a.front = false;
  await wait(12);
}
// 駆け寄る（ひづめの土けむり）
async function gallopTo(u, tx, speed) {
  while (u.x !== tx) {
    const d = tx - u.x; u.x += Math.sign(d) * Math.min(speed, Math.abs(d));
    u.pose = 'run' + (((T >> 2) & 3) + 1);
    if ((T & 3) === 0) dust(u.x - u.dir * 6, 2, 0.6);
    await frame();
  }
}
// 棹立ち：前脚を高く上げていななく
async function rearUp(a, n) {
  a.pose = 'rear';
  for (let i = 0; i < n; i++) { if (i % 4 === 0) dust(a.x - a.dir * 4, 3, 0.8); await frame(); }
  a.pose = 'crouch'; shake = Math.max(shake, 6); shakeAmp = 2; dust(a.x + a.dir * 14, 10, 1.4);
  await wait(4);
}

// ソードナイト 通常：駆け寄りながら剣を振りかぶり、馬を止める勢いで馬上から斬り下ろす
async function cavSwordAttack(a, d, o) {
  a.front = true;
  await gallopTo(a, d.x - a.dir * (a.range + 14), 5);
  a.pose = 'raise';
  for (let i = 0; i < 4; i++) { a.x += a.dir * 3; await frame(); }
  await wait(3);
  a.pose = 'swing'; a.x += a.dir * 2; dust(a.x + a.dir * 14, 6, 1);
  slashArc(a.x + a.dir * 10, FLOOR - 32, a.dir, 21, false);
  await wait(2);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 24);
  if (o.two && d.hp > 0 && cavF(a)) await cavSwordFollow(a, d, o.two);
  await wait(22);
  await cavFinish(a, d);
}
// 必殺「疾風の騎馬斬り」：馬を棹立ちにして剣を天にかかげ → 一気に駆けて、すれちがいざまに大きく斬り下ろす
async function cavSwordCrit(a, d, o) {
  a.front = true;
  await gallopTo(a, d.x - a.dir * 80, 4);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'raise');
  await rearUp(a, 18);
  // 突進（残像）
  const tx = d.x - a.dir * (a.range + 4);
  while ((tx - a.x) * a.dir > 0) {
    a.ghosts.push({ x: a.x, dy: 0, a: 0.5, pose: a.pose });
    a.x += a.dir * Math.min(9, (tx - a.x) * a.dir);
    a.pose = 'run' + (((T >> 1) & 3) + 1);
    dust(a.x - a.dir * 8, 3, 1);
    for (let k = 0; k < 6; k++) addPx(a.x - a.dir * (10 + k * 3), FLOOR - 30 + (k % 3) * 4, 6, COOL);
    await frame();
  }
  a.pose = 'raise'; await wait(3);
  a.pose = 'swing'; dust(a.x + a.dir * 14, 12, 1.6);
  slashArc(a.x + a.dir * 10, FLOOR - 34, a.dir, 26, true);
  await wait(2);
  for (let k = -16; k <= 16; k++) addPx(d.x + k * 0.6, FLOOR - 22 + k, 16, HOT, 0, 0, 2);
  await resolve(a, d, o, d.x, FLOOR - 24);
  darkTarget = 0;
  await wait(24);
  await cavFinish(a, d);
}

// 斜めの突きの光（手元から下向き 2:1 / 1:1）
function thrustDiag(x0, y0, x1, dir, slope) {
  for (let x = x0; (x1 - x) * dir > 0; x += dir) addPx(x, y0 + Math.abs(x - x0) * slope, 8, ['#ffffff', '#f0dcff', '#c8a0ff', '#8a50d0']);
}
// ランスナイト 通常：駆け寄って馬の腰を沈め、馬が踏み込む勢いに乗せて槍を突き下ろす
async function cavLanceAttack(a, d, o) {
  a.front = true;
  await gallopTo(a, d.x - a.dir * (a.range + 8), 5);
  a.pose = 'ready'; await wait(9);
  a.pose = 'thrust';
  for (let i = 0; i < 4; i++) { a.x += a.dir * 2; await frame(); }
  dust(a.x + a.dir * 12, 6, 1);
  thrustDiag(a.x + a.dir * 14, FLOOR - 35, d.x + a.dir * 4, a.dir, 0.5);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 22);
  if (o.two && d.hp > 0 && cavF(a)) await cavLanceFollow(a, d, o.two);
  await wait(22);
  await cavFinish(a, d);
}
// 必殺「怒涛の突撃」：棹立ち → 槍を脇にかかえて全力で駆け、馬ごとぶつかるように貫く
async function cavLanceCrit(a, d, o) {
  a.front = true;
  await gallopTo(a, d.x - a.dir * 100, 4);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'thrust');
  await rearUp(a, 18);
  const tx = d.x - a.dir * (a.range - 4);
  let i = 0;
  while ((tx - a.x) * a.dir > 0) {
    a.ghosts.push({ x: a.x, dy: 0, a: 0.5, pose: a.pose });
    a.x += a.dir * Math.min(4 + i, 10, (tx - a.x) * a.dir); i++;
    a.pose = 'ch' + (((T >> 1) & 3) + 1);
    dust(a.x - a.dir * 8, 3, 1);
    for (let k = 0; k < 6; k++) addPx(a.x - a.dir * (12 + k * 3), FLOOR - 26 + (k % 3) * 4, 6, HOT);
    await frame();
  }
  a.pose = 'thrust'; dust(a.x + a.dir * 12, 14, 1.8);
  thrustDiag(a.x + a.dir * 14, FLOOR - 35, d.x + a.dir * 14, a.dir, 0.5);
  // 貫いた先へ光が抜ける
  for (let k = 0; k < 30; k++) addPx(d.x + a.dir * k, FLOOR - 22 + k * 0.5, 14, HOT, a.dir * 0.8, 0, 2);
  await resolve(a, d, o, d.x, FLOOR - 22);
  darkTarget = 0;
  await wait(24);
  await cavFinish(a, d);
}

// アクスナイト 通常：片手斧を肩にかついで駆け寄り、頭の後ろまで振りかぶって馬上から叩き割る
async function cavAxeAttack(a, d, o) {
  a.front = true;
  await gallopTo(a, d.x - a.dir * (a.range + 14), 5);
  a.pose = 'raise';
  for (let i = 0; i < 4; i++) { a.x += a.dir * 3; await frame(); }
  await wait(5);
  a.pose = 'swing'; a.x += a.dir * 2;
  chopArc(a.x + a.dir * 8, FLOOR - 32, a.dir, 22, false);
  await wait(3);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 24);
  a.pose = 'follow'; dust(a.x + a.dir * 16, 8, 1.2); shake = Math.max(shake, 4);
  if (o.two && d.hp > 0 && cavF(a)) { await wait(6); await cavAxeFollow(a, d, o.two); }
  await wait(22);
  await cavFinish(a, d);
}
// 必殺「黒嵐の大斧」：棹立ちで斧を天にかかげ → 駆け込んで真上から叩きつけ、地面が割れて岩が飛ぶ
async function cavAxeCrit(a, d, o) {
  a.front = true;
  await gallopTo(a, d.x - a.dir * 80, 4);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'raise');
  await rearUp(a, 18);
  const tx = d.x - a.dir * (a.range + 2);
  while ((tx - a.x) * a.dir > 0) {
    a.ghosts.push({ x: a.x, dy: 0, a: 0.5, pose: a.pose });
    a.x += a.dir * Math.min(9, (tx - a.x) * a.dir);
    a.pose = 'run' + (((T >> 1) & 3) + 1);
    dust(a.x - a.dir * 8, 3, 1);
    await frame();
  }
  a.pose = 'raise'; await wait(6);
  a.pose = 'swing';
  chopArc(a.x + a.dir * 8, FLOOR - 32, a.dir, 26, true);
  await wait(2);
  a.pose = 'follow';
  const cx = d.x, px = [];
  for (const s of [-1, 1]) {
    let y = 0, x = 0;
    for (let k = 0; k < 34; k++) { x += s; if (Math.random() < 0.4) y += Math.random() < 0.5 ? -1 : 1; y = Math.max(-1, Math.min(4, y)); px.push([cx + x, FLOOR + 1 + y, '#3a2614']); px.push([cx + x, FLOOR + 2 + y, '#ffd070']); }
  }
  marks.push({ k: 'crack', px, life: 60 });
  rocks(cx, 22); dust(cx, 26, 2.4);
  shake = 16; shakeAmp = 3;
  await resolve(a, d, o, d.x, FLOOR - 20);
  darkTarget = 0;
  await wait(26);
  await cavFinish(a, d);
}

/* ----- 見本v37:騎馬の追撃(ガトー指示 2026-12-12「騎馬ユニットで追撃モーションがないクラスは新規追加」) -----
   CAV_FOLLOW_ON=false(BattleAnim._cavFollow(false))で今まで通り(追撃なし=2回目はもう一度ふつうに攻撃) */
let CAV_FOLLOW_ON = true;
const CAV_FOLLOW = ['sknight', 'sknight_f', 'valkyrie', 'lknight', 'lknight_f', 'aknight', 'aknight_f', 'bknight', 'bknight_m'];
const cavF = (a) => CAV_FOLLOW_ON && CAV_FOLLOW.includes(a.base);
// 下から斜め上へ振り上げる弧(角度は右向き・下が正。from から to へ)
async function upArc(cx, cy, dir, r, cols, from = 70, to = -75, steps = 3) {
  for (let s = 0; s < steps; s++) {
    const a0 = from + (to - from) * s / steps, a1 = from + (to - from) * (s + 1) / steps;
    for (let ang = a0; ang > a1; ang -= 2.5) {
      const rad = ang * Math.PI / 180;
      for (let k = 0; k < 4; k++) addPx(cx + dir * Math.cos(rad) * (r - k), cy + Math.sin(rad) * (r - k), 9 + k * 2, cols);
    }
    await frame();
  }
}
const STEEL = ['#ffffff', '#e8f0ff', '#b8c8e8', '#8090b0'];
// 剣の騎馬:振り下ろした剣を後ろ下へ流して構え直す → 馬が踏み込み、下から斜め上へ斬り上げる
async function cavSwordFollow(a, d, o) {
  a.pose = 'fback';
  for (let i = 0; i < 4; i++) { a.x -= a.dir; await frame(); }
  await wait(5);
  for (let i = 0; i < 3; i++) { a.x += a.dir * 3; await frame(); }
  a.pose = 'fup'; dust(a.x + a.dir * 14, 6, 1);
  await upArc(a.x + a.dir * 12, FLOOR - 32, a.dir, 22, STEEL);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 32);
}
// 槍の騎馬:槍を頭上へ引き上げて構え直す → 馬が前へ跳ねる勢いで、上から突き下ろす
async function cavLanceFollow(a, d, o) {
  a.pose = 'fover';
  for (let i = 0; i < 4; i++) { a.x -= a.dir; await frame(); }
  await wait(7);
  a.pose = 'fdown';
  for (let i = 0; i < 4; i++) { a.x += a.dir * 3; a.dy = -[2, 4, 3, 1][i]; await frame(); }
  a.dy = 0; dust(a.x + a.dir * 12, 8, 1.2); shake = Math.max(shake, 3); shakeAmp = 1;
  thrustDiag(a.x + a.dir * 16, FLOOR - 40, d.x + a.dir * 4, a.dir, 0.5);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 26);
}
// 斧の騎馬:叩き割った斧を低く返し、馬が踏み込みながら下から斜め上へすくい上げる
async function cavAxeFollow(a, d, o) {
  a.pose = 'flow'; await wait(5);
  for (let i = 0; i < 3; i++) { a.x += a.dir * 3; await frame(); }
  a.pose = 'fup'; dust(a.x + a.dir * 14, 6, 1);
  await upArc(a.x + a.dir * 10, FLOOR - 30, a.dir, 23, ['#ffffff', '#fff0d0', '#e8c890', '#b08850']);
  await resolve(a, d, o, d.x + d.dir * 4, FLOOR - 32);
}
// 弓の騎馬:馬を返して少し下がりながら矢をつがえて引きしぼる → 止まって射る
async function cavBowFollow(a, d, o) {
  for (let i = 0; i < 16; i++) {
    a.x -= a.dir * 2;
    a.pose = 'raim' + (((T >> 2) & 3) + 1);
    if ((T & 3) === 0) dust(a.x + a.dir * 6, 2, 0.6);
    await frame();
  }
  a.pose = 'aim'; await wait(4);
  a.pose = 'shot';
  await rideArrow(a, d, o, false, 10);
}
// 馬上から射る矢：弓の高さから相手の胸へ、少し下向きに飛ぶ。外れたら相手の後ろまで抜ける
async function rideArrow(a, d, o, hot, speed, resolveIt = true) {
  const x0 = a.x + a.dir * 12, y0 = FLOOR - 40, y1 = FLOOR - 22;
  const span = Math.abs(d.x - x0) || 1;
  const end = o.hit ? d.x + d.dir * 4 : d.x + a.dir * 60;
  let x = x0, dodged = false;
  while ((end - x) * a.dir > 0) {
    x += a.dir * speed;
    const y = Math.round(y0 + (y1 - y0) * Math.min(1.3, Math.abs(x - x0) / span));
    drawArrowFx(x, y, a.dir, hot);
    if (!o.hit && !dodged && Math.abs(x - d.x) < 30) { dodged = true; resolve(a, d, o, 0, 0); }
    await frame();
  }
  if (o.hit && resolveIt) await resolve(a, d, o, d.x + d.dir * 4, y1);
}
// ボウナイト 通常：馬を止め、大きく引きしぼって射下ろす
async function cavBowAttack(a, d, o) {
  a.front = true;
  await moveTo(a, a.x + a.dir * 10, 2);
  a.pose = 'aim'; await wait(14);
  a.pose = 'shot';
  await rideArrow(a, d, o, false, 9);
  if (o.two && d.hp > 0 && cavF(a)) await cavBowFollow(a, d, o.two);
  await wait(20);
  a.pose = 'idle';
  await cavFinish(a, d);
}
// 必殺「光迅の一矢」：馬を棹立ちにして引きしぼり、光をためた矢で相手を貫く（画面の外まで抜ける）
async function cavBowCrit(a, d, o) {
  a.front = true;
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'aim');
  a.pose = 'rear';
  const hx = a.x + a.dir * 14, hy = FLOOR - 46;
  for (let i = 0; i < 22; i++) {
    const ang = Math.random() * Math.PI * 2;
    addPx(hx + Math.cos(ang) * 11, hy + Math.sin(ang) * 11, 8, HOT, -Math.cos(ang) * 1.2, -Math.sin(ang) * 1.2);
    if (i % 5 === 0) dust(a.x - a.dir * 4, 3, 0.8);
    await frame();
  }
  a.pose = 'rshot'; flashA = 0.5;
  const y1 = FLOOR - 22, span = Math.abs(d.x - hx) || 1;
  let x = hx, hit = false;
  while (x > -20 && x < W + 20) {
    x += a.dir * 14;
    const y = Math.round(hy + (y1 - hy) * Math.abs(x - hx) / span);
    drawArrowFx(x, y, a.dir, true);
    if (!hit && (x - d.x) * a.dir > -4) {
      hit = true; resolve(a, d, o, d.x, y1);
      for (let k = 0; k < 24; k++) { const g = k / 24 * Math.PI * 2; addPx(d.x + Math.cos(g) * 14, y1 + Math.sin(g) * 14, 16, HOT, Math.cos(g) * 0.6, Math.sin(g) * 0.6, 2); }
    }
    await frame();
  }
  a.pose = 'crouch'; shake = Math.max(shake, 6); shakeAmp = 2; dust(a.x + a.dir * 14, 10, 1.4);
  await wait(26);
  darkTarget = 0;
  a.pose = 'idle';
  await cavFinish(a, d);
}
/* ----- 飛行（ペガサスナイト・ドラゴンナイト） ----- */
// 高さ（dy）をなめらかに変える
async function flyDy(a, to, n, pose) {
  const from = a.dy;
  for (let i = 1; i <= n; i++) { a.dy = Math.round(from + (to - from) * i / n); if (pose) a.pose = pose + (((T >> 1) & 3) + 1); await frame(); }
}
// ペガサスナイト 通常：はばたいて近づき、少し舞い上がって槍を引き → 急降下の勢いで斜め下へ突く
async function flyLanceAttack(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * (a.range + 10), 5);
  a.pose = 'ready'; await flyDy(a, -5, 8);
  a.pose = 'thrust';
  for (let i = 0; i < 4; i++) { a.x += a.dir * 2; a.dy = Math.min(6, a.dy + 3); await frame(); }
  thrustDiag(a.x + a.dir * 12, FLOOR - 44 + a.dy, d.x + a.dir * 2, a.dir, 1);
  await resolve(a, d, o, d.x + d.dir * 3, FLOOR - 24);
  if (o.two && d.hp > 0 && FLY_FOLLOW_ON) await flyLanceFollow(a, d, o.two);
  await wait(16);
  await flyDy(a, 0, 8);
  await cavFinish(a, d);
}
// 見本v39:追撃(ペガサスナイト、ガトー指示):その場から後ろ斜め上へ少し飛び退き → もう一度急降下して斜め下へ突く
let FLY_FOLLOW_ON = true, FLY_CRIT_SHORT = true;
async function flyBackUp(a, pose, n = 12, bx = 22, top = -18) {
  const sx = a.x, sy = a.dy;
  for (let i = 1; i <= n; i++) {
    const t = i / n, e = 1 - (1 - t) * (1 - t);
    a.x = Math.round(sx - a.dir * bx * e); a.dy = Math.round(sy + (top - sy) * e);
    a.pose = i < n * 0.6 ? 'fly' + (((i >> 1) & 3) + 1) : pose;
    if (i % 3 === 0) addPx(a.x + a.dir * 8, FLOOR + a.dy - 20, 10, '#ffffff', a.dir * 0.4, 0.4, 1);
    await frame();
  }
  a.pose = pose;
}
async function flyLanceFollow(a, d, o) {
  await wait(4);
  await flyBackUp(a, 'ready');
  await wait(5);
  a.pose = 'thrust';
  for (let i = 0; i < 5; i++) { a.ghosts.push({ x: a.x, dy: a.dy, a: 0.35, pose: 'thrust' }); a.x += a.dir * 4; a.dy = Math.min(6, a.dy + 5); await frame(); }
  thrustDiag(a.x + a.dir * 12, FLOOR - 44 + a.dy, d.x + a.dir * 2, a.dir, 1);
  await resolve(a, d, o, d.x + d.dir * 3, FLOOR - 24);
}
// 必殺「天翔ける槍」：空高く舞い上がって槍を天にかかげ → 一直線に急降下して貫き → 槍を引き抜いて画面の外へ飛び去り、後ろから舞い降りて戻る
async function flyLanceCrit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 70, 4);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'soar');
  a.pose = 'soar';
  await flyDy(a, -22, 14);
  for (let i = 0; i < 12; i++) { if (i % 2 === 0) addPx(a.x + a.dir * 4, FLOOR + a.dy - 64, 10, HOT, 0, 0, 2); await frame(); }
  a.pose = 'plunge';
  const sx = a.x, tx = d.x - a.dir * a.range, sy = a.dy, n = 7;
  for (let i = 1; i <= n; i++) {
    a.ghosts.push({ x: a.x, dy: a.dy, a: 0.45, pose: 'plunge' });
    a.x = Math.round(sx + (tx - sx) * i / n); a.dy = Math.round(sy + (6 - sy) * i / n);
    for (let k = 0; k < 5; k++) addPx(a.x - a.dir * (8 + k * 3), FLOOR + a.dy - 40 - k * 3, 9, COOL);
    await frame();
  }
  for (let k = 0; k < 34; k++) addPx(d.x - a.dir * 18 + a.dir * k, FLOOR - 44 + k, 14, HOT, 0, 0, 2);
  dust(d.x, 18, 2); shake = 14; shakeAmp = 3;
  const rv = resolve(a, d, o, d.x, FLOOR - 22);
  // 突き刺したまま少し止め → 槍を引き抜いて相手の上を越え、画面の外へ飛び去る
  const bx = a.x;
  for (let i = 0; i < 16; i++) { a.x = bx + ((i % 4 < 2) ? 1 : 0); if (i % 4 === 0) addPx(d.x, FLOOR - 26, 10, HOT, a.dir * 0.8, -0.6, 2); await frame(); }
  a.x = bx; await rv;
  flashA = 0.3;
  for (let k = 0; k < 16; k++) { const g = k / 16 * Math.PI * 2; addPx(d.x + Math.cos(g) * 8, FLOOR - 26 + Math.sin(g) * 8, 12, HOT, Math.cos(g) * 0.9, Math.sin(g) * 0.9, 2); }
  let vx = 1, vy = -1;
  for (let i = 0; FLOOR + a.dy > -40 && (a.x > -60 && a.x < W + 60) && i < 80; i++) {
    a.ghosts.push({ x: a.x, dy: a.dy, a: 0.4, pose: a.pose });
    a.pose = 'fly' + (((i >> 1) & 3) + 1);
    vx = Math.min(7, vx + 0.5); vy = Math.max(-4.5, vy - 0.3);
    a.x = Math.round(a.x + a.dir * vx); a.dy = Math.round(a.dy + vy);
    if (i % 2 === 0) addPx(a.x - a.dir * 10, FLOOR + a.dy - 30, 14, '#ffffff', -a.dir * 0.4, 0.5, 2);
    await frame();
  }
  darkTarget = 0;
  a.alpha = 0; a.ghosts = [];
  await wait(16);
  // 相手の後始末（倒れたら消える・生きていれば元の位置へ）
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) {
      d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40;
      koBubbles(d, i);
      await frame();
    }
    d.alpha = 0;
  }
  const ret = d.hp > 0 ? (async () => { d.pose = 'idle'; await wait(6); await moveTo(d, d.home, 2, false); })() : null;
  // 自分の後ろの画面外から舞い降りて元の位置へ
  const ex = a.dir > 0 ? -50 : W + 50, ey = -70, m = 40;
  a.x = ex; a.dy = ey; a.alpha = 1;
  for (let i = 1; i <= m; i++) {
    const t = i / m, e = 1 - (1 - t) * (1 - t);
    a.x = Math.round(ex + (a.home - ex) * e); a.dy = Math.round(ey * (1 - e));
    a.pose = 'fly' + (((T >> 2) & 3) + 1);
    await frame();
  }
  a.x = a.home; a.dy = 0; a.pose = 'idle';
  if (ret) await ret;
  a.front = false;
  await wait(12);
}
// ドラゴンナイト 通常：飛竜ごと近づいて斧を振りかぶり → 飛竜が急降下する勢いで頭上から叩き割る
async function flyAxeAttack(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * (a.range + 12), 4);
  a.pose = 'raise'; await flyDy(a, -6, 9);
  a.pose = 'swing';
  for (let i = 0; i < 3; i++) { a.x += a.dir * 4; a.dy = Math.min(8, a.dy + 5); await frame(); }
  chopArc(a.x + a.dir * 6, FLOOR - 40 + a.dy, a.dir, 24, false);
  await wait(2);
  await resolve(a, d, o, d.x + d.dir * 3, FLOOR - 26);
  a.pose = 'follow'; shake = Math.max(shake, 4);
  if (o.two && d.hp > 0 && FLY_FOLLOW_ON) await flyAxeFollow(a, d, o.two);
  await wait(20);
  await flyDy(a, 0, 8);
  await cavFinish(a, d);
}
// 見本v39:追撃(ドラゴンナイト、ガトー指示):その場から飛竜ごと後ろ斜め上へ少し飛び退いて斧を振りかぶる → 急降下して叩き割る
async function flyAxeFollow(a, d, o) {
  await wait(6);
  await flyBackUp(a, 'raise', 12, 20, -20);
  await wait(6);
  a.pose = 'swing';
  for (let i = 0; i < 4; i++) { a.ghosts.push({ x: a.x, dy: a.dy, a: 0.35, pose: 'swing' }); a.x += a.dir * 4; a.dy = Math.min(8, a.dy + 7); await frame(); }
  chopArc(a.x + a.dir * 6, FLOOR - 40 + a.dy, a.dir, 24, false);
  await wait(2);
  await resolve(a, d, o, d.x + d.dir * 3, FLOOR - 26);
  a.pose = 'follow'; shake = Math.max(shake, 4); dust(d.x, 6, 1);
}
/* ----- v1.9.10:アシュナード(黒い竜に乗る・長いぎざぎざの大剣) ----- */
// 通常:竜ではばたいて近づき、大剣を後ろ下へ構えてタメる → 舞い上がって頭上へ振りかぶる → 急降下の勢いで斬り下ろす
async function ashAttack(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * (a.range + 14), 4);
  // 2回目(ガトー指示):振りかぶる前にタメる。竜が少し身を引き、大剣を後ろ下へ構えて力をためる(赤い光が集まる)
  a.pose = 'crouch'; await flyDy(a, 2, 6);
  for (let i = 0; i < 26; i++) {
    if (i % 2 === 0) {
      const g = Math.random() * Math.PI * 2;
      addPx(a.x - a.dir * 10 + Math.cos(g) * 14, FLOOR + a.dy - 30 + Math.sin(g) * 10, 10, HOT, -Math.cos(g) * 1.1, -Math.sin(g) * 0.8);
    }
    if (i === 18) { a.glow = 12; }
    await frame();
  }
  a.pose = 'raise'; await flyDy(a, -8, 6);
  await wait(3);
  a.pose = 'swing';
  for (let i = 0; i < 3; i++) { a.x += a.dir * 4; a.dy = Math.min(6, a.dy + 5); await frame(); }
  slashArc(a.x + a.dir * 8, FLOOR - 36 + a.dy, a.dir, 30, false, -110, 50);
  await wait(2);
  await resolve(a, d, o, d.x + d.dir * 3, FLOOR - 24);
  a.pose = 'follow'; shake = Math.max(shake, 4);
  if (o.two && d.hp > 0) await ashFollow(a, d, o.two);
  await wait(20);
  await flyDy(a, 0, 8);
  await cavFinish(a, d);
}
// 追撃:大剣を下へ返し、竜ごと浮き上がりながら斬り上げる
async function ashFollow(a, d, o) {
  await wait(6);
  a.pose = 'low'; await flyDy(a, 4, 6);
  await wait(4);
  a.pose = 'upcut';
  for (let i = 0; i < 4; i++) { a.x += a.dir * 2; a.dy -= 4; await frame(); }
  slashArc(a.x + a.dir * 10, FLOOR - 30 + a.dy, a.dir, 30, false, 60, -115);
  await wait(2);
  await resolve(a, d, o, d.x + d.dir * 3, FLOOR - 28);
  await wait(10);
}
// 必殺:竜で高く舞い上がり、大剣に炎をまとわせて(カットイン)→ 真上から急降下して叩き斬る。地面に炎の割れ目
async function ashCrit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 60, 4);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'soar');
  const sx = a.x, tx = d.x - a.dir * (a.range + 2), RISE = 60, TOP = -70;
  a.pose = 'soar';
  for (let i = 1; i <= RISE; i++) {
    const t = i / RISE, e = t * t * (3 - 2 * t);
    a.pose = i % 16 < 8 ? 'soar' : 'fly' + (((i >> 2) & 3) + 1);
    a.x = Math.round(sx + (tx - sx) * e); a.dy = Math.round(TOP * e);
    if (i % 10 === 0) dust(a.x, 3, 0.6 * (1 - t));
    await frame();
  }
  a.pose = 'soar';
  // 頭上の大剣に炎が集まる
  for (let i = 0; i < 30; i++) {
    const g = Math.random() * Math.PI * 2;
    addPx(a.x + a.dir * 4 + Math.cos(g) * 14, FLOOR + a.dy - 92 + Math.sin(g) * 10, 10, HOT, -Math.cos(g) * 1.2, -Math.sin(g) * 0.9);
    await frame();
  }
  a.pose = 'plunge';
  const top = a.dy, n = 8;
  for (let i = 1; i <= n; i++) {
    a.ghosts.push({ x: a.x, dy: a.dy, a: 0.45, pose: 'plunge' });
    a.dy = Math.round(top + (6 - top) * (i / n) * (i / n));
    for (let k = 0; k < 3; k++) addPx(a.x + a.dir * (14 + k * 3), FLOOR + a.dy - 40 - k * 4, 10, HOT, 0, -1, 2);
    await frame();
  }
  a.pose = 'swing';
  slashArc(a.x + a.dir * 8, FLOOR - 36 + a.dy, a.dir, 32, true, -110, 60);
  await wait(2);
  a.pose = 'follow';
  const cx = d.x, px = [];
  for (const s2 of [-1, 1]) {
    let y = 0, x = 0;
    for (let k = 0; k < 34; k++) { x += s2; if (Math.random() < 0.4) y += Math.random() < 0.5 ? -1 : 1; y = Math.max(-1, Math.min(4, y)); px.push([cx + x, FLOOR + 1 + y, '#3a1408']); px.push([cx + x, FLOOR + 2 + y, '#ff7a30']); }
  }
  marks.push({ k: 'crack', px, life: 60 });
  for (let x = -30; x <= 30; x += 2) addPx(d.x + x, FLOOR - 1, 22, HOT, 0, -1.5 - Math.random() * 1.5, 2, 0.05);
  rocks(cx, 16); flashA = 0.7;
  shake = 16; shakeAmp = 3;
  await resolve(a, d, o, d.x, FLOOR - 22);
  a.glow = 0; darkTarget = 0;
  await wait(24);
  await flyDy(a, 0, 8);
  await cavFinish(a, d);
}
// 必殺「竜墜撃」：3秒かけて羽ばたきながら上空へ（画面の外へ消える）→ ひと呼吸 → 真上から急降下して叩きつけ、地面が割れる
async function flyAxeCrit(a, d, o) {
  a.front = true;
  await moveTo(a, d.x - a.dir * 60, 4);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'soar');
  // 3秒（180コマ）かけて羽ばたきながら上空へ。画面の上に消える
  const sx = a.x, tx = d.x - a.dir * (a.range + 2), RISE = FLY_CRIT_SHORT ? 64 : 180, TOP = -200;   // 見本v39:飛び上がりを短く(180→64コマ)
  for (let i = 1; i <= RISE; i++) {
    const t = i / RISE, e = t * t * (3 - 2 * t);
    a.pose = 'fly' + (((i >> 3) & 3) + 1);
    a.x = Math.round(sx + (tx - sx) * e); a.dy = Math.round(TOP * e);
    if (i % 4 === 0) addPx(a.x + (Math.random() * 40 - 20), FLOOR + a.dy - 10, 20, '#d8e8ff', 0, 1.2, 1);
    if (i % 10 === 0) dust(a.x, 3, 0.6 * (1 - t));
    await frame();
  }
  // 上空でひと呼吸（相手の真上に光が見える）
  for (let i = 0; i < (FLY_CRIT_SHORT ? 10 : 24); i++) { if (i % 3 === 0) addPx(tx + a.dir * 6 + (Math.random() * 6 - 3), 6 + Math.random() * 4, 8, HOT, 0, 0.4, 2); await frame(); }
  // 急降下でとどめ
  a.pose = 'plunge';
  const top = a.dy, n = 10;
  for (let i = 1; i <= n; i++) {
    a.ghosts.push({ x: a.x, dy: a.dy, a: 0.45, pose: 'plunge' });
    a.dy = Math.round(top + (8 - top) * (i / n) * (i / n));
    for (let k = 0; k < 4; k++) addPx(a.x + (Math.random() * 20 - 10), FLOOR + a.dy - 70 - k * 6, 8, COOL, 0, -1, 1);
    await frame();
  }
  a.pose = 'swing';
  chopArc(a.x + a.dir * 6, FLOOR - 40 + a.dy, a.dir, 28, true);
  await wait(2);
  a.pose = 'follow';
  const cx = d.x, px = [];
  for (const s of [-1, 1]) {
    let y = 0, x = 0;
    for (let k = 0; k < 34; k++) { x += s; if (Math.random() < 0.4) y += Math.random() < 0.5 ? -1 : 1; y = Math.max(-1, Math.min(4, y)); px.push([cx + x, FLOOR + 1 + y, '#3a2614']); px.push([cx + x, FLOOR + 2 + y, '#ffd070']); }
  }
  marks.push({ k: 'crack', px, life: 60 });
  rocks(cx, 22); dust(cx, 26, 2.4);
  shake = 16; shakeAmp = 3;
  await resolve(a, d, o, d.x, FLOOR - 20);
  darkTarget = 0;
  await wait(24);
  await flyDy(a, 0, 8);
  await cavFinish(a, d);
}

/* ----- ラグズ（猫・虎）：人の姿 ⇄ 獣の姿（化身） ----- */
const ORANGE = ['#ffffff', '#fff0b0', '#ffc050', '#ff8a30', '#d04a18'];
const CLAWC = ['#ffffff', '#ffffff', '#ffe0e0', '#ff9aa0', '#c04050'];
// 化身（on=true）・化身解除（on=false）
async function shift(u, on) {
  const c = CHARS[u.base];
  u.front = true;
  if (on) {
    u.pose = 'crouch'; darkTarget = 0.45;
    for (let i = 0; i < 30; i++) {            // オレンジの光が渦を巻いて集まる
      const g = i * 0.7, r = 26 - i * 0.6;
      addPx(u.x + Math.cos(g) * r, FLOOR - 20 + Math.sin(g) * r * 0.6, 12, ORANGE, -Math.cos(g) * 0.6, -Math.sin(g) * 0.4, 2);
      addPx(u.x + Math.cos(g + 3.1) * r, FLOOR - 20 + Math.sin(g + 3.1) * r * 0.6, 12, ORANGE, 0, -0.3, 1);
      if (i % 2) u.flash = 2;
      await frame();
    }
    flashA = 0.9; u.flash = 0;
    u.kind = c.beast; u.st = Object.assign({}, c.bst); u.pose = 'roar';
    for (let k = 0; k < 28; k++) { const g = k / 28 * Math.PI * 2; addPx(u.x, FLOOR - 22, 22, ORANGE, Math.cos(g) * 2.2, Math.sin(g) * 1.4, 2); }
    shake = 10; shakeAmp = 2; dust(u.x, 12, 1.6);
    await cutIn(u, 'roar', { title: '化身', sub: c.cls + 'の姿', accent: '#ffb040', band: '#6a3410', bg: '#24100a', color: '#ffc060' });
    popText('化身', u.x, FLOOR - 52, '#ffb040', 11);
    await wait(16);
    darkTarget = 0;
  } else {
    u.pose = 'hurt';
    for (let i = 0; i < 18; i++) { if (i % 2 === 0) addPx(u.x + (Math.random() * 30 - 15), FLOOR - Math.random() * 30, 16, COOL, 0, -0.6, 2); u.flash = i % 4 < 2 ? 2 : 0; await frame(); }
    flashA = 0.5; u.flash = 0;
    u.kind = u.base; u.st = Object.assign({}, c.st); u.pose = 'crouch';
    popText('化身解除', u.x, FLOOR - 46, '#a8d8ff', 9);
    await wait(20);
  }
  u.pose = 'idle'; u.front = false;
  await wait(8);
}
// v1.8.2:ペガサスナイト・ドラゴンナイトは、待っているとき(待機・攻撃を受ける・よける)は地上に降りている。
//         宙に浮いたままだと、剣士や猫などの攻撃が届かない高さだったため。自分が攻撃するときは飛び上がる(2ドットずつ上下)
const LAND_POSES = new Set(['idle', 'hurt', 'dodge']);
const _gapCache = {};
function groundGap(kind, pose) {
  const key = kind + ':' + pose;
  if (_gapCache[key] === undefined) {
    const sp = SPR[kind], g = sp && sp.frames[poseOf(sp, pose === 'idle' && sp.frames.fly1 ? 'fly1' : pose)];
    let b = -1;
    if (g) for (let y = g.length - 1; y >= 0; y--) if (/[^.]/.test(g[y])) { b = y; break; }
    _gapCache[key] = b < 0 ? 0 : Math.max(0, sp.foot[1] - b - 1);
  }
  return _gapCache[key];
}
// v1.8.4:タカ・カラス(化身した鳥)は、地上に降りきらずに少し浮いている(ガトー指示)。BIRD_FLOAT ドット上で、ゆっくり上下する
const BIRD_FLOAT = 7;
const isBird = u => u.beast && u.kind === u.beast && BIRDS.has(kin(u));
function landStep(u) {
  const sp = SPR[u.kind];
  const grounded = sp && sp.frames.fly1 && LAND_POSES.has(u.pose) && u.dy >= 0;
  let target = grounded ? groundGap(u.kind, u.pose) : 0;
  if (grounded && isBird(u)) target -= BIRD_FLOAT; // 地面から BIRD_FLOAT ドット上(マイナスは上へ)
  const cur = u.land || 0;
  u.land = cur < target ? Math.min(target, cur + 2) : Math.max(target, cur - 2);
  if (fast) u.land = target;
}
const isBeast = u => u.beast && u.kind === u.beast;
// 爪あと：3本の平行な線をななめに引く（big で太く長く）
async function clawMarks(cx, cy, dir, big, up = false) {
  const len = big ? 26 : 16, n = 4;
  for (let s = 0; s < n; s++) {
    for (let k = -1; k <= 1; k++) {
      for (let i = Math.floor(len * s / n); i < Math.floor(len * (s + 1) / n); i++) {
        const t = i - len / 2;
        const x = cx + dir * (t * 0.7 + k * 4), y = cy + (up ? -t : t) * 0.9 + k * -1;
        addPx(x, y, big ? 16 : 11, big ? HOT : CLAWC, 0, 0, big ? 2 : 1);
      }
    }
    await frame();
  }
}
// 牙：上下から閉じる2本の弧
async function biteFx(cx, cy, big) {
  const r = big ? 16 : 10;
  for (let s = 0; s < 5; s++) {
    const o = (4 - s) * (big ? 4 : 3);
    for (let a = -60; a <= 60; a += 8) {
      const rad = a * Math.PI / 180;
      addPx(cx + Math.sin(rad) * r, cy - o - Math.cos(rad) * 3, 8, big ? HOT : CLAWC, 0, 0, big ? 2 : 1);
      addPx(cx + Math.sin(rad) * r, cy + o + Math.cos(rad) * 3, 8, big ? HOT : CLAWC, 0, 0, big ? 2 : 1);
    }
    await frame();
  }
}
// 獣の姿：後ろへ跳ねて元の位置へ戻る
async function beastBack(u) {
  const sx = u.x, n = 16;
  u.pose = 'dodge';
  for (let i = 1; i <= n; i++) { u.x = Math.round(sx + (u.home - sx) * i / n); u.dy = -Math.round(Math.sin(i / n * Math.PI) * 10); await frame(); }
  u.x = u.home; u.dy = 0; u.pose = 'crouch'; dust(u.x, 6, 1); await wait(6);
  u.pose = 'idle';
}
async function laguzFinish(a, d) {
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) {
      d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40;
      koBubbles(d, i);
      await frame();
    }
    d.alpha = 0;
  }
  const ret = d.hp > 0 ? (async () => { d.pose = 'idle'; await wait(6); await moveTo(d, d.home, 2, false); })() : null;
  await beastBack(a);
  if (ret) await ret;
  a.front = false;
  await wait(12);
}
// 通常攻撃
async function laguzAttack(a, d, o) {
  a.front = true;
  if (!isBeast(a)) {
    // 人の姿：駆け寄り、腕を振り上げて爪で引っかく（化身前は威力0）
    await moveTo(a, d.x - a.dir * a.range, 3);
    a.pose = 'raise'; await wait(8);
    a.pose = 'swing';
    await clawMarks(d.x - a.dir * 2, FLOOR - 26, a.dir, false);
    await resolve(a, d, o, d.x, FLOOR - 26);
    if (o.two && d.hp > 0) await (['tiger', 'rdragon'].includes(kin(a)) ? tigerFollow : catFollow)(a, d, o.two);
    await wait(14);
    a.pose = 'idle';
    await finish(a, d);
    return;
  }
  if (BIRDS.has(kin(a))) return birdAttack(a, d, o);
  if (kin(a) === 'rdragon') return dragonAttack(a, d, o);
  if (kin(a) === 'cat' && CAT_NEW_ON) return catAttackNew(a, d, o);   // 見本v34
  const c = CHARS[a.base];
  await moveTo(a, d.x - a.dir * (c.brange + 22), 4);
  a.pose = 'crouch'; await wait(8);
  // 飛びかかる
  a.pose = 'pounce';
  const sx = a.x, tx = d.x - a.dir * c.brange, n = 9;
  for (let i = 1; i <= n; i++) { a.x = Math.round(sx + (tx - sx) * i / n); a.dy = -Math.round(Math.sin(i / n * Math.PI) * 10); await frame(); }
  a.dy = 0;
  if (kin(a) === 'cat') {
    // 猫：前足を振りかぶって、すばやく引っかく
    a.pose = 'swipe'; await wait(4);
    a.pose = 'rake';
    await clawMarks(d.x, FLOOR - 24, a.dir, false);
  } else {
    // 虎：頭から飛び込んで、かみつく
    a.pose = 'bite';
    await biteFx(d.x + a.dir * 2, FLOOR - 26, false);
  }
  await resolve(a, d, o, d.x, FLOOR - 24);
  if (o.two && d.hp > 0) await (kin(a) === 'tiger' ? tigerFollow : catFollow)(a, d, o.two);
  await wait(14);
  await laguzFinish(a, d);
}
// 虎の追撃：かみついたまま首を振って相手をゆさぶり → 体を起こして前足を振りかぶり、上から叩きつける
async function tigerFollow(a, d, o) {
  if (isBeast(a)) {
    const bx = a.x, dx0 = d.x;
    for (let i = 0; i < 12; i++) {
      const s = (i % 4 < 2) ? 1 : -1;
      a.x = bx + s; d.x = dx0 + s; d.flash = i % 4 === 0 ? 2 : 0;
      await frame();
    }
    a.x = bx; d.x = dx0;
    a.pose = 'swipe'; await wait(8);
    for (let i = 0; i < 2; i++) { a.x += a.dir * 3; await frame(); }
    a.pose = 'rake';
    clawMarks(d.x, FLOOR - 26, a.dir, false);
    shake = Math.max(shake, 5); shakeAmp = 2; dust(d.x, 8, 1.2);
    await wait(2);
    await resolve(a, d, o, d.x, FLOOR - 22);
  } else {
    // 人の姿：腕を高く振り上げ、踏み込んで上から爪を振り下ろす
    await wait(3);
    a.pose = 'raise'; await wait(8);
    for (let i = 0; i < 2; i++) { a.x += a.dir * 2; await frame(); }
    a.pose = 'swing';
    clawMarks(d.x, FLOOR - 26, a.dir, false);
    await wait(2);
    await resolve(a, d, o, d.x, FLOOR - 24);
  }
}
/* ----- 見本v34:猫(化身)の新しい通常攻撃・追撃 -----
   通常攻撃:身を伏せる → 低く跳んで相手の横をすり抜け、背後に着地 → 相手のほうへ振り向いて、跳びかかって爪で攻撃
   追撃    :身を沈めて、もう一度跳びかかって下から上へ引っかく(2回目・ガトー指示)
   攻撃のあと:相手の上を低く跳び越えて元の位置へ戻り、振り向いて構える
   CAT_NEW_ON=false(BattleAnim._catNew(false))で今までの動き */
let CAT_NEW_ON = true;
// 振り向く(縮めたコマをはさんで向きを変える)
async function catTurn(a) {
  a.pose = 'crouch'; await wait(2);
  a.pose = 'turn'; await wait(3);
  a.dir = -a.dir; await wait(3);
  a.pose = 'crouch'; dust(a.x, 4, 0.8); await wait(3);
}
async function catAttackNew(a, d, o) {
  const c = CHARS[a.base], dir0 = a.dir;
  a.dir0 = dir0;
  await moveTo(a, d.x - a.dir * (c.brange + 16), 4);
  a.pose = 'crouch'; await wait(9);
  // 低く跳んで、相手の横をすり抜けて背後へ
  const sx = a.x, n = 14;
  a.pose = 'leap';
  for (let i = 1; i <= n; i++) {
    const tx = d.x + a.dir * 40;
    a.x = Math.round(sx + (tx - sx) * i / n); a.dy = -Math.round(Math.sin(i / n * Math.PI) * 8);
    if (i % 2) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.4, pose: a.pose });
    await frame();
  }
  // 背後に着地して踏ん張る
  a.dy = 0; a.pose = 'land'; dust(a.x, 8, 1.2);
  for (let i = 0; i < 4; i++) { a.x += a.dir; await frame(); }
  await wait(3);
  a.behind = true;
  await catTurn(a);                               // 相手のほうへ振り向いて
  await catClaw(a, d, o, false);                  // 爪で攻撃
  if (o.two && d.hp > 0) await catFollowNew(a, d, o.two);
  await wait(14);
  await catReturn(a, d);
}
// 背後から跳びかかって爪(up=下から上へ)
async function catClaw(a, d, o, up) {
  a.pose = 'swipe'; await wait(4);
  const sx = a.x, tx = d.x - a.dir * 30, n = 5;
  for (let i = 1; i <= n; i++) { a.x = Math.round(sx + (tx - sx) * i / n); a.dy = -Math.round(Math.sin(i / n * Math.PI) * 6); await frame(); }
  a.dy = 0; a.pose = 'rake';
  clawMarks(d.x + a.dir * 2, FLOOR - 26, a.dir, false, up);
  await wait(2);
  await resolve(a, d, o, d.x, FLOOR - 24);
}
// 追撃:いったん身を沈めて、もう一度跳びかかり下から上へ引っかく
async function catFollowNew(a, d, o) {
  await wait(3);
  a.pose = 'crouch'; await wait(6);
  await catClaw(a, d, o, true);
}
async function catReturn(a, d) {
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) { d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40; koBubbles(d, i); await frame(); }
    d.alpha = 0;
  }
  const ret = d.hp > 0 ? (async () => { d.pose = 'idle'; await wait(6); await moveTo(d, d.home, 2, false); })() : null;
  if ((a.home - a.x) * a.dir < 0) await catTurn(a);   // 元の位置のほうを向く
  // 相手の上を低く跳び越えて戻る
  const sx = a.x, n = Math.max(12, Math.round(Math.abs(a.home - sx) / 6));
  a.pose = 'leap';
  for (let i = 1; i <= n; i++) {
    a.x = Math.round(sx + (a.home - sx) * i / n); a.dy = -Math.round(Math.sin(i / n * Math.PI) * 9);
    if (i % 3 === 0) a.ghosts.push({ x: a.x, dy: a.dy, a: 0.3, pose: 'leap' });
    await frame();
  }
  a.x = a.home; a.dy = 0; a.pose = 'land'; dust(a.x, 6, 1); await wait(5);
  if (a.dir !== a.dir0) await catTurn(a);           // 相手のほうへ向き直る
  a.pose = 'idle'; a.behind = false;
  if (ret) await ret;
  a.front = false;
  await wait(12);
}
// 猫の追撃：引っかいた前足をそのまま返し、身を沈めてから下から上へ跳ね上げるように引っかく
async function catFollow(a, d, o) {
  await wait(3);
  a.pose = 'crouch'; await wait(5);
  if (isBeast(a)) {
    a.pose = 'swipe';
    for (let i = 1; i <= 4; i++) { a.x += a.dir * 2; a.dy = -Math.round(Math.sin(i / 4 * Math.PI / 2) * 7); await frame(); }
    clawMarks(d.x + a.dir * 2, FLOOR - 26, a.dir, false, true);
    await wait(3);
    await resolve(a, d, o, d.x, FLOOR - 28);
    for (let i = 0; i < 4; i++) { a.dy = Math.min(0, a.dy + 2); await frame(); }
    a.dy = 0; a.pose = 'rake';
  } else {
    a.pose = 'raise';
    for (let i = 0; i < 2; i++) { a.x += a.dir * 2; await frame(); }
    clawMarks(d.x, FLOOR - 28, a.dir, false, true);
    await wait(3);
    await resolve(a, d, o, d.x, FLOOR - 28);
  }
}
// 必殺（人の姿なら先に化身する）
// v1.8.2:化身ゲージが溜まっていないのに、必殺で化身してしまっていた(サンプルの「人の姿なら先に化身する」のまま)。
//         化身はゲームの「化身」のときだけ。人の姿の必殺は、カットインのあと人の姿のまま引っかく
async function laguzCrit(a, d, o) {
  if (!isBeast(a)) {
    await cutIn(a, 'idle', { title: '必殺の一撃', sub: a.wpn });
    return laguzAttack(a, d, o);
  }
  if (kin(a) === 'hawk') return hawkCrit(a, d, o);
  if (kin(a) === 'crow') return crowCrit(a, d, o);
  if (kin(a) === 'rdragon') return dragonCrit(a, d, o);
  const c = CHARS[a.base];
  a.front = true;
  if (kin(a) === 'cat') {
    // 猫「乱れ爪」：残像を残して相手の前後を何度も駆け抜け、すれちがうたびに引っかく → 最後に大きく振り下ろす
    await moveTo(a, d.x - a.dir * 60, 4);
    a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
    await cutIn(a, 'roar');
    const dir0 = a.dir;
    for (let p = 0; p < 4; p++) {
      a.pose = 'pounce';
      const sx = a.x, tx = d.x + a.dir * 52, n = 6;
      for (let i = 1; i <= n; i++) {
        a.ghosts.push({ x: a.x, dy: a.dy, a: 0.5, pose: 'pounce' });
        a.x = Math.round(sx + (tx - sx) * i / n); a.dy = -Math.round(Math.sin(i / n * Math.PI) * 6);
        if (i === 3) { clawMarks(d.x, FLOOR - 22 - p * 3, a.dir, false, p % 2 === 1); d.pose = 'hurt'; d.flash = 4; spark(d.x, FLOOR - 24, false); }
        await frame();
      }
      a.dy = 0; a.pose = 'crouch'; await wait(3);
      a.dir = -a.dir;                         // 向きを変えて、また飛び込む
    }
    a.dir = dir0;
    if ((a.x - d.x) * a.dir > 0) {            // 最後は元の側から
      a.ghosts.push({ x: a.x, dy: 0, a: 0.5, pose: 'pounce' });
      a.x = d.x - a.dir * 52;
    }
    a.pose = 'swipe'; await wait(8);
    for (let i = 0; i < 3; i++) { a.x += a.dir * 4; await frame(); }
    a.pose = 'rake';
    clawMarks(d.x, FLOOR - 26, a.dir, true);
    await resolve(a, d, o, d.x, FLOOR - 24);
    darkTarget = 0;
    await wait(20);
    await laguzFinish(a, d);
    return;
  }
  // 虎「猛虎咆哮撃」：ほえて衝撃波で相手をひるませ → 高く飛びかかって全体重でかみつく
  await moveTo(a, d.x - a.dir * 76, 4);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'roar');
  a.pose = 'roar';
  for (let i = 0; i < 36; i++) {
    if (i % 6 === 0) {                        // 衝撃波の輪
      for (let k = 0; k < 20; k++) { const g = (k / 20 - 0.5) * Math.PI * 0.9; addPx(a.x + a.dir * 22, FLOOR - 34, 20, ORANGE, a.dir * Math.cos(g) * 3, Math.sin(g) * 3, 1); }
      shake = Math.max(shake, 4); shakeAmp = 2;
    }
    if (i === 14) { d.pose = 'hurt'; d.flash = 6; }
    await frame();
  }
  a.pose = 'crouch'; await wait(10);
  a.pose = 'pounce';
  const sx = a.x, tx = d.x - a.dir * c.brange, n = 18;
  for (let i = 1; i <= n; i++) {
    a.ghosts.push({ x: a.x, dy: a.dy, a: 0.4, pose: 'pounce' });
    a.x = Math.round(sx + (tx - sx) * i / n); a.dy = -Math.round(Math.sin(i / n * Math.PI) * 30);
    await frame();
  }
  a.dy = 0; a.pose = 'bite';
  biteFx(d.x + a.dir * 2, FLOOR - 26, true);
  rocks(d.x, 16); dust(d.x, 22, 2.2);
  await wait(3);
  await resolve(a, d, o, d.x, FLOOR - 24);
  darkTarget = 0;
  await wait(22);
  await laguzFinish(a, d);
}

/* ----- ラグズ（タカ・カラス・赤竜） ----- */
const BIRDS = new Set(['hawk', 'crow']);

const FEATHER = ['#5a5a7a', '#3a3a52', '#24243a', '#14141e'];
// 鳥：はばたきながら元の位置へ戻る
async function birdBack(u) {
  u.pose = 'dodge';
  for (let i = 0; i < 6; i++) { u.dy -= 1; await frame(); }
  const sx = u.x, n = Math.max(10, Math.round(Math.abs(u.home - sx) / 4)), y0 = u.dy;
  for (let i = 1; i <= n; i++) { u.x = Math.round(sx + (u.home - sx) * i / n); u.dy = Math.round(y0 * (1 - i / n)); u.pose = 'fly' + (((T >> 2) & 3) + 1); await frame(); }
  u.x = u.home; u.dy = 0; u.pose = 'idle';
}
// 竜：足踏みしながら後ずさりで戻る
async function dragonBack(u) { await backTo(u, u.home, 2); u.pose = 'idle'; }
async function laguzEnd(a, d, back) {
  if (d.hp <= 0) {
    for (let i = 0; i < 40; i++) {
      d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40;
      koBubbles(d, i);
      await frame();
    }
    d.alpha = 0;
  }
  const ret = d.hp > 0 ? (async () => { d.pose = 'idle'; await wait(6); await moveTo(d, d.home, 2, false); })() : null;
  await back(a);
  if (ret) await ret;
  a.front = false;
  await wait(12);
}
function feathers(x, y, n, spread = 10) {
  for (let i = 0; i < n; i++) addPx(x + (Math.random() * 2 - 1) * spread, y + (Math.random() * 2 - 1) * spread * 0.6, 30 + (Math.random() * 20 | 0), FEATHER, (Math.random() - 0.5) * 1.2, 0.2 + Math.random() * 0.4, 2);
}
// 竜のブレス：口から相手へ炎の帯を吐く（big で太く長く）
async function breath(a, d, n, big) {
  const mx = a.x + a.dir * 35, my = FLOOR + a.dy - 58, tx = d.x, ty = FLOOR - 22;
  for (let i = 0; i < n; i++) {
    const reach = Math.min(1, (i + 1) / 5);       // 炎の先が口から相手へのびていく
    for (let k = 0; k < (big ? 16 : 10); k++) {
      const t = Math.random() * reach;
      const x = mx + (tx - mx) * t, y = my + (ty - my) * t + (Math.random() - 0.5) * (3 + t * (big ? 22 : 10));
      addPx(x, y, 8 + (Math.random() * 8 | 0), HOT, a.dir * 1.2, (Math.random() - 0.5) * 0.6, big ? 4 : 3);
    }
    if (i % 3 === 0) addPx(tx + (Math.random() - 0.5) * 12, ty - Math.random() * 10, 16, HOT, 0, -1, 3);
    await frame();
  }
}
// 通常攻撃（獣の姿）
async function birdAttack(a, d, o) {
  const c = CHARS[a.base];
  await moveTo(a, d.x - a.dir * (c.brange + 24), 4);
  a.pose = 'ready';
  for (let i = 0; i < 8; i++) { a.dy = -Math.round(i * 1.4); await frame(); }
  // 斜め下へ急降下してつかみかかる（カラスはくちばしで突く）
  a.pose = kin(a) === 'crow' ? 'dive' : 'strike';
  const sx = a.x, sy = a.dy, tx = d.x - a.dir * c.brange, n = 6;
  for (let i = 1; i <= n; i++) { a.ghosts.push({ x: a.x, dy: a.dy, a: 0.35, pose: a.pose }); a.x = Math.round(sx + (tx - sx) * i / n); a.dy = Math.round(sy * (1 - i / n)); await frame(); }
  if (kin(a) === 'crow') { a.pose = 'peck'; feathers(d.x, FLOOR - 30, 6); spark(d.x, FLOOR - 26, false); }
  else { a.pose = 'strike'; await clawMarks(d.x, FLOOR - 26, a.dir, false); }
  await resolve(a, d, o, d.x, FLOOR - 26);
  if (o.two && d.hp > 0) await birdFollow(a, d, o.two);
  await wait(12);
  await laguzEnd(a, d, birdBack);
}
// 鳥の追撃：いったん舞い上がって宙で向きを整え、もう一度上から襲いかかる
async function birdFollow(a, d, o) {
  const c = CHARS[a.base];
  a.pose = 'dodge';
  for (let i = 0; i < 8; i++) { a.x -= a.dir * 2; a.dy -= 2; await frame(); }
  a.pose = 'ready'; await wait(5);
  a.pose = kin(a) === 'crow' ? 'dive' : 'strike';
  const sx = a.x, sy = a.dy, tx = d.x - a.dir * c.brange, n = 5;
  for (let i = 1; i <= n; i++) { a.ghosts.push({ x: a.x, dy: a.dy, a: 0.35, pose: a.pose }); a.x = Math.round(sx + (tx - sx) * i / n); a.dy = Math.round(sy * (1 - i / n)); await frame(); }
  if (kin(a) === 'crow') { a.pose = 'peck'; feathers(d.x, FLOOR - 30, 6); spark(d.x, FLOOR - 26, false); }
  else { a.pose = 'strike'; clawMarks(d.x, FLOOR - 28, a.dir, false, true); }
  await wait(2);
  await resolve(a, d, o, d.x, FLOOR - 28);
}
async function dragonAttack(a, d, o) {
  const c = CHARS[a.base];
  await moveTo(a, d.x - a.dir * c.brange, 2);
  a.pose = 'crouch';                          // 息を吸い込む（口に火の粉が集まる）
  for (let i = 0; i < 16; i++) { if (i % 2 === 0) addPx(a.x + a.dir * (34 + Math.random() * 10), FLOOR + a.dy - 52 + (Math.random() - 0.5) * 10, 10, HOT, -a.dir * 0.8, 0, 1); await frame(); }
  a.pose = 'bite';
  await breath(a, d, 14, false);
  await resolve(a, d, o, d.x, FLOOR - 24);
  if (o.two && d.hp > 0) await dragonFollow(a, d, o.two);
  await wait(14);
  await laguzEnd(a, d, dragonBack);
}
// 竜の追撃：首を引いてから、火の玉を吐きつけて爆発させる
async function dragonFollow(a, d, o) {
  a.pose = 'roar'; await wait(10);
  a.pose = 'bite';
  const x0 = a.x + a.dir * 35, y0 = FLOOR + a.dy - 58;
  let x = x0;
  while ((d.x - x) * a.dir > 0) {
    x += a.dir * 6;
    const y = y0 + (FLOOR - 24 - y0) * Math.min(1, (x - x0) / (d.x - x0));   // 口から相手へ斜めに落ちる
    for (let k = 0; k < 6; k++) addPx(x + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 6, 8, HOT, -a.dir * 0.6, 0, 2);
    await frame();
  }
  for (let k = 0; k < 20; k++) { const g = k / 20 * Math.PI * 2; addPx(d.x, FLOOR - 24, 18, HOT, Math.cos(g) * 1.8, Math.sin(g) * 1.4, 2); }
  shake = Math.max(shake, 6); shakeAmp = 2;
  await resolve(a, d, o, d.x, FLOOR - 24);
}
// 必殺
async function hawkCrit(a, d, o) {
  // タカ「烈風の鉤爪」：空高く舞い上がって見えなくなり → 風をまとって3度すれちがいざまに切り裂く → 真上から急降下して鉤爪を突き立てる
  const c = CHARS[a.base];
  await moveTo(a, d.x - a.dir * 70, 4);
  a.pose = 'ready'; a.glow = 90; darkTarget = 0.65;
  await cutIn(a, 'roar');
  a.pose = 'soar';
  for (let i = 0; i < 18; i++) { a.dy -= 6; a.x += a.dir; if (i % 2 === 0) addPx(a.x, FLOOR + a.dy - 10, 14, COOL, 0, 1, 1); await frame(); }
  const dir0 = a.dir;
  for (let p = 0; p < 3; p++) {
    a.pose = 'dive';
    const sx = d.x - a.dir * 90, ex = d.x + a.dir * 90, n = 10;
    for (let i = 0; i <= n; i++) {
      a.ghosts.push({ x: a.x, dy: a.dy, a: 0.45, pose: 'dive' });
      a.x = Math.round(sx + (ex - sx) * i / n); a.dy = -Math.round(Math.abs(i - n / 2) * 7) - 4;
      for (let k = 0; k < 3; k++) addPx(a.x - a.dir * (14 + k * 6), FLOOR + a.dy - 34 + k, 10, COOL, -a.dir * 1.5, 0, 1);
      if (i === n / 2) { clawMarks(d.x, FLOOR - 24 - p * 3, a.dir, false, p % 2 === 1); d.pose = 'hurt'; d.flash = 4; spark(d.x, FLOOR - 26, false); }
      await frame();
    }
    a.dir = -a.dir;
  }
  a.dir = dir0;
  // 真上から急降下
  a.x = d.x - a.dir * c.brange; a.dy = -100; a.pose = 'strike';
  for (let i = 1; i <= 8; i++) { a.ghosts.push({ x: a.x, dy: a.dy, a: 0.45, pose: 'strike' }); a.dy = Math.round(-100 * (1 - i / 8)); await frame(); }
  clawMarks(d.x, FLOOR - 26, a.dir, true);
  dust(d.x, 14, 1.6); shake = Math.max(shake, 8);
  await resolve(a, d, o, d.x, FLOOR - 26);
  darkTarget = 0;
  await wait(20);
  await laguzEnd(a, d, birdBack);
}
async function crowCrit(a, d, o) {
  // カラス「黒羽の嵐」：大きくはばたいて黒い羽の嵐を起こし、相手を包む → 嵐の中を一直線に突き抜けてくちばしで貫く
  const c = CHARS[a.base];
  await moveTo(a, d.x - a.dir * 70, 4);
  a.pose = 'ready'; a.glow = 90; darkTarget = 0.7;
  await cutIn(a, 'roar');
  for (let i = 0; i < 44; i++) {
    a.pose = 'fly' + (((i >> 1) & 3) + 1);
    const g = i * 0.5;
    for (let k = 0; k < 3; k++) {
      const r = 22 - (i % 11);
      addPx(d.x + Math.cos(g + k * 2.1) * r, FLOOR - 24 + Math.sin(g + k * 2.1) * r * 0.7, 18, FEATHER, -Math.sin(g + k * 2.1) * 1.2, Math.cos(g + k * 2.1) * 0.8, 2);
    }
    if (i % 8 === 0) { d.pose = 'hurt'; d.flash = 3; }
    await frame();
  }
  a.pose = 'dive';
  const sx = a.x, tx = d.x - a.dir * c.brange, n = 6;
  for (let i = 1; i <= n; i++) { a.ghosts.push({ x: a.x, dy: a.dy, a: 0.5, pose: 'dive' }); a.x = Math.round(sx + (tx - sx) * i / n); await frame(); }
  a.pose = 'peck';
  feathers(d.x, FLOOR - 28, 24, 18);
  for (let k = 0; k < 16; k++) addPx(d.x + a.dir * k * 2, FLOOR - 28 + (Math.random() - 0.5) * 4, 14, ['#ffffff', '#ff8080', '#c02020', '#600010'], a.dir * 1.5, 0, 2);
  await resolve(a, d, o, d.x, FLOOR - 26);
  darkTarget = 0;
  await wait(20);
  await laguzEnd(a, d, birdBack);
}
async function dragonCrit(a, d, o) {
  // 赤竜「紅蓮の咆哮」：天へほえて熱をため（足元から火の粉が立ちのぼる）→ 太い炎の奔流を吐き → 相手の足元から火柱が噴き上がる
  const c = CHARS[a.base];
  await moveTo(a, d.x - a.dir * c.brange, 2);
  a.pose = 'crouch'; a.glow = 90; darkTarget = 0.7;
  await cutIn(a, 'roar');
  a.pose = 'roar';
  for (let i = 0; i < 34; i++) {
    for (let k = 0; k < 2; k++) addPx(a.x + (Math.random() - 0.5) * 70, FLOOR - Math.random() * 6, 24, HOT, 0, -1.2 - Math.random(), 2);
    if (i % 8 === 0) { shake = Math.max(shake, 5); shakeAmp = 2; }
    await frame();
  }
  a.pose = 'bite'; flashA = 0.4;
  await breath(a, d, 30, true);
  // 火柱
  for (let i = 0; i < 18; i++) {
    for (let k = 0; k < 5; k++) addPx(d.x + (Math.random() - 0.5) * 16, FLOOR - Math.random() * 6, 20, HOT, (Math.random() - 0.5) * 0.6, -2.5 - Math.random() * 2, 3);
    await frame();
  }
  rocks(d.x, 16); shake = 16; shakeAmp = 3;
  await resolve(a, d, o, d.x, FLOOR - 24);
  darkTarget = 0;
  await wait(22);
  await laguzEnd(a, d, dragonBack);
}

/* ===== 奥義（全クラス共通の演出） =====
   クラスの「攻撃（命中）」の動きをそのまま使い、当たる瞬間（resolve）と前後に共通の演出を重ねる。
   クラスごとの作り直しはいらない。背景はアリーナ全体に重ねる（v5 と同じ考え方） */
let ougiBg = null;
const OUGI = {
  meteor: { name: '流星', col: '#40c060', tcol: '#a0ffb0', band: '#1e5a30' },
  luna:   { name: '月光', col: '#4a78e0', tcol: '#b8d8ff', band: '#1e2e70' },
  sol:    { name: '太陽', col: '#e0b020', tcol: '#ffe070', band: '#6a4a10' },
  aether: { name: '天空', col: '#c8a0ff', tcol: '#eee0ff', band: '#3a2a70' },
  lethal: { name: '瞬殺', col: '#e03040', tcol: '#ffb0b8', band: '#3a0a10', bg: '#000000' },
  sunray: { name: '陽光', col: '#ff9a30', tcol: '#ffd8a0', band: '#6a3010' },
  quake:  { name: '鳴動', col: '#b08050', tcol: '#f0d0a0', band: '#4a3020' },
  impact: { name: '衝撃', col: '#f0e040', tcol: '#fff8b0', band: '#5a5010' },
  earth:  { name: '地の祝福', col: '#60b050', tcol: '#d0ffc0', band: '#2a4a1e', self: true },
  sky:    { name: '空の祝福', col: '#60c8f0', tcol: '#d8f4ff', band: '#1e4a6a', self: true },
  roar:   { name: '咆哮', col: '#d84a30', tcol: '#ffc0a8', band: '#5a1a10', self: true },
  snipe:  { name: '狙撃', col: '#a0d8ff', tcol: '#e0f4ff', band: '#1a3a5a' },
};
const OUGI_ORDER = ['meteor', 'luna', 'sol', 'aether', 'lethal', 'sunray', 'quake', 'impact', 'snipe', 'roar', 'earth', 'sky'];
const MOON = ['#ffffff', '#e0f0ff', '#a8ccff', '#5a88e8', '#2a48a8'];
const SUN = ['#ffffff', '#fff6a0', '#ffd040', '#e0a000'];
const LEAF = ['#ffffff', '#c8ffc8', '#60d880', '#30a050'];
const STAR = ['#ffffff', '#c8ffd0', '#70e090', '#30a050'];
const ZAP = ['#ffffff', '#fffab0', '#f0e040', '#b0a010'];
const SKY = ['#ffffff', '#d8f4ff', '#8ad8ff', '#3a98d8'];
const SOIL = ['#f0dca0', '#c8a060', '#8a6438', '#5a3e20'];
const midY = u => FLOOR + u.dy + (u.land || 0) - 20;   // 体のまん中の高さ（飛んでいれば上）

// アリーナ全体に重ねる背景
function drawOugiBg() {
  const t = ougiBg.t, k = ougiBg.k;
  const veil = (c) => { ctx.fillStyle = c; ctx.fillRect(0, 0, cv.width, VH() * S); };
  const disc = (mx, my, r, inner, edge) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) R(mx + x, my + y, 1, 1, x * x + y * y > (r - 2) * (r - 2) ? edge : inner); };
  const rays = (mx, my, n, len, col, spin) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + t / spin; for (let q = 12; q < len; q++) R(mx + Math.cos(a) * q, my + Math.sin(a) * q, 1, 1, `rgba(${col},${0.45 - q / (len * 2.2)})`); } };
  if (k === 'meteor') {          // 緑の星が降りそそぐ
    for (let i = 0; i < 22; i++) {
      const x = ((i * 47 + t * 3) % (W + 40)) - 20, y = ((i * 29 + t * 4) % 130) - 10;
      for (let q = 1; q < 7; q++) R(x - q, y - q, 1, 1, `rgba(120,255,150,${0.5 - q * 0.07})`);
      R(x - 1, y, 3, 1, '#c8ffd0'); R(x, y - 1, 1, 3, '#c8ffd0'); R(x, y, 1, 1, '#ffffff');
    }
  } else if (k === 'luna' || (k === 'aether' && ougiBg.phase === 2)) {   // 青い月とさしこむ光
    veil('rgba(20,40,120,0.35)');
    const mx = 128, my = 26, r = 13;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      if (x * x + y * y > r * r) continue;
      const cres = (x + 5) * (x + 5) + (y - 2) * (y - 2) < (r - 2) * (r - 2);
      R(mx + x, my + y, 1, 1, cres ? 'rgba(160,200,255,0.25)' : (x * x + y * y > (r - 1) * (r - 1) ? '#a8d0ff' : '#e8f4ff'));
    }
    for (let i = 0; i < 6; i++) { const x = 40 + i * 36 + Math.round(Math.sin((t + i * 9) / 10) * 4); ctx.fillStyle = `rgba(150,200,255,${0.10 + 0.05 * Math.sin((t + i * 7) / 6)})`; ctx.fillRect(x * S, 0, 10 * S, VH() * S); }
  } else if (k === 'sol' || k === 'aether') {   // 黄色い太陽と回る光（天空は太陽 → 月光）
    veil(k === 'aether' ? 'rgba(70,40,120,0.30)' : 'rgba(120,80,10,0.25)');
    rays(128, 26, 12, 60, '255,220,100', 30);
    disc(128, 26, 10, '#fff2a0', '#ffc030');
  } else if (k === 'lethal') {   // 赤黒い空と、横に走る一本の線
    veil('rgba(40,0,6,0.55)');
    for (let i = 0; i < 10; i++) R(((i * 61 + t * 14) % (W + 60)) - 30, 10 + i * 11, 30 + (i % 3) * 12, 1, 'rgba(255,60,70,0.45)');
  } else if (k === 'sunray') {   // 夕日色の空と、上から降りる光の柱
    veil('rgba(140,60,10,0.28)');
    rays(128, 14, 16, 70, '255,170,80', 40);
    disc(128, 14, 8, '#fff0c0', '#ff9a30');
  } else if (k === 'quake') {    // 地面がうなり、砂が舞い上がる
    veil('rgba(70,40,10,0.30)');
    for (let i = 0; i < 26; i++) R((i * 37 + (t * (i % 3 + 1))) % W, 118 - ((i * 13 + t * 2) % 60), 2, 1, 'rgba(220,180,120,0.55)');
  } else if (k === 'impact') {   // 黄色い稲光が走る
    veil('rgba(60,60,0,0.25)');
    if ((t >> 2) % 3 === 0) { let x = 40 + ((t * 53) % 170), y = 0; while (y < 100) { const nx = x + ((y * 7 + t) % 9) - 4; for (let q = 0; q < 6; q++) R(x + (nx - x) * q / 6, y + q, 1, 1, '#fff8b0'); x = nx; y += 6; } }
  } else if (k === 'snipe') {    // 暗くして、遠くまで見通す照準の線
    veil('rgba(0,20,40,0.40)');
    for (let y = 8; y < 118; y += 6) R(0, y, W, 1, 'rgba(160,216,255,0.08)');
  } else if (k === 'roar') {     // 赤い空気が震える
    veil('rgba(90,10,0,0.30)');
    for (let i = 0; i < 4; i++) { const r = ((t * 2 + i * 22) % 90); ctx.strokeStyle = `rgba(255,120,80,${0.4 - r / 240})`; ctx.lineWidth = S; ctx.beginPath(); ctx.arc(ougiBg.x * S, (ougiBg.y) * S, r * S, 0, Math.PI * 2); ctx.stroke(); }
  } else if (k === 'earth') {    // 地面から緑の光
    veil('rgba(20,60,10,0.30)');
    for (let i = 0; i < 14; i++) R((i * 41 + 7) % W, 118 - ((t * 1.5 + i * 17) % 110), 1, 3, 'rgba(150,240,120,0.45)');
  } else if (k === 'sky') {      // 空が明るく開け、光の羽が舞う
    veil('rgba(120,200,255,0.25)');
    for (let i = 0; i < 6; i++) { const x = 30 + i * 40; ctx.fillStyle = 'rgba(220,245,255,0.12)'; ctx.fillRect(x * S, 0, 12 * S, VH() * S); }
    for (let i = 0; i < 12; i++) { const x = (i * 43 + Math.sin((t + i * 10) / 12) * 8) % W, y = ((i * 23 + t) % 120); R(x, y, 2, 1, '#ffffff'); R(x + 1, y + 1, 1, 1, '#c8ecff'); }
  }
}

// 1回分の当たり（クラスの resolve をそのまま使う）。col は数字の色
async function hit1(a, d, o, impX, impY, extra = {}) {
  if (d.hp <= 0) return 0;
  const before = d.hp;
  await resolve0(a, d, Object.assign({}, o, { ougi: null }, extra), impX, impY);
  return before - d.hp;
}
// 攻撃した側が、ためのポーズと当てるポーズを素早く行き来する（流星・天空の2撃目）
async function reStrike(a, n = 2) {
  const hitPose = a.pose, prep = a.prevPose && a.prevPose !== hitPose ? a.prevPose : 'idle';
  a.ghosts.push({ x: a.x, dy: a.dy, a: 0.5, pose: hitPose });
  a.pose = prep; await wait(n);
  a.pose = hitPose;
}
// 攻撃した側の前から相手へ光の線（近くても遠くても同じに見える）
function streak(a, d, cols, y0, y1) {
  const x0 = a.x + a.dir * 10, x1 = d.x;
  const n = Math.max(4, Math.abs(x1 - x0));
  for (let i = 0; i <= n; i += 1) addPx(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 6 + ((i * 3) % 5), cols);
}
function crescent(x, y, dir, r, cols) {
  for (let s = -70; s <= 70; s += 4) { const t = s * Math.PI / 180; for (let w = 0; w < 3; w++) addPx(x + dir * Math.cos(t) * (r - w * 2) - dir * 6, y + Math.sin(t) * (r - w * 2), 14 + w * 2, cols, dir * 0.6, 0, w === 0 ? 2 : 1); }
}
function ring(x, y, r, cols, n = 24, out = 1) {
  for (let i = 0; i < n; i++) { const g = i / n * Math.PI * 2; addPx(x + Math.cos(g) * r, y + Math.sin(g) * r * 1.1, 18, cols, Math.cos(g) * out, Math.sin(g) * out, 2); }
}
function healUp(u, n, cols = LEAF) {
  ring(u.x, midY(u), 14, SUN, 24, -0.6);
  for (let i = 0; i < 10; i++) addPx(u.x + (Math.random() * 20 - 10), FLOOR + u.dy - 4 - Math.random() * 20, 26, cols, 0, -0.9, 1);
  if (u.healQ) { n = u.healQ.length ? u.healQ.shift() : 0; if (!n) return; }
  u.hp = Math.min(u.max, u.hp + n); u.disp = u.hp;
  popText('+' + n, u.x, FLOOR + u.dy - 44, '#70f090', 13);
}

// v2.1.6:瞬殺の演出(赤い背景・黒いシルエット・「瞬殺」の文字・黒い血しぶき)。null でなければ演出中
let lethalFx = null;
const SIL = '#000000';
const BLOOD = ['#000000', '#08000a', '#140006', '#000000'];
function drawLethalBg() {
  const h = VH() * S, k = Math.min(1, lethalFx.t / 6);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, `rgba(90,0,8,${k})`); g.addColorStop(0.55, `rgba(214,16,30,${k})`); g.addColorStop(1, `rgba(120,0,10,${k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, h);
  // 横に走る細い光
  for (let i = 0; i < 8; i++) R(((i * 67 + lethalFx.t * 9) % (W + 60)) - 30, 8 + i * 13, 26 + (i % 3) * 14, 1, `rgba(255,190,190,${0.35 * k})`);
}
function drawLethalWord() {
  const t = lethalFx.word, sc = t < 6 ? 2.2 - t * 0.2 : 1;   // 大きく出て、すっと縮んで止まる
  const a = Math.min(1, t / 3) * (t > 44 ? Math.max(0, (56 - t) / 12) : 1);
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = `bold ${Math.round(40 * sc) * S}px "Hiragino Mincho ProN","Yu Mincho","MS Mincho",serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const x = W / 2 * S, y = 28 * S; // ダメージの数字(相手の頭の上)と重ならない高さ
  ctx.lineWidth = S * 4; ctx.strokeStyle = '#000000'; ctx.strokeText('瞬殺', x, y);
  ctx.fillStyle = '#ffffff'; ctx.fillText('瞬殺', x, y);
  ctx.restore();
}
// 黒い血しぶき:当たったところから、攻撃した向きへ扇のように飛び散り、落ちて地面に黒いしみ
function blackBlood(a, d, ix, iy) {
  const dir = a.x < d.x ? 1 : -1;
  for (let i = 0; i < 150; i++) {
    const ang = -1.1 + Math.random() * 1.6, sp = 1.5 + Math.random() * 4.5;   // 上向き〜少し下向きの扇
    const vx = dir * Math.cos(ang) * sp, vy = Math.sin(ang) * sp - 0.8;
    const r = Math.random();
    addPx(ix + (Math.random() * 6 - 3), iy + (Math.random() * 10 - 5), 40 + (Math.random() * 30 | 0), BLOOD, vx, vy, r < 0.25 ? 4 : r < 0.6 ? 3 : 2, 0.13);
  }
  // 細い筋(はね)
  for (let k = 0; k < 7; k++) {
    const ang = -0.8 + Math.random() * 1.2, len = 10 + Math.random() * 16;
    for (let q = 0; q < len; q++) addPx(ix + dir * Math.cos(ang) * q, iy + Math.sin(ang) * q, 12 + (q / 2 | 0), BLOOD, dir * 0.3, 0.1, 1, 0.05);
  }
  // 地面のしみ
  const px = [];
  for (let i = 0; i < 70; i++) {
    const x = Math.round(d.x + dir * (Math.random() * 40 - 6)), y = FLOOR + (Math.random() * 4 | 0) - 1;
    px.push([x, y, '#000000']); if (Math.random() < 0.5) px.push([x + 1, y, '#0a0004']);
  }
  marks.push({ k: 'blood', px, life: 150 });
}

// 当たる瞬間の演出（奥義ごと）。o.dmg が1撃のダメージ
const OUGI_HIT = {
  // 流星：半分のダメージで5回。たたたん → 4撃目 → 5撃目は大きく
  async meteor(a, d, o, ix, iy) {
    const h = Math.max(1, Math.round(o.dmg / 2));
    for (let n = 0; n < 5 && d.hp > 0; n++) {
      if (n) await reStrike(a, n < 3 ? 2 : 4);
      streak(a, d, STAR, midY(a), iy);
      for (let q = 0; q < 6; q++) addPx(ix + (Math.random() * 10 - 5), iy + (Math.random() * 10 - 5), 10, STAR, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2);
      await hit1(a, d, o, ix, iy, { dmg: h, numDx: [0, -8, 8, -4, 4][n], numDy: -n * 4, numCol: '#a0ffb0', kb: n === 4 ? 6 : 1, shake: n === 4 ? 12 : 4 });
      await wait(n === 3 ? 6 : 2);
    }
  },
  // 月光：青い三日月の一撃（守備を無視 → 少し大きいダメージ）
  async luna(a, d, o, ix, iy) {
    crescent(d.x, iy, a.dir, 16, MOON); flashA = 0.5;
    await hit1(a, d, o, ix, iy, { dmg: Math.round(o.dmg * 1.6), numCol: '#b8d8ff', kb: 6, shake: 16, amp: 3 });
  },
  // 太陽：当てたぶん回復
  async sol(a, d, o, ix, iy) {
    ring(ix, iy, 10, SUN, 18, 1.2);
    const got = await hit1(a, d, o, ix, iy, { numCol: '#ffe070' });
    await wait(6);
    for (let i = 0; i < 16; i++) addPx(d.x + (a.x - d.x) * i / 16, iy - Math.sin(i / 16 * Math.PI) * 14, 16 + i, SUN);   // 光が自分へ戻る
    await wait(10);
    if (got) healUp(a, got);
    await wait(16);
  },
  // 天空：太陽の一撃 → 背景が月に変わって月光の一撃
  async aether(a, d, o, ix, iy) {
    ring(ix, iy, 10, SUN, 18, 1.2);
    const got = await hit1(a, d, o, ix, iy, { numCol: '#ffe070' });
    if (got) { await wait(6); healUp(a, got); }
    await wait(14);
    if (d.hp > 0) {
      ougiBg.phase = 2; flashA = 0.6;
      await reStrike(a, 6);
      crescent(d.x, iy, a.dir, 16, MOON);
      await hit1(a, d, o, ix, iy, { dmg: Math.round(o.dmg * 1.6), numCol: '#b8d8ff', kb: 6, shake: 16, amp: 3 });
    }
    await wait(10);
  },
  // 瞬殺：時が止まったように静まり → 一本の赤い線 → 一撃で倒れる
  // v2.1.6:背景が赤くなり、キャラは黒いシルエットに。「瞬殺」の文字が出た瞬間に黒い血しぶき(ガトー指示)
  async lethal(a, d, o, ix, iy) {
    darkTarget = 0.85; await wait(12);
    lethalFx = { t: 0, word: 0 };
    flashA = 0.9; await wait(14);
    for (let x = -40; x <= 40; x++) addPx(d.x + x, iy - x * 0.25, 18 + Math.abs(x) % 4, ['#ffffff', '#ffe0e0', '#200006', '#000000']);
    await wait(8);
    await hit1(a, d, o, ix, iy, { dmg: d.hp, numCol: '#ffffff', kb: 8, shake: 20, amp: 3 });
    lethalFx.word = 1;
    blackBlood(a, d, ix, iy);
    await wait(56);
    lethalFx = null;
    flashA = 0.5;
    darkTarget = 0.55;
  },
  // 陽光：空から光の柱が相手に落ち、半分を回復
  async sunray(a, d, o, ix, iy) {
    for (let i = 0; i < 14; i++) { for (let k = 0; k < 6; k++) addPx(d.x + (Math.random() * 10 - 5), i * 8 - 10 + Math.random() * 8, 12, ORANGE, 0, 2.5); await frame(); }
    const got = await hit1(a, d, o, ix, iy, { dmg: Math.round(o.dmg * 1.4), numCol: '#ffc080', shake: 10 });
    await wait(10);
    if (got) healUp(a, Math.max(1, Math.round(got / 2)), ORANGE);
    await wait(16);
  },
  // 鳴動：地面が割れて揺れ、体格の分だけ重い一撃
  async quake(a, d, o, ix, iy) {
    shake = 20; shakeAmp = 2;
    for (let x = Math.min(a.x, d.x); x <= Math.max(a.x, d.x); x += 3) addPx(x, FLOOR + 1, 20, SOIL, 0, -1.2 - Math.random(), 2, 0.12);
    rocks(d.x, 14);
    await wait(6);
    await hit1(a, d, o, ix, iy, { dmg: Math.round(o.dmg * 1.5), numCol: '#f0d0a0', kb: 5, shake: 18, amp: 3 });
  },
  // 衝撃：雷のような輪 → 当たると「麻痺」
  async impact(a, d, o, ix, iy) {
    ring(ix, iy, 6, ZAP, 28, 2.2); flashA = 0.4;
    await hit1(a, d, o, ix, iy, { dmg: Math.round(o.dmg * 1.4), numCol: '#fff8b0', kb: 4, shake: 12, amp: 2 });
    if (d.hp > 0) {
      for (let i = 0; i < 24; i++) { if (i % 2 === 0) for (let k = 0; k < 4; k++) addPx(d.x + (Math.random() * 18 - 9), midY(d) + (Math.random() * 30 - 15), 6, ZAP); d.flash = i % 4 < 2 ? 2 : 0; await frame(); }
      popText('麻痺', d.x, FLOOR + d.dy - 56, '#fff060', 10);
    }
  },
  // 狙撃：照準が相手に合い、当たると「眠り」
  async snipe(a, d, o, ix, iy) {
    await hit1(a, d, o, ix, iy, { numCol: '#e0f4ff' });
    if (d.hp > 0) {
      d.sleep = 70;
      popText('眠り', d.x, FLOOR + d.dy - 56, '#c8d8ff', 10);
      await wait(30);
    }
  },
};

// 攻撃の前の演出（ため・照準など）
const OUGI_PRE = {
  luna: async (a) => {   // 青い光が集まる
    for (let i = 0; i < 24; i++) { const g = Math.random() * Math.PI * 2, r = 20 + Math.random() * 10; addPx(a.x + Math.cos(g) * r, midY(a) - 6 + Math.sin(g) * r, 12, MOON, -Math.cos(g) * r / 11, -Math.sin(g) * r / 11, 1); await frame(); }
  },
  snipe: async (a, d) => {  // 相手に照準の十字が縮んでいく
    for (let i = 0; i < 30; i++) {
      const r = Math.max(5, 26 - i), y = midY(d);
      for (let q = -r; q <= r; q += 2) { addPx(d.x + q, y - r, 2, ['#c8ecff']); addPx(d.x + q, y + r, 2, ['#c8ecff']); addPx(d.x - r, y + q, 2, ['#c8ecff']); addPx(d.x + r, y + q, 2, ['#c8ecff']); }
      for (let q = -4; q <= 4; q++) { addPx(d.x + q, y, 2, ['#ff6070']); addPx(d.x, y + q, 2, ['#ff6070']); }
      await frame();
    }
  },
  quake: async (a) => { for (let i = 0; i < 16; i++) { shake = 3; shakeAmp = 1; if (i % 2 === 0) dust(a.x, 2, 10); await frame(); } },
  impact: async (a) => { for (let i = 0; i < 16; i++) { if (i % 2 === 0) addPx(a.x + (Math.random() * 20 - 10), midY(a) + (Math.random() * 30 - 15), 8, ZAP, 0, 0, 1); await frame(); } },
};

// その場で働く奥義（攻撃しない）
const OUGI_SELF = {
  // 咆哮：ほえて、相手の力・魔力・速さを下げる
  async roar(a, d) {
    a.pose = a.beast && a.kind !== a.base ? 'roar' : 'crouch';
    ougiBg.x = a.x; ougiBg.y = midY(a) - 6;
    for (let i = 0; i < 30; i++) { if (i % 6 === 0) { ring(a.x + a.dir * 6, midY(a) - 6, 6, ['#ffffff', '#ffc0a8', '#ff7050', '#c03020'], 26, 2.4); shake = 4; shakeAmp = 1; } await frame(); }
    d.pose = 'hurt'; d.flash = 8;
    ['力 -3', '魔力 -3', '速さ -3'].forEach((s, i) => setTimeoutFrames(i * 8, () => popText(s, d.x, FLOOR + d.dy - 48 + i * 10, '#ff9080', 8)));
    for (let i = 0; i < 24; i++) { if (i % 3 === 0) addPx(d.x + (Math.random() * 16 - 8), midY(d) - 16, 20, ['#ff9080', '#e04030', '#801810'], 0, 1.2, 1); await frame(); }
    await wait(20); a.pose = 'idle'; d.pose = 'idle';
  },
  // 地の祝福：足元から緑の光が立ちのぼり、下がった能力が戻る
  async earth(a) {
    for (let i = 0; i < 40; i++) { for (let k = 0; k < 2; k++) addPx(a.x + (Math.random() * 24 - 12), FLOOR - 1, 24, LEAF, 0, -1.2 - Math.random(), 1); if (i % 10 === 0) ring(a.x, FLOOR - 2, 12, LEAF, 18, 0.8); await frame(); }
    a.glow = 0; popText('能力が元に戻った', a.x, FLOOR + a.dy - 48, '#b8ffb0', 7);
    await wait(30);
  },
  // 空の祝福：空から光の羽が降り、HPを20%回復
  async sky(a) {
    for (let i = 0; i < 36; i++) { if (i % 2 === 0) addPx(a.x + (Math.random() * 30 - 15), FLOOR + a.dy - 70, 30, SKY, (Math.random() - 0.5) * 0.4, 1.3, 2); await frame(); }
    a.hp = Math.max(1, a.hp - 0);
    healUp(a, Math.max(1, Math.ceil(a.max * 0.2)), SKY);
    await wait(36);
  },
};
const frameTimers = [];
function setTimeoutFrames(n, f) { frameTimers.push({ n, f }); }

/* ===== v32見本(2回目):奥義「陽光」の前後の体の動き(魔道士 男女・クレリック・神官) =====
   ガトー指示:当たる演出は今の陽光のまま、攻撃は手持ちの魔法。体の動きだけ変える。
   本を掲げる → 足元に金色の魔法陣 → 空の太陽から光が本へ流れ込む → 手持ちの魔法を放つ(当たる瞬間は今の陽光) */
const SUNC = ['#ffffff', '#fff6c8', '#ffd870', '#ffa040', '#e06018'];
const SUN_CIRCLE = ['#ffffff', '#ffd040', '#e07a18'];
// 太陽(背景のまん中の上)から本へ光が流れ込む。足元からも光の粒が立ちのぼる
async function sunGather(a, n, at) {
  for (let i = 0; i < n; i++) {
    const [bx, by] = at();
    if (i % 2 === 0) { const sx = 128 + Math.random() * 10 - 5, sy = 16 + Math.random() * 6, m = 16; addPx(sx, sy, m, SUNC, (bx - sx) / m, (by - sy) / m, 1); }
    if (i % 3 === 0) addPx(a.x + Math.random() * 26 - 13, FLOOR, 22, SUNC, 0, -0.9, 1);
    await frame();
  }
}
const SUNRAY_STYLE = {
  async pre(a, d, o) {
    const neo = MAGE_NEW_ON && SPR[a.kind].frames.m_open;
    a.glow = 160;
    if (neo && a.base === 'mage') {
      // すっと進んで本を開く → 本が手を離れて頭上へ昇る → 両手を広げ、足元に金色の魔法陣 → 太陽の光が本へ流れ込む → 本が手に戻る
      a.pose = 'm_open'; for (let i = 0; i < 10; i++) { a.x += a.dir; await frame(); }
      for (const p of ['m_flip1', 'm_flip2', 'm_open']) { a.pose = p; await wait(4); }
      a.pose = 'm_release'; a.fbook = { dx: 11, dy: -26, open: true, flip: true };
      await bookTo(a, 7, -58, 20);
      a.pose = 'm_spread'; a.mcircle = { t: 0, r: 22, cols: SUN_CIRCLE };
      await sunGather(a, 36, () => [a.x + a.dir * 7, FLOOR + a.dy - 58]);
      ring(a.x + a.dir * 7, FLOOR - 58, 6, SUNC, 16, 1);
      await bookTo(a, 7, -40, 10);
      a.fbook = null; a.pose = 'm_catch'; await wait(6);
      a.mCast = 'm_point'; a.castAt = [19, -23]; a.mRaise = 'm_pointup'; a.castAtUp = [15, -34];
      return;
    }
    if (neo && a.base === 'mage_m') {
      // 本が浮かんで頭上へ → 体ごと浮き、足元に金色の魔法陣 → 太陽の光が本へ → 目が光る → 本が胸の前へ降りる
      a.pose = 'm_offer'; await wait(8);
      a.fbook = { dx: 13, dy: -21, open: false }; a.pose = 'm_hover'; await bookTo(a, 16, -27, 10);
      a.fbook.open = true; a.fbook.flip = true;
      await bookTo(a, 8, -54, 14);
      a.pose = 'm_levit'; a.mcircle = { t: 0, r: 24, cols: SUN_CIRCLE };
      let i = 0;
      await sunGather(a, 36, () => { a.dy = -Math.min(5, Math.round(i++ / 4)); return [a.x + a.dir * 8, FLOOR + a.dy - 54]; });
      a.pose = 'm_levit_g'; ring(a.x + a.dir * 8, FLOOR + a.dy - 54, 6, SUNC, 16, 1); await wait(10);
      await bookTo(a, 16, -27, 10);
      a.mCast = 'm_reach_g'; a.castAt = [16, -27]; a.mRaise = 'm_reachup_g'; a.castAtUp = [16, -27];
      return;
    }
    // クレリック・神官(と今までの魔道士):一歩出て本を掲げる → 足元に金色の魔法陣 → 太陽の光が本へ
    await moveTo(a, a.x + a.dir * 10, 2);
    a.pose = 'raise'; a.mcircle = { t: 0, r: 20, cols: SUN_CIRCLE };
    await sunGather(a, 36, () => [a.x + a.dir * 6, FLOOR + a.dy - 46]);
    ring(a.x + a.dir * 6, FLOOR - 46, 6, SUNC, 16, 1);
    await wait(6);
  },
  async post(a, d, o) {
    a.mcircle = null;
    if (MAGE_NEW_ON && MAGE_STYLE[a.base]) return MAGE_STYLE[a.base].post(a, d, o);   // 本を閉じる・ゆっくり降りる(v31と同じ)
    await wait(8);
  },
};
const SUNRAY_KINDS = new Set(['mage', 'mage_m', 'cleric', 'priest']);

async function ougiAct(a, d, k, o = {}) {
  const O = OUGI[k];
  ougiBg = { k, t: 0, phase: 1, x: a.x, y: midY(a) };
  a.glow = 40; darkTarget = 0.55;
  await cutIn(a, a.beast && a.kind !== a.base ? 'roar' : 'idle', { title: O.name, sub: '奥義', color: O.tcol, accent: O.col, band: O.band, bg: O.bg });
  a.glow = 0;
  // v1.9.0:アイクの天空・漆黒の騎士の月光は専用の動き
  const own = k === 'aether' && a.ike && SPR[a.kind].frames.toss ? ikeAether : k === 'luna' && a.kind === 'kuro' ? kuroLuna
    : k === 'meteor' && a.kind === 'shizuka' && SPR[a.kind].frames.cthr45 ? shizukaMeteor
    : k === 'meteor' && (a.kind === 'allen' || a.kind === 'allen_old') && SPR[a.kind].frames.roll1 ? allenMeteor : null;   // 剣士(男)の流星(ガトー指示)   // 女剣士の流星(ガトー指示)
  if (OUGI_SELF[k]) { await OUGI_SELF[k](a, d); }
  else if (own) {
    const oo = Object.assign({ hit: true }, o);
    if (oo.dmg === undefined) oo.dmg = a.st.dmg;
    await own(a, d, oo);
  }
  else {
    if (OUGI_PRE[k]) await OUGI_PRE[k](a, d);
    // v1.8.6:魔法を使うキャラ(魔道士・クレリックなど)の奥義は、装備している魔法の動きで(前はクラスのふだんの動き=ファイアーになっていた)
    const mv = a.move && !isBeast(a) ? moveFor(a.kind, a.wpn, a.move.category) : null;
    const oo = Object.assign({ hit: true, ougi: k }, o);
    if (k === 'sunray' && SUNRAY_ON && SUNRAY_KINDS.has(a.kind)) oo.style = SUNRAY_STYLE;   // v32見本:陽光の前後の体の動き
    if (oo.dmg === undefined) oo.dmg = a.st.dmg;
    const done = mv && mv.kind === 'spell' ? spellAttack(a, d, Object.assign(oo, { sp: mv.key })) : act(a, d, oo);
    // 当たり終えたら背景を消す（帰る動きはクラスのまま）
    await done;
  }
  ougiBg = null; darkTarget = 0;
}

/* ===== 再生 ===== */
function resetUnits() {
  if (typeof projs !== "undefined") projs.length = 0;
  for (const u of Object.values(units)) Object.assign(u, { sleep: 0, kind: u.base, st: Object.assign({}, CHARS[u.base].st), hp: u.max, disp: u.max, hpFast: false, x: u.home, alpha: 1, pose: 'idle', dy: 0, flash: 0, glow: 0, ghosts: [], dir: u === units.s ? 1 : -1, front: false });
}

/* ===== 投げ武器（サンプル8 段階1）=====
   手槍・ショートスピア・スレンドスピア（投げ槍）／手斧・ショートアクス・トマホーク（投げ斧）。
   槍・斧を使うクラスが、離れたまま投げる。槍は刺さって消え（手元に次の槍）、斧は回りながら戻ってきて受け取る。
   コマ：tw_ready（振りかぶり）→ tw_rel（投げた瞬間・手は空）→ tw_empty（手が空）→ 斧は tw_catch（受け取り） */
const THROW_W = {
  // 形と大きさは手に持っている武器と同じ（SPR[キャラ].proj）。武器ごとに色だけ変える。
  // pal = 手持ち・飛ぶ武器の両方の色、fly = 飛ぶ武器だけの色（金具など。体の他の部分と同じ色番号なので手持ちでは変えない）
  // v1.9.7:投げ槍3種はふだんの槍と同じ色(ガトー指示。前は武器ごとに柄・穂先・金具の色を変えていた)
  te_yari:  { name: '手槍', kind: 'lance', pal: {}, fly: {} },
  short_sp: { name: 'ショートスピア', kind: 'lance', pal: {}, fly: {} },
  slend_sp: { name: 'スレンドスピア', kind: 'lance', pal: {}, fly: {} },
  te_ono:   { name: '手斧', kind: 'axe', spin: 0.5, pal: { J: '#9a6434', j: '#5a3818', M: '#eef2f8', A: '#aab2c2', m: '#808898', a: '#50586a' }, fly: { g: '#3a2414' } },
  short_ax: { name: 'ショートアクス', kind: 'axe', spin: 0.55, pal: { J: '#4a3424', j: '#2a1c12', M: '#ffffff', A: '#c8d4e8', m: '#98a8c0', a: '#5a6a88' }, fly: { g: '#1a120a' } },
  tomahawk: { name: 'トマホーク', kind: 'axe', spin: 0.7, trail: true, pal: { J: '#8a2a20', j: '#5a160f', M: '#fff6d0', A: '#e8c860', m: '#b08a30', a: '#6a5018' }, fly: { g: '#e04a3a' } },
};
// 選ぶのは「段」（槍を投げるクラスなら槍、斧なら斧になる）
const THROW_TIER = [['te_yari', 'te_ono'], ['short_sp', 'short_ax'], ['slend_sp', 'tomahawk']];
const THROW_TIER_NAME = ['手槍／手斧', 'ショートスピア／ショートアクス', 'スレンドスピア／トマホーク'];
const projs = [];   // 飛んでいる武器（キャラより手前に、毎コマ描き直す）
const canThrow = u => !!(SPR[u.base] && SPR[u.base].throw);
function throwWeapon(u, tier) { const t = THROW_TIER[tier] || THROW_TIER[0]; return SPR[u.base].throw === 'axe' ? t[1] : t[0]; }
// キャラの胸の高さ（スプライトのいちばん上から足元までの 55%）
const _topCache = {};
function chestY(u) {
  const k = u.kind + ':' + u.pose;
  if (_topCache[u.kind] === undefined) { const sp = SPR[u.kind], g = sp.frames[poseOf(sp, 'idle')]; let t = 0; while (t < g.length && !/[^.]/.test(g[t])) t++; _topCache[u.kind] = sp.foot[1] - t; }
  return FLOOR + u.dy + (u.land || 0) - Math.round(_topCache[u.kind] * 0.55);
}
function handPos(u, pose) {
  const a = (SPR[u.kind].anch || {})[pose] || [12, -26];
  return [u.x + u.dir * a[0], FLOOR + u.dy + a[1]];
}
const OUTLINE = '#16121e';
function drawPxSet(m, alpha = 1) {
  // 点の集まりを、まわりに暗い輪郭をつけて描く（地面や背景の上でも見えるように）
  ctx.globalAlpha = alpha;
  for (const k of m.keys()) { const [x, y] = k.split(',').map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!m.has((x + dx) + ',' + (y + dy))) R(x + dx, y + dy, 1, 1, OUTLINE); }
  for (const [k, c] of m) { const [x, y] = k.split(',').map(Number); R(x, y, 1, 1, c); }
  ctx.globalAlpha = 1;
}
function drawWeaponRot(x, y, u, w, ang) {
  // 手持ちと同じ絵（SPR[u.base].proj、右向き）を、右向きの世界での角度 ang だけ回して (x,y) を中心に描く。左向きのキャラは左右反転
  const g = SPR[u.base].proj, gh = g.length, gw = g[0].length, cx = (gw - 1) / 2, cy = (gh - 1) / 2, dir = u.dir;
  const P = Object.assign({}, SPR[u.base].pal, w.pal, w.fly), m = new Map();
  const r = Math.ceil(Math.hypot(gw, gh) / 2) + 1, c = Math.cos(ang), s = Math.sin(ang);
  for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) {
    const lx = ox * dir, ly = oy;                       // 右向きの世界へ
    const sx = Math.round(cx + lx * c + ly * s), sy = Math.round(cy - lx * s + ly * c);
    if (sx < 0 || sy < 0 || sx >= gw || sy >= gh) continue;
    const ch = g[sy][sx]; if (ch === '.') continue;
    m.set(Math.round(x + ox) + ',' + Math.round(y + oy), P[ch]);
  }
  drawPxSet(m);
}
// 飛ぶ道：p0 から p1 へ、山なり h の放物線を n コマで
function arcPt(p0, p1, h, t) { return [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t - h * 4 * t * (1 - t)]; }
function setHeldWeapon(u, w) {
  // 手に持っている槍・斧の色をその武器の色に（持ち替えた見た目）。null で元に戻す
  if (!u.palOv) u.palOv = {};
  if (u._wpnBackup === undefined) u._wpnBackup = Object.assign({}, u.palOv[u.base] || {});
  u.palOv[u.base] = w ? Object.assign({}, u._wpnBackup, w.pal) : u._wpnBackup;
  if (!w) delete u._wpnBackup;
}
async function throwAttack(a, d, o) {
  const w = THROW_W[o.w || throwWeapon(a, 0)];
  a.front = true; setHeldWeapon(a, w);
  const heavy = ARMOR_NEW_ON && a.base === 'armor';   // v33見本:重歩兵は一歩踏み出し、腰を落として長めに引き絞る
  if (heavy) await armorThrowStep(a);
  a.pose = 'tw_ready'; await wait(heavy ? 22 : 14);
  if (heavy) { dust(a.x + a.dir * 6, 6, 1); shake = Math.max(shake, 3); shakeAmp = 1; }
  a.pose = 'tw_rel';
  const p0 = handPos(a, 'tw_rel');
  const tgt = [d.x + d.dir * 2, chestY(d)];
  const dist = Math.abs(tgt[0] - p0[0]);
  if (w.kind === 'lance') {
    // 投げ槍：山なりに飛び、穂先から当たる
    const n = Math.round(dist / 6) + 4, h = 6 + dist * 0.06;
    // 槍の絵は真ん中が基準なので、穂先が相手に届くところで止める
    const halfL = SPR[a.base].proj[0].length / 2, tgtC = [tgt[0] - a.dir * (halfL - 4), tgt[1]];
    let prev = p0, dodged = false;
    for (let i = 1; i <= n; i++) {
      const t = i / n, p = arcPt(p0, o.hit ? tgtC : tgt, h, t);
      const ang = Math.atan2(p[1] - prev[1], p[0] - prev[0]);
      if (i % 2 === 0) addPx(prev[0], prev[1], 6, ['#ffffff', '#e8e0c8', '#b8a890'], 0, 0);
      const la = Math.atan2(p[1] - prev[1], (p[0] - prev[0]) * a.dir); projs.length = 0; projs.push(() => drawWeaponRot(p[0], p[1], a, w, la));
      if (!o.hit && !dodged && t > 0.55) { dodged = true; resolve(a, d, o, 0, 0); }
      if (i === 3) a.pose = 'tw_empty';
      prev = p; await frame();
    }
    if (o.hit) {
      projs.length = 0;
      await resolve(a, d, o, tgt[0], tgt[1]);
    } else {
      // 外れ：そのまま飛んでいき、後ろの地面に刺さる
      let vx = (tgt[0] - prev[0]) / 1, p = tgt.slice(), vy = 1.2, ang = 0;
      vx = a.dir * Math.max(4, Math.abs(dist / n));
      const half = SPR[a.base].proj[0].length / 2;
      for (let i = 0; i < 40 && p[1] + half * Math.sin(ang) < FLOOR + 3; i++) { const q = [p[0] + vx, p[1] + vy]; vy += 0.35; ang = Math.atan2(q[1] - p[1], (q[0] - p[0]) * a.dir); p = q; const pp = p, aa = ang; projs.length = 0; projs.push(() => drawWeaponRot(pp[0], pp[1], a, w, aa)); await frame(); }
      const stuck = [p[0], p[1], ang]; dust(stuck[0] + a.dir * half * Math.cos(ang), 4, 4);
      for (let i = 0; i < 30; i++) { projs.length = 0; if (i < 22 || i % 2) projs.push(() => drawWeaponRot(stuck[0], stuck[1], a, w, stuck[2])); await frame(); }
      projs.length = 0;
    }
    await wait(10);
    a.pose = 'idle';     // 背中から次の槍を取り出す
  } else {
    // 投げ斧：回りながら飛び、当たったら弧を描いて手元へ戻る
    const n = Math.round(dist / 5) + 4;
    let rot = 0, p = p0;
    const spinDraw = () => { const q = p, rr = rot; projs.length = 0; projs.push(() => drawWeaponRot(q[0], q[1], a, w, rr)); if (w.trail) addPx(q[0], q[1], 8, ['#fff6d0', '#e8c860', '#b08a30'], 0, 0); };
    let dodged = false;
    for (let i = 1; i <= n; i++) {
      const t = i / n; p = arcPt(p0, tgt, 8, t); rot += w.spin;
      if (!o.hit && !dodged && t > 0.55) { dodged = true; resolve(a, d, o, 0, 0); }
      if (i === 3) a.pose = 'tw_empty';
      spinDraw(); await frame();
    }
    let far = tgt;
    if (o.hit) {
      // 当たった瞬間に少しはね返る
      projs.length = 0; projs.push(() => drawWeaponRot(tgt[0], tgt[1], a, w, rot));
      await resolve(a, d, o, tgt[0], tgt[1]);
    } else {
      far = [tgt[0] + a.dir * 34, tgt[1] - 4];
      for (let i = 1; i <= 8; i++) { p = arcPt(tgt, far, 2, i / 8); rot += w.spin; spinDraw(); await frame(); }
    }
    // 戻り：上に大きく弧を描いて、受け取る手へ
    const p1 = handPos(a, 'tw_catch'), back = Math.round(Math.abs(far[0] - p1[0]) / 5) + 6;
    const start = o.hit ? [tgt[0] - a.dir * 4, tgt[1] - 4] : far;
    for (let i = 1; i <= back; i++) {
      p = arcPt(start, p1, 22, i / back); rot += w.spin;
      if (i === back - 3) a.pose = 'tw_catch';
      spinDraw(); await frame();
    }
    projs.length = 0;
    a.pose = 'tw_catch'; addPx(p1[0], p1[1], 6, ['#ffffff', '#fff2a0'], 0, -0.4); await wait(10);
    a.pose = 'idle';
  }
  setHeldWeapon(a, null);
  await finish(a, d);
}

/* ===== 魔法の武器（サンプル8 段階2）=====
   ソニックソード・ルーンソード（剣）／フレイムランス（槍）／ボルトアクス（斧）／ブライトボウ（弓）。
   離れた位置から、ふだんの構え→振り（突き・射る）に合わせて魔法を飛ばす。必殺の動きはなし */
const WIND = ['#ffffff', '#e0fff4', '#90f0d0', '#40c0a0', '#208070'];
const RUNE = ['#ffffff', '#f0d8ff', '#c090ff', '#8040d0', '#401870'];
const MW = {
  sonic:  { name: 'ソニックソード', fam: 'sword' },
  rune:   { name: 'ルーンソード', fam: 'sword' },
  flance: { name: 'フレイムランス', fam: 'lance' },
  bolt:   { name: 'ボルトアクス', fam: 'axe' },
  bright: { name: 'ブライトボウ', fam: 'bow' },
};
const MW_ORDER = ['sonic', 'rune', 'flance', 'bolt', 'bright'];
const FAM = { lord: 'sword', lord_sword: 'sword', valkyrie: 'sword', kuro: 'sword', ashnard: 'sword', allen: 'sword', allen_old: 'sword', shizuka: 'sword', ranger: 'sword', sknight: 'sword', sknight_f: 'sword',
  soldier: 'lance', soldier_f: 'lance', armor: 'lance', lknight: 'lance', lknight_f: 'lance', pegasus: 'lance',
  warrior: 'axe', bandit: 'axe', aknight: 'axe', aknight_f: 'axe', dragon: 'axe', dragon_f: 'axe',
  archer: 'bow', archer_f: 'bow', bknight: 'bow', bknight_m: 'bow' };
const FAM_POSE = { sword: ['raise', 'swing'], lance: ['ready', 'thrust'], axe: ['raise', 'swing'], bow: ['aim', 'shot'] };
const canMW = (u, k) => FAM[u.base] === MW[k].fam;
// 剣・槍・斧・弓の使い手が使える魔法の武器（剣は2種あるので、選んだ方。合わなければその種類の最初）
function mwFor(u, k) { if (canMW(u, k)) return k; return MW_ORDER.find(x => MW[x].fam === FAM[u.base]); }
const tipOf = u => [u.x + u.dir * 16, chestY(u) - 3];
// そのポーズの絵のいちばん上の点（掲げた剣先・斧の刃など）を、画面の座標で
function topPixel(u, pose) {
  const sp = SPR[u.kind], g = sp.frames[poseOf(sp, pose)];
  for (let r = 0; r < g.length; r++) { const i = g[r].search(/[^.]/); if (i >= 0) { const lx = i - sp.foot[0]; return [u.x + u.dir * lx, FLOOR + u.dy + r - sp.foot[1]]; } }
  return tipOf(u);
}
function aura(x, y, cols, n = 3, r = 9) {
  for (let i = 0; i < n; i++) { const g = Math.random() * Math.PI * 2; addPx(x + Math.cos(g) * r, y + Math.sin(g) * r, 10, cols, -Math.cos(g) * r / 10, -Math.sin(g) * r / 10, 1); }
}
function disc(x, y, r, col) { for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) if (ox * ox + oy * oy <= r * r + r * 0.6) R(Math.round(x + ox), Math.round(y + oy), 1, 1, col); }
// 三日月の刃（dir の向きにふくらむ）：外側から 濃い→明るい→白 の3重
function drawCrescent(x, y, dir, h, cols) {
  for (let k = 0; k < 3; k++) for (let s = -h; s <= h; s++) {
    const t = s / h, bulge = Math.round((1 - t * t) * (7 - k * 2));
    const w = Math.round((1 - t * t) * 3) + 1;
    for (let q = 0; q < w; q++) R(Math.round(x + dir * (bulge - q - k)), Math.round(y + s), 1, 1, cols[k]);
  }
}
async function mwAttack(a, d, o) {
  const k = o.mw, fam = FAM[a.base];
  let [pre, act] = FAM_POSE[fam];
  a.front = true;
  // v1.9.7:新しいアーチャーは、ふだんの攻撃と同じく 矢を抜く → つがえる → ほおまで引き絞ってから魔力をためる
  if (fam === 'bow' && SPR[a.kind] && SPR[a.kind].frames.full) {
    a.pose = 'draw'; await wait(8);
    a.pose = 'nock'; await wait(5);
    pre = 'full'; act = 'shot2';
  }
  // v33見本:重歩兵は一歩踏み出し、通常攻撃と同じく腰を落として力を溜め(tame)、下から突き上げる(rise)
  if (ARMOR_NEW_ON && a.base === 'armor' && SPR[a.kind].frames.tame) { await armorThrowStep(a); pre = 'tame'; act = 'rise'; }
  const cols = { sonic: WIND, rune: RUNE, flance: FIRE, bolt: ZAP, bright: LIGHT }[k];
  // ためる：武器の先に魔力が集まる
  a.pose = pre;
  for (let i = 0; i < (k === 'sonic' ? 0 : 18); i++) { const [x, y] = (fam === 'sword' || fam === 'axe') ? topPixel(a, pre) : tipOf(a); aura(x, y + 2, cols); await frame(); }
  a.pose = act;
  const [x0, y0] = tipOf(a), tx = d.x, ty = chestY(d);
  let dodged = false;
  const dodge = t => { if (!o.hit && !dodged && t > 0.5) { dodged = true; resolve(a, d, o, 0, 0); } };
  if (k === 'sonic') {
    // 剣を天に掲げる → 剣先から4つのかまいたちが飛び出して相手を囲む → 2秒そのまま回る → 一斉に当たる（2026-11-23 ガトー指示）
    a.pose = 'raise';
    const [sx0, sy0] = topPixel(a, 'raise');                      // 掲げた剣先
    for (let i = 0; i < 24; i++) { aura(sx0, sy0, WIND, 3, 10); if (i > 12) addPx(sx0, sy0, 4, ['#ffffff', '#e0fff4'], 0, 0, 2); await frame(); }
    const cx = d.x, cy = chestY(d), R0 = 26;
    const slots = [0, 1, 2, 3].map(q => Math.PI / 4 + q * Math.PI / 2);   // 斜め4方向
    const pos = (q, r, ph) => [cx + Math.cos(slots[q] + ph) * r, cy + Math.sin(slots[q] + ph) * r * 0.85];
    // かまいたちの絵：中心に向かって刃をむけた三日月（左右どちらに開くかは位置で決める）
    const blade = (x, y) => drawCrescent(x, y, x < cx ? 1 : -1, 7, ['#208070', '#60e0c0', '#ffffff']);
    for (let i = 1; i <= 14; i++) {                               // 剣先から相手のまわりへ
      const t = i / 14;
      projs.length = 0; projs.push(() => { for (let q = 0; q < 4; q++) { const [px, py] = pos(q, R0, 0); blade(sx0 + (px - sx0) * t, sy0 + (py - sy0) * t - Math.sin(t * Math.PI) * 14); } });
      await frame();
    }
    for (let i = 0; i < 120; i++) {                               // 2秒、相手のまわりをゆっくり回る
      const ph = i * 0.03, r = R0 + Math.sin(i * 0.25) * 1.5;
      projs.length = 0; projs.push(() => { for (let q = 0; q < 4; q++) { const [px, py] = pos(q, r, ph); blade(px, py); } });
      if (i % 3 === 0) { const q = (i / 3) & 3, [px, py] = pos(q, r, ph); addPx(px, py, 12, WIND, 0, 0, 1); }
      if (i === 96) a.pose = 'swing';                              // 剣を振り下ろす合図
      await frame();
    }
    if (!o.hit) resolve(a, d, o, 0, 0);                            // 外れ：寄せる瞬間にとびのく
    const ph = 120 * 0.03;
    for (let i = 1; i <= 6; i++) {                                // 一斉に中心へ
      const r = R0 * (1 - i / 6);
      projs.length = 0; projs.push(() => { for (let q = 0; q < 4; q++) { const [px, py] = pos(q, r, ph); blade(px, py); } });
      await frame();
    }
    projs.length = 0;
    for (let q = 0; q < 4; q++) { const [px, py] = pos(q, 14, ph); segL([px, py], [2 * cx - px, 2 * cy - py], 2, '#e0fff4'); }
    ring(cx, cy, 12, WIND, 24, 1.6);
    if (o.hit) { for (let q = 0; q < 4; q++) { const g = slots[q] + ph; addPx(cx, cy, 14, WIND, Math.cos(g) * 2.5, Math.sin(g) * 2.5, 2); } flashA = 0.3; await resolve(a, d, o, cx, cy); }
    else { for (let i = 0; i < 6; i++) { ring(cx, cy, 4 + i * 3, WIND, 12, 0.6); await frame(); } }
  } else if (k === 'rune') {
    // 紫の魔法陣が開いて、ルーンの玉が飛ぶ → 当たると相手の力を吸い取って回復
    for (let i = 0; i < 6; i++) { ring(x0, y0, 6 + i, RUNE, 12, 0); await frame(); }
    const n = Math.max(10, Math.round(Math.abs(tx - x0) / 5));
    for (let i = 1; i <= n + (o.hit ? 0 : 8); i++) {
      const t = i / n, x = x0 + (tx - x0) * t, y = y0 + (ty - y0) * Math.min(t, 1) + Math.sin(t * 9) * 2;
      const cx = x, cy = y, ph = i * 0.45;
      projs.length = 0; projs.push(() => { disc(cx, cy, 5, '#401870'); disc(cx, cy, 4, '#8040d0'); disc(cx, cy, 2, '#e0c8ff'); R(cx, cy, 1, 1, '#ffffff');
        for (let q = 0; q < 6; q++) { const g = q / 6 * Math.PI * 2 + ph; R(Math.round(cx + Math.cos(g) * 8), Math.round(cy + Math.sin(g) * 8), 2, 2, q % 2 ? '#c090ff' : '#ffffff'); } });
      addPx(x - a.dir * 6, y + Math.random() * 6 - 3, 12, RUNE, -a.dir * 0.4, 0, 2);
      dodge(t); await frame();
    }
    projs.length = 0;
    if (o.hit) {
      ring(tx, ty, 9, RUNE, 20, 1.2);
      await resolve(a, d, o, tx, ty);
      // 吸い取る：紫の粒が相手から自分へ流れて、そのぶん回復
      for (let i = 0; i < 18; i++) { for (let q = 0; q < 2; q++) { const t = Math.random(); addPx(tx + (a.x - tx) * 0.1 * Math.random(), ty + Math.random() * 10 - 5, 22, RUNE, (a.x - tx) / 22, (chestY(a) - ty) / 22 + (Math.random() - 0.5), 1); } await frame(); }
      const hv = a.healQ ? (a.healQ.shift() || 0) : o.dmg;
      if (hv) { a.hp = Math.min(a.max, a.hp + hv); a.disp = a.hp; a.flash = 6;
      ring(a.x, chestY(a), 12, RUNE, 20, -0.6); popText('+' + hv, a.x, FLOOR + a.dy - 44, '#d8a8ff', 13); }
      await wait(14);
    }
  } else if (k === 'flance') {
    // 穂先から炎のかたまりが渦を巻いて飛ぶ
    const n = Math.max(10, Math.round(Math.abs(tx - x0) / 6));
    for (let i = 1; i <= n + (o.hit ? 0 : 6); i++) {
      const t = i / n, x = x0 + (tx - x0) * t, y = y0 + (ty - y0) * Math.min(t, 1);
      const cx = x, cy = y, fl = i % 2;
      projs.length = 0; projs.push(() => { disc(cx, cy, 6, '#c03a20'); disc(cx + a.dir, cy, 5, '#ff7a30'); disc(cx + a.dir * 2, cy - fl, 3, '#ffc040'); disc(cx + a.dir * 2, cy - fl, 1, '#fff2a0'); });
      for (let q = 0; q < 4; q++) addPx(x - a.dir * (4 + Math.random() * 4), y + Math.random() * 8 - 4, 12 + (q * 3), FIRE, -a.dir * (0.6 + Math.random()), -0.4, 2);
      dodge(t); await frame();
    }
    projs.length = 0;
    if (o.hit) { fireBurst(tx, ty, 30, 2.2); await resolve(a, d, o, tx, ty); }
  } else if (k === 'bolt') {
    // 斧を振り下ろすと、相手の頭上に雷雲がわき、稲妻が落ちる
    const bx = o.hit ? tx : d.home + a.dir * 8;
    const cloud = n => () => { for (const [ox, oy, r, c] of [[-10, 8, 6, '#3a3e5a'], [0, 5, 8, '#4a4e6e'], [11, 8, 6, '#3a3e5a'], [-4, 10, 5, '#5a5e80'], [6, 11, 5, '#5a5e80']]) disc(bx + ox, oy, Math.max(1, Math.round(r * n)), c); };
    for (let i = 1; i <= 10; i++) { projs.length = 0; projs.push(cloud(Math.min(1, i / 6))); if (i > 6 && i % 2) addPx(bx + Math.random() * 16 - 8, 12, 4, ZAP, 0, 0, 1); await frame(); }
    if (!o.hit) { resolve(a, d, o, 0, 0); await wait(8); }
    // 稲妻：ジグザグの太い線（白い芯・黄色・こげ茶のふち）と枝分かれ
    const path = [[bx, 12]]; let x = bx;
    for (let y = 12; y < FLOOR; ) { y = Math.min(FLOOR, y + 6 + Math.random() * 6); x = bx + (Math.random() * 12 - 6); path.push([x, y]); }
    const br = path.slice(2, 5).map(([px, py]) => [[px, py], [px + (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 8), py + 10 + Math.random() * 6]]);
    const seg = (p, q, w, c) => { const n = Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]))); for (let t = 0; t <= n; t++) { const X = p[0] + (q[0] - p[0]) * t / n, Y = p[1] + (q[1] - p[1]) * t / n; R(Math.round(X - (w >> 1)), Math.round(Y), w, 1, c); } };
    const bolt = on => () => { cloud(1)(); if (!on) return;
      for (let i = 1; i < path.length; i++) { seg(path[i - 1], path[i], 5, '#8a7010'); seg(path[i - 1], path[i], 3, '#f0e040'); seg(path[i - 1], path[i], 1, '#ffffff'); }
      for (const [p, q] of br) { seg(p, q, 3, '#b0a010'); seg(p, q, 1, '#fffab0'); } };
    for (let f = 0; f < 10; f++) {
      projs.length = 0; projs.push(bolt(f < 4 || f === 5 || f === 7));
      if (f === 0) { flashA = 0.6; shake = 8; shakeAmp = 2; for (let i = 0; i < 16; i++) { const g = i / 16 * Math.PI * 2; addPx(bx, FLOOR - 2, 14, ZAP, Math.cos(g) * 2.2, Math.sin(g) * 1 - 0.6, 2); } }
      if (f === 1 && o.hit) resolve(a, d, o, tx, ty);
      await frame();
    }
    projs.length = 0;
    if (o.hit) await wait(10); else dust(bx, 6, 8);
  } else if (k === 'bright') {
    // 光の矢：白く光る矢が、きらめきを残して飛ぶ → 当たると十字に光る
    let x = x0; const y = y0 + 2;
    const end = o.hit ? tx : tx + a.dir * 60;
    while ((end - x) * a.dir > 0) {
      x += a.dir * 8;
      const cx = x;
      projs.length = 0; projs.push(() => {
        for (let q = 0; q < 16; q++) { R(cx - a.dir * q, y - 1, 1, 1, q < 4 ? '#ffffff' : '#fff0a0'); R(cx - a.dir * q, y, 1, 1, '#ffffff'); R(cx - a.dir * q, y + 1, 1, 1, q < 4 ? '#ffffff' : '#e8d070'); }
        for (const [dx, dy] of [[1, 0], [2, 0], [0, -2], [0, 2], [-1, -3], [-1, 3]]) R(cx + a.dir * dx, y + dy, 1, 1, '#ffffff');
        for (let q = 13; q < 16; q++) { R(cx - a.dir * q, y - 3, 1, 1, '#fff6c0'); R(cx - a.dir * q, y + 3, 1, 1, '#fff6c0'); } });
      addPx(x - a.dir * (8 + Math.random() * 10), y + Math.random() * 6 - 3, 12, LIGHT, 0, 0, 1);
      dodge(Math.abs(x - x0) / Math.abs(tx - x0)); await frame();
    }
    projs.length = 0;
    if (o.hit) {
      for (let r = -14; r <= 14; r++) { addPx(tx + r, ty, 14, LIGHT, 0, 0, 1); addPx(tx, ty + r, 14, LIGHT, 0, 0, 1); }
      ring(tx, ty, 8, LIGHT, 16, 1.2); await resolve(a, d, o, tx, ty);
    }
  }
  await wait(14);
  a.pose = 'idle';
  await finish(a, d);
}

/* ===== 魔法（サンプル8 段階3）=====
   炎・雷・風・光 の 19種（遠距離の メティオ・サンダーストーム・ブリザード・パージ は除く）。
   魔道士（リーネ）は炎・雷・風、魔道士（ユーリ）は炎だけ、クレリック・神官は光。
   本を開いて（強い魔法は本を掲げて）魔力をため、魔法ごとの形で当てる。下級→中級→上級で大きく・派手にし、特別な書は色と形を変える */
const CRIMSON = ['#ffffff', '#ffb0a0', '#e83a3a', '#9a1020', '#3a0810'];
const GOLDF = ['#ffffff', '#fff6c0', '#ffd860', '#f0a020', '#b05010'];
const BLUEZ = ['#ffffff', '#d8f0ff', '#80c8ff', '#3a78e8', '#1a3090'];
const PURZ = ['#ffffff', '#f0d8ff', '#c890ff', '#8048e0', '#3a1880'];
const SKYZ = ['#ffffff', '#e0ffff', '#80f0ff', '#30b0e0', '#1060a0'];
const STORM = ['#ffffff', '#d0f0e8', '#80c0b0', '#408878', '#20483e'];
const HOLY = ['#ffffff', '#fffbe0', '#fff0a0', '#e8d070', '#b0a060'];
const PINKL = ['#ffffff', '#ffe0f0', '#ffa0d0', '#e060a8', '#802058'];
let SUNRAY_ON = true; // v32見本:false で今までの陽光
let MAGE_NEW_ON = true; // v31見本:false で今までの魔道士の動き
const SP_USERS = { fire: ['mage', 'mage_m'], thunder: ['mage', 'mage_m'], wind: ['mage', 'mage_m'], light: ['cleric', 'priest'] };
const EL_COLS = { fire: FIRE, thunder: ZAP, wind: WIND, light: HOLY };
const canSpell = (u, k) => SP_USERS[SPELLS[k].el].includes(u.base);
const isCaster = u => Object.values(SP_USERS).some(l => l.includes(u.base));
const bookOf = (u, up) => { const c = up && u.castAtUp ? u.castAtUp : u.castAt; return c ? [u.x + u.dir * c[0], FLOOR + u.dy + c[1]] : [u.x + u.dir * 17, FLOOR + u.dy - 24]; }; // v31見本:魔道士の新しい動きは魔法の出る場所を変える
function segL(p, q, w, c) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])))); for (let t = 0; t <= n; t++) { const X = p[0] + (q[0] - p[0]) * t / n, Y = p[1] + (q[1] - p[1]) * t / n; R(Math.round(X - (w >> 1)), Math.round(Y - (w >> 1)), w, w, c); } }
function zigzag(x0, y0, x1, y1, step, amp) { const pts = [[x0, y0]], n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); for (let i = 1; i < n; i++) { const t = i / n, nx = -(y1 - y0), ny = (x1 - x0), L = Math.hypot(nx, ny) || 1, o = (Math.random() * 2 - 1) * amp; pts.push([x0 + (x1 - x0) * t + nx / L * o, y0 + (y1 - y0) * t + ny / L * o]); } pts.push([x1, y1]); return pts; }
function drawBolt(pts, w, cols) { for (let k = 0; k < cols.length; k++) for (let i = 1; i < pts.length; i++) segL(pts[i - 1], pts[i], Math.max(1, w - k * 2), cols[k]); }
// 飛び道具：(x0,y0)→(x1,y1) を n コマで。draw(x,y,i) を毎コマ描き直す。外れのときは途中でよけさせ、そのまま奥まで飛ぶ
async function flyShot(a, d, o, x0, y0, x1, y1, n, draw, trail) {
  let dodged = false; const extra = o.hit ? 0 : Math.round(n * 0.6);
  for (let i = 1; i <= n + extra; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    projs.length = 0; projs.push(() => draw(x, y, i));
    if (trail) trail(x, y, i);
    if (!o.hit && !dodged && t > 0.55) { dodged = true; resolve(a, d, o, 0, 0); }
    await frame();
  }
  projs.length = 0;
}
// 相手の場所に落とす魔法：外れなら先によけさせて、元いた場所に落とす
async function aimAt(a, d, o) { if (!o.hit) { resolve(a, d, o, 0, 0); await wait(10); return [d.home, chestY(d)]; } return [d.x, chestY(d)]; }
async function charge(a, cols, n = 16, raise = false) {
  a.pose = raise ? (a.mRaise || 'raise') : (a.mCast || 'cast'); a.glow = n + 6;
  mageChargeUp(a, raise);
  for (let i = 0; i < n; i++) { const [bx, by] = bookOf(a, raise); aura(bx, raise && !a.castAtUp ? by - 12 : by, cols, 2, 12); await frame(); }
}
const SPELLS = {
  // ---------- 炎 ----------
  fire: { name: 'ファイアー', el: 'fire', run: async (a, d, o) => {
    await charge(a, FIRE, 14); const [bx, by] = bookOf(a), tx = d.x, ty = chestY(d);
    await flyShot(a, d, o, bx, by, tx, ty, 12, (x, y) => { disc(x, y, 3, '#ff7a30'); disc(x + a.dir, y, 2, '#ffc040'); R(x + a.dir, y, 1, 1, '#ffffff'); }, (x, y) => addPx(x - a.dir * 3, y + Math.random() * 4 - 2, 10, FIRE, 0, -0.3, 1));
    if (o.hit) { fireBurst(tx, ty, 18, 1.6); await resolve(a, d, o, tx, ty); } } },
  elfire: { name: 'エルファイアー', el: 'fire', run: async (a, d, o) => {
    await charge(a, FIRE, 18); const [bx, by] = bookOf(a), tx = d.x, ty = chestY(d);
    await flyShot(a, d, o, bx, by, tx, ty, 14, (x, y, i) => { disc(x, y, 6, '#c03a20'); disc(x + a.dir, y, 5, '#ff7a30'); disc(x + a.dir * 2, y - (i & 1), 3, '#ffc040'); disc(x + a.dir * 2, y, 1, '#fff2a0');
      for (let q = 0; q < 3; q++) { const g = i * 0.8 + q * 2.1; disc(x - a.dir * 4 + Math.cos(g) * 6, y + Math.sin(g) * 5, 2, '#ff7a30'); } }, (x, y) => { for (let q = 0; q < 3; q++) addPx(x - a.dir * 6, y + Math.random() * 10 - 5, 14, FIRE, -a.dir * 0.6, -0.5, 2); });
    if (o.hit) { fireBurst(tx, ty, 32, 2.4); for (let i = 0; i < 12; i++) addPx(tx + Math.random() * 20 - 10, FLOOR - 4, 24, FIRE, 0, -1.4, 2); await resolve(a, d, o, tx, ty); } } },
  bolganone: { name: 'ボルガノン', el: 'fire', run: async (a, d, o) => {
    await charge(a, FIRE, 20, true); const [tx] = await aimAt(a, d, o);
    // 足元の地面が赤く割れて光り → 溶岩の柱が噴き上がる
    for (let i = 0; i < 14; i++) { projs.length = 0; const w = 4 + i * 1.5; projs.push(() => { for (let x = -w; x <= w; x += 2) R(tx + x, FLOOR - 1 + ((x * 7) & 1), 2, 1, i % 4 < 2 ? '#ff7a30' : '#c03a20'); }); if (i % 3 === 0) shake = 3, shakeAmp = 1; await frame(); }
    flashA = 0.5; shake = 14; shakeAmp = 3;
    for (let f = 0; f < 22; f++) {
      const h = Math.min(FLOOR, f * 12), wv = 9 - Math.max(0, f - 14);
      projs.length = 0; projs.push(() => { for (let y = FLOOR - h; y < FLOOR; y++) { const sw = wv + Math.sin(y * 0.4 + f) * 2; R(tx - sw, y, sw * 2, 1, '#c03a20'); R(tx - sw * 0.65, y, sw * 1.3, 1, '#ff7a30'); R(tx - sw * 0.3, y, sw * 0.6, 1, '#fff2a0'); } });
      if (f % 2 === 0) { fireBurst(tx, FLOOR - h, 6, 1.8); rocks(tx, 2); }
      if (f === 4 && o.hit) resolve(a, d, o, tx, chestY(d));
      await frame();
    }
    projs.length = 0; await wait(12); } },
  guren: { name: '紅蓮の書', el: 'fire', run: async (a, d, o) => {
    await charge(a, CRIMSON, 18); const [bx, by] = bookOf(a), tx = d.x, ty = chestY(d);
    // 紅の火の玉が3つ、うねりながら相手へ → 当たると紅い炎がまとわりつく（燃焼）
    const n = 18; let dodged = false;
    for (let i = 1; i <= n + (o.hit ? 0 : 10); i++) {
      const t = i / n;
      projs.length = 0; projs.push(() => { for (let q = 0; q < 3; q++) { const x = bx + (tx - bx) * t, y = by + (ty - by) * t + Math.sin(t * 7 + q * 2.1) * (10 * (1 - Math.min(t, 1)) + 1) ; disc(x, y, 4, '#3a0810'); disc(x, y, 3, '#9a1020'); disc(x, y, 2, '#e83a3a'); R(x, y, 1, 1, '#ffe0d0'); } });
      addPx(bx + (tx - bx) * t, by + (ty - by) * t + Math.random() * 12 - 6, 14, CRIMSON, 0, -0.4, 2);
      if (!o.hit && !dodged && t > 0.55) { dodged = true; resolve(a, d, o, 0, 0); }
      await frame();
    }
    projs.length = 0;
    if (o.hit) { for (let i = 0; i < 24; i++) { const g = i / 24 * Math.PI * 2; addPx(tx, ty, 18, CRIMSON, Math.cos(g) * 1.8, Math.sin(g) * 1.8, 2); } resolve(a, d, o, tx, ty);
      for (let f = 0; f < 34; f++) { if (f % 2 === 0) for (let q = 0; q < 3; q++) addPx(d.x + Math.random() * 16 - 8, FLOOR + d.dy - 4 - Math.random() * 26, 16, CRIMSON, 0, -0.9, 2); await frame(); } } } },
  rexflame: { name: 'レクスフレイム', el: 'fire', run: async (a, d, o) => {
    await charge(a, GOLDF, 22, true);
    // 金色の炎の壁が地面を走り、相手をのみこんで高く燃え上がる
    const x0 = a.x + a.dir * 14, tx = d.x; let dodged = false;
    for (let f = 0; f < 30; f++) {
      const head = x0 + a.dir * f * 6, reach = (tx - head) * a.dir <= 0;
      projs.length = 0; projs.push(() => { for (let x = x0; (head - x) * a.dir >= 0; x += a.dir * 2) { const k = Math.abs(head - x), h = Math.max(0, 22 - k * 0.25) * (0.7 + 0.3 * Math.sin(x * 0.7 + f)); R(x, FLOOR - h, 2, h, '#f0a020'); R(x, FLOOR - h * 0.6, 2, h * 0.6, '#ffd860'); R(x, FLOOR - h * 0.25, 2, h * 0.25, '#fff6c0'); } });
      addPx(head, FLOOR - 10 - Math.random() * 14, 16, GOLDF, a.dir * 0.4, -1.2, 2);
      if (!o.hit && !dodged && (tx - head) * a.dir < 30) { dodged = true; resolve(a, d, o, 0, 0); }
      if (reach) { if (o.hit) { fireBurst(tx, chestY(d), 34, 2.6); for (let i = 0; i < 20; i++) addPx(tx + Math.random() * 24 - 12, FLOOR - 4, 28, GOLDF, 0, -1.8, 2); flashA = 0.4; projs.length = 0; await resolve(a, d, o, tx, chestY(d)); } break; }
      await frame();
    }
    projs.length = 0; await wait(10); } },
  // ---------- 雷 ----------
  thunder: { name: 'サンダー', el: 'thunder', run: async (a, d, o) => {
    await charge(a, ZAP, 14); const [tx, ty] = await aimAt(a, d, o);
    const pts = zigzag(tx, 0, tx, FLOOR - 2, 10, 5);
    for (let f = 0; f < 6; f++) { projs.length = 0; if (f !== 3) projs.push(() => drawBolt(pts, 3, ['#b0a010', '#ffffff'])); if (f === 0) { flashA = 0.3; if (o.hit) resolve(a, d, o, tx, ty); } await frame(); }
    projs.length = 0; await wait(14); } },
  elthunder: { name: 'エルサンダー', el: 'thunder', run: async (a, d, o) => {
    await charge(a, ZAP, 18); const [tx, ty] = await aimAt(a, d, o);
    // 2回落ちる（2本目は太い）→ 足元に雷の輪
    for (const [w, del] of [[3, 0], [5, 6]]) {
      const pts = zigzag(tx + (w === 3 ? -6 : 0), 0, tx, FLOOR - 2, 9, 7);
      for (let f = 0; f < 5; f++) { projs.length = 0; if (f !== 2) projs.push(() => drawBolt(pts, w, ['#8a7010', '#f0e040', '#ffffff'])); if (f === 0) { flashA = w === 5 ? 0.6 : 0.3; shake = 6; shakeAmp = 2; } await frame(); }
      if (w === 5) { for (let i = 0; i < 20; i++) { const g = i / 20 * Math.PI * 2; addPx(tx, FLOOR - 3, 14, ZAP, Math.cos(g) * 2.4, Math.sin(g) * 0.8, 2); } if (o.hit) await resolve(a, d, o, tx, ty); }
      projs.length = 0; await wait(del);
    }
    await wait(10); } },
  thoron: { name: 'トロン', el: 'thunder', run: async (a, d, o) => {
    await charge(a, BLUEZ, 22, false);
    // 本からまっすぐ、うずを巻く雷の光線が伸びて相手をつらぬく
    const [bx, by] = bookOf(a); const ty = chestY(d), tx = d.x; if (!o.hit) { resolve(a, d, o, 0, 0); await wait(6); }
    const end = a.dir > 0 ? W + 10 : -10;
    for (let f = 0; f < 26; f++) {
      const head = bx + a.dir * Math.min(Math.abs(end - bx), f * 16), y1 = by + (ty - by) * 0.3;
      projs.length = 0; projs.push(() => { const L = Math.abs(head - bx); for (let k = 0; k <= L; k++) { const x = bx + a.dir * k, y = by + (y1 - by) * (k / Math.max(L, 1)); const w = f < 18 ? 5 : Math.max(1, 5 - (f - 18)); R(x, y - (w >> 1), 1, w, '#3a78e8'); R(x, y - (w >> 2), 1, Math.max(1, w >> 1), '#d8f0ff');
        const s = Math.sin(k * 0.35 - f) * 5; R(x, y + s, 1, 1, '#ffffff'); R(x, y - s, 1, 1, '#80c8ff'); } });
      if (f === 3) { flashA = 0.4; if (o.hit) resolve(a, d, o, tx, ty); }
      if (f % 2 === 0) addPx(head, y1 + Math.random() * 6 - 3, 10, BLUEZ, 0, 0, 2);
      await frame();
    }
    projs.length = 0; await wait(10); } },
  rexbolt: { name: 'レクスボルト', el: 'thunder', run: async (a, d, o) => {
    await charge(a, PURZ, 22, true); const [tx, ty] = await aimAt(a, d, o);
    // 相手を囲んで細い雷が4本 → まん中に紫白の大きな雷
    for (const dx of [-22, 22, -12, 12]) { const pts = zigzag(tx + dx, 0, tx + dx, FLOOR - 2, 10, 4); for (let f = 0; f < 3; f++) { projs.length = 0; projs.push(() => drawBolt(pts, 3, ['#8048e0', '#ffffff'])); await frame(); } projs.length = 0; await frame(); }
    const pts = zigzag(tx, 0, tx, FLOOR - 2, 8, 6);
    for (let f = 0; f < 10; f++) { projs.length = 0; if (f % 3 !== 2) projs.push(() => drawBolt(pts, 7, ['#3a1880', '#c890ff', '#f0d8ff', '#ffffff'])); if (f === 0) { flashA = 0.8; shake = 12; shakeAmp = 3; ring(tx, FLOOR - 4, 16, PURZ, 28, 1.6); if (o.hit) resolve(a, d, o, tx, ty); } await frame(); }
    projs.length = 0; await wait(12); } },
  rekkuu: { name: '裂空雷', el: 'thunder', run: async (a, d, o) => {
    await charge(a, SKYZ, 20, true); const [tx, ty] = await aimAt(a, d, o);
    // 空に横一文字の裂け目が走り → そこから枝分かれした稲妻が何本も相手へ
    for (let f = 0; f < 10; f++) { const w = f * 14; projs.length = 0; projs.push(() => { for (let x = -w; x <= w; x++) { R(tx + x, 14 + Math.sin(x * 0.5) * 2, 1, 2, '#ffffff'); R(tx + x, 16 + Math.sin(x * 0.5) * 2, 1, 1, '#30b0e0'); } }); await frame(); }
    const bolts = [-40, -18, 0, 18, 40].map(sx => zigzag(tx + sx, 15, tx + sx * 0.1, ty, 8, 6));
    for (let f = 0; f < 10; f++) { projs.length = 0; projs.push(() => { for (let x = -140; x <= 140; x++) R(tx + x, 14 + Math.sin(x * 0.5) * 2, 1, 2, f % 2 ? '#e0ffff' : '#ffffff'); if (f % 3 !== 2) bolts.forEach((p, i) => drawBolt(p, i === 2 ? 5 : 3, ['#1060a0', '#80f0ff', '#ffffff'])); });
      if (f === 0) { flashA = 0.7; shake = 10; shakeAmp = 3; if (o.hit) resolve(a, d, o, tx, ty); } await frame(); }
    projs.length = 0; await wait(12); } },
  // ---------- 風 ----------
  wind: { name: 'ウインド', el: 'wind', run: async (a, d, o) => {
    await charge(a, WIND, 14); const [bx, by] = bookOf(a), tx = d.x, ty = chestY(d);
    await flyShot(a, d, o, bx, by, tx, ty, 11, (x, y) => { drawCrescent(x, y - 3, a.dir, 6, ['#208070', '#60e0c0', '#ffffff']); drawCrescent(x - a.dir * 7, y + 3, a.dir, 6, ['#208070', '#60e0c0', '#ffffff']); }, (x, y) => addPx(x - a.dir * 10, y + Math.random() * 10 - 5, 8, WIND, -a.dir * 0.6, 0, 1));
    if (o.hit) { ring(tx, ty, 8, WIND, 16, 1.2); await resolve(a, d, o, tx, ty); } } },
  elwind: { name: 'エルウインド', el: 'wind', run: async (a, d, o) => {
    await charge(a, WIND, 18); const [tx, ty] = await aimAt(a, d, o);
    // 相手のまわりに風の刃が4枚現れ、回りながら切り裂く
    for (let f = 0; f < 26; f++) {
      const r = Math.max(4, 26 - f), ph = f * 0.45;
      projs.length = 0; projs.push(() => { for (let q = 0; q < 4; q++) { const g = ph + q * Math.PI / 2; drawCrescent(tx + Math.cos(g) * r, ty + Math.sin(g) * r * 0.8, Math.cos(g + Math.PI / 2) > 0 ? 1 : -1, 7, ['#208070', '#60e0c0', '#ffffff']); } });
      if (f % 2) addPx(tx + Math.random() * 40 - 20, ty + Math.random() * 30 - 15, 10, WIND, 0, 0, 1);
      if (f === 20 && o.hit) resolve(a, d, o, tx, ty);
      await frame();
    }
    projs.length = 0; await wait(12); } },
  tornado: { name: 'トルネード', el: 'wind', run: async (a, d, o) => {
    await charge(a, WIND, 20, true); const [tx, ty] = await aimAt(a, d, o);
    // 相手の足元から竜巻が立ち上がる（下が細く上が広い、渦の線が回る）
    for (let f = 0; f < 36; f++) {
      const h = Math.min(FLOOR + 10, f * 7);
      projs.length = 0; projs.push(() => { for (let y = FLOOR - h; y < FLOOR; y += 1) { const k = (FLOOR - y) / (FLOOR), w = 4 + k * 26; const ph = y * 0.35 + f * 0.8;
        for (let q = 0; q < 3; q++) { const x = tx + Math.sin(ph + q * 2.1) * w; R(x, y, 2, 1, q === 0 ? '#ffffff' : q === 1 ? '#60e0c0' : '#208070'); } } });
      if (f % 2 === 0) { dust(tx, 2, 20); addPx(tx + Math.random() * 30 - 15, FLOOR - Math.random() * h, 12, DUST, Math.random() * 2 - 1, -1.5, 2); }
      if (f === 8 && o.hit) { resolve(a, d, o, tx, ty); }
      if (f > 8 && f < 26 && o.hit) d.dy = -Math.round(Math.sin((f - 8) / 18 * Math.PI) * 10);
      await frame();
    }
    d.dy = 0; projs.length = 0; await wait(10); } },
  arashi: { name: '嵐風の書', el: 'wind', run: async (a, d, o) => {
    await charge(a, STORM, 18); const tx = d.x, ty = chestY(d); let dodged = false;
    // 画面に斜めの雨まじりの突風が吹き荒れ、風の刃が何枚も相手へ
    const [bx, by] = bookOf(a);
    for (let f = 0; f < 30; f++) {
      projs.length = 0; projs.push(() => { for (let q = 0; q < 26; q++) { const x = ((q * 37 + f * 13 * a.dir) % (W + 40) + W + 40) % (W + 40) - 20, y = (q * 53 + f * 9) % 120; segL([x, y], [x + a.dir * 8, y + 4], 1, q % 3 ? '#80c0b0' : '#ffffff'); }
        for (let q = 0; q < 3; q++) { const t = Math.min(1, Math.max(0, (f - q * 5) / 14)); if (t <= 0 || (o.hit && t >= 1)) continue; const x = bx + (tx - bx) * t + (o.hit ? 0 : a.dir * 30 * Math.max(0, t - 0.8)), y = by + (ty - by) * t + (q - 1) * 7; drawCrescent(x, y, a.dir, 7, ['#20483e', '#80c0b0', '#ffffff']); } });
      if (!o.hit && !dodged && f === 10) { dodged = true; resolve(a, d, o, 0, 0); }
      if (o.hit && f === 14) resolve(a, d, o, tx, ty);
      await frame();
    }
    projs.length = 0; await wait(10); } },
  rexcalibur: { name: 'レクスカリバー', el: 'wind', run: async (a, d, o) => {
    await charge(a, SKYZ, 24, true); const [tx, ty] = await aimAt(a, d, o);
    // 巨大な風の刃が十字・斜め十字に何度も切り裂き、最後に大きな風の柱
    const cuts = [[-1, -1, 1, 1], [1, -1, -1, 1], [-1, 0, 1, 0], [0, -1, 0, 1], [-1, -1, 1, 1], [1, -1, -1, 1]];
    for (let c = 0; c < cuts.length; c++) { const [x0, y0, x1, y1] = cuts[c];
      for (let f = 0; f < 4; f++) { const t = (f + 1) / 4; projs.length = 0; projs.push(() => { const p = [tx + x0 * 26, ty + y0 * 26], q = [tx + x0 * 26 + (x1 - x0) * 26 * t, ty + y0 * 26 + (y1 - y0) * 26 * t]; segL(p, q, 4, '#30b0e0'); segL(p, q, 2, '#e0ffff'); segL(p, q, 1, '#ffffff'); }); await frame(); }
      if (c === 1 && o.hit) resolve(a, d, o, tx, ty);
      addPx(tx, ty, 10, SKYZ, 0, 0, 3); }
    for (let f = 0; f < 14; f++) { projs.length = 0; projs.push(() => { for (let y = 0; y < FLOOR; y++) { const w = 6 + Math.sin(y * 0.3 + f) * 3; R(tx - w, y, w * 2, 1, 'rgba(128,240,255,0.5)'); R(tx - w * 0.4, y, w * 0.8, 1, '#ffffff'); } }); if (f === 0) flashA = 0.5; await frame(); }
    projs.length = 0; await wait(10); } },
  // ---------- 光 ----------
  light: { name: 'ライト', el: 'light', run: async (a, d, o) => {
    await charge(a, HOLY, 14); const [tx, ty] = await aimAt(a, d, o);
    // 相手の頭上に光の玉 → 降りてはじける
    for (let f = 0; f < 18; f++) { const y = Math.min(ty, 20 + f * 6), r = Math.min(4, 1 + f / 3); projs.length = 0; projs.push(() => { disc(tx, y, r + 1, '#e8d070'); disc(tx, y, r, '#fff0a0'); disc(tx, y, r - 2, '#ffffff'); }); addPx(tx + Math.random() * 6 - 3, y - 4, 10, HOLY, 0, -0.4, 1); if (y >= ty) break; await frame(); }
    projs.length = 0; ring(tx, ty, 6, HOLY, 18, 1.4); if (o.hit) await resolve(a, d, o, tx, ty); await wait(10); } },
  shine: { name: 'シャイン', el: 'light', run: async (a, d, o) => {
    await charge(a, HOLY, 18); const [tx, ty] = await aimAt(a, d, o);
    // 相手のまわりに光の粒が集まって輝き → 光の輪が何重にも広がってはじける
    for (let f = 0; f < 16; f++) { const g = Math.random() * Math.PI * 2; addPx(tx + Math.cos(g) * 26, ty + Math.sin(g) * 22, 12, HOLY, -Math.cos(g) * 2, -Math.sin(g) * 1.8, 2); projs.length = 0; projs.push(() => disc(tx, ty, Math.round(f / 4), '#ffffff')); await frame(); }
    flashA = 0.5; if (o.hit) resolve(a, d, o, tx, ty);
    for (let f = 0; f < 14; f++) { projs.length = 0; projs.push(() => { for (const r of [f * 3, f * 3 - 8, f * 3 - 16]) if (r > 0) for (let i = 0; i < 40; i++) { const g = i / 40 * Math.PI * 2; R(tx + Math.cos(g) * r, ty + Math.sin(g) * r * 0.9, 1, 1, r === f * 3 ? '#ffffff' : '#fff0a0'); } }); await frame(); }
    projs.length = 0; await wait(10); } },
  resire: { name: 'リザイア', el: 'light', run: async (a, d, o) => {
    await charge(a, PINKL, 18); const [tx, ty] = await aimAt(a, d, o);
    // 桃色の光が相手をつつみ → 光の粒を吸い取って自分が回復
    for (let f = 0; f < 16; f++) { projs.length = 0; projs.push(() => { for (let i = 0; i < 16; i++) { const g = i / 16 * Math.PI * 2 + f * 0.3, r = 18 - f * 0.6; R(tx + Math.cos(g) * r, ty + Math.sin(g) * r * 1.2, 2, 2, i % 2 ? '#ffa0d0' : '#ffffff'); } }); await frame(); }
    projs.length = 0;
    if (o.hit) { await resolve(a, d, o, tx, ty);
      for (let i = 0; i < 18; i++) { for (let q = 0; q < 2; q++) addPx(tx, ty + Math.random() * 10 - 5, 22, PINKL, (a.x - tx) / 22, (chestY(a) - ty) / 22 + (Math.random() - 0.5), 1); await frame(); }
      const hv = a.healQ ? (a.healQ.shift() || 0) : o.dmg;
      if (hv) { a.hp = Math.min(a.max, a.hp + hv); a.disp = a.hp; a.flash = 6; ring(a.x, chestY(a), 12, PINKL, 20, -0.6); popText('+' + hv, a.x, FLOOR + a.dy - 44, '#ffa0d0', 13); } }
    await wait(12); } },
  rexaura: { name: 'レクスオーラ', el: 'light', run: async (a, d, o) => {
    await charge(a, HOLY, 24, true); const [tx, ty] = await aimAt(a, d, o);
    // 相手を囲んで光の柱が6本立ち → まん中へ寄り集まって、大きな光の柱になる
    for (let f = 0; f < 26; f++) {
      const r = f < 12 ? 30 : Math.max(0, 30 - (f - 12) * 3), on = Math.min(6, Math.floor(f / 2) + 1);
      projs.length = 0; projs.push(() => { for (let q = 0; q < on; q++) { const g = q / 6 * Math.PI * 2 + f * 0.08, x = tx + Math.cos(g) * r; const w = 3; R(x - w / 2, 0, w, FLOOR, 'rgba(255,240,160,0.55)'); R(x - 0.5, 0, 1, FLOOR, '#ffffff'); } });
      await frame();
    }
    flashA = 0.9; shake = 10; shakeAmp = 2; if (o.hit) resolve(a, d, o, tx, ty);
    for (let f = 0; f < 18; f++) { const w = 16 - f * 0.6; projs.length = 0; projs.push(() => { R(tx - w, 0, w * 2, FLOOR, 'rgba(255,246,200,0.6)'); R(tx - w * 0.4, 0, w * 0.8, FLOOR, '#ffffff'); }); if (f % 2 === 0) for (let q = 0; q < 4; q++) addPx(tx + Math.random() * 30 - 15, FLOOR - Math.random() * 90, 16, HOLY, 0, -1, 2); await frame(); }
    projs.length = 0; await wait(10); } },
};
const SPELL_ORDER = Object.keys(SPELLS);
/* ===== v31見本:魔道士(男女)の新しいモーション =====
   2回目(ガトー「もう少しシリアスに」):はねる・くるっと回る・本を放り投げる・じたばた・本を抱く・セリフ(むー/…)をやめた。
   リーネ(女)=凛として静か:すっと前へ進み、本を開いてページがめくれる → 空いた手で相手を指さし、指先から放つ。
     追撃=本を開いたまま残像を残して後ろへ下がる → 踏み込みながら360度ターン → 両手で本を押し出して放つ(3回目)。
     必殺=本が手を離れて光をまといながら頭上へ昇る → 両手を広げると足元に魔法陣 → 本が手に戻り、指さして放つ。
     終わり=手を下ろして本を閉じ、構え直す。
   ユーリ(男)=静かで不気味:歩かない。本を差し出すと手を離れて胸の前に浮かび、ページが勝手にめくれる → 手をかざして本から放つ。
     追撃=フードの奥で目が光り、指を鳴らすと本が現れて放つ。必殺=本を頭上に浮かべ、体ごと少し浮いて足元に黒い魔法陣、目が光る。
     終わり=本を閉じて手に戻す。
   魔法そのもの(19種)は今までのまま。魔法の出る場所と、ためるときのポーズだけ差し替える(charge・bookOf) */
const BOOK_O = ['XFF..FFX', 'XFfFFfFX', 'XFFFfFFX', 'XFfFFfFX', 'XXXxxXXX'];
const BOOK_C = ['XXXXX', 'XZZZX', 'XZGZX', 'XZZZX', 'XXXXX', 'xxxxx'];
const BOOK_E = ['XX', 'XZ', 'XG', 'XZ', 'XX', 'xx'];   // 回っている本(横から)
function stampPx(rows, x0, y0, dir, pal) {
  const pts = [];
  rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') pts.push([dir > 0 ? i : r.length - 1 - i, y, r[i]]); });
  for (const [x, y] of pts) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) R(x0 + x + ox, y0 + y + oy, 1, 1, '#16121e');
  for (const [x, y, c] of pts) R(x0 + x, y0 + y, 1, 1, pal[c] || '#ffffff');
}
// 浮かぶ本:u.fbook = { dx, dy, open, spin, flip }(dx は向きに合わせる)
function drawFloatBook(u) {
  const b = u.fbook, pal = SPR[u.kind].pal, x = u.x + u.dir * b.dx, y = FLOOR + u.dy + b.dy + Math.round(Math.sin(T / 9));
  if (b.spin) { const k = ((T / 3) | 0) % 4; const rows = k === 1 || k === 3 ? BOOK_E : BOOK_C; stampPx(rows, x - (rows[0].length >> 1), y - 3, u.dir, pal); return; }
  if (!b.open) { stampPx(BOOK_C, x - 2, y - 3, u.dir, pal); return; }
  stampPx(BOOK_O, x - 4, y - 3, u.dir, pal);
  if (b.flip) { const k = ((T / 4) | 0) % 3, px = x + (k - 1) * u.dir; R(px, y - 4, 1, 1, '#f4ecd4'); R(px, y - 5, 1, 1, '#f4ecd4'); if (k === 1) R(px, y - 6, 1, 1, '#ffffff'); }
}
// 足元の魔法陣(回る2重の輪と、まわりの文字の点)
function drawMageCircle(u) {
  const c = u.mcircle, r = Math.min(c.r, c.t * 1.5), cols = c.cols;
  for (let k = 0; k < 48; k++) { const g = k / 48 * Math.PI * 2 + c.t * 0.04; R(u.x + Math.cos(g) * r, FLOOR + 1 + Math.sin(g) * r * 0.25, 1, 1, cols[k % 3 === 0 ? 0 : 1]); }
  for (let k = 0; k < 24; k++) { const g = k / 24 * Math.PI * 2 - c.t * 0.07; R(u.x + Math.cos(g) * r * 0.6, FLOOR + 1 + Math.sin(g) * r * 0.15, 1, 1, cols[2]); }
  for (let k = 0; k < 6; k++) { const g = k / 6 * Math.PI * 2 + c.t * 0.04; R(u.x + Math.cos(g) * r * 0.82, FLOOR + Math.sin(g) * r * 0.2, 2, 1, cols[0]); }
}
async function bookTo(u, dx, dy, n) {
  const b = u.fbook, sx = b.dx, sy = b.dy;
  for (let i = 1; i <= n; i++) { const t = i / n, e = t * t * (3 - 2 * t); b.dx = sx + (dx - sx) * e; b.dy = sy + (dy - sy) * e; await frame(); }
}
const MAGE_STYLE = {
  // ---------- リーネ(女) ----------
  mage: {
    async pre(a, d, o) {
      if (o.follow) {
        // 本を開いたまま、残像を残してすっと後ろへ下がる → 間をおいて踏み込み、両手で本を押し出す
        a.pose = 'm_open';
        for (let i = 0; i < 10; i++) { a.ghosts.push({ x: a.x, dy: 0, a: 0.35, pose: 'm_open', dir: a.dir }); a.x -= a.dir * 2; await frame(); }
        for (const p of ['m_flip1', 'm_flip2', 'm_open']) { a.pose = p; await wait(4); }
        await wait(4);
        // 3回目(ガトー指示):踏み込みながら360度ターン。ローブがひるがえり、本の光が輪を描く(前→背中→前)
        const fd = a.dir, cx = a.x;
        for (let i = 0; i < 18; i++) {
          a.dir = i >= 5 && i < 13 ? -fd : fd;
          a.pose = i >= 5 && i < 13 ? 'm_turn' : 'm_open';
          a.x = Math.round(cx + fd * 8 * i / 18);
          a.ghosts.push({ x: a.x, dy: 0, a: 0.3, pose: a.pose, dir: a.dir });
          const g = i / 18 * Math.PI * 2; addPx(a.x + Math.cos(g) * 14 * fd, FLOOR - 22 + Math.sin(g) * 4, 12, ['#ffffff', '#fff0a0', '#ffb070'], 0, -0.2, 1);
          await frame();
        }
        a.dir = fd;
        a.pose = 'm_push'; a.x += a.dir * 4; for (let i = 0; i < 6; i++) addPx(a.x + a.dir * 18, FLOOR - 24 + Math.random() * 6 - 3, 10, ['#ffffff', '#d8f0ff'], a.dir * 0.6, 0, 1);
        a.mCast = 'm_push'; a.castAt = [17, -22]; a.mRaise = 'm_catch'; a.castAtUp = [9, -40];
        return;
      }
      // すっと前へ進み、本を開く → ページがめくれる
      a.pose = 'm_open';
      for (let i = 0; i < 12; i++) { a.x += a.dir; await frame(); }
      await wait(6);
      for (const p of ['m_flip1', 'm_flip2', 'm_flip1', 'm_open']) { a.pose = p; await wait(5); }
      if (o.crit) {
        // 本が手を離れ、光をまといながら頭上へゆっくり昇る → 両手を広げ、足元に魔法陣 → カットイン → 本が手に戻る
        a.pose = 'm_release'; a.fbook = { dx: 11, dy: -26, open: true, flip: true };
        await bookTo(a, 7, -60, 26);
        a.pose = 'm_spread'; a.glow = 120; darkTarget = 0.65; a.mcircle = { t: 0, r: 22, cols: ['#ffffff', '#ffb070', '#c03a20'] };
        for (let i = 0; i < 26; i++) { if (i % 2 === 0) addPx(a.x + a.dir * 7 + Math.random() * 12 - 6, FLOOR - 60 + Math.random() * 8, 14, FIRE, 0, 0.5, 1); await frame(); }
        await cutIn(a, 'm_spread', { title: '必殺の一撃', sub: a.wpn });
        await bookTo(a, 7, -40, 12);
        a.fbook = null; a.pose = 'm_catch'; await wait(8);
      }
      a.mCast = 'm_point'; a.castAt = [19, -23]; a.mRaise = 'm_pointup'; a.castAtUp = [15, -34];
    },
    async post(a, d, o) {
      a.mcircle = null; darkTarget = 0;
      // 手を下ろし、本を閉じて静かに構え直す(当たっても外れても同じ)
      await wait(8);
      a.pose = 'm_close'; await wait(o.hit ? 10 : 18);
    },
  },
  // ---------- ユーリ(男) ----------
  mage_m: {
    async pre(a, d, o) {
      if (o.follow) {
        // フードの奥で目が光る → 指を鳴らす(パチン)と、胸の前に本が現れる
        a.pose = 'm_hover_g'; await wait(14);
        a.pose = 'm_snap_g'; await wait(6);
        ring(a.x + a.dir * 9, FLOOR - 35, 4, ['#ffffff', '#ffd040'], 10, 1.2);
        a.fbook = { dx: 16, dy: -27, open: true, flip: true }; for (let i = 0; i < 10; i++) addPx(a.x + a.dir * 16, FLOOR - 27, 12, ['#ffffff', '#c890ff', '#8048e0'], Math.random() * 2 - 1, Math.random() * 2 - 1, 1);
        await wait(10);
        a.mCast = 'm_reach_g'; a.castAt = [16, -27]; a.mRaise = 'm_reachup_g'; a.castAtUp = [16, -27];
        return;
      }
      // 本を差し出す → 手を離れて浮かぶ → ひとりでに開いてページがめくれる
      a.pose = 'm_offer'; await wait(10);
      a.fbook = { dx: 13, dy: -21, open: false };
      a.pose = 'm_hover'; await bookTo(a, 16, -27, 14);
      a.fbook.open = true; a.fbook.flip = true; addPx(a.x + a.dir * 16, FLOOR - 32, 10, ['#ffffff', '#f4ecd4'], 0, -0.4, 1);
      if (o.crit) {
        // 本は頭上へ。体ごと少し浮き、足元に黒い魔法陣、目が光る → カットイン → 本が胸の前へ降りる
        await bookTo(a, 8, -52, 14);
        a.pose = 'm_levit'; a.glow = 120; darkTarget = 0.7; a.mcircle = { t: 0, r: 24, cols: ['#ffffff', '#8048e0', '#3a1880'] };
        for (let i = 0; i < 20; i++) { a.dy = -Math.round(i / 4); if (i % 2) addPx(a.x + Math.random() * 30 - 15, FLOOR - 2, 20, ['#c890ff', '#8048e0', '#3a1880'], 0, -0.8, 1); await frame(); }
        a.pose = 'm_levit_g'; await wait(12);
        await cutIn(a, 'm_levit_g', { title: '必殺の一撃', sub: a.wpn });
        await bookTo(a, 16, -27, 10);
        a.mCast = 'm_reach_g'; a.castAt = [16, -27]; a.mRaise = 'm_reachup_g'; a.castAtUp = [16, -27];
        return;
      }
      await wait(10);
      a.mCast = 'm_reach'; a.castAt = [16, -27]; a.mRaise = 'm_reachup'; a.castAtUp = [16, -27];
    },
    async post(a, d, o) {
      a.mcircle = null; darkTarget = 0;
      if (a.fbook) { a.fbook.open = false; a.fbook.flip = false; a.pose = 'm_hover'; await wait(6); await bookTo(a, 11, -21, 10); a.fbook = null; }
      while (a.dy < 0) { a.dy++; a.pose = 'm_hover'; await wait(2); }
      a.pose = 'idle'; await wait(o.hit ? 6 : 14);
    },
  },
};
// ユーリの大きい魔法(本を掲げる魔法):本を頭上へ上げる
function mageChargeUp(a, raise) {
  if (a.base === 'mage_m' && a.fbook && raise && !a._up) { a._up = true; a.castAtUp = [10, -46]; bookTo(a, 10, -46, 8); }
}
async function spellAttack(a, d, o) {
  a.front = true;
  const ms = o.style || (MAGE_NEW_ON && MAGE_STYLE[a.base]);   // v32見本:陽光は SUNRAY_STYLE
  if (ms) await ms.pre(a, d, o);
  await SPELLS[o.sp].run(a, d, o);
  if (ms) await ms.post(a, d, o);
  a.mCast = a.mRaise = a.castAt = a.castAtUp = a.fbook = a.mcircle = null; a._up = false;
  a.pose = 'idle'; a.glow = 0;
  await wait(12);
  await finish(a, d);
}
const MOVES = {
  slash: [swordAttack, swordCrit], slash_old: [swordAttackOld, swordCritOld], thrust: [thrustAttack, thrustCrit],
  lance: [lanceAttack, lanceCrit], axe: [axeAttack, axeCrit], magic: [magicAttack, magicCrit],
  armor: [armorAttackSel, armorCritSel], bandit: [banditAttack, banditCrit], lance2: [lance2Attack, lance2Crit], fire2: [fire2Attack, fire2Crit],
  bow: [bowAttack, bowCrit], knife: [knifeAttack, knifeCrit], light: [lightAttack, lightCrit],
  cav_sword: [cavSwordAttack, cavSwordCrit], cav_lance: [cavLanceAttack, cavLanceCrit],
  laguz: [laguzAttack, laguzCrit], hero: [heroAttack, heroCrit], fly_lance: [flyLanceAttack, flyLanceCrit], fly_axe: [flyAxeAttack, flyAxeCrit], cav_axe: [cavAxeAttack, cavAxeCrit], cav_bow: [cavBowAttack, cavBowCrit],
  great: [greatAttack, greatCrit], // v1.9.0:漆黒の騎士・アシュナード
  kuro: [kuroAttack, kuroCrit], // v1.9.10:漆黒の騎士(重く、ゆっくり)
  ash: [ashAttack, ashCrit], // v1.9.10:アシュナード(黒い竜に乗る)
  ike: [ikeAttack, ikeCrit], // v1.9.10:アイク(ロード・大剣ラグネル)
};
const act = (a, d, o) => MOVES[a.style][o.crit ? 1 : 0](a, d, o.dmg === undefined ? Object.assign({ dmg: a.st.dmg }, o) : o);
/* ===================== v1.8.0:ゲームとつなぐところ ===================== */
// ゲームの職業 → ドット絵のキャラ。上級職は元の職業と同じ絵。武器の種類が合わないときは武器から選ぶ
const CLASS_SPR = [
  [/剣士|ソードマスター/, (g) => (g === '女' ? 'shizuka' : 'allen')],
  [/ソルジャー|ハルバーディア/, (g) => (g === '女' ? 'soldier_f' : 'soldier')],
  [/バンデット|バーサーカー/, () => 'bandit'],
  [/戦士|ウォーリア/, () => 'warrior'],
  [/アーチャー|スナイパー/, (g) => (g === '女' ? 'archer_f' : 'archer')],
  [/シーフ|アサシン/, (g) => (g === '女' ? 'thief_f' : 'thief')],
  [/ワルキューレ/, () => 'valkyrie'], // v1.9.0:剣を持つ騎馬の戦乙女(光魔法を持つときはクレリックの絵)
  [/クレリック/, () => 'cleric'],
  [/神官|司祭/, () => 'priest'],
  [/重歩兵|ジェネラル/, () => 'armor'],
  [/魔道士|賢者/, (g) => (g === '女' ? 'mage' : 'mage_m')],
  [/ソードナイト|パラディン\(剣/, (g) => (g === '女' ? 'sknight_f' : 'sknight')],
  [/ランスナイト|パラディン\(槍/, (g) => (g === '女' ? 'lknight_f' : 'lknight')],
  [/アクスナイト|パラディン\(斧/, (g) => (g === '女' ? 'aknight_f' : 'aknight')],
  [/ボウナイト|パラディン\(弓/, (g) => (g === '男' ? 'bknight_m' : 'bknight')],
  [/ロード/, () => 'lord'], // v1.9.0
  [/レンジャー/, () => 'ranger'],
  [/ペガサスナイト|ファルコンナイト/, () => 'pegasus'],
  [/ドラゴンナイト|ドラゴンマスター/, (g) => (g === '女' ? 'dragon_f' : 'dragon')],
  [/猫/, (g) => (g === '男' ? 'cat_m' : 'cat')],
  [/虎/, (g) => (g === '女' ? 'tiger_f' : 'tiger')],
  [/タカ/, (g) => (g === '女' ? 'hawk_f' : 'hawk')],
  [/カラス/, (g) => (g === '男' ? 'crow_m' : 'crow')],
  [/獅子/, () => 'lion'], // v2.1.7
  [/竜/, (g) => (g === '女' ? 'rdragon_f' : 'rdragon')],
];
const CASTERS = { light: ['cleric', 'priest'], flame: ['mage', 'mage_m'], thunder: ['mage', 'mage_m'], wind: ['mage', 'mage_m'] };
function famOf(id) {
  if (FAM[id]) return FAM[id];
  if (id === 'thief' || id === 'thief_f') return 'knife';
  if (CHARS[id] && CHARS[id].beast) return 'laguz';
  if (id === 'cleric' || id === 'priest') return 'light';
  return 'magic';
}
const catFam = (c) => (['flame', 'thunder', 'wind'].includes(c) ? 'magic' : c);
// info: { className, gender, race, category(武器の種類), moveType }
function spriteFor(info) {
  const g = info.gender, cat = info.category || '', mv = info.moveType || '';
  // v1.9.0:ボス(漆黒の騎士・アシュナード)は専用の絵
  if (info.special === 'kuro' || info.special === 'ashnard') return info.special;
  for (const [re, f] of CLASS_SPR) {
    if (!re.test(info.className || '')) continue;
    const id = f(g);
    const fam = famOf(id);
    if (!cat || fam === catFam(cat) || (fam === 'light' && cat === 'light')) return id;
    break;   // 武器が合わない(特別なキャラ)→ 武器から選ぶ
  }
  const fem = g === '女';
  switch (cat) {
    case 'sword': return mv === '騎馬' ? (fem ? 'sknight_f' : 'sknight') : fem ? 'shizuka' : 'allen';
    case 'lance': return mv === '騎馬' ? (fem ? 'lknight_f' : 'lknight') : mv === '飛行' ? (fem ? 'pegasus' : 'dragon') : mv === '重装' ? 'armor' : fem ? 'soldier_f' : 'soldier';
    case 'axe': return mv === '騎馬' ? (fem ? 'aknight_f' : 'aknight') : mv === '飛行' ? (fem ? 'dragon_f' : 'dragon') : 'warrior';
    case 'bow': return mv === '騎馬' ? (fem ? 'bknight' : 'bknight_m') : fem ? 'archer_f' : 'archer';
    case 'knife': return fem ? 'thief_f' : 'thief';
    case 'light': return fem ? 'cleric' : 'priest';
    case 'flame': case 'thunder': case 'wind': return fem ? 'mage' : 'mage_m';
    case 'laguz': return fem ? 'tiger_f' : 'tiger';
    default: return fem ? 'shizuka' : 'allen';
  }
}
// 武器の名前 → 武器ごとの動き(投げ武器・魔法の武器・魔法)。合わなければ null(クラスのふだんの動き)
const THROW_BY_NAME = { 手槍: 'te_yari', ショートスピア: 'short_sp', スレンドスピア: 'slend_sp', 手斧: 'te_ono', ショートアクス: 'short_ax', トマホーク: 'tomahawk' };
const MW_BY_NAME = { ソニックソード: 'sonic', ルーンソード: 'rune', フレイムランス: 'flance', ボルトアクス: 'bolt', ブライトボウ: 'bright' };
const SPELL_BY_NAME = Object.fromEntries(Object.entries(SPELLS).map(([k, v]) => [v.name, k]));
const SPELL_DEFAULT = { flame: 'fire', thunder: 'thunder', wind: 'wind', light: 'light' };
function moveFor(id, weaponName, category) {
  const name = String(weaponName || '');
  const tw = THROW_BY_NAME[name];
  if (tw && SPR[id] && SPR[id].throw && THROW_W[tw].kind === SPR[id].throw) return { kind: 'throw', key: tw };
  const mw = MW_BY_NAME[name];
  if (mw && FAM[id] === MW[mw].fam) return { kind: 'mw', key: mw };
  if (isCaster({ base: id }) && CASTERS[category]) {
    let sp = SPELL_BY_NAME[name];
    if (!sp || !canSpell({ base: id }, sp)) sp = SPELL_DEFAULT[category];
    if (sp && canSpell({ base: id }, sp)) return { kind: 'spell', key: sp };
  }
  return null;
}

let wrap = null, running = false, speed = 1, acc = 0, lastSetup = null, maxSteps = 6;
function step() {
  if (!units.s || !units.a) return; update();
  // v1.8.1:HPの表示が0になった瞬間:スローにして K.O.(ゲームに知らせる)
  if (koWatch && koWatch.disp <= 0) {
    const side = koWatch === units.s ? 'left' : 'right'; koWatch = null; slowKo = KO_SLOW_STEPS; koExtra = 60;
    if (onKo) { try { onKo(side); } catch (e) { /* 演出だけ */ } }
  }
  draw(); const w = waiters; waiters = []; w.forEach((r) => r()); }
// v1.8.0:時間で進める(画面のリフレッシュレートが 120Hz などでも同じ速さ)。
// サンプルは 1秒に60コマだったが、ガトー「早すぎる」で ふつう=1秒に STEPS_PER_SEC コマ
// v1.8.1:ガトー「前々回(60)と前回(38)の中間」→ 49。前回の速さは「速度:おそい」(main.js の battle.speed = 49/38)
// v1.8.2:ガトー「もう少しだけ早く」→ 54(1割ほど速く)。おそい は v1.8.0 の 38 のまま(main.js の battle.speed = 54/38)
const STEPS_PER_SEC = 54;
// v1.8.1:とどめのスロー。HPが0になってから KO_SLOW_STEPS コマのあいだ、KO_SLOW 倍ゆっくり(倒れたキャラが消えるまで)
const KO_SLOW = 2.2, KO_SLOW_STEPS = 64;
let slowKo = 0, onKo = null, koExtra = 60, koWatch = null;
let onGuard = null; // v1.8.5:大盾などで防いだ瞬間に呼ぶ
const WARD = ['#ffffff', '#d8f0ff', '#8cc8ff', '#4a90e0'];
let lastT = 0;
function loop(t) {
  if (!running) return;
  const now = typeof t === 'number' ? t : Date.now();
  const dt = lastT ? Math.min(0.1, Math.max(0, (now - lastT) / 1000)) : 0;
  lastT = now;
  if (!fast) {
    acc += dt * STEPS_PER_SEC / (speed || 1) / (slowKo > 0 ? KO_SLOW : 1);
    let n = Math.min(maxSteps, Math.floor(acc));
    acc -= n;
    while (n-- > 0) {
      // v2.0.3:1コマの処理でエラーが出ても、アニメ(と待っている戦闘の進行)を止めない。
      //   前はエラーで requestAnimationFrame が切れ、そのあとの対戦もずっと進まなかった(アーケードの進行不能)
      try { step(); } catch (e) { const w = waiters; waiters = []; w.forEach((r) => r()); if (global.console) console.error(e); }
      // 倒れたキャラが消えきるまではスローのまま(長くても KO_SLOW_STEPS + 60 コマ)
      if (slowKo > 0) { const gone = [units.s, units.a].some((u) => u && u.hp <= 0 && u.alpha > 0); slowKo = gone && slowKo === 1 && koExtra-- > 0 ? 1 : slowKo - 1; }
    }
  }
  global.requestAnimationFrame(loop);
}
// 待っているコルーチンを、絵を出さずに最後まで進める
function flush() {
  fast = true; slowKo = 0; koWatch = null; lethalFx = null;
  for (let i = 0; i < 50 && waiters.length; i++) { const w = waiters; waiters = []; w.forEach((r) => r()); }
}
function mount(container) {
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'ba-wrap';
    wrap.appendChild(cv);
  }
  if (wrap.parentNode !== container) container.appendChild(wrap);
  wrap.hidden = false;
  if (!running) { running = true; lastT = 0; global.requestAnimationFrame(loop); }
}
function unmount() {
  flush();
  running = false;
  if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
}
const unitOf = (side) => (side === 'left' ? units.s : units.a);
const foeOf = (side) => (side === 'left' ? units.a : units.s);
function applyInfo(u, p) {
  u.name = p.name; u.cls = p.cls; u.wpn = p.wpn;
  u.max = Math.max(1, p.max || 1);
  u.hp = Math.max(0, Math.min(u.max, p.hp)); u.disp = u.hp; u.hpFast = false; u.hpRed = 0; u.hpPop = 0;
  if (p.st) u.st = { dmg: p.st.dmg, hit: p.st.hit, crt: p.st.crt, times: p.st.times || 1, eff: !!p.st.eff }; // v1.8.4:eff=特効
  u.elems = (p.elems || []).filter((e) => ELEM_COL[e]); // v1.8.4:属性(パネルの名前の右)
  u.skills = (p.skills || []).slice();
  u.move = p.move || null;
  u.gauge = p.gauge ? { v: p.gauge.gauge, max: p.gauge.max, on: !!p.gauge.transformed } : null; // v1.8.3:化身ゲージ
  applyColor(u, p.color);
  // v2.0.9:変身前のアシュナードは、ふつうの人の肌の色(変身後はメダリオンの力で緑の肌のまま。ガトー指示)
  if (u.base === 'ashnard' && p.ashForm === 1) u.palOv.ashnard = Object.assign({}, u.palOv.ashnard || {}, ASH_HUMAN_PAL);
  // v2.1.6:レンジャーのアイク(クラスチェンジ前)の髪は、ロードのアイクと同じ紺色の青にそろえる(ガトー指示。前はレンジャーのこげ茶のまま)
  if (p.ike && u.base === 'ranger') u.palOv.ranger = Object.assign({}, u.palOv.ranger || {}, IKE_HAIR_PAL);
  // v2.1.0:色黒(ブライス)。肌の色だけを濃くする
  if (p.skin === 'dark' && SPR[u.base] && SPR[u.base].pal && SPR[u.base].pal.S) u.palOv[u.base] = Object.assign({}, u.palOv[u.base] || {}, DARK_SKIN_PAL);
}
const DARK_SKIN_PAL = { S: '#9a6440', s: '#5e3820' };
const IKE_HAIR_PAL = { K: '#141a36', H: '#2a3a78', h: '#4a64b0' }; // tools/battleanim/ike.py の PAL と同じ
const ASH_HUMAN_PAL = { S: '#e0a888', s: '#a86a50', E: '#3a1a14' };
// v1.9.10:アイク(ロード)はラグネルを持つときだけ大剣の絵と動き。ほかの剣はふつうの剣でこれまでの動き(ガトー指示)
const lordSprite = (id, wpn) => (id === 'lord' && wpn && !/ラグネル/.test(wpn) ? 'lord_sword' : id);
function makeGameUnit(p, home, dir) {
  const id = lordSprite(CHARS[p.id] ? p.id : 'allen', p.wpn);
  const u = makeUnit(id, home, dir);
  applyInfo(u, p);
  u.ike = !!p.ike; // v1.9.0:アイクだけの天空
  if (u.beast && p.transformed) u.kind = u.beast;
  u.alpha = u.hp > 0 ? 1 : 0;
  return u;
}
function clearFx() {
  fx.length = 0; texts.length = 0; marks.length = 0; projs.length = 0; frameTimers.length = 0;
  flashA = 0; shake = 0; hShake = 0; darkA = 0; darkTarget = 0; cut = null; ougiBg = null; clones.length = 0;
}
// 2人をそろえる(対戦の始め・援軍・変身・3on3のラウンドごと)
// L, R: { id, name, cls, wpn, hp, max, st:{dmg,hit,crt}, color, transformed, move }
function setup(L, R) {
  flush();
  fast = false;
  clearFx();
  units.s = makeGameUnit(L, 84, 1);
  units.a = makeGameUnit(R, 174, -1);
  lastSetup = { L, R };
  draw();
}
const sideReady = () => !!(units.s && units.a);
// HPを合わせる(減ると数字が赤くなって減っていく。増えるときはすぐ)
function setHp(side, hp, max) {
  if (!sideReady()) return;
  const u = unitOf(side);
  if (max) u.max = Math.max(1, max);
  hp = Math.max(0, Math.min(u.max, hp));
  if (hp > u.hp) { u.hp = hp; u.disp = hp; }
  else u.hp = hp;
  if (fast) u.disp = u.hp;
}
function setStats(side, st) {
  if (!sideReady() || !st) return;
  const u = unitOf(side);
  u.st = { dmg: st.dmg, hit: st.hit, crt: st.crt, times: st.times != null ? st.times : (u.st && u.st.times) || 1, eff: st.eff != null ? !!st.eff : !!(u.st && u.st.eff) }; // v1.8.4:eff=特効
}
// v1.8.1:パネルに出すスキル(キャラ枠に見えているスキル)
function setSkills(side, list) { if (sideReady()) unitOf(side).skills = (list || []).slice(); }
// v2.0.9:クラスの表示を変える(エリートのクラスチェンジ)
function setClass(side, name) { if (sideReady() && name) unitOf(side).cls = name; }
function popAt(side, str, color, size = 9) {
  if (!sideReady()) return;
  const u = unitOf(side);
  popText(str, u.x, FLOOR + u.dy - 50, color, size);
}
// 攻撃1回ぶん(流星・天空などの連続攻撃、勇者の武器の2回目、ぶちかましも含む)
// plan: { recs:[{hit, crit, damage, hpAfter, guarded}], heals:[回復量], ougi:'meteor'など, hpEnd:{left,right} }
async function attack(side, plan) {
  if (!sideReady()) return;
  const a = unitOf(side), d = foeOf(side);
  const q = plan.recs.map((r) => Object.assign({}, r));
  if (!q.length) return;
  a.healQ = (plan.heals || []).slice();
  a.dir = side === 'left' ? 1 : -1; d.dir = -a.dir;
  if (d.alpha <= 0 && d.hp > 0) d.alpha = 1;
  const mv = a.move && !isBeast(a) ? moveFor(a.kind, a.wpn, a.move.category) : null;
  const one = async (first, allowTwo) => {
    const o = { hit: first.hit, crit: first.crit, q, dmg: first.damage || 0 };
    // v1.8.1:『疾風の刃』は、どの職業でもウインドの動き(風をためて、風の刃を飛ばす)
    if (plan.wind) {
      if (first.crit) await cutIn(a, 'cast', { title: '必殺の一撃', sub: '疾風の刃' });
      await spellAttack(a, d, Object.assign(o, { sp: 'wind' }));
      return;
    }
    if (plan.ougi) {
      o.crit = false;
      await ougiAct(a, d, plan.ougi, o);
      return;
    }
    if (mv) {
      o.follow = plan.recs.length - q.length > 0 && !plan.noFollow; // v31見本:2回目の攻撃(追撃)
      if (first.crit && !(mv.kind === 'spell' && MAGE_NEW_ON && MAGE_STYLE[a.base])) await cutIn(a, mv.kind === 'spell' ? 'cast' : 'idle', { title: '必殺の一撃', sub: a.wpn });
      if (mv.kind === 'throw') await throwAttack(a, d, Object.assign(o, { w: mv.key }));
      else if (mv.kind === 'mw') await mwAttack(a, d, Object.assign(o, { mw: mv.key }));
      else await spellAttack(a, d, Object.assign(o, { sp: mv.key }));
      return;
    }
    if (allowTwo && q.length >= 2 && FOLLOW.has(a.base)) o.two = { hit: q[1].hit, crit: q[1].crit, q, dmg: q[1].damage || 0 };
    await act(a, d, o);
  };
  await one(q[0], true);
  plan = Object.assign({}, plan, { ougi: null, wind: false });
  // まだ残っている攻撃(追撃のない職業の2回目など)は、もう一度ふつうに攻撃する
  for (let i = 0; i < 4 && q.length && d.hp > 0; i++) await one(q[0], true);
  a.healQ = null;
  // v1.8.1:HPの表示が0になる前に動きが終わったときは、ここで K.O.
  if (koWatch) { koWatch.disp = 0; const side = koWatch === units.s ? 'left' : 'right'; koWatch = null; if (onKo) { try { onKo(side); } catch (e) { /* 演出だけ */ } } }
  if (plan.hpEnd) { setHp('left', plan.hpEnd.left); setHp('right', plan.hpEnd.right); }
  a.pose = 'idle'; a.front = false; a.dir = side === 'left' ? 1 : -1;
  if (d.hp > 0) { d.pose = 'idle'; d.dir = -a.dir; d.x = d.home; d.alpha = 1; }
  a.x = a.home; a.dy = 0;
}
// その場で働く奥義(咆哮・地の祝福・空の祝福)
async function ougiSelf(side, k, info = {}) {
  if (!sideReady() || !OUGI_SELF[k]) return;
  const a = unitOf(side), d = foeOf(side);
  a.healQ = info.heal != null ? [info.heal] : [];
  if (k === 'roar' && !info.down) {
    // 咆哮が防がれた(護り手・安定):ほえるだけ
    ougiBg = { k, t: 0, phase: 1, x: a.x, y: midY(a) };
    await cutIn(a, a.beast && a.kind !== a.base ? 'roar' : 'idle', { title: OUGI[k].name, sub: '奥義', color: OUGI[k].tcol, accent: OUGI[k].col, band: OUGI[k].band });
    ougiBg = null; a.healQ = null;
    return;
  }
  await ougiAct(a, d, k);
  a.healQ = null;
}
// 化身(on=true)・化身解除(on=false)
async function transform(side, on, st) {
  if (!sideReady()) return;
  const u = unitOf(side);
  if (!u.beast) return;
  if (on === (u.kind === u.beast)) { if (st) setStats(side, st); return; }
  await shift(u, on);
  if (st) setStats(side, st);
}
// v2.1.6:撃破後の会話があるキャラ(アイクモードのグローメル・ブライス・漆黒の騎士)は、倒れても会話が終わるまで残す(ガトー指示)
function holdKo(side, on) {
  if (!sideReady()) return;
  unitOf(side).koHold = !!on;
}
// 残していたキャラを消す(いつもの倒れたときと同じ、点滅しながらアワになって消える)
async function vanish(side) {
  if (!sideReady()) return;
  const d = unitOf(side);
  if (!d.koHold) return;
  d.koHold = false;
  if (d.hp > 0) return;
  d.alpha = 1;
  for (let i = 0; i < 40; i++) {
    d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40;
    koBubbles(d, i);
    await frame();
  }
  d.alpha = 0;
}
// v2.1.7:変身後のアシュナードを倒した(ガトー指示)。アシュナードだけが赤黒い光の粒になって消え、
//   乗っていた黒い竜(ラジャイオン)は乗り手のいないまま、地面へ落ちて倒れる(消えずに残る)
async function ashFall(side) {
  if (!sideReady()) return;
  const d = unitOf(side);
  if (!SPR[d.kind] || !SPR[d.kind].frames.ddown) return vanish(side);
  d.koHold = true;
  const f = d.ashFall = { pose: 'dgone', rider: 1, dy: d.dy || 0 };
  const b = bodyBox(d);
  for (let i = 0; i < 70; i++) {
    f.rider = Math.max(0, 1 - i / 60);
    d.flash = 0;
    if (i % 2 === 0 && f.rider > 0) {
      const x = d.x + (d.dir < 0 ? 4 : -4) + (Math.random() - 0.5) * 16, y = FLOOR + f.dy - b.h * 0.55 - Math.random() * b.h * 0.45;
      fx.push({ x, y, life: 30 + (Math.random() * 16 | 0), max: 46, colors: ['#ff6040', '#c02030', '#5a0a18', '#200008'], vx: (Math.random() - 0.5) * 0.6, vy: -0.3 - Math.random() * 0.4, size: 3, grav: -0.02, bubble: true });
    }
    await frame();
  }
  f.rider = 0;
  for (let i = 0; i < 26; i++) { f.pose = 'dfall'; f.dy = (d.dy || 0) * (1 - i / 26); await frame(); }
  f.pose = 'ddown'; f.dy = 0; shake = Math.max(shake, 10); shakeAmp = 2;
  for (let i = 0; i < 12; i++) addPx(d.x + (Math.random() - 0.5) * 50, FLOOR - 1, 22, DUST, (Math.random() - 0.5) * 1.2, -0.4 - Math.random() * 0.5, 2);
  for (let i = 0; i < 30; i++) await frame();
}
// 倒れた(ポイズン・暴発など、攻撃以外で)
async function ko(side) {
  if (!sideReady()) return;
  const d = unitOf(side);
  for (let i = 0; i < 40 && d.alpha > 0; i++) {
    d.flash = (i % 6 < 3) ? 2 : 0; d.alpha = 1 - i / 40;
    koBubbles(d, i);
    await frame();
  }
  d.alpha = 0;
}
// ダメージ(攻撃以外:ポイズン・燃焼・暴発)
function hurt(side, dmg, hpAfter, color) {
  if (!sideReady()) return;
  const u = unitOf(side);
  u.flash = 8; u.pose = 'hurt';
  popText(String(dmg), u.x, FLOOR - 42, color || '#c890ff', 11);
  setHp(side, hpAfter);
  setTimeoutFrames(16, () => { if (u.pose === 'hurt') u.pose = 'idle'; });
}
function heal(side, n, cols) {
  if (!sideReady() || !n) return;
  const u = unitOf(side);
  ring(u.x, midY(u), 14, cols || LEAF, 24, -0.6);
  for (let i = 0; i < 10; i++) addPx(u.x + (Math.random() * 20 - 10), FLOOR + u.dy - 4 - Math.random() * 20, 26, cols || LEAF, 0, -0.9, 1);
  popText('+' + n, u.x, FLOOR + u.dy - 44, '#70f090', 13);
}
function sleep(side, on) { if (sideReady()) unitOf(side).sleep = on ? 9999 : 0; }
// v1.8.3:化身ゲージ({ gauge, max, transformed })
function setGauge(side, g) {
  if (!sideReady()) return;
  const u = unitOf(side);
  u.gauge = g ? { v: g.gauge, max: g.max || (u.gauge && u.gauge.max) || 20, on: !!g.transformed } : null;
}
// v1.8.3:補正を頭の上に出す。list:[{ label:'攻撃', v:3 }, ...](0 は出さない)
// v1.8.4:elems(属性)があれば、1行目に「炎属性」(属性の色)。補正がなくても属性は出す
// v1.9.3:off(属性の補正が無効のとき、その理由)があれば「炎属性 無効(相性)」を灰色で
function bonusTag(side, list, elems, off) {
  if (!sideReady() || fast) return;
  const items = (list || []).filter((x) => x.v).map((x) => ({ text: `${x.label}${x.v > 0 ? '+' : ''}${x.v}`, v: x.v }));
  const el = (elems || []).filter((e) => ELEM_COL[e]);
  if (!items.length && !el.length) return;
  const elCol = el.length ? (ELEM_COL[el[0]][0] === '#4b2a6e' ? '#c8a0ff' : ELEM_COL[el[0]][0] === '#f3edd0' ? '#fff6c8' : ELEM_COL[el[0]][0]) : null;
  const lines = el.length ? [off ? [{ text: el.join('+') + '属性', v: 0, col: '#8a90a8' }, { text: `無効(${off})`, v: 0, col: '#ff8a7a' }] : [{ text: el.join('+') + '属性', v: 0, col: elCol }]] : [];
  for (let i = 0; i < items.length; i += 2) lines.push(items.slice(i, i + 2));
  unitOf(side).bonusTag = { lines, at: Date.now() };
}
function glow(side, n = 40) { if (sideReady()) unitOf(side).glow = n; }
// v1.9.3:属性の補正が無効(相性の不利・能力勝負)のとき、パネルの属性の札を暗くして斜線を引く
function elemOff(side, on) { if (sideReady()) unitOf(side).elemOff = !!on; }
// v1.9.3:状態異常のマーク(名前の並び。例:['ポイズン','睡眠'])。空ならマークを消す
function setAilments(side, list) { if (sideReady()) unitOf(side).ail = (list || []).filter(Boolean); }

global.BattleAnim = {
  mount, unmount, setup, setHp, setStats, setSkills, setClass, attack,
  ougiSelf, transform, ko, holdKo, vanish, ashFall, hurt, heal, sleep, glow, popAt, setGauge, bonusTag, elemOff, setAilments, ailmentMarks,
  flush, spriteFor, moveFor, setTime, getTime: () => timeOfDay, setWeather, getWeather: () => weather, WEATHERS, setStage, getStage: () => stage, STAGES, INDOOR, setScene, getScene: () => ({ stage, time: timeOfDay, weather }), resolveScene, previewScene, TIMES, SCENE_LABELS,
  onKo: (f) => { onKo = f || null; }, // v1.8.1:HPが0になった瞬間に呼ぶ(side)
  onGuard: (f) => { onGuard = f || null; }, // v1.8.5:大盾・翼の守護・影・キャンセルで防いだ瞬間に呼ぶ(rec)
  setSpeed: (s) => { speed = s || 1; },
  // v1.9.9:情報ウィンドウ(下の名前・HP・ATKなどのパネルと状態異常の札)を閉じる/開く
  setHud: (on) => { hudOff = !on; }, getHud: () => !hudOff,
  setFrame: (v) => { frameStyle = v === 'gold' ? 'gold' : 'normal'; }, getFrame: () => frameStyle, // v2.0.7:情報ウィンドウの枠
  isFast: () => fast,
  // テスト用
  _bg: () => bg, _fg: () => (fgOn ? fg : null), // 見本v40:手前の背景(テスト用) // v1.9.9:背景の絵(テスト用)
  _units: () => units, _hpLayout: hpLayout, _turbo: (n) => { maxSteps = n || 6; }, _step: (n = 1) => { for (let i = 0; i < n; i++) step(); }, _catNew: (on) => { CAT_NEW_ON = !!on; }, _soldierFollow: (on) => { SOLDIER_FOLLOW_ON = !!on; }, _flyFollow: (on) => { FLY_FOLLOW_ON = !!on; for (const k of ['pegasus', 'dragon', 'dragon_f']) { if (on) FOLLOW.add(k); else FOLLOW.delete(k); } }, _flyCritShort: (on) => { FLY_CRIT_SHORT = !!on; }, _cavFollow: (on) => { CAV_FOLLOW_ON = !!on; for (const k of CAV_FOLLOW) { if (on) FOLLOW.add(k); else FOLLOW.delete(k); } }, _sprites: () => Object.keys(SPR), _frames: (id) => Object.keys((SPR[id] || {}).frames || {}), _follow: (id) => FOLLOW.has(id), _hairKeys: (id) => HAIR_KEYS_BY[id], _chars: CHARS, _ougi: OUGI_ORDER, _mageNew: (on) => { MAGE_NEW_ON = !!on; }, _sunray: (on) => { SUNRAY_ON = !!on; }, _armorNew: (on) => { ARMOR_NEW_ON = !!on; if (on) FOLLOW.add('armor'); else FOLLOW.delete('armor'); },
};
})(window);
