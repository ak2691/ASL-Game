# CDN and safety checklist

Setup: Cloudflare (free) in front of the Lightsail server, which runs Caddy -> game -> Postgres (deploy/README.md).

## 1. Put Cloudflare in front
1. Make a Cloudflare account and add your domain (free plan).
2. At your domain registrar, switch the nameservers to the two Cloudflare gives you. Wait until Cloudflare says "Active".
3. DNS: an `A` record for your domain (and `www` if used) to the Lightsail static IP, **Proxied** (orange cloud).
4. SSL/TLS -> Overview: **Full (strict)**. Never "Flexible" (it sends traffic to your server unencrypted and loops on Caddy's redirect).
5. SSL/TLS -> Edge Certificates: turn on Always Use HTTPS and minimum TLS 1.2.
6. Network: WebSockets **on** (it is by default). The game's `/ws` needs it.

## 2. Keep Caddy's certificate working
Caddy gets its own Let's Encrypt certificate. Behind Cloudflare, the simplest reliable option:
1. Cloudflare -> SSL/TLS -> Origin Server -> Create Certificate (15 years). Save the two files on the server.
2. In `deploy/Caddyfile`, inside the site block, add `tls /path/to/origin.pem /path/to/origin.key`, then restart Caddy.

## 3. Get players' real IPs (rate limits depend on it)
Behind Cloudflare every request seems to come from a Cloudflare IP, and the first `X-Forwarded-For` entry can be faked
by the player. In the Caddyfile, change `reverse_proxy app:8787` to:
```
reverse_proxy app:8787 {
	header_up X-Forwarded-For {http.request.header.CF-Connecting-IP}
}
```
Only do this after step 4, or anyone hitting the server directly could fake their IP.

## 4. Only Cloudflare may reach the server
Lightsail -> your instance -> Networking -> IPv4 firewall:
- Ports 80 and 443: allow only Cloudflare's ranges (https://www.cloudflare.com/ips/). Repeat for IPv6 if it's on.
- Port 22 (SSH): only your own IP, or use Lightsail's browser SSH.
- Delete every other rule (Postgres 5432 must never be open).

## 5. Caching and rate limits
1. Caching -> Cache Rules: path starts with `/mediapipe/` -> Eligible for cache, Edge TTL 1 month.
   (Caddy already sends a one-year `Cache-Control` for `/mediapipe/*` and `/assets/*`.)
2. Security -> WAF -> Rate limiting rules (free plan allows one): path starts with `/mediapipe/`, 20 requests
   per 10 s per IP -> Block.
3. Never cache `/api/*`, `/auth/*` or `/ws` (Cloudflare doesn't by default; don't add a "cache everything" rule).
4. Optional: Security -> Bots -> Bot Fight Mode on. If players get challenged, turn it off.

## 6. Check it
- `curl -I https://YOURDOMAIN/mediapipe/hand_landmarker-f16-v1.task` twice: the second shows `cf-cache-status: HIT`.
- `curl -I http://LIGHTSAIL_IP` from your PC should time out (step 4 works).
- Play an online match and sign in with Google: both still work.
- Google Cloud console -> OAuth client: redirect URI still matches your domain.

## 7. Money and accounts
- AWS Billing -> Budgets: a monthly budget (e.g. $20) with an email alert at 80%.
- MFA on: AWS root account, Cloudflare, domain registrar, GitHub, Google Cloud.
- Don't use the AWS root account day to day.

## 8. Ongoing
- Backups: `deploy/backup.sh` runs nightly; restore one to a test database every few months.
- Keep the server patched (`sudo apt upgrade`), and update Docker images with `deploy/update.sh`.
- `npm audit` in apps/web and server before releases.
