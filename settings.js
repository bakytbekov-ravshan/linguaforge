// Общие настройки обеих страниц: язык изучения, тема, голос. Загружается в <head>.
(() => {
  const KEY = 'linguaforge_ui';
  const ui = { theme: 'calm', lang: 'en', voice: { en: '', ar: '' }, pitch: 1 };
  try { Object.assign(ui, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ui)); } catch (e) {} };
  const page = /arabic\.html$/.test(location.pathname) ? 'ar' : /hifz\.html$/.test(location.pathname) ? 'hf' : 'en';

  // Открыли приложение с иконки, а последним был арабский.
  if (page === 'en' && ui.lang === 'ar' && !sessionStorage.getItem(KEY)) { sessionStorage.setItem(KEY, '1'); location.replace('arabic.html'); }
  sessionStorage.setItem(KEY, '1');
  if (page !== 'hf') { ui.lang = page; save(); }

  const BG = { calm: '#101820', light: '#f5f1e8', rose: '#07080d' };
  function applyTheme() {
    document.documentElement.dataset.theme = ui.theme;
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = BG[ui.theme] || BG.calm;
  }
  applyTheme();

  // Выбранный голос подставляется во всю озвучку приложения.
  const synth = window.speechSynthesis;
  // Шуточные/роботизированные голоса macOS и iOS: не прячем, а убираем в отдельную группу и не выбираем сами.
  const NOVELTY = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Zarvox/i;
  const MALE = /Daniel|Aaron|Arthur|Alex|Oliver|Gordon|Rishi|Tom\b|Evan|Nathan|Maged|Majed|Tarik|David|Mark|Guy|George|Ryan|Hamed|Naayf|Eddy|Reed|Rocko|Grandpa|Fred|Ralph|Junior|James|Thomas|Lee|Reed|Daniel|\bMale\b/i;
  const FEMALE = /Samantha|Karen|Moira|Tessa|Ava|Allison|Susan|Zoe|Nicky|Catherine|Martha|Serena|Zira|Hazel|Aria|Jenny|Laila|Mariam|Hoda|Zariyah|Flo|Sandy|Shelley|Grandma|Kathy|Fiona|Veena|Victoria|\bFemale\b/i;
  const voicesFor = l => synth.getVoices().filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(l));
  const isMale = n => MALE.test(n) && !/Female/i.test(n) && !FEMALE.test(n);
  const PREF = /Daniel|Aaron|Arthur|Gordon|Eddy|Reed|Rocko|Alex|Oliver|Rishi|Evan|Nathan|Tom\b|Maged|Majed|Tarik|Hamed|Naayf|Fred|Ralph/i;
  // Пока голос не выбран вручную, берём мужской (если он есть на устройстве).
  const autoMale = l => { const m = voicesFor(l).filter(v => isMale(v.name) && !NOVELTY.test(v.name)); return m.find(v => PREF.test(v.name) && /^en-(US|GB)/i.test(v.lang)) || m.find(v => PREF.test(v.name)) || m[0]; };
  const chosen = l => voicesFor(l).find(v => v.voiceURI === ui.voice[l]) || (ui.voice[l] === 'female' ? null : autoMale(l));
  if (synth) {
    synth.getVoices();
    const original = synth.speak.bind(synth);
    synth.speak = u => {
      const v = chosen((u.lang || 'en').slice(0, 2).toLowerCase());
      if (v) { u.voice = v; u.lang = v.lang; u.pitch = 1; }
      if (ui.pitch && ui.pitch !== 1) u.pitch = ui.pitch;
      original(u);
    };
  }

  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.className = 'max-w-5xl mx-auto px-4 pt-3 flex items-center gap-1.5';
    const link = (l, href, text) => `<a href="${href}" data-lang="${l}" class="px-3 py-2 rounded-xl text-sm font-semibold border ${page === l ? 'bg-violet-600 border-transparent text-white' : 'border-white/15 text-slate-300'}">${text}</a>`;
    bar.innerHTML = link('en', 'index.html', 'English') + link('ar', 'arabic.html', 'العربية') + link('hf', 'hifz.html', '📖 Хифз') +
      '<button type="button" id="ui-open" class="ml-auto px-3 py-2 rounded-xl text-sm font-semibold border border-white/15 text-slate-300">⚙</button>';
    document.body.prepend(bar);
    bar.querySelectorAll('a').forEach(a => a.onclick = () => { ui.lang = a.dataset.lang; save(); });

    const box = document.createElement('div');
    box.className = 'hidden fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/60';
    document.body.appendChild(box);
    const select = (l, title) => {
      const list = synth ? voicesFor(l) : [];
      const opt = v => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === ui.voice[l] ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`;
      const fun = list.filter(v => NOVELTY.test(v.name)), men = list.filter(v => isMale(v.name) && !fun.includes(v)), women = list.filter(v => FEMALE.test(v.name) && !men.includes(v) && !fun.includes(v)), rest = list.filter(v => !men.includes(v) && !women.includes(v) && !fun.includes(v));
      const grp = (t, a) => a.length ? `<optgroup label="${t}">${a.map(opt).join('')}</optgroup>` : '';
      return `<label class="block text-sm mt-4">${title}
        <select data-voice="${l}" class="w-full mt-1 rounded-xl p-2 border border-white/15" style="background:rgb(var(--panel));color:rgb(var(--text))">
          <option value="">${men.length ? 'Авто: мужской голос' : 'Голос по умолчанию'}</option>
          ${grp('👨 Мужские', men)}${grp('👩 Женские', women)}${grp('Другие', rest)}${grp('Шуточные (роботы)', fun)}
        </select></label>
        <div class="text-xs text-slate-400 mt-1">Найдено голосов: ${list.length}, мужских: ${men.length}${men.length ? '' : '. Мужских нет: скачайте их в настройках телефона (см. ниже)'}</div>
        <button type="button" data-test="${l}" class="mt-2 text-sm underline">🔊 Проверить голос</button>`;
    };
    function render() {
      box.innerHTML = `<div class="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl p-5 border border-white/15" style="background:rgb(var(--panel));color:rgb(var(--text))">
        <div class="flex justify-between items-center"><b class="text-lg">⚙ Настройки</b><button type="button" data-close class="px-3 py-1">✕</button></div>
        <div class="text-sm mt-3 mb-1">Тема</div>
        <div class="grid grid-cols-3 gap-2">${[['calm', '🌙 Спокойная'], ['light', '☀ Светлая'], ['rose', '🌸 Розовая']].map(([k, t]) => `<button type="button" data-th="${k}" class="p-2 rounded-xl border text-sm ${ui.theme === k ? 'border-violet-400 bg-violet-500/20' : 'border-white/15'}">${t}</button>`).join('')}</div>
        ${select('en', 'Английский голос')}${select('ar', 'Арабский голос')}
        <label class="block text-sm mt-4">Тембр голоса
          <select data-pitch class="w-full mt-1 rounded-xl p-2 border border-white/15" style="background:rgb(var(--panel));color:rgb(var(--text))">
            ${[[1, 'Обычный'], [0.85, 'Чуть ниже'], [0.7, 'Ниже (глубже)'], [1.15, 'Выше']].map(([v, t]) => `<option value="${v}" ${(ui.pitch || 1) === v ? 'selected' : ''}>${t}</option>`).join('')}
          </select></label>
        <p class="text-xs text-slate-400 mt-4">Список голосов берётся из телефона. Мужские голоса стоят по умолчанию. Если мужских в списке нет, добавьте их на iPhone: Настройки → Универсальный доступ → Устный контент → Голоса. Браузер показывает не все из них.</p></div>`;
    }
    bar.querySelector('#ui-open').onclick = () => { render(); box.classList.remove('hidden'); };
    box.onclick = e => {
      if (e.target === box || e.target.closest('[data-close]')) return box.classList.add('hidden');
      const th = e.target.closest('[data-th]'), test = e.target.closest('[data-test]');
      if (th) { ui.theme = th.dataset.th; save(); applyTheme(); render(); }
      if (test && synth) {
        const l = test.dataset.test, u = new SpeechSynthesisUtterance(l === 'ar' ? 'السلام عليكم، كيف حالك؟' : 'Hello! Nice to meet you. How are you today?');
        u.lang = l === 'ar' ? 'ar-SA' : 'en-US'; u.rate = 0.9; synth.cancel(); synth.speak(u);
      }
    };
    box.onchange = e => { const pt = e.target.closest('[data-pitch]'); if (pt) { ui.pitch = parseFloat(pt.value); save(); return; } const s = e.target.closest('[data-voice]'); if (s) { ui.voice[s.dataset.voice] = s.value; save(); } };
    if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', () => { if (!box.classList.contains('hidden')) render(); });
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
