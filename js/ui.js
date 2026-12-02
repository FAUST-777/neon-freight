// 介面：主畫面、各功能面板、跑船、劇情、系統設定
window.G = window.G || {};
(function () {
const G = window.G, D = G.D, sim = G.sim, Dr = G.draw, t = G.t;
const UI = G.UI = { panel: null, tab: 'hull', mus: 'dock', speed: 1, R: null };
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = n => Math.round(n).toLocaleString('en-US');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));   // 第 34 輪
const fn = id => t(D.FAC[id].n);
const pn = id => t(D.PARTS[id].n);
const cname = c => (c.me ? S.name : c.nk ? (G.settings.lang === 'en' ? t(c.nk[1]) + ' ' + t(c.nk[0]) : t(c.nk[0]) + t(c.nk[1])) : t(c.n));
let S = null, noSave = false;
const save = () => { if (!noSave && S) { S.last = Date.now(); sim.save(S); } };
UI.debug = () => ({ S, R: UI.R });

// ---------------- 小工具 ----------------
let toastT = 0;
function toast(msg, cls) { const el = $('#toast'); el.textContent = msg; el.className = cls || ''; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 2600); }
function modal(html, lock) { $('#modalBody').classList.remove('wide'); $('#modalBody').innerHTML = html; $('#modal').hidden = false; UI.modalLock = !!lock; drawPortraits($('#modalBody')); }
function closeModal() { $('#modal').hidden = true; UI.modalLock = false; }
const crewById = id => S.crew.find(c => c.id === id) || (S.bar || []).find(c => c.id === id) || (UI.talkHero && UI.talkHero.id === id ? UI.talkHero : null);
function drawPortraits(root) {
  root.querySelectorAll('canvas[data-pt]').forEach(cv => { const c = cv.dataset.pt === 'hero' ? UI.talkHero : crewById(cv.dataset.pt); if (c) Dr.portrait(cv, c); });
  root.querySelectorAll('canvas[data-ptx]').forEach(cv => { const c = (UI.ptx || {})[cv.dataset.ptx]; if (c) Dr.portrait(cv, c); });   /* 第 33 輪：掠奪名單的船長 */
  root.querySelectorAll('canvas[data-ptlook]').forEach(cv => { const me = S.crew[0]; Dr.portrait(cv, { id: 'me', sp: 'human', look: Object.assign({}, me.look, { hw: cv.dataset.ptlook }) }); });
}
const pt = c => `<canvas width="64" height="64" data-pt="${c.id}"></canvas>`;   // 像素紙娃娃：64×64 格放大顯示
const repTxt = (f, n) => `<span style="color:${D.FAC[f].c}">${fn(f)} ${n > 0 ? '+' : ''}${n}</span>`;

// ---------------- 上方列、按鈕 ----------------
const NAV_TOP = [['missions', '📦', '任務'], ['yard', '🛠️', '改造飛船'], ['perk', '✨', '強化星盤'], ['crew', '👥', '查看船內'], ['map', '🌌', '星際地圖']];
const NAV_BOT = [['room', '🐾', '艦長室'], ['market', '🏪', '星球碼頭'], ['bar', '🍸', '星際酒吧'], ['adv', '⚔️', '星際冒險'], ['colony', '🪐', '星球殖民']];   // 第 21 輪：交易所搬進殖民地，原位置改成星際冒險
const NAV_HIDDEN = [['stock', '📈', '星際交易所']];
function topbar() {
  const st = sim.stats(S), here = D.ST[S.station], need = D.LV_NEED(S.lv);
  // 第 9 輪：左上主角頭像＋等級＋經驗條＋名字，旁邊列任務會用到的船數值
  $('#dockme').innerHTML = `<button class="avatar ${S.pts ? 'ptblink' : ''}" data-profile title="${esc(t('個人檔案'))}"><canvas width="64" height="64" data-pt="me"></canvas><span class="lvb">Lv.${S.lv}</span>${S.pts ? '<i class="ptdot"></i>' : ''}</button>
    <div class="mi"><div class="mn">${S.name ? `<button class="pname" data-profile>${esc(S.name)}</button>` : ''}<span class="xpb" title="${S.xp}/${need} XP"><i style="width:${Math.min(100, Math.round(S.xp / need * 100))}%"></i></span></div>
    <div class="mstat"><span class="c-hp">🛡${t('船體HP')} <b>${Math.ceil(S.hp)}/${st.hp}</b></span><span class="c-spd">⚡${t('速度')} <b>${st.speed}</b></span><span class="c-cap ${st.free < 0 ? 'bad' : ''}">📦${t('可裝貨')} <b>${st.free}${st.cold ? '❄' : ''}</b></span><span class="c-arm">🧱${t('裝甲')} <b>${st.armor}</b></span><span class="c-fire">🎯${t('火力')} <b>${st.fire}</b></span></div></div>`;
  drawPortraits($('#dockme')); placeDockMe(); navs();
  $('#brand').innerHTML = t('星際貨運') + (G.settings.lang === 'en' ? '' : '<small>STAR FREIGHT</small>');
  $('#res').innerHTML = `<span>💰 <b>${fmt(S.cr)}</b></span><span>📍 ${t(here.n)}</span>`;
  const h = $('.top').offsetHeight; if (h) document.documentElement.style.setProperty('--toph', h + 'px');
}
// 第 10 輪：頭像卡片放在主畫面飛船的左上方（跟著畫面大小算位置）
function placeDockMe() {
  const el = $('#dockme'); if (!el || !LW) return;
  const kk = Math.min(LW / 900, LH / 600) * 1.25 * PX, cx = LW * 0.45 * PX, cy = LH * 0.47 * PX;
  const nav = $('#topnav'), minTop = nav ? nav.getBoundingClientRect().bottom + 6 : 120;
  const w = el.offsetWidth || 260, h = el.offsetHeight || 80;
  let x = cx - 150 * kk, y = cy - 128 * kk - h;   // 第 28 輪：卡片再往上，不擋無人機（第 29 輪無人機放大，再往上）
  const dr = S.drones && sim.dronesOn(S).length > 0, drTop = cy - 128 * kk;   // 第 29 輪：無人機的上緣
  if (innerHeight > innerWidth || (dr && Math.max(minTop, y) + h > drTop)) {   // 第 13 輪：手機直式放在飛船正下方（不擋飛船和右上的星球）；第 29 輪：桌機畫面太矮、卡片會蓋到無人機時也放到飛船下方
    const bot = $('#botnav'), maxB = bot ? bot.getBoundingClientRect().top - 6 : innerHeight - 90;
    x = cx - w / 2; y = Math.min(cy + 140 * kk, maxB - h);   // 第 18 輪：再往下移，不擋開場飛船
  }
  x = Math.max(8, Math.min(innerWidth - w - 8, x)); y = Math.max(minTop, y);
  el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
}
// 第 18 輪：船體 HP 低於 80% → 星球碼頭、修船按鈕亮紅點
const needRepair = () => S.hp < sim.stats(S).hp * 0.8;
// 第 50 輪：任務板上有冷凍任務、但你沒有任何冷凍貨艙 → 星球碼頭和冷凍艙閃爍提示去買
const needCold = () => ((S.missions || []).some(m => m.cold) || ((sim.storyMission(S) || {}).cold)) && !sim.stats(S).cold && !Object.keys(S.own).some(id => S.own[id] && D.PARTS[id] && D.PARTS[id].cold);
function navs() {
  const lowHp = needRepair();
  const b = ([id, ic, n]) => `<button data-nav="${id}" class="${UI.panel === id ? 'on' : ''} ${(id === 'missions' && !S.stats.runs) || (id === 'market' && needCold()) ? 'blink' : ''} ${(id === 'missions' && (sim.storyMission(S) || sim.bossMissions(S).length)) || (S.nw && S.nw[id]) || (id === 'market' && lowHp) || (id === 'colony' && sim.stkUp(S)) || (id === 'room' && (sim.achReady(S) || sim.dexReady(S))) ? 'dot' : ''}"><span class="ic">${ic}</span>${t(n)}</button>`;
  $('#topnav').innerHTML = NAV_TOP.map(b).join('');
  $('#botnav').innerHTML = NAV_BOT.map(b).join('');
}
function openPanel(id) {
  if (S.nw && S.nw[id]) { S.nw[id] = 0; save(); }   // 第 12 輪：打開就清掉紅點
  if (id === 'adv') UI.advMode = null;   /* 第 33 輪：每次進來先選路線 */
  if (id === 'colony') UI.colLook = false;
  if (id === 'market') UI.mfilt = 'all';   // 第 18 輪：配件篩選每次進來都重置
  if (id === 'yard') UI.fresh = {};
  UI.panel = id; $('#panel').hidden = false; renderPanel(); navs();
}
function closePanel() { UI.panel = null; $('#panel').hidden = true; navs(); }
function renderPanel() {
  if (!UI.panel) return;
  const title = [...NAV_TOP, ...NAV_BOT, ...NAV_HIDDEN].find(n => n[0] === UI.panel);
  $('#ptitle').textContent = title ? title[1] + ' ' + t(title[2]) : '';
  const body = { missions: pMissions, yard: pYard, perk: pPerk, crew: pCrew, map: pMap, room: pRoom, market: pMarket, bar: pBar, stock: pStock, colony: pColony, adv: pAdv }[UI.panel]();
  const sc = $('#pbody').scrollTop;
  $('#pbody').innerHTML = body; $('#pbody').scrollTop = sc;
  drawPortraits($('#pbody'));
  if (UI.panel === 'stock') drawSparks();
  if (UI.panel === 'room' || UI.panel === 'colony') drawRoomIcons($('#pbody'));
  if (UI.panel === 'colony' || UI.panel === 'yard') drawDroneIcons($('#pbody'));
  if (UI.panel === 'adv') { drawShipThumbs($('#pbody')); setTimeout(() => { if (UI.panel === 'adv') drawShipThumbs($('#pbody')); }, 700); }
}

// ---------------- 任務 ----------------
function stageIcons(m) { return `<span class="stg">${m.stages.map(s => `<i title="${esc(t(D.stage(s).n))}">${D.stage(s).i}</i>`).join('')}</span>`; }
// 第 11 輪：委託人（陣營 LOGO＋名稱；不屬於集團的劇情委託人用 org）
const whoTag = (fac, org, sz) => (org ? `<span class="org">📡 ${t(org)}</span>` : fac ? `${D.logoSVG(fac, sz || 18)}<span style="color:${D.FAC[fac].c}">${fn(fac)}</span>` : '');
const destN = m => t(m.toN || D.ST[m.to].n);
function missionCard(m) {
  const f = D.FAC[m.fac], bad = sim.check(S, m), reward = m.reward, special = m.story != null || m.fboss;
  const reps = special ? '' : [repTxt(m.fac, Math.round(m.diff * D.REP_GAIN)), ...f.rival.map(r => repTxt(r, -Math.ceil(m.diff * D.REP_RIVAL)))].join('　');
  const req = m.req ? (m.req.spd ? t('速度 ≥ {n}', { n: m.req.spd }) : m.req.fire ? t('武裝 ≥ {n}', { n: m.req.fire }) : '') : '';
  const B = m.fboss ? D.BOSSES[D.FBOSS[m.fboss].boss] : null;
  const prize = m.fboss ? [`🔩 ${t(pn(D.FBOSS[m.fboss].part))}`, `🐾 ${t('自選寵物（外型＋技能）')}`] : m.story != null ? [D.STORY_WPN[m.story] && !S.own[D.STORY_WPN[m.story]] ? `🎯 ${t(pn(D.STORY_WPN[m.story]))}` : '', D.STORY[m.story].hero ? `👤 ${t(D.HEROES[D.STORY[m.story].hero].n)} ${t('加入')}` : ''].filter(Boolean) : [];
  return `<div class="card ${m.story != null ? 'story' : ''} ${m.fboss ? 'bossc' : ''}">
    <h3><span class="mtitle">${t(m.title || m.cargo)}</span>${m.tag ? `<span class="tag ${special ? 'warn' : ''}">${m.story != null ? '★ ' : m.fboss ? '👑 ' : ''}${t(m.tag)}</span>` : ''}${m.cold ? `<span class="tag" style="color:#4dd2ff">❄ ${t('冷凍')}</span>` : ''}<span class="sp"></span><span class="money">💰 ${fmt(reward)}</span></h3>
    <div class="msub">${whoTag(m.fac, m.org)}</div>
    ${B ? `<div class="row small"><span>👑 ${t(B.n)}</span><span>⏱ ${t('限時 {n} 秒', { n: B.time })}</span><span class="warn">${t(D.BOSS_KIND_N[B.kind])}</span>${req ? `<span class="warn">⚠ ${req}</span>` : ''}</div>`
      : `<div class="row small"><span>📦 ${t(m.cargo)}・${t('需容量 {n}', { n: m.wt })}</span><span>➜ ${destN(m)}（${t('距離')} ${m.dist}）</span><span>${t('難度')}：${t(D.DIFF_N[m.diff])}</span>${req ? `<span class="warn">⚠ ${req}</span>` : ''}</div>`}
    ${prize.length ? `<div class="row small prize">🎁 ${t('獎勵')}：${prize.join('　')}</div>` : ''}
    <div class="row small" style="margin-top:4px">${stageIcons(m)}<span class="sp"></span>${reps}</div>
    <div class="row" style="margin-top:6px"><span class="reasons">${bad.map(esc).join('・')}</span><span class="sp"></span><button class="primary" data-go="${m.id}" ${bad.length ? 'disabled' : ''}>${t('出發')} ▶</button></div></div>`;
}
// 第 50 輪：被隕石砸沉 → 提示要裝更多副炮（只有副炮能打碎隕石）
const rockTip = out => (out.why === '被隕石砸沉了' ? `<div class="rocktip">☄️ <b>${t('武器不足，需要裝備更多副炮打隕石')}</b><small>${t('只有副炮能把隕石打碎；副炮越多、射速越快，越不會被砸到。')}</small></div>` : '');
// 第 18 輪：修船按鈕（金額加 $、錢不夠提示、沒錢可免費維修，CD 300 秒）
const freeLeft = () => Math.max(0, Math.ceil(((S.freeRepAt || 0) - Date.now()) / 1000));
function repairUI(short) {
  const st = sim.stats(S), cost = sim.repairCost(S), dot = needRepair() ? 'dot' : '';
  if (cost <= 0) return `<button class="repbtn" disabled>✔ ${t('船體完好')}</button>`;
  if (S.cr >= cost) return `<button class="repbtn ${dot}" data-repair>🔧 ${t(short ? '修理' : '全部修好')} <b class="repcost">-$${fmt(cost)}</b></button>`;
  const left = freeLeft();
  const lack = `<span class="bad small repnote">💸 ${t('星幣不足！修好要 {a}，你只有 {b}', { a: '$' + fmt(cost), b: '$' + fmt(S.cr) })}</span>`;
  if (!left) return `${lack}<button class="primary repbtn ${dot}" data-freerep>🆓 ${t('免費維修')}</button>`;
  return `${lack}<span class="warn small repnote">⏳ ${t('請等待 {n} 秒後免費維修', { n: `<b data-freet>${left}</b>` })}</span>${S.cr > 0 ? `<button class="repbtn" data-repair>🔧 ${t('先修一部分')} <b class="repcost">-$${fmt(S.cr)}</b></button>` : ''}`;
}
function pMissions() {
  sim.refreshMissions(S);
  const st = sim.stats(S), sm = sim.storyMission(S);
  const left = Math.max(0, Math.ceil(D.MISSION_REFRESH - S.missionsT));
  return `<div class="row small" style="margin-bottom:8px"><span class="c-hp">🛡 ${t('船體HP')} ${Math.ceil(S.hp)}/${st.hp}</span><span class="c-spd">⚡ ${t('速度')} ${st.speed}</span><span class="c-cap">📦 ${t('可用容量')} ${st.free}/${st.total}</span><span class="c-fire">🎯 ${t('火力')} ${st.fire}</span><span class="sp"></span>
    ${sim.repairCost(S) > 0 ? repairUI(true) : ''}<span class="muted" id="mRef">${t('{n} 秒後刷新', { n: left })}</span></div>
    ${sm ? missionCard(sm) : ''}${sim.bossMissions(S).map(missionCard).join('')}${S.missions.map(missionCard).join('') || `<p class="muted">${t('目前沒有任務。')}</p>`}
    <p class="muted small">${t('完成任務會讓委託陣營聲望上升，但它的對手陣營聲望會下降。聲望太低（{n} 以下）的陣營不會給你任務。', { n: D.REP_BAN })}</p>`;
}

// ---------------- 改造飛船 ----------------
// 第 15 輪：武器照 DPS（傷害÷冷卻×命中）排序，越下面越強；非武器維持原順序
// 第 38 輪：非武器零件也照強弱排序（越強越下面）：HP、裝甲、閃避、命中、推力、容量、碎石、冷凍各自換算成分數
const dpsOf = id => { const p = D.PARTS[id]; return p.slot === 'wpn' ? p.dmg / p.cd * p.acc : (p.hp || 0) + (p.armor || 0) * 30 + (p.eva || 0) * 25 + (p.acc || 0) * 6 + (p.thrust || 0) + (p.cap || 0) * 2 + (p.rock || 0) * 0.5 + (p.cold ? 10 : 0) + ((p.spd || 1) - 1) * 200; };
const byDps = (a, b) => dpsOf(a) - dpsOf(b);
// 第 9 輪：數值改成彩色標籤（船體HP 綠、速度 青、裝甲 灰藍、容量 橘、火力 紅、閃避 紫、命中 黃）
const chip = (c, txt) => `<span class="sx ${c}">${txt}</span>`;
const STAT_LINE = p => [p.hp ? chip('c-hp', '🛡' + t('船體HP {n}', { n: p.hp })) : '', p.spd ? chip('c-spd', '⚡' + t('船身速度 ×{n}', { n: p.spd })) : '', p.armor ? chip('c-arm', '🧱' + t('裝甲 +{n}', { n: p.armor })) : '', p.thrust ? chip('c-spd', '⚡' + t('推力 {n}', { n: p.thrust })) : '', p.eva ? chip('c-eva', '💨' + t('閃避 +{n}%', { n: p.eva })) : '', p.acc && p.slot !== 'wpn' ? chip('c-acc', '◎' + t('命中 +{n}%', { n: p.acc })) : '', p.seats ? chip('c-seat', t('貨運座位 {n}', { n: p.seats })) : '', p.cap ? chip('c-cap', '📦' + t('容量 +{n}', { n: p.cap })) : '', p.cold ? chip('c-cold', t('❄ 冷凍')) : '', p.rock ? chip('c-arm', '☄' + t('隕石傷害 -{n}%', { n: p.rock })) : '', p.hpF ? chip('c-hp', '🛡' + t('船體HP +{n}', { n: p.hpF })) : '', p.spdK ? chip('c-spd', '⚡' + t('速度 {n}%', { n: Math.round(p.spdK * 100) })) : '', p.repr ? chip('c-hp', '🔧' + t('航行維修 +{n}/秒', { n: p.repr })) : '',
  p.range ? chip('c-fire', '🎯' + t('射程 {a}・射速 {b}/s・傷害 {c}・命中 {d}%', { a: p.range, b: (1 / p.cd).toFixed(1), c: p.dmg, d: Math.round(p.acc * 100) })) : '', p.slot !== 'hull' && p.slot !== 'cargo' && p.w ? chip('c-w', '📦' + t('佔容量 {n}', { n: p.w })) : ''].filter(Boolean).join('');
