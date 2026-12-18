# Hosting model for ПУЛЬТ

This document records how the pieces connect and what "usable by everyone" means in practice. It is
a decision record, not a promise that every item is already built.

## Two deployment profiles

| Profile | Who runs it | Account model | Status |
|---|---|---|---|
| **Self-hosted beta** | The user (Docker on a home PC, NAS/mini-PC or a small VPS) | One account per server (`DSH_SERVER_ACCOUNT` + `DSH_SERVER_PASSWORD`), any number of the owner's devices | Available in this repository — the inherited minimal server in `apps/server` |
| **ПУЛЬТ Cloud (managed)** | The ПУЛЬТ project / a service operator | Many independent accounts, email/OAuth sign-in, per-account relays | **Not built yet** — separate backend and funding/operations decision required |

### Why the self-hosted server is not a public cloud

The minimal server (`apps/server`) is intentionally a small, single-account server: one login from
environment variables, a JSON store, encrypted relay and optional WebRTC/TURN coordination. It is a
good fit for one owner and several devices (phone, tablet, laptop), including a small group sharing
one household PC. It is **not** suitable for anonymous internet sign-up: there are no self-service
accounts, password reset, per-user isolation, relay quotas, billing or abuse protection.

Mass-market "install the app, create an account, it just works" therefore needs a separate
multi-tenant service. It must not be faked by publishing a default server URL that does not exist.
Until such a service is operated, ПУЛЬТ is distributed as:

1. the host plugin for DeepSeek Harness;
2. the Android app;
3. this documented self-hosted server with a Compose file and environment template.

## Self-hosted quick start

The Compose file lives in [`deploy/selfhosted/compose.yaml`](../deploy/selfhosted/compose.yaml).
It builds from this repository or pulls the image published by our release workflow
(`ghcr.io/vitaly3ds/dsh-pult/server`). The image is not present in the registry until the first
successful release workflow run; building locally works immediately.

```sh
docker compose -f deploy/selfhosted/compose.yaml --env-file deploy/selfhosted/.env up -d --build
```

Before starting, copy `deploy/selfhosted/.env.example` to `deploy/selfhosted/.env` (never commit
`.env`) and set at least:

```dotenv
DSH_SERVER_ACCOUNT=owner@example.com
DSH_SERVER_PASSWORD=replace-with-a-long-random-password
DSH_SERVER_PUBLIC_URL=http://192.168.1.42:8080
DSH_SERVER_BIND=0.0.0.0
```

- `owner@example.com` and the long random password are credentials **you create** for your
  instance. They are not part of the repository. The server requires a password of at least 12
  characters.
- For a phone on the same Wi-Fi, set `DSH_SERVER_BIND=0.0.0.0` (LAN bind) and use the PC's LAN IP
  in `DSH_SERVER_PUBLIC_URL`. Open only the port you need on your local network.
- For access from anywhere, run the server on a VPS with a domain and HTTPS reverse proxy
  (Caddy, nginx), forward WebSocket upgrades for `/ws/v1/connect`, and set
  `DSH_SERVER_PUBLIC_URL=https://your-domain.example`. Do **not** expose the raw Node port to the
  public internet. Set `DSH_SERVER_TRUSTED_PROXY_IPS` only if you configure it deliberately.
  Ready-to-edit examples: [`deploy/selfhosted/Caddyfile.example`](../deploy/selfhosted/Caddyfile.example)
  (automatic TLS) and [`deploy/selfhosted/nginx.conf.example`](../deploy/selfhosted/nginx.conf.example)
  (TLS + WebSocket upgrade). They are examples, not tested against your domain/DNS.
- Data persists in the `pult-server-data` Docker volume. Back it up together with `.env` in a secure
  place; `docker compose down -v` deletes it.
- Verify the server: `curl http://127.0.0.1:8080/healthz` (or your HTTPS URL) should return OK.

