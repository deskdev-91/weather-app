/* =====================================================================
   天气 · Weather
   单入口模块：export mount(root)  —— 同时用于 Tiana 托管与桌面小程序
   数据来源：中国天气网（免注册，桌面宿主内置代理） / Open-Meteo（国际城市兜底）
   ===================================================================== */

import { openColorPicker } from './color-picker.js?v=54';
import { SELF_PALETTES } from './palettes.js?v=54';

const STORE_KEY = 'weather.app.v1';
const STORE_VER = 5;
const REFRESH_MS = 10 * 60 * 1000;

const DEFAULT_CITIES = [
  { name: '大余县', admin: '江西省赣州市', country: '中国', code: '101240705', lat: 25.3967, lon: 114.3575 },
  { name: '赣州市', admin: '江西省', country: '中国', code: '101240701', lat: 25.8311, lon: 114.9348 },
  { name: '南康区', admin: '江西省赣州市', country: '中国', code: '101240704', lat: 25.6613, lon: 114.7566 },
  { name: '崇义县', admin: '江西省赣州市', country: '中国', code: '101240702', lat: 25.6872, lon: 114.3080 },
];
// 旧版本默认城市，仅用于一次性迁移
const LEGACY_DEFAULT = '上海';

/* 中国天气网城市编码（江西赣州全部区县 + 江西各地市） */
const CN_CITIES = [
  { code: '101240705', name: '大余县', admin: '江西省赣州市', lat: 25.3967, lon: 114.3575 },
  { code: '101240701', name: '赣州市', admin: '江西省', lat: 25.8311, lon: 114.9348 },
  { code: '101240718', name: '赣县区', admin: '江西省赣州市', lat: 25.8623, lon: 115.0114 },
  { code: '101240704', name: '南康区', admin: '江西省赣州市', lat: 25.6613, lon: 114.7566 },
  { code: '101240702', name: '崇义县', admin: '江西省赣州市', lat: 25.6872, lon: 114.3080 },
  { code: '101240703', name: '上犹县', admin: '江西省赣州市', lat: 25.8010, lon: 114.5400 },
  { code: '101240706', name: '信丰县', admin: '江西省赣州市', lat: 25.3863, lon: 114.9228 },
  { code: '101240707', name: '宁都县', admin: '江西省赣州市', lat: 26.4721, lon: 116.0138 },
  { code: '101240708', name: '石城县', admin: '江西省赣州市', lat: 26.3136, lon: 116.3424 },
  { code: '101240709', name: '瑞金市', admin: '江西省赣州市', lat: 25.8855, lon: 116.0274 },
  { code: '101240710', name: '于都县', admin: '江西省赣州市', lat: 25.9521, lon: 115.4110 },
  { code: '101240711', name: '会昌县', admin: '江西省赣州市', lat: 25.6008, lon: 115.7909 },
  { code: '101240712', name: '安远县', admin: '江西省赣州市', lat: 25.1376, lon: 115.3933 },
  { code: '101240713', name: '全南县', admin: '江西省赣州市', lat: 24.8647, lon: 114.5313 },
  { code: '101240714', name: '龙南市', admin: '江西省赣州市', lat: 24.9105, lon: 114.7890 },
  { code: '101240715', name: '定南县', admin: '江西省赣州市', lat: 24.7845, lon: 115.0326 },
  { code: '101240716', name: '寻乌县', admin: '江西省赣州市', lat: 24.9557, lon: 115.6470 },
  { code: '101240717', name: '兴国县', admin: '江西省赣州市', lat: 26.3380, lon: 115.3632 },
  { code: '101240101', name: '南昌市', admin: '江西省', lat: 28.6820, lon: 115.8579 },
  { code: '101240201', name: '九江市', admin: '江西省', lat: 29.7051, lon: 116.0019 },
  { code: '101240301', name: '上饶市', admin: '江西省', lat: 28.4546, lon: 117.9432 },
  { code: '101240401', name: '抚州市', admin: '江西省', lat: 27.9534, lon: 116.3581 },
  { code: '101240501', name: '宜春市', admin: '江西省', lat: 27.8144, lon: 114.4168 },
  { code: '101240601', name: '吉安市', admin: '江西省', lat: 27.1138, lon: 114.9925 },
  { code: '101240801', name: '景德镇市', admin: '江西省', lat: 29.2687, lon: 117.1784 },
  { code: '101240901', name: '萍乡市', admin: '江西省', lat: 27.6229, lon: 113.8546 },
  { code: '101241001', name: '新余市', admin: '江西省', lat: 27.8178, lon: 114.6921 },
  { code: '101241101', name: '鹰潭市', admin: '江西省', lat: 28.2601, lon: 117.0685 },
];

/* 风力等级 → 参考风速（km/h） */
const CN_LEVEL_KMH = [0, 5, 11, 19, 28, 38, 49, 61, 74, 88, 102, 117, 133];

const THEMES = [
  { id: 'auto', name: '自动', c1: '#4e9de6', c2: '#17214d' },
  { id: 'clear-day', name: '晴空', c1: '#1f6fd0', c2: '#a9d8f5' },
  { id: 'clear-night', name: '星夜', c1: '#070b23', c2: '#3d4a86' },
  { id: 'cloudy', name: '阴云', c1: '#3b4a5e', c2: '#a8b7c6' },
  { id: 'rain', name: '雨幕', c1: '#16303f', c2: '#4d7185' },
  { id: 'thunder', name: '雷暴', c1: '#14122b', c2: '#4a3a6b' },
  { id: 'snow', name: '雪境', c1: '#a7bdd6', c2: '#f4f9ff' },
  { id: 'fog', name: '晨雾', c1: '#7b8899', c2: '#d9e0e7' },
  { id: 'aurora', name: '极光', c1: '#04222b', c2: '#2f8f7c' },
  { id: 'sunset', name: '落日', c1: '#3a1636', c2: '#e98a5c' },
  { id: 'deepsea', name: '深海', c1: '#061726', c2: '#1c6a80' },
];

const WX = {
  0: ['晴', 'sun'], 1: ['晴间多云', 'sun-cloud'], 2: ['多云', 'cloud-sun'], 3: ['阴', 'cloud'],
  45: ['雾', 'fog'], 48: ['霜雾', 'fog'],
  51: ['小毛雨', 'drizzle'], 53: ['毛毛雨', 'drizzle'], 55: ['浓毛雨', 'drizzle'],
  56: ['冻毛雨', 'sleet'], 57: ['冻毛雨', 'sleet'],
  61: ['小雨', 'rain'], 63: ['中雨', 'rain'], 65: ['大雨', 'rain'],
  66: ['冻雨', 'sleet'], 67: ['强冻雨', 'sleet'],
  71: ['小雪', 'snow'], 73: ['中雪', 'snow'], 75: ['大雪', 'snow'], 77: ['米雪', 'snow'],
  80: ['小阵雨', 'rain'], 81: ['阵雨', 'rain'], 82: ['强阵雨', 'rain'],
  85: ['小阵雪', 'snow'], 86: ['强阵雪', 'snow'],
  95: ['雷阵雨', 'thunder'], 96: ['雷阵雨伴冰雹', 'thunder'], 99: ['强雷暴伴冰雹', 'thunder'],
};

const state = {
  cities: [],
  active: 0,
  unit: 'c',
  theme: 'auto',
  customAccent: '',
  source: 'auto',
  data: null,
  aqi: null,
  loading: false,
  updatedAt: 0,
  error: '',
};

/* 免注册数据源：全部无需密钥，可随时切换 */
const SOURCES = [
  { id: 'auto', name: '自动', tag: '推荐', sub: '国内城市先用中国天气网，失败或其他城市走 Open-Meteo' },
  { id: 'cn', name: '中国天气网', tag: '国内', sub: '国内站点实况 + 15 天预报 + 生活指数，含天气指数与感冒提示' },
  { id: 'open-meteo', name: 'Open-Meteo', tag: '全球', sub: '欧洲中期预报中心等开放模型，逐小时 + 逐日 + 空气质量' },
  { id: 'metno', name: '挪威气象局', tag: '官方', sub: 'MET Norway 官方接口，国家级数值预报，逐小时 + 逐日' },
];
const SRC_NAME = { auto: '自动', cn: '中国天气网', 'open-meteo': 'Open-Meteo', metno: '挪威气象局' };

/* ------------------------------------------------------------------ */
/* 工具                                                                */
/* ------------------------------------------------------------------ */
const $ = (sel, root) => (root || document).querySelector(sel);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rnd = (a, b) => a + Math.random() * (b - a);
/* 取整但保留 null（不同数据源字段丰富程度不一样，缺就显示 —，不要变成 0） */
const r0 = (v) => (v == null || isNaN(v) ? null : Math.round(v));

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    // 一次性迁移：旧版把「上海」作为内置默认城市，升级后换成新的默认城市
    if (s.v !== 2 && s.v !== STORE_VER && Array.isArray(s.cities) && s.cities.length === 1 && s.cities[0].name === LEGACY_DEFAULT) {
      s.cities = null; s.active = 0;
    }
    if (Array.isArray(s.cities) && s.cities.length) state.cities = s.cities.map(withCN);
    // 一次性迁移：老存档补齐赣州常驻标签（大余县外的市/区/邻县）
    if ((s.v || 0) < 4 && Array.isArray(state.cities) && state.cities.length) {
      DEFAULT_CITIES.forEach(dc => {
        if (state.cities.length >= 4) return;
        if (!state.cities.some(c => c.code === dc.code || c.name === dc.name)) state.cities.push(Object.assign({}, dc));
      });
    }
    if (s.active >= 0 && s.active < state.cities.length) state.active = s.active;
    if (s.unit === 'f' || s.unit === 'c') state.unit = s.unit;
    if (typeof s.theme === 'string') state.theme = s.theme;
    if (typeof s.customAccent === 'string' && /^#[0-9a-f]{6}$/i.test(s.customAccent)) state.customAccent = s.customAccent;
    if (typeof s.source === 'string' && SOURCES.some(x => x.id === s.source)) state.source = s.source;
  } catch (e) { /* ignore */ }
}
function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      v: STORE_VER, cities: state.cities, active: state.active, unit: state.unit,
      theme: state.theme, customAccent: state.customAccent, source: state.source,
    }));
  } catch (e) { /* ignore */ }
}

/* 按名称给已知城市补上中国天气网编码（老存档迁移用） */
function withCN(c) {
  if (!c || c.code) return c;
  const hit = CN_CITIES.find(x => x.name === c.name);
  return hit ? Object.assign({}, c, { code: hit.code }) : c;
}

function cityLabel(c) {
  const bits = [c.admin, c.country].filter(Boolean);
  return bits.join(' · ');
}

function fmtClock(iso) {
  if (!iso) return '--:--';
  return iso.slice(11, 16);
}
function hourLabel(iso, nowIso) {
  const h = Number(iso.slice(11, 13));
  if (nowIso && iso.slice(0, 13) === nowIso.slice(0, 13)) return '现在';
  return h + '时';
}
function weekday(isoDate, todayDate) {
  if (isoDate === todayDate) return '今天';
  const d = new Date(isoDate + 'T00:00:00');
  const tom = new Date(todayDate + 'T00:00:00');
  tom.setDate(tom.getDate() + 1);
  const tkey = tom.getFullYear() + '-' + String(tom.getMonth() + 1).padStart(2, '0') + '-' + String(tom.getDate()).padStart(2, '0');
  if (isoDate === tkey) return '明天';
  return '周' + '日一二三四五六'[d.getDay()];
}
function shortDate(isoDate) {
  return isoDate.slice(5).replace('-', '/');
}

function windName(deg) {
  const names = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
  return names[Math.round(((deg % 360) / 45)) % 8] + '风';
}

function aqiColor(v) {
  if (v == null) return 'rgba(255,255,255,.35)';
  if (v <= 50) return '#5ad1a0';
  if (v <= 100) return '#ffd166';
  if (v <= 150) return '#ffa057';
  if (v <= 200) return '#ff6b6b';
  if (v <= 300) return '#c86bff';
  return '#ff4d6d';
}
function aqiLevel(v) {
  if (v == null) return '暂无数据';
  if (v <= 50) return '优';
  if (v <= 100) return '良';
  if (v <= 150) return '轻度污染';
  if (v <= 200) return '中度污染';
  if (v <= 300) return '重度污染';
  return '严重污染';
}
function uvLevel(v) {
  if (v == null) return '—';
  if (v < 3) return '强度低';
  if (v < 6) return '中等';
  if (v < 8) return '较强';
  if (v < 11) return '很强';
  return '极强';
}

