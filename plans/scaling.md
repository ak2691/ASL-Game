# Scaling (later, only when needed)

Written Nov 28 2026. None of this is needed yet. Deploy as of today: `deploy/README.md`.

## Where we are

One Lightsail server ($7, 1 GB RAM, 2 vCPU) runs Caddy (HTTPS) → one Node process (web app + game server) →
Postgres, all in Docker. The image is built by GitHub Actions and stored on ghcr.io. Nightly DB dumps go to S3.

**What's in memory in that one process** (`server/index.ts`): rooms, the match queue, and who's connected
(`rooms`, `seatOfToken`, `wsOfToken`). This is the part that makes a second server hard, because two servers
wouldn't see each other's rooms or queue.

**What's already fine for many servers:** sign-in sessions are rows in Postgres (an opaque cookie that is
looked up per request), so any server can check them. Ratings, accounts and match history are in Postgres too.

## Do it in this order (cheapest first)

Each step should wait for a real sign: memory or CPU high, event-loop lag, players complaining about lag.
Measure first with `server/loadtest.ts` (run the server with `STATS=1`) to see how many rooms one box holds.

1. **Bigger box.** Lightsail 2 GB ($12), then 4 GB ($24). Rebuilding on a bigger plan is a snapshot and a
   restore. Goes a long way: a match is just a few small messages a second.
2. **Static files on a CDN.** Put CloudFront (or Cloudflare, free) in front of the web app's files: JS, models,
   sounds. Players far away load faster and the server only handles game traffic. Easy, and worth it early if
   players are spread across regions.
3. **Managed database.** Move Postgres to Lightsail managed DB or RDS when backups, upgrades and disk become a
   chore, or before adding a second game server. Gives automatic backups, point-in-time restore, failover
   (Multi-AZ, costs about double).
4. **Use both CPU cores.** Node runs game logic on one core. Several game processes on one box (one per core),
   with each room living in one process. Needs the same "room → process" routing as step 5, so it's a good
   rehearsal.
5. **Several game servers.** The real distributed step. See below.
6. **Regions.** Game servers in US / EU / Asia, so a match runs close to its players. Matchmaking prefers
   players in the same region. Mostly about ping, which matters a lot for parries and timing.

## Several game servers (step 5)

The rule: **a room lives on exactly one server**, and both players connect to that server. Don't try to share
one fight across servers; the fight loop must stay in one process.

- **Shared state in Redis** (ElastiCache or a small Redis container):
  - the match queue, so matchmaking sees everyone; one matchmaker picks pairs (or a lock so only one runs);
  - room code → server address, so "join by code" finds the right box;
  - who's online and on which server (friends list, invites);
  - pub/sub for messages that cross servers (invite a friend on another server, "match found").
- **Routing players to the room's server.** Either the matchmaker answers "connect to game-3.aslwizard.com"
  (simplest, common in games), or a load balancer routes by room code. Plain round-robin load balancing works
  for the lobby and API, not for joining a running room.
- **Load balancer.** AWS ALB (supports WebSockets) or Caddy/nginx in front. Health checks on `/healthz`.
  Sticky sessions aren't needed if players go straight to the room's server.
- **Deploys without ending matches.** Today `update.sh` waits until no match runs. With many servers: drain one
  (no new rooms, wait for current ones to end), update it, repeat. Rolling deploy.
- **Rate limits** (`hits` in `server/auth.ts`) are in memory; move them to Redis so the limit is shared.

## Auth: keep sessions in the DB

Stateless auth (JWTs) is often suggested for scaling, but our sessions already work across servers, since any
server can look them up in Postgres. JWTs would make sign-out and bans harder (a token stays valid until it
expires). If the session lookup ever gets heavy, cache it in Redis for a minute instead.

## Caching (Redis)

Only for things read often and changed rarely: leaderboards, profiles, the session lookup above. The fight
itself doesn't need a cache; it's already in memory.

## Availability

- **Today:** one server. If it dies, the game is down until it's rebuilt. Backups are in S3, so data is safe.
  Fine for now.
- **Cheap wins:** an uptime monitor (UptimeRobot, free) that emails when `/healthz` fails; a Lightsail
  snapshot schedule; a written "rebuild from scratch" checklist (mostly `deploy/README.md`) and test it once.
- **Real redundancy:** two or more game servers + managed DB with failover + load balancer health checks. If a
  game server dies, its running matches end, but new matches go to the others. Saving a running match to
  survive a crash is rarely worth it for short matches.

## Kubernetes

Only once there are many servers and several services (game servers, matchmaker, workers) to manage. Before
that, Docker Compose on a few boxes, or AWS ECS (simpler than Kubernetes), is enough. Game servers with rooms
are awkward in plain Kubernetes; Agones (a Kubernetes add-on for game servers) handles "don't kill a server
mid-match". Other managed options for game servers: AWS GameLift, Fly.io (per-region machines), Cloudflare
Durable Objects (one object per room).

## Other ideas worth knowing

- **Observability first:** logs in one place, metrics (rooms, players, tick lag, CPU), alerts. You can't scale
  what you can't see.
- **Queues for slow work:** e.g. replays or stats processing in a background worker, off the game server.
- **Read replicas** for Postgres if leaderboard/profile reads get heavy.
- **Autoscaling** game servers by player count (ECS/Kubernetes), keeping one spare.