The Compose file is a thin wrapper over `apps/server/compose.yaml` with our image name. The full
variable reference, TURN/STUN options and protocol notes are in
[`apps/server/README.md`](../apps/server/README.md).

### Route selection

The default with the minimal server is **Relay-only**: the phone and PC exchange end-to-end
encrypted traffic through your server. To enable direct `LAN → P2P → TURN` paths, configure
STUN/TURN variables in `.env` (for example your own coturn). Relay remains the fallback. Session
plaintext never reaches the server in either mode.


### One-scan QR onboarding (ПУЛЬТ 0.6.14+)

The desktop helper creates a short-lived one-time pairing code and prints a QR code in the
terminal; the Android app scans it with the camera and joins the same self-hosted account
without typing the server URL, email or password on the phone.

1. The server must be reachable from the phone at `DSH_SERVER_PUBLIC_URL`: for same-Wi-Fi use set
   `DSH_SERVER_BIND=0.0.0.0` and the PC LAN IP such as `http://192.168.1.42:8080`; for the internet
   use an HTTPS domain behind Caddy/nginx. Allow the port in the OS firewall for private networks.
2. Install the DSH host plugin (`dsh plugin --profile web add -w dsh-pult-host`), restart Harness and
   sign in to the same server in the plugin's Remote settings so the host is registered online.
3. On the PC run:
   ```sh
   node scripts/pult-pair.mjs --env-file deploy/selfhosted/.env --open
   ```
   It logs in with `DSH_SERVER_ACCOUNT`/`DSH_SERVER_PASSWORD`, calls `POST /api/v1/pairing/code`,
   prints the QR in the terminal and writes a 720 px `pult-pair-qr.png` (optionally opening it with
   `--open`; `--png <path>`/`--no-png` change the file). The payload is
   `pult://pair?url=<server>&code=<8 digits>`. The password stays out
   of the QR; the code is one-time, expires after 5 minutes and only its hash is held in server memory
   (server restart invalidates it).
4. In the Android app tap «Сканировать QR с компьютера», grant camera permission and scan the code.
   The app calls `POST /api/v1/auth/pair`, receives a normal account session, registers this phone as a
   client device and shows the online host from the PC.

Security notes: the QR is a bearer credential for the 5-minute window — do not stream it publicly;
the pairing endpoint is rate-limited per IP; codes are single-use. If the phone cannot reach the
server, check LAN, firewall and that `DSH_SERVER_PUBLIC_URL` matches the address the phone uses.
The helper also lists online DSH hosts from `/api/v1/account/devices` and prints a warning if no
host is online, so you do not scan a QR that would lead to an empty host list.
The helper is a desktop onboarding convenience; manual URL/email/password sign-in remains supported.

### Signing in from the app

The preview app's sign-in screen asks for the server address, username and password. Enter the same
address as `DSH_SERVER_PUBLIC_URL` and the account from `.env`. The host plugin must point to the
same server URL in its Remote settings. Upstream OAuth buttons for the upstream hosted service are
not part of the ПУЛЬТ beta flow and will be removed or hidden for self-hosted servers that do not
advertise them.

### 4G / outside home Wi‑Fi without a VPS and without a VPN app

The server on the PC is reachable only inside the home LAN while it uses a private address such as
`http://192.168.1.42:8080`. A phone on mobile data cannot route to RFC1918 addresses, so the
connection closes when Wi‑Fi is lost and reconnects only once the configured HTTPS endpoint is
reachable again. There is no way to make a LAN-only server reachable from mobile data without
some public rendezvous point — but you do **not** need to rent a VPS or install a VPN client on
the phone.

**Recommended: Cloudflare Tunnel (HTTPS URL only, no VPN app).** You need a domain on Cloudflare
for a permanent address; `cloudflared` runs on the PC and keeps the PC and tunnel running.

