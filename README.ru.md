# ПУЛЬТ

**Твой DeepSeek Harness (DSH) — в кармане.** Нативное Android-приложение и плагин для DSH, чтобы
продолжать сессии агента, подтверждать действия, менять модели и смотреть файлы на домашнем
компьютере через собственный сервер со сквозным шифрованием.

English: [README.md](README.md)

[Интерактивный макет](design/mockup.html) · [UI-ТЗ](design/UI-TZ.md) ·
[Продуктовая спека](design/SPEC.md) · [Как помочь проекту](CONTRIBUTING.md) ·
[Безопасность](SECURITY.md) · [Релизы](docs/RELEASING.md)

<p>
  <img src="design/preview/screen-04-chat-pending.png" width="300" alt="ПУЛЬТ — чат с запросом подтверждения" />
  &nbsp;
  <img src="design/preview/screen-02-hosts.png" width="300" alt="ПУЛЬТ — главный экран с маршрутом соединения" />
</p>

> **Статус: developer preview — production-подписанный APK и npm-пакет уже доступны.**
> [v0.6.20-pult.1](https://github.com/Vitaly3DS/dsh-pult/releases/tag/v0.6.20-pult.1) содержит
> тарбол плагина `dsh-pult-host` и **production-подписанный** Android APK
> (`pult-android-v0.6.20-pult.1-release.apk`) для `arm64-v8a` + `armeabi-v7a` (пакет
> `ru.dshpult.app`, имя «Пульт», сертификат RSA-4096 `CN=Vitaly3DS`) с контрольными суммами SHA-256.
> Плагин опубликован в npm как `dsh-pult-host@0.6.20` с SLSA provenance через GitHub Actions
> Trusted Publishing. [Дизайн-превью на GitHub Pages](https://vitaly3ds.github.io/dsh-pult/).
> В приложении уже есть тема ПУЛЬТ, шрифт Golos Text, карточка подтверждения, шина маршрутов и
> брендированный вход; перенос остальных экранов макета в React Native продолжается.

## Что такое ПУЛЬТ

- **Android-приложение** на базе MIT-форка `ds-harness-remote` (`v0.6.11`) с визуальным языком
  из [макета](design/mockup.html): тёмный графит, один янтарный акцент, шина маршрута
  `LAN · P2P · TURN · RELAY`, крупная карточка подтверждения, плавающая нижняя навигация.
- **Плагин-хост для DSH** внутри DeepSeek Harness на ПК. Он сам открывает исходящее соединение,
  входящие порты на компьютере не нужны.
- **Свой сервер** для входа, привязки устройств и шифрованного relay. Relay пересылает только
  шифротекст; трафик сессий защищён `Noise_IK_25519_ChaChaPoly_SHA256`.
- **Бренд:** слово «ПУЛЬТ», название приложения в лаунчере «Пульт» и знак-лимб всегда остаются
  на русском в любой локали. Остальной интерфейс переводится. В MVP обязательны русский и
  английский; ещё девять локалей унаследованы от upstream и включаются после вычитки.

## Попробовать developer preview

- **Android:** скачайте `pult-android-v0.6.20-pult.1-release.apk` из
  [Releases](https://github.com/Vitaly3DS/dsh-pult/releases/tag/v0.6.20-pult.1), сверьте SHA-256
  с `SHA256SUMS.txt`, установите на ARM64/ARMv7-устройство, разрешив установку из браузера или
  файлового менеджера. Сборка подписана production-ключом проекта (RSA-4096); это developer preview — делайте резервные копии данных.
- **Плагин для DSH:** установите из npm в нужный профиль DSH и перезапустите Harness:
  ```sh
  dsh plugin --profile web add -w dsh-pult-host
  ```
  Или установите `dsh-pult-host-0.6.20.tgz` из этого же релиза:
  `dsh plugin --profile web add -w /абсолютный/путь/к/dsh-pult-host-0.6.13.tgz`.
  Для Desktop используйте `--profile desktop`. Плагин по умолчанию ходит на ваш self-hosted
  `http://127.0.0.1:8080`; адрес LAN/VPS задаётся в его настройках.
- **Сервер:** см. [docs/HOSTING.md](docs/HOSTING.md) и [`deploy/selfhosted`](deploy/selfhosted).
  Готовый образ опубликован: `ghcr.io/vitaly3ds/dsh-pult/server:v0.6.20-pult.1` (и `latest`).
- **Макет дизайна:** откройте <https://vitaly3ds.github.io/dsh-pult/> (переключатель RU/EN сверху).

## Подключение по QR (быстрый сценарий)

1. **На ПК** поднимите self-hosted сервер последней версии: в `deploy/selfhosted/.env` укажите `DSH_SERVER_ACCOUNT`, длинный `DSH_SERVER_PASSWORD`, `DSH_SERVER_BIND=0.0.0.0` и `DSH_SERVER_PUBLIC_URL` с LAN-IP компьютера (например `http://192.168.1.42:8080`) или HTTPS-адресом. Запустите `deploy/selfhosted/compose.yaml`.
2. **На ПК** установите плагин в DSH (`dsh plugin --profile web add -w dsh-pult-host`), перезапустите Harness и в настройках Remote-плагина войдите в тот же сервер (адрес, аккаунт и пароль из `.env`) — хост зарегистрируется и подключится online.
3. **На ПК** из корня репозитория запустите:
   ```sh
   node scripts/pult-pair.mjs --env-file deploy/selfhosted/.env --open
   ```
   Скрипт войдёт в ваш сервер, проверит, что хост DSH online (иначе предупредит), создаст одноразовый код на 5 минут, напечатает QR в терминале и сохранит крупный `pult-pair-qr.png` (флаг `--open` сразу откроет картинку на экране ПК). Пароль в QR не попадает.
4. **На телефоне** установите APK ПУЛЬТ, откройте его, нажмите **«Сканировать QR с компьютера»**, разрешите камеру и наведите её на QR. Приложение само сохранит адрес сервера, зарегистрируется, войдёт в аккаунт и покажет хост DSH с этого компьютера — нажмите на него, чтобы подключиться.
5. Если QR истёк (5 минут) или уже использован — запустите команду на ПК ещё раз. Для доступа не только из домашней Wi-Fi нужен HTTPS-сервер (см. [docs/HOSTING.md](docs/HOSTING.md)); камера в приложении не требует ручного ввода адреса и пароля.

## Текущий этап: публичная бета без своего хостинга

Для первой беты всё разворачивается на своём железе: один Docker-контейнер сервера на ПК или
небольшом VPS (минимальный upstream-сервер однопользовательский — этого достаточно владельцу и
его устройствам), плагин в DSH и APK из GitHub Releases. Подробности —
[docs/HOSTING.md](docs/HOSTING.md).

Бесплатный облачный сервис «ПУЛЬТ Cloud» для всех подряд — отдельная цель: нужен
многопользовательский backend (аккаунты, relay, анти-абьюз), которого в однопользовательском
сервере нет. Это зафиксировано в [docs/HOSTING.md](docs/HOSTING.md) и [design/SPEC.md](design/SPEC.md).

## Разработка

Нужны Node.js 24, pnpm 9.15.4, Java 17 и Android SDK для сборки APK. Для макета достаточно браузера.

```sh
node scripts/check-public-hygiene.mjs --tracked
pnpm install --frozen-lockfile
pnpm --filter './packages/**' -r build
pnpm --filter ./packages/plugin check
pnpm --filter ./packages/plugin test
```

Инструкции по сборке APK и подписи — в [docs/RELEASING.md](docs/RELEASING.md).

## Лицензия и благодарности

MIT — [LICENSE](LICENSE), [NOTICE.md](NOTICE.md). Проект основан на открытом
[DS Harness Remote](https://github.com/liguobao/ds-harness-remote). Шрифты Golos Text и
JetBrains Mono — SIL OFL 1.1, иконки Phosphor — MIT. ПУЛЬТ — независимый общественный проект,
не связанный с DeepSeek.
