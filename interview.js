// Интервью и созвоны: банк вопросов, свой ответ, пробное интервью с таймером и записью.
(() => {
  const KEY = 'lf_interview';
  // [вопрос, перевод, образец ответа, перевод образца]. [Скобки] замените на правду о себе.
  const Q = {
    farm: [
      ['Can you tell me about yourself?', 'Расскажите о себе.', 'My name is [name]. I am [age] years old and I am from Kyrgyzstan. I am hardworking and I learn quickly.', 'Меня зовут [имя]. Мне [возраст], я из Кыргызстана. Я трудолюбивый и быстро учусь.'],
      ['Why do you want to work on a farm in the UK?', 'Почему хотите работать на ферме в Великобритании?', 'I want to earn money for my family, get new experience and improve my English.', 'Я хочу заработать для семьи, получить опыт и улучшить английский.'],
      ['Have you done farm work before?', 'Работали ли вы на ферме раньше?', 'Yes, I have. I worked [where] and picked [what]. / No, I have not, but I am ready to learn.', 'Да, работал [где] и собирал [что]. / Нет, но готов учиться.'],
      ['Are you ready to do physical work all day?', 'Готовы ли вы целый день к физической работе?', 'Yes, I am. I am healthy and I can stand and bend for many hours.', 'Да. Я здоров и могу много часов стоять и наклоняться.'],
      ['Can you work outside in cold or rainy weather?', 'Можете работать на улице в холод и дождь?', 'Yes, I can. I will wear warm and waterproof clothes.', 'Да. Я буду носить тёплую непромокаемую одежду.'],
      ['Do you have any health problems?', 'Есть ли у вас проблемы со здоровьем?', 'No, I do not. / I have [problem], but it does not stop me from working.', 'Нет. / У меня [проблема], но она не мешает работать.'],
      ['Can you lift heavy boxes?', 'Можете поднимать тяжёлые ящики?', 'Yes, I can lift about [number] kilograms safely.', 'Да, я безопасно поднимаю около [число] кг.'],
      ['Are you ready to start early in the morning?', 'Готовы начинать рано утром?', 'Yes, early mornings are not a problem for me.', 'Да, ранние подъёмы для меня не проблема.'],
      ['Can you work on weekends?', 'Можете работать в выходные?', 'Yes, I can work on weekends when it is needed.', 'Да, могу работать в выходные, когда нужно.'],
      ['How long can you stay?', 'На какой срок можете остаться?', 'I can stay for the whole season, from [month] to [month].', 'Могу остаться на весь сезон, с [месяц] по [месяц].'],
      ['When can you start?', 'Когда можете начать?', 'I can start in [month], as soon as my visa is ready.', 'Могу начать в [месяце], как только будет готова виза.'],
      ['Are you comfortable living in a shared caravan?', 'Согласны жить в общем вагончике?', 'Yes, I am. I am tidy and I respect other people.', 'Да. Я аккуратный и уважаю других.'],
      ['What would you do if you did not understand an instruction?', 'Что сделаете, если не поймёте указание?', 'I would ask the supervisor to repeat it or to show me.', 'Попрошу бригадира повторить или показать.'],
      ['What would you do if you got hurt at work?', 'Что сделаете, если получите травму на работе?', 'I would stop working and tell my supervisor immediately.', 'Прекращу работу и сразу скажу бригадиру.'],
      ['The work is paid and there are daily targets. Can you work fast?', 'Есть дневные нормы. Можете работать быстро?', 'Yes. First I will learn to do it correctly, and then I will work faster.', 'Да. Сначала научусь делать правильно, потом быстрее.'],
      ['How do you work in a team?', 'Как вы работаете в команде?', 'I like teamwork. I help others and I stay calm.', 'Я люблю работать в команде: помогаю и сохраняю спокойствие.'],
      ['What would you do if a colleague was rude to you?', 'Что сделаете, если коллега грубит?', 'I would stay calm and talk to him. If it continued, I would tell the supervisor.', 'Сохраню спокойствие и поговорю. Если продолжится, скажу бригадиру.'],
      ['Have you been to the UK before?', 'Были ли вы в Великобритании?', 'No, this is my first time. / Yes, I worked there in [year].', 'Нет, впервые. / Да, работал там в [году].'],
      ['Has a visa ever been refused to you?', 'Вам когда-нибудь отказывали в визе?', 'No, never. / Yes, in [year], because [reason].', 'Нет, никогда. / Да, в [году], потому что [причина].'],
      ['Do you have any questions for us?', 'Есть ли у вас вопросы?', 'Yes. How many hours a week will I work, and how much is the accommodation?', 'Да. Сколько часов в неделю я буду работать и сколько стоит жильё?']
    ],
    devops: [
      ['Tell me about yourself.', 'Расскажите о себе.', 'I am [name], I work with [area]. I am learning DevOps and I enjoy automating routine tasks.', 'Я [имя], работаю с [область]. Изучаю DevOps и люблю автоматизировать рутину.'],
      ['Why are you interested in DevOps?', 'Почему вам интересен DevOps?', 'I like connecting development and operations, and making releases faster and safer.', 'Мне нравится связывать разработку и эксплуатацию и делать релизы быстрее и безопаснее.'],
      ['What does CI/CD mean to you?', 'Что для вас CI/CD?', 'Every change is built and tested automatically, and then it can be deployed safely.', 'Каждое изменение автоматически собирается, тестируется и может безопасно выкатываться.'],
      ['What is the difference between a container and a virtual machine?', 'Чем контейнер отличается от виртуальной машины?', 'A container shares the host kernel, so it is light. A virtual machine has its own operating system.', 'Контейнер использует ядро хоста и поэтому лёгкий. У виртуальной машины своя ОС.'],
      ['How do you check why a Linux server is slow?', 'Как выясните, почему тормозит Linux-сервер?', 'First I check CPU, memory and disk with tools like top and df, then I read the logs.', 'Сначала смотрю процессор, память и диск (top, df), затем читаю логи.'],
      ['What would you do if a deployment failed in production?', 'Что делать, если деплой в продакшене упал?', 'I would roll back first to restore the service, and then investigate the cause.', 'Сначала откачу, чтобы восстановить сервис, потом разберусь в причине.'],
      ['How do you store passwords and keys?', 'Как вы храните пароли и ключи?', 'In a secret manager or protected variables, never in the repository.', 'В менеджере секретов или защищённых переменных, никогда в репозитории.'],
      ['What is infrastructure as code?', 'Что такое инфраструктура как код?', 'We describe servers and networks in files, so we can review and repeat changes.', 'Мы описываем серверы и сети в файлах, чтобы изменения можно было проверить и повторить.'],
      ['How do you use Git in a team?', 'Как вы используете Git в команде?', 'I create a branch, commit small changes and open a pull request for review.', 'Создаю ветку, делаю небольшие коммиты и открываю pull request на проверку.'],
      ['What do you monitor in a service?', 'Что вы отслеживаете в сервисе?', 'Response time, error rate, traffic and resource usage.', 'Время ответа, долю ошибок, трафик и расход ресурсов.'],
      ['Tell me about a difficult problem you solved.', 'Расскажите о сложной задаче, которую решили.', 'The situation was [..]. My task was [..]. I [what you did]. As a result, [result].', 'Ситуация: [..]. Задача: [..]. Я сделал [..]. В результате [..].'],
      ['Tell me about a mistake you made.', 'Расскажите о своей ошибке.', 'Once I [mistake]. I reported it quickly, fixed it and added a check so it would not happen again.', 'Однажды я [ошибка]. Быстро сообщил, исправил и добавил проверку, чтобы не повторилось.'],
      ['How do you learn new tools?', 'Как вы осваиваете новые инструменты?', 'I read the documentation and build a small test project.', 'Читаю документацию и делаю небольшой учебный проект.'],
      ['What did you do yesterday?', 'Что вы делали вчера? (стендап)', 'Yesterday I worked on [task] and fixed [problem].', 'Вчера работал над [задача] и исправил [проблему].'],
      ['What are you going to do today?', 'Что будете делать сегодня? (стендап)', 'Today I am going to finish [task] and test it.', 'Сегодня закончу [задача] и протестирую.'],
      ['Are there any blockers?', 'Что-нибудь мешает работе?', 'Yes, I am waiting for access to the server. / No blockers.', 'Да, жду доступ к серверу. / Ничего не мешает.'],
      ['When will it be ready?', 'Когда будет готово?', 'I expect to finish by [day]. I will tell you early if anything changes.', 'Рассчитываю закончить к [дню]. Если что-то изменится, скажу заранее.'],
      ['Can you explain what happened last night?', 'Объясните, что случилось ночью.', 'The disk was full, so the service stopped. I freed space and added an alert.', 'Диск переполнился, и сервис остановился. Я освободил место и добавил оповещение.'],
      ['Where do you see yourself in three years?', 'Кем видите себя через три года?', 'I would like to be a confident DevOps engineer and help new colleagues.', 'Хочу стать уверенным DevOps-инженером и помогать новичкам.'],
      ['Do you have any questions for us?', 'Есть ли у вас вопросы?', 'Yes. How is your team organised, and what would my first tasks be?', 'Да. Как устроена команда и какими будут мои первые задачи?']
    ]
  };
  const DIRS = [['farm', '🌾 Ферма в Великобритании'], ['devops', '⚙️ DevOps']];
  const PHRASES = [
    ['Could you repeat that, please?', 'Повторите, пожалуйста.'], ['Could you speak a little more slowly?', 'Можно чуть медленнее?'], ['Sorry, I did not catch the last part.', 'Я не расслышал конец.'],
    ['Do you mean …?', 'Вы имеете в виду …?'], ['Let me think for a moment.', 'Дайте секунду подумать.'], ['I am not sure, but I would …', 'Не уверен, но я бы …'],
    ['I do not have that experience yet, but I am ready to learn.', 'Такого опыта пока нет, но готов учиться.'], ['The connection is bad. Can you hear me?', 'Плохая связь. Вы меня слышите?'], ['Thank you for your time.', 'Спасибо, что уделили время.']
  ];
  const ASK = [
    ['How much is the pay per hour?', 'Сколько платят в час?'], ['How many hours a week are guaranteed?', 'Сколько часов в неделю гарантировано?'], ['How much does the accommodation cost per week?', 'Сколько стоит жильё в неделю?'],
    ['How far is the accommodation from the farm?', 'Далеко ли жильё от фермы?'], ['When will I receive the contract?', 'Когда я получу договор?'], ['What clothes and equipment should I bring?', 'Какую одежду и снаряжение взять?'],
    ['What would my first tasks be?', 'Какими будут мои первые задачи?'], ['Is there on-call duty?', 'Есть ли дежурства?']
  ];
  const CHECK = ['Интернет и зарядка проверены', 'Наушники и микрофон работают', 'Время звонка пересчитано из британского в бишкекское', 'Тихое место, паспорт и бумага рядом', 'Приготовлены 2–3 своих вопроса'];

  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const load = () => { let d; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} d = d && typeof d === 'object' ? d : {}; return { dir: Q[d.dir] ? d.dir : 'farm', mine: d.mine || {} }; };
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  const say = (t, rate) => `<button type="button" class="chip" ${sayAttr(t, rate || 0.9)}>🔊</button>`;

  let mock = null, timer = null, rec = null, stream = null, audioUrl = null, token = 0;

  function release() {
    token++; clearInterval(timer);
    if (rec && rec.state !== 'inactive') { rec.onstop = null; rec.stop(); }
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    rec = stream = audioUrl = null;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  function home(box) {
    const d = load();
    const phraseList = list => list.map(([en, ru]) => `<li class="flex gap-2 items-start">${say(en)}<span><span lang="en">${esc(en)}</span><span class="block text-xs text-slate-400">${ru}</span></span></li>`).join('');
    box.innerHTML = `<div class="glass p-5 mb-4"><h2 class="text-xl font-bold">💼 Интервью и созвоны</h2>
      <p class="text-sm text-slate-400 mt-1">Замените [скобки] правдой о себе и не выдумывайте опыт. Отвечайте вслух своими словами: заученный текст заметен.</p>
      <div class="flex flex-wrap gap-2 mt-3">${DIRS.map(([k, t]) => `<button class="tabbtn ${k === d.dir ? 'active' : ''}" data-dir="${k}">${t}</button>`).join('')}</div>
      <button class="btn btn-primary w-full mt-4" id="iv-mock">🎤 Пробное интервью (8 вопросов)</button></div>
      <div class="space-y-2">${Q[d.dir].map(([q, ru, a, aru], i) => `<details class="glass p-4"><summary class="cursor-pointer"><b lang="en">${i + 1}. ${esc(q)}</b></summary>
        <div class="mt-3 space-y-2 text-sm"><div class="flex gap-2 items-center">${say(q)}<span class="text-slate-400">${esc(ru)}</span></div>
        <div class="p-3 rounded-xl bg-white/5"><div class="flex gap-2 items-start">${say(a.replace(/\[[^\]]*\]/g, '…'))}<span lang="en">${esc(a)}</span></div><div class="text-xs text-slate-400 mt-1">${esc(aru)}</div></div>
        <label class="block">Мой ответ<textarea class="w-full mt-1 rounded-xl p-2 bg-white/5 border border-white/15" rows="3" lang="en" data-mine="${d.dir}${i}">${esc(d.mine[d.dir + i] || '')}</textarea></label></div></details>`).join('')}</div>
      <div class="glass p-5 mt-4"><b>🛟 Фразы-спасатели</b><ul class="mt-3 space-y-2 text-sm">${phraseList(PHRASES)}</ul></div>
      <div class="glass p-5 mt-4"><b>❓ Что спросить у работодателя</b><ul class="mt-3 space-y-2 text-sm">${phraseList(ASK)}</ul></div>
      <div class="glass p-5 mt-4"><b>✅ Перед созвоном</b><ul class="mt-3 space-y-2 text-sm">${CHECK.map(c => `<li><label class="flex gap-2"><input type="checkbox"> <span>${c}</span></label></li>`).join('')}</ul></div>`;
    box.querySelectorAll('[data-dir]').forEach(b => (b.onclick = () => { const s = load(); s.dir = b.dataset.dir; save(s); home(box); })); // свежие данные, чтобы не затереть набранный ответ
    box.querySelectorAll('[data-mine]').forEach(t => (t.oninput = () => { const s = load(); s.mine[t.dataset.mine] = t.value; save(s); }));
    box.querySelector('#iv-mock').onclick = () => {
      const n = Q[d.dir].length, rest = [...Array(n - 2).keys()].map(i => i + 1).sort(() => Math.random() - 0.5);
      mock = { dir: d.dir, order: [0, ...rest.slice(0, 6), n - 1], i: 0 }; // начинаем с рассказа о себе, заканчиваем вашими вопросами
      step(box);
    };
  }

  function step(box) {
    release();
    const [q, ru, a] = Q[mock.dir][mock.order[mock.i]], mine = load().mine[mock.dir + mock.order[mock.i]];
    box.innerHTML = `<div class="glass p-5 text-center">
      <div class="text-sm text-slate-400">Вопрос ${mock.i + 1} из ${mock.order.length}. Слушайте и отвечайте вслух.</div>
      <button class="btn mt-4" id="iv-again">🔊 Повторить вопрос</button>
      <div class="text-4xl font-extrabold my-4" id="iv-time">1:30</div>
      <button class="btn btn-primary w-full" id="iv-rec">🔴 Записать ответ</button>
      <div id="iv-audio" class="mt-3"></div>
      <button class="btn w-full mt-3" id="iv-show">Показать вопрос и образец</button>
      <div id="iv-text" class="hidden text-left mt-3 text-sm space-y-2"><div lang="en"><b>${esc(q)}</b></div><div class="text-slate-400">${esc(ru)}</div><div class="p-3 rounded-xl bg-white/5" lang="en">${esc(a)}</div>${mine ? `<div class="p-3 rounded-xl bg-white/5"><div class="text-xs text-slate-400">Мой ответ</div>${esc(mine)}</div>` : ''}</div>
      <div class="flex gap-2 mt-4"><button class="btn flex-1" id="iv-exit">Выйти</button><button class="btn flex-1" id="iv-next">${mock.i + 1 < mock.order.length ? 'Дальше →' : 'Закончить'}</button></div></div>`;
    const $q = s => box.querySelector(s);
    let left = 90;
    timer = setInterval(() => { left = Math.max(0, left - 1); $q('#iv-time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; if (!left) clearInterval(timer); }, 1000);
    speak(q, { rate: 0.95 });
    $q('#iv-again').onclick = () => speak(q, { rate: 0.85 });
    $q('#iv-show').onclick = () => $q('#iv-text').classList.toggle('hidden');
    $q('#iv-rec').onclick = () => record($q('#iv-rec'), $q('#iv-audio'));
    $q('#iv-exit').onclick = () => { release(); mock = null; home(box); };
    $q('#iv-next').onclick = () => { mock.i++; if (mock.i < mock.order.length) step(box); else { release(); mock = null; home(box); toast('Интервью пройдено 👏'); } };
  }

  // Запись хранится только в памяти страницы и никуда не отправляется.
  async function record(btn, out) {
    if (rec && rec.state === 'recording') { rec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('Запись не поддерживается этим браузером'); return; }
    const mine = token;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    btn.disabled = true;
    let s;
    try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { toast('Нет доступа к микрофону'); btn.disabled = false; return; }
    if (mine !== token) { s.getTracks().forEach(t => t.stop()); return; } // пока спрашивали разрешение, ушли с вопроса
    stream = s; btn.disabled = false;
    const chunks = [];
    rec = new MediaRecorder(s);
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => {
      s.getTracks().forEach(t => t.stop());
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioUrl = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
      out.innerHTML = `<audio controls class="w-full" src="${audioUrl}"></audio>`;
      btn.textContent = '🔴 Записать заново';
    };
    rec.start(); btn.textContent = '⏹ Остановить запись';
  }

  window.renderInterview = () => { const box = document.getElementById('tab-interview'); if (mock) step(box); else home(box); };
  window.stopInterview = release;
  if (typeof S !== 'undefined' && S.tab === 'interview') renderInterview();
})();
