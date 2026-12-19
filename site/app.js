(() => {
  "use strict";

  const RAW_BASE = "https://raw.githubusercontent.com/blinoed-UWU/vibecord/main";
  const RELEASE_DL_BASE = "https://github.com/blinoed-UWU/vibecord/releases/latest/download";
  const MIN_VERSION = [2, 1, 0];

  /** @type {Array<{
   *   id: string,
   *   chipLabel?: string,
   *   name: string,
   *   category: "ai" | "dev" | "vibe",
   *   isNew?: boolean,
   *   activityHeader: string,
   *   activityPrefix: string,
   *   appName: string,
   *   cover: string,
   *   largeText: string,
   *   badge: string,
   *   smallText: string,
   *   details: string,
   *   state: string,
   *   party?: string
   * }>} */
  const BUILTIN_PRESETS = [
    // ==================== ИИ и лимиты (7) ====================
    {
      id: "limit_bug",
      chipLabel: "Жук-лимитоед",
      name: "Жук-лимитоед",
      category: "ai",
      isNew: true,
      activityPrefix: "Играет в",
      appName: "Google AI Studio (Gemini)",
      activityHeader: "Играет в Google AI Studio (Gemini)",
      cover: "limit_bug.png",
      largeText: "Квота на исходе: 3%",
      badge: "badge_quota.png",
      smallText: "Жук-лимитоед рядом",
      details: "Молю жука-лимитоеда не съедать мои лимиты",
      state: "Осталось 3% квоты до ресета, дышу через раз и пишу промпт одним словом",
    },
    {
      id: "vibecode",
      chipLabel: "ChatGPT",
      name: "Вайбкожу (ChatGPT)",
      category: "ai",
      activityPrefix: "Играет в",
      appName: "ChatGPT",
      activityHeader: "Играет в ChatGPT",
      cover: "vibecode.png",
      largeText: "Senior ChatGPT Prompt Architect",
      badge: "badge_fire.png",
      smallText: "Ctrl+C -> Ctrl+V -> Прод",
      details: "Вайбкожу",
      state: "Занимаюсь максимально тяжелой деятельностью по написанию «сделай красиво» в чат гпт",
    },
    {
      id: "gemini_vibe",
      chipLabel: "Gemini",
      name: "Вайбкожу (Gemini)",
      category: "ai",
      activityPrefix: "Играет в",
      appName: "Google AI Studio (Gemini)",
      activityHeader: "Играет в Google AI Studio (Gemini)",
      cover: "gemini.png",
      largeText: "Контекст: 2 000 000 токенов",
      badge: "badge_ai.png",
      smallText: "Google Gemini",
      details: "Вайбкожу в Gemini",
      state: "Залил весь проект на 2 миллиона токенов в контекст и пишу «сделай чтобы работало»",
    },
    {
      id: "claude_vibe",
      chipLabel: "Claude",
      name: "Вайбкожу (Claude)",
      category: "ai",
      activityPrefix: "Играет в",
      appName: "Claude Presence",
      activityHeader: "Играет в Claude Presence",
      cover: "claude.png",
      largeText: "Zero-Shot Full Rewrite",
      badge: "badge_coffee.png",
      smallText: "Anthropic Claude",
      details: "Вайбкожу в Claude",
      state: "Убеждаю Клода переписать весь проект с нуля за один промпт без единого бага",
    },
    {
      id: "antigravity_swarm",
      chipLabel: "Рой в душе",
      name: "Рой агентов (я в душ)",
      category: "ai",
      isNew: true,
      activityPrefix: "Играет в",
      appName: "Google AI Studio (Gemini)",
      activityHeader: "Играет в Google AI Studio (Gemini)",
      cover: "swarm_agents.png",
      largeText: "5 агентов в рое · Я в душе",
      badge: "badge_ai.png",
      smallText: "Multi-Agent Swarm",
      details: "Запустил /swarm и ушел в душ",
      state: "Пять нейросетей спорят об архитектуре, пока я мою голову",
      party: "(5 из 5)",
    },
    {
      id: "token_millionaire",
      name: "Сжигаю токены",
      category: "ai",
      isNew: true,
      activityPrefix: "Играет в",
      appName: "Claude Presence",
      activityHeader: "Играет в Claude Presence",
      cover: "tokens_burn.png",
      largeText: "Токены горят синим пламенем",
      badge: "badge_fire.png",
      smallText: "2 000 000 токенов",
      details: "Контекст 2M токенов — полет дорогой",
      state: "Скинул нейросети один лог ошибки размером с «Войну и мир»",
    },
    {
      id: "cursor_tab",
      name: "Нажимаю Tab на скорости света",
      category: "ai",
      activityPrefix: "Играет в",
      appName: "Visual Studio Code",
      activityHeader: "Играет в Visual Studio Code",
      cover: "cursor_tab.png",
      largeText: "Tab -> Enter -> Прод",
      badge: "badge_ai.png",
      smallText: "AI Autocomplete",
      details: "Нажимаю Tab в ИИ-редакторе",
      state: "Не читал ни строчки кода, но автодополнение выглядит слишком умно",
    },

    // ==================== Разработка (9) ====================
    {
      id: "friday_deploy",
      chipLabel: "Деплой в пятницу",
      name: "Деплой в пятницу 23:59",
      category: "dev",
      activityPrefix: "Соревнуется в",
      appName: "GitHub",
      activityHeader: "Соревнуется в GitHub",
      cover: "deploy.png",
      largeText: "Сервер горит, зато красиво",
      badge: "badge_fire.png",
      smallText: "Прод в огне",
      details: "Деплою в прод в пятницу 23:59",
      state: "Тесты для слабых, бэкапы для трусов — полет нормальный",
    },
    {
      id: "prod_works_dont_touch",
      name: "Работает — не трогай",
      category: "dev",
      isNew: true,
      activityPrefix: "Играет в",
      appName: "Visual Studio Code",
      activityHeader: "Играет в Visual Studio Code",
      cover: "duct_tape.png",
      largeText: "Костыль 2019",
      badge: "badge_skull.png",
      smallText: "Не дышать",
      details: "Код держится на костыле 2019 года",
      state: "Удалил один комментарий — упала авторизация, вернул обратно",
    },
    {
      id: "git_blame_me",
      name: "Сделал git blame — это я",
      category: "dev",
      isNew: true,
      activityPrefix: "Играет в",
      appName: "GitHub",
      activityHeader: "Играет в GitHub",
      cover: "git_blame.png",
      largeText: "Author: You",
      badge: "badge_skull.png",
      smallText: "git blame",
      details: "Ищу кто написал этот ужасный код",
      state: "Открыл git blame, увидел свой ник месяц назад и молча закрыл IDE",
    },
    {
      id: "stackoverflow_copy",
      name: "Сеньор Копипастер",
      category: "dev",
      isNew: true,
      activityPrefix: "Играет в",
      appName: "Stack Overflow",
      activityHeader: "Играет в Stack Overflow",
      cover: "copypaste.png",
      largeText: "Ctrl+C -> Ctrl+V",
      badge: "badge_fire.png",
      smallText: "Тесты зеленые",
      details: "Интегрирую ответы со Stack Overflow",
      state: "Не понимаю почему это работает, но тесты зеленые — пушу в прод",
    },
    {
      id: "bugfix",
      name: "Чинил 1 баг — создал 14",
      category: "dev",
      activityPrefix: "Играет в",
      appName: "Claude Presence",
      activityHeader: "Играет в Claude Presence",
      cover: "bugfix.png",
      largeText: "Компилируется — значит работает",
      badge: "badge_skull.png",
      smallText: "git push --force",
      details: "Чинил 1 баг — создал 14 новых",
      state: "Пишу нейросети «не работает, переделай без ошибок пж» уже 4-й час",
    },
    {
      id: "senior_architect",
      name: "Думаю над архитектурой",
      category: "dev",
      activityPrefix: "Играет в",
      appName: "Visual Studio Code",
      activityHeader: "Играет в Visual Studio Code",
      cover: "architect.png",
      largeText: "Умный вид: 100%",
      badge: "badge_coffee.png",
      smallText: "Перерыв на кофе",
      details: "Думаю над архитектурой",
      state: "Открыл IDE, подвигал вкладки туда-сюда, устал, пошел за чаем",
    },
    {
      id: "compiling_rust",
      name: "Компилирую Rust",
      category: "dev",
      activityPrefix: "Играет в",
      appName: "GitHub",
      activityHeader: "Играет в GitHub",
      cover: "rust_build.png",
      largeText: "Compiling 412 crates...",
      badge: "badge_coffee.png",
      smallText: "Borrow Checker",
      details: "Жду cargo build --release",
      state: "Компилятор ругается на borrow checker, а я пью чай с видом сеньора",
    },
    {
      id: "meeting_survive",
      name: "На созвоне (микро выкл)",
      category: "dev",
      activityPrefix: "Слушает",
      appName: "PreMiD",
      activityHeader: "Слушает PreMiD",
      cover: "meeting.png",
      largeText: "Микрофон выключен · Камера выкл",
      badge: "badge_moon.png",
      smallText: "Режим созвона",
      details: "На важном созвоне (без камеры)",
      state: "Киваю с умным видом и раз в 20 минут говорю «да, звучит логично»",
      party: "(1 из 12)",
    },
    {
      id: "exit_vim",
      name: "Гуглю как выйти из Vim",
      category: "dev",
      activityPrefix: "Слушает",
      appName: "Stack Overflow",
      activityHeader: "Слушает Stack Overflow",
      cover: "vim.png",
      largeText: ":q! не помогает",
      badge: "badge_skull.png",
      smallText: "Застрял в Vim",
      details: "Ищу тред 2011 года без ответа",
      state: "Кто ты, DenverCoder9, и что ты все-таки увидел?!",
    },

    // ==================== Вайб и чилл (6) ====================
    {
      id: "night_lofi",
      chipLabel: "Ночной Lo-Fi",
      name: "Ночной кодинг под Lo-Fi",
      category: "vibe",
      activityPrefix: "Слушает",
      appName: "PreMiD",
      activityHeader: "Слушает PreMiD",
      cover: "lofi.png",
      largeText: "Lo-Fi Beats to Refactor To",
      badge: "badge_moon.png",
      smallText: "Ночная смена",
      details: "Ночной поток · 03:17",
      state: "Темная тема, дождь за окном и кофе, который уже давно остыл",
    },
    {
      id: "shower_debugger",
      name: "Дебажу в душе",
      category: "vibe",
      isNew: true,
      activityPrefix: "Смотрит",
      appName: "PreMiD",
      activityHeader: "Смотрит PreMiD",
      cover: "shower_debug.png",
      largeText: "Эврика под водой",
      badge: "badge_moon.png",
      smallText: "Баг найден",
      details: "Генерирую архитектуру в душе",
      state: "За 5 минут под водой нашел баг, который искал весь день за монитором",
    },
    {
      id: "afk_tea_ceremony",
      name: "Ушел заваривать чай",
      category: "vibe",
      isNew: true,
      activityPrefix: "Смотрит",
      appName: "PreMiD",
      activityHeader: "Смотрит PreMiD",
      cover: "tea_afk.png",
      largeText: "5 мин -> 2 часа",
      badge: "badge_coffee.png",
      smallText: "Чайная пауза",
      details: "Стратегический перерыв на чай",
      state: "Вернусь через 5 минут (на самом деле через два часа)",
    },
    {
      id: "deep_chill",
      name: "В глубоком потоке (сплю)",
      category: "vibe",
      activityPrefix: "Смотрит",
      appName: "PreMiD",
      activityHeader: "Смотрит PreMiD",
      cover: "chill.png",
      largeText: "Режим энергосбережения",
      badge: "badge_moon.png",
      smallText: "Не беспокоить",
      details: "В глубоком потоке (сплю)",
      state: "Не пинговать без мемов и предложений о повышении",
    },
    {
      id: "linux_rice",
      name: "Райсю Linux (сломал конфиг)",
      category: "vibe",
      activityPrefix: "Играет в",
      appName: "GitHub",
      activityHeader: "Играет в GitHub",
      cover: "linux_rice.png",
      largeText: "i use arch btw",
      badge: "badge_linux.png",
      smallText: "Linux Rice",
      details: "Райсю Arch / CachyOS",
      state: "Хотел поменять шрифт на 1 пиксель — случайно пересобрал ядро",
    },
    {
      id: "ranked_tilt",
      name: "Последняя катка до победы",
      category: "vibe",
      activityPrefix: "Соревнуется в",
      appName: "PreMiD",
      activityHeader: "Соревнуется в PreMiD",
      cover: "gaming.png",
      largeText: "Точно последняя",
      badge: "badge_fire.png",
      smallText: "Рейтинг горит",
      details: "Последняя катка перед сном",
      state: "Сказал «до одной победы» в 22:00 — на часах уже 04:40",
      party: "(1 из 5)",
    },
  ];

  // 60 witty Russian status phrases synced 1:1 with VibeCord v2.1 Phrase Bank (src/phrases.ts)
  const PHRASE_BANK = [
    // Лимиты и нейросети (15)
    {
      details: "Молю жука-лимитоеда не съедать мои лимиты",
      state: "Осталось 3% квоты до ресета, дышу через раз и пишу промпт одним словом",
    },
    {
      details: "Кормлю жука-лимитоеда короткими промптами",
      state: "Удалил все пробелы и вежливые слова, чтобы сэкономить 12 токенов",
    },
    {
      details: "Жду ресета лимитов как зарплату",
      state: "Смотрю на таймер обновления квоты и боюсь отправлять даже «ок»",
    },
    {
      details: "Пытаюсь уместить ТЗ в 4 слова ради экономии квоты",
      state: "Написал «почини все пж срочно» — надеюсь, нейросеть умеет читать мысли",
    },
    {
      details: "Скармливаю 50 файлов и молюсь чтобы хватило окна",
      state: "Контекст трещит по швам, жук-лимитоед уже потирает лапки",
    },
    {
      details: "Торгуюсь с жуком-лимитоедом за последний запрос",
      state: "Пообещал больше не скидывать логи сборки на десять тысяч строк",
    },
    {
      details: "Выжал контекстное окно до сухой корки",
      state: "Нейросеть забыла начало диалога, а я забыл зачем вообще открыл проект",
    },
    {
      details: "Экономлю токены на знаках препинания",
      state: "Когда квота на донышке — каждое «спасибо» в чате стоит слишком дорого",
    },
    {
      details: "Лимит закончился на середине функции",
      state: "Дописываю оставшиеся 40 строк руками, вспоминаю синтаксис по памяти",
    },
    {
      details: "Прячу токены от жука-лимитоеда",
      state: "Сжал промпт так плотно, что теперь сам не понимаю, что хотел сделать",
    },
    {
      details: "Считаю токены в уме перед отправкой",
      state: "Еще один большой стектрейс — и пойду писать код по старинке сам",
    },
    {
      details: "Нейросеть ушла думать и съела полквоты",
      state: "Три минуты смотрю на индикатор размышлений и надеюсь на гениальный патч",
    },
    {
      details: "Переключился на легкую модель ради выживания",
      state: "Жук-лимитоед оставил крохи квоты, растягиваю до полуночи",
    },
    {
      details: "Скинул один JSON — минус треть дневного лимита",
      state: "Кто знал, что в package-lock.json столько вкусных для жука токенов",
    },
    {
      details: "Ресет лимитов через 7 минут",
      state: "Заварил чай, размял пальцы и приготовил промпт на три экрана",
    },
    // Вайбкодинг (15)
    {
      details: "Пишу «сделай красиво и без багов» — жду магию",
      state: "Пока нейросеть верстает интерфейс, я выбираю оттенок фиолетового",
    },
    {
      details: "Запустил /swarm и пошел в душ",
      state: "Пять агентов спорят об архитектуре, а я просто проверяю уведомления",
    },
    {
      details: "Код написал ИИ, а горжусь как своим",
      state: "Главное — вовремя нажать «Принять все» с лицом ведущего инженера",
    },
    {
      details: "Архитектор промптов 80-го уровня",
      state: "Три часа подбирал идеальную формулировку для задачи на пять минут",
    },
    {
      details: "Если скомпилировалось с первого раза — значит где-то подвох",
      state: "Подозрительно зеленая сборка, на всякий случай пересобрал еще дважды",
    },
    {
      details: "Вайбкожу со скоростью нажатия Tab",
      state: "Код летит быстрее, чем я успеваю прочитать названия переменных",
    },
    {
      details: "Объясняю нейросети, что она не права",
      state: "Она вежливо согласилась и сгенерировала ровно тот же баг другим способом",
    },
    {
      details: "Рефакторю проект силой убеждения",
      state: "Написал в промпте «представь, что ты сеньор с 20 годами опыта»",
    },
    {
      details: "Не открывал документацию с прошлого года",
      state: "Зачем читать мануалы, если можно пять раз переспросить в чате",
    },
    {
      details: "Промпт длиннее, чем итоговый код",
      state: "Написал эссе на полторы страницы ради одной регулярки на 18 символов",
    },
    {
      details: "Делегировал рутину кремниевому коллеге",
      state: "Оставил себе самую сложную часть работы — придумывать названия кнопкам",
    },
    {
      details: "Вайб-ревью прошло успешно",
      state: "Код выглядит аккуратно, отступы ровные — значит можно мержить",
    },
    {
      details: "Спорю с автодополнением за стиль кода",
      state: "Редактор хочет функциональщину, а я хочу чтобы просто заработало",
    },
    {
      details: "Пишу пет-проект за один вечер",
      state: "Осталось только прикрутить авторизацию, платежи и переписать половину",
    },
    {
      details: "Уговариваю ИИ не удалять половину файла",
      state: "Попросил поправить одну опечатку — получил полный редизайн архитектуры",
    },
    // Боли продакшена (15)
    {
      details: "Починил баг удалением теста",
      state: "Пайплайн зеленый, совесть почти чистая, тикет переведен в Готово",
    },
    {
      details: "Пятница 23:55 — лучшее время для релиза",
      state: "Что может пойти не так, если поменять всего одну строчку в конфиге",
    },
    {
      details: "Работает на моей машине — закрываю тикет",
      state: "Предложил отправить заказчику мой ноутбук в докер-контейнере",
    },
    {
      details: "Читаю свой код недельной давности как древние руны",
      state: "Оставил комментарий «потом перепишу нормально» в 2023 году",
    },
    {
      details: "Поменял цвет кнопки — упала база данных",
      state: "Никто не знает, как CSS связан с миграциями, но трогать страшно",
    },
    {
      details: "Добавил костыль поверх старого костыля",
      state: "Теперь конструкция устойчивая, главное не дышать рядом с этим модулем",
    },
    {
      details: "Ищу автора бага через git blame",
      state: "Нашел коммит трехмесячной давности со своим именем и тихо закрыл окно",
    },
    {
      details: "Дебажу через вывод в консоль",
      state: "Расставил «ТУТ 1», «ТУТ 2» и «СЮДА НЕ ДОЙДЕТ» — дошло именно туда",
    },
    {
      details: "Обновил одну зависимость — сломалось семнадцать",
      state: "Откатываю lock-файл назад и делаю вид, что ничего не трогал",
    },
    {
      details: "Срочный хотфикс прямо в main",
      state: "Ревью проведем постфактум, сейчас главное потушить уведомления",
    },
    {
      details: "Оптимизировал запрос с 4 секунд до 3.9",
      state: "Потратил два дня, зато график в отчете выглядит солидно",
    },
    {
      details: "Временное решение живет третий год",
      state: "Нет ничего более вечного, чем переменная с названием tempFix2",
    },
    {
      details: "Локально все летает, на стейджинге тишина",
      state: "Забыл добавить одну переменную окружения и час искал проблему в сети",
    },
    {
      details: "Переименовываю переменные ради красоты",
      state: "Функционал тот же, но теперь дифф на 84 файла и выглядит внушительно",
    },
    {
      details: "Прод стоит, и я его не трогаю",
      state: "Лучший коммит пятницы — тот, который отложили до понедельника",
    },
    // Чилл и быт (15)
    {
      details: "Генерирую гениальные идеи в душе",
      state: "Под горячей водой архитектура идеальная, осталось не забыть до стола",
    },
    {
      details: "Пью третий чай, к коду еще не прикасался",
      state: "Мысленно уже собрал половину релиза, осталось открыть редактор",
    },
    {
      details: "В режиме энергосбережения — пинговать только мемами",
      state: "По рабочим вопросам отвечу после кофе, по смешным — мгновенно",
    },
    {
      details: "Смотрю на прогресс-бар сборки как на камин",
      state: "Компиляция идет четыре минуты — законный повод размяться и отдохнуть",
    },
    {
      details: "Ночной поток под шум дождя и Lo-Fi",
      state: "В три часа ночи любой пет-проект кажется будущим единорогом",
    },
    {
      details: "Настраиваю шрифты вместо рабочей задачи",
      state: "Подобрал идеальную тему терминала, теперь работать почти не хочется",
    },
    {
      details: "Стратегическая пауза на перекус",
      state: "Отошел на пять минут к холодильнику, вернулся с новыми планами на жизнь",
    },
    {
      details: "Слушаю созвон в режиме радио",
      state: "Микрофон выключен, камера закрыта, фраза «звучит логично» наготове",
    },
    {
      details: "Разбираю 47 открытых вкладок в браузере",
      state: "Закрыл три вкладки, случайно открыл восемь новых — прогресс налицо",
    },
    {
      details: "Глубокий фокус без уведомлений",
      state: "Телефон на беззвучном, в наушниках плейлист для концентрации",
    },
    {
      details: "Проветриваю голову после долгого дебага",
      state: "Иногда лучший способ найти ошибку — просто отойти от монитора",
    },
    {
      details: "Тестирую диван на отказоустойчивость",
      state: "Горизонтальное масштабирование отдыха прошло без единого сбоя",
    },
    {
      details: "Жду пока остынет свежезаваренный чай",
      state: "Самые опасные баги случаются, когда торопишься с первым глотком",
    },
    {
      details: "Читаю чужие споры в тредах вместо кода",
      state: "Двадцать минут изучаю, какой фреймворк устарел на этой неделе",
    },
    {
      details: "Закончил задачу и просто любуюсь результатом",
      state: "Редкий момент тишины, когда все собралось, работает и ничего не горит",
    },
  ];

  const CATEGORY_LABELS = {
    ai: "ИИ и лимиты",
    dev: "Разработка",
    vibe: "Вайб и чилл",
  };

  const OS_CONFIG = {
    linux: {
      ctaLabel: "Скачать для Linux",
      downloadUrl: `${RELEASE_DL_BASE}/vibecord-linux-x86_64`,
    },
    windows: {
      ctaLabel: "Скачать для Windows",
      downloadUrl: `${RELEASE_DL_BASE}/vibecord-windows-x86_64.exe`,
    },
    macos: {
      ctaLabel: "Скачать для macOS",
      downloadUrl: `${RELEASE_DL_BASE}/vibecord-macos-aarch64.app.tar.gz`,
    },
  };

  const announcer = document.getElementById("live-announcer");
  function announce(message) {
    if (!announcer) return;
    announcer.textContent = "";
    window.setTimeout(() => {
      announcer.textContent = message;
    }, 20);
  }

  function makeFallbackSvgDataUri(label) {
    const safe = String(label || "VC").slice(0, 12).replace(/[<>&"']/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" rx="36" fill="#181B22" stroke="#5865F2" stroke-width="6"/><circle cx="196" cy="60" r="14" fill="#23A55A"/><text x="128" y="138" text-anchor="middle" fill="#F2F4F8" font-family="sans-serif" font-weight="700" font-size="30">${safe}</text></svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  /**
   * Multi-stage fallback for preset covers & badges:
   * 0: ./presets/<file> (GitHub Pages artifact & staged /tmp preview)
   * 1: ../assets/presets/<file> (direct repo site/ preview)
   * 2: https://raw.githubusercontent.com/blinoed-UWU/vibecord/main/assets/presets/<file>
   * 3: crisp inline SVG fallback
   */
  function wirePresetImage(imgEl, filename, fallbackLabel) {
    if (!imgEl || !filename) return;
    imgEl.dataset.fallbackStep = "0";
    imgEl.dataset.presetFile = filename;
    imgEl.onerror = () => {
      const step = Number(imgEl.dataset.fallbackStep || "0");
      const currentFile = imgEl.dataset.presetFile || filename;
      if (step === 0) {
        imgEl.dataset.fallbackStep = "1";
        imgEl.src = `../assets/presets/${currentFile}`;
      } else if (step === 1) {
        imgEl.dataset.fallbackStep = "2";
        imgEl.src = `${RAW_BASE}/assets/presets/${currentFile}`;
      } else if (step === 2) {
        imgEl.dataset.fallbackStep = "3";
        imgEl.src = makeFallbackSvgDataUri(fallbackLabel || "VibeCord");
      }
    };
    imgEl.src = `./presets/${filename}`;
  }

  // Multi-stage fallback for App Studio screenshot
  const studioImg = document.getElementById("studio-screenshot-img");
  if (studioImg) {
    studioImg.dataset.fallbackStep = "0";
    studioImg.onerror = () => {
      const step = Number(studioImg.dataset.fallbackStep || "0");
      if (step === 0) {
        studioImg.dataset.fallbackStep = "1";
        studioImg.src = "../docs/screenshot.png";
      } else if (step === 1) {
        studioImg.dataset.fallbackStep = "2";
        studioImg.src = `${RAW_BASE}/docs/screenshot.png`;
      }
    };
  }

  // ==================== Interactive Discord Simulator ====================
  let activePreset = BUILTIN_PRESETS[0];
  let elapsedSeconds = 14 * 60 + 22; // Starts at 00:14:22

  const simLargeImg = document.getElementById("sim-large-img");
  const simSmallImg = document.getElementById("sim-small-img");
  const simActivityHeader = document.getElementById("sim-activity-header");
  const simMemberSubtitle = document.getElementById("sim-member-subtitle");
  const simCardDetails = document.getElementById("sim-card-details");
  const simCardState = document.getElementById("sim-card-state");
  const simCardParty = document.getElementById("sim-card-party");
  const simTimer = document.getElementById("sim-timer");
  const simResetTimerBtn = document.getElementById("sim-reset-timer");
  const simInputDetails = document.getElementById("sim-input-details");
  const simInputState = document.getElementById("sim-input-state");
  const simRandomPhraseBtn = document.getElementById("sim-random-phrase");
  const heroChipsContainer = document.getElementById("hero-preset-chips");

  function formatHms(totalSec) {
    const safe = Math.max(0, Math.floor(totalSec));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    return [hrs, mins, secs].map((n) => String(n).padStart(2, "0")).join(":");
  }

  function renderTimer() {
    if (simTimer) {
      simTimer.textContent = `${formatHms(elapsedSeconds)} прошло`;
    }
  }

  function syncCardTextFromInputs() {
    const detailsVal = (simInputDetails?.value || "").trim();
    const stateVal = (simInputState?.value || "").trim();

    if (simCardDetails) {
      simCardDetails.textContent = detailsVal || activePreset.appName;
    }
    if (simCardState) {
      simCardState.textContent = stateVal;
    }
    if (simMemberSubtitle) {
      const target = detailsVal || activePreset.appName;
      simMemberSubtitle.textContent = `${activePreset.activityPrefix} ${target}`;
    }
  }

  function updateChipActiveStates(presetId) {
    if (!heroChipsContainer) return;
    const buttons = heroChipsContainer.querySelectorAll("[data-chip-id]");
    buttons.forEach((btn) => {
      const isMatch = btn.getAttribute("data-chip-id") === presetId;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
    });
  }

  function applyPresetToSimulator(presetId, shouldAnnounce = true) {
    const found = BUILTIN_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    activePreset = found;

    if (simActivityHeader) {
      simActivityHeader.textContent = found.activityHeader;
    }
    if (simLargeImg) {
      simLargeImg.alt = `Обложка статуса: ${found.name}`;
      simLargeImg.title = found.largeText;
      wirePresetImage(simLargeImg, found.cover, found.name);
    }
    if (simSmallImg) {
      simSmallImg.alt = `Значок: ${found.smallText}`;
      simSmallImg.title = found.smallText;
      wirePresetImage(simSmallImg, found.badge, "VC");
    }

    if (simInputDetails) {
      simInputDetails.value = found.details;
    }
    if (simInputState) {
      simInputState.value = found.state;
    }

    if (simCardParty) {
      if (found.party) {
        simCardParty.textContent = found.party;
        simCardParty.hidden = false;
      } else {
        simCardParty.textContent = "";
        simCardParty.hidden = true;
      }
    }

    syncCardTextFromInputs();
    updateChipActiveStates(found.id);

    if (shouldAnnounce) {
      announce(`Выбран пресет «${found.name}»`);
    }
  }

  // Initialize hero simulator images & chip clicks
  applyPresetToSimulator("limit_bug", false);

  if (heroChipsContainer) {
    heroChipsContainer.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-chip-id]");
      if (!btn) return;
      const chipId = btn.getAttribute("data-chip-id");
      if (chipId) {
        applyPresetToSimulator(chipId, true);
      }
    });
  }

  simInputDetails?.addEventListener("input", syncCardTextFromInputs);
  simInputState?.addEventListener("input", syncCardTextFromInputs);

  simResetTimerBtn?.addEventListener("click", () => {
    elapsedSeconds = 0;
    renderTimer();
    announce("Таймер активности сброшен до нуля");
  });

  simRandomPhraseBtn?.addEventListener("click", () => {
    const currentDetails = (simInputDetails?.value || "").trim();
    const candidates = PHRASE_BANK.filter((item) => item.details !== currentDetails);
    const pool = candidates.length > 0 ? candidates : PHRASE_BANK;
    const picked = pool[Math.floor(Math.random() * pool.length)];

    if (simInputDetails) simInputDetails.value = picked.details;
    if (simInputState) simInputState.value = picked.state;
    syncCardTextFromInputs();
    announce(`Случайная фраза: ${picked.details}`);
  });

  window.setInterval(() => {
    elapsedSeconds += 1;
    renderTimer();
  }, 1000);

  // ==================== Filterable Gallery of All 22 Presets ====================
  const presetsGrid = document.getElementById("presets-grid");
  const categoryTabs = Array.from(document.querySelectorAll(".cat-tab[data-category]"));

  function renderPresetsGallery(categoryFilter) {
    if (!presetsGrid) return;
    const list =
      categoryFilter === "all"
        ? BUILTIN_PRESETS
        : BUILTIN_PRESETS.filter((item) => item.category === categoryFilter);

    presetsGrid.innerHTML = "";
    const fragment = document.createDocumentFragment();

    list.forEach((preset) => {
      const card = document.createElement("article");
      card.className = `preset-card${preset.id === "limit_bug" ? " is-featured" : ""}`;

      const top = document.createElement("div");
      top.className = "preset-card-top";

      const thumbWrap = document.createElement("div");
      thumbWrap.className = "preset-thumb-wrap";

      const coverImg = document.createElement("img");
      coverImg.className = "preset-thumb";
      coverImg.width = 66;
      coverImg.height = 66;
      coverImg.decoding = "async";
      coverImg.alt = `Иллюстрация пресета «${preset.name}»`;
      wirePresetImage(coverImg, preset.cover, preset.name);

      const badgeImg = document.createElement("img");
      badgeImg.className = "preset-badge-img";
      badgeImg.width = 24;
      badgeImg.height = 24;
      badgeImg.decoding = "async";
      badgeImg.alt = "";
      badgeImg.setAttribute("aria-hidden", "true");
      wirePresetImage(badgeImg, preset.badge, "VC");

      thumbWrap.append(coverImg, badgeImg);

      const meta = document.createElement("div");
      meta.className = "preset-meta";

      const tagRow = document.createElement("div");
      tagRow.className = "preset-tag-row";

      const catPill = document.createElement("span");
      catPill.className = "preset-cat-pill";
      catPill.textContent = CATEGORY_LABELS[preset.category] || preset.category;
      tagRow.appendChild(catPill);

      if (preset.isNew) {
        const newPill = document.createElement("span");
        newPill.className = "preset-new-pill";
        newPill.textContent = "v2.1";
        tagRow.appendChild(newPill);
      }

      const title = document.createElement("h3");
      title.className = "preset-name";
      title.textContent = preset.name;

      const detailsLine = document.createElement("p");
      detailsLine.className = "preset-details";
      detailsLine.textContent = preset.details;

      meta.append(tagRow, title, detailsLine);
      top.append(thumbWrap, meta);

      const quote = document.createElement("p");
      quote.className = "preset-quote";
      quote.textContent = `«${preset.state}»`;

      const tryBtn = document.createElement("button");
      tryBtn.type = "button";
      tryBtn.className = "preset-try-btn";
      tryBtn.textContent = "Примерить в карточке";
      tryBtn.setAttribute("aria-label", `Примерить пресет «${preset.name}» в симуляторе Discord`);
      tryBtn.addEventListener("click", () => {
        applyPresetToSimulator(preset.id, true);
        const simEl = document.getElementById("simulator");
        simEl?.scrollIntoView({ behavior: "smooth", block: "center" });
      });

      card.append(top, quote, tryBtn);
      fragment.appendChild(card);
    });

    presetsGrid.appendChild(fragment);
  }

  function activateCategoryTab(selectedTab, moveFocus = false) {
    const cat = selectedTab.getAttribute("data-category") || "all";
    categoryTabs.forEach((tab) => {
      const active = tab === selectedTab;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.tabIndex = active ? 0 : -1;
    });
    if (presetsGrid && selectedTab.id) {
      presetsGrid.setAttribute("aria-labelledby", selectedTab.id);
    }
    renderPresetsGallery(cat);
    if (moveFocus) {
      selectedTab.focus();
    }
  }

  categoryTabs.forEach((tab, index) => {
    tab.tabIndex = index === 0 ? 0 : -1;
    tab.addEventListener("click", () => activateCategoryTab(tab, false));
    tab.addEventListener("keydown", (event) => {
      let nextIndex = null;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % categoryTabs.length;
      if (event.key === "ArrowLeft") nextIndex = (index - 1 + categoryTabs.length) % categoryTabs.length;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = categoryTabs.length - 1;
      if (nextIndex !== null) {
        event.preventDefault();
        activateCategoryTab(categoryTabs[nextIndex], true);
      }
    });
  });

  renderPresetsGallery("all");

  // ==================== Auto-Detected OS Download & Install Tabs ====================
  const primaryDownloadBtn = document.getElementById("primary-download-btn");
  const primaryDownloadLabel = document.getElementById("primary-download-label");
  const platformPills = Array.from(document.querySelectorAll("[data-os-switch]"));
  const osTabs = Array.from(document.querySelectorAll(".os-tab[data-install-tab]"));
  const osPanels = {
    linux: document.getElementById("os-panel-linux"),
    windows: document.getElementById("os-panel-windows"),
    macos: document.getElementById("os-panel-macos"),
  };

  function detectVisitorOs() {
    const uaPlatform =
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform ||
      "";
    const ua = `${uaPlatform} ${navigator.userAgent || ""}`.toLowerCase();
    if (ua.includes("win")) return "windows";
    if (ua.includes("mac") || ua.includes("darwin")) return "macos";
    return "linux";
  }

  function setActiveOs(osKey, focusInstallTab = false) {
    const key = OS_CONFIG[osKey] ? osKey : "linux";
    const cfg = OS_CONFIG[key];

    if (primaryDownloadBtn) {
      primaryDownloadBtn.setAttribute("href", cfg.downloadUrl);
    }
    if (primaryDownloadLabel) {
      primaryDownloadLabel.textContent = cfg.ctaLabel;
    }

    platformPills.forEach((pill) => {
      const active = pill.getAttribute("data-os-switch") === key;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", active ? "true" : "false");
    });

    osTabs.forEach((tab) => {
      const active = tab.getAttribute("data-install-tab") === key;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.tabIndex = active ? 0 : -1;
      if (active && focusInstallTab) {
        tab.focus();
      }
    });

    Object.entries(osPanels).forEach(([panelKey, panelEl]) => {
      if (panelEl) {
        panelEl.hidden = panelKey !== key;
      }
    });
  }

  platformPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const targetOs = pill.getAttribute("data-os-switch") || "linux";
      setActiveOs(targetOs, false);
      announce(`Выбрана платформа ${pill.textContent.trim()}`);
    });
  });

  osTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      const targetOs = tab.getAttribute("data-install-tab") || "linux";
      setActiveOs(targetOs, false);
    });
    tab.addEventListener("keydown", (event) => {
      let nextIndex = null;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % osTabs.length;
      if (event.key === "ArrowLeft") nextIndex = (index - 1 + osTabs.length) % osTabs.length;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = osTabs.length - 1;
      if (nextIndex !== null) {
        event.preventDefault();
        const nextOs = osTabs[nextIndex].getAttribute("data-install-tab") || "linux";
        setActiveOs(nextOs, true);
      }
    });
  });

  setActiveOs(detectVisitorOs(), false);

  window.requestAnimationFrame(() => {
    document.documentElement.classList.add("smooth-scroll");
  });

  // ==================== Copy-to-Clipboard Buttons ====================
  async function copyTextSafe(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }

  document.querySelectorAll(".copy-btn[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.getAttribute("data-copy-target");
      const codeEl = targetId ? document.getElementById(targetId) : null;
      if (!codeEl) return;
      const rawCommand = (codeEl.textContent || "").trim();
      try {
        await copyTextSafe(rawCommand);
        btn.textContent = "Скопировано!";
        btn.classList.add("is-copied");
        announce("Команда установки скопирована в буфер обмена");
        window.setTimeout(() => {
          btn.textContent = "Скопировать";
          btn.classList.remove("is-copied");
        }, 2200);
      } catch {
        btn.textContent = "Ошибка копирования";
      }
    });
  });

  // ==================== Live GitHub Release Version Badge ====================
  function parseSemver(tag) {
    const match = String(tag || "").trim().replace(/^v/i, "").match(/^(\d+)\.(\d+)\.(\d+)/);
    if (!match) return null;
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }

  function isAtLeastMinVersion(ver) {
    for (let i = 0; i < 3; i += 1) {
      if (ver[i] > MIN_VERSION[i]) return true;
      if (ver[i] < MIN_VERSION[i]) return false;
    }
    return true;
  }

  async function refreshLatestReleaseBadge() {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch("https://api.github.com/repos/blinoed-UWU/vibecord/releases/latest", {
        headers: { Accept: "application/vnd.github+json" },
        signal: controller.signal,
      });
      if (!res.ok) return;
      const data = await res.json();
      const rawTag = typeof data.tag_name === "string" ? data.tag_name.trim() : "";
      const parsed = parseSemver(rawTag);
      if (!parsed || !isAtLeastMinVersion(parsed)) return;

      const formatted = rawTag.startsWith("v") ? rawTag : `v${rawTag}`;
      const navBadge = document.getElementById("live-version-badge");
      const heroVer = document.getElementById("hero-version-text");
      if (navBadge) navBadge.textContent = formatted;
      if (heroVer) heroVer.textContent = formatted;
    } catch {
      // Graceful static fallback to v2.1.0 when offline or rate-limited
    } finally {
      window.clearTimeout(timer);
    }
  }

  if (
    window.location.hostname !== "127.0.0.1" &&
    window.location.hostname !== "localhost"
  ) {
    window.setTimeout(() => {
      void refreshLatestReleaseBadge();
    }, 600);
  }
})();
