// 星際貨運 — 所有數值、名稱、劇情都集中在這裡
//   文字都是繁中原文，畫面上用 G.t() 翻譯（英文在 lang/en.js）
window.G = window.G || {};
(function () {
const D = G.D = {};
D.DONATE_URL = 'https://www.paypal.com/paypalme/doge9687';
D.SECRET_CODE = '7777777';      // 神秘模式：星幣 +999,999、聲望全部 +30
D.SECRET_CR = 999999;
D.START = { cr: 3000, station: 'k77' };
D.REPAIR_PER_HP = 3;            // 每點船體修理費
D.FUEL_PER_DIST = 4;            // 每單位距離的跳躍燃料費
D.REP_MIN = -100; D.REP_MAX = 100;
D.REP_BAN = -30;                // 聲望低於這個，該陣營不給任務
D.MISSION_REFRESH = 180;        // 任務板幾秒刷新一次
D.BAR_REFRESH = 300;            // 酒吧幾秒換一批人
D.STOCK_TICK = 5;               // 股價幾秒跳一次
D.OFFLINE_MAX_H = 8;            // 艦隊離線收入最多算幾小時

// ---------------- 陣營（單色 LOGO 用 evenodd 路徑：重疊處會鏤空）----------------
const C = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const gear = (cx, cy, r1, r2, n) => { let s = ''; for (let i = 0; i < n * 2; i++) { const a0 = (i / (n * 2)) * Math.PI * 2, a1 = ((i + 1) / (n * 2)) * Math.PI * 2, r = i % 2 ? r1 : r2; s += (i ? 'L' : 'M') + (cx + Math.cos(a0) * r).toFixed(1) + ' ' + (cy + Math.sin(a0) * r).toFixed(1) + 'L' + (cx + Math.cos(a1) * r).toFixed(1) + ' ' + (cy + Math.sin(a1) * r).toFixed(1); } return s + 'Z'; };
const pins = () => { let s = ''; for (let i = 0; i < 4; i++) { const p = 17 + i * 9; s += `M${p} 6h4v8h-4zM${p} 50h4v8h-4zM6 ${p}h8v4H6zM50 ${p}h8v4h-8z`; } return s; };
D.FACTIONS = [
  { id: 'boss', n: '荒闆財團', c: '#ffd23f', rival: ['eco', 'tsmc'], d: '壟斷星際金融的老闆聯盟。什麼都能買，什麼都能賣，包括你。',
    logo: C(32, 32, 28) + C(32, 32, 23) + 'M17 41L15 22L24 30L32 17L40 30L49 22L47 41ZM17 44h30v5H17Z' },
  { id: 'cat', n: '吸貓嚕狗集團', c: '#ff6ec7', rival: ['bio'], d: '全銀河最大的寵物療癒企業。他們的口號是「沒有什麼是一隻貓解決不了的」。',
    logo: 'M8 58V10l15 13h18l15-13v48Z' + C(23, 37, 4.5) + C(41, 37, 4.5) + 'M28 46h8l-4 5Z' },
  { id: 'rift', n: '天空洞開採實業', c: '#4dd2ff', rival: ['eco'], d: '在銀河的裂縫裡挖礦的硬漢公司。他們挖得越深，裂縫就越大。',
    logo: C(32, 32, 28) + 'M35 8L24 30L33 33L22 56L44 27L35 24L42 8Z' },
  { id: 'bio', n: '兩隻雨傘生醫科技', c: '#ff4d4d', rival: ['cat', 'eco'], d: '研發疫苗、解藥，和……需要疫苗和解藥的東西。',
    logo: 'M3 32a14 14 0 0 1 28 0ZM16 32h3v17a5 5 0 0 1-10 0h3a2 2 0 0 0 4 0ZM33 32a14 14 0 0 1 28 0ZM46 32h3v17a5 5 0 0 1-10 0h3a2 2 0 0 0 4 0ZM24 54h16v3H24ZM30.5 48h3v15h-3Z' },
  { id: 'tsmc', n: 'TSMC台雞店餐飲集團', c: '#8dff4f', rival: ['boss', 'heavy'], d: '用 3 奈米製程炸雞排的餐飲帝國。良率 99.9%，酥脆度 100%。',
    logo: 'M14 14h36v36H14Z' + pins() + C(31, 36, 9) + 'M24 26l3.5-7 3.5 5.5 3.5-5.5 3.5 7Z' + 'M39 34l7 2.5-7 2.5Z' },
  { id: 'eco', n: '馬爾地夫環保集團', c: '#2fffd0', rival: ['rift', 'heavy', 'boss'], d: '致力於讓每一顆星球都像馬爾地夫一樣藍。手段……不一定很環保。',
    logo: C(32, 32, 28) + C(32, 32, 23.5) + 'M32 12c12 7 13 19 0 28c-13-9-12-21 0-28ZM31 40h2v6h-2Z' + 'M13 47q5-5 9.5 0t9.5 0t9.5 0t9.5 0v4q-5 5-9.5 0t-9.5 0t-9.5 0t-9.5 0Z' },
  { id: 'heavy', n: '2B9S生化重工', c: '#b57bff', rival: ['tsmc', 'eco'], d: '生產機甲、生化燃料和仿生人。他們的仿生人都蒙著眼睛，沒人知道為什麼。',
    logo: gear(32, 32, 22, 29, 10) + C(32, 32, 16) },
];
D.FAC = {}; D.FACTIONS.forEach(f => { D.FAC[f.id] = f; });
D.logoSVG = (id, size, color) => { const f = D.FAC[id]; if (!f) return ''; const tx = id === 'heavy' ? '<text x="32" y="36.5" font-size="11" font-weight="900" text-anchor="middle" fill="currentColor" font-family="Arial,sans-serif">2B9S</text>' : ''; return `<svg class="logo" viewBox="0 0 64 64" width="${size || 32}" height="${size || 32}" style="color:${color || f.c}"><path fill="currentColor" fill-rule="evenodd" d="${f.logo}"/>${tx}</svg>`; };

// ---------------- 星港（星際地圖）----------------
D.STATIONS = [
  { id: 'k77', n: '自由港 K-77', fac: null, x: 50, y: 50, d: '不屬於任何集團的灰色港口。祖母的船就停在這裡。', spot: '祖母的舊倉庫' },
  { id: 'tower', n: '荒闆金融塔', fac: 'boss', x: 80, y: 20, d: '一座插在小行星上的金色高塔，每一層都是一間銀行。', spot: '金牙陳的辦公室' },
  { id: 'meow', n: '喵汪星', fac: 'cat', x: 22, y: 22, d: '整顆星球都是貓跳台。入境要先摸三隻貓。', spot: '貓咪神社' },
  { id: 'belt', n: '天空洞礦帶', fac: 'rift', x: 12, y: 60, d: '圍繞著銀河裂縫的礦坑群，空氣裡都是碎晶粉塵。', spot: '廢棄礦坑' },
  { id: 'lab', n: '雨傘生醫研究站', fac: 'bio', x: 38, y: 86, d: '白得發亮的研究站。走廊上的消毒水味道濃到會嗆。', spot: '隔離病房' },
  { id: 'fab', n: '新竹晶圓炸雞城', fac: 'tsmc', x: 70, y: 74, d: '24 小時不熄燈的晶圓廠兼炸雞店。排隊的人比員工還多。', spot: '24 小時炸雞產線' },
  { id: 'blue', n: '馬爾地夫藍星', fac: 'eco', x: 92, y: 50, d: '銀河最藍的海洋星球，到處都是水上屋和淨化塔。', spot: '珊瑚復育站' },
  { id: 'forge', n: '2B9S 鍛造衛星', fac: 'heavy', x: 54, y: 10, d: '巨大的機甲工廠衛星，蒙眼的仿生人在流水線上默默工作。', spot: '2B 機庫' },
];
D.ST = {}; D.STATIONS.forEach(s => { D.ST[s.id] = s; });
D.dist = (a, b) => Math.round(Math.hypot(D.ST[a].x - D.ST[b].x, D.ST[a].y - D.ST[b].y));

// ---------------- 飛船零件 ----------------
// slot：hull 船身／bridge 艦橋／bow 艦首／engine 引擎／cargo 貨倉／wpn 武器
// 第 5 輪起不算重量，只算「容量」：主船身 cap＋貨倉 cap＝總容量；其他零件的 w＝佔用的容量；船員不佔容量
//   剩下的容量＝可以裝多少貨；hull.spd＝船身速度倍率（速度＝(40＋引擎推力)×船身倍率×領航長加成）
// 武器 type：gun 副炮（輕、快、準度中低、傷害低）／main 主炮（射程中、射速中、命中高）／missile 飛彈（射程遠、射速慢、命中超高）
D.SLOTS = ['hull', 'bridge', 'bow', 'engine', 'cargo'];
D.SLOT_N = { hull: '主船身', bridge: '指揮艦橋', bow: '艦首', engine: '引擎', cargo: '貨倉', wpn: '武器' };
D.WTYPE_N = { gun: '副炮', main: '主炮', missile: '飛彈' };
D.PARTS = {
  // 船身
  // 開場三款（隨時免費切換）：A 載重高速度慢／B 載重低速度快／C 介於兩者
  h_haul:  { slot: 'hull', n: 'A型 重載貨運船殼', v: 5, hp: 175, armor: 3, cap: 60, spd: 0.8, cost: 0, d: '方方正正的大肚子貨船。裝得多，但起步像在推冰箱。' },
  h_dart:  { slot: 'hull', n: 'B型 疾風快遞船殼', v: 6, hp: 110, armor: 0, eva: 4, cap: 26, spd: 1.25, cost: 0, d: '又細又尖的快遞船，貨艙小到只放得下急件。' },
  h_old:   { slot: 'hull', n: 'C型 破鐵號舊船殼', v: 0, hp: 130, armor: 1, cap: 42, spd: 1, cost: 0, d: '祖母留下來的老船殼，鉚釘比鋼板還多。不快不慢、不大不小。' },
  h_std:   { slot: 'hull', n: '標準貨運船殼', v: 1, hp: 210, armor: 2, cap: 58, spd: 1, cost: 4500, d: '銀河最常見的貨運船殼，耐用又好修。' },
  h_gold:  { slot: 'hull', n: '荒闆鍍金船殼', v: 2, hp: 280, armor: 3, cap: 66, spd: 1.05, cost: 14000, fac: 'boss', rep: 20, d: '鍍了一層真金。海盜看到會更想搶，但也更難打穿。' },
  h_mine:  { slot: 'hull', n: '天空洞礦工船殼', v: 4, hp: 320, armor: 4, cap: 110, spd: 0.78, cost: 17000, fac: 'rift', rep: 20, d: '專門載礦石的寬體船殼，容量驚人但很笨重。' },
  h_mech:  { slot: 'hull', n: '2B9S 裝甲船殼', v: 3, hp: 460, armor: 7, cap: 72, spd: 0.9, cost: 26000, fac: 'heavy', rep: 30, d: '機甲等級的複合裝甲，正面挨一發主炮都不痛不癢。' },
  h_eco:   { slot: 'hull', n: '藍星碳纖維船殼', v: 7, hp: 240, armor: 2, cap: 70, spd: 1.2, cost: 20000, fac: 'eco', rep: 30, d: '用回收海洋塑膠做的超輕船殼。輕，非常輕。' },
  // 艦橋（第 8 輪：貨運座位固定 4 個，不再跟艦橋有關）
  b_cab:   { slot: 'bridge', n: '基本駕駛艙', v: 0, w: 4, cost: 0, d: '一張椅子、一個方向盤，和一個咖啡杯架。' },
  b_tac:   { slot: 'bridge', n: '戰術指揮艦橋', v: 1, w: 7, eva: 4, acc: 5, cost: 3500, d: '有全息戰術桌的艦橋，打起來比較有指揮官的感覺。' },
  b_cat:   { slot: 'bridge', n: '吸貓觀景艦橋', v: 2, w: 6, eva: 6, cost: 9000, fac: 'cat', rep: 15, d: '整片落地窗加貓跳台。船員心情好，閃避也變好了。' },
  b_chip:  { slot: 'bridge', n: 'TSMC 晶片中控', v: 3, w: 6, eva: 4, acc: 12, cost: 15000, fac: 'tsmc', rep: 25, d: '3 奈米製程的火控晶片，順便可以加熱便當。' },
  // 艦首
  w_blunt: { slot: 'bow', n: '鈍頭艦首', v: 0, w: 4, armor: 1, cost: 0, d: '就是一塊很厚的鐵板。' },
  w_spike: { slot: 'bow', n: '破浪尖艏', v: 1, w: 5, eva: 6, cost: 2800, d: '流線型尖艏，比較容易閃過砲彈。' },
  w_drill: { slot: 'bow', n: '隕石破碎鑽頭', v: 2, w: 9, armor: 3, rock: 45, cost: 8000, fac: 'rift', rep: 10, d: '礦工用的巨型鑽頭，撞到隕石少受 45% 傷害。' },
  w_field: { slot: 'bow', n: '雨傘力場艏', v: 3, w: 6, armor: 3, eva: 7, cost: 12000, fac: 'bio', rep: 25, d: '前端會撐開一把看不見的傘。不要問原理。' },
  w_reef:  { slot: 'bow', n: '珊瑚礁緩衝艏', v: 1, w: 3, armor: 2, rock: 25, eva: 3, cost: 9000, fac: 'eco', rep: 15, d: '活的珊瑚長成的緩衝艏，撞到東西會自己長回來。' },
  // 引擎（thrust 推力，速度＝推力÷總重）
  e_ion:   { slot: 'engine', n: '二手離子推進器', v: 0, w: 10, thrust: 60, cost: 0, d: '還能動，偶爾會咳嗽。' },
  e_twin:  { slot: 'engine', n: '雙核電漿引擎', v: 1, w: 14, thrust: 95, cost: 5500, d: '兩顆電漿核心，推力穩定。' },
  e_sail:  { slot: 'engine', n: '環保太陽帆推進', v: 2, w: 7, thrust: 105, cost: 11000, fac: 'eco', rep: 20, d: '吸收星光加速，零排放。輕到不可思議。' },
  e_super: { slot: 'engine', n: '荒闆超跑引擎', v: 3, w: 18, thrust: 170, cost: 26000, fac: 'boss', rep: 35, d: '老闆們拿來飆星際公路的引擎，排氣聲是金幣掉落的聲音。' },
  e_fusion:{ slot: 'engine', n: '2B9S 重型核融合', v: 4, w: 30, thrust: 230, cost: 34000, fac: 'heavy', rep: 40, d: '一顆小太陽。重，但推得動任何東西。' },
  // 貨倉
  c_small: { slot: 'cargo', n: '小貨艙', v: 0, w: 6, cap: 20, cost: 0, d: '大概塞得下二十噸貨。' },
  c_std:   { slot: 'cargo', n: '標準貨櫃艙', v: 1, w: 10, cap: 40, cost: 3800, d: '兩排標準貨櫃。' },
  c_cold:  { slot: 'cargo', n: '冷凍生醫艙', v: 2, w: 10, cap: 45, cold: 1, cost: 7500, fac: 'bio', rep: 15, d: '零下 80 度的冷凍艙，生醫貨物不會壞。' },
  c_kitchen:{ slot: 'cargo', n: '中央廚房貨艙', v: 2, w: 12, cap: 55, cold: 1, cost: 12000, fac: 'tsmc', rep: 20, d: '自帶冷凍和油炸設備，送到的時候炸雞還是熱的。' },
  c_mega:  { slot: 'cargo', n: '天空洞巨型礦艙', v: 3, w: 22, cap: 95, cost: 19000, fac: 'rift', rep: 30, d: '可以裝下一整座小山。' },
  // 武器：副炮
  g_pulse: { slot: 'wpn', type: 'gun', n: '7.7mm 脈衝機砲', w: 3, range: 300, cd: 0.5, dmg: 4, acc: 0.55, cost: 0, d: '祖母退休後唯一沒賣掉的武器。她說「留一門，防身就好」。' },
  g_laser: { slot: 'wpn', type: 'gun', n: '雙聯雷射副炮', w: 4, range: 330, cd: 0.4, dmg: 5, acc: 0.6, cost: 2600, d: '便宜好用的雷射副炮，能把小隕石打碎。' },
  g_cat:   { slot: 'wpn', type: 'gun', n: '逗貓雷射點', w: 2, range: 300, cd: 0.25, dmg: 3, acc: 0.68, cost: 6000, fac: 'cat', rep: 10, d: '原本是拿來逗貓的。結果海盜也會分心。' },
  g_fab:   { slot: 'wpn', type: 'gun', n: 'TSMC 3奈米速射砲', w: 5, range: 360, cd: 0.2, dmg: 6, acc: 0.62, cost: 14000, fac: 'tsmc', rep: 25, d: '一秒五發，每發都有晶圓等級的精度。' },
  g_hose:  { slot: 'wpn', type: 'gun', n: '馬爾地夫高壓水砲', w: 4, range: 280, cd: 0.3, dmg: 5, acc: 0.72, cost: 9000, fac: 'eco', rep: 20, d: '用淨化過的海水沖人。環保，而且很痛。' },
  // 主炮
  m_rail:  { slot: 'wpn', type: 'main', n: '120mm 磁軌主炮', w: 12, range: 520, cd: 1.6, dmg: 22, acc: 0.8, cost: 6500, d: '標準的磁軌主炮，中距離的主力。' },
  m_gold:  { slot: 'wpn', type: 'main', n: '荒闆黃金加農', w: 14, range: 540, cd: 1.4, dmg: 30, acc: 0.82, cost: 16000, fac: 'boss', rep: 25, d: '砲彈是實心黃金。打中誰，誰就破產。' },
  m_beam:  { slot: 'wpn', type: 'main', n: '2B9S 粒子主炮', w: 20, range: 620, cd: 1.8, dmg: 48, acc: 0.8, cost: 29000, fac: 'heavy', rep: 35, d: '重工等級的粒子炮，一炮能把海盜船切成兩半。' },
  m_cat:   { slot: 'wpn', type: 'main', n: '巨型貓掌加農', w: 13, range: 480, cd: 1.2, dmg: 24, acc: 0.85, cost: 13000, fac: 'cat', rep: 30, d: '發射肉球形狀的震波彈。被打到的人會覺得很療癒，然後昏倒。' },
  // 飛彈
  s_swarm: { slot: 'wpn', type: 'missile', n: '蜂群飛彈莢艙', w: 10, range: 900, cd: 4, dmg: 30, acc: 0.95, cost: 7500, d: '一次放出一群小飛彈，遠距離先發制人。' },
  s_bio:   { slot: 'wpn', type: 'missile', n: '雨傘生化飛彈', w: 12, range: 950, cd: 4.5, dmg: 55, acc: 0.96, cost: 18000, fac: 'bio', rep: 30, d: '彈頭裡裝了什麼，生醫公司說是商業機密。' },
  s_drill: { slot: 'wpn', type: 'missile', n: '天空洞鑽地飛彈', w: 16, range: 1000, cd: 5, dmg: 72, acc: 0.97, cost: 25000, fac: 'rift', rep: 30, d: '本來是拿來炸礦坑的。拿來炸船也很好用。' },
  s_chick: { slot: 'wpn', type: 'missile', n: '炸雞追蹤飛彈', w: 8, range: 850, cd: 3.5, dmg: 34, acc: 0.97, cost: 15000, fac: 'tsmc', rep: 35, d: '用炸雞香味鎖定目標。沒有人逃得過炸雞。' },
};
D.WPN_MAX = { main: 4, missile: 3, gun: 4 };   // 第 6 輪：主炮最多 4 門、飛彈 3 個、副炮 4 門
D.START_PARTS = ['h_haul', 'h_dart', 'h_old', 'b_cab', 'w_blunt', 'e_ion', 'c_small', 'g_pulse'];
D.SKIN_COST = p => Math.max(500, Math.round(p.cost * 0.3 / 10) * 10);   // 擷取外觀的費用
D.START_LOOK = { hull: '#3f5f5c', trim: '#ff4d5a', glow: '#2fe6ff', stripe: 0, decal: '' };
D.PAINT = ['#3f5f5c', '#2f4a4f', '#4a5560', '#28304a', '#3a2346', '#5a3a3a', '#2b2b2b', '#6b6f5a', '#c8ccd8', '#4a2a22', '#b8932a', '#6f9ea8', '#7a7f8c', '#c86a9e', '#2a5a8a', '#8a2a2a'];
D.NEON = ['#ff4d5a', '#2fe6ff', '#ff4fd8', '#ff9a3c', '#ffd23f', '#7cff4f', '#b57bff', '#ffffff'];
// 船名：預設「{公司}號」
D.FLEET = [
  { id: 'f1', n: '小型貨船', cost: 15000, inc: 70, d: '自動跑短程航線，每分鐘賺一點。' },
  { id: 'f2', n: '中型貨船', cost: 48000, inc: 240, d: '跑跨星系的固定航線。' },
  { id: 'f3', n: '大型運輸艦', cost: 130000, inc: 700, d: '一艘就是一間小公司。' },
  { id: 'f4', n: '星系級巨艦', cost: 400000, inc: 2300, d: '銀河等級的運輸巨艦，七大集團都想跟你簽約。' },
];

// ---------------- 船員 ----------------
// 四項能力（第 5 輪取消交涉）：pil 駕駛／eng 工程／gun 射擊／lab 搬運
//   艦長：每項能力都微幅影響船的各項數值；領航長：駕駛→速度、閃避；輪機長：工程→航行維修、減少風暴傷害；武器長：射擊→命中、射速；貨運隊員：搬運→容量
D.STATS = ['pil', 'eng', 'gun', 'lab'];
D.STAT_N = { pil: '駕駛', eng: '工程', gun: '射擊', lab: '搬運' };
D.ROLES = ['cap', 'nav', 'eng', 'wpn'];
D.ROLE_N = { cap: '艦長', nav: '領航長', eng: '輪機長', wpn: '武器長', crg: '貨運隊員', none: '待命' };
D.ROLE_D = { cap: '四項能力都會微幅提升船的各項數值', nav: '駕駛→速度、閃避', eng: '工程→航行中維修、減少風暴傷害', wpn: '射擊→命中、射速', crg: '搬運→容量' };
D.CRG_SEATS = 4;   // 第 8 輪：貨運隊員座位固定 4 個（艦長、領航長、輪機長、武器長＋貨運×4）
// 第 8 輪：酒吧應徵者和★特殊船員都跟著艦長等級變強。lvl＝艦長等級÷5（Lv30＝6）
//   應徵者：專長 9＋lvl～13＋lvl×2（平均 11＋1.5×lvl，Lv30 約 20），其他能力 2～7＋lvl
//   特殊船員：每項能力＝max(原本的能力, 同等級應徵者的平均)；專長用專長平均、其他用一般平均
D.crewLvl = lv => Math.floor(lv / 5);
D.HERO_BEST = lvl => Math.round(11 + 1.5 * lvl);
D.HERO_REST = lvl => Math.round(4.5 + 0.5 * lvl);
D.ROLE_KEY = { cap: null, nav: 'pil', eng: 'eng', wpn: 'gun', crg: 'lab' };   // 崗位看哪一項能力
// 主角：等級、職業（影響初始能力）
D.LV_MAX = 50;
D.LV_NEED = lv => 60 + lv * 40;          // 升到下一級要多少經驗
D.LV_PTS = 2;                            // 每升一級可以分配的能力點
D.JOBS = [
  { id: 'artist', n: '美術設計師', st: { pil: 7, eng: 7, gun: 7, lab: 7 }, d: '什麼都會一點，而且每一樣都比別人多會一點點。' },
  { id: 'pet', n: '寵物溝通師', st: { pil: 5, eng: 5, gun: 4, lab: 12 }, d: '聽得懂貓狗在說什麼。搬貨的時候特別有耐心。' },
  { id: 'fund', n: '對沖基金經理人', st: { pil: 12, eng: 5, gun: 4, lab: 5 }, d: '習慣在市場崩盤時急轉彎。開船也一樣。' },
  { id: 'necro', n: '死靈術師', st: { pil: 5, eng: 4, gun: 12, lab: 5 }, d: '瞄準的時候不會眨眼。也許是因為他已經不太需要眨眼了。' },
  { id: 'templar', n: '聖堂騎士', st: { pil: 4, eng: 12, gun: 5, lab: 5 }, d: '把引擎當聖物保養，維修手法虔誠又精準。' },
];
// 紙娃娃：髮型（頭、臉的位置全部固定，頭飾才對得準）
D.HAIRSTYLES = ['刺蝟短髮', '長直髮', '莫霍克', '寸頭', '鮑伯頭', '側剃旁分', '馬尾', '長捲髮', '長直髮旁分', '忍者綁頭'];   // 第 7 輪刪掉「普通旁分」
D.GENDER_N = { m: '男', f: '女' };
// 頭飾（當地商圈賣；fac＝只在該陣營星港賣）
D.HW = {
  shades:  { n: '霓虹墨鏡', cost: 900 },
  phones:  { n: '電競耳機', cost: 1200 },
  band:    { n: '霓虹頭帶', cost: 700 },
  goggles: { n: '飛行護目鏡', cost: 1500 },
  mask:    { n: '氧氣罩', cost: 1800 },
  antenna: { n: '天線髮夾', cost: 1000 },
  catear:  { n: '貓耳髮箍', cost: 2200, fac: 'cat' },
  crown:   { n: '荒闆小皇冠', cost: 6000, fac: 'boss' },
  // 第 6 輪
  catfluff:{ n: '貓耳頭飾', cost: 1600 },
  gasmask: { n: '黑色防毒口罩', cost: 1400 },
  devil:   { n: '惡魔角', cost: 1800 },
  bunny:   { n: '兔耳', cost: 1500 },
  oxhorn:  { n: '牛角', cost: 1700 },
  ramhorn: { n: '羊角', cost: 1700 },
  sniper:  { n: '狙擊電子眼罩', cost: 2600 },
  patch:   { n: '獨眼罩', cost: 800 },
};
// ---------------- 飛船優化（技能樹：同一排由左到右，要先開左邊那格）----------------
// fx：hpP 船體%／armor 裝甲／acc 命中%／rate 射速%／dmgP 傷害%／stageAtk 每過一階段傷害%／cruiseDef 平穩航行後下一階段減傷%
//     spdP 速度%／eva 閃避／rock 隕石減傷%／capP 容量%／repair 航行維修／loot 戰利品%／reward 任務報酬%
D.PERK_ROWS = [{ n: '船體', i: '🛡' }, { n: '火力', i: '🎯' }, { n: '機動', i: '⚡' }, { n: '營運', i: '💰' }];
D.PERK_COST = [2000, 6000, 15000, 35000, 80000];
D.PERKS = [
  { id: 'hp1', row: 0, tier: 0, n: '強化龍骨', d: '船體 +5%', fx: { hpP: 5 } },
  { id: 'cruise', row: 0, tier: 1, n: '巡航整備', d: '平穩航行之後的下一個階段，受到的傷害 -5%', fx: { cruiseDef: 5 } },
  { id: 'arm1', row: 0, tier: 2, n: '複合裝甲層', d: '裝甲 +2', fx: { armor: 2 } },
  { id: 'hp2', row: 0, tier: 3, n: '加厚艙壁', d: '船體 +10%', fx: { hpP: 10 } },
  { id: 'hp3', row: 0, tier: 4, n: '星海女王的船骨', d: '船體 +15%、裝甲 +2', fx: { hpP: 15, armor: 2 } },
  { id: 'acc1', row: 1, tier: 0, n: '校準準星', d: '命中 +5%', fx: { acc: 5 } },
  { id: 'stack', row: 1, tier: 1, n: '越打越順手', d: '任務每過一個階段，攻擊傷害 +2%（階段越多，最後傷害越高）', fx: { stageAtk: 2 } },
  { id: 'rate1', row: 1, tier: 2, n: '冷卻迴路', d: '射速 +8%', fx: { rate: 8 } },
  { id: 'dmg1', row: 1, tier: 3, n: '穿甲彈頭', d: '攻擊傷害 +10%', fx: { dmgP: 10 } },
  { id: 'dmg2', row: 1, tier: 4, n: '海盜女王的教誨', d: '攻擊傷害 +15%、每階段傷害再 +1%', fx: { dmgP: 15, stageAtk: 1 } },
  { id: 'spd1', row: 2, tier: 0, n: '引擎調校', d: '速度 +5%', fx: { spdP: 5 } },
  { id: 'eva1', row: 2, tier: 1, n: '閃避程序', d: '閃避 +3%', fx: { eva: 3 } },
  { id: 'rock1', row: 2, tier: 2, n: '隕石雷達', d: '隕石傷害 -15%', fx: { rock: 15 } },
  { id: 'spd2', row: 2, tier: 3, n: '超載推進', d: '速度 +10%', fx: { spdP: 10 } },
  { id: 'eva2', row: 2, tier: 4, n: '幽靈航跡', d: '閃避 +5%、速度 +5%', fx: { eva: 5, spdP: 5 } },
  { id: 'cap1', row: 3, tier: 0, n: '貨艙重整', d: '容量 +5%', fx: { capP: 5 } },
  { id: 'rep1', row: 3, tier: 1, n: '自動維修無人機', d: '航行中維修 +0.3/秒', fx: { repair: 0.3 } },
  { id: 'loot1', row: 3, tier: 2, n: '戰利品掃描', d: '戰利品 +25%', fx: { loot: 25 } },
  { id: 'rew1', row: 3, tier: 3, n: '老字號招牌', d: '任務報酬 +8%', fx: { reward: 8 } },
  { id: 'rew2', row: 3, tier: 4, n: '星海女王的人脈', d: '任務報酬 +12%、容量 +5%', fx: { reward: 12, capP: 5 } },
];
// ---------------- 艦長室：寵物（特殊能力，重複的能力無效）、佈置品（放在房間裡會一直生星幣，離線也算）----------------
// 每完成一趟任務隨機給一樣還沒有的；全部收集完改給星幣
D.ROOM_DONE_CR = 800;
D.PETS = {
  cat:      { n: '太空橘貓', fx: { st: 'pil' }, d: '全體船員 駕駛 +3', fly: 0 },
  robodog:  { n: '機械柯基', fx: { st: 'eng' }, d: '全體船員 工程 +3', fly: 0 },
  parrot:   { n: '雷射鸚鵡', fx: { st: 'gun' }, d: '全體船員 射擊 +3', fly: 1 },
  hamster:  { n: '倉鼠搬運工', fx: { st: 'lab' }, d: '全體船員 搬運 +3', fly: 0 },
  turtle:   { n: '太空烏龜', fx: { hpP: 5 }, d: '船體 +5%', fly: 0 },
  jelly:    { n: '發光水母', fx: { eva: 3 }, d: '閃避 +3%', fly: 1 },
  fox:      { n: '星狐', fx: { spdP: 5 }, d: '速度 +5%', fly: 0 },
  owl:      { n: '夜視貓頭鷹', fx: { acc: 5 }, d: '命中 +5%', fly: 1 },
  hedgehog: { n: '鋼刺蝟', fx: { armor: 1 }, d: '裝甲 +1', fly: 0 },
  chick:    { n: '晶圓小雞', fx: { capP: 5 }, d: '容量 +5%', fly: 0 },
  octo:     { n: '小章魚', fx: { st: 'lab' }, d: '全體船員 搬運 +3', fly: 0 },
  bunny:    { n: '月兔', fx: { st: 'pil' }, d: '全體船員 駕駛 +3', fly: 0 },
};
D.PET_ST = 3;   // 寵物給全體船員的能力加值
// kind：wall 掛牆上／floor 放地上；w,h＝在 320×180 房間裡的大小；inc＝放在房間裡每分鐘生多少星幣
D.DECOR = {
  flag:   { n: '祖母的海盜旗', kind: 'wall', w: 26, h: 30, inc: 8 },
  neon:   { n: '霓虹招牌', kind: 'wall', w: 34, h: 14, inc: 6 },
  map:    { n: '星圖掛毯', kind: 'wall', w: 30, h: 22, inc: 5 },
  clock:  { n: '復古掛鐘', kind: 'wall', w: 14, h: 14, inc: 4 },
  helm:   { n: '船舵掛飾', kind: 'wall', w: 20, h: 20, inc: 5 },
  plant:  { n: '太空盆栽', kind: 'floor', w: 14, h: 22, inc: 4 },
  tank:   { n: '水母魚缸', kind: 'floor', w: 28, h: 28, inc: 7 },
  juke:   { n: '復古點唱機', kind: 'floor', w: 18, h: 28, inc: 9 },
  sofa:   { n: '懶骨頭沙發', kind: 'floor', w: 24, h: 14, inc: 5 },
  globe:  { n: '全息地球儀', kind: 'floor', w: 16, h: 26, inc: 8 },
  lamp:   { n: '熔岩燈', kind: 'floor', w: 8, h: 18, inc: 4 },
  chest:  { n: '海盜寶箱', kind: 'floor', w: 20, h: 14, inc: 10 },
  arcade: { n: '街機台', kind: 'floor', w: 16, h: 30, inc: 9 },
  bar:    { n: '迷你吧台', kind: 'floor', w: 32, h: 20, inc: 8 },
  tower:  { n: '貓跳台', kind: 'floor', w: 18, h: 34, inc: 5 },
  bed:    { n: '艦長床', kind: 'floor', w: 40, h: 16, inc: 6 },
};
D.SURNAME = ['林', '陳', '黃', '張', '李', '王', '吳', '劉', '蔡', '楊', '許', '鄭', '謝', '郭', '洪', '曾', '邱', '廖', '賴', '周'];
D.GIVEN = ['小霓', '阿光', '星辰', '子彈', '阿電', '銀河', '小鐵', '夜鷹', '阿積', '零號', '小雷', '阿碼', '霓虹', '晶晶', '大炮', '阿飛', '小月', '阿浪', '鋼牙', '小蘿'];
D.NICK = ['Nova', 'Rex', 'Vex', 'Kai', 'Jinx', 'Zero', 'Echo', 'Blaze', 'Pixel', 'Neon', 'Raven', 'Volt', 'Jet', 'Lynx', 'Ghost', 'Rio'];
D.SPECIES = [{ id: 'human', n: '人類', w: 6 }, { id: 'droid', n: '仿生人', w: 2 }, { id: 'cat', n: '貓族', w: 1 }];
D.TRAITS = [
  { n: '老菸槍', talk: ['……你也來一根？不要？那我自己抽。', '太空站禁菸？那我們不在太空站，我們在太空。'] },
  { n: '話癆', talk: ['欸欸欸你知道嗎，上次我在喵汪星看到一隻貓會開船！', '我跟你說，這趟貨我覺得有問題，但我也說不上來是什麼問題，總之很有問題。'] },
  { n: '前海盜', talk: ['別緊張，我已經退休了。大概啦。', '海盜看到船身上有刮痕，就知道這艘船會反擊。留著吧。'] },
  { n: '工作狂', talk: ['下一單什麼時候？我已經把貨艙掃了三遍了。', '休息？休息是給沒有夢想的人。'] },
  { n: '佛系', talk: ['貨到了就到了，沒到就是緣分還沒到。', '黑洞也是宇宙的一部分。我們都是。'] },
  { n: '吃貨', talk: ['等等經過新竹晶圓炸雞城可以停一下嗎？只要五分鐘。', '我覺得這艘船最重要的零件是微波爐。'] },
  { n: '陰謀論', talk: ['七大集團其實是同一個老闆。你仔細想想。', '我們載的貨……你有看過裡面是什麼嗎？我是說真的看過。'] },
  { n: '樂天派', talk: ['被打了一個洞？至少多了一扇窗！', '今天的星星特別亮，一定是好兆頭！'] },
];
D.HAIR = ['#ff2bd6', '#00f0ff', '#f5e663', '#7cff4f', '#ffffff', '#2b2622', '#c43b3b', '#b57bff', '#ff8a3d', '#5b6bff'];
D.SKIN = ['#f1c9a0', '#e0ac7e', '#c68642', '#8d5524', '#ffdbbf', '#b9c4d6'];
D.WAGE_BASE = 60;     // 每趟任務的薪水基準
// 劇情／特殊地點招募的角色（固定外觀）
D.HEROES = {
  meow:   { n: '喵隊長', sp: 'cat', st: { pil: 15, eng: 4, gun: 7, lab: 3 }, wage: 120, trait: 5, look: { g: 'f', hair: '#f5e663', hs: 4, cy: 0, out: '#ff6ec7', skin: '#ffdbbf', eye: '#7cff4f' },
    talk: ['喵。……我是說，報告船長，航線已設定。', '我開船靠的是直覺。貓的直覺從來沒有錯過。', '神社的貓說，你身上有一種「會被利用」的味道。小心點。'] },
  rocky:  { n: '老礦工 Rocky', sp: 'human', st: { pil: 3, eng: 9, gun: 5, lab: 17 }, wage: 90, trait: 0, look: { g: 'm', hair: '#ffffff', hs: 3, cy: 3, out: '#4dd2ff', skin: '#c68642', eye: '#4dd2ff' },
    talk: ['我在礦坑挖了四十年，從來沒看過裂縫長得這麼快。', '那些礦石……會自己發熱。正常的石頭不會這樣。', '扛貨？交給我。我扛過比這艘船還重的東西。'] },
  drrain: { n: 'Dr. 雨', sp: 'human', st: { pil: 4, eng: 16, gun: 3, lab: 4 }, wage: 150, trait: 6, look: { g: 'f', hair: '#2b2622', hs: 1, cy: 1, out: '#ffffff', skin: '#ffdbbf', eye: '#ff4d4d' },
    talk: ['我以前在雨傘生醫做研究。那批「疫苗」……我知道裡面是什麼。', '我可以修船，也可以修人。修人比較難，因為人會說謊。', '對不起。喵汪星的事，我也有份。'] },
  aji:    { n: '晶圓工程師 阿積', sp: 'human', st: { pil: 5, eng: 18, gun: 6, lab: 5 }, wage: 160, trait: 3, look: { g: 'm', hair: '#2b2622', hs: 0, cy: 1, out: '#8dff4f', skin: '#f1c9a0', eye: '#00f0ff' },
    talk: ['我們家的產線一天 24 小時不停，我已經三年沒睡好了。', '這艘船的引擎時脈可以再超頻 15%。……什麼？會爆炸？只有一點點。', '炸雞跟晶圓其實是同一種製程。不能說太多。'] },
  coral:  { n: '珊瑚 Coral', sp: 'human', st: { pil: 8, eng: 6, gun: 7, lab: 15 }, wage: 140, trait: 7, look: { g: 'f', hair: '#2fffd0', hs: 1, cy: 0, out: '#2fffd0', skin: '#e0ac7e', eye: '#2fffd0' },
    talk: ['我想讓每一片海都變回藍色。為了這個，再重的珊瑚苗和水槽我都扛得動。', '環保集團的高層……我開始不確定他們要的是乾淨的海，還是乾淨的帳本。', '你有沒有聽過珊瑚唱歌？在藍星的深夜，它們真的會唱。'] },
  b9:     { n: 'B9', sp: 'droid', st: { pil: 7, eng: 8, gun: 18, lab: 8 }, wage: 180, trait: 4, look: { g: 'f', hair: '#ffffff', hs: 4, cy: 4, out: '#1a1a1a', skin: '#b9c4d6', eye: '#ffffff' },
    talk: ['……', '眼罩？命令規定不能拿下來。我也不知道為什麼。', '目標鎖定。……開玩笑的。我只是在看星星。'] },
};

// ---------------- 任務 ----------------
D.CARGO = {
  boss:  ['機密帳本', '黃金債券', '高利貸催收員（活的）', '限量名錶', '空殼公司印章'],
  cat:   ['頂級貓罐頭', '嚕狗按摩椅', '稀有布偶貓', '貓砂（很多）', '狗狗游泳圈'],
  rift:  ['天空洞原礦', '礦坑炸藥', '裂洞碎晶', '鑽頭零件', '礦工便當'],
  bio:   ['冷凍疫苗', '不明培養皿', '實驗用猴子', '血清樣本', '雨傘造型口罩'],
  tsmc:  ['晶圓炸雞', '3 奈米雞排', '半導體珍奶', '光罩（易碎）', '鹹酥雞晶片'],
  eco:   ['珊瑚種苗', '淨水濾芯', '海龜（很大）', '回收塑膠', '太陽能板'],
  heavy: ['機甲零件', '生化燃料', '2B 等身模型', '仿生人眼罩', '裝甲板'],
};
D.COLD = ['冷凍疫苗', '不明培養皿', '血清樣本', '晶圓炸雞', '3 奈米雞排', '珊瑚種苗'];
// 階段（每一段跑船）
D.STAGES = {
  cruise:   { n: '平穩航行', i: '✦', bg: '#0b1030' },
  pirate:   { n: '海盜攔截', i: '☠', bg: '#2a0b1a' },
  chase:    { n: '海盜追擊', i: '⇉', bg: '#2a0b1a' },
  aster:    { n: '隕石群', i: '☄', bg: '#1a1408' },
  hole:     { n: '黑洞引力', i: '◉', bg: '#12061f' },
  alien:    { n: '異形怪物', i: '👾', bg: '#06200f' },
  storm:    { n: '離子風暴', i: 'ϟ', bg: '#081a2a' },
  blockade: { n: '集團封鎖線', i: '▣', bg: '#1f1a06' },
  ghost:    { n: '鬼盜船', i: '💀', bg: '#0a1a16' },
};
D.STAGE_LEN = 1600;        // 每段的航行距離
D.SPEED_SCALE = 1.0;       // 顯示速度 → 每秒前進距離
D.DIFF_N = ['', '', '', '簡單', '普通', '中等', '困難', '地獄'];
// 敵人（依難度放大）
D.ENEMY = {
  pirate:   { n: '海盜船', hp: 70, dmg: 6, cd: 1.1, acc: 0.6, range: 420, eva: 8, spd: 0, hold: 240 },
  chase:    { n: '海盜快艇', hp: 55, dmg: 5, cd: 0.9, acc: 0.55, range: 380, eva: 12, spd: 110 },
  alien:    { n: '虛空異形', hp: 210, dmg: 16, cd: 1.6, acc: 0.7, range: 130, eva: 5, spd: 0 },   // 第 7 輪：血變多、速度跟你差不多（快的船甩得掉）、只有被追到很近才會被咬
  blockade: { n: '封鎖坦克', hp: 200, dmg: 12, cd: 1.5, acc: 0.65, range: 650, eva: 0, spd: 0, hold: 300 },
  ghost:    { n: '鬼盜船', hp: 190, dmg: 11, cd: 0.95, acc: 0.72, range: 540, eva: 14, spd: 0, hold: 260, loot: 2.2 },   // 高級海盜：更強更硬、戰利品多
};
// 第 7 輪：異形種類（每次異形階段隨機一種；hp／dmg 是倍率）
D.ALIENS = [
  { id: 'nautilus', n: '虛空鸚鵡螺', hp: 1.25, dmg: 0.9 },
  { id: 'squid', n: '巨型星際烏賊', hp: 1.1, dmg: 1.1 },
  { id: 'hydra', n: '九頭星海蛇', hp: 1.35, dmg: 1.15 },
  { id: 'clam', n: '觸手蚌殼怪', hp: 1.3, dmg: 0.95 },
  { id: 'crab', n: '星際大螃蟹怪', hp: 1.2, dmg: 1.05 },
  { id: 'eye', n: '虛空眼球怪', hp: 0.95, dmg: 1.2 },
];
D.BAR_REROLL = 500;          // 星際酒吧花錢刷新應徵者
D.SECRET_ROOM = '666666';    // 神秘模式：拿到全部佈置品＋寵物
D.ENEMY_SCALE = d => 1 + (d - 3) * 0.45;    // 難度 3→1 倍、7→2.8 倍
D.FAIL_TOW = 0.3;          // 被打沉：拖船費＝報酬 × 30%

// ---------------- 星際交易所 ----------------
D.STOCK0 = { boss: 180, cat: 64, rift: 92, bio: 120, tsmc: 150, eco: 48, heavy: 110 };

// ---------------- 劇情 ----------------
D.PROLOGUE = [
  '西元 3077 年。人類早就不再仰望星空——星空是拿來運貨的。',
  '你，{name}，很小的時候父母就死在一場貨船事故裡。把你養大的，是祖母。',
  '祖母年輕時是全銀河最有名的海盜——「星海女王」。七大集團的金庫，她幾乎每一間都闖過。',
  '退休後，她開了一間小小的運輸公司，說要「改走正道」。上個月，她走了。',
  '她留給你「{name}星際運輸」：一艘破鐵號、一筆還不完的債、一張自由港 K-77 的停泊證，和一句話：「別讓任何人告訴你箱子裡裝什麼。自己打開來看。」',
  '七大集團瓜分了銀河：荒闆財團、吸貓嚕狗集團、天空洞開採實業、兩隻雨傘生醫科技、TSMC台雞店餐飲集團、馬爾地夫環保集團、2B9S生化重工。',
  '他們都需要貨運。他們都不在乎箱子裡裝的是什麼。',
  '你也不該在乎——至少一開始是這樣。',
  '接任務、賺錢、改船、招人。在海盜、隕石、黑洞和異形之間，活下去。',
];
// 劇情任務：need＝完成幾趟任務後出現
D.STORY = [
  { need: 2, fac: 'boss', to: 'belt', cargo: '保險箱（請勿打開）', wt: 12, diff: 4, reward: 6000, stages: ['cruise', 'pirate', 'aster', 'cruise'], who: '金牙陳',
    intro: ['我是荒闆財團的金牙陳。聽說你的船便宜又不問問題。', '把這個保險箱送到天空洞礦帶第 3 礦坑。不要打開，不要問，不要遲到。', '報酬六千星幣。星海女王當年從我們金庫拿走的東西……就當作你在還債吧。'],
    news: ['【銀河快訊】天空洞礦帶第 3 礦坑發生「重力崩塌」，兩千名礦工失聯。', '調查人員在崩塌中心找到一顆「重力種子」的殘骸——一種能讓裂縫瞬間擴大的違禁裝置。', '當天下午，荒闆財團以五折價格收購了天空洞開採實業 30% 的股份。', '……你想起那個「請勿打開」的保險箱。'],
    fx: { stock: { rift: -0.4, boss: 0.3 }, rep: { rift: -8 } } },
  { need: 5, fac: 'bio', to: 'meow', cargo: '冷凍疫苗 ×2000 箱', wt: 18, diff: 5, reward: 9000, cold: 1, stages: ['cruise', 'storm', 'chase', 'cruise', 'alien'], who: '雨傘公關 白小姐',
    intro: ['您好，這裡是兩隻雨傘生醫科技公關部。', '喵汪星最近有貓咪流感的風險，我們捐贈兩千箱疫苗，需要一位「可靠又低調」的運輸夥伴。', '請全程保持冷凍。對了，路上不要讓任何貓靠近貨艙。'],
    news: ['【銀河快訊】喵汪星爆發「貓咪不理人症候群」：全星球的貓突然不再撒嬌、不再呼嚕。', '吸貓嚕狗集團股價重挫，大批療癒中心停業。', '隔天，兩隻雨傘生醫推出唯一解藥「撒嬌素」，一劑 999 星幣，三小時賣光。', '……你的冷凍艙裡，還殘留著疫苗箱上撕下來的標籤：「試驗株 C-AT」。'],
    fx: { stock: { cat: -0.35, bio: 0.45 }, rep: { cat: -10 }, hero: 'drrain' } },
  { need: 8, fac: 'heavy', to: 'blue', cargo: '淨化塔反應爐核心', wt: 30, diff: 6, reward: 15000, stages: ['cruise', 'blockade', 'aster', 'hole', 'pirate', 'cruise'], who: '2B9S 工程主管 K',
    intro: ['我是 2B9S 生化重工的 K。', '馬爾地夫藍星的海洋淨化塔需要一顆新的反應爐核心。這是公益案，所以報酬很高。', '路上會有封鎖線。有人不希望藍星的海變乾淨。'],
    news: ['【銀河快訊】馬爾地夫藍星的海洋淨化塔，在新核心啟動後變成了一座軌道武器平台。', '整片海在一夜之間變成紅色。環保集團指控 2B9S 蓄意破壞，2B9S 則說「那是客戶要求的規格」。', '七大集團開始在藍星周圍集結艦隊。', '……那顆核心，是你親手送進去的。'],
    fx: { stock: { eco: -0.5, heavy: 0.35 }, rep: { eco: -12 } } },
];
D.CHOICE = {
  q: ['一個沒有標記的通訊頻道打了進來。', '「{name}，三次了。保險箱、疫苗、核心——三場災難，都是你送的貨。」', '「我手上有證據，可以證明這一切都是集團設計好的。你只是他們挑中的那個傻瓜。」', '「現在，你要怎麼做？」'],
  opts: [
    { id: 'truth', n: '揭發真相', d: '把證據交給馬爾地夫環保集團和銀河媒體。三大集團會恨死你。', fx: { rep: { eco: 40, cat: 20, rift: 15, boss: -35, bio: -35, heavy: -35 } },
      end: ['證據公開的那一刻，銀河炸鍋了。', '荒闆財團、雨傘生醫、2B9S 的股價崩盤，懸賞你的人頭的告示貼滿了每一座星港。', '但喵汪星的貓，好像又開始呼嚕了。'] },
    { id: 'greed', n: '勒索集團', d: '拿著證據去跟三大集團談「封口費」。錢很多，但沒有人會再信任你。', fx: { cr: 50000, rep: { boss: -10, bio: -10, heavy: -10, eco: -10, cat: -10, rift: -10, tsmc: -10 } },
      end: ['五萬星幣在一小時內匯進了你的帳戶。', '「合作愉快。」金牙陳在通訊裡笑得露出整排金牙。', '你知道，從今天起，你也是這場遊戲的一部分了。'] },
    { id: 'silent', n: '當作沒看見', d: '關掉通訊，繼續接單。集團會更喜歡你，因為你「很懂事」。', fx: { rep: { boss: 20, bio: 20, heavy: 20 } },
      end: ['你關掉了通訊。', '隔天，荒闆財團、雨傘生醫和 2B9S 都寄來了 VIP 合作邀請函。', '船艙裡很安靜。安靜到你可以聽見自己的心跳。'] },
  ],
  fin: '第一章「被利用的貨運商」完——你的選擇將改變銀河。（待續）',
};
// 特殊地點
D.SPOTS = {
  k77:   { txt: ['倉庫裡堆滿祖母的舊東西：一面褪色的海盜旗、一本寫滿債務的帳簿、一張你父母還在時的全家福，和一個寫著「給 {name}」的鐵盒。', '鐵盒裡有一張紙條：「船會老，貨會舊，只有你選擇載什麼，是你自己的。——奶奶」，還有一疊星幣。'], gift: 1500 },
  tower: { txt: ['金牙陳的辦公室在第 88 層。牆上掛著一張銀河地圖，上面插滿了紅色的小旗子。', '每一面小旗子旁邊，都寫著一個運輸公司的名字。你的名字也在上面。'] },
  meow:  { txt: ['神社裡有上百隻貓。一隻戴著飛行護目鏡的橘貓走了過來，盯著你看了很久。', '「喵。」牠好像想跟你走。'], hero: 'meow', rep: 10 },
  belt:  { txt: ['廢棄礦坑深處傳來敲打聲。一個白髮老礦工還在獨自挖礦。', '「公司說這裡挖完了。我不信。這下面……有什麼東西在發光。」'], hero: 'rocky', rep: 10 },
  lab:   { txt: ['隔離病房的玻璃後面，一位醫生正在燒毀實驗紀錄。', '「如果你是來滅口的，動作快一點。如果不是……帶我走。」'], hero: 'drrain', rep: -999, story: 2 },
  fab:   { txt: ['炸雞產線和晶圓產線用的是同一條輸送帶。一個黑眼圈很深的工程師在旁邊打瞌睡。', '「你們船上……缺工程師嗎？我可以不用睡覺。」'], hero: 'aji', rep: 15 },
  blue:  { txt: ['珊瑚復育站的水槽裡，小小的珊瑚在發光。一個綠髮女孩正在替它們調整水溫。', '「你是運輸商？那你一定看過很多片海。……幫我把這片海留住，好嗎？」'], hero: 'coral', rep: 15 },
  forge: { txt: ['2B 機庫裡，一排排蒙眼仿生人靜靜地站著。其中一台突然轉頭看向你。', '「型號 B9。我的主人已經不在了。請問您需要一位武器長嗎？」'], hero: 'b9', rep: 20 },
};
// 船員閒聊（看完劇情任務後追加）
D.CREW_STORY_TALK = [
  [],
  ['你有看新聞嗎？天空洞那邊……我們那天是不是剛好去過？', '最近港口的人看我們的眼神怪怪的。'],
  ['喵汪星的貓都不理人了。我小時候養的貓也是從那裡來的。', '下一趟貨，我們能不能先打開來看看？'],
  ['藍星的海變紅了。我們到底在幫誰做事？', '我不想再當別人手上的棋子了。'],
];
// 自由航行時的隨機小事件（平穩航行階段）
D.CRUISE_EVENTS = [
  { t: '撿到一個漂流的補給箱：星幣 +{n}', cr: [80, 260] },
  { t: '輪機長順手保養了引擎：船體 +{n}', hp: [8, 20] },
  { t: '一群太空鯨魚從船邊游過。大家都安靜了好久。' },
  { t: '收音機收到一首來自地球的老歌。' },
  { t: '貨運隊員在貨艙裡發現一隻偷渡的貓。牠決定留下來。' },
];
// BGM 曲名
D.BGM_N = { dock: '霓虹船塢', run: '星際航線', fight: '海盜交火' };
})();
