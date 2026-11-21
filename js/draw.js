// 繪圖：飛船紙娃娃、船員大頭照、太空背景、跑船畫面（全部 Canvas 程式繪製，不用圖檔）
window.G = window.G || {};
(function () {
const G = window.G, D = G.D;
const Dr = G.draw = {};
Dr.GL = 0.25;   // 像素風：低解析度畫布，光暈縮小
const P = id => D.PARTS[id] || {};
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }
function shade(hex, k) { // k>0 變亮、k<0 變暗
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
Dr.shade = shade;
// 第 10 輪：陣營 LOGO 改用使用者提供的圖（assets/logo/{陣營}.png，128×128）
const LOGO_IMG = {};
D.FACTIONS.forEach(f => { const im = new Image(); im.onload = () => { Object.keys(THUMB).forEach(k => delete THUMB[k]); }; im.src = 'assets/logo/' + f.id + '.png'; LOGO_IMG[f.id] = im; });
function drawLogo(ctx, id, x, y, size, alpha) {   // 左上角 x,y、邊長 size
  const im = LOGO_IMG[id]; if (!im || !im.complete || !im.naturalWidth) return;
  ctx.save(); if (alpha != null) ctx.globalAlpha *= alpha; ctx.imageSmoothingEnabled = true; ctx.drawImage(im, x, y, size, size); ctx.restore();
}
Dr.drawLogo = drawLogo;
function glowStroke(ctx, color, w, blur) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.shadowColor = color; ctx.shadowBlur = blur * Dr.GL; ctx.stroke(); ctx.shadowBlur = 0; }

// ---------------- 飛船紙娃娃（船頭朝右，原點在主船身中心）----------------
// 第 3 輪：依使用者草圖重新設計——細長主船身（龍骨）在上、大型貨倉吊在下方；
//   甲板由後往前：飛彈發射塊 → 指揮台塔 → 一排砲台；艦尾是疊在一起的引擎噴口（鋸齒火焰），艦首有尖有鈍
const box = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) }; };
// 像素風平塗方塊：上緣受光、下緣陰影、接縫、黑外框
function slab(ctx, pts, col, seam, o) {
  o = o || {};
  const B = box(pts), h = B.b - B.t;
  poly(ctx, pts); ctx.fillStyle = col; ctx.fill();
  ctx.save(); poly(ctx, pts); ctx.clip();
  ctx.fillStyle = shade(col, 0.3); ctx.fillRect(B.l, B.t, B.r - B.l, Math.max(2, h * (o.lit || 0.18)));
  ctx.fillStyle = shade(col, -0.36); ctx.fillRect(B.l, B.b - h * 0.24, B.r - B.l, h * 0.24 + 1);
  if (seam) { ctx.strokeStyle = shade(col, -0.5); ctx.lineWidth = 1.4; ctx.beginPath(); for (let x = B.l + seam; x < B.r - 3; x += seam) { ctx.moveTo(x, B.t); ctx.lineTo(x, B.b); } if (o.mid) { ctx.moveTo(B.l, B.t + h * o.mid); ctx.lineTo(B.r, B.t + h * o.mid); } ctx.stroke(); }
  ctx.restore();
  poly(ctx, pts); ctx.strokeStyle = '#05080a'; ctx.lineWidth = o.lw || 2.4; ctx.stroke();
  return B;
}
const SPINE = [
  { pts: [[-125, -8], [-112, -12], [88, -12], [98, -4], [98, 8], [88, 12], [-125, 12]], top: -12, bot: 12, front: 98, rear: -125 },
  { pts: [[-128, -9], [-110, -12], [58, -12], [102, -2], [102, 6], [62, 12], [-128, 12]], top: -12, bot: 12, front: 102, rear: -128 },
  { pts: [[-132, -8], [-100, -14], [70, -14], [106, -2], [106, 4], [70, 12], [-132, 12]], top: -14, bot: 12, front: 106, rear: -132 },
  { pts: [[-126, -14], [-104, -17], [70, -17], [102, -6], [102, 10], [74, 18], [-126, 18]], top: -17, bot: 18, front: 102, rear: -126 },
  { pts: [[-130, -10], [82, -10], [102, 0], [102, 8], [82, 14], [-130, 14]], top: -10, bot: 14, front: 102, rear: -130 },
  // 第 5 輪：A 型重載（方正大肚子）、B 型快遞（細長尖）
  { pts: [[-132, -16], [-120, -21], [76, -21], [94, -11], [94, 14], [80, 24], [-132, 24]], top: -21, bot: 24, front: 94, rear: -132 },
  { pts: [[-120, -5], [-100, -10], [40, -10], [104, -1], [104, 2], [40, 8], [-120, 8]], top: -10, bot: 8, front: 104, rear: -120, bowAt: 80 },
  { pts: [[-126, -6], [-106, -12], [64, -12], [100, -3], [100, 6], [64, 12], [-126, 12]], top: -12, bot: 12, front: 100, rear: -126 },   // 7：藍星碳纖維
];
Dr.HULL = SPINE;
// 鋸齒火焰（草圖的引擎尾焰）
function flameZig(ctx, x, y, h, L, glow) {
  ctx.globalCompositeOperation = 'lighter';
  const f = (len, hh, col) => { ctx.fillStyle = col; poly(ctx, [[x, y - hh], [x - len * 0.45, y - hh * 0.85], [x - len * 0.3, y - hh * 0.3], [x - len * 0.75, y - hh * 0.45], [x - len, y], [x - len * 0.75, y + hh * 0.45], [x - len * 0.3, y + hh * 0.3], [x - len * 0.45, y + hh * 0.85], [x, y + hh]]); ctx.fill(); };
  f(L, h, glow); f(L * 0.55, h * 0.55, '#ffffff');
  ctx.globalCompositeOperation = 'source-over';
}
function nozzle(ctx, x, y, s, col, glow) {
  slab(ctx, [[x, y - 4 * s], [x - 11 * s, y - 7 * s], [x - 11 * s, y + 7 * s], [x, y + 4 * s]], shade(col, -0.2), 0, { lw: 1.8 });
  ctx.fillStyle = glow; ctx.fillRect(x - 11.5 * s, y - 5 * s, 2, 10 * s);
}
// 第 27 輪：飛船＋無人機（無人機只在完整飛船上畫，單一零件縮圖不畫）
Dr.ship = function (ctx, ship, look, t, o) {
  shipBody(ctx, ship, look, t, o);
  if (ship.drones && !(o && o.only)) Dr.drones(ctx, ship.drones, look, t);
};
function shipBody(ctx, ship, look, t, o) {
  if (Dr.shipSprOk && Dr.shipSprOk(ship)) { Dr.shipSpr(ctx, ship, look, t, o); return; }   // 第 14 輪：有美術圖就用美術圖
  o = o || {};
  const L = look || D.START_LOOK, hp = P(ship.hull), SP = SPINE[hp.v || 0];
  const PCL = L.pc || {}, base = PCL.hull || L.hull || '#3f5f5c', trim = L.trim || '#ff4d5a', glow = L.glow || '#2fe6ff';   // 原色（空字串）時舊造型用預設色   // 第 6 輪：零件顏色全部可自訂（沒選就跟船身塗裝）
  const T = SP.top, Bt = SP.bot, F = SP.bowAt || SP.front, R = SP.rear, ym = (T + Bt) / 2;   // bowAt：艦首接在船身哪裡（尖船身要往後接）
  const fl = (o.flame == null ? 1 : o.flame) * (0.85 + Math.sin(t * 28) * 0.1 + Math.random() * 0.08);
  const sh = k => !o.only || o.only === k;   // o.only：只畫某個部位（商店縮圖用）
  ctx.save(); ctx.lineJoin = 'miter';
  // ---- 引擎（艦尾）：外殼＋疊在一起的噴口＋鋸齒火焰 ----
  if (sh('engine')) {
  const ep = P(ship.engine), ev = ep.v || 0;
  const NZ = [[ym], [ym - 7, ym + 8], [ym + 2], [ym - 9, ym + 1, ym + 11], [ym - 8, ym + 9]][ev];
  const ns = [1, 1, 0.8, 0.9, 1.4][ev], hx = R - 22;
  NZ.forEach(y => flameZig(ctx, hx - 11 * ns, y, 6 * ns, (ev === 4 ? 90 : ev === 3 ? 75 : 55) * fl, glow));
  if (ev === 2) { // 太陽帆
    ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = trim; poly(ctx, [[R + 20, T], [R - 34, T - 64], [R - 6, T - 2]]); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(R + 20, T); ctx.lineTo(R - 34, T - 64); ctx.lineTo(R - 6, T - 2); glowStroke(ctx, trim, 1.4, 6);
  }
  const hcol = PCL.engine || shade(base, -0.12);
  slab(ctx, [[R + 6, T - 3], [hx + 4, T - 5], [hx, ym - (ev === 4 ? 18 : 13)], [hx, ym + (ev === 4 ? 20 : 15)], [hx + 4, Bt + 4], [R + 6, Bt + 2]], hcol, 8);
  if (ev === 4) { ctx.beginPath(); ctx.arc(hx + 12, ym, 11, 0, TAU); ctx.fillStyle = shade(base, -0.4); ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.arc(hx + 12, ym, 5 + Math.sin(t * 6), 0, TAU); ctx.fillStyle = glow; ctx.fill(); }
  NZ.forEach(y => nozzle(ctx, hx, y, ns, hcol, glow));
  }
  // 第 7 輪：鍍金船殼＝大後掠翼（畫在貨倉後面）
  if (hp.v === 2 && sh('hull')) {
    slab(ctx, [[0, Bt - 2], [-178, Bt + 58], [-150, Bt + 64], [-60, Bt + 10]], shade(base, -0.15), 30, { lw: 2.2 });   // 下翼（大後掠）
    ctx.beginPath(); ctx.moveTo(0, Bt - 2); ctx.lineTo(-178, Bt + 58); glowStroke(ctx, trim, 1.6, 6);
    slab(ctx, [[-30, T + 2], [-172, T - 52], [-146, T - 56], [-70, T + 2]], shade(base, -0.05), 28, { lw: 2.2 });   // 上翼
    ctx.beginPath(); ctx.moveTo(-30, T + 2); ctx.lineTo(-172, T - 52); glowStroke(ctx, trim, 1.6, 6);
    ctx.fillStyle = glow; ctx.fillRect(-174, T - 54, 4, 3); ctx.fillRect(-180, Bt + 56, 4, 3);   // 翼尖燈
  }
  // ---- 貨倉（吊在主船身下方）----
  if (ship.cargo && sh('cargo')) {
    const cp = P(ship.cargo), cv = cp.v || 0, b = Bt - 2, pc = PCL.cargo || shade(base, -0.08);
    ctx.fillStyle = '#1a2224'; [-60, -10, 30].forEach(x => ctx.fillRect(x, b - 2, 6, 8));   // 吊架
    let B;
    if (cv === 0) B = slab(ctx, [[-72, b + 3], [8, b + 3], [14, b + 9], [14, b + 26], [-66, b + 26], [-72, b + 20]], pc, 20, { mid: 0.5 });
    if (cv === 1) B = slab(ctx, [[-98, b + 2], [-62, b + 2], [-56, b + 8], [-22, b + 8], [-16, b + 2], [38, b + 2], [56, b + 10], [56, b + 44], [-92, b + 44], [-98, b + 38]], pc, 36, { mid: 0.55 });
    if (cv === 2) { // 圓筒冷凍槽（草圖下方那艘）
      const x0 = -92, x1 = 46, y0 = b + 4, y1 = b + 38, r = 14, cc = shade(pc, 0.2);
      ctx.beginPath(); ctx.moveTo(x0 + r, y0); ctx.lineTo(x1 - r, y0); ctx.arc(x1 - r, (y0 + y1) / 2, (y1 - y0) / 2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x0 + r, y1); ctx.arc(x0 + r, (y0 + y1) / 2, (y1 - y0) / 2, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
      ctx.fillStyle = cc; ctx.fill(); ctx.save(); ctx.clip();
      ctx.fillStyle = shade(cc, 0.4); ctx.fillRect(x0, y0, x1 - x0, 7); ctx.fillStyle = shade(cc, -0.35); ctx.fillRect(x0, y1 - 8, x1 - x0, 8);
      ctx.fillStyle = shade(cc, -0.45); for (let x = x0 + 18; x < x1 - 6; x += 22) ctx.fillRect(x, y0, 3, y1 - y0);
      ctx.fillStyle = '#2b3a40'; ctx.fillRect(x0, (y0 + y1) / 2 - 1.5, x1 - x0, 3);
      ctx.restore(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#e8fbff'; ctx.fillRect(-30, b + 13, 6, 6); ctx.fillStyle = '#4dd2ff'; ctx.fillRect(-29, b + 14, 4, 4);
      B = { l: x0, r: x1, t: y0, b: y1 };
    }
    if (cv === 3) { // 斜肋大礦艙（草圖右邊那艘）
      B = slab(ctx, [[-112, b + 2], [78, b + 2], [62, b + 50], [-84, b + 50], [-112, b + 24]], pc, 0);
      ctx.save(); poly(ctx, [[-112, b + 2], [78, b + 2], [62, b + 50], [-84, b + 50], [-112, b + 24]]); ctx.clip();
      ctx.strokeStyle = shade(pc, -0.5); ctx.lineWidth = 3; ctx.beginPath(); for (let x = -100; x < 70; x += 26) { ctx.moveTo(x, b + 4); ctx.lineTo(x + 20, b + 48); } ctx.stroke(); ctx.restore();
      ctx.fillStyle = shade(pc, -0.45); ctx.fillRect(-70, b + 38, 120, 3);
    }
    // 陣營徽章貼在貨倉側面
    if (L.decal && D.FAC[L.decal] && B) { const z = Math.min(30, B.b - B.t - 4); drawLogo(ctx, L.decal, B.r - z - 8, B.t + 2, z); }
    if (B && cv !== 2) { ctx.fillStyle = trim; ctx.fillRect(B.l + 10, B.b - 7, 40, 3); ctx.fillStyle = '#05080a'; for (let x = B.l + 12; x < B.l + 50; x += 8) ctx.fillRect(x, B.b - 7, 3, 3); }
  }
  // ---- 主船身（龍骨）----
  if (sh('hull')) {
  if (hp.v === 2) slab(ctx, [[-128, -6], [-120, -32], [-104, -32], [-96, -12]], base, 0);   // 鍍金尾翼
  slab(ctx, SP.pts, base, 24, { mid: 0.45 });
  if (hp.v === 3) { // 裝甲船殼：一片一片重疊的鎧甲板＋背脊
    let pi = 0; for (let x = R + 14; x < F - 26; x += 26, pi++) slab(ctx, [[x - 2, T - 1], [x + 30, T - 1], [x + 32, Bt - 10], [x + 22, Bt + 3], [x - 4, Bt + 3]], shade(base, pi % 2 ? 0.16 : -0.12), 0, { lw: 2, lit: 0.3 });   // 重疊的鎧甲板（凸出船身）
    slab(ctx, [[R + 20, T + 1], [R + 30, T - 6], [F - 40, T - 6], [F - 30, T + 1]], shade(base, -0.3), 18, { lw: 1.6 });
    [[-60], [10]].forEach(([x]) => slab(ctx, [[x, T - 4], [x + 8, T - 16], [x + 14, T - 4]], shade(base, -0.3), 0, { lw: 1.6 }));   // 背上的護甲尖刺
  }
  if (hp.v === 1 || hp.v === 7) { // 標準／碳纖維：一節一節的圓形節點
    [-96, -50, -4, 42].forEach(x => { const rr = (Bt - T) / 2 + 4; ctx.beginPath(); ctx.arc(x, ym, rr, 0, TAU); ctx.fillStyle = shade(base, -0.18); ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.arc(x, ym, rr - 5, 0, TAU); ctx.strokeStyle = shade(base, 0.2); ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = glow; ctx.fillRect(x - 2, ym - 2, 4, 4); });
    if (hp.v === 7) { // 碳纖維：葉片狀的弧形鰭
      [[-80, 1], [-20, 1], [-80, -1]].forEach(([x, d]) => { ctx.beginPath(); ctx.moveTo(x, d > 0 ? T : Bt); ctx.quadraticCurveTo(x - 10, (d > 0 ? T : Bt) - d * 30, x - 40, (d > 0 ? T : Bt) - d * 22); ctx.quadraticCurveTo(x - 20, (d > 0 ? T : Bt) - d * 10, x + 10, d > 0 ? T : Bt); ctx.fillStyle = shade(base, -0.1); ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, d > 0 ? T : Bt); ctx.quadraticCurveTo(x - 14, (d > 0 ? T : Bt) - d * 18, x - 34, (d > 0 ? T : Bt) - d * 20); glowStroke(ctx, glow, 1, 4); });
    }
  }
  if (hp.v === 4) { // 礦工：外露管線＋排氣煙囪
    ctx.fillStyle = '#5a5e64'; ctx.fillRect(R + 16, ym + 4, F - R - 50, 4); ctx.fillRect(R + 16, ym - 6, F - R - 70, 3);
    ctx.fillStyle = '#2a2e32'; for (let x = R + 30; x < F - 40; x += 34) ctx.fillRect(x, ym + 2, 4, 8);
    [[-108, 0], [-92, 1]].forEach(([x, i]) => { slab(ctx, [[x, T], [x + 9, T], [x + 9, T - 22 - i * 6], [x, T - 22 - i * 6]], '#4a4e52', 0, { lw: 1.6 }); ctx.fillStyle = '#ff9a3c'; ctx.fillRect(x + 2, T - 22 - i * 6, 5, 2); ctx.globalAlpha = 0.35; ctx.fillStyle = '#9aa3b0'; ctx.beginPath(); ctx.arc(x + 4 - ((t * 20 + i * 10) % 20), T - 30 - i * 6 - ((t * 15) % 12), 4 + ((t * 6) % 3), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; });
  }
  if (hp.v === 0) { // 舊船：補丁鐵板＋鏽斑
    [[-80, T + 3, 22, 9], [-10, ym + 2, 18, 8], [40, T + 4, 16, 7]].forEach(([x, y, w, h], i) => { slab(ctx, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], shade(base, i % 2 ? 0.12 : -0.15), 0, { lw: 1.2 }); ctx.fillStyle = '#05080a'; ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillRect(x + w - 2, y + 1, 1, 1); ctx.fillRect(x + 1, y + h - 2, 1, 1); ctx.fillRect(x + w - 2, y + h - 2, 1, 1); });
    ctx.fillStyle = 'rgba(160,80,30,.55)'; [[-110, ym + 3, 6, 4], [-40, T + 4, 8, 3], [20, ym + 4, 5, 5], [64, Bt - 6, 7, 3]].forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));
  }
  if (hp.v === 0) { ctx.fillStyle = 'rgba(0,0,0,.4)'; for (let x = R + 10; x < F - 10; x += 12) ctx.fillRect(x, Bt - 4, 2, 2); }
  if (hp.v === 5) { // 重載：側面加強肋＋黃黑警示帶
    ctx.fillStyle = shade(base, -0.35); for (let x = R + 18; x < F - 20; x += 22) ctx.fillRect(x, T + 4, 4, Bt - T - 8);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(R + 8, Bt - 7, 46, 4); ctx.fillStyle = '#05080a'; for (let x = R + 10; x < R + 54; x += 8) ctx.fillRect(x, Bt - 7, 3, 4);
  }
  if (hp.v === 6) { // 快遞：鯊魚造型（白肚、尾鰭、胸鰭、鰓、眼睛、牙齒）
    ctx.save(); poly(ctx, SP.pts); ctx.clip(); ctx.fillStyle = shade(base, 0.55); ctx.fillRect(R, ym + 1, F - R + 30, Bt - ym); ctx.restore();
    poly(ctx, SP.pts); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2.4; ctx.stroke();
    slab(ctx, [[-110, T + 2], [-132, T - 22], [-118, T - 22], [-92, T + 2]], shade(base, -0.1), 0, { lw: 1.8 });       // 尾鰭（上）
    slab(ctx, [[-110, Bt - 2], [-130, Bt + 16], [-116, Bt + 16], [-94, Bt - 2]], shade(base, -0.2), 0, { lw: 1.8 });   // 尾鰭（下）
    slab(ctx, [[-10, Bt - 1], [-34, Bt + 18], [-18, Bt + 18], [10, Bt - 1]], shade(base, -0.15), 0, { lw: 1.8 });     // 胸鰭
    ctx.strokeStyle = '#05080a'; ctx.lineWidth = 1.5; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(22 + k * 6, T + 3); ctx.quadraticCurveTo(25 + k * 6, ym, 22 + k * 6, Bt - 3); ctx.stroke(); }   // 鰓
    ctx.fillStyle = '#05080a'; ctx.fillRect(58, T + 3, 5, 4); ctx.fillStyle = '#fff'; ctx.fillRect(60, T + 3, 2, 2);                                  // 眼睛
    ctx.fillStyle = '#05080a'; ctx.fillRect(48, ym + 2, 30, 2); ctx.fillStyle = '#f4f0e8'; for (let x = 50; x < 78; x += 5) { ctx.beginPath(); ctx.moveTo(x, ym + 4); ctx.lineTo(x + 2, ym + 7); ctx.lineTo(x + 4, ym + 4); ctx.fill(); }   // 牙齒
  }
  ctx.fillStyle = trim; for (let x = -20; x < 60; x += 12) ctx.fillRect(x, ym + 1, 4, 3);   // 舷窗燈
  ctx.fillStyle = '#d8e6e3'; [[R + 30, ym - 2], [F - 34, ym + 2]].forEach(([x, y]) => { ctx.fillRect(x - 3, y - 3, 7, 7); ctx.fillStyle = '#05080a'; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = '#d8e6e3'; });
  if (L.stripe) { ctx.fillStyle = glow; ctx.fillRect(R + 4, Bt - 6, F - R - 30, 2); if (L.stripe === 2) ctx.fillRect(R + 4, Bt - 3, F - R - 30, 1.5); }
  // 霓虹上緣
  ctx.beginPath(); ctx.moveTo(R + 2, T + 1); ctx.lineTo(F - 30, T + 1); glowStroke(ctx, trim, 1.3, 6);
  }
  // ---- 艦首 ----
  if (sh('bow')) {
  const bp = P(ship.bow), bv = bp.v || 0, bc = PCL.bow || shade(base, -0.05);
  if (bv === 0) { slab(ctx, [[F - 4, ym - 17], [F + 12, ym - 17], [F + 24, ym - 9], [F + 32, ym - 9], [F + 32, ym + 7], [F + 22, ym + 13], [F + 22, ym + 19], [F - 4, ym + 19]], bc, 12); ctx.fillStyle = trim; ctx.fillRect(F + 26, ym - 6, 4, 10); }   // 重型撞角（鈍）
  if (bv === 1) { slab(ctx, [[F - 4, ym - 12], [F + 34, ym - 7], [F + 76, ym - 1], [F + 38, ym + 3], [F + 50, ym + 11], [F + 18, ym + 11], [F - 4, ym + 14]], bc, 18); ctx.beginPath(); ctx.moveTo(F, ym - 2); ctx.lineTo(F + 66, ym - 1); glowStroke(ctx, trim, 1.2, 4); }
  if (bv === 2) {
    slab(ctx, [[F - 4, ym - 16], [F + 64, ym + 1], [F - 4, ym + 18]], bc, 0);
    ctx.save(); poly(ctx, [[F - 4, ym - 16], [F + 64, ym + 1], [F - 4, ym + 18]]); ctx.clip(); ctx.strokeStyle = shade(bc, -0.45); ctx.lineWidth = 4;
    for (let k = -2; k < 8; k++) { const x = F + k * 10 + ((t * 40) % 10); ctx.beginPath(); ctx.moveTo(x, ym - 20); ctx.lineTo(x + 10, ym + 22); ctx.stroke(); } ctx.restore();
  }
  if (bv === 3) { // 第 10 輪：雨傘力場艏＝朝前撐開的雨傘（紅白傘面＋傘骨＋傘尖）＋前方發光力場
    const ax = F + 40, rx = F + 6, rr = 26, n = 6;
    ctx.fillStyle = '#3b3f48'; ctx.fillRect(F - 6, ym - 2, ax - F + 6, 4);   // 傘柄接在船身上
    for (let i = 0; i < n; i++) {
      const y0 = ym - rr + i * (rr * 2 / n), y1 = y0 + rr * 2 / n, bulge = (yy) => rx - Math.sqrt(Math.max(0, rr * rr - (yy - ym) * (yy - ym))) * 0.18;
      ctx.beginPath(); ctx.moveTo(ax, ym); ctx.quadraticCurveTo(rx + 20, y0 + (y0 - ym) * 0.18, bulge(y0), y0);
      ctx.quadraticCurveTo(rx + 5, (y0 + y1) / 2, bulge(y1), y1); ctx.quadraticCurveTo(rx + 20, y1 + (y1 - ym) * 0.18, ax, ym); ctx.closePath();
      ctx.fillStyle = i % 2 ? '#f2efe8' : (PCL.bow || '#d8263a'); ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 1.8; ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(rx + 6, ym - rr + 4, 12, 2);
    ctx.fillStyle = '#c9d2db'; ctx.fillRect(ax - 1, ym - 1.5, 9, 3); ctx.fillStyle = '#05080a'; ctx.fillRect(ax + 7, ym - 1, 2, 2);   // 傘尖
    ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(t * 4) * 0.2; ctx.beginPath(); ctx.ellipse(ax - 8, ym, 18, rr + 8, 0, -Math.PI / 2, Math.PI / 2); glowStroke(ctx, glow, 2, 10); ctx.restore();   // 力場
  }
  if (bv === 4) { // 第 10 輪：珊瑚礁緩衝艏＝底座＋往前長的珊瑚枝（粉橘）＋海葵
    slab(ctx, [[F - 4, ym - 12], [F + 10, ym - 12], [F + 14, ym - 6], [F + 14, ym + 8], [F + 10, ym + 14], [F - 4, ym + 14]], PCL.bow || '#3d6b72', 0);
    const br = [[[F + 12, ym - 4], [F + 24, ym - 12], [F + 32, ym - 22]], [[F + 24, ym - 12], [F + 36, ym - 10]], [[F + 12, ym + 2], [F + 30, ym + 1], [F + 44, ym - 4]], [[F + 30, ym + 1], [F + 38, ym + 10]], [[F + 12, ym + 8], [F + 22, ym + 16], [F + 30, ym + 24]]];
    const line = (pts, w, c) => { ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke(); };
    br.forEach(pts => line(pts, 7.5, '#05080a')); br.forEach((pts, k) => line(pts, 5, k % 2 ? '#ff9a6a' : '#ff6f8e')); br.forEach(pts => line(pts.slice(-2), 2, '#ffd0d8'));
    ctx.lineCap = 'butt';
    br.forEach(pts => { const p = pts[pts.length - 1]; ctx.fillStyle = '#05080a'; ctx.fillRect(p[0] - 3, p[1] - 3, 6, 6); ctx.fillStyle = '#ffe3ea'; ctx.fillRect(p[0] - 2, p[1] - 2, 4, 4); });
    [[F + 16, ym - 10], [F + 18, ym + 12]].forEach(([x, y], k) => { for (let a = 0; a < 5; a++) { ctx.fillStyle = k ? '#2fffd0' : '#7cff4f'; ctx.fillRect(x - 4 + a * 2, y - 3 - (a % 2) * 2, 1.5, 4 + (a % 2) * 2); } });
  }
  }
  // ---- 甲板：飛彈（後）→ 指揮台（中）→ 砲台一排（前）----
  const wp = (ship.wpn || []).map(id => Object.assign({}, P(id), { id: P(id).as || id }));   // 第 11 輪：獎勵武器沿用某款外觀（as）
  const mis = wp.filter(w => w.type === 'missile'), guns = wp.filter(w => w.type === 'main'), subs = wp.filter(w => w.type === 'gun'), wcol = PCL.wpn || shade(base, 0.12);
  // 飛彈發射塊：從指揮台後面往艦尾排
  const MW = { s_swarm: 32, s_bio: 30, s_drill: 36, s_chick: 22, s_fat: 34, s_tri: 30, s_spiral: 34 };
  // 第 6 輪：飛彈最多 3 個，每層最多 2 個；第二層疊在支架上（往船尾錯開），每個都保持看得清楚的大小
  const availM = (-70) - (R + 16), misRows = [mis.slice(0, 2), mis.slice(2)];
  const drawMis = (list, lift, shift) => {
    if (!list.length) return;
    const totM = list.reduce((a, w) => a + (MW[w.id] || 28) + 3, 0), ms = totM > availM ? availM / totM : 1;
    let mx = -70 - shift;
    ctx.save(); ctx.translate(0, -lift);
    if (lift) list.forEach((w, i) => { const ww = (MW[w.id] || 28) * ms; slab(ctx, [[mx - (ww + 3 * ms) * (i + 1) + 4, T], [mx - (ww + 3 * ms) * i - 6, T], [mx - (ww + 3 * ms) * i - 6, T + lift], [mx - (ww + 3 * ms) * (i + 1) + 4, T + lift]], shade(wcol, -0.35), 0, { lw: 1.6 }); });
  list.forEach(w => {
    const ww = (MW[w.id] || 28) * ms; mx -= ww + 3 * ms; const x = mx;
    if (w.id === 's_bio') { // 斜架發射管
      slab(ctx, [[x, T], [x + ww, T], [x + ww, T - 5], [x, T - 5]], shade(wcol, -0.3), 0, { lw: 1.6 });
      ctx.save(); ctx.translate(x + ww * 0.5, T - 5); ctx.rotate(-0.55); slab(ctx, [[-ww * 0.45, -10], [ww * 0.45, -10], [ww * 0.45, 0], [-ww * 0.45, 0]], wcol, 7, { lw: 1.6 }); ctx.fillStyle = glow; for (let k = 0; k < 3; k++) ctx.fillRect(ww * 0.45 - 2, -9 + k * 3, 2, 2); ctx.restore();
    } else if (w.id === 's_drill') {
      slab(ctx, [[x, T], [x + ww, T], [x + ww - 6, T - 18], [x + 4, T - 14]], wcol, 12, { lw: 2 });
      ctx.fillStyle = '#05080a'; ctx.beginPath(); ctx.arc(x + ww * 0.35, T - 8, 3.5, 0, TAU); ctx.arc(x + ww * 0.68, T - 9, 3.5, 0, TAU); ctx.fill(); ctx.fillStyle = glow; ctx.fillRect(x + ww * 0.35 - 1, T - 9, 2, 2); ctx.fillRect(x + ww * 0.68 - 1, T - 10, 2, 2);
    } else { // 蜂巢孔發射塊
      const hh = w.id === 's_chick' ? 13 : 19;
      slab(ctx, [[x, T], [x + ww, T], [x + ww, T - hh + 3], [x + ww - 4, T - hh], [x, T - hh]], wcol, 0, { lw: 1.8 });
      ctx.fillStyle = '#05080a'; const cols = Math.max(2, Math.floor(ww / 7)), rows = hh > 12 ? 2 : 1;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { ctx.fillRect(x + 3 + i * (ww - 6) / cols, T - hh + 4 + j * 5, 3, 3); }
      ctx.fillStyle = glow; ctx.fillRect(x + 3, T - hh + 4, 3, 1);
    }
  });
    ctx.restore();
  };
  if (sh('wpn')) drawMis(mis, 0, 0);   // 第 7 輪：飛彈排成一條線（不疊兩層）
  // 指揮台
  if (sh('bridge')) {
  const brp = P(ship.bridge), rv = brp.v || 0, bcol = PCL.bridge || shade(base, 0.06);
  ctx.save(); ctx.translate(-20, 0);   // 指揮台往後挪，前甲板留給一排砲台
  if (rv === 0) { slab(ctx, [[-44, T], [-38, T - 12], [-8, T - 14], [6, T]], bcol, 0); ctx.fillStyle = trim; ctx.fillRect(-24, T - 11, 16, 3); }
  if (rv === 1) { // 高塔＋前傾頂層（草圖左上）
    ctx.fillStyle = '#1a2224'; ctx.fillRect(-34, T - 58, 2, 22); if (Math.sin(t * 4) > 0) { ctx.fillStyle = '#ff3b3b'; ctx.fillRect(-35, T - 60, 4, 3); }
    slab(ctx, [[-44, T], [-38, T - 22], [-46, T - 32], [-40, T - 40], [8, T - 40], [22, T - 30], [2, T - 26], [-2, T]], bcol, 0, { lit: 0.12 });
    ctx.fillStyle = '#05080a'; ctx.fillRect(-36, T - 34, 48, 6); ctx.fillStyle = trim; for (let k = 0; k < 4; k++) ctx.fillRect(-34 + k * 12, T - 33, 8, 4);
  }
  if (rv === 2) { // 後掠楔形艦橋＋天線（草圖右上）
    ctx.strokeStyle = '#1a2224'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-22, T - 22); ctx.lineTo(-38, T - 46); ctx.moveTo(-12, T - 26); ctx.lineTo(-24, T - 50); ctx.stroke();
    ctx.fillStyle = '#ff6ec7'; ctx.fillRect(-40, T - 48, 3, 3); ctx.fillRect(-26, T - 52, 3, 3);
    slab(ctx, [[-50, T], [-32, T - 16], [-12, T - 28], [26, T - 32], [8, T - 20], [14, T]], bcol, 0, { lit: 0.14 });
    ctx.fillStyle = 'rgba(150,230,255,.85)'; poly(ctx, [[-6, T - 24], [20, T - 29], [8, T - 21], [-8, T - 19]]); ctx.fill();
  }
  if (rv === 3) { // 兩層艦橋＋雷達桅杆（草圖下方）
    ctx.fillStyle = '#1a2224'; ctx.fillRect(-30, T - 52, 2, 26); ctx.fillRect(-38, T - 46, 18, 2); ctx.fillStyle = '#8dff4f'; ctx.fillRect(-21, T - 47, 3, 3);
    slab(ctx, [[-48, T], [-48, T - 14], [8, T - 14], [18, T]], bcol, 14);
    slab(ctx, [[-40, T - 14], [-40, T - 27], [-6, T - 27], [2, T - 14]], shade(bcol, 0.08), 0);
    ctx.fillStyle = '#8dff4f'; for (let k = 0; k < 4; k++) ctx.fillRect(-36 + k * 9, T - 23, 6, 3); ctx.fillStyle = trim; for (let k = 0; k < 5; k++) ctx.fillRect(-42 + k * 10, T - 9, 6, 3);
  }
  ctx.restore();
  }
  // 砲台一排（指揮台前面到艦首）
  const GW = w => (w.type === 'main' ? 32 : 22);
  // 主炮最多 4 門：每層 2 門，後面兩門架高（背負式砲塔），才不會擠成一團
  const x0 = 6, x1 = F - 14;
  const drawGuns = (list, lift, shift) => {
    if (!list.length) return;
    const totG = list.reduce((a, w) => a + GW(w) + 3, 0), gs = totG > x1 - x0 ? (x1 - x0) / totG : 1;
    let gx = x0 - shift;
    list.forEach(w => {
      const ww = GW(w) * gs, cx = gx + ww / 2;
      if (lift) slab(ctx, [[cx - ww * 0.4, T], [cx + ww * 0.4, T], [cx + ww * 0.32, T - lift], [cx - ww * 0.32, T - lift]], shade(wcol, -0.35), 0, { lw: 1.6 });
      turret(ctx, w, cx, T - lift, gs, t, trim, glow, base, wcol); gx += ww + 3 * gs;
    });
  };
  if (sh('wpn')) drawGuns(guns, 0, 0);   // 第 7 輪：主炮排成一條線（不架高第二排）
  // 副炮：掛在船身側面的小砲座（從船頭往後排）
  if (sh('wpn')) subs.forEach((w, i) => sponson(ctx, w, F - 30 - i * 24, ym - 1, t, trim, glow, wcol));
  ctx.restore();
}
function sponson(ctx, w, x, y, t, trim, glow, col) {
  ctx.save(); ctx.translate(x, y);
  const n = w.id === 'g_fab' ? 3 : w.id === 'g_laser' ? 2 : 1;
  for (let i = 0; i < n; i++) { const yy = -2 + i * 3 - (n - 1) * 1.5; ctx.fillStyle = '#05080a'; ctx.fillRect(4, yy - 1.6, 17, 3.2); ctx.fillStyle = '#8f9aa6'; ctx.fillRect(4, yy - 1, 16, 2); }
  if (w.id === 'g_hose' || w.id === 'g_cat') { ctx.fillStyle = glow; ctx.fillRect(18, -4, 3, 6); }
  slab(ctx, [[-7, -6], [5, -6], [8, -2], [8, 3], [5, 6], [-7, 6]], col, 0, { lw: 1.6 });
  ctx.fillStyle = trim; ctx.fillRect(-4, -1, 5, 2);
  ctx.restore();
}
function turret(ctx, w, x, y, s, t, trim, glow, base, wcol) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const main = w.type === 'main', col = wcol || shade(base, 0.12);
  const r = main ? 15 : 10, hgt = main ? 17 : 11, py = -4;
  // 砲管（往前上方，粗）
  const bl = main ? 34 : 22, n = w.id === 'g_fab' ? 3 : main || w.id === 'g_laser' ? 2 : 1, th = main ? 4 : 2.6;
  ctx.save(); ctx.translate(r * 0.4, py - hgt * 0.62); ctx.rotate(-0.16);
  for (let i = 0; i < n; i++) { const yy = -i * (th + 1.6); ctx.fillStyle = '#05080a'; ctx.fillRect(0, yy - th / 2 - 1, bl + 1, th + 2); ctx.fillStyle = '#8f9aa6'; ctx.fillRect(0, yy - th / 2, bl, th); ctx.fillStyle = '#c9d2db'; ctx.fillRect(0, yy - th / 2, bl, 1); if (main) { ctx.fillStyle = '#05080a'; ctx.fillRect(bl - 7, yy - th / 2 - 1.5, 7, th + 3); } }
  if (w.id === 'm_beam' || w.id === 'g_hose' || w.id === 'g_cat') { ctx.fillStyle = glow; ctx.fillRect(bl - 2, -th - (n - 1) * (th + 1.6), 4, th * 2 + (n - 1) * (th + 1.6)); }
  ctx.restore();
  slab(ctx, [[-r * 0.75, 0], [r * 0.75, 0], [r * 0.6, py], [-r * 0.6, py]], shade(base, -0.3), 0, { lw: 1.6 });   // 底座
  slab(ctx, [[-r, py], [-r, py - hgt * 0.75], [-r * 0.45, py - hgt], [r * 0.55, py - hgt], [r, py - hgt * 0.5], [r, py]], col, main ? 10 : 0, { lw: 2 });   // 砲塔殼
  ctx.fillStyle = '#05080a'; ctx.fillRect(-r * 0.6, py - hgt * 0.55, r * 0.8, 2.5); ctx.fillStyle = trim; ctx.fillRect(-r * 0.55, py - hgt * 0.55 + 0.5, r * 0.3, 1.5);
  ctx.restore();
}
// 敵人造型
Dr.PIRATE = { hull: 'h_std', bridge: 'b_tac', bow: 'w_spike', engine: 'e_twin', cargo: null, wpn: ['m_rail', 'g_laser', 'g_pulse'] };
Dr.PIRATE_LOOK = { hull: '#2a0f18', trim: '#ff3b5c', glow: '#ff8a3d', stripe: 2, decal: '' };
Dr.alien = function (ctx, t, s) {
  ctx.save(); ctx.scale(s, s);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * 0.55 + (i / 6) * Math.PI * 0.9;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
    for (let k = 1; k <= 8; k++) { const r = 30 + k * 9, w = Math.sin(t * 4 + i + k * 0.6) * k * 1.6; ctx.lineTo(Math.cos(a) * r - w * Math.sin(a), Math.sin(a) * r + w * Math.cos(a)); }
    glowStroke(ctx, '#7cff4f', 4 - i * 0.2, 10);
  }
  const g = ctx.createRadialGradient(0, -5, 4, 0, 0, 40); g.addColorStop(0, '#d6ff9e'); g.addColorStop(0.5, '#3c8a2a'); g.addColorStop(1, '#0d2a10');
  ctx.beginPath(); ctx.ellipse(0, 0, 44 + Math.sin(t * 3) * 3, 34, 0, 0, TAU); ctx.fillStyle = g; ctx.fill(); glowStroke(ctx, '#b57bff', 2, 16);
  [[-14, -8, 7], [8, -12, 5], [16, 4, 8], [-4, 8, 4]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#ffef5c'; ctx.fill(); ctx.beginPath(); ctx.arc(x + 1, y, r * 0.4, 0, TAU); ctx.fillStyle = '#200'; ctx.fill(); });
  ctx.restore();
};
Dr.turret = function (ctx, t, s) {
  ctx.save(); ctx.scale(s, s);
  ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; ctx.lineTo(Math.cos(a) * 50, Math.sin(a) * 50); } ctx.closePath();
  ctx.fillStyle = '#2b2410'; ctx.fill(); glowStroke(ctx, '#f5e663', 2.5, 14);
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fillStyle = '#4a3c14'; ctx.fill(); glowStroke(ctx, '#ff6b3d', 2, 10);
  ctx.fillStyle = '#9aa3b8'; ctx.fillRect(-70, -6, 60, 12); ctx.fillStyle = '#ff6b3d'; ctx.fillRect(-74, -7, 6, 14);
  ctx.beginPath(); ctx.ellipse(0, 0, 70, 14, t * 0.4, 0, TAU); glowStroke(ctx, 'rgba(245,230,99,.5)', 1, 8);
  ctx.restore();
};
Dr.rock = function (ctx, r, rot) {
  ctx.save(); ctx.rotate(rot); ctx.beginPath();
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, rr = r * (0.75 + ((i * 37) % 10) / 30); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = '#4a3f33'; ctx.fill(); ctx.strokeStyle = '#ff9d4d'; ctx.lineWidth = 1.2; ctx.shadowColor = '#ff6b3d'; ctx.shadowBlur = 6 * Dr.GL; ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();
};

