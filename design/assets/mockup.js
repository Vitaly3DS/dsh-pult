/* ============================================================
   ПУЛЬТ · интерактивный UI-макет
   Без зависимостей. Демо-логика: экраны, шиты, состояния чата,
   фильтр сессий, переключатели и тосты.
   ============================================================ */

(() => {
  'use strict';

  const NAV_VIEWS = ['login', 'hosts', 'sessions', 'chat', 'approval', 'model', 'settings', 'offline'];
  const OVERLAYS = ['approval', 'model', 'actions', 'help', 'new'];

  const MODELS = [
    { name: 'DeepSeek V4.1 Flash', desc: 'Быстрая, для повседневных задач' },
    { name: 'DeepSeek V4.1 Pro', desc: 'Сложные задачи и длинный код' },
    { name: 'MiniMax M4', desc: 'Альтернативный взгляд и длинный контекст' }
  ];
  const EFFORTS = ['Авто', 'Низко', 'Средне', 'Высоко'];
  const TRANSPORTS = ['Авто', 'Сначала LAN', 'Только Relay'];
  const MODEL_SHORT = {
    'DeepSeek V4.1 Flash': 'V4.1 Flash',
    'DeepSeek V4.1 Pro': 'V4.1 Pro',
    'MiniMax M4': 'M4'
  };

  const DEFAULT_MODEL = 'DeepSeek V4.1 Flash';
  const DEFAULT_EFFORT = 'Авто';

  const state = {
    view: 'chat',
    chatState: 'pending',
    model: DEFAULT_MODEL,
    effort: DEFAULT_EFFORT,
    pickModel: DEFAULT_MODEL,
    pickEffort: DEFAULT_EFFORT,
    transportIndex: 0,
    ws: 'all',
    search: '',
    sheet: null,
    approvalBusy: false,
    loginBusy: false,
    reconnectBusy: false,
    retryBusy: false,
    batteryDone: false,
    newWorkspace: 'dsh-pult',
    lang: 'ru',
    lastToast: null,
    toastTimer: null
  };

  function tr(ru) {
    return window.PULT_I18N ? window.PULT_I18N.tr(ru) : ru;
  }

  function applyI18n(root) {
    if (window.PULT_I18N) window.PULT_I18N.apply(root || document.body);
  }

  function shortEffortLabel() {
    return tr(state.effort).toLowerCase();
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const META = {
    login: {
      num: '01 / 08',
      title: 'Вход',
      desc: 'Первый запуск: адрес собственного сервера и вход по логину с паролем.',
      points: [
        'Адрес сервера задаёт пользователь. В сборку не зашит чужой сервер и не показаны чужие OAuth-аккаунты.',
        'Подписи полей сверху, под адресом — подсказка про свой сервер и http только в домашней сети.',
        'Кнопка «Войти» на время запроса блокируется и показывает спиннер; после ответа открывается «Пульт».'
      ],
      actions: []
    },
    hosts: {
      num: '02 / 08',
      title: 'Пульт',
      desc: 'Главный экран: текущий хост, маршрут соединения и то, что сейчас делает агент.',
      points: [
        'Шина маршрута LAN · P2P · TURN · RELAY показывает реальный путь до ПК и задержку, а не абстрактный «онлайн».',
        'Активная сессия, которой нужно решение, поднята наверх отдельным блоком с янтарным акцентом.',
        'Нижняя плавающая навигация из трёх вкладок; вторая строка списка — другие хосты аккаунта.'
      ],
      actions: [{ key: 'offline', label: 'Показать «Нет связи»' }]
    },
    sessions: {
      num: '03 / 08',
      title: 'Сессии',
      desc: 'Поиск, фильтр по рабочим пространствам и список сессий со статусами.',
      points: [
        'Статус читается сразу: точка и подпись. Янтарь — ждёт ответа, мята — выполняется, серый — завершена.',
        'Поиск и чипы пространств работают вместе; при пустом результате показывается пустое состояние с подсказкой.',
        'Кнопка «+» открывает шит новой сессии. Все строки в макете ведут в один демо-чат.'
      ],
      actions: [{ key: 'new-session', label: 'Открыть «Новая сессия»' }]
    },
    chat: {
      num: '04 / 08',
      title: 'Чат',
      desc: 'Поток ответа, шаги инструментов и запрос подтверждения прямо в ленте.',
      points: [],
      actions: [
        { key: 'chat:pending', label: 'Ждёт подтверждения' },
        { key: 'chat:approved', label: 'Разрешено' },
        { key: 'chat:declined', label: 'Отклонено' }
      ]
    },
    approval: {
      num: '05 / 08',
      title: 'Подтверждение',
      desc: 'Модальный шит для живого запроса: агент остановился и ждёт решения.',
      points: [
        'Шит поднимается поверх чата и приходит вместе с локальным уведомлением. Если закрыть его свайпом или крестиком, запрос останется карточкой в ленте.',
        'Показаны суть действия, точная команда, папка и предупреждение, что действие выполнится на ПК. Кнопки — крупными клавишами: сверху «Разрешить», ниже «Отклонить».',
        'После решения шит уходит, карточка в ленте сворачивается в компактный статус, агент продолжает или останавливается.'
      ],
      actions: []
    },
    model: {
      num: '06 / 08',
      title: 'Модель',
      desc: 'Шит выбора модели и глубины размышлений для текущей сессии.',
      points: [
        'В список попадают только модели, доступные на выбранном хосте. Выбор показывается раньше применения.',
        'Глубина размышлений — сегмент из четырёх понятных вариантов; «Авто» выбран по умолчанию.',
        'После «Применить» название модели в шапке чата обновляется. Закрытие шима без применения оставляет прежнюю модель.'
      ],
      actions: []
    },
    settings: {
      num: '07 / 08',
      title: 'Настройки',
      desc: 'Аккаунт, соединение, уведомления и фоновая работа на Realme UI.',
      points: [
        'Раздел «Фон и батарея» объясняет, зачем приложению служба и что Realme UI может обрывать соединение в фоне. Ссылка «Разрешить» ведёт в системные настройки.',
        'Переключатели — настоящие: включено янтарное, выключено графитовое. Строка «Транспорт» переключает режим по нажатию.',
        'Тёмная тема — основная и единственная в MVP. Экран прокручивается: ниже «Приложение» и выход из аккаунта.'
      ],
      actions: []
    },
    offline: {
      num: '08 / 08',
      title: 'Обрыв связи',
      desc: 'Состояние ошибки: сервер отвечает, а хост на ПК — нет.',
      points: [
        'Ошибка объясняет причину и что проверить, а не показывает «что-то пошло не так». Главное действие — «Переподключиться».',
        'Диагностика разделяет уровни: сервер доступен, хост не отвечает, последний контакт был в 14:02.',
        'После нажатия кнопка блокируется со спиннером, затем возвращается экран «Пульт» с тостом «Связь восстановлена».'
      ],
      actions: [{ key: 'online', label: 'Вернуть связь' }]
    }
  };

  function getMeta(view) {
    const base = META[view] || META.chat;
    const meta = {
      num: base.num,
      title: base.title,
      desc: base.desc,
      points: [...base.points],
      actions: [...base.actions]
    };
    if (view === 'chat') {
      if (state.chatState === 'pending') {
        meta.desc = 'Агент остановился и ждёт решения. Запрос встроен в ленту карточкой с командой и папкой.';
        meta.points = [
          'Поток ответа идёт сверху вниз; шаги инструментов собраны в компактную карточку, а не в простыню логов.',
          'В запросе видны команда, рабочая папка и подпись, что действие выполнится на ПК. Кнопки — 48 dp.',
          'Нажми «Разрешить» или «Отклонить» прямо в карточке. Состояние изменится, а агент покажет результат.'
        ];
      } else if (state.chatState === 'approved') {
        meta.desc = 'Команда разрешена: агент продолжил работу и завершил ход.';
        meta.points = [
          'Карточка запроса свернулась в компактную строку «Разрешено», чтобы не занимать экран.',
          'В ленте появились шаг запуска сервера и итоговый ответ с адресом макета. Композер снова готов к вводу.',
          'Можно вернуться к состоянию ожидания или выбрать «Отклонено» в блоках ниже.'
        ];
      } else {
        meta.desc = 'Команда отклонена. Агент остановился и не стал запускать сервер.';
        meta.points = [
          'Вместо выполнения агент коротко объяснил, что команда не запущена и файл можно открыть вручную.',
          'Карточка запроса свернулась в статус «Отклонено» с коралловой иконкой, ошибка не показывается модальным окном.',
          'Композер активен: можно написать агенту новый вопрос.'
        ];
      }
    }
    return meta;
  }

  /* ---------- тосты ---------- */

  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    state.lastToast = message;
    el.textContent = tr(message);
    el.classList.add('is-show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove('is-show'), 2300);
  }

  /* ---------- масштаб телефона на узких экранах ---------- */

  function applyScale() {
    const col = $('.stage-col');
    const stage = $('#stage');
    const phone = $('#phone');
    if (!col || !stage || !phone) return;
    const available = col.clientWidth;
    const scale = Math.min(1, available / 410);
    stage.style.width = `${410 * scale}px`;
    stage.style.height = `${876 * scale}px`;
    phone.style.transform = `scale(${scale})`;
  }

  /* ---------- оверлеи / шиты ---------- */

  function openSheet(name) {
    $$('.overlay').forEach(ov => {
      const on = ov.dataset.overlay === name;
      ov.classList.toggle('is-open', on);
      ov.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    state.sheet = name;
  }

  function closeAllSheets() {
    $$('.overlay').forEach(ov => {
      ov.classList.remove('is-open');
      ov.setAttribute('aria-hidden', 'true');
    });
    state.sheet = null;
  }

  function closeSheet(name) {
    const ov = document.getElementById(`ov-${name}`);
    if (!ov || !ov.classList.contains('is-open')) return;
    ov.classList.remove('is-open');
    ov.setAttribute('aria-hidden', 'true');
    if (state.sheet === name) state.sheet = null;
    if (state.view === name && (name === 'approval' || name === 'model')) {
      state.view = 'chat';
      renderScreen();
      updateChrome();
    }
  }

  /* ---------- чат ---------- */

  function pendingApprovalHTML() {
    return `
      <div class="approval-card" role="group" aria-label="Запрос подтверждения">
        <div class="ap-head">
          <span class="ap-ic" aria-hidden="true"><svg class="ic"><use href="#i-shield-warning"></use></svg></span>
          <div class="ap-titles">
            <div class="ap-kicker">Нужно подтверждение</div>
            <div class="ap-title">Запустить локальный сервер</div>
          </div>
        </div>
        <p class="ap-desc">Агент просит разрешение выполнить команду в папке проекта.</p>
        <div class="cmd-box"><span class="cmd-prompt">$</span><span>python -m http.server 8080</span></div>
        <div class="path-row">
          <svg class="ic" aria-hidden="true"><use href="#i-folder-open"></use></svg>
          <span>dsh-pult · C:\\Projects\\dsh-pult</span>
        </div>
        <div class="ap-actions">
          <button class="btn btn-primary btn-flex" type="button" data-approve>Разрешить</button>
          <button class="btn btn-secondary btn-flex" type="button" data-decline>Отклонить</button>
        </div>
        <div class="ap-foot">
          <svg class="ic" aria-hidden="true"><use href="#i-lock-key"></use></svg>
          Действие выполнится на твоём ПК
        </div>
      </div>`;
  }

  function resolvedApprovalHTML(kind) {
    const ok = kind === 'approved';
    return `
      <div class="approval-resolved ${ok ? 'ok' : 'bad'}" role="status">
        <span class="ar-ic" aria-hidden="true"><svg class="ic"><use href="#i-${ok ? 'check-circle-fill' : 'x-circle-fill'}"></use></svg></span>
        <div class="ar-info">
          <div class="ar-title">${ok ? 'Разрешено' : 'Отклонено'}</div>
          <div class="ar-sub">Запуск локального сервера</div>
        </div>
        <span class="ar-time">14:03</span>
      </div>`;
  }

  function resetApprovalButtons() {
    $$('#ov-approval [data-approve], #ov-approval [data-decline]').forEach(btn => {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
    });
  }

  function renderChat() {
    const slot = $('#inlineApproval');
    if (slot) {
      if (state.chatState === 'pending') slot.innerHTML = pendingApprovalHTML();
      else slot.innerHTML = resolvedApprovalHTML(state.chatState);
    }
    $$('.chat-extra').forEach(el => {
      el.classList.toggle('is-shown', el.dataset.when === state.chatState);
    });
    resetApprovalButtons();
    applyI18n(slot);
  }

  function scrollChatToBottom() {
    const el = $('#chatScroll');
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }

  function resolveApproval(decision) {
    if (state.approvalBusy || state.chatState !== 'pending') return;
    state.approvalBusy = true;
    const btns = $$('[data-approve], [data-decline]');
    btns.forEach(btn => {
      if (btn.dataset.approve !== undefined || btn.dataset.decline !== undefined) {
        btn.disabled = true;
      }
    });
    // лёгкая задержка изображает отправку ответа на хост
    setTimeout(() => {
      state.approvalBusy = false;
      state.chatState = decision === 'approve' ? 'approved' : 'declined';
      renderChat();
      if (state.view === 'approval') {
        closeSheet('approval'); // вернёт view = chat, обновит экран и панель
      } else {
        updateChrome();
      }
      if (state.chatState === 'approved' || state.chatState === 'declined') {
        requestAnimationFrame(scrollChatToBottom);
      }
      toast(decision === 'approve' ? 'Действие разрешено' : 'Действие отклонено');
    }, 620);
  }

  /* ---------- модель и размышления ---------- */

  function resetPickers() {
    state.pickModel = state.model;
    state.pickEffort = state.effort;
  }

  function renderModelPicker() {
    const list = $('#modelList');
    const effort = $('#effortOptions');
    if (!list || !effort) return;
    list.innerHTML = MODELS.map(m => {
      const sel = state.pickModel === m.name;
      return `
        <button class="model-row${sel ? ' is-selected' : ''}" type="button" role="option" aria-selected="${sel}" data-model="${m.name}">
          <span class="model-ic" aria-hidden="true"><svg class="ic"><use href="#i-sparkle"></use></svg></span>
          <span class="model-info">
            <span class="model-name">${m.name}</span>
            <span class="model-desc">${m.desc}</span>
          </span>
          <span class="model-radio" aria-hidden="true"><svg class="ic"><use href="#i-check"></use></svg></span>
        </button>`;
    }).join('');
    effort.innerHTML = EFFORTS.map(e => {
      const sel = state.pickEffort === e;
      return `<button class="effort-btn${sel ? ' is-selected' : ''}" type="button" data-effort="${e}" aria-pressed="${sel}">${e}</button>`;
    }).join('');
    applyI18n(list);
    applyI18n(effort);
    applyI18n($('#applyModelBtn'));
  }

  function applyModel() {
    state.model = state.pickModel;
    state.effort = state.pickEffort;
    const chatModel = $('#chatModelText');
    if (chatModel) chatModel.textContent = state.model;
    const newModel = $('#newModelName');
    if (newModel) newModel.textContent = state.model;
    const menuEnd = $('#actionModel .menu-end');
    if (menuEnd) menuEnd.textContent = MODEL_SHORT[state.model] || state.model;
    closeSheet('model');
    toast(`${state.model} · ${shortEffortLabel()}`);
  }

  /* ---------- навигация и хром ---------- */

  function renderScreen() {
    const visible = (state.view === 'approval' || state.view === 'model') ? 'chat' : state.view;
    $$('.screen').forEach(s => s.classList.toggle('is-active', s.dataset.screen === visible));
  }

  function updateChrome() {
    const meta = getMeta(state.view);

    $$('.screen-link').forEach(link => {
      const on = link.dataset.go === state.view;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    const navKey = state.view === 'offline' ? 'hosts' : state.view;
    $$('.nav-item').forEach(btn => {
      const on = btn.dataset.nav === navKey && ['hosts', 'sessions', 'settings', 'offline'].includes(state.view);
      btn.classList.toggle('is-active', on);
      if (on) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    const stageLabel = $('#stageLabel');
    if (stageLabel) stageLabel.textContent = `${meta.num} · ${tr(meta.title)}`;

    const metaIndex = $('#metaIndex');
    if (metaIndex) metaIndex.textContent = meta.num;
    const metaTitle = $('#metaTitle');
    if (metaTitle) metaTitle.textContent = meta.title;
    const metaDesc = $('#metaDesc');
    if (metaDesc) metaDesc.textContent = meta.desc;
    const metaPoints = $('#metaPoints');
    if (metaPoints) metaPoints.innerHTML = meta.points.map(p => `<li>${p}</li>`).join('');
    const metaActions = $('#metaActions');
    if (metaActions) {
      metaActions.innerHTML = meta.actions.map(a => {
        const active = a.key.startsWith('chat:') && a.key.split(':')[1] === state.chatState;
        return `<button class="mini-btn${active ? ' is-active' : ''}" type="button" data-demo="${a.key}">${a.label}</button>`;
      }).join('');
    }

    let hash = state.view;
    if (state.view === 'chat' && state.chatState === 'approved') hash = 'chat-approved';
    if (state.view === 'chat' && state.chatState === 'declined') hash = 'chat-declined';
    if (location.hash !== `#${hash}`) {
      try { history.replaceState(null, '', `#${hash}`); } catch (_) { /* file:// может запретить history */ }
    }
    applyI18n(document.body);
  }

  function navigate(view, opts = {}) {
    if (!NAV_VIEWS.includes(view)) return;
    closeAllSheets();

    if (view === 'login') resetLoginButton();
    if (view === 'chat' && !opts.keepChat) {
      state.chatState = 'pending';
      renderChat();
    }
    if (view === 'approval') {
      state.chatState = 'pending';
      renderChat();
    }
    if (view === 'model') {
      resetPickers();
      renderModelPicker();
    }

    state.view = view;
    if (view === 'approval' || view === 'model') openSheet(view);
    renderScreen();
    updateChrome();

    if (view === 'chat' || view === 'approval') {
      requestAnimationFrame(() => {
        if (view === 'chat' && state.chatState === 'pending') {
          const el = $('#chatScroll');
          if (el) el.scrollTop = el.scrollHeight;
        } else {
          scrollChatToBottom();
        }
      });
    }
    if (view === 'login') {
      const btn = $('#loginBtn');
      if (btn && !state.loginBusy) btn.focus({ preventScroll: true });
    }
  }

  function applyDemo(key) {
    if (key === 'offline') {
      navigate('offline');
      return;
    }
    if (key === 'online') {
      navigate('hosts');
      toast('Связь восстановлена · LAN 4 мс');
      return;
    }
    if (key === 'new-session') {
      openSheet('new');
      return;
    }
    if (key.startsWith('chat:')) {
      const status = key.split(':')[1];
      if (!['pending', 'approved', 'declined'].includes(status)) return;
      closeAllSheets();
      state.view = 'chat';
      state.chatState = status;
      renderChat();
      renderScreen();
      updateChrome();
      requestAnimationFrame(scrollChatToBottom);
    }
  }

  function applyLocationHash() {
    const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    if (!raw) {
      navigate('chat');
      return;
    }
    if (raw === 'chat-approved' || raw === 'chat-declined') {
      navigate('chat', { keepChat: true });
      state.chatState = raw === 'chat-approved' ? 'approved' : 'declined';
      renderChat();
      updateChrome();
      requestAnimationFrame(scrollChatToBottom);
      return;
    }
    if (NAV_VIEWS.includes(raw)) {
      navigate(raw);
      return;
    }
    navigate('chat');
  }

  /* ---------- вход ---------- */

  function resetLoginButton() {
    if (state.loginBusy) return;
    const btn = $('#loginBtn');
    if (!btn) return;
    btn.disabled = false;
    if (btn.dataset.origHTML) btn.innerHTML = btn.dataset.origHTML;
    applyI18n(btn);
  }

  function doLogin() {
    if (state.loginBusy) return;
    const btn = $('#loginBtn');
    if (!btn) return;
    state.loginBusy = true;
    btn.dataset.origHTML = btn.dataset.origHTML || btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Подключаюсь…</span>';
    applyI18n(btn);
    setTimeout(() => {
      state.loginBusy = false;
      resetLoginButton();
      navigate('hosts');
      toast('Ты на связи с Домашним ПК');
    }, 720);
  }

  /* ---------- сессии: поиск и фильтр ---------- */

  function filterSessions() {
    const q = state.search.trim().toLowerCase();
    const rows = $$('#sessionList .session-row');
    let visible = 0;
    rows.forEach(row => {
      const matchWs = state.ws === 'all' || row.dataset.ws === state.ws;
      const haystack = `${row.dataset.title || ''} ${row.textContent || ''}`.toLowerCase();
      const matchQ = !q || haystack.includes(q);
      const show = matchWs && matchQ;
      row.classList.toggle('is-hidden', !show);
      if (show) visible += 1;
    });
    const list = $('#sessionList');
    const empty = $('#sessionsEmpty');
    if (list) list.hidden = visible === 0;
    if (empty) empty.hidden = visible !== 0;
  }

  /* ---------- композер ---------- */

  function syncComposer() {
    const input = $('#composerInput');
    const send = $('#sendBtn');
    if (!input || !send) return;
    input.style.height = 'auto';
    const next = Math.min(Math.max(input.scrollHeight, 40), 92);
    input.style.height = `${next}px`;
    send.disabled = input.value.trim().length === 0;
  }

  function demoReplyText(model) {
    return `${tr('Это интерактивный макет. В собранном приложении сообщение уйдёт на твой ПК, и ответ придёт потоком от')} ${model}.`;
  }

  function appendDemoExchange(text) {
    const scroll = $('#chatScroll');
    if (!scroll) return;

    const user = document.createElement('div');
    user.className = 'msg user';
    user.setAttribute('data-no-i18n', '');
    user.textContent = text;
    scroll.appendChild(user);
    scrollChatToBottom();

    const reply = document.createElement('div');
    reply.className = 'msg assistant';
    const mark = document.createElement('span');
    mark.className = 'mark';
    mark.setAttribute('aria-hidden', 'true');
    const body = document.createElement('div');
    body.className = 'msg-body';
    const p = document.createElement('p');
    p.className = 'msg-text';
    p.textContent = tr('Печатает…');
    p.style.color = 'var(--text-3)';
    p.dataset.demoReply = 'typing';
    body.appendChild(p);
    reply.appendChild(mark);
    reply.appendChild(body);
    scroll.appendChild(reply);
    scrollChatToBottom();

    setTimeout(() => {
      p.style.color = '';
      p.dataset.demoReply = 'done';
      p.dataset.demoModel = state.model;
      p.textContent = demoReplyText(state.model);
      scrollChatToBottom();
    }, 680);
  }

  /* ---------- настройки ---------- */

  function cycleTransport() {
    state.transportIndex = (state.transportIndex + 1) % TRANSPORTS.length;
    const value = TRANSPORTS[state.transportIndex];
    const el = $('#transportValue');
    if (el) el.textContent = tr(value);
    toast(`Транспорт: ${value}`);
  }

  function reconnectSettings() {
    if (state.reconnectBusy) return;
    state.reconnectBusy = true;
    const btn = $('#reconnectBtn');
    const label = $('#reconnectLabel');
    const icon = $('#reconnectIcon');
    if (!btn || !label || !icon) return;
    btn.disabled = true;
    btn.style.opacity = '0.65';
    label.textContent = tr('Подключаюсь…');
    icon.style.animation = 'spin 0.8s linear infinite';
    setTimeout(() => {
      state.reconnectBusy = false;
      btn.disabled = false;
      btn.style.opacity = '';
      label.textContent = tr('Обновить');
      icon.style.animation = '';
      toast('Соединение восстановлено · LAN 4 мс');
    }, 760);
  }

  function allowBattery() {
    if (state.batteryDone) return;
    state.batteryDone = true;
    const btn = $('#batteryBtn');
    const trail = $('#batteryTrail');
    if (btn) {
      btn.classList.add('is-done');
      btn.setAttribute('aria-label', 'Оптимизация батареи: фоновая работа разрешена');
    }
    if (trail) {
      trail.classList.remove('is-accent');
      trail.classList.add('is-done');
      trail.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-check"></use></svg> Готово';
      applyI18n(trail);
    }
    toast('Realme UI: фоновая работа разрешена (демо)');
  }

  function retryConnection() {
    if (state.retryBusy) return;
    state.retryBusy = true;
    const btn = $('#retryBtn');
    if (!btn) return;
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Подключаюсь…</span>';
    applyI18n(btn);
    setTimeout(() => {
      state.retryBusy = false;
      btn.disabled = false;
      btn.innerHTML = original;
      navigate('hosts');
      toast('Связь восстановлена · LAN 4 мс');
    }, 820);
  }

  /* ---------- язык интерфейса ---------- */

  function refreshDynamicTexts() {
    const languageValue = $('#languageValue');
    if (languageValue) languageValue.textContent = state.lang === 'en' ? 'English' : 'Русский';
    $$('.lang-switch [data-lang]').forEach(btn => {
      const on = btn.dataset.lang === state.lang;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    const transportValue = $('#transportValue');
    if (transportValue) transportValue.textContent = tr(TRANSPORTS[state.transportIndex]);
    const reconnectLabel = $('#reconnectLabel');
    if (reconnectLabel) reconnectLabel.textContent = state.reconnectBusy ? tr('Подключаюсь…') : tr('Обновить');
    const pass = $('#passwordInput');
    const togglePass = $('#togglePass');
    if (pass && togglePass) togglePass.setAttribute('aria-label', tr(pass.type === 'password' ? 'Показать пароль' : 'Скрыть пароль'));
    const trail = $('#batteryTrail');
    if (trail && state.batteryDone) {
      trail.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-check"></use></svg> ' + tr('Готово');
    }
    const toastEl = $('#toast');
    if (toastEl && state.lastToast) toastEl.textContent = tr(state.lastToast);
    $$('[data-demo-reply]').forEach(p => {
      if (p.dataset.demoReply === 'typing') p.textContent = tr('Печатает…');
      else if (p.dataset.demoReply === 'done') p.textContent = demoReplyText(p.dataset.demoModel || state.model);
    });
  }

  function setLanguage(next) {
    state.lang = next === 'en' ? 'en' : 'ru';
    if (window.PULT_I18N) window.PULT_I18N.setLang(state.lang);
    document.title = state.lang === 'en'
      ? 'ПУЛЬТ — Android UI mockup'
      : 'ПУЛЬТ — UI-макет приложения для Android';
    refreshDynamicTexts();
    renderModelPicker();
    renderChat();
    updateChrome();
    applyI18n(document.body);
    refreshDynamicTexts();
  }

  /* ---------- делегированные клики ---------- */

  function handleClick(e) {
    // экраны слева от телефона
    const goBtn = e.target.closest('[data-go]');
    if (goBtn) {
      navigate(goBtn.dataset.go);
      return;
    }

    // демо-кнопки в правой панели
    const demoBtn = e.target.closest('[data-demo]');
    if (demoBtn) {
      applyDemo(demoBtn.dataset.demo);
      return;
    }

    // переключатель языка в шапке презентации
    const langBtn = e.target.closest('[data-lang]');
    if (langBtn) {
      setLanguage(langBtn.dataset.lang);
      return;
    }

    // переключатели (включая демо-пример в секции компонентов)
    const switchBtn = e.target.closest('.switch');
    if (switchBtn) {
      const on = !switchBtn.classList.contains('is-on');
      switchBtn.classList.toggle('is-on', on);
      switchBtn.setAttribute('aria-checked', String(on));
      return;
    }

    // всё остальное — только внутри телефона
    if (!e.target.closest('#phoneScreen')) return;

    const closeTarget = e.target.closest('[data-close]');
    if (closeTarget) {
      closeSheet(closeTarget.dataset.close);
      return;
    }

    const sheetTrigger = e.target.closest('[data-sheet]');
    if (sheetTrigger) {
      const name = sheetTrigger.dataset.sheet;
      if (OVERLAYS.includes(name)) openSheet(name);
      return;
    }

    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) {
      const id = navBtn.dataset.nav;
      if (id === 'chat' && navBtn.classList.contains('session-row')) {
        navigate('chat');
        return;
      }
      if (id === 'login') {
        navigate('login');
        return;
      }
      navigate(id);
      return;
    }

    const approveBtn = e.target.closest('[data-approve]');
    if (approveBtn) {
      resolveApproval('approve');
      return;
    }
    const declineBtn = e.target.closest('[data-decline]');
    if (declineBtn) {
      resolveApproval('decline');
      return;
    }

    const modelRow = e.target.closest('.model-row');
    if (modelRow) {
      state.pickModel = modelRow.dataset.model;
      renderModelPicker();
      return;
    }
    const effortBtn = e.target.closest('.effort-btn');
    if (effortBtn) {
      state.pickEffort = effortBtn.dataset.effort;
      renderModelPicker();
      return;
    }

    const newWsBtn = e.target.closest('[data-new-ws]');
    if (newWsBtn) {
      state.newWorkspace = newWsBtn.dataset.newWs;
      $$('#newWorkspaceChips [data-new-ws]').forEach(b => {
        const on = b === newWsBtn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      return;
    }

    const filterChip = e.target.closest('.chips [data-ws]');
    if (filterChip) {
      state.ws = filterChip.dataset.ws;
      $$('.chips [data-ws]').forEach(b => {
        const on = b === filterChip;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      filterSessions();
      return;
    }
  }

  /* ---------- прямые слушатели ---------- */

  function bindDirect() {
    document.addEventListener('click', handleClick);

    // настройки: строки-кнопки не ловятся делегированием выше (у них нет data-атрибутов)
    const languageBtn = $('#languageBtn');
    if (languageBtn) languageBtn.addEventListener('click', e => { e.stopPropagation(); setLanguage(state.lang === 'ru' ? 'en' : 'ru'); });

    const transportBtn = $('#transportBtn');
    if (transportBtn) transportBtn.addEventListener('click', e => { e.stopPropagation(); cycleTransport(); });
    const reconnectBtn = $('#reconnectBtn');
    if (reconnectBtn) reconnectBtn.addEventListener('click', e => { e.stopPropagation(); reconnectSettings(); });
    const batteryBtn = $('#batteryBtn');
    if (batteryBtn) batteryBtn.addEventListener('click', e => { e.stopPropagation(); allowBattery(); });

    // вход
    const loginForm = $('#loginForm');
    if (loginForm) loginForm.addEventListener('submit', e => { e.preventDefault(); doLogin(); });
    const loginBtn = $('#loginBtn');
    if (loginBtn) loginBtn.dataset.origHTML = loginBtn.innerHTML;
    const togglePass = $('#togglePass');
    if (togglePass) {
      togglePass.addEventListener('click', () => {
        const input = $('#passwordInput');
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        togglePass.setAttribute('aria-label', tr(show ? 'Скрыть пароль' : 'Показать пароль'));
        const use = togglePass.querySelector('use');
        if (use) use.setAttribute('href', show ? '#i-eye-slash' : '#i-eye');
      });
    }

    // сессии
    const search = $('#sessionSearch');
    if (search) search.addEventListener('input', () => { state.search = search.value; filterSessions(); });
    const newSessionFab = $('#newSessionFab');
    if (newSessionFab) newSessionFab.addEventListener('click', e => { e.stopPropagation(); openSheet('new'); });
    const createSessionBtn = $('#createSessionBtn');
    if (createSessionBtn) {
      createSessionBtn.addEventListener('click', e => {
        e.stopPropagation();
        if (createSessionBtn.disabled) return;
        createSessionBtn.disabled = true;
        const original = createSessionBtn.textContent;
        createSessionBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Создаю…</span>';
        applyI18n(createSessionBtn);
        setTimeout(() => {
          createSessionBtn.disabled = false;
          createSessionBtn.textContent = original;
          closeSheet('new');
          navigate('chat');
          toast('Новая сессия создана (демо)');
        }, 560);
      });
    }

    // избранные кнопки
    const activeHostRow = $('#activeHostRow');
    if (activeHostRow) activeHostRow.addEventListener('click', e => { e.stopPropagation(); toast('Домашний ПК уже выбран'); });
    const offlineHostRow = $('#offlineHostRow');
    if (offlineHostRow) offlineHostRow.addEventListener('click', e => { e.stopPropagation(); toast('Ноутбук в офисе не в сети'); });
    const logoutBtn = $('#logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', e => { e.stopPropagation(); navigate('login'); toast('Вы вышли из аккаунта'); });
    const retryBtn = $('#retryBtn');
    if (retryBtn) retryBtn.addEventListener('click', e => { e.stopPropagation(); retryConnection(); });

    // модель
    const applyModelBtn = $('#applyModelBtn');
    if (applyModelBtn) applyModelBtn.addEventListener('click', e => { e.stopPropagation(); applyModel(); });

    // меню действий
    const actionModel = $('#actionModel');
    if (actionModel) actionModel.addEventListener('click', e => {
      e.stopPropagation();
      resetPickers();
      renderModelPicker();
      state.view = 'model';
      openSheet('model');
      renderScreen();
      updateChrome();
    });
    const actionReconnect = $('#actionReconnect');
    if (actionReconnect) actionReconnect.addEventListener('click', e => {
      e.stopPropagation();
      closeSheet('actions');
      toast('Соединение восстановлено · LAN 4 мс');
    });
    const actionStop = $('#actionStop');
    if (actionStop) actionStop.addEventListener('click', e => e.stopPropagation());

    // композер
    const composerForm = $('#composerForm');
    const composerInput = $('#composerInput');
    const sendBtn = $('#sendBtn');
    if (composerForm && composerInput && sendBtn) {
      composerForm.addEventListener('submit', e => {
        e.preventDefault();
        const text = composerInput.value.trim();
        if (!text) return;
        appendDemoExchange(text);
        composerInput.value = '';
        syncComposer();
      });
      composerInput.addEventListener('input', syncComposer);
      composerInput.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          if (!sendBtn.disabled) composerForm.requestSubmit();
        }
      });
      syncComposer();
    }
    const attachBtn = $('#attachBtn');
    if (attachBtn) attachBtn.addEventListener('click', e => { e.stopPropagation(); toast('Вложения — следующий этап, после MVP'); });

    // закрытие по Esc
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (state.sheet) {
        closeSheet(state.sheet);
      }
    });
  }

  /* ---------- старт ---------- */

  function init() {
    bindDirect();
    renderModelPicker();
    renderChat();
    applyScale();
    // язык из URL: ?lang=en (для ссылок на английскую версию и скриншотов)
    let initialLang = 'ru';
    try {
      const qLang = new URLSearchParams(location.search).get('lang');
      if (qLang === 'en' || qLang === 'ru') initialLang = qLang;
    } catch (_) { /* ignore */ }
    state.lang = initialLang;
    if (window.PULT_I18N) window.PULT_I18N.setLang(initialLang);
    // навигацию по стартовому hash выполняем до updateChrome,
    // иначе он перезапишет исходный якорь на #chat
    applyLocationHash();
    if (initialLang === 'en') setLanguage('en');
    window.addEventListener('resize', applyScale);
    window.addEventListener('hashchange', applyLocationHash);
    // шрифты могут загрузиться позже — пересчитаем масштаб ещё раз
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(applyScale).catch(() => {});
    }
  }

  // API для отладки и скриншотов
  window.__pult = {
    state,
    go: navigate,
    openSheet,
    closeSheet,
    demo: applyDemo,
    setLanguage
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
