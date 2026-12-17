# ПУЛЬТ Cloud — architecture model for a managed service

Status: **design only, not implemented and not operated.** This document describes what "ПУЛЬТ
for everyone in five minutes" requires beyond the self-hosted beta in [HOSTING.md](HOSTING.md).
It is a decision and scoping input for the owner, not a promise of a launch date or price.

## 1. Two products, one protocol

| | Self-hosted beta (available) | ПУЛЬТ Cloud (future managed service) |
|---|---|---|
| Operator | The user | ПУЛЬТ project / a company running it |
| Accounts | One account per server via `.env` | Many independent accounts, self-registration |
| Server location | User's PC, NAS or VPS | Managed region(s) |
| Sign-in | Login/password of the instance | Email OTP / OAuth (GitHub, Google), optional passkeys |
| Devices | Owner's devices | Per-account devices, revocation, recovery |
| Support/billing | Community | Support process, quotas, optional paid tiers |
| Data | User controls volume and backups | Operator holds account and connection metadata under a published privacy policy |

Both speak the same ПУЛЬТ wire protocol (the fork of the DSH Remote protocol): host and clients
still establish `Noise_IK_25519_ChaChaPoly_SHA256` end to end. A managed cloud changes account
management, relay capacity and operations, not the promise that the relay cannot read sessions.

## 2. Actors and trust boundaries

| Actor | Knows | Must not learn |
|---|---|---|
| Phone/tablet client | Device private key, access token, session content | Other accounts' devices or traffic |
| Host plugin (user PC) | Host private key, local agent sessions, files, terminal output | Cloud operator secrets |
| Edge / API | Public keys, account identifiers, OAuth tokens, session tokens (hashed at rest) | Passwords in plaintext, conversation content, file contents |
| Relay fleet | Routing ids, connection metadata, ciphertext sizes/timing, IP addresses | Noise session keys, prompts, replies, tool output |
| TURN/coturn | Forwarded DTLS/SRTP packets and source/destination IPs | Session plaintext (DTLS terminates on the devices) |
| Billing/email providers | Email, invoice attributes | Device keys, prompts, files |
| Operators (humans) | Operational metrics; support actions under audit | Plaintext sessions or credentials |

The self-hosted server is intentionally single-account and must stay small. Multi-tenant logic
belongs in a **separate service/repository** from the DSH host plugin; the public fork keeps the
plugin and the minimal server only. This keeps the plugin attack surface small and lets the
managed service scale and be patched independently.

## 3. Managed architecture (recommended shape)

```
 Android client ──HTTPS/WSS──┐                         ┌── OAuth providers / email OTP
      │                     ▼                         ▼
      │              Edge TLS + WAF ──► Auth / Account API ──► Postgres (accounts, devices,
      │              (Caddy/Cloudflare)   (sessions, revoke)     keys, subscriptions, audit)
      │                     │
      │                     ├──► Relay gateway (N × stateless-ish WS pods)
      │                     │        │  routes ciphertext by device/connection id
      │                     │        └── bus (Redis/NATS) or account-shard routing
      │                     └──► TURN coordination API ──► coturn (UDP/TCP/TLS)
      │
 Host plugin (PC) ──outbound WSS──► Relay fleet + TURN   (host never opens inbound ports)

 Push: attention webhook ──► zero-plaintext notification fan-out (FCM/APNs/UnifiedPush)
 Ops:  metrics, logs (no content), traces (no payloads), backups, on-call alerts
```

Recommended components:

- **Edge:** TLS 1.2+, HSTS, HTTP→HTTPS redirect, request size and rate limits, bot/abuse controls;
  WebSocket upgrade for `/ws/v1/connect` (40+ s idle tolerance or application heartbeats).
- **Account API:** stateless service behind the edge; Postgres is the source of truth; sessions via
  short-lived access tokens + rotating refresh tokens stored hashed; rate limits in Redis.
- **Device directory:** per account list of devices with public identity keys, roles, label,
  created/last-seen, status (`active`, `revoked`), and audit entries. Private keys are generated on
  devices and never sent to the server. Revocation is immediate and tombstoned so an old device id
  cannot silently register again.
- **Relay fleet:** connections from host and client are routed by device/connection id. Two
  implementation options: (a) consistent-hash each account to one relay pod with a shared session
  directory, or (b) accept on any pod and forward frames over a NATS/Redis stream to the pod that
  holds the peer. Start with one region and option (a); measure. The relay must remain a
  **blind forwarder**: fixed frame size caps, per-connection quotas, backpressure, no payload
  logging, no decryption or inspection beyond routing metadata.
- **TURN:** coturn with short-lived REST credentials minted by the API for authorized device pairs;
  stop-gap/deploy per region; Relay remains the always-available fallback.
