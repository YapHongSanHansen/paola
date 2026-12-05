# Deploying PaoLa

PaoLa is split in two:

- **Frontend on Vercel:** the pages and the map that players open on their phones.
- **API on the home server:** the database and live updates, at a hostname such as `https://paola-api.derek2403.win`.

The home server steps follow its deployment runbook: Docker Compose, the shared `proxy` network, Traefik on `127.0.0.1:8080`, and Cloudflare Tunnel. They don't change the server's setup.

Commands marked **Server** run over SSH on the home server. Do one stage at a time, and only move on once its check passes.

## Project summary

| Question | Answer |
| --- | --- |
| Project name | `paola` |
| Source | `https://github.com/YapHongSanHansen/paola` (public), branch `paolaV1` |
| Runtime | Node.js 24 (`node:24.15.0-alpine`), Next.js standalone server |
| Dockerfile | Yes, in the repo |
| Internal port | `3000`, listening on `0.0.0.0` |
| Domain | The API hostname, for example `paola-api.derek2403.win`. It must be in the server owner's Cloudflare account |
| Access | Public API, called from the Vercel frontend. Only sites listed in `PAOLA_ALLOWED_ORIGINS` can call it from a browser |
| Database | SQLite file inside the app container, with no separate database container and no database port |
| Persistent data | `/mnt/Storage1/app-data/paola/data` → `/app/data` |
| Backups | `/mnt/Storage1/backups/paola` → `/app/backups` |
| Container user | `node`, UID 1000 / GID 1000 |
| Health check | `GET /api/health` (built into `compose.yaml`) |
| WebSockets | No. Live updates use Server-Sent Events on `/api/live`, which work through Traefik and Cloudflare |
| Background workers, cron | None inside the app. A nightly backup cron job is set up on the host (stage 8) |

### Environment variables (`.env`)

| Variable | Secret? | Purpose |
| --- | --- | --- |
| `APP_DOMAIN` | No | API hostname Traefik routes to PaoLa |
| `PAOLA_ALLOWED_ORIGINS` | No | The Vercel site(s) allowed to call the API, comma-separated, e.g. `https://paola.vercel.app`. A `*` matches one part of a hostname, e.g. `https://paola-*.vercel.app` for preview links |

The server needs no API keys or secrets. The Google Maps key belongs to the frontend on Vercel (stage 7).

Never set `NEXT_PUBLIC_PAOLA_DEMO_CAPTURES` on the server or on Vercel. It lets the demo lap capture territory, which is only for local testing.

## 1. Get the code (Server)

```bash
set -e
git clone https://github.com/YapHongSanHansen/paola.git /srv/projects/paola
cd /srv/projects/paola
git checkout paolaV1
git log --oneline -1
```

## 2. Create the data and backup folders (Server)

The container runs as UID 1000. First check whether your own account already uses that UID:

```bash
id -u
```

If it prints `1000`, the folders you create are already owned correctly:

```bash
mkdir -p /mnt/Storage1/app-data/paola/data /mnt/Storage1/backups/paola
ls -ldn /mnt/Storage1/app-data/paola/data /mnt/Storage1/backups/paola
```

If it prints something else, give only these two folders to UID 1000:

```bash
sudo chown 1000:1000 /mnt/Storage1/app-data/paola/data /mnt/Storage1/backups/paola
```

## 3. Create `.env` (Server)

```bash
cd /srv/projects/paola
cp .env.example .env
chmod 600 .env
nano .env
```

Set `APP_DOMAIN` and `PAOLA_ALLOWED_ORIGINS`. Delete the Vercel-only lines. `.env` is already in `.gitignore`.

If you change `.env` later, run `docker compose up -d` to apply it.

## 4. Validate, build and start (Server)

```bash
set -e
cd /srv/projects/paola
docker network inspect proxy > /dev/null
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail=100
```

The first build takes a few minutes. Wait until `docker compose ps` shows the container as `healthy`.

## 5. Test through Traefik (Server)

Replace the hostname with your `APP_DOMAIN`:

```bash
curl -i -H 'Host: paola-api.derek2403.win' http://127.0.0.1:8080/api/health
curl -sN --max-time 3 -H 'Host: paola-api.derek2403.win' http://127.0.0.1:8080/api/live | head -c 120; echo
```

The first command should return `200` and `{"ok":true,...}`. The second should start with `event: snapshot`.

Check that your Vercel site is allowed (use your real Vercel address):

