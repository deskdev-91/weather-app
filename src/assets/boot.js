import { mount } from './app.js?v=45';

function boot() {
  mount(document.getElementById('app')).catch((e) => {
    const el = document.getElementById('app');
    if (el) el.innerHTML = '<div style="padding:40px;color:#fff;font:14px/1.7 sans-serif">加载失败：' + (e && e.message ? e.message : e) + '</div>';
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
