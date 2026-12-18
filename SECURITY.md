# Security Policy

ПУЛЬТ lets a phone control an agent with access to files and a terminal on a personal computer.
Security reports are taken seriously and handled before public disclosure.

## Supported versions

| Version | Status |
|---|---|
| Pre-alpha development branch / `main` | Supported for security fixes |
| First public preview (when released) | Will be listed here |
| Inherited upstream tags before the first ПУЛЬТ release | Not supported by the ПУЛЬТ maintainers — report to upstream when the issue is purely upstream |

Please make sure the issue still reproduces on the latest `main` before reporting.

## Reporting a vulnerability

**Do not open a public issue for a vulnerability.** Use GitHub private vulnerability reporting:
open the repository's **Security → Report a vulnerability** form at
<https://github.com/Vitaly3DS/dsh-pult/security/advisories/new> (available once the repository is
published; GitHub may ask you to sign in).

Include, as far as possible:

- a short description of the issue and the affected component (Android app, host plugin, server,
  web mockup or documentation);
- reproduction steps or a proof-of-concept, and the version/commit you tested;
- impact: what an attacker can read, change or run;
- any suggested mitigation;
- optionally your name/handle for acknowledgement — or leave it anonymous.

Never include real access tokens, device private keys, passwords, full real conversations or
personal data in a report. Redact logs.

We aim to acknowledge reports within a few days, triage them, and coordinate a fix and disclosure
timeline with you. This is a volunteer project; response times may vary. Please allow at least 90
days before public disclosure, or until a fix is released, whichever comes first.

## Scope highlights

Especially interesting areas:

- end-to-end encryption and identity pinning (`packages/crypto`, `packages/protocol`,
  `packages/webrtc`, `packages/p2p`);
- host/plugin authentication, origin checks, one-time pairing and device revocation;
- the self-hosted server (`apps/server`): authentication bypass, relay data leakage, replay of
  mutations or approvals, credential logging;
- Android app: local credential theft, insecure storage, unintended external network calls, deep
  link abuse, exported components, foreground service and notification leaks;
- supply-chain risks in our release pipeline: unsigned or substituted artifacts, leaked signing
  keys, over-privileged workflow tokens.

Out of scope: denial of service requiring physical access to an unlocked device, issues that
require a rooted device or the user's own valid credentials with no additional impact, reports
about upstream-only code that is unreachable in this fork, and automated scanner output without
a concrete reproducible impact.

## Safe operability notes for self-hosters

- Put the self-hosted server behind HTTPS (reverse proxy) whenever it is reachable beyond a
  trusted LAN; set a long random password; never expose the raw Node port to the public internet.
- Keep `apps/server/.env` and any signing keystore out of git; file permissions should allow only
  the service user to read them.
- Rotate and revoke devices in the server's device page after losing a phone.
- Verify checksums and signatures of release artifacts before installing an APK.

## Optional encrypted email / key

There is no PGP key at this time. GitHub private advisories are the preferred channel. If the
repository is not yet reachable, open a minimal public issue asking for a private channel without
sensitive details.