```powershell
winget install --id Cloudflare.cloudflared
cloudflared tunnel login
cloudflared tunnel create pult
cloudflared tunnel route dns pult pult.example.com
```

`%USERPROFILE%\.cloudflared\config.yml`:

```yaml
tunnel: pult
credentials-file: C:\Users\<you>\.cloudflared\<tunnel-id>.json
ingress:
  - hostname: pult.example.com
    service: http://127.0.0.1:8080
  - service: http_status:404
```

Run `cloudflared tunnel run pult` (or install it as a Windows service). In
`deploy/selfhosted/.env` set `DSH_SERVER_BIND=127.0.0.1` (do not expose 8080 on the LAN/firewall
when using the tunnel) and `DSH_SERVER_PUBLIC_URL=https://pult.example.com`, restart the server and
point the app/host plugin to the HTTPS URL. Cloudflare terminates TLS and forwards WebSockets; the
ПУЛЬТ Noise E2EE still protects prompt/file content from Cloudflare. For a one-off test,
`cloudflared tunnel --url http://127.0.0.1:8080` prints a temporary `https://….trycloudflare.com`
URL (it changes when restarted).

**Alternative without VPS: Tailscale / ZeroTier overlay.** Install Tailscale on the PC and on the
Android phone (the phone needs the VPN-profile client in this variant); both get private overlay
addresses. Run `tailscale serve --bg 8080` and use the printed HTTPS tailnet URL in
`DSH_SERVER_PUBLIC_URL`. No ports are opened on the router. Tailscale interfaces are already
recognised as P2P candidates in `docs/network.md`.

**Without any external endpoint:** no solution on 4G. Router port-forwarding + DDNS + Caddy/Let's
Encrypt works only with a public (non-CGNAT) IP and is less safe than a tunnel; a small VPS with
Caddy + the server Docker image is the predictable option if the PC may be switched off.

Checklist after either change: open `https://<your-url>/healthz` on the phone over 4G → `{"status":"ok"}`;
sign in again with the HTTPS URL; verify the host is online, send a test prompt, then switch
Wi‑Fi → 4G and wait for the reconnect (a new trust + Noise handshake is performed; in-flight
mutations with unknown results are not replayed). Do not use plain HTTP outside a trusted home
LAN: the app now shows a red warning for non-loopback `http://` servers, and the server logs a
startup warning.

### App lock and lost phone

Settings → Безопасность → «Блокировка приложения» enables a 4–6 digit PIN (PBKDF2-HMAC-SHA256,
salted, stored in SecureStore), optional biometrics, auto-lock on background and a «Заблокировать
сейчас» button. While enabled, the app sets `FLAG_SECURE` (no screenshots / hidden recent-apps
preview) and asks for a fresh PIN/biometric confirmation before creating folders/workspaces,
renaming/deleting a workspace, or answering an approval. App lock settings survive sign-out.
If the phone is lost: use «Мои устройства» in the app/server console to revoke the device, then
change `DSH_SERVER_PASSWORD` and restart the server; the revoked phone cannot reconnect.

### Several servers on the phone and a second computer (for example the GoPdf server)

In the phone app open **Settings → Серверы ПУЛЬТ** (also reachable from «Сменить сервер» on the
login screen → «Серверы ПУЛЬТ»). The manager shows the current server, saved profiles, and
**Добавить сервер**: enter a friendly name and the URL of the self-hosted ПУЛЬТ server, then
«Сохранить и подключиться». Profiles live only in Keystore-backed storage on that phone — URLs
are not baked into the app, not committed to git and not logged. Switching to another profile
clears the old server's tokens, pinned hosts and device credentials and asks you to sign in
again; credentials are never shared between servers.

There are two ways to reach a project on another machine (such as the GoPdf server):

