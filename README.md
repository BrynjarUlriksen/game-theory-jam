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
pnpm db:seed     # empty season: 8 planned meetings + first mellomspill (skips if meetings exist)
pnpm db:down     # stop Postgres (data stays in the docker volume)
```

`db:demo` wipes every table and refuses any host other than localhost, so it never touches Neon.

Open http://localhost:3000 and enter the site PIN (default `1337`). Admin is at `/admin` (PIN from `ADMIN_PIN`, default `42069`).

## Environment variables

| Variable         | Required | Description                                                                                         |
| ---------------- | -------- | --------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`   | yes      | Postgres connection string. Set automatically by the Neon integration on Vercel.                     |
| `SITE_PIN`       | no       | PIN for the whole site. Default `1337`.                                                              |
| `ADMIN_PIN`      | no       | PIN for `/admin`. Default `42069`.                                                                   |
| `COOKIE_SECRET`  | yes      | Secret that signs the access cookies. Use a long random string in prod.                              |
| `PLAYER_PINS`    | later    | JSON with personal 3-digit PINs, for example `{"brynjar":"123"}`. Keys are ids in `src/config/players.ts`. |

Changing `SITE_PIN`, `ADMIN_PIN` or `COOKIE_SECRET` logs everyone out.

## Scripts

| Script             | What it does                                            |
| ------------------ | ------------------------------------------------------- |
| `pnpm dev`         | Start the dev server.                                   |
| `pnpm test`        | Run the scoring unit tests (vitest).                    |
| `pnpm db:generate` | Make a new migration in `drizzle/` from `src/db/schema.ts`. |
| `pnpm db:migrate`  | Apply migrations to `DATABASE_URL`.                     |
| `pnpm db:seed`     | Insert the 8 planned meetings and the first mellomspill. Skips when meetings exist. |

## Structure

- `src/proxy.ts`: the only access gate. Site PIN cookie for every route, admin cookie for `/admin/*`. Admin server actions also call `requireAdmin()`.
- `src/config/players.ts`: hardcoded players. `src/config/rules.ts`: drop rules and points tables.
- `src/lib/scoring.ts`: pure scoring logic, tested in `src/lib/scoring.test.ts`. Points are computed from placements and never stored.
- `src/lib/data.ts`: loads all data and maps it to the scoring input. The data set is tiny, so pages load everything per request.
- `src/app/(site)`: public pages. `src/app/skjerm`: projector leaderboard (also `/?skjerm=1`). `src/app/admin`: admin panel; every write adds a row to `audit_log`.

## Deploy to Vercel

1. Import the repo in Vercel (framework preset: Next.js).
2. Storage → Marketplace → add **Neon** and connect it to the project. This sets `DATABASE_URL`.
3. Project settings → Environment Variables: set `SITE_PIN`, `ADMIN_PIN`, `COOKIE_SECRET` and `PLAYER_PINS`.
4. Run the migrations and the seed against Neon from your machine:
   ```bash
   vercel env pull .env.production.local
   DATABASE_URL="$(grep ^DATABASE_URL .env.production.local | cut -d= -f2- | tr -d '"')" pnpm db:migrate
   DATABASE_URL="..." pnpm db:seed
   ```
   Use the unpooled Neon URL for migrations if the pooled one gives errors.
5. Deploy. Run `pnpm db:migrate` again after each schema change.