// 換上這個零件後的速度／容量／火力（跟現在比）
function partDelta(id) {
  const p = D.PARTS[id], cur = sim.stats(S), ship = Object.assign({}, S.ship, { wpn: S.ship.wpn.slice() });
  if (p.slot === 'wpn') ship.wpn.push(id); else ship[p.slot] = id;
  const nx = sim.stats(Object.assign({}, S, { ship })), d = (a, b, c, ic) => (a === b ? '' : `<span class="dl ${c}">${ic} ${a}→<b class="${b > a ? 'up' : 'down'}">${b}</b></span>`);
  return d(cur.speed, nx.speed, 'c-spd', '⚡') + d(cur.free, nx.free, 'c-cap', '📦') + (p.slot === 'wpn' ? d(cur.fire, nx.fire, 'c-fire', '🎯') : d(cur.hp, nx.hp, 'c-hp', '🛡'));
}
function partRow(id, mode) {
  const p = D.PARTS[id], eq = p.slot === 'wpn' ? S.ship.wpn.includes(id) : S.ship[p.slot] === id;
  const fac = p.fac ? D.FAC[p.fac] : null;
  let btn = '';
  if (mode === 'yard') {
    btn = p.slot === 'wpn' ? `<button data-wtoggle="${id}" class="${eq ? 'on' : ''}">${eq ? t('卸下') : t('裝上')}</button>` : eq ? `<span class="good small">${t('使用中')}</span>` : `<button data-equip="${id}">${t('裝上')}</button>`;
    if (p.slot !== 'wpn') btn = `<div class="bcol">${btn}${sim.hasSkin(S, id) ? `<span class="muted small">🎨 ${t('外觀已擷取')}</span>` : `<button class="small" data-skin="${id}" ${S.cr < D.SKIN_COST(p) ? 'disabled' : ''}>🎨 ${t('擷取外觀')} ${fmt(D.SKIN_COST(p))}</button>`}</div>`;
  }
  else {
    const own = S.own[id], lock = p.fac && S.rep[p.fac] < p.rep;
    btn = own ? (eq || D.START_PARTS.includes(id) ? `<span class="muted small">${t('已擁有')}</span>` : `<button data-sell="${id}">${t('賣出')} ${fmt(p.cost / 2)}</button>`)
      : lock ? `<span class="bad small">🔒 ${t('需要聲望 {n}', { n: p.rep })}</span>` : `<button class="primary" data-buy="${id}" ${S.cr < p.cost ? 'disabled' : ''}>💰 ${fmt(p.cost)}</button>`;
  }
  const coldB = mode === 'shop' && id === 'c_cold' && !S.own[id] && needCold();   /* 第 50 輪 */
  return `<div class="part ${eq ? 'eq' : ''} ${p.gift ? 'giftp' : ''} ${coldB ? 'coldb' : ''}"><img class="pthumb" src="${Dr.partURL(id, S.look)}" alt=""><div class="pi"><b>${fac ? D.logoSVG(p.fac, 16) + ' ' : ''}${t(p.n)}</b>${p.type ? ` <span class="tag small">${t(D.WTYPE_N[p.type])}</span>` : ''}${p.gift ? ` <span class="tag small warn">${t('獎勵')}</span>` : ''}${mode === 'yard' && UI.fresh && UI.fresh[id] ? ' <span class="tag small newt">NEW</span>' : ''}${coldB ? ` <span class="tag small newt">❄ ${t('冷凍任務需要')}</span>` : ''}<div class="sxs">${STAT_LINE(p)}${eq ? '' : partDelta(id)}</div><small>${t(p.d)}</small></div>${btn}</div>`;
}
function statsBox(st) {
  const over = st.free < 0;
  return `<div class="kv">
    <span>📦 ${t('容量')}</span><b class="${over ? 'bad' : ''}">${t('零件佔 {a}／總共 {b}', { a: st.used, b: st.total })}</b>
    <span></span><div class="bar ${over ? 'over' : ''}"><i style="width:${Math.min(100, st.used / Math.max(1, st.total) * 100)}%"></i></div>
    <span class="c-cap">🧳 ${t('可裝貨')}</span><b class="${over ? 'bad' : 'c-cap'}">${st.free}${st.cold ? ' ❄' : ''}</b><span class="c-hp">🛡 ${t('船體HP')}</span><b class="c-hp">${st.hp}</b>
    <span class="c-arm">🧱 ${t('裝甲')}</span><b class="c-arm">${st.armor}</b><span class="c-spd">⚡ ${t('速度')}</span><b class="c-spd">${st.speed}</b>
    <span class="c-eva">💨 ${t('閃避')}</span><b class="c-eva">${Math.round(st.eva)}%</b><span class="c-fire">🎯 ${t('火力')}</span><b class="c-fire">${st.fire}</b>
    <span>📏 ${t('最遠射程')}</span><b>${st.range}</b><span>🔧 ${t('航行維修')}</span><b>${st.repair.toFixed(1)}/s</b>
  </div><p class="muted small">${t('主船身和貨倉提供容量，其他零件（艦橋、艦首、引擎、武器）會佔用容量，剩下的才能裝貨。船員不佔容量。速度＝(40＋引擎推力)×船身速度×領航長加成。')}</p>`;
}
const PC_SLOTS = ['hull', 'bridge', 'bow', 'engine', 'cargo', 'wpn'];
// 第 34 輪：一次擷取全部外觀（擁有、還沒擷取的非武器零件）
const skinTodo = () => Object.keys(D.PARTS).filter(id => S.own[id] && D.PARTS[id].slot !== 'wpn' && !sim.hasSkin(S, id));
function skinAllBtn() { const ids = skinTodo(), tot = ids.reduce((a, id) => a + D.SKIN_COST(D.PARTS[id]), 0); return ids.length ? `<div class="row"><button class="primary" data-skinall ${S.cr < tot ? 'disabled' : ''}>🎨 ${t('購買全部外觀')}（${ids.length}${t('個')}，💰${fmt(tot)}）</button></div>` : `<p class="muted small">✔ ${t('擁有的零件外觀都擷取了')}</p>`; }
function pYard() {
  const st = sim.stats(S), tabs = [...D.SLOTS, 'wpn', 'drone', 'look'];   // 第 28 輪：無人機格
  // 第 18 輪：新零件 → 分類按鈕紅點；看了那個分類就清掉（這次打開期間零件旁邊留「NEW」）
  S.nwp = S.nwp || {}; UI.fresh = UI.fresh || {};
  const newSlot = {}; Object.keys(S.nwp).forEach(id => { if (D.PARTS[id]) newSlot[D.PARTS[id].slot] = 1; else delete S.nwp[id]; });
  if (newSlot[UI.tab]) { Object.keys(S.nwp).forEach(id => { if (D.PARTS[id].slot === UI.tab) { UI.fresh[id] = 1; delete S.nwp[id]; } }); save(); }
  let list = '';
  if (UI.tab === 'drone') {
    list = Object.entries(D.DRONES).map(([id, dd]) => { const own = (S.drones || {})[id], on = sim.droneOn(S, id);
      return `<div class="part ${on ? 'eq' : ''} ${own ? '' : 'lockp'}"><canvas class="pthumb" width="96" height="64" data-dronei="${id}"></canvas><div class="pi"><b>${t(dd.n)}${on ? ` <span class="tag small">${t('裝備中')}</span>` : ''}</b><span class="sxs">${chip('c-fire', t(dd.d))}</span><small class="muted">${on ? t(sim.dronesOn(S).indexOf(id) === 0 ? '先裝上的，飛在飛船後方' : '後裝上的，飛在飛船前方') : t('無人機最多同時裝 {n} 台', { n: D.DRONE_MAX })}</small></div>${!own ? `<span class="muted small dlock">🔒 ${t('到「星球殖民」的無人機建造場製作')}</span>` : `<button class="${on ? '' : 'primary'}" data-dronetg="${id}">${on ? t('卸下') : t('裝上')}</button>`}</div>`; }).join('')
      + `<p class="muted small">${t('無人機不佔武器格和容量。機身和噴火的顏色在「外觀 → 無人機顏色」調整。')}</p>`;
  } else if (UI.tab === 'look') {
    const L = S.look, sw = (k, arr) => `<button class="${!L[k] ? 'on' : ''}" data-look="${k}" data-v="">${t('原色')}</button>` + arr.map(c => `<button class="swatch ${L[k] === c ? 'on' : ''}" style="background:${c}" data-look="${k}" data-v="${c}"></button>`).join('');   // 第 14 輪：原色＝美術圖不染
    const lp = S.lookPart || {};
    const skins = D.SLOTS.map(k => { const ids = Object.keys(D.PARTS).filter(id => D.PARTS[id].slot === k && sim.hasSkin(S, id)); return `<div class="row skrow"><span class="skl">${t(D.SLOT_N[k])}</span><button data-lpart="${k}" data-v="" class="${!lp[k] ? 'on' : ''}">${t('跟著裝備')}</button>${ids.map(id => `<button data-lpart="${k}" data-v="${id}" class="${lp[k] === id ? 'on' : ''}">${t(D.PARTS[id].n)}</button>`).join('')}</div>`; }).join('');
    list = `<div class="card"><h3>🧩 ${t('零件外觀')}</h3>${skinAllBtn()}<p class="muted small">${t('買到的零件可以在「改造飛船」付錢擷取外觀，之後不管裝什麼零件，都能在這裡選喜歡的外觀。只改樣子，不影響數值。')}</p>${skins}</div>
      <div class="card"><h3>${t('船身塗裝')}</h3><div class="row">${sw('hull', D.PAINT)}<input type="color" data-lookc="hull" value="${L.hull || '#3f5f5c'}"></div></div>
      <div class="card"><h3>🖌 ${t('各部位顏色')}</h3><p class="muted small">${t('每個部位都可以自己選顏色；選「跟船身」就用上面的船身塗裝。')}</p>${PC_SLOTS.map(k => { const pc = (L.pc || {})[k]; return `<div class="row skrow"><span class="skl">${t(k === 'wpn' ? '武器' : D.SLOT_N[k])}</span><button data-pc="${k}" data-v="" class="${!pc ? 'on' : ''}">${t('跟船身')}</button>${D.PAINT.map(c => `<button class="swatch ${pc === c ? 'on' : ''}" style="background:${c}" data-pc="${k}" data-v="${c}"></button>`).join('')}<input type="color" data-pcc="${k}" value="${pc || L.hull || '#3f5f5c'}"></div>`; }).join('')}</div>
      <div class="card"><h3>🛸 ${t('無人機顏色')}</h3><div class="row skrow"><span class="skl">${t('機身')}</span><button class="${!L.dbody ? 'on' : ''}" data-look="dbody" data-v="">${t('原色')}</button>${D.PAINT.map(c => `<button class="swatch ${L.dbody === c ? 'on' : ''}" style="background:${c}" data-look="dbody" data-v="${c}"></button>`).join('')}<input type="color" data-lookc="dbody" value="${L.dbody || '#4a5160'}"></div>
        <div class="row skrow"><span class="skl">${t('噴火')}</span><button class="${!L.dflame ? 'on' : ''}" data-look="dflame" data-v="">${t('原色')}</button>${D.NEON.map(c => `<button class="swatch ${L.dflame === c ? 'on' : ''}" style="background:${c}" data-look="dflame" data-v="${c}"></button>`).join('')}<input type="color" data-lookc="dflame" value="${L.dflame || '#2fe6ff'}"></div>${S.drones && (S.drones.atk || S.drones.def) ? '' : `<p class="muted small">${t('還沒有無人機：到「星球殖民」的無人機建造場製作。')}</p>`}</div>
      <div class="card"><h3>${t('霓虹邊線')}</h3><div class="row">${sw('trim', D.NEON)}<input type="color" data-lookc="trim" value="${L.trim || '#ff4d5a'}"></div></div>
      <div class="card"><h3>${t('引擎光')}</h3><div class="row">${sw('glow', D.NEON)}<input type="color" data-lookc="glow" value="${L.glow || '#2fe6ff'}"></div></div>
      <div class="card"><h3>${t('條紋')}</h3><div class="row">${[0, 1, 2].map(n => `<button data-look="stripe" data-v="${n}" class="${L.stripe === n ? 'on' : ''}">${[t('無'), t('單線'), t('雙線')][n]}</button>`).join('')}</div></div>
      <div class="card"><h3>${t('陣營徽章')}</h3><div class="row"><button data-look="decal" data-v="" class="${!L.decal ? 'on' : ''}">${t('無')}</button>${D.FACTIONS.map(f => `<button data-look="decal" data-v="${f.id}" class="${L.decal === f.id ? 'on' : ''}" title="${esc(t(f.n))}">${D.logoSVG(f.id, 22)}</button>`).join('')}</div></div>`;
  } else {
    const wty = UI.tab === 'wpn' ? UI.wty || 'all' : 'all';   // 第 38 輪：武器分類（全部／主炮／副炮／飛彈）
    const ids = Object.keys(D.PARTS).filter(id => S.own[id] && D.PARTS[id].slot === UI.tab && (wty === 'all' || D.PARTS[id].type === wty)).sort(byDps);   // 第 15 輪：武器照 DPS 由弱到強
    const wc = ty => S.ship.wpn.filter(x => (D.PARTS[x] || {}).type === ty).length;
    list = (UI.tab === 'wpn' ? `<div class="row wcnt"><span class="tag">${t('武器')} ${S.ship.wpn.length}/${D.WPN_SLOTS}</span>${['main', 'missile', 'gun'].map(ty => `<span class="tag">${t(D.WTYPE_N[ty])} ${wc(ty)}</span>`).join('')}<span class="sp"></span><button data-wpnoff ${S.ship.wpn.length ? '' : 'disabled'}>${t('卸下全部武器')}</button></div><div class="tabs mfilt">${[['all', '全部'], ['main', '主炮'], ['gun', '副炮'], ['missile', '飛彈']].map(([k, n]) => `<button data-wty="${k}" class="small ${wty === k ? 'on' : ''}">${t(n)}</button>`).join('')}</div><p class="muted small">${t('武器總共 11 格，主炮／飛彈／副炮自由搭配；同一款只能裝一個，容量要夠。飛彈＝射程遠、射速慢、命中超高；主炮＝射程中、射速中、命中高；副炮＝射速快、命中中低、傷害低（還能打碎隕石）。')}</p>` : '')
      + (UI.tab !== 'wpn' ? skinAllBtn() : '') + ids.map(id => partRow(id, 'yard')).join('') + `<p class="muted small">${t('更多零件請到「星球碼頭」購買；各陣營的星港賣自家零件，需要足夠的聲望。')}</p>`;
  }
  return `<div class="yard"><div><canvas class="pv" id="shipPv" width="320" height="180"></canvas><div class="card" style="margin-top:10px">${statsBox(st)}</div></div>
    <div><div class="tabs">${tabs.map(k => `<button data-ytab="${k}" class="${UI.tab === k ? 'on' : ''} ${newSlot[k] && UI.tab !== k ? 'dot' : ''}">${k === 'look' ? '🎨 ' + t('外觀') : k === 'drone' ? '🛸 ' + t('無人機') : t(D.SLOT_N[k])}</button>`).join('')}</div>${list}</div></div>`;
}
function drawPreview(time) {
  const cv = $('#shipPv'); if (!cv) return;
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
  Dr.space(ctx, W, H, time * 10, '#0b1a22', { city: true, t: time });
  const k = W / 960 * 1.55;
  ctx.save(); ctx.translate(Math.round(W * 0.52), Math.round(H * 0.46 + Math.sin(time * 2) * 2)); ctx.scale(k, k); Dr.ship(ctx, sim.lookShip(S), S.look, time); ctx.restore();
}

// ---------------- 船員 ----------------
function crewCard(c, mode) {
  const tr = D.TRAITS[c.trait] || D.TRAITS[0], sp = D.SPECIES.find(s => s.id === c.sp);
  let ctrl = '';
  if (mode === 'crew') ctrl = `<div class="row" style="margin-top:4px">${roleTag(c)}<span class="sp"></span><button data-talk="${c.id}">💬</button><button data-cinfo="${c.id}">${t('詳細')}</button></div>`;
  else ctrl = `<div class="row" style="margin-top:4px"><span class="money">💰 ${fmt(c.fee)}</span><button class="primary" data-hire="${c.id}" ${S.cr < c.fee || S.crew.length >= sim.crewMax(S) ? 'disabled' : ''}>${t('招募')}</button></div>`;
  return `<div class="cc">${pt(c)}<div class="ci"><b>${esc(cname(c))}</b>${c.hero || c.bio ? ' <span class="tag warn">★</span>' : ''}${c.me ? ` <span class="tag">Lv.${S.lv}</span>` : ''} <span class="muted">${c.me ? t(jobN(c)) : t(sp ? sp.n : '') + '・' + t(tr.n)}</span>
    <div class="st5">${D.STATS.map(k => `<span>${t(D.STAT_N[k])}<em>${c.st[k]}</em></span>`).join('')}</div>
    <span class="muted">${c.me ? t('老闆（不支薪）') : t('薪水 {n}／趟', { n: c.wage })}</span>${ctrl}</div></div>`;
}
const roleTag = c => (c.role && c.role !== 'none' ? `<span class="tag small rolet">${t(D.ROLE_N[c.role])}</span>` : `<span class="tag small idlet">${t('待命')}</span>`);
const jobN = c => { const j = D.JOBS.find(x => x.id === c.job); return j ? j.n : ''; };
// 船艙底圖上的崗位位置（%）
const SLOT_POS = { eng: [12, 4], wpn: [37, 4], cap: [62, 4], nav: [87, 4], crg0: [25, 55], crg1: [50, 55], crg2: [75, 55] };
// 第 20 輪：崗位下方顯示這個人上崗之後，飛船哪些數值加了多少（跟他下崗待命時比）
function roleFx(c) {
  const cur = sim.stats(S), off = sim.stats(Object.assign({}, S, { crew: S.crew.map(x => (x === c ? Object.assign({}, x, { role: 'none' }) : x)) }));
  return ST_FX.map(([key, cl, ic, n, dg, u, mul]) => {
    const d = (cur[key] - off[key]) * (mul || 1), r = Math.round(d * 10 ** Math.min(dg, 1)) / 10 ** Math.min(dg, 1);
    return r > 0 ? `<i class="${cl}" title="${t(n)}">${ic}+${r}${u}</i>` : '';
  }).filter(Boolean).join('');
}
function pCrew() {
  const seats = D.CRG_SEATS, crg = sim.cargoCrew(S);
  const slots = [['cap', 0], ['nav', 0], ['eng', 0], ['wpn', 0]].concat(Array.from({ length: seats }, (_, i) => ['crg', i]));
  const slotHtml = slots.map(([r, i]) => {
    const c = r === 'crg' ? crg[i] : sim.crewByRole(S, r), pos = r === 'crg' ? [20, 40, 60, 80].map(x => [x, 55])[i] : SLOT_POS[r], key = D.ROLE_KEY[r];
    return `<div class="slot ${c ? 'full' : ''}" data-slot="${r}" data-si="${i}" style="left:${pos[0]}%;top:${pos[1]}%">
      <div class="sl-pt" ${c ? `data-drag="${c.id}"` : ''}>${c ? pt(c, 64) : '<span>＋</span>'}</div>
      <div class="sl-l"><b>${t(D.ROLE_N[r])}</b><span>${c ? esc(cname(c)) + (key ? ` <em>${t(D.STAT_N[key])}${c.st[key]}</em>` : '') : t('（空）')}</span>${c ? `<span class="sl-fx">${roleFx(c) || `<i class="muted">${t('沒有加成')}</i>`}</span>` : ''}</div></div>`;
  }).join('');
  const bench = S.crew.filter(c => c.role === 'none');
  return `<p class="muted small">${t('點崗位框框可以換人；也可以把下面待命的船員拖曳到崗位上（拖回下面＝下崗位）。船員不佔容量。')}</p>
    <div class="cabin"><canvas id="cabinCv" width="320" height="180"></canvas>${slotHtml}</div>
    <div class="fxlist">${slots.map(([r, i]) => { const c = r === 'crg' ? crg[i] : sim.crewByRole(S, r); return c ? `<div><b>${t(D.ROLE_N[r])}</b> ${esc(cname(c))}<span class="sl-fx">${roleFx(c) || `<i class="muted">${t('沒有加成')}</i>`}</span></div>` : ''; }).join('')}</div>
    <p class="muted small">${t('崗位下方是這個人上崗後，飛船增加的數值：⚡速度 💨閃避 📦容量 ◎命中 🔥射速 🎯火力 🔧航行維修')}</p>
    <div class="benchT">▸ ${t('待命船員')} <span class="muted">${t('船員上限')} ${S.crew.length}/${sim.crewMax(S)}</span></div>
    <div class="bench" data-bench>${bench.map(c => `<div class="bch" data-drag="${c.id}">${pt(c, 64)}<span>${esc(cname(c))}</span><em>${t('待命')}</em></div>`).join('') || `<span class="muted small">${t('（沒有待命的人）')}</span>`}</div>
    <p class="muted small rolehelp">${['cap', 'nav', 'eng', 'wpn', 'crg'].map(r => `<b>${t(D.ROLE_N[r])}</b>：${t(D.ROLE_D[r])}`).join('　')}　<b>${t('貨運座位')}</b>：${crg.length}/${seats}</p>
    <div class="seat">▸ ${t('船員名冊')}</div><div class="crew">${S.crew.map(c => crewCard(c, 'crew')).join('')}</div>`;
}
// 換崗位：目標崗位有人就互換
function setRole(id, role, si) {
  const c = S.crew.find(x => x.id === id); if (!c) return;
  const prev = c.role, seats = D.CRG_SEATS;
  let occ = null;
  if (role === 'crg') {
    const crg = sim.cargoCrew(S); occ = si != null ? crg[si] : null;
    if (!occ && prev !== 'crg' && crg.length >= seats) { toast(t('貨運座位已滿（最多 {n} 位）', { n: D.CRG_SEATS }), 'bad'); return; }
  } else if (role !== 'none') occ = sim.crewByRole(S, role);
  if (occ && occ !== c) occ.role = prev === 'crg' && role !== 'crg' ? 'crg' : prev;
  c.role = role; save(); renderPanel(); topbar();
}
function slotModal(role, si) {
  const occ = role === 'crg' ? sim.cargoCrew(S)[si] : sim.crewByRole(S, role), key = D.ROLE_KEY[role];
  UI.slotPick = { role, si };
  const list = S.crew.slice().sort((a, b) => (key ? b.st[key] - a.st[key] : 0));
  modal(`<h2>${t(D.ROLE_N[role])}</h2><p class="muted small">${t(D.ROLE_D[role])}</p>
    <div class="pick">${list.map(c => `<button class="pk ${c === occ ? 'on' : ''} ${c.role && c.role !== 'none' ? 'busy' : ''}" data-pick="${c.id}">${pt(c, 64)}<span><b>${esc(cname(c))} ${roleTag(c)}${c === occ ? ` <span class="tag small warn">${t('目前在這個崗位')}</span>` : ''}</b><small>${D.STATS.map(k => `${t(D.STAT_N[k])}${c.st[k]}`).join(' ')}</small></span></button>`).join('')}</div>
    <div class="brow">${occ ? `<button data-pickclear>${t('清空這個崗位')}</button>` : ''}<button class="primary" data-close>${t('關閉')}</button></div>`);
}
function crewInfo(id) {
  const c = S.crew.find(x => x.id === id); if (!c) return;
  if (c.me) { profile(); return; }
  const tr = D.TRAITS[c.trait] || D.TRAITS[0], sp = D.SPECIES.find(s => s.id === c.sp), own = Object.keys(D.HW).filter(k => S.hwOwn[k]);
  modal(`<div class="prof"><div class="pbig">${pt(c, 64)}</div><div><h2>${esc(cname(c))}${c.hero || c.bio ? ' ★' : ''}</h2><p class="muted">${t(sp ? sp.n : '')}・${t(tr.n)}・${t(D.ROLE_N[c.role] || '待命')}</p>
    <div class="st5">${D.STATS.map(k => `<span>${t(D.STAT_N[k])}<em>${c.st[k]}</em></span>`).join('')}</div><p class="muted small">${t('薪水 {n}／趟', { n: c.wage })}</p></div></div>
    <div class="sgroup"><div class="slabel">🎩 ${t('頭飾')}</div><div class="wrow"><button data-chw="${c.id}" data-v="" class="${!c.look.hw ? 'on' : ''}">${t('無')}</button>${own.map(k => `<button data-chw="${c.id}" data-v="${k}" class="${c.look.hw === k ? 'on' : ''}">${t(D.HW[k].n)}</button>`).join('') || `<span class="muted small">${t('到「星球碼頭」的頭飾店買頭飾')}</span>`}</div></div>
    <div class="brow"><button data-talk="${c.id}">💬 ${t('聊天')}</button><button class="danger" data-fire="${c.id}">${t('解雇')}</button><button class="primary" data-close>${t('關閉')}</button></div>`);
}
function talk(id) {
  const c = S.crew.find(x => x.id === id); if (!c) return;
  let lines = (D.TRAITS[c.trait] || D.TRAITS[0]).talk.slice();
  if (c.hero) lines = D.HEROES[c.hero].talk.slice();
  if (c.me) lines = ['（你對著窗外的星星自言自語）奶奶，這艘破船我會好好開的。', '（帳本上的數字，好像比昨天少了一點點……）', '（你想起奶奶說過：「當海盜最重要的不是搶，是知道什麼時候該收手。」）'];
  const extra = D.CREW_STORY_TALK[Math.min(S.story, D.CREW_STORY_TALK.length - 1)] || [];
  if (!c.me && extra.length && Math.random() < 0.5) lines = extra;
  const line = sim.pick(lines);
  modal(`<div class="story"><div class="who">${pt(c, 40)}<b>${esc(cname(c))}</b><span class="muted small">${t(D.ROLE_N[c.role])}</span></div><p class="line">${esc(t(line))}</p><div class="brow"><button data-talk="${c.id}">💬 ${t('再聊一句')}</button><button class="primary" data-close>${t('關閉')}</button></div></div>`);
}

