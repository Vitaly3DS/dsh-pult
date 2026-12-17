# ПУЛЬТ

**Твой DeepSeek Harness — в кармане.** Нативное Android-приложение и плагин для DSH, чтобы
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

> **Статус: pre-alpha, готовим публичный исходный код.** Дизайн и спецификации готовы; в этом
> репозитории собираются форк, брендинг, документация и релизный конвейер. Первая локальная
> release-сборка Android проверена: пакет `ru.dshpult.app`, имя «Пульт», APK `arm64-v8a` для
> тестов подписан debug-ключом. Публичного GitHub Release, production-подписи и npm-пакета
> плагина ещё **нет** — следите за релизами.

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
