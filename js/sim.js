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
    own: {}, ship: { hull: 'h_old', bridge: 'b_cab', bow: 'w_blunt', engine: 'e_ion', cargo: 'c_small', wpn: ['g_pulse', 'm_rail', 's_swarm'] },   // 第 18 輪：開場多送最基本的主炮、飛彈
    look: Object.assign({}, D.START_LOOK), crew: [], rep: {}, stk: {}, stkCost: {}, price: {}, hist: {},
    fleet: {}, fleetAcc: 0, done: 0, story: 0, newsSeen: 0, choice: null, spots: {}, heroes: {},
    missions: [], missionsAt: '', missionsT: 0, bar: [], barAt: '', barT: 0,
    stats: { runs: 0, wins: 0, fails: 0, earned: 0, kills: 0 }, last: Date.now(),
    lv: 1, xp: 0, pts: 0, created: 0, skins: {}, lookPart: {}, hwOwn: {}, hairV: 7,
    perks: {}, room: { pets: {}, on: [], skin: 'cyber', cp: {} }, col: { ast: [], cur: 0, bag: {}, bp: {}, rs: null }, facDone: {}, fbDone: {}, nw: {}, nwp: {}, freeRepAt: 0, drones: {},   // nw：紅點提示（crew 新船員／yard 新裝備／room 新寵物）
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
  const pre11 = S.facDone === undefined;   // 第 11 輪以前的存檔
  const base = sim.newGame();
  for (const k in base) if (S[k] === undefined) S[k] = base[k];
  D.FACTIONS.forEach(f => { if (S.rep[f.id] == null) S.rep[f.id] = 0; if (!S.price[f.id]) S.price[f.id] = D.STOCK0[f.id]; if (!S.hist[f.id]) S.hist[f.id] = [S.price[f.id]]; if (S.stk[f.id] == null) S.stk[f.id] = 0; });
  sim.migrate(S, oldHair, pre11);
  return S;
};
// 第 5 輪：舊存檔升級（容量制、四項能力、三款開場船身、紙娃娃）
sim.migrate = function (S, oldHair, pre11) {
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
  S.ship.wpn = S.ship.wpn.filter((id, i, a) => (D.PARTS[id] || {}).type && a.indexOf(id) === i).slice(0, D.WPN_SLOTS);   // 第 14 輪：總共 11 格
  // 第 14 輪：外觀還是舊預設色的 → 改成美術圖原色；職業能力值全部 12（保留自己加的點數）
  if (!S.job14) { if (S.look.hull === '#3f5f5c') S.look.hull = ''; if (S.look.trim === '#ff4d5a') S.look.trim = ''; if (S.look.glow === '#2fe6ff') S.look.glow = ''; }   // 第 38 輪：只對第 14 輪以前的存檔做一次（以前每次讀檔都跑，選紅色霓虹邊線／青色引擎光會被洗掉）
  const me = S.crew[0], OLDJ = { artist: [7, 7, 7, 7], pet: [5, 5, 4, 12], fund: [12, 5, 4, 5], necro: [5, 4, 12, 5], templar: [4, 12, 5, 5] };
  if (me && me.me && !S.job14 && OLDJ[me.job]) { D.STATS.forEach((k, i) => { me.st[k] = 12 + Math.max(0, (me.st[k] || 0) - OLDJ[me.job][i]); }); } S.job14 = 1;
  if (!S.look.pc) S.look.pc = {};
  if (!S.room) S.room = { pets: {}, on: [], skin: 'cyber' };
  // 第 9 輪：艦長室拿掉佈置品（擁有的佈置品每件折 1,500 星幣），只留寵物；寵物最多帶 5 隻上船
  if (S.room.decor) { const n = Object.keys(S.room.decor).length; if (n) { S.cr += n * D.DECOR_REFUND; S.decorRefund = n * D.DECOR_REFUND; } delete S.room.decor; delete S.room.placed; }
  if (!S.room.cp) S.room.cp = {};
  Object.values(S.room.cp).forEach(c => { if (D.PET_SK_OLD[c.sk]) c.sk = D.PET_SK_OLD[c.sk]; });   // 第 19 輪：寵物不再加船員能力
  // 第 19 輪：運輸艦隊改成星球殖民，買過的艦隊照原價折現
  if (S.fleet && Object.keys(S.fleet).length) { let n = 0; D.FLEET.forEach(f => { for (let i = 0; i < (S.fleet[f.id] || 0); i++) n += Math.round(f.cost * Math.pow(1.35, i)); }); if (n) { S.cr += n; S.fleetRefund = n; } S.fleet = {}; S.fleetAcc = 0; }
  if (!S.col || !S.col.ast) S.col = { ast: [], cur: 0, bag: {}, bp: {}, rs: null };
  // 第 20 輪：殖民地只剩一顆小行星（Eden-3）。舊存檔買過的其他小行星：建築搬進 Eden-3，放不下的建築和多買的小行星退費
  if (S.col.ast.some(a => !D.ASTEROIDS.find(x => x.id === a.id)) || S.col.ast.length > D.ASTEROIDS.length) {
    const A0 = D.ASTEROIDS[0], keep = S.col.ast.find(a => a.id === A0.id) || S.col.ast[0];
    const lots = Array(A0.lots).fill(null); keep.lots.forEach((l, i) => { if (l && i < A0.lots) lots[i] = l; });
    let n = 0;
    S.col.ast.forEach(a => {
      if (a === keep) return;
      n += D.AST_OLD[a.id] || 0;   // 被併掉的小行星退原價（沒買 Eden-3 的話，第一顆直接升級成 Eden-3，不退）
      a.lots.forEach(l => { if (!l) return; const j = lots.indexOf(null); if (j >= 0) lots[j] = l; else n += D.BLD[l.b].cost; });
    });
    keep.id = A0.id; keep.lots = lots; S.col.ast = [keep]; S.col.cur = 0;
    if (n) { S.cr += n; S.astRefund = n; }
  }
  // 第 27 輪：自動農莊只能一座。多的農莊：存著的星幣直接收成，建造費＋升級費退還（留等級最高的那座）
  if (!S.drones) S.drones = {}; sim.droneFix(S);
  { const fs = []; S.col.ast.forEach(A => A.lots.forEach((L, i) => { if (L && L.b === 'farm') fs.push([A, i, L]); }));
    if (fs.length > 1) { fs.sort((a, b) => b[2].lv - a[2].lv); let n = 0; fs.slice(1).forEach(([A, i, L]) => { n += sim.farmAmt(L) + D.BLD.farm.cost; for (let l = 1; l < L.lv; l++) n += D.FARM_UP(l); A.lots[i] = null; }); S.cr += n; S.farmRefund = n; } }
  // 第 21 輪：星際交易所改成殖民地建築。還沒蓋交易所的舊存檔，手上的股票照現價賣掉換星幣
  if (!S.r21) { if (!sim.hasBld(S, 'exch')) { let n = 0; D.FACTIONS.forEach(f => { if (S.stk[f.id] > 0) n += sim.sellStock(S, f.id, S.stk[f.id]); }); if (n) S.stkRefund = n; } S.r21 = 1; }
  if (!S.room.on) S.room.on = Object.keys(S.room.pets).slice(0, D.PET_ON);
  S.room.on = S.room.on.filter(id => S.room.pets[id] && sim.pet(S, id)).slice(0, D.PET_ON);
  // 第 11 輪：陣營運送次數（舊存檔用聲望估算）、主線獎勵武器補發、劇情船員
  if (pre11) D.FACTIONS.forEach(f => { S.facDone[f.id] = Math.max(0, Math.min(D.FBOSS_NEED, Math.floor((S.rep[f.id] || 0) / 8))); });
  if (S.choice) S.choice = null;   // 三選一結局取消
  D.STORY_WPN.slice(0, Math.min(S.story, D.STORY_WPN.length)).forEach(id => { S.own[id] = 1; });
  D.STORY.slice(0, S.story).forEach(sm => { if (sm.hero) sim.hero(S, sm.hero); });
  if (!S.room.skin) S.room.skin = 'cyber';
  // 第 7 輪：刪掉「普通旁分」（8），後面兩種往前移
  sim.syncHeroes(S);   // 第 8 輪：特殊船員能力照艦長等級重算（珊瑚改成搬運專長）
  if (oldHair) { const fix = c => { const L = c.look; if (!L) return; if (L.hs === 8) L.hs = 5; else if (L.hs === 9) L.hs = 8; else if (L.hs === 10) L.hs = 9; }; S.crew.forEach(fix); (S.bar || []).forEach(fix); S.hairV = 7; }
};
// 第 18 輪：新拿到的零件（改造飛船的分類按鈕亮紅點，看過那個分類就清掉）
sim.newPart = (S, id) => { S.nwp = S.nwp || {}; S.nwp[id] = 1; S.nw.yard = 1; };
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
  S.crew.push(c); sim.syncHeroes(S); S.nw.crew = 1;
  return c;
};
// ★特殊船員跟著艦長等級成長（照應徵者的能力模式）
sim.heroBestKey = h => D.STATS.reduce((a, k) => (h.st[k] > h.st[a] ? k : a), D.STATS[0]);
// 第 11 輪：h.best＝雙專長（V：工程＋搬運），專長再 +5
sim.heroSt = (S, id) => { const h = D.HEROES[id], lvl = D.crewLvl(S.lv), best = sim.heroBestKey(h), o = {}; D.STATS.forEach(k => { o[k] = Math.max(h.st[k] || 0, h.best ? (h.best.includes(k) ? D.HERO_BEST(lvl) + 5 : D.HERO_REST(lvl)) : k === best ? D.HERO_BEST(lvl) : D.HERO_REST(lvl)); }); return o; };
sim.syncHeroes = S => { S.crew.forEach(c => { const h = c.hero && D.HEROES[c.hero]; if (!h) return; c.st = sim.heroSt(S, c.hero); c.n = h.n; c.look = Object.assign({}, h.look, { hw: (c.look || {}).hw || '' }); }); };   // 第 12 輪：名字、外觀跟著資料改（Mario、多惠）