// ---------------- 星際地圖 ----------------
function pMap() {
  const here = S.station, lines = [];
  D.STATIONS.forEach((a, i) => D.STATIONS.forEach((b, j) => { if (j > i && D.dist(a.id, b.id) < 45) lines.push(`<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${a.id === here || b.id === here ? '#ff2bd6' : '#1f2a4a'}" stroke-width="1" stroke-dasharray="4 4"/>`); }));
  const sel = D.ST[D.ST[UI.mapSel] ? UI.mapSel : here], f = sel.fac && D.FAC[sel.fac], cost = sim.travelCost(S, sel.id);
  const hereS = D.ST[here];
  return `<button class="pracbig" data-pracin>🎯 ${t('測試傷害靶場')}<small>${t('免費・不會移動停泊地點・不限時間、不會受傷，用來量 DPS 和試裝備')}</small></button>
    <div class="card here-card"><div class="row"><span class="good">📍 ${t('你在這裡')}：<b>${t(hereS.n)}</b></span>${hereS.fac ? `<span class="tag" style="color:${D.FAC[hereS.fac].c}">${fn(hereS.fac)}</span>` : ''}</div></div>
    <div class="card"><h3>${f ? D.logoSVG(sel.fac, 26) : '⚓'} ${t(sel.n)} ${f ? `<span class="tag" style="color:${f.c}">${fn(sel.fac)}・${t(sim.repTier(S.rep[sel.fac]))} ${S.rep[sel.fac]}</span>` : ''}</h3>
      <p class="small">${t(sel.d)}</p>${f ? `<p class="muted small">${t(f.d)}</p>` : ''}
      <div class="row">${sel.id === here ? `<span class="good">📍 ${t('你在這裡')}</span>` : `<span>${t('距離')} ${D.dist(here, sel.id)}・${t('燃料費')} <span class="money">${fmt(cost)}</span></span><span class="sp"></span><button class="primary" data-travel="${sel.id}" ${S.cr < cost ? 'disabled' : ''}>🚀 ${t('跳躍過去')}</button>`}</div></div>
    <div class="map"><svg class="lines">${lines.join('')}</svg>${D.STATIONS.map(s => { const c = s.fac ? D.FAC[s.fac].c : '#ffffff'; return `<button class="node ${s.id === here ? 'here' : ''} ${s.id === sel.id ? 'sel' : ''}" data-msel="${s.id}" style="left:${s.x}%;top:${s.y}%;color:${c}">${s.id === here ? `<em class="youhere">${t('你在這裡')}</em>` : ''}<div class="ball">${s.fac ? D.logoSVG(s.fac, 22) : '⚓'}</div><span>${t(s.n)}</span></button>`; }).join('')}</div>
    <div class="card"><h3>${t('陣營聲望')}</h3>${D.FACTIONS.map(x => `<div class="row small" style="margin-bottom:4px">${D.logoSVG(x.id, 20)}<span style="width:170px;color:${x.c}">${fn(x.id)}</span><div class="bar" style="flex:1"><i style="width:${(S.rep[x.id] + 100) / 2}%"></i></div><b style="width:90px;text-align:right">${S.rep[x.id]}・${t(sim.repTier(S.rep[x.id]))}</b></div>`).join('')}
      <p class="muted small">${t('送貨也會移動停泊地點：任務成功後，你會停在目的地星港。')}</p></div>`;
}
// ================= 第 39 輪：練習靶場 =================
function goPrac() {
  UI.R = sim.startPractice(S); UI.speed = 1; UI.mus = 'run';
  closePanel(); $('#topnav').hidden = true; $('#botnav').hidden = true; $('#runui').hidden = false;
  $('#runtop').innerHTML = `🎯 <b>${t('練習靶場')}</b><small>${t('飛船性能測試：不限時間・不會受傷・沒有獎勵')}</small>`;
  $('#speeds').innerHTML = [1, 2, 4].map(n => `<button data-speed="${n}" class="${n === 1 ? 'on' : ''}">×${n}</button>`).join('');
  let box = $('#pracui'); if (!box) { box = document.createElement('div'); box.id = 'pracui'; $('#runui').appendChild(box); }
  const st = UI.R.st, row = (c, n, v) => `<div class="${c}"><span>${n}</span><b>${v}</b></div>`;
  box.hidden = false;
  box.innerHTML = `<div class="pdps"><div class="pdh">📊 ${t('DPS 測試')}</div><div class="pbig"><small>${t('平均 DPS')}</small><b id="pdAvg">0</b></div>
      <div class="pkv"><span>${t('即時 DPS（近 5 秒）')}</span><b id="pdNow">0</b><span>${t('總傷害')}</span><b id="pdDmg">0</b><span>${t('命中／失誤')}</span><b id="pdHit">0 / 0</b><span>${t('開火時間')}</span><b id="pdT">0</b><span>${t('靶船距離')}</span><b id="pdD">-</b><span>${t('理論火力')}</span><b>${st.fire}</b></div></div>
    <div class="pright"><details class="pst" ${innerWidth >= 700 ? 'open' : ''}><summary>🚀 ${t('我方飛船數據')}</summary><div class="pkv">
      ${row('c-hp', '🛡 ' + t('船體HP'), st.hp)}${row('c-arm', '🧱 ' + t('裝甲'), st.armor)}${row('c-spd', '⚡ ' + t('速度'), st.speed)}${row('c-eva', '💨 ' + t('閃避'), (Math.round(st.eva * 10) / 10) + '%')}
      ${row('c-acc', '🎯 ' + t('命中加成'), '+' + Math.round(st.accB * 100) + '%')}${row('c-fire', '⏩ ' + t('射速加成'), '+' + Math.round(st.rateB * 100) + '%')}${row('c-fire', '💥 ' + t('傷害加成'), '+' + (st.dmgP || 0) + '%' + (st.dmgX > 1 ? ' ×' + st.dmgX : ''))}
      ${row('c-fire', '📏 ' + t('最遠射程'), st.range)}${row('c-hp', '🔧 ' + t('航行維修'), (Math.round(st.repair * 10) / 10) + '/s')}</div>
      <div class="pw" id="pdW">${st.wpns.map((w, i) => `<div data-pw="${i}"><span>${t(D.WTYPE_N[w.type])}</span><em>${t(D.PARTS[w.id].n)}${w.drone ? ' 🛸' : ''}</em><b>${w.range}</b></div>`).join('') || `<p class="muted small">${t('沒有裝武器')}</p>`}</div></details>
    <div class="pld" id="pdLd">${loadoutBox()}</div></div>
    <div class="pbtn"><button class="primary" data-pracgo="int">▶ ${t('攔截（靶船從右邊迎面衝來）')}</button><button class="primary" data-pracgo="chase">◀ ${t('追擊（靶船在左後方，慢慢追上）')}</button><button data-pracexit>🚪 ${t('離開靶場')}</button></div>`;
  drawLdThumbs(box); runHud(true);
}
// 第 40 輪：裝備記憶 A～E（零件＋外觀顏色＋外觀擷取＋無人機開關）
const LD_KEYS = ['A', 'B', 'C', 'D', 'E'];
function loadoutBox() {
  const L = S.loadouts || {};
  const op = UI.ldOpen == null ? innerWidth >= 700 : UI.ldOpen;   /* 第 45 輪：可摺疊（手機預設收起，不擋飛船） */
  return `<details class="ldd" ${op ? 'open' : ''}><summary class="pldh">💾 ${t('裝備記憶')}</summary>
    <div class="brow ldsv"><button class="small primary" data-ldsave>💾 ${t('儲存現在裝備')}</button></div><div class="pldr">${LD_KEYS.map(k => `<button class="ldb" data-ldload="${k}" ${L[k] ? '' : 'disabled'} title="${t('讀取裝備組 {k}', { k })}"><em>${k}</em><canvas width="120" height="54" data-ldcv="${k}"></canvas><span>${t('讀取裝備組 {k}', { k })}</span></button>`).join('')}</div></details>`;
}
function drawLdThumbs(root) {
  const dd = root.querySelector('details.ldd'); if (dd && !dd.dataset.w) { dd.dataset.w = 1; dd.addEventListener('toggle', () => { UI.ldOpen = dd.open; }); }
  root.querySelectorAll('canvas[data-ldcv]').forEach(cv => { const x = (S.loadouts || {})[cv.dataset.ldcv], c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.imageSmoothingEnabled = false;
    if (!x) { c.fillStyle = '#5a6478'; c.font = '12px Cubic11, monospace'; c.textAlign = 'center'; c.fillText(t('（空）'), cv.width / 2, cv.height / 2 + 4); return; }
    const ship = Object.assign({}, x.ship); D.SLOTS.forEach(k => { const id = x.lp && x.lp[k]; if (id && D.PARTS[id] && D.PARTS[id].slot === k) ship[k] = id; });
    c.save(); c.translate(cv.width / 2, cv.height / 2 + 3); c.scale(0.3, 0.3); Dr.ship(c, ship, x.look, 0.2, { flame: 1 }); c.restore(); });
}
function ldSaveModal() {
  const L = S.loadouts || {};
  modal(`<h2>💾 ${t('儲存現在裝備')}</h2><p class="muted small">${t('現在的零件、武器、無人機開關、外觀顏色和外觀擷取都會一起存起來。要存到哪一組？（已經有的會被覆蓋）')}</p>
    <div class="pldr big">${LD_KEYS.map(k => `<button class="ldb" data-ldput="${k}"><em>${k}</em><canvas width="120" height="54" data-ldcv="${k}"></canvas><span>${L[k] ? t('覆蓋裝備組 {k}', { k }) : t('存到裝備組 {k}', { k })}</span></button>`).join('')}</div>
    <div class="brow"><button data-close>${t('取消')}</button></div>`);
  drawLdThumbs($('#modalBody'));
}
function ldPut(k) {
  S.loadouts = S.loadouts || {};
  S.loadouts[k] = JSON.parse(JSON.stringify({ ship: { hull: S.ship.hull, bridge: S.ship.bridge, bow: S.ship.bow, engine: S.ship.engine, cargo: S.ship.cargo, wpn: S.ship.wpn }, look: S.look, lp: S.lookPart || {}, doff: S.droneOff || {}, dord: S.droneOrd || [] }));
  save(); closeModal(); toast(t('已儲存到裝備組 {k}', { k }), 'good'); const b = $('#pdLd'); if (b) { b.innerHTML = loadoutBox(); drawLdThumbs(b); }
}
function ldLoad(k) {
  const x = (S.loadouts || {})[k]; if (!x) return;
  const oldHp = sim.stats(S).hp, miss = [];
  D.SLOTS.forEach(sl => { const id = x.ship[sl]; if (id && S.own[id] && D.PARTS[id]) S.ship[sl] = id; else if (id) miss.push(id); });
  S.ship.wpn = (x.ship.wpn || []).filter(id => { const ok = S.own[id] && D.PARTS[id]; if (!ok) miss.push(id); return ok; }).slice(0, D.WPN_SLOTS);
  S.look = JSON.parse(JSON.stringify(x.look)); if (!S.look.pc) S.look.pc = {};
  S.lookPart = {}; Object.entries(x.lp || {}).forEach(([sl, id]) => { if (id && sim.hasSkin(S, id)) S.lookPart[sl] = id; });
  S.droneOff = Object.assign({}, x.doff || {}); S.droneOrd = (x.dord || []).slice(); sim.droneFix(S);
  const nh = sim.stats(S).hp; S.hp = Math.max(1, Math.min(nh, S.hp * nh / oldHp));
  save(); topbar();
  toast(miss.length ? t('已讀取裝備組 {k}（{n} 個零件已經不在了，維持原本的）', { k, n: miss.length }) : t('已讀取裝備組 {k}', { k }), miss.length ? '' : 'good');
  if (UI.R && UI.R.prac) goPrac();   // 用新裝備重開靶場
}
function pracHud() {
  const R = UI.R; if (!R || !R.prac || !$('#pdAvg')) return;
  const o = sim.pracDps(R), f1 = v => (Math.round(v * 10) / 10).toFixed(1);
  $('#pdAvg').textContent = f1(o.avg); $('#pdNow').textContent = f1(o.now); $('#pdDmg').textContent = fmt(Math.round(o.dmg)); $('#pdHit').textContent = o.hits + ' / ' + o.miss;
  $('#pdT').textContent = o.el.toFixed(1) + t('秒'); $('#pdD').textContent = R.prac.mode ? Math.round(o.d) : '-';
  document.querySelectorAll('#pdW [data-pw]').forEach(el => { const w = R.st.wpns[+el.dataset.pw]; el.classList.toggle('inr', !!R.prac.mode && w && o.d <= w.range); });
  document.querySelectorAll('[data-pracgo]').forEach(b => b.classList.toggle('on', R.prac.mode === b.dataset.pracgo));
}
function pracExit() {
  UI.R = null; UI.mus = 'dock'; $('#runui').hidden = true; $('#topnav').hidden = false; $('#botnav').hidden = false;
  const box = $('#pracui'); if (box) { box.hidden = true; box.innerHTML = ''; }
  openPanel('map');
}
function travel(id) {
  const cost = sim.travelCost(S, id); if (S.cr < cost || id === S.station) return;
  S.cr -= cost; UI.warp = { t: 0, to: id }; closePanel(); save(); topbar();
}

// ---------------- 星球碼頭 ----------------
function pMarket() {
  const st = D.ST[S.station], f = st.fac, spot = D.SPOTS[S.station];
  const ids = Object.keys(D.PARTS).filter(id => !D.PARTS[id].gift && (!D.PARTS[id].fac || D.PARTS[id].fac === f)).filter(id => D.PARTS[id].cost > 0 || S.own[id]);
  const stS = sim.stats(S);
  const spotDone = S.spots[S.station];
  const fl = UI.mfilt || 'all', fOk = id => (fl === 'all' ? true : fl === 'new' ? !S.own[id] : D.PARTS[id].slot === fl);
  const filt = `<div class="tabs mfilt">${[['all', '全部'], ['new', '全部未購入'], ...D.SLOTS.map(k => [k, D.SLOT_N[k]]), ['wpn', '武器']].map(([k, n]) => `<button data-mfilt="${k}" class="small ${fl === k ? 'on' : ''}">${t(n)}</button>`).join('')}</div>`;
  const facIds = ids.filter(id => D.PARTS[id].fac && fOk(id)).sort(byDps), genIds = ids.filter(id => !D.PARTS[id].fac && fOk(id)).sort(byDps);
  return `<div class="card"><h3>🔧 ${t('船塢維修')}</h3><div class="row"><span class="c-hp">${t('船體HP')} <b>${Math.ceil(S.hp)}/${stS.hp}</b>（${Math.floor(S.hp / stS.hp * 100)}%）</span>${sim.repairCost(S) > 0 ? `<span class="small muted">${t('修理費')} <b class="repcost">$${fmt(sim.repairCost(S))}</b>・${t('你有')} <b class="money">$${fmt(S.cr)}</b></span>` : ''}<span class="sp"></span>${repairUI()}</div></div>
    <div class="card story"><h3>📍 ${t('特殊地點')}：${t(st.spot)}</h3><div class="row"><span class="muted small">${spotDone ? t('你已經來過這裡了。') : t('好像有什麼事情會發生……')}</span><span class="sp"></span><button data-spot>${t('前往')}</button></div></div>
    <div class="tabs">${[['parts', '🔩 ' + t('船配件')], ['hw', '🎩 ' + t('頭飾')]].map(([k, n]) => `<button data-mtab="${k}" class="${(UI.mtab || 'parts') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${(UI.mtab || 'parts') === 'hw' ? hwShop(f) : `${filt}<div class="card"><h3>${f ? D.logoSVG(f, 24) + ' ' + t('{n} 專賣零件', { n: fn(f) }) + `<span class="tag">${t('你的聲望')} ${S.rep[f]}</span>` : t('自由港雜貨（通用零件）')}</h3>
      ${facIds.map(id => partRow(id, 'shop')).join('')}
      <div class="seat">▸ ${t('通用零件')}</div>${genIds.map(id => partRow(id, 'shop')).join('')}${facIds.length + genIds.length ? '' : `<p class="muted small">${t('這個分類沒有零件。')}</p>`}</div>`}`;
}
function hwShop(f) {
  const ids = Object.keys(D.HW).filter(k => !D.HW[k].fac || D.HW[k].fac === f || S.hwOwn[k]);
  const me = S.crew[0];
  return `<p class="muted small">${t('頭飾買了以後，可以戴在自己（點左上名字）或任何船員身上（查看船內 → 詳細）。')}</p><div class="hwgrid">${ids.map(k => { const h = D.HW[k], own = S.hwOwn[k];
    return `<div class="hwc"><canvas width="64" height="64" data-ptlook="${k}"></canvas><b>${t(h.n)}</b>${h.fac ? `<span class="tag small" style="color:${D.FAC[h.fac].c}">${fn(h.fac)}</span>` : ''}${own ? (me.look.hw === k ? `<span class="good small">${t('戴著')}</span>` : `<button data-mehw="${k}">${t('自己戴上')}</button>`) : `<button class="primary" data-hwbuy="${k}" ${S.cr < h.cost ? 'disabled' : ''}>💰 ${fmt(h.cost)}</button>`}</div>`; }).join('')}</div>`;
}
function doSpot() {
  const sp = D.SPOTS[S.station], key = S.station;
  const name = esc(S.name);
  let lines = sp.txt.map(x => t(x, { name })), after = null;
  if (S.spots[key]) { modal(`<div class="story"><p class="line">${lines[0]}</p><div class="brow"><button class="primary" data-close>${t('離開')}</button></div></div>`); return; }
  if (sp.hero) {
    const need = sp.story != null ? S.story >= sp.story : S.rep[D.ST[key].fac] >= sp.rep;
    if (!need) { modal(`<div class="story"><p class="line">${lines[0]}</p><p class="muted">${sp.story != null ? t('（劇情推進後再來看看吧。）') : t('（對方好像還不信任你。{f} 聲望達到 {n} 再來吧。）', { f: fn(D.ST[key].fac), n: sp.rep })}</p><div class="brow"><button class="primary" data-close>${t('離開')}</button></div></div>`); return; }
    if (S.crew.length >= sim.crewMax(S)) { modal(`<div class="story"><p class="line">${lines.join('\n')}</p><p class="bad">${t('船員已滿，先騰出一個位置再來吧。')}</p><div class="brow"><button class="primary" data-close>${t('離開')}</button></div></div>`); return; }
    const c = sim.hero(S, sp.hero); if (c) after = t('{n} 加入了你的船員！', { n: t(c.n) });
  }
  if (sp.gift) { S.cr += sp.gift; after = t('獲得 {n} 星幣', { n: fmt(sp.gift) }); }
  S.spots[key] = 1; save(); topbar(); renderPanel();
  UI.story = { lines, i: 0, done: () => { if (after) toast(after, 'good'); } };
  storyPage();
}

// ---------------- 強化星盤（技能樹，原「飛船優化」）----------------
function pPerk() {
  const n = Object.keys(S.perks).filter(k => S.perks[k]).length;
  return `<p class="muted small">${t('花星幣點亮強化星盤。每一排由左到右，要先開左邊那一格才能開下一格。已開啟 {a}/{b}。', { a: n, b: D.PERKS.length })}</p>
    <div class="ptree">${D.PERK_ROWS.map((r, ri) => `<div class="prow"><div class="prh">${r.i}<b>${t(r.n)}</b></div>${D.PERKS.filter(p => p.row === ri).sort((a, b) => a.tier - b.tier).map(p => {
      const has = S.perks[p.id], open = sim.perkOpen(S, p), cost = D.PERK_COST[p.tier];
      return `<div class="pnode ${has ? 'own' : open ? 'open' : 'lock'} ${p.tier ? 'linked' : ''}"><b>${t(p.n)}</b><small>${t(p.d)}</small>${has && p.row >= 4 ? `<span class="pnow">${starNow(p.id)}</span>` : ''}${has ? `<span class="good small">✔ ${t('已開啟')}</span>` : open ? `<button class="primary" data-perk="${p.id}" ${S.cr < cost ? 'disabled' : ''}>💰 ${fmt(cost)}</button>` : `<span class="muted small">🔒 ${fmt(cost)}</span>`}</div>`;
    }).join('')}</div>`).join('')}</div>`;
}
// 第 31 輪：星辰系列目前實際加成
function starNow(id) {
  const f = sim.starFx(S)[id] || {}, j = a => a.filter(Boolean).join(' · ') || t('目前沒有加成');
  const pre = t('目前') + '：';
  if (id === 'st_hoard') return pre + j([f.capF && t('容量') + ' +' + f.capF, f.eva && t('閃避') + ' +' + f.eva + '%', f.spdF && t('速度') + ' +' + f.spdF, f.reward && t('任務報酬') + ' +' + f.reward + '%', f.rngAll && t('射程') + ' +' + f.rngAll]);
  if (id === 'st_volley') return pre + j([f.vMis && t('飛彈') + ' ×' + f.vMis, f.vMain && t('主炮') + ' ×' + f.vMain, f.vGun && t('副炮') + ' ×' + f.vGun]);
  if (id === 'st_face') return pre + j([f.hpP && t('船體HP') + ' +' + f.hpP + '%']);
  if (id === 'st_zoo') return pre + j([f.bossDef && t('Boss 傷害') + ' -' + f.bossDef, f.bossCrit && t('Boss 暴擊率') + ' -' + f.bossCrit + '%']);
  if (id === 'st_rave') return pre + j([f.lowRep && t('低血維修') + ' +' + f.lowRep + '/s']);
  if (id === 'ex_gym') return pre + j([f.hpF && t('船體HP') + ' +' + f.hpF]);   /* 第 47 輪：極限 */
  if (id === 'ex_carrier') return pre + j([f.dmgP && t('傷害') + ' +' + f.dmgP + '%', f.spdF && t('速度') + ' +' + f.spdF, f.hpF && t('船體HP') + ' +' + f.hpF]);
  if (id === 'ex_ot') return pre + j([f.armor && t('裝甲') + ' +' + f.armor]);
  if (id === 'ex_face') return pre + j([f.spdF && t('速度') + ' +' + f.spdF, f.hpF && t('船體HP') + ' +' + f.hpF, f.capF && t('容量') + ' +' + f.capF]);
  if (id === 'ex_zodiac') return pre + j([f.repair && t('航行維修') + ' +' + f.repair + '/s']);
  return '';
}
function buyPerk(id) {
  const p = D.PERKS.find(x => x.id === id), cost = p && D.PERK_COST[p.tier];
  if (!p || S.perks[id] || !sim.perkOpen(S, p) || S.cr < cost) return;
  const oldHp = sim.stats(S).hp; S.cr -= cost; S.perks[id] = 1;
  const nh = sim.stats(S).hp; if (nh > oldHp) S.hp += nh - oldHp;   // 船體上限變高，多出來的直接補上
  save(); topbar(); renderPanel(); toast(t('開啟了「{n}」！', { n: t(p.n) }), 'good');
}
// ---------------- 艦長室（第 9 輪改版：只養寵物，最多帶 5 隻上船；房間風格免費換）----------------
function pRoom() {
  const RM = S.room, pf = sim.petFx(S), on = RM.on, own = Object.keys(D.PETS).concat(Object.keys(RM.cp || {})).filter(id => RM.pets[id]), skin = D.ROOMS.find(r => r.id === RM.skin) || D.ROOMS[0];
  const fxOn = id => (pf.find(x => x.id === id) || {}).on;
  return `<div class="brow"><button class="primary ${sim.achReady(S) ? 'dot' : ''}" data-medals>🏅 ${t('勳章盒')}　${D.ACH.filter(a => (S.ach || {})[a.id]).length}/${D.ACH.length}</button><button class="primary ${sim.dexReady(S) ? 'dot' : ''}" data-dex>📖 ${t('怪物圖鑑')}　${D.DEX.filter(x => sim.dexOf(S).seen[x.k]).length}/${D.DEX.length}</button></div><div class="room"><img src="assets/room/${skin.id}.webp" alt=""><canvas id="roomCv" width="${ROOM_W}" height="${ROOM_H}"></canvas></div>
    <div class="row small roomsum"><span>🐾 ${t('船上的寵物')} <b>${on.length}/${D.PET_ON}</b></span><span>🌙 ${t('離線收入')} <b class="money">+${fmt(sim.petRate(S))}</b> ${t('星幣／分鐘')} <small class="muted">${t('（每隻寵物 +{n} 星幣／分鐘，自選寵物 +{b}）', { n: D.PETS[Object.keys(D.PETS)[0]].inc, b: D.PET_BOSS_INC })}</small></span><span class="muted">${t('已收集 {a}/{b}', { a: own.length, b: Object.keys(D.PETS).length })}</span></div>
    <div class="card"><h3>🎨 ${t('房間風格')}<span class="muted small">${t('免費切換')}</span></h3><div class="rooms">${D.ROOMS.map(r => `<button data-rskin="${r.id}" class="${RM.skin === r.id ? 'on' : ''}"><img src="assets/room/${r.id}_s.webp" alt=""><span>${t(r.n)}</span></button>`).join('')}</div></div>
    <p class="muted small">${t('帶上船的寵物（最多 {n} 隻）會發揮特殊能力（同樣的能力不會疊加），而且在你離線的時候自己去打工賺星幣（最多算 {h} 小時）。完成任務有機會遇到新寵物，打倒異形一定會遇到。', { n: D.PET_ON, h: D.OFFLINE_MAX_H })}</p>
    <div class="pets">${own.map(id => { const p = sim.pet(S, id), ob = on.includes(id); return `<div class="petc ${ob ? 'onb' : ''} ${ob && !fxOn(id) ? 'dup' : ''} ${p.star ? 'star' : ''}"><canvas width="128" height="96" data-petic="${sim.petSp(S, id)}"></canvas><div><b>${p.star ? '★' : ''}${t(p.n)}</b><span class="sxs">${chip('c-acc', t(p.d))}</span>${ob ? (fxOn(id) ? `<span class="tag small rolet">${t('在船上')}</span>` : `<span class="tag small">${t('能力重複（無效）')}</span>`) : ''}</div>
      ${ob ? `<button data-petoff="${id}">${t('放下船')}</button>` : `<button class="primary" data-peton="${id}" ${on.length >= D.PET_ON ? 'disabled' : ''}>${t('帶上船')}</button>`}</div>`; }).join('') || `<span class="muted small">${t('還沒有寵物，完成任務就會遇到。')}</span>`}</div>`;
}
function drawDroneIcons(root) { root.querySelectorAll('canvas[data-dronei]').forEach(cv => { const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.save(); c.translate(cv.width / 2, cv.height / 2); c.scale(0.95, 0.95); Dr.drones(c, { [cv.dataset.dronei]: 1 }, S.look, 0.1, [0, 0]); c.restore(); }); }
function drawRoomIcons(root) {
  root.querySelectorAll('canvas[data-petic]').forEach(cv => { const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); Dr.pet(c, cv.dataset.petic, cv.width / 2, cv.height - 6, 0, 1, 0, cv.width / 32); });
}
// 房間裡的寵物會自己走來走去（只在畫面上，不存檔）；背景是使用者提供的房間圖（4:3）
const ROOM_W = 240, ROOM_H = 180, ROOM_K = 1.6, petPos = {};
function roomFrame(ctx, time, dt) {
  ctx.clearRect(0, 0, ROOM_W, ROOM_H); ctx.imageSmoothingEnabled = false;
  const items = [];
  S.room.on.forEach((id, k) => {
    const pp = sim.pet(S, id), fly = pp && pp.fly, spr = sim.petSp(S, id);
    let q = petPos[id]; if (!q) q = petPos[id] = { x: 30 + ((k * 47) % 180), y: fly ? 60 + (k * 13) % 40 : 140 + (k * 11) % 30, tx: 0, ty: 0, w: Math.random() * 2, dir: 1 };
    q.w -= dt;
    if (q.w <= 0) { q.tx = 20 + Math.random() * (ROOM_W - 40); q.ty = fly ? 50 + Math.random() * 50 : 138 + Math.random() * 34; q.w = 3 + Math.random() * 4; }
    const dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy), sp = fly ? 14 : 18;
    if (d > 1) { q.x += dx / d * Math.min(d, sp * dt); q.y += dy / d * Math.min(d, sp * dt); q.dir = dx >= 0 ? 1 : -1; q.mv = 1; } else q.mv = 0;
    items.push({ y: fly ? 999 : q.y, draw: () => { if (!fly) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(Math.round(q.x - 14), Math.round(q.y - 1), 28, 3); } Dr.pet(ctx, spr, q.x, q.y + (fly ? Math.sin(time * 3 + k) * 2 : 0), time + k * 0.37, q.dir, q.mv, ROOM_K); } });
  });
  items.sort((a, b) => a.y - b.y).forEach(o => o.draw());
}
function roomTap(e) {
  const cv = e.target, rc = cv.getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * ROOM_W, y = (e.clientY - rc.top) / rc.height * ROOM_H;
  const pid = S.room.on.find(id => petPos[id] && Math.abs(petPos[id].x - x) < 22 && Math.abs(petPos[id].y - 16 - y) < 18);
  if (pid) { const p = sim.pet(S, pid); toast(`🐾 ${p.star ? '★' : ''}${t(p.n)}：${t(p.d)}`, 'good'); }
}

