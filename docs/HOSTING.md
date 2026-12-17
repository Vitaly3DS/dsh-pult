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

### Signing in from the app

The preview app's sign-in screen asks for the server address, username and password. Enter the same
address as `DSH_SERVER_PUBLIC_URL` and the account from `.env`. The host plugin must point to the
same server URL in its Remote settings. Upstream OAuth buttons for the upstream hosted service are
not part of the ПУЛЬТ beta flow and will be removed or hidden for self-hosted servers that do not
advertise them.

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
