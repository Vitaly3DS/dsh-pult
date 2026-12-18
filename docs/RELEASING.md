# Releasing ПУЛЬТ

This runbook describes how public artifacts are produced from the repository. It assumes the
repository will live at `https://github.com/Vitaly3DS/dsh-pult`.

## Versioning during the beta

> Published pre-releases: **`v0.6.11-pult.1/.2/.3`**, **`v0.6.12-pult.2`**, **`v0.6.13-pult.1`** and
> **`v0.6.14-pult.1`** (2026-12-18) with GitHub Release assets and a public GHCR image. `.1`–`.3` and `.12.2` APKs are
> debug-signed (`-dev.apk`); **`v0.6.13-pult.1` is the first production-signed APK; `v0.6.14-pult.1` adds QR onboarding (same production key); `v0.6.15-pult.1` adds the PNG/--open QR helper, online-host check and pairing diagnostics; `v0.6.16-pult.1` fixes the chat header crash after QR sign-in (`Menu` → `ArrowLeft`)** (`-release.apk`,
> RSA-4096, certificate `CN=Vitaly3DS`, SHA-256 fingerprint
> `E9:89:8C:0F:DE:48:13:9B:96:E5:71:A3:AF:B7:69:DB:19:2E:F2:9C:77:FD:AD:FD:CA:AF:4E:A8:4F:BD:0D:71`).
>
> **Android signing:** GitHub Secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
> `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` are configured. The keystore and credentials backup
> live outside the repository at `C:/Users/volbzhelenko/.agents/pult-signing/` (owner must copy this
> offline to a password manager/USB; losing it blocks updates of the installed app).
>
> **npm:** `dsh-pult-host@0.6.11` was published manually by the maintainer account (`homeless1`).
> `0.6.12` and `0.6.13` are published by `.github/workflows/release.yml` through npm Trusted
> Publishing (GitHub OIDC, environment `npm`, signed SLSA provenance, `latest = 0.6.13`). The
> repository variable `PUBLISH_NPM=true` enables the npm job on tag releases. Keep
> `packages/plugin/package.json`, `src/version.ts`, `dsh-plugin.json` and Android app.json version
> in sync and bump the version (and `versionCode` for Android) before the next tag; every new npm
> version must be higher than the previous one.

The codebase is forked from `ds-harness-remote` `v0.6.11` and shares its workspace version during
integration. The plugin package, DSH bundle manifests, Cordis patch, client module id, locale
namespace, CLI and self-update checks now use the fork's own name **`dsh-pult-host`** (DSH bundle
id `ru.dshpult.host`; the CLI binary is `dsh-pult-host`). The internal workspace scope
`@ds-harness-remote/*`, upstream URLs/docs and legacy credential storage paths stay unchanged for
compatibility and attribution.

Until the npm publishing pipeline is verified, public builds are **GitHub pre-releases**:

- tags: `v0.6.11-pult.3`, `v0.6.11-pult.3`, … (upstream base plus our beta counter);
- the GitHub Release is marked as a pre-release;
- artifacts are attached to the Release and built by GitHub Actions;
- npm publishing is prepared but disabled by default: the `npm-publish` job runs only when the
  repository variable `PUBLISH_NPM=true` is set. `dsh-pult-host` is free on npm, but publishing
  needs the owner's npm trusted-publisher configuration and a green GitHub Actions run first.

After the first successful preview release and npm configuration, switch to normal semver
(`v0.1.0`, `v0.2.0`, …). The npm trusted-publishing (OIDC) job is already prepared in
`release.yml` and is enabled by the repository variable `PUBLISH_NPM=true` once the npm trusted
publisher and the `npm` environment exist.

## One-time GitHub setup (owner)

1. Authenticate the GitHub CLI on the machine that will push — **never paste a token into chat**:

   ```sh
   gh auth login -h github.com
   gh auth status
   ```

2. Create the public repository and push `main`:

   ```sh
   # from the pult repository root
   git remote add origin https://github.com/Vitaly3DS/dsh-pult.git
   git push -u origin main
   ```

