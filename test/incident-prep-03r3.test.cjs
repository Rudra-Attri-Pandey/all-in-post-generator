const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

// Isolate test databases to the OS temp dir — never write to repo root
process.env.DATABASE_PATH = path.join(os.tmpdir(), 'post-generator-incident-prep-03r3-test.db');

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
      '/%73erver.js',      // URL-encoded server.js
      '/%2eserver.js',     // decodes to /.server.js (nonexistent)
      '/%2eenv',
      '/%2e.git/config',
      '/package.json',
      '/firebase-auth.js',
      '/firebase-token.js',
      '/FIREBASE-AUTH-ROLLOUT.md',
      '/account-schema.sql',
      '/%66irebase-auth.js',
      '/%2566irebase-token.js',
      '/%41GENTS.md',
      '/%74est/api.test.cjs',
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

test('Post Generator: Gemini per-model timeout capped at 8000ms with bounded total budget', async () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.ok(src.includes('Math.min(8000, remaining)'), 'Per-model timeout should be Math.min(8000, remaining)');
  assert.ok(src.includes('const deadline = Date.now() + TOTAL_TIMEOUT_MS'), 'Should have bounded total deadline');
  assert.ok(src.includes('const TOTAL_TIMEOUT_MS = 6500'), 'Total budget should be 6500ms');
  assert.ok(!src.includes('setTimeout(() => ctrl.abort(), 30000)'), 'Should not use 30000ms timeout');
});

test('Post Generator: bounded total timeout with hanging mock providers', async () => {
  process.env.CORS_ORIGINS = 'https://allowed.example';
  process.env.GEMINI_API_KEY = 'fake-key-for-test';
  for (const key of ['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','OMNIROUTE_API_KEY','SLACK_WEBHOOK_URL']) delete process.env[key];

  // Clear cache to pick up GEMINI_API_KEY (AI mode)
  delete require.cache[require.resolve('../server')];
  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;

    // Mock global fetch: abort-aware hanging mock for external Gemini calls,
    // real fetch for local server. Rejects only when callGemini's AbortSignal aborts.
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (url, opts) => {
      if (typeof url === 'string' && url.startsWith('http://127.0.0.1')) {
        return originalFetch(url, opts);
      }
      return new Promise((_resolve, reject) => {
        const signal = opts?.signal;
        if (signal && signal.aborted) {
          reject(new Error('mock gateway timeout'));
        } else if (signal) {
          signal.addEventListener('abort', () => reject(new Error('mock gateway timeout')), { once: true });
        } else {
          setTimeout(() => reject(new Error('mock gateway timeout')), 100);
        }
      });
    };

    try {
      const start = Date.now();
      const res = await fetch(base + '/api/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: 'Test campaign', tones: ['professional'], platforms: ['x', 'linkedin'] }),
      });
      const elapsed = Date.now() - start;

      // Total bounded budget should complete well under 10s (Vercel Hobby limit),
      // not 2 × 8000ms = ~16s sequential
      assert.ok(elapsed < 10000, `Bounded timeout: elapsed ${elapsed}ms should be < 10000ms`);

      // Should fall back to template mode with ai: false
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.ai, false);
      assert.ok(body.notice && body.notice.includes('AI generation failed'));
    } finally {
      globalThis.fetch = originalFetch;
    }
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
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

// Guaranteed temp DB cleanup after all tests complete
process.on('exit', () => {
  try { fs.rmSync(TEST_DB_PATH, { force: true }); } catch {}
});
