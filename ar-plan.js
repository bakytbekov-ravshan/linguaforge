// Раздел «План»: цель на год, темп, план дня с таймером, диктант, субботняя проверка, серия дней.
// Использует состояние и функции из arabic.html (S, TRACKS, save, render, normAr, similarity).
(() => {
  const BLOCKS = [['rev', '🔁 Повторение слов', 10, 5, 'review'], ['dlg', '💬 Диалоги и чтение', 20, 10, 'phrases'], ['lis', '🎧 Аудирование', 30, 15, null]];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const day = (d = new Date()) => d.toLocaleDateString('sv-SE');
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const word = k => { const [t, i] = k.split(':'); return TRACKS.find(x => x.id === t)?.words[+i]; };
  const allKeys = () => TRACKS.flatMap(t => t.words.map((_, i) => t.id + ':' + i));
  const learnedKeys = () => Object.keys(S.learned).filter(word);

  function P() {
    if (!S.plan) { const d = new Date(); d.setFullYear(d.getFullYear() + 1); S.plan = { goal: 'Читать Коран и говорить на базовые темы', target: 1500, date: day(d), short: false, tests: [] }; }
    S.act = S.act || {}; S.at = S.at || {}; S.tm = S.tm || { date: day(), left: {}, done: {} };
    if (S.tm.date !== day()) S.tm = { date: day(), left: {}, done: {} };
    return S.plan;
  }
  window.arActive = () => { P(); S.act[day()] = true; save(); };
  window.arLearned = k => { P(); S.at[k] = day(); arActive(); };

  function streak() {
    P(); let n = 0; const d = new Date();
    if (!S.act[day(d)]) d.setDate(d.getDate() - 1); // сегодняшний день ещё не закончился
    while (S.act[day(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function pace() {
    const p = P(), have = learnedKeys().length, left = Math.max(0, p.target - have);
    const days = Math.ceil((new Date(p.date + 'T00:00') - new Date(day() + 'T00:00')) / 864e5);
    const study = Math.max(1, Math.round(days * 6 / 7)); // 6 учебных дней в неделю
    const today = Object.values(S.at).filter(d => d === day()).length;
    return { have, left, days, need: Math.ceil(left / study), today, debt: dueKeys().length };
  }

  window.planBanner = () => {
    const p = P(), x = pace(), sat = new Date().getDay() === 6;
    return `<section class="glass rounded-2xl p-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div><div class="text-xs uppercase tracking-wide text-slate-500">Моя цель</div><div class="font-semibold text-white">${esc(p.goal)}</div>
        <div class="text-sm text-slate-400 mt-1">${x.have} из ${p.target} слов · сегодня новых: ${x.today} из ${x.need}</div></div>
        <div class="text-right"><div class="text-2xl font-bold text-amber-300">🔥 ${streak()}</div><div class="text-xs text-slate-400">дней подряд</div></div>
      </div>
      ${x.debt > 20 ? `<div class="mt-2 text-sm text-amber-200">Накопилось повторение: ${x.debt}. Сначала повторите, потом берите новые слова.</div>` : ''}
      <button data-act="nav" data-id="plan" class="mt-3 px-4 py-2 rounded-xl bg-emerald-500 text-slate-900 font-semibold text-sm">📅 Открыть план дня${sat ? ' · сегодня проверка недели' : ''}</button>
    </section>`;
  };

  /* ---------- Таймер ---------- */
  let timer = null; // { id, end }
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const full = b => (P().short ? b[3] : b[2]) * 60;
  const left = b => timer && timer.id === b[0] ? Math.max(0, Math.round((timer.end - Date.now()) / 1000)) : (S.tm.left[b[0]] ?? full(b));
  setInterval(() => {
    if (!timer) return;
    const b = BLOCKS.find(x => x[0] === timer.id), l = left(b);
    const el = document.querySelector('[data-time="' + timer.id + '"]'); if (el) el.textContent = mmss(l);
    if (l <= 0) { S.tm.done[timer.id] = true; delete S.tm.left[timer.id]; timer = null; arActive(); toast('⏰ Блок закончен. Молодец!', 5000); if (view === 'plan' || view === 'phrases') render(); }
  }, 1000);

  /* ---------- Слушать подряд ---------- */
  let seq = 0, playing = false;
  window.stopPlan = () => { if (playing) { seq++; playing = false; speechSynthesis.cancel(); } };
  function playAll() {
    const t = track(), list = t.phrases.map(p => p[0]).concat(t.words.map(w => w[4]));
    const my = ++seq; playing = true; let i = 0;
    const next = () => {
      if (my !== seq) return;
      if (i >= list.length) { playing = false; render(); return; }
      const u = new SpeechSynthesisUtterance(list[i++]); u.lang = 'ar-SA'; u.rate = 0.85;
      u.onend = () => setTimeout(next, 1200); u.onerror = e => { if (!e || !/cancel|interrupt/.test(e.error)) setTimeout(next, 1200); };
      const el = document.querySelector('#play-now'); if (el) el.textContent = list[i - 1];
      speechSynthesis.speak(u);
    };
    speechSynthesis.cancel(); next();
  }

  /* ---------- Диктант и проверка ---------- */
  let dc = null, qz = null;
  const say = (text, rate) => speak(text, rate || 0.8);
  function startDictation(kind) {
    let items;
    if (kind === 'phrase') items = shuffle(track().phrases.map(p => [p[0], p[2]]).concat(track().words.map(w => [w[4], w[6]])));
    else { const L = learnedKeys(); items = shuffle(L.length >= 5 ? L : track().words.map((_, i) => track().id + ':' + i)).map(k => [word(k)[0], word(k)[2]]); }
    dc = { items: items.slice(0, kind === 'phrase' ? 5 : 10), i: 0, ok: 0, res: null };
    qz = null; render(); say(dc.items[0][0]);
  }
  function startTest() {
    const week = new Date(); week.setDate(week.getDate() - 7); P();
    let pool = learnedKeys().filter(k => (S.at[k] || '') > day(week));
    if (pool.length < 8) pool = learnedKeys();
    if (pool.length < 4) { toast('Для проверки нужно хотя бы 4 выученных слова.'); return; }
    const all = allKeys();
    qz = { q: shuffle(pool).slice(0, 20).map((k, n) => ({ k, listen: n % 2 === 1, opts: shuffle([k, ...shuffle(all.filter(o => o !== k && word(o)[2] !== word(k)[2])).slice(0, 3)]) })), i: 0, ok: 0, ans: null, done: false };
    dc = null; render(); if (qz.q[0].listen) say(word(qz.q[0].k)[0]);
  }
  const btn = 'px-4 py-2 rounded-xl text-sm font-semibold transition';
  function viewDictation() {
    if (!dc) return `<div class="flex flex-wrap gap-2"><button data-pl="dc-word" class="${btn} bg-emerald-500 text-slate-900">Диктант: слова</button><button data-pl="dc-phrase" class="${btn} bg-slate-700 text-white">Диктант: фразы (${track().name})</button></div>
      <p class="text-xs text-slate-500 mt-2">Нужна арабская клавиатура. iPhone: Настройки → Основные → Клавиатура → Клавиатуры → Новые → Арабский. Огласовки набирать не нужно.</p>`;
    if (dc.i >= dc.items.length) return `<div class="text-lg text-white">Результат: ${dc.ok} из ${dc.items.length}</div><button data-pl="dc-close" class="${btn} bg-slate-700 text-white mt-2">Закрыть</button>`;
    const [ar, ru] = dc.items[dc.i];
    return `<div class="text-sm text-slate-400 mb-2">${dc.i + 1} из ${dc.items.length} · слушайте и напишите по-арабски</div>
      <div class="flex gap-2 mb-3"><button data-pl="dc-say" class="${btn} bg-slate-700 text-white">🔊 Ещё раз</button><button data-pl="dc-slow" class="${btn} bg-slate-700 text-white">🐢 Медленно</button></div>
      <input id="dc-in" dir="rtl" lang="ar" autocomplete="off" autocapitalize="off" ${dc.res ? 'disabled value="' + esc(dc.res.typed) + '"' : ''} class="ar w-full rounded-xl p-3 border border-slate-600 bg-slate-900 text-2xl text-white">
      ${dc.res ? `<div class="mt-3 ${dc.res.ok ? 'text-emerald-300' : 'text-rose-300'}">${dc.res.ok ? '✅ Верно' : '❌ Есть ошибки (совпадение ' + dc.res.score + '%)'}</div><div class="ar text-3xl text-white mt-1">${ar}</div><div class="text-slate-300 text-sm">${esc(ru)}</div><button data-pl="dc-next" class="${btn} bg-emerald-500 text-slate-900 mt-3">Дальше →</button>`
        : `<div class="flex gap-2 mt-3"><button data-pl="dc-check" class="${btn} bg-emerald-500 text-slate-900">Проверить</button><button data-pl="dc-close" class="${btn} border border-slate-600 text-slate-300">Закончить</button></div>`}`;
  }
  function viewTest() {
    const p = P(), last = p.tests.slice(-4).reverse().map(t => `${t.d.split('-').reverse().join('.')}: ${t.pct}%`).join(' · ');
    if (!qz) return `<button data-pl="test" class="${btn} bg-emerald-500 text-slate-900">Начать проверку (до 20 вопросов)</button>${last ? `<div class="text-xs text-slate-400 mt-2">Прошлые: ${last}</div>` : ''}`;
    if (qz.done) return `<div class="text-lg text-white">Результат: ${Math.round(qz.ok / qz.q.length * 100)}% (${qz.ok} из ${qz.q.length})</div><button data-pl="test-close" class="${btn} bg-slate-700 text-white mt-2">Закрыть</button>`;
    const q = qz.q[qz.i], w = word(q.k);
    return `<div class="text-sm text-slate-400 mb-2">Вопрос ${qz.i + 1} из ${qz.q.length} · ${q.listen ? 'услышьте и выберите слово' : 'что значит слово?'}</div>
      <div class="text-center my-2">${q.listen && qz.ans === null ? `<button data-pl="q-say" class="${btn} bg-slate-700 text-white">🔊 Слушать</button>` : `<div class="ar text-5xl text-white">${w[0]}</div>`}</div>
      <div class="grid grid-cols-2 gap-2">${q.opts.map(o => { const x = word(o); const cls = qz.ans === null ? 'border-slate-600' : o === q.k ? 'border-emerald-400 bg-emerald-500/15' : o === qz.ans ? 'border-rose-400 bg-rose-500/15' : 'border-slate-700 opacity-50'; return `<button data-pl="q-ans" data-k="${o}" class="p-3 rounded-xl border text-sm ${cls}">${q.listen ? `<span class="ar text-2xl">${x[0]}</span>` : esc(x[2])}</button>`; }).join('')}</div>
      ${qz.ans === null ? '' : `<button data-pl="q-next" class="${btn} bg-emerald-500 text-slate-900 mt-3">Дальше →</button>`}`;
  }

  window.viewPlan = () => {
    const p = P(), x = pace(), total = TRACKS.reduce((s, t) => s + t.words.length, 0);
    const inp = 'w-full mt-1 rounded-xl p-2 border border-slate-600 bg-slate-900 text-white text-base';
    const card = (title, body) => `<section class="glass rounded-2xl p-5"><h2 class="font-semibold text-white mb-3">${title}</h2>${body}</section>`;
    return `<div class="fade-in space-y-4">
      ${card('🎯 Цель', `<label class="block text-sm">Зачем я учу арабский<input data-plan="goal" value="${esc(p.goal)}" class="${inp}"></label>
        <div class="grid grid-cols-2 gap-3 mt-3"><label class="block text-sm">Сколько слов<input data-plan="target" type="number" min="50" max="10000" value="${p.target}" class="${inp}"></label>
        <label class="block text-sm">К какой дате<input data-plan="date" type="date" value="${p.date}" class="${inp}"></label></div>
        <div class="mt-3 text-sm text-slate-300">Выучено <b>${x.have}</b> из ${p.target}. ${x.days > 0 ? `Осталось дней: ${x.days}. Новых слов в день: <b>${x.need}</b> (6 дней в неделю).` : 'Срок прошёл, поставьте новую дату.'} Сегодня: <b>${x.today}</b>.</div>
        ${p.target > total ? `<div class="text-xs text-slate-500 mt-1">В приложении сейчас ${total} слов, остальные добавим позже.</div>` : ''}`)}
      ${card('⏱ План дня', `<label class="flex items-center gap-2 text-sm mb-3"><input type="checkbox" data-plan="short" ${p.short ? 'checked' : ''}> Мало времени: короткий вариант (30 минут вместо 60)</label>
        ${BLOCKS.map(b => `<div class="rounded-xl border ${S.tm.done[b[0]] ? 'border-emerald-500/60' : 'border-slate-700'} p-3 mb-2">
          <div class="flex justify-between text-sm"><span class="text-white">${S.tm.done[b[0]] ? '✅ ' : ''}${b[1]}</span><span data-time="${b[0]}" class="font-mono text-slate-300">${mmss(left(b))}</span></div>
          <div class="flex flex-wrap gap-2 mt-2"><button data-pl="timer" data-b="${b[0]}" class="${btn} bg-slate-700 text-white">${timer && timer.id === b[0] ? '⏸ Пауза' : '▶ Старт'}</button>
          ${b[4] ? `<button data-act="nav" data-id="${b[4]}" class="${btn} border border-slate-600 text-slate-300">Открыть</button>` : `<button data-pl="play" class="${btn} border border-slate-600 text-slate-300">${playing ? '■ Стоп' : '🔊 Слушать подряд: ' + track().name}</button>`}</div></div>`).join('')}
        <div id="play-now" class="ar text-2xl text-center text-slate-200"></div>`)}
      ${trackTabs()}
      ${card('✍️ Диктант', viewDictation())}
      ${card('📝 Проверка недели' + (new Date().getDay() === 6 ? ' · сегодня суббота' : ' · по субботам'), viewTest())}
    </div>`;
  };

  document.addEventListener('input', e => { const f = e.target.closest('[data-plan]'); if (!f || f.type === 'checkbox') return; const k = f.dataset.plan; if (k === 'target') { const n = parseInt(f.value, 10); if (n >= 1) P().target = n; } else if (f.value) P()[k] = f.value; save(); });
  document.addEventListener('change', e => { const f = e.target.closest('[data-plan]'); if (!f) return; if (f.dataset.plan === 'short') { P().short = f.checked; S.tm.left = {}; timer = null; save(); } render(); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'dc-in') document.querySelector('[data-pl="dc-check"]')?.click(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pl]'); if (!b) return;
    const a = b.dataset.pl;
    if (a === 'timer') {
      const bl = BLOCKS.find(x => x[0] === b.dataset.b);
      if (timer) { const cur = BLOCKS.find(x => x[0] === timer.id); S.tm.left[timer.id] = left(cur); const same = timer.id === bl[0]; timer = null; if (same) { save(); render(); return; } }
      const l = S.tm.done[bl[0]] ? full(bl) : left(bl); delete S.tm.done[bl[0]]; timer = { id: bl[0], end: Date.now() + l * 1000 }; save(); render();
    }
    else if (a === 'play') { if (playing) { stopPlan(); render(); } else { playing = true; render(); playAll(); document.querySelector('#play-now').scrollIntoView({ block: 'nearest' }); } }
    else if (a === 'dc-word') startDictation('word');
    else if (a === 'dc-phrase') startDictation('phrase');
    else if (a === 'dc-say') say(dc.items[dc.i][0]);
    else if (a === 'dc-slow') say(dc.items[dc.i][0], 0.55);
    else if (a === 'dc-check') { const typed = document.querySelector('#dc-in').value.trim(); if (!typed) { toast('Сначала напишите то, что услышали.'); return; } const score = similarity(dc.items[dc.i][0], typed); const ok = score === 100; dc.res = { typed, score, ok }; if (ok) dc.ok++; arActive(); render(); }
    else if (a === 'dc-next') { dc.i++; dc.res = null; render(); if (dc.i < dc.items.length) say(dc.items[dc.i][0]); }
    else if (a === 'dc-close') { dc = null; render(); }
    else if (a === 'test') startTest();
    else if (a === 'q-say') say(word(qz.q[qz.i].k)[0]);
    else if (a === 'q-ans') { if (qz.ans !== null) return; qz.ans = b.dataset.k; if (qz.ans === qz.q[qz.i].k) qz.ok++; render(); }
    else if (a === 'q-next') { qz.ans = null; if (++qz.i >= qz.q.length) { qz.done = true; P().tests.push({ d: day(), pct: Math.round(qz.ok / qz.q.length * 100) }); arActive(); } render(); if (!qz.done && qz.q[qz.i].listen) say(word(qz.q[qz.i].k)[0]); }
    else if (a === 'test-close') { qz = null; render(); }
  });
})();
