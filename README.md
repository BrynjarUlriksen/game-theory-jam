# Game Theory Jam

Small Next.js app for a monthly game theory meetup: leaderboard, program, meeting archive, player stats and an admin panel.

Stack: Next.js 16 (App Router, Cache Components), React 19, Tailwind v4, Drizzle ORM + postgres-js, Postgres (Neon in prod, Docker locally), vitest.

## Local setup

```bash
cp .env.example .env
pnpm install
pnpm dev:demo    # Postgres on :5433 + migrate + fake season + dev server
```

Other modes:

```bash
pnpm dev:fresh   # keep current local data
pnpm db:demo     # reset local DB to the fake season (5 done, 1 live, mellomspill, adjustment)
pnpm db:reset    # wipe local DB + empty season (local only)
pnpm db:seed     # empty season: 12 planned meetings + linked mellomspill (skips if meetings exist)
pnpm db:down     # stop Postgres (data stays in the docker volume)
```

`db:demo` wipes every table and refuses any host other than localhost, so it never touches Neon.

Host: open `/admin/inn` with `ADMIN_PIN`. Players: open `/meg` with a personal PIN. Use `/meg?mote=1` for the meeting 1 invitation. The old shared site PIN does not grant access.

## Run an evening

Use /admin. Open the projector with Åpne storskjerm. Close voting, check attendance and click Start kvelden. The projector shows the question first. Use Vis resultat, then Vis teori. The host page controls phone input, pairs and results. Use Avansert for corrections.

New meetings use the code in src/config/games.ts. Start saves that evening’s rules, games and slides. Existing live and finished meetings keep their saved program. Ballots stay separate because they open before the meeting.

## Environment variables

| Variable         | Required | Description                                                                                         |
| ---------------- | -------- | --------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`   | yes      | Postgres connection string. Set automatically by the Neon integration on Vercel.                     |
| `ADMIN_PIN`      | no       | Overrides the built-in host PIN in any environment. |
| `COOKIE_SECRET`  | yes      | Secret that signs the access cookies. Use a long random string in prod.                              |
Personal player PINs are stored in Postgres. Use the host player panel to manage them.

Changing `ADMIN_PIN` ends host sessions. Changing a player PIN ends that player’s session. Changing `COOKIE_SECRET` ends all sessions.

## Scripts

| Script             | What it does                                            |
| ------------------ | ------------------------------------------------------- |
| `pnpm dev`         | Start the dev server.                                   |
| `pnpm test`        | Run the scoring unit tests (vitest).                    |
| `pnpm db:generate` | Make a new migration in `drizzle/` from `src/db/schema.ts`. |
| `pnpm db:migrate`  | Apply migrations to `DATABASE_URL`.                     |
| `pnpm db:seed`     | Insert 12 planned meetings and their mellomspill. Skips when meetings exist. |

## Structure

- `src/proxy.ts`: host-only by default. Host data reads and writes recheck the host session. `/meg` verifies the player session and loads only eligible open prompts.
- `src/config/players.ts`: hardcoded players. `src/config/rules.ts`: drop rules and points tables.
- `src/lib/scoring.ts`: pure scoring logic, tested in `src/lib/scoring.test.ts`. Points are computed from placements and never stored.
- `src/lib/data.ts`: loads all data and maps it to the scoring input. The data set is tiny, so pages load everything per request.
- `src/app/(site)`: host-only meeting and season pages. `src/app/skjerm`: projector leaderboard (also `/?skjerm=1`). `src/app/admin`: admin panel; every write adds a row to `audit_log`.

## Deploy to Vercel

1. Import the repo in Vercel (framework preset: Next.js).
2. Storage → Marketplace → add **Neon** and connect it to the project. This sets `DATABASE_URL`.
3. Project settings → Environment Variables: set `COOKIE_SECRET`. Set `ADMIN_PIN` only to override the default.
4. Run the migrations and the seed against Neon from your machine:
   ```bash
   vercel env pull .env.production.local
   DATABASE_URL="$(grep ^DATABASE_URL .env.production.local | cut -d= -f2- | tr -d '"')" pnpm db:migrate
   DATABASE_URL="..." pnpm db:seed
   ```
   Use the unpooled Neon URL for migrations if the pooled one gives errors.
5. Deploy. Run `pnpm db:migrate` again after each schema change.