3. In GitHub repository settings:
   - enable **Private vulnerability reporting** (Security);
   - enable **Dependabot alerts** and secret scanning;
   - protect `main` (no force-push, required checks: `hygiene`, `plugin`);
   - allow GitHub Actions to create releases (`contents: write` is set per workflow);
   - optionally create an environment `release` with required reviewers for tag builds;
   - enable **GitHub Pages** with source "GitHub Actions" — `.github/workflows/pages.yml`
     publishes the bilingual design mockup at `https://<owner>.github.io/<repo>/`;
   - after pushing, run the manual **Android preview build** workflow to verify the APK
     before tagging a release.

4. Secrets for production-signed Android builds (optional for the first dev preview):
   - `ANDROID_KEYSTORE_BASE64` — base64 of the upload keystore (`.jks`), generated with
     `keytool -genkeypair` on the owner's machine and stored in a password manager
     (`base64 -w0 upload.jks` on Linux or `certutil -encode` on Windows);
   - `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.

   Never commit the keystore, passwords or `keystore.properties`. The Android config plugin
   `apps/android/plugins/with-pult-signing.js` reads these secrets at Gradle configuration time:
   when `ANDROID_KEYSTORE_BASE64` is present the release APK is signed with your production key
   and named `pult-android-<tag>-release.apk`; otherwise the workflow falls back to CI debug
   signing and produces `pult-android-<tag>-dev.apk` as a clearly labeled developer preview.
   The plugin is verified locally: with the environment variables set, `apksigner` reports the
   provided certificate; without them it reports `CN=Android Debug`.

5. Registry for the server image: `ghcr.io/vitaly3ds/dsh-pult/server` is published with the
   built-in `GITHUB_TOKEN` (`packages: write`). Make the package public once in the GitHub
   Packages settings so users can pull it without logging in.

6. npm Trusted Publishing (enables the prepared `npm-publish` job): on npmjs.com open the
   `dsh-pult-host` package → Settings → Trusted Publishing and add a GitHub Actions publisher
   with repository `Vitaly3DS/dsh-pult`, workflow `release.yml` and environment `npm`. In GitHub
   create an environment named `npm` (optionally with required reviewers) and set the repository
   variable `PUBLISH_NPM=true`. The job `npm-publish` in `release.yml` then downloads the verified
   plugin tarball and runs `npm publish --access public --provenance --tag latest` using GitHub
   OIDC (`id-token: write`) — no long-lived `NPM_TOKEN` is stored. Leave the variable unset to
   keep npm publishing disabled. A first publish of a brand-new package may need to be done
   manually once before npm allows configuring trusted publishing.

## Creating a pre-release

```sh
git checkout main
git pull --ff-only
node scripts/check-public-hygiene.mjs --tracked
git tag -a v0.6.11-pult.3 -m "ПУЛЬТ developer preview 1 (based on ds-harness-remote 0.6.11)"
git push origin v0.6.11-pult.3
```

Before tagging, run the manual **Android preview build** workflow (`.github/workflows/android-preview.yml`)
and check that its `pult-android-preview` artifact installs on a real device. The branch CI
(`.github/workflows/ci.yml`) runs the hygiene guard, plugin build/check/tests/manifest verification
and the server build/checks/tests.

Pushing the tag runs `.github/workflows/release.yml`:

- **hygiene** — blocks the release if tracked files contain secrets, local user paths or personal
  data patterns;
- **plugin-tarball** — builds workspace packages, checks the plugin, runs tests and packs
  `packages/plugin` into a `.tgz` attached to the GitHub Release (npm publish is disabled);
- **android-apk** — builds the Android project with Expo prebuild and Gradle on Ubuntu, uploads the
  APK and its SHA-256 to the GitHub Release (development-signed in the current beta);
- **server-image** — builds `apps/server/Dockerfile` and pushes a multi-arch image to GHCR tagged
  with the release version and `latest`.

A draft/pre-release is created with these assets. Review it in the GitHub UI, test the self-hosted
flow on a real device, then publish the pre-release. If the workflow fails, fix forward with a new
tag; never move a published tag.

## Manual local verification before tagging

```sh
node scripts/check-public-hygiene.mjs --tracked
pnpm install --frozen-lockfile
pnpm --filter './packages/**' -r build
pnpm --filter ./packages/plugin check
pnpm --filter ./packages/plugin test
pnpm --filter ./packages/plugin pack --pack-destination ./artifacts
```

Android wedge (needs JDK 17 and Android SDK; not available on every dev machine — CI is the
reference builder):

```sh
pnpm --dir apps/android run generate:android
cd apps/android/android
./gradlew :app:assembleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a
```

CI reference steps are in `.github/workflows/release.yml`; they include bundling pinned renderers
and Expo prebuild. Do not commit the generated `apps/android/android/` project or build outputs.

### Windows local build notes

- Keep both the repository and `GRADLE_USER_HOME` on short ASCII paths (for example `C:\pult` and
  `C:\g`). Gradle's transform cache plus prefab header names can exceed the 260-character Windows
  path limit; Ninja then fails with `Filename longer than 260 characters`. ASCII paths also avoid
  encoding problems in Gradle/Node when the repository lives under a Cyrillic directory.
- A corporate TLS-inspection proxy is not a reason to disable certificate checks. Import the
  trusted root CA into the JDK trust store used for the build, or use a machine/CI runner without
  interception. The first dependency resolution may need a retry if a proxy endpoint is flaky.
- The local reference build used JDK 17 (Temurin), Android SDK platform 36, build-tools 36.0.0,
  NDK 27.1.12297006 and Gradle 9.3.1 with `-PreactNativeArchitectures=arm64-v8a`. Output:
  `apps/android/android/app/build/outputs/apk/release/app-release.apk` (about 66 MB), verified
  with `apksigner verify --print-certs` and `aapt2 dump badging`.
- Expo prebuild regenerates `android/` and wipes previous build outputs; subsequent builds reuse
  Gradle caches. `pnpm install --frozen-lockfile --ignore-scripts --config.optional=false` can be
  used locally if the optional `@roamhq/wrtc` native download is slow or blocked; Android does not
  need it (it uses `react-native-webrtc`).

## Rollback

- **GitHub Release**: mark the broken release as pre-release and remove the assets, or publish a
  fixed release with a new tag. Do not rewrite published tags.
- **Server image**: redeploy the previous immutable version tag (`ghcr.io/vitaly3ds/dsh-pult/server:0.6.11-pult.N`);
  keep the data volume and `.env`. Never run `docker compose down -v` for an upgrade.
- **Plugin tarball / npm**: users reinstall the previous tarball/version; after npm publishing is
  enabled, `npm deprecate` the broken version and publish a patch.
- **Android**: users install the previous APK with the same package id (or reinstall; local app
  data may reset when the signing key changes). Keep every release APK in GitHub Releases.

## Public launch checklist

- [ ] `gh auth login` completed; repository is public under `Vitaly3DS/dsh-pult`.
- [ ] `main` CI is green (`hygiene`, `plugin`, mockup checks).
- [ ] No personal data, local paths, emails of contributors' workplaces, tokens or keystores in
      tracked files, history of our commits, screenshots or docs.
- [ ] README states the exact current status (no false claims about APK/npm/hosted service).
- [ ] Self-hosted flow tested end-to-end: plugin in DSH 0.3.0-rc.1 on Windows + Android device +
      server container, including approval and reconnect.
- [ ] Android APK installs on a clean device; package id `ru.dshpult.app`; launcher name «Пульт»;
      no upstream branding/URLs in the app UI beyond credited sources and technical compatibility.
- [ ] Server image is public on GHCR and deploy guide works on a fresh machine.
- [ ] SECURITY.md, PRIVACY.md, NOTICE.md, LICENSE are present and accurate.
- [ ] Issue templates, PR template, Dependabot and release workflow are active.
- [ ] Tagged pre-release builds APK, plugin tarball and server image successfully.