// ---------------- 第 30 輪：酒吧 21 點（跟在場 NPC 玩；隨機一位當莊家，另外兩位一起上桌）----------------
// 規則簡化：沒有分牌／保險；可以「加倍」（下注 ×2、再拿一張就停）；21 點（兩張 21）賠 1.5 倍；莊家 17 點以上停牌
const BJ_MIN = 200, BJ_MAXP = 0.7, SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const bjMax = () => Math.max(0, Math.floor(S.cr * BJ_MAXP));
const bjVal = h => { let v = 0, a = 0; h.forEach(c => { if (c.r === 'A') { a++; v += 11; } else v += ['J', 'Q', 'K'].includes(c.r) ? 10 : +c.r; }); while (v > 21 && a) { v -= 10; a--; } return v; };
const bjBJ = h => h.length === 2 && bjVal(h) === 21;
function bjDeck() { const d = []; for (let n = 0; n < 4; n++) SUITS.forEach(s => RANKS.forEach(r => d.push({ r, s }))); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; }
function bjDraw() { const B = UI.bj; if (B.deck.length < 20) B.deck = bjDeck(); return B.deck.pop(); }
function bjOpen() {
  if (!S.bar || S.bar.length < 3) { renderPanel(); }
  const ppl = (S.bar || []).slice().sort(() => Math.random() - 0.5).slice(0, 3);
  if (ppl.length < 3) { toast(t('酒吧裡人不夠，等一下再來'), 'bad'); return; }
  const last = UI.bj && UI.bj.bet;
  UI.bj = { deck: bjDeck(), dealer: { c: ppl[0], h: [] }, npcs: ppl.slice(1).map(c => ({ c, h: [] })), me: [], bet: Math.min(bjMax(), Math.max(BJ_MIN, last || 1000)), phase: 'bet', msg: '', busy: 0 };
  bjRender();
}
const bjCard = (c, down) => (down ? '<span class="bjc down"></span>' : `<span class="bjc ${c.s === '♥' || c.s === '♦' ? 'red' : ''}"><b>${c.r}</b><i>${c.s}</i></span>`);
function bjRender() {
  const B = UI.bj, D2 = B.dealer, hide = B.phase === 'play', mx = bjMax();
  const seat = (c, h, tag, res) => `<div class="bjseat">${pt(c)}<div><b>${esc(cname(c))}</b>${tag ? ` <span class="tag small warn">${tag}</span>` : ''}<div class="bjh">${h.map(x => bjCard(x)).join('') || '<span class="muted small">…</span>'}</div><small class="muted">${h.length ? bjVal(h) + t('點') : ''}${res ? '　' + res : ''}</small></div></div>`;
  const dealerH = D2.h.map((x, i) => bjCard(x, hide && i === 1)).join('');
  const myV = bjVal(B.me);
  modal(`<div class="bj"><h2>🃏 ${t('21 點牌桌')}<span class="sp"></span><small class="money">💰 ${fmt(S.cr)}</small></h2>
    <div class="bjdeal">${pt(D2.c)}<div><b>${esc(cname(D2.c))}</b> <span class="tag small">${t('莊家')}</span><div class="bjh">${dealerH || '<span class="muted small">…</span>'}</div><small class="muted">${D2.h.length && !hide ? bjVal(D2.h) + t('點') : hide ? '?' : ''}</small></div></div>
    <div class="bjnpcs">${B.npcs.map(n => seat(n.c, n.h, '', n.res || '')).join('')}</div>
    <div class="bjme"><div class="bjh big">${B.me.map(x => bjCard(x)).join('') || `<span class="muted small">${t('下注之後按「發牌」')}</span>`}</div>${B.me.length ? `<div class="bjv">${t('你的點數')} <b>${myV}</b></div>` : ''}${B.msg ? `<p class="bjmsg">${B.msg}</p>` : ''}</div>
    ${B.phase === 'play' ? `<div class="brow bjact"><button class="primary" data-bjhit ${B.busy ? 'disabled' : ''}>➕ ${t('要牌')}</button><button data-bjstand ${B.busy ? 'disabled' : ''}>✋ ${t('停牌')}</button>${B.me.length === 2 && S.cr >= B.bet * 2 ? `<button data-bjdbl ${B.busy ? 'disabled' : ''}>✖2 ${t('加倍')}</button>` : ''}</div><p class="muted small">${t('本局下注')} <b class="money">${fmt(B.bet)}</b></p>`
    : B.phase === 'dealer' ? `<p class="muted">${t('莊家開牌中…')}</p>`
    : mx < BJ_MIN ? `<p class="bad">${t('星幣不夠（下注最少 {a}，最多只能押手上星幣的 70%）', { a: BJ_MIN })}</p><div class="brow"><button class="primary" data-bjleave>🚪 ${t('離開牌桌')}</button></div>`
    : `<div class="bjbet"><span>${t('下注')}</span><button data-bjbet="-1000">-1000</button><button data-bjbet="-200">-200</button><b class="money">${fmt(B.bet)}</b><button data-bjbet="200">+200</button><button data-bjbet="1000">+1000</button><button data-bjbet="max">${t('最大')}</button></div><p class="muted small">${t('最少 {a}，最多是手上星幣的 70%（{b}）。21 點（兩張 21）賠 1.5 倍。', { a: BJ_MIN, b: fmt(mx) })}</p>
      <div class="brow"><button data-bjleave>🚪 ${t('離開牌桌')}</button><button class="primary" data-bjgo>🃏 ${t(B.msg ? '再來一局' : '發牌')}</button></div>`}</div>`, true);
}
function bjBet(v) { const B = UI.bj, mx = bjMax(); B.bet = v === 'max' ? mx : Math.max(BJ_MIN, Math.min(mx, B.bet + +v)); bjRender(); }
function bjGo() {
  const B = UI.bj; B.bet = Math.max(BJ_MIN, Math.min(bjMax(), B.bet)); if (bjMax() < BJ_MIN) return bjRender();
  B.me = [bjDraw(), bjDraw()]; B.dealer.h = [bjDraw(), bjDraw()]; B.npcs.forEach(n => { n.h = [bjDraw(), bjDraw()]; n.res = ''; }); B.msg = ''; B.phase = 'play'; B.dbl = 0;
  if (bjBJ(B.me) || bjBJ(B.dealer.h)) return bjDealer();
  bjRender();
}
function bjHit() { const B = UI.bj; if (B.phase !== 'play') return; B.me.push(bjDraw()); if (bjVal(B.me) >= 21) bjDealer(); else bjRender(); }
function bjDbl() { const B = UI.bj; if (B.phase !== 'play' || B.me.length !== 2 || S.cr < B.bet * 2) return; B.bet *= 2; B.dbl = 1; B.me.push(bjDraw()); bjDealer(); }
// 其他玩家（NPC）照莊家規則補牌；莊家一張一張開
function bjDealer() {
  const B = UI.bj; B.phase = 'dealer';
  B.npcs.forEach(n => { while (bjVal(n.h) < (Math.random() < 0.5 ? 16 : 17)) n.h.push(bjDraw()); });
  const step = () => {
    if (!UI.bj || UI.bj !== B) return;
    const mv = bjVal(B.me);
    if (mv <= 21 && !bjBJ(B.me) && bjVal(B.dealer.h) < 17) { B.dealer.h.push(bjDraw()); bjRender(); setTimeout(step, 450); return; }
    bjSettle();
  };
  bjRender(); setTimeout(step, 450);
}
function bjSettle() {
  const B = UI.bj, mv = bjVal(B.me), dv = bjVal(B.dealer.h), bj = bjBJ(B.me), dbj = bjBJ(B.dealer.h);
  let win = 0, txt;
  if (mv > 21) { win = -B.bet; txt = t('爆牌了！'); }
  else if (bj && !dbj) { win = Math.floor(B.bet * 1.5); txt = t('21 點！'); }
  else if (dbj && !bj) { win = -B.bet; txt = t('莊家 21 點'); }
  else if (dv > 21 || mv > dv) { win = B.bet; txt = dv > 21 ? t('莊家爆牌！') : t('你贏了！'); }
  else if (mv < dv) { win = -B.bet; txt = t('莊家贏'); }
  else txt = t('平手，退回下注');
  B.npcs.forEach(n => { const v = bjVal(n.h); n.res = v > 21 ? t('爆牌') : dv > 21 || v > dv ? t('贏') : v < dv ? t('輸') : t('平手'); });
  S.cr += win; S.bj = S.bj || { n: 0, net: 0 }; S.bj.n++; S.bj.net += win;
  if (B.dbl) B.bet /= 2;
  B.msg = `${txt}　<b class="${win > 0 ? 'good' : win < 0 ? 'bad' : ''}">${win > 0 ? '+' : ''}${fmt(win)}</b>`;
  B.phase = 'done'; B.bet = Math.max(BJ_MIN, Math.min(bjMax(), B.bet));
  save(); topbar(); bjRender();
}
function bjLeave() { const B = UI.bj; if (B && (B.phase === 'play' || B.phase === 'dealer')) return; UI.bj = null; closeModal(); renderPanel(); }

// ---------------- 星際酒吧 ----------------
function pBar() {
  if (S.barAt !== S.station || !S.bar.length) { const lvl = D.crewLvl(S.lv); /* 第 8 輪：應徵者跟著艦長等級變強 */ S.bar = [0, 1, 2, 3, 4, 5].map(() => sim.genCrew(S, lvl)); S.barAt = S.station; S.barT = 0; save(); }
  return `<p class="muted small">${t('酒吧裡的人每 {n} 分鐘會換一批，到別的星港也會遇到不同的人。船員上限 {a}/{b}。', { n: D.BAR_REFRESH / 60, a: S.crew.length, b: sim.crewMax(S) })}</p>
    <div class="card bjcard"><b>🃏 ${t('21 點牌桌')}</b><span class="muted small">${t('跟酒吧裡的人玩 21 點：隨機一位當莊家，下注 {a}～手上星幣的 70%。', { a: BJ_MIN })}${S.bj && S.bj.n ? '　' + t('累計 {n} 局，輸贏 {w}', { n: S.bj.n, w: (S.bj.net > 0 ? '+' : '') + fmt(S.bj.net) }) : ''}</span><span class="sp"></span><button class="primary" data-bjopen ${S.cr < BJ_MIN / BJ_MAXP ? 'disabled' : ''}>${t('上桌')}</button></div>
    <div class="row" style="margin-bottom:8px"><span class="muted small">${t('不滿意這批應徵者？')}</span><button data-reroll ${S.cr < D.BAR_REROLL ? 'disabled' : ''}>🔄 ${t('花錢刷新應徵者')} 💰${fmt(D.BAR_REROLL)}</button></div>
    <div class="crew">${S.bar.map(c => crewCard(c, 'bar')).join('')}</div>
    <p class="muted small" style="margin-top:12px">${t('有些特別的人不會出現在酒吧——他們在各星港的「特殊地點」等你。')}</p>`;
}
function hire(id) {
  const c = S.bar.find(x => x.id === id); if (!c || S.cr < c.fee || S.crew.length >= sim.crewMax(S)) return;
  S.cr -= c.fee; S.bar = S.bar.filter(x => x !== c); delete c.fee; S.crew.push(c); S.nw.crew = 1;
  toast(t('{n} 加入了你的船員！到「查看船內」安排崗位', { n: cname(c) }), 'good'); save(); topbar(); renderPanel();
}

// ---------------- 星際交易所 ----------------
function pStock() {
  if (!sim.hasBld(S, 'exch')) return `<p class="muted">${t('要先在「星球殖民」蓋星際交易所。')}</p><div class="brow"><button data-nav="colony">🪐 ${t('前往星球殖民')}</button></div>`;
  const val = D.FACTIONS.reduce((a, f) => a + S.stk[f.id] * S.price[f.id], 0);
  return `<div class="brow"><button data-nav="colony">⬅ ${t('回到星球殖民')}</button></div><p class="muted small">${t('股價每 {n} 秒跳動一次。幫某個陣營送貨會讓它的股價小漲；劇情事件會讓股價暴漲或崩盤。', { n: D.STOCK_TICK })}</p>
    <div class="card"><div class="row"><span>${t('持股市值')} <span class="money">${fmt(val)}</span></span></div></div>
    ${D.FACTIONS.map(f => { const h = S.hist[f.id], p = S.price[f.id], p0 = h[Math.max(0, h.length - 13)] || p, ch = (p / p0 - 1) * 100, own = S.stk[f.id], avg = own ? S.stkCost[f.id] / own : 0;
      return `<div class="card"><div class="stk">${D.logoSVG(f.id, 30)}<div><b style="color:${f.c}">${fn(f.id)}</b><div class="small"><span class="money">${p.toFixed(2)}</span> <span class="${ch >= 0 ? 'up' : 'down'}">${ch >= 0 ? '▲' : '▼'}${Math.abs(ch).toFixed(1)}%</span>　${t('持有')} ${fmt(own)}${own ? `（${t('均價')} ${avg.toFixed(1)}）` : ''}</div></div><canvas data-spark="${f.id}" width="240" height="72"></canvas>
        <div class="row">${[1, 10, 100].map(n => `<button data-sbuy="${f.id}" data-n="${n}" ${S.cr < p * n ? 'disabled' : ''}>${t('買')} ${n}</button>`).join('')}<button data-ssell="${f.id}" data-n="10" ${own ? '' : 'disabled'}>${t('賣')} 10</button><button data-ssell="${f.id}" data-n="all" ${own ? '' : 'disabled'}>${t('全賣')}</button></div></div></div>`; }).join('')}`;
}
function drawSparks() {
  document.querySelectorAll('canvas[data-spark]').forEach(cv => {
    const f = cv.dataset.spark, h = S.hist[f], ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H); if (h.length < 2) return;
    const mn = Math.min(...h), mx = Math.max(...h), y = v => H - 6 - (v - mn) / Math.max(0.01, mx - mn) * (H - 12);
    ctx.beginPath(); h.forEach((v, i) => { const x = i / (h.length - 1) * W; i ? ctx.lineTo(x, y(v)) : ctx.moveTo(x, y(v)); });
    ctx.strokeStyle = D.FAC[f].c; ctx.lineWidth = 2; ctx.shadowColor = D.FAC[f].c; ctx.shadowBlur = 6; ctx.stroke();
  });
}

// ---------------- 艦隊 ----------------
// ---------------- 第 19 輪：星球殖民（取代運輸艦隊）----------------
const envBtns = (k, list, cur) => `<div class="cenv"><span class="muted small">${t({ ground: '地表', far: '遠景', wx: '天氣' }[k])}</span>${list.map(o => `<button class="small ${cur === o.id ? 'on' : ''}" data-cenv="${k}:${o.id}">${t(o.n)}</button>`).join('')}</div>`;
const matTxt = m => Object.entries(m).map(([k, n]) => { const have = S.col.bag[k] || 0; return `<span class="mat ${have >= n ? 'good' : 'bad'}">${D.MATS[k].i}${t(D.MATS[k].n)} ${have}/${n}</span>`; }).join('');
const lotName = L => (L ? `${D.BLD[L.b].i} ${t(D.BLD[L.b].n)}${L.b === 'farm' ? ' Lv' + L.lv : ''}` : '🏗 ' + t('空地基'));
function astShop() {
  return `<p class="muted small">${t('買一顆小行星當家園，在上面蓋農莊、研究所、倉庫和工廠。地表、遠景、天氣買了之後都可以免費換。')}</p>` + D.ASTEROIDS.map(A => { const own = sim.astOwned(S, A.id);
    return `<div class="card"><h3>🪐 ${t(A.n)}<span class="tag">${t('{n} 塊地基', { n: A.lots })}</span><span class="sp"></span>${own ? `<span class="good small">✔ ${t('已擁有')}</span>` : `<button class="primary" data-buyast="${A.id}" ${S.cr < A.cost ? 'disabled' : ''}>💰 ${fmt(A.cost)}</button>`}</h3><p class="muted small">${t(A.d)}</p></div>`; }).join('');
}
// ---------------- 第 34 輪：古代遺跡實驗室／生化培養皿／寵物訓練所 ----------------
function relabUI() {
  const rl = sim.relicSt(S), have = S.col.bag.relic || 0;
  return `<p>🧿 ${t('外星遺跡碎片')} <b>${have}</b>　${t('已裝備')} <b>${rl.on.length}/${D.RELIC_ON}</b></p><p class="muted small">${t('碎片只有星際冒險第 {n} 輪之後的古代 Boss 會掉。解鎖後可以隨時裝上／卸下。', { n: D.ANC.W })}</p>
    <div class="relics">${Object.entries(D.RELICS).map(([k, r]) => { const own = rl.own[k], on = rl.on.includes(k);
      return `<div class="relic ${on ? 'on' : own ? 'own' : ''}"><b>${t(r.n)}</b><small>${t(r.d)}</small>${!own ? `<button class="primary" data-relun="${k}" ${have >= r.cost ? '' : 'disabled'}>🔓 ${t('解鎖')} 🧿×${r.cost}</button>` : `<button class="${on ? 'on' : 'primary'}" data-relon="${k}" ${!on && rl.on.length >= D.RELIC_ON ? 'disabled' : ''}>${on ? '✔ ' + t('裝備中（點一下卸下）') : t('裝上')}</button>`}</div>`; }).join('')}</div>`;
}
function bioUI() {
  const bios = S.crew.filter(c => c.bio), left = sim.bioLeft(S);
  return `<p>🧬 ${t('生化船員')} <b>${sim.bioCount(S)}/${D.BIO.MAX}</b>　<span class="muted small">${t('能力總點數 {n}（＝目前最強★特殊船員的能力總和，跟著艦長等級變多）；每項 {a}～{b}', { n: sim.bioBudget(S), a: D.BIO.MIN, b: sim.bioMaxSt(S) })}</span></p>
    ${S.col.bioQ ? `<p>⏳ ${t('培養中…')} <b data-bioleft>${left}</b> ${t('秒')}</p>` : `<div class="row"><span class="mats">${matTxt(D.BIO.MAT)}</span><span class="sp"></span><button class="primary" data-biomake ${sim.bioOk(S) ? '' : 'disabled'}>🧬 ${t('培養生化船員')} 💰${fmt(D.BIO.CR)}</button></div>`}
    ${S.crew.length >= sim.crewMax() ? `<p class="bad small">${t('船員已滿 {n} 人', { n: sim.crewMax() })}</p>` : ''}
    <div class="bios">${bios.map(c => `<div class="bioc">${pt(c, 40)}<div><b>★ ${esc(c.n)}</b><small class="muted">${D.STATS.map(k => t(D.STAT_N[k]) + ' ' + c.st[k]).join('　')}</small></div><button data-bioed="${c.id}" class="${c.edOk ? '' : 'primary blink'}">✏️ ${t('編輯')}</button></div>`).join('')}</div>`;
}
function petTrainUI() {
  const own = Object.keys(D.PETS).concat(Object.keys(S.room.cp || {})).filter(id => S.room.pets[id]), A = UI.ptA, B = UI.ptB;
  const nm = id => { const p = sim.pet(S, id); return p ? (p.star ? '★' : '') + t(p.n) : ''; };
  return `<p class="muted small">${t('先點寵物 A，再點寵物 B，按「交換能力」。每次 {n} 星幣。', { n: fmt(D.PET_SWAP) })}</p>
    <div class="ptsel"><div><span class="tag">A</span> ${A ? `<b>${nm(A)}</b> <small>${t(sim.pet(S, A).d)}</small>` : `<span class="muted">${t('未選擇')}</span>`}</div><div><span class="tag">B</span> ${B ? `<b>${nm(B)}</b> <small>${t(sim.pet(S, B).d)}</small>` : `<span class="muted">${t('未選擇')}</span>`}</div>
    <button class="primary" data-petswap ${A && B && S.cr >= D.PET_SWAP ? '' : 'disabled'}>🔁 ${t('交換能力')} 💰${fmt(D.PET_SWAP)}</button></div>
    <div class="ptlist">${own.map(id => `<button data-ptpick="${id}" class="${id === A || id === B ? 'on' : ''}"><canvas width="64" height="48" data-petic="${sim.petSp(S, id)}"></canvas><b>${nm(id)}${sim.pet(S, id).sw ? ' 🔁' : ''}</b><small>${t(sim.pet(S, id).d)}</small></button>`).join('') || `<span class="muted">${t('還沒有寵物')}</span>`}</div>`;
}
// 生化船員編輯
function bioModal() {
  const E = UI.bioEd; if (!E) return; const c = S.crew.find(x => x.id === E.id); if (!c) { UI.bioEd = null; return; }
  const d = E.d, L = d.look, bud = sim.bioBudget(S), mx = sim.bioMaxSt(S), used = D.STATS.reduce((a, k) => a + d.st[k], 0), own = Object.keys(D.HW).filter(k => S.hwOwn[k]);
  const opt = (k, list, lab) => list.map((v, i) => `<button data-bl="${k}" data-v="${v}" class="${String(L[k]) === String(v) ? 'on' : ''}">${lab ? lab(v, i) : v}</button>`).join('');
  const sw = (k, list) => list.map(col => `<button class="swatch ${L[k] === col ? 'on' : ''}" style="background:${col}" data-bl="${k}" data-v="${col}"></button>`).join('');
  modal(`<h2>🧬 ${t('編輯生化船員')}</h2>
    <div class="creator"><div class="pbig"><canvas width="64" height="64" id="bioPrev"></canvas></div><div class="copts">
      <div class="crow"><span>${t('名稱')}</span><input id="bioName" maxlength="12" value="${esc(d.n)}"></div>
      <div class="crow"><span>${t('種族')}</span>${D.SPECIES.map(x => `<button data-bsp="${x.id}" class="${d.sp === x.id ? 'on' : ''}">${t(x.n)}</button>`).join('')}</div>
      <div class="crow"><span>${t('性別')}</span>${opt('g', ['m', 'f'], v => t(D.GENDER_N[v]))}</div>
      <div class="crow"><span>${t('髮型')}</span>${opt('hs', D.HAIRSTYLES.map((_, i) => i), (v, i) => t(D.HAIRSTYLES[i]))}</div>
      <div class="crow"><span>${t('髮色')}</span>${sw('hair', D.HAIR)}</div>
      <div class="crow"><span>${t('膚色')}</span>${sw('skin', D.SKIN)}</div>
      <div class="crow"><span>${t('眼睛')}</span>${sw('eye', D.NEON)}</div>
      <div class="crow"><span>${t('外套光')}</span>${sw('out', D.NEON)}</div>
      <div class="crow"><span>${t('義體')}</span>${opt('cy', [0, 1, 2, 3, 4], v => v)}</div>
      <div class="crow"><span>${t('頭飾')}</span>${opt('hw', [''].concat(own), v => (v ? t(D.HW[v].n) : t('無')))}</div>
    </div></div>
    <div class="slabel">${t('能力值')}　${t('剩餘點數')} <b class="${used > bud ? 'bad' : 'good'}">${bud - used}</b> / ${bud}　<span class="muted small">${t('每項 {a}～{b}', { a: D.BIO.MIN, b: mx })}</span></div>
    <div class="biost">${D.STATS.map(k => `<div class="row"><span class="skl">${t(D.STAT_N[k])}</span><button data-bst="${k}" data-dv="-5">-5</button><button data-bst="${k}" data-dv="-1">-1</button><b class="bsv">${d.st[k]}</b><button data-bst="${k}" data-dv="1">+1</button><button data-bst="${k}" data-dv="5">+5</button></div>`).join('')}</div>
    <div class="brow"><button data-close>${t('取消')}</button><button class="primary" data-biosave>${t('儲存')}</button></div>`);
  Dr.portrait($('#bioPrev'), { id: c.id, sp: d.sp, look: L });
}
function lotPanel(A, li) {
  const L = A.lots[li];
  if (!L) return `<div class="card"><h3>🏗 ${t('空地基')} #${li + 1}</h3><div class="blds">${Object.entries(D.BLD).map(([id, B]) => { const at = B.one && sim.findBld(S, id);
    return `<div class="bld"><b>${B.i} ${t(B.n)}</b><small class="muted">${t(B.d, { h: D.FARM_CAP_H })}</small>${at ? `<span class="muted small">${t('已經蓋過了（只能蓋一座）')}</span>` : `<button class="primary" data-build="${id}" ${S.cr < B.cost ? 'disabled' : ''}>💰 ${fmt(B.cost)}</button>`}</div>`; }).join('')}</div></div>`;
  const B = D.BLD[L.b], head = `<h3>${lotName(L)}<span class="sp"></span><span class="muted small">#${li + 1}</span></h3><p class="muted small">${t(B.d, { h: D.FARM_CAP_H })}</p>`;
  if (L.b === 'farm') { const up = L.lv < B.max ? D.FARM_UP(L.lv) : 0;
    return `<div class="card">${head}<div class="row"><span>${t('產量')} <b class="money">+${fmt(sim.farmRate(L))}</b> ${t('星幣／分鐘')}</span><span>${t('已存')} <b class="money" data-farmamt="${li}">${fmt(sim.farmAmt(L))}</b></span><span class="sp"></span><button class="primary" data-harvest="${li}">🌾 ${t('收成')}</button>${up ? `<button data-farmup="${li}" ${S.cr < up ? 'disabled' : ''}>⬆ Lv${L.lv + 1} 💰${fmt(up)}</button>` : `<span class="muted small">${t('已滿級')}</span>`}</div></div>`; }
  if (L.b === 'relab') return `<div class="card">${head}${relabUI()}</div>`;   /* 第 34 輪 */
  if (L.b === 'bio') return `<div class="card">${head}${bioUI()}</div>`;
  if (L.b === 'pettrain') return `<div class="card">${head}${petTrainUI()}</div>`;
  if (L.b === 'drone') return `<div class="card">${head}<div class="parts">${Object.entries(D.DRONES).map(([id, dd]) => `<div class="part"><canvas class="pthumb" width="96" height="64" data-dronei="${id}"></canvas><div class="pi"><b>${t(dd.n)}</b><span class="sxs">${chip('c-fire', t(dd.d))}</span><span class="mats">${matTxt(dd.mat)}</span></div>${S.drones[id] ? `<span class="good small">✔ ${t('已擁有')}</span>` : `<button class="primary" data-mkdrone="${id}" ${sim.droneOk(S, id) ? '' : 'disabled'}>🔨 ${fmt(dd.cr)}</button>`}</div>`).join('')}</div><p class="muted small">${t('做好的無人機會一直跟著飛船：攻擊型飄在左上、防禦型飄在右上。可以在「改造飛船」裝上／卸下、在「外觀」調整顏色。')}</p></div>`;
  if (L.b === 'exch') return `<div class="card">${head}<button class="primary ${sim.stkUp(S) ? 'dot' : ''}" data-nav="stock">📈 ${t('進入交易所')}</button></div>`;
  if (L.b === 'vault') return `<div class="card">${head}<button class="primary" data-bag>🎒 ${t('打開倉庫')}</button></div>`;
  if (L.b === 'lab') { const rs = S.col.rs;
    return `<div class="card">${head}${rs ? `<p>🔬 ${t('研發中：{n}', { n: pn(rs.id) })}　⏳ <b data-rsleft>${sim.resLeft(S)}</b> ${t('秒')}</p>` : ''}<div class="parts">${D.CRAFT.filter(r => r.rs).map(r => { const p = D.PARTS[r.id], done = S.col.bp[r.id];
      return `<div class="part"><img class="pthumb" src="${Dr.partURL(r.id, S.look)}" alt=""><div class="pi"><b>${pn(r.id)}</b><span class="sxs">${STAT_LINE(p)}</span><small class="muted">${t('研發立刻完成')}</small></div>${done ? `<span class="good small">✔ ${t('已研發')}</span>` : rs && rs.id === r.id ? `<span class="muted small">⏳</span>` : `<button class="primary" data-research="${r.id}" ${sim.canRes(S, r) ? '' : 'disabled'}>💰 ${fmt(r.rs[0])}</button>`}</div>`; }).join('')}</div></div>`; }
  // 製作工廠
  return `<div class="card">${head}<div class="parts">${D.CRAFT.map(r => { const p = D.PARTS[r.id], know = sim.knowBp(S, r);
    return `<div class="part ${know ? '' : 'lockp'}"><img class="pthumb" src="${Dr.partURL(r.id, S.look)}" alt=""><div class="pi"><b>${pn(r.id)}</b><span class="sxs">${STAT_LINE(p)}</span><span class="mats">${matTxt(r.mat)}</span></div>${S.own[r.id] ? `<span class="good small">✔ ${t('已擁有')}</span>` : !know ? `<span class="muted small">🔒 ${t('先到武器研究所研發')}</span>` : `<button class="primary" data-craft="${r.id}" ${sim.craftOk(S, r) ? '' : 'disabled'}>🔨 ${fmt(r.cr)}</button>`}</div>`; }).join('')}</div></div>`;
}
function pColony() {
  if (S.nw.colony) { S.nw.colony = 0; navs(); }
  const C = S.col;
  if (!C.ast.length || UI.astBuy) return (C.ast.length ? `<div class="brow"><button data-ast="${C.cur}">⬅ ${t('回到基地')}</button></div>` : '') + astShop();
  const A = sim.ast(S) || C.ast[0], AD = D.ASTEROIDS.find(x => x.id === A.id), sel = UI.colSel != null && UI.colSel < A.lots.length ? UI.colSel : null, tot = sim.farmTotal(S);
  const rate = sim.farms(S).reduce((a, L) => a + sim.farmRate(L), 0);
  return `<div class="tabs asts">${C.ast.map((a, i) => `<button data-ast="${i}" class="${i === C.cur ? 'on' : ''}">🪐 ${t(D.ASTEROIDS.find(x => x.id === a.id).n)}</button>`).join('')}${C.ast.length < D.ASTEROIDS.length ? `<button data-astbuy>🛒 ${t('買小行星')}</button>` : ''}</div>
    <div class="colony"><canvas id="colCv" width="${Dr.COL_W}" height="${Dr.COL_H}"></canvas></div>
    ${UI.colLook ? `<div class="card collook"><h3>🎨 ${t('星球外觀')}<span class="muted small">${t('免費切換，上面畫面即時預覽')}</span><span class="sp"></span><button class="primary" data-collook>✔ ${t('完成')}</button></h3>${envBtns('ground', D.COL_GROUND, A.ground)}${envBtns('far', D.COL_FAR, A.far)}${envBtns('wx', D.COL_WX, A.wx)}</div>` : `
    <div class="row small roomsum"><span>🌾 ${t('農莊產量')} <b class="money">+${fmt(rate)}</b> ${t('星幣／分鐘')}</span><span>${t('可收成')} <b class="money" data-farmtot>${fmt(tot)}</b></span><span class="sp"></span><button class="primary" data-harvest="all" ${tot ? '' : 'disabled'}>🌾 ${t('全部收成')}</button><button data-collook>🎨 ${t('星球外觀')}</button>${sim.hasBld(S, 'vault') ? `<button data-bag>🎒 ${t('倉庫')}</button>` : ''}${sim.hasBld(S, 'exch') ? `<button data-nav="stock" class="${sim.stkUp(S) ? 'dot' : ''}">📈 ${t('交易所')}</button>` : ''}</div>
    <div class="lots">${A.lots.map((L, i) => `<button data-lot="${i}" class="${sel === i ? 'on' : ''} ${L && L.b === 'bio' && S.crew.some(c => c.bio && !c.edOk) ? 'blink' : ''}">${lotName(L)}</button>`).join('')}</div>
    ${sel != null ? lotPanel(A, sel) : `<p class="muted small">👆 ${t('點畫面上的地基（或上面的按鈕）蓋建築、管理建築。')}</p>`}
    <p class="muted small">${t(AD.d)}</p>`}`;
}
function bagModal() {
  const B = S.col.bag, ks = Object.keys(D.MATS);
  modal(`<h2>🎒 ${t('戰利品倉庫')}</h2><p class="muted small">${t('出任務打倒敵人掉落的素材（要成功送達才帶得回來）。到製作工廠可以拿來做武器和零件。')}</p>
    <div class="bag">${ks.map(k => `<div class="slotb ${B[k] ? '' : 'empty'}"><span class="bi">${D.MATS[k].i}</span><b>${t(D.MATS[k].n)}</b><span class="bn">×${B[k] || 0}</span><small class="muted">${t(D.MATS[k].d)}</small></div>`).join('')}</div>
    <div class="brow"><button data-close>${t('關閉')}</button></div>`);
}
function colTap(e) {
  const A = sim.ast(S); if (!A) return;
  const cv = e.target, rc = cv.getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * Dr.COL_W, y = (e.clientY - rc.top) / rc.height * Dr.COL_H;
  const i = Dr.lotHit(x, y, A.lots.length);
  if (i >= 0) { UI.colSel = i; renderPanel(); }
}