// ---------------- 飛船數值 ----------------
sim.parts = S => D.SLOTS.map(s => S.ship[s]).concat(S.ship.wpn);
// 飛船優化＋寵物能力加總（寵物：同樣的能力只算一次）
// 第 11 輪：自選寵物（陣營 Boss 獎勵）存在 S.room.cp[id]＝{ sp 外型, sk 技能 }
sim.pet = (S, id) => {
  if (D.PETS[id]) { const k = S.room && S.room.psk && S.room.psk[id]; if (!k || k === D.PET_SK_OF[id]) return D.PETS[id]; const sk = D.PET_SKILLS.find(x => x.id === k); return sk ? Object.assign({}, D.PETS[id], { fx: sk.fx, d: sk.d, sw: 1 }) : D.PETS[id]; }   /* 第 34 輪：寵物訓練所換過能力 */
  const c = S.room && S.room.cp && S.room.cp[id]; if (!c) return null;
  const b = D.PETS[c.sp] || D.PETS.cat, sk = D.PET_SKILLS.find(x => x.id === c.sk) || D.PET_SKILLS[0];
  return { n: b.n, star: 1, fx: sk.fx, d: sk.d, inc: D.PET_BOSS_INC, fly: b.fly, sp: c.sp };
};
sim.petSp = (S, id) => (S.room.cp && S.room.cp[id] ? S.room.cp[id].sp : id);   // 畫圖用的外型
sim.addBossPet = (S, sp, sk) => { const id = 'x' + (S.nextId++); S.room.cp[id] = { sp, sk }; S.room.pets[id] = 1; S.nw.room = 1; if (S.room.on.length < D.PET_ON) S.room.on.push(id); return id; };
sim.petFx = S => { const seen = {}, out = []; S.room.on.forEach(id => { const p = sim.pet(S, id); if (!p) return; const k = JSON.stringify(p.fx); out.push({ id, on: !seen[k] }); seen[k] = 1; }); return out; };
sim.bonus = function (S) {
  const b = { st: {} }, add = fx => Object.entries(fx).forEach(([k, v]) => { if (k === 'st') b.st[v] = (b.st[v] || 0) + (fx.stN || D.PET_ST); else if (k !== 'stN') b[k] = (b[k] || 0) + v; });
  D.PERKS.forEach(p => { if (S.perks[p.id]) add(p.fx); });
  Object.keys(D.DRONES).forEach(id => { if (sim.droneOn(S, id)) add(D.DRONES[id].fx); });   // 第 27 輪：無人機（第 28 輪：要裝上才有效）
  sim.petFx(S).forEach(x => { if (x.on) add(sim.pet(S, x.id).fx); });
  Object.values(sim.starFx(S)).forEach(add);   // 第 31 輪：星辰系列
  return b;
};
// 第 31 輪：星辰系列的實際加成（跟著收藏／裝備數量變）。回傳 { perkId: fx }，只有開啟的星盤才有
sim.starFx = function (S) {
  const o = {}, P = S.perks || {}, own = sl => Object.keys(S.own).filter(id => S.own[id] && D.PARTS[id] && D.PARTS[id].slot === sl).length;
  if (P.st_hoard) o.st_hoard = { capF: 5 * own('hull'), eva: own('bridge'), spdF: 3 * own('engine'), reward: own('bow'), rngAll: 10 * own('cargo') };
  if (P.st_volley) { const n = { missile: 0, main: 0, gun: 0 }; S.ship.wpn.forEach(id => { const w = D.PARTS[id]; if (w && n[w.type] != null) n[w.type]++; }); o.st_volley = { vMis: n.missile, vMain: n.main, vGun: n.gun }; }
  if (P.st_face) o.st_face = { hpP: Object.keys(D.HW).filter(k => S.hwOwn[k]).length };
  if (P.st_zoo) { const n = ((S.room && S.room.on) || []).filter(id => sim.pet(S, id)).length; o.st_zoo = { bossDef: n, bossCrit: n }; }
  if (P.st_rave) o.st_rave = { lowRep: Object.keys(D.DRONES).filter(id => sim.droneOn(S, id)).length };
  // 第 47 輪：極限
  if (P.ex_gym) { const hull = D.PARTS[S.ship.hull] || {}, cg = D.PARTS[S.ship.cargo] || {}, lab = sim.cargoCrew(S).reduce((a, c) => a + ((c.st || {}).lab || 0), 0); o.ex_gym = { hpF: Math.round(((hull.cap || 0) + (cg.cap || 0)) * lab * 0.02) }; }
  if (P.ex_carrier) { const n = Object.keys(D.DRONES).filter(id => (S.drones || {})[id]).length; o.ex_carrier = { dmgP: 2 * n, spdF: 5 * n, hpF: 10 * n }; }
  if (P.ex_ot) { const n = D.ROLES.filter(r => sim.crewByRole(S, r)).length + Math.min(D.CRG_SEATS, sim.cargoCrew(S).length); o.ex_ot = { armor: n }; }
  if (P.ex_face) { const n = Object.keys(S.skins || {}).filter(k => S.skins[k]).length; o.ex_face = { spdF: n, hpF: n, capF: n }; }
  if (P.ex_zodiac) { const n = Object.keys(P).filter(k => P[k]).length; o.ex_zodiac = { repair: Math.round(n * 0.2 * 10) / 10 }; }
  return o;
};
sim.perkOpen = (S, p) => p.tier === 0 || D.PERKS.some(q => q.row === p.row && q.tier === p.tier - 1 && S.perks[q.id]);
sim.stats = function (S) {
  const P = id => D.PARTS[id] || {}, B = sim.bonus(S), bv = k => B[k] || 0;
  const hull = P(S.ship.hull), br = P(S.ship.bridge), eng = P(S.ship.engine), cg = P(S.ship.cargo);
  const all = sim.parts(S).map(P);
  const cap = sim.crewByRole(S, 'cap'), nav = sim.crewByRole(S, 'nav'), en = sim.crewByRole(S, 'eng'), wp = sim.crewByRole(S, 'wpn');
  const v = (c, k) => (c ? (c.st[k] || 0) + (B.st[k] || 0) : 0);   // 寵物：全體船員能力 +3
  const job = (D.JOBS.find(j => j.id === (S.crew[0] || {}).job) || {}).fx || {}, wd = job.wd || {};   // 第 14 輪：職業加成
  const labSum = sim.cargoCrew(S).reduce((a, c) => a + v(c, 'lab'), 0);
  const sum = k => all.reduce((a, p) => a + (p[k] || 0), 0);
  // 容量：主船身＋貨倉（搬運加成）；其他零件佔用容量；船員不佔
  const RL = sim.relicOn(S);   /* 第 34 輪：古代遺跡科技 */
  const total = Math.round((Math.round(((hull.cap || 0) + (RL.F ? 0 : cg.cap || 0)) * (1 + labSum * 0.02 + v(cap, 'lab') * 0.006 + bv('capP') / 100)) + bv('capF')) * (RL.J ? 0.7 : 1) * (RL.H ? 0.8 : 1) * (RL.D ? 0.4 : 1));   /* 第 44 輪：碎片 D 容量 -60% */   /* 第 40 輪：碎片 J 容量 -30%；第 41 輪：碎片 H 容量 -20% */   // 第 31 輪：囤貓症（船體）
  const used = all.reduce((a, p) => a + (p.slot === 'hull' || p.slot === 'cargo' ? 0 : p.w || 0), 0);
  // 艦長：四項能力都微幅影響；領航長：速度、閃避
  const wty = [...new Set(S.ship.wpn.map(id => P(id).type))], only = ty => wty.length === 1 && wty[0] === ty, oI = RL.I && only('gun');   /* 第 39 輪：碎片 I 只裝副炮（無人機副炮不算）；第 40 輪：H、J 改成無條件 */
  const speed00 = (RL.F ? cg.cap || 0 : 0) + Math.round((40 + (RL.E ? 0 : eng.thrust || 0)) * (hull.spd || 1) * (1 + v(nav, 'pil') * 0.015 + v(cap, 'pil') * 0.004 + bv('spdP') / 100 + (job.spdP || 0) / 100)) + bv('spdF');   /* 第 41 輪：專業遛狗師 速度 +15% */   // 第 31 輪：囤貓症（引擎）
  const speed0 = Math.round(speed00 * Math.max(0.1, 1 + sum('spdK')) * (RL.H ? 0.8 : 1) * (RL.J ? 1.07 : 1) * (RL.D ? 0.5 : 1));   /* 第 44 輪：碎片 D 速度 -50% */   /* 第 40 輪：碎片 H 速度 -20%、J 速度 +7% */
  const accB = (br.acc || 0) / 100 + v(wp, 'gun') * 0.012 + v(cap, 'gun') * 0.003 + bv('acc') / 100 + (job.acc || 0) / 100, rateB = v(wp, 'gun') * 0.01 + v(cap, 'gun') * 0.002 + bv('rate') / 100;
  const wpns = S.ship.wpn.map(id => Object.assign({ id }, D.PARTS[id]));
  sim.dronesOn(S).forEach(id => { const g = D.DRONES[id].gun; if (g) wpns.push(Object.assign({ id: g, drone: 1 }, D.PARTS[g])); });   /* 第 47 輪：攻擊無人機、夜鶯各多一門副炮 */   // 第 27 輪：攻擊無人機多一門最弱的副炮
  wpns.forEach(w => { w.range += w.type === 'main' ? bv('mainRange') + bv('rngMain') : w.type === 'missile' ? bv('rngMis') : bv('rngGun'); w.rate = w.type === 'missile' ? (bv('misRate') + (job.mrate || 0)) / 100 : 0; });   // 第 25 輪寵物、第 27 輪無人機射程、對沖基金飛彈射速   // 第 25 輪：天使海馬（主炮射程）、星辰貓頭鷹（飛彈射速）
  wpns.forEach(w => { w.jobDmg = (wd[w.type] || 0) / 100; });
  /* 第 31 輪：囤貓症（貨倉）全武器射程；全彈發射：同類型武器數量 N（無人機的機砲不算數量，但一樣吃加成） */
  wpns.forEach(w => { w.range += bv('rngAll'); const n = w.type === 'missile' ? bv('vMis') : w.type === 'main' ? bv('vMain') : bv('vGun'); if (!n) return; w.jobDmg += (w.type === 'missile' ? 2 : 1) * n / 100; if (w.type === 'missile') w.rate += n * 0.05;   /* 第 41 輪：飛彈每個 攻速 +5%、傷害 +2% */ else if (w.type === 'main') w.acc += n * 0.02; else w.range += n * 5; });
  if (RL.H) wpns.forEach(w => { if (w.type === 'missile') w.jobDmg += 0.4; });   /* 第 41 輪：碎片 H 飛彈傷害 +40% */
  if (RL.J) wpns.forEach(w => { if (w.type === 'main') { w.jobDmg += 0.12; w.acc += 0.1; } });   /* 第 40 輪：碎片 J 主炮傷害 +12%、命中 +10% */
  if (RL.A) wpns.forEach(w => { w.range = Math.round(w.range * 1.5); });   /* 第 39 輪：碎片 A 改成 +50%（加完其他射程後） */
  const dmgX = RL.D ? 2 : 1;
  const speedCut = RL.C ? Math.round(speed0 * 0.5) : 0, speed = speed0 - speedCut;   /* 第 39 輪：碎片 C 速度 50% 轉 HP */
  const fire = wpns.reduce((a, w) => a + w.dmg * (1 + w.jobDmg) / (w.cd / (1 + rateB + w.rate)) * Math.min(0.98, w.acc + accB), 0);
  return {
    hp: Math.round(((hull.hp || 1) + sum('hpF') + bv('hpF') + (RL.E ? eng.thrust || 0 : 0)) * (1 + bv('hpP') / 100 + (oI ? 0.2 : 0)) * (RL.D ? 0.2 : 1)) + speedCut, armor: RL.D ? 0 : sum('armor') + bv('armor') + (oI ? 5 : 0), dmgX, acidB: !!RL.B, nite: sim.droneOn(S, 'nite'), pal: bv('palHeal') > 0, total, used, free: total - used, speed, lowRepG: RL.G ? 2 : 0,
    eva: Math.min(25, 2 + sum('eva') + v(nav, 'pil') * 0.3 + v(cap, 'pil') * 0.06 + bv('eva')),   // 第 12 輪：閃避再降（基礎 3→2、領航長 ×0.45→×0.3、上限 40→25）
    accB, rateB, repair: (v(en, 'eng') * 0.06 + v(cap, 'eng') * 0.015 + bv('repair') + sum('repr') + (oI ? 1 : 0)) * (RL.D ? 0.4 : 1), cold: !!cg.cold,
    rock: Math.min(80, sum('rock') + bv('rock')), fire: Math.round(fire * (1 + bv('dmgP') / 100) * dmgX * 10) / 10, wpns,
    dmgP: bv('dmgP'), lowDef: bv('lowDef'), lowDef15: bv('lowDef15'), lowRep: bv('lowRep'), bossDef: bv('bossDef'), bossCrit: bv('bossCrit'), stageAtk: bv('stageAtk'), cruiseDef: bv('cruiseDef'), loot: bv('loot'), reward: bv('reward') + (job.reward || 0),
    seats: D.CRG_SEATS, range: wpns.reduce((a, w) => Math.max(a, w.range), 0),
  };
};
// 畫船用：外觀擷取（lookPart）蓋過實際裝備的零件外觀
sim.lookShip = S => { const o = Object.assign({}, S.ship, { drones: Object.fromEntries(sim.dronesOn(S).map(id => [id, 1])) }); D.SLOTS.forEach(k => { const id = S.lookPart && S.lookPart[k]; if (id && sim.hasSkin(S, id) && D.PARTS[id] && D.PARTS[id].slot === k) o[k] = id; }); return o; };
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
const HAZ_EASY = ['pirate', 'aster', 'chase', 'pirate', 'aster', 'alien', 'kite', 'heavy'];   /* 第 50 輪：加新海盜 */
const HAZ_HARD = ['hole', 'alien', 'alien', 'storm', 'blockade', 'chase', 'pirate', 'aster', 'ghost', 'ghost', 'siege', 'siege', 'kite', 'heavy'];   // 第 11 輪：加包圍戰
sim.genMission = function (S, fac, easy, beg) {
  const here = S.station;
  const dests = D.STATIONS.filter(s => s.id !== here);
  const to = pick(dests).id, dist = D.dist(here, to);
  const maxD = Math.min(7, 4 + Math.floor(S.done / 3));
  const diff = beg ? 3 : ri(3, maxD);   // 第 19 輪：新手期（成功 10 次前）一律「簡單」
  const stages = [];
  for (let i = 0; i < diff; i++) {
    const r = Math.random();
    const calm = diff < 5 && !stages.includes('cruise');   // 第 15 輪：平穩航行最多一次；中等（難度 5）以上沒有
    if (calm && i === 0 && r < 0.5) { stages.push('cruise'); continue; }
    stages.push(calm && r < 0.22 ? 'cruise' : diff >= 5 && (r < 0.62 || diff >= 6) ? pick(HAZ_HARD) : pick(HAZ_EASY));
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
    const beg = S.stats.wins < D.EASY_WINS;
    if (fac) list.push(sim.genMission(S, fac, beg || i < 2, beg));
  }
  S.missions = list; S.missionsAt = S.station; S.missionsT = 0;
};
// 目前可接的劇情任務（第 11 輪：org＝不屬於集團的委託人、toN＝劇情目的地）
sim.storyMission = function (S) {
  const sm = D.STORY[S.story];
  if (!sm || S.done < sm.need) return null;
  const to = sm.toN ? sm.to : sm.to === S.station ? 'k77' : sm.to;
  return { id: 'story' + S.story, story: S.story, fac: sm.fac, org: sm.org, toN: sm.toN, aliens: sm.aliens, title: sm.title, to, cargo: sm.cargo, wt: sm.wt, diff: sm.diff, stages: sim.calmRule(sm.stages, sm.diff), dist: sm.dist || D.dist(S.station, to), cold: sm.cold || 0, reward: sm.reward * D.STORY_REWARD_K, tag: '劇情' };   /* 第 50 輪：主線獎金 ×2 */
};
// 第 15 輪：平穩航行最多一次、中等以上沒有（劇情任務也套用）
sim.calmRule = (st, diff) => { let seen = false; const o = st.filter(s => { if (s !== 'cruise') return true; if (diff >= 5 || seen) return false; seen = true; return true; }); return o.length ? o : ['pirate']; };
// 第 11 輪：陣營 Boss 任務（幫該陣營運送 3 趟後出現，打倒之前一直在列表上，在哪個星港都一樣）
sim.bossMissions = S => D.FACTIONS.filter(f => D.FBOSS[f.id] && !S.fbDone[f.id] && (S.facDone[f.id] || 0) >= D.FBOSS_NEED).map(f => {
  const fb = D.FBOSS[f.id];
  return { id: 'fb_' + f.id, fboss: f.id, fac: f.id, title: fb.title, to: S.station, toN: '就地出擊', cargo: '', wt: 0, diff: 7, stages: ['b_' + fb.boss], dist: 0, reward: fb.reward, req: fb.req, tag: 'Boss' };
});
sim.isBossy = m => !!(m.fboss || m.stages.some(s => s.startsWith('b_')));

