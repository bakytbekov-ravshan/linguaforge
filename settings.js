// Общие настройки обеих страниц: язык изучения, тема, голос. Загружается в <head>.
(() => {
  const KEY = 'linguaforge_ui';
  const ui = { theme: 'calm', lang: 'en', voice: { en: '', ar: '', de: '' }, pitch: 1, gem: { on: false, url: '', en: 'Orus', ar: 'Charon' } };
  try { Object.assign(ui, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  ui.gem = Object.assign({ on: false, url: '', en: 'Orus', ar: 'Charon' }, ui.gem || {});
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ui)); } catch (e) {} };
  const page = /arabic\.html$/.test(location.pathname) ? 'ar' : /hifz\.html$/.test(location.pathname) ? 'hf' : /german\.html$/.test(location.pathname) ? 'de' : 'en';

  // Открыли приложение с иконки, а последним был арабский.
  if (page === 'en' && (ui.lang === 'ar' || ui.lang === 'de') && !sessionStorage.getItem(KEY)) { sessionStorage.setItem(KEY, '1'); location.replace(ui.lang === 'ar' ? 'arabic.html' : 'german.html'); }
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
  const MALE = /Daniel|Aaron|Arthur|Alex|Oliver|Gordon|Rishi|Tom\b|Evan|Nathan|Maged|Majed|Tarik|David|Mark|Guy|George|Ryan|Hamed|Naayf|Eddy|Reed|Rocko|Grandpa|Fred|Ralph|Junior|James|Thomas|Lee|Markus|Yannick|Martin|Viktor|Stefan|Conrad|\bMale\b/i;
  const FEMALE = /Samantha|Karen|Moira|Tessa|Ava|Allison|Susan|Zoe|Nicky|Catherine|Martha|Serena|Zira|Hazel|Aria|Jenny|Laila|Mariam|Hoda|Zariyah|Flo|Sandy|Shelley|Grandma|Kathy|Fiona|Veena|Victoria|Anna|Petra|Helena|Katja|Marlene|\bFemale\b/i;
  const voicesFor = l => synth.getVoices().filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(l));
  const isMale = n => MALE.test(n) && !/Female/i.test(n) && !FEMALE.test(n);
  const PREF = /Daniel|Aaron|Arthur|Gordon|Eddy|Reed|Rocko|Alex|Oliver|Rishi|Evan|Nathan|Tom\b|Maged|Majed|Tarik|Hamed|Naayf|Markus|Yannick|Martin|Fred|Ralph/i;
  // Пока голос не выбран вручную, берём мужской (если он есть на устройстве).
  const autoMale = l => { const m = voicesFor(l).filter(v => isMale(v.name) && !NOVELTY.test(v.name)); return m.find(v => PREF.test(v.name) && /^en-(US|GB)/i.test(v.lang)) || m.find(v => PREF.test(v.name)) || m[0]; };
  const chosen = l => voicesFor(l).find(v => v.voiceURI === ui.voice[l]) || (ui.voice[l] === 'female' ? null : autoMale(l));
  // ---- Голоса Gemini через Cloudflare Worker. Ключа в приложении нет, только адрес посредника. ----
  const GEM_M = [['Orus', 'Firm'], ['Charon', 'Informative'], ['Puck', 'Upbeat'], ['Fenrir', 'Excitable'], ['Iapetus', 'Clear'], ['Algenib', 'Gravelly'], ['Rasalgethi', 'Informative'], ['Alnilam', 'Firm'], ['Schedar', 'Even'], ['Achird', 'Friendly'], ['Sadaltager', 'Knowledgeable'], ['Umbriel', 'Easy-going']];
  const GEM_F = [['Kore', 'Firm'], ['Zephyr', 'Bright'], ['Leda', 'Youthful'], ['Aoede', 'Breezy'], ['Sulafat', 'Warm'], ['Vindemiatrix', 'Gentle'], ['Gacrux', 'Mature'], ['Achernar', 'Soft']];
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  const gEl = new Audio();
  let gSeq = 0, gUnlocked = false;
  const gemReady = () => ui.gem.on && /^https:\/\//.test(ui.gem.url || '') && navigator.onLine !== false;
  // iOS разрешает звук только после касания: один раз "разблокируем" общий плеер.
  const unlock = () => { if (gUnlocked) return; gUnlocked = true; gEl.src = SILENT; const p = gEl.play(); if (p && p.catch) p.catch(() => { gUnlocked = false; }); };
  ['pointerdown', 'touchend', 'click'].forEach(ev => document.addEventListener(ev, unlock, { passive: true }));
  const gemFetch = async (text, voice) => {
    const ck = new Request('https://lf.tts/' + voice + '/' + encodeURIComponent(text));
    const cache = 'caches' in window ? await caches.open('lf-tts') : null;
    const hit = cache && await cache.match(ck);
    if (hit) return hit.blob();
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(ui.gem.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, voice }), signal: ctl.signal });
      if (!r.ok) { const d = await r.text().catch(() => ''); throw new Error('HTTP ' + r.status + ' ' + d.slice(0, 120)); }
      const b = await r.blob();
      if (cache) cache.put(ck, new Response(b, { headers: { 'Content-Type': 'audio/wav' } })).catch(() => {});
      return b;
    } finally { clearTimeout(t); }
  };
  const gemStop = () => { gSeq++; try { gEl.pause(); } catch (e) {} };
  // Возвращает true, если озвучил через Gemini; false, если надо вернуться к голосу телефона.
  const gemSpeak = async (u, l) => {
    const seq = ++gSeq, voice = ui.gem[l === 'ar' ? 'ar' : 'en'];
    try {
      const blob = await gemFetch(u.text, voice);
      if (seq !== gSeq) return true; // пока грузилось, озвучку отменили
      const url = URL.createObjectURL(blob);
      gEl.onended = () => { URL.revokeObjectURL(url); if (seq === gSeq && u.onend) u.onend({}); };
      gEl.onerror = () => { URL.revokeObjectURL(url); if (seq === gSeq && u.onerror) u.onerror({ error: 'audio' }); };
      gEl.src = url; gEl.playbackRate = Math.min(2, Math.max(0.5, u.rate || 1)); gEl.preservesPitch = true;
      if (u.onstart) u.onstart({});
      await gEl.play();
      return true;
    } catch (e) { if (seq === gSeq) { ui.gemErr = String(e.message || e); return false; } return true; }
  };

  if (synth) {
    synth.getVoices();
    const original = synth.speak.bind(synth), origCancel = synth.cancel.bind(synth);
    synth.cancel = () => { gemStop(); origCancel(); };
    const deviceSpeak = u => {
      const v = chosen((u.lang || 'en').slice(0, 2).toLowerCase());
      if (v) { u.voice = v; u.lang = v.lang; u.pitch = 1; }
      if (ui.pitch && ui.pitch !== 1) u.pitch = ui.pitch;
      original(u);
    };
    synth.speak = u => {
      const l = (u.lang || 'en').slice(0, 2).toLowerCase();
      if (gemReady() && (l === 'en' || l === 'ar' || l === 'de') && u.text) { gemSpeak(u, l).then(ok => { if (!ok) deviceSpeak(u); }); return; }
      deviceSpeak(u);
    };
    window.__lfGem = { speak: (text, l) => { const u = new SpeechSynthesisUtterance(text); u.lang = l === 'ar' ? 'ar-SA' : 'en-US'; synth.cancel(); synth.speak(u); } };
  }

  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.id = 'lf-bar';
    bar.className = 'max-w-5xl mx-auto px-4 pt-3 flex items-center gap-1.5';
    const link = (l, href, text) => `<a href="${href}" data-lang="${l}" class="px-2.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap border ${page === l ? 'bg-violet-600 border-transparent text-white' : 'border-white/15 text-slate-300'}">${text}</a>`;
    bar.innerHTML = link('en', 'index.html', 'English') + link('ar', 'arabic.html', 'العربية') + link('de', 'german.html', 'Deutsch') + link('hf', 'hifz.html', '📖 Хифз') +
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
    const gemOpts = (sel) => `<optgroup label="👨 Мужские">${GEM_M.map(([n, d]) => `<option value="${n}" ${sel === n ? 'selected' : ''}>${n} · ${d}</option>`).join('')}</optgroup><optgroup label="👩 Женские">${GEM_F.map(([n, d]) => `<option value="${n}" ${sel === n ? 'selected' : ''}>${n} · ${d}</option>`).join('')}</optgroup>`;
    const sty = 'width:100%;margin-top:4px;border-radius:12px;padding:8px;border:1px solid rgba(255,255,255,.15);font-size:16px;background:rgb(var(--panel));color:rgb(var(--text))';
    const gemBlock = () => `<div class="mt-5 p-3 rounded-2xl border border-white/15">
        <label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" data-gem-on ${ui.gem.on ? 'checked' : ''}> ✨ Голоса Gemini (нужен интернет)</label>
        <div class="text-xs text-slate-400 mt-1">Естественные голоса для английского, арабского и немецкого (для немецкого берётся голос, выбранный для английского). Без интернета или при ошибке включается голос телефона.</div>
        <label class="block text-sm mt-3">Адрес посредника (Cloudflare Worker)
          <input data-gem-url type="url" inputmode="url" placeholder="https://...workers.dev" value="${esc(ui.gem.url)}" style="${sty}"></label>
        <label class="block text-sm mt-3">Английский: голос<select data-gem-en style="${sty}">${gemOpts(ui.gem.en)}</select></label>
        <label class="block text-sm mt-3">Арабский: голос<select data-gem-ar style="${sty}">${gemOpts(ui.gem.ar)}</select></label>
        <div class="text-xs text-slate-400 mt-1">Пол голосов указан по описаниям Gemini и опыту, на слух проверьте сами.</div>
        <div class="flex gap-3 mt-2 text-sm"><button type="button" data-gem-test="en" class="underline">▶ Проверить английский</button><button type="button" data-gem-test="ar" class="underline">▶ Проверить арабский</button></div>
        <div id="gem-status" class="text-xs mt-2 text-slate-400"></div></div>`;
    function render() {
      box.innerHTML = `<div class="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl p-5 border border-white/15" style="background:rgb(var(--panel));color:rgb(var(--text))">
        <div class="flex justify-between items-center"><b class="text-lg">⚙ Настройки</b><button type="button" data-close class="px-3 py-1">✕</button></div>
        <div class="text-sm mt-3 mb-1">Тема</div>
        <div class="grid grid-cols-3 gap-2">${[['calm', '🌙 Спокойная'], ['light', '☀ Светлая'], ['rose', '🌸 Розовая']].map(([k, t]) => `<button type="button" data-th="${k}" class="p-2 rounded-xl border text-sm ${ui.theme === k ? 'border-violet-400 bg-violet-500/20' : 'border-white/15'}">${t}</button>`).join('')}</div>
        ${select('en', 'Английский голос')}${select('ar', 'Арабский голос')}${select('de', 'Немецкий голос')}
        <label class="block text-sm mt-4">Тембр голоса
          <select data-pitch class="w-full mt-1 rounded-xl p-2 border border-white/15" style="background:rgb(var(--panel));color:rgb(var(--text))">
            ${[[1, 'Обычный'], [0.85, 'Чуть ниже'], [0.7, 'Ниже (глубже)'], [1.15, 'Выше']].map(([v, t]) => `<option value="${v}" ${(ui.pitch || 1) === v ? 'selected' : ''}>${t}</option>`).join('')}
          </select></label>
        ${gemBlock()}
        <p class="text-xs text-slate-400 mt-4">Список голосов берётся из телефона. Мужские голоса стоят по умолчанию. Если мужских в списке нет, добавьте их на iPhone: Настройки → Универсальный доступ → Устный контент → Голоса. Браузер показывает не все из них.</p></div>`;
    }
    bar.querySelector('#ui-open').onclick = () => { render(); box.classList.remove('hidden'); };
    box.onclick = e => {
      if (e.target === box || e.target.closest('[data-close]')) return box.classList.add('hidden');
      const gt = e.target.closest('[data-gem-test]');
      if (gt) {
        const st = box.querySelector('#gem-status'), l = gt.dataset.gemTest;
        if (!/^https:\/\//.test(ui.gem.url || '')) { st.textContent = 'Сначала вставьте адрес посредника (https://...).'; return; }
        if (!ui.gem.on) { st.textContent = 'Включите галочку «Голоса Gemini».'; return; }
        st.textContent = 'Загружаю голос...'; ui.gemErr = '';
        const u = new SpeechSynthesisUtterance(l === 'ar' ? 'السلام عليكم، كيف حالك اليوم؟' : 'Hello! Nice to meet you. How are you today?');
        u.lang = l === 'ar' ? 'ar-SA' : 'en-US'; u.onstart = () => { st.textContent = '✅ Играет голос Gemini'; };
        gemStop(); gemSpeak(u, l).then(ok => { if (!ok) st.textContent = '⚠ Не получилось: ' + (ui.gemErr || 'нет ответа') + '. Проверьте адрес и ключ в Cloudflare.'; });
        return;
      }
      const th = e.target.closest('[data-th]'), test = e.target.closest('[data-test]');
      if (th) { ui.theme = th.dataset.th; save(); applyTheme(); render(); }
      if (test && synth) {
        const l = test.dataset.test, u = new SpeechSynthesisUtterance(l === 'de' ? 'Hallo! Wie geht es dir heute?' : l === 'ar' ? 'السلام عليكم، كيف حالك؟' : 'Hello! Nice to meet you. How are you today?');
        u.lang = l === 'de' ? 'de-DE' : l === 'ar' ? 'ar-SA' : 'en-US'; u.rate = 0.9; synth.cancel(); synth.speak(u);
      }
    };
    box.oninput = e => { const g = e.target.closest('[data-gem-url]'); if (g) { ui.gem.url = g.value.trim(); save(); } };
    box.onchange = e => {
      const go = e.target.closest('[data-gem-on]'); if (go) { ui.gem.on = go.checked; save(); return; }
      const ge = e.target.closest('[data-gem-en]'); if (ge) { ui.gem.en = ge.value; save(); return; }
      const ga = e.target.closest('[data-gem-ar]'); if (ga) { ui.gem.ar = ga.value; save(); return; } const pt = e.target.closest('[data-pitch]'); if (pt) { ui.pitch = parseFloat(pt.value); save(); return; } const s = e.target.closest('[data-voice]'); if (s) { ui.voice[s.dataset.voice] = s.value; save(); } };
    if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', () => { if (!box.classList.contains('hidden')) render(); });
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
