// Хифз · Джуз 30. Три этапа: «чистый старт» (таджвид) → «жёсткий цикл» → ежедневная мураджаа.
// Правила цикла заданы пользователем в спецификации; размер круга, штраф и прочее настраиваются.
(() => {
  'use strict';
  const J = window.JUZ30;
  const AY = new Map(J.ayahs.map(a => [a.k, a]));
  const PAGES = [...new Set(J.ayahs.map(a => a.p))];
  const byPage = p => J.ayahs.filter(a => a.p === p);
  const RECITERS = { alafasy: ['Мишари аль-Афаси', 'Alafasy_128kbps'], dosari: ['Ясир ад-Даусари', 'Yasser_Ad-Dussary_128kbps'] };
  const INTERVALS = [1, 3, 7, 14, 30, 60];
  const FINAL_N = 3;      // сколько раз прочитать весь блок по памяти в конце
  const KEY = 'linguaforge_hifz';

  /* ---------- правила таджвида из разметки ---------- */
  const RULES = {
    g: ['Гунна', 'носовой призвук на нун и мим с шаддой, около 2 счётов'],
    h: ['Хамза соединения', 'при слитном чтении не произносится'],
    s: ['Немая буква', 'не произносится'],
    l: ['Лям артикля (шамсия)', 'лям не читается, следующая буква удваивается'],
    n: ['Мадд табии', 'естественное удлинение, 2 счёта'],
    p: ['Мадд джаиз мунфасыль', 'допустимое удлинение перед хамзой в следующем слове, обычно 4–5 счётов'],
    m: ['Мадд лязим', 'обязательное долгое удлинение, 6 счётов'],
    o: ['Мадд ваджиб муттасыль', 'удлинение перед хамзой в том же слове, 4–5 счётов'],
    q: ['Калькаля', 'отскок на буквах ق ط ب ج د при сукуне'],
    c: ['Ихфа шафавий', 'скрытое произношение мим сакина перед ب, с гунной'],
    f: ['Ихфа', 'скрытое произношение нун сакина и танвина, с гунной'],
    w: ['Идгам шафавий', 'слияние мим сакина с мим'],
    i: ['Икляб', 'нун сакина или танвин превращается в мим перед ب, с гунной'],
    a: ['Идгам с гуннай', 'слияние нун сакина или танвина с буквами ي ن م و'],
    u: ['Идгам без гунны', 'слияние нун сакина или танвина с буквами ل ر'],
    d: ['Идгам мутаджанисейн', 'слияние близких по месту выхода букв'],
    b: ['Идгам мутакарибейн', 'слияние близких по выходу и признакам букв']
  };
  const MAKHRAJ = {
    'ع': 'середина горла, с голосом', 'ح': 'середина горла, без голоса', 'خ': 'верх горла, без голоса', 'غ': 'верх горла, с голосом',
    'ق': 'самая задняя часть языка касается нёба, звук глубже, чем «к»', 'ط': 'тяжёлая «т»: язык приподнят к нёбу', 'ص': 'тяжёлая «с»',
    'ض': 'край языка у коренных зубов, тяжёлый звук', 'ظ': 'кончик языка между зубами, тяжёлый звук', 'ث': 'кончик языка между зубами, без голоса', 'ذ': 'кончик языка между зубами, с голосом'
  };

  /* ---------- состояние ---------- */
  const today = () => new Date().toLocaleDateString('sv-SE');
  const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };
  const def = { cfg: { n: 33, penalty: 'reset', pace: 'page', reciter: 'alafasy', rest: 5, recent: 3, strict: true, dir: 'fwd' }, ay: {}, pg: {}, days: {}, ses: null, rc: null, off: {} };
  let H = def;
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); H = { ...def, ...s, cfg: { ...def.cfg, ...(s.cfg || {}) } }; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} };
  const A = k => H.ay[k] || (H.ay[k] = { m: null, mis: 0, weak: false, clean: 0 });
  const P = p => H.pg[p] || (H.pg[p] = { m: null, rev: 0, due: null });
  const DAY = () => H.days[today()] || (H.days[today()] = { new: false, rec: {}, man: {}, weak: {} });

  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const arNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const p3 = n => String(n).padStart(3, '0');
  const $ = s => document.querySelector(s);
  const app = $('#app');
  let toastT;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => t.style.display = 'none', 2800); }

  const tj = a => esc(a.j).replace(/\[([a-z])\[([^\]]*)\]/g, (m, c, x) => `<span class="tj tj-${c}">${x}</span>`);
  const plain = a => a.j.replace(/\[[a-z]\[([^\]]*)\]/g, '$1');
  const surahOf = p => J.sn[byPage(p)[0].s];
  const order = () => H.cfg.dir === 'rev' ? [...PAGES].reverse() : PAGES;
  const pageDone = p => !!P(p).m;
  const curPage = () => order().find(p => !pageDone(p));
  const label = (a) => `${J.sn[a.s]} ${a.n}`;

  function newChunk() {
    const p = curPage(); if (p == null) return null;
    const all = byPage(p), left = all.filter(a => !A(a.k).m);
    const size = H.cfg.pace === 'half' ? Math.ceil(all.length / 2) : all.length;
    return { p, ayahs: left.slice(0, size) };
  }
  const recentPages = () => PAGES.filter(pageDone).sort((a, b) => P(b).m - P(a).m).slice(0, H.cfg.recent);
  const manzilPages = () => { const r = new Set(recentPages()); return PAGES.filter(p => pageDone(p) && !r.has(p) && P(p).due && P(p).due <= today()); };
  const weakAyahs = () => J.ayahs.filter(a => A(a.k).weak).slice(0, 8);
  const isRest = () => new Date().getDay() === +H.cfg.rest;
  function pending() {
    const d = DAY();
    return recentPages().filter(p => !d.rec[p]).map(p => ['rec', p]).concat(manzilPages().filter(p => !d.man[p]).map(p => ['man', p]));
  }
  function newLock() {
    if (!newChunk()) return 'Весь джуз выучен, мааша’Аллах!';
    if (isRest()) return 'Разгрузочный день: новое не учим, закрываем повторение.';
    if (H.cfg.strict && pending().length) return `Сначала повторение: осталось ${pending().length}.`;
    if (DAY().new && !H.ses) return 'Новое на сегодня выполнено.';
    return '';
  }

  /* ---------- звук ---------- */
  const au = new Audio(); let blobUrl = null, onEnd = null, playingKey = null;
  const url = (k, r) => { const a = AY.get(k); return `https://everyayah.com/data/${RECITERS[r][1]}/${p3(a.s)}${p3(a.n)}.mp3`; };
  async function srcFor(u, r) {
    try { const c = await caches.open('lf-audio-' + r), hit = await c.match(u); if (hit) { if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = URL.createObjectURL(await hit.blob()); return blobUrl; } } catch (e) {}
    return u;
  }
  async function playAyah(k, r, cb) {
    r = r || H.cfg.reciter; au.pause(); playingKey = k; onEnd = cb || null;
    au.src = await srcFor(url(k, r), r);
    au.play().catch(() => { toast('Не удалось включить запись. Нужен интернет или скачанный пакет.'); playingKey = null; paintPlaying(); });
    paintPlaying();
  }
  const finish = () => { const k = playingKey, cb = onEnd; playingKey = null; onEnd = null; paintPlaying(); if (cb) cb(k); };
  au.onended = finish;
  au.ontimeupdate = () => { if (playingKey && au.duration && au.currentTime / au.duration >= 0.97) finish(); }; // запас на случай, если браузер не пришлёт ended
  function paintPlaying() { document.querySelectorAll('[data-row]').forEach(e => e.classList.toggle('playing', e.dataset.row === playingKey)); }
  const stopAudio = () => { au.pause(); playingKey = null; onEnd = null; };

  async function downloadPack(r, onProg) {
    const c = await caches.open('lf-audio-' + r); let done = 0, fail = 0;
    const list = J.ayahs.map(a => url(a.k, r));
    const work = async () => { while (list.length) { const u = list.pop(); try { if (!(await c.match(u))) { const resp = await fetch(u); if (!resp.ok) throw 0; await c.put(u, resp); } } catch (e) { fail++; } onProg(++done, J.ayahs.length, fail); } };
    await Promise.all([work(), work(), work(), work()]);
    H.off[r] = fail === 0; save(); return fail;
  }

  /* ---------- главный экран ---------- */
  let home = false; // true: показать главный экран, не сбрасывая начатое заучивание
  function render() {
    stopAudio();
    if (!H.ses && !H.rc) home = false;
    app.innerHTML = home ? viewHome() : H.ses ? viewSession() : H.rc ? viewRecall() : viewHome();
    paintPlaying();
  }
  const bar = (v, m) => `<div class="bar"><div style="width:${m ? Math.round(v / m * 100) : 0}%"></div></div>`;

  function viewHome() {
    const mastered = J.ayahs.filter(a => A(a.k).m).length, pdone = PAGES.filter(pageDone).length;
    const lock = newLock(), ch = newChunk(), pend = pending(), weak = weakAyahs(), d = DAY();
    const resume = H.ses;
    return `<div class="space-y-4">
      <div class="glass p-5"><div class="flex items-center justify-between gap-3"><div><div class="text-xs uppercase tracking-wide opacity-60">Хифз · Джуз 30 (стр. 582–604)</div><h1 class="text-2xl font-bold">План на сегодня</h1></div><div class="text-right text-sm opacity-80">${pdone}/23 стр.<br>${mastered}/564 аятов</div></div>
        <div class="mt-3">${bar(mastered, 564)}</div></div>

      <div class="glass p-5"><div class="font-semibold">1 · Новое</div>
        ${ch ? `<div class="text-sm opacity-80 mt-1">Стр. ${ch.p} · ${esc(surahOf(ch.p))} · ${ch.ayahs.length} ${ch.ayahs.length === 1 ? 'аят' : 'аятов'}: ${esc(label(ch.ayahs[0]))}${ch.ayahs.length > 1 ? ' – ' + (ch.ayahs[ch.ayahs.length - 1].s === ch.ayahs[0].s ? ch.ayahs[ch.ayahs.length - 1].n : label(ch.ayahs[ch.ayahs.length - 1])) : ''}</div>` : ''}
        ${lock && !resume ? `<div class="text-sm mt-2 text-amber-400">🔒 ${esc(lock)}</div>` : ''}
        <button class="btn btn-go mt-3 w-full" data-act="${resume ? 'resume' : 'startnew'}" ${lock && !resume ? 'disabled' : ''}>${resume ? '▶ Продолжить заучивание' : 'Начать'}</button></div>

      <div class="glass p-5"><div class="font-semibold">2 · Недавнее (последние ${H.cfg.recent} стр.)</div>
        ${recentPages().length ? `<div class="text-sm opacity-80 mt-1">${recentPages().map(p => `<span class="${d.rec[p] ? 'text-emerald-400' : ''}">${d.rec[p] ? '✓ ' : '○ '}стр. ${p}</span>`).join(' · ')}</div>
        <button class="btn mt-3 w-full" data-act="startrec" ${recentPages().every(p => d.rec[p]) ? 'disabled' : ''}>Повторить подряд</button>` : '<div class="text-sm opacity-70 mt-1">Появится после первой выученной страницы.</div>'}</div>

      <div class="glass p-5"><div class="font-semibold">3 · Старое по кругу</div>
        ${manzilPages().length ? `<div class="text-sm opacity-80 mt-1">${manzilPages().map(p => `<span class="${d.man[p] ? 'text-emerald-400' : ''}">${d.man[p] ? '✓ ' : '○ '}стр. ${p}</span>`).join(' · ')}</div>
        <button class="btn mt-3 w-full" data-act="startman" ${manzilPages().every(p => d.man[p]) ? 'disabled' : ''}>Повторить по расписанию</button>` : '<div class="text-sm opacity-70 mt-1">На сегодня старых страниц нет.</div>'}</div>

      <div class="glass p-5"><div class="font-semibold">⚠ Слабые места ${weak.length ? `(${weak.length})` : ''}</div>
        ${weak.length ? `<div class="text-sm opacity-80 mt-1">${weak.map(a => esc(label(a))).join(' · ')}</div><button class="btn mt-3 w-full" data-act="startweak">Проверить слабые места</button>` : '<div class="text-sm opacity-70 mt-1">Пока нет. Аяты, где вы ошибались, появятся здесь.</div>'}</div>

      <div class="glass p-5"><div class="font-semibold mb-2">Страницы</div>
        <div class="grid grid-cols-6 gap-1.5 text-sm text-center">${order().map(p => { const done = pageDone(p), cur = p === curPage(), w = byPage(p).some(a => A(a.k).weak); return `<div class="rounded-lg py-1.5 border ${done ? 'bg-emerald-500/20 border-emerald-500/50' : cur ? 'border-amber-400' : 'border-white/10 opacity-60'}">${p}${w ? '<span class="text-amber-400">•</span>' : ''}</div>`; }).join('')}</div></div>

      <div class="glass p-5"><div class="font-semibold">Звук без интернета</div>
        <p class="text-sm opacity-70 mt-1">Скачайте записи всего джуза (564 аята) для выбранного чтеца: ${RECITERS[H.cfg.reciter][0]}.</p>
        <div class="bar mt-3 hidden" id="dl-bar"><div style="width:0%"></div></div><div class="text-sm mt-2" id="dl-txt">${H.off[H.cfg.reciter] ? '✅ Скачано, работает без интернета' : ''}</div>
        <button class="btn mt-3 w-full" data-act="download" ${H.off[H.cfg.reciter] ? 'disabled' : ''}>⬇ Скачать звук джуза 30</button></div>

      <details class="glass p-5"><summary class="font-semibold cursor-pointer">⚙ Настройки заучивания</summary>
        <div class="grid gap-3 mt-4 text-sm">${[
          ['n', 'Размер круга (повторов)', [[10, '10'], [20, '20'], [33, '33']]],
          ['penalty', 'При ошибке', [['reset', 'Сбросить счётчик'], ['back5', 'Откат на 5']]],
          ['pace', 'Новое в день', [['page', '1 страница'], ['half', 'Пол-страницы']]],
          ['reciter', 'Чтец', Object.entries(RECITERS).map(([k, r]) => [k, r[0]])],
          ['recent', 'Недавних страниц', [[3, '3'], [4, '4'], [5, '5']]],
          ['rest', 'Разгрузочный день', [[5, 'Пятница'], [6, 'Суббота'], [0, 'Воскресенье'], [1, 'Понедельник'], [2, 'Вторник'], [3, 'Среда'], [4, 'Четверг']]],
          ['strict', 'Блокировать новое при долге', [[true, 'Да'], [false, 'Нет']]],
          ['dir', 'Порядок страниц' + (J.ayahs.some(a => A(a.k).m) ? ' (после начала не меняется)' : ''), [['fwd', 'С 582 вперёд'], ['rev', 'С конца (604 → 582)']]]
        ].map(([k, t, o]) => `<label>${t}<select data-cfg="${k}" ${k === 'dir' && J.ayahs.some(a => A(a.k).m) ? 'disabled' : ''} class="w-full mt-1 rounded-xl p-2 border border-white/20" style="background:rgb(var(--panel));color:rgb(var(--text));font-size:16px">${o.map(([v, tt]) => `<option value="${v}" ${String(H.cfg[k]) === String(v) ? 'selected' : ''}>${tt}</option>`).join('')}</select></label>`).join('')}</div></details>

      <p class="text-xs opacity-60">Приложение помогает с порядком и повторением. Правильность произношения и таджвида проверяет только живой учитель. Цветная разметка и перевод взяты из открытых данных; у части аятов разметка недоступна.</p>
    </div>`;
  }

  /* ---------- заучивание: этап 1 (таджвид) и этап 2 (цикл) ---------- */
  function startNew() {
    const ch = newChunk(); if (!ch) return;
    const keys = ch.ayahs.map(a => a.k), steps = [];
    keys.forEach((k, i) => {
      steps.push({ t: 'ay', i, ph: 'sight' }, { t: 'ay', i, ph: 'mem' });
      if (i > 0) steps.push({ t: 'link', a: i - 1, b: i });
    });
    steps.push({ t: 'whole' });
    H.ses = { keys, steps, idx: 0, c: 0, stage: 'taj', listened: [], ok: false, reveal: false, last: 0 };
    save(); render();
  }
  const need = st => st.t === 'whole' ? FINAL_N : H.cfg.n;
  function stepTitle(s, st) {
    if (st.t === 'ay') return `Аят ${st.i + 1} из ${s.keys.length} · ${st.ph === 'sight' ? 'читаем глядя в мусхаф' : 'читаем по памяти'}`;
    if (st.t === 'link') return `Связка аятов ${st.a + 1} + ${st.b + 1} · по памяти`;
    return 'Весь блок целиком · по памяти';
  }
  function viewSession() {
    const s = H.ses, ayahs = s.keys.map(k => AY.get(k));
    const head = `<div class="flex items-center justify-between mb-3"><button class="btn" data-act="exit">← Выйти</button><div class="text-sm opacity-70">Стр. ${ayahs[0].p} · ${esc(J.sn[ayahs[0].s])}</div></div>`;
    if (s.stage === 'taj') {
      const codes = new Set(); ayahs.forEach(a => { if (!a.x) for (const m of a.j.matchAll(/\[([a-z])\[/g)) codes.add(m[1]); });
      const letters = [...new Set(ayahs.flatMap(a => [...plain(a)]).filter(c => MAKHRAJ[c]))];
      const allHeard = s.keys.every(k => s.listened.includes(k));
      return head + `<div class="glass p-5 mb-4"><div class="font-semibold">Этап 1 · Чистый старт</div>
        <p class="text-sm opacity-80 mt-1">Прослушайте каждый аят полностью. Следите за цветами таджвида, затем подтвердите, что произношение разобрано.</p>
        <div class="flex gap-2 mt-3 text-sm">${Object.entries(RECITERS).map(([k, r]) => `<button class="btn ${H.cfg.reciter === k ? 'btn-go' : ''}" data-act="reciter" data-r="${k}">${r[0]}</button>`).join('')}</div></div>
        <div class="space-y-3">${ayahs.map(a => `<div class="glass p-4" data-row="${a.k}"><div class="ar text-3xl">${tj(a)} ﴿${arNum(a.n)}﴾</div>
          <div class="text-sm opacity-70 mt-2">${esc(a.r)}</div>${a.x ? '<div class="text-xs opacity-50 mt-1">Цветная разметка для этого аята недоступна.</div>' : ''}
          <button class="btn mt-3" data-act="play" data-k="${a.k}">${s.listened.includes(a.k) ? '✓ ' : '🔊 '}Слушать</button></div>`).join('')}</div>
        ${codes.size ? `<div class="glass p-4 mt-4"><div class="font-semibold mb-2">Правила таджвида в этом блоке</div><div class="space-y-1.5 text-sm">${[...codes].map(c => `<div><span class="tj tj-${c} font-bold">●</span> <b>${RULES[c][0]}</b>: ${RULES[c][1]}</div>`).join('')}</div></div>` : ''}
        ${letters.length ? `<div class="glass p-4 mt-4"><div class="font-semibold mb-2">Сложные буквы</div><div class="space-y-1 text-sm">${letters.map(c => `<div><span class="ar text-xl">${c}</span> ${MAKHRAJ[c]}</div>`).join('')}</div><div class="text-xs opacity-60 mt-2">Это краткие подсказки, точный махрадж покажет учитель.</div></div>` : ''}
        <label class="flex items-center gap-3 mt-4 text-sm"><input type="checkbox" id="taj-ok" ${s.ok ? 'checked' : ''} ${allHeard ? '' : 'disabled'}> Я прослушал все аяты и разобрал произношение</label>
        <button class="btn btn-go w-full mt-3 big" data-act="tocycle" ${allHeard && s.ok ? '' : 'disabled'}>Перейти к заучиванию</button>
        ${allHeard ? '' : '<div class="text-xs opacity-60 mt-2 text-center">Кнопка откроется, когда каждый аят будет прослушан до конца.</div>'}`;
    }
    const st = s.steps[s.idx], N = need(st), hide = st.t !== 'ay' || st.ph === 'mem';
    const show = st.t === 'ay' ? [ayahs[st.i]] : st.t === 'link' ? [ayahs[st.a], ayahs[st.b]] : ayahs;
    const text = show.map(a => `<span data-row="${a.k}">${tj(a)} ﴿${arNum(a.n)}﴾</span>`).join(' ');
    return head + `<div class="glass p-5"><div class="flex justify-between text-sm opacity-70"><span>${stepTitle(s, st)}</span><span>шаг ${s.idx + 1}/${s.steps.length}</span></div>
      <div class="bar mt-2"><div style="width:${Math.round(s.idx / s.steps.length * 100)}%"></div></div>
      <div class="my-5 min-h-[7rem] flex items-center justify-center text-center">${hide && !s.reveal ? '<div class="opacity-60 text-lg">🔒 Читайте по памяти<br><span class="text-sm">текст скрыт</span></div>' : `<div class="ar text-3xl w-full">${text}</div>`}</div>
      ${s.reveal ? '<div class="text-sm text-amber-400 text-center mb-3">Сверьтесь с текстом и продолжайте. Счётчик уже обновлён.</div>' : ''}
      <div class="text-center text-5xl font-bold my-3">${s.c}<span class="text-2xl opacity-50"> / ${N}</span></div>
      ${s.reveal ? '<button class="btn btn-go w-full big" data-act="cont">Продолжить</button>' : `<button class="btn btn-go w-full big" data-act="tick">✓ Прочитал</button>
        <div class="grid grid-cols-2 gap-2 mt-2"><button class="btn" data-act="hear">🔊 Послушать</button>${hide ? '<button class="btn btn-bad" data-act="err">Ошибся / Подсмотреть</button>' : '<button class="btn" data-act="peek" disabled>—</button>'}</div>`}
      <div class="text-xs opacity-60 mt-3 text-center">${hide ? `Ошибка ${H.cfg.penalty === 'reset' ? 'обнуляет счётчик' : 'откатывает на 5 повторов'}, аят попадёт в слабые места.` : 'Читайте вслух, глядя в мусхаф.'}</div></div>`;
  }
  function tick() {
    const s = H.ses, st = s.steps[s.idx], now = Date.now();
    if (now - s.last < 600) return; s.last = now;
    if (++s.c >= need(st)) { s.idx++; s.c = 0; if (s.idx >= s.steps.length) return finishSession(); }
    save(); render();
  }
  function mistake(keys) {
    keys.forEach(k => { const a = A(k); a.mis++; a.weak = true; a.clean = 0; });
  }
  function finishSession() {
    const s = H.ses, d = DAY(); const t = Date.now();
    s.keys.forEach(k => { A(k).m = t; });
    PAGES.forEach(p => { if (!pageDone(p) && byPage(p).every(a => A(a.k).m)) { const ps = P(p); ps.m = t; ps.rev = 0; ps.due = inDays(1); } });
    d.new = true; H.ses = null; save(); render(); toast('✅ Блок закрыт. Мааша’Аллах!');
  }

  /* ---------- повторение: недавнее, старое, слабые места ---------- */
  function startRc(kind) {
    const d = DAY();
    const q = kind === 'rec' ? recentPages().filter(p => !d.rec[p]) : kind === 'man' ? manzilPages().filter(p => !d.man[p]) : weakAyahs().map(a => a.k);
    if (!q.length) return;
    H.rc = { kind, q, i: 0, shown: false, picking: false, picks: [] }; save(); render();
  }
  function viewRecall() {
    const r = H.rc, id = r.q[r.i], isPage = r.kind !== 'weak';
    const ayahs = isPage ? byPage(id) : [AY.get(id)];
    const title = r.kind === 'rec' ? 'Недавнее' : r.kind === 'man' ? 'Старое по кругу' : 'Слабое место';
    const head = `<div class="flex items-center justify-between mb-3"><button class="btn" data-act="exit">← Выйти</button><div class="text-sm opacity-70">${title} · ${r.i + 1}/${r.q.length}</div></div>`;
    const name = isPage ? `Страница ${id} · ${esc(surahOf(id))}` : esc(label(ayahs[0]));
    if (!r.shown) return head + `<div class="glass p-5 text-center"><div class="text-xl font-bold">${name}</div>
      <p class="text-sm opacity-70 my-4">Прочитайте ${isPage ? 'страницу' : 'аят'} по памяти вслух. Затем проверьте себя по тексту.</p>
      <button class="btn btn-go w-full big" data-act="reveal">Показать текст</button>
      ${isPage ? '' : '<button class="btn w-full mt-2" data-act="hear1">🔊 Послушать</button>'}</div>`;
    if (r.picking) return head + `<div class="glass p-5"><div class="font-semibold mb-3">Отметьте аяты, где были ошибки</div><div class="space-y-2">${ayahs.map(a => `<button class="w-full text-right p-3 rounded-xl border ${r.picks.includes(a.k) ? 'border-rose-500 bg-rose-500/15' : 'border-white/15'}" data-act="pick" data-k="${a.k}"><span class="ar text-xl">${tj(a)} ﴿${arNum(a.n)}﴾</span></button>`).join('')}</div>
      <button class="btn btn-go w-full mt-4 big" data-act="rate" data-ok="0">Готово</button></div>`;
    return head + `<div class="glass p-5"><div class="text-center font-bold mb-3">${name}</div><div class="ar text-3xl">${ayahs.map(a => `<span data-row="${a.k}">${tj(a)} ﴿${arNum(a.n)}﴾</span>`).join(' ')}</div>
      <div class="grid grid-cols-2 gap-2 mt-5"><button class="btn btn-bad" data-act="wrong">Были ошибки</button><button class="btn btn-go" data-act="rate" data-ok="1">Без ошибок</button></div></div>`;
  }
  function rate(ok) {
    const r = H.rc, id = r.q[r.i], d = DAY();
    if (r.kind === 'weak') {
      const a = A(id); if (ok) { a.clean++; if (a.clean >= 3) { a.weak = false; a.mis = 0; a.clean = 0; } } else { a.clean = 0; a.mis++; }
      d.weak[id] = true;
    } else {
      const ps = P(id), ays = byPage(id);
      if (ok) { ays.forEach(a => { if (A(a.k).weak) { A(a.k).clean++; if (A(a.k).clean >= 3) { A(a.k).weak = false; A(a.k).mis = 0; A(a.k).clean = 0; } } }); ps.rev = Math.min(INTERVALS.length - 1, ps.rev + 1); ps.due = inDays(INTERVALS[ps.rev]); }
      else { mistake(r.picks); ps.rev = 0; ps.due = inDays(1); }
      (r.kind === 'rec' ? d.rec : d.man)[id] = true;
    }
    r.i++; r.shown = false; r.picking = false; r.picks = [];
    if (r.i >= r.q.length) { H.rc = null; toast('✅ Готово'); }
    save(); render();
  }

  /* ---------- события ---------- */
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, s = H.ses, r = H.rc;
    switch (act) {
      case 'startnew': startNew(); break;
      case 'resume': home = false; render(); break;
      case 'startrec': if (s) { toast('Сначала завершите или отложите начатое заучивание'); break; } startRc('rec'); break;
      case 'startman': if (s) { toast('Сначала завершите или отложите начатое заучивание'); break; } startRc('man'); break;
      case 'startweak': if (s) { toast('Сначала завершите или отложите начатое заучивание'); break; } startRc('weak'); break;
      case 'exit': if (r) H.rc = null; home = true; save(); render(); break;
      case 'reciter': H.cfg.reciter = b.dataset.r; save(); render(); break;
      case 'play': playAyah(b.dataset.k, null, k => { if (!s.listened.includes(k)) { s.listened.push(k); save(); const y = window.scrollY; render(); window.scrollTo(0, y); } }); break;
      case 'tocycle': s.stage = 'cycle'; s.c = 0; save(); render(); break;
      case 'tick': tick(); break;
      case 'hear': { const st = s.steps[s.idx], ks = st.t === 'ay' ? [s.keys[st.i]] : st.t === 'link' ? [s.keys[st.a], s.keys[st.b]] : s.keys; const seq = i => { if (i < ks.length) playAyah(ks[i], null, () => seq(i + 1)); }; seq(0); break; }
      case 'err': { s.c = H.cfg.penalty === 'reset' ? 0 : Math.max(0, s.c - 5); const st = s.steps[s.idx]; mistake(st.t === 'ay' ? [s.keys[st.i]] : st.t === 'link' ? [s.keys[st.a], s.keys[st.b]] : s.keys); s.reveal = true; save(); render(); break; }
      case 'cont': s.reveal = false; save(); render(); break;
      case 'reveal': r.shown = true; save(); render(); break;
      case 'hear1': playAyah(r.q[r.i]); break;
      case 'wrong': r.picking = true; save(); render(); break;
      case 'pick': { const k = b.dataset.k, i = r.picks.indexOf(k); i < 0 ? r.picks.push(k) : r.picks.splice(i, 1); save(); render(); break; }
      case 'rate': if (b.dataset.ok === '0' && !r.picks.length) { toast('Отметьте хотя бы один аят'); break; } rate(b.dataset.ok === '1'); break;
      case 'download': {
        const rec = H.cfg.reciter, br = $('#dl-bar'), tx = $('#dl-txt'); b.disabled = true; br.classList.remove('hidden');
        const fail = await downloadPack(rec, (d, t, f) => { br.firstElementChild.style.width = Math.round(d / t * 100) + '%'; tx.textContent = `Скачано ${d} из ${t}${f ? ', ошибок: ' + f : ''}`; });
        tx.textContent = fail ? `Не удалось скачать ${fail} файлов. Нажмите ещё раз.` : '✅ Скачано, работает без интернета'; b.disabled = !fail; break;
      }
    }
  });
  document.addEventListener('change', e => {
    const c = e.target.dataset.cfg;
    if (c) { const v = e.target.value; H.cfg[c] = c === 'strict' ? v === 'true' : /^(n|rest|recent)$/.test(c) ? +v : v; save(); render(); }
    if (e.target.id === 'taj-ok') { H.ses.ok = e.target.checked; save(); render(); }
  });
  window.addEventListener('pagehide', stopAudio);
  if (H.ses && H.ses.stage === 'cycle' && H.rc) H.rc = null;
  render();
})();
