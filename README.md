# All-in-One Social Post Generator (real backend)

[![CI](https://github.com/Rudra-Attri-Pandey/all-in-post-generator/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Rudra-Attri-Pandey/all-in-post-generator/actions/workflows/ci.yml)

**AI-powered social media content generator that transforms a single brief into platform-specific captions and hashtags.**

> **[Open the live app →](https://all-in-post-generator.vercel.app)**
>
> Free to use, no signup. This repo is the source; the deployment runs on Vercel's free tier.

Express backend + static frontend. One prompt in, per-platform captions out.

---

## Working on this repo (humans and agents)

This repo is a room: take one task from the board, finish it, and leave the
journal entry that helps the next worker.

- [`AGENTS.md`](AGENTS.md) - rules, layout and commands
- [`SKILL.md`](SKILL.md) - task-level API and usage guide
- [`ROOM.md`](ROOM.md) - current state, board and claim protocol
- [`docs/JOURNAL.md`](docs/JOURNAL.md) - append-only visit history

Verify a change with `node --test test/api.test.cjs`. Claude Code and Gemini
CLI/Antigravity load `CLAUDE.md` and `GEMINI.md`; other agents can start from
`llms.txt`.

---

## Run

```bash
npm install
npm start        # http://localhost:3011 (or first free 3011-3099)
```

Optional AI captions: copy `.env.example` to `.env` and set `GEMINI_API_KEY`. Keyless servers work in honest template mode.

| Var | Default |
| --- | --- |
| `GEMINI_API_KEY` | _(empty = template mode)_ |
| `PORT` | `3011` |
| `CORS_ORIGINS` | `http://localhost:3011` |

Deploy: `vercel.json` routes everything through `server.js`.

## API

`POST /api/generate` — body `{ prompt, tones[], platforms[] }` (single `tone` string also accepted).

- `prompt`: non-empty, ≤2000 chars (else 400).
- `tones`: subset of `hype, professional, casual, educational` (else 400).
- `platforms`: non-empty subset of `x, linkedin, instagram, tiktok` (else 400).
- Returns `{ copies, hashtags[], media_prompts, platforms, tones, ai, provider? , notice? }`.
- X copy is clamped to ≤280 chars server-side, AI or template.
- `GET /api/health` → `{ ok, mode: "ai" | "template", ai }`.

## Honest capability list

- REAL: per-platform captions (Gemini AI when `GEMINI_API_KEY` is set, local tone templates otherwise — always labeled via `ai:true/false`); X ≤280 enforcement; per-platform image prompts as paste-ready text (`media_prompts`); `.TXT` / `.MD` / `.JSON` bundle download, copy-all, copy-hashtags; platform checkboxes and char counters in the UI.
- NOT real (labeled placeholders in the UI): AI images, slideshow video rendering, music overlay, ZIP export (exports are real text files with honest extensions).

---

## Launch readiness check (18 Dec 2026)

- **Live app:** https://all-in-post-generator.vercel.app
- **Source:** https://github.com/Rudra-Attri-Pandey/all-in-post-generator
- **Screenshots:** ![Dashboard](docs/screenshots/dashboard.png)

  _Genuine capture of this app running against synthetic data during the launch audit on 18 Dec 2026; not a mockup. Promotional graphics are stored separately and labeled as promotional._
- **Tests:** `npm install` then `node --test test/api.test.cjs`. The same command runs in CI on every push.
- **Deployment status:** the CORS/auth remediation in this branch is **not yet deployed to production**. Local and CI results are local evidence only; hosted verification is pending a redeploy.

- **Verified locally:** template-mode generation (`POST /api/generate`) returns platform posts and real TXT/MD/JSON downloads with no API key; Gemini captions are used only when `GEMINI_API_KEY` is set.
- **Fixed in this change:** the prototype-banner dismiss button no longer uses an inline `onclick` handler, which the page's own `script-src 'self'` Content-Security-Policy blocked. It is now bound with `addEventListener`; a regression test asserts no inline event handlers or inline script blocks and that CSP does not allow `unsafe-inline` scripts.
- **Fixed in this change:** mobile horizontal overflow at 360/390/768 px across dashboard, workflow, and results tabs (dashboard grid items constrained, preview tabs wrap; regression test added).
- **Known limitations:** template mode is deterministic, not AI-generated copy. Hosted verification is pending redeploy.
