const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
process.env.CORS_ORIGINS = 'https://allowed.example';
for (const key of ['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','OMNIROUTE_API_KEY','GEMINI_API_KEY','SLACK_WEBHOOK_URL']) delete process.env[key];
test('health and invalid API request', async () => {
  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const health = await fetch(base + '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('cache-control'), 'no-store');
    assert.equal(health.headers.get('x-powered-by'), null);

    const info = await health.json();
    assert.equal(info.ok, true);
    assert.equal(info.ai, false);
    const post = (body) => fetch(base + '/api/generate', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    const invalid = await post({});
    assert.equal(invalid.status,400);
    assert.ok((await invalid.json()).error);
    const valid = await post({prompt:'A sample product launch',platforms:['linkedin'],tones:['professional']}); assert.equal(valid.status,200); const result=await valid.json(); assert.equal(result.ai,false); assert.ok(result.copies);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});

test('mobile layout: dashboard grid items and preview tabs fit at 360-768px', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  assert.match(css, /\.dashboard-grid\s*>\s*\*\s*\{[^}]*min-width:\s*0/);
  assert.match(css, /\.preview-tabs\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(css, /@media \(max-width: 900px\)[\s\S]*?\.dashboard-grid\s*\{[^}]*grid-template-columns:\s*1fr/);
});
test('CORS rejects disallowed origins without permissive headers and allows same-origin / allowlisted', async () => {
  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const post = (origin, body) => fetch(base + '/api/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Origin: origin },
      body: JSON.stringify(body),
    });

    // Disallowed cross-origin write: rejected, no CORS headers, never a 500.
    const evil = await post('https://evil.example', {});
    assert.equal(evil.status, 403);
    assert.equal(evil.headers.get('access-control-allow-origin'), null);
    assert.equal(evil.headers.get('access-control-allow-credentials'), null);

    // Disallowed preflight: no permissive CORS headers.
    const pre = await fetch(base + '/api/generate', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' },
    });
    assert.equal(pre.headers.get('access-control-allow-origin'), null);
    assert.equal(pre.headers.get('access-control-allow-methods'), null);

    // Same-origin browser write (the production failure): reaches validation, not the CORS error.
    const same = await post(base, {});
    assert.equal(same.headers.get('access-control-allow-origin'), base);
    assert.equal(same.status, 400);

    // Explicitly allowlisted origin is allowed and echoed.
    const allowed = await post('https://allowed.example', {});
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://allowed.example');
    assert.equal(allowed.status, 400);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});

test('CORS ignores untrusted forwarded headers and mismatched origin schemes', async () => {
  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const post = (origin, extraHeaders) => fetch(base + '/api/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Origin: origin, ...(extraHeaders || {}) },
      body: JSON.stringify({}),
    });

    // Spoofed X-Forwarded-Host must not grant same-origin status to a
    // different origin (a direct connection is not a trusted proxy).
    const spoofed = await post('https://evil.example', { 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'https', 'x-forwarded-port': '443' });
    assert.equal(spoofed.status, 403);
    assert.equal(spoofed.headers.get('access-control-allow-origin'), null);

    // Mismatched scheme (https:// against an http server) must not be same-origin.
    const schemeMismatch = await post(base.replace(/^http:/, 'https:'));
    assert.equal(schemeMismatch.status, 403);
    assert.equal(schemeMismatch.headers.get('access-control-allow-origin'), null);

    // Hosted-origin policy uses explicit deployment configuration, not headers.
    const old = Object.fromEntries(['VERCEL', 'VERCEL_ENV', 'VERCEL_URL', 'VERCEL_BRANCH_URL'].map(key => [key, process.env[key]]));
    try {
      process.env.VERCEL = '1';
      process.env.VERCEL_ENV = 'preview';
      process.env.VERCEL_URL = 'launch-test.vercel.app';
      delete process.env.VERCEL_BRANCH_URL;
      const deployed = await post('https://launch-test.vercel.app');
      assert.equal(deployed.headers.get('access-control-allow-origin'), 'https://launch-test.vercel.app');
      const forged = await post('https://evil.example', { 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'https', 'x-forwarded-port': '443' });
      assert.equal(forged.status, 403);
      assert.equal(forged.headers.get('access-control-allow-origin'), null);
      const wrongScheme = await post('http://launch-test.vercel.app');
      assert.equal(wrongScheme.status, 403);
      const wrongPort = await post('https://launch-test.vercel.app:444');
      assert.equal(wrongPort.status, 403);
      const localOnHosted = await post(base);
      assert.equal(localOnHosted.status, 403);
    } finally {
      for (const [key, value] of Object.entries(old)) {
        if (value === undefined) delete process.env[key]; else process.env[key] = value;
      }
    }

    // Same scheme, host and port remains allowed.
    const same = await post(base);
    assert.equal(same.headers.get('access-control-allow-origin'), base);
    assert.equal(same.status, 400);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});

test('index.html is CSP-safe: no inline event handlers, CSP forbids unsafe-inline scripts', async () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.equal(/\son[a-z]+\s*=\s*["']/i.test(html), false, 'inline event handler attribute found');
  assert.equal(/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), false, 'inline <script> block found');
  const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(js, /getElementById\('dismiss-banner'\)/);
  assert.match(js, /addEventListener\('click'/);

  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const res = await fetch(base + '/');
    const csp = res.headers.get('content-security-policy') || '';
    assert.match(csp, /script-src 'self'/);
    assert.equal(/script-src[^;]*unsafe-inline/.test(csp), false);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});
