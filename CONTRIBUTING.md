# Contributing to ПУЛЬТ

Thanks for helping make ПУЛЬТ better. The project is an independent community fork of
[ds-harness-remote](https://github.com/liguobao/ds-harness-remote). By participating you agree to
follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ground rules

- **Keep the brand Russian.** The wordmark «ПУЛЬТ», the Android launcher label «Пульт» and the
  brand mark are never translated, transliterated or replaced in any locale. Everything else in
  the UI must be localized for **Russian and English**; additional locales are inherited from
  upstream and enabled only after review.
- **No personal data or machine details** in code, docs, tests, commits, issues, screenshots or
  logs. Use neutral demo values (`owner`, `C:\Projects\dsh-pult`, `remote.example.com`,
  documentation IP ranges). Never paste tokens, keys, `.env` files, keystore files or real
  conversations. CI runs `scripts/check-public-hygiene.mjs`.
- **Security first.** Do not weaken cryptography, authentication, origin checks, replay
  protection or fail-closed behaviour of the upstream protocol. Sessions carry full access to the
  user's computer; a regression here is a critical bug. Report vulnerabilities privately per
  [SECURITY.md](SECURITY.md), not in a public issue.
- **Respect upstream invariants.** The upstream guide in [AGENTS.md](AGENTS.md) and the design
  docs in `docs/` describe the cryptographic and permission model. Read the relevant document
  before changing protocol, transport, plugin or mobile code.
- **Keep pull requests focused.** One logical change per PR, no drive-by refactors, no unrelated
  formatting churn. Do not commit build output, local tooling or secrets.

## Development setup

Requirements:

- Node.js 24.x and pnpm 9.15.4 (`corepack enable`)
- Java 17 and Android SDK for `apps/android` (Android Studio or command-line tools)
- Docker for running the self-hosted server locally (optional for plugin work)
- Chrome or Edge for the design mockup

```sh
git clone https://github.com/Vitaly3DS/dsh-pult.git
cd dsh-pult
node scripts/check-public-hygiene.mjs --tracked
pnpm install --frozen-lockfile
pnpm --filter './packages/**' -r build
```

Useful checks while working:

```sh
# Plugin (filter by path — the package name matches the root package)
pnpm --filter ./packages/plugin run build
pnpm --filter ./packages/plugin check
pnpm --filter ./packages/plugin test

# Server
pnpm --filter @ds-harness-remote/protocol build
pnpm --filter @ds-harness-remote/server check
pnpm --filter @ds-harness-remote/server test

# Android JS checks (native build needs Java + Android SDK)
pnpm --filter @ds-harness-remote/android check
```

The Android build is heavy and native modules require a real development build (Expo Go does not
work). In CI, APK builds run in GitHub Actions. If you change shared packages, rebuild them before
the Android build and follow `apps/android/AGENTS.md` for the Hermes bundle staleness trap.

## Design and localization changes

- The interactive design mockup is in [`design/mockup.html`](design/mockup.html) with
  `design/assets/mockup.css`, `mockup.js` and `i18n.js`. Keep it dependency-free (no CDN calls,
  local fonts only). Run it in a browser before opening a PR and check both RU and EN with
  `?lang=en`.
- Every new UI string must be added to both Russian and English dictionaries and verified by the
  completeness check. Do not hardcode visible strings in components.
- Update [design/UI-TZ.md](design/UI-TZ.md) when you change tokens, components, screens or
  localization rules. Keep the mockup previews in `design/preview/` consistent with the source
  when a visual change is made.
- Public screenshots must use neutral demo data only.

## Commit and pull request flow

1. Fork the repository and create a topic branch from `main`.
2. Make the change and run the smallest sufficient set of checks from above.
3. Write a clear commit message in imperative mood, e.g. `fix(plugin): ...` or `docs: ...`.
4. Open a pull request and fill in the template. Describe what changed, how it was tested and
   what remains untested (for example, native Android build on your side).
5. Do not bump versions in feature PRs. Releases are prepared separately using
   [docs/RELEASING.md](docs/RELEASING.md).

## Upstream sync

This repository keeps the upstream git history. To bring in upstream fixes:

```sh
git remote add upstream https://github.com/liguobao/ds-harness-remote.git
git fetch upstream --tags
git merge upstream/main
```

Never silently drop upstream security fixes; when a rebranding conflict occurs, preserve the
upstream logic and reapply the brand/localization layer.

## License

By contributing you agree that your contributions are licensed under the MIT License, the same
license as the rest of the repository. See [LICENSE](LICENSE).
