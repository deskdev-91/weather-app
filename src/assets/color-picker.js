/* 统一中间档选色器：方盘 + 色相/透明度 + HEX/RGB + 自研色板。零依赖，供 WebView2 前端复用。 */

const STYLE_ID = 'cp2-style-v1';
const PRESET_FALLBACK = ['#111827','#ef4444','#f97316','#f59e0b','#10b981','#06b6d4','#3b82f6','#5b6ef5','#8b5cf6','#ec4899'];

function injectStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
.cp2-overlay{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:20px;background:rgba(5,10,20,.42);backdrop-filter:blur(6px);font-family:"Microsoft YaHei UI","Microsoft YaHei","PingFang SC",system-ui,sans-serif}
.cp2-panel{--cp2-bg:#1b2233;--cp2-bg2:#242c40;--cp2-text:#f4f7ff;--cp2-muted:#9aa6c0;--cp2-line:rgba(255,255,255,.11);--cp2-soft:rgba(255,255,255,.07);--cp2-primary:#6678ff;width:min(360px,calc(100vw - 32px));padding:16px;border-radius:22px;background:linear-gradient(180deg,var(--cp2-bg2),var(--cp2-bg));color:var(--cp2-text);border:1px solid rgba(255,255,255,.13);box-shadow:0 30px 90px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.08);user-select:none;animation:cp2-in .18s ease-out}
.cp2-panel.cp2-light{--cp2-bg:#ffffff;--cp2-bg2:#f8faff;--cp2-text:#1d2740;--cp2-muted:#74809a;--cp2-line:#e4e9f3;--cp2-soft:#f2f5fb;--cp2-primary:#5b6ef5;border-color:rgba(20,35,70,.08);box-shadow:0 30px 90px rgba(31,45,74,.24),inset 0 1px 0 #fff}
@keyframes cp2-in{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:none}}
.cp2-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:13px}
.cp2-title{font-size:15px;font-weight:800;letter-spacing:.01em}
.cp2-sub{display:block;margin-top:2px;font-size:11px;color:var(--cp2-muted);font-weight:500}
.cp2-x{width:30px;height:30px;border:0;border-radius:10px;background:var(--cp2-soft);color:var(--cp2-text);font-size:18px;line-height:1;cursor:pointer}
.cp2-sv{position:relative;height:158px;border-radius:15px;overflow:hidden;cursor:crosshair;touch-action:none;background:hsl(232,100%,50%);box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}
.cp2-sv::before,.cp2-sv::after{content:"";position:absolute;inset:0}
.cp2-sv::before{background:linear-gradient(to top,#000,rgba(0,0,0,0))}
.cp2-sv::after{background:linear-gradient(to right,#fff,rgba(255,255,255,0))}
.cp2-handle{position:absolute;width:18px;height:18px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.4);transform:translate(-50%,-50%);pointer-events:none}
.cp2-bars{display:grid;gap:10px;margin-top:13px}
.cp2-bar{position:relative;height:13px;border-radius:999px;cursor:pointer;touch-action:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}
.cp2-hue{background:linear-gradient(to right,#f00 0%,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00 100%)}
.cp2-alpha{background-image:linear-gradient(to right,rgba(0,0,0,0),var(--cp2-rgb)),conic-gradient(#cfd6e6 0 25%,#fff 0 50%,#cfd6e6 0 75%,#fff 0);background-size:100% 100%,12px 12px}
.cp2-bar .cp2-handle{width:17px;height:17px;border-width:2px}
.cp2-main{display:grid;grid-template-columns:48px 1fr;gap:11px;margin-top:13px}
.cp2-preview{border-radius:14px;background:var(--cp2-color);box-shadow:inset 0 0 0 1px rgba(0,0,0,.12),0 8px 18px rgba(0,0,0,.12)}
.cp2-fields{display:grid;gap:7px;min-width:0}
.cp2-seg{display:grid;grid-template-columns:1fr 1fr;padding:3px;border-radius:10px;background:var(--cp2-soft)}
.cp2-seg button{border:0;border-radius:8px;padding:5px 0;background:transparent;color:var(--cp2-muted);font-size:11px;font-weight:800;cursor:pointer}
.cp2-seg button.active{background:var(--cp2-bg);color:var(--cp2-text);box-shadow:0 2px 8px rgba(20,30,55,.12)}
.cp2-input,.cp2-num{width:100%;min-width:0;height:33px;border:1px solid var(--cp2-line);border-radius:10px;background:var(--cp2-bg);color:var(--cp2-text);padding:0 10px;font:700 12px/1 "Microsoft YaHei UI",sans-serif;outline:none}
.cp2-input:focus,.cp2-num:focus{border-color:var(--cp2-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--cp2-primary) 18%,transparent)}
.cp2-rgb{display:none;grid-template-columns:repeat(3,1fr);gap:6px}
.cp2-panel[data-format="rgb"] .cp2-hex{display:none}
.cp2-panel[data-format="rgb"] .cp2-rgb{display:grid}
.cp2-numwrap{position:relative}
.cp2-numwrap em{position:absolute;left:8px;top:50%;transform:translateY(-50%);font-style:normal;color:var(--cp2-muted);font-size:10px;font-weight:800}
.cp2-num{padding-left:20px}
.cp2-pal-head{display:flex;align-items:center;justify-content:space-between;margin:14px 0 8px;font-size:12px;font-weight:800}
.cp2-pal-head span{color:var(--cp2-muted);font-size:11px;font-weight:600}
.cp2-palettes{display:grid;grid-template-columns:repeat(10,1fr);gap:6px;max-height:132px;overflow:auto;padding:2px 3px 4px 0;scrollbar-width:thin}
.cp2-swatch{height:22px;border:0;border-radius:8px;padding:0;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.10);position:relative}
.cp2-swatch.active::after{content:"";position:absolute;inset:-3px;border:2px solid var(--cp2-primary);border-radius:10px}
.cp2-foot{display:flex;align-items:center;gap:8px;margin-top:14px}
.cp2-icon{width:34px;height:34px;border-radius:11px;border:1px solid var(--cp2-line);background:var(--cp2-soft);color:var(--cp2-text);display:grid;place-items:center;cursor:pointer}
.cp2-icon svg{width:16px;height:16px}
.cp2-spacer{flex:1}
.cp2-btn{height:34px;padding:0 14px;border-radius:11px;border:1px solid var(--cp2-line);background:var(--cp2-bg);color:var(--cp2-text);font-size:12px;font-weight:800;cursor:pointer}
.cp2-btn.primary{border-color:var(--cp2-primary);background:var(--cp2-primary);color:#fff;box-shadow:0 8px 18px rgba(80,100,245,.25)}
.cp2-hint{margin-top:9px;color:var(--cp2-muted);font-size:10.5px;line-height:1.5;text-align:center}
@media (max-width:420px){.cp2-panel{padding:14px}.cp2-sv{height:140px}.cp2-palettes{grid-template-columns:repeat(8,1fr)}}
`;
  document.head.appendChild(style);
}

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
function hexToRgb(hex) {
  let h = String(hex || '').replace('#', '').trim();
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function rgbToHex({ r, g, b }) {
  return '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('').toUpperCase();
}
function rgbToHsv({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}
function hsvToRgb({ h, s, v }) {
  const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
  let rgb = [0, 0, 0];
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return { r: Math.round((rgb[0] + m) * 255), g: Math.round((rgb[1] + m) * 255), b: Math.round((rgb[2] + m) * 255) };
}

export function openColorPicker(options = {}) {
  injectStyle();
  const opts = Object.assign({
    color: '#5b6ef5', alpha: 1, title: '自定义颜色', subtitle: '方盘、色相、透明度与常用色板',
    theme: 'dark', format: 'hex', showAlpha: true, presets: [], presetTitle: '常用色板',
    onApply: () => {}, onCancel: () => {},
  }, options);
  const initialRgb = hexToRgb(opts.color) || { r: 91, g: 110, b: 245 };
  const state = { rgb: { ...initialRgb }, hsv: rgbToHsv(initialRgb), alpha: clamp(Number(opts.alpha) || 1), format: opts.format === 'rgb' ? 'rgb' : 'hex' };
  const presets = Array.isArray(opts.presets) && opts.presets.length ? opts.presets : PRESET_FALLBACK;

  const overlay = document.createElement('div');
  overlay.className = 'cp2-overlay';
  overlay.innerHTML = `
    <section class="cp2-panel ${opts.theme === 'light' ? 'cp2-light' : ''}" data-format="${state.format}" role="dialog" aria-modal="true" aria-label="${opts.title}">
      <div class="cp2-head">
        <div><div class="cp2-title">${opts.title}</div><span class="cp2-sub">${opts.subtitle}</span></div>
        <button class="cp2-x" data-act="cancel" aria-label="关闭">×</button>
      </div>
      <div class="cp2-sv"><span class="cp2-handle"></span></div>
      <div class="cp2-bars">
        <div class="cp2-bar cp2-hue"><span class="cp2-handle"></span></div>
        ${opts.showAlpha ? '<div class="cp2-bar cp2-alpha"><span class="cp2-handle"></span></div>' : ''}
      </div>
      <div class="cp2-main">
        <div class="cp2-preview"></div>
        <div class="cp2-fields">
          <div class="cp2-seg"><button data-fmt="hex" class="${state.format === 'hex' ? 'active' : ''}">HEX</button><button data-fmt="rgb" class="${state.format === 'rgb' ? 'active' : ''}">RGB</button></div>
          <div class="cp2-hex"><input class="cp2-input" aria-label="HEX 颜色值" maxlength="7" spellcheck="false"></div>
          <div class="cp2-rgb">
            <label class="cp2-numwrap"><em>R</em><input class="cp2-num" data-ch="r" inputmode="numeric" aria-label="红色"></label>
            <label class="cp2-numwrap"><em>G</em><input class="cp2-num" data-ch="g" inputmode="numeric" aria-label="绿色"></label>
            <label class="cp2-numwrap"><em>B</em><input class="cp2-num" data-ch="b" inputmode="numeric" aria-label="蓝色"></label>
          </div>
        </div>
      </div>
      <div class="cp2-pal-head"><b>${opts.presetTitle}</b><span>${presets.length} 色</span></div>
      <div class="cp2-palettes"></div>
      <div class="cp2-foot">
        <button class="cp2-icon" data-act="eyedropper" title="屏幕取色" aria-label="屏幕取色">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="4"/></svg>
        </button>
        <span class="cp2-spacer"></span>
        <button class="cp2-btn" data-act="cancel">取消</button>
        <button class="cp2-btn primary" data-act="apply">确定</button>
      </div>
      <div class="cp2-hint">拖动方盘和色条即可实时预览；HEX / RGB 可直接输入。</div>
    </section>`;
  document.body.appendChild(overlay);

  const $ = sel => overlay.querySelector(sel);
  const sv = $('.cp2-sv'), svHandle = $('.cp2-sv .cp2-handle');
  const hue = $('.cp2-hue'), hueHandle = $('.cp2-hue .cp2-handle');
  const alpha = $('.cp2-alpha'), alphaHandle = $('.cp2-alpha .cp2-handle');
  const preview = $('.cp2-preview'), hexInput = $('.cp2-input');
  const numInputs = [...overlay.querySelectorAll('[data-ch]')];
  const paletteBox = $('.cp2-palettes');

  paletteBox.innerHTML = presets.map((p, i) => {
    const hex = typeof p === 'string' ? p : p.hex;
    const name = typeof p === 'string' ? hex : (p.name || hex);
    const group = typeof p === 'string' ? '' : (p.group || '');
    return `<button class="cp2-swatch" data-i="${i}" style="background:${hex}" title="${name}${group ? ' · ' + group : ''}" aria-label="${name}"></button>`;
  }).join('');

  function currentHex() { return rgbToHex(state.rgb); }
  function currentRgba() { return `rgba(${state.rgb.r},${state.rgb.g},${state.rgb.b},${state.alpha})`; }
  function render() {
    const hex = currentHex();
    overlay.style.setProperty('--cp2-color', currentRgba());
    preview.style.background = currentRgba();
    sv.style.background = `hsl(${state.hsv.h},100%,50%)`;
    svHandle.style.left = `${state.hsv.s * 100}%`;
    svHandle.style.top = `${(1 - state.hsv.v) * 100}%`;
    hueHandle.style.left = `${state.hsv.h / 360 * 100}%`;
    if (alpha) {
      alpha.style.setProperty('--cp2-rgb', `rgb(${state.rgb.r},${state.rgb.g},${state.rgb.b})`);
      alphaHandle.style.left = `${state.alpha * 100}%`;
    }
    if (document.activeElement !== hexInput) hexInput.value = hex;
    numInputs.forEach(input => { if (document.activeElement !== input) input.value = state.rgb[input.dataset.ch]; });
    paletteBox.querySelectorAll('.cp2-swatch').forEach(btn => {
      const p = presets[Number(btn.dataset.i)];
      const h = typeof p === 'string' ? p : p.hex;
      btn.classList.toggle('active', h.toLowerCase() === hex.toLowerCase());
    });
  }
  function syncFromHsv() { state.rgb = hsvToRgb(state.hsv); render(); }
  function drag(node, onMove) {
    node.addEventListener('pointerdown', e => {
      e.preventDefault();
      node.setPointerCapture(e.pointerId);
      const move = ev => {
        const r = node.getBoundingClientRect();
        onMove(clamp((ev.clientX - r.left) / r.width), clamp((ev.clientY - r.top) / r.height));
      };
      const up = () => { node.removeEventListener('pointermove', move); node.removeEventListener('pointerup', up); node.removeEventListener('pointercancel', up); };
      move(e);
      node.addEventListener('pointermove', move);
      node.addEventListener('pointerup', up);
      node.addEventListener('pointercancel', up);
    });
  }
  drag(sv, (x, y) => { state.hsv.s = x; state.hsv.v = 1 - y; syncFromHsv(); });
  drag(hue, x => { state.hsv.h = x * 360; syncFromHsv(); });
  if (alpha) drag(alpha, x => { state.alpha = x; render(); });

  overlay.querySelectorAll('.cp2-seg button').forEach(btn => btn.addEventListener('click', () => {
    state.format = btn.dataset.fmt;
    overlay.dataset.format = state.format;
    overlay.querySelectorAll('.cp2-seg button').forEach(b => b.classList.toggle('active', b === btn));
  }));
  hexInput.addEventListener('change', () => {
    const rgb = hexToRgb(hexInput.value);
    if (rgb) { state.rgb = rgb; state.hsv = rgbToHsv(rgb); render(); } else render();
  });
  numInputs.forEach(input => input.addEventListener('change', () => {
    const next = { ...state.rgb };
    next[input.dataset.ch] = clamp(parseInt(input.value || '0', 10) || 0, 0, 255);
    state.rgb = next; state.hsv = rgbToHsv(next); render();
  }));
  paletteBox.addEventListener('click', e => {
    const btn = e.target.closest('.cp2-swatch');
    if (!btn) return;
    const p = presets[Number(btn.dataset.i)];
    const hex = typeof p === 'string' ? p : p.hex;
    const rgb = hexToRgb(hex);
    if (rgb) { state.rgb = rgb; state.hsv = rgbToHsv(rgb); render(); }
  });
  overlay.querySelector('[data-act="eyedropper"]').addEventListener('click', async () => {
    if (!window.EyeDropper) return;
    try {
      const result = await new EyeDropper().open();
      const rgb = hexToRgb(result.sRGBHex);
      if (rgb) { state.rgb = rgb; state.hsv = rgbToHsv(rgb); render(); }
    } catch (_) { /* 用户取消 */ }
  });

  function close() {
    overlay.remove();
    document.removeEventListener('keydown', onKey, true);
  }
  function cancel() { close(); opts.onCancel(); }
  function apply() {
    const result = { hex: currentHex(), alpha: state.alpha, rgb: { ...state.rgb }, rgba: currentRgba() };
    close();
    opts.onApply(result);
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.stopPropagation(); cancel(); }
  }
  overlay.addEventListener('click', e => {
    if (e.target === overlay) cancel();
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'cancel') cancel();
    if (act === 'apply') apply();
  });
  document.addEventListener('keydown', onKey, true);
  render();
  setTimeout(() => hexInput.focus(), 30);
  return { close, apply, cancel };
}