```bash
curl -s -i -X OPTIONS -H 'Host: paola-api.derek2403.win' -H 'Origin: https://paola.vercel.app' -H 'Access-Control-Request-Method: POST' http://127.0.0.1:8080/api/join | grep -i -E '^HTTP|access-control-allow-origin'
```

It should show `204` and your Vercel address. Don't add the Cloudflare hostname until all three work.

## 6. Publish through Cloudflare

In Cloudflare: **Networking → Tunnels → dereks-server → Routes → Add published application**

- Hostname: your `APP_DOMAIN`
- Service URL: `http://localhost:8080`

Then, from any computer:

```bash
curl -i https://paola-api.derek2403.win/api/health
```

## 7. Frontend on Vercel

In the Vercel project → **Settings → Environment Variables**, add:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_PAOLA_API_URL` | `https://paola-api.derek2403.win` |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Your existing Google Maps key |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Your Map ID, or leave unset |

Then redeploy, because `NEXT_PUBLIC_` values are built into the pages. With `NEXT_PUBLIC_PAOLA_API_URL` set, the Vercel copy switches its own `/api` routes off and uses the home server.

Next, in Google Cloud Console → **Credentials** → your Maps key → **Website restrictions**, add your Vercel address, e.g. `https://paola.vercel.app/*`. Otherwise the map won't load on the live site.

Make sure the home server's `PAOLA_ALLOWED_ORIGINS` has the same Vercel address.

Open the Vercel site on your phone, allow location, pick a runner name, and run a loop near APU.

## 8. Backups (Server)

Back up the database once by hand:

```bash
cd /srv/projects/paola
docker compose exec -T app node scripts/backup-db.mjs
ls -l /mnt/Storage1/backups/paola
```

Then add a nightly backup that keeps the last 30 days:

```bash
mkdir -p /srv/scripts/backups
cat > /srv/scripts/backups/paola-backup.sh <<'EOF'
#!/bin/sh
# Nightly PaoLa database backup; keeps 30 days of backups.
set -e
cd /srv/projects/paola
docker compose exec -T app node scripts/backup-db.mjs
find /mnt/Storage1/backups/paola -maxdepth 1 -name 'paola-*.db' -mtime +30 -delete
EOF
chmod 750 /srv/scripts/backups/paola-backup.sh
(crontab -l 2>/dev/null; echo "15 4 * * * /srv/scripts/backups/paola-backup.sh >> /srv/scripts/backups/paola-backup.log 2>&1") | crontab -
crontab -l
```

The `find … -delete` line removes only `paola-*.db` files older than 30 days in `/mnt/Storage1/backups/paola`.

Like everything on `/mnt/Storage1`, these backups sit in the same machine. For anything important, also copy them off the server.

### Restore

```bash
set -e
cd /srv/projects/paola
docker compose stop app
cp /mnt/Storage1/app-data/paola/data/paola.db /mnt/Storage1/app-data/paola/data/paola.db.before-restore
rm -f /mnt/Storage1/app-data/paola/data/paola.db-wal /mnt/Storage1/app-data/paola/data/paola.db-shm
cp /mnt/Storage1/backups/paola/paola-YYYY-MM-DD-HHMM.db /mnt/Storage1/app-data/paola/data/paola.db
docker compose start app
docker compose ps
```

## Updating (Server)

```bash
set -e
cd /srv/projects/paola
git pull
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

To roll back, check out the previous commit (`git checkout <commit>`) and run `docker compose up -d --build` again. The database is kept, because it lives in `/mnt/Storage1/app-data/paola`.

Never run `docker compose down -v`. PaoLa uses bind mounts, but the rule from the runbook still applies.

## Checklist

- [ ] `/srv/projects/paola` cloned, `.env` is mode 600
- [ ] `/mnt/Storage1/app-data/paola/data` and `/mnt/Storage1/backups/paola` exist and are owned by UID 1000
- [ ] `docker compose config --quiet` passes; container is `healthy`
- [ ] Only the `proxy` network; no `ports:` published
- [ ] Router and service name `paola` don't clash with another project
- [ ] Traefik Host-header test returns 200
- [ ] Cloudflare route → `http://localhost:8080`; public https works
- [ ] `PAOLA_ALLOWED_ORIGINS` has the Vercel address; CORS check returns 204
- [ ] Vercel has `NEXT_PUBLIC_PAOLA_API_URL` and the Maps key, and was redeployed
- [ ] Maps key allows the Vercel domain
- [ ] Nightly backup is in crontab and a manual backup succeeded
