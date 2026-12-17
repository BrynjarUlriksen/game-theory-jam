# Game Theory Jam: agreed behavior

Confirmed with Brynjar, 2026-12-14. This is the intended product, not a description of the current code. Use [implementation audit](implementation-audit.md) for missing behavior and [game theory audit](game-theory-audit.md) for the teaching material. Written game rules are the audit baseline unless they conflict with a decision below. An audit recommendation is not a new game rule.

## Before the meeting

1. People RSVP on life@miles. Those who say yes get **one Jam link for that meeting**. Jam trusts distribution of the link. No second RSVP or attendee-list integration. Players sign in as themselves.
2. A player sees only the open prompts they need to answer, with the information needed to decide. They can correct their own answer until its prompt closes. No results, points, archive, program, leaderboard, projector access or browsing, even after the meeting. Knowing a URL must not grant access.
3. While a private prompt is open, even the host may see who answered, not the answers. This applies to reports, logs and other host views. The host can preview closed results privately. Preview never changes the projector.
4. Play all linked **mellomspill before** the meeting. **Present** all their results as the first activity **at** the meeting. The host reveals one game at a time, with its group result and named points. No player-phone reveal. Mellomspill bonuses enter the season standings at the linked meeting’s start even if the player is absent. Never count them toward that evening’s winner.

## Matvalg: real food order plus a prediction game

- Season slot 2, before meeting 2, after `3/4 av snittet`. `Reisedilemmaet` takes the old pizza slot before meeting 8. The host can also add Matvalg to other meetings. Choose one shared food, not individual orders. Do not restrict the choices to pizza. This replaces the pizza-only premise; it does not replace the in-person voting-methods exercise `Lunsjvalget`.
- Collect **two separate answers**: what the player wants to eat and what they predict will receive the most votes. Count food votes, not predictions, to decide the order.
- The host opens voting, closes it when ready to order, and can reopen it. No deadline or automatic close at meeting start. Reopening keeps submitted answers. The host needs the closed tally before the meeting. If foods tie for most votes, the host picks among them for the order. The tie-break must not change the tally or scores.
- Award **+3** to each player who predicted any top-voted food; otherwise **0**. At the opening recap show totals, food ordered and named points, not named food preferences.
- Acceptance example: sushi and Indian each receive four votes. Host orders Indian. A player who wanted pizza but predicted sushi still gets +3 at meeting start. Nobody sees another person’s food vote on their phone.

## Host controller

Run the evening from /admin. Keep setup tools under Avansert. Start saves attendance and the program. Show each closed question first, then reveal its result and theory separately. The host starts play from the instructions. A pair draw changes the projector to the seating plan. Opening play enables private choices immediately. Keep manual placements separate from phone scores.

## During the evening

- One host controls the evening and the projector. Some games need no phones. Opening admin details or preparing the next reveal must not change what the room sees.
- In an app game enter the **move**, not the resulting score. Jam applies the game’s payoff rule. Give each player only their next decision and necessary private context. E.g. an ultimatum responder sees their own offer, not other offers or standings.
- In a simultaneous pair game the first player can edit until the second move arrives. Lock both moves for **that pair** when both have submitted; calculate the score. Do not wait for every pair. Do not reveal either move while the other can still change theirs.
- In a sequential offer game, sending the offer locks it **on delivery** and opens the recipient’s accept/reject prompt. The recipient always acts on the exact locked offer.
- Table games have a suggested score reporter per game. Before play the host can choose host entry, self-report, or a designated reporter for a table. A table assignment is not permission to enter another table’s scores.

## Meeting 1: pairs first, free-for-all last

Two exercises. Start with repeated 1v1. Sit together and talk before choosing in secret. Choices open immediately when play starts and after each turn change. No separate discussion step. After pair results and repeated-game theory, reveal **Alle mot alle**. Each player makes one private choice per opponent. With ten players, that means nine choices each and 45 encounters. The progress counter counts choices, not points.

The host decides when to stop. No timer, die or preset turn count. After everyone submits, **Vis resultat** shows that turn. Only then can the host choose **Samme par**, **Nye par** (every opponent changes, at least four players) or **Avslutt parspill**. A pair sees its own settled moves only. Sum the payoffs across turns, then award evening placement points once. The 5/6 continuation probability is an example for discussion.

Rank each exercise independently. With ten players, the pair game and finale each award at most 10 points, even if raw gains differ. Mellomspill bonuses count for the season only.

## Audit scope

Check the working checkout, including existing uncommitted changes. Audit behavior and theory as separate concerns. For each teaching game, compare the written rules, available moves, information, payoffs and solution with the named model. Use an appropriate solution concept; do not call a cooperative allocation or a scoring rule a Nash equilibrium. Preserve gaps and unresolved design choices in Markdown. No implementation, deploy, migration, commit or push requested in this audit.