// ---------------- 第 21 輪：星際冒險 ----------------
const pct = p => Math.round(p * 1000) / 10 + '%';
// 第 33 輪：星際冒險分兩條路線（探索冒險／海盜掠奪）
function pAdv() {
  if (UI.advMode === 'explore') return `<div class="brow"><button data-advmode="">⬅ ${t('選擇路線')}</button></div>` + pAdvExplore();
  if (UI.advMode === 'raid') return pRaid();
  const st = sim.stats(S), RD = sim.raidState(S);
  return `<div class="row small" style="margin-bottom:8px"><span class="c-hp">🛡 ${t('船體HP')} ${Math.ceil(S.hp)}/${st.hp}</span><span class="c-fire">🎯 ${t('火力')} ${st.fire}</span><span class="c-spd">⚡ ${t('速度')} ${st.speed}</span><span class="sp"></span>${sim.repairCost(S) > 0 ? repairUI(true) : ''}</div>
    <div class="advpick"><button data-advmode="explore"><span class="ai">🗺️</span><b>${t('探索冒險')}</b><small>${t('一輪一輪往深處打怪物、Boss，報酬倍率越來越高。')}</small>${S.advBest ? `<span class="tag">🏆 ${t('最佳紀錄：撐過 {n} 輪', { n: S.advBest })}</span>` : ''}</button>
    <button data-advmode="raid"><span class="ai">🏴‍☠️</span><b>${t('海盜掠奪')}</b><small>${t('成為海盜，攔截太空中的戰艦搶錢、搶零件、搶素材。也可以掠奪朋友的戰艦！')}</small><span class="tag">⚔️ ${t('掠奪成功 {n} 次', { n: RD.win || 0 })}</span></button></div>`;
}
const mmss = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
const TIER_CLS = { weak: 'tw', mid: 'tm', strong: 'ts', legend: 'tl' };
function raidRow(x, fr) {
  (UI.ptx = UI.ptx || {})[x.id] = { id: x.id, sp: x.sp, look: x.cl || {} }; (UI.shipx = UI.shipx || {})[x.id] = x;
  const tier = fr ? sim.friendTier(S, x) : x.tier, rw = sim.raidReward(S, x), cd = fr && x.cd && x.cd > Date.now() ? Math.ceil((x.cd - Date.now()) / 1000) : 0;
  return `<div class="rrow ${fr ? 'fr' : ''}"><canvas class="rpt" width="56" height="56" data-ptx="${x.id}"></canvas>
    <div class="rnm"><b>${fr ? '🤝 ' : ''}${esc(x.n)}</b><small>Lv.${x.lv}</small><i class="rq">💬 ${t(x.q || (x.q = D.RAID_TAUNT[x.id.length % D.RAID_TAUNT.length]))}</i>${fr ? `<small class="muted fext">${[x.job && '👤 ' + t((D.JOBS.find(j => j.id === x.job) || {}).n || ''), (x.dr || []).length && '🛸 ' + x.dr.map(id => t(D.DRONES[id].n)).join('、'), (x.rl || []).length && '🗿 ' + t('碎片') + ' ' + x.rl.join(''), x.st && x.st.armor && '🧱 ' + x.st.armor].filter(Boolean).join('　')}</small>` : ''}</div>
    <span class="rtier ${TIER_CLS[tier]}">${t(D.RAID.TIER_N[tier])}</span>
    <canvas class="rship" width="210" height="84" data-shipx="${x.id}"></canvas>
    <span class="money small">💰 ${fmt(rw)}</span>
    <span class="rbtns">${cd ? `<button disabled>⏳ ${mmss(cd)}</button>` : `<button class="primary" data-raid="${x.id}" ${S.hp <= 1 ? 'disabled' : ''}>🏴‍☠️ ${t('掠奪這艘！')}</button>`}${fr ? `<button class="small" data-fdel="${x.id}">🗑 ${t('刪除')}</button>` : ''}</span></div>`;
}
// 第 35 輪：相鄰兩位船長的台詞不重複（舊名單、好友也照修）
function fixTaunts(list) { list.forEach((x, i) => { const prev = i ? list[i - 1].q : null; if (!x.q || x.q === prev) { const pool = D.RAID_TAUNT.filter(q => q !== prev && q !== (list[i + 1] || {}).q); x.q = pool[Math.floor(Math.random() * pool.length)]; } }); return list; }
function pRaid() {
  const RD = sim.raidState(S), st = sim.stats(S); if (!RD.list.length && sim.raidRefresh(S)) save();
  const left = sim.raidFreeLeft(S);
  return `<div class="brow"><button data-advmode="">⬅ ${t('選擇路線')}</button><span class="sp"></span><span class="small">🏴‍☠️ ${t('勝')} <b class="good">${RD.win || 0}</b>　${t('敗')} <b class="bad">${RD.lose || 0}</b></span></div>
    <div class="row small" style="margin:6px 0"><span class="c-hp">🛡 ${t('船體HP')} ${Math.ceil(S.hp)}/${st.hp}</span><span class="c-fire">🎯 ${t('火力')} ${st.fire}</span><span class="c-spd">⚡ ${t('速度')} ${st.speed}</span><span class="sp"></span>${sim.repairCost(S) > 0 ? repairUI(true) : ''}</div>
    <div class="card"><h3>🏴‍☠️ ${t('掠奪名單')}<span class="sp"></span>${left ? `<button data-raidref>🔄 ${t('刷新')} 💰${fmt(D.RAID.REFRESH_CR)}</button><span class="muted small">${t('免費刷新')} <b data-raidfree>${mmss(left)}</b></span>` : `<button class="primary" data-raidref>🔄 ${t('免費刷新')}</button>`}</h3>
      <p class="muted small">${t('強度跟等級無關，看的是對方船上的零件和武器。打贏拿獎金和素材，還有機會搶到你沒有的零件；打輸會被扣「獎金 ×{p}」的星幣。每艘船的戰術都不一樣：有的跑很快一直丟飛彈、有的裝甲超厚滿身副炮等你靠近……', { p: Math.round(D.RAID.LOSE_K * 100) + '%' })}</p>
      <div class="rlist">${fixTaunts(RD.list).map(x => raidRow(x)).join('') || `<p class="muted">${t('名單是空的，刷新一下吧。')}</p>`}</div></div>
    <div class="card"><h3>🤝 ${t('好友戰艦')}<span class="muted small">${(S.friends || []).length}/${D.RAID.FRIEND_MAX}</span></h3>
      <p class="muted small">${t('匯出自己的戰船代碼傳給朋友；貼上朋友的代碼就能掠奪他。掠奪好友成功：一定拿到一個你沒有的零件，獎金是一般掠奪的 2 倍（同一位好友打贏後要等 {n} 分鐘）。', { n: D.RAID.FRIEND_CD / 60000 })}</p>
      <div class="brow"><button data-rexport>📤 ${t('匯出我的戰船代碼')}</button></div>
      <div class="fimp"><textarea id="fcode" rows="2" placeholder="${t('貼上朋友的戰船代碼（SF1-…）')}"></textarea><button class="primary" data-rimport ${(S.friends || []).length >= D.RAID.FRIEND_MAX ? 'disabled' : ''}>📥 ${t('匯入')}</button></div>
      <div class="rlist">${fixTaunts(S.friends || []).map(f => raidRow(f, 1)).join('')}</div></div>`;
}
function drawShipThumbs(root) {
  root.querySelectorAll('canvas[data-shipx]').forEach(cv => { const x = (UI.shipx || {})[cv.dataset.shipx]; if (!x) return; const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.imageSmoothingEnabled = false; c.save(); c.translate(cv.width / 2, cv.height / 2 + 4); c.scale(-0.5, 0.5); Dr.ship(c, x.ship, x.look, 0.2, { flame: 1 }); c.restore(); });
}
function goRaid(tgt) {
  if (!tgt || S.hp <= 1) return;
  UI.R = sim.startRaid(S, tgt); UI.speed = 1;
  closePanel(); $('#topnav').hidden = true; $('#botnav').hidden = true; $('#runui').hidden = false;
  const R = UI.R, SG = D.RAID.STRAT[tgt.strat] || D.RAID.STRAT.balanced;
  $('#runtop').innerHTML = `🏴‍☠️ <b>${t('掠奪')} ${esc(tgt.n)}　Lv.${tgt.lv}</b><small><span class="rtier ${TIER_CLS[R.raid.tier]}">${t(D.RAID.TIER_N[R.raid.tier])}</span>　${t('對方戰術')}：${t(SG.n)}　💰 ${fmt(R.raid.reward)}</small>`;
  $('#speeds').innerHTML = [1, 2, 4].map(n => `<button data-speed="${n}" class="${n === 1 ? 'on' : ''}">×${n}</button>`).join('');
  runHud(true);
}
function raidFinish() {
  const R = UI.R, out = sim.raidEnd(S, R);
  UI.R = null; $('#runui').hidden = true; $('#topnav').hidden = false; $('#botnav').hidden = false;
  save(); topbar(); navs();
  const ml = matsLine(out.mats);
  const body = out.win ? `<h2>🏴‍☠️ ${t('掠奪成功！')}</h2><p>${t('擊沉了 {n} 的戰艦。', { n: esc(out.tgt.n) })}</p><div class="sum"><span>${t('獎金')}</span><b class="money">+${fmt(out.cr)}</b><span>${t('經驗')}</span><b>+${out.xp}</b></div>
      ${out.part ? `<p class="gift">🔩 ${t('搶到零件：{n}！到「改造飛船」裝上', { n: pn(out.part) })}</p>` : ''}${ml ? `<p class="gift">🎒 ${t('素材存進戰利品倉庫：')}${ml}</p>` : ''}`
    : `<h2 class="bad">💥 ${t('掠奪失敗')}</h2><p>${t(out.why || '飛船被打沉了', { n: esc(out.whyN || '') })}。</p><div class="sum"><span>${t('損失')}</span><b class="bad">${fmt(out.cr)}</b></div>`;
  modal(`${body}${out.lvUp ? `<p class="lvup">⭐ ${t('升級！Lv.{n}，獲得 {p} 點能力點（點左上名字分配）', { n: S.lv, p: out.lvUp * D.LV_PTS })}</p>` : ''}${sim.achReady(S) ? `<p class="gift">🏅 ${t('有新的勳章可以領取！到艦長室打開勳章盒')}</p>` : ''}<div class="brow"><button class="primary" data-close data-reraid>${t('繼續')}</button></div>`, true);
}
function exportModal() {
  const code = sim.exportCode(S);
  modal(`<h2>📤 ${t('我的戰船代碼')}</h2><p class="muted small">${t('把這串代碼傳給朋友，他貼到「好友戰艦」就能掠奪你的船（代碼是你現在的裝備和數值）。')}</p><textarea id="mycode" class="codebox" rows="5" readonly>${code}</textarea><div class="brow"><button class="primary" data-copycode>📋 ${t('複製')}</button><button data-close>${t('關閉')}</button></div>`);
}
// ---------------- 第 33 輪：勳章盒 ----------------
const ACH_D = { wins: '完成 {v} 趟任務', boss: '打倒 {v} 隻 Boss', adv: '星際冒險撐過 {v} 輪', raid: '掠奪成功 {v} 次', rmid: '打贏「中」以上強度 {v} 次', rstrong: '打贏「強」以上強度 {v} 次', rlegend: '擊沉「傳說」戰艦 {v} 次', fw: '掠奪好友成功 {v} 次', friends: '匯入 {v} 位好友', pets: '收集 {v} 隻寵物', lv: '艦長等級達到 {v}', earned: '累計賺進 {v} 星幣', bj: '21 點玩 {v} 局', anc_relic: '擊倒「遠古外星科技遺跡」', anc_qghost: '擊倒「海盜女王的虛影」', anc_whale: '擊倒「遠古蟲族利維坦巨鯨」' };
// ---------------- 第 45 輪：怪物圖鑑 ----------------
const DEX_KIND = { e: '一般敵人', a: '異形', b: 'Boss' };
function dexStats(k) {
  const id = k.slice(2), pct = v => Math.round(v * 100) + '%', L = [];
  if (k[0] === 'b') { const B = D.BOSSES[id]; L.push([t('類型'), t({ melee: '近戰型', ranged: '高速型', tank: '重裝型' }[B.kind])], [t('HP'), fmt(B.hp)], [t('傷害'), Math.round(B.dmg * D.BOSS_DMG_X)], [t('射程'), B.range], [t('攻擊間隔'), B.cd + t('秒')], [t('命中'), pct(B.acc)], [t('閃避'), B.eva + '%'], B.kind === 'tank' ? [t('停留距離'), B.hold] : [t('速度'), B.spd], [t('限時'), B.time + t('秒')]); }
  else if (k[0] === 'a') { const A = D.ALIENS.find(a => a.id === id), E = D.ENEMY.alien; L.push([t('HP'), `×${A.hp}（${Math.round(E.hp * A.hp)}）`], [t('傷害'), `×${A.dmg}（${Math.round(E.dmg * A.dmg)}）`], [t('射程'), E.range], [t('攻擊間隔'), E.cd + t('秒')], [t('命中'), pct(E.acc)], [t('閃避'), E.eva + '%']); }
  else { const E = D.ENEMY[id]; L.push([t('HP'), E.hp], [t('傷害'), E.dmg], [t('射程'), E.range], [t('攻擊間隔'), E.cd + t('秒')], [t('命中'), pct(E.acc)], [t('閃避'), E.eva + '%']); if (E.hold) L.push([t('停留距離'), E.hold]); if (E.kspd) L.push([t('逼近要的速度'), '>' + E.kspd]); }
  return L.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('');
}
function dexModal() {
  const X = sim.dexOf(S), n = D.DEX.filter(x => X.seen[x.k]).length, ready = D.DEX.filter(x => sim.dexCan(S, x.k));
  modal(`<h2>📖 ${t('怪物圖鑑')}<span class="muted small">　${n}/${D.DEX.length}</span></h2><p class="muted small">${t('第一次在戰鬥中遇到就會開啟；開啟後可以領取獎金。一般敵人、異形的 HP／傷害是「普通」難度的基本值，越難越強。')}</p>
    ${ready.length ? `<div class="brow"><button class="primary" data-dexall>📖 ${t('全部領取')}（💰${fmt(ready.reduce((q, x) => q + x.cr, 0))}）</button></div>` : ''}
    ${['e', 'a', 'b'].map(g => `<h3 class="dexh">${t(DEX_KIND[g])}</h3><div class="dex">${D.DEX.filter(x => x.k[0] === g).map(x => { const seen = X.seen[x.k], got = X.got[x.k];
      return `<div class="dexc ${seen ? '' : 'lock'} ${seen && !got ? 'ready' : ''}"><canvas width="160" height="110" data-dexcv="${x.k}" data-lock="${seen ? 0 : 1}"></canvas><div class="dexi"><b>${seen ? t(sim.dexName(x.k)) : t('？？？')}</b>
        ${seen ? `<div class="dexs">${dexStats(x.k)}</div><p class="small">${t(x.d)}</p>` : `<p class="muted small">${t('還沒遇見過')}</p>`}
        <div class="row">${got ? `<span class="good small">✔ ${t('已領取')}</span>` : `<button class="${seen ? 'primary' : ''}" data-dexget="${x.k}" ${seen ? '' : 'disabled'}>💰 ${fmt(x.cr)}</button>`}</div></div></div>`; }).join('')}</div>`).join('')}
    <div class="brow"><button data-close>${t('關閉')}</button></div>`);
  $('#modalBody').classList.add('wide');
  dexAnim();
}
function dexDraw(cv, k, tm) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, lock = cv.dataset.lock === '1';
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false;
  c.save(); c.translate(W / 2, H / 2 + Math.sin(tm * 1.6) * 2);
  const id = k.slice(2);
  if (k === 'e_pirate' || k === 'e_chase') { c.scale(-0.42, 0.42); Dr.ship(c, Dr.PIRATE, Dr.PIRATE_LOOK, tm, { flame: 1 }); }
  else if (k[0] === 'e' && D.ENEMY[id] && D.ENEMY[id].ship) { const E = D.ENEMY[id]; c.scale(-0.4, 0.4); Dr.ship(c, E.ship, E.look, tm, { flame: E.kite ? 1.5 : 0.8 }); }   /* 第 50 輪 */
  else if (k === 'e_ghost') { c.globalAlpha = 0.75 + Math.sin(tm * 9) * 0.1; c.scale(-0.42, 0.42); Dr.ship(c, Dr.GHOST, Dr.GHOST_LOOK, tm, { flame: 1.2 }); }
  else if (k === 'e_blockade') { if (!Dr.sprite(c, 'e_blockade', tm, -1, 120)) Dr.tank(c, tm, 0.6); }
  else if (k[0] === 'a') { if (!Dr.sprite(c, k, tm, -1, 100)) { c.scale(-1, 1); Dr.alienSp(c, id, tm, 0.6); } }
  else { if (!Dr.sprite(c, k, tm, -1, 140)) Dr.boss(c, id, tm, 0.35, -1); }
  c.restore();
  if (lock) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#1a2233'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
}
function dexAnim() {
  if (UI.dexRaf) return;
  const t0 = performance.now(), loop = now => { const cvs = $('#modal').hidden ? [] : [...$('#modalBody').querySelectorAll('canvas[data-dexcv]')]; if (!cvs.length) { UI.dexRaf = 0; return; }
    cvs.forEach(cv => dexDraw(cv, cv.dataset.dexcv, (now - t0) / 1000)); UI.dexRaf = requestAnimationFrame(loop); };
  UI.dexRaf = requestAnimationFrame(loop);
}
// 戰鬥中第一次遇到：開圖鑑＋提示
function dexWatch(R) { if (!R || !R.ens) return; R.ens.forEach(e => { if (e.dexd) return; e.dexd = 1; const k = sim.dexSee(S, e); if (k) { toast('📖 ' + t('怪物圖鑑開啟：{n}', { n: t(sim.dexName(k)) }), 'good'); navs(); } }); }
function medalModal() {
  const got = S.ach || {}, n = D.ACH.filter(a => got[a.id]).length;
  modal(`<h2>🏅 ${t('勳章盒')}<span class="muted small">　${n}/${D.ACH.length}</span></h2><p class="muted small">${t('達成條件就能領取勳章和獎金。')}</p>${sim.achReady(S) ? `<div class="brow"><button class="primary" data-achall>🏅 ${t('全部領取')}（💰${fmt(D.ACH.filter(a => !got[a.id] && sim.achDone(S, a)).reduce((q, a) => q + a.cr, 0))}）</button></div>` : ''}
    <div class="medals">${D.ACH.map(a => { const v = sim.achVal(S, a.k), done = v >= a.v, own = got[a.id];
      return `<div class="medal ${own ? 'own' : done ? 'ready' : ''}"><canvas width="72" height="72" data-medal="${a.id}"></canvas><b>${t(a.n)}</b><small class="muted">${t(ACH_D[a.k], { v: fmt(a.v) })}</small>
        <small>${own ? `<span class="good">✔ ${t('已領取')}</span>` : `${fmt(Math.min(v, a.v))}/${fmt(a.v)}`}</small>${own ? '' : `<button class="${done ? 'primary' : ''}" data-achget="${a.id}" ${done ? '' : 'disabled'}>💰 ${fmt(a.cr)}</button>`}</div>`; }).join('')}</div>
    <div class="brow"><button data-close>${t('關閉')}</button></div>`);
  $('#modalBody').querySelectorAll('canvas[data-medal]').forEach(cv => { const a = D.ACH.find(x => x.id === cv.dataset.medal); Dr.medal(cv, a, !!got[a.id] || sim.achDone(S, a)); });
}
function pAdvExplore() {
  const st = sim.stats(S), A = D.ADV, rows = [1, 2, 3, 5, 7, 9, 10, 11, 15].map(w => `<tr class="${w >= A.ALL_BOSS ? 'bossrow' : ''}"><td>${t('第 {n} 輪', { n: w })}</td><td>${t(D.DIFF_N[A.diff(w)])}</td><td class="money">×${A.mult(w)}</td><td>${pct(A.bossP(w))}</td><td>×${A.dropK(w).toFixed(1)}</td></tr>`).join('');
  return `<div class="row small" style="margin-bottom:8px"><span class="c-hp">🛡 ${t('船體HP')} ${Math.ceil(S.hp)}/${st.hp}</span><span class="c-fire">🎯 ${t('火力')} ${st.fire}</span><span class="c-spd">⚡ ${t('速度')} ${st.speed}</span><span class="sp"></span>${sim.repairCost(S) > 0 ? repairUI(true) : ''}</div>
    <div class="card"><h3>⚔️ ${t('星際冒險')}<span class="sp"></span>${S.advBest ? `<span class="tag">🏆 ${t('最佳紀錄：撐過 {n} 輪', { n: S.advBest })}</span>` : ''}</h3>
      <p>${t('不載貨，自由出擊！每一輪隨機遇到 3 段敵人（海盜攔截、包圍戰、異形、鬼盜船……運氣不好會抽到 Boss）。打完一輪可以選擇回港領錢，或繼續往深處打。')}</p>
      <ul class="small advrules"><li>${t('打越多輪：報酬倍率越高、掉寶率越高、寵物越容易拿到，但敵人也越強。')}</li><li>${t('前幾輪報酬很少，越後面越多；Boss 越來越常出現，第 {n} 輪起每一段都是 Boss。', { n: A.ALL_BOSS })}</li><li>${t('打倒 Boss 一定拿到寵物；寵物當場就給，不會因為失敗被收回。')}</li><li class="good">🗿 ${t('第 {n} 輪起，Boss 很常是三隻古代 Boss（遠古外星科技遺跡／海盜女王的虛影／遠古蟲族利維坦巨鯨）：超硬、超痛，打倒直接拿 {c} 星幣＋外星遺跡碎片（冒險失敗也不會被收走）。', { n: D.ANC.W, c: fmt(D.ANC.CR.relic) })}</li><li class="bad">${t('被打沉或 Boss 逃走＝冒險失敗：累積的星幣只拿回 {p}，素材全部掉光。', { p: pct(A.FAIL_KEEP) })}</li><li>${t('船體HP 會延續到下一輪，輪與輪之間不會回血（航行維修還是有效）。')}</li></ul>
      <div class="brow"><button class="primary" data-advgo ${S.hp <= 1 ? 'disabled' : ''}>🚀 ${t('出發冒險')}</button></div></div>
    <div class="card"><table class="advt"><tr><th>${t('輪數')}</th><th>${t('敵人強度')}</th><th>${t('報酬倍率')}</th><th>${t('每段 Boss 機率')}</th><th>${t('掉寶率')}</th></tr>${rows}</table></div>`;
}
const giftLine = g => (g.k === 'pet' ? `<p class="gift">🐾 ${t('獲得寵物：{n}（{d}）', { n: t(D.PETS[g.id].n), d: t(D.PETS[g.id].d) })}</p>` : `<p class="gift">🎁 ${t('艦長室已經收集完了，改給 {n} 星幣', { n: fmt(g.n) })}</p>`);
const matsLine = m => (m && Object.keys(m).length ? Object.entries(m).map(([k, n]) => D.MATS[k].i + t(D.MATS[k].n) + '×' + n).join('、') : '');
function goAdv() {
  if (S.hp <= 1) return;
  UI.R = sim.startAdv(S); UI.speed = 1; UI.mus = 'run';
  closePanel(); $('#topnav').hidden = true; $('#botnav').hidden = true; $('#runui').hidden = false;
  $('#speeds').innerHTML = [1, 2, 4].map(n => `<button data-speed="${n}" class="${n === 1 ? 'on' : ''}">×${n}</button>`).join('');
  advTop(); runHud(true);
}
function advTop() { const A = UI.R.adv; $('#runtop').innerHTML = `⚔️ <b>${t('星際冒險')}　${t('第 {n} 輪', { n: A.w })}</b><small>${t('報酬倍率')} ×${D.ADV.mult(A.w)}　💰 ${t('累積獎金')} ${fmt(A.pot)}</small>`; }
// 打完一輪：結算 → 問要不要繼續
function advWave() {
  const R = UI.R, o = sim.advBank(S, R), A = R.adv, nx = A.w + 1, ml = matsLine(o.mats);
  modal(`<h2>✅ ${t('第 {n} 輪完成！', { n: o.w })}</h2><div class="sum"><span>${t('本輪基本報酬')}</span><b class="money">+${fmt(o.base)}</b><span>${t('擊破戰利品')}</span><b class="money">+${fmt(o.loot)}</b><span>${t('報酬倍率')}</span><b>×${o.mult}</b><span>${t('本輪獲得')}</span><b class="money">+${fmt(o.earn)}</b><span>${t('累積獎金')}</span><b class="money big">${fmt(A.pot)}</b><span>${t('船體HP')}</span><b class="${R.hp < R.st.hp * 0.35 ? 'bad' : 'good'}">${Math.ceil(R.hp)} / ${R.st.hp}</b></div>
    ${(o.anc || []).map(g => `<p class="gift">🗿 ${t('擊倒古代 Boss「{n}」！獎金 {c} 星幣、外星遺跡碎片 ×{f}（已直接入帳）', { n: t(D.BOSSES[g.id].n), c: fmt(g.cr), f: g.n })}</p>`).join('')}${o.pets.map(giftLine).join('')}${ml ? `<p class="gift">🎒 ${t('撿到素材（回港才入庫）：')}${ml}</p>` : ''}
    <p class="muted small">${t('下一輪（第 {n} 輪）：敵人強度 {d}、報酬倍率 ×{m}、每段 Boss 機率 {b}。', { n: nx, d: t(D.DIFF_N[D.ADV.diff(nx)]), m: D.ADV.mult(nx), b: pct(D.ADV.bossP(nx)) })}</p>
    <p class="bad small">${t('被打沉的話，累積獎金只拿回 {p}，素材全部掉光。', { p: pct(D.ADV.FAIL_KEEP) })}</p>
    <div class="brow"><button data-advhome>🏠 ${t('回港領取 {n}', { n: fmt(A.pot) })}</button><button class="primary" data-advnext>⚔️ ${t('繼續第 {n} 輪', { n: nx })}</button></div>`, true);
}
function advNext() { const R = UI.R; if (!R || !R.adv) return; closeModal(); sim.advNext(R); advTop(); runHud(true); }
function advFinish(ok) {
  const R = UI.R, out = sim.advEnd(S, R, ok);
  UI.R = null; UI.mus = 'dock'; $('#runui').hidden = true; $('#topnav').hidden = false; $('#botnav').hidden = false;
  save(); topbar(); navs();
  const ml = matsLine(out.mats);
  const head = ok ? `<h2>🏠 ${t('平安回港！')}</h2>` : `<h2 class="bad">💥 ${t('冒險失敗')}</h2><p>${t(out.why || '飛船被打沉了', { n: t(out.whyN || '') })}。${t('飛船被拖回港口，累積獎金只拿回 {p}，素材全部掉光。', { p: pct(D.ADV.FAIL_KEEP) })}</p>${rockTip(out)}`;
  modal(`${head}<div class="sum"><span>${t('撐過的輪數')}</span><b>${out.waves}</b><span>${t('累積獎金')}</span><b class="money">${fmt(out.pot)}</b>${ok ? '' : `<span>${t('拿回')}</span><b class="money">${fmt(out.got)}</b>`}<span>${t('船員薪水')}</span><b class="bad">-${fmt(out.wage)}</b><span>${t('淨賺')}</span><b class="money">${fmt(out.cr)}</b><span>${t('擊破')}</span><b>${out.kills}</b><span>${t('打倒 Boss')}</span><b>${out.bosses}</b><span>${t('經驗')}</span><b class="good">+${out.xp}</b><span>${t('最佳紀錄')}</span><b>${t('{n} 輪', { n: out.best })}</b></div>
    ${(out.anc || []).map(g => `<p class="gift">🗿 ${t('擊倒古代 Boss「{n}」！獎金 {c} 星幣、外星遺跡碎片 ×{f}（已直接入帳）', { n: t(D.BOSSES[g.id].n), c: fmt(g.cr), f: g.n })}</p>`).join('')}${out.pets.length ? `<p class="small">${t('這趟拿到的寵物：')}${out.pets.map(g => (g.k === 'pet' ? '🐾' + t(D.PETS[g.id].n) : '🎁' + fmt(g.n))).join('、')}</p>` : ''}${ml ? `<p class="gift">🎒 ${t('素材存進戰利品倉庫：')}${ml}</p>` : ''}
    ${out.lvUp ? `<p class="lvup">⭐ ${t('升級！Lv.{n}，獲得 {p} 點能力點（點左上名字分配）', { n: S.lv, p: out.lvUp * D.LV_PTS })}</p>` : ''}<div class="brow"><button class="primary" data-close>${t('繼續')}</button></div>`, true);
}

