const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const path = require('node:path');
const fs = require('node:fs');

// ============================================================
// All-in-One Social Post Generator — Incident Prep Regression Tests
// Covers: URL-encoded static guard bypass, Gemini timeout capped at 8s.
// ============================================================

test('Post Generator: URL-encoded static guard blocks sensitive files', async () => {
  process.env.CORS_ORIGINS = 'https://allowed.example';
  for (const key of ['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','OMNIROUTE_API_KEY','GEMINI_API_KEY','SLACK_WEBHOOK_URL']) delete process.env[key];

  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;

    const encodedPaths = [
      '/%2eserver.js',
      '/%2eenv',
      '/%2e.git/config',
      '/package.json',
    ];
    for (const p of encodedPaths) {
      const res = await fetch(base + p);
      assert.equal(res.status, 404, `Expected 404 for ${p}, got ${res.status}`);
    }
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});

test('Post Generator: Gemini per-model timeout capped at 8000ms', async () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.ok(src.includes("setTimeout(() => ctrl.abort(), 8000)"), 'Gemini timeout should be capped at 8000ms');
  assert.ok(!src.includes("setTimeout(() => ctrl.abort(), 30000)"), 'Should not use 30000ms timeout');
});

test('Post Generator: /api/health returns ok and mode', async () => {
  process.env.CORS_ORIGINS = 'https://allowed.example';
  for (const key of ['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','OMNIROUTE_API_KEY','GEMINI_API_KEY','SLACK_WEBHOOK_URL']) delete process.env[key];

  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;

    const health = await fetch(base + '/api/health');
    assert.equal(health.status, 200);
    const body = await health.json();
    assert.equal(body.ok, true);
    assert.ok(body.mode === 'ai' || body.mode === 'template', `Expected mode to be 'ai' or 'template', got ${body.mode}`);
    assert.ok(body.ai === true || body.ai === false, `Expected ai to be boolean, got ${body.ai}`);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