// ---------------- 跑船模擬 ----------------
// 敵人 e.d＝距離：正值在前方（右邊／手機右上），負值在後方（追兵，左邊／手機左下）
// 第 11 輪：R.ens 可以同時有好幾個敵人（包圍戰＝前後各一）；R.en＝第一個（相容舊程式）
sim.startRun = function (S, m) {
  const st = sim.stats(S);
  const en = sim.crewByRole(S, 'eng');
  return { engSkill: en ? en.st.eng : 0, story: S.story, m, st, si: -1, pos: 0, len: D.STAGE_LEN, hp: Math.min(S.hp, st.hp), t: 0, st_t: 0, ens: [], en: null, rocks: [], shots: [], fx: [], cds: st.wpns.map(() => rnd(0, 0.4)), rockT: 1, log: [], result: null, dmgTaken: 0, kills: 0, loot: 0, evt: null, flash: 0, vault: sim.hasBld(S, 'vault'), mats: {} };
};
// 一般敵人：front＝出現在前方（攔截）還是後方（追兵）；mul＝強度倍率（包圍戰兩隻各弱一點）
function mkEnemy(R, type, front, mul) {
  const ks = D.ENEMY_SCALE(R.m.diff), E = D.ENEMY[type];
  let A = null;
  if (type === 'alien') {
    const pool = R.m.aliens ? D.ALIENS.filter(a => R.m.aliens.includes(a.id)) : D.ALIENS.filter(a => !a.lock || (R.story || 0) >= a.lock);
    A = pick(pool.length ? pool : D.ALIENS);
  }
  const hm = A ? A.hp : 1, dm = A ? A.dmg : 1;
  const e = { type, sp: A && A.id, n: A ? A.n : E.n, hp: E.hp * ks * hm * mul, dmg: E.dmg * (0.7 + ks * 0.3) * dm * mul, cd: E.cd, acc: E.acc, range: E.range, eva: E.eva, spd: E.spd ? E.spd * (0.85 + ks * 0.15) : 0, kspd: (E.kspd || 0) * (0.85 + ks * 0.15), hold: E.hold || 0, loot: E.loot || 1, t: rnd(0.5, 1), alive: true };
  e.max = e.hp;
  if (E.ship) { e.ship = E.ship; e.look = E.look; e.kite = E.kite || 0; e.armor = E.armor || 0; const dk = (0.7 + ks * 0.3) * mul;   /* 第 50 輪：零件海盜，每門武器各自開火 */
    e.wpns = E.wpns.map(w => ({ id: w.id, type: D.PARTS[w.id].type, fxc: D.PARTS[w.id].fxc, range: w.range, cd: w.cd, acc: w.acc, dmg: w.dmg * dk, t: rnd(0.4, 1.4) })); }
  if (front) { e.d = 1400; if (type === 'alien') { e.hold = 90; e.spd = 0; } }
  else {
    e.d = type === 'chase' ? -260 : -330;
    if (type === 'chase') e.spd = Math.max(e.spd, R.st.speed * rnd(0.85, 1.05));
    if (type === 'alien') e.spd = Math.max(R.st.speed * rnd(0.95, 1.15), 95 + R.m.diff * 8);   // 速度跟你差不多：慢船會被追上、快船甩得掉
  }
  return e;
}
// Boss：數值固定（不吃任務難度）
function mkBoss(R, id) {
  const B = D.BOSSES[id];
  const k = R.m.bossK || 1;   // 第 21 輪：星際冒險後期 Boss 變硬
  return { boss: id, kind: B.kind, type: 'boss', n: B.n, hp: B.hp * k, max: B.hp * k, dmg: B.dmg * D.BOSS_DMG_X * k, cd: B.cd, acc: B.acc, range: B.range, eva: B.eva, spd: B.spd || 0, hold: B.hold || 0, loot: 8, time: B.time, t: 1.5, alive: true,
    d: B.kind === 'melee' ? -480 : B.kind === 'ranged' ? 760 : 1300 };
}
function enter(R) {
  R.si++; R.palCD = 0; R.pos = 0; R.st_t = 0;   /* 第 47 輪：聖騎士每段重置 */
  R.ens = []; R.en = null; R.rocks = []; R.evt = null; R.bossDone = 0; R.retreat = 0;
  R.defBuff = R.si > 0 && R.m.stages[R.si - 1] === 'cruise' && R.st.cruiseDef > 0;   // 飛船優化「巡航整備」
  if (R.si >= R.m.stages.length) { R.result = R.adv ? 'wave' : 'win'; return; }   // 第 21 輪：星際冒險打完一輪＝'wave'（問要不要繼續）
  const type = R.m.stages[R.si], sg = D.stage(type);
  R.len = D.stageLen(type);
  if (sg.boss) R.ens.push(mkBoss(R, sg.boss));
  else if (type === 'raid') R.ens.push(sim.mkRaider(R.raid.tgt, R.st));
  else if (type === 'prac') R.ens.push(mkDummy());   /* 第 39 輪：練習靶場 */   /* 第 33 輪：海盜掠奪 */
  else if (D.SIEGE[type]) { const pr = pick(D.SIEGE[type]); R.ens.push(mkEnemy(R, pr[0], true, D.SIEGE_K), mkEnemy(R, pr[1], false, D.SIEGE_K)); }
  else if (D.ENEMY[type]) R.ens.push(mkEnemy(R, type, !(type === 'chase' || type === 'alien'), 1));
  R.en = R.ens[0] || null;
  if (type === 'hole') R.pull = 40 + R.m.diff * 15;
  R.evtAt = type === 'cruise' && Math.random() < 0.55 ? rnd(0.3, 0.7) : -1;
  R.log.push({ t: R.t, k: sg.n });
}
const dmgAfterArmor = (d, armor) => Math.max(d * 0.25, d - armor);
// cont＝持續傷害（黑洞、離子風暴）：不閃紅、不每一格跳數字，累積到 3 點才跳一次
function hurt(R, d, why, cont, whyN) {
  if (R.defBuff) d *= 1 - R.st.cruiseDef / 100;
  if (R.st.lowDef && R.hp <= R.st.hp * 0.2) d *= 1 - R.st.lowDef / 100;   // 第 25 輪：太空傑克羅素犬
  if (R.st.lowDef15 && R.hp <= R.st.hp * 0.15) d *= 1 - R.st.lowDef15 / 100;   // 第 27 輪：防禦無人機
  R.hp -= d; R.dmgTaken += d;
  if (cont) { R.contAcc = (R.contAcc || 0) + d; if (R.contAcc >= 3) { R.fx.push({ k: 'num', x: 0, y: -40, v: '-' + Math.round(R.contAcc), t: 0, c: '#ff9db0' }); R.contAcc = 0; } }
  else { R.flash = 0.25; R.fx.push({ k: 'num', x: 0, y: -40, v: '-' + Math.round(d), t: 0, c: '#ff4d6d' }); }
  if (R.hp <= 0 && !R.result) { R.hp = 0; R.result = 'fail'; R.why = why; R.whyN = whyN; }
}
// Boss 移動：近戰型從後面追（會衝刺，速度不夠會被追上）；高速型在前方遠遠繞（你越快越近）；重裝型慢慢逼近
// 第 42 輪：到定點之後，比敵人快多少就慢慢往前逼（差越多越快，最快 60/秒）
const pushIn = (my, ref) => Math.min(60, Math.max(0, (my - (ref || 0)) * 0.3));
function bossMove(R, en, dt) {
  const sp = R.st.speed, osc = Math.sin(R.st_t * 0.9 + 1);
  if (en.kind === 'melee') {   // 近戰型：每 7 秒左右衝刺一次（2.8 倍速、約 2 秒），平常 0.85 倍速；最遠只落後到 500（主炮、飛彈打得到）
    en.lunge = osc > 0.62; en.d = clamp(en.d + (en.spd * (en.lunge ? 2.8 : 0.85) - sp) * dt, -500, -40);
  }
  else if (en.kind === 'ranged') en.d = clamp(en.d + Math.max(-60, (en.spd * (1 + 0.3 * osc) - sp) * 0.8) * dt, D.MIN_D, 980);   /* 第 42 輪：最近 100，靠近最快 60/秒 */
  else en.d = en.d > en.hold ? Math.max(en.hold, en.d - 160 * dt) : Math.max(D.MIN_D, en.d - pushIn(sp, en.kspd || ((D.BOSSES[en.boss] || {}).anc ? 130 : 100)) * dt);   /* 第 42 輪：到定點後，比牠快就慢慢逼近 */
}
const WHY = { alien: '被異形撕裂了', blockade: '被封鎖衛星擊沉了', ghost: '被鬼盜船擊沉了', kite: '被疾風飛彈海盜擊沉了', heavy: '被重裝堡壘海盜擊沉了', boss: '被 {n} 擊沉了' };
function dropMats(R, en) {
  const tb = D.DROPS[en.boss ? 'boss' : en.type] || D.DROPS.other, got = [];
  const dk = R.adv ? R.adv.dropK : 1;   // 第 21 輪：冒險越久掉寶率越高
  tb.forEach(([k, p, a, b]) => { if (Math.random() < p * dk) { const n = ri(a, b); R.mats[k] = (R.mats[k] || 0) + n; got.push(D.MATS[k].i + '+' + n); } });
  if (got.length) R.fx.push({ k: 'txt', v: got.join(' '), t: 0, life: 2.2, c: '#9dffcf' });
}
function killEnemy(R, en) {
  en.alive = false; R.kills++;
  if (en.type === 'alien') { R.alienKills = (R.alienKills || 0) + 1; if (!R.adv) R.fx.push({ k: 'txt', v: G.t('打倒異形！艦長室會多一隻動物'), t: 0, life: 2.5, c: '#7cff4f' }); }
  if (en.boss && D.BOSSES[en.boss].anc) { (R.anc = R.anc || []).push(en.boss); R.fx.push({ k: 'txt', v: G.t('古代 Boss 倒下了！掉落外星遺跡碎片'), t: 0, life: 3, c: '#9dffcf' }); }   /* 第 34 輪 */
  if (en.boss) { R.bossKills = (R.bossKills || 0) + 1; R.fx.push({ k: 'txt', v: G.t('擊倒 {n}！', { n: G.t(en.n) }), t: 0, life: 2.5, c: '#ffd23f' }); }
  if (en.raid) { R.fx.push({ k: 'boom', d: en.d, y: 0, t: 0, s: 3 }); R.fx.push({ k: 'txt', v: G.t('擊沉 {n}！', { n: en.n }), t: 0, life: 2.5, c: '#ffd23f' }); return; }   /* 第 33 輪 */
  if (R.vault) dropMats(R, en);   // 第 19 輪：有戰利品倉庫才會掉素材
  const loot = Math.round((40 + R.m.diff * 30 * rnd(0.6, 1.4)) * (en.loot || 1) * (1 + (R.st.loot || 0) / 100) * (R.adv ? D.ADV.lootK : 1));
  R.loot += loot; R.fx.push({ k: 'boom', d: en.d, y: 0, t: 0, s: en.boss ? 3 : 1.6 }); R.fx.push({ k: 'txt', v: G.t('擊破！戰利品 +{n}', { n: loot }), t: 0, c: '#f5e663' });
}
sim.step = function (R, dt) {
  if (R.result) return;
  if (R.si < 0) enter(R);
  if (R.result) return;
  R.t += dt; R.st_t += dt; R.flash = Math.max(0, R.flash - dt);
  const type = R.m.stages[R.si], st = R.st, boss = D.stage(type).boss || type === 'raid' || type === 'prac' ? R.ens[0] : null;   /* 第 33 輪：掠奪也是打倒為止＋限時 */
  let v = st.speed * D.SPEED_SCALE;
  // 黑洞：速度不夠會被拉住，還會被潮汐力撕扯（第 11 輪：最慢也有 60，不要拖太久）
  if (type === 'hole') {
    const P = R.pull;
    if (st.speed >= P) v = Math.max(60, st.speed - P * 0.45);
    else { v = Math.max(60, st.speed * 0.5); hurt(R, ((P - st.speed) * 0.03 + 0.4) * dt, '被黑洞撕碎了', 1); }
  }
  // 離子風暴：持續損傷，輪機長越強越少
  if (type === 'storm') {
    const red = Math.min(0.65, (sim.crewEng(R) || 0) * 0.035);
    hurt(R, (0.5 + R.m.diff * 0.3) * (1 - red) * dt, '被離子風暴燒穿了', 1);
    if (Math.random() < dt * 0.6) { R.fx.push({ k: 'bolt', x: rnd(-200, 400), t: 0 }); if (Math.random() < 0.35) hurt(R, (3 + R.m.diff) * (1 - red), '被離子風暴燒穿了'); }
  }
  // 敵人移動、開火
  R.ens.forEach(en => {
    if (!en.alive) return;
    /* 第 47 輪：夜鶯的異常狀態（震盪／致盲／出血）倒數；出血每秒固定 50 */
    if (en.stun > 0) en.stun -= dt; if (en.blind > 0) en.blind -= dt;
    if (en.bleed > 0) { en.bleed -= dt; const bd = 50 * dt; en.bleedAcc = (en.bleedAcc || 0) + bd;
      if (en.prac) { R.prac.dmg += bd; R.prac.ev.push([R.t, bd]); } else en.hp -= bd;
      if (en.bleedAcc >= 50) { R.fx.push({ k: 'num', d: en.d, y: -42, v: '-' + Math.round(en.bleedAcc), t: 0, c: '#ff3b5c' }); en.bleedAcc = 0; }
      if (en.hp <= 0) { killEnemy(R, en); return; } }
    if (en.rep && en.hp < en.max) en.hp = Math.min(en.max, en.hp + en.rep * dt);   /* 好友：航行維修 */
    if (en.pal) { en.palCD = (en.palCD || 0) - dt; if (en.palCD <= 0 && en.hp <= en.max * 0.5) { en.hp = Math.min(en.max, en.hp + en.max * 0.15); en.palCD = 30; R.fx.push({ k: 'num', d: en.d, y: -42, v: '+' + Math.round(en.max * 0.15), t: 0, c: '#7cff4f' }); } }
    if (en.boss) bossMove(R, en, dt);
    else if (en.prac) { const P = R.prac; if (P.mode) { const v = P.mode === 'int' ? st.speed + 160 : Math.max(40, st.speed * 0.45); const mn = Math.min(P.mode === 'int' ? 260 : 380, Math.min(...st.wpns.map(w => w.range), 9999) * 0.9); en.d = Math.sign(en.d) * Math.max(mn, Math.abs(en.d) - v * dt); } }   /* 第 39 輪：靶船從遠到近，最近 260（射程更短的武器就再靠近一點），不會疊在船上 */
    else if (en.raid) { const away = en.d < en.hold; en.d = clamp(en.d + Math.max(-60, ((away ? en.spd : -en.spd) - st.speed) * 0.8) * dt, D.MIN_D, 1500); }   /* 第 42 輪：最近 100、靠近最快 60/秒 */   /* 第 33 輪：你一直追；對方想保持 hold 的距離 */
    else {
      if (en.d > 0 && en.kite && en.d < en.hold && st.speed <= en.kspd) en.d = Math.min(en.hold, en.d + 70 * dt);   /* 第 50 輪：風箏海盜——你追不上牠就往後退回原本的距離 */
      else if (en.d > 0) en.d = en.d > en.hold || en.hold <= D.MIN_D ? Math.max(en.hold, en.d - 150 * dt) : Math.max(D.MIN_D, en.d - pushIn(st.speed, en.kspd) * dt);   /* 第 42 輪：到定點後，比牠快就慢慢逼近到 100 */                 // 前方：慢慢逼近到自己的射程
      else en.d += (en.spd - st.speed) * dt;                                    // 後方追兵：比速度
      if (en.d < -1150) { en.alive = false; en.gone = 1; R.fx.push({ k: 'txt', v: G.t('成功甩掉了！'), t: 0, c: '#7cff4f' }); return; }
      if (en.d < 0 && en.d > -40) en.d = -40;
    }
    if (en.wpns) {   /* 第 33 輪：掠奪對手每一門武器各自開火 */
      en.wpns.forEach(w => { w.t -= dt; if (Math.abs(en.d) > w.range || w.t > 0) return; w.t = w.cd * rnd(0.9, 1.1);
        const hit = Math.random() < Math.max(0.02, w.acc - (en.blind > 0 ? 0.15 : 0)) * (1 - st.eva / 100), mis = w.type === 'missile';   /* 第 47 輪：致盲 -15% */
        R.shots.push({ en: 1, src: en, from: en.d, to: 0, t: 0, dur: mis ? 1.5 : w.type === 'main' ? 0.4 : 0.22, wid: w.id, hit, dmg: (en.raid ? w.dmg * (1 - Math.min(0.5, st.armor * 0.03)) : dmgAfterArmor(w.dmg, st.armor)) * (en.stun > 0 ? 0.8 : 1), kind: mis ? 'bmis' : 'laser', fxc: w.fxc }); });   /* 第 47 輪：震盪 -20% */   /* 傷害已依你的 HP 校正：裝甲改成百分比減傷（每點 3%，最多 50%），沒有每發最少 1 點 */
      return;
    }
    en.t -= dt;
    if (Math.abs(en.d) <= en.range && en.t <= 0) {
      en.t = en.cd * rnd(0.85, 1.15);
      const crit = !!en.boss && Math.random() < Math.max(0, D.BOSS_CRIT - (st.bossCrit || 0) / 100);   /* 第 31 輪：動物園長 */   // 第 15 輪：Boss 5% 暴擊＝必中、兩倍傷害
      const hit = crit || Math.random() < Math.max(0.02, en.acc - (en.blind > 0 ? 0.15 : 0)) * (1 - st.eva / 100), melee = en.type === 'alien' || en.kind === 'melee', mis = en.kind === 'ranged';
      R.shots.push({ en: 1, src: en, from: en.d, to: 0, t: 0, dur: melee ? 0.18 : mis ? 0.9 : 0.35, hit, crit, dmg: Math.max(1, dmgAfterArmor(en.dmg, st.armor) * (crit ? 2 : 1) - (en.boss ? st.bossDef || 0 : 0)) * (en.stun > 0 ? 0.8 : 1), kind: melee ? 'claw' : mis ? 'bmis' : 'laser' });
    }
  });
  // 隕石
  if (type === 'aster') {
    R.rockT -= dt;
    if (R.rockT <= 0) { R.rockT = Math.max(0.2, 0.7 - R.m.diff * 0.075) * rnd(0.6, 1.3); /* 第 15 輪：隕石更密（約 2～3 倍），靠副炮打碎 */ R.rocks.push({ d: 1250, y: rnd(-70, 70), r: rnd(10, 26), hp: 1, rot: rnd(0, 6) }); }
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
  // 我方開火：每一門武器各自冷卻；射程內有 Boss 先打 Boss，不然打最近的
  const alive = R.ens.filter(e => e.alive && !(e.prac && !R.prac.mode));
  /* 第 42 輪：距離卡住（不再靠近）時，算有幾門武器打不到最近的敵人 → 戰鬥畫面提示 */
  if (alive.length) { const md = Math.min(...alive.map(e => Math.abs(e.d))), n = st.wpns.filter(w => w.range < md).length, still = R.lastMd != null && Math.abs(md - R.lastMd) < 25 * dt;
    R.lastMd = md; R.outN = n; R.outT = n && still ? (R.outT || 0) + dt : 0; }
  else { R.lastMd = null; R.outT = 0; R.outN = 0; }   /* 第 39 輪：靶場還沒按開始就不開火 */
  st.wpns.forEach((w, i) => {
    R.cds[i] -= dt;
    if (R.cds[i] > 0) return;
    let tg = null, rock = null;
    const inR = alive.filter(e => Math.abs(e.d) <= w.range);
    if (inR.length) tg = inR.find(e => e.boss) || inR.reduce((a, e) => (Math.abs(e.d) < Math.abs(a.d) ? e : a));
    else if (type === 'aster' && w.type === 'gun') rock = R.rocks.find(r => r.d <= w.range && r.d > 60 && !r.aimed);   // 第 15 輪：只有副炮能打隕石
    if (!tg && !rock) return;
    R.cds[i] = w.cd / (1 + st.rateB + (w.rate || 0)) * rnd(0.92, 1.08);
    const acc = Math.min(0.98, w.acc + st.accB);
    if (tg) {
      const hit = Math.random() < acc * (1 - tg.eva / 100);
      const mul = (1 + (st.dmgP || 0) / 100) * (1 + (st.stageAtk || 0) / 100 * Math.max(0, R.si));   // 飛船優化：傷害、每過一階段 +N%
      if (R.prac && R.prac.first == null) R.prac.first = R.t;
      R.shots.push({ wi: i, kind: w.type, from: 0, to: tg.d, tg, t: 0, dur: w.type === 'missile' ? 1.5 : w.type === 'main' ? 0.4 : 0.22, hit, dmg: w.dmg * mul * (1 + (w.jobDmg || 0)) * (st.dmgX || 1) });
    } else {
      rock.aimed = 1;
      R.shots.push({ wi: i, kind: w.type, from: 0, to: rock.d, ty: rock.y, t: 0, dur: 0.2, rock, hit: Math.random() < acc });
    }
  });
  // 子彈飛行、命中結算
  R.shots.forEach(s => {
    s.t += dt;
    if (s.t < s.dur || s.done) return;
    s.done = 1;
    if (s.en) {
      if (!s.src.alive && !s.src.boss) return;   // 開火的敵人已經被打倒：子彈作廢
      if (s.crit) R.fx.push({ k: 'txt', v: G.t('Boss 暴擊！'), t: 0, c: '#ff3b3b' });
      if (s.hit) hurt(R, s.dmg, s.src.boss || s.src.raid ? WHY.boss : WHY[s.src.type] || '被海盜擊沉了', 0, s.src.boss || s.src.raid ? s.src.n : null); else { R.fx.push({ k: 'txt', v: G.t('閃避'), t: 0, c: '#00f0ff' });
        if (R.st.acidB && s.src.alive) R.shots.push({ acid: 1, kind: 'missile', from: 0, to: s.src.d, tg: s.src, t: 0, dur: 1.2, hit: true, dmg: s.dmg });   /* 碎片 B：異形酸液飛彈 */
      }
      return;
    }
    if (s.rock) { if (!s.hit) s.rock.aimed = 0; if (s.hit) { s.rock.hp = 0; R.fx.push({ k: 'boom', rk: 1, d: s.rock.d, y: s.rock.y, t: 0, s: 0.5 }); } return; }
    const en = s.tg;
    if (!en || !en.alive) return;
    if (s.hit) {   /* 第 47 輪：震盪中受傷 +10%、好友裝甲（每點 3%，最多 50%）；夜鶯：飛彈 5% 震盪、主炮 5% 致盲、副炮 1% 出血，各 5 秒 */
      if (en.stun > 0) s.dmg *= 1.1; if (en.armor) s.dmg *= 1 - Math.min(0.5, en.armor * 0.03);
      if (R.st.nite && !s.acid) { const ST = (k, n, c) => { if (!(en[k] > 0)) R.fx.push({ k: 'txt', v: G.t(n), t: 0, c }); en[k] = 5; };
        if (s.kind === 'missile' && Math.random() < 0.05) ST('stun', '震盪！', '#ffd23f'); else if (s.kind === 'main' && Math.random() < 0.05) ST('blind', '致盲！', '#b57bff'); else if (s.kind === 'gun' && Math.random() < 0.01) ST('bleed', '出血！', '#ff3b5c'); } }
    if (R.prac && s.tg && s.tg.prac) { const P = R.prac; if (s.hit) { P.dmg += s.dmg; P.hits++; P.ev.push([R.t, s.dmg]); R.fx.push({ k: 'num', d: s.tg.d, y: -30, v: '-' + Math.round(s.dmg), t: 0, c: '#f5e663' }); R.fx.push({ k: 'boom', d: s.tg.d, y: rnd(-15, 15), t: 0, s: 0.4 }); } else { P.miss++; R.fx.push({ k: 'num', d: s.tg.d, y: -30, v: 'MISS', t: 0, c: '#8890a8' }); } return; }   /* 第 39 輪：靶船打不死，只記傷害 */
    if (s.hit) {
      en.hp -= s.dmg; R.fx.push({ k: 'num', d: en.d, y: -30, v: '-' + Math.round(s.dmg), t: 0, c: '#f5e663' }); R.fx.push({ k: 'boom', d: en.d, y: rnd(-15, 15), t: 0, s: 0.4 });
      if (en.hp <= 0) killEnemy(R, en);
    } else R.fx.push({ k: 'num', d: en.d, y: -30, v: 'MISS', t: 0, c: '#8890a8' });
  });
  R.shots = R.shots.filter(s => !s.done);
  R.fx.forEach(f => { f.t += dt; }); R.fx = R.fx.filter(f => f.t < (f.life || 1.4));
  // 航行中維修
  if (st.pal && R.hp > 0) { R.palCD = (R.palCD || 0) - dt; if (R.palCD <= 0 && R.hp <= st.hp * 0.5) { R.hp = Math.min(st.hp, R.hp + st.hp * 0.15); R.palCD = 30; R.fx.push({ k: 'txt', v: G.t('緊急修復 +{n}', { n: Math.round(st.hp * 0.15) }), t: 0, c: '#7cff4f' }); } }   /* 第 47 輪：聖騎士 */
  { const rp = st.repair + (st.lowRep && R.hp < st.hp * 0.5 ? st.lowRep : 0) + (st.lowRepG && R.hp < st.hp * 0.33 ? st.lowRepG : 0);   /* 第 39 輪：碎片 G */   /* 第 31 輪：不要睡起來嗨 */
    if (R.hp > 0 && R.hp < st.hp && rp) R.hp = Math.min(st.hp, R.hp + rp * dt); }
  if (R.result) return;
  // Boss 戰：沒有距離，打倒為止；進度條＝剩餘時間；時間到沒打倒就失敗
  if (boss) {
    if (!boss.alive) { R.pos = R.len; if (!R.bossDone) R.bossDone = R.st_t; if (R.st_t - R.bossDone > 1.2) enter(R); return; }
    R.pos = Math.min(R.len, R.st_t / boss.time * R.len);
    if (R.st_t >= boss.time) { R.result = 'fail'; R.why = boss.kind === 'ranged' || boss.raid ? '{n} 逃走了' : '時間內沒有打倒 {n}'; R.whyN = boss.n; }
    return;
  }
  // 前進：前方有敵人擋路時，要打掉或撐過 30 秒（對方放棄）才能過
  const blockers = R.ens.filter(e => e.alive && e.d > 0);
  R.pos = Math.min(blockers.length ? R.len * 0.85 : R.len, R.pos + v * dt);
  if (blockers.length && R.st_t > 30) { blockers.forEach(e => { e.alive = false; e.gone = 1; }); R.fx.push({ k: 'txt', v: G.t('對方撤退了'), t: 0, c: '#8890a8' }); }
  if (type === 'cruise' && R.evtAt > 0 && R.pos / R.len >= R.evtAt) { R.evtAt = -1; cruiseEvent(R); }
  if (R.pos >= R.len && !R.ens.some(e => e.alive && e.d > 0)) enter(R);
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
  S.stats.runs++; S.stats.kills += R.kills; S.stats.boss = (S.stats.boss || 0) + (R.bossKills || 0);   /* 第 33 輪：勳章 */
  out.wage = S.crew.filter(c => c.role !== 'none').reduce((a, c) => a + (c.wage || 0), 0);
  if (out.win) {
    out.reward = Math.round(m.reward * (1 + (R.st.reward || 0) / 100));
    out.cr = out.reward + R.loot - out.wage;
    out.gift = sim.roomGift(S);
    out.mats = R.mats; Object.entries(R.mats).forEach(([k, n]) => { S.col.bag[k] = (S.col.bag[k] || 0) + n; });
    out.alienGifts = []; for (let i = 0; i < (R.alienKills || 0); i++) out.alienGifts.push(sim.roomGift(S, 1));   // 打死異形：追加動物
    S.cr += out.cr; S.stats.wins++; S.stats.earned += out.cr;
    S.hp = Math.max(1, Math.round(R.hp));
    S.station = m.to;
    if (m.fboss) {   // 陣營 Boss：進階零件＋自選寵物
      const fb = D.FBOSS[m.fboss];
      S.fbDone[m.fboss] = 1; S.done++;
      out.rep[m.fac] = sim.addRep(S, m.fac, 15);
      sim.bump(S, m.fac, 0.08);
      if (fb.part && !S.own[fb.part]) { S.own[fb.part] = 1; out.part = fb.part; sim.newPart(S, fb.part); }
      out.fboss = m.fboss; out.petPick = 1;
    } else if (m.story == null) {
      S.done++; S.facDone[m.fac] = (S.facDone[m.fac] || 0) + 1;
      out.rep[m.fac] = sim.addRep(S, m.fac, Math.round(m.diff * D.REP_GAIN));
      D.FAC[m.fac].rival.forEach(r => { out.rep[r] = sim.addRep(S, r, -Math.ceil(m.diff * D.REP_RIVAL)); });
      sim.bump(S, m.fac, 0.02 + m.diff * 0.006);
    } else {
      const sm = D.STORY[m.story];
      out.story = m.story; S.story = m.story + 1; S.done++;
      if (m.fac) out.rep[m.fac] = sim.addRep(S, m.fac, 10);
      Object.entries(sm.fx.stock || {}).forEach(([f, p]) => sim.bump(S, f, p));
      Object.entries(sm.fx.rep || {}).forEach(([f, n]) => { out.rep[f] = (out.rep[f] || 0) + sim.addRep(S, f, n); });
      const wid = D.STORY_WPN[m.story]; if (wid && !S.own[wid]) { S.own[wid] = 1; out.wpn = wid; sim.newPart(S, wid); }   // 第 11 輪：主線獎勵武器
      if (sm.hero && sim.hero(S, sm.hero)) out.hero = sm.hero;                                        // 劇情船員直接加入
    }
    S.missions = S.missions.filter(x => x.id !== m.id);
    S.missionsAt = '';   // 到了新星港，任務板重抽
  } else {
    S.stats.fails++;
    const tow = Math.round(m.reward * (sim.isBossy(m) ? 0.08 : D.FAIL_TOW));   // Boss 任務報酬很高：拖船費只算 8%
    out.cr = -Math.min(S.cr, tow + out.wage); S.cr += out.cr;
    S.hp = Math.max(1, Math.round(R.st.hp * 0.1));
    if (m.fac) out.rep[m.fac] = sim.addRep(S, m.fac, -5);
    S.missions = S.missions.filter(x => x.id !== m.id);
    out.why = R.why; out.whyN = R.whyN;
  }
  out.xp = out.win ? 30 + m.diff * 15 + R.kills * 6 + (sim.isBossy(m) ? 120 : 0) : 10 + m.diff * 3;
  out.lvUp = sim.gainXP(S, out.xp);
  return out;
};

// ---------------- 第 21 輪：星際冒險 ----------------
// 一輪＝3 段；第 w 輪每一段有 bossP(w) 機率是 Boss，其他從遭遇池抽（前 4 輪簡單池）
sim.advStages = function (w) {
  const A = D.ADV, out = [];
  for (let i = 0; i < 3; i++) {
    if (Math.random() < A.bossP(w)) { const anc = Object.keys(D.BOSSES).filter(k => D.BOSSES[k].anc), pool = w >= D.ANC.W && Math.random() < D.ANC.P ? anc : w < 7 ? A.BOSS_EARLY : Object.keys(D.BOSSES).filter(k => !D.BOSSES[k].anc); let b;   /* 第 34 輪：第 10 輪起高機率古代 Boss */ do { b = pick(pool); } while (out.includes('b_' + b) && pool.length > 3); out.push('b_' + b); }
    else out.push(pick(w <= 4 ? A.EASY : A.HARD));
  }
  return out;
};
sim.advMission = w => ({ id: 'adv', adv: 1, title: '星際冒險', cargo: '', wt: 0, diff: D.ADV.diff(w), stages: sim.advStages(w), dist: 0, reward: 0, bossK: D.ADV.bossK(w) });
sim.startAdv = function (S) {
  const R = sim.startRun(S, sim.advMission(1));
  R.adv = { w: 1, pot: 0, mats: {}, pets: [], kills: 0, bosses: 0, xp: 0, dropK: D.ADV.dropK(1), hist: [] };
  return R;
};
// 打完一輪：結算這一輪（報酬存進「冒險獎金池」，寵物直接給），回傳這一輪的明細
sim.advBank = function (S, R) {
  const A = R.adv, w = A.w, mult = D.ADV.mult(w);
  const earn = Math.round((D.ADV.base(w) + R.loot) * mult);
  const pets = [], tries = 1 + (R.alienKills || 0) + (R.bossKills || 0);
  for (let i = 0; i < tries; i++) { const boss = i > (R.alienKills || 0); if (boss || Math.random() < D.ADV.petP(w)) { const g = sim.roomGift(S, 1); if (g) pets.push(g); } }   // 打倒 Boss 必給、異形和每輪結束看機率
  Object.entries(R.mats).forEach(([k, n]) => { A.mats[k] = (A.mats[k] || 0) + n; });
  const o = { w, mult, base: D.ADV.base(w), loot: R.loot, earn, kills: R.kills, bosses: R.bossKills || 0, mats: R.mats, pets, anc: sim.ancBank(S, R) };
  S.stats.boss = (S.stats.boss || 0) + o.bosses;   /* 第 33 輪 */
  A.pot += earn; A.kills += R.kills; A.bosses += o.bosses; A.pets = A.pets.concat(pets); A.xp += 20 + R.m.diff * 8 + R.kills * 6 + o.bosses * 60; A.hist.push(o);
  return o;
};
// 繼續下一輪：船的 HP 延續，敵人、報酬倍率、掉寶率、Boss 機率都往上
sim.advNext = function (R) {
  const A = R.adv; A.w++; A.dropK = D.ADV.dropK(A.w);
  R.m = Object.assign(sim.advMission(A.w), { title: R.m.title });
  Object.assign(R, { si: -1, pos: 0, st_t: 0, ens: [], en: null, rocks: [], shots: [], result: null, ended: 0, kills: 0, loot: 0, mats: {}, alienKills: 0, bossKills: 0, evt: null });
};
// 冒險結束：ok＝自己回港（全拿），否則失敗（星幣只拿回 FAIL_KEEP、素材全掉）
sim.advEnd = function (S, R, ok) {
  const A = R.adv, wage = S.crew.filter(c => c.role !== 'none').reduce((a, c) => a + (c.wage || 0), 0);
  const got = ok ? A.pot : Math.round(A.pot * D.ADV.FAIL_KEEP), pay = Math.min(wage, Math.floor(got / 2));   // 薪水最多扣到獎金的一半
  const out = { adv: 1, win: ok, w: A.w, waves: ok ? A.w : A.w - 1, pot: A.pot, got, wage: pay, cr: got - pay, kills: A.kills + (ok ? 0 : R.kills), bosses: A.bosses, pets: A.pets, mats: ok ? A.mats : {}, why: R.why, whyN: R.whyN };
  S.cr += out.cr; S.stats.earned += Math.max(0, out.cr); S.stats.runs++; S.stats.kills += out.kills;
  if (ok) { Object.entries(A.mats).forEach(([k, n]) => { S.col.bag[k] = (S.col.bag[k] || 0) + n; }); S.hp = Math.max(1, Math.round(R.hp)); }
  else { S.stats.fails++; S.hp = Math.max(1, Math.round(R.st.hp * 0.1)); S.stats.boss = (S.stats.boss || 0) + (R.bossKills || 0); out.anc = sim.ancBank(S, R); }
  S.advBest = Math.max(S.advBest || 0, out.waves);
  out.best = S.advBest;
  out.xp = ok ? A.xp : Math.round(A.xp * 0.5) + 10;
  out.lvUp = sim.gainXP(S, out.xp);
  return out;
};

// ---------------- 艦長室：任務完成隨機給一隻寵物或一件佈置品（不重複；全收集完改給星幣）----------------
// 第 9 輪：佈置品拿掉，只給寵物；機率 D.PET_CHANCE（打倒異形必給）；全部收集完改給星幣
sim.roomGift = function (S, petFirst) {
  const pets = Object.keys(D.PETS).filter(id => !S.room.pets[id]);
  if (!pets.length) { S.cr += D.ROOM_DONE_CR; return { k: 'cr', n: D.ROOM_DONE_CR }; }
  if (!petFirst && Math.random() > D.PET_CHANCE + (sim.bonus(S).petP || 0) / 100) return null;
  const id = pick(pets); S.room.pets[id] = 1; S.nw.room = 1;
  if (S.room.on.length < D.PET_ON) S.room.on.push(id);   // 船上還有空位就直接帶上船
  return { k: 'pet', id };
};
sim.petRate = S => S.room.on.reduce((a, id) => a + ((sim.pet(S, id) || {}).inc || 0), 0);   // 每分鐘（只有離線時賺）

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
// 第 31 輪：有持股漲過持有成本 → 殖民、交易所按鈕亮紅點
sim.stkUp = S => sim.hasBld(S, 'exch') && D.FACTIONS.some(f => S.stk[f.id] > 0 && S.price[f.id] * S.stk[f.id] > (S.stkCost[f.id] || 0) + 0.5);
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
  return { fleet: 0, pet };
};
// ---------------- 第 19 輪：星球殖民 ----------------
sim.ast = S => S.col.ast[S.col.cur] || null;
sim.astOwned = (S, id) => S.col.ast.some(a => a.id === id);
sim.buyAst = function (S, id) {
  const A = D.ASTEROIDS.find(x => x.id === id); if (!A || sim.astOwned(S, id) || S.cr < A.cost) return false;
  S.cr -= A.cost; S.col.ast.push({ id, ground: A.ground, far: A.far, wx: A.wx, lots: Array(A.lots).fill(null) }); S.col.cur = S.col.ast.length - 1; return true;
};
sim.findBld = (S, b) => { for (let i = 0; i < S.col.ast.length; i++) { const j = S.col.ast[i].lots.findIndex(l => l && l.b === b); if (j >= 0) return [i, j]; } return null; };
sim.hasBld = (S, b) => !!(S.col && S.col.ast && sim.findBld(S, b));
sim.build = function (S, ai, li, b) {
  const A = S.col.ast[ai], B = D.BLD[b]; if (!A || !B || A.lots[li] || S.cr < B.cost || (B.one && sim.hasBld(S, b))) return false;
  S.cr -= B.cost; A.lots[li] = { b, lv: 1, t: Date.now() }; return true;
};
sim.farmRate = L => D.BLD.farm.inc * L.lv;   // 每分鐘
sim.farmAmt = L => Math.floor(Math.min(D.FARM_CAP_H * 60, Math.max(0, Date.now() - L.t) / 60000) * sim.farmRate(L));
sim.farms = S => S.col.ast.reduce((a, A) => a.concat(A.lots.filter(l => l && l.b === 'farm')), []);
sim.farmTotal = S => sim.farms(S).reduce((a, L) => a + sim.farmAmt(L), 0);
sim.harvest = function (S, L) { const n = sim.farmAmt(L); L.t = Date.now(); S.cr += n; S.stats.earned += n; return n; };
sim.harvestAll = S => sim.farms(S).reduce((a, L) => a + sim.harvest(S, L), 0);
sim.farmUp = function (S, L) {
  if (!L || L.b !== 'farm' || L.lv >= D.BLD.farm.max) return false;
  const c = D.FARM_UP(L.lv); if (S.cr < c) return false;
  sim.harvest(S, L); S.cr -= c; L.lv++; return true;
};
// 研發：一次一項，照真實時間算（離線也會繼續）
// 第 27 輪：無人機（第 28 輪：S.droneOff[id]＝做好了但卸下）
sim.droneOn = (S, id) => !!((S.drones || {})[id] && !(S.droneOff || {})[id]);
// 第 47 輪：裝上的超過 2 台 → 多的自動卸下（造新無人機、讀舊存檔、密碼全拿時）
sim.droneFix = S => { S.droneOff = S.droneOff || {}; const o = S.droneOrd || [], ix = id => (o.indexOf(id) + 1 || 99); Object.keys(D.DRONES).filter(id => sim.droneOn(S, id)).sort((a, b) => ix(a) - ix(b)).slice(D.DRONE_MAX).forEach(id => { S.droneOff[id] = 1; }); sim.droneOrdFix(S); };
sim.dronesOn = S => { const o = S.droneOrd || [], ix = id => (o.indexOf(id) + 1 || 99); return Object.keys(D.DRONES).filter(id => sim.droneOn(S, id)).sort((a, b) => ix(a) - ix(b)).slice(0, D.DRONE_MAX); };   /* 第 48 輪：依裝上的先後排（S.droneOrd），先裝的在後方、後裝的在前方 */
sim.droneOrdFix = S => { S.droneOrd = sim.dronesOn(S); };
sim.droneToggle = (S, id) => { if (!(S.drones || {})[id]) return false; S.droneOff = S.droneOff || {}; if (S.droneOff[id]) { if (sim.dronesOn(S).length >= D.DRONE_MAX) return false; delete S.droneOff[id]; S.droneOrd = sim.dronesOn(S).filter(k => k !== id).concat(id); } else { S.droneOff[id] = 1; sim.droneOrdFix(S); } return true; };   /* 第 47 輪：最多同時 2 台 */
sim.droneOk = (S, id) => { const d = D.DRONES[id]; return !!d && sim.hasBld(S, 'drone') && !(S.drones || {})[id] && S.cr >= d.cr && Object.entries(d.mat).every(([k, n]) => (S.col.bag[k] || 0) >= n); };
sim.buildDrone = function (S, id) { if (!sim.droneOk(S, id)) return false; const d = D.DRONES[id]; S.cr -= d.cr; Object.entries(d.mat).forEach(([k, n]) => { S.col.bag[k] -= n; }); S.drones[id] = 1; if (S.droneOff) delete S.droneOff[id]; if (sim.dronesOn(S).length > D.DRONE_MAX || Object.keys(D.DRONES).filter(k => sim.droneOn(S, k)).length > D.DRONE_MAX) { S.droneOff = S.droneOff || {}; S.droneOff[id] = 1; } else S.droneOrd = sim.dronesOn(S).filter(k => k !== id).concat(id); S.nw.yard = 1; return true; };
sim.changeJob = function (S, id) { const me = S.crew[0]; if (!D.JOBS.find(j => j.id === id) || me.job === id || S.cr < D.JOB_CHANGE) return false; S.cr -= D.JOB_CHANGE; me.job = id; return true; };
sim.canRes = (S, r) => r.rs && !S.col.bp[r.id] && !S.col.rs && sim.hasBld(S, 'lab') && S.cr >= r.rs[0];
sim.research = function (S, id) {
  const r = D.CRAFT.find(x => x.id === id); if (!r || !sim.canRes(S, r)) return false;
  S.cr -= r.rs[0]; S.col.bp[id] = 1; S.col.rs = null; return true;   /* 第 46 輪：研發不用等，按下就完成 */
};
sim.resLeft = S => (S.col.rs ? Math.max(0, Math.ceil((S.col.rs.end - Date.now()) / 1000)) : 0);
sim.resTick = function (S) { const r = S.col.rs; if (!r) return null;   /* 第 46 輪：舊存檔研發到一半的，直接完成 */ S.col.bp[r.id] = 1; S.col.rs = null; S.nw.colony = 1; return r.id; };
sim.knowBp = (S, r) => !r.rs || !!S.col.bp[r.id];
sim.craftOk = (S, r) => sim.hasBld(S, 'factory') && sim.knowBp(S, r) && !S.own[r.id] && S.cr >= r.cr && Object.entries(r.mat).every(([k, n]) => (S.col.bag[k] || 0) >= n);
sim.craft = function (S, id) {
  const r = D.CRAFT.find(x => x.id === id); if (!r || !sim.craftOk(S, r)) return false;
  S.cr -= r.cr; Object.entries(r.mat).forEach(([k, n]) => { S.col.bag[k] -= n; }); S.own[id] = 1; sim.newPart(S, id); return true;
};