/* ------------------------------------------------------------------ */
/* 天气图标（内联 SVG）                                                */
/* ------------------------------------------------------------------ */
let gid = 0;
function icon(kind, isDay) {
  let k = kind;
  if (!isDay) k = ({ sun: 'moon', 'sun-cloud': 'cloud-moon', 'cloud-sun': 'cloud-moon' })[kind] || kind;
  const id = 'g' + (++gid);
  const defs = `
    <defs>
      <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff0b8"/><stop offset="1" stop-color="#ffb03a"/>
      </linearGradient>
      <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f2f6ff"/><stop offset="1" stop-color="#b9c8ef"/>
      </linearGradient>
      <linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity=".97"/>
        <stop offset="1" stop-color="#cfdcf0" stop-opacity=".92"/>
      </linearGradient>
      <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8fe0ff"/><stop offset="1" stop-color="#3aa8e0"/>
      </linearGradient>
    </defs>`;

  const sun = `<circle cx="32" cy="30" r="11.5" fill="url(#${id}s)"/>
    <g stroke="#ffd166" stroke-width="3.2" stroke-linecap="round" class="ico-rot" style="transform-origin:32px 30px">
      <line x1="32" y1="6" x2="32" y2="12.5"/><line x1="32" y1="47.5" x2="32" y2="54"/>
      <line x1="8" y1="30" x2="14.5" y2="30"/><line x1="49.5" y1="30" x2="56" y2="30"/>
      <line x1="15" y1="13" x2="19.6" y2="17.6"/><line x1="44.4" y1="42.4" x2="49" y2="47"/>
      <line x1="15" y1="47" x2="19.6" y2="42.4"/><line x1="44.4" y1="17.6" x2="49" y2="13"/>
    </g>`;
  const moon = `<path d="M41 9.5A22 22 0 1 0 54 45.2 17.2 17.2 0 0 1 41 9.5Z" fill="url(#${id}m)"/>
    <g fill="#ffffff" opacity=".85">
      <circle cx="14" cy="14" r="1.6"/><circle cx="23" cy="9" r="1.1"/>
      <circle cx="10" cy="27" r="1"/><circle cx="50" cy="10" r="1.3"/>
    </g>`;
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
      <path d="M17 40a9.5 9.5 0 0 1-.7-18.9A13.2 13.2 0 0 1 42 20.4 8.9 8.9 0 0 1 41 40Z"
        fill="url(#${id}c)"/></g>`;
  const mainCloud = cloud(4, 4, 1);
  const drops = (n, color) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = 16 + i * 11;
      s += `<line class="ico-drop" style="animation-delay:${(i * .28).toFixed(2)}s" x1="${x}" y1="44" x2="${x - 2}" y2="52"
        stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>`;
    }
    return s;
  };
  const flakes = (n) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = 17 + i * 11;
      s += `<g class="ico-flake" style="animation-delay:${(i * .55).toFixed(2)}s;transform-origin:${x}px 48px">
        <circle cx="${x}" cy="48" r="2.4" fill="#ffffff"/></g>`;
    }
    return s;
  };

  let body = '';
  switch (k) {
    case 'sun': body = sun; break;
    case 'moon': body = moon; break;
    case 'cloud': body = mainCloud; break;
    case 'sun-cloud':
      body = `<g transform="translate(-2 -4) scale(.72)" style="transform-origin:32px 30px">${sun}</g>
        <g transform="translate(2 8) scale(.86)">${mainCloud}</g>`; break;
    case 'cloud-sun':
      body = `<g transform="translate(-1 -3) scale(.66)">${sun}</g>` + mainCloud; break;
    case 'cloud-moon':
      body = `<g transform="translate(-2 -3) scale(.62)">${moon}</g>` + mainCloud; break;
    case 'rain': body = mainCloud + drops(3, `url(#${id}r)`); break;
    case 'drizzle':
      body = mainCloud + `<g fill="#9fe4ff"><circle class="ico-drop" cx="18" cy="45" r="2.2"/>
        <circle class="ico-drop" style="animation-delay:.35s" cx="29" cy="45" r="2.2"/>
        <circle class="ico-drop" style="animation-delay:.7s" cx="40" cy="45" r="2.2"/></g>`; break;
    case 'snow': body = mainCloud + flakes(3); break;
    case 'sleet':
      body = mainCloud + drops(2, `url(#${id}r)`) +
        `<circle cx="38" cy="48" r="2.4" fill="#ffffff"/>`; break;
    case 'thunder':
      body = mainCloud + `<path class="ico-bolt" d="M33 40l-9 14h6.4l-2.2 9 10.8-13.6h-6.6z" fill="#ffd166"
        stroke="#ffb03a" stroke-width="1" stroke-linejoin="round"/>`; break;
    case 'fog':
      body = `<g opacity=".95">
        <path d="M17 22a9 9 0 0 1 .7-8.9A12 12 0 0 1 40 15a8 8 0 0 1 1 7Z" fill="url(#${id}c)" opacity=".55"/>
        <g stroke="#ffffff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".9">
          <line class="ico-float" x1="12" y1="30" x2="50" y2="30"/>
          <line class="ico-float" style="animation-delay:.6s" x1="17" y1="40" x2="55" y2="40"/>
          <line class="ico-float" style="animation-delay:1.2s" x1="10" y1="50" x2="44" y2="50"/>
        </g></g>`; break;
    default: body = mainCloud;
  }
  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${defs}${body}</svg>`;
}

const MK = {
  feel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4.5 4.5 0 1 1-4 0Z"/></svg>',
  hum: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11Z"/></svg>',
  wind: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 15h14a3 3 0 1 1-3 3"/><path d="M3 11.5h7"/></svg>',
  press: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M12 12l4-3"/></svg>',
  vis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.6"/></svg>',
  uv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19"/></svg>',
  dew: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v9"/><path d="M8.5 9.5 12 4l3.5 5.5"/><path d="M5 17.5c2 1.6 4.2 2 7 2s5-.4 7-2"/></svg>',
  rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 15a4.5 4.5 0 0 1 .4-9 6.5 6.5 0 0 1 12 1.4A3.8 3.8 0 0 1 18.6 15H7Z"/><path d="M9 18.5 8 21M13 18.5 12 21M17 18.5 16 21"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 18a5 5 0 0 1 .5-10A7 7 0 0 1 20 9.6 4.2 4.2 0 0 1 19 18H7Z"/></svg>',
};

/* ------------------------------------------------------------------ */
/* 数据抓取                                                            */
/* ------------------------------------------------------------------ */

/* 中文天气现象 → WMO 天气代码（用于图标与主题） */
function cnTypeToCode(type) {
  const t = String(type || '');
  if (/雷/.test(t)) return 95;
  if (t.indexOf('晴间多云') >= 0) return 1;
  if (/大雨|暴雨/.test(t)) return 65;
  if (/中雨/.test(t)) return 63;
  if (/雨夹雪|冻雨/.test(t)) return 66;
  if (/阵雨|雨/.test(t)) return 61;
  if (/大雪|暴雪/.test(t)) return 75;
  if (/中雪/.test(t)) return 73;
  if (/阵雪|雪/.test(t)) return 71;
  if (/雾|霾|沙|尘/.test(t)) return 45;
  if (/阴/.test(t)) return 3;
  if (/多云/.test(t)) return 2;
  return 0;
}

/* 风向名 → 角度 */
function cnFxToDeg(fx) {
  const names = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
  const i = names.findIndex(n => String(fx || '').indexOf(n) === 0);
  return i < 0 ? 0 : i * 45;
}

function cnNum(v) {
  const m = String(v == null ? '' : v).match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}

function cnLevel(fx, fl) {
  const lv = String(fl || '').replace(/[^\d]/g, '');
  return { text: String(fx || '') + ' ' + String(fl || ''), level: lv ? lv + '级' : '', speed: CN_LEVEL_KMH[Number(lv)] || 0 };
}

function pad2(n) { return String(n).padStart(2, '0'); }

/* 中国天气网数据 → 与 Open-Meteo 对齐的内部结构 */
function normalizeCN(j) {
  const d = j.data || {};
  const info = j.cityInfo || {};
  const list = (Array.isArray(d.forecast) ? d.forecast : []).slice(0, 15);
  const now = new Date();
  const ymd = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
  const nowIso = ymd + 'T' + pad2(now.getHours()) + ':' + pad2(now.getMinutes());
  const today = list[0] || {};
  const wind = cnLevel(today.fx, today.fl);
  const hum = cnNum(d.shidu);
  const temp = cnNum(d.wendu);

  const daily = {
    time: [], weather_code: [], temperature_2m_max: [], temperature_2m_min: [],
    sunrise: [], sunset: [], uv_index_max: [], precipitation_sum: [],
    precipitation_probability_max: [], wind_speed_10m_max: [], aqi: [], type: [], notice: [],
  };
  list.forEach(f => {
    const date = f.ymd || '';
    daily.time.push(date);
    daily.weather_code.push(cnTypeToCode(f.type));
    daily.temperature_2m_max.push(cnNum(f.high));
    daily.temperature_2m_min.push(cnNum(f.low));
    daily.sunrise.push(date + 'T' + (f.sunrise || '06:30'));
    daily.sunset.push(date + 'T' + (f.sunset || '18:30'));
    daily.uv_index_max.push(null);
    daily.precipitation_sum.push(null);
    daily.precipitation_probability_max.push(null);
    daily.wind_speed_10m_max.push(CN_LEVEL_KMH[Number(String(f.fl || '').replace(/[^\d]/g, ''))] || 0);
    daily.aqi.push(cnNum(f.aqi));
    daily.type.push(f.type || '');
    daily.notice.push(f.notice || '');
  });

  const current = {
    time: nowIso,
    temperature_2m: temp == null ? (daily.temperature_2m_max[0] || 0) : temp,
    relative_humidity_2m: hum,
    apparent_temperature: null,
    is_day: now.getHours() >= 6 && now.getHours() < 18 ? 1 : 0,
    weather_code: daily.weather_code[0] == null ? 0 : daily.weather_code[0],
    cloud_cover: null,
    pressure_msl: null,
    wind_speed_10m: wind.speed,
    wind_direction_10m: cnFxToDeg(today.fx),
    wind_gusts_10m: null,
  };

  const air = {
    current: {
      us_aqi: daily.aqi[0] == null ? null : daily.aqi[0],
      pm2_5: cnNum(d.pm25),
      pm10: cnNum(d.pm10),
    },
  };

  return {
    weather: {
      current, daily, hourly: null,
      cn: {
        city: info.city || '',
        parent: info.parent || '',
        code: info.citykey || '',
        updateTime: info.updateTime || '',
        quality: d.quality || '',
        ganmao: d.ganmao || '',
        type: today.type || '',
        notice: today.notice || '',
        windText: wind.text,
        windDir: today.fx || '',
        windLevel: wind.level,
        today: daily,
      },
    },
    air,
  };
}

/* ---- 取数通道：桌面壳里走宿主代理（绕开 CORS、自带 UA），浏览器预览走 fetch ---- */
function hostObj(name) {
  const wv = window.chrome && window.chrome.webview && window.chrome.webview.hostObjects;
  return wv ? wv[name] : null;
}

async function httpText(url) {
  const net = hostObj('net');
  if (net) {
    let txt = '';
    try { txt = await net.Get(String(url)); } catch (e) { throw new Error('取数失败：' + ((e && e.message) || '宿主异常')); }
    const m = /^\s*\{\s*"__error"\s*:\s*"([^"]*)"/.exec(txt || '');
    if (m) throw new Error(m[1] || '网络异常');
    return txt;
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return await r.text();
}
async function httpJSON(url) {
  const txt = await httpText(url);
  try { return JSON.parse(txt); } catch (e) { throw new Error('返回格式异常'); }
}

async function fetchCN(code) {
  if (!code) throw new Error('这个城市没有中国天气网编码');
  const wv = hostObj('cnweather');
  let txt = '';
  if (wv) txt = await wv.Fetch(String(code));
  else txt = await httpText('http://t.weather.itboy.net/api/weather/city/' + code);
  let j = null;
  try { j = JSON.parse(txt); } catch (e) { throw new Error('中国天气网返回格式异常'); }
  if (!j || String(j.status) !== '200' || !j.data) throw new Error((j && j.message) || '中国天气网返回异常');
  const out = normalizeCN(j);
  out.src = 'cn';
  return out;
}

/* 主源：Open-Meteo（免密钥开放模型） */
async function fetchOpenMeteo(city) {
  if (city.lat == null || city.lon == null) throw new Error('这个城市缺少经纬度');
  const tu = state.unit === 'f' ? 'fahrenheit' : 'celsius';
  const p = new URLSearchParams({
    latitude: String(city.lat), longitude: String(city.lon),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
    hourly: 'temperature_2m,weather_code,precipitation_probability,precipitation,visibility,dew_point_2m,is_day',
    minutely_15: 'precipitation,precipitation_probability',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,apparent_temperature_max,apparent_temperature_min,wind_gusts_10m_max,precipitation_hours,sunshine_duration,daylight_duration',
    timezone: 'auto', forecast_days: '10', forecast_minutely_15: '8', wind_speed_unit: 'kmh', temperature_unit: tu,
  });
  const w = await httpJSON('https://api.open-meteo.com/v1/forecast?' + p.toString());
  const air = await fetchAir(city);
  return { weather: w, air, src: 'open-meteo' };
}

/* 空气质量：统一用 Open-Meteo 的免密钥接口，谁做天气主源都能带上 */
async function fetchAir(city) {
  if (city.lat == null || city.lon == null) return null;
  const aq = new URLSearchParams({
    latitude: String(city.lat), longitude: String(city.lon),
    current: 'european_aqi,us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide', timezone: 'auto',
  });
  try { return await httpJSON('https://air-quality-api.open-meteo.com/v1/air-quality?' + aq.toString()); } catch (e) { return null; }
}

/* 补充包：主源不是 Open-Meteo 时，用它补齐未来 2 小时降水 / 日照·白昼 / 体感极值 / 阵风 / 降水小时数 */
async function fetchExtras(city) {
  if (city.lat == null || city.lon == null) return null;
  const tu = state.unit === 'f' ? 'fahrenheit' : 'celsius';
  const p = new URLSearchParams({
    latitude: String(city.lat), longitude: String(city.lon),
    minutely_15: 'precipitation,precipitation_probability',
    daily: 'apparent_temperature_max,apparent_temperature_min,wind_gusts_10m_max,precipitation_hours,sunshine_duration,daylight_duration,precipitation_sum,precipitation_probability_max',
    timezone: 'auto', forecast_days: '15', forecast_minutely_15: '8',
    wind_speed_unit: 'kmh', temperature_unit: tu,
  });
  try { return await httpJSON('https://api.open-meteo.com/v1/forecast?' + p.toString()); } catch (e) { return null; }
}

const EXTRA_DAILY = ['apparent_temperature_max', 'apparent_temperature_min', 'wind_gusts_10m_max',
  'precipitation_hours', 'sunshine_duration', 'daylight_duration', 'precipitation_sum', 'precipitation_probability_max'];

async function withExtras(out, city) {
  if (!out || !out.weather) return out;
  const w = out.weather;
  const d = w.daily;
  const needMinute = !w.minutely_15 || !w.minutely_15.precipitation;
  const needDaily = !!d && d.time && d.sunshine_duration == null;
  const needAir = !out.air || !out.air.current || out.air.current.ozone == null;
  if (!needMinute && !needDaily && !needAir) return out;
  const [ex, air] = await Promise.all([
    needMinute || needDaily ? fetchExtras(city) : Promise.resolve(null),
    needAir ? fetchAir(city) : Promise.resolve(null),
  ]);
  if (air && air.current) out.air = air;
  if (ex) {
    if (needMinute && ex.minutely_15) w.minutely_15 = ex.minutely_15;
    if (needDaily && ex.daily && Array.isArray(ex.daily.time)) {
      const idx = {};
      ex.daily.time.forEach((t, i) => { idx[t] = i; });
      EXTRA_DAILY.forEach((k) => {
        if (d[k] != null && d[k].some((v) => v != null)) return;
        if (!Array.isArray(ex.daily[k])) return;
        d[k] = d.time.map((t) => (idx[t] == null ? null : ex.daily[k][idx[t]]));
      });
      out.extras = true;
    }
  }
  return out;
}

/* 备选主源：挪威气象局 MET Norway（官方接口，免注册） */
const METNO_SYM = {
  clearsky: 0, fair: 1, partlycloudy: 2, cloudy: 3, fog: 45,
  lightrain: 61, rain: 63, heavyrain: 65,
  lightrainshowers: 80, rainshowers: 81, heavyrainshowers: 82,
  lightsleet: 66, sleet: 66, heavysleet: 67,
  lightsnow: 71, snow: 73, heavysnow: 75,
  lightsnowshowers: 85, snowshowers: 86, heavysnowshowers: 86,
  lightrainandthunder: 95, rainandthunder: 95, heavyrainandthunder: 95,
  sleetandthunder: 96, snowandthunder: 95, rainshowersandthunder: 95,
  heavyrainshowersandthunder: 95, snowshowersandthunder: 95,
  partlycloudyandthunder: 95, cloudyandthunder: 95, fairandthunder: 95,
};
function mnCode(sym) {
  const k = String(sym || '').replace(/_(day|night|polartwilight)$/, '');
  return METNO_SYM[k] == null ? 3 : METNO_SYM[k];
}
function tzOffset(lon) { return Math.round((Number(lon) || 0) / 15); }
function localISO(d, off) {
  const t = new Date(d.getTime() + off * 3600e3);
  return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate()) +
    'T' + pad2(t.getUTCHours()) + ':' + pad2(t.getUTCMinutes());
}
/* 日出日落（NOAA 简化算法，误差 ±2 分钟） */
function sunTimes(ymd, lat, lon, off) {
  const y = Number(ymd.slice(0, 4)), m = Number(ymd.slice(5, 7)), d = Number(ymd.slice(8, 10));
  const N = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5);
  const rad = Math.PI / 180;
  const decl = -23.44 * rad * Math.cos(2 * Math.PI * (N + 10) / 365);
  const B = 2 * Math.PI * (N - 81) / 365;
  const eot = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60;
  const latR = lat * rad;
  const cosH = (Math.cos(90.833 * rad) - Math.sin(latR) * Math.sin(decl)) / (Math.cos(latR) * Math.cos(decl));
  if (!(cosH > -1 && cosH < 1)) return { rise: null, set: null };
  const H = Math.acos(cosH) / rad;
  const noon = 12 - lon / 15 - eot + off;
  const fmt = (h) => {
    let v = ((h % 24) + 24) % 24;
    let hh = Math.floor(v);
    let mm = Math.round((v - hh) * 60);
    if (mm === 60) { hh = (hh + 1) % 24; mm = 0; }
    return pad2(hh) + ':' + pad2(mm);
  };
  return { rise: fmt(noon - H / 15), set: fmt(noon + H / 15) };
}

async function fetchMetNo(city) {
  if (city.lat == null || city.lon == null) throw new Error('这个城市缺少经纬度');
  const url = 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=' +
    Number(city.lat).toFixed(4) + '&lon=' + Number(city.lon).toFixed(4);
  const j = await httpJSON(url);
  const ts = (j && j.properties && j.properties.timeseries) || [];
  if (!ts.length) throw new Error('挪威气象局没有返回数据');

  const off = tzOffset(city.lon);
  const toU = state.unit === 'f' ? (v) => (v == null ? null : v * 9 / 5 + 32) : (v) => v;

  const hourly = {
    time: [], temperature_2m: [], weather_code: [], precipitation_probability: [],
    precipitation: [], visibility: [], dew_point_2m: [], is_day: [],
  };
  const dailyMap = new Map();

  ts.forEach((e) => {
    const when = new Date(e.time);
    if (isNaN(when.getTime())) return;
    const iso = localISO(when, off);
    const ymd = iso.slice(0, 10);
    const det = (e.data && e.data.instant && e.data.instant.details) || {};
    const n1 = e.data && e.data.next_1_hours;
    const n6 = e.data && e.data.next_6_hours;
    const sym = (n1 && n1.summary && n1.summary.symbol_code) || (n6 && n6.summary && n6.summary.symbol_code) || '';
    const prep = n1 && n1.details ? (n1.details.precipitation_amount || 0)
      : (n6 && n6.details ? (n6.details.precipitation_amount || 0) : 0);

    if (n1 && hourly.time.length < 30) {
      hourly.time.push(iso);
      hourly.temperature_2m.push(toU(det.air_temperature));
      hourly.weather_code.push(mnCode(sym));
      hourly.precipitation_probability.push(null);
      hourly.precipitation.push(prep);
      hourly.visibility.push(null);
      hourly.dew_point_2m.push(null);
      hourly.is_day.push(iso.slice(11, 13) >= '06' && iso.slice(11, 13) < '18' ? 1 : 0);
    }

    const acc = dailyMap.get(ymd) || { min: Infinity, max: -Infinity, syms: {}, noon: '', prep: 0, wind: 0 };
    const tv = det.air_temperature;
    if (tv != null) { acc.min = Math.min(acc.min, tv); acc.max = Math.max(acc.max, tv); }
    if (sym) acc.syms[sym] = (acc.syms[sym] || 0) + 1;
    if (iso.slice(11, 13) === '12') acc.noon = sym;
    acc.prep += prep;
    if (det.wind_speed != null) acc.wind = Math.max(acc.wind, det.wind_speed * 3.6);
    dailyMap.set(ymd, acc);
  });

  const dates = Array.from(dailyMap.keys()).sort().slice(0, 10);
  const daily = {
    time: [], weather_code: [], temperature_2m_max: [], temperature_2m_min: [],
    sunrise: [], sunset: [], uv_index_max: [], precipitation_sum: [],
    precipitation_probability_max: [], wind_speed_10m_max: [],
  };
  dates.forEach((dt) => {
    const acc = dailyMap.get(dt);
    let sym = acc.noon;
    if (!sym) {
      let best = -1;
      Object.keys(acc.syms).forEach((k) => { if (acc.syms[k] > best) { best = acc.syms[k]; sym = k; } });
    }
    const st = sunTimes(dt, Number(city.lat), Number(city.lon), off);
    daily.time.push(dt);
    daily.weather_code.push(mnCode(sym));
    daily.temperature_2m_max.push(toU(acc.max === -Infinity ? null : acc.max));
    daily.temperature_2m_min.push(toU(acc.min === Infinity ? null : acc.min));
    daily.sunrise.push(st.rise ? dt + 'T' + st.rise : null);
    daily.sunset.push(st.set ? dt + 'T' + st.set : null);
    daily.uv_index_max.push(null);
    daily.precipitation_sum.push(Number((acc.prep || 0).toFixed(1)));
    daily.precipitation_probability_max.push(null);
    daily.wind_speed_10m_max.push(Number((acc.wind || 0).toFixed(1)));
  });

  const firstDet = (ts[0].data.instant.details) || {};
  const nowIso = localISO(new Date(), off);
  const todaySun = sunTimes(nowIso.slice(0, 10), Number(city.lat), Number(city.lon), off);
  const hhmm = nowIso.slice(11, 16);
  const isDay = !(todaySun.rise && todaySun.set) ? 1
    : (hhmm >= todaySun.rise && hhmm < todaySun.set ? 1 : 0);
  const temp = toU(firstDet.air_temperature);

  const current = {
    time: nowIso,
    temperature_2m: temp == null ? daily.temperature_2m_max[0] : temp,
    relative_humidity_2m: firstDet.relative_humidity == null ? null : firstDet.relative_humidity,
    apparent_temperature: temp,
    is_day: isDay,
    weather_code: hourly.weather_code[0] == null ? daily.weather_code[0] : hourly.weather_code[0],
    cloud_cover: firstDet.cloud_area_fraction == null ? null : firstDet.cloud_area_fraction,
    pressure_msl: firstDet.air_pressure_at_sea_level == null ? null : firstDet.air_pressure_at_sea_level,
    wind_speed_10m: firstDet.wind_speed == null ? null : firstDet.wind_speed * 3.6,
    wind_direction_10m: firstDet.wind_from_direction == null ? 0 : firstDet.wind_from_direction,
    wind_gusts_10m: null,
  };
  // 补上缺失的极值，避免界面上出现 NaN
  if (daily.temperature_2m_max[0] == null) daily.temperature_2m_max[0] = current.temperature_2m;
  if (daily.temperature_2m_min[0] == null) daily.temperature_2m_min[0] = current.temperature_2m;

  const air = await fetchAir(city);
  return {
    weather: { current, daily, hourly, cn: null },
    air,
    src: 'metno',
  };
}

async function fetchAll(city) {
  if (!city) throw new Error('没有选中的城市');
  const want = state.source || 'auto';

  if (want === 'cn') return await withExtras(await fetchCN(city.code), city);
  if (want === 'open-meteo') return await fetchOpenMeteo(city);
  if (want === 'metno') {
    try {
      return await withExtras(await fetchMetNo(city), city);
    } catch (e) {
      if (!city.lat || !city.lon) throw e;
      const out = await fetchOpenMeteo(city);
      out.fellBack = '挪威气象局不可用，已回落 Open-Meteo';
      return out;
    }
  }

  // 自动：国内城市优先中国天气网，失败或境外城市走 Open-Meteo
  if (city.code) {
    try {
      return await withExtras(await fetchCN(city.code), city);
    } catch (e) {
      if (!city.lat || !city.lon) throw e;
    }
  }
  try {
    return await fetchOpenMeteo(city);
  } catch (e) {
    if (!city.code) throw e;
    const out = await withExtras(await fetchCN(city.code), city);
    out.fellBack = 'Open-Meteo 不可用，已回落中国天气网';
    return out;
  }
}

/* ------------------------------------------------------------------ */
/* 背景动效                                                            */
/* ------------------------------------------------------------------ */
const fx = {
  canvas: null, ctx: null, w: 0, h: 0, dpr: 1,
  scene: 'clear-day', items: [], splashes: [], surfaces: [], raf: 0, t: 0, flash: 0, rainLv: 3, snowLv: 2,
  flows: [], foam: [], ripples: [], waterFill: 0, drain: false, drainBtn: null,
  film: [], drips: [], bubbles: [],
  snowFill: 0, caps: [], puffs: [], snowPreset: null, snowLast: 0,
  snowPhase: 'pile', snowHold: 0, snowMelt: 0,

  mount() {
    if (this.canvas) return;
    const c = document.createElement('canvas');
    c.id = 'fx';
    /* 关键：canvas 有 width/height 属性后会按像素尺寸撑开布局，必须把 CSS 尺寸钉成视口大小 */
    c.style.width = '100%';
    c.style.height = '100%';
    document.body.appendChild(c);
    this.canvas = c;
    this.ctx = c.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.build();
    this.layer();
    this.loop();
    this.mountDrain();
  },
  /* 窗沿放水口：用户可以自己开/关，开时积水排空 */
  mountDrain() {
    if (this.drainBtn) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'drainctl';
    b.title = '开 / 关 窗沿放水口';
    b.innerHTML = '<span class="dot"></span><span class="lab">放水口</span><span class="st">关</span>';
    b.addEventListener('click', () => this.setDrain(!this.drain));
    document.body.appendChild(b);
    this.drainBtn = b;
    try { this.drain = localStorage.getItem('weather.app.drain') === '1'; } catch (e) { this.drain = false; }
    const u = new URLSearchParams(location.search);
    if (u.get('drain') === '1') this.drain = true;          /* 调试：?drain=1 直接放开 */
    const f0 = u.get('fill');                               /* 调试：?fill=0.6 预设水位 */
    if (f0 != null) {
      this.fillPreset = clamp(+f0 || 0, 0, 1);
      this.waterFill = this.fillPreset;
    }
    const sf0 = u.get('snowfill');                          /* 调试：?snowfill=0.6 预设积雪厚度 */
    if (sf0 != null) {
      this.snowPreset = clamp(+sf0 || 0, 0, 1);
      this.snowFill = this.snowPreset;
    }
    const sm0 = u.get('snowmelt');                          /* 调试：?snowmelt=1 直接看化雪的样子 */
    if (sm0 != null) this.snowMelt = clamp(+sm0 || 0, 0, 1);
    if (u.get('snowtrace') === '1') this.trace = true;      /* 调试：?snowtrace=1 把积雪阶段写进窗口标题 */
    if (u.get('snowfast') === '1') this.snowFast = 20;     /* 调试：?snowfast=1 积雪/化雪提速 20 倍 */
    this.syncDrain();
  },
  setDrain(on) {
    this.drain = !!on;
    try { localStorage.setItem('weather.app.drain', this.drain ? '1' : '0'); } catch (e) { void e; }
    this.syncDrain();
  },
  syncDrain() {
    const b = this.drainBtn;
    if (!b) return;
    b.classList.toggle('on', this.drain);
    const st = b.querySelector('.st');
    if (st) st.textContent = this.drain ? '开' : '关';
  },
  resize() {
    if (!this.canvas) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth; this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.collectSurfaces();
  },
  /* 卡片上沿 = 雨点溅开的"台面"，让雨溅散落在屏幕上而不是只堆在底边 */
  collectSurfaces() {
    this.surfaces = [];
    document.querySelectorAll('.card').forEach(el => {
      const b = el.getBoundingClientRect();
      if (b.width > 60 && b.height > 40) {
        this.surfaces.push({ l: b.left + 3, r: b.right - 3, y: b.top, b: b.bottom });
      }
    });
    if (this.caps.length !== this.surfaces.length) {
      const keep = this.caps;
      this.caps = this.surfaces.map((s, i) => ({ h: keep[i] ? keep[i].h : 0, n: rnd(0, 6.28) }));
    }
  },
  set(scene, lv, slv) {
    if (lv) this.rainLv = clamp(Math.round(lv), 1, 4);
    if (slv) this.snowLv = clamp(Math.round(slv), 1, 4);
    if (this.scene === scene) return;
    this.scene = scene;
    this.build();
    this.layer();
  },
  /* 雨/雷雨/雪要盖在卡片之上：雨是雨幕，雪要能把卡片埋起来 */
  layer() {
    if (!this.canvas) return;
    const above = this.scene === 'rain' || this.scene === 'thunder' || this.scene === 'snow';
    this.canvas.style.zIndex = above ? '4' : '-1';
    /* 放水口只属于雨天 */
    const wet = this.scene === 'rain' || this.scene === 'thunder';
    if (this.drainBtn) this.drainBtn.style.display = wet ? 'flex' : 'none';
  },
  build() {
    const s = this.scene, n = {};
    this.items = [];
    if (s === 'clear-night') {
      for (let i = 0; i < 110; i++) {
        this.items.push({ k: 'star', x: rnd(0, this.w), y: rnd(0, this.h * .78), r: rnd(.6, 1.8), p: rnd(0, 6.28), sp: rnd(.6, 2.2) });
      }
    } else if (s === 'clear-day') {
      for (let i = 0; i < 5; i++) this.items.push({ k: 'glow', x: this.w * .82, y: this.h * .1, r: rnd(120, 190), p: rnd(0, 6.28) });
    } else if (s === 'cloudy' || s === 'fog') {
      const cnt = s === 'fog' ? 6 : 8;
      for (let i = 0; i < cnt; i++) {
        this.items.push({
          k: s === 'fog' ? 'band' : 'cloud',
          x: rnd(-.2, 1) * this.w, y: rnd(.05, .85) * this.h,
          r: rnd(60, 150), sp: rnd(4, 14) * (Math.random() > .5 ? 1 : -1), a: rnd(.06, .16),
        });
      }
    } else if (s === 'rain' || s === 'thunder') {
      this.splashes = [];
      this.waterFill = this.fillPreset != null ? this.fillPreset : 0;   /* 每次进雨天，积水从空开始慢慢涨 */
      /* 四档雨强：0–109 小雨 / 110–219 中雨 / 220–329 大雨 / 330–419 暴雨 */
      const bands = [
        { n: 110, l: [10, 20], sp: [460, 720], a: [.12, .28] },
        { n: 110, l: [14, 28], sp: [600, 950], a: [.16, .36] },
        { n: 110, l: [18, 36], sp: [780, 1200], a: [.2, .44] },
        { n: 90, l: [24, 46], sp: [950, 1450], a: [.24, .5] },
      ];
      for (const b of bands) {
        for (let i = 0; i < b.n; i++) {
          this.items.push({
            k: 'drop', x: rnd(-40, this.w + 40), y: rnd(-this.h * .5, this.h),
            l: rnd(b.l[0], b.l[1]), sp: rnd(b.sp[0], b.sp[1]), a: rnd(b.a[0], b.a[1]),
          });
        }
      }
      this.initWater();
    } else if (s === 'snow') {
      this.snowFill = this.snowPreset != null ? this.snowPreset : 0;   /* 每次进雪天，积雪从薄开始堆 */
      this.puffs = [];
      this.snowLast = 0;
      this.snowPhase = 'pile';
      this.snowHold = 0;
      this.snowMelt = 0;
      this.caps = this.surfaces.map((s, i) => ({ h: this.caps[i] ? this.caps[i].h : 0, n: rnd(0, 6.28) }));
      /* 四档雪量：1 小雪 / 2 中雪 / 3 大雪 / 4 暴雪，雪片数量、大小、速度都跟着变 */
      const SL = [
        { n: 55, r: [1.1, 2.4], sp: [14, 32], a: [.35, .7] },
        { n: 100, r: [1.3, 3.0], sp: [20, 46], a: [.4, .8] },
        { n: 165, r: [1.6, 3.8], sp: [26, 62], a: [.45, .88] },
        { n: 240, r: [1.8, 4.6], sp: [34, 82], a: [.5, .95] },
      ][clamp(this.snowLv, 1, 4) - 1];
      for (let i = 0; i < SL.n; i++) {
        this.items.push({
          k: 'flake', x: rnd(0, this.w), y: rnd(0, this.h),
          r: rnd(SL.r[0], SL.r[1]), sp: rnd(SL.sp[0], SL.sp[1]),
          p: rnd(0, 6.28), a: rnd(SL.a[0], SL.a[1]),
          sw: rnd(.5, 1.7),                                    /* 横向飘摆幅度 */
        });
      }
    }
    void n;
  },
  /* 窗沿积水：水面随雨强升高，水面有波峰、水里有流动高光、水上漂泡沫 */
  initWater() {
    this.flows = [];
    for (let i = 0; i < 34; i++) {
      this.flows.push({
        x: rnd(0, this.w), d: rnd(.05, .95), len: rnd(24, 120),
        sp: rnd(18, 66) * (Math.random() > .25 ? 1 : -1), a: rnd(.09, .28), w: rnd(.8, 2.2),
      });
    }
    this.foam = [];
    for (let i = 0; i < 40; i++) {
      this.foam.push({ x: rnd(0, this.w), d: rnd(-.3, .14), r: rnd(.3, 1.15), sp: rnd(5, 34), p: rnd(0, 6.28), a: rnd(.12, .4) });
    }
    this.ripples = [];
    this.film = [];
    this.drips = [];
    this.bubbles = [];
    for (let i = 0; i < 46; i++) {
      this.bubbles.push({
        x: rnd(0, this.w), y: rnd(this.h * .25, this.h),
        r: rnd(.8, 2.4), sp: rnd(8, 26), a: rnd(.18, .5), p: rnd(0, 6.28),
      });
    }
  },
  /* ---------------- 积雪：底面积雪一路堆到埋住整屏，卡片上沿也积雪 ---------------- */
  snowH() { return this.snowFill * (this.h + 24); },
  /* 雪面不像水面那样有规则波形：大起伏 + 碎小起伏 + 落雪压出的雪包，边缘是钝的 */
  snowTopY(x) {
    const sh = this.snowH();
    if (sh < .6) return this.h + 6;
    const k = .45 + .8 * this.snowFill;
    let y = this.h + 6 - sh
      + Math.sin(x * .0121 + 1.1 + this.t * .1) * 8.4 * k
      + Math.sin(x * .0053 - .6 + this.t * .06) * 13 * k
      + Math.sin(x * .043 + 2.4) * 3.2 * k
      + Math.sin(x * .096 - this.t * .14) * 1.5 * k;
    for (const p of this.puffs) {
      const d = (x - p.x) / p.r;
      if (d > -2.4 && d < 2.4) y -= p.h * Math.exp(-d * d);
    }
    return y;
  },
  /* 雪体：近白偏冷的雪面 + 松软的雪包顶边 + 雪垄明暗 + 雪面下的冷影 + 面上的雪粒；化雪时整体发灰发湿 */
  drawSnow(ctx) {
    if (this.snowFill < .006) return;
    const sh = this.snowH(), al = Math.min(1, this.snowFill * 3.6), top = this.h - sh;
    const wet = clamp(this.snowMelt || 0, 0, 1);
    const C = (r, g, b) => {
      const t = .5 * wet;
      return [Math.round(r * (1 - t) + 148 * t), Math.round(g * (1 - t) + 173 * t), Math.round(b * (1 - t) + 198 * t)];
    };
    const RGBA = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(-4, this.h + 8);
    for (let x = -4; x <= this.w + 12; x += 5) ctx.lineTo(x, this.snowTopY(x));
    ctx.lineTo(this.w + 12, this.h + 8);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, top - 8, 0, this.h);
    g.addColorStop(0, RGBA(C(255, 255, 255), .97 * al - .1 * wet * al));
    g.addColorStop(.045, RGBA(C(250, 253, 255), .94 * al - .08 * wet * al));
    /* 积雪靠雪面这一层最实，越往下越透，卡片像被雪一点点吃掉，而不是糊上一层雾 */
    g.addColorStop(.13, RGBA(C(230, 241, 251), .82 * al));
    g.addColorStop(.5, RGBA(C(203, 222, 242), .72 * al));
    g.addColorStop(.85, RGBA(C(177, 200, 223), .7 * al));
    g.addColorStop(1, RGBA(C(159, 184, 209), .72 * al));
    ctx.fillStyle = g;
    ctx.fill();

    /* 雪堆的体积：雪垄（暗面 + 迎光面），让雪不是一块白板 */
    ctx.save();
    ctx.clip();
    const span = Math.max(40, sh - 6);
    for (let i = 0; i < 16; i++) {
      const bx = ((i * 173 + 70) % (this.w + 200)) - 100;
      const by = this.snowTopY(bx) + 12 + ((i * 97) % span);
      const bw = 76 + (i % 5) * 34, bh = 13 + (i % 4) * 9;
      const dg = ctx.createRadialGradient(bx, by, 0, bx, by, bw * .5);
      dg.addColorStop(0, 'rgba(150,180,208,' + (.11 * al).toFixed(3) + ')');
      dg.addColorStop(1, 'rgba(150,180,208,0)');
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.ellipse(bx, by, bw * .5, bh * .5, 0, 0, 6.284); ctx.fill();
      /* 迎光面：阴影上方偏白，雪垄才有起伏感 */
      const hg = ctx.createRadialGradient(bx - bw * .1, by - bh * .55, 0, bx - bw * .1, by - bh * .55, bw * .24);
      hg.addColorStop(0, 'rgba(255,255,255,' + (.3 * al).toFixed(3) + ')');
      hg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.ellipse(bx - bw * .1, by - bh * .55, bw * .24, bh * .22, 0, 0, 6.284); ctx.fill();
    }
    /* 风压出的浅雪纹：横向几道长条，越深越淡 */
    ctx.lineWidth = 9;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = 'rgba(158,186,212,' + (.1 * al * (1 - i * .25)).toFixed(3) + ')';
      ctx.beginPath();
      for (let x = -4; x <= this.w + 8; x += 8) {
        const y = this.snowTopY(x) + 30 + i * (span / 3.4) + Math.sin(x * .017 + i * 2.1) * 5;
        if (x === -4) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    /* 松软顶边：沿雪面一串高矮不一的雪包（新雪表面的钝边）；化雪时雪包塌软、变灰 */
    ctx.fillStyle = RGBA(C(255, 255, 255), (.97 - .14 * wet) * al);
    for (let x = -4; x <= this.w + 12; x += 7) {
      const y = this.snowTopY(x);
      const r = (2.4 + ((Math.sin(x * 1.7 + 2) + 1) * 2.6)) * (1 + .35 * wet);
      ctx.beginPath(); ctx.arc(x, y + 1.4 + 1.2 * wet, r, Math.PI, 0, true); ctx.fill();
    }
    /* 雪面下的冷影：贴着雪面几像素，让雪堆"立"起来 */
    ctx.strokeStyle = 'rgba(146,176,204,' + (.16 * al).toFixed(3) + ')';
    ctx.lineWidth = 9;
    ctx.beginPath();
    for (let x = -4; x <= this.w + 8; x += 8) {
      const y = this.snowTopY(x) + 6;
      if (x === -4) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(146,176,204,' + (.3 * al).toFixed(3) + ')';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let x = -4; x <= this.w + 8; x += 8) {
      const y = this.snowTopY(x) + 2.4;
      if (x === -4) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    /* 雪粒：面上的小白点与浅灰暗点混着，才不像一张白纸 */
    for (let i = 0; i < 190; i++) {
      const x = ((i * 137.5) % (this.w + 40)) - 20;
      const y = this.snowTopY(x) + 4 + ((i * 47) % Math.max(14, sh - 4));
      if (y > this.h - 2) continue;
      const r = .45 + ((i * 7) % 10) / 11;
      const light = i % 3 !== 0;
      ctx.fillStyle = light
        ? 'rgba(255,255,255,' + ((.55 + r * .2) * al).toFixed(3) + ')'
        : 'rgba(150,180,208,' + (.14 * al).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.284); ctx.fill();
    }
    /* 化雪时雪面往下淌的水渍：几道淡蓝的湿痕，雪体也整体发灰 */
    if (wet > .05) {
      for (let i = 0; i < 9; i++) {
        const x = ((i * 163 + 40) % (this.w + 60)) - 30;
        const y0 = this.snowTopY(x) + 3;
        const len = 18 + ((i * 37) % 34);
        const gd = ctx.createLinearGradient(0, y0, 0, y0 + len);
        gd.addColorStop(0, 'rgba(126,163,196,' + (.26 * wet).toFixed(3) + ')');
        gd.addColorStop(1, 'rgba(126,163,196,0)');
        ctx.strokeStyle = gd;
        ctx.lineWidth = 1 + (i % 3) * .7;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x + Math.sin(i * 2.3) * 2, y0 + len);
        ctx.stroke();
      }
      /* 雪面被水浸亮的一条镜面高光 */
      ctx.strokeStyle = 'rgba(255,255,255,' + (.5 * wet * al).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = -4; x <= this.w + 8; x += 8) {
        const y = this.snowTopY(x) + 1.1;
        if (x === -4) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  },
  /* 卡片上沿积雪：雪越堆越厚，最厚 15px，边缘是圆乎乎的雪盖；卡片被雪埋掉后雪盖不再单独画 */
  drawCaps(ctx, dt) {
    this.surfaces.forEach((s, i) => {
      const c = this.caps[i];
      if (!c) return;
      if (this.snowH() > .6 && s.y > this.snowTopY((s.l + s.r) * .5) + 2) return;
      /* 雪盖厚度跟着积雪走，化雪时一起变薄 */
      const target = Math.min(16, Math.max(0, -3 + this.snowFill * 24));
      c.h += (target - c.h) * Math.min(1, dt * .8);
      if (c.h < .7) return;
      const al = Math.min(1, .35 + this.snowFill * 2.2);
      const wetC = clamp(this.snowMelt || 0, 0, 1);
      const rr0 = Math.round(255 - 46 * wetC), gg0 = Math.round(255 - 34 * wetC), bb0 = Math.round(255 - 22 * wetC);
      ctx.fillStyle = 'rgba(' + rr0 + ',' + gg0 + ',' + bb0 + ',' + (.93 * al).toFixed(3) + ')';
      for (let x = s.l + 3; x <= s.r; x += 10) {
        const rr = c.h * (.5 + .5 * (.5 + .5 * Math.sin(x * .06 + c.n)));
        ctx.beginPath(); ctx.arc(x, s.y + 1.8, rr, Math.PI, 0, true); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(146,176,204,' + (.26 * al).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(s.l, s.y + 2.4);
      ctx.lineTo(s.r, s.y + 2.4);
      ctx.stroke();
    });
  },
  /* 积水不再只贴在窗沿：默认一路涨，涨到底就淹满整个窗口（waterFill 0→1 = 空→满屏） */
  waterH() { return this.waterFill * (this.h + 26); },
  drainX() { return this.w * .5; },
  surfaceY(x) {
    const wh = this.waterH();
    if (wh < .5) return this.h;
    const amp = (1 + this.rainLv * .45) * (.5 + .8 * this.waterFill), b = this.h - wh;
    let y = b
      + Math.sin(x * .0165 + this.t * 1.75) * 3.6 * amp
      + Math.sin(x * .043 - this.t * 2.5) * 1.8 * amp
      + Math.sin(x * .0072 + this.t * .85) * 2.6 * amp;
    /* 放水口开着时，水面在口子上凹下去一截（漏斗） */
    if (this.drain && this.waterFill > .03) {
      const d = (x - this.drainX()) / 62;
      y += Math.min(wh * .8, 15 * this.waterFill) * Math.exp(-d * d);
    }
    return y;
  },
  /* 底部流水层：压暗水底 + 水体渐变 + 起伏水面亮线 + 流动高光条 + 泡沫 */
  drawWater(ctx, dt, dim) {
    if (this.waterFill < .012) return;
    const wh = this.waterH(), base = this.h - wh, al = Math.min(1, this.waterFill * 2.4);
    /* 淹得越深，水色越沉：浅的时候水底反光发亮，深了整体压成暗蓝，卡片像沉在水下 */
    const deepK = clamp(wh / Math.max(1, this.h), 0, 1);
    ctx.beginPath();
    ctx.moveTo(0, this.h);
    for (let x = 0; x <= this.w + 10; x += 10) ctx.lineTo(x, this.surfaceY(x));
    ctx.lineTo(this.w, this.h);
    ctx.closePath();
    /* 先压一层暗水底：水永远比背景沉，卡片沉进去才像"在水里"而不是蒙一层雾 */
    ctx.fillStyle = 'rgba(4,14,26,' + ((.28 + .16 * deepK) * dim * al).toFixed(3) + ')';
    ctx.fill();
    const g = ctx.createLinearGradient(0, base - 6, 0, this.h);
    g.addColorStop(0, 'rgba(34,96,140,' + (.26 * dim * al).toFixed(3) + ')');
    g.addColorStop(.45, 'rgba(16,54,90,' + (.22 * dim * al).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(0,22,42,' + (.26 * dim * al).toFixed(3) + ')');
    ctx.fillStyle = g;
    ctx.fill();

    /* 淹深了要有"在水下"的实感：水面透下来的光柱 + 从水底往上飘的气泡 */
    if (deepK > .22) {
      const kk = clamp((deepK - .22) / .55, 0, 1);
      /* 折射下来的光柱：竖着几条，慢慢摆，边缘用几层叠画糊开，越往深处越淡 */
      for (let i = 0; i < 6; i++) {
        const x0 = this.w * ((i + .5) / 6) + Math.sin(this.t * .28 + i * 1.7) * 46;
        const w0 = 52 + 26 * Math.sin(this.t * .37 + i * 2.1);
        const yTop = base + 10;
        for (const lay of [[1, .014], [.78, .018], [.55, .022], [.32, .026]]) {
          const vg = ctx.createLinearGradient(0, yTop, 0, this.h);
          vg.addColorStop(0, 'rgba(200,236,255,' + (lay[1] * kk * dim).toFixed(3) + ')');
          vg.addColorStop(.55, 'rgba(200,236,255,' + (lay[1] * .55 * kk * dim).toFixed(3) + ')');
          vg.addColorStop(1, 'rgba(200,236,255,0)');
          ctx.fillStyle = vg;
          ctx.fillRect(x0 - w0 * lay[0], yTop, w0 * 2 * lay[0], this.h - yTop);
        }
      }
      ctx.strokeStyle = 'rgba(238,250,255,1)';
      ctx.lineWidth = .9;
      for (const b of this.bubbles) {
        b.y -= b.sp * dt * (1 + this.rainLv * .06);
        if (b.y < base + 8) { b.y = this.h - rnd(2, 26); b.x = rnd(0, this.w); }
        ctx.globalAlpha = b.a * kk * dim;
        ctx.beginPath();
        ctx.arc(b.x + Math.sin(this.t * 1.5 + b.p) * 3, b.y, b.r, 0, 6.284);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    /* 水面：贴一层柔光（像水面上反的天光），再叠几条随波走的淡亮带，最后才是一道细高光——不要一根硬线 */
    const surfAl = al * dim;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, this.h);
    for (let x = 0; x <= this.w + 10; x += 8) ctx.lineTo(x, this.surfaceY(x));
    ctx.lineTo(this.w, this.h);
    ctx.closePath();
    ctx.clip();
    const soft = ctx.createLinearGradient(0, base - 10, 0, base + 56);
    soft.addColorStop(0, 'rgba(222,243,255,' + (.15 * surfAl).toFixed(3) + ')');
    soft.addColorStop(.3, 'rgba(200,232,255,' + (.06 * surfAl).toFixed(3) + ')');
    soft.addColorStop(1, 'rgba(200,232,255,0)');
    ctx.fillStyle = soft;
    ctx.fillRect(0, base - 12, this.w, 72);
    ctx.restore();
    /* 水面那道细高光：压淡一点，只在水线最高处亮 */
    ctx.beginPath();
    for (let x = 0; x <= this.w + 10; x += 8) {
      const y = this.surfaceY(x);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(238,250,255,' + (.46 * surfAl).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.stroke();

    /* 水中的高光条：平时顺水流漂，放水时全部朝口子方向流 */
    ctx.lineCap = 'round';
    const dx = this.drainX();
    for (const f of this.flows) {
      const spd = Math.abs(f.sp) * dt * (1 + this.rainLv * .12) * (this.drain ? 1.5 : 1);
      const dir = this.drain ? (dx > f.x ? 1 : -1) : (f.sp > 0 ? 1 : -1);
      f.x += spd * dir;
      if (f.x - f.len > this.w + 60) f.x = -f.len - 20;
      if (f.x + f.len < -60) f.x = this.w + f.len + 20;
      ctx.globalAlpha = f.a * dim * al;
      ctx.strokeStyle = '#e3f5ff';
      ctx.lineWidth = f.w;
      const yy = base + 2 + f.d * (wh - 5);
      ctx.beginPath();
      ctx.moveTo(f.x, yy);
      ctx.lineTo(f.x + f.len, yy);
      ctx.stroke();
    }
    /* 泡沫：贴着水面细碎白点 */
    for (const b of this.foam) {
      b.x += b.sp * dt;
      if (b.x > this.w + 12) b.x = -8;
      ctx.globalAlpha = (b.a * (.6 + .4 * Math.sin(this.t * 3 + b.p))) * dim * al;
      ctx.fillStyle = '#f4fcff';
      ctx.beginPath();
      ctx.arc(b.x, this.surfaceY(b.x) + b.d * 10 - 1, b.r, 0, 6.284);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
  /* 卡片上的水膜：雨点打在卡面上，水顺着卡面往下流，流到卡底变成水珠滴下去，落进水面再溅开 */
  spawnFilm(si, x) {
    const sf = this.surfaces[si];
    if (!sf || this.film.length > 200) return;
    this.film.push({
      si,
      x: clamp(x, sf.l + 3, sf.r - 3), y: sf.y - rnd(0, 6),
      len: rnd(12, 44), sp: rnd(60, 170) * (.75 + this.rainLv * .1),
      w: rnd(1.2, 2.6), a: rnd(.34, .68),
    });
  },
  drawFilm(ctx, dt, dim) {
    const surf = this.surfaces;
    /* 每张卡片持续接雨：雨越大，卡面上的水流越多 */
    const p = (.35 + this.rainLv * .85) * dt;
    for (let i = 0; i < surf.length; i++) {
      if (Math.random() < p) this.spawnFilm(i, rnd(surf[i].l, surf[i].r));
      if (Math.random() < p * .55) this.spawnFilm(i, rnd(surf[i].l, surf[i].r));
    }

    /* 卡片被打湿的一层薄膜：整张卡泛一点水光，上沿挂一道亮边 */
    for (const sf of surf) {
      const g = ctx.createLinearGradient(0, sf.y, 0, sf.b);
      g.addColorStop(0, 'rgba(186,226,248,' + (.06 * dim).toFixed(3) + ')');
      g.addColorStop(.45, 'rgba(160,206,236,' + (.025 * dim).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(140,196,232,' + (.05 * dim).toFixed(3) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(sf.l, sf.y, sf.r - sf.l, sf.b - sf.y);
      ctx.strokeStyle = 'rgba(236,250,255,' + (.2 * dim).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sf.l, sf.y + .5);
      ctx.lineTo(sf.r, sf.y + .5);
      ctx.stroke();
    }

    /* 卡面上的水流：一条带亮珠的水线，边走边微微摆 */
    const keep = [];
    for (const f of this.film) {
      const sf = surf[f.si];
      if (!sf) continue;
      f.y += f.sp * dt;
      if (f.y - f.len > sf.b) {
        if (this.drips.length < 90) {
          this.drips.push({ x: f.x, y: sf.b, vy: rnd(18, 55), r: rnd(.85, 1.8), a: clamp(f.a * 1.45, .2, .7) });
        }
        continue;
      }
      const wob = Math.sin(this.t * 3.1 + f.x * .06) * .8;
      ctx.lineCap = 'round';
      ctx.lineWidth = f.w;
      /* 尾巴透明、头部最亮，中间微微弯一下——像水真的贴着卡面往下爬 */
      const gy0 = f.y - f.len, gy1 = f.y;
      const lg = ctx.createLinearGradient(0, gy0, 0, gy1);
      lg.addColorStop(0, 'rgba(226,245,255,0)');
      lg.addColorStop(.5, 'rgba(226,245,255,' + (f.a * .55 * dim).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(242,252,255,' + (f.a * dim).toFixed(3) + ')');
      ctx.strokeStyle = lg;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(f.x + wob, gy0);
      ctx.quadraticCurveTo(f.x + wob * .85, (gy0 + gy1) / 2, f.x + wob * .3, gy1);
      ctx.stroke();
      /* 水线头上一颗亮珠 */
      ctx.globalAlpha = Math.min(1, f.a * 1.7) * dim;
      ctx.fillStyle = '#f4fcff';
      ctx.beginPath();
      ctx.arc(f.x + wob * .35, f.y, f.w * .9, 0, 6.284);
      ctx.fill();
      keep.push(f);
    }
    this.film = keep;

    /* 从卡底滴下去的水珠：落到水面就溅开一圈涟漪 */
    const dk = [];
    for (const d of this.drips) {
      d.vy += 640 * dt;
      d.y += d.vy * dt;
      if (d.y >= this.surfaceY(d.x)) {
        if (this.waterFill > .04 && this.ripples.length < 90 && Math.random() < .55) {
          this.ripples.push({ x: d.x, t: 0, life: rnd(.4, .8), r: rnd(.4, .8) });
        }
        continue;
      }
      ctx.globalAlpha = d.a * dim;
      ctx.fillStyle = '#eefaff';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, 6.284);
      ctx.fill();
      dk.push(d);
    }
    this.drips = dk;
    ctx.globalAlpha = 1;
  },
  /* 窗沿放水口：边框上开一个口子；开水时水往下泄，泄进底边口子里就没了 */
  drawDrain(ctx, dt, dim) {
    const dx = this.drainX(), open = this.drain && this.waterFill > .02;
    const surf = this.surfaceY(dx) + 1;
    /* 水面淹得很深时口子已经在水下，水帘只贴着口子往下走一小段，不再拉一整根到水面 */
    const top = Math.max(surf, this.h - 260), H = Math.max(14, this.h - top);
    ctx.globalAlpha = 1;

    if (open) {
      /* 泄下去的水帘：越往下越散，最后一段淡出 */
      const g = ctx.createLinearGradient(0, top, 0, this.h);
      g.addColorStop(0, 'rgba(208,240,255,' + (.62 * dim).toFixed(3) + ')');
      g.addColorStop(.42, 'rgba(158,212,240,' + (.42 * dim).toFixed(3) + ')');
      g.addColorStop(.78, 'rgba(126,182,216,' + (.2 * dim).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(110,168,206,0)');
      ctx.fillStyle = g;
      /* 三遍叠画：内层亮、外层淡，边缘不出现硬线 */
      for (const pw of [[1, 1], [.72, .5], [.45, .42]]) {
        const w0 = 21 * pw[0], w1 = 27 * pw[0];
        ctx.globalAlpha = pw[1];
        ctx.beginPath();
        ctx.moveTo(dx - w0, top);
        ctx.quadraticCurveTo(dx - w0 * .62, top + H * .5, dx - w1, this.h);
        ctx.lineTo(dx + w1, this.h);
        ctx.quadraticCurveTo(dx + w0 * .62, top + H * .5, dx + w0, top);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      /* 快速下滑的水线 */
      for (let i = 0; i < 7; i++) {
        const ph = ((this.t * 2.4 + i * .143) % 1);
        const y0 = top + ph * H;
        const xx = dx + Math.sin(i * 2.31) * (5 + ph * 20);
        const len = 10 + ph * 26;
        ctx.globalAlpha = (1 - ph) * .55 * dim;
        ctx.strokeStyle = '#eefaff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(xx, y0);
        ctx.lineTo(xx, Math.min(this.h, y0 + len));
        ctx.stroke();
      }
      /* 飞散下落的水珠：越落越淡 */
      for (let i = 0; i < 10; i++) {
        const ph = ((this.t * 1.9 + i * .173) % 1);
        const yy = top + ph * H;
        const xx = dx + Math.sin(i * 1.73 + this.t * 1.1) * (9 + ph * 22);
        const r = 2 - ph * 1.5;
        if (r <= .3) continue;
        ctx.globalAlpha = (1 - ph * ph) * .85 * dim;
        ctx.fillStyle = '#f4fcff';
        ctx.beginPath();
        ctx.arc(xx, yy, r, 0, 6.284);
        ctx.fill();
      }
      /* 水面上的水被抽向口子 */
      for (let i = 0; i < 8; i++) {
        const ph = ((this.t * .85 + i * .125) % 1);
        const side = i % 2 ? 1 : -1;
        const x0 = dx + side * (24 + (1 - ph) * 96);
        const yy = this.surfaceY(x0) + 1.2;
        ctx.globalAlpha = ph * .48 * dim;
        ctx.strokeStyle = '#e8f8ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0, yy);
        ctx.lineTo(x0 - side * 13, yy + 1);
        ctx.stroke();
      }
      /* 被吸进去的旋纹 */
      for (let i = 0; i < 3; i++) {
        const ph = ((this.t * .9 + i / 3) % 1);
        ctx.globalAlpha = (1 - ph) * .42 * dim;
        ctx.strokeStyle = '#dff4ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(dx, this.h - 4, 10 + ph * 30, (10 + ph * 30) * .15, 0, 0, 6.284);
        ctx.stroke();
      }
    }

    /* 底边上的口子（半露在边框上），水正好在这里消失 */
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.ellipse(dx, this.h - 1, 44, 12, 0, 0, 6.284);
    ctx.fillStyle = 'rgba(3,10,15,' + (.88 * dim).toFixed(3) + ')';
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,198,228,' + (.32 * dim).toFixed(3) + ')';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    /* 口子里的格栅（开着时几乎隐去） */
    ctx.strokeStyle = 'rgba(146,192,220,' + ((open ? .08 : .3) * dim).toFixed(3) + ')';
    ctx.lineWidth = 1.6;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(dx + i * 12, this.h - 9);
      ctx.lineTo(dx + i * 12, this.h);
      ctx.stroke();
    }
  },
  loop() {
    this.raf = requestAnimationFrame(() => this.loop());
    const ctx = this.ctx;
    if (!ctx || !this.w) return;
    this.t += .016;
    this.fc = (this.fc || 0) + 1;
    if (this.fc % 120 === 0) this.collectSurfaces();
    ctx.clearRect(0, 0, this.w, this.h);
    const s = this.scene;

    if (s === 'clear-night') {
      for (const it of this.items) {
        const a = .35 + .55 * Math.abs(Math.sin(this.t * it.sp + it.p));
        ctx.globalAlpha = a; ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, 6.284); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (s === 'clear-day') {
      for (const it of this.items) {
        const k = .5 + .5 * Math.sin(this.t * .7 + it.p);
        const g = ctx.createRadialGradient(it.x, it.y, 0, it.x, it.y, it.r * (1 + k * .12));
        g.addColorStop(0, 'rgba(255,236,180,' + (.30 + k * .16).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,220,150,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, 6.284); ctx.fill();
      }
    } else if (s === 'cloudy') {
      for (const it of this.items) {
        it.x += it.sp * .016;
        if (it.x - it.r > this.w + 200) it.x = -it.r - 200;
        if (it.x + it.r < -200) it.x = this.w + it.r + 200;
        const g = ctx.createRadialGradient(it.x, it.y, 0, it.x, it.y, it.r * 1.6);
        g.addColorStop(0, 'rgba(255,255,255,' + it.a + ')');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(it.x, it.y, it.r * 1.7, it.r * .8, 0, 0, 6.284); ctx.fill();
      }
    } else if (s === 'fog') {
      for (const it of this.items) {
        it.x += it.sp * .016;
        if (it.x - it.r * 2 > this.w) it.x = -it.r * 2;
        if (it.x + it.r * 2 < 0) it.x = this.w + it.r * 2;
        const g = ctx.createLinearGradient(it.x - it.r * 2, it.y, it.x + it.r * 2, it.y);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(.5, 'rgba(255,255,255,' + it.a + ')');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(it.x, it.y, it.r * 2, it.r * .42, 0, 0, 6.284); ctx.fill();
      }
    } else if (s === 'rain' || s === 'thunder') {
      const dt = .016, dim = s === 'thunder' ? .8 : 1;
      /* 积水水位：口子关着就慢慢涨，开着就排空（用真实时间，掉帧也不影响涨落快慢） */
      const nowT = performance.now();
      const dtr = this.lastT ? Math.min(.06, (nowT - this.lastT) / 1000) : .016;
      this.lastT = nowT;
      const tgt = this.drain ? 0 : 1;
      /* 默认就是"一直积水"，涨得快慢完全跟着雨强走：
         小雨约 3 分钟涨满，中雨约 1 分半，大雨约 50 秒，暴雨·雷暴约 30 秒 */
      const RISE = [0, .0056, .0112, .02, .033];
      const rate = this.drain ? .3 : (RISE[this.rainLv] || .0112);
      if (this.waterFill !== tgt) {
        this.waterFill = this.waterFill < tgt
          ? Math.min(tgt, this.waterFill + rate * dtr)
          : Math.max(tgt, this.waterFill - rate * dtr);
      }
      this.drawWater(ctx, dt, dim);
      this.drawFilm(ctx, dt, dim);
      const LV = [0, 110, 220, 330, 420], SPL = [0, .18, .26, .34, .46];
      const nDrop = LV[this.rainLv] || 330, splP = SPL[this.rainLv] || .34;
      const cap = Math.round(240 + splP * 320);
      ctx.strokeStyle = '#d9eeff'; ctx.lineWidth = 1.15; ctx.lineCap = 'round';
      for (let di = 0; di < nDrop; di++) {
        const it = this.items[di];
        const prevY = it.y;
        const drowned = this.waterFill > .965;   /* 整屏都淹了：雨丝沉进水里，速度放慢 */
        it.y += it.sp * dt * (drowned ? .34 : 1); it.x -= it.sp * .16 * dt * (drowned ? .34 : 1);
        /* 落在卡片上沿：溅开一小簇水花，并顺着卡面开始往下流 */
        for (let si = 0; si < this.surfaces.length; si++) {
          const sf = this.surfaces[si];
          if (prevY < sf.y && it.y >= sf.y && it.x >= sf.l && it.x <= sf.r) {
            if (Math.random() < splP && this.splashes.length < cap) {
              this.splashes.push({ x: it.x, y: sf.y + rnd(2, 7), t: 0, life: rnd(.28, .46), r: rnd(.6, 1.35), w: rnd(.75, 1.4) });
            }
            if (Math.random() < .55) this.spawnFilm(si, it.x);
            break;
          }
        }
        if (it.y > this.surfaceY(it.x)) {
          /* 整屏都是水的时候没有"空气"可落：雨丝改成水里下沉的水流，落到窗底再回收 */
          if (drowned) {
            if (it.y > this.h + it.l) { it.y = rnd(-60, -10); it.x = rnd(-40, this.w + 40); }
            ctx.globalAlpha = it.a * .5 * dim;
            ctx.beginPath(); ctx.moveTo(it.x, it.y); ctx.lineTo(it.x + it.l * .18, it.y + it.l); ctx.stroke();
            continue;
          }
          /* 落进窗沿积水：撞出一圈向外散开的水环；没积水就直接在底边溅一下 */
          if (this.waterFill > .06) {
            if (Math.random() < Math.min(.9, splP * 1.9) && this.ripples.length < 70) {
              this.ripples.push({ x: it.x, t: 0, life: rnd(.5, .95), r: rnd(.7, 1.5) });
            }
          } else if (Math.random() < Math.min(.7, splP * 1.2) && this.splashes.length < cap) {
            this.splashes.push({ x: it.x, y: this.h - 2, t: 0, life: rnd(.28, .44), r: rnd(.6, 1.1), w: rnd(.8, 1.3) });
          }
          it.y = rnd(-this.h * .35, -20); it.x = rnd(-40, this.w + 40);
        }
        ctx.globalAlpha = it.a * dim;
        ctx.beginPath(); ctx.moveTo(it.x, it.y); ctx.lineTo(it.x + it.l * .18, it.y + it.l); ctx.stroke();
      }
      ctx.lineWidth = 1.05; ctx.strokeStyle = '#e6f4ff'; ctx.fillStyle = '#e6f4ff';
      const keep = [];
      for (const sp of this.splashes) {
        sp.t += dt;
        const k = sp.t / sp.life;
        if (k >= 1) continue;
        const a = (1 - k) * .82 * dim, r = sp.r, ww = sp.w || 1;
        /* 水面溅开的环（更淡，避免像装饰线） */
        ctx.globalAlpha = a * .5;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, (1.2 + k * 9) * r * ww, (.7 + k * 3.1) * r, 0, 0, 6.284);
        ctx.stroke();
        /* 溅起的四滴水珠（抛物线起落） */
        ctx.globalAlpha = a;
        const h = 14 * Math.sin(Math.min(k, 1) * Math.PI) * r;
        for (const d of [[-1, .95], [-.42, 1], [.46, .96], [1, .82]]) {
          const rr = (1.45 - k * .5) * r * d[1];
          if (rr <= .3) continue;
          ctx.beginPath();
          ctx.arc(sp.x + d[0] * (3 + k * 9) * r, sp.y - h * d[1], rr, 0, 6.284);
          ctx.fill();
        }
        keep.push(sp);
      }
      this.splashes = keep;
      this.drawDrain(ctx, dt, dim);
      /* 积水上的涟漪：压扁的椭圆，向外扩散得快、淡得也快 */
      ctx.strokeStyle = '#eaf7ff';
      const kp = [];
      for (const rp of this.ripples) {
        rp.t += dt;
        const k = rp.t / rp.life;
        if (k >= 1) continue;
        const yy = this.surfaceY(rp.x) + 2.5;
        ctx.globalAlpha = (1 - k) * .55 * dim;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(rp.x, yy, (3 + k * 26) * rp.r, (.8 + k * 3.4) * rp.r, 0, 0, 6.284);
        ctx.stroke();
        if (k < .62) {
          ctx.globalAlpha = (1 - k) * .3 * dim;
          ctx.beginPath();
          ctx.ellipse(rp.x, yy, (1.5 + k * 13) * rp.r, (.5 + k * 1.9) * rp.r, 0, 0, 6.284);
          ctx.stroke();
        }
        kp.push(rp);
      }
      this.ripples = kp;
      ctx.globalAlpha = 1;
      if (s === 'thunder') {
        if (Math.random() < .0035) this.flash = 1;
        if (this.flash > 0) {
          ctx.fillStyle = 'rgba(200,215,255,' + (this.flash * .28).toFixed(3) + ')';
          ctx.fillRect(0, 0, this.w, this.h);
          this.flash -= .05;
        }
      }
    } else if (s === 'snow') {
      /* 积雪按雪量分档增长（按真实时间），小雪慢慢堆，暴雪很快就埋住卡片 */
      const nowMs = performance.now();
      const dr = this.snowLast ? Math.min(1.2, (nowMs - this.snowLast) / 1000) : .016;
      this.snowLast = nowMs;
      const SNOW_RISE = [0, .0042, .0078, .0135, .022];   /* 小雪≈4 分 / 中雪≈2 分 / 大雪≈1 分 15 秒 / 暴雪≈45 秒堆满 */
      const SNOW_MELT = [0, .034, .03, .026, .022];       /* 化雪：小雪≈30 秒 / 暴雪≈45 秒化干净 */
      /* 堆满 → 停 3 秒 → 慢慢化掉 → 化干净了重新开始堆（?snowfill 预设时保持不动） */
      if (this.snowPreset == null) {
        const sp = this.snowFast || 1;
        if (this.snowPhase === 'pile') {
          this.snowMelt = 0;
          this.snowFill = Math.min(1, this.snowFill + (SNOW_RISE[this.snowLv] || .0078) * dr * sp);
          if (this.snowFill >= 1) { this.snowPhase = 'hold'; this.snowHold = 0; }
        } else if (this.snowPhase === 'hold') {
          this.snowMelt = 0;
          this.snowHold += dr * sp;
          if (this.snowHold >= 3) this.snowPhase = 'melt';
        } else {
          /* 化雪：雪面往下退，雪体发灰发湿，雪片落在雪面上也会塌掉 */
          this.snowMelt = Math.min(1, this.snowMelt + dr * 1.6 * sp);
          this.snowFill = Math.max(0, this.snowFill - (SNOW_MELT[this.snowLv] || .026) * dr * sp);
          if (this.snowFill <= 0) { this.snowPhase = 'pile'; this.snowHold = 0; this.puffs = []; }
        }
      }
      if (this.trace) document.title = '雪 ' + this.snowPhase + ' ' + this.snowFill.toFixed(2);
      /* 落雪压出的雪包慢慢塌平 */
      for (const p of this.puffs) { p.h *= .982; if (p.h < .4) p.dead = true; }
      this.puffs = this.puffs.filter(p => !p.dead);

      this.drawSnow(ctx);
      this.drawCaps(ctx, .016);

      for (const it of this.items) {
        it.y += it.sp * .016 * (1 + it.r * .04);
        it.x += Math.sin(this.t * .7 + it.p) * it.sw * .8;
        /* 落到雪面上就停住、堆出一个小雪包，再从顶上重新飘下来（化雪时不堆） */
        if (this.snowFill > .02) {
          const lim = this.snowTopY(it.x);
          if (it.y > lim) {
            if (this.snowPhase !== 'melt') {
              this.puffs.push({ x: it.x, r: rnd(10, 22), h: rnd(1.4, 3.6) * (1 + this.snowFill) });
              if (this.puffs.length > 90) this.puffs.shift();
            }
            it.y = -8 - rnd(0, this.h * .16);
            it.x = rnd(-20, this.w + 20);
            continue;
          }
        } else if (it.y > this.h + 10) { it.y = -10; it.x = rnd(0, this.w); }
        /* 化雪时雪片落到一半就化了：越接近雪面越小越淡 */
        let fr = it.r, fa = it.a;
        if (this.snowMelt > .02 && this.snowFill > .01) {
          const near = clamp(1 - (this.snowTopY(it.x) - it.y) / 90, 0, 1) * this.snowMelt;
          fr *= 1 - .55 * near;
          fa *= 1 - .5 * near;
        }
        ctx.globalAlpha = fa; ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(it.x, it.y, fr, 0, 6.284); ctx.fill();
        if (fr > 2.5) {                                    /* 大点的雪团带一圈柔光 */
          ctx.globalAlpha = fa * .2;
          ctx.beginPath(); ctx.arc(it.x, it.y, fr * 2.5, 0, 6.284); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
  },
};

/* ------------------------------------------------------------------ */
/* 主题                                                                */
/* ------------------------------------------------------------------ */
function themeFor(code, isDay) {
  if (code >= 95) return 'thunder';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  if (code === 3) return isDay ? 'cloudy' : 'clear-night';
  if (code === 1 || code === 2) return isDay ? 'clear-day' : 'clear-night';
  return isDay ? 'clear-day' : 'clear-night';
}

/* 雨强：1 小 / 2 中 / 3 大 / 4 暴雨雷暴，跟天气预报走 */
function rainLevelOf(cur, cn) {
  const forced = new URLSearchParams(location.search).get('lv');  /* 调试：?lv=1..4 强制雨强 */
  if (forced) return clamp(Math.round(+forced) || 2, 1, 4);
  const t = (cn && cn.type) ? String(cn.type) : '';
  if (t) {
    if (/特大暴雨|大暴雨|暴雨/.test(t)) return 4;
    if (/大雨|强降雨/.test(t)) return 3;
    if (/雷阵雨|中雨|阵雨/.test(t)) return 2;
    if (/小雨|毛毛雨|细雨|微雨/.test(t)) return 1;
  }
  const c = cur ? cur.weather_code : null;
  if (c == null) return 2;
  if (c >= 95) return 4;
  if (c === 65 || c === 82 || c === 67) return 3;
  if (c === 63 || c === 66 || c === 81) return 2;
  if (c >= 51) {
    /* 有实时雨量时按 mm/h 校正 */
    const p = cur.precipitation;
    if (p != null) {
      if (p >= 8) return 3;
      if (p >= 2.5) return 2;
    }
    return 1;
  }
  return 2;
}

/* 雪量：1 小雪 / 2 中雪 / 3 大雪 / 4 暴雪，跟天气预报走 */
function snowLevelOf(cur, cn) {
  const forced = new URLSearchParams(location.search).get('slv');  /* 调试：?slv=1..4 强制雪量 */
  if (forced) return clamp(Math.round(+forced) || 2, 1, 4);
  const t = (cn && cn.type) ? String(cn.type) : '';
  if (t) {
    if (/暴雪|大暴雪|特大暴雪/.test(t)) return 4;
    if (/大雪|强降雪/.test(t)) return 3;
    if (/中雪|阵雪|雨夹雪|雨雪/.test(t)) return 2;
    if (/小雪|零星小雪|微雪|米雪|雪粒/.test(t)) return 1;
  }
  const c = cur ? cur.weather_code : null;
  if (c == null) return 2;
  if (c === 75 || c === 86) return 4;   /* 大雪 / 强阵雪 */
  if (c === 73 || c === 85) return 3;   /* 中雪 / 阵雪 */
  if (c === 71 || c === 77) return 2;   /* 小雪 / 雪粒 */
  return 2;
}

function applyCustomAccent() {
  const root = document.documentElement;
  if (state.customAccent) root.style.setProperty('--accent', state.customAccent);
  else root.style.removeProperty('--accent');
}

function applyTheme(resolved, lv) {
  document.documentElement.dataset.theme = resolved;
  applyCustomAccent();
  fx.set(resolved, lv, state.snowLv);
  const pop = $('#theme-pop');
  if (pop) {
    pop.querySelectorAll('.sw').forEach(el => el.classList.toggle('on', el.dataset.id === state.theme));
  }
}

/* ------------------------------------------------------------------ */
/* 渲染                                                                */
/* ------------------------------------------------------------------ */
function metric(k, label, svg, value, unit, sub) {
  return `<div class="m">
    <div class="mk">${svg}${label}</div>
    <div class="mv">${value}<span>${unit || ''}</span></div>
    <div class="ms">${sub || ''}</div>
  </div>`;
}

/* 分钟数 → “x 小时 y 分” */
function hm(min) {
  const m = Math.round(Number(min) || 0);
  const h = Math.floor(m / 60), r = m % 60;
  return h ? (h + ' 小时' + (r ? ' ' + r + ' 分' : '')) : (r + ' 分');
}

/* 月相：本地按朔望周期算，不额外请求接口 */
function moonPhase(iso) {
  const ymd = String(iso || '').slice(0, 10);
  const t = Date.parse(ymd + 'T12:00:00Z');
  if (isNaN(t)) return null;
  const days = (t - Date.UTC(2000, 0, 6, 18, 14)) / 864e5;   // 2000-01-06 18:14 UTC 是新月
  const cycle = 29.530588853;
  const f = (((days % cycle) + cycle) % cycle) / cycle;
  const illum = Math.round((1 - Math.cos(2 * Math.PI * f)) / 2 * 100);
  const names = ['新月', '娥眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'];
  return { name: names[Math.round(f * 8) % 8], illum, f };
}

/* 未来 2 小时降水（Open-Meteo 15 分钟粒度；无该数据的地区自动不显示） */
function rainSoonCard(minutely) {
  const t = minutely && minutely.time;
  const pr = minutely && minutely.precipitation;
  const pb = minutely && minutely.precipitation_probability;
  if (!Array.isArray(t) || !t.length) return '';
  const n = Math.min(8, t.length);
  const vals = [];
  const probs = [];
  for (let i = 0; i < n; i++) {
    const v = pr && pr[i] != null ? Number(pr[i]) : 0;
    const q = pb && pb[i] != null ? Number(pb[i]) : null;
    vals.push(isFinite(v) ? v : 0);
    probs.push(q);
  }
  const hasAny = pr ? pr.slice(0, n).some(v => v != null) : false;
  const hasProb = probs.some(v => v != null);
  if (!hasAny && !hasProb) return '';
  const maxV = Math.max(0.5, ...vals);
  const total = vals.reduce((a, b) => a + b, 0);
  const maxP = hasProb ? Math.max(...probs.map(v => v == null ? 0 : v)) : null;
  const rainy = total > 0.02 || (maxP != null && maxP >= 30);

  let bars = '';
  for (let i = 0; i < n; i++) {
    const hPct = Math.round(clamp(vals[i] / maxV, 0, 1) * 100);
    const label = i === 0 ? '现在' : (i % 2 === 0 ? '+' + (i * 15) + '′' : '');
    const tt = t[i] ? String(t[i]).slice(11, 16) : '';
    bars += `<div class="rb" title="${tt} · ${vals[i].toFixed(1)} mm${probs[i] == null ? '' : ' · 概率 ' + Math.round(probs[i]) + '%'}">
      <div class="bt${rainy ? '' : ' dry'}"><i style="height:${Math.max(4, hPct)}%"></i></div><span>${label}</span>
    </div>`;
  }
  const note = `${rainy ? '这两小时可能有降水' : '这两小时基本无降水'}`
    + (maxP != null ? ` · 最高概率 ${Math.round(maxP)}%` : '')
    + (total > 0.02 ? ` · 累计 ${total.toFixed(1)} mm` : '');

  return `<section class="card rainsoon">
    <div class="card-h"><span class="card-t">未来 2 小时降水</span><span class="card-n">15 分钟一档</span></div>
    <div class="rbars">${bars}${rainy ? '' : '<span class="rvoid">这两小时没有雨</span>'}</div>
    <div class="rnote">${note}</div>
  </section>`;
}

function sunCard(daily, nowIso) {
  const rise = daily.sunrise[0], set = daily.sunset[0];
  const has = !!(rise && set) && !isNaN(Date.parse(rise)) && !isNaN(Date.parse(set));
  const t0 = has ? Date.parse(rise) : 0, t1 = has ? Date.parse(set) : 1, tn = Date.parse(nowIso);
  const prog = has ? clamp((tn - t0) / Math.max(1, t1 - t0), 0, 1) : 0;
  const theta = Math.PI + prog * Math.PI;
  const cx = 100 + 78 * Math.cos(theta);
  const cy = 88 + 56 * Math.sin(theta);
  const lenMin = has ? Math.round((t1 - t0) / 60000) : 0;
  const lenTxt = has ? (Math.floor(lenMin / 60) + ' 小时 ' + (lenMin % 60) + ' 分') : '—';
  const dayMin = daily.daylight_duration && daily.daylight_duration[0] != null ? daily.daylight_duration[0] / 60 : null;
  const sunMin = daily.sunshine_duration && daily.sunshine_duration[0] != null ? daily.sunshine_duration[0] / 60 : null;
  const mp = moonPhase(daily.time && daily.time[0]);
  const extra = [
    sunMin != null ? '日照 ' + hm(sunMin) : '',
    dayMin != null && sunMin != null ? '占白昼 ' + Math.round(clamp(sunMin / Math.max(1, dayMin), 0, 1) * 100) + '%' : '',
    mp ? mp.name + ' ' + mp.illum + '%' : '',
  ].filter(Boolean).join(' · ');
  return `<section class="card sun">
    <div class="card-h"><span class="card-t">日出日落</span><span class="card-n">${!has ? '暂无' : prog >= 1 ? '已日落' : prog <= 0 ? '未日出' : '白昼中'}</span></div>
    <div class="sunwrap">
      <svg viewBox="0 0 200 100" style="width:100%;height:142px;display:block">
        <line x1="8" y1="88" x2="192" y2="88" stroke="rgba(255,255,255,.18)" stroke-width="1"/>
        <path class="arc" d="M22 88A78 56 0 0 1 178 88"/>
        <path class="prog" d="M22 88A78 56 0 0 1 178 88" pathLength="1"
          stroke-dasharray="1" stroke-dashoffset="${(1 - prog).toFixed(3)}"/>
        <circle class="orb" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5.5"/>
      </svg>
    </div>
    <div class="sun-meta">
      <div><span class="l">日出</span><span class="v">${has ? fmtClock(rise) : '—'}</span></div>
      <div class="r"><span class="l">日落</span><span class="v">${has ? fmtClock(set) : '—'}</span></div>
    </div>
    <div class="daylen">白昼 ${lenTxt}</div>
    ${extra ? `<div class="daylen sub2">${extra}</div>` : ''}
  </section>`;
}

function tipText(cur, daily, air, cn) {
  if (cn) {
    const out = [];
    const t = cur.temperature_2m;
    if (t != null) {
      if (t <= 0) out.push('气温 ' + Math.round(t) + '°，出门穿厚外套或羽绒，注意手部和颈部保暖。');
      else if (t <= 8) out.push('气温 ' + Math.round(t) + '°，外套加毛衣，早晚风大时加条围巾。');
      else if (t <= 16) out.push('气温 ' + Math.round(t) + '°，薄外套或针织衫刚好。');
      else if (t <= 24) out.push('气温 ' + Math.round(t) + '°，长袖或轻薄装都合适。');
      else if (t <= 30) out.push('气温 ' + Math.round(t) + '°，穿透气的短袖，注意补水。');
      else out.push('气温 ' + Math.round(t) + '°，尽量避开正午外出，多补水。');
    }
    if (cn.type) out.push('今日' + cn.type + (cn.windText ? '，' + cn.windText : '') + '。');
    if (cn.notice) out.push(cn.notice + '。');
    if (cn.ganmao) out.push('感冒指数：' + cn.ganmao + '。');
    if (cn.quality) out.push('空气质量' + cn.quality + '，' + (/优|良/.test(cn.quality) ? '适合开窗通风。' : '敏感人群减少户外运动。'));
    return out.join(' ');
  }
  const out = [];
  const t = cur.temperature_2m, feel = cur.apparent_temperature;
  const code = cur.weather_code, pp = daily.precipitation_probability_max[0] || 0;
  const uv = daily.uv_index_max[0] || 0;
  const wind = cur.wind_speed_10m || 0;
  const aqi = air && air.current ? air.current.us_aqi : null;

  if (feel <= 0) out.push('体感 ' + Math.round(feel) + '°，出门穿厚外套或羽绒，注意手部和颈部保暖。');
  else if (feel <= 8) out.push('体感偏凉（' + Math.round(feel) + '°），建议外套加毛衣，早晚风大时加一条围巾。');
  else if (feel <= 16) out.push('体感适宜偏凉（' + Math.round(feel) + '°），薄外套或针织衫刚好。');
  else if (feel <= 24) out.push('体感舒适（' + Math.round(feel) + '°），长袖或轻薄装都合适。');
  else if (feel <= 30) out.push('体感偏热（' + Math.round(feel) + '°），穿透气的短袖，注意补水。');
  else out.push('体感炎热（' + Math.round(feel) + '°），尽量避开正午外出，多补水。');

  if (code >= 95) out.push('有雷电，户外尽量远离空旷地和高大树木。');
  else if (code >= 71 && code <= 86) out.push('有降雪，路面可能湿滑，出行放慢脚步。');
  else if (code >= 51 && code <= 67) out.push('有降雨，随身带伞，注意路面湿滑。');
  else if (pp >= 55) out.push('降水概率约 ' + pp + '%，出门带把伞更稳妥。');
  else if (code === 45 || code === 48) out.push('有雾，能见度较低，驾车请开启雾灯并减速。');
  else out.push('降水概率约 ' + pp + '%，今天基本不用带伞。');

  if (uv >= 8) out.push('紫外线很强（UV ' + Math.round(uv) + '），做好防晒。');
  else if (uv >= 6) out.push('紫外线较强（UV ' + Math.round(uv) + '），外出建议涂防晒。');

  if (wind >= 39) out.push('风力较大（' + Math.round(wind) + ' km/h），注意高空坠物。');
  else if (wind >= 25) out.push('风有点大（' + Math.round(wind) + ' km/h），骑车注意侧风。');

  if (aqi != null) {
    if (aqi > 200) out.push('空气质量很差（AQI ' + Math.round(aqi) + '），建议减少户外活动并佩戴口罩。');
    else if (aqi > 150) out.push('空气不佳（AQI ' + Math.round(aqi) + '），敏感人群减少户外运动。');
    else if (aqi > 100) out.push('空气轻度污染（AQI ' + Math.round(aqi) + '），敏感人群注意防护。');
    else out.push('空气质量 ' + aqiLevel(aqi) + '（AQI ' + Math.round(aqi) + '），适合开窗通风。');
  }
  void t;
  return out.join(' ');
}

function render() {
  const d = state.data;
  const box = $('#content');
  if (!box) return;
  if (!d) {
    box.innerHTML = state.error
      ? `<section class="card skeleton err"><b>数据获取失败</b><br>${state.error}</section>`
      : `<section class="card skeleton">正在获取天气数据…</section>`;
    renderFooter();
    return;
  }
  const { weather: w, air } = d;
  const cur = w.current, hourly = w.hourly, daily = w.daily;
  const cn = w.cn || null;
  const city = state.cities[state.active];
  const nowIso = cur.time;
  const today = nowIso.slice(0, 10);
  // 调试：?mini=0,.4,.9… 伪造未来 2 小时降水，便于预览有雨/无雨两种样式
  const qmini = new URLSearchParams(location.search).get('mini');
  if (qmini) {
    const vs = qmini.split(',').map(v => Math.max(0, Number(v) || 0));
    const t0 = Date.parse(nowIso);
    w.minutely_15 = {
      time: vs.map((_, i) => new Date(t0 + i * 900e3).toISOString().slice(0, 16)),
      precipitation: vs,
      precipitation_probability: vs.map(v => Math.min(100, Math.round(v > 0 ? 45 + v * 90 : 5))),
    };
  }
  const isDay = cur.is_day === 1;
  const wx = WX[cur.weather_code] || ['未知', 'cloud'];
  const unitS = state.unit === 'f' ? '°F' : '°C';
  const hasHourly = !!(hourly && Array.isArray(hourly.time) && hourly.time.length);

  // 起始小时
  let hi = 0;
  let hoursHtml = '';
  if (hasHourly) {
    const hourKey = nowIso.slice(0, 13);
    hi = hourly.time.findIndex(t => t.slice(0, 13) === hourKey);
    if (hi < 0) hi = 0;
    const maxHour = Math.min(hi + 24, hourly.time.length);
    for (let i = hi; i < maxHour; i++) {
      const t = hourly.time[i];
      const code = hourly.weather_code[i];
      const day = hourly.is_day[i] === 1;
      const pp = hourly.precipitation_probability ? (hourly.precipitation_probability[i] || 0) : 0;
      hoursHtml += `<div class="hitem ${i === hi ? 'now' : ''}">
      <span class="ht">${hourLabel(t, nowIso)}</span>
      <div class="hi">${icon((WX[code] || ['', 'cloud'])[1], day)}</div>
      <span class="hv">${Math.round(hourly.temperature_2m[i])}°</span>
      <span class="hp">${pp >= 10 ? pp + '% 雨' : ''}</span>
    </div>`;
    }
  }

  // 逐日温度标尺（中国天气网有 15 天，界面只取前 10 天，保持与右栏等高）
  const dayCount = Math.min(daily.time.length, 10);
  const dLo = daily.temperature_2m_min.slice(0, dayCount).filter(v => v != null);
  const dHi = daily.temperature_2m_max.slice(0, dayCount).filter(v => v != null);
  const weekMin = dLo.length ? Math.min.apply(null, dLo) : 0;
  const weekMax = dHi.length ? Math.max.apply(null, dHi) : 0;
  const span = Math.max(1, weekMax - weekMin);
  let daysHtml = '';
  for (let i = 0; i < dayCount; i++) {
    const lo = daily.temperature_2m_min[i], high = daily.temperature_2m_max[i];
    const safeLo = lo == null ? weekMin : lo, safeHi = high == null ? weekMax : high;
    const left = clamp(((safeLo - weekMin) / span) * 100, 0, 100);
    const right = clamp(((weekMax - safeHi) / span) * 100, 0, 100);
    const pp = daily.precipitation_probability_max[i] == null ? 0 : daily.precipitation_probability_max[i];
    const code = daily.weather_code[i];
    daysHtml += `<div class="drow">
      <span class="dn">${weekday(daily.time[i], today)}<small>${shortDate(daily.time[i])}</small></span>
      <div class="di">${icon((WX[code] || ['', 'cloud'])[1], true)}</div>
      <span class="dp${pp >= 10 ? '' : ' dim'}">${pp >= 10 ? pp + '%' : '—'}</span>
      <span class="dlo">${lo == null ? '—' : Math.round(lo) + '°'}</span>
      <div class="dbar"><i style="left:${left.toFixed(1)}%;right:${right.toFixed(1)}%"></i></div>
      <span class="dhi">${high == null ? '—' : Math.round(high) + '°'}</span>
    </div>`;
  }

  // 指标
  const visM = hasHourly && hourly.visibility ? hourly.visibility[hi] : null;
  const dew = hasHourly && hourly.dew_point_2m ? hourly.dew_point_2m[hi] : null;
  const feelMax = daily.apparent_temperature_max ? daily.apparent_temperature_max[0] : null;
  const feelMin = daily.apparent_temperature_min ? daily.apparent_temperature_min[0] : null;
  const gustMax = daily.wind_gusts_10m_max ? daily.wind_gusts_10m_max[0] : null;
  const pHours = daily.precipitation_hours ? daily.precipitation_hours[0] : null;
  const dash = '—';
  const details = cn
    ? [
      metric('hum', '相对湿度', MK.hum, cur.relative_humidity_2m == null ? dash : Math.round(cur.relative_humidity_2m) + '%', '',
        cur.relative_humidity_2m == null ? '' : cur.relative_humidity_2m > 80 ? '较潮湿' : cur.relative_humidity_2m < 35 ? '较干燥' : '湿度适中'),
      metric('wind', '风力', MK.wind, cn.windLevel || dash, '', (cn.windDir || '中国天气网风况') + (gustMax == null ? '' : ' · 最大阵风 ' + r0(gustMax))),
      metric('aqi', '空气质量', MK.press, cn.quality || dash, '', daily.aqi[0] == null ? '' : 'AQI ' + Math.round(daily.aqi[0])),
      metric('pm25', 'PM2.5', MK.vis, air && air.current && air.current.pm2_5 != null ? Math.round(air.current.pm2_5) : dash, 'μg/m³', '细颗粒物'),
      metric('pm10', 'PM10', MK.vis, air && air.current && air.current.pm10 != null ? Math.round(air.current.pm10) : dash, 'μg/m³', '可吸入颗粒物'),
      metric('rise', '日出', MK.uv, fmtClock(daily.sunrise[0]), '', '日落 ' + fmtClock(daily.sunset[0])),
      metric('high', '今日高温', MK.feel, Math.round(daily.temperature_2m_max[0]) + '°', '', '最低 ' + Math.round(daily.temperature_2m_min[0]) + '°' + (feelMax == null || feelMin == null ? '' : ' · 体感 ' + Math.round(feelMin) + '° ~ ' + Math.round(feelMax) + '°')),
      metric('obs', '实况时间', MK.press, cn.updateTime || dash, '', '中国天气网 ' + (cn.city || '')),
    ].join('')
    : [
      metric('feel', '体感温度', MK.feel, r0(cur.apparent_temperature) == null ? dash : r0(cur.apparent_temperature) + '°', '', `实际 ${r0(cur.temperature_2m) == null ? dash : r0(cur.temperature_2m) + '°'}${feelMax == null || feelMin == null ? '' : ' · 体感 ' + Math.round(feelMin) + '° ~ ' + Math.round(feelMax) + '°'}`),
      metric('hum', '相对湿度', MK.hum, r0(cur.relative_humidity_2m) == null ? dash : r0(cur.relative_humidity_2m) + '%', '', cur.relative_humidity_2m == null ? '' : cur.relative_humidity_2m > 80 ? '较潮湿' : cur.relative_humidity_2m < 35 ? '较干燥' : '湿度适中'),
      metric('wind', '风速', MK.wind, r0(cur.wind_speed_10m) == null ? dash : r0(cur.wind_speed_10m), 'km/h', `${windName(cur.wind_direction_10m || 0)}${cur.wind_gusts_10m == null ? '' : ' · 阵风 ' + r0(cur.wind_gusts_10m)}${gustMax == null ? '' : ' · 最大 ' + r0(gustMax)}`),
      metric('press', '气压', MK.press, r0(cur.pressure_msl) == null ? dash : r0(cur.pressure_msl), 'hPa', '海平面气压'),
      metric('vis', '能见度', MK.vis, visM == null ? dash : (visM / 1000).toFixed(visM >= 10000 ? 0 : 1), 'km', visM != null && visM < 2000 ? '能见度较低' : visM == null ? '该数据源不提供' : '视野良好'),
      metric('uv', '紫外线', MK.uv, daily.uv_index_max[0] == null ? dash : Math.round(daily.uv_index_max[0]), '', uvLevel(daily.uv_index_max[0])),
      metric('dew', '露点', MK.dew, dew == null ? dash : Math.round(dew) + '°', '', dew == null ? '该数据源不提供' : dew >= cur.temperature_2m - 1 ? '接近饱和' : '干燥'),
      metric('rain', '今日降水', MK.rain, daily.precipitation_sum[0] == null ? dash : Number(daily.precipitation_sum[0]).toFixed(1), 'mm', `概率 ${daily.precipitation_probability_max[0] == null ? '—' : daily.precipitation_probability_max[0] + '%'}${pHours == null ? '' : ' · 降水 ' + Number(pHours).toFixed(0) + ' 小时'}`),
    ].join('');

  // 空气
  const aq = air && air.current ? air.current : null;
  const aqiVal = aq && aq.us_aqi != null ? aq.us_aqi : (daily.aqi && daily.aqi[0] != null ? daily.aqi[0] : null);
  const pm25v = aq && aq.pm2_5 != null ? Math.round(aq.pm2_5) : (air && air.current ? '—' : '—');
  const pm10v = aq && aq.pm10 != null ? Math.round(aq.pm10) : '—';
  const gas = (k) => (aq && aq[k] != null ? Math.round(aq[k]) : null);
  const pollTxt = [
    ['NO₂', gas('nitrogen_dioxide')],
    ['O₃', gas('ozone')],
    ['SO₂', gas('sulphur_dioxide')],
    ['CO', gas('carbon_monoxide')],
  ].filter(p => p[1] != null).map(p => `${p[0]} <b>${p[1]}</b>`).join(' · ');
  const ringPct = aqiVal == null ? 0 : clamp(aqiVal / 300, 0, 1);
  const circ = 2 * Math.PI * 34;
  const airCard = `<section class="card aqi" style="--aqi-c:${aqiColor(aqiVal)}">
    <div class="ring">
      <svg viewBox="0 0 80 80">
        <circle class="track" cx="40" cy="40" r="34"/>
        <circle class="val" cx="40" cy="40" r="34"
          stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${(circ * (1 - ringPct)).toFixed(1)}"/>
      </svg>
      <div class="num">${aqiVal == null ? '—' : Math.round(aqiVal)}</div>
    </div>
    <div class="aqi-info">
      <span class="lv">空气 ${aqiLevel(aqiVal)}</span>
      <span class="sub">PM2.5 <b>${pm25v}</b> · PM10 <b>${pm10v}</b> μg/m³</span>
      ${pollTxt ? `<span class="sub poll">${pollTxt} μg/m³</span>` : ''}
      <span class="sub">${cn ? '中国天气网 · 逐日更新' : '美标 AQI · 数据每小时更新'}</span>
    </div>
  </section>`;

  const feelTxt = cur.apparent_temperature == null ? '' : `<span>体感 <b>${Math.round(cur.apparent_temperature)}°</b></span>`;
  const extraTxt = (cn
    ? (cn.windText ? `<span>风况 <b>${cn.windText}</b></span>` : '') + (cn.quality ? `<span>空气 <b>${cn.quality}</b></span>` : '')
    : (cur.cloud_cover == null ? '' : `<span>云量 <b>${Math.round(cur.cloud_cover)}%</b></span>`));
  const descTxt = (cn && cn.type) ? cn.type : wx[0];

  const hourCard = hasHourly
    ? `<section class="card hourly">
        <div class="card-h"><span class="card-t">逐小时预报</span><span class="card-n">未来 24 小时 · ${unitS}</span></div>
        <div class="hscroll">${hoursHtml}</div>
      </section>`
    : `<section class="card hourly">
        <div class="card-h"><span class="card-t">天气指数</span><span class="card-n">中国天气网 · 逐日更新</span></div>
        <div class="cnidx">
          <div class="ci"><span class="cl">今日天气</span><span class="cv">${cn && cn.type ? cn.type : '—'}</span></div>
          <div class="ci"><span class="cl">风况</span><span class="cv">${cn && cn.windText ? cn.windText : '—'}</span></div>
          <div class="ci"><span class="cl">空气质量</span><span class="cv">${cn && cn.quality ? cn.quality : '—'}</span></div>
          <div class="ci"><span class="cl">实况观测</span><span class="cv">${cn && cn.updateTime ? cn.updateTime : '—'}</span></div>
        </div>
        <p class="cnotice">${cn && cn.notice ? cn.notice : ''}${cn && cn.ganmao ? ' · 感冒指数：' + cn.ganmao : ''}</p>
      </section>`;

  box.innerHTML = `
  <section class="card hero">
    <div>
      <div class="place"><h1>${city.name}</h1><span>${cityLabel(city)}</span></div>
      <div class="temp"><span class="val">${r0(cur.temperature_2m) == null ? '—' : r0(cur.temperature_2m)}</span><span class="deg">°${state.unit === 'f' ? 'F' : 'C'}</span></div>
      <div class="desc">${descTxt}</div>
      <div class="meta">
        ${feelTxt}
        <span>最高 <b>${r0(daily.temperature_2m_max[0]) == null ? '—' : r0(daily.temperature_2m_max[0])}°</b></span>
        <span>最低 <b>${r0(daily.temperature_2m_min[0]) == null ? '—' : r0(daily.temperature_2m_min[0])}°</b></span>
        ${extraTxt}
      </div>
    </div>
    <div class="hero-icon">${icon(wx[1], isDay)}</div>
  </section>

  <div class="cols">
    <div class="split-lr">
      <div class="colL">
        ${rainSoonCard(w.minutely_15)}
        ${hourCard}
        <section class="card daily">
          <div class="card-h"><span class="card-t">未来 ${dayCount} 天</span><span class="card-n">${weekMin.toFixed(0)}° ~ ${weekMax.toFixed(0)}°</span></div>
          ${daysHtml}
        </section>
      </div>
      <div class="colR">
        <section class="card details">
          <div class="card-h"><span class="card-t">天气详情</span><span class="card-n">${fmtClock(nowIso)} 观测</span></div>
          <div class="mgrid">${details}</div>
        </section>
        ${sunCard(daily, nowIso)}
      </div>
    </div>

    <div class="split-b">
      ${airCard}
      <section class="card tip">
        <div class="ico">✦</div>
        <div class="card-h"><span class="card-t">今日建议</span></div>
        <p>${tipText(cur, daily, air, cn)}</p>
      </section>
    </div>
  </div>`;

  const resolved = state.theme === 'auto' ? themeFor(cur.weather_code, isDay) : state.theme;
  state.rainLv = rainLevelOf(cur, cn);
  state.snowLv = snowLevelOf(cur, cn);
  applyTheme(resolved, state.rainLv);
  renderFooter();
}

const APP_VER = '2.0';
function renderFooter() {
  const f = $('#footer');
  if (!f) return;
  const d = state.data;
  const used = d && d.src ? (SRC_NAME[d.src] || d.src) : '';
  let src = '';
  if (used && d.fellBack) src = '数据源 ' + used + ' · ' + d.fellBack;
  else if (used) src = '数据源 ' + used + (state.source === 'auto' ? ' · 自动' : '') + ' · 免注册';
  else src = '数据源 ' + (SRC_NAME[state.source] || '自动') + ' · 免注册';
  if (state.error) {
    f.innerHTML = `<span class="err">${state.error}</span><span>${src}</span>`;
    return;
  }
  const t = state.updatedAt ? new Date(state.updatedAt) : null;
  const clock = t ? String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') : '--:--';
  f.innerHTML = `<span>更新于 ${clock} · 每 10 分钟自动刷新</span><span>${src} · v${APP_VER}</span>`;
}

/* ------------------------------------------------------------------ */
/* 交互                                                                */
/* ------------------------------------------------------------------ */
let refreshTimer = 0;
let searchTimer = 0;

async function refresh(force) {
  if (state.loading && !force) return;
  const city = state.cities[state.active];
  if (!city) return;
  state.loading = true;
  state.error = '';
  const b = $('#btn-refresh svg');
  if (b) b.classList.add('spin');
  try {
    const data = await fetchAll(city);
    state.data = data;
    state.updatedAt = Date.now();
    state.error = '';
  } catch (e) {
    const msg = (e && e.message) ? e.message : '网络异常';
    state.error = '数据获取失败：' + msg + '（点右上角「数据源」换个来源，或点刷新重试）';
  } finally {
    state.loading = false;
    if (b) b.classList.remove('spin');
    render();
  }
}

function renderChips() {
  const wrap = $('#chips');
  if (!wrap) return;
  wrap.innerHTML = state.cities.map((c, i) => `
    <button class="chip ${i === state.active ? 'active' : ''}" data-i="${i}">
      <span>${c.name}</span>
      ${state.cities.length > 1 ? '<span class="x" data-del="' + i + '">×</span>' : ''}
    </button>`).join('');
}

function setActive(i) {
  if (i < 0 || i >= state.cities.length) return;
  state.active = i;
  save();
  renderChips();
  refresh(true);
}

/* 搜索 */
function openSearch() {
  const ov = $('#overlay');
  ov.classList.add('on');
  const inp = $('#q');
  inp.value = '';
  $('#results').innerHTML = '<div class="hint">输入城市名，例如「大余」「赣州」「Shanghai」</div>';
  setTimeout(() => inp.focus(), 30);
}
function closeSearch() { $('#overlay').classList.remove('on'); }

async function doSearch(q) {
  const box = $('#results');
  const key = q.trim();
  if (!key) { box.innerHTML = '<div class="hint">输入城市名，例如「大余」「赣州」「上海」</div>'; return; }
  box.innerHTML = '<div class="hint">搜索中…</div>';

  const hit = CN_CITIES.filter(c => c.name.indexOf(key) >= 0 || c.admin.indexOf(key) >= 0).slice(0, 6);
  const rows = hit.map((c, i) => `
    <div class="r" data-k="cn${i}" data-code="${c.code}" data-name="${c.name}"
         data-admin="${c.admin}" data-country="中国">
      <div><div class="rn">${c.name}<i class="badge">中国天气网</i></div><div class="rd">${c.admin}</div></div>
      <div class="rf">${c.code}</div>
    </div>`).join('');

  let remote = '';
  try {
    const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(key) +
      '&count=6&language=zh&format=json';
    const r = await fetch(url);
    const j = await r.json();
    const list = j.results || [];
    remote = list.map((c, i) => {
      const nm = (c.name || '').replace(/"/g, '');
      const same = CN_CITIES.find(x => x.name === nm);
      return `
      <div class="r" data-k="${i}" data-lat="${c.latitude}" data-lon="${c.longitude}"
           data-code="${same ? same.code : ''}"
           data-name="${nm}"
           data-admin="${(c.admin1 || '').replace(/"/g, '')}"
           data-country="${(c.country || '').replace(/"/g, '')}">
        <div><div class="rn">${nm}<i class="badge${same ? '' : ' b2'}">${same ? '中国天气网' : 'Open-Meteo'}</i></div>
        <div class="rd">${[c.admin1, c.country].filter(Boolean).join(' · ')}</div></div>
        <div class="rf">${c.latitude.toFixed(1)}, ${c.longitude.toFixed(1)}</div>
      </div>`;
    }).join('');
  } catch (e) { remote = ''; }

  if (!rows && !remote) { box.innerHTML = '<div class="hint">没有找到这个城市，换个写法试试</div>'; return; }
  box.innerHTML = rows + remote;
}

function addCity(el) {
  const city = {
    name: el.dataset.name, admin: el.dataset.admin, country: el.dataset.country,
    code: el.dataset.code || '',
    lat: el.dataset.lat ? Number(el.dataset.lat) : null,
    lon: el.dataset.lon ? Number(el.dataset.lon) : null,
  };
  const dup = state.cities.findIndex(c => (city.code && c.code)
    ? c.code === city.code
    : (c.lat != null && city.lat != null && Math.abs(c.lat - city.lat) < .02 && Math.abs(c.lon - city.lon) < .02));
  if (dup >= 0) state.active = dup;
  else { state.cities.push(city); state.active = state.cities.length - 1; }
  save();
  renderChips();
  closeSearch();
  refresh(true);
}

function currentResolvedTheme() {
  const d = state.data;
  const cur = d ? d.weather.current : null;
  return state.theme === 'auto' && cur ? themeFor(cur.weather_code, cur.is_day === 1) : state.theme;
}

function openWeatherColorPicker() {
  const initial = state.customAccent ||
    getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ffe08a';
  openColorPicker({
    color: initial,
    alpha: 1,
    theme: 'dark',
    showAlpha: false,
    title: '自定义强调色',
    subtitle: '覆盖按钮、开关、进度和高亮颜色',
    presets: SELF_PALETTES,
    presetTitle: '自研色板 · 89 色',
    onApply: ({ hex }) => {
      state.customAccent = hex;
      save();
      applyTheme(currentResolvedTheme(), state.rainLv || 3);
      renderThemePop();
    },
  });
}

function renderThemePop() {
  const pop = $('#theme-pop');
  const accent = state.customAccent ||
    getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ffe08a';
  pop.innerHTML = '<div class="pt">配色主题</div><div class="swatches">' +
    THEMES.map(t => `<div class="sw ${t.id === state.theme ? 'on' : ''}" data-id="${t.id}" title="${t.name}">
      <i style="background:linear-gradient(140deg,${t.c1},${t.c2})"></i><span>${t.name}</span></div>`).join('') +
    '</div>' +
    '<div class="custom-color-row">' +
      `<button class="custom-color-btn" id="btn-custom-accent" type="button">
        <i style="background:${accent}"></i>
        <span><b>自定义强调色</b><small>${state.customAccent ? state.customAccent.toUpperCase() : '跟随主题，可单独覆盖'}</small></span>
      </button>` +
      (state.customAccent ? '<button class="custom-color-reset" id="btn-reset-accent" type="button" title="恢复主题色">↺</button>' : '') +
    '</div>';
}

/* 数据源面板 */
function renderSourcePop() {
  const pop = $('#src-pop');
  if (!pop) return;
  pop.innerHTML = '<div class="pt">数据源 · 全部免注册</div>' +
    SOURCES.map(s => `<div class="srcrow ${s.id === state.source ? 'on' : ''}" data-id="${s.id}">
      <div class="sbody">
        <div class="nm">${s.name}<i class="tg">${s.tag}</i></div>
        <div class="ds">${s.sub}</div>
      </div>
      <span class="ck">${s.id === state.source ? checkSvg : ''}</span>
    </div>`).join('') +
    '<p class="srcnote">切换后立即重新获取；取不到数据时自动尝试其他免注册源。当前：' +
    (SRC_NAME[state.source] || '自动') + '</p>';
}
const checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m4 12.5 5 5L20 6.5"/></svg>';

/* ------------------------------------------------------------------ */
/* 启动                                                                */
/* ------------------------------------------------------------------ */
/* 是否运行在桌面壳里（决定要不要画窗口按钮 / 顶栏拖动） */
const isShell = !!(typeof window !== 'undefined' && window.chrome && window.chrome.webview && window.chrome.webview.postMessage);
function winCmd(cmd) {
  try { window.chrome.webview.postMessage(cmd); } catch (e) { /* 浏览器预览时忽略 */ }
}

function shell(root) {
  root.innerHTML = `
  <div id="bg"></div>
  <div class="app">
    <header class="topbar">
      <div class="brand"><span class="dot"></span>天气</div>
      <div class="chips" id="chips"></div>
      <div class="tools">
        <button class="btn icon" id="btn-search" title="搜索城市 (/)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
        </button>
        <div class="unit">
          <button data-u="c" class="${state.unit === 'c' ? 'on' : ''}">°C</button>
          <button data-u="f" class="${state.unit === 'f' ? 'on' : ''}">°F</button>
        </div>
        <button class="btn" id="btn-src" title="切换数据源">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v6c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-6"/><path d="M4.5 11.5v6c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-6"/></svg>
          <span>数据源</span>
        </button>
        <button class="btn" id="btn-theme" title="切换配色">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17"/></svg>
          <span>主题</span>
        </button>
        <button class="btn" id="btn-refresh" title="刷新 (R)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>
        </button>
        ${isShell ? `<div class="winbtns">
          <button class="wb" data-win="min" title="最小化"><svg viewBox="0 0 12 12"><path d="M2.5 6h7"/></svg></button>
          <button class="wb" data-win="max" title="最大化"><svg viewBox="0 0 12 12"><rect x="2.5" y="2.5" width="7" height="7" rx="1.2"/></svg></button>
          <button class="wb wb-close" data-win="close" title="关闭"><svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6"/></svg></button>
        </div>` : ''}
      </div>
    </header>
    <main id="content"></main>
    <footer class="footer" id="footer"></footer>
  </div>

  <div class="overlay" id="overlay">
    <div class="sheet">
      <input id="q" placeholder="搜索城市，支持中文 / 拼音 / English" autocomplete="off">
      <div class="results" id="results"></div>
    </div>
  </div>
  <div class="pop" id="theme-pop"></div>
  <div class="pop srcpop" id="src-pop"></div>`;

  fx.mount();
  renderChips();
  renderThemePop();
  renderSourcePop();

  const content = $('#content');
  content.innerHTML = '<section class="card skeleton">正在获取天气数据…</section>';

  $('#btn-search').onclick = (e) => { e.stopPropagation(); openSearch(); };
  $('#btn-theme').onclick = (e) => {
    e.stopPropagation();
    const pop = $('#theme-pop');
    document.getElementById('src-pop').classList.remove('on');
    pop.classList.toggle('on');
  };
  $('#btn-src').onclick = (e) => {
    e.stopPropagation();
    const pop = $('#src-pop');
    $('#theme-pop').classList.remove('on');
    renderSourcePop();
    pop.classList.toggle('on');
  };
  $('#src-pop').onclick = (e) => {
    const row = e.target.closest('.srcrow');
    if (!row) return;
    const id = row.dataset.id;
    if (!SOURCES.some(s => s.id === id) || id === state.source) {
      $('#src-pop').classList.remove('on');
      return;
    }
    state.source = id;
    save();
    renderSourcePop();
    $('#src-pop').classList.remove('on');
    refresh(true);
  };
  $('#btn-refresh').onclick = () => refresh(true);

  // 桌面壳：顶部区域拖动窗口 + 右上角窗口按钮
  if (isShell) {
    document.querySelectorAll('[data-win]').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); winCmd(b.dataset.win); };
    });
    const canDrag = (e) => e.button === 0 && e.clientY <= 92 &&
      !(e.target.closest && e.target.closest('button, .chip, input, a, .hscroll'));
    document.addEventListener('mousedown', (e) => { if (canDrag(e)) winCmd('drag'); });
    document.addEventListener('dblclick', (e) => { if (canDrag(e)) winCmd('max'); });
  }

  $('#chips').onclick = (e) => {
    const del = e.target.closest('[data-del]');
    if (del) {
      e.stopPropagation();
      const i = Number(del.dataset.del);
      state.cities.splice(i, 1);
      if (state.active >= state.cities.length) state.active = state.cities.length - 1;
      save(); renderChips(); refresh(true);
      return;
    }
    const chip = e.target.closest('[data-i]');
    if (chip) setActive(Number(chip.dataset.i));
  };

  document.querySelectorAll('.unit button').forEach(b => {
    b.onclick = () => {
      const u = b.dataset.u;
      if (u === state.unit) return;
      state.unit = u;
      document.querySelectorAll('.unit button').forEach(x => x.classList.toggle('on', x.dataset.u === u));
      save(); refresh(true);
    };
  });

  $('#theme-pop').onclick = (e) => {
    if (e.target.closest('#btn-reset-accent')) {
      state.customAccent = '';
      save();
      applyTheme(currentResolvedTheme(), state.rainLv || 3);
      renderThemePop();
      return;
    }
    if (e.target.closest('#btn-custom-accent')) {
      openWeatherColorPicker();
      return;
    }
    const sw = e.target.closest('.sw');
    if (!sw) return;
    state.theme = sw.dataset.id;
    save();
    renderThemePop();
    applyTheme(currentResolvedTheme(), state.rainLv || 3);
    $('#theme-pop').classList.remove('on');
  };

  $('#overlay').onclick = (e) => { if (e.target.id === 'overlay') closeSearch(); };
  $('#q').oninput = (e) => {
    clearTimeout(searchTimer);
    const v = e.target.value;
    searchTimer = setTimeout(() => doSearch(v), 320);
  };
  $('#q').onkeydown = (e) => {
    if (e.key === 'Enter') {
      const first = $('#results .r');
      if (first) addCity(first);
    }
  };
  $('#results').onclick = (e) => {
    const r = e.target.closest('.r');
    if (r) addCity(r);
  };

  document.addEventListener('wheel', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('.hscroll') : null;
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  }, { passive: false });

  document.addEventListener('click', (e) => {
    const pop = $('#theme-pop');
    if (pop.classList.contains('on') && !e.target.closest('#theme-pop') && !e.target.closest('#btn-theme')) {
      pop.classList.remove('on');
    }
    const sp = document.getElementById('src-pop');
    if (sp && sp.classList.contains('on') && !e.target.closest('#src-pop') && !e.target.closest('#btn-src')) {
      sp.classList.remove('on');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSearch();
      $('#theme-pop').classList.remove('on');
      const sp = document.getElementById('src-pop');
      if (sp) sp.classList.remove('on');
    }
    if ((e.key === '/' || (e.ctrlKey && e.key.toLowerCase() === 'k')) && !/input|textarea/i.test(document.activeElement.tagName)) {
      e.preventDefault(); openSearch();
    }
    if (e.key.toLowerCase() === 'r' && !/input|textarea/i.test(document.activeElement.tagName)) refresh(true);
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - state.updatedAt > 5 * 60 * 1000) refresh(true);
  });

  clearInterval(refreshTimer);
  refreshTimer = setInterval(() => refresh(true), REFRESH_MS);
}

/* ------------------------------------------------------------------ */
/* 点击动画：按下轻微下沉 + 以按下点为圆心扩一圈水波                      */
/* ------------------------------------------------------------------ */
function installTapFX() {
  if (installTapFX.done) return;
  installTapFX.done = true;
  if (new URLSearchParams(location.search).get('noanim') === '1') return;
  const ANY = '.btn, button, .chip, .wb, .hitem, .drow, .m, .sw, .drainctl, .card, .srcrow, .poprow';
  const PRESS = '.btn, button, .chip, .wb, .hitem, .drow, .m, .sw, .drainctl, .card, .srcrow, .poprow';
  let pressed = null;
  const clear = () => {
    if (!pressed) return;
    pressed.classList.remove('tap-press');
    pressed = null;
  };
  const host = (el) => {
    if (!el.dataset.tapHost) {
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.dataset.tapHost = '1';
    }
  };
  document.addEventListener('pointerdown', (e) => {
    if (e.button != null && e.button !== 0) return;
    const el = e.target.closest && e.target.closest(ANY);
    if (!el || el.disabled) return;
    clear();
    if (el.matches(PRESS)) {
      el.classList.remove('tap-press');
      void el.offsetWidth;                     /* 连点也要重新播一次 */
      el.classList.add('tap-press');
      pressed = el;
    }
    /* 水波：圆从按下的位置扩散出去 */
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    host(el);
    const size = Math.min(Math.max(r.width, r.height) * 2.2, 170);
    const rip = document.createElement('span');
    rip.className = 'tap-rip';
    rip.style.width = rip.style.height = size.toFixed(0) + 'px';
    rip.style.left = (e.clientX - r.left).toFixed(1) + 'px';
    rip.style.top = (e.clientY - r.top).toFixed(1) + 'px';
    el.appendChild(rip);
    setTimeout(() => { if (rip.parentNode) rip.parentNode.removeChild(rip); }, 640);
  }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, clear, true));
  window.addEventListener('blur', clear);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest && e.target.closest(PRESS);
    if (!el) return;
    el.classList.remove('tap-press');
    void el.offsetWidth;
    el.classList.add('tap-press');
    setTimeout(() => el.classList.remove('tap-press'), 300);
  }, true);
}

export async function mount(root) {
  if (!root) root = document.getElementById('app');
  if (root.dataset.mounted === '1') return;
  root.dataset.mounted = '1';

  const cssHref = new URL('./style.css', import.meta.url).href + '?v=54';
  if (!document.querySelector('link[data-weather-css]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = cssHref;
    link.dataset.weatherCss = '1';
    document.head.appendChild(link);
  }

  load();
  applyCustomAccent();
  if (!state.cities.length) state.cities = DEFAULT_CITIES.slice();

  // 调试/预览用：?src=metno 强制数据源，?ui=source 直接展开数据源面板
  const qp = new URLSearchParams(location.search);
  const qsrc = qp.get('src');
  if (qsrc && SOURCES.some(s => s.id === qsrc)) state.source = qsrc;
  const qth = qp.get('theme');
  if (qth) state.theme = qth;

  if (location.search.indexOf('noanim') >= 0) {
    const st = document.createElement('style');
    st.textContent = '*{transition:none!important;animation:none!important}';
    document.head.appendChild(st);
  }

  shell(root);
  installTapFX();
  await refresh(true);

  if (location.search.indexOf('ui=') >= 0) {
    const ui = new URLSearchParams(location.search).get('ui');
    if (ui === 'search') { openSearch(); doSearch('大余'); }
    if (ui === 'theme') { $('#theme-pop').classList.add('on'); }
    if (ui === 'source') { renderSourcePop(); $('#src-pop').classList.add('on'); }
  }

  if (location.search.indexOf('debug') >= 0) {
    setTimeout(() => {
      const vw = window.innerWidth;
      const bad = [];
      document.querySelectorAll('.app, .app *').forEach(el => {
        if (el.closest('.hscroll')) return;
        const r = el.getBoundingClientRect();
        if (r.right > vw + .5) bad.push((el.className || el.tagName) + ':' + Math.round(r.right));
      });
      document.title = 'vw=' + vw + ' sw=' + document.documentElement.scrollWidth + ' | ' + bad.slice(0, 12).join(' , ');
    }, 1200);
  }
}

export default mount;
