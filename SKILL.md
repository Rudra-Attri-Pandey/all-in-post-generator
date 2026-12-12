# All-in-One Social Post Generator - Application guide

Turn one campaign prompt into per-platform captions and hashtags for X, LinkedIn,
Instagram and TikTok, with optional Gemini captions and keyless template mode.
The backend is a single Express app with no build step. It is stateless and
text-only.

## What this skill does

- Accepts one prompt plus tones and platforms.
- Returns per-platform copies, hashtags and paste-ready image prompts.
- Clamps X copy to 280 characters server-side in both modes.
- Uses Gemini when `GEMINI_API_KEY` is set; otherwise uses local tone templates.
- Labels every result with `ai: true|false` and reports the mode in health.

## Local usage

```bash
npm install
npm start
```

Default port: 3011, or the first free port in 3011-3099. Express.js backend.
Existing package manifest declares ISC; licensing terms are unchanged.

Copy `.env.example` to `.env` to override defaults:

| Variable | Effect |
| --- | --- |
| `GEMINI_API_KEY` | Optional. Empty means template mode. |
| `PORT` | Preferred port (default 3011) |
| `CORS_ORIGINS` | Comma-separated allowed origins |

## API

- `GET /api/health` -> `{ ok, mode: "ai"|"template", ai }`.
- `POST /api/generate { prompt, tones[], platforms[] }` -> `{ copies,
  hashtags, media_prompts, platforms, tones, ai, provider?, notice? }`.
  A single `tone` string is also accepted.
- `prompt` is non-empty and at most 2000 characters.
- `tones` is a subset of `hype, professional, casual, educational`.
- `platforms` is a non-empty subset of `x, linkedin, instagram, tiktok`.
- Invalid input returns 400 with a JSON error.
- X copy is clamped to 280 characters in AI and template modes.

Text exports (`.TXT`, `.MD`, `.JSON`), copy-all and copy-hashtags run in the
browser. AI images, slideshow video, music overlay and ZIP export are not built;
the UI labels them as placeholders.

## Verify

```bash
node --test test/api.test.cjs
```

The suite boots the app on a random port and needs no network or AI key. It
checks health, rejects an empty body, and generates one template result asserting
`ai: false`. There is no `npm test` script yet.

## License

ISC License - Rudra-Attri-Pandey.
