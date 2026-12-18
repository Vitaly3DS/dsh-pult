# Self-hosted ПУЛЬТ server

1. Install Docker (with Compose). On Windows/macOS launch Docker Desktop first.
2. Copy `.env.example` to `.env` and edit `DSH_SERVER_ACCOUNT`, `DSH_SERVER_PASSWORD`,
   `DSH_SERVER_PUBLIC_URL` and (for home Wi-Fi access) `DSH_SERVER_BIND=0.0.0.0`.
3. Run from the repository root:

   ```sh
   docker compose -f deploy/selfhosted/compose.yaml --env-file deploy/selfhosted/.env up -d --build
   ```

4. Open `DSH_SERVER_PUBLIC_URL` in a browser to see the server status page (or check
   `/healthz`). Point the DSH host plugin and the Android app at the same address and sign in
   with the account from `.env`.
5. For internet access use a VPS with HTTPS (Caddy/nginx) and WebSocket support for
   `/ws/v1/connect`. Never expose the raw Node port directly to the internet. See
   [docs/HOSTING.md](../../docs/HOSTING.md) for details.

Data is kept in the `pult-server-data` volume. Back up the volume and `.env` together; do not run
`docker compose down -v` on a live instance. Updating: `docker compose ... pull && docker compose ... up -d`.

## HTTPS examples

For a public domain, put Caddy or nginx in front of `127.0.0.1:8080`:

- [`Caddyfile.example`](Caddyfile.example) — automatic certificates and WebSocket proxying;
- [`nginx.conf.example`](nginx.conf.example) — TLS + `Upgrade`/`Connection` headers for
  `/ws/v1/connect`.

Replace `remote.example.com`, set `DSH_SERVER_PUBLIC_URL=https://remote.example.com`, configure
`DSH_SERVER_TRUSTED_PROXY_IPS` for your proxy peer address, and never publish the raw Node port.
The examples are starting points; check them on your own VPS and DNS/TLS setup.
