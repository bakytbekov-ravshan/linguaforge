// Интервальное повторение и резервная копия прогресса. Загружается после app.js.
(() => {
  const INTERVALS = [1, 3, 7, 14, 30, 90]; // дни
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; // местная дата, не UTC
  const plus = (ts, n) => { const d = new Date(ts); d.setDate(d.getDate() + n); return key(d); };
  if (!S.srs || typeof S.srs !== 'object') S.srs = {};

  const INDEX = new Map();
  Object.entries(TRACKS).forEach(([t, tr]) => tr.words.forEach(w => INDEX.set(`${t}:${w.w}`, w)));

  // Выученные слова получают расписание, снятые отметки — удаляются из него.
  function sync() {
    let changed = false;
    for (const id in S.learned) if (!S.srs[id]) { S.srs[id] = { step: 0, due: plus(S.learned[id], INTERVALS[0]) }; changed = true; }
    for (const id in S.srs) if (!S.learned[id]) { delete S.srs[id]; changed = true; }
    if (changed) save();
  }
  const dueIds = () => Object.keys(S.srs).filter(id => INDEX.has(id) && S.srs[id].due <= todayKey());

  let queue = [], failed = new Set(), shown = false, typed = '';

  function badge() {
    sync();
    const n = dueIds().length, b = $('#review-badge');
    if (b) { b.textContent = n; b.classList.toggle('hidden', !n); }
  }

  function renderReview() {
    badge();
    const due = dueIds();
    queue = queue.filter(id => due.includes(id) || failed.has(id));
    due.forEach(id => { if (!queue.includes(id)) queue.push(id); });
    renderCardView();
  }

  function renderCardView() {
    const el = $('#review-card');
    if (!queue.length) {
      const next = Object.entries(S.srs).filter(([id]) => INDEX.has(id)).map(([, v]) => v.due).sort()[0];
      el.innerHTML = `<div class="text-center py-10"><div class="text-4xl">🎉</div><div class="text-xl font-bold mt-2">На сегодня повторять нечего</div>
        <p class="text-slate-400 mt-1">${next ? 'Следующее повторение: ' + esc(next.split('-').reverse().join('.')) : 'Отметь слова как выученные в тренажёре — они появятся здесь.'}</p></div>`;
      return;
    }
    const w = INDEX.get(queue[0]);
    const ok = typed.trim().toLowerCase() === w.w.toLowerCase();
    el.innerHTML = `<div class="text-sm text-slate-400 mb-3">Осталось: ${queue.length}</div>
      <div class="text-center text-2xl font-bold my-4">${esc(w.ru)}</div>
      ${shown ? `
        <div class="text-center">
          <div class="text-4xl font-extrabold text-violet-300">${esc(w.w)}</div>
          <div class="text-slate-300 font-mono mt-1">${esc(w.ipa)}</div>
          <button class="btn mt-2" id="rv-say">🔊 Слушать</button>
          <div class="mt-3">${esc(w.ex)}</div><div class="text-sm text-slate-400">${esc(w.exRu)}</div>
          ${typed.trim() ? `<div class="mt-3 ${ok ? 'text-emerald-300' : 'text-rose-300'}">${ok ? '✓ Написано верно' : '✗ Ты написал: ' + esc(typed)}</div>` : ''}
        </div>
        <div class="grid grid-cols-2 gap-3 mt-5"><button class="btn btn-red" id="rv-no">Не помню</button><button class="btn btn-green" id="rv-yes">Знаю</button></div>`
      : `<form id="rv-form" class="space-y-3">
          <input type="text" id="rv-input" class="w-full" style="font-size:16px" placeholder="Напиши по-английски (или вспомни про себя)" autocomplete="off" autocapitalize="off" autocorrect="off">
          <button class="btn btn-primary w-full">Показать ответ</button>
        </form>`}`;
    if (shown) {
      $('#rv-say').onclick = () => speak(w.say || w.w);
      $('#rv-yes').onclick = () => answer(true);
      $('#rv-no').onclick = () => answer(false);
    } else {
      $('#rv-form').onsubmit = e => { e.preventDefault(); typed = $('#rv-input').value; shown = true; renderCardView(); };
    }
  }

  function answer(know) {
    const id = queue.shift(), r = S.srs[id];
    if (know) {
      if (!failed.has(id)) r.step = Math.min(INTERVALS.length - 1, r.step + 1); // после ошибки ступень не растёт
      r.due = plus(Date.now(), INTERVALS[r.step]);
      failed.delete(id);
    } else {
      r.step = 0; r.due = plus(Date.now(), 1);
      failed.add(id); queue.push(id);
    }
    save(); shown = false; typed = ''; badge(); renderCardView();
  }

  $('#backup-save').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...S, arabic: localStorage.getItem('arabic_trainer_v1'), hifz: localStorage.getItem('linguaforge_hifz'), german: localStorage.getItem('lf_german'), quran: localStorage.getItem('linguaforge_quran'), ui: localStorage.getItem('linguaforge_ui'), canada: localStorage.getItem('lf_canada'), listen: localStorage.getItem('lf_listen'), interview: localStorage.getItem('lf_interview'), rules: ['en', 'ar', 'de'].map(l => localStorage.getItem('lf_rules_' + l)) })], { type: 'application/json' }));
    a.download = `linguaforge-backup-${todayKey()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#backup-load').onchange = async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    let data;
    try { data = JSON.parse(await file.text()); } catch (err) { data = null; }
    if (!obj(data) || !obj(data.learned)) { toast('Это не файл резервной копии LinguaForge'); return; }
    if (!confirm('Заменить текущий прогресс данными из файла?')) return;
    if (typeof data.arabic === 'string') localStorage.setItem('arabic_trainer_v1', data.arabic);
    if (typeof data.hifz === 'string') localStorage.setItem('linguaforge_hifz', data.hifz);
    if (typeof data.quran === 'string') localStorage.setItem('linguaforge_quran', data.quran);
    if (typeof data.ui === 'string') localStorage.setItem('linguaforge_ui', data.ui);
    if (typeof data.german === 'string') localStorage.setItem('lf_german', data.german);
    if (Array.isArray(data.rules)) ['en', 'ar', 'de'].forEach((l, i) => { if (typeof data.rules[i] === 'string') localStorage.setItem('lf_rules_' + l, data.rules[i]); });
    if (typeof data.canada === 'string') localStorage.setItem('lf_canada', data.canada);
    if (typeof data.interview === 'string') localStorage.setItem('lf_interview', data.interview);
    if (typeof data.listen === 'string') localStorage.setItem('lf_listen', data.listen);
    delete data.quran; delete data.ui; delete data.german; delete data.rules; delete data.canada; delete data.listen; delete data.interview;
    delete data.hifz;
    delete data.arabic;
    S = Object.assign(loadState(), data); save(); location.reload();
  };

  window.renderReview = renderReview;
  window.reviewBadge = badge;
  badge();
  if (S.tab === 'review') showTab('review');

  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
