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

// ---------------- 飛船紙娃娃（船頭朝右，原點在船身中心）----------------
const HULL = [
  { pts: [[-110, -26], [70, -26], [92, -8], [92, 14], [72, 28], [-110, 28]], top: -26, bot: 28, front: 92, rear: -110 },
  { pts: [[-115, -22], [50, -28], [95, -6], [95, 10], [55, 26], [-115, 24]], top: -24, bot: 25, front: 95, rear: -115 },
  { pts: [[-120, -18], [-60, -30], [60, -30], [100, -4], [100, 6], [60, 26], [-60, 26], [-120, 16]], top: -30, bot: 26, front: 100, rear: -120 },
  { pts: [[-115, -30], [60, -32], [96, -14], [96, 18], [60, 34], [-115, 32]], top: -31, bot: 33, front: 96, rear: -115 },
  { pts: [[-120, -24], [70, -24], [96, -4], [96, 24], [80, 40], [-120, 40]], top: -24, bot: 40, front: 96, rear: -120 },
];
Dr.HULL = HULL;
Dr.ship = function (ctx, ship, look, t, o) {
  o = o || {};
  const L = look || D.START_LOOK, hp = P(ship.hull), H = HULL[hp.v || 0];
  const mid = (H.top + H.bot) / 2;
  const base = L.hull, trim = L.trim, glow = L.glow;
  ctx.save();
  ctx.lineJoin = 'round';
  // 引擎噴焰
  const ep = P(ship.engine), ev = ep.v || 0, fl = (o.flame == null ? 1 : o.flame) * (0.8 + Math.sin(t * 30) * 0.12 + Math.random() * 0.1);
  const flame = (x, y, h, len) => {
    const g = ctx.createLinearGradient(x, 0, x - len * fl, 0);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.15, glow); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.quadraticCurveTo(x - len * fl * 0.6, y - h * 0.6, x - len * fl, y); ctx.quadraticCurveTo(x - len * fl * 0.6, y + h * 0.6, x, y + h); ctx.fill();
  };
  const R = H.rear;
  ctx.globalCompositeOperation = 'lighter';
  if (ev === 0) flame(R - 26, mid + 2, 10, 50);
  if (ev === 1) { flame(R - 28, mid - 9, 8, 55); flame(R - 28, mid + 13, 8, 55); }
  if (ev === 2) flame(R - 18, mid + 4, 7, 40);
  if (ev === 3) flame(R - 30, mid + 2, 14, 85);
  if (ev === 4) flame(R - 40, mid + 2, 18, 110);
  ctx.globalCompositeOperation = 'source-over';
  // 引擎本體
  ctx.fillStyle = shade(base, -0.25); ctx.strokeStyle = trim;
  if (ev === 0) { ctx.fillRect(R - 26, mid - 10, 28, 24); ctx.strokeRect(R - 26, mid - 10, 28, 24); }
  if (ev === 1) { [mid - 9, mid + 13].forEach(y => { poly(ctx, [[R + 2, y - 10], [R - 28, y - 7], [R - 28, y + 7], [R + 2, y + 10]]); ctx.fill(); ctx.stroke(); }); }
  if (ev === 2) {
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = trim; poly(ctx, [[R + 30, H.top], [R - 30, H.top - 70], [R - 10, H.top - 2]]); ctx.fill(); poly(ctx, [[R + 30, H.bot], [R - 30, H.bot + 60], [R - 10, H.bot + 2]]); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(R + 30, H.top); ctx.lineTo(R - 30, H.top - 70); ctx.moveTo(R + 30, H.bot); ctx.lineTo(R - 30, H.bot + 60); glowStroke(ctx, trim, 1.5, 8);
    ctx.fillStyle = shade(base, -0.25); ctx.fillRect(R - 18, mid - 6, 20, 20);
  }
  if (ev === 3) { poly(ctx, [[R + 2, mid - 16], [R - 30, mid - 13], [R - 30, mid + 17], [R + 2, mid + 20]]); ctx.fillStyle = '#6b5410'; ctx.fill(); glowStroke(ctx, '#ffd23f', 2, 6); }
  if (ev === 4) { ctx.beginPath(); ctx.arc(R - 14, mid + 2, 24, 0, TAU); ctx.fillStyle = shade(base, -0.35); ctx.fill(); glowStroke(ctx, glow, 3, 14); ctx.beginPath(); ctx.ellipse(R - 14, mid + 2, 34, 9, t * 0.6, 0, TAU); glowStroke(ctx, trim, 1.5, 10); }
  // 貨倉（船身下方）
  const cp = P(ship.cargo);
  if (ship.cargo) {
    const cv = cp.v || 0, n = [1, 2, 2, 4][cv], bw = [40, 38, 38, 42][cv], bh = [16, 18, 18, 24][cv];
    for (let i = 0; i < n; i++) {
      const x = -70 + i * (bw + 6), y = H.bot - 2;
      ctx.fillStyle = cv === 2 ? '#c9e6f2' : i % 2 ? shade(base, 0.15) : shade(base, 0.05);
      ctx.fillRect(x, y, bw, bh); ctx.strokeStyle = cv === 2 ? '#4dd2ff' : shade(trim, -0.3); ctx.lineWidth = 1.2; ctx.strokeRect(x, y, bw, bh);
      ctx.beginPath(); for (let k = 1; k < 4; k++) { ctx.moveTo(x + (bw / 4) * k, y + 2); ctx.lineTo(x + (bw / 4) * k, y + bh - 2); } ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.stroke();
      if (cv === 2) { ctx.fillStyle = '#4dd2ff'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('❄', x + bw / 2 - 5, y + bh - 4); }
    }
  }
  // 主船身
  // 像素風：平塗色帶（上緣受光、下緣陰影）＋裝甲板接縫，參考 Quasimorph 的船
  const hb = hp.v === 2 ? '#b8932a' : base, hh = H.bot - H.top;
  poly(ctx, H.pts); ctx.fillStyle = hb; ctx.fill();
  ctx.strokeStyle = '#05080a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.save(); poly(ctx, H.pts); ctx.clip();
  ctx.fillStyle = shade(hb, 0.3); ctx.fillRect(H.rear - 5, H.top - 6, 230, 6 + hh * 0.16);
  ctx.fillStyle = shade(hb, 0.13); ctx.fillRect(H.rear - 5, H.top + hh * 0.16, 230, hh * 0.14);
  ctx.fillStyle = shade(hb, -0.34); ctx.fillRect(H.rear - 5, H.bot - hh * 0.26, 230, hh * 0.32);
  ctx.strokeStyle = shade(hb, -0.5); ctx.lineWidth = 1.6; ctx.beginPath();
  for (let x = H.rear + 24; x < H.front - 12; x += 26) { ctx.moveTo(x, H.top); ctx.lineTo(x, H.bot); }
  ctx.moveTo(H.rear, H.top + hh * 0.3); ctx.lineTo(H.front, H.top + hh * 0.3);
  ctx.moveTo(H.rear, H.bot - hh * 0.26); ctx.lineTo(H.front, H.bot - hh * 0.26); ctx.stroke();
  ctx.fillStyle = trim; ctx.fillRect(H.rear + 28, H.bot - hh * 0.24, 74, 3.5);          // 警示色帶
  ctx.fillStyle = '#05080a'; for (let x = H.rear + 30; x < H.rear + 100; x += 8) ctx.fillRect(x, H.bot - hh * 0.24, 3, 3.5);
  ctx.fillStyle = '#d8e6e3'; [[H.rear + 52, H.top + 7], [12, H.bot - 12], [H.rear + 128, mid + 3]].forEach(([x, y]) => { ctx.fillRect(x - 3, y - 3, 7, 7); ctx.fillStyle = '#05080a'; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = '#d8e6e3'; });
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1;
  if (hp.v === 0) { ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let x = H.rear + 10; x < 80; x += 16) { ctx.fillRect(x, H.top + 4, 2, 2); ctx.fillRect(x, H.bot - 6, 2, 2); } }
  if (hp.v === 3) { ctx.beginPath(); for (let x = H.rear + 30; x < 80; x += 28) { ctx.moveTo(x, H.top); ctx.lineTo(x, H.bot); } ctx.stroke(); }
  if (hp.v === 4) { ctx.beginPath(); ctx.moveTo(H.rear, mid + 8); ctx.lineTo(90, mid + 8); ctx.stroke(); }
  // 舷窗
  ctx.fillStyle = trim; ctx.shadowColor = trim; ctx.shadowBlur = 6 * Dr.GL;
  for (let x = -30; x < 50; x += 14) { ctx.beginPath(); ctx.arc(x, mid - 4, 2.2, 0, TAU); ctx.fill(); }
  ctx.shadowBlur = 0;
  // 霓虹條紋
  if (L.stripe) {
    ctx.beginPath(); ctx.moveTo(H.rear, mid + 8); ctx.lineTo(H.front, mid + 8);
    if (L.stripe === 2) { ctx.moveTo(H.rear, mid + 13); ctx.lineTo(H.front, mid + 13); }
    glowStroke(ctx, glow, 2, 10);
  }
  // 陣營徽章
  if (L.decal && D.FAC[L.decal]) {
    ctx.save(); ctx.translate(-92, mid - 13); ctx.scale(0.42, 0.42); ctx.fillStyle = D.FAC[L.decal].c; ctx.globalAlpha = 0.9; ctx.shadowColor = D.FAC[L.decal].c; ctx.shadowBlur = 10 * Dr.GL; ctx.fill(new Path2D(D.FAC[L.decal].logo), 'evenodd'); ctx.restore();
  }
  ctx.restore();
  // 霓虹邊線
  ctx.beginPath(); ctx.moveTo(H.pts[0][0], H.pts[0][1]); for (let i = 1; i < H.pts.length; i++) { const p = H.pts[i]; if (p[1] > mid + 2 && H.pts[i - 1][1] > mid + 2) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); }
  glowStroke(ctx, trim, 1.4, 8);
  // 艦首
  const bp = P(ship.bow), F = H.front, bv = bp.v || 0;
  ctx.fillStyle = shade(base, -0.1); ctx.strokeStyle = shade(base, -0.5); ctx.lineWidth = 2;
  if (bv === 0) { poly(ctx, [[F - 2, mid - 18], [F + 12, mid - 14], [F + 14, mid + 16], [F - 2, mid + 22]]); ctx.fill(); ctx.stroke(); }
  if (bv === 1) { poly(ctx, [[F - 2, mid - 16], [F + 58, mid + 4], [F - 2, mid + 20]]); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(F, mid + 4); ctx.lineTo(F + 54, mid + 4); glowStroke(ctx, trim, 1.2, 6); }
  if (bv === 2) {
    poly(ctx, [[F - 2, mid - 20], [F + 64, mid + 2], [F - 2, mid + 24]]); ctx.fillStyle = '#7a7f8c'; ctx.fill(); ctx.stroke();
    ctx.save(); poly(ctx, [[F - 2, mid - 20], [F + 64, mid + 2], [F - 2, mid + 24]]); ctx.clip(); ctx.strokeStyle = '#3b3f48'; ctx.lineWidth = 4;
    for (let k = -2; k < 8; k++) { const x = F + k * 10 + ((t * 40) % 10); ctx.beginPath(); ctx.moveTo(x, mid - 24); ctx.lineTo(x + 10, mid + 28); ctx.stroke(); } ctx.restore();
  }
  if (bv === 3) {
    poly(ctx, [[F - 2, mid - 14], [F + 22, mid - 6], [F + 22, mid + 10], [F - 2, mid + 18]]); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.globalAlpha = 0.45 + Math.sin(t * 3) * 0.15; ctx.beginPath(); ctx.arc(F + 10, mid + 2, 50, -0.9, 0.9); glowStroke(ctx, glow, 2, 14); ctx.beginPath(); ctx.arc(F + 10, mid + 2, 40, -0.8, 0.8); glowStroke(ctx, trim, 1, 8); ctx.restore();
  }
  // 艦橋（甲板中間）
  const brp = P(ship.bridge), T = H.top, rv = brp.v || 0;
  ctx.fillStyle = shade(base, 0.12); ctx.strokeStyle = shade(base, -0.5);
  if (rv === 0) { poly(ctx, [[-20, T + 2], [-14, T - 16], [18, T - 16], [26, T + 2]]); ctx.fill(); ctx.stroke(); ctx.fillStyle = trim; ctx.globalAlpha = 0.8; ctx.fillRect(4, T - 13, 14, 6); ctx.globalAlpha = 1; }
  if (rv === 1) {
    poly(ctx, [[-26, T + 2], [-18, T - 22], [24, T - 22], [34, T + 2]]); ctx.fill(); ctx.stroke(); ctx.fillStyle = trim; ctx.fillRect(-12, T - 18, 32, 5);
    ctx.beginPath(); ctx.moveTo(-8, T - 22); ctx.lineTo(-8, T - 44); glowStroke(ctx, trim, 1.5, 6); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-8, T - 46, 2.5 + Math.sin(t * 6), 0, TAU); ctx.fill();
  }
  if (rv === 2) {
    ctx.save(); ctx.beginPath(); ctx.ellipse(4, T + 1, 30, 24, 0, Math.PI, TAU); ctx.fillStyle = 'rgba(160,230,255,.25)'; ctx.fill(); glowStroke(ctx, trim, 1.5, 8);
    ctx.fillStyle = '#1a1020'; poly(ctx, [[-6, T], [-6, T - 12], [-2, T - 8], [2, T - 8], [6, T - 12], [6, T]]); ctx.fill(); ctx.beginPath(); ctx.arc(0, T - 3, 6, Math.PI, TAU); ctx.fill(); ctx.restore();
  }
  if (rv === 3) {
    ctx.fillStyle = '#12161c'; ctx.fillRect(-22, T - 22, 46, 24); ctx.strokeStyle = '#8dff4f'; ctx.lineWidth = 1; ctx.strokeRect(-22, T - 22, 46, 24);
    ctx.beginPath(); for (let k = 0; k < 6; k++) { ctx.moveTo(-18 + k * 8, T - 22); ctx.lineTo(-18 + k * 8, T - 27); } glowStroke(ctx, '#8dff4f', 1.2, 6);
    ctx.fillStyle = '#8dff4f'; ctx.globalAlpha = 0.6 + Math.sin(t * 4) * 0.3; ctx.fillRect(-14, T - 16, 30, 3); ctx.fillRect(-14, T - 10, 18, 3); ctx.globalAlpha = 1;
  }
  // 武器：主炮／副炮在前甲板、飛彈在後甲板，放不下就掛到船腹
  const FRONT = [36, 62, 14, -36], REAR = [-62, -86, -40, -104];
  let fi = 0, ri = 0, bi = 0;
  (ship.wpn || []).forEach(id => {
    const w = P(id); let x, y, belly = false;
    if (w.type === 'missile') { if (ri < REAR.length) { x = REAR[ri++]; y = T; } else belly = true; }
    else if (fi < FRONT.length) { x = FRONT[fi++]; y = T; } else belly = true;
    if (belly) { x = 50 - bi * 22; y = H.bot + 2; bi++; }
    weapon(ctx, w, x, y, belly, t, trim, glow, base);
  });
  ctx.restore();
};
function weapon(ctx, w, x, y, belly, t, trim, glow, base) {
  ctx.save(); ctx.translate(x, y); if (belly) ctx.scale(1, -1);
  ctx.fillStyle = shade(base, -0.15); ctx.strokeStyle = trim; ctx.lineWidth = 1.2;
  if (w.type === 'main') {
    ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, TAU); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.rotate(-0.12); ctx.fillStyle = '#9aa3b8'; ctx.fillRect(4, -9, 30, 4); ctx.fillStyle = trim; ctx.fillRect(30, -10, 5, 6); ctx.restore();
  } else if (w.type === 'gun') {
    ctx.beginPath(); ctx.arc(0, 0, 5.5, Math.PI, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c0c8da'; ctx.fillRect(2, -6, 15, 1.6); ctx.fillRect(2, -3.5, 15, 1.6);
  } else {
    ctx.fillRect(-12, -11, 24, 11); ctx.strokeRect(-12, -11, 24, 11);
    ctx.fillStyle = glow; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(-6 + k * 6, -5.5, 2, 0, TAU); ctx.fill(); }
  }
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
  const k = Math.max(Math.min(W / 980, H / 560) * 1.05, W / 520);   // 直式手機：以寬度為準，船不要太小
  const sx = W * 0.4, sy = H * 0.46;
  R.scroll = (R.scroll || 0) + (R.lastDt || 0) * R.st.speed * 2.2;
  Dr.space(ctx, W, H, R.scroll, stg.bg, { streak: true });
  if (type === 'cruise' || type === 'pirate' || type === 'chase') Dr.moon(ctx, W * 0.82 - ((R.scroll * 0.01) % (W * 1.6)) + W * 0.3, H * 0.22, Math.min(W, H) * 0.09, '#2fe6ff', null, time);
  const front = d => sx + d * (W - sx - 70 * k) / 1400, back = d => sx + d * (sx - 50 * k) / 1200;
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
  ctx.save(); ctx.translate(sx, sy + Math.sin(time * 2) * 4 * k); ctx.scale(0.75 * k, 0.75 * k);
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
