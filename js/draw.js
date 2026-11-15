// 繪圖：飛船紙娃娃、船員大頭照、太空背景、跑船畫面（全部 Canvas 程式繪製，不用圖檔）
window.G = window.G || {};
(function () {
const G = window.G, D = G.D;
const Dr = G.draw = {};
Dr.GL = 0.25;   // 像素風：低解析度畫布，光暈縮小
const P = id => D.PARTS[id] || {};
const TAU = Math.PI * 2;
function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }
function shade(hex, k) { // k>0 變亮、k<0 變暗
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
Dr.shade = shade;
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
Dr.ship = function (ctx, ship, look, t, o) {
  o = o || {};
  const L = look || D.START_LOOK, hp = P(ship.hull), SP = SPINE[hp.v || 0];
  const base = hp.v === 2 ? '#b8932a' : L.hull, trim = L.trim, glow = L.glow;
  const T = SP.top, Bt = SP.bot, F = SP.front, R = SP.rear, ym = (T + Bt) / 2;
  const fl = (o.flame == null ? 1 : o.flame) * (0.85 + Math.sin(t * 28) * 0.1 + Math.random() * 0.08);
  ctx.save(); ctx.lineJoin = 'miter';
  // ---- 引擎（艦尾）：外殼＋疊在一起的噴口＋鋸齒火焰 ----
  const ep = P(ship.engine), ev = ep.v || 0;
  const NZ = [[ym], [ym - 7, ym + 8], [ym + 2], [ym - 9, ym + 1, ym + 11], [ym - 8, ym + 9]][ev];
  const ns = [1, 1, 0.8, 0.9, 1.4][ev], hx = R - 22;
  NZ.forEach(y => flameZig(ctx, hx - 11 * ns, y, 6 * ns, (ev === 4 ? 90 : ev === 3 ? 75 : 55) * fl, glow));
  if (ev === 2) { // 太陽帆
    ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = trim; poly(ctx, [[R + 20, T], [R - 34, T - 64], [R - 6, T - 2]]); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(R + 20, T); ctx.lineTo(R - 34, T - 64); ctx.lineTo(R - 6, T - 2); glowStroke(ctx, trim, 1.4, 6);
  }
  const hcol = ev === 3 ? '#9c7a1c' : shade(base, -0.12);
  slab(ctx, [[R + 6, T - 3], [hx + 4, T - 5], [hx, ym - (ev === 4 ? 18 : 13)], [hx, ym + (ev === 4 ? 20 : 15)], [hx + 4, Bt + 4], [R + 6, Bt + 2]], hcol, 8);
  if (ev === 4) { ctx.beginPath(); ctx.arc(hx + 12, ym, 11, 0, TAU); ctx.fillStyle = shade(base, -0.4); ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.arc(hx + 12, ym, 5 + Math.sin(t * 6), 0, TAU); ctx.fillStyle = glow; ctx.fill(); }
  NZ.forEach(y => nozzle(ctx, hx, y, ns, hcol, glow));
  // ---- 貨倉（吊在主船身下方）----
  if (ship.cargo) {
    const cp = P(ship.cargo), cv = cp.v || 0, b = Bt - 2, pc = shade(base, -0.08);
    ctx.fillStyle = '#1a2224'; [-60, -10, 30].forEach(x => ctx.fillRect(x, b - 2, 6, 8));   // 吊架
    let B;
    if (cv === 0) B = slab(ctx, [[-72, b + 3], [8, b + 3], [14, b + 9], [14, b + 26], [-66, b + 26], [-72, b + 20]], pc, 20, { mid: 0.5 });
    if (cv === 1) B = slab(ctx, [[-98, b + 2], [-62, b + 2], [-56, b + 8], [-22, b + 8], [-16, b + 2], [38, b + 2], [56, b + 10], [56, b + 44], [-92, b + 44], [-98, b + 38]], pc, 36, { mid: 0.55 });
    if (cv === 2) { // 圓筒冷凍槽（草圖下方那艘）
      const x0 = -92, x1 = 46, y0 = b + 4, y1 = b + 38, r = 14, cc = '#6f9ea8';
      ctx.beginPath(); ctx.moveTo(x0 + r, y0); ctx.lineTo(x1 - r, y0); ctx.arc(x1 - r, (y0 + y1) / 2, (y1 - y0) / 2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x0 + r, y1); ctx.arc(x0 + r, (y0 + y1) / 2, (y1 - y0) / 2, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
      ctx.fillStyle = cc; ctx.fill(); ctx.save(); ctx.clip();
      ctx.fillStyle = '#b8dbe2'; ctx.fillRect(x0, y0, x1 - x0, 7); ctx.fillStyle = shade(cc, -0.35); ctx.fillRect(x0, y1 - 8, x1 - x0, 8);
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
    if (L.decal && D.FAC[L.decal] && B) { const s = Math.min(26, B.b - B.t - 8) / 64; ctx.save(); ctx.translate(B.r - 34, B.t + 5); ctx.scale(s, s); ctx.fillStyle = D.FAC[L.decal].c; ctx.fill(new Path2D(D.FAC[L.decal].logo), 'evenodd'); ctx.restore(); }
    if (B && cv !== 2) { ctx.fillStyle = trim; ctx.fillRect(B.l + 10, B.b - 7, 40, 3); ctx.fillStyle = '#05080a'; for (let x = B.l + 12; x < B.l + 50; x += 8) ctx.fillRect(x, B.b - 7, 3, 3); }
  }
  // ---- 主船身（龍骨）----
  if (hp.v === 2) slab(ctx, [[-128, -6], [-120, -32], [-104, -32], [-96, -12]], base, 0);   // 鍍金尾翼
  slab(ctx, SP.pts, base, 24, { mid: 0.45 });
  if (hp.v === 3) { ctx.fillStyle = shade(base, -0.3); for (let x = -100; x < 60; x += 40) ctx.fillRect(x, T + 3, 30, 3); }
  if (hp.v === 0) { ctx.fillStyle = 'rgba(0,0,0,.4)'; for (let x = R + 10; x < F - 10; x += 12) ctx.fillRect(x, Bt - 4, 2, 2); }
  ctx.fillStyle = trim; for (let x = -20; x < 60; x += 12) ctx.fillRect(x, ym + 1, 4, 3);   // 舷窗燈
  ctx.fillStyle = '#d8e6e3'; [[R + 30, ym - 2], [F - 34, ym + 2]].forEach(([x, y]) => { ctx.fillRect(x - 3, y - 3, 7, 7); ctx.fillStyle = '#05080a'; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = '#d8e6e3'; });
  if (L.stripe) { ctx.fillStyle = glow; ctx.fillRect(R + 4, Bt - 6, F - R - 30, 2); if (L.stripe === 2) ctx.fillRect(R + 4, Bt - 3, F - R - 30, 1.5); }
  // 霓虹上緣
  ctx.beginPath(); ctx.moveTo(R + 2, T + 1); ctx.lineTo(F - 30, T + 1); glowStroke(ctx, trim, 1.3, 6);
  // ---- 艦首 ----
  const bp = P(ship.bow), bv = bp.v || 0, bc = shade(base, -0.05);
  if (bv === 0) { slab(ctx, [[F - 4, ym - 17], [F + 12, ym - 17], [F + 24, ym - 9], [F + 32, ym - 9], [F + 32, ym + 7], [F + 22, ym + 13], [F + 22, ym + 19], [F - 4, ym + 19]], bc, 12); ctx.fillStyle = trim; ctx.fillRect(F + 26, ym - 6, 4, 10); }   // 重型撞角（鈍）
  if (bv === 1) { slab(ctx, [[F - 4, ym - 12], [F + 34, ym - 7], [F + 76, ym - 1], [F + 38, ym + 3], [F + 50, ym + 11], [F + 18, ym + 11], [F - 4, ym + 14]], bc, 18); ctx.beginPath(); ctx.moveTo(F, ym - 2); ctx.lineTo(F + 66, ym - 1); glowStroke(ctx, trim, 1.2, 4); }
  if (bv === 2) {
    slab(ctx, [[F - 4, ym - 16], [F + 64, ym + 1], [F - 4, ym + 18]], '#7a7f8c', 0);
    ctx.save(); poly(ctx, [[F - 4, ym - 16], [F + 64, ym + 1], [F - 4, ym + 18]]); ctx.clip(); ctx.strokeStyle = '#3b3f48'; ctx.lineWidth = 4;
    for (let k = -2; k < 8; k++) { const x = F + k * 10 + ((t * 40) % 10); ctx.beginPath(); ctx.moveTo(x, ym - 20); ctx.lineTo(x + 10, ym + 22); ctx.stroke(); } ctx.restore();
  }
  if (bv === 3) { // 鉗爪艏（草圖左上那艘）
    slab(ctx, [[F - 4, ym - 14], [F + 30, ym - 22], [F + 46, ym - 10], [F + 30, ym - 7], [F + 10, ym - 2], [F - 4, ym - 2]], bc, 0);
    slab(ctx, [[F - 4, ym + 3], [F + 24, ym + 7], [F + 40, ym + 22], [F + 22, ym + 19], [F - 4, ym + 16]], bc, 0);
    ctx.save(); ctx.globalAlpha = 0.6 + Math.sin(t * 5) * 0.3; ctx.fillStyle = glow; ctx.fillRect(F + 22, ym - 4, 14, 8); ctx.restore();
  }
  // ---- 甲板：飛彈（後）→ 指揮台（中）→ 砲台一排（前）----
  const wp = (ship.wpn || []).map(id => Object.assign({ id }, P(id)));
  const mis = wp.filter(w => w.type === 'missile'), guns = wp.filter(w => w.type !== 'missile');
  // 飛彈發射塊：從指揮台後面往艦尾排
  const MW = { s_swarm: 32, s_bio: 30, s_drill: 36, s_chick: 22 };
  const totM = mis.reduce((a, w) => a + (MW[w.id] || 28) + 3, 0), availM = (-70) - (R + 16), ms = totM > availM ? availM / totM : 1;
  let mx = -70;
  mis.forEach(w => {
    const ww = (MW[w.id] || 28) * ms; mx -= ww + 3 * ms; const x = mx;
    if (w.id === 's_bio') { // 斜架發射管
      slab(ctx, [[x, T], [x + ww, T], [x + ww, T - 5], [x, T - 5]], shade(base, -0.2), 0, { lw: 1.6 });
      ctx.save(); ctx.translate(x + ww * 0.5, T - 5); ctx.rotate(-0.55); slab(ctx, [[-ww * 0.45, -10], [ww * 0.45, -10], [ww * 0.45, 0], [-ww * 0.45, 0]], shade(base, 0.05), 7, { lw: 1.6 }); ctx.fillStyle = glow; for (let k = 0; k < 3; k++) ctx.fillRect(ww * 0.45 - 2, -9 + k * 3, 2, 2); ctx.restore();
    } else if (w.id === 's_drill') {
      slab(ctx, [[x, T], [x + ww, T], [x + ww - 6, T - 18], [x + 4, T - 14]], shade(base, -0.05), 12, { lw: 2 });
      ctx.fillStyle = '#05080a'; ctx.beginPath(); ctx.arc(x + ww * 0.35, T - 8, 3.5, 0, TAU); ctx.arc(x + ww * 0.68, T - 9, 3.5, 0, TAU); ctx.fill(); ctx.fillStyle = glow; ctx.fillRect(x + ww * 0.35 - 1, T - 9, 2, 2); ctx.fillRect(x + ww * 0.68 - 1, T - 10, 2, 2);
    } else { // 蜂巢孔發射塊
      const hh = w.id === 's_chick' ? 13 : 19;
      slab(ctx, [[x, T], [x + ww, T], [x + ww, T - hh + 3], [x + ww - 4, T - hh], [x, T - hh]], shade(base, -0.05), 0, { lw: 1.8 });
      ctx.fillStyle = '#05080a'; const cols = Math.max(2, Math.floor(ww / 7)), rows = hh > 12 ? 2 : 1;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { ctx.fillRect(x + 3 + i * (ww - 6) / cols, T - hh + 4 + j * 5, 3, 3); }
      ctx.fillStyle = glow; ctx.fillRect(x + 3, T - hh + 4, 3, 1);
    }
  });
  // 指揮台
  const brp = P(ship.bridge), rv = brp.v || 0, bcol = shade(base, 0.06);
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
  // 砲台一排（指揮台前面到艦首）
  const GW = w => (w.type === 'main' ? 32 : 22);
  const x0 = 8, x1 = F - 22, totG = guns.reduce((a, w) => a + GW(w) + 3, 0), gs = totG > x1 - x0 ? (x1 - x0) / totG : 1;
  let gx = x0;
  guns.forEach(w => { const ww = GW(w) * gs; turret(ctx, w, gx + ww / 2, T, gs, t, trim, glow, base); gx += ww + 3 * gs; });
  ctx.restore();
};
function turret(ctx, w, x, y, s, t, trim, glow, base) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const main = w.type === 'main', col = w.id === 'm_gold' ? '#c9a227' : w.id === 'm_cat' ? '#c86a9e' : shade(base, 0.12);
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

// ---------------- 船員大頭照 ----------------
Dr.portrait = function (cv, c) {
  const ctx = cv.getContext('2d'), s = cv.width, L = c.look || {};
  ctx.save(); ctx.clearRect(0, 0, s, s); ctx.scale(s / 100, s / 100);
  const bg = ctx.createRadialGradient(50, 40, 5, 50, 50, 75); bg.addColorStop(0, shade(L.out || '#00f0ff', -0.55)); bg.addColorStop(1, '#05060d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 100, 100);
  ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1; ctx.beginPath(); for (let y = 4; y < 100; y += 6) { ctx.moveTo(0, y); ctx.lineTo(100, y); } ctx.stroke();
  const hair = L.hair || '#222', skin = L.skin || '#f1c9a0', eye = L.eye || '#00f0ff';
  // 長髮在頭後面
  if (L.hs === 1) { ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(50, 52, 27, 34, 0, 0, TAU); ctx.fill(); }
  // 肩膀
  ctx.fillStyle = shade(L.out || '#00f0ff', -0.45); ctx.beginPath(); ctx.ellipse(50, 104, 42, 30, 0, Math.PI, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(50, 104, 42, 30, 0, Math.PI, TAU); glowStroke(ctx, L.out || '#00f0ff', 2, 8);
  ctx.fillStyle = skin; ctx.fillRect(43, 60, 14, 16);
  // 頭
  ctx.beginPath(); ctx.ellipse(50, 48, 19, 23, 0, 0, TAU); ctx.fillStyle = skin; ctx.fill();
  if (c.sp === 'droid') { ctx.strokeStyle = 'rgba(40,50,70,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(33, 50); ctx.lineTo(42, 50); ctx.moveTo(58, 50); ctx.lineTo(67, 50); ctx.moveTo(50, 68); ctx.lineTo(50, 62); ctx.stroke(); }
  // 貓耳
  if (c.sp === 'cat') { ctx.fillStyle = hair; poly(ctx, [[32, 34], [30, 12], [44, 27]]); ctx.fill(); poly(ctx, [[68, 34], [70, 12], [56, 27]]); ctx.fill(); ctx.fillStyle = '#ffb6c9'; poly(ctx, [[33, 30], [32, 18], [40, 27]]); ctx.fill(); poly(ctx, [[67, 30], [68, 18], [60, 27]]); ctx.fill(); }
  // 頭髮
  ctx.fillStyle = hair;
  if (L.hs === 0) { ctx.beginPath(); ctx.moveTo(30, 44); for (let i = 0; i <= 8; i++) ctx.lineTo(30 + i * 5, i % 2 ? 22 - (i % 3) * 2 : 30); ctx.lineTo(70, 44); ctx.quadraticCurveTo(50, 30, 30, 44); ctx.fill(); }
  if (L.hs === 1) { ctx.beginPath(); ctx.ellipse(50, 33, 21, 12, 0, Math.PI, TAU); ctx.fill(); ctx.fillRect(29, 33, 6, 30); ctx.fillRect(65, 33, 6, 30); }
  if (L.hs === 2) { ctx.beginPath(); ctx.moveTo(44, 34); ctx.lineTo(47, 8); ctx.lineTo(53, 8); ctx.lineTo(56, 34); ctx.fill(); ctx.fillStyle = shade(skin, -0.15); ctx.beginPath(); ctx.ellipse(50, 34, 18, 7, 0, Math.PI, TAU); ctx.fill(); }
  if (L.hs === 3) { ctx.beginPath(); ctx.ellipse(50, 36, 19.5, 13, 0, Math.PI, TAU); ctx.fill(); }
  if (L.hs === 4) { ctx.beginPath(); ctx.ellipse(50, 36, 22, 15, 0, Math.PI, TAU); ctx.fill(); ctx.fillRect(28, 36, 9, 20); ctx.fillRect(63, 36, 9, 20); ctx.fillRect(34, 33, 32, 8); }
  // 眼睛
  ctx.fillStyle = '#10131c'; ctx.beginPath(); ctx.ellipse(42, 50, 2.6, 3, 0, 0, TAU); ctx.ellipse(58, 50, 2.6, 3, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = eye; ctx.beginPath(); ctx.arc(42.6, 49.4, 1, 0, TAU); ctx.arc(58.6, 49.4, 1, 0, TAU); ctx.fill();
  // 義體
  if (L.cy === 1) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(32, 45, 36, 9); ctx.globalAlpha = 0.85; ctx.fillStyle = eye; ctx.shadowColor = eye; ctx.shadowBlur = 10 * Dr.GL; ctx.fillRect(33, 47, 34, 4); ctx.shadowBlur = 0; ctx.globalAlpha = 1; }
  if (L.cy === 2) { ctx.beginPath(); ctx.arc(58, 50, 5, 0, TAU); ctx.fillStyle = '#222'; ctx.fill(); ctx.beginPath(); ctx.arc(58, 50, 2.2, 0, TAU); ctx.fillStyle = '#ff2b4a'; ctx.shadowColor = '#ff2b4a'; ctx.shadowBlur = 8 * Dr.GL; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = '#8890a8'; ctx.beginPath(); ctx.moveTo(63, 50); ctx.lineTo(69, 47); ctx.moveTo(58, 55); ctx.lineTo(60, 62); ctx.stroke(); }
  if (L.cy === 3) { ctx.fillStyle = '#1b1f2a'; ctx.beginPath(); ctx.moveTo(32, 56); ctx.lineTo(68, 56); ctx.lineTo(62, 70); ctx.lineTo(38, 70); ctx.fill(); ctx.strokeStyle = eye; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k < 4; k++) { ctx.moveTo(40 + k * 6, 60); ctx.lineTo(40 + k * 6, 67); } ctx.stroke(); }
  if (L.cy === 4) { ctx.fillStyle = '#0d0d0d'; ctx.fillRect(30, 44, 40, 10); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(30, 45, 40, 2); }
  if (L.cy !== 3) { ctx.strokeStyle = shade(skin, -0.45); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(45, 62); ctx.quadraticCurveTo(50, 64, 55, 62); ctx.stroke(); }
  if (c.sp === 'cat') { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); [[-1, 57], [1, 60]].forEach(([d, y]) => { ctx.moveTo(38, y); ctx.lineTo(24, y + d * 3); ctx.moveTo(62, y); ctx.lineTo(76, y + d * 3); }); ctx.stroke(); }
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
  Dr.moon(ctx, W * 0.8, H * 0.3, Math.min(W, H) * 0.17, c, f && f.logo, t);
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
  if (logo) { ctx.save(); ctx.translate(x - r * 0.62, y - r * 0.62); ctx.scale(r * 0.8 / 64, r * 0.8 / 64); ctx.fillStyle = c; ctx.globalAlpha = 0.55; ctx.fill(new Path2D(logo), 'evenodd'); ctx.restore(); }
  ctx.restore();
  ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.globalAlpha = 0.8;
  ctx.beginPath(); ctx.ellipse(x, y, r * 1.55, r * 0.28, -0.22, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  for (let i = 0; i < 5; i++) { const a = t * 0.25 + i * 1.3; if (Math.sin(a) < 0) continue; ctx.fillStyle = c; ctx.fillRect(Math.floor(x + Math.cos(a) * r * 1.5), Math.floor(y + Math.sin(a) * r * 0.27 - Math.cos(a) * r * 0.33), 2, 1); }
  ctx.restore();
};
// 陣營 LOGO 像素圖（給介面用，取代向量 SVG）
const LOGO_CACHE = {};
Dr.logoURL = function (id, color) {
  const key = id + color; if (LOGO_CACHE[key]) return LOGO_CACHE[key];
  const f = D.FAC[id], cv = document.createElement('canvas'); cv.width = cv.height = 24;
  const c = cv.getContext('2d'); c.scale(24 / 64, 24 / 64); c.fillStyle = color; c.fill(new Path2D(f.logo), 'evenodd');
  if (id === 'heavy') { c.setTransform(1, 0, 0, 1, 0, 0); c.font = 'bold 6px monospace'; c.textAlign = 'center'; c.fillText('2B', 12, 14); }
  return (LOGO_CACHE[key] = cv.toDataURL());
};
D.logoSVG = (id, size, color) => { const f = D.FAC[id]; if (!f) return ''; const c = color || f.c; return `<img class="logo" src="${Dr.logoURL(id, c)}" width="${size || 32}" height="${size || 32}" alt="" style="color:${c}">`; };

// ---------------- 跑船畫面 ----------------
const T_S = T => (T ? T.s / 3 : 1);
Dr.run = function (ctx, W, H, R, S, time, T) {
  const tx = (str, x, y, size, color) => { if (!T) return; const c = T.c; c.font = `${size}px Cubic11, monospace`; c.textAlign = 'center'; c.fillStyle = '#05080a'; c.fillText(str, x * T.s + 2, y * T.s + 2); c.fillStyle = color; c.fillText(str, x * T.s, y * T.s); };
  const type = R.m.stages[Math.max(0, R.si)] || 'cruise', stg = D.STAGES[type];
  const k = H > W ? Math.max(Math.min(W / 980, H / 560) * 1.3, W / 400) : Math.min(W / 980, H / 560) * 1.3;   // 直式手機：以寬度為準，船不要太小
  const sx = W * 0.4, sy = H * 0.46;
  R.scroll = (R.scroll || 0) + (R.lastDt || 0) * R.st.speed * 2.2;
  Dr.space(ctx, W, H, R.scroll, stg.bg, { streak: true });
  if (type === 'cruise' || type === 'pirate' || type === 'chase') Dr.moon(ctx, W * 0.82 - ((R.scroll * 0.01) % (W * 1.6)) + W * 0.3, H * 0.22, Math.min(W, H) * 0.09, '#2fe6ff', null, time);
  const FR = 125 * k, BK = 110 * k;   // 船頭／船尾的長度，敵人從這之外開始算距離
  const front = d => sx + FR + d * (W - sx - FR - 70 * k) / 1400, back = d => sx - BK + d * (sx - BK - 40 * k) / 1200;
  const X = d => (d >= 0 ? front(d) : back(d));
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
  R.rocks.forEach(r => { ctx.save(); ctx.translate(X(r.d), sy + r.y * k); Dr.rock(ctx, r.r * k, r.rot); ctx.restore(); });
  // 敵人
  const en = R.en;
  if (en && (en.alive || en.dieT < 0.8)) {
    if (!en.alive) en.dieT = (en.dieT || 0) + (R.lastDt || 0);
    const ex = X(en.d), ey = sy + Math.sin(time * 1.3) * 6 * k;
    ctx.save(); ctx.translate(ex, ey); ctx.globalAlpha = en.alive ? 1 : Math.max(0, 1 - en.dieT / 0.8);
    if (en.type === 'alien') Dr.alien(ctx, time, 0.9 * k);
    else if (en.type === 'blockade') Dr.turret(ctx, time, 0.9 * k);
    else { ctx.scale((en.d > 0 ? -1 : 1) * 0.62 * k, 0.62 * k); Dr.ship(ctx, Dr.PIRATE, Dr.PIRATE_LOOK, time, { flame: 1 }); }
    ctx.restore();
    if (en.alive) { const bw = Math.round(90 * k), bx = Math.round(ex - bw / 2), by = Math.round(ey - 62 * k); ctx.fillStyle = '#05080a'; ctx.fillRect(bx - 1, by - 1, bw + 2, 4); ctx.fillStyle = '#ff3b5c'; ctx.fillRect(bx, by, Math.round(bw * Math.max(0, en.hp / en.max)), 2); tx(G.t(en.n), ex, ey - 68 * k, 16, '#ffffff'); }
  }
  // 自己的船
  ctx.save(); ctx.translate(sx, sy + Math.sin(time * 2) * 4 * k); ctx.scale(0.66 * k, 0.66 * k);
  Dr.ship(ctx, S.ship, S.look, time, { flame: type === 'hole' ? 1.6 : 1.2 });
  if (R.flash > 0) { ctx.globalAlpha = R.flash * 2; ctx.fillStyle = '#ff2b4a'; ctx.globalCompositeOperation = 'lighter'; ctx.fillRect(-140, -60, 290, 120); }
  ctx.restore();
  // 射程圈（最遠的武器）
  // 子彈
  R.shots.forEach(s => {
    const p = Math.min(1, s.t / s.dur), x0 = X(s.from), x1 = X(s.to), x = x0 + (x1 - x0) * p;
    const y0 = sy - 18 * k, y1 = s.rock ? sy + s.ty * k : sy;
    const y = y0 + (y1 - y0) * p - (s.kind === 'missile' ? Math.sin(p * Math.PI) * 60 * k : 0);
    ctx.save();
    if (s.en) { if (s.kind === 'claw') { ctx.beginPath(); ctx.arc(x, sy, 24 * k * p, 0, TAU); glowStroke(ctx, '#7cff4f', 3, 16); } else { ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x + (x0 > x1 ? 26 : -26) * k, y1); glowStroke(ctx, '#ff3b5c', 3, 12); } }
    else if (s.kind === 'missile') { ctx.fillStyle = '#fff'; ctx.fillRect(x - 4, y - 2, 8, 4); ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x - 22 * k, y + 2); glowStroke(ctx, S.look.glow, 2, 12); }
    else if (s.kind === 'main') { ctx.beginPath(); ctx.arc(x, y, 4 * k, 0, TAU); ctx.fillStyle = '#f5e663'; ctx.shadowColor = '#f5e663'; ctx.shadowBlur = 14 * Dr.GL; ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 18 * k, y); glowStroke(ctx, S.look.trim, 2, 10); }
    ctx.restore();
  });
  // 特效
  ctx.textAlign = 'center';
  R.fx.forEach(f => {
    if (f.t < 0) return;
    if (f.k === 'boom') { const x = X(f.d), y = sy + f.y * k, r = (10 + f.t * 60) * f.s * k; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - f.t / 0.6); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#ffb35c'; ctx.globalCompositeOperation = 'lighter'; ctx.fill(); ctx.restore(); }
    if (f.k === 'num') { const x = f.d != null ? X(f.d) : sx, y = sy + (f.y - f.t * 40) * k; if (T) T.c.globalAlpha = Math.max(0, 1 - f.t / 1.2); tx(f.v, x, y, 18, f.c); if (T) T.c.globalAlpha = 1; }
    if (f.k === 'txt') { if (T) T.c.globalAlpha = Math.max(0, 1 - f.t / (f.life || 1.4)); tx(f.v, sx, sy - 90 * k - f.t * 6, 20, f.c); if (T) T.c.globalAlpha = 1; }
  });
  ctx.textAlign = 'left';
};
})();
