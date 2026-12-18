# NOTICE / Third-party attributions

**ПУЛЬТ (Pult)** is an independent, community fork of
[DS Harness Remote](https://github.com/liguobao/ds-harness-remote)
(`liguobao/ds-harness-remote`, tag `v0.6.11`, commit `fe8a6017e4cc4ce6c44ed4c0dd57485d17490cbc`),
licensed under the MIT License. The original copyright notice and license text are kept in
[LICENSE](LICENSE). Upstream authors are not affiliated with this fork and do not endorse it.

## Upstream and fork license

- **DS Harness Remote** — Copyright (c) 2026 DSH Remote contributors — MIT.
- **ПУЛЬТ / Pult modifications and design** — Copyright (c) 2026 ПУЛЬТ / Pult contributors — MIT.
- Documentation and the interactive design mockup in [`design/`](design/) are released under the
  same MIT License unless a file states otherwise.

## Design assets

| Asset | Source | License |
|---|---|---|
| Golos Text (font, `design/assets/fonts/golos-text-*`, `packages/app-core/assets/fonts/golos-text/GolosText-*.ttf`, Android assets) | [googlefonts/golos-text](https://github.com/googlefonts/golos-text) | SIL Open Font License 1.1 — [text](design/licenses/OFL-GolosText.txt), bundled copy `packages/app-core/assets/fonts/golos-text/OFL.txt` |
| JetBrains Mono (font, `design/assets/fonts/jetbrains-mono-*`) | [JetBrains/JetBrainsMono](https://github.com/JetBrains/JetBrainsMono) | SIL Open Font License 1.1 — [text](design/licenses/OFL-JetBrainsMono.txt) |
| Phosphor Icons (UI icons inlined in the mockup) | [phosphor-icons/core](https://github.com/phosphor-icons/core) | MIT — [text](design/licenses/Phosphor-LICENSE.txt) |
| Brand mark «ПУЛЬТ» and mockup artwork | ПУЛЬТ / Pult contributors | MIT (no third-party logos or brand assets are used) |

The project is not affiliated with, endorsed by, or sponsored by DeepSeek, DeepSeek Harness or
any other trademark owner. Product names and trademarks mentioned belong to their respective
owners.

## Runtime dependencies

The plugin, Android application and self-hosted server depend on open-source packages listed in
their lockfiles and package manifests (`pnpm-lock.yaml`, `apps/android/package.json`,
`packages/*/package.json`). Their licenses remain with their respective authors. A generated
license inventory for release artifacts is planned as part of the release checklist.
