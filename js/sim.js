// 遊戲邏輯：存檔、飛船數值、任務產生、跑船模擬、交易所、艦隊
window.G = window.G || {};
(function () {
const G = window.G, D = G.D;
const sim = G.sim = {};
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
sim.rnd = rnd; sim.ri = ri; sim.pick = pick; sim.clamp = clamp;
G.SAVE_KEY = 'neon-freight-save-v1';

// ---------------- 存檔 ----------------
sim.newGame = function () {
  const S = {
    v: 1, name: '', cr: D.START.cr, station: D.START.station, hp: 0, nextId: 1,
    own: {}, ship: { hull: 'h_old', bridge: 'b_cab', bow: 'w_blunt', engine: 'e_ion', cargo: 'c_small', wpn: ['g_pulse'] },
    look: Object.assign({}, D.START_LOOK), crew: [], rep: {}, stk: {}, stkCost: {}, price: {}, hist: {},
    fleet: {}, fleetAcc: 0, done: 0, story: 0, newsSeen: 0, choice: null, spots: {}, heroes: {},
    missions: [], missionsAt: '', missionsT: 0, bar: [], barAt: '', barT: 0,
    stats: { runs: 0, wins: 0, fails: 0, earned: 0, kills: 0 }, last: Date.now(),
    lv: 1, xp: 0, pts: 0, created: 0, skins: {}, lookPart: {}, hwOwn: {}, hairV: 7,
    perks: {}, room: { pets: {}, on: [], skin: 'cyber' },
  };
  D.START_PARTS.forEach(id => { S.own[id] = 1; });
  D.FACTIONS.forEach(f => { S.rep[f.id] = 0; S.stk[f.id] = 0; S.stkCost[f.id] = 0; S.price[f.id] = D.STOCK0[f.id]; S.hist[f.id] = [D.STOCK0[f.id]]; });
  S.crew.push({ id: 'me', me: 1, n: '', sp: 'human', st: Object.assign({}, D.JOBS[0].st), job: 'artist', wage: 0, trait: 7, role: 'cap', look: { g: 'm', hair: '#2b2622', hs: 0, cy: 0, out: '#00f0ff', skin: '#f1c9a0', eye: '#00f0ff', hw: '' } });
  S.hp = sim.stats(S).hp;
  return S;
};
sim.load = function () {
  let S = null;
  try { S = JSON.parse(localStorage.getItem(G.SAVE_KEY)); } catch (e) { S = null; }
  if (!S || S.v !== 1) return sim.newGame();
  const oldHair = !S.hairV;   // 合併預設值之前先記住：舊存檔還沒做髮型編號調整
  const base = sim.newGame();
  for (const k in base) if (S[k] === undefined) S[k] = base[k];
  D.FACTIONS.forEach(f => { if (S.rep[f.id] == null) S.rep[f.id] = 0; if (!S.price[f.id]) S.price[f.id] = D.STOCK0[f.id]; if (!S.hist[f.id]) S.hist[f.id] = [S.price[f.id]]; if (S.stk[f.id] == null) S.stk[f.id] = 0; });
  sim.migrate(S, oldHair);
  return S;
};
// 第 5 輪：舊存檔升級（容量制、四項能力、三款開場船身、紙娃娃）
sim.migrate = function (S, oldHair) {
  D.START_PARTS.forEach(id => { S.own[id] = 1; });
  if (!D.PARTS[S.ship.hull]) S.ship.hull = 'h_old';
  S.crew.forEach(c => {
    delete c.st.cha; D.STATS.forEach(k => { if (c.st[k] == null) c.st[k] = 3; });
    const L = c.look = c.look || {};
    if (!L.g) L.g = L.hs === 1 || L.hs === 4 ? 'f' : (parseInt(String(c.id).replace(/\D/g, ''), 10) || 0) % 3 === 0 ? 'f' : 'm';
    if (L.hw == null) L.hw = '';
  });
  if ((S.missions || []).some(m => m.req && m.req.mass)) S.missionsAt = '';   // 舊的「易碎（總重）」任務重抽
  S.created = S.name && S.crew[0] && S.crew[0].job ? 1 : 0;
  // 第 6 輪：武器數量上限、零件各自的顏色、艦長室
  const cnt = {}; S.ship.wpn = S.ship.wpn.filter(id => { const ty = (D.PARTS[id] || {}).type; if (!ty) return false; cnt[ty] = (cnt[ty] || 0) + 1; return cnt[ty] <= D.WPN_MAX[ty]; });
  if (!S.look.pc) S.look.pc = {};
  if (!S.room) S.room = { pets: {}, on: [], skin: 'cyber' };
  // 第 9 輪：艦長室拿掉佈置品（擁有的佈置品每件折 1,500 星幣），只留寵物；寵物最多帶 5 隻上船
  if (S.room.decor) { const n = Object.keys(S.room.decor).length; if (n) { S.cr += n * D.DECOR_REFUND; S.decorRefund = n * D.DECOR_REFUND; } delete S.room.decor; delete S.room.placed; }
  if (!S.room.on) S.room.on = Object.keys(S.room.pets).slice(0, D.PET_ON);
  S.room.on = S.room.on.filter(id => S.room.pets[id] && D.PETS[id]).slice(0, D.PET_ON);
  if (!S.room.skin) S.room.skin = 'cyber';
  // 第 7 輪：刪掉「普通旁分」（8），後面兩種往前移
  sim.syncHeroes(S);   // 第 8 輪：特殊船員能力照艦長等級重算（珊瑚改成搬運專長）
  if (oldHair) { const fix = c => { const L = c.look; if (!L) return; if (L.hs === 8) L.hs = 5; else if (L.hs === 9) L.hs = 8; else if (L.hs === 10) L.hs = 9; }; S.crew.forEach(fix); (S.bar || []).forEach(fix); S.hairV = 7; }
};
sim.save = function (S) { try { localStorage.setItem(G.SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 無痕模式 */ } };

// ---------------- 船員 ----------------
sim.crewByRole = (S, r) => S.crew.find(c => c.role === r);
sim.cargoCrew = S => S.crew.filter(c => c.role === 'crg');
sim.crewMax = () => 20;   // 第 6 輪：僱傭上限 20 人
sim.genCrew = function (S, lvl) {
  const sp = (() => { const tot = D.SPECIES.reduce((a, s) => a + s.w, 0); let r = Math.random() * tot; for (const s of D.SPECIES) { r -= s.w; if (r < 0) return s.id; } return 'human'; })();
  const st = {}; D.STATS.forEach(k => { st[k] = ri(2, 7 + lvl); });
  const best = pick(D.STATS); st[best] = ri(9 + lvl, 13 + lvl * 2);
  if (sp === 'droid') { st.gun += 2; st.pil = Math.max(1, st.pil - 1); }
  if (sp === 'cat') { st.pil += 3; st.lab = Math.max(1, st.lab - 2); }
  const sum = D.STATS.reduce((a, k) => a + st[k], 0);
  const zh = Math.random() < 0.5, nk = zh ? [pick(D.SURNAME), pick(D.GIVEN)] : null;
  const n = zh ? nk[0] + nk[1] : pick(D.NICK) + (Math.random() < 0.4 ? '-' + ri(2, 99) : '');
  return {
    id: 'c' + (S.nextId++), n, nk, sp, st, trait: ri(0, D.TRAITS.length - 1), role: 'none',
    wage: Math.round(D.WAGE_BASE + sum * 3.1), fee: Math.round(sum * sum * 2.5 + 200),
    look: { g: Math.random() < 0.5 ? 'f' : 'm', hw: '', hair: pick(D.HAIR), hs: ri(0, D.HAIRSTYLES.length - 1), cy: sp === 'droid' ? pick([1, 2, 4]) : sp === 'cat' ? pick([0, 1, 2]) : pick([0, 0, 1, 2, 3]), out: pick(D.NEON), skin: sp === 'droid' ? '#b9c4d6' : pick(D.SKIN), eye: pick(D.NEON) },
  };
};
sim.hero = function (S, id) {
  const h = D.HEROES[id]; if (!h || S.heroes[id]) return null;
  S.heroes[id] = 1;
  const c = { id: 'h_' + id, hero: id, n: h.n, sp: h.sp, st: Object.assign({}, h.st), trait: h.trait, role: 'none', wage: h.wage, look: Object.assign({}, h.look) };
  S.crew.push(c); sim.syncHeroes(S);
  return c;
};
// ★特殊船員跟著艦長等級成長（照應徵者的能力模式）
sim.heroBestKey = h => D.STATS.reduce((a, k) => (h.st[k] > h.st[a] ? k : a), D.STATS[0]);
sim.heroSt = (S, id) => { const h = D.HEROES[id], lvl = D.crewLvl(S.lv), best = sim.heroBestKey(h), o = {}; D.STATS.forEach(k => { o[k] = Math.max(h.st[k] || 0, k === best ? D.HERO_BEST(lvl) : D.HERO_REST(lvl)); }); return o; };
sim.syncHeroes = S => { S.crew.forEach(c => { if (c.hero && D.HEROES[c.hero]) c.st = sim.heroSt(S, c.hero); }); };

// ---------------- 飛船數值 ----------------
sim.parts = S => D.SLOTS.map(s => S.ship[s]).concat(S.ship.wpn);
// 飛船優化＋寵物能力加總（寵物：同樣的能力只算一次）
sim.petFx = S => { const seen = {}, out = []; S.room.on.forEach(id => { const p = D.PETS[id]; if (!p) return; const k = JSON.stringify(p.fx); out.push({ id, on: !seen[k] }); seen[k] = 1; }); return out; };
sim.bonus = function (S) {
  const b = { st: {} }, add = fx => Object.entries(fx).forEach(([k, v]) => { if (k === 'st') b.st[v] = (b.st[v] || 0) + D.PET_ST; else b[k] = (b[k] || 0) + v; });
  D.PERKS.forEach(p => { if (S.perks[p.id]) add(p.fx); });
  sim.petFx(S).forEach(x => { if (x.on) add(D.PETS[x.id].fx); });
  return b;
};
sim.perkOpen = (S, p) => p.tier === 0 || D.PERKS.some(q => q.row === p.row && q.tier === p.tier - 1 && S.perks[q.id]);
sim.stats = function (S) {
  const P = id => D.PARTS[id] || {}, B = sim.bonus(S), bv = k => B[k] || 0;
  const hull = P(S.ship.hull), br = P(S.ship.bridge), eng = P(S.ship.engine), cg = P(S.ship.cargo);
  const all = sim.parts(S).map(P);
  const cap = sim.crewByRole(S, 'cap'), nav = sim.crewByRole(S, 'nav'), en = sim.crewByRole(S, 'eng'), wp = sim.crewByRole(S, 'wpn');
  const v = (c, k) => (c ? (c.st[k] || 0) + (B.st[k] || 0) : 0);   // 寵物：全體船員能力 +3
  const labSum = sim.cargoCrew(S).reduce((a, c) => a + v(c, 'lab'), 0);
  const sum = k => all.reduce((a, p) => a + (p[k] || 0), 0);
  // 容量：主船身＋貨倉（搬運加成）；其他零件佔用容量；船員不佔
  const total = Math.round(((hull.cap || 0) + (cg.cap || 0)) * (1 + labSum * 0.02 + v(cap, 'lab') * 0.006 + bv('capP') / 100));
  const used = all.reduce((a, p) => a + (p.slot === 'hull' || p.slot === 'cargo' ? 0 : p.w || 0), 0);
  // 艦長：四項能力都微幅影響；領航長：速度、閃避
  const speed = Math.round((40 + (eng.thrust || 0)) * (hull.spd || 1) * (1 + v(nav, 'pil') * 0.015 + v(cap, 'pil') * 0.004 + bv('spdP') / 100));
  const accB = (br.acc || 0) / 100 + v(wp, 'gun') * 0.012 + v(cap, 'gun') * 0.003 + bv('acc') / 100, rateB = v(wp, 'gun') * 0.01 + v(cap, 'gun') * 0.002 + bv('rate') / 100;
  const wpns = S.ship.wpn.map(id => Object.assign({ id }, D.PARTS[id]));
  const fire = wpns.reduce((a, w) => a + w.dmg / (w.cd / (1 + rateB)) * Math.min(0.98, w.acc + accB), 0);
  return {
    hp: Math.round((hull.hp || 1) * (1 + bv('hpP') / 100)), armor: sum('armor') + bv('armor'), total, used, free: total - used, speed,
    eva: Math.min(40, 3 + sum('eva') + v(nav, 'pil') * 0.45 + v(cap, 'pil') * 0.1 + bv('eva')),   // 第 10 輪：閃避整體降低（上限 60→40）
    accB, rateB, repair: v(en, 'eng') * 0.06 + v(cap, 'eng') * 0.015 + bv('repair'), cold: !!cg.cold,
    rock: Math.min(80, sum('rock') + bv('rock')), fire: Math.round(fire * (1 + bv('dmgP') / 100) * 10) / 10, wpns,
    dmgP: bv('dmgP'), stageAtk: bv('stageAtk'), cruiseDef: bv('cruiseDef'), loot: bv('loot'), reward: bv('reward'),
    seats: D.CRG_SEATS, range: wpns.reduce((a, w) => Math.max(a, w.range), 0),
  };
};
// 畫船用：外觀擷取（lookPart）蓋過實際裝備的零件外觀
sim.lookShip = S => { const o = Object.assign({}, S.ship); D.SLOTS.forEach(k => { const id = S.lookPart && S.lookPart[k]; if (id && sim.hasSkin(S, id) && D.PARTS[id] && D.PARTS[id].slot === k) o[k] = id; }); return o; };
sim.hasSkin = (S, id) => !!(S.skins[id] || D.START_PARTS.includes(id));
// 主角升級
sim.gainXP = function (S, n) {
  let up = 0; S.xp += n;
  while (S.lv < D.LV_MAX && S.xp >= D.LV_NEED(S.lv)) { S.xp -= D.LV_NEED(S.lv); S.lv++; S.pts += D.LV_PTS; up++; }
  if (S.lv >= D.LV_MAX) S.xp = 0;
  if (up) sim.syncHeroes(S);
  return up;
};
// 可不可以接這張單：回傳不符合的原因（陣列）
sim.check = function (S, m) {
  const st = sim.stats(S), bad = [];
  if (m.wt > st.free) bad.push(G.t('容量不足（剩 {a}，要 {b}）', { a: st.free, b: m.wt }));
  if (m.cold && !st.cold) bad.push(G.t('需要冷凍貨艙'));
  if (m.req) {
    if (m.req.spd && st.speed < m.req.spd) bad.push(G.t('速度不足（{a}/{b}）', { a: st.speed, b: m.req.spd }));
    if (m.req.fire && st.fire < m.req.fire) bad.push(G.t('武裝不足（{a}/{b}）', { a: st.fire, b: m.req.fire }));
  }
  if (S.hp <= 0) bad.push(G.t('船體需要修理'));
  return bad;
};

// ---------------- 聲望 ----------------
sim.addRep = function (S, fac, n) { if (!fac || S.rep[fac] == null) return 0; const o = S.rep[fac]; S.rep[fac] = clamp(Math.round(o + n), D.REP_MIN, D.REP_MAX); return S.rep[fac] - o; };
sim.repTier = r => (r >= 60 ? '盟友' : r >= 30 ? '信任' : r >= 10 ? '友好' : r > -10 ? '中立' : r > D.REP_BAN ? '冷淡' : '敵對');

// ---------------- 任務 ----------------
const HAZ_EASY = ['pirate', 'aster', 'chase', 'pirate', 'aster', 'alien'];
const HAZ_HARD = ['hole', 'alien', 'alien', 'storm', 'blockade', 'chase', 'pirate', 'aster', 'ghost', 'ghost'];
sim.genMission = function (S, fac, easy) {
  const here = S.station;
  const dests = D.STATIONS.filter(s => s.id !== here);
  const to = pick(dests).id, dist = D.dist(here, to);
  const maxD = Math.min(7, 4 + Math.floor(S.done / 3));
  const diff = ri(3, maxD);
  const stages = [];
  for (let i = 0; i < diff; i++) {
    const r = Math.random();
    const calm = diff < 6;   // 第 7 輪：困難以上沒有平穩航行
    if (calm && i === 0 && r < 0.5) { stages.push('cruise'); continue; }
    stages.push(calm && r < 0.22 ? 'cruise' : diff >= 5 && (r < 0.62 || !calm) ? pick(HAZ_HARD) : pick(HAZ_EASY));
  }
  const job = pick(D.CARGO[fac]), cargo = job[1];   // 第 9 輪：[任務名稱, 貨物]
  const wt = easy ? ri(4, Math.max(6, Math.min(30, sim.stats(S).free))) : ri(5, 10 + diff * 7 + S.done);
  const m = {
    id: 'm' + (S.nextId++), fac, title: job[0], to, cargo, wt, diff, stages, dist,
    cold: D.COLD.includes(cargo) ? 1 : 0,
    reward: Math.round((200 + diff * diff * 75 + wt * 16 + dist * 9) * rnd(0.95, 1.2) / 10) * 10,
  };
  const r = easy ? 1 : Math.random();
  if (r < 0.15) { m.req = { spd: 60 + diff * 12 }; m.reward = Math.round(m.reward * 1.3 / 10) * 10; m.tag = '急件'; }
  else if (r < 0.3) { m.req = { fire: 6 + diff * 4 }; m.reward = Math.round(m.reward * 1.3 / 10) * 10; m.tag = '武裝護航'; }
  return m;
};
sim.refreshMissions = function (S, force) {
  if (!force && S.missionsAt === S.station && S.missions.length) return;
  const st = D.ST[S.station];
  const ok = D.FACTIONS.filter(f => S.rep[f.id] > D.REP_BAN).map(f => f.id);
  const list = [];
  for (let i = 0; i < 5; i++) {
    const fac = st.fac && ok.includes(st.fac) && Math.random() < 0.45 ? st.fac : ok.length ? pick(ok) : null;
    if (fac) list.push(sim.genMission(S, fac, i < 2));
  }
  S.missions = list; S.missionsAt = S.station; S.missionsT = 0;
};
// 目前可接的劇情任務
sim.storyMission = function (S) {
  const sm = D.STORY[S.story];
  if (!sm || S.done < sm.need) return null;
  const to = sm.to === S.station ? 'k77' : sm.to;
  return { id: 'story' + S.story, story: S.story, fac: sm.fac, title: sm.title, to, cargo: sm.cargo, wt: sm.wt, diff: sm.diff, stages: sm.stages.slice(), dist: D.dist(S.station, to), cold: sm.cold || 0, reward: sm.reward, tag: '劇情' };
};

// ---------------- 跑船模擬 ----------------
// R.en.d＝敵人距離：正值在前方（右邊），負值在後方（追兵，左邊）
sim.startRun = function (S, m) {
  const st = sim.stats(S);
  const en = sim.crewByRole(S, 'eng');
  return { engSkill: en ? en.st.eng : 0, m, st, si: -1, pos: 0, hp: Math.min(S.hp, st.hp), t: 0, st_t: 0, en: null, rocks: [], shots: [], fx: [], cds: st.wpns.map(() => rnd(0, 0.4)), rockT: 1, log: [], result: null, dmgTaken: 0, kills: 0, loot: 0, evt: null, flash: 0 };
};
function enter(R) {
  R.si++; R.pos = 0; R.st_t = 0; R.en = null; R.rocks = []; R.evt = null;
  R.defBuff = R.si > 0 && R.m.stages[R.si - 1] === 'cruise' && R.st.cruiseDef > 0;   // 飛船優化「巡航整備」
  if (R.si >= R.m.stages.length) { R.result = 'win'; return; }
  const type = R.m.stages[R.si], k = D.ENEMY_SCALE(R.m.diff);
  const E = D.ENEMY[type];
  if (E) {
    const A = type === 'alien' ? pick(D.ALIENS) : null, hm = A ? A.hp : 1, dm = A ? A.dmg : 1;
    R.en = { type, sp: A && A.id, n: A ? A.n : E.n, hp: E.hp * k * hm, max: E.hp * k * hm, dmg: E.dmg * (0.7 + k * 0.3) * dm, cd: E.cd, acc: E.acc, range: E.range, eva: E.eva, spd: E.spd ? E.spd * (0.85 + k * 0.15) : 0, hold: E.hold || 0, loot: E.loot || 1, t: rnd(0.5, 1), alive: true };
    R.en.d = type === 'chase' ? -260 : type === 'alien' ? -330 : 1400;
    if (type === 'chase') R.en.spd = Math.max(R.en.spd, R.st.speed * rnd(0.85, 1.05));
    if (type === 'alien') R.en.spd = Math.max(R.st.speed * rnd(0.95, 1.15), 95 + R.m.diff * 8);   // 速度跟你差不多：慢船會被追上、快船甩得掉
  }
  if (type === 'hole') R.pull = 40 + R.m.diff * 15;
  if (type === 'cruise' && Math.random() < 0.55) R.evtAt = rnd(0.3, 0.7); else R.evtAt = -1;
  R.log.push({ t: R.t, k: D.STAGES[type].n });
}
const dmgAfterArmor = (d, armor) => Math.max(d * 0.25, d - armor);
// cont＝持續傷害（黑洞、離子風暴）：不閃紅、不每一格跳數字，累積到 3 點才跳一次
function hurt(R, d, why, cont) {
  if (R.defBuff) d *= 1 - R.st.cruiseDef / 100;
  R.hp -= d; R.dmgTaken += d;
  if (cont) { R.contAcc = (R.contAcc || 0) + d; if (R.contAcc >= 3) { R.fx.push({ k: 'num', x: 0, y: -40, v: '-' + Math.round(R.contAcc), t: 0, c: '#ff9db0' }); R.contAcc = 0; } }
  else { R.flash = 0.25; R.fx.push({ k: 'num', x: 0, y: -40, v: '-' + Math.round(d), t: 0, c: '#ff4d6d' }); }
  if (R.hp <= 0) { R.hp = 0; R.result = 'fail'; R.why = why; }
}
sim.step = function (R, dt) {
  if (R.result) return;
  if (R.si < 0) enter(R);
  if (R.result) return;
  R.t += dt; R.st_t += dt; R.flash = Math.max(0, R.flash - dt);
  const type = R.m.stages[R.si], st = R.st, en = R.en;
  let v = st.speed * D.SPEED_SCALE;
  // 黑洞：速度不夠會被拉住，還會被潮汐力撕扯
  if (type === 'hole') {
    const P = R.pull;
    if (st.speed >= P) v = st.speed - P * 0.45;
    else { v = Math.max(35, st.speed * 0.4); hurt(R, ((P - st.speed) * 0.03 + 0.4) * dt, '被黑洞撕碎了', 1); }
  }
  // 離子風暴：持續損傷，輪機長越強越少
  if (type === 'storm') {
    const red = Math.min(0.65, (sim.crewEng(R) || 0) * 0.035);
    hurt(R, (0.5 + R.m.diff * 0.3) * (1 - red) * dt, '被離子風暴燒穿了', 1);
    if (Math.random() < dt * 0.6) { R.fx.push({ k: 'bolt', x: rnd(-200, 400), t: 0 }); if (Math.random() < 0.35) hurt(R, (3 + R.m.diff) * (1 - red), '被離子風暴燒穿了'); }
  }
  // 敵人移動
  if (en && en.alive) {
    if (en.d > 0) en.d = Math.max(en.hold, en.d - 150 * dt);                 // 前方：慢慢逼近到自己的射程
    else en.d += (en.spd - st.speed) * dt;                                    // 後方追兵：比速度
    if (en.d < 0 && en.d < -1150) { en.alive = false; en.gone = 1; R.fx.push({ k: 'txt', v: G.t('成功甩掉了！'), t: 0, c: '#7cff4f' }); }
    if (en.d < 0 && en.d > -40) en.d = -40;
    // 敵人開火
    en.t -= dt;
    if (en.alive && Math.abs(en.d) <= en.range && en.t <= 0) {
      en.t = en.cd * rnd(0.85, 1.15);
      const hit = Math.random() < en.acc * (1 - st.eva / 100);
      R.shots.push({ en: 1, from: en.d, to: 0, t: 0, dur: type === 'alien' ? 0.18 : 0.35, hit, dmg: dmgAfterArmor(en.dmg, st.armor), kind: type === 'alien' ? 'claw' : 'laser' });
    }
  }
  // 隕石
  if (type === 'aster') {
    R.rockT -= dt;
    if (R.rockT <= 0) { R.rockT = Math.max(0.6, 1.6 - R.m.diff * 0.12) * rnd(0.6, 1.3); R.rocks.push({ d: 1250, y: rnd(-70, 70), r: rnd(10, 26), hp: 1, rot: rnd(0, 6) }); }
    R.rocks.forEach(r => {
      r.d -= (st.speed * 0.6 + 230) * dt; r.rot += dt;
      if (r.d <= 30 && !r.done) {
        r.done = 1;
        if (Math.random() < 0.45 * (1 - st.eva / 100)) { hurt(R, Math.max(1, (4 + R.m.diff * 1.6) * (1 - st.rock / 100) - st.armor * 0.4), '被隕石砸沉了'); R.fx.push({ k: 'boom', rk: 1, d: 30, y: r.y * 0.3, t: 0, s: 0.7 }); }
        else R.fx.push({ k: 'txt', v: G.t('閃過！'), t: 0, c: '#00f0ff' });
      }
    });
    R.rocks = R.rocks.filter(r => !r.done && r.hp > 0);
  }
  // 我方開火：每一門武器各自冷卻
  st.wpns.forEach((w, i) => {
    R.cds[i] -= dt;
    if (R.cds[i] > 0) return;
    let target = null;
    if (en && en.alive && Math.abs(en.d) <= w.range) target = 'en';
    else if (type === 'aster' && w.type !== 'missile') { const rk = R.rocks.find(r => r.d <= w.range && r.d > 60 && !r.aimed); if (rk) target = rk; }
    if (!target) return;
    R.cds[i] = w.cd / (1 + st.rateB) * rnd(0.92, 1.08);
    const acc = Math.min(0.98, w.acc + st.accB);
    if (target === 'en') {
      const hit = Math.random() < acc * (1 - en.eva / 100);
      const mul = (1 + (st.dmgP || 0) / 100) * (1 + (st.stageAtk || 0) / 100 * Math.max(0, R.si));   // 飛船優化：傷害、每過一階段 +N%
      R.shots.push({ wi: i, kind: w.type, from: 0, to: en.d, t: 0, dur: w.type === 'missile' ? 1.5 : w.type === 'main' ? 0.4 : 0.22, hit, dmg: w.dmg * mul });
    } else {
      target.aimed = 1;
      R.shots.push({ wi: i, kind: w.type, from: 0, to: target.d, ty: target.y, t: 0, dur: 0.2, rock: target, hit: Math.random() < acc });
    }
  });
  // 子彈飛行、命中結算
  R.shots.forEach(s => {
    s.t += dt;
    if (s.t < s.dur || s.done) return;
    s.done = 1;
    if (s.en) { if (s.hit) hurt(R, s.dmg, type === 'alien' ? '被異形撕裂了' : type === 'blockade' ? '被封鎖坦克擊沉了' : type === 'ghost' ? '被鬼盜船擊沉了' : '被海盜擊沉了'); else R.fx.push({ k: 'txt', v: G.t('閃避'), t: 0, c: '#00f0ff' }); return; }
    if (s.rock) { if (!s.hit) s.rock.aimed = 0; if (s.hit) { s.rock.hp = 0; R.fx.push({ k: 'boom', rk: 1, d: s.rock.d, y: s.rock.y, t: 0, s: 0.5 }); } return; }
    if (!en || !en.alive) return;
    if (s.hit) {
      en.hp -= s.dmg; R.fx.push({ k: 'num', d: en.d, y: -30, v: '-' + Math.round(s.dmg), t: 0, c: '#f5e663' }); R.fx.push({ k: 'boom', d: en.d, y: rnd(-15, 15), t: 0, s: 0.4 });
      if (en.hp <= 0) { en.alive = false; R.kills++; if (en.type === 'alien') { R.alienKills = (R.alienKills || 0) + 1; R.fx.push({ k: 'txt', v: G.t('打倒異形！艦長室會多一隻動物'), t: 0, life: 2.5, c: '#7cff4f' }); } const loot = Math.round((40 + R.m.diff * 30 * rnd(0.6, 1.4)) * (en.loot || 1) * (1 + (R.st.loot || 0) / 100)); R.loot += loot; R.fx.push({ k: 'boom', d: en.d, y: 0, t: 0, s: 1.6 }); R.fx.push({ k: 'txt', v: G.t('擊破！戰利品 +{n}', { n: loot }), t: 0, c: '#f5e663' }); }
    } else R.fx.push({ k: 'num', d: en.d, y: -30, v: 'MISS', t: 0, c: '#8890a8' });
  });
  R.shots = R.shots.filter(s => !s.done);
  R.fx.forEach(f => { f.t += dt; }); R.fx = R.fx.filter(f => f.t < (f.life || 1.4));
  // 航行中維修
  if (R.hp > 0 && R.hp < st.hp && st.repair) R.hp = Math.min(st.hp, R.hp + st.repair * dt);
  if (R.result) return;
  // 前進：前方有敵人擋路時，要打掉或撐過 30 秒（對方放棄）才能過
  const blocking = en && en.alive && en.d > 0;
  const cap = blocking ? D.STAGE_LEN * 0.85 : D.STAGE_LEN;
  R.pos = Math.min(cap, R.pos + v * dt);
  if (blocking && R.st_t > 30) { en.alive = false; en.gone = 1; R.fx.push({ k: 'txt', v: G.t('對方撤退了'), t: 0, c: '#8890a8' }); }
  if (type === 'cruise' && R.evtAt > 0 && R.pos / D.STAGE_LEN >= R.evtAt) { R.evtAt = -1; cruiseEvent(R); }
  if (R.pos >= D.STAGE_LEN && !(en && en.alive && en.d > 0)) enter(R);
};
sim.crewEng = R => R.engSkill || 0;
function cruiseEvent(R) {
  const e = pick(D.CRUISE_EVENTS);
  let n = 0;
  if (e.cr) { n = Math.round(ri(e.cr[0], e.cr[1]) * (1 + (R.st.loot || 0) / 100)); R.loot += n; }
  if (e.hp) { n = ri(e.hp[0], e.hp[1]); R.hp = Math.min(R.st.hp, R.hp + n); }
  R.evt = { t: e.t, n };
  R.fx.push({ k: 'txt', v: G.t(e.t, { n }), t: 0, life: 3.5, c: '#2fffd0' });
}
// 結算
sim.finish = function (S, R) {
  const m = R.m, out = { win: R.result === 'win', m, loot: R.loot, kills: R.kills, rep: {}, cr: 0, wage: 0 };
  S.stats.runs++; S.stats.kills += R.kills;
  out.wage = S.crew.filter(c => c.role !== 'none').reduce((a, c) => a + (c.wage || 0), 0);
  if (out.win) {
    out.reward = Math.round(m.reward * (1 + (R.st.reward || 0) / 100));
    out.cr = out.reward + R.loot - out.wage;
    out.gift = sim.roomGift(S);
    out.alienGifts = []; for (let i = 0; i < (R.alienKills || 0); i++) out.alienGifts.push(sim.roomGift(S, 1));   // 打死異形：追加動物
    S.cr += out.cr; S.stats.wins++; S.stats.earned += out.cr;
    S.hp = Math.max(1, Math.round(R.hp));
    S.station = m.to;
    if (m.story == null) {
      S.done++;
      out.rep[m.fac] = sim.addRep(S, m.fac, m.diff * 2);
      D.FAC[m.fac].rival.forEach(r => { out.rep[r] = sim.addRep(S, r, -Math.ceil(m.diff * 0.8)); });
      sim.bump(S, m.fac, 0.02 + m.diff * 0.006);
    } else {
      const sm = D.STORY[m.story];
      out.story = m.story; S.story = m.story + 1; S.done++;
      out.rep[m.fac] = sim.addRep(S, m.fac, 10);
      Object.entries(sm.fx.stock || {}).forEach(([f, p]) => sim.bump(S, f, p));
      Object.entries(sm.fx.rep || {}).forEach(([f, n]) => { out.rep[f] = (out.rep[f] || 0) + sim.addRep(S, f, n); });
    }
    S.missions = S.missions.filter(x => x.id !== m.id);
    S.missionsAt = '';   // 到了新星港，任務板重抽
  } else {
    S.stats.fails++;
    const tow = Math.round(m.reward * D.FAIL_TOW);
    out.cr = -Math.min(S.cr, tow + out.wage); S.cr += out.cr;
    S.hp = Math.max(1, Math.round(R.st.hp * 0.1));
    out.rep[m.fac] = sim.addRep(S, m.fac, -5);
    S.missions = S.missions.filter(x => x.id !== m.id);
    out.why = R.why;
  }
  out.xp = out.win ? 30 + m.diff * 15 + R.kills * 6 : 10 + m.diff * 3;
  out.lvUp = sim.gainXP(S, out.xp);
  return out;
};

// ---------------- 艦長室：任務完成隨機給一隻寵物或一件佈置品（不重複；全收集完改給星幣）----------------
// 第 9 輪：佈置品拿掉，只給寵物；機率 D.PET_CHANCE（打倒異形必給）；全部收集完改給星幣
sim.roomGift = function (S, petFirst) {
  const pets = Object.keys(D.PETS).filter(id => !S.room.pets[id]);
  if (!pets.length) { S.cr += D.ROOM_DONE_CR; return { k: 'cr', n: D.ROOM_DONE_CR }; }
  if (!petFirst && Math.random() > D.PET_CHANCE) return null;
  const id = pick(pets); S.room.pets[id] = 1;
  if (S.room.on.length < D.PET_ON) S.room.on.push(id);   // 船上還有空位就直接帶上船
  return { k: 'pet', id };
};
sim.petRate = S => S.room.on.reduce((a, id) => a + ((D.PETS[id] || {}).inc || 0), 0);   // 每分鐘（只有離線時賺）

// ---------------- 修理、移動 ----------------
sim.repairCost = S => Math.ceil((sim.stats(S).hp - S.hp) * D.REPAIR_PER_HP);
sim.travelCost = (S, to) => D.dist(S.station, to) * D.FUEL_PER_DIST;

// ---------------- 交易所 ----------------
sim.bump = function (S, fac, p) { if (!S.price[fac]) return; S.price[fac] = Math.max(1, Math.round(S.price[fac] * (1 + p) * 100) / 100); pushHist(S, fac); };
function pushHist(S, f) { const h = S.hist[f]; h.push(S.price[f]); if (h.length > 80) h.splice(0, h.length - 80); }
sim.stockTick = function (S) {
  D.FACTIONS.forEach(f => {
    const base = D.STOCK0[f.id], p = S.price[f.id];
    const drift = Math.log(base / p) * 0.01 + (S.rep[f.id] || 0) * 0.00005;
    const g = (Math.random() + Math.random() + Math.random() - 1.5) * 0.035;
    S.price[f.id] = Math.max(1, Math.round(p * Math.exp(drift + g) * 100) / 100);
    pushHist(S, f.id);
  });
};
sim.buyStock = function (S, f, n) { const c = Math.ceil(S.price[f] * n); if (n <= 0 || S.cr < c) return false; S.cr -= c; S.stkCost[f] = (S.stkCost[f] || 0) + c; S.stk[f] += n; return true; };
sim.sellStock = function (S, f, n) { n = Math.min(n, S.stk[f]); if (n <= 0) return 0; const g = Math.floor(S.price[f] * n); S.stkCost[f] = S.stkCost[f] * (1 - n / S.stk[f]); S.stk[f] -= n; S.cr += g; return g; };

// ---------------- 艦隊（掛機收入）----------------
sim.fleetRate = S => D.FLEET.reduce((a, f) => a + (S.fleet[f.id] || 0) * f.inc, 0) / 60;   // 每秒
sim.fleetCost = (S, f) => Math.round(f.cost * Math.pow(1.35, S.fleet[f.id] || 0));
sim.idle = function (S, sec) {
  const r = sim.fleetRate(S); if (!r) return 0;
  S.fleetAcc += r * sec;
  const n = Math.floor(S.fleetAcc); S.fleetAcc -= n; S.cr += n; S.stats.earned += n;
  return n;
};
sim.offline = function (S) {
  const sec = Math.min(D.OFFLINE_MAX_H * 3600, Math.max(0, (Date.now() - (S.last || Date.now())) / 1000));
  S.last = Date.now();
  if (sec <= 60) return { fleet: 0, pet: 0 };
  const pet = Math.floor(sim.petRate(S) * sec / 60); S.cr += pet; S.stats.earned += pet;   // 寵物的特殊技能：離線打工
  return { fleet: sim.idle(S, sec), pet };
};
})();
