# Privacy

**ПУЛЬТ is built for self-hosting and local control.** This document explains what data the
project handles and what it does not do. It is not legal advice.

## What the project does not do

- No third-party analytics, advertising or tracking SDKs are included in the ПУЛЬТ components.
- The project does not operate a hidden central service in this beta: there is no ПУЛЬТ Cloud
  account and no ПУЛЬТ-operated relay at this time. Any server you connect to is either one you
  run yourself or one whose address you explicitly choose.
- The project never asks you to send passwords, private keys, tokens or conversation contents to
  the maintainers. Never include them in issues, pull requests or screenshots.

## Data handled by the Android app

- **Server account and device credentials**: a login name, password (sent to the server you
  configure), device key pair and access/refresh tokens. Device keys and tokens are stored in
  device-protected storage (Keystore-backed secure store / encrypted local storage). They are
  used only to authenticate to the server and establish the encrypted channel.
- **Session data**: prompts, assistant replies, tool calls, approvals and questions are processed
  on the host computer and sent to the phone inside the end-to-end encrypted channel. A local
  cache may store recent conversation entries on the device for offline reading and is cleared
  on sign-out/local reset.
- **Diagnostics**: local connection logs can be enabled for troubleshooting and exported by you
  manually. They must not include tokens, private keys, approval codes, prompts or tool output;
  if you share a log, review it first.
- **Network connections**: the app connects to the server URL you enter. The default value is a
  neutral placeholder (`https://remote.example.com`) and is not an upstream service; replace it
  with your own server before signing in. OAuth/QR sign-in is offered only according to what the
  selected server advertises, and update checks query the `dsh-pult-host` npm package when the
  inherited update check is enabled. No ПУЛЬТ-operated server exists in this beta.

## Data handled by the host plugin

The plugin runs inside DeepSeek Harness on your computer. It keeps an outbound connection to the
server you configure and stores device credentials locally in your DSH home directory. Session
content is read through DSH APIs and sent to paired clients only over the encrypted channel. The
relay/server cannot decrypt session traffic. No session content is written to plugin logs by
design; debug logging is opt-in and should be disabled after troubleshooting.

## Data handled by the self-hosted server

The minimal server stores an account configured in `.env` (one account per instance), hashed
device records, public keys and connection metadata needed for authorization and relay. It does
not store conversation plaintext. Its data lives in a Docker volume or the path selected by
`DSH_SERVER_DATA_FILE`; the operator (you) controls backups and retention. See
`apps/server/README.md` for details.

## Data handled by the design mockup

`design/mockup.html` is a static local file. It makes no network requests and contains only
fictional, neutral demo data (`owner`, `C:\Projects\dsh-pult`, `remote.example.com`).

## Your choices

- **Host it yourself** on your LAN or VPS and keep full control of the server data.
- **Revoke a lost device** on the server's device page; revoke access and rotate the server
  password if compromised.
- **Delete local data** by signing out and clearing app storage, or deleting the server data
  volume/state file.
- **Ask questions or request removal** of data you believe we hold: the project itself should
  hold none. Use the repository issues for non-sensitive privacy questions.

## Future hosted service

If a hosted ПУЛЬТ Cloud is launched, it will have a separate, explicit privacy policy describing
account data, relay metadata, retention and deletion before any data is collected. No such
service exists today.

_Last updated: 2026-12-17._
