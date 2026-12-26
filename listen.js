// Аудирование и чтение: сначала слушаем без текста, отвечаем, потом читаем. Тексты лежат в texts.js.
(() => {
  const KEY = 'lf_listen';
  const TEXTS = window.LF_TEXTS || [];
  const LEVELS = ['A1', 'A2', 'B1', 'B2'];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === 'object') return { level: LEVELS.includes(d.level) ? d.level : 'A1', done: d.done || {} }; } catch (e) {} return { level: 'A1', done: {} }; };
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  let open = null, run = 0;

  const stop = () => { run++; if ('speechSynthesis' in window) speechSynthesis.cancel(); };
  // Читаем по предложению: длинный текст целиком браузеры обрывают на середине.
  function play(text, rate) {
    stop();
    const mine = run, parts = text.match(/[^.!?]+[.!?]+["”']?|[^.!?]+$/g) || [text];
    let i = 0;
    const next = () => { if (mine === run && i < parts.length) speak(parts[i++].trim(), { rate, onend: next }); };
    next();
  }

  function list(box) {
    const d = load(), items = TEXTS.filter(t => t.level === d.level);
    box.innerHTML = `<div class="glass p-5 mb-4"><h2 class="text-xl font-bold">🎧 Аудирование и чтение</h2>
      <p class="text-sm text-slate-400 mt-1">1) Слушайте без текста 2–3 раза. 2) Ответьте на вопросы. 3) Откройте текст и проверьте себя.</p>
      <div class="flex flex-wrap gap-2 mt-3">${LEVELS.map(l => `<button class="tabbtn ${l === d.level ? 'active' : ''}" data-level="${l}">${l}</button>`).join('')}</div></div>
      <div class="space-y-2">${items.map(t => `<button class="glass p-4 w-full text-left flex justify-between gap-3" data-text="${t.id}"><span><b>${esc(t.title)}</b><span class="block text-xs text-slate-400">${t.text.split(/\s+/).length} слов</span></span><span class="chip">${d.done[t.id] == null ? 'новый' : d.done[t.id] + ' / ' + t.q.length}</span></button>`).join('')}</div>`;
    box.querySelectorAll('[data-level]').forEach(b => (b.onclick = () => { d.level = b.dataset.level; save(d); list(box); }));
    box.querySelectorAll('[data-text]').forEach(b => (b.onclick = () => { open = TEXTS.find(t => t.id === b.dataset.text); card(box); }));
  }

  function card(box) {
    const t = open;
    box.innerHTML = `<div class="glass p-5">
      <button class="chip" id="ls-back">← к списку</button>
      <div class="text-lg font-extrabold mt-3">${esc(t.level)} · ${esc(t.title)}</div>
      <div class="flex flex-wrap gap-2 mt-3"><button class="btn btn-primary" id="ls-play">🔊 Слушать</button><button class="btn" id="ls-slow">🐢 Медленно</button><button class="btn" id="ls-stop">⏹ Стоп</button></div>
      <form id="ls-form" class="mt-4 space-y-4">${t.q.map((q, i) => `<fieldset data-q="${i}"><legend class="font-semibold text-sm mb-1">${i + 1}. ${esc(q.q)}</legend>${q.options.map((o, j) => `<label class="flex gap-2 items-start p-2 rounded-xl bg-white/5 mt-1 text-sm"><input type="radio" name="q${i}" value="${j}"><span>${esc(o)}</span></label>`).join('')}</fieldset>`).join('')}
        <button class="btn btn-primary w-full" type="submit">Проверить ответы</button></form>
      <div id="ls-result" class="mt-3 text-sm font-semibold" aria-live="polite"></div>
      <button class="btn w-full mt-3" id="ls-show">📖 Показать текст</button>
      <div id="ls-text" class="hidden mt-3"><p class="leading-relaxed" lang="en">${esc(t.text)}</p>
        <button class="chip mt-3" id="ls-tr">Перевод</button><p id="ls-ru" class="hidden text-sm text-slate-400 mt-2">${esc(t.ru)}</p></div></div>`;
    const $q = s => box.querySelector(s);
    $q('#ls-back').onclick = () => { stop(); open = null; list(box); };
    $q('#ls-play').onclick = () => play(t.text, 1);
    $q('#ls-slow').onclick = () => play(t.text, 0.75);
    $q('#ls-stop').onclick = stop;
    $q('#ls-show').onclick = () => $q('#ls-text').classList.toggle('hidden');
    $q('#ls-tr').onclick = () => $q('#ls-ru').classList.toggle('hidden');
    $q('#ls-form').onsubmit = e => {
      e.preventDefault();
      const picked = t.q.map((q, i) => $q(`input[name="q${i}"]:checked`));
      if (picked.some(p => !p)) { $q('#ls-result').textContent = 'Ответьте на все вопросы.'; return; }
      let score = 0;
      t.q.forEach((q, i) => {
        const ok = +picked[i].value === q.answer; if (ok) score++;
        box.querySelectorAll(`input[name="q${i}"]`).forEach(r => {
          const label = r.closest('label');
          label.style.outline = +r.value === q.answer ? '2px solid rgb(52,211,153)' : r.checked ? '2px solid rgb(251,113,133)' : '';
        });
      });
      const d = load(); d.done[t.id] = Math.max(score, d.done[t.id] || 0); save(d);
      $q('#ls-result').textContent = `Правильно: ${score} из ${t.q.length}. ${score === t.q.length ? '🎉' : 'Послушайте ещё раз и посмотрите текст.'}`;
    };
  }

  window.renderListen = () => { const box = document.getElementById('tab-listen'); stop(); if (open) card(box); else list(box); };
  window.stopListen = stop;
  if (typeof S !== 'undefined' && S.tab === 'listen') renderListen(); // вкладка была открыта при прошлом запуске
})();