// ---------------- 第 7 輪：異形種類（面向右邊追你；以中心為原點，大約 110 寬）----------------
function tent(ctx, x, y, ang, len, seg, t, ph, col, w) {   // 觸手：一節一節擺動
  ctx.beginPath(); ctx.moveTo(x, y); let a = ang, px = x, py = y;
  for (let k = 1; k <= seg; k++) { a += Math.sin(t * 4 + ph + k * 0.7) * 0.22; px += Math.cos(a) * len / seg; py += Math.sin(a) * len / seg; ctx.lineTo(px, py); }
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt';
  return [px, py];
}
const ALIEN_DRAW = {
  nautilus(ctx, t) {   // 鸚鵡螺：螺旋殼＋前面一叢觸手
    for (let i = 0; i < 9; i++) tent(ctx, 30, 6 + i * 2 - 8, -0.2 + i * 0.05, 38, 6, t, i, i % 2 ? '#e8c890' : '#c89a60', 3);
    ctx.beginPath(); ctx.arc(-6, 0, 38, 0, TAU); ctx.fillStyle = '#f2e2c4'; ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(-6, 0, 37, 0, TAU); ctx.clip();
    for (let k = 0; k < 9; k++) { const a = k * 0.7 - 1; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-6 + Math.cos(a) * 40, Math.sin(a) * 40); ctx.strokeStyle = '#c8723a'; ctx.lineWidth = 5; ctx.stroke(); }
    ctx.restore();
    ctx.beginPath(); for (let a = 0; a < TAU * 2.2; a += 0.2) { const r = 3 + a * 2.6; ctx.lineTo(-6 + Math.cos(a + t * 0.3) * r, Math.sin(a + t * 0.3) * r); } ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(26, -10, 6, 0, TAU); ctx.fillStyle = '#ffef5c'; ctx.fill(); ctx.beginPath(); ctx.arc(27, -10, 2.5, 0, TAU); ctx.fillStyle = '#200'; ctx.fill();
  },
  squid(ctx, t) {   // 巨型烏賊：尖頭往前、觸手拖在後面
    for (let i = 0; i < 8; i++) tent(ctx, -20, -8 + i * 2.4, Math.PI + (i - 3.5) * 0.08, 60 + (i % 3) * 10, 8, t, i * 0.8, i % 2 ? '#c4304a' : '#e8506a', i === 0 || i === 7 ? 4 : 3);
    ctx.fillStyle = '#d83a5a'; poly(ctx, [[-24, -18], [30, -14], [62, 0], [30, 14], [-24, 18], [-30, 0]]); ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#a82040'; poly(ctx, [[38, -10], [60, -24], [62, 0]]); ctx.fill(); poly(ctx, [[38, 10], [60, 24], [62, 0]]); ctx.fill();
    ctx.fillStyle = '#ff9db0'; [[0, -8], [14, 4], [26, -6], [-10, 6]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); });
    ctx.beginPath(); ctx.arc(-14, -2, 8, 0, TAU); ctx.fillStyle = '#ffef5c'; ctx.fill(); ctx.beginPath(); ctx.ellipse(-13, -2, 2, 6, 0, 0, TAU); ctx.fillStyle = '#100'; ctx.fill();
  },
  hydra(ctx, t) {   // 九頭海蛇：盤起來的身體＋九條脖子往前伸
    ctx.beginPath(); ctx.ellipse(-20, 22, 38, 16, 0, 0, TAU); ctx.fillStyle = '#1f6a5a'; ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2.5; ctx.stroke();
    for (let k = 0; k < 6; k++) { ctx.fillStyle = '#2f8a72'; ctx.fillRect(-48 + k * 11, 14, 6, 4); }
    for (let i = 0; i < 9; i++) {
      const a = -1.25 + i * 0.27, [hx, hy] = tent(ctx, -10, 14, a, 46 + (i % 3) * 8, 6, t, i * 0.9, '#2f8a72', 5);
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(a * 0.5);
      ctx.fillStyle = '#3aa888'; poly(ctx, [[-5, -5], [9, -3], [13, 0], [9, 3], [-5, 5]]); ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#ff3b3b'; ctx.fillRect(2, -3, 3, 2); ctx.fillStyle = '#f4f0e8'; ctx.fillRect(9, 1, 2, 2);
      ctx.restore();
    }
  },
  clam(ctx, t) {   // 觸手蚌殼怪：半開的大蚌殼，中間一顆眼，觸手伸出來
    const open = 0.25 + Math.sin(t * 2) * 0.12;
    for (let i = 0; i < 6; i++) tent(ctx, 18, -2 + i * 2, -0.6 + i * 0.25, 44, 7, t, i, '#ff6ec7', 3.5);
    const shell = (sgn) => { ctx.save(); ctx.rotate(sgn * open); ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-10, sgn * 46, 36, sgn * 4); ctx.lineTo(-40, 0); ctx.fillStyle = sgn < 0 ? '#7a4ab0' : '#5a3490'; ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = '#b57bff'; ctx.lineWidth = 2; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-36, 0); ctx.quadraticCurveTo(-14 + k * 6, sgn * (34 - k * 5), 30 - k * 2, sgn * 4); ctx.stroke(); } ctx.restore(); };
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 10, 0, 0, TAU); ctx.fillStyle = '#ffb0d8'; ctx.fill();
    ctx.beginPath(); ctx.arc(4, 0, 7, 0, TAU); ctx.fillStyle = '#ffef5c'; ctx.fill(); ctx.beginPath(); ctx.arc(5, 0, 3, 0, TAU); ctx.fillStyle = '#100'; ctx.fill();
    shell(-1); shell(1);
  },
  crab(ctx, t) {   // 星際大螃蟹：寬殼、兩隻大鉗往前、腳在下面動
    for (let i = 0; i < 4; i++) { const ph = Math.sin(t * 8 + i) * 4; ctx.strokeStyle = '#a83a1a'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-26 + i * 14, 8); ctx.lineTo(-34 + i * 14 + ph, 26); ctx.lineTo(-30 + i * 14 + ph, 36); ctx.stroke(); }
    [[-1], [1]].forEach(([s]) => { ctx.strokeStyle = '#c84a22'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(24, s * 6); ctx.lineTo(42, s * 18); ctx.stroke();
      ctx.save(); ctx.translate(50, s * 22); ctx.rotate(s * (0.2 + Math.sin(t * 5) * 0.15));
      ctx.fillStyle = '#e8602a'; poly(ctx, [[-10, -8], [14, -10], [22, -2], [6, 0], [22, 4], [10, 10], [-10, 8]]); ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); });
    ctx.beginPath(); ctx.ellipse(0, 0, 34, 20, 0, 0, TAU); ctx.fillStyle = '#e8602a'; ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ff9a5a'; ctx.beginPath(); ctx.ellipse(-4, -6, 22, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a83a1a'; [[-14, 4], [2, 8], [14, 2]].forEach(([x, y]) => ctx.fillRect(x, y, 5, 3));
    [[18, -16], [26, -14]].forEach(([x, y]) => { ctx.strokeStyle = '#a83a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, -12); ctx.lineTo(x, y - 6); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 8, 3.5, 0, TAU); ctx.fillStyle = '#05080a'; ctx.fill(); ctx.fillStyle = '#7cff4f'; ctx.fillRect(x, y - 10, 2, 2); });
  },
  eye(ctx, t) {   // 眼球怪：大眼球＋後面拖著神經觸手
    for (let i = 0; i < 7; i++) tent(ctx, -26, -10 + i * 3.4, Math.PI + (i - 3) * 0.18, 52, 8, t, i * 1.3, i % 2 ? '#8a1a3a' : '#b02a4a', 3);
    ctx.beginPath(); ctx.arc(0, 0, 32, 0, TAU); ctx.fillStyle = '#f4ece6'; ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = '#d8304a'; ctx.lineWidth = 1.2; for (let k = 0; k < 7; k++) { const a = k * 0.9 + 2.2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.lineTo(Math.cos(a + 0.2) * 18, Math.sin(a + 0.2) * 18); ctx.stroke(); }
    const lx = 10 + Math.sin(t * 1.3) * 4, ly = Math.sin(t * 1.7) * 4;
    ctx.beginPath(); ctx.arc(lx, ly, 14, 0, TAU); ctx.fillStyle = '#b57bff'; ctx.fill(); ctx.beginPath(); ctx.arc(lx, ly, 9, 0, TAU); ctx.fillStyle = '#ff2bd6'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(lx + 1, ly, 3, 8, 0, 0, TAU); ctx.fillStyle = '#100'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(lx - 6, ly - 7, 4, 3);
    const blink = (t % 4) > 3.82; if (blink) { ctx.beginPath(); ctx.arc(0, 0, 33, 0, TAU); ctx.fillStyle = '#8a1a3a'; ctx.fill(); }
  },
};
Dr.alienSp = function (ctx, sp, t, s) { ctx.save(); ctx.scale(s, s); (ALIEN_DRAW[sp] || ALIEN_DRAW.eye)(ctx, t); ctx.restore(); };
// ---------------- 第 11 輪：新異形＋Boss 造型（全部朝右畫，以中心為原點；在前方時會翻過來面對你）----------------
const OUT = '#05080a';
function blob(ctx, x, y, rx, ry, col, lw) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = lw || 2.5; ctx.stroke(); }
function eyeDot(ctx, x, y, r, c) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c || '#ffef5c'; ctx.fill(); ctx.beginPath(); ctx.arc(x + r * 0.25, y, r * 0.45, 0, TAU); ctx.fillStyle = '#100'; ctx.fill(); }
function crabP(ctx, t, c1, c2, c3, glow) {   // 螃蟹（可換顏色）：寬殼、兩隻大鉗往前、腳在下面動
  for (let i = 0; i < 4; i++) { const ph = Math.sin(t * 8 + i) * 4; ctx.strokeStyle = c3; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-26 + i * 14, 8); ctx.lineTo(-34 + i * 14 + ph, 26); ctx.lineTo(-30 + i * 14 + ph, 36); ctx.stroke(); }
  [-1, 1].forEach(s => { ctx.strokeStyle = c1; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(24, s * 6); ctx.lineTo(42, s * 18); ctx.stroke();
    ctx.save(); ctx.translate(50, s * 22); ctx.rotate(s * (0.2 + Math.sin(t * 5) * 0.15));
    ctx.fillStyle = c1; poly(ctx, [[-10, -8], [14, -10], [22, -2], [6, 0], [22, 4], [10, 10], [-10, 8]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); });
  blob(ctx, 0, 0, 34, 20, c1);
  ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(-4, -6, 22, 8, 0, 0, TAU); ctx.fill();
  if (glow) { ctx.strokeStyle = glow; ctx.lineWidth = 1.5; ctx.shadowColor = glow; ctx.shadowBlur = 6 * Dr.GL; [[-24, 4, -10, -6, 2, 8], [-6, 12, 6, -2, 20, 6], [10, -14, 16, 0, 28, -4]].forEach(([a, b, c, d, e, f]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(e, f); ctx.stroke(); }); ctx.shadowBlur = 0; }
  else { ctx.fillStyle = c3; [[-14, 4], [2, 8], [14, 2]].forEach(([x, y]) => ctx.fillRect(x, y, 5, 3)); }
  [[18, -16], [26, -14]].forEach(([x, y]) => { ctx.strokeStyle = c3; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, -12); ctx.lineTo(x, y - 6); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 8, 3.5, 0, TAU); ctx.fillStyle = OUT; ctx.fill(); ctx.fillStyle = glow || '#7cff4f'; ctx.fillRect(x, y - 10, 2, 2); });
}
ALIEN_DRAW.crab = (ctx, t) => crabP(ctx, t, '#e8602a', '#ff9a5a', '#a83a1a');
ALIEN_DRAW.dragon = function (ctx, t) {   // 黃色雙頭飛龍：翅膀拍動、兩條脖子各一顆頭
  const fl = Math.sin(t * 6);
  ctx.fillStyle = '#c89a10'; poly(ctx, [[-10, -6], [-34, -40 - fl * 14], [-2, -14]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();   // 後翅
  ctx.strokeStyle = '#e8b820'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-26, 6); ctx.quadraticCurveTo(-50, 10 + Math.sin(t * 3) * 6, -62, -2); ctx.stroke(); ctx.lineCap = 'butt';   // 尾巴
  blob(ctx, -6, 4, 26, 14, '#ffd23f');
  ctx.fillStyle = '#fff07a'; ctx.beginPath(); ctx.ellipse(-4, 10, 18, 6, 0, 0, TAU); ctx.fill();
  [-1, 1].forEach((s, i) => {   // 兩顆頭
    const nx = 16, ny = -4 + s * 4, hx = 40 + Math.sin(t * 3 + i * 2) * 3, hy = -14 + s * 14 + Math.cos(t * 3 + i) * 3;
    ctx.strokeStyle = '#e8b820'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(nx, ny); ctx.quadraticCurveTo(30, ny + s * 4, hx, hy); ctx.stroke();
    ctx.save(); ctx.translate(hx, hy);
    ctx.fillStyle = '#ffd23f'; poly(ctx, [[-6, -6], [10, -5], [18, -1], [18, 3], [8, 6], [-6, 6]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#c89a10'; poly(ctx, [[-4, -6], [-10, -13], [0, -6]]); ctx.fill();
    ctx.fillStyle = '#ff3b3b'; ctx.fillRect(4, -3, 3, 2); ctx.fillStyle = '#fff'; ctx.fillRect(14, 2, 2, 2);
    if ((t * 2 + i) % 3 < 0.4) { ctx.fillStyle = '#ff9a3c'; poly(ctx, [[18, 0], [34, -5], [30, 1], [36, 6]]); ctx.fill(); }   // 噴火
    ctx.restore();
  });
  ctx.fillStyle = '#ffe36a'; poly(ctx, [[-6, -4], [-24, -46 + fl * 16], [6, -12]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();   // 前翅
  ctx.strokeStyle = '#c89a10'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(-20, -40 + fl * 15); ctx.stroke();
};
ALIEN_DRAW.jelly = function (ctx, t) {   // 巨大彩色水母：彩虹傘蓋、往後飄的長觸手
  const HUE = ['#ff4fd8', '#b57bff', '#2fe6ff', '#7cff4f', '#ffd23f', '#ff9a3c'];
  for (let i = 0; i < 9; i++) tent(ctx, -14, -16 + i * 4, Math.PI + (i - 4) * 0.06, 70 + (i % 3) * 14, 9, t * 0.6, i * 0.9, HUE[i % 6], 2.5);
  ctx.save(); ctx.globalAlpha = 0.9; const pulse = 1 + Math.sin(t * 3) * 0.06;
  ctx.beginPath(); ctx.ellipse(6, 0, 30 * pulse, 36 / pulse, 0, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fillStyle = '#ff9de0'; ctx.fill();
  ctx.clip(); HUE.forEach((c, i) => { ctx.fillStyle = c; ctx.globalAlpha = 0.55; ctx.fillRect(-30, -36 + i * 12 + Math.sin(t * 2 + i) * 2, 70, 7); });
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(6, 0, 30 * pulse, 36 / pulse, 0, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(14, -20, 6, 4); ctx.fillRect(22, -10, 3, 3);
  for (let i = 0; i < 5; i++) { ctx.fillStyle = HUE[(i + Math.floor(t * 4)) % 6]; ctx.fillRect(4, -26 + i * 13, 3, 3); }
};
// ---------------- Boss ----------------
const BOSS_SHIP = {
  smuggler: { ship: { hull: 'h_dart', bridge: 'b_tac', bow: 'w_spike', engine: 'e_super', cargo: 'c_std', wpn: ['s_swarm', 's_bio', 'm_gold'] }, look: { hull: '#2b2b2b', trim: '#ffd23f', glow: '#ff9a3c', stripe: 2, decal: 'boss' } },
  tanker:   { ship: { hull: 'h_haul', bridge: 'b_tac', bow: 'w_drill', engine: 'e_fusion', cargo: 'c_mega', wpn: ['s_drill', 'm_rail', 'm_rail'] }, look: { hull: '#1a1c1e', trim: '#2fffd0', glow: '#7a5a2a', stripe: 1, decal: '' } },
};
const BOSS_DRAW = {
  robooct(ctx, t) {   // 機器章魚：金屬圓頂＋紅色眼罩＋八根機械觸手（有關節、尖端是夾子）
    for (let i = 0; i < 8; i++) {
      const a = -0.9 + i * 0.26, [x, y] = tent(ctx, 14, 10 + i * 1.5, a + 0.2, 56, 7, t, i, '#5a6378', 5);
      ctx.fillStyle = '#9aa3b0'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = '#ff3b5c'; ctx.fillRect(x + 2, y - 1, 4, 2);
    }
    blob(ctx, -4, -4, 40, 34, '#8f9aa6');
    ctx.fillStyle = '#c9d2db'; ctx.beginPath(); ctx.ellipse(-12, -18, 20, 10, -0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5a6378'; for (let k = 0; k < 6; k++) ctx.fillRect(-36 + k * 12, 14, 6, 4);   // 鉚釘
    ctx.fillStyle = OUT; ctx.fillRect(4, -12, 34, 12); ctx.fillStyle = '#ff2b4a'; ctx.shadowColor = '#ff2b4a'; ctx.shadowBlur = 8 * Dr.GL; ctx.fillRect(8 + ((t * 30) % 22), -9, 8, 6); ctx.shadowBlur = 0;   // 掃描眼
    ctx.fillStyle = '#2b2f36'; ctx.fillRect(-40, 18, 28, 16); ctx.strokeStyle = '#8f9aa6'; ctx.lineWidth = 1; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-38 + k * 7, 18); ctx.lineTo(-38 + k * 7, 34); ctx.stroke(); }   // 抓貓籠
    ctx.fillStyle = '#e88a2e'; ctx.fillRect(-32, 26, 8, 5); ctx.fillRect(-29, 23, 2, 3); ctx.fillRect(-25, 23, 2, 3);
    ctx.fillStyle = '#1a1c1e'; ctx.fillRect(-6, -44, 2, 10); if (Math.sin(t * 5) > 0) { ctx.fillStyle = '#ff3b3b'; ctx.fillRect(-7, -46, 4, 3); }
  },
  mutant(ctx, t) {   // 實驗體 X-13：駝背怪物、骨刺、發光血管、大爪子
    const st = Math.sin(t * 8);
    [[-18, 1], [6, -1]].forEach(([x, s]) => { ctx.strokeStyle = '#5a3a5a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x - 6 + st * 6 * s, 34); ctx.lineTo(x + 2 + st * 6 * s, 40); ctx.stroke(); });
    blob(ctx, -6, 0, 38, 24, '#7a4a7a');
    for (let i = 0; i < 6; i++) { ctx.fillStyle = '#f4ece6'; poly(ctx, [[-34 + i * 11, -16 + Math.abs(i - 2.5) * 2], [-30 + i * 11, -38 + Math.abs(i - 2.5) * 4], [-25 + i * 11, -16 + Math.abs(i - 2.5) * 2]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.strokeStyle = '#7cff4f'; ctx.lineWidth = 1.5; ctx.shadowColor = '#7cff4f'; ctx.shadowBlur = 8 * Dr.GL; [[-30, 4, -14, -4, 0, 8], [-20, 12, -4, 6, 12, -2]].forEach(([a, b, c, d, e, f]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(e, f); ctx.stroke(); }); ctx.shadowBlur = 0;
    blob(ctx, 34, -4, 16, 13, '#8a5a8a');   // 頭
    ctx.fillStyle = OUT; poly(ctx, [[38, 4], [52, 2], [48, 10]]); ctx.fill(); ctx.fillStyle = '#f4ece6'; for (let k = 0; k < 3; k++) ctx.fillRect(40 + k * 4, 4, 2, 3);
    eyeDot(ctx, 38, -8, 4, '#7cff4f'); eyeDot(ctx, 30, -10, 3, '#7cff4f');
    ctx.save(); ctx.translate(26, 12); ctx.rotate(0.3 + st * 0.3); ctx.strokeStyle = '#5a3a5a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(22, 10); ctx.stroke();
    ctx.fillStyle = '#f4ece6'; [0, 1, 2].forEach(k => { poly(ctx, [[20, 6 + k * 4], [36, 4 + k * 6], [22, 10 + k * 4]]); ctx.fill(); }); ctx.restore();
  },
  worm(ctx, t) {   // 晶噬巨蠕蟲：一節一節的身體、晶體尖刺、圓形口器滿是牙
    for (let i = 5; i >= 0; i--) {
      const x = -60 + i * 18, y = Math.sin(t * 3 - i * 0.7) * 8, r = 14 + i * 2;
      blob(ctx, x, y, r, r * 0.9, i % 2 ? '#6a5a8a' : '#7a6a9a');
      ctx.fillStyle = '#4dd2ff'; poly(ctx, [[x - 4, y - r * 0.8], [x, y - r * 0.8 - 12 - (i % 3) * 3], [x + 4, y - r * 0.8]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.stroke();
    }
    const hy = Math.sin(t * 3) * 8; blob(ctx, 46, hy, 26, 26, '#8a7aaa');
    ctx.beginPath(); ctx.arc(54, hy, 16 + Math.sin(t * 4) * 2, 0, TAU); ctx.fillStyle = '#2a0a1a'; ctx.fill();
    ctx.fillStyle = '#f4f0e8'; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + t; ctx.save(); ctx.translate(54 + Math.cos(a) * 14, hy + Math.sin(a) * 14); ctx.rotate(a); poly(ctx, [[0, -2], [-6, 0], [0, 2]]); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#4dd2ff'; ctx.shadowColor = '#4dd2ff'; ctx.shadowBlur = 8 * Dr.GL; ctx.fillRect(52, hy - 2, 4, 4); ctx.shadowBlur = 0;
  },
  chickmech(ctx, t) {   // 失控炸雞機甲「酥脆魔神」：雞腿形狀的酥皮機甲、機械腳、油炸鉗
    const st = Math.sin(t * 8);
    [[-14, 1], [10, -1]].forEach(([x, s]) => { ctx.fillStyle = '#5a6378'; ctx.fillRect(x - 3, 14, 6, 16); ctx.fillRect(x - 8 + st * 4 * s, 28, 14, 5); });
    ctx.fillStyle = '#f4f0e6'; ctx.fillRect(-58, -6, 22, 10); blob(ctx, -60, -8, 6, 6, '#f4f0e6', 1.5); blob(ctx, -60, 4, 6, 6, '#f4f0e6', 1.5);   // 雞骨
    blob(ctx, 0, -2, 40, 24, '#c8792a');
    ctx.fillStyle = '#e8a050'; for (let k = 0; k < 14; k++) { const a = k * 2.3, r = 8 + (k * 7) % 18; ctx.fillRect(Math.cos(a) * r * 1.6 - 2, -2 + Math.sin(a) * r * 0.9 - 2, 4, 3); }   // 酥皮
    ctx.fillStyle = OUT; ctx.fillRect(10, -16, 22, 9); ctx.fillStyle = '#ff2b4a'; ctx.fillRect(13, -14, 6, 5); ctx.fillRect(23, -14, 6, 5);   // 機械眼
    ctx.fillStyle = '#8f9aa6'; ctx.fillRect(-10, -32, 4, 10); ctx.fillRect(-14, -34, 12, 3);
    ctx.save(); ctx.translate(34, 8); ctx.rotate(-0.2 + st * 0.25); ctx.fillStyle = '#8f9aa6'; ctx.fillRect(0, -3, 22, 6);
    ctx.fillStyle = '#ffb35c'; ctx.shadowColor = '#ff6b3d'; ctx.shadowBlur = 10 * Dr.GL; poly(ctx, [[20, -8], [36, -4], [24, 0], [36, 4], [20, 8]]); ctx.fill(); ctx.shadowBlur = 0; ctx.restore();
    for (let k = 0; k < 3; k++) { const y = -30 - ((t * 20 + k * 12) % 30); ctx.fillStyle = 'rgba(255,240,200,.5)'; ctx.fillRect(-20 + k * 14, y, 3, 3); }   // 熱氣
  },
  judge(ctx, t) {   // 審判者 9S：蒙眼的巨型人形機甲（上半身）＋巨劍
    ctx.fillStyle = '#2b2f36'; poly(ctx, [[-30, 40], [-24, 4], [24, 4], [30, 40]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
    blob(ctx, -30, 0, 16, 12, '#3a3f48'); blob(ctx, 30, 0, 16, 12, '#3a3f48');   // 肩甲
    ctx.fillStyle = '#3f4550'; poly(ctx, [[-22, 8], [-18, -18], [18, -18], [22, 8]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = '#b57bff'; ctx.fillRect(-2, -12, 4, 14);
    blob(ctx, 0, -32, 14, 15, '#c9d2db');   // 頭
    ctx.fillStyle = '#0d0d0d'; ctx.fillRect(-15, -36, 30, 7); ctx.fillStyle = '#3a3a3a'; ctx.fillRect(-15, -36, 30, 1);   // 眼罩
    ctx.fillStyle = '#f4f0e8'; poly(ctx, [[-10, -46], [0, -58], [10, -46]]); ctx.fill();
    ctx.save(); ctx.translate(36, 6); ctx.rotate(-0.5 + Math.sin(t * 1.5) * 0.25);   // 巨劍
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(-4, -4, 10, 8); ctx.fillStyle = '#c9d2db'; poly(ctx, [[6, -6], [70, -3], [78, 0], [70, 3], [6, 6]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#b57bff'; ctx.shadowColor = '#b57bff'; ctx.shadowBlur = 10 * Dr.GL; ctx.fillRect(10, -1, 58, 2); ctx.shadowBlur = 0; ctx.restore();
    ctx.fillStyle = '#e8e8d8'; ctx.font = '8px monospace'; ctx.fillText('9S', -6, 30);
  },
  nautilus(ctx, t) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(-6, 0, 50 + Math.sin(t * 2) * 4, 0, TAU); ctx.fillStyle = '#ff9a3c'; ctx.fill(); ctx.restore(); ALIEN_DRAW.nautilus(ctx, t); },
  angler(ctx, t) {   // 巨大安康魚：深色胖身體、巨大下顎滿口尖牙、頭上的燈籠
    const jaw = 0.25 + Math.max(0, Math.sin(t * 2)) * 0.35;
    ctx.fillStyle = '#1a2a3a'; poly(ctx, [[-44, 0], [-66, -18], [-62, 0], [-66, 18]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();   // 尾鰭
    blob(ctx, -6, -4, 44, 30, '#2a3a4e');
    ctx.fillStyle = '#3a4e66'; ctx.beginPath(); ctx.ellipse(-12, -18, 26, 9, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(20, 8); ctx.rotate(jaw); ctx.fillStyle = '#22324a'; poly(ctx, [[-14, 0], [36, -2], [30, 16], [-10, 20]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#f4f0e8'; for (let k = 0; k < 6; k++) poly(ctx, [[-6 + k * 7, -1], [-3 + k * 7, -10], [0 + k * 7, -1]]); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#4a0a1a'; poly(ctx, [[18, 6], [46, 4], [40, 14]]); ctx.fill();
    ctx.fillStyle = '#f4f0e8'; for (let k = 0; k < 6; k++) { poly(ctx, [[18 + k * 5, 4], [20 + k * 5, 12], [22 + k * 5, 4]]); ctx.fill(); }   // 上排牙
    eyeDot(ctx, 22, -14, 5, '#e8f4ff');
    const lx = 46 + Math.sin(t * 2) * 4, ly = -46 + Math.cos(t * 2) * 3;   // 燈籠
    ctx.strokeStyle = '#3a4e66'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(8, -32); ctx.quadraticCurveTo(30, -60, lx, ly); ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 24); g.addColorStop(0, 'rgba(200,255,120,.9)'); g.addColorStop(1, 'rgba(120,255,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 24, 0, TAU); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(lx, ly, 5, 0, TAU); ctx.fillStyle = '#eaffb0'; ctx.fill();
  },
  leviathan(ctx, t) {   // 利維坦：細長的海蛇鯨，藍色、背鰭、發光紋路
    for (let i = 9; i >= 0; i--) {
      const x = -84 + i * 15, y = Math.sin(t * 5 - i * 0.6) * 9, r = 9 + Math.min(i, 6) * 2.4;
      blob(ctx, x, y, r * 1.1, r, i % 2 ? '#1f4a8a' : '#2a5aa0', 2);
      if (i % 2 === 0) { ctx.fillStyle = '#4dd2ff'; poly(ctx, [[x - 4, y - r], [x - 10, y - r - 12], [x + 4, y - r]]); ctx.fill(); }
      ctx.fillStyle = '#2fe6ff'; ctx.fillRect(x - 2, y - 1, 4, 2);
    }
    const hy = Math.sin(t * 5 + 0.6) * 9; blob(ctx, 66, hy, 24, 16, '#2a5aa0');
    ctx.fillStyle = OUT; poly(ctx, [[70, hy + 4], [92, hy + 2], [84, hy + 10]]); ctx.fill(); ctx.fillStyle = '#f4f0e8'; for (let k = 0; k < 4; k++) ctx.fillRect(74 + k * 4, hy + 3, 2, 3);
    eyeDot(ctx, 72, hy - 6, 4, '#2fe6ff');
    ctx.fillStyle = '#4dd2ff'; poly(ctx, [[50, hy - 12], [40, hy - 30], [60, hy - 14]]); ctx.fill();
  },
  isopod(ctx, t) {   // 大王具足蟲：一片一片的甲殼、很多腳、觸角
    for (let i = 0; i < 7; i++) { const ph = Math.sin(t * 10 + i) * 3; ctx.strokeStyle = '#6a6070'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-36 + i * 12, 14); ctx.lineTo(-40 + i * 12 + ph, 28); ctx.stroke(); }
    blob(ctx, 0, 0, 52, 22, '#9a90a8');
    ctx.strokeStyle = '#6a6070'; ctx.lineWidth = 2.5; for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.moveTo(-36 + k * 11, -18 + Math.abs(k - 3) * 1.5); ctx.quadraticCurveTo(-30 + k * 11, 0, -36 + k * 11, 18 - Math.abs(k - 3) * 1.5); ctx.stroke(); }
    ctx.fillStyle = '#c8c0d4'; ctx.beginPath(); ctx.ellipse(-4, -10, 40, 7, 0, 0, TAU); ctx.fill();
    blob(ctx, 50, 2, 14, 14, '#8a8098');
    ctx.fillStyle = OUT; ctx.fillRect(52, -6, 8, 6); ctx.fillStyle = '#ff9a3c'; ctx.fillRect(54, -5, 3, 3);
    ctx.strokeStyle = '#6a6070'; ctx.lineWidth = 2; [[-1], [1]].forEach(([s]) => { ctx.beginPath(); ctx.moveTo(60, s * 6); ctx.quadraticCurveTo(84, s * (18 + Math.sin(t * 3) * 6), 92, s * 30); ctx.stroke(); });
  },
  squid2(ctx, t) {   // 雙頭烏賊：兩個尖頭共用一叢觸手
    ctx.save(); ctx.translate(0, -18); ctx.scale(0.85, 0.85); ALIEN_DRAW.squid(ctx, t); ctx.restore();
    ctx.save(); ctx.translate(-8, 18); ctx.scale(0.85, 0.85); ALIEN_DRAW.squid(ctx, t + 1.3); ctx.restore();
    blob(ctx, -22, 0, 18, 22, '#b02a4a');
  },
  lavacrab(ctx, t) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 + Math.sin(t * 4) * 0.1; ctx.beginPath(); ctx.ellipse(0, 0, 60, 34, 0, 0, TAU); ctx.fillStyle = '#ff4a1a'; ctx.fill(); ctx.restore(); crabP(ctx, t, '#3a2a26', '#5a3a30', '#2a1a16', '#ff6b1a'); },
  mantis(ctx, t) {   // 螳螂蝦：彩色細長身體、柄眼、往前打的大槌
    const C = ['#2fe6ff', '#7cff4f', '#ffd23f', '#ff9a3c', '#ff4fd8', '#b57bff'];
    ctx.fillStyle = '#2fe6ff'; poly(ctx, [[-56, 0], [-74, -14], [-70, 0], [-74, 14]]); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 6; i++) blob(ctx, -48 + i * 13, Math.sin(t * 4 - i * 0.5) * 2, 10, 14 - Math.abs(i - 3), C[i], 2);
    for (let i = 0; i < 5; i++) { ctx.strokeStyle = C[(i + 3) % 6]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-36 + i * 12, 12); ctx.lineTo(-38 + i * 12 + Math.sin(t * 9 + i) * 3, 22); ctx.stroke(); }
    blob(ctx, 34, -4, 14, 12, '#7cff4f');
    [[-1], [1]].forEach(([s], i) => { ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(40, -12); ctx.lineTo(44 + s * 4, -26); ctx.stroke(); eyeDot(ctx, 44 + s * 4, -28, 4, i ? '#ffd23f' : '#2fe6ff'); });
    const punch = Math.max(0, Math.sin(t * 3)) ** 6 * 26;   // 槌擊
    ctx.save(); ctx.translate(40, 8); ctx.fillStyle = '#ff9a3c'; ctx.fillRect(0, -3, 14 + punch, 6); blob(ctx, 18 + punch, 0, 9, 8, '#ff4fd8', 2); ctx.restore();
    if (punch > 20) { ctx.beginPath(); ctx.arc(66 + punch, 8, 10, 0, TAU); glowStroke(ctx, '#ffffff', 2, 12); }
  },
};
BOSS_DRAW.smuggler = (ctx, t) => { ctx.scale(0.55, 0.55); Dr.ship(ctx, BOSS_SHIP.smuggler.ship, BOSS_SHIP.smuggler.look, t, { flame: 2.4 }); };
BOSS_DRAW.tanker = (ctx, t) => { ctx.scale(0.6, 0.6); Dr.ship(ctx, BOSS_SHIP.tanker.ship, BOSS_SHIP.tanker.look, t, { flame: 1.6 }); ctx.fillStyle = 'rgba(20,16,10,.8)'; for (let k = 0; k < 6; k++) ctx.fillRect(-150 - k * 14, 30 + Math.sin(k) * 6, 10, 6); };
Dr.BOSS_K = 1.75;
// ---------------- 第 13 輪：使用者提供的敵人動畫（assets/enemy/{key}_1~3.webp，三格動作）----------------
// key：a_＝異形、b_＝Boss、e_blockade＝封鎖衛星；face＝圖上朝哪邊（1 右、-1 左、0 正面）；w＝畫多寬（跟程式畫的造型差不多大）
const SPR = {
  a_nautilus: -1, a_squid: -1, a_hydra: -1, a_clam: 0, a_crab: 0, a_eye: 1, a_dragon: 1, a_jelly: 0,
  b_robooct: 0, b_mutant: -1, b_smuggler: 1, b_worm: -1, b_chickmech: -1, b_tanker: 1, b_judge: -1,
  b_nautilus: 1, b_angler: 1, b_leviathan: -1, b_isopod: -1, b_squid2: -1, b_lavacrab: 0, b_mantis: -1, e_blockade: 1,
  b_relic: -1, b_qghost: 1, b_whale: -1,   // 第 34 輪：古代 Boss
};
const SPR_IMG = {};
const PET_IMG = {}, ARM_IMG = [], DRONE_IMG = {}, BLD_IMG = {};
Dr.loadSprites = function () {
  Object.keys(D.PETS).forEach(id => { if (!PET_IMG[id]) PET_IMG[id] = [1, 2, 3].map(n => { const im = new Image(); im.src = 'assets/pet/' + id + '_' + n + '.webp'; return im; }); });   // 第 25 輪：寵物美術圖
  Object.keys(D.DRONES).forEach(id => { if (!DRONE_IMG[id]) DRONE_IMG[id] = [1, 2, 3].map(n => { const im = new Image(); im.src = 'assets/drone/' + id + '_' + n + '.webp'; return im; }); });   // 第 27 輪：無人機
  ['farm', 'lab', 'factory', 'exch', 'drone', 'vault', 'relab', 'bio', 'pettrain'].forEach(id => { if (!BLD_IMG[id]) BLD_IMG[id] = [1, 2, 3, 4, 5, 6].map(n => { const im = new Image(); im.src = 'assets/bld/' + id + '_' + n + '.webp'; return im; }); });   // 第 28 輪：殖民地建築動畫
  if (!ARM_IMG.length) for (let n = 1; n <= 6; n++) { const im = new Image(); im.src = 'assets/col/arm_' + n + '.webp'; ARM_IMG.push(im); }      // 第 25 輪：殖民地維修吊臂
  Object.keys(SPR).forEach(k => { if (SPR_IMG[k]) return; SPR_IMG[k] = [1, 2, 3].map(n => { const im = new Image(); im.src = 'assets/enemy/' + k + '_' + n + '.webp'; return im; }); });
};
// 畫一隻敵人的動畫格；want＝想要面向哪邊（1 右、-1 左）；w＝寬度。圖還沒載好就回傳 false（改畫程式造型）
Dr.sprite = function (ctx, key, t, want, w, seed) {
  const fr = SPR_IMG[key]; if (!fr) return false;
  const im = fr[Math.floor(t * 6 + (seed || 0)) % 3];
  if (!im.complete || !im.naturalWidth) return false;
  const face = SPR[key], h = w * im.naturalHeight / im.naturalWidth, sx = face && face !== want ? -1 : 1;
  ctx.save(); ctx.scale(sx, 1); const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.imageSmoothingEnabled = sm; ctx.restore();
  return true;
};
Dr.boss = function (ctx, id, t, s, flip) { ctx.save(); ctx.scale(s * (flip || 1), s); (BOSS_DRAW[id] || BOSS_DRAW.isopod)(ctx, t); ctx.restore(); };
// 鬼盜船：高級海盜（綠色鬼火、半透明）
Dr.GHOST = { hull: 'h_mech', bridge: 'b_tac', bow: 'w_field', engine: 'e_fusion', cargo: null, wpn: ['m_beam', 'm_rail', 's_swarm', 'g_fab', 'g_laser'] };
Dr.GHOST_LOOK = { hull: '#16302c', trim: '#7cff9d', glow: '#9dffcf', stripe: 2, decal: '' };
// 封鎖線：寫實像素坦克（砲管朝左，對著你）
Dr.tank = function (ctx, t, s) {
  ctx.save(); ctx.scale(s, s);
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  // 履帶
  r(-62, 14, 124, 26, '#1a1c1e'); r(-60, 16, 120, 22, '#2b2e30');
  for (let x = -58 + ((t * 40) % 8); x < 58; x += 8) r(x, 15, 4, 2, '#4a4e52'); for (let x = -58 + ((-t * 40) % 8 + 8) % 8; x < 58; x += 8) r(x, 37, 4, 2, '#4a4e52');
  for (let i = 0; i < 6; i++) { const x = -48 + i * 19; ctx.beginPath(); ctx.arc(x, 27, 8, 0, TAU); ctx.fillStyle = '#3a3e40'; ctx.fill(); ctx.beginPath(); ctx.arc(x, 27, 3, 0, TAU); ctx.fillStyle = '#6a6e70'; ctx.fill(); }
  r(-66, 20, 8, 12, '#2b2e30'); r(58, 20, 8, 12, '#2b2e30');
  // 車體（斜面裝甲）
  ctx.fillStyle = '#4a5a3a'; poly(ctx, [[-64, 14], [-56, -2], [58, -2], [66, 14]]); ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2; ctx.stroke();
  r(-54, 0, 108, 3, '#6a7a52'); r(-60, 10, 120, 3, '#33402a');
  // 迷彩
  [[-40, 4, 18, 5], [-6, 2, 14, 6], [24, 5, 20, 4]].forEach(([x, y, w, h]) => r(x, y, w, h, '#3a4a2c'));
  // 砲塔
  ctx.fillStyle = '#56663f'; poly(ctx, [[-30, -2], [-24, -20], [22, -22], [34, -10], [32, -2]]); ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2; ctx.stroke();
  r(-22, -19, 40, 3, '#7a8a5a'); r(-4, -14, 22, 6, '#3a4a2c');
  // 砲管（朝左）＋砲口制退器
  const rec = Math.max(0, Math.sin(t * 2.2) > 0.96 ? 4 : 0);
  r(-96 + rec, -15, 70, 6, '#3e4a32'); r(-96 + rec, -15, 70, 2, '#5e6c48'); r(-104 + rec, -17, 10, 10, '#2a3222'); r(-104 + rec, -14, 2, 4, '#05080a');
  if (rec) { ctx.fillStyle = '#ffd23f'; poly(ctx, [[-106, -12], [-122, -18], [-116, -12], [-124, -6]]); ctx.fill(); }
  // 艙蓋、天線、機槍
  r(2, -26, 12, 5, '#3a4a2c'); r(18, -40, 1, 18, '#8890a8'); r(17, -42, 3, 2, '#ff3b3b');
  r(-10, -28, 14, 2, '#1a1c1e'); r(-14, -29, 4, 4, '#2a2e30');
  // 白色編號
  r(10, -17, 2, 4, '#e8e8d8'); r(13, -17, 2, 4, '#e8e8d8');
  ctx.restore();
};

// 商店／改造用的零件縮圖：只畫該部位，自動裁切置中（低解析度＋放大＝像素風）
const THUMB = {};
// 第 19 輪：用 file:// 開的時候圖片會讓畫布「被汙染」不能輸出 → 直接用零件原圖當縮圖
Dr.partURL = function (id, look) { try { return partURL0(id, look); } catch (e) { const p = P(id); return 'assets/ship/' + (p.craft && p.as || id) + '.webp'; } };
function partURL0(id, look) {
  const key = id + JSON.stringify(look || {}); if (THUMB[key]) return THUMB[key];
  const su = Dr.partSprURL && Dr.partSprURL(id, look); if (su) return (THUMB[key] = su);
  const p = P(id), sl = p.slot;
  const ship = { hull: sl === 'hull' ? id : 'h_std', bridge: sl === 'bridge' ? id : 'b_cab', bow: sl === 'bow' ? id : 'w_blunt', engine: sl === 'engine' ? id : 'e_ion', cargo: sl === 'cargo' ? id : 'c_small', wpn: sl === 'wpn' ? [id] : [] };
  const W0 = 520, H0 = 300, big = document.createElement('canvas'); big.width = W0; big.height = H0;
  const b = big.getContext('2d'); b.translate(W0 / 2, H0 / 2); Dr.ship(b, ship, look, 0.4, { only: sl, flame: 0.45 });
  const px = b.getImageData(0, 0, W0, H0).data; let l = W0, r = 0, tp = H0, bt = 0;
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) if (px[(y * W0 + x) * 4 + 3] > 20) { if (x < l) l = x; if (x > r) r = x; if (y < tp) tp = y; if (y > bt) bt = y; }
  const cv = document.createElement('canvas'); cv.width = 56; cv.height = 32;
  if (r > l) { const c = cv.getContext('2d'), sc = Math.min(52 / (r - l + 1), 28 / (bt - tp + 1), 1.2); c.translate(28, 16); c.scale(sc, sc); c.translate(-(l + r) / 2 + W0 / 2, -(tp + bt) / 2 + H0 / 2); Dr.ship(c, ship, look, 0.4, { only: sl, flame: 0.45 }); }
  return (THUMB[key] = cv.toDataURL());
}
// ---------------- 飛彈造型（朝 +x）----------------
Dr.missile = function (ctx, id, s) {
  ctx.save(); ctx.scale(s, s);
  const F = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  if (id === 's_bio') { F('#05080a', -6, -2.5, 13, 5); F('#d6ffb8', -5, -1.5, 9, 3); F('#ff3b3b', -2, -1.5, 2, 3); F('#7cff4f', 4, -1.5, 3, 3); F('#3c8a2a', -6, -3.5, 3, 2); F('#3c8a2a', -6, 1.5, 3, 2); }
  else if (id === 's_drill') { F('#05080a', -7, -3, 13, 6); F('#8f9aa6', -6, -2, 8, 4); F('#ff9a3c', -6, -2, 2, 4); poly(ctx, [[2, -3], [9, 0], [2, 3]]); ctx.fillStyle = '#c9d2db'; ctx.fill(); F('#3b3f48', 4, -1, 1, 2); F('#3b3f48', 6, -0.5, 1, 1); F('#55606c', -7, -4, 3, 2); F('#55606c', -7, 2, 3, 2); }
  else if (id === 's_chick') { F('#f4f0e6', -7, -1, 5, 2); F('#f4f0e6', -8, -2, 2, 1.5); F('#f4f0e6', -8, 0.5, 2, 1.5); ctx.fillStyle = '#05080a'; ctx.beginPath(); ctx.ellipse(1, 0, 5.5, 3.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8792a'; ctx.beginPath(); ctx.ellipse(1, 0, 4.6, 2.8, 0, 0, TAU); ctx.fill(); F('#f0b25a', -1, -2, 4, 1); }
  else if (id === 's_fat') {   // 第 38 輪：重核胖子（粗短、紅色彈頭、黃黑警示帶）
    ctx.fillStyle = '#05080a'; ctx.beginPath(); ctx.ellipse(0, 0, 8.5, 5, 0, 0, TAU); ctx.fill(); F('#05080a', -11, -6, 4, 12);
    ctx.fillStyle = '#4a4f5a'; ctx.beginPath(); ctx.ellipse(-0.5, 0, 7.3, 3.9, 0, 0, TAU); ctx.fill();
    F('#7a808c', -6, -3, 9, 1.5); ctx.fillStyle = '#d2283a'; ctx.beginPath(); ctx.ellipse(5, 0, 3.4, 3.2, 0, -Math.PI / 2, Math.PI / 2); ctx.fill();
    F('#ffd23f', -3, -3.6, 1.5, 7.2); F('#05080a', -1.5, -3.6, 1.5, 7.2); F('#ffd23f', 0, -3.6, 1.5, 7.2);
    F('#2b2f36', -10, -5, 3, 3); F('#2b2f36', -10, 2, 3, 3); F('#ff9a3c', -9, -1, 2, 2); }
  else if (id === 's_tri') { F('#05080a', -7, -1.2, 13, 2.4); F('#ffd23f', -6, -0.6, 10, 1.2); F('#fff7b0', 4, -0.6, 2, 1.2); F('#c89a1a', -7, -2, 2, 1); F('#c89a1a', -7, 1, 2, 1); }   // 三叉：細長黃色小飛彈
  else if (id === 's_tri0') { F('#05080a', -7, -2.5, 14, 5); F('#3a3f48', -6, -1.5, 9, 3); F('#ffd23f', 0, -2, 1.5, 4); F('#ffd23f', 3, -1.5, 1.5, 3); F('#d2283a', 5, -1, 2, 2); }   // 三叉：還沒分裂的母彈
  else if (id === 's_spiral') { F('#05080a', -7, -2.5, 14, 5); F('#1d5fd6', -6, -1.5, 10, 3); F('#7fd8ff', -4, -1.5, 1.5, 3); F('#7fd8ff', -1, -1.5, 1.5, 3); F('#7fd8ff', 2, -1.5, 1.5, 3); F('#e6f6ff', 4, -1, 3, 2); F('#2fb8ff', -8, -3.5, 3, 2); F('#2fb8ff', -8, 1.5, 3, 2); }
  else { F('#05080a', -4, -1.5, 9, 3); F('#dfe6ee', -3, -1, 6, 2); F('#ff3b3b', 3, -1, 2, 2); F('#8f9aa6', -4, -2, 2, 1); F('#8f9aa6', -4, 1, 2, 1); }
  ctx.restore();
};
const MIS_TRAIL = { s_bio: '#7cff4f', s_drill: '#ff9a3c', s_chick: '#ffd23f', s_swarm: '#dfe6ee', s_fat: '#ff6b3d', s_tri: '#ffd23f', s_spiral: '#2fb8ff' };
// 第 38 輪：飛彈飛行（我方、掠奪對手共用）：L 發射點 → A 升空頂點 → b 目標；p＝進度 0～1
//   蜂群：3 枚錯開；三叉：升空時 1 枚母彈，過頂點後 Y 字分成 3 枚黃色細飛彈、最後收攏打中；藍旋：邊飛邊螺旋、雙股藍色尾煙；胖子：大一號、粗尾煙
Dr.misFly = function (ctx, wid, L, A, b, p, k) {
  const at = q => { if (q < 0.3) { const u = q / 0.3, e = 1 - (1 - u) * (1 - u); return [L[0] + (A[0] - L[0]) * e, L[1] + (A[1] - L[1]) * e]; } const v = (q - 0.3) / 0.7, e = v * v * 0.6 + v * 0.4; return [A[0] + (b[0] - A[0]) * e, A[1] + (b[1] - A[1]) * e]; };
  const nrm = q => { const P0 = at(q), P1 = at(Math.max(0, q - 0.02)), dx = P0[0] - P1[0], dy = P0[1] - P1[1], dl = Math.hypot(dx, dy) || 1; return [-dy / dl, dx / dl]; };
  const tri = wid === 's_tri', spi = wid === 's_spiral', fat = wid === 's_fat';
  const n = wid === 's_swarm' || (tri && p >= 0.3) ? 3 : 1, ms = Math.max(1, k * 1.3) * (fat ? 1.25 : 1);
  // 每一枚在進度 q 的位置（含側向偏移）
  const pos = (q, j) => {
    const P0 = at(q);
    if (tri) { if (q < 0.3) return P0; const v = (q - 0.3) / 0.7, sp = (j - 1) * 26 * k * Math.pow(Math.sin(Math.min(1, v * 1.25) * Math.PI), 0.7), N = nrm(q); return [P0[0] + N[0] * sp, P0[1] + N[1] * sp]; }
    if (spi) { const N = nrm(q), w = Math.sin(q * 26) * 7 * k * Math.min(1, q * 4); return [P0[0] + N[0] * w, P0[1] + N[1] * w]; }
    const off = (j - (n - 1) / 2) * 5 * k; return [P0[0] + off * 0.4, P0[1] + off];
  };
  for (let j = 0; j < n; j++) {
    const q = tri ? p : Math.max(0, p - j * 0.06); if (q <= 0) continue;
    const P0 = pos(q, j), P1 = pos(Math.max(0, q - 0.015), j);
    for (let i = 1; i <= (spi ? 12 : 7); i++) {   // 尾煙：沿著路徑往回取樣
      const qq = Math.max(0, q - i * (spi ? 0.018 : 0.025)), tp = pos(qq, j), sz = Math.max(1, Math.round((fat ? 4 : wid === 's_drill' ? 3 : tri ? 1.5 : 2) * k));
      ctx.globalAlpha = Math.max(0, (spi ? 0.8 : 0.7) - i * (spi ? 0.06 : 0.09));
      ctx.fillStyle = spi && i % 2 ? '#bfe8ff' : MIS_TRAIL[wid] || '#fff';
      if (spi) { const N = nrm(qq), w2 = Math.cos(qq * 26) * 4 * k; ctx.fillRect(Math.round(tp[0] + N[0] * w2 - sz / 2), Math.round(tp[1] + N[1] * w2 - sz / 2), sz, sz); ctx.fillStyle = '#1d5fd6'; ctx.fillRect(Math.round(tp[0] - N[0] * w2 - sz / 2), Math.round(tp[1] - N[1] * w2 - sz / 2), sz, sz); }
      else ctx.fillRect(Math.round(tp[0] - sz / 2), Math.round(tp[1] - sz / 2), sz, sz);
    }
    ctx.globalAlpha = 1;
    if (tri && j === 1 && q >= 0.3 && q < 0.36) { ctx.fillStyle = '#fff7b0'; ctx.globalAlpha = 1 - (q - 0.3) / 0.06; ctx.beginPath(); ctx.arc(P0[0], P0[1], 7 * k, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }   // 分裂的閃光
    ctx.save(); ctx.translate(Math.round(P0[0]), Math.round(P0[1])); ctx.rotate(q < 0.3 ? -Math.PI / 2 : Math.atan2(P0[1] - P1[1], P0[0] - P1[0]));
    Dr.missile(ctx, tri && q < 0.3 ? 's_tri0' : wid, ms); ctx.restore();
  }
};
// ---------------- 船員大頭照（第 5 輪：像素紙娃娃）----------------
// 64×64 像素格，每個人的頭、眼睛、嘴巴、耳朵位置都固定（Dr.FACE），頭飾才能對準：
//   頭頂 y≈11、眼睛 y=28、嘴巴 y=37、耳朵 x=20／43、臉中線 x=32
// 畫法：先在透明圖層畫人（後髮→身體→脖子→臉→五官→義體→前髮→頭飾），再沿輪廓加兩色霓虹邊光，最後疊在背景上
Dr.FACE = { top: 11, eye: 28, mouth: 37, earL: 20, earR: 43, cx: 32 };
const PT_N = 64;
// 臉每一列的半寬（y=12～44）
const FACE_W = [5, 7, 8, 9, 10, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 10, 9, 9, 8, 8, 7, 6, 5, 4, 3];
function ptLook(c) {
  const L = Object.assign({ g: 'm', hs: 0, hair: '#2b2622', skin: '#f1c9a0', eye: '#2fe6ff', out: '#2fe6ff', cy: 0, hw: '' }, c.look || {});
  if (c.sp === 'droid' && !c.look) L.skin = '#b9c4d6';
  return L;
}
Dr.portrait = function (cv, c, opt) {
  opt = opt || {};
  if (cv.width !== PT_N) { cv.width = PT_N; cv.height = PT_N; }
  const ctx = cv.getContext('2d'), L = ptLook(c);
  // 人物圖層
  const F = document.createElement('canvas'); F.width = F.height = PT_N;
  const f = F.getContext('2d');
  const px = (x, y, w, h, col) => { f.fillStyle = col; f.fillRect(x, y, w, h); };
  const hair = L.hair, hairL = shade(hair, 0.32), hairD = shade(hair, -0.42);
  const skin = L.skin, skinL = shade(skin, 0.18), skinD = shade(skin, -0.22), skinDD = shade(skin, -0.4);
  const fem = L.g === 'f', hs = L.hs | 0;
  const rowW = y => { const i = y - 12; if (i < 0 || i >= FACE_W.length) return 0; let w = FACE_W[i]; if (fem && y >= 35) w = Math.max(2, w - 1); return w; };
  // ── 後髮（長髮、鮑伯、馬尾、長捲：在頭和肩膀後面）──
  if (hs === 1 || hs === 7 || hs === 8 || hs === 9) { for (let y = 14; y < 58; y++) { const wob = hs === 7 ? Math.round(Math.sin(y * 0.7) * 1.5) : 0; const w = y < 22 ? 12 + (y - 14) * 0.4 : 15; px(32 - w + wob, y, w * 2, 1, y % 5 === 0 ? hairD : hair); } }
  if (hs === 4) for (let y = 14; y < 42; y++) px(19, y, 26, 1, hair);
  if (hs === 6) { for (let y = 16; y < 52; y++) { const x = 43 + Math.round(Math.sin(y * 0.25) * 2); px(x, y, y < 22 ? 5 : 6, 1, y % 4 === 0 ? hairD : hair); } px(42, 17, 4, 3, '#ff4fd8'); }
  // ── 肩膀＋外套（高領）──
  const jk = shade(L.out, -0.72), jkL = shade(L.out, -0.55);
  for (let y = 49; y < PT_N; y++) { const w = 13 + Math.min(16, (y - 49) * 1.6); px(Math.round(32 - w), y, Math.round(w * 2), 1, jk); }
  for (let y = 52; y < PT_N; y++) px(Math.round(32 - 13 - (y - 52) * 1.3), y, 3, 1, jkL);   // 左肩受光
  px(24, 45, 16, 7, shade(L.out, -0.8)); px(25, 45, 14, 1, jkL);                          // 高領
  for (let y = 53; y < PT_N; y += 3) px(31, y, 2, 1, L.out);                               // 拉鍊燈
  // ── 脖子 ──
  px(28, 40, 9, 6, skinD); px(28, 40, 9, 2, skinDD);
  // ── 臉 ──
  for (let y = 12; y <= 44; y++) { const w = rowW(y); if (!w) continue; px(32 - w, y, w * 2, 1, skin); px(32 + w - 3, y, 3, 1, skinD); if (y > 17 && y < 36) px(32 - w, y, 1, 1, skinL); }
  // 耳朵
  if (c.sp !== 'cat') { px(19, 26, 2, 7, skin); px(19, 28, 1, 3, skinD); px(43, 26, 2, 7, skinD); px(44, 28, 1, 3, skinDD); }
  // 下巴陰影、顴骨
  px(26, 39, 12, 1, skinD); if (!fem) { px(23, 34, 2, 3, skinD); px(39, 34, 2, 3, skinDD); }
  // ── 五官（位置固定）──
  const E = Dr.FACE.eye;
  // 眉毛
  px(24, E - 3, 5, fem ? 1 : 2, hairD); px(35, E - 3, 5, fem ? 1 : 2, hairD);
  // 眼睛：眼白＋虹膜＋上眼線
  [[24, 1], [35, 0]].forEach(([x, inner]) => {
    px(x, E, 5, 2, '#e8ecf0');
    px(x + (inner ? 2 : 1), E, 2, 2, L.eye); px(x + (inner ? 3 : 1), E + 1, 1, 1, '#05080a');
    px(x - (fem ? 1 : 0), E - 1, 5 + (fem ? 1 : 0), 1, '#14101a');
    if (fem) px(inner ? x - 1 : x + 5, E - 2, 1, 1, '#14101a');
  });
  // 鼻子
  px(32, 30, 1, 4, skinD); px(31, 34, 2, 1, skinDD);
  // 嘴
  if (fem) { px(29, 37, 6, 1, shade('#c4566a', -0.2)); px(30, 38, 4, 1, '#c4566a'); }
  else { px(29, 37, 6, 1, skinDD); }
  // 種族
  if (c.sp === 'droid') { px(21, 33, 4, 1, '#5a6378'); px(39, 33, 4, 1, '#5a6378'); px(32, 40, 1, 4, '#5a6378'); px(24, 15, 1, 6, '#5a6378'); }
  if (c.sp === 'cat') { f.fillStyle = 'rgba(255,255,255,.75)'; f.fillRect(13, 34, 8, 1); f.fillRect(14, 37, 7, 1); f.fillRect(43, 34, 8, 1); f.fillRect(43, 37, 7, 1); px(31, 34, 2, 1, '#ff8fb0'); }
  // ── 義體 ──
  const cy = L.cy | 0;
  if (cy === 1) { px(21, E - 1, 23, 4, '#0c0f16'); px(22, E, 21, 2, L.eye); px(22, E, 21, 1, shade(L.eye, 0.5)); }
  if (cy === 2) { px(34, E - 2, 7, 6, '#2b303b'); px(35, E - 1, 5, 4, '#11151c'); px(37, E, 2, 2, '#ff2b4a'); px(41, E + 1, 3, 1, '#8890a8'); px(37, E + 4, 1, 4, '#8890a8'); }
  if (cy === 3) { for (let y = 33; y < 43; y++) { const w = Math.min(rowW(y), 10); px(32 - w, y, w * 2, 1, '#1b1f2a'); } for (let k = 0; k < 4; k++) px(27 + k * 3, 36, 1, 4, L.eye); }
  if (cy === 4) { px(20, E - 2, 25, 5, '#0d0d0d'); px(20, E - 2, 25, 1, '#3a3a3a'); }
  // ── 前髮 ──
  const cap = (y0, y1, wAdd, col) => { for (let y = y0; y <= y1; y++) { const w = y < 12 ? Math.max(3, 11 - (12 - y) * 2) + wAdd : rowW(y) + wAdd; px(32 - w, y, w * 2, 1, col || hair); } };
  const strands = () => { for (let k = 0; k < 4; k++) px(24 + k * 5, 10 + (k % 2), 1, 5, hairL); };
  if (hs === 0) { // 刺蝟短髮
    cap(8, 19, 1); strands();
    [[22, 4], [27, 2], [32, 3], [37, 2], [42, 5]].forEach(([x, y]) => { for (let i = 0; i < 6; i++) px(x - Math.floor(i / 2), y + i, 1 + i, 1, hair); });
    for (let x = 21; x < 44; x += 4) px(x, 20, 2, 2, hair);
  }
  if (hs === 1 || hs === 7) { // 長直／長捲：瀏海＋兩側長髮
    cap(8, 20, 1); strands(); for (let x = 21; x < 44; x += 3) px(x, 21, 2, x % 2 ? 2 : 1, hair);
    for (let y = 20; y < 50; y++) { const wob = hs === 7 ? Math.round(Math.sin(y * 0.7) * 1.5) : 0; px(18 + wob, y, 4, 1, hair); px(42 + wob, y, 4, 1, hairD); }
  }
  if (hs === 2) { // 莫霍克：兩側剃短
    cap(10, 19, 0, shade(skin, -0.28)); for (let y = 1; y < 20; y++) px(29, y, 6, 1, y % 3 ? hair : hairL);
  }
  if (hs === 3) { cap(9, 16, 0); for (let x = 22; x < 42; x += 3) px(x, 11, 1, 1, hairL); }   // 寸頭
  if (hs === 4) { cap(8, 22, 2); strands(); px(20, 22, 24, 2, hair); for (let y = 22; y < 41; y++) { px(19, y, 4, 1, hair); px(41, y, 4, 1, hairD); } }   // 鮑伯
  if (hs === 5) { // 側剃旁分
    cap(10, 18, 0, shade(skin, -0.28)); cap(7, 15, 1);
    for (let y = 14; y < 25; y++) px(20, y, Math.max(2, 22 - (y - 14) * 2), 1, y % 3 ? hair : hairL);
  }
  if (hs === 6) { cap(8, 19, 1); strands(); for (let y = 19; y < 24; y++) px(20, y, 8 - (y - 19), 1, hair); px(20, 19, 24, 2, hair); }   // 馬尾（前面）
  if (hs === 8) { // 長直髮旁分：上面跟側剃旁分一樣（右側剃短＋左邊斜瀏海），再加左右長髮
    cap(10, 18, 0, shade(skin, -0.28)); cap(7, 15, 1);
    for (let y = 14; y < 25; y++) px(20, y, Math.max(2, 22 - (y - 14) * 2), 1, y % 3 ? hair : hairL);
    for (let y = 18; y < 52; y++) { px(18, y, 4, 1, y % 5 ? hair : hairD); if (y > 24) px(42, y, 4, 1, hairD); }
  }
  if (hs === 9) { // 忍者綁頭：頭頂紮髻＋額前布條＋長髮
    cap(8, 19, 1); for (let y = 0; y < 8; y++) px(29 - (y > 1 && y < 6 ? 1 : 0), y, 7 + (y > 1 && y < 6 ? 2 : 0), 1, y % 3 ? hair : hairL);
    px(28, 7, 9, 2, '#c43b3b');
    px(19, 17, 27, 4, '#1d2440'); px(19, 17, 27, 1, '#3a4570'); px(29, 18, 7, 2, '#5a6378');
    for (let y = 18; y < 32; y++) px(45 + Math.round((y - 18) * 0.35), y, 2, 1, '#1d2440');
    for (let x = 21; x < 44; x += 4) px(x, 21, 2, 2, hair);
    for (let y = 21; y < 50; y++) { px(18, y, 3, 1, hair); px(43, y, 3, 1, hairD); }
  }
  if (c.sp === 'cat') { [[21, 1], [43, -1]].forEach(([x, d]) => { for (let i = 0; i < 9; i++) px(x - (d > 0 ? 0 : 8 - i), 3 + i, 9 - i, 1, hair); px(x + (d > 0 ? 2 : -4), 7, 3, 4, '#ffb6c9'); }); }
  // ── 頭飾（錨點固定）──
  const hw = L.hw;
  if (hw === 'shades') { px(21, E - 1, 23, 4, '#0a0a12'); px(22, E, 9, 2, '#1f2a5a'); px(34, E, 9, 2, '#1f2a5a'); px(22, E, 4, 1, '#2fe6ff'); px(34, E, 4, 1, '#ff4fd8'); px(18, E, 3, 1, '#0a0a12'); }
  if (hw === 'phones') { for (let x = 19; x < 46; x++) { const y = 7 + Math.round(Math.pow((x - 32) / 13, 2) * 6); px(x, y, 1, 2, '#22262e'); } px(16, 24, 6, 11, '#22262e'); px(43, 24, 6, 11, '#22262e'); px(17, 28, 2, 3, L.out); px(46, 28, 2, 3, L.out); }
  if (hw === 'band') { px(19, 18, 27, 3, '#ff4fd8'); px(19, 18, 27, 1, '#ffb0ee'); px(45, 19, 3, 2, '#ff4fd8'); px(46, 21, 2, 6, '#ff4fd8'); px(48, 22, 2, 5, '#c43ba8'); }
  if (hw === 'goggles') { px(19, 16, 27, 3, '#3a2a1e'); [[23, 0], [35, 0]].forEach(([x]) => { px(x, 14, 8, 7, '#8a6a3a'); px(x + 1, 15, 6, 5, '#2fe6ff'); px(x + 1, 15, 2, 2, '#c8fbff'); }); }
  if (hw === 'mask') { for (let y = 31; y < 42; y++) { const w = y < 33 ? 6 : 8; px(32 - w, y, w * 2, 1, y === 31 ? '#9aa3b0' : '#cfd6de'); } px(25, 41, 14, 1, '#7a8290'); px(29, 35, 6, 3, '#5a6270'); px(40, 37, 6, 6, '#7a8290'); px(41, 38, 4, 4, L.out); px(20, 32, 4, 1, '#3a3f4a'); px(40, 32, 4, 1, '#3a3f4a'); for (let y = 43; y < 52; y++) px(44 + (y % 2), y, 2, 1, '#5a6270'); }
  if (hw === 'antenna') { px(40, 1, 1, 12, '#8890a8'); px(39, 0, 3, 3, '#ff3b5c'); px(38, 11, 5, 3, '#5a6270'); }
  if (hw === 'catear') { px(19, 13, 27, 2, '#14101a'); [[20, 1], [44, -1]].forEach(([x, d]) => { for (let i = 0; i < 9; i++) px(d > 0 ? x : x - 9 + i + 1, 4 + i, 9 - i, 1, '#14101a'); px(d > 0 ? x + 2 : x - 5, 8, 3, 4, '#ff6ec7'); }); }
  if (hw === 'catfluff') { [[20, 1], [44, -1]].forEach(([x, d]) => { for (let i = 0; i < 10; i++) px(d > 0 ? x - 1 : x - 10 + i + 1, 2 + i, 10 - i, 1, '#f4f0ff'); px(d > 0 ? x + 1 : x - 6, 6, 4, 5, '#ffb6c9'); px(d > 0 ? x - 1 : x - 1, 11, 2, 1, '#d8d0e8'); }); }
  if (hw === 'gasmask') { for (let y = 31; y < 43; y++) { const w = y < 33 ? 7 : y > 40 ? 6 : 9; px(32 - w, y, w * 2, 1, y === 31 ? '#2a2a30' : '#121216'); } [[24, 0], [36, 0]].forEach(([x]) => { px(x, 36, 6, 6, '#2a2a30'); px(x + 1, 37, 4, 4, '#3a3a44'); px(x + 2, 38, 2, 2, '#121216'); }); px(20, 32, 4, 1, '#121216'); px(40, 32, 4, 1, '#121216'); px(31, 40, 2, 2, L.out); }
  if (hw === 'devil') { [[23, 1], [41, -1]].forEach(([x, d]) => { for (let i = 0; i < 7; i++) px(x + d * Math.floor(i / 3) - (d < 0 ? Math.max(0, 3 - Math.floor(i / 2)) : 0), 10 - i, Math.max(1, 4 - Math.floor(i / 2)), 1, i < 2 ? '#7a0e1c' : '#c4182e'); }); }
  if (hw === 'bunny') { [[24, 0], [36, 1]].forEach(([x, k]) => { for (let y = 0; y < 12; y++) { const tilt = k ? Math.floor(y / 4) : -Math.floor(y / 4); px(x - tilt + (k ? 2 : 0), y - 2, 5, 1, '#f4f0ff'); if (y > 1 && y < 10) px(x - tilt + (k ? 3 : 1), y - 2, 2, 1, '#ffb6c9'); } }); px(22, 10, 21, 2, '#f4f0ff'); }
  if (hw === 'oxhorn') { [[1], [-1]].forEach(([d]) => { const bx = d > 0 ? 20 : 43; for (let i = 0; i < 9; i++) { const x = bx - d * i, y = 15 - Math.round(Math.pow(i / 8, 2) * 9); px(Math.min(x, x - d), y, 2, Math.max(1, 3 - Math.floor(i / 3)), i > 6 ? '#3a3020' : '#e8dcc0'); } }); }
  if (hw === 'ramhorn') { [[19, 1], [45, -1]].forEach(([cx, d]) => { for (let k = 0; k < 26; k++) { const ang = -Math.PI * 0.6 + k * 0.3, r = 7 - k * 0.22; const x = Math.round(cx - d * Math.cos(ang) * r), y = Math.round(21 + Math.sin(ang) * r); px(x - 1, y - 1, 3, 3, k % 3 === 0 ? '#6a5236' : '#b89a70'); } }); }
  if (hw === 'sniper') { px(20, E - 3, 25, 1, '#22262e'); px(34, E - 3, 9, 7, '#14161c'); px(35, E - 2, 7, 5, '#3a0a10'); px(36, E - 1, 5, 3, '#ff2b4a'); px(38, E - 2, 1, 5, '#ffd0d8'); px(36, E, 5, 1, '#ffd0d8'); px(43, E - 1, 4, 2, '#22262e'); px(46, E - 4, 1, 4, '#5a6378'); }
  if (hw === 'patch') { for (let k = 0; k < 16; k++) px(28 + k, E - 3 - Math.round(k * 0.6), 1, 2, '#0d0d0d'); px(19, E - 1, 4, 1, '#0d0d0d'); px(23, E - 2, 7, 5, '#0d0d0d'); px(24, E - 2, 5, 1, '#2a2a2a'); }
  if (hw === 'crown') { px(25, 6, 15, 5, '#e0b020'); [[25, 0], [31, 0], [37, 0]].forEach(([x]) => px(x, 2, 3, 4, '#e0b020')); px(31, 7, 3, 3, '#ff3b5c'); px(26, 7, 2, 2, '#2fe6ff'); px(37, 7, 2, 2, '#7cff4f'); px(25, 10, 15, 1, '#9a7410'); }
  // ── 霓虹邊光：右側用外套色、左側用洋紅 ──
  const id = f.getImageData(0, 0, PT_N, PT_N), d = id.data, a = (x, y) => (x < 0 || x >= PT_N || y < 0 || y >= PT_N ? 0 : d[(y * PT_N + x) * 4 + 3]);
  const rimR = hexRGB(L.out), rimL = hexRGB(opt.rim2 || '#ff4fd8'), set = (x, y, c) => { const i = (y * PT_N + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  const marks = [];
  for (let y = 0; y < PT_N - 2; y++) for (let x = 0; x < PT_N; x++) { if (!a(x, y)) continue; if (!a(x + 1, y)) marks.push([x, y, rimR]); else if (!a(x - 1, y) && y < 50) marks.push([x, y, rimL]); else if (!a(x, y - 1) && y < 30) marks.push([x, y, x > 32 ? rimR : rimL]); }
  marks.forEach(([x, y, c]) => set(x, y, c));
  f.putImageData(id, 0, 0);
  // ── 背景：深色＋外套色暈染（橫向色帶）＋掃描線 ──
  ctx.clearRect(0, 0, PT_N, PT_N);
  const bgs = [shade(L.out, -0.9), shade(L.out, -0.84), shade(L.out, -0.78), shade(L.out, -0.72)];
  for (let y = 0; y < PT_N; y++) { const k = Math.min(3, Math.floor(Math.max(0, 40 - Math.abs(y - 30)) / 11)); ctx.fillStyle = bgs[k]; ctx.fillRect(0, y, PT_N, 1); }
  ctx.fillStyle = 'rgba(255,255,255,.04)'; for (let y = 1; y < PT_N; y += 3) ctx.fillRect(0, y, PT_N, 1);
  ctx.fillStyle = shade(L.out, -0.5); for (let k = 0; k < 6; k++) ctx.fillRect(48 + (k * 7) % 14, 6 + k * 9, 6 + (k % 3) * 3, 1);   // 背景資料線（參考圖右側的電路光）
  ctx.drawImage(F, 0, 0);
};
function hexRGB(h) { const n = parseInt(String(h).replace('#', '').slice(0, 6), 16) || 0; return [n >> 16, (n >> 8) & 255, n & 255]; }

// ---------------- 船艙內部底圖（查看船內：崗位框框疊在上面）----------------
// 320×180 像素；船頭朝右。上層：輪機室（左）→ 武器室（中）→ 艦橋（右，大窗）；下層：貨艙
Dr.cabin = function (ctx, t, look) {
  const W = 320, H = 180, L0 = look || D.START_LOOK, L = Object.assign({}, L0, { hull: L0.hull || '#3f5f5c' }), trim = L.trim || '#ff4d5a', glow = L.glow || '#2fe6ff';
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  ctx.clearRect(0, 0, W, H);
  r(0, 0, W, H, '#03060a');
  // 外殼輪廓（船形：船頭在右）
  const hull = shade(L.hull, -0.55);
  poly(ctx, [[6, 22], [262, 22], [314, 70], [314, 104], [262, 172], [6, 172]]); ctx.fillStyle = hull; ctx.fill();
  poly(ctx, [[10, 26], [260, 26], [308, 71], [308, 103], [260, 168], [10, 168]]); ctx.fillStyle = '#0b1418'; ctx.fill();
  // 牆板（直條）
  for (let x = 14; x < 258; x += 16) { r(x, 28, 1, 140, '#101d22'); }
  // 上下層地板
  r(10, 98, 252, 5, shade(L.hull, -0.35)); r(10, 98, 252, 1, shade(L.hull, -0.1)); for (let x = 12; x < 262; x += 6) r(x, 100, 3, 1, '#05080a');
  r(10, 163, 252, 5, shade(L.hull, -0.35)); r(10, 163, 252, 1, shade(L.hull, -0.1));
  // 隔間牆
  [92, 176].forEach(x => { r(x, 28, 4, 70, '#162a30'); r(x, 28, 1, 70, '#24434b'); r(x, 66, 4, 18, '#05080a'); r(x + 1, 67, 2, 16, '#0d2a2e'); });   // 中間有門
  // ── 輪機室（左上）：反應爐＋管線 ──
  r(28, 40, 34, 56, '#1a2a30'); r(30, 42, 30, 52, '#0d181c');
  const pulse = 0.55 + Math.sin(t * 3) * 0.25;
  ctx.globalAlpha = pulse; r(36, 48, 18, 38, glow); ctx.globalAlpha = 1;
  r(40, 50, 10, 34, '#ffffff'); ctx.globalAlpha = 0.6; r(40, 50, 10, 34, glow); ctx.globalAlpha = 1;
  for (let y = 44; y < 92; y += 8) r(30, y, 30, 2, '#2c4a52');
  r(14, 34, 76, 3, '#2c3a40'); r(14, 34, 3, 60, '#2c3a40'); r(70, 60, 18, 3, '#2c3a40'); r(70, 60, 3, 36, '#2c3a40');
  r(74, 70, 12, 14, '#1d2c32'); r(76, 72, 3, 2, Math.sin(t * 5) > 0 ? '#7cff4f' : '#204a20'); r(81, 72, 3, 2, '#ff9a3c');
  // ── 武器室（中上）：彈藥架＋火控台 ──
  for (let k = 0; k < 3; k++) { r(104 + k * 12, 50, 9, 46, '#1d2c32'); for (let y = 54; y < 92; y += 6) r(106 + k * 12, y, 5, 3, '#c8a040'); }
  r(142, 66, 28, 30, '#1d2c32'); r(144, 68, 24, 12, '#06141a'); for (let k = 0; k < 6; k++) r(146 + k * 4, 70 + ((k * 3 + Math.floor(t * 4)) % 8), 2, 2, '#ff3b5c');
  r(144, 84, 24, 3, trim);
  // ── 艦橋（右上）：大窗＋星星＋操控台 ──
  poly(ctx, [[188, 34], [250, 34], [290, 70], [290, 82], [188, 82]]); ctx.fillStyle = '#050a1e'; ctx.fill();
  for (let i = 0; i < 26; i++) { const x = 190 + ((i * 47 + Math.floor(t * 30)) % 100), y = 36 + (i * 23) % 44; if (x < 188 + (y - 34) * 0 + 98 && x < 250 + (y - 34) * 1.1) r(x, y, 1, 1, i % 5 ? '#ffffff' : glow); }
  poly(ctx, [[188, 34], [250, 34], [290, 70], [290, 82], [188, 82]]); ctx.strokeStyle = shade(L.hull, -0.2); ctx.lineWidth = 3; ctx.stroke();
  r(218, 34, 3, 48, shade(L.hull, -0.2));
  r(196, 86, 92, 12, '#1d2c32'); r(198, 88, 88, 3, '#06141a');
  for (let k = 0; k < 10; k++) r(200 + k * 8, 89, 4, 1, ['#2fe6ff', '#ff4fd8', '#7cff4f', '#ffd23f'][(k + Math.floor(t * 2)) % 4]);
  // ── 貨艙（下層）：貨箱＋吊車 ──
  r(10, 104, 252, 59, '#0a1216');
  r(20, 106, 230, 3, '#2c3a40'); r(60 + Math.round(Math.sin(t * 0.6) * 60), 109, 3, 14, '#2c3a40'); r(54 + Math.round(Math.sin(t * 0.6) * 60), 122, 15, 3, '#ffd23f');
  [[22, 131, '#5a4a2a'], [52, 141, '#3a5a5a'], [22, 147, '#4a3a5a'], [210, 137, '#5a3a2a'], [232, 147, '#3a4a2a'], [186, 147, '#2a4a5a']].forEach(([x, y, c]) => { r(x, y, 22, 16, c); r(x, y, 22, 2, shade(c, 0.3)); r(x + 10, y, 2, 16, shade(c, -0.4)); r(x + 2, y + 6, 6, 3, trim); });
  // 警示帶
  for (let x = 12; x < 260; x += 8) r(x, 160, 4, 3, '#ffd23f');
  // 船頭（右邊）外殼條紋
  r(266, 84, 40, 3, trim);
};

// ---------------- 艦長室寵物（第 9 輪：房間背景改用使用者提供的圖，佈置品拿掉）----------------
// 寵物（底部中心；f＝走路影格、dir＝朝向 1 右／-1 左）
// 第 25 輪：有美術圖就畫圖（底部中心、塞進 26×20×k 的框；走路或會飛的才播動畫），圖還沒載好才畫下面的舊像素造型
Dr.pet = function (ctx, id, x, y, t, dir, f, k) {
  const fr = PET_IMG[id], p = D.PETS[id] || {}, im = fr && fr[f || p.fly ? Math.floor(t * (p.fly ? 5 : 8)) % 3 : 0];
  if (im && im.complete && im.naturalWidth) {
    const s = Math.min(26 * (k || 1) / im.naturalWidth, 20 * (k || 1) / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.save(); ctx.translate(x, y); if (dir < 0) ctx.scale(-1, 1); const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(im, -w / 2, -h, w, h); ctx.imageSmoothingEnabled = sm; ctx.restore(); return;
  }
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (k) ctx.scale(k, k); if (dir < 0) ctx.scale(-1, 1);
  const r = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(dx, dy, w, h); }, leg = f ? 1 : 0;
  switch (id) {
    case 'cat': r(-6, -7, 10, 5, '#e88a2e'); r(3, -11, 6, 6, '#e88a2e'); r(3, -13, 2, 2, '#e88a2e'); r(7, -13, 2, 2, '#e88a2e'); r(6, -9, 1, 1, '#05080a'); r(-8, -11 + leg, 2, 5, '#e88a2e'); r(-5, -2, 2, 2 - leg, '#b85e18'); r(1, -2, 2, 1 + leg, '#b85e18'); r(-4, -7, 1, 4, '#b85e18'); r(0, -7, 1, 4, '#b85e18'); break;
    case 'robodog': r(-6, -8, 10, 5, '#9aa3b0'); r(3, -12, 6, 5, '#b8c2cc'); r(8, -10, 2, 2, '#5a6378'); r(6, -11, 1, 1, '#2fe6ff'); r(4, -15, 1, 3, '#5a6378'); r(3, -16, 2, 1, '#ff3b5c'); r(-8, -9, 2, 2, '#9aa3b0'); r(-5, -3, 2, 3 - leg, '#5a6378'); r(1, -3, 2, 2 + leg, '#5a6378'); break;
    case 'parrot': r(-3, -10, 6, 8, '#3ac85a'); r(0, -13, 5, 4, '#3ac85a'); r(4, -12, 2, 2, '#ffd23f'); r(2, -12, 1, 1, '#05080a'); r(-5, -9 - leg * 2, 4, 3, '#c43b3b'); r(-4, -2, 2, 4, '#2fe6ff'); break;
    case 'hamster': r(-5, -7, 10, 7, '#e8b880'); r(-5, -7, 10, 2, '#f4d8b0'); r(2, -6, 1, 1, '#05080a'); r(4, -4, 1, 1, '#ff8fb0'); r(-3, -9, 2, 2, '#e8b880'); r(1, -9, 2, 2, '#e8b880'); r(-6, -12, 4, 4, '#c8a040'); break;
    case 'turtle': r(-6, -7, 12, 5, '#3a7a4a'); r(-5, -8, 10, 2, '#5aa86a'); r(-3, -6, 2, 2, '#2a5a3a'); r(2, -6, 2, 2, '#2a5a3a'); r(6, -6, 4, 3, '#8ac87a'); r(8, -5, 1, 1, '#05080a'); r(-5, -2, 2, 2 - leg, '#8ac87a'); r(3, -2, 2, 1 + leg, '#8ac87a'); break;
    case 'jelly': ctx.globalAlpha = 0.85; r(-5, -12, 10, 6, '#ff6ec7'); r(-4, -13, 8, 1, '#ffb0ee'); for (let k = 0; k < 4; k++) r(-4 + k * 3, -6, 1, 4 + ((k + (f ? 1 : 0)) % 2) * 2, '#ff9de0'); ctx.globalAlpha = 1; break;
    case 'fox': r(-6, -7, 10, 5, '#ff8a3d'); r(3, -11, 6, 5, '#ff8a3d'); r(8, -9, 2, 2, '#f4f0e8'); r(3, -13, 2, 2, '#ff8a3d'); r(7, -13, 2, 2, '#ff8a3d'); r(6, -10, 1, 1, '#05080a'); r(-11, -9 + leg, 6, 4, '#ff8a3d'); r(-12, -9 + leg, 2, 3, '#f4f0e8'); r(-5, -2, 2, 2, '#3a2010'); r(1, -2, 2, 2, '#3a2010'); break;
    case 'owl': r(-5, -13, 10, 11, '#8a6a4a'); r(-4, -12, 8, 4, '#c8a878'); r(-3, -11, 2, 2, '#ffd23f'); r(1, -11, 2, 2, '#ffd23f'); r(-2, -10, 1, 1, '#05080a'); r(2, -10, 1, 1, '#05080a'); r(-1, -8, 2, 1, '#e88a2e'); r(-6, -10 + leg, 2, 6, '#6a4a2a'); r(4, -10 + leg, 2, 6, '#6a4a2a'); break;
    case 'hedgehog': r(-6, -6, 11, 6, '#7a7f8c'); for (let k = 0; k < 6; k++) r(-6 + k * 2, -8 - (k % 2), 1, 3, '#c8ccd2'); r(5, -4, 3, 3, '#e8c8a0'); r(6, -4, 1, 1, '#05080a'); r(8, -3, 1, 1, '#05080a'); break;
    case 'chick': r(-4, -8, 8, 8, '#ffd23f'); r(-3, -9, 5, 2, '#fff07a'); r(1, -7, 1, 1, '#05080a'); r(4, -6, 2, 1, '#ff9a3c'); r(-5, -5 - leg, 2, 3, '#e8b820'); r(-1, 0, 1, 1, '#ff9a3c'); r(1, 0, 1, 1, '#ff9a3c'); r(-2, -12, 4, 3, '#2fe6ff'); break;
    case 'octo': r(-5, -12, 10, 7, '#b57bff'); r(-4, -13, 8, 1, '#d4a8ff'); r(-2, -10, 1, 2, '#05080a'); r(2, -10, 1, 2, '#05080a'); for (let k = 0; k < 5; k++) r(-5 + k * 2 + (k > 2 ? 1 : 0), -5, 1, 4 + ((k + (f ? 1 : 0)) % 2), '#9a60e0'); break;
    case 'bunny': r(-5, -7, 9, 6, '#f4f0ff'); r(2, -11, 5, 5, '#f4f0ff'); r(3, -17, 2, 6, '#f4f0ff'); r(5, -16, 1, 5, '#ffb6c9'); r(5, -9, 1, 1, '#05080a'); r(-6, -6, 2, 2, '#ffffff'); r(-4, -1, 2, 1 + leg, '#d8d0e8'); r(1, -1, 2, 2 - leg, '#d8d0e8'); break;
  }
  ctx.restore();
};

// ---------------- 背景 ----------------
const STARS = [];
for (let i = 0; i < 260; i++) STARS.push({ x: Math.random(), y: Math.random(), z: [0.15, 0.4, 1][i % 3], r: Math.random() * 1.4 + 0.3, c: Math.random() < 0.12 ? ['#ff2bd6', '#00f0ff', '#f5e663'][i % 3] : '#ffffff' });
Dr.space = function (ctx, W, H, scroll, tint, o) {
  o = o || {};
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#04050c'); g.addColorStop(0.6, tint || '#0b1030'); g.addColorStop(1, '#05060d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // 星雲
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  [[0.2, 0.3, '#ff2bd6'], [0.75, 0.25, '#00f0ff'], [0.55, 0.7, '#b57bff']].forEach(([x, y, c], i) => {
    const gx = ((x * W - scroll * 0.03 * (i + 1)) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2;
    const rg = ctx.createRadialGradient(gx, y * H, 0, gx, y * H, H * 0.6); rg.addColorStop(0, c + '22'); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  });
  ctx.restore();
  STARS.forEach(s => {
    const x = (((s.x * W - scroll * s.z) % W) + W) % W, y = s.y * H;
    ctx.fillStyle = s.c; ctx.globalAlpha = 0.35 + s.z * 0.6;
    if (s.z === 1 && o.warp) ctx.fillRect(Math.floor(x), Math.floor(y), Math.min(60, o.warp * 2), 1); else ctx.fillRect(Math.floor(x), Math.floor(y), o.streak && s.z === 1 ? 3 : 1, 1);
  });
  ctx.globalAlpha = 1;
  if (o.city) Dr.city(ctx, W, H, scroll, o.t || 0);
};
// 主畫面遠景：星港剪影（陣營色）
Dr.station = function (ctx, W, H, st, t) {
  const f = st.fac && D.FAC[st.fac], c = f ? f.c : '#2fe6ff';
  Dr.moon(ctx, W * 0.8, H * 0.3, Math.min(W, H) * 0.17, c, f && st.fac, t);
};


// 像素 cyberpunk 城市天際線（主畫面下方；兩層視差，窗戶、霓虹招牌、天線紅燈）
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const WIN = ['#ff9a3c', '#2fe6ff', '#ff4fd8', '#ffd23f', '#7cff4f'];
function makeLayer(seed, n, hmin, hmax, wmin, wmax) {
  const r = mulberry(seed), out = []; let x = 0;
  while (out.length < n) {
    const w = Math.round(wmin + r() * (wmax - wmin)), h = hmin + r() * (hmax - hmin);
    const wins = []; for (let k = 0; k < 60; k++) wins.push([r(), r(), r() < 0.45, Math.floor(r() * WIN.length), r()]);
    out.push({ x, w, h, wins, sign: r() < 0.35 ? { c: WIN[Math.floor(r() * 3)], y: r() * 0.4, w: 0.4 + r() * 0.5, v: r() < 0.5 } : null, ant: r() < 0.3, roof: Math.floor(r() * 3) });
    x += w + Math.round(r() * 3);
  }
  return { list: out, total: x };
}
const CITY = [makeLayer(7, 40, 0.18, 0.42, 10, 26), makeLayer(21, 34, 0.12, 0.34, 14, 34)];
// 電子霓虹看板：只放在幾棟比較高的前排大樓上（不要太多）
(function () { const kinds = ['logo:cat', 'bars', 'logo:tsmc', 'heart', 'marquee', 'logo:boss', 'wave', 'logo:eco']; let n = 0;
  CITY[1].list.forEach((b, i) => { if (i % 4 === 1 && b.w >= 16 && b.h > 0.2) { b.bb = kinds[n % kinds.length]; b.sign = null; n++; } }); })();
function billboard(ctx, kind, x, y, w, h, t, seed) {
  if (Math.sin(t * 9 + seed * 7.3) > 0.985) return;   // 偶爾閃一下
  const fac = kind.startsWith('logo:') ? D.FAC[kind.slice(5)] : null;
  const c = fac ? fac.c : { bars: '#2fe6ff', heart: '#ff4fd8', marquee: '#ffd23f', wave: '#7cff4f' }[kind];
  ctx.fillStyle = '#1a2224'; ctx.fillRect(x + 2, y + h, 1, 3); ctx.fillRect(x + w - 3, y + h, 1, 3);   // 支架
  ctx.fillStyle = '#05080a'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.shadowColor = c; ctx.shadowBlur = 4; ctx.fillStyle = c; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h); ctx.shadowBlur = 0;
  ctx.fillStyle = '#081418'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 1, y + 1, w - 2, h - 2); ctx.clip(); ctx.fillStyle = c;
  if (fac) { const z = h - 2; drawLogo(ctx, kind.slice(5), Math.round(x + w / 2 - z / 2), y + 1, z); }
  else if (kind === 'bars') { for (let i = 0; i < w - 4; i += 2) { const bh = Math.max(1, Math.round((h - 4) * (0.5 + 0.5 * Math.sin(t * 7 + i * 0.9 + seed)))); ctx.fillRect(x + 2 + i, y + h - 2 - bh, 1, bh); } }
  else if (kind === 'heart') { const HT = ['.aa.aa.', 'aaaaaaa', 'aaaaaaa', '.aaaaa.', '..aaa..', '...a...']; if (Math.sin(t * 5) > -0.3) HT.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === 'a') ctx.fillRect(x + Math.floor(w / 2) - 3 + i, y + Math.floor((h - 6) / 2) + j, 1, 1); }); }
  else if (kind === 'marquee') { const off = Math.floor(t * 10) % (w + 20); for (let i = 0; i < 20; i++) if ((i * 7 + 3) % 5 > 1) ctx.fillRect(x + w - off + i, y + 3, 1, (i * 3) % 4 + 2); ctx.fillRect(x + 1, y + h - 3, w - 2, 1); }
  else if (kind === 'wave') { for (let i = 0; i < w - 2; i++) ctx.fillRect(x + 1 + i, y + Math.round(h / 2 + Math.sin(t * 4 + i * 0.6) * (h / 2 - 2)), 1, 1); }
  ctx.restore();
}
Dr.city = function (ctx, W, H, scroll, t) {
  const base = H;
  // 地平線霧光
  const fog = ctx.createLinearGradient(0, H * 0.55, 0, H); fog.addColorStop(0, 'rgba(20,90,90,0)'); fog.addColorStop(1, 'rgba(30,140,130,.35)');
  ctx.fillStyle = fog; ctx.fillRect(0, H * 0.55, W, H * 0.45);
  CITY.forEach((L, li) => {
    const sp = li ? 0.05 : 0.02, scale = H / 240, off = ((scroll * sp) % L.total + L.total) % L.total;
    const facade = li ? '#0e2a2e' : '#0a1d22', edge = li ? '#1d4a4c' : '#123236';
    for (let rep = -1; rep <= Math.ceil(W / L.total) + 1; rep++) L.list.forEach(b => {
      const x = Math.floor(b.x - off + rep * L.total), w = b.w, h = Math.floor(b.h * H * (li ? 1 : 1.25)), y = base - h;
      if (x > W || x + w < 0) return;
      ctx.fillStyle = facade; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = edge; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y, 1, h);
      if (b.roof === 1) { ctx.fillStyle = facade; ctx.fillRect(x + 2, y - 3, Math.max(3, w - 6), 3); }
      if (b.ant) { ctx.fillStyle = edge; ctx.fillRect(x + (w >> 1), y - 8, 1, 8); if (Math.sin(t * 3 + b.x) > 0) { ctx.fillStyle = '#ff3b3b'; ctx.fillRect(x + (w >> 1), y - 9, 1, 1); } }
      // 窗戶
      const cols = Math.max(1, Math.floor((w - 2) / 3)), rows = Math.max(1, Math.floor((h - 4) / (li ? 4 : 3)));
      b.wins.forEach(([u, v, on, c, bl]) => {
        if (!on) return;
        const cx = x + 2 + Math.floor(u * cols) * 3, cy = y + 3 + Math.floor(v * rows) * (li ? 4 : 3);
        if (cy > base - 2) return;
        ctx.fillStyle = WIN[c]; ctx.globalAlpha = (li ? 0.85 : 0.45) * (bl > 0.92 ? 0.5 + 0.5 * Math.sin(t * 4 + bl * 50) : 1);
        ctx.fillRect(cx, cy, li ? 2 : 1, 1);
      });
      ctx.globalAlpha = 1;
      if (b.bb && li) { const bw = Math.min(w - 2, 24), bh = 13; billboard(ctx, b.bb, x + Math.floor((w - bw) / 2), y + Math.max(4, Math.floor(h * 0.14)), bw, bh, t, b.x); }
      // 霓虹招牌
      if (b.sign && li) {
        const s = b.sign;
        if (s.v) { const sh = Math.floor(h * 0.3), sx = x + w - 3; ctx.fillStyle = s.c; ctx.shadowColor = s.c; ctx.shadowBlur = 3; ctx.fillRect(sx, y + Math.floor(h * s.y) + 2, 2, sh); for (let k = 2; k < sh; k += 3) { ctx.fillStyle = '#05080a'; ctx.fillRect(sx, y + Math.floor(h * s.y) + 2 + k, 2, 1); } }
        else { const sw = Math.max(4, Math.floor(w * s.w)), sy = y + Math.floor(h * s.y) + 3; ctx.fillStyle = s.c; ctx.shadowColor = s.c; ctx.shadowBlur = 3; ctx.fillRect(x + 1, sy, sw, 3); ctx.fillStyle = '#05080a'; ctx.fillRect(x + 2, sy + 1, sw - 2, 1); }
        ctx.shadowBlur = 0;
      }
    });
  });
};
// 像素月球（主畫面右上，星港所在的星球；陣營色光環＋LOGO）
Dr.moon = function (ctx, x, y, r, c, logo, t) {
  x = Math.floor(x); y = Math.floor(y); r = Math.floor(r);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  ctx.fillStyle = '#8b9296'; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = '#a9b0b3'; ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.85, 0, TAU); ctx.fill();
  const rr = mulberry(99); ctx.fillStyle = '#6d7478';
  for (let i = 0; i < 26; i++) { const a = rr() * TAU, d = rr() * r, s = 1 + rr() * r * 0.14; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(4,8,14,.55)'; ctx.beginPath(); ctx.arc(x + r * 0.55, y + r * 0.35, r * 1.05, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(4,8,14,.45)'; ctx.beginPath(); ctx.arc(x + r * 0.85, y + r * 0.6, r * 1.0, 0, TAU); ctx.fill();
  if (logo) drawLogo(ctx, logo, Math.round(x - r * 0.7), Math.round(y - r * 0.7), Math.round(r * 1.1), 0.75);   // 星港所屬陣營的 LOGO
  ctx.restore();
  ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.globalAlpha = 0.8;
  ctx.beginPath(); ctx.ellipse(x, y, r * 1.55, r * 0.28, -0.22, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  for (let i = 0; i < 5; i++) { const a = t * 0.25 + i * 1.3; if (Math.sin(a) < 0) continue; ctx.fillStyle = c; ctx.fillRect(Math.floor(x + Math.cos(a) * r * 1.5), Math.floor(y + Math.sin(a) * r * 0.27 - Math.cos(a) * r * 0.33), 2, 1); }
  ctx.restore();
};
// 陣營 LOGO 像素圖（給介面用，取代向量 SVG）
const LOGO_CACHE = {};
Dr.logoURL = id => 'assets/logo/' + id + '.png';
D.logoSVG = (id, size) => (D.FAC[id] ? `<img class="logo" src="${Dr.logoURL(id)}" width="${size || 32}" height="${size || 32}" alt="">` : '');

// ---------------- 跑船畫面 ----------------
const T_S = T => (T ? T.s / 3 : 1);
Dr.run = function (ctx, W, H, R, S, time, T) {
  const tx = (str, x, y, size, color) => { if (!T) return; const c = T.c; c.font = `${size}px Cubic11, monospace`; c.textAlign = 'center'; c.fillStyle = '#05080a'; c.fillText(str, x * T.s + 2, y * T.s + 2); c.fillStyle = color; c.fillText(str, x * T.s, y * T.s); };
  const type = R.m.stages[Math.max(0, R.si)] || 'cruise', stg = D.stage(type);
  const k = H > W ? Math.max(Math.min(W / 980, H / 560) * 1.3, W / 400) : Math.min(W / 980, H / 560) * 1.3;   // 直式手機：以寬度為準，船不要太小
  const port = H > W;   // 直式手機：船放中間，敵人在右上（攔截）／左下（追趕）
  const sx = port ? W * 0.5 : W * 0.4, sy = port ? H * 0.5 : H * 0.46;
  R.scroll = (R.scroll || 0) + (R.lastDt || 0) * R.st.speed * 2.2;
  Dr.space(ctx, W, H, R.scroll, stg.bg, { streak: true });
  if (['cruise', 'pirate', 'chase', 'ghost', 'siege', 'siegeP'].includes(type)) Dr.moon(ctx, W * 0.82 - ((R.scroll * 0.01) % (W * 1.6)) + W * 0.3, H * 0.22, Math.min(W, H) * 0.09, '#2fe6ff', null, time);
  const FR = 125 * k, BK = 110 * k;   // 船頭／船尾的長度，敵人從這之外開始算距離
  const front = d => sx + FR + d * (W - sx - FR - 70 * k) / 1400, back = d => sx - BK + d * (sx - BK - 40 * k) / 1200;
  const X = d => (d >= 0 ? front(d) : back(d));
  const RX = d => (port ? sx + FR * 0.6 + d * (W + 30 - sx - FR * 0.6) / 1250 : X(d));   // 隕石
  const EP = d => {   // 敵人位置 [x, y]
    if (!port) return [X(d), sy];
    if (d >= 0) { const p = Math.min(1, d / 1400); return [W * 0.66 + p * W * 0.12, sy - H * 0.15 - p * H * 0.05]; }
    const p = Math.min(1, -d / 1200); return [W * 0.34 - p * W * 0.12, sy + H * 0.15 + p * H * 0.05];
  };
  const es = port ? 0.62 : 1;
  const shipPt = dir => (port ? [sx + (dir >= 0 ? 30 : -30) * k, sy - 10 * k] : [dir >= 0 ? X(0) : sx - BK * 0.6, sy - 18 * k]);
  // 黑洞
  if (type === 'hole') {
    const hx = W * 0.86, hy = H * 0.42, r = 60 * k;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(hx, hy, r * (2.4 - i * 0.4), r * (0.55 - i * 0.08), -0.2, 0, TAU); glowStroke(ctx, ['#ff6b3d', '#ff2bd6', '#f5e663'][i], 3 - i, 22); }
    for (let i = 0; i < 40; i++) { const a = time * (1 + i % 3) + i * 0.7, rr = r * (1.2 + (i % 7) * 0.2); ctx.fillStyle = i % 2 ? '#ff2bd6' : '#ffb35c'; ctx.fillRect(hx + Math.cos(a) * rr * 1.8, hy + Math.sin(a) * rr * 0.45, 2, 2); }
    ctx.restore(); ctx.beginPath(); ctx.arc(hx, hy, r, 0, TAU); ctx.fillStyle = '#000'; ctx.fill(); ctx.beginPath(); ctx.arc(hx, hy, r, 0, TAU); glowStroke(ctx, '#ffb35c', 2, 30);
  }
  // 離子風暴
  if (type === 'storm') { ctx.fillStyle = 'rgba(40,120,255,' + (0.08 + Math.sin(time * 5) * 0.04) + ')'; ctx.fillRect(0, 0, W, H); }
  R.fx.filter(f => f.k === 'bolt').forEach(f => { ctx.save(); ctx.globalAlpha = 1 - f.t / 0.4; if (f.t < 0.4) { let x = sx + f.x * k, y = 0; ctx.beginPath(); ctx.moveTo(x, y); while (y < H * 0.8) { x += (Math.random() - 0.5) * 50; y += 30; ctx.lineTo(x, y); } glowStroke(ctx, '#bfe8ff', 2, 18); } ctx.restore(); });
  // 隕石
  R.rocks.forEach(r => { ctx.save(); ctx.translate(RX(r.d), sy + r.y * k); Dr.rock(ctx, r.r * k, r.rot); ctx.restore(); });
  // 敵人（第 11 輪：可以同時好幾個——包圍戰前後各一；Boss 比較大）
  (R.ens || []).forEach((en, ei) => {
    const life = en.boss ? 1.2 : 0.8;
    if (!en.alive) { if (en.gone && !en.boss) return; en.dieT = (en.dieT || 0) + (R.lastDt || 0); if (en.dieT > life) return; }
    const k1 = k * es, flip = en.d > 0 ? -1 : 1, ep = EP(en.d), ex = en.boss ? clamp(ep[0] - flip * 70 * k1, 70 * k1 * Dr.BOSS_K, W - 70 * k1 * Dr.BOSS_K) : ep[0], ey = ep[1] + Math.sin(time * 1.3 + ei * 2) * 6 * k;   // 造型都朝右畫：在前方就翻過來面對你；Boss 很大，往外挪一點
    ctx.save(); ctx.translate(ex, ey); ctx.globalAlpha = en.alive ? 1 : Math.max(0, 1 - en.dieT / life);
    if (en.boss) { if (!Dr.sprite(ctx, 'b_' + en.boss, time, flip, 230 * k1, ei)) Dr.boss(ctx, en.boss, time, k1 * Dr.BOSS_K, flip); }
    else if (en.type === 'alien') { if (!Dr.sprite(ctx, 'a_' + en.sp, time, flip, 125 * k1, ei)) { ctx.scale(flip, 1); Dr.alienSp(ctx, en.sp, time, 0.85 * k1); } }
    else if (en.type === 'blockade') { if (!Dr.sprite(ctx, 'e_blockade', time, -1, 120 * k1, ei)) Dr.tank(ctx, time, 0.8 * k1); }
    else if (en.type === 'ghost') {   // 鬼盜船：半透明閃爍＋鬼火光暈
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 + Math.sin(time * 3) * 0.12; ctx.scale(1, 0.45); const gg = ctx.createRadialGradient(0, 0, 10 * k1, 0, 0, 120 * k1); gg.addColorStop(0, 'rgba(60,255,140,.55)'); gg.addColorStop(1, 'rgba(60,255,140,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, 120 * k1, 0, TAU); ctx.fill(); ctx.restore();
      ctx.globalAlpha *= 0.82 + Math.sin(time * 9) * 0.1; ctx.scale(-0.68 * k1, 0.68 * k1); Dr.ship(ctx, Dr.GHOST, Dr.GHOST_LOOK, time, { flame: 1.2 });
    }
    else if (en.type === 'raid') { ctx.scale(flip * 0.7 * k1, 0.7 * k1); Dr.ship(ctx, en.ship, en.look, time, { flame: 1.1 }); }
    else if (en.ship) { ctx.scale(flip * 0.66 * k1, 0.66 * k1); Dr.ship(ctx, en.ship, en.look, time, { flame: en.kite ? 1.5 : 0.8 }); }   /* 第 50 輪：零件海盜 */   /* 第 33 輪：掠奪對手（原始零件外觀＋隨機顏色）*/
    else { ctx.scale(flip * 0.62 * k1, 0.62 * k1); Dr.ship(ctx, Dr.PIRATE, Dr.PIRATE_LOOK, time, { flame: 1 }); }
    ctx.restore();
    if (en.alive) {
      const big = en.boss ? 1.9 : 1, bw = Math.round(90 * k1 * big), bx = Math.round(ex - bw / 2), by = Math.round(ey - 62 * k1 * big), bh = en.boss ? 4 : 2;
      ctx.fillStyle = '#05080a'; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2); ctx.fillStyle = en.boss ? '#ff2b4a' : '#ff3b5c'; ctx.fillRect(bx, by, Math.round(bw * Math.max(0, en.hp / en.max)), bh);
      if (!en.boss) tx(G.t(en.n), ex, ey - 68 * k1, port ? 13 : 16, '#ffffff');   // Boss 名字顯示在上方的計時框
      { const dd = Math.round(Math.abs(en.d)), inR = R.st && dd <= R.st.range;   /* 第 31 輪：敵人頭上顯示距離（在射程內＝綠色） */
        tx('↔ ' + dd, ex, en.boss ? by - 10 * k : ey + 56 * k1, port ? 12 : 14, inR ? '#7cff4f' : '#9aa4b8');
        const stx = [en.stun > 0 && '💫' + G.t('震盪'), en.blind > 0 && '👁' + G.t('致盲'), en.bleed > 0 && '🩸' + G.t('出血')].filter(Boolean).join(' ');   /* 第 47 輪：夜鶯異常狀態 */
        if (stx) tx(stx, ex, en.boss ? by - 26 * k : ey + 72 * k1, port ? 12 : 14, '#ffd23f'); }
    }
  });
  // 自己的船
  const shipY = sy + Math.sin(time * 2) * 4 * k, shipFl = { flame: type === 'hole' ? 1.6 : 1.2 };
  if (R.flash > 0) {   // 第 7 輪：受傷時只把船的形狀染紅（以前是疊一個紅色方框，離子風暴時會一直閃）
    const sc = 0.66 * k, ow = Math.ceil(400 * sc), oh = Math.ceil(220 * sc), off = Dr._off || (Dr._off = document.createElement('canvas'));
    if (off.width !== ow || off.height !== oh) { off.width = ow; off.height = oh; }
    const o = off.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, ow, oh); o.imageSmoothingEnabled = false;
    o.save(); o.translate(Math.round(ow * 0.5), Math.round(oh * 0.5)); o.scale(sc, sc); Dr.ship(o, G.sim.lookShip(S), S.look, time, shipFl); o.restore();
    o.globalCompositeOperation = 'source-atop'; o.globalAlpha = Math.min(0.6, R.flash * 2.4); o.fillStyle = '#ff2b4a'; o.fillRect(0, 0, ow, oh); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1;
    ctx.drawImage(off, Math.round(sx - ow * 0.5), Math.round(shipY - oh * 0.5));
    ctx.save();
  } else { ctx.save(); ctx.translate(sx, shipY); ctx.scale(0.66 * k, 0.66 * k); Dr.ship(ctx, G.sim.lookShip(S), S.look, time, shipFl); }
  ctx.restore();
  // 射程圈（最遠的武器）
  // 子彈
  R.shots.forEach(s => {
    const p = Math.min(1, s.t / s.dur);
    let a, b;
    if (s.en) { a = EP(s.from); b = shipPt(s.from); }
    else if (s.rock) { a = shipPt(1); b = [RX(s.to), sy + s.ty * k]; }
    else { a = shipPt(s.to); b = EP(s.to); if ((R.st.wpns[s.wi] || {}).drone) a = [a[0] - 40 * k, a[1] - 40 * k]; }   // 第 27 輪：無人機的副炮從左上方射出
    if (s.en && s.wid && (D.PARTS[s.wid] || {}).type === 'missile') {   /* 第 34 輪：掠奪對手用跟我方一樣的飛彈動畫（從對方船升空、俯衝打過來）*/
      const wid = (D.PARTS[s.wid] || {}).as || s.wid, L = [a[0], a[1] - 10 * k],   /* 第 37 輪：特殊飛彈跟我方一樣借用造型（as） */ A = [L[0] - 6 * k, Math.max(6, L[1] - 70 * k)]; b = [sx - 10 * k, sy - 4 * k];   /* 第 35 輪：瞄準我方船身中央（以前瞄船頭，近戰時對方疊在船頭上，看起來像打自己） */
      Dr.misFly(ctx, wid, L, A, b, p, k);
      return;
    }
    if (s.kind === 'missile' && !s.en) {   // 飛彈：從後甲板垂直升空，再斜斜往下俯衝打目標
      const w0 = s.acid ? { id: 's_bio' } : R.st.wpns[s.wi] || {}, wid = w0.as || w0.id, L = [sx - 95 * 0.66 * k, shipY - 30 * 0.66 * k], A = [L[0] + 6 * k, Math.max(6, L[1] - 70 * k)];
      Dr.misFly(ctx, wid, L, A, b, p, k);
      return;
    }
    const x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p, dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / dl, uy = (b[1] - a[1]) / dl;
    ctx.save();
    if (s.en && s.wid) {   /* 第 34 輪：掠奪對手的主炮／副炮＝我方同款的砲彈和雷射顏色 */
      const c = (D.PARTS[s.wid] || {}).fxc || '#f5e663';
      if ((D.PARTS[s.wid] || {}).type === 'main') { ctx.beginPath(); ctx.arc(x, y, 4.5 * k, 0, TAU); ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 14 * Dr.GL; ctx.fill(); ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(x - ux * k, y - uy * k, 1.8 * k, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - ux * 18 * k, y - uy * 18 * k); glowStroke(ctx, c, 2, 10); }
    }
    else if (s.en && s.kind === 'bmis') {   // Boss 飛彈：拋物線飛過來
      const yy = y - Math.sin(p * Math.PI) * 50 * k, nx = a[0] + (b[0] - a[0]) * Math.min(1, p + 0.03), ny = a[1] + (b[1] - a[1]) * Math.min(1, p + 0.03) - Math.sin(Math.min(1, p + 0.03) * Math.PI) * 50 * k;
      ctx.fillStyle = '#ff6b3d'; for (let i = 1; i <= 5; i++) { const q = Math.max(0, p - i * 0.03), qx = a[0] + (b[0] - a[0]) * q, qy = a[1] + (b[1] - a[1]) * q - Math.sin(q * Math.PI) * 50 * k; ctx.globalAlpha = 0.6 - i * 0.1; ctx.fillRect(Math.round(qx - k), Math.round(qy - k), Math.max(1, Math.round(2 * k)), Math.max(1, Math.round(2 * k))); }
      ctx.globalAlpha = 1; ctx.translate(Math.round(x), Math.round(yy)); ctx.rotate(Math.atan2(ny - yy, nx - x)); Dr.missile(ctx, 's_bio', Math.max(1, k * 1.4));
    }
    else if (s.en) { if (s.kind === 'claw') { ctx.beginPath(); ctx.arc(x, y, 24 * k * p, 0, TAU); glowStroke(ctx, '#7cff4f', 3, 16); } else { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - ux * 26 * k, y - uy * 26 * k); glowStroke(ctx, s.fxc || '#ff3b5c', 3, 12); } }
    else if (s.kind === 'main') { const c = (R.st.wpns[s.wi] || {}).fxc || '#f5e663'; ctx.beginPath(); ctx.arc(x, y, 4.5 * k, 0, TAU); ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 14 * Dr.GL; ctx.fill(); ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(x - ux * k, y - uy * k, 1.8 * k, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill(); }   // 第 13 輪：每種主炮不同顏色
    else { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - ux * 18 * k, y - uy * 18 * k); glowStroke(ctx, (R.st.wpns[s.wi] || {}).fxc || S.look.trim, 2, 10); }   // 副炮：每種不同顏色
    ctx.restore();
  });
  // 特效
  ctx.textAlign = 'center';
  R.fx.forEach(f => {
    if (f.t < 0) return;
    if (f.k === 'boom') { const bp = f.rk ? [RX(f.d), sy] : EP(f.d), x = bp[0], y = bp[1] + f.y * k, r = (10 + f.t * 60) * f.s * k; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - f.t / 0.6); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#ffb35c'; ctx.globalCompositeOperation = 'lighter'; ctx.fill(); ctx.restore(); }
    if (f.k === 'num') { const np = f.d != null ? EP(f.d) : [sx, sy], x = np[0], y = np[1] + (f.y - f.t * 40) * k; if (T) T.c.globalAlpha = Math.max(0, 1 - f.t / 1.2); tx(f.v, x, y, 18, f.c); if (T) T.c.globalAlpha = 1; }
    if (f.k === 'txt') { if (T) T.c.globalAlpha = Math.max(0, 1 - f.t / (f.life || 1.4)); tx(f.v, sx, sy - 90 * k - f.t * 6, 20, f.c); if (T) T.c.globalAlpha = 1; }
  });
  ctx.textAlign = 'left';
};
// ================= 第 14 輪：飛船紙娃娃改用使用者的美術圖（assets/ship/{零件 id}.webp）＋調色 =================
// 每個零件一張圖；畫的時候依「船身塗裝／各部位顏色」重新上色：
//   低彩度的鋼板 → 用選的顏色染（保留原本的明暗、鉚釘）；高彩度的小燈 → 霓虹邊線顏色（沒選＝原色）；引擎的火焰 → 引擎光顏色（沒選＝原色）
//   顏色是空字串＝原色（不染）
const PART_IMG = {};
Dr.loadShipParts = function (onload) {
  Object.keys(D.PARTS).forEach(id => {
    if (PART_IMG[id]) return;
    const im = new Image(); im.onload = () => { for (const k in THUMB) delete THUMB[k]; if (onload) onload(); }; im.src = 'assets/ship/' + (D.PARTS[id].craft && D.PARTS[id].as || id) + '.webp'; PART_IMG[id] = im;
  });
};
const imgOk = id => { const im = PART_IMG[id]; return im && im.complete && im.naturalWidth > 0; };
const rgbOf = h => { if (!h) return null; const n = parseInt(String(h).replace('#', '').slice(0, 6), 16); return isNaN(n) ? null : [n >> 16, (n >> 8) & 255, n & 255]; };
const TINT = {};
function tinted(id, paint, light, flame) {
  const key = id + '|' + (paint || '') + '|' + (light || '') + '|' + (flame || '');
  if (TINT[key]) return TINT[key];
  const im = PART_IMG[id], w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
  const P = rgbOf(paint), Lt = rgbOf(light), Fl = rgbOf(flame), eng = D.PARTS[id].slot === 'engine';
  if (P || Lt || Fl) {
    let d; try { d = c.getImageData(0, 0, w, h); } catch (e) { return (TINT[key] = cv); }
    const px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 8) continue;
      const r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0, lum = 0.299 * r + 0.587 * g + 0.114 * b;
      let T = null, k = 0;
      if (sat > 0.42 && mx > 70) { T = eng && Fl ? Fl : Lt; k = lum / 110; }   // 小燈／火焰
      else if (P) { T = P; k = lum / 88; }                                          // 鋼板
      if (!T) continue;
      for (let j = 0; j < 3; j++) px[i + j] = Math.min(255, k <= 1 ? T[j] * k : T[j] + (255 - T[j]) * (k - 1) * 0.55);
    }
    c.putImageData(d, 0, 0);
  }
  return (TINT[key] = cv);
}
// 畫一個零件：cx,cy＝中心；hgt＝高度（寬度照圖的比例）
function partImg(ctx, id, cx, cy, hgt, L, slot) {
  const PCL = L.pc || {}, paint = slot === 'wpn' ? PCL.wpn || L.hull : PCL[slot] || L.hull;
  const cv = tinted(id, paint, L.trim, L.glow), w = hgt * cv.width / cv.height;
  ctx.drawImage(cv, Math.round(cx - w / 2), Math.round(cy - hgt / 2), Math.round(w), Math.round(hgt));
  return w;
}
const partAspect = id => PART_IMG[id].naturalWidth / PART_IMG[id].naturalHeight;
Dr.shipSprOk = ship => D.SLOTS.every(k => !ship[k] || imgOk(ship[k])) && (ship.wpn || []).every(imgOk);
// 第 15 輪：每張零件圖先量輪廓（每一欄的最上／最下像素、船頭／船尾的位置），零件照實際輪廓接合、砲台貼在甲板上
const PROF = {};
function prof(id) {
  if (PROF[id]) return PROF[id];
  const im = PART_IMG[id], w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
  let d; try { d = c.getImageData(0, 0, w, h).data; } catch (e) { return (PROF[id] = { top: [0], bot: [1], N: 1, front: 1, rear: 0, noseY: 0.5, rearY: 0.5 }); }
  const N = 64, top = [], bot = [], A = (x, y) => d[(y * w + x) * 4 + 3] > 110;
  for (let i = 0; i < N; i++) {
    const x = Math.min(w - 1, Math.round((i + 0.5) / N * w)); let t = -1, b = -1;
    for (let y = 0; y < h; y++) if (A(x, y)) { t = y; break; }
    for (let y = h - 1; y >= 0; y--) if (A(x, y)) { b = y; break; }
    top.push(t < 0 ? 1 : t / h); bot.push(b < 0 ? 0 : b / h);
  }
  // 船頭＝最右邊有像素的地方、船尾＝最左邊（取那附近的中線高度）
  let fi = N - 1; while (fi > 0 && top[fi] >= 1) fi--; let ri = 0; while (ri < N - 1 && top[ri] >= 1) ri++;
  const mid = i => (top[i] + bot[i]) / 2, fiIn = Math.max(0, fi - 2), riIn = Math.min(N - 1, ri + 2);
  return (PROF[id] = { top, bot, N, front: (fi + 1) / N, rear: ri / N, noseY: mid(fiIn), rearY: mid(riIn) });
}
Dr.shipSpr = function (ctx, ship, look, t, o) {
  o = o || {};
  const L = look || D.START_LOOK, sh = k => !o.only || o.only === k;
  const HW = 200, HH = HW / partAspect(ship.hull), HP = prof(ship.hull);
  const X = u => -HW / 2 + u * HW, Y = v => -HH / 2 + v * HH;                     // 船身圖的 0～1 座標 → 畫布座標
  const col = x => Math.max(0, Math.min(HP.N - 1, Math.floor((x + HW / 2) / HW * HP.N)));
  const deckY = x => Y(HP.top[col(x)]), keelY = x => Y(HP.bot[col(x)]);
  const deckMin = (x0, x1) => { let y = 1e9; for (let x = x0; x <= x1; x += 4) y = Math.min(y, deckY(x)); return y; };   // 一段範圍內最高的甲板（避免砲台陷進去）
  const F = X(HP.front), R = X(HP.rear);
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.save();
  const fl = (o.flame == null ? 1 : o.flame) * (0.85 + Math.sin(t * 28) * 0.1 + Math.random() * 0.08);
  // 引擎：右邊接在船尾
  if (sh('engine') && ship.engine) {
    const eh = HH * 0.7, ew = eh * partAspect(ship.engine), EP = prof(ship.engine), ex = R + 8 - ew * EP.front + ew / 2, ey = Y(HP.rearY) - (EP.rearY - 0.5) * 0 ;
    partImg(ctx, ship.engine, ex, ey, eh, L, 'engine');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, 0.25 * fl);
    const gx = ex - ew / 2 + ew * EP.rear + 6, g = ctx.createRadialGradient(gx, ey, 2, gx, ey, ew * 0.4); const gc = L.glow || '#2fe6ff';
    g.addColorStop(0, gc); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(gx - ew * 0.45, ey - eh, ew * 0.9, eh * 2); ctx.restore();
  }
  // 第 16 輪：圖層順序＝貨倉、艦首、艦橋、飛彈、主炮 先畫（在船身後面），再畫船身蓋住接縫，最後副炮
  const deckMax = (x0, x1) => { let y = -1e9; for (let x = x0; x <= x1; x += 4) y = Math.max(y, deckY(x)); return y; };   // 一段範圍內最低的甲板：零件底部往下塞到這裡，再被船身蓋住，就不會有縫
  // 貨倉：吊在船身中段的下方
  if (sh('cargo') && ship.cargo) {
    const cw0 = HW * 0.62, ca = partAspect(ship.cargo), ch = Math.min(HH * 0.85, cw0 / ca), cw = ch * ca, cx = -8, cy = Math.min(keelY(cx - cw / 3), keelY(cx), keelY(cx + cw / 3)) - 10 + ch / 2;
    partImg(ctx, ship.cargo, cx, cy, ch, L, 'cargo');
    if (L.decal && D.FAC[L.decal]) drawLogo(ctx, L.decal, Math.round(cx - ch * 0.28), Math.round(cy - ch * 0.28), Math.round(ch * 0.56), 0.85);
  }
  // 艦首：縮小（船身高度的 40%），左邊插進船頭變細之前的位置，在船身圖層下面
  if (sh('bow') && ship.bow) {
    const hgt = i => HP.bot[i] - HP.top[i], maxH = Math.max(...HP.top.map((_, i) => hgt(i)));
    let ai = Math.min(HP.N - 1, Math.floor(HP.front * HP.N)); while (ai > 0 && hgt(ai) < maxH * 0.6) ai--;
    const attach = X((ai + 1) / HP.N), bh = HH * 0.4 * (P(ship.bow).sz || 1), bw = bh * partAspect(ship.bow), BP = prof(ship.bow), vis = bw * (BP.front - BP.rear), left = Math.max(attach - 4, F - vis * 0.42), bx = left - bw * BP.rear + bw / 2, by = Y(HP.noseY) * 0.6 + Y((HP.top[ai] + HP.bot[ai]) / 2) * 0.4;   // 艦首約 42% 插進船頭（在船身下面），其餘露出來
    const ext = bx - bw / 2 + bw * BP.rear - (attach - 10);   // 艦首左邊離船身太遠：把艦首最左邊那一段拉長補起來
    if (ext > 0) { const cv = tinted(ship.bow, (L.pc || {}).bow || L.hull, L.trim, L.glow), sx = cv.width * (BP.rear + 0.02), sw = cv.width * 0.08; ctx.drawImage(cv, sx, 0, sw, cv.height, attach - 10, by - bh / 2, ext + 2, bh); }
    partImg(ctx, ship.bow, bx, by, bh, L, 'bow');
  }
  const wp = (ship.wpn || []).map(id => Object.assign({ id }, P(id)));
  const mis = wp.filter(w => w.type === 'missile'), mains = wp.filter(w => w.type === 'main'), subs = wp.filter(w => w.type === 'gun');
  const brH = HH * 0.372 * (P(ship.bridge).sz || 1), brW = ship.bridge ? brH * partAspect(ship.bridge) : 0, brX = R + (F - R) * 0.42;   // 第 16 輪：艦橋縮小 40%
  const row = (list, h0, x0, x1, dir) => {   // dir 1＝往船頭排、-1＝往船尾排；底部塞進甲板下面（船身會蓋住）
    if (!list.length) return;
    const ws = list.map(w => h0 * partAspect(w.id)), tot = ws.reduce((a, x) => a + x, 0), span = Math.abs(x1 - x0);
    const s = Math.max(0.55, Math.min(1, span / tot)), step = list.length > 1 ? Math.min(1, (span - ws[ws.length - 1] * s) / Math.max(1, tot * s - ws[ws.length - 1] * s)) : 1;
    let x = x0; const out = [];
    list.forEach((w, i) => { const ww = ws[i] * s; out.push([w, x + dir * ww / 2, ww]); x += dir * ww * step; });
    out.reverse().forEach(([w, cx, ww]) => { const hh = h0 * s, base = deckMax(cx - ww * 0.3, cx + ww * 0.3) + 4; partImg(ctx, w.id, cx, base - hh / 2, hh, L, 'wpn'); });
  };
  if (sh('wpn') && mis.length) row(mis, HH * 0.6, brX - brW / 2 + 2, R + 18, -1);
  if (sh('bridge') && ship.bridge) partImg(ctx, ship.bridge, brX, deckMax(brX - brW * 0.4, brX + brW * 0.4) + 5 - brH / 2, brH, L, 'bridge');
  if (sh('wpn') && mains.length) row(mains, HH * 0.52, brX + brW / 2 + 2, F - 10, 1);
  if (sh('hull')) {
    partImg(ctx, ship.hull, 0, 0, HH, L, 'hull');
    if (L.stripe && L.trim) { ctx.fillStyle = L.trim; ctx.globalAlpha = 0.85; for (let i = 0; i < L.stripe; i++) ctx.fillRect(R + 30, Math.round(HH * 0.12 + i * 4), F - R - 70, 1.5); ctx.globalAlpha = 1; }
  }
  if (sh('wpn') && subs.length) {   // 副炮：船身側面（船身上下中間），從船頭往後排
    const gh = HH * 0.3, ws = subs.map(w => gh * partAspect(w.id)), tot = ws.reduce((a, x) => a + x + 2, 0), span = (F - 24) - (R + 30), s = Math.max(0.55, Math.min(1, span / tot));
    let x = F - 24;
    subs.forEach((w, i) => { const ww = ws[i] * s; x -= ww / 2; partImg(ctx, w.id, x, (deckY(x) + keelY(x)) / 2 + HH * 0.06, gh * s, L, 'wpn'); x -= ww / 2 + 2 * s; });
  }
  ctx.restore(); ctx.imageSmoothingEnabled = sm;
};
// 零件縮圖：直接用（調過色的）零件圖
Dr.partSprURL = function (id, look) {
  if (!imgOk(id)) return null;
  const L = look || D.START_LOOK, p = P(id), slot = p.slot, cv = tinted(id, slot === 'wpn' ? (L.pc || {}).wpn || L.hull : (L.pc || {})[slot] || L.hull, L.trim, L.glow);
  const out = document.createElement('canvas'); out.width = 112; out.height = 64; const c = out.getContext('2d'), s = Math.min(104 / cv.width, 58 / cv.height);
  c.imageSmoothingEnabled = true; c.drawImage(cv, (112 - cv.width * s) / 2, (64 - cv.height * s) / 2, cv.width * s, cv.height * s);
  return out.toDataURL();
};
// ---------------- 第 19 輪：星球殖民基地（320×210 像素畫布）----------------
Dr.COL_W = 320; Dr.COL_H = 210; Dr.COL_HZ = 86;   // 地平線
// 地基位置（底部中心）：小行星的地基數量照順序取前 N 個
Dr.LOTS = [[22, 116], [298, 116], [64, 116], [256, 116], [30, 194], [290, 194], [82, 200], [238, 200], [134, 206], [186, 206]];
const FARS = {
  purple: { sky: ['#1a0630', '#5a1a8a', '#d060c0'], hill: '#2a0e44', hill2: '#3d1660' },
  neon: { sky: ['#05040f', '#1a0c38', '#4a1458'], hill: '#0a0818', hill2: '#140c2a' },
  moons: { sky: ['#000006', '#060a1e', '#141c3a'], hill: '#0c1020', hill2: '#151a30' },
  aurora: { sky: ['#020b16', '#08263a', '#0e4a5a'], hill: '#cfe6f2', hill2: '#9cc4dc' },
  volcano: { sky: ['#140202', '#4a0c06', '#b8401a'], hill: '#1a0806', hill2: '#2e0e08' },
};
const GROUNDS = {
  grass: ['#2e6e34', '#3f8a40', '#25582a', '#7cff4f'],
  snow: ['#d6e4ee', '#f2f8fc', '#a8c0d4', '#ffffff'],
  sand: ['#a4482a', '#c25e34', '#7e3420', '#ff9a3c'],
  metal: ['#2c3240', '#3a4254', '#1e2430', '#2fe6ff'],
  crystal: ['#2e1c46', '#46286a', '#1e1230', '#d07bff'],
};
function seeded(n) { const r = mulberry(n); return r; }
function colSky(ctx, W, HZ, far, t) {
  const F = FARS[far] || FARS.purple, g = ctx.createLinearGradient(0, 0, 0, HZ);
  g.addColorStop(0, F.sky[0]); g.addColorStop(0.6, F.sky[1]); g.addColorStop(1, F.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HZ);
  const r = seeded(7);
  if (far !== 'volcano') for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * HZ * 0.7, a = 0.3 + 0.7 * Math.abs(Math.sin(t * (0.5 + r()) + i)); ctx.fillStyle = `rgba(255,255,255,${a * (far === 'purple' ? 0.5 : 0.9)})`; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
  if (far === 'purple') {   // 帶環的大行星
    ctx.fillStyle = '#ff9ad8'; ctx.beginPath(); ctx.arc(250, 30, 16, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c45aa8'; ctx.beginPath(); ctx.arc(254, 33, 13, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffd6f0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(250, 30, 28, 6, -0.3, 0, TAU); ctx.stroke();
  } else if (far === 'moons') {
    ctx.fillStyle = '#e8ecff'; ctx.beginPath(); ctx.arc(70, 26, 11, 0, TAU); ctx.fill(); ctx.fillStyle = '#b8c0e0'; ctx.fillRect(66, 22, 3, 3); ctx.fillRect(73, 29, 2, 2);
    ctx.fillStyle = '#ffb38a'; ctx.beginPath(); ctx.arc(110, 40, 6, 0, TAU); ctx.fill();
  } else if (far === 'aurora') {   // 極光：會飄動的光帶
    for (let b = 0; b < 3; b++) { ctx.fillStyle = ['rgba(80,255,170,.22)', 'rgba(60,220,255,.18)', 'rgba(180,120,255,.14)'][b];
      for (let x = 0; x < W; x += 2) { const y = 14 + b * 10 + Math.sin(x * 0.03 + t * 0.6 + b) * 7 + Math.sin(x * 0.011 - t * 0.3) * 5; ctx.fillRect(x, y, 2, 14 + Math.sin(x * 0.05 + t + b) * 5); } }
  } else if (far === 'volcano') {
    ctx.fillStyle = 'rgba(255,120,40,.25)'; ctx.beginPath(); ctx.arc(230, HZ - 20, 40, 0, TAU); ctx.fill();
  } else if (far === 'neon') {
    ctx.fillStyle = 'rgba(255,79,216,.18)'; ctx.fillRect(0, HZ - 30, W, 30);
  }
}
function colFar(ctx, W, HZ, far, t) {
  const F = FARS[far] || FARS.purple, r = seeded(11);
  if (far === 'neon') {   // 遠方的霓虹城市天際線
    let x = 0; while (x < W) { const w = 8 + Math.floor(r() * 14), h = 14 + Math.floor(r() * 40); ctx.fillStyle = r() < 0.5 ? F.hill : F.hill2; ctx.fillRect(x, HZ - h, w, h);
      for (let yy = HZ - h + 3; yy < HZ - 2; yy += 4) for (let xx = x + 2; xx < x + w - 2; xx += 3) if (r() < 0.35) { const on = Math.sin(t * 0.7 + xx * 3 + yy) > -0.6, pk = r() < 0.5; ctx.fillStyle = on ? (pk ? '#ff4fd8' : '#2fe6ff') : '#1a1630';   // 第 19 輪修正：亂數一定要先取，不然窗戶開關會讓整排大樓位置亂跳
 ctx.fillRect(xx, yy, 1, 1); }
      if (r() < 0.3) { ctx.fillStyle = r() < 0.5 ? '#ff4fd8' : '#ffd23f'; ctx.fillRect(x + 2, HZ - h - 2, Math.max(3, w - 4), 2); }
      x += w + Math.floor(r() * 3); }
    return;
  }
  if (far === 'volcano') {
    ctx.fillStyle = F.hill2; poly(ctx, [[150, HZ], [205, HZ - 50], [222, HZ - 50], [290, HZ]]); ctx.fill();
    ctx.fillStyle = '#ff6a20'; ctx.fillRect(205, HZ - 51, 17, 2);
    for (let i = 0; i < 6; i++) { const ph = (t * 0.25 + i / 6) % 1; ctx.fillStyle = `rgba(70,50,50,${0.6 * (1 - ph)})`; ctx.beginPath(); ctx.arc(213 + Math.sin(i * 2 + t) * 6 * ph, HZ - 54 - ph * 40, 4 + ph * 9, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#ff6a20'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(214, HZ - 48); ctx.lineTo(208, HZ - 30); ctx.lineTo(212, HZ - 16); ctx.stroke();
  }
  // 兩層山
  [[F.hill2, 34, 0.035, 3], [F.hill, 20, 0.06, 9]].forEach(([c, amp, f, sd]) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, HZ);
    for (let x = 0; x <= W; x += 4) ctx.lineTo(x, HZ - amp * 0.5 - Math.abs(Math.sin(x * f + sd)) * amp * 0.6 - Math.sin(x * f * 2.7 + sd) * amp * 0.15);
    ctx.lineTo(W, HZ); ctx.closePath(); ctx.fill();
  });
  if (far === 'aurora') { ctx.fillStyle = '#ffffff'; for (let x = 0; x < W; x += 4) { const y = HZ - 10 - Math.abs(Math.sin(x * 0.06 + 9)) * 12 - Math.sin(x * 0.162 + 9) * 3; ctx.fillRect(x, y, 4, 2); } }
}
function colGround(ctx, W, H, HZ, gd, t) {
  const C = GROUNDS[gd] || GROUNDS.grass, g = ctx.createLinearGradient(0, HZ, 0, H);
  g.addColorStop(0, C[2]); g.addColorStop(0.25, C[0]); g.addColorStop(1, C[1]);
  ctx.fillStyle = g; ctx.fillRect(0, HZ, W, H - HZ);
  const r = seeded(23);
  if (gd === 'metal') {
    ctx.fillStyle = C[2];
    for (let y = HZ + 6, k = 6; y < H; y += k, k += 2) ctx.fillRect(0, y, W, 1);
    for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(160 + i * 14, HZ); ctx.lineTo(160 + i * 50, H); ctx.strokeStyle = C[2]; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.fillStyle = `rgba(47,230,255,${0.4 + 0.3 * Math.sin(t * 2)})`; ctx.fillRect(0, HZ + 40, W, 1); ctx.fillRect(0, HZ + 90, W, 1);
    return;
  }
  for (let i = 0; i < 260; i++) {
    const y = HZ + 2 + Math.pow(r(), 0.8) * (H - HZ - 2), x = r() * W, k = (y - HZ) / (H - HZ);
    if (gd === 'grass') { ctx.fillStyle = r() < 0.5 ? C[1] : C[2]; ctx.fillRect(Math.round(x), Math.round(y), 1, 1 + Math.round(k * 2)); if (r() < 0.04) { ctx.fillStyle = r() < 0.5 ? '#ff7ad8' : '#ffe14d'; ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 1); } }
    else if (gd === 'snow') { ctx.fillStyle = r() < 0.6 ? C[2] : C[3]; ctx.fillRect(Math.round(x), Math.round(y), 1 + Math.round(k * 3), 1); }
    else if (gd === 'sand') { ctx.fillStyle = r() < 0.6 ? C[2] : C[1]; ctx.fillRect(Math.round(x), Math.round(y), 2 + Math.round(k * 5), 1); }
    else if (gd === 'crystal') { if (r() < 0.12) { const h = 2 + Math.round(k * 6); ctx.fillStyle = C[3]; poly(ctx, [[x, y], [x + 1.5, y - h], [x + 3, y]]); ctx.fill(); } else { ctx.fillStyle = C[2]; ctx.fillRect(Math.round(x), Math.round(y), 2, 1); } }
  }
}
const WXR = (() => { const r = mulberry(20251120), o = []; for (let i = 0; i < 100; i++) o.push([r(), r(), r(), r()]); return o; })();
function colWeather(ctx, W, H, wx, t) {
  if (wx === 'clear') return;
  if (wx === 'dust') { ctx.fillStyle = 'rgba(200,120,60,.18)'; ctx.fillRect(0, 0, W, H); }
  const N = wx === 'meteor' ? 4 : wx === 'dust' ? 70 : 90;
  for (let i = 0; i < N; i++) {
    const [a, b, c, e] = WXR[i];   // 第 27 輪：每一滴／每一片都用真正的亂數（原本 i×97.13 取小數會排成整齊的斜線）
    if (wx === 'acid') {   /* 第 33 輪：酸雨改成粉紅櫻花瓣（飄法跟下雪一樣，會轉） */
      const y = ((b * (H + 4) + t * (10 + c * 16)) % (H + 4)) - 2, x = ((a * W + Math.sin(t * (0.6 + e) + i) * (3 + c * 6)) % W + W) % W, fl = Math.sin(t * (2 + e * 2) + i) > 0;
      ctx.fillStyle = e < 0.5 ? '#ffb7d5' : '#ff8fbf'; ctx.fillRect(Math.round(x), Math.round(y), fl ? 3 : 2, 2); if (e < 0.25) { ctx.fillStyle = '#ffe0ee'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); } }
    else if (wx === 'rain') { const sp = 190 + c * 90, y = ((b * (H + 20) + t * sp) % (H + 20)) - 10, x = ((a * W + t * sp * 0.25 - y * 0.25) % W + W) % W;
      ctx.fillStyle = `rgba(160,200,255,${0.35 + e * 0.3})`; ctx.fillRect(Math.round(x), Math.round(y), 1, 3 + Math.round(c * 3)); }
    else if (wx === 'snow') { const y = ((b * (H + 4) + t * (10 + c * 16)) % (H + 4)) - 2, x = ((a * W + Math.sin(t * (0.6 + e) + i) * (3 + c * 6)) % W + W) % W; ctx.fillStyle = 'rgba(255,255,255,.9)'; const s = e < 0.3 ? 2 : 1; ctx.fillRect(Math.round(x), Math.round(y), s, s); }
    else if (wx === 'dust') { const x = ((a * W + t * 60 * (0.5 + b)) % W), y = b * H; ctx.fillStyle = 'rgba(230,160,90,.5)'; ctx.fillRect(Math.round(x), Math.round(y), 2, 1); }
    else if (wx === 'meteor') { const ph = (t * 0.35 + a) % 1; if (ph < 0.25) { const k = ph / 0.25, x0 = 40 + a * 260, x = x0 - k * 80, y = 4 + b * 30 + k * 40;
      const g = ctx.createLinearGradient(x, y, x + 18, y - 9); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(1, 'rgba(255,140,60,0)'); ctx.strokeStyle = g; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 18, y - 9); ctx.stroke(); } }
  }
}
// ---------------- 第 27 輪：無人機（攻擊型在左上、防禦型在右上，寬度約飛船的 15%）----------------
// 第 29 輪：顏色獨立（外觀 → 無人機顏色）：機身（灰色鋼板）＝look.dbody、噴火（藍色火焰）＝look.dflame；紅燈和骷髏保持原色；空字串＝原色
const DTINT = {};
function droneTint(im, paint, flame, key, lumK) {
  if (DTINT[key]) return DTINT[key];
  const w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'); c.drawImage(im, 0, 0); const P = rgbOf(paint), Fl = rgbOf(flame);
  if (P || Fl) { let d; try { d = c.getImageData(0, 0, w, h); } catch (e) { return (DTINT[key] = cv); }
    const px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 8) continue;
      const r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0, lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (sat > 0.42 && mx > 70) {   // 高彩度：藍色噴火換成噴火色，紅燈不動
        if (Fl && b > r + 30 && g > r) { const k = lum / 150; for (let j = 0; j < 3; j++) px[i + j] = Math.min(255, k <= 1 ? Fl[j] * k : Fl[j] + (255 - Fl[j]) * (k - 1) * 0.8); }
        continue;
      }
      if (!P || lum > 185) continue;
      const k = lum / (lumK || 88); for (let j = 0; j < 3; j++) px[i + j] = Math.min(255, k <= 1 ? P[j] * k : P[j] + (255 - P[j]) * (k - 1) * 0.55);
    }
    c.putImageData(d, 0, 0); }
  return (DTINT[key] = cv);
}
Dr.DRONE_POS = { atk: [-100, -94], def: [100, -94] };   // 相對飛船中心（飛船圖約 280 寬）；第 29 輪：放大 2 倍，往外上方挪一點才不壓到船
Dr.DRONE_SLOT = [[-100, -94], [100, -94]];   // 第 47 輪：第 1 台在飛船後方（左）、第 2 台在前方（右）；第 48 輪：依裝上的先後
// 第 50 輪：程式畫的噴射火焰（從噴嘴往左噴、會閃動）；x0＝圖的左緣，nz＝噴嘴高度比例
function droneFlame(ctx, x0, y0, h, nz, col, t, n) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  nz.forEach((f, i) => {
    const cy = y0 + h * f, len = 30 + Math.sin(t * 31 + i * 2.1 + n) * 5 + Math.sin(t * 17 + i) * 3, r = h * 0.1;
    const g = ctx.createLinearGradient(x0, 0, x0 - len, 0); g.addColorStop(0, col); g.addColorStop(0.55, col + '88'); g.addColorStop(1, col + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, cy - r * 1.5); ctx.quadraticCurveTo(x0 - len * 0.45, cy - r * 1.2, x0 - len, cy); ctx.quadraticCurveTo(x0 - len * 0.45, cy + r * 1.2, x0, cy + r * 1.5); ctx.closePath(); ctx.fill();
    const g2 = ctx.createLinearGradient(x0, 0, x0 - len * 0.55, 0); g2.addColorStop(0, '#ffffffee'); g2.addColorStop(1, '#ffffff00');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.ellipse(x0 - len * 0.2, cy, len * 0.3, r * 0.7, 0, 0, TAU); ctx.fill();
  });
  ctx.restore();
}
Dr.drones = function (ctx, dr, look, t, pos) {
  Object.keys(dr).filter(id => dr[id] && D.DRONES[id]).slice(0, D.DRONE_MAX).forEach((id, n) => {   // 第 48 輪：照 dr 的順序（先裝的在後方、後裝的在前方）
    const fr = DRONE_IMG[id], fi = Math.floor(t * 6 + n) % 3, im = fr && fr[fi], [x, y] = pos || Dr.DRONE_SLOT[n], bob = Math.sin(t * 1.1 + n * 1.7) * 4;   // 第 38 輪：漂浮放慢一半（2.2→1.1）、動畫格 8→6
    if (im && im.complete && im.naturalWidth) {
      const L = look || {}, paint = L.dbody || '', fc = L.dflame || '', cv = droneTint(im, paint, fc, id + fi + '|' + paint + '|' + fc, D.DRONES[id].lumK), w = 84, h = w * cv.height / cv.width, sm = ctx.imageSmoothingEnabled;
      if (D.DRONES[id].nz) droneFlame(ctx, x - w / 2 + 3, y + bob - h / 2, h, D.DRONES[id].nz, fc || '#2fe6ff', t, n);   /* 第 50 輪：夜鶯／聖騎士的尾部噴射火焰（顏色跟著「噴火」） */
      ctx.imageSmoothingEnabled = true; ctx.drawImage(cv, x - w / 2, y + bob - h / 2, w, h); ctx.imageSmoothingEnabled = sm;
    } else {   // 圖還沒載好：簡單的方塊無人機
      ctx.fillStyle = (look || {}).dbody || '#4a5160'; ctx.fillRect(x - 28, y + bob - 12, 56, 24); ctx.fillStyle = (look || {}).dflame || '#2fe6ff'; ctx.fillRect(x - 36, y + bob - 4, 8, 8);
      ctx.fillStyle = id === 'atk' || id === 'nite' ? '#ff3b5c' : '#f4f0e8'; ctx.fillRect(x + 16, y + bob - 6, 10, 12);
    }
  });
};
// 中間的改造區：平台＋兩支機器吊臂＋飛船
function colPad(ctx, S, t) {
  const cx = 160, cy = 132;
  ctx.fillStyle = '#14181f'; poly(ctx, [[cx - 78, cy + 12], [cx - 62, cy - 16], [cx + 62, cy - 16], [cx + 78, cy + 12]]); ctx.fill();
  ctx.fillStyle = '#232a36'; poly(ctx, [[cx - 70, cy + 8], [cx - 57, cy - 13], [cx + 57, cy - 13], [cx + 70, cy + 8]]); ctx.fill();
  for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? '#ffd23f' : '#111'; ctx.fillRect(cx - 78 + i * 9.75, cy + 12, 9.75, 3); }
  ctx.strokeStyle = `rgba(47,230,255,${0.5 + 0.4 * Math.sin(t * 3)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy - 2, 40, 7, 0, 0, TAU); ctx.stroke();
  // 吊臂塔
  const arm = (bx, dir, ph) => {
    ctx.fillStyle = '#2b2f3a'; ctx.fillRect(bx - 4, 62, 8, cy - 50); ctx.fillStyle = '#ffd23f'; for (let y = 66; y < cy + 8; y += 8) ctx.fillRect(bx - 4, y, 8, 2);
    ctx.fillStyle = '#ff3b5c'; if (Math.floor(t * 2 + ph) % 2) ctx.fillRect(bx - 1, 58, 2, 2);
    const a1 = -0.15 + Math.sin(t * 0.8 + ph) * 0.18, a2 = 0.9 + Math.sin(t * 1.3 + ph) * 0.25;
    const j1 = [bx + dir * Math.cos(a1) * 30, 68 + Math.sin(a1) * 30], j2 = [j1[0] + dir * Math.cos(a2) * 22, j1[1] + Math.sin(a2) * 22];
    ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx, 68); ctx.lineTo(j1[0], j1[1]); ctx.lineTo(j2[0], j2[1]); ctx.stroke();
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, 68); ctx.lineTo(j1[0], j1[1]); ctx.stroke();
    ctx.fillStyle = '#ccc'; ctx.fillRect(j1[0] - 2, j1[1] - 2, 4, 4); ctx.fillRect(j2[0] - 2, j2[1] - 1, 4, 3);
    if (Math.sin(t * 9 + ph * 5) > 0.2) for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#fff6a0' : '#ffb020'; ctx.fillRect(Math.round(j2[0] + Math.sin(t * 40 + i * 2) * 4), Math.round(j2[1] + 2 + Math.abs(Math.cos(t * 33 + i)) * 5), 1, 1); }
  };
  // 第 25 輪：使用者的吊臂動畫（6 格），左邊原圖、右邊鏡像，同步動作＝左右對稱一起焊船
  const af = ARM_IMG[Math.floor(t * 5) % 6];
  if (af && af.complete && af.naturalWidth) {
    const h = 72, w = af.naturalWidth * h / af.naturalHeight, sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;   // 底座放在平台兩個角，不擋到旁邊的地基
    [[cx - 60, 1], [cx + 60, -1]].forEach(([bx, d]) => { ctx.save(); ctx.translate(bx, cy + 12); ctx.scale(d, 1); ctx.drawImage(af, -w * 0.28, -h, w, h); ctx.restore(); });
    ctx.imageSmoothingEnabled = sm;
  } else { arm(cx - 66, 1, 0); arm(cx + 66, -1, 2.1); }
  const k = 0.36;
  ctx.save(); ctx.translate(cx, cy - 24 + Math.sin(t * 1.4) * 1); ctx.scale(k, k); Dr.ship(ctx, G.sim.lookShip(S), S.look, t, { flame: 0.25 }); ctx.restore();
}
// 建築（底部中心 x,y）
function bldDraw(ctx, b, x, y, lv, t, sel) {
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 20, 4, 0, 0, TAU); ctx.fill();
  const bf = b && BLD_IMG[b], bim = bf && bf[Math.floor(t * 4 + x * 0.37) % 6];   // 第 28 輪：建築動畫（6 格，每棟錯開）
  if (bim && bim.complete && bim.naturalWidth) {
    const s = Math.min(44 / bim.naturalWidth, 48 / bim.naturalHeight), w = bim.naturalWidth * s, h = bim.naturalHeight * s, sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(bim, x - w / 2, y + 2 - h, w, h); ctx.imageSmoothingEnabled = sm;
  } else if (!b) {   // 空地基
    ctx.fillStyle = '#1a2030'; poly(ctx, [[x - 18, y], [x - 13, y - 7], [x + 13, y - 7], [x + 18, y]]); ctx.fill();
    ctx.strokeStyle = `rgba(47,230,255,${0.35 + 0.25 * Math.sin(t * 2 + x)})`; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#2fe6ff'; ctx.fillRect(x - 3, y - 4, 7, 1); ctx.fillRect(x, y - 7, 1, 7);
  } else if (b === 'farm') {
    ctx.fillStyle = '#20262e'; ctx.fillRect(x - 18, y - 6, 36, 6);
    ctx.fillStyle = 'rgba(120,255,180,.22)'; ctx.beginPath(); ctx.arc(x - 3, y - 6, 14, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#7cff9d'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x - 3, y - 6, 14, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 3, y - 20); ctx.lineTo(x - 3, y - 6); ctx.moveTo(x - 13, y - 16); ctx.lineTo(x - 13, y - 6); ctx.moveTo(x + 7, y - 16); ctx.lineTo(x + 7, y - 6); ctx.stroke();
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#4fd04f' : '#7cff4f'; ctx.fillRect(x - 15 + i * 3.4, y - 9 - (i % 3), 2, 3 + (i % 3)); }
    ctx.fillStyle = `rgba(255,79,216,${0.6 + 0.4 * Math.sin(t * 3 + x)})`; ctx.fillRect(x - 12, y - 19, 18, 1);
    ctx.fillStyle = '#3a4250'; ctx.fillRect(x + 11, y - 24, 7, 24); ctx.fillStyle = '#2fe6ff'; ctx.fillRect(x + 11, y - 18, 7, 1); ctx.fillRect(x + 11, y - 10, 7, 1);
    ctx.fillStyle = '#c8d0dc'; ctx.save(); ctx.translate(x + 14.5, y - 26); ctx.rotate(t * 2); ctx.fillRect(-6, -0.5, 12, 1); ctx.fillRect(-0.5, -6, 1, 12); ctx.restore();
  } else if (b === 'lab') {
    ctx.fillStyle = '#262c3a'; ctx.fillRect(x - 18, y - 14, 10, 14); ctx.fillStyle = '#1c2230'; ctx.fillRect(x - 8, y - 38, 18, 38);
    ctx.fillStyle = '#2fe6ff'; for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) if (Math.sin(t * 0.9 + r * 3 + c * 7 + x) > -0.5) ctx.fillRect(x - 5 + c * 5, y - 34 + r * 5, 3, 2);
    ctx.fillStyle = '#b57bff'; ctx.fillRect(x - 16, y - 10, 6, 2);
    ctx.strokeStyle = '#9aa4b8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 1, y - 38); ctx.lineTo(x + 1, y - 48); ctx.stroke();
    if (Math.floor(t * 2) % 2) { ctx.fillStyle = '#ff3b5c'; ctx.fillRect(x, y - 50, 2, 2); }
    const dw = Math.abs(Math.cos(t * 1.5)) * 7 + 1; ctx.fillStyle = '#d6dce8'; ctx.beginPath(); ctx.ellipse(x + 13, y - 32, dw, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#9aa4b8'; ctx.fillRect(x + 10, y - 32, 3, 2);
  } else if (b === 'vault') {
    ctx.fillStyle = '#2a2f38'; poly(ctx, [[x - 19, y], [x - 15, y - 20], [x + 15, y - 20], [x + 19, y]]); ctx.fill();
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#ffd23f' : '#111'; ctx.fillRect(x - 19 + i * 4.75, y - 3, 4.75, 3); }
    ctx.fillStyle = '#4a5260'; ctx.beginPath(); ctx.arc(x, y - 10, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y - 10, 7, 0, TAU); ctx.stroke();
    ctx.save(); ctx.translate(x, y - 10); ctx.rotate(t * 0.5); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-5, -0.5, 10, 1); ctx.fillRect(-0.5, -5, 1, 10); ctx.restore();
    ctx.fillStyle = `rgba(255,210,63,${0.7 + 0.3 * Math.sin(t * 4)})`; ctx.fillRect(x - 12, y - 24, 24, 3);
  } else if (b === 'factory') {
    ctx.fillStyle = '#2b2a33'; ctx.fillRect(x - 19, y - 20, 30, 20);
    ctx.fillStyle = '#3a3846'; for (let i = 0; i < 3; i++) poly(ctx, [[x - 19 + i * 10, y - 20], [x - 19 + i * 10, y - 26], [x - 9 + i * 10, y - 20]]), ctx.fill();
    ctx.fillStyle = '#4a4656'; ctx.fillRect(x + 11, y - 34, 6, 34);
    for (let i = 0; i < 4; i++) { const ph = (t * 0.5 + i / 4) % 1; ctx.fillStyle = `rgba(160,160,170,${0.55 * (1 - ph)})`; ctx.beginPath(); ctx.arc(x + 14 + ph * 6, y - 36 - ph * 16, 2 + ph * 4, 0, TAU); ctx.fill(); }
    ctx.fillStyle = `rgba(255,140,40,${0.7 + 0.3 * Math.sin(t * 6 + x)})`; ctx.fillRect(x - 16, y - 14, 24, 4);
    ctx.fillStyle = '#111'; ctx.fillRect(x - 19, y - 3, 38, 3); ctx.fillStyle = '#ff9a3c'; for (let i = 0; i < 6; i++) ctx.fillRect(x - 19 + ((i * 7 + t * 12) % 38), y - 2, 3, 1);
  }
  if (b === 'farm' && lv) for (let i = 0; i < lv; i++) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 10 + i * 4, y + 3, 3, 2); }
  if (sel) { ctx.strokeStyle = Math.floor(t * 4) % 2 ? '#ffffff' : '#2fe6ff'; ctx.lineWidth = 1; ctx.strokeRect(x - 24, y - 50, 48, 56); }
}
Dr.lotHit = (x, y, n) => { for (let i = 0; i < n; i++) { const [lx, ly] = Dr.LOTS[i]; if (Math.abs(x - lx) < 23 && y > ly - 46 && y < ly + 6) return i; } return -1; };
Dr.colony = function (ctx, A, S, t, sel) {
  const W = Dr.COL_W, H = Dr.COL_H, HZ = Dr.COL_HZ;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, W, H);
  colSky(ctx, W, HZ, A.far, t); colFar(ctx, W, HZ, A.far, t); colGround(ctx, W, H, HZ, A.ground, t);
  const items = A.lots.map((L, i) => ({ y: Dr.LOTS[i][1], i, L }));
  items.filter(o => o.y < 132).forEach(o => bldDraw(ctx, o.L && o.L.b, Dr.LOTS[o.i][0], o.y, o.L && o.L.lv, t, sel === o.i));
  colPad(ctx, S, t);
  items.filter(o => o.y >= 132).forEach(o => bldDraw(ctx, o.L && o.L.b, Dr.LOTS[o.i][0], o.y, o.L && o.L.lv, t, sel === o.i));
  colWeather(ctx, W, H, A.wx, t);
};
})();

// ---------------- 第 33 輪：勳章（像素風：緞帶＋獎牌＋7×7 圖案）----------------
(function () {
  const Dr = window.G.draw, D = window.G.D;
  Dr.medal = function (cv, a, got) {
    const c = cv.getContext('2d'), u = Math.floor(Math.min(cv.width, cv.height) / 24), ox = Math.floor((cv.width - 24 * u) / 2), oy = Math.floor((cv.height - 24 * u) / 2);
    c.clearRect(0, 0, cv.width, cv.height); c.imageSmoothingEnabled = false;
    const px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(ox + x * u, oy + y * u, w * u, h * u); };
    const [c1, c2] = D.ACH_COL[a.g] || ['#fff', '#444'], tc = D.ACH_TIER[a.t] || D.ACH_TIER[0];
    c.save(); if (!got) c.globalAlpha = 0.35;
    // 緞帶（V 形，兩色條紋）
    for (let y = 0; y < 8; y++) { px(5 + Math.floor(y / 2), y, 4, 1, y % 2 ? c2 : c1); px(15 - Math.floor(y / 2), y, 4, 1, y % 2 ? c1 : c2); }
    // 獎牌（像素圓）
    const R0 = [[9, 6], [7, 10], [6, 12], [5, 14], [5, 14], [4, 16], [4, 16], [4, 16], [4, 16], [4, 16], [4, 16], [5, 14], [5, 14], [6, 12], [7, 10], [9, 6]];
    R0.forEach(([x, w], i) => { px(x, 7 + i, w, 1, '#1a1206'); px(x + 1, 7 + i, w - 2, 1, tc); });
    px(6, 9, 2, 1, 'rgba(255,255,255,.55)'); px(5, 10, 1, 2, 'rgba(255,255,255,.55)');
    R0.slice(1, 15).forEach(([x, w], i) => { px(x + w - 2, 8 + i, 1, 1, 'rgba(0,0,0,.25)'); });
    // 圖案
    (D.ACH_GLYPH[a.g] || []).forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') px(8 + x, 11 + y, 1, 1, '#1a1206'); }));
    c.restore();
  };
})();
