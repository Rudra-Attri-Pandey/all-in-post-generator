# The Room

This repo is a room, not a queue assigned to anyone. Workers - human or AI -
arrive at random intervals, take one piece of work, finish it, and leave the
room ready for the next arrival.

No meetings, no assignment, no schedule. The board is the only coordination.

## Where the project stands

Updated 2026-12-12.

- Version 2.0.0 in `package.json`; ISC license, Express 4.19, Node 22 in CI,
  CommonJS, no build step.
- CI is green on `main` at `d344d19`: `npm ci`, then
  `node --test test/api.test.cjs`.
- One regression test exists. It checks health headers and shape, rejects an
  empty body, then generates one LinkedIn professional result in template mode
  and asserts `ai: false`.
- Two routes: `GET /api/health`, `POST /api/generate`.
- Health returns `{ ok, mode: "ai"|"template", ai }`. It does not return a
  `simulated` field yet; parity with sibling repos is tracked as PG-009.
- `GEMINI_API_KEY` is optional. Without it the server runs in template mode
  and labels every result `ai: false`. With it, Gemini output is `ai: true`.
  A provider failure must not be reported as template success silently.
- Accepted tones: `hype, professional, casual, educational`. Accepted
  platforms: `x, linkedin, instagram, tiktok`. A single `tone` string is also
  accepted. `prompt` is capped at 2000 characters.
- X copy is clamped to 280 characters server-side in both modes.
- The product is text-only. Images, slideshow video, music and ZIP export are
  not built; the UI labels those placeholders honestly.
- `package.json` has no `repository` or `homepage` field. 6 Dependabot PRs are
  open.
- Rules: `AGENTS.md`. Task-level API guide: `SKILL.md`. Visit history:
  `docs/JOURNAL.md`.

## The board

Take one `open` task per visit. Do not start a second one in the same visit.

Sizes: **S** one sitting, **M** a long sitting, **L** needs a plan or several
sittings.

| ID | Task | Done when | Size | Status |
| --- | --- | --- | --- | --- |
| PG-001 | Add repository metadata | `package.json` repository and homepage point at `Rudra-Attri-Pandey/all-in-post-generator` | S | open |
| PG-002 | Add `npm test` and use it in CI | `npm test` runs the `node:test` suite; CI calls it | S | open |
| PG-003 | Test the validation matrix | Oversize prompt, unknown tone, unknown platform and empty platforms all return 400 | S | open |
| PG-004 | Test the X 280 clamp | Template and AI-shaped X copy never exceed 280 characters | S | open |
| PG-005 | Test the response shape per platform | Every accepted platform returns copies, hashtags and `media_prompts` with the documented keys | M | open |
| PG-006 | Add a provider seam | Keyless mode provably makes no provider call; a stub can drive the AI path | M | open |
| PG-007 | Triage the Dependabot backlog | 6 open PRs merged or closed with a reason; CI green | M | open |
| PG-008 | Write `docs/API.md` from the routes | Every route, enum, status code and response field documented | M | open |
| PG-009 | Align the health shape | `GET /api/health` includes `simulated: false` like sibling repos, with a test | S | open |
| PG-010 | Split `server.js` | Validation, templates, provider and routes live in modules without changing URLs | L | open |
| PG-011 | Test hashtag normalization | Hashtags are unique, prefixed consistently and derived from the prompt | S | open |

### Ideas without a shape yet

Turn one of these into a board row before starting it.

- A fixture set of prompts and expected template captions for regression tests.
- Per-platform character limits beyond X, if the APIs define them clearly.
- A real export bundle format, only if it can be honest rather than a renamed
  text file.
- Provider timeout and retry policy with a visible notice.

## How to take a task

1. Read `AGENTS.md`, and the `SKILL.md` section for the route you will touch.
2. Pick one `open` row.
3. Claim it in its own commit: change the status to
   `claimed by <name> at <YYYY-MM-DD HH:MM UTC>`, then push that commit before
   you start. If the push is rejected, `git pull --rebase`; if the row is no
   longer yours, pick another task.
4. Work on a branch named `task/<id>-<short-name>`.
5. Run the checks in `AGENTS.md`, plus `node --test test/api.test.cjs`.
6. Open a PR. In the same PR, mark the row `done` and append one entry to
   `docs/JOURNAL.md`.
7. If you stop early, set the row back to `open` and leave a handoff note in
   the journal. Unfinished is fine; silent is not.

Workers without push access: open an issue titled `[claim] PG-00X` with your
plan, then send a PR when it is ready.

## Rules of the room

- One task per visit. Small PRs only.
- If a task does not fit in one PR, split it and put the rest back on the board.
- Never rewrite someone else's claim or journal entry. Append, do not delete.
- Do not change route names, mode flags, the X clamp or capability claims
  without a test.
- New idea mid-task? Add a row. Do not silently widen the task.
- Keep the room clean: no secrets, no real campaign data, no absolute local
  paths.

## Leaving the room

The next worker should be able to start from the board and the journal alone.
That is the only definition of done that matters here.
