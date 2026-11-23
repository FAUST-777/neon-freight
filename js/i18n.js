// 多語系＋系統設定：G.t('繁中原文', { 參數 })
//   key 就是繁體中文原文（找不到翻譯就顯示原文）；翻譯在 lang/，簡中由 tools/i18n.js 產生
window.G = window.G || {};
(function () {
const G = window.G;
G.LANGS = [
  { id: 'zh-TW', n: '繁體中文', html: 'zh-Hant' },
  { id: 'zh-CN', n: '简体中文', html: 'zh-Hans' },
  { id: 'en', n: 'English', html: 'en' },
  { id: 'ja', n: '日本語', html: 'ja' },
  { id: 'ko', n: '한국어', html: 'ko' },
];
G.I18N = G.I18N || {};
const KEY = 'neon-freight-settings';
function detect() {
  const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  if (/^zh/i.test(nav)) return /(TW|HK|MO|Hant)/i.test(nav) ? 'zh-TW' : 'zh-CN';
  if (/^ja(?:-|$)/i.test(nav)) return 'ja';
  if (/^ko(?:-|$)/i.test(nav)) return 'ko';
  return 'en';
}
G.settings = { lang: null, bgmOn: true, bgmVol: 50 };
try { Object.assign(G.settings, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* 無痕模式 */ }
if (!G.LANGS.some(l => l.id === G.settings.lang)) G.settings.lang = detect();
G.saveSettings = () => { try { localStorage.setItem(KEY, JSON.stringify(G.settings)); } catch (e) { /* 無痕模式 */ } };
G.t = function (s, p) {
  if (s == null) return '';
  let r = G.settings.lang === 'zh-TW' ? s : (G.I18N[G.settings.lang] || {})[s];
  if (r == null) r = s;
  if (p) r = r.replace(/\{(\w+)\}/g, (m, k) => (p[k] == null ? m : p[k]));
  return r;
};
G.setLang = id => { if (!G.LANGS.some(l => l.id === id)) return; G.settings.lang = id; G.saveSettings(); htmlLang(); };
function htmlLang() { if (typeof document !== 'undefined' && document.documentElement) document.documentElement.lang = G.LANGS.find(l => l.id === G.settings.lang).html; }
htmlLang();
})();
