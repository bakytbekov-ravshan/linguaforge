/* Диалоги для IT, фриланса и Канады + вкладка «Канада». Загружается после app.js (использует SCENARIOS, speak, $). */
(() => {
  SCENARIOS.push(
    { id: 'tech', icon: '👨‍💻', title: 'IT-собеседование: техническое', desc: 'Расскажи об опыте и решении проблем.', ai: 'Interviewer Sam', pitch: 0.85, steps: [
      { q: 'Thanks for joining. Can you tell me about yourself and your experience?', ru: 'Расскажите о себе и своём опыте.', model: 'Sure. My name is Alex. I have three years of experience in IT, mostly with Linux servers and deployment.', kw: [['i'], ['experience', 'years', 'worked', 'work'], ['server', 'servers', 'developer', 'support', 'linux', 'software', 'it', 'web', 'cloud']] },
      { q: 'Describe a difficult technical problem you solved.', ru: 'Опишите сложную техническую проблему, которую вы решили.', model: 'Our website was very slow. I checked the logs, found a database query and fixed it. The page became much faster.', kw: [['problem', 'slow', 'error', 'bug', 'down', 'crashed', 'failed'], ['checked', 'found', 'looked', 'analyzed', 'tested', 'investigated'], ['fixed', 'solved', 'improved', 'faster', 'resolved']] },
      { q: 'How do you learn a new tool or technology?', ru: 'Как вы изучаете новый инструмент?', model: 'First I read the documentation. Then I build a small test project and ask my team if I have questions.', kw: [['documentation', 'docs', 'course', 'video', 'read'], ['project', 'practice', 'try', 'build', 'test'], ['ask', 'team', 'questions', 'colleagues', 'first', 'then']] },
      { q: 'What do you do if you cannot finish a task on time?', ru: 'Что вы делаете, если не успеваете?', model: 'I tell my manager early, explain the reason and suggest a new deadline.', kw: [['tell', 'inform', 'let', 'communicate', 'say'], ['early', 'manager', 'team', 'lead', 'reason', 'explain'], ['deadline', 'plan', 'suggest', 'help', 'priority']] },
      { q: 'Do you have any questions for us?', ru: 'Есть ли у вас вопросы к нам?', model: 'Yes. What does a typical day look like, and how big is the team?', kw: [['yes', 'what', 'how', 'could', 'can'], ['team', 'day', 'project', 'training', 'remote', 'salary', 'next', 'process']] }
    ] },
    { id: 'behavior', icon: '🤝', title: 'HR-собеседование', desc: 'Вопросы о мотивации и команде.', ai: 'HR Laura', pitch: 1.1, steps: [
      { q: 'Why do you want to work for our company?', ru: 'Почему вы хотите работать у нас?', model: 'I like your product and I want to grow as an engineer in a strong team.', kw: [['because', 'like', 'want', 'interested'], ['company', 'product', 'team', 'grow', 'learn', 'career']] },
      { q: 'What are your strengths?', ru: 'Ваши сильные стороны?', model: 'I am reliable, I learn fast and I stay calm when something breaks.', kw: [['i'], ['reliable', 'responsible', 'fast', 'calm', 'careful', 'organized', 'hardworking', 'patient', 'learn']] },
      { q: 'Tell me about a conflict in a team and how you handled it.', ru: 'Расскажите о конфликте в команде.', model: 'We disagreed about a design. I listened first, explained my idea and we agreed to test both options.', kw: [['disagreed', 'conflict', 'problem', 'argument', 'different'], ['listened', 'talked', 'discussed', 'explained', 'asked'], ['agreed', 'solution', 'compromise', 'test', 'decided', 'solved']] },
      { q: 'What salary are you expecting?', ru: 'Какую зарплату вы ожидаете?', model: 'Based on my research, I am expecting around seventy thousand dollars a year, but I am flexible.', kw: [['expect', 'expecting', 'around', 'looking', 'range', 'would'], ['thousand', 'year', 'dollars', 'flexible', 'market', 'negotiable', 'range']] },
      { q: 'When could you start?', ru: 'Когда можете начать?', model: 'I could start in two weeks.', kw: [['start', 'available', 'begin'], ['week', 'weeks', 'month', 'immediately', 'monday', 'soon']] }
    ] },
    { id: 'client', icon: '💰', title: 'Звонок с клиентом (фриланс)', desc: 'Обсуди задачу, срок и цену.', ai: 'Client David', pitch: 0.75, steps: [
      { q: 'Hi! I need a website for my small business. Can you help?', ru: 'Мне нужен сайт для бизнеса. Поможете?', model: 'Sure, I can help. Could you tell me what the website should do?', kw: [['yes', 'sure', 'of', 'happy', 'can'], ['what', 'tell', 'could', 'pages', 'need', 'details']] },
      { q: 'I want to show my products and get orders online.', ru: 'Хочу показывать товары и принимать заказы.', model: 'Got it. So you need a product catalogue and an order form. Do you need online payments too?', kw: [['so', 'understand', 'got', 'okay', 'great'], ['payment', 'payments', 'order', 'catalogue', 'catalog', 'products', 'form'], ['do', 'would', 'how', 'need']] },
      { q: 'How long will it take?', ru: 'Сколько времени займёт?', model: 'It will take about three weeks. I will send you a first version after ten days.', kw: [['take', 'weeks', 'week', 'days', 'month'], ['send', 'first', 'version', 'draft', 'demo', 'update']] },
      { q: 'That is a bit expensive for me. Can you lower the price?', ru: 'Дороговато. Снизите цену?', model: 'I understand. We can start with a smaller version without payments, and add them later.', kw: [['understand', 'see', 'sorry'], ['smaller', 'start', 'without', 'later', 'discount', 'option', 'stages', 'price']] },
      { q: 'Okay, sounds good. What is the next step?', ru: 'Хорошо. Что дальше?', model: 'I will send you a proposal and a contract today. After you sign, I will start.', kw: [['send', 'prepare', 'write'], ['proposal', 'contract', 'agreement', 'invoice', 'plan'], ['today', 'tomorrow', 'after', 'start', 'sign']] }
    ] },
    { id: 'rent', icon: '🏠', title: 'Канада: аренда жилья', desc: 'Поговори с арендодателем.', ai: 'Landlord Kate', pitch: 1.15, steps: [
      { q: 'Hello! Are you calling about the apartment?', ru: 'Вы звоните по поводу квартиры?', model: 'Yes, I am. Is it still available?', kw: [['yes', 'hello', 'hi'], ['available', 'apartment', 'rent', 'calling']] },
      { q: 'It is. It is one bedroom. What would you like to know?', ru: 'Да, с одной спальней. Что хотите узнать?', model: 'How much is the rent, and are utilities included?', kw: [['how', 'is', 'are', 'what'], ['rent', 'utilities', 'included', 'deposit', 'price', 'much', 'internet', 'parking']] },
      { q: 'Can you tell me about your job and income?', ru: 'Расскажите о работе и доходе.', model: 'I work in IT. I can show my job offer letter and bank statement.', kw: [['work', 'job', 'it', 'developer', 'engineer'], ['show', 'send', 'letter', 'statement', 'income', 'reference', 'proof']] },
      { q: 'Would you like to see it this week?', ru: 'Хотите посмотреть на этой неделе?', model: 'Yes, please. Could we meet on Thursday evening?', kw: [['yes', 'sure', 'please'], ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'tomorrow', 'evening', 'morning']] }
    ] }
  );
  renderScenarioList();

  // Задания в формате разговорных и письменных частей CELPIP / IELTS General. Свои формулировки.
  const SPEAK = [
    ['Дать совет', 'Your friend is moving to a new city for work. Give them advice.', 30, 90],
    ['Личный опыт', 'Talk about a time you learned something difficult.', 30, 60],
    ['Описать картину', 'Look around the room and describe what you see to someone on the phone.', 30, 60],
    ['Сделать прогноз', 'How do you think people will work in ten years?', 30, 60],
    ['Сравнить и убедить', 'Persuade your manager to choose remote work instead of the office.', 60, 60],
    ['Трудная ситуация', 'You promised to deliver a project on Friday but you cannot. Call the client and explain.', 60, 60],
    ['Мнение', 'Should programming be taught in every school? Why?', 30, 90],
    ['Необычная ситуация', 'Describe a broken device to a support agent without using its name.', 30, 60]
  ];
  const WRITE = [
    ['Письмо: жалоба', 'You ordered a laptop online and it arrived damaged. Write an email to the store. Explain what happened and what you want.', 150],
    ['Письмо: руководителю', 'Write an email to your manager asking for a week off. Give the reason and say how your work will be covered.', 150],
    ['Письмо: клиенту', 'A client asked for extra features. Write a polite reply with a new price and deadline.', 150],
    ['Мнение', 'Some companies allow remote work, others require the office. Which is better and why?', 200]
  ];
  const CANDO = [
    'Представиться и рассказать о своём опыте 2 минуты без пауз',
    'Понять задачу на созвоне и переспросить, если непонятно',
    'Объяснить техническую проблему и что уже проверено',
    'Написать вежливое деловое письмо без переводчика',
    'Договориться с клиентом о сроке и цене',
    'Решить вопрос по телефону (банк, жильё, врач)',
    'Смотреть техническое видео без субтитров',
    'Читать документацию без словаря'
  ];
  const SRC = [
    ['Гражданство Канады: подтверждение языка', 'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/become-canadian-citizen/eligibility/language-proof.html'],
    ['Express Entry: языковые тесты', 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/language-test.html'],
    ['Германия: Opportunity Card', 'https://www.make-it-in-germany.com/en/visa-recognition/opportunity-card/job-search'],
    ['Германия: визы для IT', 'https://www.make-it-in-germany.com/en/visa-recognition/visa-types/other/it-professionals']
  ];

  const box = document.getElementById('tab-canada');
  const LS = 'lf_canada';
  let st = {};
  try { st = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) {}
  st.can = st.can || {}; st.text = st.text || {};
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) {} };
  const esc = t => String(t || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let timer = null;

  window.renderCanada = () => {
    clearInterval(timer);
    const n = CANDO.filter((_, i) => st.can[i]).length;
    box.innerHTML = `<div class="space-y-5">
      <div class="glass p-5"><h2 class="text-xl font-bold">🎯 Цель: Канада</h2>
        <p class="text-sm text-slate-300 mt-2">Путь: английский → официальный тест → постоянное проживание (PR) → 1095 дней в Канаде за 5 лет → гражданство.</p>
        <div class="overflow-x-auto mt-3"><table class="t"><tr><th>Для чего</th><th>Уровень</th><th>IELTS General (L / R / W / S)</th></tr>
          <tr><td>Гражданство (18–54 года): говорение и аудирование</td><td>CLB 4</td><td>4.5 / – / – / 4.0</td></tr>
          <tr><td>Express Entry, минимум (Federal Skilled Worker; CEC для TEER 0–1)</td><td>CLB 7</td><td>6.0 / 6.0 / 6.0 / 6.0</td></tr>
          <tr><td>Ориентир, чтобы балл был конкурентным</td><td>CLB 9</td><td>8.0 / 7.0 / 7.0 / 7.0</td></tr></table></div>
        <p class="text-xs text-slate-400 mt-2">Вместо IELTS можно сдать CELPIP General (CELPIP 7 ≈ CLB 7). Правила меняются, перед подачей проверяйте canada.ca. Языка для PR мало: нужны также опыт, образование и баллы.</p></div>

      <div class="glass p-5"><h3 class="font-bold">Этапы языка</h3><ol class="mt-2 text-sm space-y-2">
        <li><b>Этап 1, A2:</b> «Топ 1–1000», правила чтения и грамматики, простые диалоги.</li>
        <li><b>Этап 2, B1:</b> «Топ 1001–2548», IT-темы, каждый день 20 минут аудирования и 10 минут речи вслух.</li>
        <li><b>Этап 3, B2 (около CLB 7):</b> собеседования, письма, разговор с живым преподавателем 2–3 раза в неделю.</li>
        <li><b>Этап 4, C1 (около CLB 9):</b> пробные тесты IELTS или CELPIP на время, чтение и видео по профессии.</li></ol>
        <p class="text-xs text-slate-400 mt-2">Приложение помогает с этапами 1–2 и частично с 3. Для 3–4 нужны живой собеседник и официальные пробные тесты.</p></div>

      <div class="glass p-5"><h3 class="font-bold">Что я уже умею: ${n} из ${CANDO.length}</h3><div class="mt-2 space-y-2">${CANDO.map((c, i) => `<label class="flex gap-3 items-start text-sm"><input type="checkbox" class="ck" data-can="${i}" ${st.can[i] ? 'checked' : ''}><span>${c}</span></label>`).join('')}</div></div>

      <div class="glass p-5"><h3 class="font-bold">🎤 Speaking на время</h3><p class="text-xs text-slate-400">Подготовка, затем говорите вслух. Запишите себя на диктофон и переслушайте.</p>
        <div class="space-y-2 mt-3">${SPEAK.map((s, i) => `<div class="p-3 rounded-xl bg-white/5"><div class="text-sm"><b>${s[0]}:</b> ${s[1]}</div><button class="btn mt-2" data-sp="${i}">▶ ${s[2]} с подготовка + ${s[3]} с ответ</button></div>`).join('')}</div></div>

      <div class="glass p-5"><h3 class="font-bold">✍️ Writing</h3><p class="text-xs text-slate-400">Приложение считает слова, но не оценивает текст. Покажите его преподавателю.</p>
        ${WRITE.map((w, i) => `<div class="mt-3"><div class="text-sm"><b>${w[0]}</b> (${w[2]}+ слов): ${w[1]}</div><textarea data-wr="${i}" rows="4" class="w-full mt-2 rounded-xl p-3 text-sm bg-white/5 border border-white/15">${esc(st.text[i])}</textarea><div class="text-xs text-slate-400" data-wc="${i}"></div></div>`).join('')}</div>

      <div class="glass p-5"><h3 class="font-bold">🇩🇪 Запасной вариант: Германия (IT)</h3><ul class="mt-2 text-sm space-y-2">
        <li>Opportunity Card (поиск работы на месте): нужен немецкий A1 или английский B2, плюс другие условия.</li>
        <li>Есть пути для IT-специалистов без диплома с подтверждённым опытом (2–3 года) и порогом зарплаты.</li>
        <li>Для жизни и большинства рабочих мест полезен B1, это около 2500 слов.</li></ul></div>

      <div class="glass p-5"><h3 class="font-bold">Официальные страницы</h3>${SRC.map(s => `<a class="block text-sm underline mt-2" href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a>`).join('')}</div></div>`;

    const count = i => { const k = (st.text[i] || '').match(/[A-Za-z'’-]+/g); box.querySelector(`[data-wc="${i}"]`).textContent = `Слов: ${k ? k.length : 0}`; };
    WRITE.forEach((_, i) => count(i));
    box.oninput = e => { const t = e.target.closest('[data-wr]'); if (t) { st.text[t.dataset.wr] = t.value; save(); count(t.dataset.wr); } };
    box.onchange = e => { const c = e.target.closest('[data-can]'); if (c) { st.can[c.dataset.can] = c.checked; save(); } };
    box.onclick = e => {
      const b = e.target.closest('[data-sp]');
      if (!b) return;
      clearInterval(timer);
      const s = SPEAK[b.dataset.sp];
      let phase = 0, left = s[2];
      speak(s[1], { rate: 0.9 });
      const draw = () => { b.textContent = `${phase ? '🔴 Говорите' : '💭 Готовьтесь'}: ${left} с`; };
      draw();
      timer = setInterval(() => {
        if (--left > 0) return draw();
        if (!phase) { phase = 1; left = s[3]; beep(); return draw(); }
        clearInterval(timer); beep(); b.textContent = '✓ Готово. Нажмите, чтобы повторить';
      }, 1000);
    };
  };
})();
