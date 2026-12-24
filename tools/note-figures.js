/* note 記事用の扉絵と追加図の生成スクリプト。
 * tools/figures.js と同じく、開発サーバー上の index.html のコンソールで読み込み、await NOTEFIG.all() を実行する。
 */
(() => {
'use strict';
const L = window.__lab, { VW, VH, GT, CW, CH } = L.consts;
const FONT = '"Hiragino Sans","Noto Sans JP",system-ui,sans-serif';
const C = { bg: '#0d1024', panel: '#161a36', text: '#dfe3ff', dim: '#a3a9d6', acc: '#ffd39c', line: '#2a3060' };
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
function snap() { L.render(); const [c, x] = mk(VW, VH); x.putImageData(new ImageData(new Uint8ClampedArray(L.img.data), VW, VH), 0, 0); return c; }
function trailCanvas(map = v => v) { const [c, x] = mk(CW, CH), id = x.createImageData(CW, CH); for (let i = 0; i < CW * CH; i++) { const v = map(L.trail[i]); id.data.set([v, v, v, 255], i * 4); } x.putImageData(id, 0, 0); return c; }
function text(x, s, px, py, size, color = C.text, align = 'left', weight = 'normal') { x.font = `${weight} ${size}px ${FONT}`; x.fillStyle = color; x.textAlign = align; x.fillText(s, px, py); x.textAlign = 'left'; }
function base(w, h, title) { const [c, x] = mk(w, h); x.fillStyle = C.bg; x.fillRect(0, 0, w, h); text(x, title, 40, 58, 32, C.acc, 'left', 'bold'); return { c, x }; }
function arrow(x, x0, y0, x1, y1) { x.strokeStyle = x.fillStyle = C.acc; x.lineWidth = 4; const a = Math.atan2(y1 - y0, x1 - x0); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1 - 10 * Math.cos(a), y1 - 10 * Math.sin(a)); x.stroke(); x.beginPath(); x.moveTo(x1, y1); for (const s of [-0.5, 0.5]) x.lineTo(x1 - 18 * Math.cos(a + s), y1 - 18 * Math.sin(a + s)); x.fill(); }
async function save(c, name) { const r = await fetch('/save?path=docs/img/' + name, { method: 'POST', body: c.toDataURL('image/png') }); if (!r.ok) throw new Error(name); return `${name} ${c.width}x${c.height}`; }
function walk(keys, n) { keys.forEach(k => L.keys.add(k)); for (let k = 0; k < n; k++) L.step(); L.keys.clear(); }

// 指定した場所から歩かせて、画面・トレイル・プレイヤー位置を返す
function scene(wx, y, script, snow = false) {
  L.paused = true; L.ghost = false; L.setAuto(false); L.keys.clear(); L.camLock = false; L.snowfall = snow; L.noFish = true; L.showMap = false;
  L.warp(wx); L.player.y = y; L.resetTrails(); walk([], 40);
  for (const [k, n] of script) walk(k, n);
  return { img: snap(), trail: trailCanvas(), sx: Math.round(L.player.x) - L.camXi, cx: Math.round(L.player.x) - L.originX, gy: Math.round(L.player.y) };
}
const R = 'arrowright', D = 'arrowdown', U = 'arrowup';
const PATH = [[[R], 26], [[R, D], 22], [[R], 34]];
const snowS = () => scene(300, 42, PATH, true);
const grassS = () => scene(960, 42, PATH);
const waterS = () => scene(1480, 42, PATH);

async function cover() {
  const W = 1280, H = 670, S = 4, [c, x] = mk(W, H), shots = [snowS(), grassS(), waterS()];
  const cut = [[0, 0], [452, 400], [880, 828], [W, W]]; // 斜めの境界（上端x, 下端x）
  shots.forEach((s, i) => {
    const mid = (cut[i][1] + cut[i + 1][1]) / 2 + 40;
    const ox = Math.max(cut[i + 1][0] - VW * S, Math.min(Math.min(cut[i][0], cut[i][1]), Math.round((mid - s.sx * S) / S) * S));
    x.save(); x.beginPath(); x.moveTo(cut[i][0], 0); x.lineTo(cut[i + 1][0], 0); x.lineTo(cut[i + 1][1], H); x.lineTo(cut[i][1], H); x.clip();
    x.drawImage(s.img, ox, H - VH * S, VW * S, VH * S); x.restore();
  });
  x.strokeStyle = '#fff3dc'; x.lineWidth = 6;
  for (const [a, b] of cut.slice(1, 3)) { x.beginPath(); x.moveTo(a, -4); x.lineTo(b, H + 4); x.stroke(); }
  const g = x.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, 'rgba(13,16,36,.88)'); g.addColorStop(0.7, 'rgba(13,16,36,.62)'); g.addColorStop(1, 'rgba(13,16,36,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, 330);
  const t = (s, y, size, col) => { x.font = `900 ${size}px ${FONT}`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#0d1024'; x.strokeText(s, W / 2, y); x.fillStyle = col; x.fillText(s, W / 2, y); x.textAlign = 'left'; };
  t('1枚の8bitテクスチャで', 92, 46, C.acc);
  t('雪・草・水に足跡を残す', 182, 88, '#ffffff');
  t('2Dトレイル表現の仕組み', 246, 34, C.text);
  return save(c, 'cover.png');
}

async function overview() {
  const S = 4, w = 96, h = 62, { c, x } = base(1280, 760, '同じ歩き方でも、読み方が違えば見た目が変わる');
  [[snowS(), '雪：90以上でへこむ'], [grassS(), '草：44以上で完全に倒れる'], [waterS(), '水：新しく塗られた所から波']].forEach(([s, cap], i) => {
    const px = 40 + i * 408, top = Math.max(0, Math.min(CH - h, s.gy - 38)), left = 74;
    text(x, 'トレイルキャンバス', px, 108, 20, C.dim);
    x.drawImage(s.trail, s.cx - left, top, w, h, px, 122, w * S, h * S);
    arrow(x, px + w * S / 2, 376, px + w * S / 2, 424);
    x.drawImage(s.img, s.sx - left, GT + top, w, h, px, 430, w * S, h * S);
    x.strokeStyle = C.line; x.lineWidth = 2; x.strokeRect(px, 122, w * S, h * S); x.strokeRect(px, 430, w * S, h * S);
    text(x, cap, px + w * S / 2, 718, 24, C.text, 'center', 'bold');
  });
  return save(c, 'overview.png');
}

async function canvasRules() {
  const { c, x } = base(1280, 900, 'トレイルキャンバスの更新ルール');
  const box = (px, py, w, h, s, on) => { x.fillStyle = on ? '#2b3a78' : C.panel; x.fillRect(px, py, w, h); x.strokeStyle = on ? C.acc : C.line; x.lineWidth = 3; x.strokeRect(px, py, w, h); text(x, s, px + w / 2, py + h / 2 + 8, 22, C.text, 'center', 'bold'); };
  // ① ピンポン
  text(x, '① 2枚を交互に使う（ピンポン）', 40, 116, 24, C.text, 'left', 'bold');
  ['フレーム 1', 'フレーム 2', 'フレーム 3'].forEach((n, i) => {
    const px = 40 + i * 408, f = i % 2 === 1; text(x, n, px, 154, 20, C.dim);
    box(px, 168, 150, 80, f ? 'B を読む' : 'A を読む'); arrow(x, px + 158, 208, px + 226, 208); box(px + 234, 168, 150, 80, f ? 'A に書く' : 'B に書く', true);
  });
  // ② フェード（1フレームにつき3ずつ減る）
  text(x, '② 毎フレーム少しずつ暗くする（1フレームに3段階）', 40, 318, 24, C.text, 'left', 'bold');
  const dot = (px, py, fn, cell = 10) => { for (let j = 0; j < 13; j++) for (let i = 0; i < 17; i++) { const v = Math.max(0, Math.min(255, Math.round(fn(i - 8, j - 6)))); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(px + i * cell, py + j * cell, cell, cell); } x.strokeStyle = C.line; x.lineWidth = 2; x.strokeRect(px, py, 17 * cell, 13 * cell); };
  const boot = (dx, dy) => Math.min(1, 1.3 * Math.exp(-((dx / 2.7) ** 2) - (dy / 1.8) ** 2)) * 255;
  [0, 15, 30, 45, 60, 75].forEach((n, i) => { const px = 40 + i * 206; dot(px, 340, (a, b) => boot(a, b) - 3 * n); text(x, `${n}フレーム後`, px + 85, 500, 19, C.dim, 'center'); });
  // ④ max 合成
  text(x, '④ 重なったら「明るい方」を残す', 40, 570, 24, C.text, 'left', 'bold');
  const a = (i, j) => 0.6 * boot(i + 2, j), b = (i, j) => 0.6 * boot(i - 2, j), cell = 15;
  const wd = 17 * cell;
  dot(40, 600, a, cell); text(x, '今の値', 40 + wd / 2, 830, 21, C.dim, 'center');
  text(x, '＋', 316, 710, 30, C.acc, 'center', 'bold');
  dot(337, 600, b, cell); text(x, '新しいスタンプ', 337 + wd / 2, 830, 21, C.dim, 'center');
  arrow(x, 604, 698, 650, 698);
  dot(662, 600, (i, j) => Math.max(a(i, j), b(i, j)), cell); text(x, '○ 大きい方を残す', 662 + wd / 2, 830, 21, '#9fe0a0', 'center', 'bold');
  dot(985, 600, (i, j) => a(i, j) + b(i, j), cell); text(x, '× 足すと白くつぶれる', 985 + wd / 2, 830, 21, '#ff8d9c', 'center', 'bold');
  text(x, '同じ場所を何度踏んでも、値が上がり続けることはない', 40, 876, 20, C.dim);
  return save(c, 'canvas-rules.png');
}
async function full(name, s) { const [c, x] = mk(VW * 4, VH * 4); x.drawImage(s.img, 0, 0, VW * 4, VH * 4); return save(c, name); }
async function all() { const out = []; for (const f of [cover, overview, canvasRules, () => { L.hares.length = 0; /* 木と重なって見えるうさぎを外す */ return full('snow-scene.png', snowS()); }, () => full('grass-scene.png', grassS()), () => full('water-scene.png', waterS())]) out.push(await f()); return out; }
window.NOTEFIG = { all, cover, overview, canvasRules };
})();
