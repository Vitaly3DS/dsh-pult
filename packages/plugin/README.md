# ПУЛЬТ — host plugin for DeepSeek Harness

**ПУЛЬТ** connects an Android phone to DeepSeek Harness on your computer over an end-to-end
encrypted channel. This package is the DSH host plugin: it runs inside Harness, creates an
outbound connection to the server you choose, and lets paired devices read sessions, send
messages, switch models, answer approvals and questions, and work with workspace files.

This is an independent community fork of
[ds-harness-remote](https://github.com/liguobao/ds-harness-remote) `v0.6.11`, licensed under MIT.
It is not an official DeepSeek product and is not affiliated with upstream.

## Status

**Developer preview.** The package is `dsh-pult-host` (DSH bundle id `ru.dshpult.host`, CLI
`dsh-pult-host`). Version `0.6.25` is published on npm with SLSA provenance via GitHub Actions
Trusted Publishing — install it directly into a DSH profile:

```sh
dsh plugin --profile web add -w dsh-pult-host
```

The same version is attached to the GitHub Release as `dsh-pult-host-0.6.25.tgz`. Versions `0.6.12`, `0.6.13` and
`0.6.14` were published by GitHub Actions Trusted Publishing; `0.6.11` was the first manual npm publication.

## Server model

ПУЛЬТ is self-hosted first. Point both the host plugin and the Android app at the same
self-hosted server (default in `cordis.patch.yml`: `http://127.0.0.1:8080`; change it to your
LAN/VPS address). See the repository guides:

- [Self-hosting guide](https://github.com/Vitaly3DS/dsh-pult/blob/main/docs/HOSTING.md)
- [Project README](https://github.com/Vitaly3DS/dsh-pult/blob/main/README.md)
- [Security policy](https://github.com/Vitaly3DS/dsh-pult/blob/main/SECURITY.md)

Upstream hosted services and paid plans are not part of ПУЛЬТ. Self-update checks target
`dsh-pult-host`; the plugin no longer advertises upstream membership links.

## Install (after npm publication)

In DeepSeek Harness Desktop open **Extensions → Plugin management → Install from npm** and enter
`dsh-pult-host`; restart Harness and open **Remote** in the sidebar. From the command line:

```sh
dsh plugin --profile desktop add -w dsh-pult-host
# or
dsh plugin --profile web add -w dsh-pult-host
```

Until npm publication, use the GitHub Release tarball or the repository root as described in the
main README.

## Connect this computer as a host (clear DSH-side settings)

Use this when the phone should control sessions and files on this computer — for example a
home PC or a remote project server such as GoPdf. Only outbound HTTPS to the ПУЛЬТ server is
needed; do not open an inbound port on this computer.

1. Install the plugin into the DSH profile that runs here (`dsh plugin --profile web add -w dsh-pult-host`;
   restart DSH). If DSH itself is not installed yet, install DSH first.
2. Open the plugin settings in DSH Web. Every key now has a human description:
   - **serverUrl** — address of your self-hosted ПУЛЬТ server. It must match the address on the
     phone. For the internet and 4G use `https://…` (for example a Cloudflare Tunnel or a VPS);
     plain `http://…` only for a trusted home LAN.
   - **deviceName** — the name your phone shows for this computer, e.g. `GoPdf` or `Home PC`.
   - **role** — `host` to let the phone control this computer (default), `client` to only reach
     other hosts, `both` for both roles.
   - **enabled** — must stay on.
   - **terminal.enabled / remoteTools.enabled / hostControl.enabled** — turn remote terminal,
     remote tools and control of this host on or off.
   - **forceRelay** — keep off normally; turn on if direct WebRTC connections fail on this network.
3. Save/restart DSH when asked. Authorize this host under your account in the Remote sidebar, or
   run `DSH_REMOTE_SERVER=https://<your-server> dsh-pult-host login`; verify with
   `dsh-pult-host status` and the server's device list.
   In the login panel you can also enter the server login and password and press **«Показать QR-код для телефона»**: the QR signs the ПУЛЬТ app in to the same account. The «Адрес сервера для телефона» field is prefilled with the PC's LAN address when DSH is connected to `127.0.0.1` — replace it with your public HTTPS URL for 4G. Scan the QR in ПУЛЬТ via «Сканировать QR с компьютера». Once a phone is connected, the screen inside the sidebar monitor icon is filled green.
4. On the phone use the same server address (`Settings → Серверы ПУЛЬТ → Добавить сервер` if it
   is not saved yet), sign in to the same account and pick the `deviceName` in the host switcher.

Keep real server addresses and tokens in the local DSH profile and SecureStore on the phone only:
never add them to the public repository, release variables or shared logs. If two computers must
appear together, point both to the same HTTPS ПУЛЬТ server; if the remote machine has its own
server, add its URL as a separate profile on the phone (each server needs its own sign-in).

## Host permissions and safety

- The host checks account membership and the locally trusted device identity.
- The remote terminal runs as the host user and is independent of per-action Agent approvals; it
  can be disabled in the plugin settings on the host.
- Session content is encrypted end to end; the server relays ciphertext.
- Never share tokens, private keys, pairing codes or conversation content in issues or logs.
  Report vulnerabilities privately per the [Security policy](https://github.com/Vitaly3DS/dsh-pult/blob/main/SECURITY.md).

## Localization

The wordmark **ПУЛЬТ** and launcher name **Пульт** stay in Russian in every locale; the rest of
the UI and documentation are localized (Russian and English are the required locales for the MVP).

## License

MIT — see [LICENSE](https://github.com/Vitaly3DS/dsh-pult/blob/main/LICENSE) and
[NOTICE](https://github.com/Vitaly3DS/dsh-pult/blob/main/NOTICE.md).