// ================= 第 33 輪：海盜掠奪 =================
// 依價格排序的零件池（只拿有價格或開局零件；排除不在商店的特殊零件以外都可以）
const POOL = {}, pval = id => D.PARTS[id].cost || (D.START_PARTS.includes(id) ? 0 : 40000);   // 劇情／Boss／製作的特殊零件沒有標價 → 當高階零件
function partPool(slot, type) {
  const k = slot + (type || ''); if (POOL[k]) return POOL[k];
  return (POOL[k] = Object.keys(D.PARTS).filter(id => { const p = D.PARTS[id]; return p.slot === slot && (!type || p.type === type); }).sort((a, b) => pval(a) - pval(b)));
}
const fromPool = (arr, rg) => { if (!arr.length) return null; const a = Math.floor(rg[0] * (arr.length - 1)), b = Math.ceil(rg[1] * (arr.length - 1)); return arr[ri(a, b)]; };
const wpick = o => { const ks = Object.keys(o).filter(k => o[k] > 0), tot = ks.reduce((a, k) => a + o[k], 0); let r = Math.random() * tot; for (const k of ks) { r -= o[k]; if (r < 0) return k; } return ks[0]; };
// 只看零件的船數值（給掠奪對手、好友代碼用）
sim.shipRaw = function (ship) {
  const P = id => D.PARTS[id] || {}, all = D.SLOTS.map(k => ship[k]).concat(ship.wpn || []).map(P), hull = P(ship.hull), eng = P(ship.engine);
  const wpns = (ship.wpn || []).map(id => Object.assign({ id }, D.PARTS[id])).filter(w => w.type);
  return { hp: hull.hp || 100, armor: all.reduce((a, p) => a + (p.armor || 0), 0), eva: Math.min(20, 2 + all.reduce((a, p) => a + (p.eva || 0), 0)), speed: Math.round((40 + (eng.thrust || 0)) * (hull.spd || 1)), wpns };
};
// 策略決定想保持的距離
function holdFor(strat, wpns) {
  const mx = t => wpns.filter(w => w.type === t).reduce((a, w) => Math.max(a, w.range), 0);
  if (strat === 'kite') return Math.max(300, (mx('missile') || mx('main')) * 0.9);
  if (strat === 'sniper') return Math.max(250, (mx('main') || mx('missile')) * 0.85);
  if (strat === 'balanced') return 320;
  return 60;
}
sim.stratOf = wpns => { const n = { missile: 0, main: 0, gun: 0 }; wpns.forEach(w => { n[w.type]++; }); const tot = wpns.length || 1;
  return n.missile / tot >= 0.5 ? 'kite' : n.gun / tot >= 0.5 ? 'brawl' : n.main / tot >= 0.5 ? 'sniper' : 'balanced'; };
