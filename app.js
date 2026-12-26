/* ============================================================
   УТИЛИТЫ И СОСТОЯНИЕ
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pad = n => String(n).padStart(2, '0');
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const LS = 'linguaforge_v1';
const GOAL_B1 = 1800, GOAL_B2 = 5000;
const goal = () => totalWords() < GOAL_B1 ? GOAL_B1 : GOAL_B2;
const goalName = () => goal() === GOAL_B1 ? 'B1' : 'B2';

function loadState() {
  const def = { learned: {}, manual: 0, start: null, checks: {}, logs: {}, pomos: {}, dlg: {}, tab: 'start', days: {}, manualLog: {}, pron: {}, onboarded: false, track: 'a1', sc3: null, automic: false };
  try { return Object.assign(def, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { return def; }
}
let S = loadState();
if (!S.start) S.start = todayKey();
function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
save();

let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ============================================================
   ГОЛОС: СИНТЕЗ И РАСПОЗНАВАНИЕ
   ============================================================ */
let voices = [];
function loadVoices() { if ('speechSynthesis' in window) voices = speechSynthesis.getVoices(); }
if ('speechSynthesis' in window) { speechSynthesis.onvoiceschanged = loadVoices; loadVoices(); }
function pickVoice() {
  const us = voices.filter(v => /^en[-_]US/i.test(v.lang));
  return us.find(v => /Google US English/i.test(v.name)) || us.find(v => /Samantha|Aria|Jenny|Zira|Natural/i.test(v.name)) || us[0] || voices.find(v => /^en/i.test(v.lang)) || null;
}
function speak(text, o = {}) {
  if (!('speechSynthesis' in window)) { toast('Озвучка не поддерживается этим браузером'); return; }
  speechSynthesis.cancel();
  setTimeout(() => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = o.rate || 1; u.pitch = o.pitch || 1;
    const v = pickVoice(); if (v) u.voice = v;
    if (o.onstart) u.onstart = o.onstart;
    u.onend = () => { o.onend && o.onend(); };
    u.onerror = e => { if (e && (e.error === 'canceled' || e.error === 'interrupted')) return; o.onend && o.onend(); };
    speechSynthesis.speak(u);
  }, 60);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]');
  if (b) speak(decodeURIComponent(b.dataset.say), { rate: parseFloat(b.dataset.rate) || 1 });
});
const sayAttr = (t, r) => `data-say="${encodeURIComponent(t)}"${r ? ` data-rate="${r}"` : ''}`;

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let activeRec = null;
function startMic(btn, onAlts, labelIdle) {
  if (!SR) { toast('Распознавание речи не поддерживается. Используйте Google Chrome.'); return; }
  if (activeRec) { try { activeRec.stop(); } catch (e) {} return; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const r = new SR();
  r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 5; r.continuous = false;
  const idle = labelIdle || btn.innerHTML;
  let got = false;
  r.onstart = () => { btn.classList.add('mic-live'); btn.innerHTML = '🔴 Слушаю… говорите'; };
  r.onresult = e => { got = true; onAlts([...e.results[0]].map(a => a.transcript)); };
  r.onerror = e => {
    const m = { 'not-allowed': 'Нет доступа к микрофону. Разрешите его в адресной строке Chrome.', 'service-not-allowed': 'Доступ к микрофону заблокирован.', 'no-speech': 'Речь не распознана. Попробуйте ещё раз, говорите громче.', 'network': 'Для распознавания речи нужен интернет.', 'audio-capture': 'Микрофон не найден.' };
    if (e.error !== 'aborted') toast(m[e.error] || ('Ошибка микрофона: ' + e.error));
  };
  r.onend = () => { btn.classList.remove('mic-live'); btn.innerHTML = idle; activeRec = null; };
  activeRec = r;
  try { r.start(); } catch (e) { activeRec = null; }
}

/* Сравнение строк */
function norm(s) { return s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j-1] + 1, prev[j-1] + (a[i-1] === b[j-1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
function sim(a, b) {
  const x = norm(a).replace(/\s/g, ''), y = norm(b).replace(/\s/g, '');
  if (!x && !y) return 1; if (!x || !y) return 0;
  return 1 - lev(x, y) / Math.max(x.length, y.length);
}

/* ============================================================
   НАВИГАЦИЯ
   ============================================================ */
function showTab(name) {
  S.tab = name; save();
  ['start','canada','trainer','review','listen','interview','rules','dialogs','plan','roadmap'].forEach(t => $('#tab-' + t).classList.toggle('hidden', t !== name));
  $$('#nav .tabbtn').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  if (name === 'roadmap') renderRoadmap();
  if (name === 'plan') renderPlan();
  if (name === 'start') renderStart();
  if (name === 'review' && window.renderReview) renderReview();
  if (name === 'canada' && window.renderCanada) renderCanada();
  if (window.stopListen) stopListen();
  if (window.stopInterview) stopInterview();
  if (name === 'interview' && window.renderInterview) renderInterview();
  if (name === 'listen' && window.renderListen) renderListen();
  if (name === 'rules') LFRules.render($('#tab-rules'), 'en');
  renderCtx(); closeWhat();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
$$('#nav .tabbtn').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

/* ============================================================
   ГЛОБАЛЬНЫЙ ПРОГРЕСС
   ============================================================ */
function totalWords() { return Object.keys(S.learned).length + S.manual; }
function courseInfo() {
  const d = Math.floor((new Date(todayKey() + 'T00:00:00') - new Date(S.start + 'T00:00:00')) / 864e5);
  const day = d + 1;
  return { day, week: Math.min(16, Math.max(1, Math.ceil(day / 7))), left: 120 - d, d };
}
function calcStreak() {
  let streak = 0; const d = new Date();
  for (let i = 0; i < 400; i++) {
    const k = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    const has = (S.checks[k] && Object.values(S.checks[k]).some(Boolean)) || (S.logs[k] && Object.values(S.logs[k]).some(v => v > 0)) || (S.days[k] && Object.values(S.days[k].done || {}).some(Boolean));
    if (has) streak++; else if (i > 0) break;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
function updateGlobal() {
  const t = totalWords(), GOAL = goal(), pct = Math.min(100, t / GOAL * 100);
  $('#gp-label').textContent = `Словарь до ${goalName()}: ${t} / ${GOAL} (${pct.toFixed(1)}%)`;
  $('#gp-bar').style.width = pct + '%';
  if (window.reviewBadge) reviewBadge();
  const ci = courseInfo();
  const left = Math.max(1, ci.left);
  $('#gp-pace').textContent = t >= GOAL ? '🎉 Цель по словам достигнута!' : `По 15 слов в день до цели ~${Math.ceil((GOAL - t) / 15)} дн.`;
  renderStatus(); renderCtx();
  $('#chip-streak').textContent = `🔥 ${calcStreak()} дн.`;
  const mc = $('#manual-count'); if (mc) mc.textContent = S.manual;
}

/* ============================================================
   МОДУЛЬ 1: ТРЕНАЖЁР
   ============================================================ */
const TRACKS = {
  devops: { name: 'DevOps', icon: '⚙️', words: [
    { w:'Deployment', ipa:'/dɪˈplɔɪmənt/', ru:'развёртывание, выкатка релиза', hint:'диплО́ймент', syl:['de','ploy','ment'], ex:'The deployment finished without errors.', exRu:'Развёртывание завершилось без ошибок.' },
    { w:'Troubleshooting', ipa:'/ˈtrʌbəlʃuːtɪŋ/', ru:'поиск и устранение неполадок', hint:'трА́бл-шутинг', syl:['trou','ble','shoot','ing'], ex:'Troubleshooting the server took two hours.', exRu:'Устранение неполадок на сервере заняло два часа.' },
    { w:'Scalability', ipa:'/ˌskeɪləˈbɪləti/', ru:'масштабируемость', hint:'скейлабИ́лити', syl:['scal','a','bil','i','ty'], ex:'Scalability is important for our cloud system.', exRu:'Масштабируемость важна для нашей облачной системы.' },
    { w:'Rollback', ipa:'/ˈroʊlbæk/', ru:'откат (к прошлой версии)', hint:'рО́улбэк', syl:['roll','back'], ex:'We made a rollback to the previous version.', exRu:'Мы сделали откат на предыдущую версию.' },
    { w:'Pipeline', ipa:'/ˈpaɪplaɪn/', ru:'конвейер (CI/CD)', hint:'пА́йплайн', syl:['pipe','line'], ex:'The pipeline failed at the test stage.', exRu:'Пайплайн упал на этапе тестирования.' },
    { w:'Container', ipa:'/kənˈteɪnər/', ru:'контейнер', hint:'контЭ́йнер', syl:['con','tain','er'], ex:'Each service runs in a separate container.', exRu:'Каждый сервис работает в отдельном контейнере.' },
    { w:'Latency', ipa:'/ˈleɪtənsi/', ru:'задержка (отклика)', hint:'лЭ́йтенси', syl:['la','ten','cy'], ex:'High latency makes the app feel slow.', exRu:'Высокая задержка делает приложение медленным.' },
    { w:'Monitoring', ipa:'/ˈmɑːnɪtərɪŋ/', ru:'мониторинг', hint:'мА́ниторинг', syl:['mon','i','tor','ing'], ex:'Monitoring shows a memory leak.', exRu:'Мониторинг показывает утечку памяти.' },
    { w:'Repository', ipa:'/rɪˈpɑːzətɔːri/', ru:'репозиторий', hint:'рипА́зиторы', syl:['re','pos','i','to','ry'], ex:'Push your changes to the repository.', exRu:'Отправь изменения в репозиторий.' },
    { w:'Bottleneck', ipa:'/ˈbɑːtlnek/', ru:'узкое место', hint:'бА́тлнек', syl:['bot','tle','neck'], ex:'The database is the main bottleneck.', exRu:'База данных — главное узкое место.' },
    { w:'Downtime', ipa:'/ˈdaʊntaɪm/', ru:'простой системы', hint:'дА́унтайм', syl:['down','time'], ex:'We need zero downtime during the update.', exRu:'Нам нужен нулевой простой во время обновления.' },
    { w:'Configuration', ipa:'/kənˌfɪɡjəˈreɪʃn/', ru:'конфигурация', hint:'конфигьюрЭ́йшн', syl:['con','fig','u','ra','tion'], ex:'Check the configuration file first.', exRu:'Сначала проверь файл конфигурации.' }
  ]},
  logistics: { name: 'Диспетчер и логистика', icon: '🚚', words: [
    { w:'ETA', say:'E T A', ipa:'/ˌiː tiː ˈeɪ/', ru:'расчётное время прибытия', hint:'и-ти-ЭЙ', syl:['E','T','A'], ex:'What is your ETA to the warehouse?', exRu:'Каково ваше расчётное время прибытия на склад?' },
    { w:'Bill of Lading', ipa:'/ˌbɪl əv ˈleɪdɪŋ/', ru:'коносамент, транспортная накладная', hint:'бил ов лЭ́йдинг', syl:['Bill','of','Lad','ing'], ex:'Please check the Bill of Lading before loading.', exRu:'Проверьте коносамент перед погрузкой.' },
    { w:'Reroute', ipa:'/ˌriːˈruːt/', ru:'изменить маршрут', hint:'рируУ́т', syl:['re','route'], ex:'We have to reroute the truck because of the accident.', exRu:'Нужно изменить маршрут из-за аварии.' },
    { w:'Freight', ipa:'/freɪt/', ru:'груз, фрахт', hint:'фрэйт', syl:['freight'], ex:'The freight arrives on Monday morning.', exRu:'Груз прибывает в понедельник утром.' },
    { w:'Shipment', ipa:'/ˈʃɪpmənt/', ru:'партия груза, отправка', hint:'шИ́пмент', syl:['ship','ment'], ex:'The shipment is delayed at customs.', exRu:'Партия груза задержана на таможне.' },
    { w:'Consignee', ipa:'/ˌkɑːnsaɪˈniː/', ru:'грузополучатель', hint:'консайнИ́', syl:['con','sign','ee'], ex:'The consignee must sign the delivery note.', exRu:'Грузополучатель должен подписать накладную.' },
    { w:'Dispatch', ipa:'/dɪˈspætʃ/', ru:'отправка; диспетчеризация', hint:'диспЭ́тч', syl:['dis','patch'], ex:'Dispatch will send you the new route.', exRu:'Диспетчерская пришлёт вам новый маршрут.' },
    { w:'Carrier', ipa:'/ˈkæriər/', ru:'перевозчик', hint:'кЭ́риер', syl:['car','ri','er'], ex:'Our carrier has twenty trucks.', exRu:'У нашего перевозчика двадцать грузовиков.' },
    { w:'Customs', ipa:'/ˈkʌstəmz/', ru:'таможня', hint:'кА́стомз', syl:['cus','toms'], ex:'The driver is waiting at customs.', exRu:'Водитель ждёт на таможне.' },
    { w:'Pallet', ipa:'/ˈpælət/', ru:'паллета, поддон', hint:'пЭ́лит', syl:['pal','let'], ex:'There are twenty boxes on each pallet.', exRu:'На каждой паллете двадцать коробок.' },
    { w:'Delay', ipa:'/dɪˈleɪ/', ru:'задержка', hint:'дилЭ́й', syl:['de','lay'], ex:'Heavy snow caused a two-hour delay.', exRu:'Сильный снег вызвал двухчасовую задержку.' },
    { w:'Warehouse', ipa:'/ˈwerhaʊs/', ru:'склад', hint:'уЭ́рхаус', syl:['ware','house'], ex:'Unload the truck at the main warehouse.', exRu:'Разгрузите машину на главном складе.' }
  ]},
  seasonal: { name: 'Сезонная работа в Европе', icon: '🌍', words: [
    { w:'Seasonal contract', ipa:'/ˈsiːzənl ˈkɑːntrækt/', ru:'сезонный контракт', hint:'сИ́зонл кО́нтракт', syl:['sea','son','al','con','tract'], ex:'I signed a seasonal contract for six months.', exRu:'Я подписал сезонный контракт на шесть месяцев.' },
    { w:'Accommodation', ipa:'/əˌkɑːməˈdeɪʃn/', ru:'жильё, проживание', hint:'акомодЭ́йшн', syl:['ac','com','mo','da','tion'], ex:'Is accommodation included in the contract?', exRu:'Жильё включено в контракт?' },
    { w:'Overtime', ipa:'/ˈoʊvərtaɪm/', ru:'сверхурочные часы', hint:'О́вертайм', syl:['o','ver','time'], ex:'Overtime is paid at a higher rate.', exRu:'Сверхурочные оплачиваются по повышенной ставке.' },
    { w:'Safety regulations', ipa:'/ˈseɪfti ˌreɡjuˈleɪʃnz/', ru:'правила техники безопасности', hint:'сЭ́йфти регьюлЭ́йшнз', syl:['safe','ty','reg','u','la','tions'], ex:'All workers must follow the safety regulations.', exRu:'Все работники обязаны соблюдать правила безопасности.' },
    { w:'Employer', ipa:'/ɪmˈplɔɪər/', ru:'работодатель', hint:'имплО́йер', syl:['em','ploy','er'], ex:'My employer provides free transport.', exRu:'Мой работодатель обеспечивает бесплатный транспорт.' },
    { w:'Wage', ipa:'/weɪdʒ/', ru:'зарплата (почасовая)', hint:'уэйдж', syl:['wage'], ex:'The minimum wage is twelve euros per hour.', exRu:'Минимальная ставка — двенадцать евро в час.' },
    { w:'Work permit', ipa:'/ˈwɜːrk ˌpɜːrmɪt/', ru:'разрешение на работу', hint:'уёрк пЁ́рмит', syl:['work','per','mit'], ex:'I need a work permit to start.', exRu:'Мне нужно разрешение на работу, чтобы начать.' },
    { w:'Shift', ipa:'/ʃɪft/', ru:'смена', hint:'шифт', syl:['shift'], ex:'My shift starts at six in the morning.', exRu:'Моя смена начинается в шесть утра.' },
    { w:'Health insurance', ipa:'/ˈhelθ ɪnˌʃʊrəns/', ru:'медицинская страховка', hint:'хэлс иншУ́ренс', syl:['health','in','sur','ance'], ex:'The company pays for my health insurance.', exRu:'Компания оплачивает мою медстраховку.' },
    { w:'Probation period', ipa:'/proʊˈbeɪʃn ˌpɪriəd/', ru:'испытательный срок', hint:'проубЭ́йшн пИ́риод', syl:['pro','ba','tion','pe','ri','od'], ex:'The probation period lasts two weeks.', exRu:'Испытательный срок длится две недели.' },
    { w:'Day off', ipa:'/ˌdeɪ ˈɔːf/', ru:'выходной день', hint:'дэй оф', syl:['day','off'], ex:'I have one day off per week.', exRu:'У меня один выходной в неделю.' },
    { w:'Payslip', ipa:'/ˈpeɪslɪp/', ru:'расчётный листок', hint:'пЭ́йслип', syl:['pay','slip'], ex:'You receive a payslip every month.', exRu:'Вы получаете расчётный листок каждый месяц.' }
  ]},
  charts: { name: 'Графики и аналитика B2', icon: '📈', words: [
    { w:'Increase sharply', ipa:'/ɪnˈkriːs ˈʃɑːrpli/', ru:'резко вырасти', hint:'инкрИ́с шАрпли', syl:['in','crease','sharp','ly'], ex:'Sales increased sharply in the third quarter.', exRu:'Продажи резко выросли в третьем квартале.' },
    { w:'Remain stable', ipa:'/rɪˈmeɪn ˈsteɪbl/', ru:'оставаться стабильным', hint:'римЭ́йн стЭ́йбл', syl:['re','main','sta','ble'], ex:'Prices remained stable throughout the year.', exRu:'Цены оставались стабильными весь год.' },
    { w:'Furthermore', ipa:'/ˌfɜːrðərˈmɔːr/', ru:'более того', hint:'фЁ́зермор', syl:['fur','ther','more'], ex:'Furthermore, the unemployment rate fell.', exRu:'Более того, уровень безработицы снизился.' },
    { w:'Consequently', ipa:'/ˈkɑːnsɪkwentli/', ru:'следовательно, в результате', hint:'кО́нсиквентли', syl:['con','se','quent','ly'], ex:'Consequently, the company hired more staff.', exRu:'В результате компания наняла больше персонала.' },
    { w:'Fluctuate', ipa:'/ˈflʌktʃueɪt/', ru:'колебаться', hint:'флА́кчуэйт', syl:['fluc','tu','ate'], ex:'Temperatures fluctuated between 10 and 20 degrees.', exRu:'Температура колебалась от 10 до 20 градусов.' },
    { w:'Decline gradually', ipa:'/dɪˈklaɪn ˈɡrædʒuəli/', ru:'постепенно снижаться', hint:'диклАйн грЭ́джуали', syl:['de','cline','grad','u','al','ly'], ex:'The number of visitors declined gradually.', exRu:'Число посетителей постепенно снижалось.' },
    { w:'Peak', ipa:'/piːk/', ru:'достигать пика', hint:'пик', syl:['peak'], ex:'Demand peaked in December at 90 units.', exRu:'Спрос достиг пика в декабре — 90 единиц.' },
    { w:'Whereas', ipa:'/werˈæz/', ru:'тогда как', hint:'уэрЭ́з', syl:['where','as'], ex:'Exports rose, whereas imports fell.', exRu:'Экспорт вырос, тогда как импорт упал.' },
    { w:'In contrast', ipa:'/ɪn ˈkɑːntræst/', ru:'напротив, в отличие от', hint:'ин кО́нтраст', syl:['in','con','trast'], ex:'In contrast, rural areas saw little change.', exRu:'В отличие от этого, в сельской местности изменений почти не было.' },
    { w:'Significantly', ipa:'/sɪɡˈnɪfɪkəntli/', ru:'значительно', hint:'сигнИ́фикантли', syl:['sig','nif','i','cant','ly'], ex:'Profits grew significantly last year.', exRu:'Прибыль значительно выросла в прошлом году.' },
    { w:'Approximately', ipa:'/əˈprɑːksɪmətli/', ru:'приблизительно', hint:'апрО́ксиматли', syl:['ap','prox','i','mate','ly'], ex:'Approximately 40 percent of users are students.', exRu:'Примерно 40 процентов пользователей — студенты.' },
    { w:'Overall', ipa:'/ˌoʊvərˈɔːl/', ru:'в целом, в общем', hint:'оуверОЛ', syl:['o','ver','all'], ex:'Overall, the trend is positive.', exRu:'В целом тенденция положительная.' }
  ]}
};
// Базовые треки из words.js идут первыми
const PRO = Object.assign({}, TRACKS);
Object.keys(TRACKS).forEach(k => delete TRACKS[k]);
Object.assign(TRACKS, window.EXTRA_TRACKS || {}, PRO);
if (!TRACKS[S.track]) S.track = Object.keys(TRACKS)[0];
let cur = { track: S.track, i: 0, target: 'word' };
let slowTimer = null;
const wid = (t, w) => `${t}:${w.w}`;
const curWord = () => TRACKS[cur.track].words[cur.i];

// Порядок изучения: темы в списке сгруппированы по шагам.
const STAGES = [
  ['1 · Основа A1–A2', k => /^a[12]/.test(k)],
  ['2 · Самые частые слова', k => /^top/.test(k)],
  ['3 · IT и Канада', k => /^(it_|interview|freelance|canada|devops)/.test(k)],
  ['4 · Темы B1–B2', k => /^(b1|more|charts)/.test(k) && k !== 'more36'],
  ['По профессии (по желанию)', () => true]
];
function renderTrackTabs() {
  const left = Object.keys(TRACKS);
  const option = k => { const t = TRACKS[k]; return `<option value="${k}" ${k === cur.track ? 'selected' : ''}>${t.icon} ${t.name} · ${t.words.filter(w => S.learned[wid(k, w)]).length}/${t.words.length}</option>`; };
  const groups = STAGES.map(([label, test]) => {
    const keys = left.filter(test); keys.forEach(k => left.splice(left.indexOf(k), 1));
    return keys.length ? `<optgroup label="${label}">${keys.map(option).join('')}</optgroup>` : '';
  }).join('');
  $('#track-tabs').innerHTML = `<select class="w-full text-sm" id="track-select" aria-label="Тема">${groups}</select>`;
  $('#track-select').onchange = e => { cur.track = e.target.value; cur.i = firstUnlearned(); renderTrainer(); };
}
function firstUnlearned() {
  const ws = TRACKS[cur.track].words; const i = ws.findIndex(w => !S.learned[wid(cur.track, w)]); return i < 0 ? 0 : i;
}
function renderTrainer() {
  renderTrackTabs(); renderCard(); renderWordList(); updateGlobal();
}
function renderCard() {
  const tr = TRACKS[cur.track], w = curWord(), id = wid(cur.track, w), learned = !!S.learned[id];
  if (!w.ex) cur.target = 'word';
  $('#card').innerHTML = `
    <div class="flex items-center justify-between mb-4">
      <span class="chip">${tr.icon} ${tr.name} · ${cur.i + 1}/${tr.words.length}</span>
      <div class="flex gap-2">
        <button class="btn" id="prev-w" title="Назад">←</button>
        <button class="btn" id="next-w" title="Вперёд">→</button>
      </div>
    </div>
    <div class="text-center py-4">
      <div class="text-5xl md:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-violet-300 to-fuchsia-300 bg-clip-text text-transparent">${w.w}</div>
      <div class="mt-3 text-xl text-slate-300 font-mono">${w.ipa}</div>
      <div class="mt-2 text-2xl font-semibold">${w.ru}</div>
      <div class="${w.hint ? '' : '!hidden'} mt-3 inline-block px-4 py-2 rounded-xl bg-amber-400/10 border border-amber-300/30 text-amber-200 text-sm">🗣 Читай по-русски: <b class="text-base">${w.hint}</b></div>
      <div class="${w.syl.length > 1 ? '' : 'hidden'} syl mt-3" id="syl">${w.syl.map(s => `<span>${s}</span>`).join('')}</div>
    </div>
    <div class="${w.ex ? '' : '!hidden'} rounded-2xl bg-white/5 p-4 my-3">
      <div class="text-xs uppercase tracking-wider text-slate-400 mb-1">Пример</div>
      <div class="text-lg">“${w.ex}”</div>
      <div class="text-sm text-slate-400 mt-1">${w.exRu}</div>
    </div>
    <div id="ladder" class="rounded-2xl bg-white/5 p-3 mb-3"></div>
    <div class="flex items-center gap-2 text-sm text-slate-400 mb-3">Что проверяем:
      <button class="chip ${cur.target === 'word' ? '!bg-violet-600 text-white' : ''}" id="tg-word">Слово</button>
      <button class="chip ${cur.target === 'ex' ? '!bg-violet-600 text-white' : ''} ${w.ex ? '' : '!hidden'}" id="tg-ex">Фраза целиком</button>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <button class="btn" id="b-listen">🔊 Слушать</button>
      <button class="btn" id="b-slow">🐢 0.6x по слогам</button>
      <button class="btn btn-primary col-span-2 py-4 text-base" id="b-mic">🎤 Повторить и проверить (Микрофон)</button>
      <button class="btn ${learned ? '' : 'btn-green'} col-span-2" id="b-learn">${learned ? '✓ Выучено — нажми, чтобы отменить' : '✅ Выучил слово (+1)'}</button>
    </div>
    <div id="result" class="mt-4"></div>`;
  $('#prev-w').onclick = () => { cur.i = (cur.i - 1 + tr.words.length) % tr.words.length; renderTrainer(); };
  $('#next-w').onclick = () => { cur.i = (cur.i + 1) % tr.words.length; renderTrainer(); };
  $('#tg-word').onclick = () => { cur.target = 'word'; renderCard(); };
  $('#tg-ex').onclick = () => { cur.target = 'ex'; renderCard(); };
  $('#b-listen').onclick = () => { sess().listen = true; renderLadder(); speak(cur.target === 'ex' ? w.ex : (w.say || w.w), { rate: 1 }); };
  $('#b-slow').onclick = () => { sess().slow = true; renderLadder(); playSlow(); };
  $('#b-mic').onclick = () => startMic($('#b-mic'), alts => evaluatePron(alts), '🎤 Повторить и проверить (Микрофон)');
  $('#b-learn').onclick = toggleLearned;
  renderLadder();
}
function playSlow() {
  const w = curWord(); const els = $$('#syl span'); clearInterval(slowTimer);
  const text = cur.target === 'ex' ? w.ex : (w.say || w.w);
  const perSyl = cur.target === 'ex' ? 0 : 520;
  speak(text, { rate: 0.6,
    onstart: () => {
      if (!perSyl) return;
      let k = 0; els.forEach(e => e.classList.remove('on')); if (els[0]) els[0].classList.add('on');
      slowTimer = setInterval(() => { k++; els.forEach(e => e.classList.remove('on')); if (k < els.length) els[k].classList.add('on'); else clearInterval(slowTimer); }, perSyl);
    },
    onend: () => { clearInterval(slowTimer); els.forEach(e => e.classList.remove('on')); }
  });
}
function evaluatePron(alts) {
  const w = curWord();
  const spoken = cur.target === 'ex' ? w.ex : (w.say || w.w);
  const display = cur.target === 'ex' ? w.ex : w.w;
  let best = alts[0], bs = -1;
  alts.forEach(a => { const s = sim(a, spoken); if (s > bs) { bs = s; best = a; } });
  const pct = Math.round(bs * 100);
  { const wid_ = wid(cur.track, w); S.pron[wid_] = Math.max(S.pron[wid_] || 0, pct); save(); setTimeout(renderLadder, 0); }
  const heardWords = norm(best).split(' '), heardJoin = norm(best).replace(/\s/g, '');
  const chips = norm(display).split(' ').map(tok => {
    const ok = heardJoin.includes(tok.replace(/\s/g, '')) || heardWords.some(h => sim(h, tok) >= 0.75);
    return `<span class="px-2 py-1 rounded-lg text-sm font-semibold ${ok ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}">${tok}</span>`;
  }).join(' ');
  let tone, msg;
  if (pct >= 80) { tone = 'emerald'; msg = '🎉 Отлично! Точность 80% и выше — теперь можно нажимать «Выучил слово (+1)».'; }
  else if (pct >= 65) { tone = 'amber'; msg = `Почти получилось! Для отметки «Выучил» нужно 80% и выше. Повтори медленнее.`; }
  else { tone = 'rose'; msg = `Пока не очень похоже. Нажми «0.6x по слогам», повтори за диктором. Говори чётко и ближе к микрофону.`; }
  $('#result').innerHTML = `
    <div class="rounded-2xl p-4 border ${tone === 'emerald' ? 'border-emerald-400/40 bg-emerald-500/10' : tone === 'amber' ? 'border-amber-400/40 bg-amber-500/10' : 'border-rose-400/40 bg-rose-500/10'}">
      <div class="flex items-end justify-between mb-2"><div class="text-sm text-slate-300">Точность</div><div class="text-4xl font-extrabold ${tone === 'emerald' ? 'text-emerald-300' : tone === 'amber' ? 'text-amber-300' : 'text-rose-300'}">${pct}%</div></div>
      <div class="bar mb-3"><div style="width:${pct}%" class="${tone === 'emerald' ? 'bg-emerald-400' : tone === 'amber' ? 'bg-amber-400' : 'bg-rose-400'}"></div></div>
      <div class="text-sm text-slate-400 mb-2">Я услышал: <b class="text-slate-100">“${best}”</b></div>
      <div class="flex flex-wrap gap-1 mb-3">${chips}</div>
      <div class="text-sm">${msg}</div>
    </div>`;
}
function toggleLearned() {
  const w = curWord(), id = wid(cur.track, w);
  if (S.learned[id]) { delete S.learned[id]; toast('Отметка снята (−1)'); save(); renderTrainer(); return; }
  if (SR && (S.pron[id] || 0) < 80 && !confirm('Микрофон ещё не показал для этого слова точность 80% и выше.\n\nОтметить «Выучил» всё равно?')) return;
  S.learned[id] = Date.now(); save(); toast(`+1 слово! Всего: ${totalWords()} / ${goal()} · сегодня ${wordsToday()} / ${WORDS_GOAL}`); autoStep1();
  const tr = TRACKS[cur.track];
  renderTrainer();
  const nxt = tr.words.findIndex((x, idx) => idx > cur.i && !S.learned[wid(cur.track, x)]);
  if (nxt >= 0) setTimeout(() => { cur.i = nxt; renderTrainer(); }, 700);
}
function renderWordList() {
  const tr = TRACKS[cur.track];
  const done = tr.words.filter(w => S.learned[wid(cur.track, w)]).length;
  $('#track-progress').textContent = `${done}/${tr.words.length} выучено`;
  $('#word-list').innerHTML = tr.words.map((w, i) => {
    const l = S.learned[wid(cur.track, w)];
    return `<button data-i="${i}" class="text-left p-2 rounded-xl border text-sm transition ${i === cur.i ? 'border-fuchsia-400 bg-fuchsia-500/10' : 'border-white/10 bg-white/5 hover:bg-white/10'}">
      <div class="font-semibold flex justify-between"><span>${w.w}</span><span>${l ? '✅' : ''}</span></div><div class="text-xs text-slate-400 truncate">${w.ru}</div></button>`;
  }).join('');
  $$('#word-list button').forEach(b => b.onclick = () => { cur.i = +b.dataset.i; renderTrainer(); });
}
function addManual(n) { const b = S.manual; S.manual = Math.max(0, S.manual + n); const k = todayKey(); S.manualLog[k] = Math.max(0, (S.manualLog[k] || 0) + (S.manual - b)); save(); updateGlobal(); autoStep1(); }

/* ============================================================
   МОДУЛЬ 2: РОЛЕВЫЕ ДИАЛОГИ
   ============================================================ */
const SCENARIOS = [
  { id:'standup', icon:'🖥', title:'DevOps Daily Stand-up', desc:'Ты инженер, ИИ — тимлид. Расскажи о задачах и блокерах.', ai:'Team Lead', pitch:1, steps:[
    { q:'Good morning! Let\'s start our daily stand-up. What did you work on yesterday?', ru:'Доброе утро! Начинаем стендап. Над чем ты работал вчера?', model:'Yesterday I fixed a bug in the deployment pipeline and updated the monitoring dashboard.', kw:[['yesterday'],['fixed','worked','updated','deployed','configured','finished','tested','wrote'],['pipeline','deployment','server','bug','monitoring','container','code','release']] },
    { q:'Great. And what are you working on today?', ru:'Отлично. А чем займёшься сегодня?', model:'Today I am working on the configuration of the new container cluster. I will also test the scalability.', kw:[['today'],['working','going','will','plan'],['configuration','cluster','container','server','test','deploy','scalability','pipeline']] },
    { q:'Do you have any blockers or problems right now?', ru:'Есть ли у тебя блокеры или проблемы?', model:'Yes, I have one problem. The latency is too high and I need access to the production logs.', kw:[['yes','no','have','there'],['problem','blocker','issue','error','latency','bottleneck','access'],['need','waiting','help','access','because']] },
    { q:'Understood. The last release is unstable. Do we need to do a rollback?', ru:'Понял. Последний релиз нестабилен. Нужен ли откат?', model:'I think we should do a rollback to the previous version and then investigate the problem.', kw:[['rollback','roll','revert','previous','version'],['think','should','need','yes','suggest'],['investigate','check','fix','test','problem','monitor','logs']] },
    { q:'Okay. When do you expect to finish the task?', ru:'Хорошо. Когда ты планируешь закончить задачу?', model:'I expect to finish it by tomorrow afternoon, and I will send you a report.', kw:[['expect','finish','done','complete','ready','will'],['tomorrow','today','friday','monday','week','afternoon','hours','days','evening','morning'],['report','update','message','send','tell','inform','let']] }
  ]},
  { id:'dispatch', icon:'🚚', title:'Диспетчер и водитель', desc:'Ты диспетчер, ИИ — водитель на трассе. Решай проблемы груза.', ai:'Driver Mike', pitch:0.75, steps:[
    { q:'Hello, dispatcher, this is Mike. I am on the highway and there is a big traffic jam. What should I do?', ru:'Алло, диспетчер, это Майк. Я на трассе, большая пробка. Что делать?', model:'Please reroute through the ring road. I will update your ETA in the system.', kw:[['reroute','route','road','detour','alternative','turn','take'],['ring','highway','exit','bypass','road','way','route'],['eta','arrival','time','update','system']] },
    { q:'Okay. What is my new ETA to the warehouse?', ru:'Хорошо. Каково моё новое время прибытия на склад?', model:'Your new ETA is four thirty p.m. You will be about one hour late.', kw:[['eta','arrive','arrival','time','be'],['hour','minutes','pm','am','thirty','four','five','three','six','late','delay'],['late','delay','about','around','approximately','new']] },
    { q:'The consignee says the Bill of Lading is missing. Can you help me?', ru:'Грузополучатель говорит, что коносамента нет. Можете помочь?', model:'Yes, I will send you the Bill of Lading by email in five minutes.', kw:[['yes','sure','of course','okay','ok'],['send','email','mail','scan','photo','forward','upload'],['bill','lading','document','documents','minutes','now','immediately','moment']] },
    { q:'Thanks. Now I have a flat tire. How long will the delay be?', ru:'Спасибо. Теперь у меня пробит шина. Как долго будет задержка?', model:'I will call a service truck. The delay will be about two hours.', kw:[['call','send','contact','arrange','organize','find'],['service','truck','mechanic','tow','repair','help','assistance'],['delay','hour','hours','minutes','about','around','wait']] },
    { q:'Delivery is complete! The freight was unloaded. What is my next shipment?', ru:'Доставка завершена! Груз выгружен. Какая у меня следующая партия?', model:'Great job, Mike. Your next shipment is twenty pallets to Berlin. Please go to the dispatch office.', kw:[['great','good','thanks','thank','well','excellent','nice','job'],['next','shipment','freight','pallets','load','cargo','delivery','pallet'],['berlin','warsaw','tomorrow','monday','office','go','pick','take','warehouse','city']] }
  ]},
  { id:'interview', icon:'🇪🇺', title:'Собеседование на работу в ЕС', desc:'Сезонная работа: ИИ — рекрутер. Расскажи о себе и условиях.', ai:'Recruiter Anna', pitch:1.15, steps:[
    { q:'Good morning! Please introduce yourself.', ru:'Доброе утро! Представьтесь, пожалуйста.', model:'Good morning. My name is Alex. I am twenty-eight years old and I am from Kyrgyzstan. I am hardworking and reliable.', kw:[['name','am','i\'m'],['from','kyrgyzstan','years','old','live','come'],['hardworking','reliable','responsible','experience','worked','work','careful','motivated']] },
    { q:'Why do you want to work in Europe this season?', ru:'Почему вы хотите работать в Европе в этом сезоне?', model:'I want to improve my English, gain international experience and earn a good wage for my family.', kw:[['want','would like','like','hope','need'],['experience','english','money','wage','salary','earn','learn','improve','career','opportunity','family'],['because','and','to','for']] },
    { q:'Do you have any experience in this kind of work?', ru:'Есть ли у вас опыт такой работы?', model:'Yes, I have three years of experience. I worked in logistics and I know how to follow instructions.', kw:[['yes','no','have','had'],['experience','years','year','worked','work','job'],['logistics','warehouse','farm','driver','factory','construction','hotel','restaurant','team','instructions','shift']] },
    { q:'Are you ready to work overtime and follow our safety regulations?', ru:'Готовы ли вы работать сверхурочно и соблюдать правила безопасности?', model:'Yes, I am ready to work overtime. Safety is very important and I always follow the safety regulations.', kw:[['yes','ready','sure','of course','absolutely','definitely'],['overtime','extra','shifts','hours','weekends','work'],['safety','regulations','rules','follow','important','careful','protect']] },
    { q:'When can you start, and how long can you stay?', ru:'Когда вы можете начать и как долго готовы остаться?', model:'I can start next Monday and I can stay for the whole season, about six months.', kw:[['start','begin','available','ready','can'],['monday','week','month','tomorrow','next','immediately','soon','date','january','february','march','april','may','june'],['stay','season','months','month','six','whole','until','contract','long']] }
  ]}
];
let dl = { sc: null, step: 0, scores: [], awaiting: false, answered: false };

function renderScenarioList() {
  $('#scenario-list').innerHTML = SCENARIOS.map(s => {
    const best = S.dlg[s.id]?.best;
    return `<button data-sc="${s.id}" class="glass p-4 text-left w-full hover:bg-white/10 transition ${dl.sc?.id === s.id ? '!border-fuchsia-400' : ''}">
      <div class="flex items-center gap-3"><div class="text-3xl">${s.icon}</div>
      <div class="flex-1"><div class="font-bold">${s.title}</div><div class="text-xs text-slate-400">${s.desc}</div></div></div>
      <div class="mt-2 text-xs text-slate-400 flex justify-between"><span>5 реплик · ${s.ai}</span><span>${best != null ? '🏆 лучший: ' + best + '%' : 'не пройден'}</span></div></button>`;
  }).join('');
  $$('#scenario-list button').forEach(b => b.onclick = () => openScenario(b.dataset.sc));
}
function chatPush(type, html, extra = '') {
  const c = $('#chat'); const d = document.createElement('div');
  d.className = 'bubble bubble-' + type; d.innerHTML = html + extra; c.appendChild(d); c.scrollTop = c.scrollHeight;
}
function setDlgControls(on) {
  ['#dlg-mic', '#dlg-replay', '#dlg-help', '#dlg-text', '#dlg-send'].forEach(s => { $(s).disabled = !on; });
}
function openScenario(id) {
  dl = { sc: SCENARIOS.find(s => s.id === id), step: 0, scores: [], awaiting: false, answered: false };
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  $('#chat').innerHTML = ''; $('#dlg-next').classList.add('hidden'); $('#dlg-hint').textContent = '';
  $('#dlg-title').textContent = dl.sc.icon + ' ' + dl.sc.title;
  $('#dlg-sub').textContent = 'Собеседник: ' + dl.sc.ai;
  chatPush('sys', `📌 <b>${dl.sc.title}</b><br>${dl.sc.desc}<br>Слушай вопрос и отвечай по-английски — голосом или текстом. Ответ оценивается по ключевым идеям.`);
  renderScenarioList(); nextQuestion();
}
function nextQuestion() {
  const sc = dl.sc;
  if (dl.step >= sc.steps.length) return finishScenario();
  const st = sc.steps[dl.step];
  $('#dlg-step').textContent = `Реплика ${dl.step + 1}/${sc.steps.length}`;
  chatPush('ai', `<div class="text-xs text-violet-300 mb-1">${sc.ai}</div><div class="text-base font-medium">${st.q}</div><div class="text-xs text-slate-400 mt-1">${st.ru}</div>`,
    `<button class="chip mt-2 hover:bg-white/20" ${sayAttr(st.q, parseFloat($('#ai-rate').value))}>🔊 слушать</button>`);
  dl.awaiting = true; dl.answered = false; setDlgControls(true); $('#dlg-next').classList.add('hidden');
  $('#dlg-hint').textContent = '';
  const myStep = dl.step;
  const afterQ = () => { if (dl.sc === sc && dl.step === myStep && dl.awaiting && $('#ai-automic').checked && !activeRec) startMic($('#dlg-mic'), alts => submitAnswer(alts[0]), '🎤 Ответить голосом'); };
  if ($('#ai-auto').checked && 'speechSynthesis' in window) speak(st.q, { rate: parseFloat($('#ai-rate').value), pitch: sc.pitch, onend: afterQ });
  else afterQ();
}
function evaluateAnswer(text) {
  const st = dl.sc.steps[dl.step], n = ' ' + norm(text) + ' ';
  const words = norm(text).split(' ').filter(Boolean);
  let hit = 0;
  const missed = [];
  st.kw.forEach(group => {
    const ok = group.some(k => n.includes(' ' + norm(k) + ' ') || (k.length > 4 && words.some(w => w.length > 3 && sim(w, k) >= 0.82)));
    if (ok) hit++; else missed.push(group.slice(0, 3).join(' / '));
  });
  const coverage = hit / st.kw.length;
  const score = Math.min(100, Math.round(coverage * 80 + Math.min(words.length, 10) / 10 * 20));
  return { score, missed, hit, total: st.kw.length };
}
function submitAnswer(text) {
  text = text.trim(); if (!text || !dl.awaiting) return;
  dl.awaiting = false; dl.answered = true;
  chatPush('me', `<div class="text-xs text-emerald-300 mb-1">Ты</div>${text}`);
  const r = evaluateAnswer(text), st = dl.sc.steps[dl.step];
  dl.scores.push(r.score);
  let tone, head;
  if (r.score >= 75) { tone = '✅'; head = 'Отличный ответ!'; }
  else if (r.score >= 50) { tone = '👍'; head = 'Хорошо, но можно полнее.'; }
  else { tone = '⚠️'; head = 'Ответ неполный.'; }
  chatPush('sys', `${tone} <b>${head}</b> Оценка: <b>${r.score}%</b> (идей: ${r.hit}/${r.total})` +
    (r.missed.length ? `<br><span class="text-slate-400">Не хватило: ${r.missed.join(' · ')}</span>` : '') +
    `<br><span class="text-slate-300">Пример: <span class="say" ${sayAttr(st.model, .9)}>${st.model}</span></span>`);
  setDlgControls(false); $('#dlg-replay').disabled = false;
  const nb = $('#dlg-next'); nb.classList.remove('hidden');
  nb.textContent = dl.step + 1 >= dl.sc.steps.length ? 'Завершить 🏁' : 'Далее →';
}
function finishScenario() {
  const avg = Math.round(dl.scores.reduce((a, b) => a + b, 0) / Math.max(1, dl.scores.length));
  const prev = S.dlg[dl.sc.id] || { best: 0, runs: 0 };
  S.dlg[dl.sc.id] = { best: Math.max(prev.best, avg), runs: prev.runs + 1 }; save();
  $('#dlg-step').textContent = 'Готово';
  markSub('3a', true);
  const grade = avg >= 75 ? '🏆 Отлично! Ты готов к реальному разговору.' : avg >= 50 ? '👍 Хороший результат. Повтори сценарий, добавляя детали.' : '💪 Пройди сценарий ещё раз и используй подсказки.';
  chatPush('sys', `🏁 <b>Диалог завершён.</b> Средняя оценка: <b>${avg}%</b><br>${grade}<br><button class="btn mt-2" onclick="openScenario('${dl.sc.id}')">↺ Пройти заново</button>`);
  setDlgControls(false); $('#dlg-next').classList.add('hidden'); renderScenarioList();
}
$('#dlg-mic').onclick = () => { if (dl.awaiting) startMic($('#dlg-mic'), alts => submitAnswer(alts[0]), '🎤 Ответить голосом'); };
$('#dlg-replay').onclick = () => { if (!dl.sc) return; const st = dl.sc.steps[Math.min(dl.step, dl.sc.steps.length - 1)]; speak(st.q, { rate: parseFloat($('#ai-rate').value), pitch: dl.sc.pitch }); };
$('#dlg-help').onclick = () => {
  const st = dl.sc.steps[dl.step];
  $('#dlg-hint').innerHTML = `💡 Образец: <span class="say text-violet-300" ${sayAttr(st.model, .85)}>${st.model}</span> · Ключевые идеи: ${st.kw.map(g => g[0]).join(', ')}`;
};
$('#dlg-next').onclick = () => { dl.step++; nextQuestion(); };
$('#dlg-form').onsubmit = e => { e.preventDefault(); const v = $('#dlg-text').value; $('#dlg-text').value = ''; submitAnswer(v); };

/* ============================================================
   МОДУЛЬ 3: ПЛАН ДНЯ И ТАЙМЕР
   ============================================================ */
const BLOCKS = [
  { id:'b1', icon:'📚', title:'Словарный запас', min:45, items:['Выучить 15 новых слов в тренажёре (кнопка «Выучил слово»)','Пройти вкладку «Повторение» до конца (10 мин)','Прочитать короткий текст по выбранному треку (10 мин)','Выписать 5 фраз-коллокаций и составить с ними предложения'] },
  { id:'b2', icon:'✍️', title:'Грамматика и письмо', min:60, items:['Прочитать правило дня на экране «Старт дня» (15 мин)','Выполнить 15–20 упражнений на закрепление (20 мин)','Написать мини-текст на 100 слов по заданию дня (20 мин)','Исправить ошибки и переписать текст (5 мин)'] },
  { id:'b3', icon:'🎧', title:'Аудирование и говорение', min:75, items:['Пройти сценарий в «Диалогах» голосом (25 мин)','Shadowing: повторять за диктором предложение за предложением (20 мин)','Аудирование 25 мин: подкаст или видео с английскими субтитрами','Записать на диктофон монолог 2 минуты и прослушать (5 мин)'] },
  { id:'b4', icon:'🌊', title:'Пассивный фон и закрепление', min:30, items:['Английский подкаст или YouTube фоном (дорога, готовка, прогулка)','Сериал или видео с английскими субтитрами','Телефон и лента соцсетей на английском языке','Быстрое повторение слов перед сном (5 мин)'] }
];
function dayChecks() { return S.checks[todayKey()] || {}; }
function renderPlan() {
  const d = new Date();
  $('#plan-date').textContent = d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · 3.5 часа = 210 минут';
  const ch = dayChecks(), log = S.logs[todayKey()] || {};
  let done = 0, total = 0;
  $('#blocks').innerHTML = BLOCKS.map(b => {
    const d2 = b.items.filter((_, i) => ch[b.id + i]).length; done += d2; total += b.items.length;
    const pct = Math.round(d2 / b.items.length * 100);
    return `<div class="glass p-5">
      <div class="flex items-center justify-between mb-3">
        <div class="flex items-center gap-3"><div class="text-2xl">${b.icon}</div>
          <div><div class="font-bold">${b.title}</div><div class="text-xs text-slate-400">${b.min} мин · таймер: ${log[b.id] || 0} мин</div></div></div>
        <span class="chip ${pct === 100 ? '!bg-emerald-500/30 text-emerald-200' : ''}">${pct}%</span>
      </div>
      <div class="bar mb-3"><div class="bg-gradient-to-r from-violet-500 to-emerald-400" style="width:${pct}%"></div></div>
      <div class="space-y-2">${b.items.map((it, i) => `
        <label class="flex items-start gap-3 text-sm cursor-pointer p-2 rounded-lg hover:bg-white/5">
          <input type="checkbox" class="ck mt-0.5" data-k="${b.id}${i}" ${ch[b.id + i] ? 'checked' : ''}>
          <span class="${ch[b.id + i] ? 'line-through text-slate-500' : ''}">${it}</span></label>`).join('')}</div>
      ${b.id === 'b1' ? `<button class="btn mt-3" onclick="showTab('trainer')">Открыть тренажёр →</button>` : ''}
      ${b.id === 'b3' ? `<button class="btn mt-3" onclick="showTab('dialogs')">Открыть диалоги →</button>` : ''}
    </div>`;
  }).join('');
  $$('#blocks input[type=checkbox]').forEach(c => c.onchange = () => {
    const k = todayKey(); S.checks[k] = S.checks[k] || {}; S.checks[k][c.dataset.k] = c.checked; save(); renderPlan(); updateGlobal();
    const nowDone = BLOCKS.every(b => b.items.every((_, i) => S.checks[k][b.id + i]));
    if (nowDone && c.checked) toast('🎉 День выполнен полностью! Отличная работа.');
  });
  $('#plan-pct').textContent = Math.round(done / total * 100) + '%';
  $('#t-block').innerHTML = BLOCKS.map(b => `<option value="${b.id}">${b.title.split(' ')[0]}</option>`).join('');
  drawTimerStats();
}
function resetDay() {
  if (!confirm('Сбросить чек-лист и учтённые минуты за сегодня?')) return;
  delete S.checks[todayKey()]; delete S.logs[todayKey()]; delete S.pomos[todayKey()]; save(); renderPlan(); updateGlobal();
}
function drawTimerStats() {
  const log = S.logs[todayKey()] || {}; const mins = Object.values(log).reduce((a, b) => a + b, 0);
  $('#t-pomos').textContent = S.pomos[todayKey()] || 0;
  $('#t-mins').textContent = mins;
  $('#t-bar').style.width = Math.min(100, mins / 210 * 100) + '%';
}
/* Таймер */
const T = { mode: 'work', dur: 45 * 60, rem: 45 * 60, running: false, end: 0, iv: null };
function fmt(s) { return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; }
function drawTimer() {
  $('#t-display').textContent = fmt(T.rem);
  $('#ring').style.strokeDashoffset = 565.49 * (1 - T.rem / T.dur);
  $('#t-label').textContent = T.mode === 'work' ? 'Фокус-сессия' : 'Перерыв';
  $('#t-start').textContent = T.running ? '⏸ Пауза' : '▶ Старт';
  $('#mode-work').classList.toggle('btn-primary', T.mode === 'work');
  $('#mode-break').classList.toggle('btn-primary', T.mode === 'break');
  document.title = T.running ? `${fmt(T.rem)} · ${T.mode === 'work' ? 'Фокус' : 'Перерыв'} — LinguaForge` : 'LinguaForge — English A1 → B1 за 16 недель';
}
function setMode(m) {
  clearInterval(T.iv); T.running = false; T.mode = m;
  T.dur = (m === 'work' ? +$('#t-work').value : +$('#t-break').value) * 60; T.rem = T.dur; drawTimer();
}
function beep() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [0, .35, .7].forEach(t => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(.3, ac.currentTime + t + .03); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t + .3);
      o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .32); });
  } catch (e) {}
}
function timerDone() {
  clearInterval(T.iv); T.running = false; beep();
  if (T.mode === 'work') {
    const k = todayKey(), b = $('#t-block').value || 'b1';
    S.logs[k] = S.logs[k] || {}; S.logs[k][b] = (S.logs[k][b] || 0) + Math.round(T.dur / 60);
    S.pomos[k] = (S.pomos[k] || 0) + 1; save();
    toast('🍅 Сессия завершена! Время на перерыв.'); setMode('break'); renderPlan(); updateGlobal();
  } else { toast('☕ Перерыв окончен — снова в бой!'); setMode('work'); }
}
function tick() { if (!T.running) return; T.rem = Math.max(0, Math.round((T.end - Date.now()) / 1000)); drawTimer(); if (T.rem <= 0) timerDone(); }
$('#t-start').onclick = () => {
  if (T.running) { T.running = false; clearInterval(T.iv); }
  else { T.running = true; T.end = Date.now() + T.rem * 1000; T.iv = setInterval(tick, 250); }
  drawTimer();
};
$('#t-reset').onclick = () => setMode(T.mode);
$('#t-skip').onclick = () => setMode(T.mode === 'work' ? 'break' : 'work');
$('#mode-work').onclick = () => setMode('work');
$('#mode-break').onclick = () => setMode('break');
$('#t-work').onchange = () => { if (!T.running && T.mode === 'work') setMode('work'); };
$('#t-break').onchange = () => { if (!T.running && T.mode === 'break') setMode('break'); };

/* ============================================================
   МОДУЛЬ 4: ДОРОЖНАЯ КАРТА + B2 ШПАРГАЛКА
   ============================================================ */
// Сроки из расчёта 3.5 ч в день и 15 новых слов в день (~1800 слов за 16 недель).
const MONTHS = [
  { n:1, level:'A1', title:'Фундамент', goal:'Звуки, базовая грамматика, ~450 слов', check:'Контрольная точка: рассказать о себе 1 минуту', weeks:[
    ['Алфавит, фонетика (IPA), приветствия, to be','100'],['Артикли, местоимения, there is/are, числа, время, Present Simple','200'],['Present Continuous, can/must, вопросы и отрицания, быт и работа','350'],['Past Simple (правильные и неправильные глаголы), мини-тест A1','450']] },
  { n:2, level:'A1 → A2', title:'Практика общения', goal:'Времена, модальные глаголы, ~900 слов', check:'Контрольная точка: диалог на 3 минуты о себе и работе', weeks:[
    ['Past Simple vs Continuous, Future (will / going to)','550'],['Степени сравнения, quantifiers, модальные глаголы','650'],['Present Perfect vs Past Simple, first conditional','800'],['Phrasal verbs, письмо и e-mail, тест A2','900']] },
  { n:3, level:'A2 → B1', title:'Английский для IT', goal:'Сложные конструкции и IT-темы, ~1350 слов', check:'Контрольная точка: 3-минутное интервью/собеседование', weeks:[
    ['Second conditional, Passive Voice','1000'],['Reported speech, relative clauses','1100'],['IT-темы: разработка, поддержка, команда + подкасты','1250'],['Письменная речь, аудиоконспекты, тест A2+','1350']] },
  { n:4, level:'B1', title:'Уверенный B1', goal:'Свободнее говорить о работе, ~1800 слов', check:'Финал: пробный тест B1 (Reading, Listening, Writing, Speaking)', weeks:[
    ['Third & mixed conditionals, wish, linking words','1450'],['Описание графиков, формальные письма, аргументация','1550'],['Собеседование и созвоны, задания на слух','1700'],['Пробный тест B1, разбор ошибок','1800']] }
];
function renderRoadmap() {
  const ci = courseInfo();
  $('#start-date').value = S.start;
  $('#road-sub').textContent = `Старт: ${S.start} · дедлайн через ${Math.max(0, ci.left)} дн. · сейчас неделя ${ci.week}/16`;
  $('#months').innerHTML = MONTHS.map(m => `
    <div class="glass p-5">
      <div class="flex items-start justify-between gap-3 mb-3">
        <div><div class="text-xs text-violet-300 font-semibold">МЕСЯЦ ${m.n} · ${m.level}</div><div class="text-lg font-extrabold">${m.title}</div><div class="text-sm text-slate-400">${m.goal}</div></div>
        <span class="chip">Недели ${(m.n-1)*4+1}–${m.n*4}</span>
      </div>
      <div class="space-y-2">${m.weeks.map((w, i) => {
        const wn = (m.n - 1) * 4 + i + 1, now = wn === ci.week && ci.day >= 1 && ci.day <= 120, past = wn < ci.week && ci.day >= 1;
        return `<div class="flex gap-3 p-2.5 rounded-xl text-sm ${now ? 'bg-fuchsia-500/15 border border-fuchsia-400/50' : 'bg-white/5'}">
          <div class="w-8 h-8 flex-none rounded-lg flex items-center justify-center font-bold ${past ? 'bg-emerald-500/30 text-emerald-200' : now ? 'bg-fuchsia-500 text-white' : 'bg-white/10'}">${past ? '✓' : wn}</div>
          <div class="flex-1">${w[0]}</div><div class="text-xs text-slate-400 whitespace-nowrap self-center">${w[1]} слов</div></div>`;
      }).join('')}</div>
      <div class="mt-3 text-xs text-amber-200 bg-amber-400/10 border border-amber-300/20 rounded-lg p-2">🎯 ${m.check}</div>
    </div>`).join('');
  $('#months').insertAdjacentHTML('beforeend', '<div class="glass p-5 text-sm"><b>После 16 недель → B2</b><div class="text-slate-400 mt-1">B2 требует около 600 часов занятий. При 3.5 ч в день это ещё 2–3 месяца, всего около 6 месяцев. При 1 ч в день — около 20 месяцев. Это ориентиры, а не гарантия. Для B2 обязательны много слушать и говорить с живыми людьми: одного приложения мало.</div></div>');
  renderCheatsheet();
}
$('#start-date').onchange = e => { if (e.target.value) { S.start = e.target.value; save(); renderRoadmap(); updateGlobal(); toast('Дата старта обновлена'); } };

const S_ = (t) => `<span class="say" ${sayAttr(t, .9)}>${t}</span>`;
let cheatDone = false;
function renderCheatsheet() {
  if (cheatDone) return; cheatDone = true;
  $('#structure').innerHTML = [
    ['1. Introduction (перефразируй задание)', 'The graph illustrates / shows / compares…', 'The line graph illustrates changes in sales between January and June.'],
    ['2. Overview (главные тренды, без цифр)', 'Overall, … / In general, …', 'Overall, sales of Product A grew, whereas sales of Product B fell.'],
    ['3. Details (цифры по группам)', 'Firstly, … Furthermore, … In contrast, …', 'Firstly, Product A increased sharply from 20 to 60 units.'],
    ['4. Conclusion / вывод', 'Consequently, … / To sum up, …', 'Consequently, Product A became the market leader.']
  ].map(([h, a, b]) => `<li class="p-3 rounded-xl bg-white/5"><div class="font-semibold text-violet-300">${h}</div><div class="text-slate-400 mt-1">Шаблон: ${S_(a)}</div><div class="mt-1">Пример: ${S_(b)}</div></li>`).join('');

  // SVG chart
  const A = [20,25,45,60,58,58], B = [50,48,42,30,28,25], mo = ['Jan','Feb','Mar','Apr','May','Jun'];
  const X = i => 50 + i * 100, Y = v => 220 - v * 3;
  const line = (arr, c) => `<polyline fill="none" stroke="${c}" stroke-width="3" points="${arr.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>` + arr.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="4" fill="${c}"/>`).join('');
  $('#chart').innerHTML = `<svg viewBox="0 0 580 260" class="w-full rounded-xl bg-black/20">
    ${[0,20,40,60].map(v => `<line x1="50" x2="550" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.1)"/><text x="12" y="${Y(v)+4}" fill="#94a3b8" font-size="11">${v}</text>`).join('')}
    ${mo.map((m, i) => `<text x="${X(i)-10}" y="245" fill="#94a3b8" font-size="11">${m}</text>`).join('')}
    ${line(A, '#34d399')}${line(B, '#f472b6')}
    <text x="400" y="25" fill="#34d399" font-size="12">● Product A</text><text x="480" y="25" fill="#f472b6" font-size="12">● Product B</text></svg>`;
  $('#sample-text').innerHTML = 'The line graph illustrates changes in sales of two products between January and June. <b>Overall</b>, sales of Product A grew significantly, <b>whereas</b> sales of Product B declined steadily. <b>Firstly</b>, Product A increased sharply from 20 to 60 units by April and then remained stable at around 58. <b>In contrast</b>, Product B fell gradually from 50 to 25 units. <b>Consequently</b>, Product A overtook Product B in March.';

  const rows = [
    ['↗ Рост','rise, increase, grow, climb, go up','a rise / an increase / growth','sharply, rapidly, significantly, steadily, slightly'],
    ['↘ Падение','fall, decrease, decline, drop, go down','a fall / a decrease / a decline','sharply, dramatically, gradually, slightly, steadily'],
    ['→ Стабильно','remain stable, stay constant, level off, plateau','a plateau / stability','at around…, at approximately…'],
    ['〰 Колебания','fluctuate, vary, oscillate','fluctuations','between … and …, wildly, slightly'],
    ['⛰ Пик / минимум','peak at, reach a peak, hit a low, bottom out','a peak / a low point','in + месяц/год, at + число']
  ];
  $('#trend-table').innerHTML = '<tr><th>Тип</th><th>Глаголы</th><th>Существительные</th><th>Наречия</th></tr>' + rows.map(r => `<tr><td class="font-semibold whitespace-nowrap">${r[0]}</td><td>${r[1].split(', ').map(S_).join(', ')}</td><td>${r[2].split(' / ').map(S_).join(' / ')}</td><td>${r[3]}</td></tr>`).join('');

  const L = [
    ['Порядок', 'Firstly, Secondly, Thirdly, Finally, Next, Then, After that'],
    ['Добавление', 'Furthermore, Moreover, In addition, Besides, Also'],
    ['Контраст', 'However, In contrast, Whereas, While, On the other hand, Nevertheless'],
    ['Причина/следствие', 'Consequently, As a result, Therefore, Thus, Because of this'],
    ['Сравнение', 'Similarly, Likewise, In the same way, Compared with'],
    ['Вывод', 'Overall, In conclusion, To sum up, In summary, All in all']
  ];
  $('#linkers').innerHTML = L.map(([h, t]) => `<div><div class="text-xs uppercase tracking-wider text-violet-300 font-semibold mb-1">${h}</div><div class="flex flex-wrap gap-1.5">${t.split(', ').map(x => `<button class="chip hover:bg-violet-500/40" ${sayAttr(x, .9)}>${x}</button>`).join('')}</div></div>`).join('');

  const subj = ['the number of tourists','sales of electric cars','the unemployment rate','average temperature','online orders','freight prices'];
  const per = ['between 2020 and 2024','over the five-year period','from January to June','during the first quarter','over the decade'];
  const verbs = [['increased','inc'],['decreased','dec'],['remained stable','stable'],['fluctuated','fluc'],['peaked','peak']];
  const advs = ['sharply','significantly','gradually','steadily','slightly','dramatically'];
  $('#g-subj').innerHTML = subj.map(x => `<option>${x}</option>`).join('');
  $('#g-per').innerHTML = per.map(x => `<option>${x}</option>`).join('');
  $('#g-verb').innerHTML = verbs.map(([a, b]) => `<option value="${b}">${a}</option>`).join('');
  $('#g-adv').innerHTML = advs.map(x => `<option>${x}</option>`).join('');
  const gen = () => {
    const s = $('#g-subj').value, v = $('#g-verb').value, a = $('#g-adv').value, f = $('#g-from').value, t = $('#g-to').value, p = $('#g-per').value;
    let txt;
    if (v === 'inc') txt = `${s} increased ${a} from ${f} to ${t} ${p}.`;
    else if (v === 'dec') txt = `${s} decreased ${a} from ${f} to ${t} ${p}.`;
    else if (v === 'stable') txt = `${s} remained stable at around ${f} ${p}.`;
    else if (v === 'fluc') txt = `${s} fluctuated ${a} between ${f} and ${t} ${p}.`;
    else txt = `${s} peaked at ${t} before falling ${a} to ${f} ${p}.`;
    txt = txt.charAt(0).toUpperCase() + txt.slice(1);
    $('#g-out').textContent = txt; return txt;
  };
  ['#g-subj', '#g-verb', '#g-adv', '#g-per'].forEach(s => $(s).onchange = gen);
  ['#g-from', '#g-to'].forEach(s => $(s).oninput = gen);
  $('#g-say').onclick = () => speak(gen(), { rate: .9 });
  gen();
}

/* ============================================================
   СТАРТ ДНЯ · ступеньки 1 → 2 → 3 → 4, грамматика дня, онбординг, статус-панель
   ============================================================ */
const WORDS_GOAL = 15, TEXT_GOAL = 100;
const UI = { grammar: false };
const escH = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dkey = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

const STEPS = [
  { n:1, min:45, icon:'📚', title:'Словарный запас', goal:'15 слов', desc:'Сначала повторяем старые, потом учим 15 новых слов в тренажёре: слушаем, повторяем в микрофон, отмечаем выученные.', now:'Откройте тренажёр и выучите 15 слов: «0.6x» → «Слушать» → «Повторить (Микрофон)» → «Выучил слово».' },
  { n:2, min:60, icon:'✍️', title:'Грамматика и письмо', goal:'правило дня + 100 слов', desc:'Читаем правило дня и пишем мини-текст на 100 слов, применяя новую тему.', now:'Откройте правило дня, прочитайте примеры и напишите мини-текст на 100 слов.' },
  { n:3, min:75, icon:'🎧', title:'Аудирование и говорение', goal:'диалог + shadowing', desc:'Ролевой диалог по сценарию вслух, затем shadowing и аудирование.', now:'Начните ролевой диалог: слушайте вопрос и отвечайте в микрофон. Потом — shadowing и аудирование.' },
  { n:4, min:30, icon:'🌙', title:'Пассивный фон и закрепление', goal:'чек-лист перед сном', desc:'Английский фоном и короткое закрепление дня перед сном.', now:'Включите английский фоном и пройдите чек-лист перед сном.' }
];
const SUB = {
  3: [['3a', 'Ролевой диалог по сценарию голосом', '25 мин'], ['3b', 'Shadowing: повторяй за диктором фразы из диалога', '20 мин'], ['3c', 'Аудирование: подкаст/видео + запись 2-минутного монолога', '30 мин']],
  4: [['4a', 'Подкаст / видео / сериал с английскими субтитрами фоном', '15 мин'], ['4b', 'Телефон и соцсети сегодня на английском', ''], ['4c', 'Прочитать вслух свой мини-текст из шага 2', '3 мин'], ['4d', 'Записать 3 новые фразы дня в заметки', '3 мин'], ['4e', 'Повторить 10 слов дня перед сном', '5 мин']]
};
const DEF_SC = { devops: 'standup', logistics: 'dispatch', seasonal: 'interview', charts: 'standup' };
const sc3 = () => S.sc3 || DEF_SC[S.track || 'devops'] || 'standup';

/* Грамматика: 32 темы от A1 до B2, на 120 дней. [уровень, тема, правило, примеры, 3 задания] */
const GR = [
["A1","To be: I am / you are / he is","Глагол <b>to be</b> = «быть». I <b>am</b> · you / we / they <b>are</b> · he / she / it <b>is</b>.<br>Отрицание: + not (I am not, he is not / isn't).<br>Вопрос: глагол идёт первым: <b>Are</b> you a driver?",[["I am a student.","Я студент."],["She is from Bishkek.","Она из Бишкека."],["Are you ready? — Yes, I am.","Ты готов? — Да."]],["Расскажите о себе: имя, возраст, страна, профессия (I am… I am from…).","Опишите свою семью: кто есть кто (My father is… My sister is…).","Опишите комнату или место работы (It is… They are…)."]],
["A1","Притяжательные местоимения, this / that","<b>my / your / his / her / our / their</b> — «мой, твой, его, её, наш, их».<br><b>This</b> is… — это (близко), <b>That</b> is… — то (далеко).<br>Принадлежность: <b>Tom's</b> bag — сумка Тома.",[["This is my phone.","Это мой телефон."],["That is her car.","То — её машина."],["It is Tom's bag.","Это сумка Тома."]],["Опишите 5 предметов рядом с вами (This is my… That is…).","Расскажите о друге: его работа, семья, дом (His name is… His job is…).","Опишите вещи в офисе или в машине."]],
["A1","Артикли a / an / the","<b>a / an</b> — один из многих (a truck, <b>an</b> engine — перед гласным звуком).<br><b>the</b> — конкретный, уже известный предмет (The truck is red).<br>Без артикля: множественное число и общие понятия (Trucks are big).",[["I have a car.","У меня есть машина."],["The car is new.","Эта машина новая."],["He is an engineer.","Он инженер."]],["Опишите свой день: что у вас есть (I have a… The … is…).","Опишите свой город: a park, a market, the river…","Расскажите, что есть на вашей кухне."]],
["A1","Множественное число, there is / there are","Мн. число: <b>+s</b> (truck → trucks), <b>+es</b> (box → boxes). Исключения: man → men, child → children.<br><b>There is</b> a… — один предмет; <b>There are</b>… — несколько.",[["There is a server in the room.","В комнате есть сервер."],["There are three trucks here.","Здесь три грузовика."],["Is there a hotel near here?","Рядом есть отель?"]],["Опишите свою комнату: There is… There are…","Опишите склад или офис.","Опишите ваш район."]],
["A1","Present Simple: утверждения","Привычки и факты. I / you / we / they + глагол (I work). He / she / it + <b>-s</b> (he works).<br>Маркеры: every day, usually, always, often.",[["I work every day.","Я работаю каждый день."],["She starts at eight.","Она начинает в восемь."],["He drives to the warehouse.","Он едет на склад."]],["Опишите свой обычный день с утра до вечера (I wake up at…).","Опишите рабочий день друга (He / She…).","Что вы делаете каждые выходные?"]],
["A1","Present Simple: вопросы и отрицания","Вопрос: <b>Do</b> you work? / <b>Does</b> he work? (после does глагол без -s!).<br>Отрицание: I <b>don't</b> work; he <b>doesn't</b> work.<br>Краткие ответы: Yes, I do. / No, he doesn't.",[["Do you speak English?","Вы говорите по-английски?"],["He doesn't drive at night.","Он не ездит ночью."],["Does she work here?","Она работает здесь?"]],["Напишите 5 вопросов коллеге и ответьте на них.","Что вы НЕ делаете по утрам? (I don't…)","Сравните свой день и день друга (I … but he doesn't…)."]],
["A1","Present Continuous","Действие <b>прямо сейчас</b>: am / is / are + глагол-ing (I am working).<br>Отрицание: am not / isn't / aren't. Вопрос: Are you working?<br>Маркеры: now, at the moment, today.",[["I am learning English now.","Я сейчас учу английский."],["They are loading the truck.","Они загружают грузовик."],["Is he waiting?","Он ждёт?"]],["Что вы делаете прямо сейчас? Опишите комнату и людей вокруг.","Опишите улицу за окном (People are walking…).","Что делают ваши близкие прямо сейчас?"]],
["A1","can / can't / must / have to","<b>can</b> — уметь, мочь (I can drive); <b>can't</b> — не могу.<br><b>must</b> — должен (изнутри), <b>have to</b> — обязан (правила, обстоятельства).<br>После can / must глагол без to.",[["I can fix servers.","Я умею чинить серверы."],["You must wear a helmet.","Нужно носить каску."],["I have to start at six.","Мне нужно начинать в шесть."]],["Что вы умеете и не умеете делать? (I can… I can't…)","Правила на работе: что надо и нельзя (You must… You mustn't…).","Что вам нужно сделать на этой неделе? (I have to…)"]],
["A2","Past Simple: was / were и правильные глаголы","<b>was / were</b>: I was, they were.<br>Правильные глаголы + <b>-ed</b> (work → worked, stop → stopped, study → studied).<br>Маркеры: yesterday, last week, ago.",[["I was at work yesterday.","Вчера я был на работе."],["We checked the cargo.","Мы проверили груз."],["She studied English last year.","Она учила английский в прошлом году."]],["Расскажите, что вы делали вчера.","Расскажите о прошлых выходных.","Расскажите о первом дне на работе или учёбе."]],
["A2","Past Simple: неправильные глаголы и did","Неправильные: go → went, have → had, see → saw, make → made, take → took, buy → bought.<br>Вопрос и отрицание: <b>did / didn't</b> + глагол в начальной форме: Did you go? I didn't go.",[["I went to Poland in 2024.","Я ездил в Польшу в 2024 году."],["Did you see the report? — No, I didn't.","Ты видел отчёт? — Нет."],["She took the bus.","Она поехала на автобусе."]],["Расскажите о поездке или путешествии.","Что вы сделали на прошлой неделе? 8 предложений.","Расскажите историю: что случилось вчера на работе."]],
["A2","Past Continuous и Past Simple","<b>was / were + -ing</b> — процесс в прошлом (I was driving).<br>Past Simple — короткое событие. <b>when / while</b>: I was driving when the phone rang.",[["I was working when he called.","Я работал, когда он позвонил."],["While they were loading, it started to rain.","Пока они грузили, пошёл дождь."],["What were you doing at nine?","Что ты делал в девять?"]],["Что вы делали вчера в 8 вечера? Что случилось в этот момент?","Опишите происшествие в дороге.","Расскажите, что происходило, когда вы узнали важную новость."]],
["A2","Будущее: will и going to","<b>will</b> — решение сейчас, обещание, предсказание (I'll call you).<br><b>be going to</b> — заранее запланировано (I'm going to study).<br>Отрицание: won't.",[["I'll help you with the server.","Я помогу тебе с сервером."],["We are going to travel in spring.","Мы собираемся поехать весной."],["It won't take long.","Это не займёт много времени."]],["Ваши планы на следующий месяц (I'm going to…).","Что вы будете делать через год? (I will…)","Составьте план завтрашнего дня."]],
["A2","Степени сравнения","Короткие: <b>+er / the +est</b> (fast → faster → the fastest).<br>Длинные: <b>more / the most</b> (expensive → more expensive → the most expensive).<br>Исключения: good → better → the best, bad → worse → the worst. Сравнение: <b>than</b>.",[["This truck is faster than that one.","Этот грузовик быстрее того."],["It is the most expensive route.","Это самый дорогой маршрут."],["English is easier than I thought.","Английский легче, чем я думал."]],["Сравните два города или две страны.","Сравните две профессии или два способа доставки.","Кто или что самое лучшее в вашей жизни? (the best…)"]],
["A2","some / any / much / many","Исчисляемые (truck → trucks): <b>many, a few, how many</b>.<br>Неисчисляемые (water, time, money): <b>much, a little, how much</b>.<br><b>some</b> — в утверждениях, <b>any</b> — в вопросах и отрицаниях.",[["How much time do we have?","Сколько у нас времени?"],["There aren't any seats left.","Свободных мест не осталось."],["I have a few questions.","У меня несколько вопросов."]],["Опишите свою кухню: some, any, much, many.","Сколько денег и времени нужно на подготовку к поездке?","Составьте вопросы работодателю (How much…? How many…?)."]],
["B1","Present Perfect","<b>have / has + V3</b> — результат или опыт без указания времени (I have finished).<br>Маркеры: already, yet, ever, never, just.<br>V3: go → gone, see → seen, do → done, be → been.",[["I have already sent the report.","Я уже отправил отчёт."],["Have you ever been to Germany?","Вы бывали в Германии?"],["She hasn't arrived yet.","Она ещё не прибыла."]],["Что вы уже сделали в жизни? (I have…)","Чего вы никогда не делали? (I have never…)","Что вы уже сделали сегодня для изучения английского?"]],
["B1","Present Perfect и Past Simple, for / since","Past Simple — конкретное время (I saw it yesterday). Present Perfect — связь с настоящим.<br><b>for</b> + период (for three years), <b>since</b> + точка начала (since 2022).",[["I have worked here for two years.","Я работаю здесь два года."],["I have lived here since 2020.","Я живу здесь с 2020 года."],["I visited Poland in May.","Я был в Польше в мае."]],["Расскажите о своём опыте работы (for / since).","Расскажите, как давно вы учите английский.","Расскажите о важном событии в прошлом и о его результате сейчас."]],
["B1","First conditional","<b>If + Present Simple, will + глагол</b> — реальная ситуация в будущем.<br>If the truck is late, I will call you.<br>После if нельзя ставить will!",[["If it rains, we will stay home.","Если пойдёт дождь, мы останемся дома."],["If the server crashes, we'll do a rollback.","Если сервер упадёт, сделаем откат."],["What will you do if you don't get the visa?","Что будешь делать, если не получишь визу?"]],["Что произойдёт, если вы выучите английский до B2?","Опишите план действий при проблеме на работе (If… I will…).","Если у вас будет свободный день, что вы сделаете?"]],
["B1","Фразовые глаголы","Глагол + частица, значение часто меняется: <b>turn on / off, look for</b> (искать), <b>pick up, give up, set up</b> (настроить), <b>carry out</b> (выполнить), <b>check in</b>.<br>С местоимением оно ставится между: turn <b>it</b> on.",[["Please turn off the server.","Выключи сервер, пожалуйста."],["I'm looking for a new job.","Я ищу новую работу."],["We set up the system yesterday.","Мы настроили систему вчера."]],["Опишите утро, используя 6+ фразовых глаголов (wake up, get up, turn on…).","Опишите настройку системы или оборудования.","Расскажите, как вы искали работу (look for, apply for, find out…)."]],
["B1","Second conditional","<b>If + Past Simple, would + глагол</b> — нереальная или маловероятная ситуация.<br>If I had more time, I would study more.<br>С to be часто: If I <b>were</b> you…",[["If I had a car, I would drive to Berlin.","Если бы у меня была машина, я бы поехал в Берлин."],["If I were you, I would accept the offer.","На твоём месте я бы принял предложение."],["What would you do if you won a lot of money?","Что бы вы сделали, выиграв много денег?"]],["Что бы вы сделали, если бы жили в Европе?","Если бы вы были начальником на один день…","Если бы у вас было больше времени и денег…"]],
["B1","Passive Voice","<b>be + V3</b>: важен объект или результат, а не тот, кто действует.<br>Present: The cargo is checked. Past: It was delivered on Monday. Future: It will be sent.<br>Исполнитель: <b>by</b>.",[["The package was delivered yesterday.","Посылку доставили вчера."],["All trucks are checked every morning.","Все грузовики проверяют каждое утро."],["The system will be updated tonight.","Систему обновят сегодня ночью."]],["Опишите, как работает ваша компания (Products are made / shipped…).","Опишите процесс доставки груза или релиза по шагам.","Расскажите об известном здании (It was built…)."]],
["B1","Reported speech","Передача чужих слов: время сдвигается назад: am / is → was, do → did, will → would, can → could.<br>«I am tired» → He said (that) he <b>was</b> tired.<br>Вопросы: She asked <b>if</b> I was ready.",[["He said he was busy.","Он сказал, что занят."],["She told me she would call later.","Она сказала мне, что позвонит позже."],["They asked if the truck was ready.","Они спросили, готов ли грузовик."]],["Перескажите разговор с коллегой или другом.","Перескажите инструкции, которые вам дали на работе.","Что сказал вам преподаватель или руководитель на прошлой неделе?"]],
["B1","Относительные придаточные","<b>who</b> — люди, <b>which</b> — предметы, <b>that</b> — и те, и другие, <b>where</b> — места.<br>The man <b>who</b> called is a driver. The truck <b>which</b> broke down is old.",[["The engineer who fixed it works here.","Инженер, который это починил, работает здесь."],["This is the warehouse where we load cargo.","Это склад, где мы грузим товар."],["The route that we chose is faster.","Маршрут, который мы выбрали, быстрее."]],["Опишите 5 людей из вашей жизни (…who…).","Опишите 5 мест (…where…).","Опишите вещи, которые вам нужны (…which / that…)."]],
["B1","Модальные: совет и предположение","<b>should</b> — совет (You should rest).<br><b>must be</b> — уверен, что так (He must be tired).<br><b>might / may / could</b> — возможно (It might rain). <b>can't be</b> — не может быть.",[["You should check the logs first.","Тебе стоит сначала проверить логи."],["He must be at the warehouse.","Он, должно быть, на складе."],["It can't be a mistake.","Это не может быть ошибкой."]],["Дайте советы новичку в вашей профессии (You should…).","Что могло случиться? Предположения о проблеме (It might be…).","Вспомните ситуацию и сделайте предположения (He must be…, She might be…)."]],
["B1","Герундий и инфинитив","<b>+ -ing</b>: enjoy, avoid, finish, mind, keep (I enjoy working).<br><b>+ to</b>: want, need, decide, plan, hope (I want to go).<br>После предлогов — только -ing: interested in learning.",[["I enjoy working with servers.","Мне нравится работать с серверами."],["We decided to change the route.","Мы решили изменить маршрут."],["She is good at solving problems.","Она хорошо решает проблемы."]],["Что вам нравится и не нравится делать (enjoy, hate, avoid…).","Ваши цели и планы (I want to… I plan to… I hope to…).","Опишите свои сильные стороны (I am good at… interested in…)."]],
["B2","Present Perfect Continuous","<b>have / has been + -ing</b> — процесс, который начался и длится до сих пор (или только закончился).<br>I have been learning English for two months.<br>How long have you been working here?",[["I have been studying for three hours.","Я занимаюсь уже три часа."],["How long have you been waiting?","Как долго вы ждёте?"],["It has been raining all day.","Весь день идёт дождь."]],["Расскажите, как давно и чем вы занимаетесь (for / since).","Что вы делали в последнее время, чтобы подготовиться к своей цели?","Почему вы устали? Что вы делали весь день?"]],
["B2","Формальное письмо и e-mail","Структура: Subject → Dear Mr / Ms… → цель (I am writing to…) → детали → просьба (Could you please…?) → Yours sincerely / Best regards.<br>Формулы: I would like to…, Please find attached…, I look forward to hearing from you.",[["I am writing to ask about the vacancy.","Я пишу, чтобы узнать о вакансии."],["Could you please send me the contract?","Не могли бы вы прислать мне договор?"],["I look forward to hearing from you.","Буду рад вашему ответу."]],["Напишите письмо работодателю в ЕС о сезонной вакансии.","Письмо с жалобой на задержку груза.","Письмо коллеге с отчётом о проделанной работе (Please find attached…)."]],
["B2","Third conditional и wish","<b>If + Past Perfect, would have + V3</b> — о прошлом, которое нельзя изменить.<br>If I had left earlier, I would have arrived on time.<br><b>wish + Past Perfect</b> — сожаление: I wish I had studied more.",[["If we had checked the logs, we would have found the bug.","Если бы мы проверили логи, мы бы нашли баг."],["I wish I had started earlier.","Жаль, что я не начал раньше."],["If she hadn't missed the bus, she would have been on time.","Если бы она не пропустила автобус, она бы не опоздала."]],["О чём вы жалеете и что сделали бы иначе?","Разберите ошибку на работе: что нужно было сделать иначе.","Как изменилась бы жизнь, если бы вы начали учить английский раньше?"]],
["B2","Связки: although, despite, however","Контраст: <b>although / even though</b> + предложение; <b>despite / in spite of</b> + существительное или -ing; <b>however</b> — в начале нового предложения.<br>Причина: because, since, due to. Результат: so, therefore, as a result.",[["Although it was late, we finished the job.","Хотя было поздно, мы закончили работу."],["Despite the delay, the cargo arrived safely.","Несмотря на задержку, груз прибыл в целости."],["The price rose; however, demand stayed high.","Цена выросла, однако спрос остался высоким."]],["Плюсы и минусы работы в другой стране (although, however…).","Опишите проблему, причины и следствия (due to, as a result).","Мини-эссе: онлайн-обучение или офлайн."]],
["B2","Описание графиков и трендов","Структура: Intro → Overview → Details → Conclusion.<br>Глаголы: rise, increase, fall, decline, fluctuate, remain stable. Наречия: sharply, gradually, steadily, slightly.<br>Цифры: from X to Y, at around, peak at.",[["Sales increased sharply from 20 to 60 units.","Продажи резко выросли с 20 до 60."],["Prices remained stable at around 50 euros.","Цены оставались стабильными около 50 евро."],["Overall, the trend is positive.","В целом тенденция положительная."]],["Опишите график: выручка выросла с 10 до 50 за год.","Опишите два графика с разными трендами (whereas, in contrast).","Придумайте свой график и опишите его по структуре."]],
["B2","Эссе «за и против»","Структура: 1) Introduction (тема + тезис), 2) аргументы «за» (Firstly… Furthermore…), 3) аргументы «против» (On the other hand…), 4) Conclusion (To sum up… / Consequently…).<br>Каждый абзац: мысль → пример.",[["On the one hand, remote work saves time.","С одной стороны, удалёнка экономит время."],["On the other hand, it can be lonely.","С другой стороны, она может быть одинокой."],["To sum up, both sides have strong points.","Подводя итог, у обеих сторон есть сильные доводы."]],["Эссе: работать за границей — за и против.","Эссе: удалённая работа — за и против.","Эссе: стоит ли учить язык с помощью ИИ?"]],
["B2","Структура монолога (Speaking)","Монолог 1–2 минуты: Intro → 3 пункта (First of all, Another point is, Finally) → вывод.<br>Приёмы: смягчение (I would say, It seems that), паузы-заполнители (Well, Let me think), примеры (For instance).<br>Не молчите — перефразируйте мысль.",[["Well, let me think about that.","Так, дайте подумать об этом."],["For instance, last year I worked in logistics.","Например, в прошлом году я работал в логистике."],["I would say that it depends on the situation.","Я бы сказал, что это зависит от ситуации."]],["Напишите сценарий монолога на 2 минуты: «Идеальная работа» — и прочитайте вслух.","Сценарий: «Расскажите о проблеме, которую вы решили».","Сценарий: «Почему английский важен для вас?»"]],
["B2","Разбор частых ошибок (финал)","Частые ошибки: артикли (a / the), -s в 3-м лице, времена, порядок слов в вопросе, предлоги (depend on, interested in), Present Perfect и Past Simple.<br>Проверка текста: 1) времена 2) артикли 3) связки 4) повторы слов.",[["She works here.","Она работает здесь (не «work»)."],["I am interested in logistics.","Меня интересует логистика."],["I have lived here since 2020.","Я живу здесь с 2020 года."]],["Итоговое эссе «Мой путь от A1 до B2».","Письмо будущему работодателю о себе и опыте.","Опишите график по своему выбору и проверьте текст по чек-листу."]]
];

/* ---------- Данные дня ---------- */
function courseDay() { return Math.min(120, Math.max(1, courseInfo().day)); }
function topicOfDay(d) { return Math.min(GR.length - 1, Math.floor((d - 1) * GR.length / 120)); }
function grammarToday() {
  const day = courseDay(), i = topicOfDay(day), g = GR[i];
  let k = 0; while (day - k - 1 >= 1 && topicOfDay(day - k - 1) === i) k++;
  let span = 0; for (let d = 1; d <= 120; d++) if (topicOfDay(d) === i) span++;
  return { i, lvl: g[0], t: g[1], rule: g[2], ex: g[3], pr: g[4], k, span, prompt: g[4][k % g[4].length] };
}
function DAY() { const k = todayKey(); if (!S.days[k]) S.days[k] = { done: {}, sub: {}, text: '' }; return S.days[k]; }
function wordsToday() { const k = todayKey(); let c = 0; for (const id in S.learned) if (dkey(S.learned[id]) === k) c++; return c + (S.manualLog[k] || 0); }
// Повторы одного слова не накручивают счёт: не больше двух на каждое разное слово.
const countWords = t => { const ws = (t || '').toLowerCase().match(/[a-z][a-z'’-]*/g) || []; return Math.min(ws.length, new Set(ws).size * 2); };
const isDone = n => !!DAY().done[n];
function curStep() { for (const s of STEPS) if (!isDone(s.n)) return s.n; return 0; }
function dayLabel() {
  const ci = courseInfo();
  if (ci.day < 1) return { day: `Старт через ${1 - ci.day} дн.`, week: 'Неделя 1 из 16' };
  return { day: `День ${Math.min(120, ci.day)} из 120` + (ci.day > 120 ? ' · курс завершён' : ''), week: `Неделя ${ci.week} из 16` };
}

/* ---------- Отметки шагов ---------- */
function setDone(n, v, silent) {
  const d = DAY(); if (!!d.done[n] === !!v) return;
  d.done[n] = !!v; save();
  if (v && !silent) { const nx = curStep(); toast(nx ? `✅ Шаг ${n} выполнен! Дальше — Шаг ${nx}.` : '🎉 Все 4 шага на сегодня выполнены! Отличная работа.'); }
  refreshFlow();
}
function toggleStep(n) { setDone(n, !isDone(n)); }
function markSub(id, v) {
  const d = DAY(); d.sub[id] = !!v; save();
  const n = +id[0]; setDone(n, SUB[n].every(x => d.sub[x[0]]));
  refreshFlow();
}
function autoStep1() { if (!isDone(1) && wordsToday() >= WORDS_GOAL) setDone(1, true); }
function resetToday() { if (!confirm('Сбросить отметки шагов за сегодня? Мини-текст сохранится.')) return; const d = DAY(); d.done = {}; d.sub = {}; save(); refreshFlow(); }

/* ---------- Переходы ---------- */
function runStep(n) { ({ 1: goStep1, 2: openGrammar, 3: startDialog, 4: goStep4 })[n](); }
function continueStep() {
  const cs = curStep();
  if (!cs) { showTab('start'); toast('Все шаги на сегодня выполнены. До завтра! 🎉'); return; }
  runStep(cs);
}
function goStep1() { cur.track = S.track || 'devops'; cur.i = firstUnlearned(); showTab('trainer'); renderTrainer(); }
function openGrammar() { UI.grammar = true; showTab('start'); setTimeout(() => { const p = $('#step-panel'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 400); }
function startDialog() { S.automic = true; save(); $('#ai-automic').checked = true; showTab('dialogs'); openScenario(sc3()); }
function goStep4() { showTab('start'); setTimeout(() => { const c = $('#step-card-4'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 400); }

/* ---------- Шапка: статус и «Что делать сейчас?» ---------- */
function renderStatus() {
  const L = dayLabel(), cs = curStep();
  $('#st-day').textContent = L.day; $('#st-week').textContent = L.week;
  $('#st-dots').innerHTML = STEPS.map(s => {
    const dn = isDone(s.n), c = cs === s.n;
    return `<span title="Шаг ${s.n}: ${s.title}" class="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${dn ? 'bg-emerald-500 text-white' : c ? 'bg-fuchsia-600 text-white ring-2 ring-fuchsia-300' : 'bg-white/10 text-slate-400'}">${dn ? '✓' : s.n}</span>`;
  }).join('');
  $('#btn-continue').innerHTML = cs ? `<span>▶ Продолжить<span class="tfull"> текущий шаг</span> <span class="hidden sm:inline">(Шаг ${cs})</span></span>` : '🎉 День выполнен';
  const st = cs ? STEPS[cs - 1] : null;
  $('#what-pop').innerHTML = st ? `
    <div class="text-xs uppercase tracking-wider text-fuchsia-300 font-semibold">Сейчас</div>
    <div class="font-bold text-lg mt-1">${st.icon} Шаг ${cs}: ${st.title}</div>
    <div class="text-xs text-slate-400 mb-2">${st.min} минут</div>
    <p class="text-sm text-slate-200">${st.now}</p>
    <button class="btn btn-primary w-full mt-3" onclick="closeWhat();continueStep()">Перейти к шагу ${cs} →</button>
    <div class="text-xs text-slate-500 mt-3">Порядок на каждый день: 1 → 2 → 3 → 4. Без перепрыгивания.</div>`
    : `<div class="font-bold text-lg">🎉 Все шаги выполнены</div><p class="text-sm text-slate-300 mt-1">Сегодняшняя норма сделана. Можно повторить слова или пройти ещё один диалог, а завтра начать с Шага 1.</p>`;
}
function toggleWhat() { $('#what-pop').classList.toggle('hidden'); }
function closeWhat() { const p = $('#what-pop'); if (p) p.classList.add('hidden'); }
document.addEventListener('click', e => { if (!e.target.closest('#what-wrap')) closeWhat(); });

/* ---------- Полоса контекста в тренажёре и диалогах ---------- */
function renderCtx() {
  const el = $('#ctx'); if (!el) return;
  const n = S.tab === 'trainer' ? 1 : S.tab === 'dialogs' ? 3 : 0;
  if (!n) { el.innerHTML = ''; el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const st = STEPS[n - 1], dn = isDone(n);
  el.innerHTML = `<div class="glass px-4 py-3 flex flex-wrap items-center justify-between gap-3">
    <div class="text-sm"><b>📍 Шаг ${n} из 4 · ${st.title}</b> <span class="text-slate-400">${n === 1 ? `· сегодня выучено ${wordsToday()} / ${WORDS_GOAL} слов` : '· 75 минут: диалог → shadowing → аудирование'}</span></div>
    <div class="flex gap-2"><button class="btn !py-1.5 text-xs" onclick="showTab('start')">← К шагам дня</button>
    <button class="btn ${dn ? '' : 'btn-green'} !py-1.5 text-xs" onclick="toggleStep(${n})">${dn ? '✓ Шаг выполнен' : 'Отметить шаг ' + n + ' выполненным'}</button></div></div>`;
}
function refreshFlow() { renderStatus(); renderCtx(); if (S.tab === 'start') renderSteps(); }

/* ---------- Экран «Старт дня» ---------- */
function subList(n) {
  const d = DAY();
  return `<div class="space-y-1 mt-3">${SUB[n].map(([id, t, m]) => `<label class="flex items-start gap-2.5 text-sm cursor-pointer p-1.5 rounded-lg hover:bg-white/5"><input type="checkbox" class="ck mt-0.5" ${d.sub[id] ? 'checked' : ''} onchange="markSub('${id}',this.checked)"><span class="${d.sub[id] ? 'line-through text-slate-500' : ''}">${t}${m ? ` <span class="text-xs text-slate-500">· ${m}</span>` : ''}</span></label>`).join('')}</div>`;
}
function renderStart() { renderSteps(); renderGrammar(); }
function renderSteps() {
  const cs = curStep(), L = dayLabel(), d = DAY(), wt = wordsToday(), tw = countWords(d.text), g = grammarToday();
  const doneN = STEPS.filter(s => isDone(s.n)).length, doneMin = STEPS.reduce((a, s) => a + (isDone(s.n) ? s.min : 0), 0);
  const cst = cs ? STEPS[cs - 1] : null;
  $('#start-banner').innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <div class="text-xs uppercase tracking-wider text-fuchsia-300 font-semibold">${L.day} · ${L.week}</div>
        <div class="text-2xl md:text-3xl font-extrabold mt-1">${cst ? `Ваш текущий шаг: <span class="bg-gradient-to-r from-violet-300 to-fuchsia-300 bg-clip-text text-transparent">Шаг ${cs}</span> — ${cst.title}` : '🎉 Все 4 шага на сегодня выполнены!'}</div>
        <div class="text-sm text-slate-400 mt-1">${cst ? `Не перепрыгивайте: сначала Шаг ${cs} (${cst.min} мин), потом следующий. Просто нажмите большую кнопку.` : 'Отличный день! Завтра — снова с Шага 1. Можно ещё повторить слова или пройти диалог.'}</div>
      </div>
      ${cst ? `<button class="btn btn-primary text-base px-6 py-3" onclick="runStep(${cs})">▶ Начать Шаг ${cs}</button>` : `<button class="btn" onclick="resetToday()">↺ Начать день заново</button>`}
    </div>
    <div class="mt-4 flex items-center gap-3"><div class="bar flex-1"><div class="bg-gradient-to-r from-violet-500 via-fuchsia-500 to-emerald-400" style="width:${doneMin / 210 * 100}%"></div></div><div class="text-xs text-slate-400 whitespace-nowrap">${doneMin} / 210 мин · ${doneN}/4 шага</div></div>`;

  $('#steps').innerHTML = STEPS.map(s => {
    const dn = isDone(s.n), c = cs === s.n, fut = cs && s.n > cs && !dn;
    let widget = '', btn = '';
    if (s.n === 1) {
      widget = `<label class="block text-xs text-slate-400 mb-1">Трек слов</label>
        <select class="w-full text-sm" onchange="S.track=this.value;save()">${Object.entries(TRACKS).map(([k, t]) => `<option value="${k}" ${k === (S.track || 'devops') ? 'selected' : ''}>${t.icon} ${t.name}</option>`).join('')}</select>
        <div class="mt-3 flex justify-between text-sm"><span class="text-slate-400">Сегодня выучено</span><b>${wt} / ${WORDS_GOAL}</b></div>
        <div class="bar mt-1"><div class="bg-emerald-400" style="width:${Math.min(100, wt / WORDS_GOAL * 100)}%"></div></div>`;
      btn = `<button class="btn ${c ? 'btn-primary' : ''} w-full mt-4" onclick="runStep(1)">Перейти к тренажёру слов</button>`;
    } else if (s.n === 2) {
      widget = `<div class="text-xs text-slate-400">Тема дня · ${g.lvl}</div><div class="font-semibold text-sm">${g.t}</div>
        <div class="mt-3 flex justify-between text-sm"><span class="text-slate-400">Мини-текст</span><b>${tw} / ${TEXT_GOAL} слов</b></div>
        <div class="bar mt-1"><div class="bg-emerald-400" style="width:${Math.min(100, tw / TEXT_GOAL * 100)}%"></div></div>`;
      btn = `<button class="btn ${c ? 'btn-primary' : ''} w-full mt-4" onclick="runStep(2)">Открыть правило дня и задание</button>`;
    } else if (s.n === 3) {
      widget = `<label class="block text-xs text-slate-400 mb-1">Сценарий диалога</label>
        <select class="w-full text-sm" onchange="S.sc3=this.value;save()">${SCENARIOS.map(sc => `<option value="${sc.id}" ${sc.id === sc3() ? 'selected' : ''}>${sc.icon} ${sc.title}</option>`).join('')}</select>${subList(3)}`;
      btn = `<button class="btn ${c ? 'btn-primary' : ''} w-full mt-4" onclick="runStep(3)">Начать ролевой диалог</button>`;
    } else {
      widget = `<div class="text-xs text-slate-400">Чек-лист перед сном</div>${subList(4)}`;
      btn = `<button class="btn ${c ? 'btn-primary' : ''} w-full mt-4" onclick="showTab('plan')">Открыть таймер и план дня</button>`;
    }
    const arrow = s.n < 4 ? `<div class="hidden lg:flex absolute top-1/2 -right-[1.65rem] -translate-y-1/2 z-10 w-8 h-8 rounded-full items-center justify-center text-sm border ${dn ? 'bg-emerald-500 border-emerald-300 text-white' : 'bg-[#0b0d16] border-white/20 text-fuchsia-300'}">➜</div>
      <div class="lg:hidden text-center text-2xl mt-3 -mb-3 ${dn ? 'text-emerald-400' : 'text-slate-500'}">⬇</div>` : '';
    return `<div class="relative flex flex-col" id="step-card-${s.n}">
      <div class="glass p-5 flex-1 flex flex-col ${c ? 'step-current' : ''} ${dn ? '!border-emerald-400/60' : ''} ${fut ? 'opacity-60' : ''}">
        ${c ? '<div class="text-xs font-bold text-fuchsia-300 mb-2">👉 Ваш текущий шаг</div>' : ''}
        <div class="flex items-center gap-2 mb-3">
          <span class="chip ${c ? '!bg-fuchsia-600 text-white' : ''}">ШАГ ${s.n}</span><span class="chip">⏱ ${s.min} мин</span>
          <span class="ml-auto w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${dn ? 'bg-emerald-500 text-white' : 'border border-white/20'}">${dn ? '✓' : ''}</span>
        </div>
        <div class="text-xl font-extrabold">${s.icon} ${s.title}</div>
        <div class="text-sm text-emerald-300 font-semibold">${s.goal}</div>
        <p class="text-sm text-slate-400 mt-2">${s.desc}</p>
        <div class="mt-3 flex-1">${widget}</div>
        ${btn}
        <button class="w-full mt-2 text-xs py-1.5 rounded-lg hover:bg-white/5 ${dn ? 'text-emerald-300' : 'text-slate-400'}" onclick="toggleStep(${s.n})">${dn ? '✓ Выполнено · снять отметку' : '☐ Отметить шаг выполненным'}</button>
      </div>${arrow}</div>`;
  }).join('');
}

/* ---------- Правило дня и мини-текст ---------- */
function renderGrammar() {
  const el = $('#step-panel'); if (!el) return;
  if (!UI.grammar) { el.innerHTML = ''; return; }
  const g = grammarToday(), d = DAY(), n = countWords(d.text);
  el.innerHTML = `<div class="glass p-6">
    <div class="flex flex-wrap items-start justify-between gap-3 mb-4">
      <div><div class="text-xs uppercase tracking-wider text-fuchsia-300 font-semibold">Шаг 2 · правило дня · ${g.lvl}</div>
        <div class="text-2xl font-extrabold mt-1">${g.t}</div>
        <div class="text-xs text-slate-400 mt-1">Тема ${g.i + 1} из ${GR.length} · день ${g.k + 1} из ${g.span} по этой теме</div></div>
      <button class="btn !py-1.5 text-xs" onclick="UI.grammar=false;renderGrammar()">✕ Свернуть</button>
    </div>
    <div class="grid lg:grid-cols-2 gap-5">
      <div>
        <div class="rounded-2xl bg-white/5 p-4 text-sm leading-relaxed">${g.rule}</div>
        <div class="text-xs uppercase tracking-wider text-slate-400 mt-4 mb-2">Примеры (нажми, чтобы послушать)</div>
        <div class="space-y-2">${g.ex.map(e => `<div class="p-3 rounded-xl bg-violet-500/10 border border-violet-400/20"><div class="font-semibold say" ${sayAttr(e[0], .9)}>🔊 ${escH(e[0])}</div><div class="text-xs text-slate-400 mt-0.5">${escH(e[1])}</div></div>`).join('')}</div>
      </div>
      <div>
        <div class="text-xs uppercase tracking-wider text-slate-400 mb-1">Задание на сегодня</div>
        <div class="p-3 rounded-xl bg-amber-400/10 border border-amber-300/30 text-amber-100 text-sm">${g.prompt}</div>
        <textarea id="wr-text" rows="9" class="w-full mt-3 rounded-xl p-3 text-sm bg-white/5 border border-white/15 outline-none focus:border-violet-400" placeholder="Write in English here… (нужно 100 слов; используйте конструкции из примеров)" oninput="onWrite(this)">${escH(d.text)}</textarea>
        <div class="flex items-center gap-3 mt-2"><div class="bar flex-1"><div id="wr-bar" class="bg-emerald-400" style="width:${Math.min(100, n)}%"></div></div><div class="text-sm whitespace-nowrap"><b id="wr-count">${n}</b> / ${TEXT_GOAL} слов</div></div>
        <div class="text-xs text-slate-500 mt-1">Считаются только английские слова. Когда наберётся 100 — шаг 2 отметится сам.</div>
        <div class="flex flex-wrap gap-2 mt-3">
          <button class="btn" onclick="speak(DAY().text||'Write something first',{rate:.9})">🔊 Озвучить мой текст</button>
          <button class="btn" onclick="if(confirm('Очистить текст?')){DAY().text='';save();renderGrammar();refreshFlow()}">Очистить</button>
          <button class="btn btn-green" onclick="setDone(2,true)">✓ Шаг 2 готов</button>
        </div>
      </div>
    </div></div>`;
}
let wrT;
function onWrite(el) {
  const d = DAY(); d.text = el.value; const n = countWords(d.text);
  $('#wr-count').textContent = n; $('#wr-bar').style.width = Math.min(100, n) + '%';
  clearTimeout(wrT); wrT = setTimeout(save, 400);
  if (n >= TEXT_GOAL && !isDone(2)) setDone(2, true);
}

/* ---------- Онбординг ---------- */
function showOnboarding() { $('#onb').classList.remove('hidden'); document.body.style.overflow = 'hidden'; setTimeout(() => $('#onb-go').focus(), 50); }
function closeOnboarding() { $('#onb').classList.add('hidden'); document.body.style.overflow = ''; S.onboarded = true; save(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#onb').classList.contains('hidden')) closeOnboarding(); });

/* ---------- Лесенка в тренажёре слов ---------- */
const SESS = {};
function sess() { const id = wid(cur.track, curWord()); return SESS[id] || (SESS[id] = { slow: false, listen: false }); }
function renderLadder() {
  const el = $('#ladder'); if (!el) return;
  const id = wid(cur.track, curWord()), s = sess(), best = S.pron[id] || 0, learned = !!S.learned[id];
  const chip = (ok, t, extra = '') => `<span class="px-2.5 py-1 rounded-lg text-xs font-semibold ${ok ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-400'}">${ok ? '✓ ' : ''}${t}${extra}</span>`;
  el.innerHTML = `<div class="text-xs text-slate-400 mb-1.5">Порядок работы со словом:</div>
    <div class="flex flex-wrap items-center gap-1.5">${chip(s.slow, '1 · 0.6x')}<span class="text-slate-600">→</span>${chip(s.listen, '2 · Слушать')}<span class="text-slate-600">→</span>${chip(best >= 80, '3 · Микрофон 80%+', best ? ` (лучший: ${best}%)` : '')}<span class="text-slate-600">→</span>${chip(learned, '4 · Выучил')}</div>`;
}

/* ============================================================
   ИНИЦИАЛИЗАЦИЯ
   ============================================================ */
cur.i = firstUnlearned();
renderTrainer(); renderScenarioList(); setMode('work');
$('#ai-automic').checked = !!S.automic;
renderStatus();
showTab('start');
if (!S.onboarded) setTimeout(showOnboarding, 400);
window.scrollTo(0, 0);
setInterval(updateGlobal, 60000);
if (!SR) setTimeout(() => toast('Для проверки произношения откройте файл в Google Chrome'), 1200);
