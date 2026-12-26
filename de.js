/* Немецкий раздел. Прогресс: localStorage 'lf_german'. Ключ слова: "тема:слово". */
(() => {
  const LS = 'lf_german';
  const TRACKS = window.DE_TRACKS || [];
  const app = document.getElementById('app');
  const $ = s => app.querySelector(s);
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const key = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return key(d); };

  const S = Object.assign({ learned: {}, srs: {}, days: {}, tests: [], dlg: {}, track: 0, i: 0, view: 'home', goal: 10 },
    (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} };
  const day = () => S.days[key()] || (S.days[key()] = { new: 0, rev: 0, steps: {}, text: '', sec: 0 });

  const ALL = TRACKS.flatMap(t => t.words.map(w => ({ ...w, id: `${t.key}:${w.w}`, t })));
  const BYID = new Map(ALL.map(w => [w.id, w]));
  const learnedCount = () => Object.keys(S.learned).filter(id => BYID.has(id)).length;
  const dueIds = () => Object.keys(S.srs).filter(id => BYID.has(id) && S.srs[id].due <= key());

  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.style.cssText = 'position:fixed;left:50%;bottom:1.2rem;transform:translateX(-50%);z-index:100;max-width:90vw;padding:.7rem 1.1rem;border-radius:.8rem;background:rgb(var(--panel));border:1px solid var(--a1);text-align:center'; document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => (t.hidden = true), 2600);
  }

  /* ---------- Голос ---------- */
  function speak(text, rate = 0.9, onend) {
    if (!('speechSynthesis' in window)) { toast('Озвучка не поддерживается этим браузером'); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE'; u.rate = rate;
    const v = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('de'));
    if (v) u.voice = v;
    if (onend) u.onend = onend;
    speechSynthesis.speak(u);
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  function listen(btn, cb) {
    if (!SR) { toast('Распознавание речи не поддерживается этим браузером. Напишите ответ текстом.'); return; }
    if (rec) { rec.stop(); return; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    const idle = btn.innerHTML, r = new SR();
    r.lang = 'de-DE'; r.maxAlternatives = 5; r.interimResults = false;
    r.onstart = () => { btn.classList.add('mic-live'); btn.textContent = '🔴 Говорите…'; };
    r.onresult = e => cb([...e.results[0]].map(a => a.transcript));
    r.onerror = e => { if (e.error !== 'aborted') toast(e.error === 'not-allowed' ? 'Разрешите доступ к микрофону' : 'Речь не распознана, попробуйте ещё раз'); };
    r.onend = () => { btn.classList.remove('mic-live'); btn.innerHTML = idle; rec = null; };
    rec = r;
    try { r.start(); } catch (e) { rec = null; }
  }
  const norm = s => String(s).toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/[^a-z0-9]+/g, ' ').trim();
  function sim(a, b) {
    a = norm(a).replace(/ /g, ''); b = norm(b).replace(/ /g, '');
    if (!a || !b) return 0;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return 1 - prev[b.length] / Math.max(a.length, b.length);
  }

  /* ---------- Диалоги ---------- */
  const DIALOGS = [
    { id: 'meet', icon: '👋', title: 'Знакомство', steps: [
      { q: 'Hallo! Wie heißt du?', ru: 'Привет! Как тебя зовут?', model: 'Hallo! Ich heiße Alex.', kw: [['ich'], ['heisse', 'bin', 'name']] },
      { q: 'Woher kommst du?', ru: 'Откуда ты?', model: 'Ich komme aus Kirgisistan.', kw: [['ich'], ['komme', 'aus'], ['kirgisistan', 'kirgistan', 'russland', 'kasachstan', 'usbekistan', 'aus']] },
      { q: 'Wo wohnst du jetzt?', ru: 'Где ты сейчас живёшь?', model: 'Ich wohne in Bischkek.', kw: [['ich'], ['wohne', 'lebe'], ['in']] },
      { q: 'Was machst du beruflich?', ru: 'Кем ты работаешь?', model: 'Ich arbeite als Fahrer.', kw: [['ich'], ['arbeite', 'bin', 'studiere'], ['als', 'student', 'fahrer', 'ingenieur', 'lehrer', 'in', 'bei']] }
    ] },
    { id: 'shop', icon: '🛒', title: 'В магазине', steps: [
      { q: 'Guten Tag! Kann ich Ihnen helfen?', ru: 'Добрый день! Вам помочь?', model: 'Ja, bitte. Ich suche Brot.', kw: [['ja', 'nein', 'bitte', 'danke'], ['suche', 'brauche', 'moechte', 'haette']] },
      { q: 'Möchten Sie noch etwas?', ru: 'Хотите что-нибудь ещё?', model: 'Ja, ich möchte auch Milch.', kw: [['ja', 'nein'], ['moechte', 'brauche', 'auch', 'danke', 'alles']] },
      { q: 'Das macht fünf Euro. Zahlen Sie bar oder mit Karte?', ru: 'С вас 5 евро. Наличными или картой?', model: 'Ich zahle mit Karte, bitte.', kw: [['ich', 'mit', 'bar'], ['karte', 'bar', 'zahle', 'bezahle']] },
      { q: 'Hier ist Ihr Kassenzettel. Schönen Tag noch!', ru: 'Ваш чек. Хорошего дня!', model: 'Danke, gleichfalls! Auf Wiedersehen.', kw: [['danke'], ['gleichfalls', 'auch', 'wiedersehen', 'tschuess']] }
    ] },
    { id: 'job', icon: '💼', title: 'Собеседование на работу', steps: [
      { q: 'Guten Morgen! Stellen Sie sich bitte vor.', ru: 'Доброе утро! Представьтесь, пожалуйста.', model: 'Guten Morgen! Ich heiße Alex und ich komme aus Kirgisistan.', kw: [['ich'], ['heisse', 'bin', 'name'], ['komme', 'aus', 'jahre']] },
      { q: 'Haben Sie Berufserfahrung?', ru: 'Есть ли у вас опыт работы?', model: 'Ja, ich habe drei Jahre in einem Lager gearbeitet.', kw: [['ja', 'nein'], ['habe', 'gearbeitet', 'arbeite'], ['jahr', 'jahre', 'lager', 'firma', 'erfahrung']] },
      { q: 'Warum möchten Sie bei uns arbeiten?', ru: 'Почему хотите работать у нас?', model: 'Ich möchte mein Deutsch verbessern und Geld für meine Familie verdienen.', kw: [['ich'], ['moechte', 'will', 'weil'], ['deutsch', 'geld', 'familie', 'lernen', 'erfahrung', 'verdienen']] },
      { q: 'Wann können Sie anfangen?', ru: 'Когда вы можете начать?', model: 'Ich kann am Montag anfangen.', kw: [['ich'], ['kann', 'anfangen', 'beginnen'], ['montag', 'morgen', 'sofort', 'woche', 'monat', 'am', 'ab']] }
    ] }
  ,
    { id: 'it', icon: '💻', title: 'IT-собеседование', steps: [
      { q: 'Welche Erfahrung haben Sie in der IT?', ru: 'Какой у вас опыт в IT?', model: 'Ich habe drei Jahre als Techniker mit Servern gearbeitet.', kw: [['ich'], ['habe', 'arbeite', 'bin'], ['jahre', 'jahr', 'server', 'software', 'support', 'netzwerk', 'entwickler']] },
      { q: 'Wie lösen Sie ein technisches Problem?', ru: 'Как вы решаете техническую проблему?', model: 'Zuerst prüfe ich die Logs, dann teste ich eine Lösung.', kw: [['zuerst', 'ich', 'dann'], ['pruefe', 'suche', 'lese', 'teste', 'frage', 'analysiere']] },
      { q: 'Sprechen Sie Englisch?', ru: 'Вы говорите по-английски?', model: 'Ja, ich spreche Englisch und lerne Deutsch.', kw: [['ja', 'nein', 'ich'], ['englisch', 'deutsch'], ['spreche', 'lerne', 'kann']] }
    ] },
    { id: 'office', icon: '🏛', title: 'В ведомстве: регистрация', steps: [
      { q: 'Guten Tag! Was kann ich für Sie tun?', ru: 'Чем могу помочь?', model: 'Guten Tag! Ich möchte mich anmelden.', kw: [['ich'], ['moechte', 'will', 'brauche'], ['anmelden', 'anmeldung', 'visum', 'termin']] },
      { q: 'Haben Sie Ihren Pass und den Mietvertrag dabei?', ru: 'Паспорт и договор аренды с собой?', model: 'Ja, hier sind mein Pass und mein Mietvertrag.', kw: [['ja', 'nein'], ['pass', 'mietvertrag', 'hier', 'vergessen']] },
      { q: 'Bitte unterschreiben Sie hier.', ru: 'Подпишите здесь.', model: 'Natürlich. Bekomme ich eine Bestätigung?', kw: [['ja', 'natuerlich', 'gern', 'okay', 'klar'], ['bestaetigung', 'danke', 'bekomme', 'natuerlich', 'klar']] }
    ] },
    { id: 'standup', icon: '🗣', title: 'Созвон на работе', steps: [
      { q: 'Was hast du gestern gemacht?', ru: 'Что ты делал вчера?', model: 'Gestern habe ich einen Fehler behoben.', kw: [['ich', 'gestern'], ['habe', 'bin'], ['fehler', 'server', 'test', 'gearbeitet', 'gemacht', 'behoben', 'geschrieben']] },
      { q: 'Was machst du heute?', ru: 'Что делаешь сегодня?', model: 'Heute teste ich die neue Version.', kw: [['heute', 'ich'], ['teste', 'mache', 'arbeite', 'schreibe', 'pruefe']] },
      { q: 'Hast du Probleme?', ru: 'Есть проблемы?', model: 'Ja, ich brauche Zugang zum Server.', kw: [['ja', 'nein'], ['ich', 'keine', 'problem', 'probleme'], ['brauche', 'keine', 'problem', 'probleme', 'zugang', 'hilfe']] }
    ] }
  ];
  let dl = null;

  /* ---------- Виды ---------- */
  const NAV = [['home', '🏠 Старт дня'], ['trainer', '🎙 Тренажёр'], ['review', '🔁 Повторение'], ['dialogs', '💬 Диалоги'], ['dict', '✍️ Диктант'], ['test', '✅ Тест'], ['rules', '📏 Правила']];
  function setView(v) {
    S.view = v; save(); dl = null;
    if (rec) rec.stop();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    render(); window.scrollTo(0, 0);
  }
  function header() {
    const due = dueIds().length;
    document.getElementById('head-stat').textContent = `слова ${learnedCount()} / ${ALL.length}`;
    const nav = document.getElementById('nav');
    nav.innerHTML = NAV.map(([k, t]) => `<button class="tabbtn ${S.view === k ? 'active' : ''}" data-v="${k}">${t}${k === 'review' && due ? ` <span class="chip">${due}</span>` : ''}</button>`).join('');
    nav.querySelectorAll('button').forEach(b => (b.onclick = () => setView(b.dataset.v)));
  }
  function streak() {
    let n = 0; const d = new Date();
    for (let i = 0; i < 400; i++) {
      const x = S.days[key(d)];
      const has = x && (x.new || x.rev || x.sec > 60 || Object.values(x.steps).some(Boolean));
      if (has) n++; else if (i > 0) break;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  const STEPS = [['words', 'Повторить и выучить новые слова', 'trainer'], ['rule', 'Одно правило с мини-тестом', 'rules'], ['talk', 'Один диалог голосом или текстом', 'dialogs'], ['dict', 'Диктант', 'dict'], ['text', 'Мини-текст на немецком', null]];
  let tick = null;
  const clock = s => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

  function home() {
    const d = day(), left = ALL.length - learnedCount();
    app.innerHTML = `<div class="glass p-5 mb-4">
        <div class="flex justify-between gap-3 flex-wrap"><div><div class="text-2xl font-extrabold">🔥 ${streak()} дн. подряд</div>
          <div class="text-sm text-slate-400 mt-1">Сегодня новых слов: ${d.new} из ${S.goal}. Повторено: ${d.rev}. Ждут повторения: ${dueIds().length}.</div></div>
          <label class="text-sm text-slate-400">Новых в день <select id="goal">${[5, 10, 15, 20].map(n => `<option ${S.goal === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
        <div class="bar mt-3"><div style="width:${Math.min(100, d.new / S.goal * 100)}%"></div></div>
        <div class="text-xs text-slate-400 mt-2">Осталось слов: ${left}. При таком темпе это ${Math.ceil(left / S.goal)} дн.</div></div>
      <div class="glass p-5 mb-4"><div class="flex items-center justify-between gap-3 flex-wrap"><b>План дня</b><div class="flex items-center gap-2"><span id="clock" class="text-xl font-extrabold tabular-nums">${clock(d.sec)}</span><button class="btn" id="timer">${tick ? '⏸ Пауза' : '▶ Таймер'}</button></div></div>
        <div class="mt-3 space-y-2">${STEPS.map(([k, t, v]) => `<div class="flex items-center gap-3"><input type="checkbox" data-step="${k}" ${d.steps[k] ? 'checked' : ''} style="width:1.2rem;height:1.2rem"><span class="flex-1 text-sm">${t}</span>${v ? `<button class="chip" data-go="${v}">открыть →</button>` : ''}</div>`).join('')}</div></div>
      <div class="glass p-5 mb-4"><b>Мини-текст дня</b><p class="text-sm text-slate-400 mb-2">Напишите 30–50 слов о своём дне. Для ä ö ü ß удерживайте букву на клавиатуре.</p>
        <textarea id="text" rows="5" class="w-full" placeholder="Heute lerne ich Deutsch…">${esc(d.text)}</textarea>
        <div class="flex justify-between items-center mt-2 gap-2"><span class="text-sm" id="wc"></span><button class="btn" id="read">🔊 Озвучить</button></div></div>
      <div class="glass p-5"><b>Дорожная карта</b><ol class="mt-2 text-sm space-y-2 text-slate-300">
        <li><b>Месяцы 1–2 (A1):</b> произношение, артикли, настоящее время, 300 слов.</li>
        <li><b>Месяцы 3–5 (A2):</b> Perfekt, падежи, модальные глаголы, простые диалоги.</li>
        <li><b>Месяцы 6–10 (B1):</b> придаточные предложения, чтение и аудирование, около 2000 слов.</li></ol>
        <p class="text-xs text-slate-400 mt-2">Сроки примерные, при занятиях около 1,5–2 часов в день. В приложении пока ${ALL.length} слов.</p></div>`;
    const wc = () => { const n = (day().text.match(/[A-Za-zÄÖÜäöüß]+/g) || []).length; $('#wc').textContent = `Слов: ${n}`; if (n >= 30 && !day().steps.text) { day().steps.text = true; $('[data-step="text"]').checked = true; save(); } };
    wc();
    $('#goal').onchange = e => { S.goal = +e.target.value; save(); home(); };
    $('#text').oninput = e => { day().text = e.target.value; save(); wc(); };
    $('#read').onclick = () => speak(day().text || 'Schreiben Sie zuerst etwas.');
    app.querySelectorAll('[data-step]').forEach(c => (c.onchange = () => { day().steps[c.dataset.step] = c.checked; save(); }));
    app.querySelectorAll('[data-go]').forEach(b => (b.onclick = () => setView(b.dataset.go)));
    $('#timer').onclick = e => {
      if (tick) { clearInterval(tick); tick = null; save(); e.target.textContent = '▶ Таймер'; return; }
      let last = Date.now();
      tick = setInterval(() => { const s = Math.round((Date.now() - last) / 1000); if (!s) return; last += s * 1000; day().sec += s; save(); const c = document.getElementById('clock'); if (c) c.textContent = clock(day().sec); }, 500);
      e.target.textContent = '⏸ Пауза';
    };
  }

  function trainer() {
    const t = TRACKS[S.track] || TRACKS[0];
    if (!t) { app.innerHTML = '<p>Слова не загрузились.</p>'; return; }
    S.i = (S.i + t.words.length) % t.words.length;
    const w = t.words[S.i], id = `${t.key}:${w.w}`, done = !!S.learned[id];
    app.innerHTML = `<div class="mb-4"><select class="w-full text-sm" id="track-select" aria-label="Тема">${TRACKS.map((x, i) => `<option value="${i}" ${i === S.track ? 'selected' : ''}>${x.icon} ${esc(x.name)} · ${x.words.filter(w => S.learned[`${x.key}:${w.w}`]).length}/${x.words.length}</option>`).join('')}</select></div>
      <div class="glass p-6 text-center">
        <div class="flex justify-between items-center"><button class="btn" id="prev">←</button><span class="chip">${t.level} · ${S.i + 1}/${t.words.length}</span><button class="btn" id="next">→</button></div>
        <div class="text-4xl font-extrabold mt-5 text-violet-300" lang="de">${esc(w.w)}</div>
        ${w.pl ? `<div class="text-sm text-slate-400 mt-1" lang="de">${esc(w.pl)}</div>` : ''}
        <div class="text-2xl font-semibold mt-2">${esc(w.ru)}</div>
        <div class="mt-4 rounded-2xl bg-white/5 p-4"><div class="text-lg" lang="de">${esc(w.ex)}</div><div class="text-sm text-slate-400">${esc(w.exRu)}</div></div>
        <div class="grid grid-cols-2 gap-3 mt-4"><button class="btn" id="say">🔊 Слушать</button><button class="btn" id="slow">🐢 Медленно</button>
          <button class="btn" id="sayex">💬 Пример</button><button class="btn btn-primary" id="mic">🎤 Повторить</button>
          <button class="btn ${done ? '' : 'btn-green'} col-span-2" id="learn">${done ? '✓ Выучено (нажмите, чтобы отменить)' : '✅ Выучил'}</button></div>
        <div id="res" class="mt-3 text-sm"></div></div>`;
    [app.querySelector('#track-select')].forEach(b => (b.onchange = () => { S.track = +b.value; const i = TRACKS[S.track].words.findIndex(w => !S.learned[`${TRACKS[S.track].key}:${w.w}`]); S.i = i < 0 ? 0 : i; save(); trainer(); }));
    $('#prev').onclick = () => { S.i--; save(); trainer(); };
    $('#next').onclick = () => { S.i++; save(); trainer(); };
    $('#say').onclick = () => speak(w.w);
    $('#slow').onclick = () => speak(w.w, 0.6);
    $('#sayex').onclick = () => speak(w.ex);
    $('#mic').onclick = () => listen($('#mic'), alts => {
      const best = alts.map(a => [a, sim(a, w.w)]).sort((a, b) => b[1] - a[1])[0];
      const p = Math.round(best[1] * 100);
      $('#res').innerHTML = `<b class="${p >= 80 ? 'text-emerald-300' : 'text-amber-300'}">${p}%</b> · услышано: «${esc(best[0])}»`;
    });
    $('#learn').onclick = () => {
      if (done) { delete S.learned[id]; delete S.srs[id]; day().new = Math.max(0, day().new - 1); }
      else { S.learned[id] = Date.now(); S.srs[id] = { step: 0, due: plus(1) }; day().new++; if (day().new >= S.goal) day().steps.words = true; S.i++; }
      save(); header(); trainer();
    };
  }

  let shown = false;
  function review() {
    const due = dueIds();
    if (!due.length) {
      const next = Object.values(S.srs).map(v => v.due).sort()[0];
      app.innerHTML = `<div class="glass p-8 text-center"><div class="text-4xl">🎉</div><b>Сейчас повторять нечего</b><p class="text-slate-400 text-sm mt-1">${next ? 'Следующее повторение: ' + next.split('-').reverse().join('.') : 'Отметьте слова в тренажёре.'}</p></div>`;
      return;
    }
    const id = due[0], w = BYID.get(id);
    app.innerHTML = `<div class="glass p-6 text-center max-w-xl mx-auto"><div class="text-sm text-slate-400">Осталось: ${due.length}</div><div class="text-2xl font-bold my-4">${esc(w.ru)}</div>
      ${shown ? `<div class="text-3xl font-extrabold text-violet-300" lang="de">${esc(w.w)}</div><button class="btn mt-2" id="say">🔊 Слушать</button><div class="mt-3" lang="de">${esc(w.ex)}</div>
        <div class="grid grid-cols-2 gap-3 mt-5"><button class="btn btn-red" id="no">Не помню</button><button class="btn btn-green" id="yes">Знаю</button></div>`
        : '<p class="text-sm text-slate-400 mb-3">Вспомните по-немецки, для существительных вместе с артиклем.</p><button class="btn btn-primary w-full" id="show">Показать ответ</button>'}</div>`;
    if (!shown) { $('#show').onclick = () => { shown = true; review(); }; return; }
    const answer = know => {
      const r = S.srs[id];
      if (know) { r.step = Math.min(5, r.step + 1); r.due = plus([1, 3, 7, 14, 30, 90][r.step]); day().rev++; }
      else { r.step = 0; r.due = plus(1); }
      shown = false; save(); header(); review();
    };
    $('#say').onclick = () => speak(w.w);
    $('#yes').onclick = () => answer(true);
    $('#no').onclick = () => answer(false);
  }

  function dialogs() {
    if (!dl) {
      app.innerHTML = `<div class="space-y-3">${DIALOGS.map(d => `<button class="glass p-4 w-full text-left" data-d="${d.id}"><b>${d.icon} ${d.title}</b><div class="text-xs text-slate-400">${d.steps.length} реплики · ${S.dlg[d.id] != null ? 'лучший результат ' + S.dlg[d.id] + '%' : 'не пройден'}</div></button>`).join('')}</div>
        <p class="text-xs text-slate-400 mt-3">Ответы оцениваются по ключевым словам, а не по смыслу и грамматике.</p>`;
      app.querySelectorAll('[data-d]').forEach(b => (b.onclick = () => { dl = { d: DIALOGS.find(d => d.id === b.dataset.d), i: 0, scores: [], last: null }; dialogs(); speak(dl.d.steps[0].q); }));
      return;
    }
    const { d, i, last } = dl;
    if (i >= d.steps.length) {
      const avg = Math.round(dl.scores.reduce((a, b) => a + b, 0) / dl.scores.length);
      S.dlg[d.id] = Math.max(S.dlg[d.id] || 0, avg); day().steps.talk = true; save();
      app.innerHTML = `<div class="glass p-8 text-center"><div class="text-4xl font-extrabold">${avg}%</div><p>Диалог «${d.title}» завершён.</p><button class="btn btn-primary mt-3" id="back">К списку</button></div>`;
      $('#back').onclick = () => { dl = null; dialogs(); };
      return;
    }
    const st = d.steps[i];
    app.innerHTML = `<div class="glass p-5"><div class="flex justify-between"><b>${d.icon} ${d.title}</b><span class="chip">${i + 1}/${d.steps.length}</span></div>
      <div class="mt-4 rounded-2xl bg-violet-500/10 p-4"><div class="text-lg font-semibold" lang="de">${st.q}</div><div class="text-xs text-slate-400">${st.ru}</div><button class="chip mt-2" id="q">🔊 слушать</button></div>
      ${last ? `<div class="mt-3 text-sm rounded-2xl bg-white/5 p-4">Вы: <span lang="de">${esc(last.text)}</span><br>Оценка: <b>${last.score}%</b><br>Пример ответа: <button class="underline" id="model" lang="de">${st.model}</button></div><button class="btn btn-primary w-full mt-3" id="nx">Далее →</button>`
        : `<div class="flex gap-2 mt-4 flex-wrap"><button class="btn btn-red" id="mic">🎤 Ответить</button><button class="btn" id="hint">💡 Подсказка</button></div><form id="f" class="flex gap-2 mt-3"><input type="text" id="in" class="flex-1 min-w-0" placeholder="Или напишите по-немецки" autocomplete="off"><button class="btn">OK</button></form><div id="h" class="text-sm text-slate-400 mt-2"></div>`}</div>`;
    $('#q').onclick = () => speak(st.q);
    const submit = text => {
      if (!text.trim() || dl.last) return;
      const words = norm(text).split(' ');
      const hit = st.kw.filter(g => g.some(k => words.includes(k))).length;
      const score = Math.round(hit / st.kw.length * 100);
      dl.last = { text, score }; dl.scores.push(score); dialogs();
    };
    if (last) {
      $('#model').onclick = () => speak(st.model);
      $('#nx').onclick = () => { dl.i++; dl.last = null; dialogs(); if (dl.i < d.steps.length) speak(d.steps[dl.i].q); };
    } else {
      $('#mic').onclick = () => listen($('#mic'), a => submit(a[0]));
      $('#hint').onclick = () => { $('#h').textContent = st.model; speak(st.model, 0.8); };
      $('#f').onsubmit = e => { e.preventDefault(); submit($('#in').value); };
    }
  }

  const pool = () => { const l = ALL.filter(w => S.learned[w.id]); return l.length >= 4 ? l : ALL.filter(w => w.t.key === (TRACKS[S.track] || TRACKS[0]).key); };
  const shuffle = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  let dictWord = null;
  function dict(msg = '') {
    if (!dictWord) dictWord = shuffle(pool())[0];
    const w = dictWord;
    app.innerHTML = `<div class="glass p-6 text-center max-w-xl mx-auto"><b>✍️ Диктант</b><p class="text-sm text-slate-400">Послушайте и напишите. Существительное пишите с артиклем.</p>
      <div class="flex gap-2 justify-center mt-3"><button class="btn btn-primary" id="say">🔊 Слушать</button><button class="btn" id="slow">🐢 Медленно</button></div>
      <form id="f" class="flex gap-2 mt-4"><input type="text" id="in" class="flex-1 min-w-0" autocomplete="off" autocapitalize="off" autocorrect="off"><button class="btn">Проверить</button></form>
      <div id="res" class="mt-3">${msg}</div><button class="btn w-full mt-3" id="nx">Следующее слово →</button></div>`;
    $('#say').onclick = () => speak(w.w);
    $('#slow').onclick = () => speak(w.w, 0.6);
    $('#f').onsubmit = e => {
      e.preventDefault();
      const ok = norm($('#in').value) === norm(w.w);
      if (ok) { day().steps.dict = true; save(); }
      $('#res').innerHTML = ok ? `<b class="text-emerald-300">Верно!</b> ${esc(w.ru)}` : `<b class="text-rose-300">Пока нет.</b> Правильно: <span lang="de">${esc(w.w)}</span> (${esc(w.ru)})`;
    };
    $('#nx').onclick = () => { dictWord = shuffle(pool().filter(x => x.id !== w.id))[0]; dict(); speak(dictWord.w); };
  }

  let quiz = null;
  function test() {
    if (!quiz) {
      app.innerHTML = `<div class="glass p-6 text-center max-w-xl mx-auto"><b>✅ Проверка недели</b><p class="text-sm text-slate-400 mt-1">До 20 вопросов по выученным словам (если их меньше четырёх, по открытой теме).</p><button class="btn btn-primary mt-3" id="go">Начать</button>
        <div class="mt-4 text-sm text-slate-400">${S.tests.slice(-8).reverse().map(t => `${t.date}: ${t.pct}%`).join('<br>') || 'Результатов пока нет.'}</div></div>`;
      $('#go').onclick = () => { const p = pool(); quiz = { q: shuffle(p).slice(0, 20), i: 0, ok: 0 }; test(); };
      return;
    }
    if (quiz.i >= quiz.q.length) {
      const pct = Math.round(quiz.ok / quiz.q.length * 100);
      S.tests.push({ date: key().split('-').reverse().join('.'), pct }); save();
      quiz = null; toast(`Результат: ${pct}%`); test(); return;
    }
    const w = quiz.q[quiz.i];
    const opts = shuffle([w, ...shuffle(ALL.filter(x => x.ru !== w.ru)).slice(0, 3)]);
    app.innerHTML = `<div class="glass p-6 text-center max-w-xl mx-auto"><div class="text-sm text-slate-400">${quiz.i + 1}/${quiz.q.length}</div><div class="text-3xl font-extrabold my-3" lang="de">${esc(w.w)}</div><button class="chip" id="say">🔊</button>
      <div class="grid gap-2 mt-4">${opts.map((o, i) => `<button class="btn" data-o="${i}">${esc(o.ru)}</button>`).join('')}</div></div>`;
    $('#say').onclick = () => speak(w.w);
    app.querySelectorAll('[data-o]').forEach(b => (b.onclick = () => {
      const ok = opts[+b.dataset.o] === w;
      b.classList.add(ok ? 'btn-green' : 'btn-red');
      app.querySelectorAll('[data-o]').forEach(x => (x.disabled = true));
      app.querySelector(`[data-o="${opts.indexOf(w)}"]`).classList.add('btn-green');
      if (ok) quiz.ok++;
      const cur = quiz;
      setTimeout(() => { if (quiz === cur && S.view === 'test') { quiz.i++; test(); } }, ok ? 600 : 1500);
    }));
  }

  function rules() {
    app.innerHTML = '<div id="rules-box"></div>';
    window.LFRules.render($('#rules-box'), 'de');
  }

  function render() {
    header();
    ({ home, trainer, review, dialogs, dict: () => dict(), test, rules }[S.view] || home)();
  }
  render();
})();
