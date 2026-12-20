# Changelog

All notable changes to ПУЛЬТ are documented here. This project follows a beta fork of
`ds-harness-remote` `v0.6.11`; see `NOTICE.md`.

## [0.6.28-pult.1] — 2026-12-20

### Added

- **Isolated HTML/SVG mockup preview on the phone.** Workspace files with `.html`, `.htm` and `.svg` extensions now open in a dedicated, disposable `react-native-webview` instead of read-only source text. The preview has a **«Макет / Код»** switch (preview or source), a security note and an opt-in **«Разрешить скрипты»** toggle for HTML (off by default; SVG is always script-free). Inline CSS, inline SVG, data-URI images, responsive layouts and CSS animations render; external CDN styles/scripts/fonts/images, `fetch`/XHR/WebSocket, forms, storage and file/content URLs are blocked.
- **Defense in depth:** the generated wrapper puts a strict CSP meta before any untrusted markup (`default-src 'none'`, `script-src 'none'` or `'unsafe-inline'` only in opt-in HTML mode, `style-src 'unsafe-inline'`, `img-src data: blob:`, `font-src data:`, `media-src data: blob:`, `connect-src 'none'`, `frame-src about: data: blob:`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`, CSP `sandbox` opaque origin without `allow-same-origin` or `unsafe-eval`). WebView is incognito with cache, DOM storage, database, cookies, file/content access and mixed content disabled, window creation disabled, no RN message handler or injected JS bridge registered, and `onShouldStartLoadWithRequest` only allows the local `about:blank`/`about:srcdoc` document (links, meta refresh and JS navigation never open external pages inside the preview). External pages remain available only through the existing explicit «Открыть в другом приложении» action.
- **Reconnect resilience:** non-JSON proxy 5xx responses (`502/503/504`) in `app-core` are now treated as retryable `CONNECTION_FAILED` instead of non-retryable `INVALID_MESSAGE`, so the installed app keeps automatic reconnect attempts during transient HTTPS gateway outages (unit test added; deployed nginx also returns retryable JSON 503).
- **Locales:** new preview strings added to all 9 app locales; workspace classification tests now expect `.html/.htm → html` and `.svg → svg`.
- Versions bumped to `0.6.28` (Android versionCode 95).

## [0.6.27-pult.1] — 2026-12-18

### Fixed

- **Saved-server switch/delete confirmation on Android:** replaced the nested system `Alert` (which could stay hidden behind the native bottom sheet, making a tap on a saved server look unresponsive) with an in-sheet confirmation screen: shows the target profile, explains that the current server will be disconnected and the new one requires a fresh sign-in, with an explicit «Подключиться» button; delete has its own in-sheet confirmation with «Удалить». Errors stay visible inside the sheet. No Alert dependency in this flow.
- Verified in the 0.6.25 phone pass: saved profile row now renders full name/URL across the card (no narrow-column squeeze); heading and URL wrap cleanly; add/ login/ rename work. 0.6.27 completes the switch-back confirmation flow.
- Versions bumped to `0.6.27` (Android versionCode 94).

## [0.6.26-pult.1] — 2026-12-18

### Fixed

- **Plugin login heading wrapping:** the heading row (`.dshRemoteLoginHeading`) and its link now allow wrapping instead of clipping with `white-space:nowrap`, so «Подключить компьютер — вход на ваш сервер, не регистрация» is shown in full in the narrow Remote panel (verified live in DSH with plugin 0.6.25/0.6.26). No functional change to the QR flow, which was verified live end-to-end: the on-screen QR decodes to `pult://pair?url=http://192.168.0.21:8080&code=<8 digits>` and the server accepts the code (`/api/v1/auth/pair` → 200 with token). Sidebar monitor screen turns green while a phone client is connected (verified pixel + status), outline only otherwise.
- Versions bumped to `0.6.26` (Android versionCode 93). APK `0.6.25` (versionCode 92) was published and installed on the test phone; its server-profiles list layout fix is verified after the phone UI pass.

## [0.6.25-pult.1] — 2026-12-18

### Fixed

- **Server profiles list layout:** saved-server rows in Settings → «Серверы ПУЛЬТ» no longer squeeze the name/URL into a narrow column. Removed the inline «Подключиться» caption (the whole row is tappable and shows a chevron); the card now stretches to full width with a non-shrinking icon/actions, so profile names and URLs render across the row. Verified flows from 0.6.24 on the phone: add second server, sign in there, switch back with confirmation and fresh sign-in, rename the current profile, delete the temporary profile, empty-host state and original host back online; crash=0. Temporary test server and profile removed after the test.

### Plugin UI / QR sign-in (same release)

- **Clear host login texts (ru/en/zh/uk):** heading «Подключить компьютер — вход на ваш сервер, не регистрация»; fields «Логин сервера ПУЛЬТ (email)» and «Пароль сервера ПУЛЬТ» with a hint pointing to `DSH_SERVER_ACCOUNT`/`DSH_SERVER_PASSWORD` in the server `.env`; primary button «Подключить компьютер»; server address label «Адрес сервера ПУЛЬТ». Third-party sign-in status no longer looks like a registration/QR failure.
- **«Показать QR-код для телефона»** button under the password form and in the authorized plugin settings card. The host plugin (`pult.pairing.code` control endpoint) signs in to the configured ПУЛЬТ server with the entered account/password (never logged or stored), requests a one-time 8-digit pairing code and returns only the `pult://pair` payload. The QR is rendered in the browser (qrcode) with a 1-minute-updating countdown/expiry and an editable «Адрес сервера для телефона» field; the default is auto-detected from the PC's default-route LAN IPv4 when the host connects to loopback (e.g. 127.0.0.1:8080 → http://<LAN-IP>:8080), or the configured HTTPS URL. This fixes the usual “QR won’t let me in” cause when the payload pointed to 127.0.0.1. Wrong password, unreachable server and invalid phone URL produce clear messages.
- **Sidebar monitor icon:** when at least one client/phone is connected (`host.connectedClients.length > 0`), the screen rectangle inside the existing monitor icon is filled green (`#22c55e`, `data-phone-connected="true"`, class `isPhoneConnected`); when nobody is connected the icon stays exactly as before (outline, no fill).
- Plugin locale keys for the QR panel added to en/zh/ru/uk; plugin tsc and bundle build pass.

## [0.6.24-pult.1] — 2026-12-18

Multiple ПУЛЬТ servers in the phone app and clearer DSH-side host settings.

### Added

- **Phone → Settings → «Серверы ПУЛЬТ»** (also from the login screen server editor → «Серверы ПУЛЬТ»): saved local profiles with current-server card, add server (name + URL, health check via existing sign-in flow), rename, delete non-active profiles, and switch profiles. Addresses/names are stored only in Keystore-backed SecureStore on that phone; they are never baked into the app, committed or logged. Switching disconnects the current server, clears its tokens/keys/pinned hosts and requires a fresh sign-in on the new server — servers never share credentials. Legacy single-server installs are migrated automatically; the default profile name is derived from the URL or chosen by the user.
- First server connection now also validates non-private plain HTTP up front and shows the insecure-HTTP warning inline.
- **DSH/plugin side:** all main plugin settings fields (`serverUrl`, `deviceName`, `role`, `enabled`, terminal/remote tools/host control, forceRelay, logLevel, …) now carry human descriptions in the DSH settings form. `HOSTING.md` and `packages/plugin/README.md` describe connecting a second computer (e.g. a project server) as a host, keeping real addresses/tokens local only.
- Locales: new `serverProfiles` strings (RU and EN full; other locales currently fall back to EN for this new section).
- Versions bumped to `0.6.24` (Android versionCode 91).

## [0.6.23-pult.1] — 2026-12-18

Reconnect hardening and UX fixes from the full audit.

### Changed / fixed

- **Reconnect on network change:** a confirmed Wi-Fi ↔ cellular move now cancels an in-flight connect/handshake (new generation) and starts cleanly on the new route; route-specific relay downgrade memory is cleared on the new network (`resetRoute`) so returning to Wi-Fi can try LAN/P2P again; recovery avoids burning the 0 ms attempt while NetInfo reports no network and resets its retry ladder on a confirmed route change. Security unchanged: fresh auth/pinning/Noise handshake; unknown mutation results are never replayed.
- **Keyboard/sheets:** `SheetModal` defaults to `avoidKeyboard`; app-lock and other sheets no longer hide inputs under the IME.
- **Contrast:** light `pult` palette primary darkened to `#8C5610` (white-on-primary ~6.1:1, previously ~3.8:1), pressed `#6E450D`.
- **Layout/tap targets:** attachment card uses `minHeight` + vertical padding (grows with large system font, filename up to 2 lines); automation chips/tabs/day buttons/CTA ≥48dp; terminal keys ≥48×48; workspace-changes toolbar/toolbar buttons/hunk quote ≥44dp; Attention Inbox header title up to 2 lines, mark-all-read is an icon button with accessibility label, dropdowns/buttons ≥48dp; automation schedule metadata up to 2 lines.
- **Clearer localized copy (9 locales):** DSH Web errors and LAN/server labels, Intelligent UI titles/missing-module/error/send/cancel dialogs, file-card action labels (Created/Edited/Deleted/binary file) and code-copy a11y labels now come from the locale table instead of hardcoded English.
- 9 locales + types; versions bumped to `0.6.23` (Android versionCode 90).

## [0.6.22-pult.1] — 2026-12-18

### Fixed

- **App lock unlock latency:** PBKDF2 cost lowered from 100 000 to 10 000 iterations for phone-side verification (100k took ~9–10 s in Hermes; 10k is ~1 s). Existing stored PIN records are rehashed with a fresh salt at the new cost on the next successful PIN entry; failed attempts, 5-try backoff up to 5 minutes and Keystore-encrypted SecureStore remain.
- Lock-screen PIN dots now expose an accessibility label with entered/length count (helps screen readers and automated QA).
- Docs: `HOSTING.md` now covers 4G access **without a VPS and without a VPN app** via Cloudflare Tunnel (plus Tailscale and port-forward alternatives), and app lock / lost-phone steps.

## [0.6.21-pult.1] — 2026-12-18

Security P0: local app lock, step-up confirmations, transport hardening.

### Added

- **App lock (Telegram-style):** Settings → Безопасность → «Блокировка приложения»: PIN 4–6 digits hashed with PBKDF2-HMAC-SHA256 (100 000 iterations, 16-byte random salt) and stored in Keystore-backed SecureStore; optional biometrics via `expo-local-authentication`; auto-lock options Immediately / 1 min / 5 min / 1 hour; lock when app goes to background; «Заблокировать сейчас»; failed-attempt backoff up to 5 minutes; full-screen dark lock prompt with numeric keypad, haptic feedback and biometric button.
- **Sensitive actions:** new `requireSensitiveAction(reason)` shows the same PIN/biometric prompt before creating a folder (`hostCreateDirectory`) or workspace, renaming/deleting a workspace, and responding to an approval. Unlock/step-up grace window is 90 seconds; cancelling aborts the action. No prompt when app lock is disabled.
- **Screen privacy:** while app lock is enabled, `expo-screen-capture` keeps `FLAG_SECURE` on (blocks screenshots and recent-apps preview); disabling app lock restores capture. Protected content is not rendered while lock settings load.
- **Transport hardening:** login screen shows a red warning when the configured server uses plain HTTP outside loopback; server adds `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Cache-Control: no-store` for `/api/`, HSTS when `DSH_SERVER_PUBLIC_URL` is HTTPS, and prints a startup warning for non-loopback HTTP.
- **Permissions:** `android.permission.RECORD_AUDIO` blocked (not used by QR camera); app lock uses existing biometric permissions; `REQUEST_INSTALL_PACKAGES` stays only for manual APK update flow.
- 9 locales with app-lock strings; versions bumped to `0.6.21` (Android versionCode 88).

## [0.6.20-pult.1] — 2026-12-18

New emblem: «Whale + DSH» (chosen concept 04, colour scheme A — night amber).

### Changed

- **Icon & brand assets:** full-bleed app icon `apps/android/assets/icon.png` and `packages/app-core/assets/icon.png` (1024), rounded `packages/app-core/assets/pult-mark.png` for in-app headers, transparent adaptive foreground `android-icon-foreground-adaptive.png` (whale, `DSH` and amber underline inside the safe zone), new monochrome layer `android-icon-monochrome.png` wired as `android.adaptiveIcon.monochromeImage`, and matching `splash-brand.png` / `splash-brand-dark.png`. No vertical cursor bar on `H`: clean `DSH` wordmark with a single amber underline.
- **Launcher label:** `Пульт · DSH` (`apps/android/app.json` name and native `strings.xml`), so the icon is paired with the product meaning in the launcher.
- **In-app lockup:** login tagline under the wordmark is now «Пульт для DeepSeek Harness (DSH) на вашем компьютере.» (all 9 locales), the same line is shown on «О приложении», and onboarding step 1 mentions `DeepSeek Harness (DSH)`. README taglines mention `(DSH)`.
- Versions bumped to `0.6.20` (Android versionCode 87); production-signed APK and npm publication via Trusted Publishing.

## [0.6.19-pult.1] — 2026-12-18

Polish for the onboarding release after live phone verification.

### Fixed

- Coach badge on the «Ещё» button was actually rendered but hidden under the round header button's Android elevation. Raised the amber dot to `elevation: 4, zIndex: 4`, size 12 px with a 2 px border so it sits visibly on the icon corner; opening the menu still clears it.
- Onboarding flags (`dshremote.onboarding.v1`) survive «Выйти» and clearing local data: `clearLocalData()` no longer deletes the onboarding key, so the welcome tour and coach marks do not replay after every sign-in. «О приложении → Как пользоваться ПУЛЬТ» still replays the tour on demand.
- Versions bumped to `0.6.19` (Android versionCode 86); production-signed APK and npm publication via Trusted Publishing.

## [0.6.18-pult.1] — 2026-12-18

Desktop-class onboarding, contextual coach marks and a redesigned QR scanner.

### Added

- **Welcome tour (4 steps, first launch + replay):** `ui/onboarding-tour.tsx` — full-screen ПУЛЬТ night-console modal with amber progress segments, animated step transitions, haptics, «Пропустить», «Назад» and a primary «Далее / Начать» button. Steps: ПУЛЬТ in your pocket → launch QR on PC → point the camera → pick a workspace. Each step has its own animated 3D-tilted illustration built with React Native `Animated` + perspective transforms (no heavy 3D engine): phone chat, PC monitor with QR, scanner viewfinder with moving beam, workspace cards with online host pill. Respects system reduce-motion. Replay available from «О приложении» → «Как пользоваться ПУЛЬТ».
- **Contextual coach marks:** one-time `WorkspaceCoachCard` above the workspace list («Рабочая область — это папка проекта на ПК…», dismisses on «Понятно» or first workspace/session tap) and a pulsing amber dot on the «Ещё» menu button that clears when the menu is opened.
- **Login QR help:** under «Сканировать QR с компьютера» a collapsible «Как получить QR на компьютере?» card with 3 numbered steps and the `node scripts/pult-pair.mjs --open` command.
- **Redesigned QR scanner:** `ui/qr-scanner-overlay.tsx` — dimmed bands, amber corner brackets, animated scan beam with glow, floating hint pill, top close chip, bottom instruction sheet with icon, readable error box and cancel button.
- **Persistence:** `dshremote.onboarding.v1` in SecureStore for the one-time flags; `services/onboarding.ts` + `ui/use-onboarding.ts` with a small subscription store and replay token.
- 9 locales updated with onboarding, helper and coach-mark strings (RU/EN/UK/FR/DE/ES/JA/ZH-CN/ZH-TW).
- Versions bumped to `0.6.18` (Android versionCode 85); production-signed APK and npm publication via Trusted Publishing.

## [0.6.17-pult.1] — 2026-12-18

Fix: chat history failed to load for sessions containing out-of-tree plugin events.

### Fixed

- `packages/plugin/src/harness-remote-bridge.ts`: when the host Harness `session/page` / `session/events` call fails with an unsupported persisted session log (`unknown to this harness` / `SESSION_QUERY_PERSISTENCE_FAILED`), the host plugin now falls back to reading the session's `session.v4.jsonl.zstd` (or `.jsonl`) directly and returns the recent conversation events (model-visible event whitelist, tail capped to 2 MiB and at most `max(120, maxMessages * 4)` events). Ignorable plugin events such as `plugin:ui/card` and `plugin:timeline/*` are skipped instead of breaking the whole history. This fixes «Не удалось загрузить историю» for the GoPdf session (`session-46bc8433-…`) on DSH 0.3.0-rc.1, whose persisted log contains `plugin:ui/card` events even though they carry `ignorable: true`.
- Versions bumped to `0.6.17` (Android versionCode 84); production-signed APK and npm publication via Trusted Publishing.

## [0.6.16-pult.1] — 2026-12-18

Emergency fix for the post-scan crash loop reported on a real phone (Realme RMX5062, Android 16).

### Fixed

- `packages/app-core/src/screens/chat-screen.tsx`: the empty-chat header in `ChatConversationPane` still passed `backIcon={Menu}` after the earlier mockup commit removed the `Menu` import. After a successful QR sign-in the app entered the chat and threw `ReferenceError: Property 'Menu' doesn't exist`, and every relaunch crashed again because the account was already saved. Replaced with `backIcon={ArrowLeft}` (matching the round back-arrow style); no `Menu` references remain in the file.
- Verified from `adb logcat -b crash` captured from the connected phone: the JavaScript exception stack pointed at `ChatConversationPane`; QR scanning and login themselves had completed.
- Versions bumped to `0.6.16` (Android versionCode 83); production-signed APK and npm publication via Trusted Publishing.

## [0.6.15-pult.1] — 2026-12-18

Seventh public pre-release: desktop QR helper and pairing diagnostics.

### Added / changed

- `scripts/pult-pair.mjs`: writes a 720 px `pult-pair-qr.png` (`--png <path>`, `--no-png`) and opens it on the PC with `--open`; checks `/api/v1/account/devices` and prints a warning when no DSH host is online before showing the QR.
- Server logs pairing lifecycle without secrets: `pairing_code_issued`, `pairing_code_consumed`, `pairing_code_rejected` (only counts/TTL/reason).
- README EN/RU, HOSTING, RELEASING and plugin README updated; versions bumped to `0.6.15`, Android versionCode 82. Production-signed APK + npm publication via Trusted Publishing.

## [0.6.14-pult.1] — 2026-12-18

Sixth public pre-release: one-scan QR onboarding.

### Added

- Server: one-time pairing codes (`POST /api/v1/pairing/code`, account auth, 8 digits, 5 minutes TTL, in-memory hash, rate limited) and `POST /api/v1/auth/pair` (single-use code → account session); tests in `apps/server/tests/pairing.test.ts`.
- Android: `expo-camera` QR scanner on the sign-in screen («Сканировать QR с компьютера» / “Scan QR from computer”), payload parser `pult://pair?url=<server>&code=<8 digits>` in `packages/app-core/src/lib/pairing-payload.ts`, auto sign-in through the existing password channel, translations in all nine locales, camera permission plugin in app.json.
- Desktop helper `scripts/pult-pair.mjs`: reads `deploy/selfhosted/.env` (or `--env-file`), logs in, creates a pairing code and prints the QR code in the terminal without exposing the password.
- README EN/RU and `docs/HOSTING.md`: end-to-end PC → QR → phone → DSH host instructions.
- Versions bumped to `0.6.14` (Android versionCode 81); production-signed APK and npm publication via Trusted Publishing.

## [0.6.13-pult.1] — 2026-12-18

Fifth public pre-release: first **production-signed Android APK** and npm `0.6.13` trusted publication.

### Added / changed

- Version bumped to `0.6.13` (Android `versionCode 80`).
- Android release signing wired to GitHub Secrets `ANDROID_KEYSTORE_BASE64`,
  `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Keystore is RSA-4096,
  alias `pult-release`, certificate `CN=Vitaly3DS, OU=PULT, O=PULT, L=Moscow, C=RU`, valid until
  2054; backup lives outside the repository in `C:/Users/volbzhelenko/.agents/pult-signing/`.
- Release asset `pult-android-v0.6.13-pult.1-release.apk` — signed with production key (not debug);
  `apksigner verify` OK; SHA-256 certificate digest matches keystore
  `e9898c0fde48139b96e571a3afb769db192ef29c77fdadfdcaaf4ea84fbd0d71`.
- npm Trusted Publishing published `dsh-pult-host@0.6.13` with SLSA provenance (`latest = 0.6.13`).
- README EN/RU, plugin README and RELEASING updated for the production-signed release.

## [0.6.12-pult.2] — 2026-12-18

Fourth public pre-release and first release published to npm via Trusted Publishing.

### Added / changed

- Workspace, plugin and Android version bumped to `0.6.12` (`dsh-pult-host@0.6.12`).
- `npm-publish` GitHub Actions job enabled (`PUBLISH_NPM=true`, environment `npm`): publishes with
  `--provenance`, signed by GitHub Actions OIDC. npm Trusted Publisher connection:
  `Vitaly3DS/dsh-pult`, workflow `release.yml`, environment `npm`, permissions publish/stage/dist-tag.
- Fixed npm job tarball path: `npm publish` needs an absolute path (`realpath`), otherwise it treats
  `release-assets/...tgz` as a git URL and fails with `code 128`.
- README EN/RU and plugin README: install from npm (`dsh plugin --profile web add -w dsh-pult-host`),
  release pointers updated to `v0.6.12-pult.2`.
- `packages/plugin/vitest.config.ts`: `retry: 1` for the real-server suite; the flow-control timeout
  test remains occasionally slow on shared GitHub runners.

## [0.6.11-pult.3] — 2026-12-17

Third public pre-release: `dsh-pult-host-0.6.11.tgz` and
`pult-android-v0.6.11-pult.3-dev.apk` (debug-signed, arm64-v8a + armeabi-v7a), GHCR image with
the same tags, checksums verified after download.

### Changed

- Connection screen (`ConnectionHero`) now shows the ПУЛЬТ brand mark instead of the upstream
  whale illustration; breathing halo, lock and ready animations are preserved.
- README EN/RU, plugin README and releasing guide point at `.3`.

## [0.6.11-pult.2] — 2026-12-17

Second public pre-release. Artifacts: `dsh-pult-host-0.6.11.tgz` and
`pult-android-v0.6.11-pult.2-dev.apk` (debug-signed, arm64-v8a + armeabi-v7a), GHCR server image
with the same tags.

### Added / changed

- Centred chat header with the round back arrow and model subtitle, as in the mockup.
- ПУЛЬТ brand mark in the session drawer header (hidden in DS Bot mode).
- README EN/RU, plugin README and releasing guide updated for the published preview.
- `packages/plugin/vitest.config.ts`: real-server test and hook timeouts raised to 20 s to stop
  shared-runner flakes in `dsh-web-host.test.ts` (5 s default timed out occasionally).

## [0.6.11-pult.1] — 2026-12-17

First public pre-release: repository made public, CI green, pre-release published with the
plugin tarball, debug-signed Android APK, checksums and a public GHCR server image. Fixed two
fresh-clone CI failures (`@deepseek-ai/dsh-attachment` devDependency and workspace package build
before server tests) and updated CLI tests for the self-hosted loopback default server.

## [Unreleased] — public source preparation

### Added

- Bilingual (RU/EN) interactive design mockup with brand rule «ПУЛЬТ» / «Пульт» and public data
  hygiene rules (`design/`).
- UI specification (RU) covering tokens, screens, components, accessibility, localization,
  Android/Realme UI notes and acceptance criteria UI-01…UI-30.
- Open-source repository docs: README (EN/RU), MIT LICENSE with upstream attribution, NOTICE,
  CONTRIBUTING, SECURITY, PRIVACY, CODE_OF_CONDUCT, issue/PR templates and Dependabot config.
- Public hygiene checker (`scripts/check-public-hygiene.mjs`) and CI workflow.
- Self-hosted deployment guide and Compose wrapper (`docs/HOSTING.md`, `deploy/selfhosted/`).
- Release runbook (`docs/RELEASING.md`) and release workflow scaffolding for Android APK, plugin
  tarball and server container.
- Manual Android preview APK workflow and GitHub Pages workflow for the design mockup.
- Server job in CI (`server` build, check and 111 unit tests verified locally).
- Optional production signing config plugin for Android (`apps/android/plugins/with-pult-signing.js`):
  release builds use the keystore from GitHub Actions secrets when present and fall back to the
  debug key otherwise. Verified locally with a throwaway keystore (certificate DN shown by
  `apksigner`) and with the debug fallback.

### Added — Android theme foundation from the ПУЛЬТ design

- New app accent palette `pult` (amber `#FFB23E` scale with warm ink) is the default theme palette;
  `indigo` remains available in appearance settings. Default theme preference for new installs and
  after sign-out reset is dark (the night-console design); users can still choose system or light
  in settings.
- Dark neutral surfaces now follow `design/assets/mockup.css` tokens: canvas `#0C1112`, card
  `#12191A`, raised surfaces `#182122`/`#202B2C`, warm ink `#F4F0E7`, muted text `#A6B2AD`/`#84918D`,
  borders `#263132`/`#1C2728`. The full screen-by-screen React Native redesign from the mockup is
  still pending; this step brings the palette and surface ladder into the real app.
- **Golos Text is now the primary app typeface:** static TTF Regular/Bold from the Golos Text
  project are bundled under `packages/app-core/assets/fonts/golos-text/` with the OFL license and
  copied into Android native assets by `with-markdown-link-font.js` as `GolosText.ttf` /
  `GolosText_bold.ttf`. `standardType`/`compactType` in `theme.ts` use `fontFamily: 'GolosText'`;
  heavier weights fall back to the bundled bold face. JetBrains Mono stays for code/paths.
  APK verified to contain both font files. (The app is Android-only now; no iOS font registration.)
- **Route bar from the mockup on the connected device screen:** new `PultRouteBar`
  (`packages/app-core/src/ui/pult-route-bar.tsx`) renders four equal mono segments
  `LAN · P2P · TURN · RELAY` on a `surface-1` rounded card. On a connected device exactly one
  segment is highlighted: inherited modes map `P2P` → LAN when both ends are on the same IPv6
  link, `P2P`/`WebRTC` → P2P, `TURN` → TURN, `Relay` → RELAY; disconnected/unknown shows no
  highlight. Pure mapping lives in `pult-route.ts` and is covered by `tests/pult-route.test.ts`.
  The device screen keeps its existing detailed network row below the bar.
- **Login/about branding cleanup:** the login hero now shows the ПУЛЬТ brand mark and
  `ПУЛЬТ` wordmark instead of the upstream fish/`DSH REMOTE`; login buttons and inputs use 16 dp
  radii and surface/line tokens; the upstream author credit link was removed. The About screen
  shows `ПУЛЬТ`, drops the upstream developer/Twitter rows, and source/update links point to
  `https://github.com/Vitaly3DS/dsh-pult`. The update check now queries the fork's GitHub
  releases (not upstream), caches `pult-android-latest.apk`, and no longer offers a TestFlight
  beta; exported diagnostics are headed `ПУЛЬТ connection diagnostics`, and generated device
  names use `· ПУЛЬТ`. The Russian/English setup lead copy now refers to a personal server.
- **Paid-membership UI removed from Android:** the membership row in the home actions menu, the
  membership chip in the session-drawer brand header, the membership rows in Settings → Account
  and the "View membership plans" button on the device page are gone (they led to an upstream
  pricing service that does not exist for ПУЛЬТ). `openMembershipPlan` and the related account
  membership state were removed from the UI path; the protocol label in Settings now reads
  «ПУЛЬТ v1». The app is self-hosted-first with no paid-plan promotion.
- **Chat bubble and composer (mockup styles):** default "soft" user messages now use the
  `surface-2` fill (`#182122` in the dark theme), a hairline `line` border and 20/20/6/20 radii;
  the composer is a 25 dp capsule with the same surface and a 1 dp line border. Alternative bubble
  styles (tinted/solid/minimal) stay selectable in chat appearance settings.
- **Approval card (chat) restyled from the mockup's `.approval-card`:** 24 dp radius, 1 dp amber
  outline on the card surface, 40 dp amber icon well, amber request-kind caption, amber-tinted
  request detail block with 16 dp radius. "Разрешить" is now the primary amber action (dark label
  from the theme's `onPrimary`), "Отклонить" stays secondary; both remain single-shot and keep
  their busy/disabled behaviour. Resolved state uses a soft mint or coral capsule. The `QuestionCard`
  shares the header/icon tokens and stays functional.

### Verified locally

- Android release build on Windows: JDK 17, Android SDK platform/build-tools 36, NDK 27.1,
  Gradle 9.3.1, `arm64-v8a`. APK metadata: package `ru.dshpult.app`, versionName `0.6.11`,
  versionCode `79`, launcher label `Пульт`; APK Signature Scheme v2 verified. The rebuilt preview
  bundle contains the `#0C1112` canvas, `#FFB23E` accent and `remote.example.com` placeholder. The
  debug-signed preview artifact is for local testing only and is not published.
- app-core `tsc --noEmit` passed; `chat-appearance.test.ts` 3/3 passed after the palette default
  change.
- Plugin npm tarball packed and checked: `dsh-pult-host-0.6.11.tgz` (21 entries, ~1.3 MB) has
  manifest `name: dsh-pult-host`, `version: 0.6.11`, bin `dsh-pult-host`, and contains
  `dist/index.js`, `dist/client.js`, `bin/dsh-pult-host.js`, `dsh-plugin.json`,
  `cordis.patch.yml`, locale files, README and LICENSE. The release workflow now runs the same
  tarball verification before uploading the artifact (npm publishing still disabled).
- Release workflow gained a prepared `npm-publish` job (needs `plugin-tarball`, skipped unless
  repository variable `PUBLISH_NPM=true`; environment `npm`, `id-token: write`). It publishes the
  verified tarball with `npm publish <tgz> --access public --provenance --tag latest`, using npm
  Trusted Publishing (OIDC) and no long-lived npm token. Configuration steps are in
  `docs/RELEASING.md`; nothing has been published to npm yet.
- Plugin installed into an **isolated temporary DSH profile** with
  `dsh plugin --profile pult-smoke add -w file:<tarball>` (DSH 0.3.0-rc.1, `DSH_HOME` pointed to
  a throw-away directory; the user profile was not touched). The profile lists `dsh-pult-host` in
  `dsh.profile.bundles`; the installed CLI prints `dsh-pult-host ...` usage; importing
  `dsh-pult-host` exposes `name === 'dsh-pult-host'`, `apply`, `runCli` and `Config`. The temporary
  profile was removed after the check.
- Server build and unit tests: 111/111 passed. Live smoke test of the built server on a temporary
  loopback port: `/healthz` 200, landing and `/app/login` served with the localized bundle,
  `POST /api/v1/auth/login` 200, `GET /api/v1/auth/me` 200, `GET /api/v1/account/devices` 200 with
  the expected empty list and server URL.
- Headless Chrome rendered the self-hosted landing from the built server (`--dump-dom` with a
  virtual-time budget): the DOM contains the Russian hero title, plugin installation panel,
  security section, `EN` language switch, ПУЛЬТ footer and brand. `navigator.language=ru` selected
  RU automatically, proving the i18n provider and React bundle work in a browser, not only in
  the build output. Temporary server and browser profile were removed afterwards.
- Plugin workspace build, type check and `verify-dsh-plugin.mjs` passed; the full plugin Vitest
  suite still needs confirmation in GitHub Actions (locally it exceeded the time limit on Windows).

### Changed — self-hosted server web (partial brand cleanup)

- Default `/icon.png` and the landing/login/device-page logo now use the ПУЛЬТ brand mark; the
  upstream whale image was removed from the server web public assets.
- Footer now shows `© ПУЛЬТ · MIT` with Home / GitHub / Changelog / Releases links to
  `Vitaly3DS/dsh-pult`; the iOS-beta link and upstream author credit were removed.
- Server landing install command is now `dsh plugin --profile web add -w dsh-pult-host`; GitHub
  links point to the fork.
- Server web interface is now **Russian/English localized**: landing, sign-in, device management,
  footer, API error messages, theme labels, Ant Design locale and document metadata. The language
  switch (`RU`/`EN`) is in the top bar and auth menu, persists in `localStorage`, defaults from
  `navigator.language` (Russian → RU, otherwise EN). Server check, build and 111/111 tests pass;
  zero CJK characters remain in the server web sources.

### Added — documentation

- Condensed English UI reference `design/UI-TZ.en.md`: design tokens, typography/grid, screen map,
  screens 01–08 and sheets, approval/model states, accessibility/Android notes, localization and
  public-data rules, acceptance highlights. The Russian `design/UI-TZ.md` remains the full
  normative specification and `design/assets/mockup.css` the visual source of truth.
- README now links both the English reference and the Russian full UI-ТЗ.

### Added — hosting and managed-cloud design

- `docs/CLOUD-MODEL.md`: architecture and trust boundaries for a future managed multi-tenant
  ПУЛЬТ Cloud — actors and data separation, recommended edge/account/relay/TURN/push components,
  account and device lifecycle, abuse/quota controls, observability without content, optional
  billing packaging, endpoints, phased delivery gates and open owner decisions. Design only;
  nothing is operated or implemented in this repository.
- `deploy/selfhosted/Caddyfile.example` and `nginx.conf.example`: HTTPS reverse-proxy starting
  points with WebSocket upgrade for `/ws/v1/connect`, linked from the hosting guide. Examples are
  not validated against a real domain/DNS.
- README and `docs/HOSTING.md` now link the managed-cloud model and HTTPS examples.

### Removed

- Out-of-scope inherited targets from the public fork: iOS, HarmonyOS, browser extension and TUI
  packages. ПУЛЬТ ships the Android client, the DSH host plugin and the self-hosted server.
- Inherited upstream-only GitHub automation (HARU/Harmony/publish workflows and helper scripts).

### Changed

- Renamed the plugin package from `ds-harness-remote` to **`dsh-pult-host`** across both package
  manifests, DSH component manifests (`id: ru.dshpult.host`), root and npm `cordis.patch.yml`,
  exported host `name`, browser client module id, locale namespace, config-slot keys, public
  types, CLI binary/help (`packages/plugin/bin/dsh-pult-host.js`) and the self-update constant.
  `update-check` now asks npm for `dsh-pult-host` dist-tags. Legacy protection checks in the
  host bridge still recognise the upstream package names, and credentials keep their existing
  storage directory for migration compatibility.
- Plugin visible strings in `client-locale.ts` no longer mention upstream hosted accounts:
  `remoteTitle` is `ПУЛЬТ — Remote Workspace` / localized equivalents, `signInClient` is `ПУЛЬТ:`,
  and the password hint asks for the account of your self-hosted ПУЛЬТ server (EN/RU/UK/ZH).
  Plugin build, check and manifest verification pass; the tarball was repacked with the same
  version `0.6.11`.
- Plugin UI: removed the upstream membership/paid-plan footer link and account-plan hint; source,
  release and docs links now point to `Vitaly3DS/dsh-pult`. Replaced the npm-facing plugin README
  with ПУЛЬТ documentation.
- Default server addresses no longer point to the upstream hosted service: the plugin defaults to
  the self-hosted loopback `http://127.0.0.1:8080` (Cordis patch, runtime config, client settings
  fallbacks), and the Android app uses the neutral placeholder `https://remote.example.com` until
  the user enters a server. The upstream membership button in the plugin account actions was
  removed. The app's remaining upstream membership labels/screens are being cleaned up next.
- Forked from `liguobao/ds-harness-remote` tag `v0.6.11`
  (`fe8a6017e4cc4ce6c44ed4c0dd57485d17490cbc`).

### Not yet released

- Rebranded npm plugin package (`dsh-pult-host`) and npm publication.
- Signed Android preview APK and public GitHub Release assets.
- Multi-tenant hosted service (out of scope for the repository until decided).