sim.genRaider = function (S, st0, q0) {
  const R = D.RAID, tier = wpick(R.TIER_W), pool = R.TIER_POOL[tier], strat = st0 || pick(Object.keys(R.STRAT)), SG = R.STRAT[strat];
  const c = sim.genCrew(S, 1), lv = clamp(S.lv + ri(-15, 15), 1, D.LV_MAX);
  const ship = { wpn: [] };
  D.SLOTS.forEach(k => {
    let arr = partPool(k);
    if (k === 'engine' || k === 'hull') {   // 快的策略挑快的，堡壘挑慢的重的
      const key = k === 'engine' ? 'thrust' : 'spd', srt = arr.slice(pool[0] * arr.length | 0, Math.max(1, Math.ceil(pool[1] * arr.length))).sort((a, b) => (D.PARTS[a][key] || 0) - (D.PARTS[b][key] || 0));
      ship[k] = SG.spd > 1 ? srt[srt.length - 1 - ri(0, Math.min(1, srt.length - 1))] : SG.spd < 1 ? srt[ri(0, Math.min(1, srt.length - 1))] : pick(srt);
    } else ship[k] = fromPool(arr, pool);
  });
  const nW = ri(...R.TIER_WPN[tier]);
  for (let i = 0, g = 0; ship.wpn.length < nW && g < 80; g++) { const ty = wpick(SG.wt), id = fromPool(partPool('wpn', ty), pool); if (id && !ship.wpn.includes(id)) ship.wpn.push(id); }
  const look = { hull: pick(D.PAINT), trim: pick(D.NEON), glow: pick(D.NEON), stripe: ri(0, 3), decal: '' };
  return { id: 'r' + (S.nextId++), n: c.n, cl: c.look, sp: c.sp, lv, tier, strat, ship, look, q: q0 || pick(D.RAID_TAUNT) };
};
sim.raidState = S => { if (!S.raid) S.raid = { list: [], at: 0, win: 0, lose: 0, wt: {}, fw: 0 }; if (!S.friends) S.friends = []; return S.raid; };
sim.raidRefresh = function (S, paid) {
  const RD = sim.raidState(S), free = Date.now() - RD.at >= D.RAID.FREE_CD;
  if (!free && !paid) return false;
  if (!free) { if (S.cr < D.RAID.REFRESH_CR) return false; S.cr -= D.RAID.REFRESH_CR; } else RD.at = Date.now();
  /* 第 35 輪：戰術平均分配（5 種各 2 艘，順序打亂）；台詞 10 句都不一樣 */
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ks = Object.keys(D.RAID.STRAT), strats = shuf(Array.from({ length: D.RAID.N }, (_, i) => ks[i % ks.length])), qs = shuf(D.RAID_TAUNT);
  RD.list = []; for (let i = 0; i < D.RAID.N; i++) RD.list.push(sim.genRaider(S, strats[i], qs[i % qs.length]));
  return true;
};
sim.raidFreeLeft = S => Math.max(0, Math.ceil((sim.raidState(S).at + D.RAID.FREE_CD - Date.now()) / 1000));
// 好友代碼：船長名字、等級、頭像、零件、顏色、實際戰鬥數值
sim.exportCode = function (S) {
  const st = sim.stats(S), me = S.crew[0];
  const o = { v: 1, n: S.name, lv: S.lv, cl: me.look, sp: me.sp, ship: { hull: S.ship.hull, bridge: S.ship.bridge, bow: S.ship.bow, engine: S.ship.engine, cargo: S.ship.cargo, wpn: S.ship.wpn.slice() },
    look: { hull: S.look.hull, trim: S.look.trim, glow: S.look.glow, stripe: S.look.stripe, decal: '' },
    st: { hp: st.hp, armor: st.armor, eva: Math.round(st.eva * 10) / 10, speed: st.speed, fire: st.fire, rep: Math.round(st.repair * 100) / 100 },
    dr: sim.dronesOn(S), rl: (S.col && S.col.rl && sim.hasBld(S, 'relab') ? S.col.rl.on : []).slice(0, D.RELIC_ON), job: me.job,   /* 第 47 輪：無人機、遠古碎片、職業 */
    w: st.wpns.map(w => [w.id, Math.round(w.range), Math.round(w.cd / (1 + st.rateB + (w.rate || 0)) * 100) / 100, Math.round(Math.min(0.98, w.acc + st.accB) * 100) / 100, Math.round(w.dmg * (1 + (w.jobDmg || 0)) * (1 + st.dmgP / 100) * (st.dmgX || 1) * 10) / 10]) };
  return 'SF1-' + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
};
sim.importCode = function (S, code) {
  try {
    const raw = String(code || '').trim().replace(/\s+/g, ''); if (!raw.startsWith('SF1-')) return { err: '代碼格式不對' };
    const o = JSON.parse(decodeURIComponent(escape(atob(raw.slice(4)))));
    if (!o || !o.ship || !o.st || !Array.isArray(o.w)) return { err: '代碼格式不對' };
    const F = S.friends || (S.friends = []);
    if (F.length >= D.RAID.FRIEND_MAX) return { err: '好友最多 {n} 位' };
    const w = o.w.filter(x => Array.isArray(x) && D.PARTS[x[0]] && D.PARTS[x[0]].type).slice(0, 12).map(x => ({ id: x[0], type: D.PARTS[x[0]].type, fxc: D.PARTS[x[0]].fxc, range: clamp(+x[1] || 300, 100, 2500), cd: clamp(+x[2] || 1, 0.05, 10), acc: clamp(+x[3] || 0.7, 0.1, 0.98), dmg: clamp(+x[4] || 1, 0.1, 9999) }));
    const ship = { wpn: (o.ship.wpn || []).filter(id => D.PARTS[id]).slice(0, 12) }; D.SLOTS.forEach(k => { ship[k] = D.PARTS[o.ship[k]] && D.PARTS[o.ship[k]].slot === k ? o.ship[k] : null; });
    const hex = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '');
    const f = { id: 'f' + (S.nextId++), friend: 1, n: String(o.n || '???').slice(0, 16), lv: clamp(+o.lv || 1, 1, D.LV_MAX), cl: o.cl && typeof o.cl === 'object' ? o.cl : {}, sp: ['human', 'droid', 'cat'].includes(o.sp) ? o.sp : 'human', ship,
      look: { hull: hex(o.look && o.look.hull), trim: hex(o.look && o.look.trim), glow: hex(o.look && o.look.glow), stripe: clamp(+(o.look && o.look.stripe) || 0, 0, 3), decal: '' },
      st: { hp: clamp(+o.st.hp || 100, 10, 99999), eva: clamp(+o.st.eva || 2, 0, 25), speed: clamp(+o.st.speed || 80, 10, 999), fire: clamp(+o.st.fire || 1, 0.1, 99999), armor: clamp(+o.st.armor || 0, 0, 99), rep: clamp(+o.st.rep || 0, 0, 99) }, w, at: Date.now(),
      dr: (Array.isArray(o.dr) ? o.dr : []).filter(id => D.DRONES[id]).slice(0, D.DRONE_MAX), rl: (Array.isArray(o.rl) ? o.rl : []).filter(k => D.RELICS[k]).slice(0, D.RELIC_ON), job: D.JOBS.some(j => j.id === o.job) ? o.job : '' };
    ship.drones = Object.fromEntries(f.dr.map(id => [id, 1]));   /* 第 47 輪：好友的無人機也會畫出來 */
    f.strat = sim.stratOf(w); f.q = pick(D.RAID_TAUNT);
    F.push(f); return { f };
  } catch (e) { return { err: '代碼格式不對' }; }
};
sim.friendTier = (S, f) => { const r = sim.raidRatio(S, f); return r < 0.55 ? 'weak' : r < 1.05 ? 'mid' : r < 1.8 ? 'strong' : 'legend'; };
sim.raidRatio = (S, f) => { const st = sim.stats(S); return clamp(Math.sqrt((f.st.fire * f.st.hp) / Math.max(1, st.fire * st.hp)), 0.2, 5); };
// 開打時才把對手的數值校正成「相對於你現在的船」：r＝1 時你約 20 秒打沉它、它約 30 秒打沉你
sim.mkRaider = function (tgt, my) {
  const SG = D.RAID.STRAT[tgt.strat] || D.RAID.STRAT.balanced, raw = tgt.friend ? null : sim.shipRaw(tgt.ship);
  const r = tgt.friend ? clamp(Math.sqrt((tgt.st.fire * tgt.st.hp) / Math.max(1, my.fire * my.hp)), 0.2, 5) : D.RAID.TIER_R[tgt.tier], sr = Math.sqrt(r);
  const wpns = (tgt.friend ? tgt.w : raw.wpns).map(w => ({ id: w.id, type: w.type, fxc: w.fxc, range: w.range, cd: w.cd, acc: Math.min(0.95, w.acc + (tgt.friend ? 0 : tgt.lv * 0.003)), dmg: w.dmg, t: rnd(0.3, 1.2) }));
  const hp = Math.max(60, Math.max(5, my.fire) * 20 * sr * SG.hp);
  const want = my.hp / (30 / sr) * SG.dps, rawDps = wpns.reduce((a, w) => a + w.dmg / w.cd * w.acc, 0) || 1;
  wpns.forEach(w => { w.dmg *= want / rawDps; });
  const speed = tgt.friend ? tgt.st.speed : Math.round(raw.speed * SG.spd);
  return { raid: 1, type: 'raid', n: tgt.n, lv: tgt.lv, tier: tgt.tier, strat: tgt.strat, ship: tgt.ship, look: tgt.look, hp, max: hp, wpns, range: wpns.reduce((a, w) => Math.max(a, w.range), 0),
    eva: tgt.friend ? Math.min(25, tgt.st.eva) : raw.eva, spd: speed, hold: holdFor(tgt.strat, wpns), d: 1300, time: D.RAID.TIME, loot: 0, alive: true, t: 0,
    ...(tgt.friend ? { armor: tgt.st.armor || 0, rep: (tgt.st.rep || 0) / Math.max(1, tgt.st.hp) * hp, pal: (tgt.dr || []).some(id => (D.DRONES[id].fx || {}).palHeal) } : {}) };   /* 第 47 輪：好友的裝甲、維修（依 HP 比例換算）、聖騎士 */
};
sim.raidReward = (S, tgt) => Math.round(D.RAID.REWARD[tgt.friend ? sim.friendTier(S, tgt) : tgt.tier] * (1 + tgt.lv * 0.03) * (tgt.friend ? 2 : 1) / 10) * 10;
sim.startRaid = function (S, tgt) {
  const R = sim.startRun(S, { id: 'raid', raid: 1, title: tgt.n, cargo: '', wt: 0, diff: 5, stages: ['raid'], dist: 0, reward: 0 });
  R.raid = { tgt, reward: sim.raidReward(S, tgt), tier: tgt.friend ? sim.friendTier(S, tgt) : tgt.tier };
  return R;
};
sim.raidEnd = function (S, R) {
  const RD = sim.raidState(S), X = R.raid, tgt = X.tgt, win = R.result === 'win', out = { raid: 1, win, tgt, tier: X.tier, reward: X.reward, cr: 0, mats: {}, part: null, why: R.why, whyN: R.whyN };
  S.stats.runs++;
  if (win) {
    out.cr = X.reward; S.cr += out.cr; S.stats.earned += out.cr; S.hp = Math.max(1, Math.round(R.hp));
    RD.win++; RD.wt[X.tier] = (RD.wt[X.tier] || 0) + 1;
    const ks = Object.keys(D.MATS).filter(k => !D.MATS[k].noCraft), [a, b] = D.RAID.MATS[X.tier], hi = X.tier === 'legend' ? 5 : 3;
    for (let i = 0, n = ri(a, b); i < n; i++) { const k = pick(ks), q = ri(X.tier === 'legend' ? 2 : 1, hi); out.mats[k] = (out.mats[k] || 0) + q; }
    Object.entries(out.mats).forEach(([k, n]) => { S.col.bag[k] = (S.col.bag[k] || 0) + n; });
    const theirs = D.SLOTS.map(k => tgt.ship[k]).concat(tgt.ship.wpn || []).filter(id => id && D.PARTS[id] && !S.own[id]);
    if (tgt.friend) {   // 掠奪好友：一定拿到一個自己沒有的零件（好友船上沒有的話，從全部零件裡挑）
      RD.fw++; const pool = theirs.length ? theirs : Object.keys(D.PARTS).filter(id => !S.own[id]); if (pool.length) out.part = pick(pool);
      const f = S.friends.find(x => x.id === tgt.id); if (f) f.cd = Date.now() + D.RAID.FRIEND_CD;
    } else {
      if (theirs.length && Math.random() < D.RAID.PART_P[X.tier]) out.part = pick(theirs);
      RD.list = RD.list.filter(x => x.id !== tgt.id);
    }
    if (out.part) { S.own[out.part] = 1; sim.newPart(S, out.part); }
  } else {
    RD.lose++; S.stats.fails++;
    out.cr = -Math.min(S.cr, Math.round(X.reward * D.RAID.LOSE_K)); S.cr += out.cr;
    S.hp = R.hp <= 0 ? Math.max(1, Math.round(R.st.hp * 0.1)) : Math.max(1, Math.round(R.hp));
  }
  out.xp = win ? 40 + D.RAID.TIERS.indexOf(X.tier) * 25 : 10;
  out.lvUp = sim.gainXP(S, out.xp);
  return out;
};
// ================= 第 33 輪：勳章盒 =================
sim.achVal = function (S, k) {
  const RD = S.raid || { wt: {} }, wt = RD.wt || {};
  switch (k) {
    case 'wins': return S.stats.wins || 0; case 'boss': return S.stats.boss || 0; case 'adv': return S.advBest || 0;
    case 'raid': return RD.win || 0; case 'rmid': return (wt.mid || 0) + (wt.strong || 0) + (wt.legend || 0); case 'rstrong': return (wt.strong || 0) + (wt.legend || 0); case 'rlegend': return wt.legend || 0;
    case 'fw': return RD.fw || 0; case 'friends': return (S.friends || []).length; case 'pets': return Object.keys(S.room.pets).filter(k2 => S.room.pets[k2]).length;
    case 'anc_relic': case 'anc_qghost': case 'anc_whale': return ((S.stats.anc || {})[k.slice(4)]) || 0;
    case 'lv': return S.lv; case 'earned': return S.stats.earned || 0; case 'bj': return (S.bj && S.bj.n) || 0;
  }
  return 0;
};
sim.achDone = (S, a) => sim.achVal(S, a.k) >= a.v;
sim.achReady = S => D.ACH.some(a => !(S.ach || {})[a.id] && sim.achDone(S, a));
sim.achClaim = function (S, id) { const a = D.ACH.find(x => x.id === id); if (!a || !sim.achDone(S, a)) return 0; S.ach = S.ach || {}; if (S.ach[id]) return 0; S.ach[id] = 1; S.cr += a.cr; return a.cr; };
// ================= 第 34 輪 =================
// 古代 Boss 結算：星幣直接入帳、碎片直接進倉庫（冒險失敗也不會被收走）
sim.ancBank = function (S, R) {
  const got = (R.anc || []).map(id => { const n = ri(D.ANC.FRAG[0], D.ANC.FRAG[1]), cr = D.ANC.CR[id] || 0; S.cr += cr; S.stats.earned += cr; S.col.bag.relic = (S.col.bag.relic || 0) + n; S.stats.anc = S.stats.anc || {}; S.stats.anc[id] = (S.stats.anc[id] || 0) + 1; return { id, n, cr }; });
  R.anc = []; return got;
};
// 古代遺跡實驗室
sim.relicSt = S => { const c = S.col; if (!c.rl) c.rl = { own: {}, on: [] }; return c.rl; };
sim.relicOn = S => { const o = {}; if (!S.col || !S.col.rl || !sim.hasBld(S, 'relab')) return o; S.col.rl.on.forEach(k => { o[k] = 1; }); return o; };
sim.relicUnlock = function (S, k) { const R0 = D.RELICS[k], rl = sim.relicSt(S); if (!R0 || rl.own[k] || (S.col.bag.relic || 0) < R0.cost) return false; S.col.bag.relic -= R0.cost; rl.own[k] = 1; return true; };
sim.relicToggle = function (S, k) { const rl = sim.relicSt(S); if (!rl.own[k]) return false; if (rl.on.includes(k)) rl.on = rl.on.filter(x => x !== k); else { if (rl.on.length >= D.RELIC_ON) return false; rl.on.push(k); } return true; };
// 生化培養皿
sim.bioBudget = S => Object.keys(D.HEROES).reduce((a, id) => Math.max(a, D.STATS.reduce((q, k) => q + sim.heroSt(S, id)[k], 0)), 0);
sim.bioBase = S => { let best = null, bs = -1; Object.keys(D.HEROES).forEach(id => { const st = sim.heroSt(S, id), sm = D.STATS.reduce((q, k) => q + st[k], 0); if (sm > bs) { bs = sm; best = st; } }); return Object.assign({}, best); };
sim.bioMaxSt = S => Math.ceil(sim.bioBudget(S) * D.BIO.MAXK);
sim.bioCount = S => S.crew.filter(c => c.bio).length + (S.col.bioQ ? 1 : 0);
sim.bioOk = S => sim.hasBld(S, 'bio') && !S.col.bioQ && sim.bioCount(S) < D.BIO.MAX && S.crew.length < sim.crewMax() && S.cr >= D.BIO.CR && Object.entries(D.BIO.MAT).every(([k, n]) => (S.col.bag[k] || 0) >= n);
sim.bioStart = function (S) { if (!sim.bioOk(S)) return null; S.cr -= D.BIO.CR; Object.entries(D.BIO.MAT).forEach(([k, n]) => { S.col.bag[k] -= n; }); S.col.bioQ = { end: 0 }; return sim.bioTick(S); };   /* 第 36 輪：不用等，直接產出 */
sim.bioLeft = S => (S.col.bioQ ? Math.max(0, Math.ceil((S.col.bioQ.end - Date.now()) / 1000)) : 0);
sim.bioTick = function (S) {
  const q = S.col.bioQ; if (!q || Date.now() < q.end) return null;
  S.col.bioQ = null; const n = S.crew.filter(c => c.bio).length + 1;
  const c = { id: 'bio' + (S.nextId++), bio: 1, n: G.t('生化人') + '-' + String(n).padStart(2, '0'), sp: 'droid', st: sim.bioBase(S), trait: ri(0, D.TRAITS.length - 1), role: 'none', wage: D.BIO.WAGE,
    look: { g: Math.random() < 0.5 ? 'f' : 'm', hw: '', hair: pick(D.HAIR), hs: ri(0, D.HAIRSTYLES.length - 1), cy: 2, out: pick(D.NEON), skin: '#b9c4d6', eye: pick(D.NEON) } };
  S.crew.push(c); S.nw.crew = 1; return c;
};
// 生化船員能力：每項 MIN～上限，總和不超過總點數
sim.bioFix = function (S, st) { const mx = sim.bioMaxSt(S), bud = sim.bioBudget(S), o = {}; D.STATS.forEach(k => { o[k] = clamp(Math.round(+st[k] || 0), D.BIO.MIN, mx); });
  let over = D.STATS.reduce((a, k) => a + o[k], 0) - bud; while (over > 0) { const k = D.STATS.reduce((a, q) => (o[q] > o[a] ? q : a), D.STATS[0]); if (o[k] <= D.BIO.MIN) break; o[k]--; over--; } return o; };
