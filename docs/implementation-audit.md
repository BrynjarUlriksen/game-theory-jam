# Implementation audit · 2026-12-14

**Release 2026-12-15:** Vercel deployed `7a2157c` from `main`. Verified host login, the player invitation redirect, Matvalg before meeting 2, host controls and projector access. No live game actions. Vercel then deployed `070a67f` for one-shot Fangens dilemma. Verified automatic scoring controls and projector access without starting meeting 1. See [decisions](decisions.md) and [theory audit](game-theory-audit.md).

**Release 2026-12-17 · 0012–0013:** /admin controls ballots, attendance, projector and results. Start saves the program. Meeting 1 starts with repeated pairs, followed by theory and an all-against-all finale. The host controls continuation. The closed 3/4 recap shows the mean, target and theory.

**Baseline:** local `main` at `8a5c2d6` **plus the existing uncommitted changes**, including migrations 0008 and 0009. Findings below come from tracing code, not observing production. Severity: blocker = do not migrate or invite players; high = a promised activity cannot run as agreed.

**Neon 2026-12-15:** Applied `0008`–`0010` from `7a2157c`. Applied `0011` from `070a67f` for meeting 1, round 1. All 12 migration hashes and timestamps match. Verified before and after commit: all 12 original recaps now come first, meeting state and results are unchanged, and the first game remains open with its one submission intact. Matvalg is planned before meeting 2, Reisedilemmaet before meeting 8.

**Local repair:** The original pending `0008` failed on an isolated PostgreSQL upgrade because it set `counts_for_bonus` before `0009` creates the column. It also deleted existing recap steps. Removed the premature assignment and the agenda deletion/pointer reset from `0008`; left applied history untouched. The Drizzle migrator now passes on a fresh PostgreSQL DB and on a populated `0007` fixture. A second run adds no ledger entries. The fixture kept its recap, active-step pointer, result and custom scoring rule.

## Blockers

| ID | Evidence and consequence | Acceptance check before release |
|---|---|---|
| B1 · Database upgrade (deployed) | `0008` maps score rules, `0009` adds `counts_for_bonus`, and `0010` adds Matvalg and moves the recap to the first step. | Verified on Neon. Older games can still lack theory text. |
| B2 · Answer-only access (deployed) | Host credentials are required by default, including standings and projector. Old site cookies do not grant access. Player login removes any host session on that device. The player loader fetches only open prompts and the player’s own reports; evening prompts require participation in a live meeting. | Covered by role tests and the local HTTP smoke check. Verified production login redirects. |
| B3 · Open-answer privacy (deployed) | The host data loader withholds raw scores and placements for unsettled private/mobile games. It keeps respondent identities for attendance. Audit writes omit answer values and log rendering redacts historical submission payloads. Existing DB rows are not erased. Manual table placements remain available. | Local HTTP check: two distinguishable values absent from the host editor and old log. Closed food preferences remain unnamed. This is application-level privacy, not protection from the database owner. |

## Missing or partial workflows

| ID | Current implementation | What passing looks like |
|---|---|---|
| H1 · Meeting invitation | `/meg?mote=1` restricts the form to open prompts for meeting 1. Player login accepts only `/meg` or a numbered meeting return path. Generic `/meg` remains available for open prompts. Life@miles distributes the link; no second RSVP. | Room rehearsal still needed for the invitation, food order and reveal together. |
| H2 · Manual voting | Host uses **Åpne** or **Steng** on `/admin/mellomspill`. No timer or automatic close at meeting start. Reopening keeps submissions and permits edits. | Close a vote with two answers: no new answers until the host reopens. Reopen, edit and close again; use the updated result. |
| H3 · Matvalg (deployed) | Season slot 2. Host edits menu before opening. Each player can edit one private ballot containing a vote and prediction. Host closes to see aggregate tally and confirms any top food for the order. Reopening retains ballots and clears the old order. | Browser rehearsal: a 1–1 tie; host orders Taco. A prediction of Sushi earns +3 at meeting start, an incorrect prediction 0. No individual food votes on screen. |
| H4 · Opening recap | Local: Start shows the first closed question. Vis resultat reveals it. Vis teori shows its explanation. The next ballot starts with its question. | Chrome tests cover the private preview, first question and two sequential reveals. |
| H5 · Interactive moves and locks | Deployed `0011`: one-shot Fangens dilemma uses one private choice per opponent. The first submission stays editable until both players respond. The host sees move counts. Only completed pairs contribute raw payoffs. | Repeated play is ready locally. Locked offers and other interactive rounds still need their own protocols. In Ultimatum, sending 3 must lock that offer for its recipient. Acceptance gives 7/3, rejection 0/0. |
| H6 · Table reporting and manual results | Group allocation and host placement entry exist. The player form and submission action restrict reporting to the player’s assigned group (self only without a group). No per-game default/override. Local: manual placements now bypass phone scoring. | Select host, self or one table reporter before play. Only the assigned person gets the correct prompt and write rights. A paper game with host-entered placements and zero phone reports must keep its placements after `Neste`, refresh and redisplay. |
| H7 · Theory delivery | `oppgave` shows instructions. `teori` shows the explanation and worked math. The opening recap shows theory when present. | Local Chrome test checks the transition from instructions to the payoff matrix and worked solution. Check older meetings for missing theory text before use. |

## Keep and test

- **Season timing and attendance:** `src/lib/scoring.ts:175–189,212–226` adds eligible linked bonuses only after the meeting leaves `planlagt`; no attendance requirement. `src/lib/data.ts:140–147` uses only `kveld` games for the evening winner. Covered in part by `src/lib/scoring.test.ts:244–259`. Keep separate notions of *closed*, *counts toward season*, and *shown on projector*.
- **Useful foundations:** private-answer ranking waits until close (`src/lib/results.ts:21–29`), own mellomspill answers can be revised while open, and manual host navigation and projector refresh exist. None of these by itself proves privacy or support for pair moves.
- **Existing data:** Seed skips existing meetings. Local: the controller keeps custom plans and uses the new presentation for matching earlier seeds.

## Verification and recommended order

Local verification: release `7a2157c` passed 96 unit tests, TypeScript, lint, production build and the two-player browser rehearsal. Use `MATVALG_BROWSER=1 bash scripts/privacy-smoke.sh` with Playwright on the Node module path and Chrome installed. Release `070a67f` passed 103 unit tests and the three-player Chrome rehearsal (`DILEMMA_BROWSER=1`). The rehearsal checked edits, stale retries, concurrent moves, totals and reveal.

1. Keep migration and privacy checks as release gates.
2. Test one full invitation → Matvalg → order → meeting start → two controlled reveals. Assert the food tally, season bonus and evening score independently.
3. Test one simultaneous game, one sequential game and one manual table game. Then add the remaining game protocols. Keep the teaching model and the real scorer under the same payoff fixtures.
4. Rehearse on isolated local data, using separate host, projector and player sessions. Keep existing uncommitted app changes separate from this documentation-only audit.
