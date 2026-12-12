# CLAUDE.md

All-in-One Social Post Generator is an Express app (ISC) that turns one campaign
prompt into per-platform captions, hashtags and paste-ready image prompts for
X, LinkedIn, Instagram and TikTok. It uses Gemini when `GEMINI_API_KEY` is set
and local tone templates otherwise, always labeling the result with `ai`.
Template mode is a supported product state. The product is text-only and
stateless.

Repo rules, layout and commands live in `AGENTS.md` and are imported below.
Task-level usage lives in `SKILL.md`.

@AGENTS.md

@SKILL.md

## Quick check before you finish

```bash
npm ci
node --test test/api.test.cjs
```
