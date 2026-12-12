# GEMINI.md

All-in-One Social Post Generator is an Express app (ISC) that turns one campaign
prompt into per-platform captions, hashtags and paste-ready image prompts for
X, LinkedIn, Instagram and TikTok. It uses Gemini when `GEMINI_API_KEY` is set
and local tone templates otherwise, always labeling the result with `ai`.
Template mode is a supported product state. The product is text-only and
stateless.

Project instructions, layout and commands:

@./AGENTS.md

When you need to use the app rather than change it, load the API quick
reference:

@./SKILL.md

Verify any change with `node --test test/api.test.cjs`. The suite sets its own
env and needs no network or AI key.