// 寵物訓練所：交換兩隻寵物的能力（一般寵物記在 S.room.psk，自選寵物直接換 cp.sk）
sim.petSk = (S, id) => (S.room.cp && S.room.cp[id] ? S.room.cp[id].sk : (S.room.psk && S.room.psk[id]) || D.PET_SK_OF[id]);
sim.petSwap = function (S, a, b) {
  if (!a || !b || a === b || !S.room.pets[a] || !S.room.pets[b] || S.cr < D.PET_SWAP || !sim.hasBld(S, 'pettrain')) return false;
  const ka = sim.petSk(S, a), kb = sim.petSk(S, b), set = (id, k) => { if (S.room.cp && S.room.cp[id]) S.room.cp[id].sk = k; else { S.room.psk = S.room.psk || {}; S.room.psk[id] = k; } };
  set(a, kb); set(b, ka); S.cr -= D.PET_SWAP; return true;
};

// ================= 第 39 輪：練習靶場（不限時間、靶船沒有武器、打不死，只量 DPS）=================
// 靶船外觀：每個部位挑「HP＋裝甲」最高的零件（同分挑貴的）
sim.dummyShip = function () {
  const sc = p => (p.hp || 0) + (p.armor || 0) * 40 + (p.cost || 0) / 1e6;
  const best = slot => Object.keys(D.PARTS).filter(id => D.PARTS[id].slot === slot).sort((a, b) => sc(D.PARTS[b]) - sc(D.PARTS[a]))[0];
  return { hull: best('hull'), bridge: best('bridge'), bow: best('bow'), engine: best('engine'), cargo: best('cargo'), wpn: [] };
};
function mkDummy() {
  return { prac: 1, type: 'raid', n: '靶船', ship: sim.dummyShip(), look: { hull: '#c8ccd8', trim: '#ff9a3c', glow: '#ff9a3c', stripe: 2, decal: '' }, hp: 1e9, max: 1e9, wpns: [], range: 0, eva: 0, spd: 0, hold: 150, d: 1500, time: Infinity, loot: 0, t: 0, alive: true };
}
sim.startPractice = function (S) {
  const R = sim.startRun(S, { id: 'prac', title: '練習靶場', cargo: '', wt: 0, diff: 1, stages: ['prac'], dist: 0, reward: 0 });
  R.hp = R.st.hp; R.prac = { mode: null, dmg: 0, hits: 0, miss: 0, ev: [], first: null };
  return R;
};
// mode：'int' 攔截（右邊迎面衝來）／'chase' 追擊（左邊後方，慢慢追上）
sim.pracGo = function (R, mode) {
  if (R.si < 0) sim.step(R, 0.001);
  const en = R.ens[0]; R.prac = { mode, dmg: 0, hits: 0, miss: 0, ev: [], first: null, t0: R.t };
  en.d = mode === 'int' ? 1500 : -1250; R.shots = []; R.cds = R.st.wpns.map(() => rnd(0, 0.4));
};
// avg＝從第一發開火起算的平均 DPS；now＝最近 5 秒
sim.pracDps = function (R) {
  const P = R.prac, now = R.t; P.ev = P.ev.filter(e => now - e[0] <= 5);
  const el = P.first == null ? 0 : now - P.first;
  return { avg: el > 0.5 ? P.dmg / el : 0, now: el > 0.5 ? P.ev.reduce((a, e) => a + e[1], 0) / Math.min(5, el) : 0, el, dmg: P.dmg, hits: P.hits, miss: P.miss, fight: P.mode ? now - P.t0 : 0, d: R.ens[0] ? Math.abs(R.ens[0].d) : 0 };
};

