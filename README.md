# ПУЛЬТ — Pult

**Your DeepSeek Harness (DSH), in your pocket.** A native Android app and a DSH host plugin for
continuing your agent sessions, approving actions, changing models and checking files on your
home computer — through your own end-to-end encrypted server.

Read this in: **English** · [Русский](README.ru.md)

[Interactive design mockup](design/mockup.html) · [UI specification (EN reference)](design/UI-TZ.en.md) ·
[UI-ТЗ (RU)](design/UI-TZ.md) · [Product specification (RU)](design/SPEC.md) · [Contributing](CONTRIBUTING.md) ·
[Security](SECURITY.md) · [Releasing](docs/RELEASING.md)

<p>
  <img src="design/preview/en-screen-04-chat-pending.png" width="300" alt="ПУЛЬТ — chat with an approval request" />
  &nbsp;
  <img src="design/preview/en-screen-02-hosts.png" width="300" alt="ПУЛЬТ — home screen with the connection route" />
</p>

> **Status: developer preview — production-signed APK and npm package are live.**
> [v0.6.21-pult.1](https://github.com/Vitaly3DS/dsh-pult/releases/tag/v0.6.21-pult.1) ships the
> `dsh-pult-host` plugin tarball and a **production-signed** Android APK
> (`pult-android-v0.6.21-pult.1-release.apk`) for `arm64-v8a` + `armeabi-v7a` (package
> `ru.dshpult.app`, launcher label «Пульт», RSA-4096 cert `CN=Vitaly3DS`), with SHA-256 checksums.
> The plugin is published on npm as `dsh-pult-host@0.6.21` with SLSA provenance from GitHub Actions
> Trusted Publishing. [Design preview on GitHub Pages](https://vitaly3ds.github.io/dsh-pult/).
> The app already uses the ПУЛЬТ theme, Golos Text, approval card, route bar and branded sign-in;
> the remaining screen-by-screen React Native redesign from the mockup is still in progress.

## What ПУЛЬТ is

- **Android app** built on the MIT-licensed `ds-harness-remote` fork (`v0.6.11`) with the visual
  language from the [design mockup](design/mockup.html): dark graphite surfaces, one amber accent,
  a route bar (`LAN · P2P · TURN · RELAY`), a large approval card, and a bottom navigation dock.
- **DSH host plugin** `dsh-pult-host` that runs inside DeepSeek Harness on your PC and connects
  outbound to your server. No public port has to be opened on the computer. The default server is
  `http://127.0.0.1:8080`; change it in the plugin settings to your LAN/VPS address. The npm
  package is prepared but not published yet.
- **Self-hosted server** for account sign-in, device pairing and encrypted relay. The relay only
  forwards ciphertext; session traffic is protected end to end with
  `Noise_IK_25519_ChaChaPoly_SHA256`.
- **Brand rule:** the wordmark **ПУЛЬТ**, the Android launcher name **Пульт** and the brand mark
  always stay in Russian, in every locale. Everything else is localized. Russian and English are
  the required locales for the MVP; nine locales are inherited from upstream and will be enabled
  after review.

Inherited upstream capabilities (sessions, streaming answers, approvals and questions, model and
reasoning selection, workspace files, terminal when enabled, P2P/TURN/relay fallback) are the
functional base. The upstream iOS, HarmonyOS, browser-extension and TUI clients were removed from
this fork. Codex/ACP backends and Bot mode are not part of the ПУЛЬТ MVP and are being trimmed.

## Try the developer preview

- **Android:** download `pult-android-v0.6.21-pult.1-release.apk` from
  [Releases](https://github.com/Vitaly3DS/dsh-pult/releases/tag/v0.6.21-pult.1). Verify its SHA-256
  against `SHA256SUMS.txt`, install on an ARM64/ARMv7 device and allow installation from the
  browser/file manager. It is signed with the project production release key (RSA-4096); keep a backup of your data and treat it as a developer preview.
- **Host plugin (DSH):** install from npm into the DSH profile you use, then restart Harness:
  ```sh
  dsh plugin --profile web add -w dsh-pult-host
  ```
  Or install `dsh-pult-host-0.6.21.tgz` from the same release:
  `dsh plugin --profile web add -w /absolute/path/to/dsh-pult-host-0.6.13.tgz`.
  Use `--profile desktop` for the Desktop profile. The plugin defaults to your self-hosted
  `http://127.0.0.1:8080`; set your LAN/VPS address in its settings.
- **Server:** follow [docs/HOSTING.md](docs/HOSTING.md) and
  [`deploy/selfhosted`](deploy/selfhosted). A prebuilt image is published at
  `ghcr.io/vitaly3ds/dsh-pult/server:v0.6.21-pult.1` (also `latest`).
- **Design mockup:** open <https://vitaly3ds.github.io/dsh-pult/> (RU/EN switch in the top bar).

## Connect by QR (quick path)

1. **On the PC**, start the latest self-hosted server: set `DSH_SERVER_ACCOUNT`, a long `DSH_SERVER_PASSWORD`, `DSH_SERVER_BIND=0.0.0.0` and `DSH_SERVER_PUBLIC_URL` to the PC LAN address (for example `http://192.168.1.42:8080`) or an HTTPS URL in `deploy/selfhosted/.env`, then start `deploy/selfhosted/compose.yaml`.
2. **On the PC**, install the host plugin in DSH (`dsh plugin --profile web add -w dsh-pult-host`), restart Harness and sign the Remote plugin in to the same server (URL, account, password from `.env`) — the host registers and comes online.
3. **On the PC**, from the repository root run:
   ```sh
   node scripts/pult-pair.mjs --env-file deploy/selfhosted/.env --open
   ```
   The script logs in, checks that a DSH host is online (and warns otherwise), creates a one-time 5-minute code, prints the QR in the terminal and saves a large `pult-pair-qr.png` (`--open` shows the image on the PC screen). Your password is not placed in the QR.
4. **On the phone**, install the ПУЛЬТ APK, open it, tap **“Scan QR from computer”**, allow the camera and point it at the terminal QR. The app saves the server URL, registers, signs in and shows the DSH host from the PC — tap it to connect.
5. If the QR expired (5 minutes) or was already used, run the PC command again. For access outside the home Wi-Fi use an HTTPS server (see [docs/HOSTING.md](docs/HOSTING.md)); the in-app scanner needs no manual server URL or password typing.

## Current milestone: public beta without a hosted service

For the first public beta, everyone can run the full stack on their own hardware:

1. **Server** — one Docker container on your PC or a small VPS. The upstream minimal server is
   single-account, which is enough for one owner and their devices. See
   [docs/HOSTING.md](docs/HOSTING.md).
2. **Host plugin** — install it in DSH on the same computer as the agent.
3. **Android app** — install the APK from GitHub Releases and point it to your server address.

A zero-setup **hosted ПУЛЬТ Cloud** is a separate goal: it needs a multi-tenant account, relay and
abuse-protection backend, which the upstream single-account server does not provide. The roadmap
and decision record are in [docs/HOSTING.md](docs/HOSTING.md) and [design/SPEC.md](design/SPEC.md);
the managed-service architecture, trust boundaries and delivery gates are described in
[docs/CLOUD-MODEL.md](docs/CLOUD-MODEL.md) (design only).

## Repository layout

| Path | What lives there |
|---|---|
| [`design/`](design/) | Interactive bilingual mockup, UI-TZ, product SPEC, design previews and font/icon licenses |
| [`apps/android/`](apps/android/) | Android client (React Native / Expo SDK 57, native modules, foreground service) |
| [`apps/server/`](apps/server/) | Minimal self-hosted server (Docker, single account, encrypted relay) |
| [`packages/plugin/`](packages/plugin/) | DSH host plugin |
| [`packages/app-core/`](packages/app-core/), `packages/client-core/`, `packages/protocol/`, `packages/crypto/`, `packages/p2p/`, `packages/webrtc/` | Shared app, protocol, crypto and transport layers |
| [`deploy/selfhosted/`](deploy/selfhosted/) | Compose file and HTTPS notes for running your own server |
| [`scripts/check-public-hygiene.mjs`](scripts/check-public-hygiene.mjs) | CI guard against leaked secrets, local paths and personal data |
| [`.github/workflows/`](.github/workflows/) | CI, Android APK build and release workflows |
| [`docs/`](docs/) | Hosting, releasing and development notes |

## Design and localization

- Open [`design/mockup.html`](design/mockup.html) in Chrome or Edge. Switch **RU / EN** in the top
  right or in **Settings → Language**. The wordmark **ПУЛЬТ** never changes.
- All 8 screens and 5 sheets are translated; a strict check verifies that no untranslated strings
  remain in EN mode, apart from the brand.
- English and Russian screenshots are in [`design/preview/`](design/preview/).
- Localization contract: [design/UI-TZ.md §1.5](design/UI-TZ.md). Public data rule:
  [design/UI-TZ.md §9.4](design/UI-TZ.md). No real user names, machine paths, tokens or personal
  data are allowed in code, docs, commits or screenshots — only neutral demo values.

## Development

Requirements: Node.js 24, pnpm 9.15.4 (`corepack enable`), Java 17 and Android SDK for building
the APK. The UI mockup itself needs only a browser.

```sh
# Repository checks
node scripts/check-public-hygiene.mjs --tracked

# Plugin / server / shared packages
pnpm install --frozen-lockfile
pnpm --filter './packages/**' -r build
pnpm --filter ./packages/plugin check
pnpm --filter ./packages/plugin test

# Self-hosted server (Docker or local)
cp apps/server/.env.example apps/server/.env
pnpm --filter @ds-harness-remote/protocol build
pnpm --filter @ds-harness-remote/server build
pnpm --filter @ds-harness-remote/server start
```

Android build commands and release signing are described in [docs/RELEASING.md](docs/RELEASING.md)
and [`apps/android/README.md`](apps/android/README.md).

## Roadmap

- **M0 — design & localization (done):** bilingual mockup RU/EN, UI-TZ, product SPEC, public data
  hygiene.
- **M1 — open repository (in progress):** fork cleanup, branding metadata and icons, community
  docs, self-hosted deployment guide, CI and release workflows.
- **M2 — first developer preview:** rebranded host plugin + Android APK from GitHub Actions,
  self-hosted server quick start, end-to-end smoke test on a real device.
- **M3 — public hosted service:** decide and build a multi-tenant backend (or partner with a
  compatible hosted server), then a zero-setup onboarding flow.
- **After MVP:** RuStore/Google Play distribution, more reviewed locales, attachments, schedules,
  optional offline push, biometric lock.

## Security and privacy

- Session content is end-to-end encrypted; the server relays ciphertext.
- The app keeps device keys and tokens in the platform secure store (Android Keystore-backed).
- No third-party analytics or tracking SDKs are included. Preview builds talk to the server URL
  you configure; see [PRIVACY.md](PRIVACY.md) for the exact data flows.
- Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Credits and license

MIT — see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). Built on the open-source
[DS Harness Remote](https://github.com/liguobao/ds-harness-remote) project by `liguobao` and
contributors. Fonts: Golos Text and JetBrains Mono (SIL OFL 1.1). Icons: Phosphor (MIT).
ПУЛЬТ is an independent community project, not affiliated with or endorsed by DeepSeek.