// ---------------- 跑船 ----------------
function startRun(id) {
  const m = id.startsWith('story') ? sim.storyMission(S) : id.startsWith('fb_') ? sim.bossMissions(S).find(x => x.id === id) : S.missions.find(x => x.id === id);
  if (!m || sim.check(S, m).length) return;
  if (m.story != null) { const sm = D.STORY[m.story]; UI.story = { lines: sm.intro.map(x => t(x, { name: esc(S.name) })), who: sm.who, fac: sm.fac, org: sm.org, i: 0, done: () => go(m) }; storyPage(); return; }
  if (m.fboss) { const fb = D.FBOSS[m.fboss]; UI.story = { lines: fb.intro.map(x => t(x, { name: esc(S.name) })), who: fb.who, fac: m.fac, i: 0, done: () => go(m) }; storyPage(); return; }
  go(m);
}
function go(m) {
  UI.R = sim.startRun(S, m); UI.speed = 1; UI.mus = 'run';
  closePanel(); $('#topnav').hidden = true; $('#botnav').hidden = true; $('#runui').hidden = false;
  $('#runtop').innerHTML = `${m.org ? '📡' : D.logoSVG(m.fac, 18)} <b>${t(m.title || m.cargo)}</b><small>${m.fboss ? '👑 ' + t('Boss 戰') : `📦 ${t(m.cargo)}（${m.wt}）➜ ${destN(m)}`}</small>`;
  $('#speeds').innerHTML = [1, 2, 4].map(n => `<button data-speed="${n}" class="${n === 1 ? 'on' : ''}">×${n}</button>`).join('');
  runHud(true);
}
function runHud(full) {
  const R = UI.R; if (!R) return;
  const pct = R.hp / R.st.hp * 100;
  $('#runhp').style.width = pct + '%'; $('#runhpT').textContent = `${t('船體HP')} ${Math.ceil(R.hp)} / ${R.st.hp}`;
  if (full || R.si !== UI.lastSi) {
    UI.lastSi = R.si;
    $('#stagebar').innerHTML = R.m.stages.map((s, i) => `<div class="sg ${i < R.si ? 'done' : i === R.si ? 'cur' : ''} ${D.stage(s).boss ? 'boss' : ''}"><i style="width:0"></i><span>${D.stage(s).i} ${t(D.stage(s).n)}</span></div>`).join('');
  }
  const cur = $('#stagebar').children[R.si]; if (cur) cur.firstChild.style.width = (R.pos / (R.len || D.STAGE_LEN) * 100) + '%';
  // Boss 戰：顯示剩餘時間
  const b = R.ens && R.ens[0] && (R.ens[0].boss || R.ens[0].raid) ? R.ens[0] : null, bt = $('#bosstime');
  if (bt) { bt.hidden = !b || !b.alive; if (b) { const left = Math.max(0, Math.ceil(b.time - R.st_t)); bt.innerHTML = `${b.raid ? '🏴‍☠️ ' + esc(b.n) : '👑 ' + t(b.n)}　⏱ <b class="${left <= 10 ? 'bad' : ''}">${left}</b>${t('秒')}`; } }
  const fight = (R.ens || []).some(e => e.alive); UI.mus = fight ? 'fight' : 'run';
  { const sb = $('#surrender'); if (sb) { const hide = !!R.prac || !!R.result; if (sb.hidden !== hide) sb.hidden = hide; if (!sb.dataset.tx) { sb.dataset.tx = 1; sb.lastChild.textContent = t('投降'); } } }
  const orr = $('#outrng'); if (orr) { const on = (R.outT || 0) > 1.2 && R.outN > 0; if (orr.hidden === on) orr.hidden = !on; if (on) { const tx = '⚠ ' + t('{n} 個武器距離打不到', { n: R.outN }) + `<small>${t('速度比敵人快才能慢慢逼近（最近 100）')}</small>`; if (orr.innerHTML !== tx) orr.innerHTML = tx; } }   /* 第 42 輪 */
}
function endRun() {
  if (UI.R && UI.R.raid) { raidFinish(); return; }   /* 第 33 輪 */
  if (UI.R && UI.R.adv) { if (UI.R.result === 'wave') advWave(); else advFinish(false); return; }   // 第 21 輪：星際冒險
  const R = UI.R, out = sim.finish(S, R);
  UI.R = null; UI.mus = 'dock'; $('#runui').hidden = true; $('#topnav').hidden = false; $('#botnav').hidden = false;
  save(); topbar(); navs();
  const reps = Object.entries(out.rep).filter(([, n]) => n).map(([f, n]) => repTxt(f, n)).join('<br>');
  const body = out.win
    ? `<h2>✅ ${out.fboss ? t('Boss 討伐成功！') : t('貨物安全送達！')}</h2><div class="sum"><span>${t('報酬')}</span><b class="money">+${fmt(out.reward)}</b>${out.loot ? `<span>${t('戰利品／撿到的')}</span><b class="money">+${fmt(out.loot)}</b>` : ''}<span>${t('船員薪水')}</span><b class="bad">-${fmt(out.wage)}</b><span>${t('淨賺')}</span><b class="money">${fmt(out.cr)}</b><span>${t('擊破')}</span><b>${out.kills}</b><span>${t('目前停泊')}</span><b>${t(D.ST[S.station].n)}</b><span>${t('經驗')}</span><b class="good">+${out.xp}</b></div>`
    : `<h2 class="bad">💥 ${t('任務失敗')}</h2><p>${t(out.why || '飛船被打沉了', { n: t(out.whyN || '') })}。${t('貨物全毀，飛船被拖回港口。')}</p>${rockTip(out)}<div class="sum"><span>${t('拖船費＋薪水')}</span><b class="bad">${fmt(out.cr)}</b><span>${t('經驗')}</span><b class="good">+${out.xp}</b></div>`;
  const g = out.gift, giftTxt = !g ? '' : g.k === 'pet' ? `<p class="gift">🐾 ${t('獲得寵物：{n}（{d}）', { n: t(D.PETS[g.id].n), d: t(D.PETS[g.id].d) })}</p>` : g.k === 'decor' ? `<p class="gift">🛋 ${t('獲得佈置品：{n}（到艦長室擺放）', { n: t(D.DECOR[g.id].n) })}</p>` : `<p class="gift">🎁 ${t('艦長室已經收集完了，改給 {n} 星幣', { n: fmt(g.n) })}</p>`;
  const ag = (out.alienGifts || []).map(x => x.k === 'pet' ? `<p class="gift">👾 ${t('打倒異形的獎勵：{n}（{d}）', { n: t(D.PETS[x.id].n), d: t(D.PETS[x.id].d) })}</p>` : x.k === 'decor' ? `<p class="gift">👾 ${t('打倒異形的獎勵：{n}', { n: t(D.DECOR[x.id].n) })}</p>` : `<p class="gift">👾 ${t('打倒異形的獎勵：{n} 星幣', { n: fmt(x.n) })}</p>`).join('');
  const bonus = (out.wpn ? `<p class="gift big">🎯 ${t('獲得主線獎勵武器：{n}！到「改造飛船 → 武器」裝上', { n: t(pn(out.wpn)) })}</p>` : '') + (out.part ? `<p class="gift big">🔩 ${t('獲得 Boss 進階零件：{n}！到「改造飛船」裝上', { n: t(pn(out.part)) })}</p>` : '') + (out.hero ? `<p class="gift big">👤 ${t('{n} 加入了你的船員！', { n: t(D.HEROES[out.hero].n) })}</p>` : '');
  const matTxt2 = out.win && out.mats && Object.keys(out.mats).length ? `<p class="gift">🎒 ${t('素材存進戰利品倉庫：')}${Object.entries(out.mats).map(([k, n]) => D.MATS[k].i + t(D.MATS[k].n) + '×' + n).join('、')}</p>` : '';
  const lvTxt = out.lvUp ? `<p class="lvup">⭐ ${t('升級！Lv.{n}，獲得 {p} 點能力點（點左上名字分配）', { n: S.lv, p: out.lvUp * D.LV_PTS })}</p>` : '';
  modal(`${body}${bonus}${giftTxt}${ag}${matTxt2}${lvTxt}${reps ? `<p class="small">${t('聲望變化')}<br>${reps}</p>` : ''}<div class="brow"><button class="primary" data-afterrun>${t('繼續')}</button></div>`, true);
  UI.after = out;
}
function afterRun() {
  const out = UI.after; UI.after = null; closeModal();
  if (out && out.story != null) {
    const sm = D.STORY[out.story];
    UI.story = { lines: sm.news.map(x => t(x, { name: esc(S.name) })), news: 1, i: 0, done: () => {
      if (sm.fx.hero) toast(t('也許可以去{p}的「{s}」看看……', { p: t(D.ST.lab.n), s: t(D.ST.lab.spot) }), '');
      if (sm.unlock) toast('⚠ ' + t(sm.unlock), 'good');
    } };
    storyPage();
  }
  if (out && out.fboss) {   // 陣營 Boss：後日談 → 自選寵物
    const fb = D.FBOSS[out.fboss];
    UI.story = { lines: fb.news.map(x => t(x, { name: esc(S.name) })), who: fb.who, fac: out.fboss, i: 0, done: () => { UI.pp = { sp: 'cat', sk: 'dmg' }; petPick(); } };
    storyPage();
  }
}
// ---------------- 第 11 輪：自選寵物（陣營 Boss 獎勵）----------------
function petPick() {
  const P = UI.pp;
  modal(`<div class="story"><h2>🐾 ${t('Boss 獎勵：自選寵物')}</h2><p class="muted small">${t('選一個外型，再選一個技能。技能跟一般寵物一樣（同樣的能力不會疊加），但離線打工比較會賺：每分鐘 {n} 星幣。', { n: D.PET_BOSS_INC })}</p>
    <div class="seat">▸ ${t('外型')}</div><div class="ppick">${Object.keys(D.PETS).map(id => `<button data-ppsp="${id}" class="${P.sp === id ? 'on' : ''}"><canvas width="128" height="96" data-petic="${id}"></canvas><span>${t(D.PETS[id].n)}</span></button>`).join('')}</div>
    <div class="seat">▸ ${t('技能')}</div><div class="ppick sk">${D.PET_SKILLS.map(k => `<button data-ppsk="${k.id}" class="${P.sk === k.id ? 'on' : ''}">${t(k.d)}</button>`).join('')}</div>
    <div class="brow"><button class="primary" data-ppok>✔ ${t('就決定是你了')}</button></div></div>`, true);
  drawRoomIcons($('#modalBody'));
}

// ---------------- 劇情頁 ----------------
function storyPage() {
  const st = UI.story, last = st.i >= st.lines.length - 1;
  const who = st.who ? `<div class="who">${st.org || !st.fac ? '📡' : D.logoSVG(st.fac, 40)}<b>${t(st.who)}</b></div>` : st.news ? `<div class="who">📺 <b>${t('銀河新聞台')}</b></div>` : '';
  modal(`<div class="story">${who}<div class="pg">${st.i + 1} / ${st.lines.length}</div><p class="line">${st.lines[st.i]}</p>
    <div class="brow">${last ? '' : `<button data-storyskip>${t('跳過')}</button>`}<button class="primary" data-storynext>${last ? (st.done && st.who ? t('接下任務') : t('繼續')) : t('下一頁')}</button></div></div>`, true);
}
function storyEnd() { const st = UI.story; UI.story = null; closeModal(); if (st && st.done) st.done(); }

// ---------------- 名字 ----------------
const NAME_MAX = 20;
const WIDE = [[0x1100, 0x115f], [0x2e80, 0xa4cf], [0xac00, 0xd7a3], [0xf900, 0xfaff], [0xfe30, 0xfe4f], [0xff00, 0xff60], [0xffe0, 0xffe6], [0x20000, 0x3fffd]];
const BAD = [[0x0, 0x1f], [0x7f, 0x9f], [0x200b, 0x200f], [0x2028, 0x202e], [0x2060, 0x206f], [0xfeff, 0xfeff], [0x3c, 0x3c], [0x3e, 0x3e]];
const inR = (cp, r) => r.some(([a, b]) => cp >= a && cp <= b);
const nameWidth = n => Array.from(n).reduce((w, ch) => w + (inR(ch.codePointAt(0), WIDE) ? 2 : 1), 0);
const cleanName = raw => Array.from(String(raw || '').normalize('NFC')).filter(ch => !inR(ch.codePointAt(0), BAD)).join('').trim().replace(/\s+/g, ' ');
function askName(done) {
  UI.nameDone = done;
  modal(`<div class="story"><h2>${t('請輸入你的名字')}</h2><p class="muted">${t('你的名字也會是運輸公司的名字。最多 {a} 個中文字或 {b} 個英文字。', { a: NAME_MAX / 2, b: NAME_MAX })}</p>
    <input id="nameInput" class="text-input" autocomplete="off" placeholder="${esc(t('例如：阿星'))}">
    <div class="nrow"><small id="nameErr" class="bad"></small><small id="nameCount" class="muted">0/${NAME_MAX}</small></div>
    <div class="brow"><button class="primary" data-namego>${t('確定')}</button></div></div>`, true);
  setTimeout(() => { const el = $('#nameInput'); if (el) el.focus(); }, 60);
}
function submitName() {
  const n = cleanName(($('#nameInput') || {}).value), err = $('#nameErr');
  if (!n) { err.textContent = t('名字不能空白'); return; }
  if (nameWidth(n) > NAME_MAX) { err.textContent = t('名字太長了'); return; }
  S.name = n; S.crew[0].n = n; save(); topbar();
  const d = UI.nameDone; UI.nameDone = null; creator('new', d);
}
function prologue() { UI.story = { lines: D.PROLOGUE.map(x => t(x, { name: esc(S.name) })), i: 0, done: () => { toast(t('歡迎，{n}！先到「任務」接第一張單吧', { n: S.name }), 'good'); } }; storyPage(); }

