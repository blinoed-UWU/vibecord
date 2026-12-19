<div align="center">

<img src="src-tauri/icons/128x128.png" alt="VibeCord" width="96" height="96" />

# VibeCord

**Кроссплатформенная студия для Discord Rich Presence — 22 встроенных пресета + копилка на 56+ фраз, свои картинки и GIF с ПК в 1 клик, автосмена статусов, системный трей и автообновление.**

### 🌐 Официальный сайт и живой симулятор: [https://blinoed-uwu.github.io/vibecord/](https://blinoed-uwu.github.io/vibecord/)

[![Official Website](https://img.shields.io/badge/%F0%9F%8C%90_%D0%9E%D1%84%D0%B8%D1%86%D0%B8%D0%B0%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9_%D1%81%D0%B0%D0%B9%D1%82-blinoed--uwu.github.io%2Fvibecord-5865F2?style=flat-square)](https://blinoed-uwu.github.io/vibecord/)
[![Latest Release](https://img.shields.io/github/v/release/blinoed-UWU/vibecord?style=flat-square&logo=github&label=Release&color=5865F2)](https://github.com/blinoed-UWU/vibecord/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/blinoed-UWU/vibecord/ci.yml?branch=main&style=flat-square&logo=githubactions&label=CI)](https://github.com/blinoed-UWU/vibecord/actions/workflows/ci.yml)
[![Deploy Website](https://img.shields.io/github/actions/workflow/status/blinoed-UWU/vibecord/pages.yml?branch=main&style=flat-square&logo=githubactions&label=Pages)](https://github.com/blinoed-UWU/vibecord/actions/workflows/pages.yml)
[![Release Workflow](https://img.shields.io/github/actions/workflow/status/blinoed-UWU/vibecord/release.yml?style=flat-square&logo=githubactions&label=Release%20CI)](https://github.com/blinoed-UWU/vibecord/actions/workflows/release.yml)
[![Platforms](https://img.shields.io/badge/Platforms-Linux%20%7C%20Windows%20%7C%20macOS-2b2d31?style=flat-square)](#установка)
[![Rust + Tauri v2](https://img.shields.io/badge/Built%20with-Rust%20%2B%20Tauri%20v2-orange?style=flat-square&logo=tauri)](https://v2.tauri.app/)
[![License: MIT](https://img.shields.io/github/license/blinoed-UWU/vibecord?style=flat-square&color=23A55A)](LICENSE)

[Официальный сайт](https://blinoed-uwu.github.io/vibecord/) · [Возможности](#возможности) · [Галерея пресетов (22)](#встроенные-пресеты) · [Установка](#установка) · [Горячие клавиши](#горячие-клавиши) · [CLI](#cli-флаги) · [FAQ](#faq-и-решение-проблем) · [Сборка](#сборка-из-исходников)

</div>

---

## Интерфейс VibeCord v2.1 Studio

![VibeCord v2.1 Studio](docs/screenshot.png)

## Возможности

- **22 встроенных пресета + копилка на 56+ фраз** — разбиты по категориям (`ИИ`, `Разработка`, `Чилл`, `Свои`), с поиском (`Ctrl+K`), избранным (`★`), переименованием, дублированием и быстрым сбросом шаблонов. Включает хиты **«Жук-лимитоед»**, **«Рой агентов (я в душ)»**, ИИ-трио (**ChatGPT**, **Gemini**, **Claude**), **Cursor Tab**, боли продакшена и ночной чилл.
- **Генератор статусов в 1 клик (`🎲 Случайная фраза`)** — встроенный банк из 56+ остроумных русских фраз с поиском и фильтрацией по темам (*Лимиты и нейросети*, *Вайбкодинг*, *Продакшен*, *Чилл*).
- **Свои картинки и GIF + загрузка с ПК в 1 клик** — вставляйте любые прямые ссылки (`PNG`, `JPG`, `WebP`, `GIF`), выбирайте из встроенной галереи (**22 обложки и 7 угловых значков**) или нажимайте **«Загрузить с ПК»** для мгновенной отправки на `catbox.moe`.
- **Живой предпросмотр карточки Discord** — отображает ваш настоящий аватар и отображаемое имя после подключения к Discord, изолированный тикающий таймер без лишних перерисовок интерфейса, счетчик группы (`5 из 5`), всплывающие подсказки и до 2 кнопок.
- **Фоновый системный трей, единый экземпляр и 0% CPU в простое** — сворачивание в трей при закрытии окна, переключение пресетов и сброс таймера из меню трея, защита от запуска дубликатов, автозапуск вместе с ОС и полностью событийный супервизор без фоновых пробуждений процессора.
- **Событийная автосмена пресетов (ротация)** — автоматическое чередование выбранных пресетов по расписанию (от 1 до 60+ минут), последовательно или в случайном режиме (`shuffle`), с мгновенным применением нового интервала.
- **Автосинхронизация (Live Auto-Apply)** — автоматическая отправка отредактированного статуса в Discord без лишних кликов и без гонок при переключении пресетов.
- **Экспорт и импорт пресетов в JSON + защита конфига** — резервное копирование пользовательских подборок и автоматическое восстановление при повреждении `state.json` (с сохранением `state.json.corrupt.bak`).
- **4 темные акцентные темы студии** — `Blurple`, `Indigo`, `Emerald` и `Ember`.
- **Живой журнал IPC-диагностики** — отображает активный путь к сокету Discord, ленту событий в реальном времени, кнопку **«Копировать диагностику»** и переподключение в один клик.
- **Автообновление в 1 клик с проверкой SHA-256** — приложение проверяет GitHub Releases через общий пул соединений, скачивает сборку под вашу ОС, сверяет контрольную сумму по `checksums.txt`, атомарно обновляет бинарный файл и перезапускается.
- **Легковесный нативный стек** — написано на **Rust + Tauri v2 + React** (~11 МБ бинарник, ~15–25 МБ ОЗУ в фоне, без тяжелого Electron).

## Оптимизации архитектуры в v2.1

- **0.00% фоновых пробуждений CPU (`Zero-Idle-Wakeup Supervisor`)**: когда трансляция статуса выключена, супервизор Discord IPC переходит в блокирующее ожидание канала вместо периодических таймерных пробуждений.
- **Мгновенная событийная ротация (`tokio::sync::Notify`)**: задача автосмены пресетов спит без поллинга в выключенном состоянии и моментально пересчитывает расписание при изменении интервала пользователем.
- **Единый пул HTTP/TLS-соединений (`OnceLock<reqwest::Client>`)**: загрузка изображений и проверка обновлений переиспользуют общие TLS-сессии и TCP keepalive вместо повторной инициализации корневых сертификатов.
- **Изоляция рендера таймера (`LiveTimerBadge` + `React.memo`)**: ежесекундный тик часов обновляет только текстовый узел времени, не затрагивая обложки, аватар и список пресетов, а асинхронное декодирование миниатюр (`decoding="async"`) сохраняет плавность прокрутки.

## Встроенные пресеты

Подборка главных встроенных пресетов v2.1 (всего в приложении **22 встроенных пресета**, **7 угловых значков** и **копилка на 56+ фраз** — примерить любой статус прямо в браузере можно на [официальном сайте](https://blinoed-uwu.github.io/vibecord/#presets)):

| Превью | Пресет | Категория | Статус в Discord |
| :---: | :--- | :---: | :--- |
| <img src="assets/presets/limit_bug.png" width="64" height="64" alt="Жук-лимитоед" /> | **Жук-лимитоед** | ИИ | *Молю жука-лимитоеда не съедать мои лимиты — Осталось 3% квоты до ресета, дышу через раз и пишу промпт одним словом* |
| <img src="assets/presets/swarm_agents.png" width="64" height="64" alt="Рой агентов (я в душ)" /> | **Рой агентов (я в душ)** | ИИ | *Запустил /swarm и ушел в душ — Пять нейросетей спорят об архитектуре, пока я мою голову (5 из 5)* |
| <img src="assets/presets/vibecode.png" width="64" height="64" alt="Вайбкожу (ChatGPT)" /> | **Вайбкожу (ChatGPT)** | ИИ | *Занимаюсь максимально тяжелой деятельностью по написанию «сделай красиво» в чат гпт* |
| <img src="assets/presets/gemini.png" width="64" height="64" alt="Вайбкожу (Gemini)" /> | **Вайбкожу (Gemini)** | ИИ | *Залил весь проект на 2 миллиона токенов в контекст и пишу «сделай чтобы работало»* |
| <img src="assets/presets/claude.png" width="64" height="64" alt="Вайбкожу (Claude)" /> | **Вайбкожу (Claude)** | ИИ | *Убеждаю Клода переписать весь проект с нуля за один промпт без единого бага* |
| <img src="assets/presets/tokens_burn.png" width="64" height="64" alt="Сжигаю токены" /> | **Сжигаю токены** | ИИ | *Контекст 2M токенов — полет дорогой. Скинул нейросети один лог ошибки размером с «Войну и мир»* |
| <img src="assets/presets/duct_tape.png" width="64" height="64" alt="Работает — не трогай" /> | **Работает — не трогай** | Разработка | *Код держится на костыле 2019 года — Удалил один комментарий — упала авторизация, вернул обратно* |
| <img src="assets/presets/deploy.png" width="64" height="64" alt="Деплой в пятницу 23:59" /> | **Деплой в пятницу 23:59** | Разработка | *Тесты для слабых, бэкапы для трусов — полет нормальный* |
| <img src="assets/presets/shower_debug.png" width="64" height="64" alt="Дебажу в душе" /> | **Дебажу в душе** | Чилл | *За 5 минут под водой нашел баг, который искал весь день за монитором* |
| <img src="assets/presets/lofi.png" width="64" height="64" alt="Ночной кодинг под Lo-Fi" /> | **Ночной кодинг под Lo-Fi** | Чилл | *Темная тема, дождь за окном и кофе, который уже давно остыл* |

<details>
<summary>Показать остальные 12 встроенных пресетов (всего 22)</summary>

| Превью | Пресет | Категория | Статус в Discord |
| :---: | :--- | :---: | :--- |
| <img src="assets/presets/cursor_tab.png" width="64" height="64" alt="Нажимаю Tab на скорости света" /> | **Нажимаю Tab на скорости света** | ИИ | *Не читал ни строчки кода, но автодополнение выглядит слишком умно* |
| <img src="assets/presets/git_blame.png" width="64" height="64" alt="Сделал git blame — это я" /> | **Сделал git blame — это я** | Разработка | *Открыл git blame, увидел свой ник месяц назад и молча закрыл IDE* |
| <img src="assets/presets/copypaste.png" width="64" height="64" alt="Сеньор Копипастер" /> | **Сеньор Копипастер** | Разработка | *Не понимаю почему это работает, но тесты зеленые — пушу в прод* |
| <img src="assets/presets/bugfix.png" width="64" height="64" alt="Чинил 1 баг — создал 14" /> | **Чинил 1 баг — создал 14** | Разработка | *Пишу нейросети «не работает, переделай без ошибок пж» уже 4-й час* |
| <img src="assets/presets/architect.png" width="64" height="64" alt="Думаю над архитектурой" /> | **Думаю над архитектурой** | Разработка | *Открыл IDE, подвигал вкладки туда-сюда, устал, пошел за чаем* |
| <img src="assets/presets/rust_build.png" width="64" height="64" alt="Компилирую Rust" /> | **Компилирую Rust** | Разработка | *Компилятор ругается на borrow checker, а я пью чай с видом сеньора* |
| <img src="assets/presets/meeting.png" width="64" height="64" alt="На созвоне (микро выкл)" /> | **На созвоне (микро выкл)** | Разработка | *Киваю с умным видом и раз в 20 минут говорю «да, звучит логично»* |
| <img src="assets/presets/vim.png" width="64" height="64" alt="Гуглю как выйти из Vim" /> | **Гуглю как выйти из Vim** | Разработка | *Кто ты, DenverCoder9, и что ты все-таки увидел?!* |
| <img src="assets/presets/tea_afk.png" width="64" height="64" alt="Ушел заваривать чай" /> | **Ушел заваривать чай** | Чилл | *Вернусь через 5 минут (на самом деле через два часа)* |
| <img src="assets/presets/chill.png" width="64" height="64" alt="В глубоком потоке (сплю)" /> | **В глубоком потоке (сплю)** | Чилл | *Не пинговать без мемов и предложений о повышении* |
| <img src="assets/presets/linux_rice.png" width="64" height="64" alt="Райсю Linux (сломал конфиг)" /> | **Райсю Linux (сломал конфиг)** | Чилл | *Хотел поменять шрифт на 1 пиксель — случайно пересобрал ядро* |
| <img src="assets/presets/gaming.png" width="64" height="64" alt="Последняя катка до победы" /> | **Последняя катка до победы** | Чилл | *Сказал «до одной победы» в 22:00 — на часах уже 04:40* |

</details>

## Установка

Все готовые сборки и файл `checksums.txt` публикуются в разделе [GitHub Releases](https://github.com/blinoed-UWU/vibecord/releases/latest), а интерактивный выбор под вашу ОС доступен на [сайте VibeCord](https://blinoed-uwu.github.io/vibecord/#install).

### Linux (Arch / CachyOS / Fedora / Universal)

Рекомендуемый способ — установка в `~/.local/bin/vibecord` с ярлыком в меню приложений. При таком способе **встроенное автообновление работает без прав `root`**:

```bash
mkdir -p ~/.local/bin ~/.local/share/applications ~/.local/share/icons/hicolor/256x256/apps && \
curl -fL https://github.com/blinoed-UWU/vibecord/releases/latest/download/vibecord-linux-x86_64 -o ~/.local/bin/vibecord && \
chmod +x ~/.local/bin/vibecord && \
curl -fL https://raw.githubusercontent.com/blinoed-UWU/vibecord/main/src-tauri/icons/icon.png -o ~/.local/share/icons/hicolor/256x256/apps/vibecord.png && \
cat <<EOF > ~/.local/share/applications/vibecord.desktop
[Desktop Entry]
Type=Application
Name=VibeCord
Comment=Discord Rich Presence Studio
Exec=$HOME/.local/bin/vibecord
Icon=vibecord
Categories=Utility;Network;
Terminal=false
StartupWMClass=vibecord
EOF
```

#### Ubuntu / Debian (`.deb`)

```bash
curl -fL https://github.com/blinoed-UWU/vibecord/releases/latest/download/vibecord-linux-x86_64.deb -o /tmp/vibecord.deb && \
sudo apt install -y /tmp/vibecord.deb && rm -f /tmp/vibecord.deb
```

### Windows (`x86_64`)

- **Портативная версия (рекомендуется для автообновлений в 1 клик):** скачайте [`vibecord-windows-x86_64.exe`](https://github.com/blinoed-UWU/vibecord/releases/latest/download/vibecord-windows-x86_64.exe), положите в любую удобную папку (например, `%LOCALAPPDATA%\VibeCord`) и запустите.
- **Классический установщик (NSIS):** скачайте и запустите [`VibeCord-setup-windows-x86_64.exe`](https://github.com/blinoed-UWU/vibecord/releases/latest/download/VibeCord-setup-windows-x86_64.exe).

### macOS (`Apple Silicon` и `Intel`)

**Apple Silicon (M1 / M2 / M3 / M4):**

```bash
curl -fL https://github.com/blinoed-UWU/vibecord/releases/latest/download/vibecord-macos-aarch64.app.tar.gz -o /tmp/vibecord.app.tar.gz && \
tar -xzf /tmp/vibecord.app.tar.gz -C /Applications && rm -f /tmp/vibecord.app.tar.gz && \
xattr -cr /Applications/VibeCord.app
```

**Intel (`x86_64`):**

```bash
curl -fL https://github.com/blinoed-UWU/vibecord/releases/latest/download/vibecord-macos-x86_64.app.tar.gz -o /tmp/vibecord.app.tar.gz && \
tar -xzf /tmp/vibecord.app.tar.gz -C /Applications && rm -f /tmp/vibecord.app.tar.gz && \
xattr -cr /Applications/VibeCord.app
```

> [!TIP]
> Команда `xattr -cr /Applications/VibeCord.app` снимает карантинный атрибут macOS Gatekeeper, необходимый для неподписанных open-source сборок без платного сертификата Apple Developer.

## Горячие клавиши

| Комбинация | Действие |
| :--- | :--- |
| `Ctrl+Enter` | Включить или обновить статус в Discord |
| `Ctrl+S` | Сохранить изменения в текущий пресет |
| `Ctrl+K` | Перейти к поиску по пресетам |
| `Escape` | Закрыть открытое модальное окно или копилку фраз |

## CLI-флаги

| Флаг | Описание |
| :--- | :--- |
| `vibecord --minimized` | Запустить приложение сразу свернутым в системный трей |
| `vibecord --version` | Показать установленную версию (также доступно `-V`) |
| `vibecord --verify-rpc` | Проверить локальное подключение к Discord IPC и отправку активности (выводит JSON-отчет; добавьте `--keep`, чтобы удерживать статус) |

## FAQ и решение проблем

<details>
<summary><strong>Статус подключен в VibeCord, но не отображается в профиле Discord</strong></summary>

1. Откройте **Настройки пользователя Discord → Приватность активности** (`Activity Privacy`) и убедитесь, что включен переключатель **«Отображать текущую активность как статус»** (*Share your detected activity with others*).
2. Убедитесь, что у вас не выбран статус **«Невидимка»** — Discord скрывает Rich Presence в невидимом режиме.
3. Проверьте вкладку **«Система и журнал»** в VibeCord — там показан путь к подключенному сокету и доступна кнопка **«Копировать диагностику»**.

</details>

<details>
<summary><strong>Linux: Discord установлен через Flatpak, Snap или используется Vesktop</strong></summary>

VibeCord автоматически сканирует стандартный `$XDG_RUNTIME_DIR/discord-ipc-0..9`, а также пути Flatpak (`$XDG_RUNTIME_DIR/app/com.discordapp.Discord`, `$XDG_RUNTIME_DIR/app/dev.vencord.Vesktop`) и Snap (`$XDG_RUNTIME_DIR/snap.discord`).

- **Vesktop:** убедитесь, что в настройках Vesktop включен встроенный **arRPC**.
- **Flatpak (если сокет изолирован):** разрешите доступ к сокету командой:
  ```bash
  flatpak override --user --filesystem=xdg-run/discord-ipc-0 com.discordapp.Discord
  ```

</details>

<details>
<summary><strong>Как поставить свое название приложения вместо ChatGPT, Gemini или VS Code?</strong></summary>

Создайте приложение на портале [Discord Developer Portal](https://discord.com/developers/applications) (**New Application**), задайте ему желаемое имя и скопируйте `Application ID` в поле **Client ID** внутри VibeCord — название автоматически появится в строке «Играет в ...».

</details>

<details>
<summary><strong>Почему кнопки в моем статусе не открываются, когда я сам на них нажимаю?</strong></summary>

Это встроенное ограничение самого клиента Discord: вы видите кнопки предпросмотра на собственной карточке профиля, но переходить по ним могут **только другие пользователи** (друзья и участники серверов).

</details>

<details>
<summary><strong>Картинка по ссылке не загружается в Discord</strong></summary>

Discord принимает только **прямые ссылки** на файл изображения (`PNG`, `JPG`, `WebP`, `GIF`), например `https://files.catbox.moe/...`, а не ссылки на HTML-страницы с галереей. Самый надежный способ — нажать **«Загрузить с ПК»** в редакторе VibeCord.

</details>

## Сборка из исходников

Требуются **Node.js 20+**, **Rust (`cargo`)** и системные библиотеки Tauri v2:

- **Ubuntu / Debian:**
  ```bash
  sudo apt-get update && sudo apt-get install -y \
    libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev patchelf libssl-dev pkg-config
  ```
- **Arch / CachyOS:**
  ```bash
  sudo pacman -S --needed webkit2gtk-4.1 libayatana-appindicator librsvg
  ```

Сборка и запуск тестов:

```bash
git clone https://github.com/blinoed-UWU/vibecord.git
cd vibecord
npm ci
npm run build
cd src-tauri
cargo test
cargo build --release
```

Готовый бинарный файл появится в `src-tauri/target/release/vibecord`.

## История изменений и лицензия

- Официальный сайт проекта: [blinoed-uwu.github.io/vibecord](https://blinoed-uwu.github.io/vibecord/).
- Подробный список изменений по версиям доступен в [CHANGELOG.md](CHANGELOG.md).
- Нашли баг или хотите предложить новый встроенный пресет? Создайте [Issue](https://github.com/blinoed-UWU/vibecord/issues/new/choose).
- Распространяется под лицензией [MIT](LICENSE) © 2026 [blinoed-UWU](https://github.com/blinoed-UWU).
