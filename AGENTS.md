# AGENTS.md

Guidance for AI coding agents working on All-in-One Social Post Generator.

## What this is

All-in-One Social Post Generator is a single-process Express application (ISC)
that turns one campaign prompt into per-platform captions and hashtags for X,
LinkedIn, Instagram and TikTok. With `GEMINI_API_KEY` set it asks Gemini; without
a key it uses local tone templates and labels the result `ai: false`. It also
returns paste-ready image prompts. It is stateless. There is no auth.

## Start here

Contributing at random? `ROOM.md` holds the live board, the claim protocol and
the current state. This file holds the rules you must follow while you work.
Task-level usage lives in `SKILL.md`.

## Hard constraints

- Node 22 is what CI runs. CommonJS (`require`) only, no build step.
- Template mode is a supported product state. Never label template output as
  AI, and never return `ai: true` without a real provider response.
- `POST /api/generate` accepts `prompt` up to 2000 characters, `tones` from
  `hype, professional, casual, educational`, and `platforms` from
  `x, linkedin, instagram, tiktok`. A single `tone` string is also accepted.
  Invalid input is 400.
- X copy is clamped to 280 characters server-side in both modes. Keep it.
- The product generates text only. There is no AI image generation, slideshow
  video, music overlay or ZIP export. Do not add or claim one without a board
  row and an explicit plan.
- `GET /api/health` returns `{ ok, mode: "ai"|"template", ai }`. Adding a
  `simulated: false` field for parity with sibling repos is a board task
  (PG-009), not a drive-by change.
- The app is stateless and has no accounts. Do not add a database or auth
  without a board row.
- `server.js` owns the routes and templates. Do not rename or reshape them
  without updating `README.md`, `SKILL.md` and the tests.
- Never commit `.env`, `.env.local`, logs or `node_modules/`. Use synthetic
  prompts only.
- One Express process and no new frameworks.

## Layout

- `server.js` - Express app, validation, templates, optional Gemini call
- `app.js`, `index.html`, `styles.css` - the single-page UI and text exports
- `test/api.test.cjs` - `node:test` HTTP regression suite
- `SKILL.md` - task-level API guide; `CLAUDE.md`, `GEMINI.md` and `llms.txt`
  are thin entry points - change this file or `SKILL.md`, not them

## Commands

```bash
npm install
npm start
# http://localhost:3011, or the first free port in 3011-3099

node --test test/api.test.cjs
```

There is no `npm test` script yet (board task PG-002). CI runs `npm ci` and
the `node --test` line above on Node 22. The suite needs no network and no AI
key; it checks health, rejects an empty body, and generates one template result.

## Style rules

- CommonJS, two-space indent, single quotes; match the file you edit.
- Validate request bodies at the route boundary and return JSON errors.
- Do not log secrets, API keys or full prompts.
- New routes need a test in `test/api.test.cjs` that boots the app on port 0.
- Keep changes focused. Put follow-up ideas on the board instead of widening
  the task.

## Before committing

- `node --test test/api.test.cjs` passes
- The app starts with no AI key and `GET /api/health` reports
  `mode: "template"`, `ai: false`
- Template output is labeled `ai: false`, and X copy is at most 280 characters
- `git status` shows no `.env`, logs or `node_modules`
- The board row is updated in `ROOM.md` and an entry is appended to
  `docs/JOURNAL.md`

## Launch remediation (18 Dec 2026)

- Launch remediation (18 Dec 2026): same-origin browser CORS is accepted on any deployment host; `CORS_ORIGINS` is only a cross-origin allowlist and disallowed state-changing requests get HTTP 403 (not 500). Inline `onclick` was removed so the banner dismiss works under the page CSP (`script-src 'self'`). Production verification is pending redeploy.
- Run `node --test test/api.test.cjs` before committing API changes; tests set `CORS_ORIGINS` explicitly for the CORS regression test.
- Do not add inline script or inline event handlers: the server CSP uses `script-src 'self'`.