// ---------------- 個人檔案（點左上名字）----------------
function profile() {
  const me = S.crew[0], need = D.LV_NEED(S.lv), job = D.JOBS.find(j => j.id === me.job);
  modal(`<div class="prof"><div class="pbig">${pt(me, 64)}</div><div><h2>${esc(S.name)}</h2><p class="muted">${job ? t(job.n) + `（${t(job.b)}）` : ''}・${t('{n}星際運輸 老闆', { n: esc(S.name) })}</p>
    <div class="lvrow"><b>Lv.${S.lv}</b><div class="bar" style="flex:1"><i style="width:${S.lv >= D.LV_MAX ? 100 : S.xp / need * 100}%"></i></div><span class="small">${S.lv >= D.LV_MAX ? 'MAX' : `${S.xp}/${need}`}</span></div>
    <div class="stalloc">${D.STATS.map(k => `<div class="${UI.stinfo === k ? 'on' : ''}"><button class="stn" data-stinfo="${k}">${t(D.STAT_N[k])} ⓘ</button><b>${me.st[k]}</b>${S.pts ? `<button data-addpt="${k}">＋</button>` : ''}</div>`).join('')}</div>
    <p class="${S.pts ? 'warn' : 'muted'} small">${S.pts ? t('還有 {n} 點能力點可以分配', { n: S.pts }) : t('完成任務、擊破敵人可以拿經驗，升級會得到能力點。')}　${t('點能力名稱可以看它對飛船的效果。')}</p>${UI.stinfo ? statInfo(UI.stinfo) : ''}</div></div>
    <p class="muted small">${t('你目前的崗位：{r}', { r: t(D.ROLE_N[me.role] || '待命') })}　${t('完成任務 {n} 趟', { n: S.done })}</p>
    <div class="brow"><button data-jobs>💼 ${t('更換職業')}</button><button data-editlook>🎨 ${t('修改外觀')}</button><a class="donate" href="${D.DONATE_URL}" target="_blank" rel="noopener noreferrer">💖 ${t('抖內作者')}</a><button class="primary" data-close>${t('關閉')}</button></div>${otherGames()}`);
}
// 第 27 輪：花錢換職業（能力值不變，只換職業效果）
function jobModal() {
  const me = S.crew[0];
  modal(`<h2>💼 ${t('更換職業')}</h2><p class="muted small">${t('每次更換要 {n} 星幣。能力值不會變，只換職業效果。', { n: fmt(D.JOB_CHANGE) })}</p>
    <div class="jobs">${D.JOBS.map(j => `<button class="job ${me.job === j.id ? 'on' : ''}" ${me.job === j.id || S.cr < D.JOB_CHANGE ? 'disabled' : ''} data-chjob="${j.id}"><b>${t(j.n)}${me.job === j.id ? ` <span class="tag small">${t('目前')}</span>` : ''}</b><small class="good">${t(j.b)}</small><small class="muted">${t(j.d)}</small></button>`).join('')}</div>
    <div class="brow"><button data-profile>⬅ ${t('返回')}</button><button class="primary" data-close>${t('關閉')}</button></div>`);
}
// 第 18 輪：點能力值 → 說明這項能力（照你目前的崗位）讓飛船哪些性能提升、每 +1 點多多少、目前總共加了多少
const ST_FX = [['speed', 'c-spd', '⚡', '速度', 1, ''], ['eva', 'c-eva', '💨', '閃避', 2, '%'], ['total', 'c-cap', '📦', '容量', 1, ''], ['accB', 'c-acc', '◎', '命中', 2, '%', 100], ['rateB', 'c-fire', '🔥', '射速', 2, '%', 100], ['fire', 'c-fire', '🎯', '火力', 1, ''], ['repair', 'c-hp', '🔧', '航行維修', 3, '/s']];
function statInfo(k) {
  const me = S.crew[0], withSt = v => sim.stats(Object.assign({}, S, { crew: S.crew.map(c => (c === me ? Object.assign({}, c, { st: Object.assign({}, c.st, { [k]: v }) }) : c)) }));
  const cur = sim.stats(S), zero = withSt(0), plus = withSt(me.st[k] + 10);
  const num = (x, dg) => { const r = Math.round(x * 10 ** dg) / 10 ** dg; return (r > 0 ? '+' : '') + r; };
  const rows = ST_FX.map(([key, c, ic, n, dg, u, mul]) => {
    const m = mul || 1, per = (plus[key] - cur[key]) * m / 10, tot = (cur[key] - zero[key]) * m;
    if (Math.abs(per) < 1e-6 && Math.abs(tot) < 1e-6) return '';
    return `<div class="sirow"><span class="${c}">${ic} ${t(n)}</span><span>${t('每 +1 點')} <b class="good">${num(per, dg)}${u}</b></span><span>${t('目前共加了')} <b class="good">${num(tot, dg)}${u}</b></span></div>`;
  }).filter(Boolean);
  const role = me.role && me.role !== 'none' ? t(D.ROLE_N[me.role]) : '';
  return `<div class="card stinfo"><h3>${t(D.STAT_N[k])} ${me.st[k]}<span class="muted small">${role ? t('（你現在是{r}）', { r: role }) : ''}</span><span class="sp"></span><button class="small" data-stinfo="">✕</button></h3>
    ${rows.length ? rows.join('') : `<p class="muted small">${role ? t('以你目前的崗位，這項能力不會影響飛船。換到其他崗位（查看船內）就會有效果。') : t('你現在待命中，能力值不會影響飛船。到「查看船內」把自己排到崗位上才有效果。')}</p>`}
    <p class="muted small">${t('效果會照你站的崗位改變：艦長四項能力都有小幅加成；當領航長看駕駛、輪機長看工程、武器長看射擊、貨運隊員看搬運，加成比較大。')}</p></div>`;
}
// 紙娃娃：mode 'new'＝開場（選職業）、'edit'＝之後修改外觀（可以戴頭飾）
function creator(mode, done) {
  const me = S.crew[0];
  if (!UI.cdraft) UI.cdraft = { look: Object.assign({}, me.look), job: me.job || 'artist', mode, done };
  const d = UI.cdraft, L = d.look, sc = $('#modalBody') ? $('#modalBody').scrollTop : 0;
  const opt = (k, list, lab) => list.map((v, i) => `<button data-cl="${k}" data-v="${v}" class="${String(L[k]) === String(v) ? 'on' : ''}">${lab ? lab(v, i) : v}</button>`).join('');
  const sw = (k, list) => list.map(c => `<button class="swatch ${L[k] === c ? 'on' : ''}" style="background:${c}" data-cl="${k}" data-v="${c}"></button>`).join('');
  const own = Object.keys(D.HW).filter(k => S.hwOwn[k]);
  modal(`<h2>${mode === 'new' ? t('建立你的角色') : t('修改外觀')}</h2>
    <div class="creator"><div class="pbig"><canvas width="64" height="64" id="cPrev"></canvas></div><div class="copts">
      <div class="crow"><span>${t('性別')}</span>${opt('g', ['m', 'f'], v => t(D.GENDER_N[v]))}</div>
      <div class="crow"><span>${t('髮型')}</span>${opt('hs', D.HAIRSTYLES.map((_, i) => i), (v, i) => t(D.HAIRSTYLES[i]))}</div>
      <div class="crow"><span>${t('髮色')}</span>${sw('hair', D.HAIR)}</div>
      <div class="crow"><span>${t('膚色')}</span>${sw('skin', D.SKIN.slice(0, 5))}</div>
      <div class="crow"><span>${t('眼睛')}</span>${sw('eye', D.NEON)}</div>
      <div class="crow"><span>${t('外套光')}</span>${sw('out', D.NEON)}</div>
      ${mode === 'edit' ? `<div class="crow"><span>${t('頭飾')}</span>${opt('hw', [''].concat(own), v => (v ? t(D.HW[v].n) : t('無')))}${own.length ? '' : `<span class="muted small">${t('到「星球碼頭」的頭飾店買')}</span>`}</div>` : ''}
    </div></div>
    ${mode === 'new' ? `<div class="slabel">${t('職業（能力值都是 12，職業影響武器傷害／任務報酬）')}</div><div class="jobs">${D.JOBS.map(j => `<button class="job ${d.job === j.id ? 'on' : ''}" data-job="${j.id}"><b>${t(j.n)}</b><small class="good">${t(j.b)}</small><small>${D.STATS.map(k => `${t(D.STAT_N[k])}${j.st[k]}`).join(' ')}</small><small class="muted">${t(j.d)}</small></button>`).join('')}</div>` : ''}
    <div class="brow">${mode === 'edit' ? `<button data-cancelc>${t('取消')}</button>` : ''}<button class="primary" data-cok>${mode === 'new' ? t('就是我了！') : t('儲存')}</button></div>`, mode === 'new');
  $('#modalBody').scrollTop = sc;
  const cv = $('#cPrev'); if (cv) Dr.portrait(cv, { id: 'me', sp: 'human', look: L });
}
function creatorOk() {
  const d = UI.cdraft; if (!d) return;
  const me = S.crew[0]; me.look = Object.assign({}, d.look);
  if (d.mode === 'new') { const j = D.JOBS.find(x => x.id === d.job) || D.JOBS[0]; me.job = j.id; me.st = Object.assign({}, j.st); S.created = 1; }
  UI.cdraft = null; save(); topbar(); renderPanel(); closeModal();
  if (d.mode === 'new') { if (d.done) d.done(); } else profile();
}

// ---------------- 存檔匯出／匯入 ----------------
const SAVE_PREFIX = 'NEONFREIGHT-SAVE1:', SAVE_PREFIX_Z = 'NEONFREIGHT-SAVE1Z:';
const toB64 = u8 => { let b = ''; for (let i = 0; i < u8.length; i += 0x8000) b += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fromB64 = b => { b = b.replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; const r = atob(b), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; };
const pipe = async (u8, stream) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer());
async function exportSave() {
  save(); const u8 = new TextEncoder().encode(JSON.stringify(S));
  if (window.CompressionStream) { try { return SAVE_PREFIX_Z + toB64(await pipe(u8, new CompressionStream('gzip'))); } catch (e) { /* 不支援就不壓縮 */ } }
  return SAVE_PREFIX + toB64(u8);
}
async function parseSave(code) {
  try {
    code = String(code || '').replace(/\s+/g, ''); let u8;
    if (code.startsWith(SAVE_PREFIX_Z)) u8 = await pipe(fromB64(code.slice(SAVE_PREFIX_Z.length)), new DecompressionStream('gzip'));
    else if (code.startsWith(SAVE_PREFIX)) u8 = fromB64(code.slice(SAVE_PREFIX.length));
    else return null;
    const v = JSON.parse(new TextDecoder().decode(u8));
    return v && v.v === 1 && v.ship ? v : null;
  } catch (e) { return null; }
}
UI.exportSave = exportSave; UI.parseSave = parseSave;
async function saveDownload() {
  const code = await exportSave(), d = new Date(), p2 = n => String(n).padStart(2, '0');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
  a.download = `neonfreight_save_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}.txt`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast(t('存檔已下載，到另一台裝置用「匯入存檔」選這個檔案'), 'good');
}
async function saveCopy() {
  const code = await exportSave();
  try { await navigator.clipboard.writeText(code); toast(t('存檔代碼已複製，到另一台裝置「匯入存檔」貼上'), 'good'); }
  catch (e) { modal(`<h2>📋 ${t('複製存檔代碼')}</h2><textarea class="text-input code" readonly onclick="this.select()">${code}</textarea><div class="brow"><button data-set>◀ ${t('系統設定')}</button><button class="primary" data-close>${t('關閉')}</button></div>`); }
}
function saveImportModal() {
  UI.pendingSave = null;
  modal(`<h2>📥 ${t('匯入存檔')}</h2><p class="muted small">${t('選擇下載的存檔檔案，或貼上存檔代碼。')}</p>
    <label class="filebtn">📂 ${t('選擇檔案')}<input type="file" data-savefile accept=".txt,text/plain" hidden></label>
    <textarea id="saveCode" class="text-input code" placeholder="${esc(t('或在這裡貼上存檔代碼'))}" spellcheck="false" autocomplete="off"></textarea>
    <div class="brow"><button data-set>◀ ${t('系統設定')}</button><button class="primary" data-savepaste>${t('讀取')}</button></div>`);
}
async function saveCheck(code) {
  const v = await parseSave(code);
  if (!v) { toast(t('存檔代碼不正確'), 'bad'); return; }
  UI.pendingSave = v;
  modal(`<h2>${t('確定要匯入這個存檔嗎？')}</h2><div class="sum"><span>${t('名字')}</span><b>${esc(v.name || '—')}</b><span>${t('星幣')}</span><b>${fmt(v.cr || 0)}</b><span>${t('完成任務')}</span><b>${v.done || 0}</b><span>${t('船員')}</span><b>${(v.crew || []).length}</b></div>
    <p class="bad small">${t('目前這台裝置上的進度會被覆蓋，無法復原。')}</p><div class="brow"><button data-saveimp>${t('取消')}</button><button class="danger" data-saveok>${t('確定匯入')}</button></div>`);
}
function applyImport() { if (!UI.pendingSave) return; noSave = true; try { localStorage.setItem(G.SAVE_KEY, JSON.stringify(UI.pendingSave)); } catch (e) { noSave = false; toast(t('存檔代碼不正確'), 'bad'); return; } location.reload(); }

// ---------------- 系統設定 ----------------
const otherGames = () => `<div class="ogames"><div class="oglabel">🎮 ${t('作者其他遊戲')}</div><div class="oglist"><a class="oglink" href="https://meowoof-knights.vercel.app" target="_blank" rel="noopener noreferrer">🛡️ ${t('貓狗裝盔甲')}</a><a class="oglink" href="https://meowoof-shop-2.vercel.app" target="_blank" rel="noopener noreferrer">🐱 ${t('喵汪星人吸貓擼狗店')}</a><a class="oglink" href="https://maldives-before-i-die.vercel.app" target="_blank" rel="noopener noreferrer">🏝️ ${t('死前去一趟馬爾地夫')}</a><a class="oglink" href="https://zombie-king.vercel.app" target="_blank" rel="noopener noreferrer">🧟 ${t('殭屍之王')}</a><a class="oglink" href="https://sky-rift-idle.vercel.app" target="_blank" rel="noopener noreferrer">☁️ ${t('天空裂洞物語')}</a><a class="oglink" href="https://floating-kingdom.vercel.app" target="_blank" rel="noopener noreferrer">🚢 ${t('浮空國度')}</a></div></div>`;
function settingsModal() {
  const st = G.settings, v = st.bgmVol == null ? 50 : st.bgmVol;
  $('#modalBody').innerHTML = `<h2>⚙ ${t('系統設定')}</h2>
    <div class="sgroup"><label class="slabel" for="languageSelect">🌐 ${t('語言 Language')}</label><div class="wrow"><select id="languageSelect" data-language>${G.LANGS.map(l => `<option value="${l.id}" lang="${l.html}"${st.lang === l.id ? ' selected' : ''}>${l.n}</option>`).join('')}</select></div></div>
    <div class="sgroup"><div class="slabel">🎵 ${t('背景音樂')}</div><div class="wrow"><label><input type="checkbox" data-bgmon ${st.bgmOn !== false ? 'checked' : ''}> ${t('開啟')}</label><span>🔊</span><input id="bgmVol" type="range" min="0" max="100" value="${v}" ${st.bgmOn === false ? 'disabled' : ''}><b id="bgmVolN">${v}</b></div>
      <p class="muted small">${t('全部是程式即時合成的原創合成波音樂。')}${G.BGM && G.BGM.current() ? `　♪ ${t(D.BGM_N[G.BGM.current()])}` : ''}</p></div>
    <div class="sgroup"><div class="slabel">☕ ${t('支持作者')}</div><p class="muted small">${t('喜歡這款遊戲的話，歡迎抖內請作者喝杯咖啡，讓星際貨運繼續開下去！')}</p><a class="donate" href="${D.DONATE_URL}" target="_blank" rel="noopener noreferrer">💖 ${t('抖內作者')}</a>${otherGames()}</div>
    <div class="sgroup"><div class="slabel">💾 ${t('存檔')}</div><p class="muted small">${t('進度自動存在這台裝置的瀏覽器裡。要換裝置時，先匯出再到新裝置匯入。')}</p>
      <div class="wrow"><button class="primary" data-savedl>⬇ ${t('下載存檔')}</button><button data-savecopy>📋 ${t('複製存檔代碼')}</button><button data-saveimp>📥 ${t('匯入存檔')}</button></div></div>
    <div class="sgroup"><div class="slabel">📖 ${t('劇情')}</div><div class="wrow"><button data-replay>${t('重看序章')}</button></div></div>
    <div class="sgroup"><div class="slabel">🔮 ${t('神秘模式')}</div><div class="wrow"><input id="secretCode" type="password" autocomplete="off" placeholder="${esc(t('輸入密碼'))}"><button class="primary" data-secret>${t('確定')}</button></div></div>
    <div class="sgroup"><div class="slabel">🗑️ ${t('重置遊戲紀錄')}</div><div class="wrow"><button class="danger" data-hardreset>${t('清除所有進度，重新開始')}</button></div></div>
    <div class="sgroup"><div class="slabel">📄 ${t('製作')}</div><p class="muted small">${t('程式、音樂、飛船與角色全部由程式繪製／合成；艦長室背景圖由作者提供。陣營名稱皆為虛構惡搞，與真實企業無關。')}</p></div>
    <div class="brow"><button class="primary" data-close>${t('關閉')}</button></div>`;
  $('#modal').hidden = false; UI.modalLock = false;
}
function applyLang() { topbar(); navs(); renderPanel(); settingsModal(); const s = $('#splashTitle'); if (s) s.innerHTML = `<b>${t('星際貨運')}</b><small>STAR FREIGHT</small>`; document.title = t('星際貨運'); }

