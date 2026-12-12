# Journal

Append-only. One entry per visit, newest at the bottom. Date, worker, what
changed, and anything the next worker needs to know.

## 2026-12-12 - room opened, agent entry points added

Worker: OpenCode agent

- Added `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `llms.txt` and this journal.
- Added `ROOM.md` with 11 board rows.
- Added the pull request template and a short agent section in `README.md`.
- Expanded `SKILL.md` with template mode, the accepted enums, the X clamp,
  route table and verification steps.
- Verified: clean tree at `d344d19`, CI green, and
  `node --test test/api.test.cjs` passes 1/1 with no AI key.
- Note: the health route has no `simulated` field yet. PG-009 tracks parity;
  do not document a field that does not exist.

Next worker: PG-001 and PG-002 are mechanical. PG-003 and PG-004 protect the
contract users actually see. PG-006 is the useful refactor if you want the AI
path testable without a key. Do not commit `.env` or real campaign data.
