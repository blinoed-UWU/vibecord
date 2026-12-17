<div align="center">

<img src="src-tauri/icons/128x128.png" alt="VibeCord" width="96" height="96" />

# VibeCord

**Кроссплатформенная студия для Discord Rich Presence — кастомные картинки и GIF, 14 встроенных пресетов, автосмена статусов, системный трей и автообновление в 1 клик.**

[![Latest Release](https://img.shields.io/github/v/release/blinoed-UWU/vibecord?style=flat-square&logo=github&label=Release&color=5865F2)](https://github.com/blinoed-UWU/vibecord/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/blinoed-UWU/vibecord/ci.yml?branch=main&style=flat-square&logo=githubactions&label=CI)](https://github.com/blinoed-UWU/vibecord/actions/workflows/ci.yml)
[![Release Workflow](https://img.shields.io/github/actions/workflow/status/blinoed-UWU/vibecord/release.yml?style=flat-square&logo=githubactions&label=Release%20CI)](https://github.com/blinoed-UWU/vibecord/actions/workflows/release.yml)
[![Platforms](https://img.shields.io/badge/Platforms-Linux%20%7C%20Windows%20%7C%20macOS-2b2d31?style=flat-square)](#установка)
[![Rust + Tauri v2](https://img.shields.io/badge/Built%20with-Rust%20%2B%20Tauri%20v2-orange?style=flat-square&logo=tauri)](https://v2.tauri.app/)
[![License: MIT](https://img.shields.io/github/license/blinoed-UWU/vibecord?style=flat-square&color=23A55A)](LICENSE)

[Возможности](#возможности) · [Галерея пресетов](#встроенные-пресеты) · [Установка](#установка) · [Горячие клавиши](#горячие-клавиши) · [CLI](#cli-флаги) · [FAQ](#faq-и-решение-проблем) · [Сборка](#сборка-из-исходников)

</div>

---

## Интерфейс VibeCord v2.0 Studio

![VibeCord v2.0 Studio](docs/screenshot.png)

## Возможности

- **14 встроенных пресетов + свои пресеты** — разбиты по категориям (`ИИ`, `Разработка`, `Чилл`, `Свои`), с поиском (`Ctrl+K`), избранным (`★`), переименованием, дублированием и быстрым сбросом встроенных шаблонов. Включает ИИ-трио (**ChatGPT**, **Gemini**, **Claude**), **Cursor Tab**, дев-мемы и ночной чилл.
- **Свои картинки и GIF + загрузка с ПК в 1 клик** — вставляйте любые прямые ссылки (`PNG`, `JPG`, `WebP`, `GIF`), выбирайте из встроенной галереи (14 обложек и 6 угловых значков) или нажимайте **«Загрузить с ПК»** для автоматической загрузки на `catbox.moe`.
- **Живой предпросмотр карточки Discord** — отображает ваш настоящий аватар и отображаемое имя после подключения к Discord, тикающий таймер с быстрым сбросом, счетчик группы (`1 из 5`), всплывающие подсказки и предпросмотр до 2 кнопок.
- **Фоновый системный трей, единый экземпляр и автозапуск** — сворачивание в трей при закрытии окна, быстрое переключение пресетов и сброс таймера прямо из меню трея, защита от запуска дубликатов (повторный запуск фокусирует открытое окно) и автозапуск вместе с ОС.
- **Автосмена пресетов (ротация)** — автоматическое чередование выбранных пресетов по расписанию (от 1 до 60+ минут), по порядку или в случайном режиме (`shuffle`).
- **Автосинхронизация (Live Auto-Apply)** — автоматическая отправка отредактированного статуса в Discord без лишних кликов.
- **Экспорт и импорт пресетов в JSON** — сохраняйте резервные копии своих пресетов или делитесь подборками с друзьями.
- **4 темные акцентные темы студии** — `Blurple`, `Indigo`, `Emerald` и `Ember` под ваш стиль рабочего стола.
- **Живой журнал IPC-диагностики** — показывает активный путь к сокету Discord, ленту событий в реальном времени и позволяет переподключиться в один клик.
- **Автообновление в 1 клик с проверкой SHA-256** — приложение само проверяет GitHub Releases, скачивает сборку под вашу ОС, сверяет контрольную сумму по `checksums.txt`, обновляет бинарный файл и перезапускается.
- **Легковесный стек** — написано на **Rust + Tauri v2 + React** (~15–25 МБ ОЗУ в фоне, без тяжелого Electron).

## Встроенные пресеты

Подборка главных встроенных пресетов v2.0 (всего в приложении **14 пресетов** и **6 угловых значков**):

| Превью | Пресет | Категория | Статус в Discord |
| :---: | :--- | :---: | :--- |
| <img src="assets/presets/vibecode.png" width="64" height="64" alt="Вайбкожу (ChatGPT)" /> | **Вайбкожу (ChatGPT)** | ИИ | *Занимаюсь максимально тяжелой деятельностью по написанию "сделай красиво" в чат гпт* |
| <img src="assets/presets/gemini.png" width="64" height="64" alt="Вайбкожу (Gemini)" /> | **Вайбкожу (Gemini)** | ИИ | *Залил весь проект на 2 миллиона токенов в контекст и пишу «сделай чтобы работало»* |
| <img src="assets/presets/claude.png" width="64" height="64" alt="Вайбкожу (Claude)" /> | **Вайбкожу (Claude)** | ИИ | *Убеждаю Клода переписать весь проект с нуля за один промпт без единого бага* |
| <img src="assets/presets/cursor_tab.png" width="64" height="64" alt="Нажимаю Tab на скорости света" /> | **Нажимаю Tab на скорости света** | ИИ | *Не читал ни строчки кода, но автодополнение выглядит слишком умно* |
| <img src="assets/presets/deploy.png" width="64" height="64" alt="Деплой в пятницу 23:59" /> | **Деплой в пятницу 23:59** | Разработка | *Тесты для слабых, бэкапы для трусов — полет нормальный* |
| <img src="assets/presets/lofi.png" width="64" height="64" alt="Ночной кодинг под Lo-Fi" /> | **Ночной кодинг под Lo-Fi** | Чилл | *Темная тема, дождь за окном и кофе, который уже давно остыл* |
| <img src="assets/presets/linux_rice.png" width="64" height="64" alt="Райсю Linux (сломал конфиг)" /> | **Райсю Linux (сломал конфиг)** | Чилл | *Хотел поменять шрифт на 1 пиксель — случайно пересобрал ядро* |
| <img src="assets/presets/gaming.png" width="64" height="64" alt="Последняя катка до победы" /> | **Последняя катка до победы** | Чилл | *Сказал «до одной победы» в 22:00 — на часах уже 04:40* |

<details>
<summary>Показать остальные 6 встроенных пресетов (всего 14)</summary>

| Превью | Пресет | Категория | Статус в Discord |
| :---: | :--- | :---: | :--- |
| <img src="assets/presets/bugfix.png" width="64" height="64" alt="Чинил 1 баг — создал 14" /> | **Чинил 1 баг — создал 14** | Разработка | *Пишу нейросети «не работает, переделай без ошибок пж» уже 4-й час* |
| <img src="assets/presets/architect.png" width="64" height="64" alt="Думаю над архитектурой" /> | **Думаю над архитектурой** | Разработка | *Открыл IDE, подвигал вкладки туда-сюда, устал, пошел за чаем* |
| <img src="assets/presets/rust_build.png" width="64" height="64" alt="Компилирую Rust" /> | **Компилирую Rust** | Разработка | *Компилятор ругается на borrow checker, а я пью чай с видом сеньора* |
| <img src="assets/presets/meeting.png" width="64" height="64" alt="На созвоне (микро выкл)" /> | **На созвоне (микро выкл)** | Разработка | *Киваю с умным видом и раз в 20 минут говорю «да, звучит логично»* |
| <img src="assets/presets/vim.png" width="64" height="64" alt="Гуглю как выйти из Vim" /> | **Гуглю как выйти из Vim** | Разработка | *Кто ты, DenverCoder9, и что ты все-таки увидел?!* |
| <img src="assets/presets/chill.png" width="64" height="64" alt="В глубоком потоке (сплю)" /> | **В глубоком потоке (сплю)** | Чилл | *Не пинговать без мемов и предложений о повышении* |

</details>

## Установка

Все готовые сборки и файл `checksums.txt` публикуются в разделе [GitHub Releases](https://github.com/blinoed-UWU/vibecord/releases/latest).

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
| `Escape` | Закрыть открытое модальное окно или панель |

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
3. Проверьте вкладку **«Система и журнал»** в VibeCord — там показан путь к подключенному сокету и ответы Discord IPC.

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

- Подробный список изменений по версиям доступен в [CHANGELOG.md](CHANGELOG.md).
- Нашли баг или хотите предложить новый встроенный пресет? Создайте [Issue](https://github.com/blinoed-UWU/vibecord/issues/new/choose).
- Распространяется под лицензией [MIT](LICENSE) © 2026 [blinoed-UWU](https://github.com/blinoed-UWU).