// ---------------- 事件 ----------------
let hardArm = 0;
function onClick(e) {
  if (Date.now() - (UI.dragEnd || 0) < 250) return;
  if (e.target.id === 'roomCv') { roomTap(e); return; }
  if (e.target.id === 'colCv') { colTap(e); return; }
  const sl = e.target.closest('[data-slot]'); if (sl && !e.target.closest('button')) { slotModal(sl.dataset.slot, +sl.dataset.si); return; }
  const bc = e.target.closest('.bch[data-drag]'); if (bc) { crewInfo(bc.dataset.drag); return; }
  if (e.target.closest('[data-donatebox]')) { modal(`<h2>${t('支持作者')}</h2><p>${t('喜歡這款遊戲的話，歡迎抖內請作者喝杯咖啡，讓星際貨運繼續開下去！')}</p><div class="brow"><a class="donate" href="${D.DONATE_URL}" target="_blank" rel="noopener noreferrer">💖 ${t('抖內作者')}</a><button data-close>${t('關閉')}</button></div>${otherGames()}`); return; }
  if (e.target.id === 'modal') { if (!UI.modalLock) closeModal(); return; }
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (b.id === 'btnSet') { settingsModal(); return; }
  if ('profile' in d) { UI.stinfo = ''; profile(); return; }
  if ('stinfo' in d) { UI.stinfo = UI.stinfo === d.stinfo ? '' : d.stinfo; const sc = $('#modalBody') ? $('#modalBody').scrollTop : 0; profile(); if ($('#modalBody')) $('#modalBody').scrollTop = sc; return; }
  if (d.addpt) { if (S.pts > 0) { S.pts--; S.crew[0].st[d.addpt]++; save(); topbar(); profile(); } return; }
  if ('editlook' in d) { UI.cdraft = null; creator('edit'); return; }
  if (d.cl) { const L = UI.cdraft.look; L[d.cl] = d.cl === 'hs' ? +d.v : d.v; creator(UI.cdraft.mode); return; }
  if (d.job) { UI.cdraft.job = d.job; creator(UI.cdraft.mode); return; }
  if ('cok' in d) { creatorOk(); return; }
  if ('cancelc' in d) { UI.cdraft = null; profile(); return; }
  if (d.cinfo) { crewInfo(d.cinfo); return; }
  if (d.chw) { const c = S.crew.find(x => x.id === d.chw); if (c) { c.look.hw = d.v; save(); renderPanel(); crewInfo(c.id); } return; }
  if (d.pick) { const p = UI.slotPick; closeModal(); if (p) setRole(d.pick, p.role, p.si); return; }
  if ('pickclear' in d) { const p = UI.slotPick; closeModal(); if (!p) return; const occ = p.role === 'crg' ? sim.cargoCrew(S)[p.si] : sim.crewByRole(S, p.role); if (occ) setRole(occ.id, 'none'); return; }
  if (d.mtab) { UI.mtab = d.mtab; renderPanel(); return; }
  if (d.hwbuy) { const h = D.HW[d.hwbuy]; if (!h || S.hwOwn[d.hwbuy] || S.cr < h.cost) return; S.cr -= h.cost; S.hwOwn[d.hwbuy] = 1; save(); topbar(); renderPanel(); toast(t('買下了 {n}！', { n: t(h.n) }), 'good'); return; }
  if (d.mehw) { S.crew[0].look.hw = d.mehw; save(); renderPanel(); toast(t('戴上了 {n}', { n: t(D.HW[d.mehw].n) }), 'good'); return; }
  if (d.skin) { const p = D.PARTS[d.skin], c = D.SKIN_COST(p); if (!p || sim.hasSkin(S, d.skin) || S.cr < c) return; S.cr -= c; S.skins[d.skin] = 1; save(); topbar(); renderPanel(); toast(t('擷取了「{n}」的外觀！到「外觀」分頁套用', { n: t(p.n) }), 'good'); return; }
  if (d.wty) { UI.wty = d.wty; renderPanel(); return; }
  if (d.lpart) { S.lookPart[d.lpart] = d.v || null; save(); renderPanel(); return; }
  if ('reraid' in d) { closeModal(); openPanel('adv'); UI.advMode = 'raid'; renderPanel(); return; }   /* 第 33 輪：掠奪完回到名單 */
  if ('close' in d) { closeModal(); return; }
  if ('pclose' in d) { closePanel(); return; }
  if (d.nav) { if (UI.panel === d.nav) closePanel(); else openPanel(d.nav); return; }
  if ('namego' in d) { submitName(); return; }
  if (('storynext' in d || 'storyskip' in d) && !UI.story) return;
  if ('storynext' in d) { if (UI.story.i >= UI.story.lines.length - 1) storyEnd(); else { UI.story.i++; storyPage(); } return; }
  if ('storyskip' in d) { UI.story.i = UI.story.lines.length - 1; storyPage(); return; }
  if ('replay' in d) { UI.story = { lines: D.PROLOGUE.map(x => t(x, { name: esc(S.name) })), i: 0 }; storyPage(); return; }
  if ('afterrun' in d) { afterRun(); return; }
  if ('advgo' in d) { goAdv(); return; }
  if ('bjopen' in d) { bjOpen(); return; }
  if (d.bjbet) { bjBet(d.bjbet); return; }
  if ('bjgo' in d) { bjGo(); return; }
  if ('bjhit' in d) { bjHit(); return; }
  if ('bjstand' in d) { bjDealer(); return; }
  if ('bjdbl' in d) { bjDbl(); return; }
  if ('bjleave' in d) { bjLeave(); return; }
  if (d.dronetg) { const on = sim.droneOn(S, d.dronetg); if (!sim.droneToggle(S, d.dronetg)) { toast(t('無人機最多同時裝 {n} 台，先卸下一台', { n: D.DRONE_MAX }), 'bad'); return; } save(); topbar(); renderPanel(); toast(t(on ? '卸下了 {n}' : '裝上了 {n}', { n: t(D.DRONES[d.dronetg].n) }), on ? '' : 'good'); return; }
  if (d.mkdrone) { if (sim.buildDrone(S, d.mkdrone)) { save(); topbar(); navs(); renderPanel(); toast(t('{n} 完成！已經跟在飛船旁邊了', { n: t(D.DRONES[d.mkdrone].n) }), 'good'); } return; }
  if ('jobs' in d) { jobModal(); return; }
  if (d.chjob) { if (sim.changeJob(S, d.chjob)) { save(); topbar(); toast(t('職業換成「{n}」', { n: t(D.JOBS.find(j => j.id === d.chjob).n) }), 'good'); profile(); } return; }
  if ('advnext' in d) { advNext(); return; }
  if ('advhome' in d) { closeModal(); advFinish(true); return; }
  if (d.ppsp) { UI.pp.sp = d.ppsp; petPick(); return; }
  if (d.ppsk) { UI.pp.sk = d.ppsk; petPick(); return; }
  if ('ppok' in d) { const id = sim.addBossPet(S, UI.pp.sp, UI.pp.sk), p = sim.pet(S, id); UI.pp = null; closeModal(); save(); topbar(); toast(t('★{n} 加入艦長室！（{d}）', { n: t(p.n), d: t(p.d) }), 'good'); return; }
  if ('set' in d) { settingsModal(); return; }
  if ('savedl' in d) { saveDownload(); return; }
  if ('savecopy' in d) { saveCopy(); return; }
  if ('saveimp' in d) { saveImportModal(); return; }
  if ('savepaste' in d) { saveCheck(($('#saveCode') || {}).value); return; }
  if ('saveok' in d) { applyImport(); return; }
  if ('secret' in d) {
    const code = (($('#secretCode') || {}).value || '').trim();
    if (code === D.SECRET_HERO) { Object.keys(D.HEROES).forEach(id => sim.hero(S, id)); save(); topbar(); renderPanel(); toast(t('神秘力量湧現：全部特殊船員加入了！'), 'good'); closeModal(); return; }
    if (code === D.SECRET_PART) { Object.keys(D.DRONES).forEach(id => { S.drones[id] = 1; }); sim.droneFix(S); Object.keys(D.PARTS).forEach(id => { if (!S.own[id]) sim.newPart(S, id); S.own[id] = 1; }); Object.keys(D.HW).forEach(k => { S.hwOwn[k] = 1; }); S.nw.yard = 1; save(); topbar(); renderPanel(); toast(t('神秘力量湧現：拿到全部飛船零件、武器和頭飾！'), 'good'); closeModal(); return; }
    if (code === D.SECRET_ROOM) { S.nw.room = 1; Object.keys(D.PETS).forEach(k => { S.room.pets[k] = 1; if (S.room.on.length < D.PET_ON && !S.room.on.includes(k)) S.room.on.push(k); }); save(); topbar(); renderPanel(); toast(t('神秘力量湧現：艦長室拿到全部寵物！'), 'good'); closeModal(); return; }
    if (code === D.SECRET_CODE) { S.cr += D.SECRET_CR; D.FACTIONS.forEach(f => sim.addRep(S, f.id, 30)); save(); topbar(); renderPanel(); toast(t('神秘力量湧現：星幣 +{n}、所有陣營聲望 +30！', { n: fmt(D.SECRET_CR) }), 'good'); closeModal(); }
    else toast(t('密碼不對…'), 'bad');
    return;
  }
  if ('hardreset' in d) {
    if (Date.now() - hardArm < 3000) { noSave = true; try { localStorage.removeItem(G.SAVE_KEY); } catch (er) { /* 無痕 */ } location.reload(); }
    else { hardArm = Date.now(); b.classList.add('arm'); b.textContent = t('再按一次確認（3 秒內）'); }
    return;
  }
  if ('repair' in d) {   // 第 18 輪：沒錢不再「按了沒反應」，改成提示；扣多少錢寫清楚
    const need = sim.repairCost(S), c = Math.min(S.cr, need), hp = sim.stats(S).hp;
    if (need <= 0) { toast(t('船體完好，不用修理'), 'good'); renderPanel(); return; }
    if (c <= 0) { toast(freeLeft() ? t('星幣不足！請等待 {n} 秒後免費維修', { n: freeLeft() }) : t('星幣不足！可以使用免費維修'), 'bad'); renderPanel(); return; }
    S.cr -= c; S.hp = c >= need ? hp : Math.min(hp, S.hp + c / D.REPAIR_PER_HP); save(); topbar(); renderPanel();
    toast(c >= need ? t('修理完成，花費 {n}', { n: '$' + fmt(c) }) : t('修了一部分，花費 {n}（星幣不夠全部修好）', { n: '$' + fmt(c) }), c >= need ? 'good' : 'bad'); return;
  }
  if ('freerep' in d) {
    if (freeLeft()) { toast(t('請等待 {n} 秒後免費維修', { n: freeLeft() }), 'bad'); return; }
    S.hp = sim.stats(S).hp; S.freeRepAt = Date.now() + D.FREE_REPAIR_CD * 1000; save(); topbar(); renderPanel();
    toast(t('免費維修完成！下次免費維修要等 {n} 秒', { n: D.FREE_REPAIR_CD }), 'good'); return;
  }
  if (d.mfilt) { UI.mfilt = d.mfilt; renderPanel(); return; }
  if (d.go) { startRun(d.go); return; }
  if (d.speed) { UI.speed = +d.speed; document.querySelectorAll('[data-speed]').forEach(x => x.classList.toggle('on', x === b)); return; }
  // 改造
  if (d.ytab) { UI.tab = d.ytab; renderPanel(); return; }
  if (d.equip) { const p = D.PARTS[d.equip]; const oldHp = sim.stats(S).hp; S.ship[p.slot] = d.equip; if (p.slot === 'hull') S.hp = Math.min(sim.stats(S).hp, S.hp * sim.stats(S).hp / oldHp); save(); topbar(); renderPanel(); return; }
  if (d.wtoggle) {
    const w = S.ship.wpn, i = w.indexOf(d.wtoggle), ty = D.PARTS[d.wtoggle].type;
    if (i >= 0) w.splice(i, 1);
    else if (w.length >= D.WPN_SLOTS) { toast(t('武器最多只能裝 {n} 個', { n: D.WPN_SLOTS }), 'bad'); return; }
    else w.push(d.wtoggle);
    save(); renderPanel(); return;
  }
  if ('wpnoff' in d) { S.ship.wpn = []; save(); topbar(); renderPanel(); toast(t('已卸下全部武器'), 'good'); return; }
  if (d.pc) { S.look.pc = S.look.pc || {}; S.look.pc[d.pc] = d.v || null; save(); renderPanel(); return; }
  if (d.perk) { buyPerk(d.perk); return; }
  if (d.rskin) { S.room.skin = d.rskin; save(); renderPanel(); return; }
  if (d.peton) { if (S.room.pets[d.peton] && sim.pet(S, d.peton) && !S.room.on.includes(d.peton) && S.room.on.length < D.PET_ON) { S.room.on.push(d.peton); save(); topbar(); renderPanel(); } return; }
  if (d.petoff) { S.room.on = S.room.on.filter(x => x !== d.petoff); delete petPos[d.petoff]; save(); topbar(); renderPanel(); return; }
  if (d.look) { S.look[d.look] = d.look === 'stripe' ? +d.v : d.v; save(); renderPanel(); return; }
  // 商圈
  if (d.buy) { const p = D.PARTS[d.buy]; if (S.cr < p.cost || S.own[d.buy]) return; S.cr -= p.cost; S.own[d.buy] = 1; sim.newPart(S, d.buy); save(); topbar(); renderPanel(); toast(t('買下了 {n}！到「改造飛船」裝上', { n: t(p.n) }), 'good'); return; }
  if (d.sell) { const p = D.PARTS[d.sell]; if (!S.own[d.sell]) return; delete S.own[d.sell]; S.cr += Math.floor(p.cost / 2); save(); topbar(); renderPanel(); return; }
  if ('spot' in d) { doSpot(); return; }
  // 船員
  if (d.talk) { talk(d.talk); return; }
  if (d.fire) { if (b.classList.contains('arm')) { S.crew = S.crew.filter(c => c.id !== d.fire); closeModal(); save(); renderPanel(); topbar(); } else { b.classList.add('arm'); b.textContent = t('確定？'); } return; }
  if (d.hire) { hire(d.hire); return; }
  if ('reroll' in d) { if (S.cr < D.BAR_REROLL) return; S.cr -= D.BAR_REROLL; S.bar = []; S.barT = 0; save(); topbar(); renderPanel(); toast(t('來了一批新的應徵者！'), 'good'); return; }
  // 地圖
  if ('pracin' in d) { goPrac(); return; }
  if (d.pracgo) { if (UI.R && UI.R.prac) sim.pracGo(UI.R, d.pracgo); return; }
  if ('pracexit' in d) { pracExit(); return; }
  if ('surrender' in d) { if (!UI.R || UI.R.result || UI.R.prac) return; modal(`<h2>🏳️ ${t('確定要投降嗎？')}</h2><p>${t('立刻離開這場戰鬥，結果算「失敗」。')}</p><div class="brow"><button data-close>${t('繼續戰鬥')}</button><button class="primary" data-surrok>🏳️ ${t('投降')}</button></div>`); return; }
  if ('surrok' in d) { closeModal(); const R = UI.R; if (R && !R.result) { R.result = 'fail'; R.why = '投降了'; R.whyN = ''; } return; }   /* 第 44 輪：投降＝強制失敗 */
  if ('ldsave' in d) { ldSaveModal(); return; }
  if (d.ldput) { ldPut(d.ldput); return; }
  if (d.ldload) { ldLoad(d.ldload); return; }
  if (d.msel) { UI.mapSel = d.msel; renderPanel(); return; }
  if (d.travel) { travel(d.travel); return; }
  // 交易所
  if (d.sbuy) { if (sim.buyStock(S, d.sbuy, +d.n)) { save(); topbar(); renderPanel(); } return; }
  if (d.ssell) { const g = sim.sellStock(S, d.ssell, d.n === 'all' ? S.stk[d.ssell] : +d.n); if (g) { toast(t('賣出得到 {n} 星幣', { n: fmt(g) }), 'good'); save(); topbar(); renderPanel(); } return; }
  // 艦隊
  if (d.buyast) { if (sim.buyAst(S, d.buyast)) { UI.astBuy = 0; UI.colSel = null; save(); topbar(); renderPanel(); toast(t('買下了小行星！點地基開始蓋建築'), 'good'); } return; }
  if (d.ast) { S.col.cur = +d.ast; UI.astBuy = 0; UI.colSel = null; save(); renderPanel(); return; }
  if ('astbuy' in d) { UI.astBuy = 1; renderPanel(); return; }
  if (d.lot) { UI.colSel = UI.colSel === +d.lot ? null : +d.lot; renderPanel(); return; }
  /* 第 33 輪：冒險路線、掠奪、好友、勳章 */
  if ('advmode' in d) { UI.advMode = d.advmode || null; $('#pbody').scrollTop = 0; renderPanel(); return; }
  if ('raidref' in d) { if (sim.raidRefresh(S, true)) { save(); topbar(); renderPanel(); toast(t('掠奪名單更新了！'), 'good'); } else toast(t('星幣不足')); return; }
  if (d.raid) { const x = sim.raidState(S).list.find(r => r.id === d.raid) || (S.friends || []).find(f => f.id === d.raid); goRaid(x); return; }
  if ('rexport' in d) { exportModal(); return; }
  if ('copycode' in d) { const ta = $('#mycode'); ta.select(); try { navigator.clipboard.writeText(ta.value).then(() => toast(t('已複製'), 'good'), () => { document.execCommand('copy'); toast(t('已複製'), 'good'); }); } catch (e) { document.execCommand('copy'); toast(t('已複製'), 'good'); } return; }
  if ('rimport' in d) { const r = sim.importCode(S, $('#fcode').value); if (r.err) toast(t(r.err, { n: D.RAID.FRIEND_MAX })); else { save(); renderPanel(); toast(t('加入好友：{n}', { n: r.f.n }), 'good'); } return; }
  if (d.fdel) { if (b.classList.contains('arm')) { S.friends = S.friends.filter(f => f.id !== d.fdel); save(); renderPanel(); } else { b.classList.add('arm'); b.textContent = t('確定？'); } return; }
  if ('medals' in d) { medalModal(); return; }
  if ('dex' in d) { dexModal(); return; }
  if ('dexall' in d) { let n = 0; D.DEX.forEach(x => { n += sim.dexClaim(S, x.k); }); if (n) { save(); topbar(); navs(); dexModal(); if (UI.panel === 'room') renderPanel(); toast(t('領取圖鑑獎金 {n} 星幣！', { n: fmt(n) }), 'good'); } return; }
  if (d.dexget) { const n = sim.dexClaim(S, d.dexget); if (n) { save(); topbar(); navs(); const sc = $('#modalBody').scrollTop; dexModal(); $('#modalBody').scrollTop = sc; if (UI.panel === 'room') renderPanel(); toast(t('領取圖鑑獎金 {n} 星幣！', { n: fmt(n) }), 'good'); } return; }
  /* 第 34 輪 */
  if ('achall' in d) { let n = 0; D.ACH.forEach(a => { n += sim.achClaim(S, a.id); }); if (n) { save(); topbar(); navs(); medalModal(); if (UI.panel === 'room') renderPanel(); toast(t('領取勳章獎金 {n} 星幣！', { n: fmt(n) }), 'good'); } return; }
  if ('skinall' in d) { const ids = skinTodo(), tot = ids.reduce((a, id) => a + D.SKIN_COST(D.PARTS[id]), 0); if (!ids.length || S.cr < tot) return; S.cr -= tot; ids.forEach(id => { S.skins[id] = 1; }); save(); topbar(); renderPanel(); toast(t('擷取了 {n} 個零件外觀！', { n: ids.length }), 'good'); return; }
  if (d.relun) { if (sim.relicUnlock(S, d.relun)) { save(); renderPanel(); toast(t('解鎖了 {n}！', { n: t(D.RELICS[d.relun].n) }), 'good'); } return; }
  if (d.relon) { if (sim.relicToggle(S, d.relon)) { const nh = sim.stats(S).hp; if (S.hp > nh) S.hp = nh; save(); topbar(); renderPanel(); } return; }
  if ('biomake' in d) { const c = sim.bioStart(S); if (c) { save(); topbar(); navs(); renderPanel(); toast(t('生化船員 {n} 誕生了！點閃爍的「編輯」設定名字、外觀和能力', { n: c.n }), 'good'); } return; }
  if (d.bioed) { const c = S.crew.find(x => x.id === d.bioed); if (!c) return; if (!c.edOk) { c.edOk = 1; save(); renderPanel(); }   /* 第 36 輪：進去編輯過就不再閃爍 */ UI.bioEd = { id: c.id, d: { n: c.n, sp: c.sp, look: Object.assign({}, c.look), st: Object.assign({}, c.st) } }; bioModal(); return; }
  if (d.bl) { const E = UI.bioEd; if (!E) return; E.d.n = $('#bioName').value; E.d.look[d.bl] = ['hs', 'cy'].includes(d.bl) ? +d.v : d.v; const sc = $('#modalBody').scrollTop; bioModal(); $('#modalBody').scrollTop = sc; return; }
  if (d.bsp) { const E = UI.bioEd; if (!E) return; E.d.n = $('#bioName').value; E.d.sp = d.bsp; const sc = $('#modalBody').scrollTop; bioModal(); $('#modalBody').scrollTop = sc; return; }
  if (d.bst) { const E = UI.bioEd; if (!E) return; E.d.n = $('#bioName').value; const st = E.d.st, bud = sim.bioBudget(S), used = D.STATS.reduce((a, k) => a + st[k], 0), dv = +d.dv;
    st[d.bst] = clamp(st[d.bst] + (dv > 0 ? Math.min(dv, bud - used) : dv), D.BIO.MIN, sim.bioMaxSt(S)); const sc = $('#modalBody').scrollTop; bioModal(); $('#modalBody').scrollTop = sc; return; }
  if ('biosave' in d) { const E = UI.bioEd, c = E && S.crew.find(x => x.id === E.id); if (!c) return; c.n = ($('#bioName').value || '').trim().slice(0, 12) || c.n; c.sp = E.d.sp; c.look = Object.assign({}, E.d.look); c.st = sim.bioFix(S, E.d.st); UI.bioEd = null; closeModal(); save(); topbar(); renderPanel(); toast(t('{n} 的資料已更新！', { n: c.n }), 'good'); return; }
  if (d.ptpick) { if (UI.ptA === d.ptpick) UI.ptA = null; else if (UI.ptB === d.ptpick) UI.ptB = null; else if (!UI.ptA) UI.ptA = d.ptpick; else UI.ptB = d.ptpick; renderPanel(); return; }
  if ('petswap' in d) { const a = UI.ptA, b = UI.ptB; if (sim.petSwap(S, a, b)) { UI.ptA = UI.ptB = null; save(); topbar(); renderPanel(); toast(t('交換完成！{a} ⇄ {b}', { a: t(sim.pet(S, a).n), b: t(sim.pet(S, b).n) }), 'good'); } return; }
  if (d.achget) { const n = sim.achClaim(S, d.achget); if (n) { save(); topbar(); navs(); medalModal(); if (UI.panel === 'room') renderPanel(); toast(t('領取勳章獎金 {n} 星幣！', { n: fmt(n) }), 'good'); } return; }
  if ('collook' in d) { UI.colLook = !UI.colLook; renderPanel(); return; }   /* 第 33 輪：外觀模式（畫面＋選項在一起） */
  if (d.cenv) { const [k, v] = d.cenv.split(':'), A = sim.ast(S); if (A) { A[k] = v; save(); renderPanel(); } return; }
  if (d.build) { if (sim.build(S, S.col.cur, UI.colSel, d.build)) { save(); topbar(); renderPanel(); toast(t('{n} 蓋好了！', { n: t(D.BLD[d.build].n) }), 'good'); } return; }
  if (d.harvest) { const n = d.harvest === 'all' ? sim.harvestAll(S) : sim.harvest(S, sim.ast(S).lots[+d.harvest]); save(); topbar(); renderPanel(); toast(n ? t('收成了 {n} 星幣', { n: fmt(n) }) : t('還沒有東西可以收成'), n ? 'good' : ''); return; }
  if (d.farmup) { if (sim.farmUp(S, sim.ast(S).lots[+d.farmup])) { save(); topbar(); renderPanel(); toast(t('農莊升級了！'), 'good'); } return; }
  if (d.research) { if (sim.research(S, d.research)) { save(); topbar(); renderPanel(); toast(t('研發完成：{n}！到「製作工廠」製作', { n: pn(d.research) }), 'good'); } return; }
  if (d.craft) { if (sim.craft(S, d.craft)) { save(); topbar(); navs(); renderPanel(); toast(t('做好了：{n}！到「改造飛船」裝上', { n: pn(d.craft) }), 'good'); } return; }
  if ('bag' in d) { bagModal(); return; }
}
function onChange(e) {
  const el = e.target, d = el.dataset;
  if ('language' in d) { G.setLang(el.value); applyLang(); $('#languageSelect').focus(); return; }
  if ('savefile' in d) { const f = el.files && el.files[0]; if (f) f.text().then(saveCheck); return; }
  if ('bgmon' in d) { G.settings.bgmOn = el.checked; G.saveSettings(); const v = $('#bgmVol'); if (v) v.disabled = !el.checked; if (G.BGM) G.BGM.update(); return; }
  if (d.lookc) { S.look[d.lookc] = el.value; save(); renderPanel(); return; }
  if (d.pcc) { S.look.pc = S.look.pc || {}; S.look.pc[d.pcc] = el.value; save(); renderPanel(); return; }
}
function onInput(e) {
  if (e.target.id === 'nameInput') { const w = nameWidth(cleanName(e.target.value)), c = $('#nameCount'); if (c) { c.textContent = `${w}/${NAME_MAX}`; c.classList.toggle('bad', w > NAME_MAX); } return; }
  if (e.target.id === 'bgmVol') { G.settings.bgmVol = +e.target.value; G.saveSettings(); const n = $('#bgmVolN'); if (n) n.textContent = e.target.value; if (G.BGM) G.BGM.update(); }
}
// 拖曳船員到崗位（手機觸控＋滑鼠都用 pointer 事件）
let drag = null;
function dragClear() { document.querySelectorAll('.hov').forEach(x => x.classList.remove('hov')); }
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('[data-drag]'); if (!el || UI.panel !== 'crew') return;
  drag = { id: el.dataset.drag, x: e.clientX, y: e.clientY, ghost: null };
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    const c = crewById(drag.id); if (!c) { drag = null; return; }
    const g = document.createElement('div'); g.className = 'ghost'; g.innerHTML = '<canvas width="64" height="64"></canvas>'; Dr.portrait(g.firstChild, c); document.body.appendChild(g); drag.ghost = g;
  }
  drag.ghost.style.left = (e.clientX - 32) + 'px'; drag.ghost.style.top = (e.clientY - 32) + 'px';
  dragClear(); const tg = document.elementFromPoint(e.clientX, e.clientY), hit = tg && tg.closest('[data-slot],[data-bench]'); if (hit) hit.classList.add('hov');
  e.preventDefault();
}, { passive: false });
function dragEnd(e, cancel) {
  if (!drag) return; const d = drag; drag = null; dragClear();
  if (!d.ghost) return;
  d.ghost.remove(); UI.dragEnd = Date.now();
  if (cancel) return;
  const tg = document.elementFromPoint(e.clientX, e.clientY), sl = tg && tg.closest('[data-slot]'), bn = tg && tg.closest('[data-bench]');
  if (sl) setRole(d.id, sl.dataset.slot, +sl.dataset.si); else if (bn) setRole(d.id, 'none');
}
document.addEventListener('pointerup', e => dragEnd(e));
document.addEventListener('pointercancel', e => dragEnd(e, true));
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nameInput' && !e.isComposing && e.keyCode !== 229) submitName(); /* 第 24 輪：注音／中文輸入法選字按 Enter 不算送出 */ if (e.key === 'Escape' && UI.panel && $('#modal').hidden) closePanel(); });

// ---------------- 主迴圈 ----------------
const cv = $('#cv'), ctx = cv.getContext('2d'), cvt = $('#cvt'), tctx = cvt.getContext('2d');
let W = 0, H = 0, dpr = 1, PX = 3, LW = 0, LH = 0;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  PX = W >= 1000 ? 3 : W >= 600 ? 3 : 2;
  LW = Math.ceil(W / PX); LH = Math.ceil(H / PX); cv.width = LW; cv.height = LH;
  cvt.width = W * dpr; cvt.height = H * dpr;
}
let last = performance.now(), time = 0, secT = 0, stockT = 0, saveT = 0, scroll = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; time += dt;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  tctx.setTransform(dpr, 0, 0, dpr, 0, 0); tctx.clearRect(0, 0, W, H);
  const R = UI.R;
  if (R) {
    const dm0 = $('#dockme'); if (dm0 && !dm0.hidden) dm0.hidden = true;
    let rem = dt * UI.speed;
    if ($('#modal').hidden) while (rem > 1e-6 && !R.result) { const h = Math.min(0.05, rem); sim.step(R, h); rem -= h; }
    R.lastDt = dt * UI.speed;
    Dr.run(ctx, LW, LH, R, S, time, { c: tctx, s: PX });
    runHud(); dexWatch(R); if (R.prac && (UI.pracT = (UI.pracT || 0) + dt) > 0.2) { UI.pracT = 0; pracHud(); }
    if (R.result && !R.ended) { R.ended = 1; setTimeout(endRun, 900); }
  } else {
    const w = UI.warp;
    if (w) { w.t += dt; if (w.t > 1.6) { S.station = w.to; S.missionsAt = ''; UI.warp = null; UI.mapSel = null; save(); topbar(); toast(t('抵達 {n}', { n: t(D.ST[S.station].n) }), 'good'); } }
    scroll += dt * (w ? 2400 : 60);
    if (!w) { Dr.space(ctx, LW, LH, scroll * 0.3, '#0b1a22', { city: false }); Dr.station(ctx, LW, LH, D.ST[S.station], time); Dr.city(ctx, LW, LH, scroll, time); }
    else Dr.space(ctx, LW, LH, scroll, '#0b1a22', { warp: Math.min(1, w.t) * 30, streak: true });
    const k = Math.min(LW / 900, LH / 600) * 1.25;
    ctx.save(); ctx.translate(Math.round(LW * (w ? 0.5 + w.t * 0.3 : 0.45)), Math.round(LH * 0.47 + Math.sin(time * 1.6) * 2)); ctx.scale(k, k); Dr.ship(ctx, sim.lookShip(S), S.look, time, { flame: w ? 2 : 0.8 }); ctx.restore();
    if (UI.panel === 'yard') drawPreview(time);
    const dm = $('#dockme'); if (dm && dm.hidden !== !!w) dm.hidden = !!w;
    if (UI.panel === 'crew') { const cc = $('#cabinCv'); if (cc) Dr.cabin(cc.getContext('2d'), time, S.look); }
    if (UI.panel === 'room') { const rc = $('#roomCv'); if (rc) roomFrame(rc.getContext('2d'), time, dt); }
    if (UI.panel === 'colony') { const cc = $('#colCv'), A = sim.ast(S); if (cc && A) Dr.colony(cc.getContext('2d'), A, S, time, UI.colSel); }
  }
  // 每秒：艦隊收入、刷新計時
  secT += dt;
  if (secT >= 1) {
    secT -= 1;
    const bc = sim.bioTick(S); if (bc) { toast(t('生化船員 {n} 誕生了！到船內安排崗位', { n: bc.n }), 'good'); save(); navs(); if (UI.panel === 'colony') renderPanel(); }   /* 第 34 輪 */
    { const bl = $('[data-bioleft]'); if (bl) bl.textContent = sim.bioLeft(S); }
    const rsd = sim.resTick(S); if (rsd) { toast(t('研發完成：{n}！到製作工廠製作', { n: pn(rsd) }), 'good'); navs(); if (UI.panel === 'colony') renderPanel(); }
    if (UI.panel === 'colony') { const A = sim.ast(S); document.querySelectorAll('[data-farmamt]').forEach(x => { const L = A && A.lots[+x.dataset.farmamt]; if (L) x.textContent = fmt(sim.farmAmt(L)); }); const ft2 = $('[data-farmtot]'); if (ft2) ft2.textContent = fmt(sim.farmTotal(S)); const rl = $('[data-rsleft]'); if (rl) rl.textContent = sim.resLeft(S); }
    S.missionsT += 1; S.barT += 1;
    if (S.missionsT >= D.MISSION_REFRESH && !R) { sim.refreshMissions(S, true); if (UI.panel === 'missions') renderPanel(); }
    if (S.barT >= D.BAR_REFRESH && !UI.bj) { /* 第 30 輪：在牌桌上時不換人 */ S.bar = []; S.barT = 0; if (UI.panel === 'bar') renderPanel(); }
    const rf = $('[data-raidfree]'); if (rf) { const l = sim.raidFreeLeft(S); if (l) rf.textContent = mmss(l); else renderPanel(); }   /* 第 33 輪 */
    const ft = $('[data-freet]'); if (ft) { const l = freeLeft(); if (l) ft.textContent = l; else renderPanel(); }   // 第 18 輪：免費維修倒數
    const mr = $('#mRef'); if (mr) mr.textContent = t('{n} 秒後刷新', { n: Math.max(0, Math.ceil(D.MISSION_REFRESH - S.missionsT)) });
  }
  stockT += dt; if (stockT >= D.STOCK_TICK) { stockT = 0; sim.stockTick(S); if (UI.panel === 'stock') renderPanel(); const up = sim.stkUp(S); if (up !== UI.stkUp) { UI.stkUp = up; navs(); if (UI.panel === 'colony') renderPanel(); } }
  saveT += dt; if (saveT >= 10) { saveT = 0; save(); }
  requestAnimationFrame(frame);
}
function init() {
  S = sim.load();
  if (Dr.loadShipParts) { let rt = 0; Dr.loadShipParts(() => { clearTimeout(rt); rt = setTimeout(() => { if (UI.panel === 'yard' || UI.panel === 'market') renderPanel(); }, 150); }); }   // 第 14 輪：飛船零件美術圖
  if (Dr.loadSprites) Dr.loadSprites();   // 第 13 輪：敵人動畫圖先載入
  const off = sim.offline(S);
  if (S.name && S.crew[0]) S.crew[0].n = S.name;
  resize(); addEventListener('resize', () => { resize(); topbar(); });
  setTimeout(placeDockMe, 300);
  document.addEventListener('click', onClick); document.addEventListener('change', onChange); document.addEventListener('input', onInput);
  addEventListener('beforeunload', save);
  document.title = t('星際貨運');
  const st = $('#splashTitle'); if (st) st.innerHTML = `<b>${t('星際貨運')}</b><small>STAR FREIGHT</small>`;
  topbar(); navs();
  if (G.BGM) G.BGM.init();
  if (!S.name) askName(prologue);
  else if (!S.created) creator('new', () => toast(t('角色建立完成！點左上的名字可以看個人檔案'), 'good'));
  else if (off.pet) toast(t('寵物們打工賺了 {n} 星幣', { n: fmt(off.pet) }), 'good');
  if (S.farmRefund) { toast(t('自動農莊改成只能蓋一座：多的農莊已經收成並退還建造費和升級費，共 {n} 星幣', { n: fmt(S.farmRefund) }), 'good'); delete S.farmRefund; save(); }
  if (S.stkRefund) { toast(t('星際交易所搬到「星球殖民」變成建築了：手上的股票已經照現價賣出，得到 {n} 星幣', { n: fmt(S.stkRefund) }), 'good'); delete S.stkRefund; save(); }
  if (S.astRefund) { toast(t('殖民地改成只有一顆星球：其他小行星的建築已搬到 Eden-3，多的小行星和放不下的建築退費 {n} 星幣', { n: fmt(S.astRefund) }), 'good'); delete S.astRefund; save(); }
  if (S.fleetRefund) { toast(t('運輸艦隊改版成「星球殖民」：艦隊已經照原價折現 {n} 星幣', { n: fmt(S.fleetRefund) }), 'good'); delete S.fleetRefund; save(); }
  if (S.decorRefund) { toast(t('艦長室改版：佈置品已經折現 {n} 星幣，寵物可以帶 5 隻上船了', { n: fmt(S.decorRefund) }), 'good'); delete S.decorRefund; save(); }
  requestAnimationFrame(frame);
}
UI.noSave = v => { noSave = v; };
UI.state = () => S;   // 測試用（無頭瀏覽器驗證）
init();
})();
