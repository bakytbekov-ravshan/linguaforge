// Тилават: настоящие записи чтецов (everyayah.com), текст аятов — api.alquran.cloud. Нужен интернет.
(() => {
  const RECITERS = { alafasy: ['Мишари Рашид аль-Афаси', 'Alafasy_128kbps'], dosari: ['Ясир ад-Даусари', 'Yasser_Ad-Dussary_128kbps'] };
  // [номер суры, название, число аятов] — аль-Фатиха и джуз «Амма»
  const SURAHS = [[1,'аль-Фатиха',7],[78,'ан-Наба',40],[79,'ан-Назиат',46],[80,'Абаса',42],[81,'ат-Таквир',29],[82,'аль-Инфитар',19],[83,'аль-Мутаффифин',36],[84,'аль-Иншикак',25],[85,'аль-Бурудж',22],[86,'ат-Тарик',17],[87,'аль-Аля',19],[88,'аль-Гашия',26],[89,'аль-Фаджр',30],[90,'аль-Баляд',20],[91,'аш-Шамс',15],[92,'аль-Лейл',21],[93,'ад-Духа',11],[94,'аш-Шарх',8],[95,'ат-Тин',8],[96,'аль-Аляк',19],[97,'аль-Кадр',5],[98,'аль-Баййина',8],[99,'аз-Зальзаля',8],[100,'аль-Адият',11],[101,'аль-Кариа',11],[102,'ат-Такасур',8],[103,'аль-Аср',3],[104,'аль-Хумаза',9],[105,'аль-Филь',5],[106,'Курайш',4],[107,'аль-Маун',7],[108,'аль-Каусар',3],[109,'аль-Кафирун',6],[110,'ан-Наср',3],[111,'аль-Масад',5],[112,'аль-Ихляс',4],[113,'аль-Фаляк',5],[114,'ан-Нас',6]];
  const KEY = 'linguaforge_quran';
  const st = { reciter: 'alafasy', surah: 112, ayah: 1, repeat: 1, next: true };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  const audio = new Audio();
  let playing = false, played = 0;
  const texts = {};
  const surah = () => SURAHS.find(s => s[0] === st.surah) || SURAHS[0];
  const p3 = n => String(n).padStart(3, '0');
  const q = id => document.getElementById(id);

  function paint() {
    const b = q('q-play'); if (b) b.textContent = playing ? '⏸ Пауза' : '▶ Слушать';
    const a = q('q-ayah'); if (a) a.value = st.ayah;
    showText();
  }
  async function showText() {
    const el = q('q-text'); if (!el) return;
    const ref = `${st.surah}:${st.ayah}`;
    el.dataset.ref = ref;
    if (!texts[ref]) {
      el.textContent = '…';
      try {
        const j = await (await fetch(`https://api.alquran.cloud/v1/ayah/${ref}/quran-uthmani`)).json();
        // API приклеивает басмалу (4 слова) к первому аяту, а в записи аята её нет.
        if (j.code === 200) texts[ref] = st.ayah === 1 && st.surah !== 1 ? j.data.text.split(' ').slice(4).join(' ') : j.data.text;
      } catch (e) {}
    }
    if (el.dataset.ref === ref) el.textContent = texts[ref] || 'Текст не загрузился — проверьте интернет.';
  }
  function play() {
    const src = `https://everyayah.com/data/${RECITERS[st.reciter][1]}/${p3(st.surah)}${p3(st.ayah)}.mp3`;
    if (audio.src !== src) audio.src = src;
    if (window.speechSynthesis) speechSynthesis.cancel();
    playing = true; paint();
    audio.play().catch(() => { playing = false; paint(); toast('Не удалось включить запись. Проверьте интернет.'); });
  }
  function stop() { audio.pause(); playing = false; played = 0; paint(); }
  function go(ayah) {
    const was = playing; stop();
    st.ayah = Math.min(surah()[2], Math.max(1, ayah)); save(); paint();
    if (was) play();
  }
  audio.onended = () => {
    if (++played < st.repeat) { audio.currentTime = 0; return play(); }
    played = 0;
    if (st.next && st.ayah < surah()[2]) { st.ayah++; save(); return play(); }
    playing = false; paint();
  };

  // Пример из Корана к слову тренажёра: настоящие записи обоих чтецов.
  const exAudio = new Audio(), ex = {};
  window.stopQuran = () => { exAudio.pause(); stop(); };
  window.quranExample = (key) => {
    const a = (window.AYAHS || {})[key];
    if (!a) return '';
    const [ref] = a;
    setTimeout(async () => {
      if (!ex[ref]) {
        try {
          const j = await (await fetch(`https://api.alquran.cloud/v1/ayah/${ref}/editions/quran-uthmani,ru.kuliev`)).json();
          if (j.code === 200) ex[ref] = [j.data[0].text, j.data[1].text];
        } catch (e) {}
      }
      const el = document.querySelector(`[data-ex="${ref}"]`);
      if (!el) return;
      el.children[0].textContent = ex[ref] ? ex[ref][0] : '';
      el.children[1].textContent = ex[ref] ? ex[ref][1] : 'Текст не загрузился — нужен интернет.';
    }, 0);
    return `<div class="mt-4 rounded-xl border border-emerald-500/40 p-4">
      <div class="text-xs uppercase tracking-wide text-slate-500 mb-2">Это слово (или его корень) в Коране · ${ref}</div>
      <div data-ex="${ref}"><div class="ar text-2xl text-white">…</div><div class="text-sm text-slate-300 mt-2"></div></div>
      <div class="text-xs text-slate-500 mt-1">Перевод смыслов: Э. Кулиев</div>
      <div class="flex flex-wrap gap-2 mt-3">${Object.entries(RECITERS).map(([k, r]) => `<button data-explay="${ref}" data-r="${k}" class="px-4 py-2 rounded-xl bg-emerald-500 text-slate-900 font-semibold text-sm">▶ ${k === 'alafasy' ? 'Мишари' : 'Ясир'}</button>`).join('')}</div></div>`;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-explay]');
    if (!b) return;
    const [s, a] = b.dataset.explay.split(':');
    if (window.speechSynthesis) speechSynthesis.cancel();
    exAudio.src = `https://everyayah.com/data/${RECITERS[b.dataset.r][1]}/${p3(s)}${p3(a)}.mp3`;
    exAudio.play().catch(() => toast('Не удалось включить запись. Проверьте интернет.'));
  });
  window.viewQuran = () => {
    setTimeout(paint, 0);
    const opt = (v, t, cur) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${t}</option>`;
    const sel = 'class="w-full mt-1 rounded-xl p-2 border border-slate-600" style="background:rgb(var(--panel));color:rgb(var(--text));font-size:16px"';
    return `<div class="glass rounded-2xl p-5 fade-in">
      <h2 class="font-semibold text-white">🎧 Тилават · чтение Корана</h2>
      <p class="text-xs text-slate-500 mt-1">Настоящие записи чтецов (everyayah.com). Нужен интернет.</p>
      <div class="grid sm:grid-cols-2 gap-3 mt-4 text-sm">
        <label>Чтец<select id="q-reciter" ${sel}>${Object.entries(RECITERS).map(([k, r]) => opt(k, r[0], st.reciter)).join('')}</select></label>
        <label>Сура<select id="q-surah" ${sel}>${SURAHS.map(s => opt(s[0], `${s[0]}. ${s[1]}`, st.surah)).join('')}</select></label>
        <label>Аят<select id="q-ayah" ${sel}>${Array.from({ length: surah()[2] }, (_, i) => opt(i + 1, i + 1, st.ayah)).join('')}</select></label>
        <label>Повторять аят<select id="q-repeat" ${sel}>${[1, 3, 5, 10].map(n => opt(n, n + ' раз', st.repeat)).join('')}</select></label>
      </div>
      <label class="flex items-center gap-2 mt-3 text-sm"><input type="checkbox" id="q-next" ${st.next ? 'checked' : ''}> переходить к следующему аяту</label>
      <div id="q-text" class="ar text-3xl text-center text-white py-6"></div>
      <div class="grid grid-cols-3 gap-2">
        <button id="q-prev" class="px-3 py-3 rounded-xl border border-slate-600 text-sm">← Назад</button>
        <button id="q-play" class="px-3 py-3 rounded-xl bg-emerald-500 text-slate-900 font-semibold text-sm">▶ Слушать</button>
        <button id="q-fwd" class="px-3 py-3 rounded-xl border border-slate-600 text-sm">Дальше →</button>
      </div></div>`;
  };
  document.addEventListener('click', e => {
    if (e.target.id === 'q-play') playing ? stop() : play();
    if (e.target.id === 'q-prev') go(st.ayah - 1);
    if (e.target.id === 'q-fwd') go(st.ayah + 1);
  });
  document.addEventListener('change', e => {
    const id = e.target.id, v = e.target.value;
    if (id === 'q-ayah') go(+v);
    if (id === 'q-reciter') { const was = playing; stop(); st.reciter = v; save(); if (was) play(); }
    if (id === 'q-surah') { stop(); st.surah = +v; st.ayah = 1; save(); render(); }
    if (id === 'q-repeat') { st.repeat = +v; save(); }
    if (id === 'q-next') { st.next = e.target.checked; save(); }
  });
})();