// ================= 第 45 輪：怪物圖鑑 =================
sim.dexOf = S => (S.dex = S.dex || { seen: {}, got: {} });
sim.dexKey = e => (e.prac || e.raid ? null : e.boss ? 'b_' + e.boss : e.type === 'alien' ? 'a_' + (e.sp || 'eye') : D.ENEMY[e.type] ? 'e_' + e.type : null);
sim.dexSee = function (S, e) { const k = sim.dexKey(e), X = sim.dexOf(S); if (!k || X.seen[k] || !D.DEX.some(x => x.k === k)) return null; X.seen[k] = 1; return k; };
sim.dexCan = (S, k) => { const X = sim.dexOf(S); return !!X.seen[k] && !X.got[k]; };
sim.dexReady = S => D.DEX.some(x => sim.dexCan(S, x.k));
sim.dexClaim = function (S, k) { const x = D.DEX.find(y => y.k === k); if (!x || !sim.dexCan(S, k)) return 0; sim.dexOf(S).got[k] = 1; S.cr += x.cr; S.stats.earned = (S.stats.earned || 0) + x.cr; return x.cr; };
sim.dexName = k => { const id = k.slice(2); return k[0] === 'b' ? D.BOSSES[id].n : k[0] === 'a' ? (D.ALIENS.find(a => a.id === id) || {}).n : D.ENEMY[id].n; };
})();
