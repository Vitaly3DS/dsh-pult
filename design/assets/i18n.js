/* ============================================================
   ПУЛЬТ · локализация макета (RU / EN)
   Бренд «ПУЛЬТ» и имена файлов/пути не переводятся.
   Строки-источники — русские; словарь переводит их на английский.
   ============================================================ */
(function () {
  'use strict';

  var dict = {
    // ---------- презентация и левая колонка ----------
    "UI-макет · 0.1": "UI mockup · 0.1",
    "UI-ТЗ ↗": "UI spec ↗",
    "Твой DSH.": "Your DSH.",
    "В кармане.": "In your pocket.",
    "Нативный Android-интерфейс для управления агентом на домашнем ПК. Этот макет показывает, каким будет приложение: экраны, состояния и поведение.": "A native Android interface for controlling an agent on your home PC. This mockup shows what the app will feel like: screens, states, and behavior.",
    "Экраны": "Screens",
    "Вход": "Sign in",
    "Пульт": "Remote",
    "Сессии": "Sessions",
    "Чат": "Chat",
    "Подтверждение": "Approval",
    "Модель": "Model",
    "Настройки": "Settings",
    "Обрыв связи": "Connection lost",
    "Макет интерактивный: нажимайте вкладки, сессии, кнопки подтверждения, переключатели и выбор модели прямо внутри телефона.": "The mockup is interactive: tap tabs, sessions, approval buttons, switches, and the model picker right inside the phone.",
    "русский": "Russian",
    "тёмная тема": "dark theme",
    "касания": "touch targets",
    "контраст": "contrast",
    "04 / 08 · Чат": "04 / 08 · Chat",
    "своя сеть": "self-hosted",
    "Сессии, подтверждения и модели на домашнем ПК — в приложении на телефоне.": "Sessions, approvals, and models from your home PC — right on your phone.",
    "Адрес сервера": "Server address",
    "Свой сервер на ПК или VPS. В домашней сети можно по http.": "Your own server on a PC or VPS. Plain HTTP is fine on your home network.",
    "Логин": "Username",
    "Пароль": "Password",
    "Войти": "Sign in",
    "Как подключить свой ПК?": "How do I connect my PC?",
    "Данные идут только на твой сервер": "Data goes only to your own server",
    "На связи": "Connected",
    "LAN · 4 мс": "LAN · 4 ms",
    "Домашний ПК": "Home PC",
    "Windows 11 · DSH 0.3.0-rc.1 · плагин 0.6.11-pult": "Windows 11 · DSH 0.3.0-rc.1 · plugin 0.6.11-pult",
    "маршрут · 192.168.1.42": "route · 192.168.1.42",
    "4 мс": "4 ms",
    "Сейчас работает": "Active now",
    "1 сессия": "1 session",
    "Ждёт ответа": "Waiting for you",
    "сейчас": "now",
    "Переписать UI-макет": "Redesign the UI mockup",
    "Агент просит разрешение запустить локальный сервер для проверки макета.": "The agent is asking for permission to start a local server to test the mockup.",
    "Хосты": "Hosts",
    "2 в аккаунте": "2 on this account",
    "На связи · выбран": "Connected · selected",
    "Ноутбук в офисе": "Office laptop",
    "Не в сети · был вчера в 19:40": "Offline · last seen yesterday at 19:40",
    "Домашний ПК · LAN": "Home PC · LAN",
    "Все": "All",
    "Работа": "Work",
    "Дом": "Home",
    "Агент просит разрешение на запуск команды": "The agent is asking for permission to run a command",
    "Собрать релизный APK": "Build the release APK",
    "2 мин": "2 min",
    "Сборка arm64-v8a, шаг 3 из 5…": "Building arm64-v8a, step 3 of 5…",
    "Выполняется": "Running",
    "Разобрать письмо из Naumen": "Triage a Naumen email",
    "вчера": "yesterday",
    "Готово. Сводка и черновик ответа во вложении.": "Done. The summary and reply draft are attached.",
    "План поездки в Казань": "Trip plan to Kazan",
    "пн": "Mon",
    "Могу собрать маршрут на три дня, если скажешь даты.": "I can plan a three-day route if you share the dates.",
    "Ревью SPEC.md": "Review SPEC.md",
    "14 дек": "Dec 14",
    "Нашёл четыре замечания к разделу про сервер.": "Found four issues in the server section.",
    "Ничего не найдено": "Nothing found",
    "Попробуй другое название или выбери «Все».": "Try a different name or choose “All”.",
    "Сегодня, 14:02": "Today, 14:02",
    "Собери HTML-макет приложения: тёмная тема, чат, сессии и настройки. Покажи запрос подтверждения.": "Build an HTML app mockup: dark theme, chat, sessions, and settings. Show an approval request.",
    "Сначала посмотрю, что уже есть в проекте, потом соберу макет в одном HTML-файле.": "First, let me see what’s already in the project. Then I’ll build the mockup in a single HTML file.",
    "Размышлял 2,4 с": "Thought for 2.4 s",
    "Прочитал": "Read",
    "24 КБ": "24 KB",
    "Создал": "Created",
    "56 КБ": "56 KB",
    "Макет готов. Хочу открыть его локальным сервером и проверить, что страница отвечает.": "The mockup is ready. I’d like to serve it locally and check that the page responds.",
    "Нужно подтверждение": "Approval needed",
    "Запустить локальный сервер": "Start a local server",
    "Агент просит разрешение выполнить команду в папке проекта.": "The agent is asking for permission to run a command in the project folder.",
    "Разрешить": "Allow",
    "Отклонить": "Deny",
    "Действие выполнится на твоём ПК": "This will run on your PC",
    "Запуск локального сервера": "Start a local server",
    "Разрешено": "Allowed",
    "Отклонено": "Denied",
    "Запустил сервер · слушает": "Started the server · listening on",
    "Готово. Макет открывается по адресу": "Done. The mockup is available at",
    ". Открой на телефоне и посмотри, как выглядит интерфейс.": ". Open it on your phone and see how the interface looks.",
    "Хорошо, команду не запускаю. Файл": "Okay, I won’t run the command. The file",
    "уже лежит в папке проекта, его можно открыть вручную.": "is already in the project folder and can be opened manually.",
    "remote.example.com · свой сервер": "remote.example.com · your own server",
    "Онлайн": "Online",
    "Соединение": "Connection",
    "Сервер": "Server",
    "Транспорт": "Transport",
    "Как добираться до ПК": "How to reach your PC",
    "Авто": "Auto",
    "Переподключиться": "Reconnect",
    "Сейчас: LAN · 4 мс": "Current: LAN · 4 ms",
    "Обновить": "Refresh",
    "Уведомления": "Notifications",
    "Ответ готов": "Response ready",
    "Когда агент закончил ход": "When the agent finishes a turn",
    "Запросы подтверждения": "Approval requests",
    "Сразу, когда нужно решение": "As soon as a decision is needed",
    "Звук и вибрация": "Sound and vibration",
    "Для важных событий": "For important events",
    "Фон и батарея": "Background & battery",
    "Работа в фоне": "Background service",
    "Держит соединение с хостом": "Keeps the connection to the host",
    "Активна": "Active",
    "Постоянное уведомление": "Ongoing notification",
    "Показывать, что служба работает": "Show that the service is running",
    "Оптимизация батареи": "Battery optimization",
    "Realme UI может обрывать соединение в фоне": "Realme UI may drop background connections",
    "Приложение": "App",
    "Язык": "Language",
    "Русский": "Russian",
    "Интерфейс приложения": "App interface",
    "Тема": "Theme",
    "Тёмная": "Dark",
    "О программе": "About",
    "Демо-макет · не установленное приложение": "Demo mockup · not an installed app",
    "Выйти из аккаунта": "Sign out",
    "ПУЛЬТ 0.1.0 · демо-макет": "ПУЛЬТ 0.1.0 · demo mockup",
    "Для Realme Neo 7 Turbo и других Android": "For Realme Neo 7 Turbo and other Android devices",
    "Нет связи": "Offline",
    "LAN · без ответа": "LAN · no response",
    "Хост не отвечает": "Host is not responding",
    "Последний ответ был в 14:02. Проверь, что компьютер включён и DSH запущен, затем попробуй снова.": "Last response at 14:02. Make sure the computer is on and DSH is running, then try again.",
    "Отвечает": "Reachable",
    "Хост": "Host",
    "Не отвечает": "Not responding",
    "Последний контакт": "Last contact",
    "сегодня, 14:02": "today, 14:02",
    "Если ПК выключен, приложение не сможет получить ответ. Это ожидаемо: вся работа идёт на компьютере.": "If the PC is off, the app can’t get a response. This is expected: all the work happens on the computer.",
    "Агент просит разрешение выполнить команду в папке проекта. Действие выполнится на твоём ПК.": "The agent is asking for permission to run a command in the project folder. It will run on your PC.",
    "Разрешение действует только на это действие": "This permission applies to this action only",
    "Модель и размышления": "Model & reasoning",
    "Модели, доступные на хосте «Домашний ПК».": "Models available on the “Home PC” host.",
    "Быстрая, для повседневных задач": "Fast, for everyday tasks",
    "Сложные задачи и длинный код": "Complex tasks and long code",
    "Альтернативный взгляд и длинный контекст": "A different perspective and long context",
    "Глубина размышлений": "Reasoning effort",
    "Низко": "Low",
    "Средне": "Medium",
    "Высоко": "High",
    "Применить": "Apply",
    "Сессия": "Session",
    "Сменить модель": "Change model",
    "Остановить ответ": "Stop response",
    "ответ не идёт": "no response in progress",
    "Подключить свой ПК": "Connect your PC",
    "Три шага. Всё остаётся в твоей сети или на твоём сервере.": "Three steps. Everything stays on your network or your own server.",
    "Установи плагин в DSH": "Install the plugin in DSH",
    "На компьютере добавь пакет": "On your computer, add the package",
    "в профиль DSH. Агент и файлы останутся на ПК.": "to your DSH profile. The agent and files stay on the PC.",
    "Запусти свой сервер": "Run your own server",
    "Docker-контейнер на ПК для домашней сети или на VPS с HTTPS для доступа из любой точки.": "A Docker container on your PC for your home network, or on a VPS with HTTPS to connect from anywhere.",
    "Войди и выбери хост": "Sign in and pick a host",
    "Логин и пароль задаются в настройках твоего сервера. Чужие аккаунты не нужны.": "The username and password are configured in your server settings. No third-party accounts are needed.",
    "Понятно": "Got it",
    "Новая сессия": "New session",
    "Откроется в выбранном рабочем пространстве.": "It will open in the selected workspace.",
    "Рабочее пространство": "Workspace",
    "Создать сессию": "Create session",
    "Макет": "Mockup",
    "· 390 × 856 dp · нажимай на элементы внутри": "· 390 × 856 dp · tap elements inside",
    "Текущий экран": "Current screen",
    "Ждёт подтверждения": "Awaiting approval",
    "Основа": "Foundation",
    "Токены": "Tokens",
    "Фон": "Background",
    "Поверхность": "Surface",
    "Текст": "Text",
    "Янтарь · действие": "Amber · action",
    "Мята · связь": "Mint · connection",
    "Коралл · ошибка": "Coral · error",
    "Агент рядом.": "Your agent, close by.",
    "Golos Text 400–800 · интерфейс и тексты": "Golos Text 400–800 · interface and text",
    "JetBrains Mono 400–600 · команды, пути, ID": "JetBrains Mono 400–600 · commands, paths, IDs",
    "Сетка": "Grid",
    "Поля": "Insets",
    "Касания": "Touch",
    "тёмная": "dark",
    "Демо-режим": "Demo mode",
    "Прототип": "Prototype",
    "Это интерактивный HTML-макет, а не собранный APK. Адреса, аккаунт и сообщения на экранах вымышленные. Внутри телефона работают навигация, подтверждения, выбор модели, поиск и переключатели.": "This is an interactive HTML mockup, not a built APK. Addresses, account, and messages on the screens are fictional. Navigation, approvals, model picker, search, and switches work inside the phone.",
    "Компоненты и правила": "Components & rules",
    "Ключевые элементы, из которых собираются все экраны. Размеры и цвета — те же токены, что в приложении; состояния показаны рядом с рабочими примерами.": "The key elements every screen is built from. Sizes and colors match the app tokens; states are shown next to working examples.",
    "Кнопки": "Buttons",
    "Недоступно": "Unavailable",
    "Высота 48–52 dp, радиус 16, при нажатии сжимается до 0.98. Янтарь — только у главного действия на экране.": "Height 48–52 dp, radius 16, presses down to 0.98. Amber is reserved for the primary action on a screen.",
    "Статусы": "Statuses",
    "Не в сети": "Offline",
    "Смысл дублируется текстом, не только цветом. Мята — связь и успех, янтарь — ожидание решения, коралл — ошибка.": "Meaning is always reinforced by text, not color alone. Mint means connected or success, amber means waiting for a decision, coral means error.",
    "Поля и состояния": "Fields & states",
    "В фокусе: янтарная рамка и мягкое свечение.": "Focused: amber outline and a soft glow.",
    "Сервер не отвечает. Проверь адрес и подключение.": "The server is not responding. Check the address and connection.",
    "Подпись всегда сверху. Ошибка — текстом под полем и с подсказкой, что сделать.": "Labels always sit above the field. Errors appear as text below it with a hint on what to do.",
    "Типографика и переключатели": "Type & switches",
    "Golos Text · заголовки 26–36, текст 14,5–15, подписи 11,5–12,5": "Golos Text · titles 26–36, body 14.5–15, captions 11.5–12.5",
    "JetBrains Mono · команды, пути, ID, таймстемпы": "JetBrains Mono · commands, paths, IDs, timestamps",
    "Включено: янтарь. Выключено: графит.": "On: amber. Off: graphite.",
    "ПУЛЬТ · UI-макет 0.1 · декабрь 2026": "ПУЛЬТ · UI mockup 0.1 · December 2026",
    "Демонстрационные данные · Android · Realme Neo 7 Turbo": "Demo data · Android · Realme Neo 7 Turbo",
    "ПУЛЬТ 0.1.0 · demo mockup": "ПУЛЬТ 0.1.0 · demo mockup",
    "ПУЛЬТ · UI mockup 0.1 · December 2026": "ПУЛЬТ · UI mockup 0.1 · December 2026",
    "Interactive mockup of the ПУЛЬТ app": "Interactive mockup of the ПУЛЬТ app",

    // ---------- подписи доступности и плейсхолдеры ----------
    "О макете и навигация по экранам": "About the mockup and screen navigation",
    "Экраны приложения": "App screens",
    "Параметры макета": "Mockup specs",
    "Интерактивный макет приложения ПУЛЬТ": "Interactive mockup of the ПУЛЬТ app",
    "Показать пароль": "Show password",
    "Скрыть пароль": "Hide password",
    "Открыть настройки": "Open settings",
    "Маршрут соединения: LAN, задержка 4 миллисекунды": "Connection route: LAN, 4 ms latency",
    "Открыть сессию «Переписать UI-макет». Ждёт ответа.": "Open the “Redesign the UI mockup” session. Waiting for you.",
    "Домашний ПК, на связи, выбран": "Home PC, connected, selected",
    "Ноутбук в офисе, не в сети": "Office laptop, offline",
    "Основная навигация": "Main navigation",
    "Найти сессию или проект": "Search sessions or projects",
    "Поиск по сессиям": "Search sessions",
    "Фильтр по рабочему пространству": "Filter by workspace",
    "Переписать UI-макет, ждёт ответа, dsh-pult": "Redesign the UI mockup, waiting for you, dsh-pult",
    "Собрать релизный APK, выполняется, dsh-pult": "Build the release APK, running, dsh-pult",
    "Разобрать письмо из Naumen, Работа": "Triage a Naumen email, Work",
    "План поездки в Казань, Дом": "Trip plan to Kazan, Home",
    "Ревью SPEC.md, dsh-pult": "Review SPEC.md, dsh-pult",
    "Назад к сессиям": "Back to sessions",
    "Сменить модель. Открыть выбор модели и глубины размышлений.": "Change model. Open model and reasoning effort selection.",
    "Действия сессии": "Session actions",
    "Шаги инструментов": "Tool steps",
    "Запрос подтверждения": "Approval request",
    "Прикрепить файл": "Attach a file",
    "Написать агенту…": "Write to the agent…",
    "Сообщение агенту": "Message to the agent",
    "Отправить сообщение": "Send message",
    "Настройки аккаунта": "Account settings",
    "Транспорт: Авто. Нажми, чтобы изменить.": "Transport: Auto. Click to change.",
    "Переподключиться к хосту": "Reconnect to the host",
    "Уведомление «Ответ готов»": "Notification “Response ready”",
    "Уведомления о запросах подтверждения": "Approval request notifications",
    "Постоянное уведомление службы": "Service ongoing notification",
    "Оптимизация батареи. Разрешить фоновую работу в Realme UI.": "Battery optimization. Allow background activity in Realme UI.",
    "Маршрут соединения недоступен": "Connection route unavailable",
    "Как подключить ПК": "How to connect a PC",
    "Закрыть подтверждение": "Close approval",
    "Закрыть выбор модели": "Close model picker",
    "Закрыть действия сессии": "Close session actions",
    "Закрыть справку": "Close help",
    "Закрыть создание сессии": "Close new session",
    "Описание текущего экрана и основы дизайна": "Current screen description and design foundation",
    "Основа дизайна: токены": "Design foundation: tokens",
    "Примечание о демо-режиме": "Demo mode note",
    "Компоненты интерфейса": "Interface components",
    "Отправить": "Send",
    "Демо-переключатель": "Demo switch",
    "Язык интерфейса": "Interface language",
    "Язык: Русский. Нажми, чтобы изменить.": "Language: Russian. Click to change.",
    "Язык: English. Click to change.": "Language: English. Click to change.",
    "Русский. Нажми, чтобы изменить.": "Russian. Click to change.",
    "English. Click to change.": "English. Click to change.",

    // ---------- динамические строки JS ----------
    "Сначала LAN": "LAN first",
    "Только Relay": "Relay only",
    "Подключаюсь…": "Connecting…",
    "Соединение восстановлено · LAN 4 мс": "Reconnected · LAN 4 ms",
    "Связь восстановлена · LAN 4 мс": "Reconnected · LAN 4 ms",
    "Действие разрешено": "Action allowed",
    "Действие отклонено": "Action denied",
    "Транспорт: Авто": "Transport: Auto",
    "Транспорт: Сначала LAN": "Transport: LAN first",
    "Транспорт: Только Relay": "Transport: Relay only",
    "Realme UI: фоновая работа разрешена (демо)": "Realme UI: background activity allowed (demo)",
    "Ты на связи с Домашним ПК": "Connected to Home PC",
    "Домашний ПК уже выбран": "Home PC is already selected",
    "Ноутбук в офисе не в сети": "Office laptop is offline",
    "Вложения — следующий этап, после MVP": "Attachments are coming after the MVP",
    "Новая сессия создана (демо)": "New session created (demo)",
    "Вы вышли из аккаунта": "Signed out",
    "Создаю…": "Creating…",
    "Печатает…": "Typing…",
    "Проверь статус сборки": "Check the build status",
    "Это интерактивный макет. В собранном приложении сообщение уйдёт на твой ПК, и ответ придёт потоком от": "This is an interactive mockup. In the real app your message goes to your PC, and the reply streams back from",
    "Проверь адрес и подключение": "Check the address and connection",
    "Готово": "Done",
    "Разрешить запуск": "Allow launch",

    // ---------- правые панели (динамические описания экранов) ----------

    "Первый запуск: адрес собственного сервера и вход по логину с паролем.": "First launch: your own server address and a sign-in with username and password.",
    "Адрес сервера задаёт пользователь. В сборку не зашит чужой сервер и не показаны чужие OAuth-аккаунты.": "The user supplies the server address. No third-party server is baked into the build and no third-party OAuth accounts are shown.",
    "Подписи полей сверху, под адресом — подсказка про свой сервер и http только в домашней сети.": "Labels sit above the fields; below the address, a hint about your own server and HTTP only on a home network.",
    "Кнопка «Войти» на время запроса блокируется и показывает спиннер; после ответа открывается «Пульт».": "The “Sign in” button is disabled while the request runs and shows a spinner; on success the Remote screen opens.",

    "Главный экран: текущий хост, маршрут соединения и то, что сейчас делает агент.": "The home screen: current host, connection route, and what the agent is doing right now.",
    "Шина маршрута LAN · P2P · TURN · RELAY показывает реальный путь до ПК и задержку, а не абстрактный «онлайн».": "The route bar LAN · P2P · TURN · RELAY shows the real path to your PC and its latency, not a vague “online”.",
    "Активная сессия, которой нужно решение, поднята наверх отдельным блоком с янтарным акцентом.": "An active session that needs a decision is promoted to the top in its own block with an amber accent.",
    "Нижняя плавающая навигация из трёх вкладок; вторая строка списка — другие хосты аккаунта.": "A floating bottom bar with three tabs; the second row in the list holds the account’s other hosts.",
    "Показать «Нет связи»": "Show “Offline” state",

    "Поиск, фильтр по рабочим пространствам и список сессий со статусами.": "Search, workspace filters, and a session list with statuses.",
    "Статус читается сразу: точка и подпись. Янтарь — ждёт ответа, мята — выполняется, серый — завершена.": "Status is immediately readable: a dot and a label. Amber means waiting for you, mint means running, gray means finished.",
    "Поиск и чипы пространств работают вместе; при пустом результате показывается пустое состояние с подсказкой.": "Search and workspace chips work together; an empty result shows an empty state with a hint.",
    "Кнопка «+» открывает шит новой сессии. Все строки в макете ведут в один демо-чат.": "The “+” button opens the new-session sheet. In this mockup every row leads to the same demo chat.",
    "Открыть «Новая сессия»": "Open “New session”",

    "Поток ответа, шаги инструментов и запрос подтверждения прямо в ленте.": "Streamed reply, tool steps, and an approval request right in the feed.",
    "Агент остановился и ждёт решения. Запрос встроен в ленту карточкой с командой и папкой.": "The agent paused and is waiting for a decision. The request sits in the feed as a card with the command and folder.",
    "Поток ответа идёт сверху вниз; шаги инструментов собраны в компактную карточку, а не в простыню логов.": "The reply flows top to bottom; tool steps are grouped in a compact card instead of a wall of logs.",
    "В запросе видны команда, рабочая папка и подпись, что действие выполнится на ПК. Кнопки — 48 dp.": "The request shows the command, the working folder, and a note that it will run on the PC. Buttons are 48 dp.",
    "Нажми «Разрешить» или «Отклонить» прямо в карточке. Состояние изменится, а агент покажет результат.": "Tap “Allow” or “Deny” right in the card. The state changes and the agent shows the result.",
    "Команда разрешена: агент продолжил работу и завершил ход.": "The command was allowed: the agent continued and finished the turn.",
    "Карточка запроса свернулась в компактную строку «Разрешено», чтобы не занимать экран.": "The request card collapsed into a compact “Allowed” row so it doesn’t take up the screen.",
    "В ленте появились шаг запуска сервера и итоговый ответ с адресом макета. Композер снова готов к вводу.": "A server-start step and the final reply with the mockup address appeared in the feed. The composer is ready again.",
    "Можно вернуться к состоянию ожидания или выбрать «Отклонено» в блоках ниже.": "You can return to the pending state or choose “Denied” in the blocks below.",
    "Команда отклонена. Агент остановился и не стал запускать сервер.": "The command was denied. The agent stopped and did not start the server.",
    "Вместо выполнения агент коротко объяснил, что команда не запущена и файл можно открыть вручную.": "Instead of running it, the agent briefly explained that the command was not started and the file can be opened manually.",
    "Карточка запроса свернулась в статус «Отклонено» с коралловой иконкой, ошибка не показывается модальным окном.": "The request card collapsed into a “Denied” state with a coral icon; the error is not shown as a modal.",
    "Композер активен: можно написать агенту новый вопрос.": "The composer is active: you can ask the agent a new question.",

    "Модальный шит для живого запроса: агент остановился и ждёт решения.": "A modal sheet for a live request: the agent paused and is waiting for a decision.",
    "Шит поднимается поверх чата и приходит вместе с локальным уведомлением. Если закрыть его свайпом или крестиком, запрос останется карточкой в ленте.": "The sheet rises over the chat and arrives with a local notification. If you close it with a swipe or the X, the request stays as a card in the feed.",
    "Показаны суть действия, точная команда, папка и предупреждение, что действие выполнится на ПК. Кнопки — крупными клавишами: сверху «Разрешить», ниже «Отклонить».": "It shows what the action does, the exact command, the folder, and a warning that it runs on the PC. Buttons are large keys: “Allow” on top, “Deny” below.",
    "После решения шит уходит, карточка в ленте сворачивается в компактный статус, агент продолжает или останавливается.": "After a decision the sheet leaves, the feed card collapses into a compact status, and the agent continues or stops.",

    "Шит выбора модели и глубины размышлений для текущей сессии.": "A sheet for choosing the model and reasoning effort for the current session.",
    "В список попадают только модели, доступные на выбранном хосте. Выбор показывается раньше применения.": "Only models available on the selected host appear in the list. Selection is shown before applying.",
    "Глубина размышлений — сегмент из четырёх понятных вариантов; «Авто» выбран по умолчанию.": "Reasoning effort is a four-option segmented control; “Auto” is selected by default.",
    "После «Применить» название модели в шапке чата обновляется. Закрытие шима без применения оставляет прежнюю модель.": "After “Apply”, the model name in the chat header updates. Closing the sheet without applying keeps the previous model.",

    "Аккаунт, соединение, уведомления и фоновая работа на Realme UI.": "Account, connection, notifications, and background activity on Realme UI.",
    "Раздел «Фон и батарея» объясняет, зачем приложению служба и что Realme UI может обрывать соединение в фоне. Ссылка «Разрешить» ведёт в системные настройки.": "The “Background & battery” section explains why the app needs a service and that Realme UI may drop background connections. “Allow” opens the system settings.",
    "Переключатели — настоящие: включено янтарное, выключено графитовое. Строка «Транспорт» переключает режим по нажатию.": "The switches are real: amber means on, graphite means off. Tapping the “Transport” row cycles the mode.",
    "Тёмная тема — основная и единственная в MVP. Экран прокручивается: ниже «Приложение» и выход из аккаунта.": "The dark theme is the primary and only one in the MVP. The screen scrolls: below are “App” and sign-out.",

    "Состояние ошибки: сервер отвечает, а хост на ПК — нет.": "An error state: the server responds, but the host on the PC does not.",
    "Ошибка объясняет причину и что проверить, а не показывает «что-то пошло не так». Главное действие — «Переподключиться».": "The error explains the cause and what to check instead of showing “something went wrong”. The primary action is “Reconnect”.",
    "Диагностика разделяет уровни: сервер доступен, хост не отвечает, последний контакт был в 14:02.": "Diagnostics separate the layers: the server is reachable, the host is not responding, and the last contact was at 14:02.",
    "После нажатия кнопка блокируется со спиннером, затем возвращается экран «Пульт» с тостом «Связь восстановлена».": "After tapping, the button is disabled with a spinner; then the Remote screen returns with a “Reconnected” toast.",
    "Вернуть связь": "Restore connection"
  };

  var lang = 'ru';
  var textOriginals = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  var attrOriginals = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];

  function normalize(raw) {
    return raw.replace(/\s+/g, ' ').trim();
  }

  function translateCore(core) {
    if (!core) return null;
    if (!/[А-Яа-яЁё]/.test(core)) return null;
    if (Object.prototype.hasOwnProperty.call(dict, core)) return dict[core];
    return null;
  }

  function translateRaw(raw) {
    var core = normalize(raw);
    var hit = translateCore(core);
    if (hit === null) return null;
    var lead = (raw.match(/^\s*/) || [''])[0];
    var trail = (raw.match(/\s*$/) || [''])[0];
    return lead + hit + trail;
  }

  function shouldSkip(el) {
    return !el || !el.closest || !!el.closest('script,style,[data-no-i18n],.mono,code');
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (shouldSkip(node.parentElement)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      if (lang === 'en') {
        if (textOriginals.has(node)) {
          var stored = textOriginals.get(node);
          var again = translateRaw(stored);
          if (again !== null && node.nodeValue !== again) node.nodeValue = again;
          return;
        }
        var translated = translateRaw(node.nodeValue);
        if (translated !== null) {
          textOriginals.set(node, node.nodeValue);
          node.nodeValue = translated;
        }
      } else {
        var orig = textOriginals.get(node);
        if (orig !== undefined) node.nodeValue = orig;
      }
    });
  }

  function applyAttributes(root) {
    var list = [];
    if (root.nodeType === 1) list.push(root);
    if (root.querySelectorAll) list.push.apply(list, root.querySelectorAll('*'));
    list.forEach(function (el) {
      if (shouldSkip(el)) return;
      if (lang === 'en') {
        var map = attrOriginals.get(el);
        ATTRS.forEach(function (attr) {
          if (map && Object.prototype.hasOwnProperty.call(map, attr)) {
            var againAttr = translateRaw(map[attr]);
            if (againAttr !== null && el.getAttribute(attr) !== againAttr) el.setAttribute(attr, againAttr);
            return;
          }
          var cur = el.getAttribute(attr);
          if (cur === null || cur === '') return;
          var translated = translateRaw(cur);
          if (translated !== null) {
            if (!map) { map = {}; attrOriginals.set(el, map); }
            map[attr] = cur;
            el.setAttribute(attr, translated);
          }
        });
      } else {
        var saved = attrOriginals.get(el);
        if (saved) {
          Object.keys(saved).forEach(function (attr) { el.setAttribute(attr, saved[attr]); });
        }
      }
    });
  }

  /**
   * Применить текущий язык к поддереву (или документу).
   * Новые узлы, созданные JS после переключения, тоже переводятся.
   */
  function apply(root) {
    root = root || document.body;
    document.documentElement.lang = lang === 'en' ? 'en' : 'ru';
    if (root.nodeType === 3) {
      if (lang === 'en') {
        if (textOriginals.has(root)) {
          var trAgain = translateRaw(textOriginals.get(root));
          if (trAgain !== null) root.nodeValue = trAgain;
        } else {
          var tr = translateRaw(root.nodeValue);
          if (tr !== null) { textOriginals.set(root, root.nodeValue); root.nodeValue = tr; }
        }
      } else {
        var o = textOriginals.get(root);
        if (o !== undefined) root.nodeValue = o;
      }
      return;
    }
    if (root.nodeType === 1 || root.nodeType === 9 || root.nodeType === 11) {
      applyTextNodes(root);
      applyAttributes(root);
    }
  }

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'ru';
  }

  function t(ru, en) {
    if (lang !== 'en') return ru;
    if (en !== undefined) return en;
    var hit = translateCore(normalize(ru));
    return hit === null ? ru : hit;
  }

  function translateText(ru) {
    if (lang !== 'en') return ru;
    var hit = translateCore(normalize(ru));
    return hit === null ? ru : hit;
  }

  window.PULT_I18N = {
    dict: dict,
    apply: apply,
    setLang: setLang,
    getLang: function () { return lang; },
    t: t,
    tr: translateText
  };
})();