1. **One ПУЛЬТ server, several hosts (recommended).** Both the home PC and the GoPdf server run
   DeepSeek Harness + `dsh-pult-host` and point to the *same* HTTPS server URL; the phone signs
   in once to that server and sees both computers in the host switcher (`ПУЛЬТ Host`, `GoPdf`,
   …). The GoPdf server only needs outbound HTTPS to the ПУЛЬТ server (no inbound port). Note:
   a LAN-only URL such as `http://192.168.1.42:8080` cannot be reached from a remote server —
   use the HTTPS tunnel/VPS endpoint described above for all three devices.
2. **Separate server on/for the GoPdf machine.** If the GoPdf server has its own ПУЛЬТ server,
   add its HTTPS URL as a new profile in **Серверы ПУЛЬТ** and sign in to that account. The app
   will use only that server while the profile is active.

On the DSH/computer side:

1. Install DSH and the host plugin on that machine (`dsh plugin --profile web add -w dsh-pult-host`),
   restart DSH and open the plugin settings in DSH Web.
2. Fill the now described fields: **serverUrl** = the same HTTPS URL you enter on the phone;
   **deviceName** = e.g. `GoPdf`; **role** = `host`; **enabled** = on. Save and restart DSH.
3. Authorize the host under your account from the Remote panel (or
   `DSH_REMOTE_SERVER=https://<your-server> dsh-pult-host login`), then check
   `dsh-pult-host status` / the device list.
4. Keep this address only in the phone profile and the local DSH config on that machine; do not
   put real server addresses or tokens into the public repository or CI variables.

To sign the phone in by QR: in the DSH plugin login form (or the authorized plugin settings card) enter the server login and password and press **«Показать QR-код для телефона»**. The QR carries a one-time `pult://pair` code and the phone-reachable URL shown in «Адрес сервера для телефона» (auto-detected LAN IP when DSH connects to `127.0.0.1:8080`; replace it with your HTTPS URL for 4G). Scan it in ПУЛЬТ via «Сканировать QR с компьютера». The screen inside the sidebar monitor icon turns green while a client is connected.

## Multi-tenant backend requirements (future ПУЛЬТ Cloud)

If we decide to operate a public service, the backend needs its own design, repository or
service agreement, threat model and budget. Minimum requirements:

- **Accounts**: registration with email verification or OAuth, secure password hashing, password
  reset, MFA optional, account deletion, clear separate privacy policy and retention rules.
- **Device identity**: per-device keys generated on the device, per-account membership, device
  list, revocation, and no server-side plaintext storage of conversation content.
- **Relay**: horizontally scalable encrypted WebSocket relay with per-account and per-connection
  limits, backpressure, abuse detection and rate limits; TURN service for NAT traversal.
- **Protocol compatibility**: speak the ПУЛЬТ fork's Remote protocol (inherited from
  `ds-harness-remote`); the minimal single-account server is not extended in ways that violate the
  upstream repository contract without an explicit fork decision.
- **Operations**: domain + TLS, monitoring without content logging, backups, incident response,
  vulnerability disclosure, jurisdiction/legal review.
- **Distribution dependencies**: service URL(s), OAuth clients, APK build configuration, shop
  accounts (if any), privacy policy and support process.

Until this exists, self-hosting is the supported path for everyone; the README and the app must
say so plainly instead of pointing users to a foreign server or a non-working default.

For the managed multi-tenant option, see the architecture, trust boundaries, data model, abuse
controls and delivery gates in [CLOUD-MODEL.md](CLOUD-MODEL.md). It is a design document only —
nothing in it is operated or implemented.

## Open decisions for the owner

1. Pick a public domain (for example `pult.example`) and where the managed service will be hosted
   (VPS provider/region) — not required for the self-hosted beta.
2. Decide whether to run a managed cloud at all, or keep ПУЛЬТ a self-hosted-first open-source
   project with optional third-party compatible hosting.
3. Provide a production Android signing keystore via GitHub Actions secrets (never commit it).
4. Authenticate GitHub CLI on the publishing machine (`gh auth login`) before creating the remote
   repository and pushing.