- **Push:** optional attention notifications carry an opaque signal (or minimal zero-plaintext
  digest already supported by the server). No prompts/source in push payloads; providers see
  device tokens, so document them as subprocessors.
- **Data stores:** Postgres for accounts/devices/billing/audit; Redis/NATS for ephemeral routing
  and rate limits; no session-content object storage. Backups encrypted, tested restores, retention
  policy. Secrets in a managed secret store/KMS, never in the repo.

## 4. Account and device lifecycle

1. **Sign up/sign in:** email one-time link/OTP or OAuth (GitHub, Google); email verification;
   session cookie/token; optional 2FA/passkeys later. Support GDPR-style export and deletion.
2. **Register host/client:** device creates keys locally; registers public key + name + platform
   with a short-lived one-time enrollment token; account membership is checked server-side; trust
   is pinned on first pairing with safety-number confirmation in the UI.
3. **Connect:** client lists devices for its account; establishes encrypted session through the
   best available path (`LAN → P2P → TURN → RELAY`); server only authorizes the pair and relays
   ciphertext.
4. **Revoke:** user or support (with audit + user notification) revokes a device; tokens and
   access/refresh credentials stop working; tombstone prevents re-registration with the old id.
5. **Delete account:** soft-delete grace window (e.g. 14–30 days), then erase metadata; devices
   keep local data; published privacy policy explains what remains in backups for how long.

## 5. Abuse, quotas and reliability

- Per-account and per-IP sign-up/login rate limits, disposable-email blocking, CAPTCHA on abuse
  signals; OAuth bot mitigations; locked-account recovery support process.
- Relay limits: concurrent connections per account/device, bytes and frames per second, upload
  caps (relay/TURN 20 MiB per file or 100 MiB on member connections as inherited; align with the
  final product tiers), idle timeouts, slow-consumer disconnect, stale-frame dropping.
- Ensure a malicious account cannot exhaust the relay or TURN pool: per-tenant quotas, fair
  queuing, circuit breakers, TURN credential TTL 60–3600 s.
- Availability target for beta hosted: best effort, transparent status; SLOs defined only after a
  load test. RPO/RTO for metadata; session content is not stored so it cannot be backed up.
- Observability without content: counters, connection phases, route distribution, handshake
  failures, error codes; logs scrub tokens, device keys, prompt text and paths.

## 6. Billing and packaging (optional, later)

- Free tier may include a small number of devices and relay time with hard caps; paid tiers for
  more devices/bandwidth/TURN; taxes and receipts via a merchant-of-record (Stripe Paddle/etc.).
- The host plugin and Android app must not hard-code paid-plan links or depend on billing to work
  with a self-hosted server. Billing is web/API only; no card data touches our services.
- No ads, no sale of metadata, no content-based analytics. Pricing is a business decision and is
  intentionally absent from this repository.

## 7. Domains, endpoints and app defaults

When a managed service exists, publish stable endpoints (example placeholders only):

- `https://cloud.pult.example` — control API + WebSocket relay gateway (`/healthz`, `/api/v1/*`,
  `/ws/v1/connect`); `turn:` / `turns:` endpoints for coturn.
- The Android build may then default to that URL **only** after the service is live, monitored,
  and the privacy policy is published. Until then the app keeps the neutral placeholder
  `https://remote.example.com` and the plugin defaults to `http://127.0.0.1:8080`.
- Builds must make the server address visible in settings; users can always switch to their own
  self-hosted server.

## 8. Delivery plan and exit gates

| Phase | Deliverable | Exit gate |
|---|---|---|
| P0 (done/available) | Self-hosted minimal server + compose + HTTPS examples | Fresh VPS/host quick start works; 111 server tests; smoke test |
| P1 | Beta on a single small VPS for invited testers (still one account per instance or manual accounts) | Real-device E2E through LAN/TURN/relay; logs scrubbed; backups tested |
| P2 | Managed account API + device directory + relay gateway MVP in a separate repository | OWASP ASVS-style review, auth/abuse tests, load test at target concurrency, privacy policy, incident runbook |
| P3 | Public sign-up, billing, status page, support process | 30 days beta with monitored SLOs, deletion/export tested, security review passed |

Nothing in P2/P3 is built in this repository. The owner must decide whether to fund and operate a
managed service or keep ПУЛЬТ self-hosted-first with optional compatible third-party hosting.
Until then the README says plainly: self-hosted beta, no ПУЛЬТ Cloud account exists.

## 9. Open questions for the owner

1. Jurisdiction, hosting region and payment entity for a managed service.
2. Domain name (not chosen; all examples use `.example`).
3. Budget for a VPS/relay/TURN fleet and who handles support/abuse reports.
4. Whether to sign up for an app-store merchant account later; APK distribution can start on
   GitHub Releases without it.
5. Support SLA and data-retention numbers for the public privacy policy before launch.
