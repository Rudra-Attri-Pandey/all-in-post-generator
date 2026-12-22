'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PROJECT = 'void-reformer-auth';
const ORIGIN = 'https://postgen-preview.example.com';
const CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const certPem = publicKey.export({ type: 'spki', format: 'pem' });
const encode = v => Buffer.from(JSON.stringify(v)).toString('base64url');
function mintToken(sub) {
  const now = Math.floor(Date.now() / 1000);
  const input = encode({ alg: 'RS256', kid: 'pg-test-kid' }) + '.' + encode({
    iss: 'https://securetoken.google.com/' + PROJECT,
    aud: PROJECT,
    sub,
    iat: now,
    auth_time: now,
    exp: now + 3600,
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
  });
  return input + '.' + crypto.sign('RSA-SHA256', Buffer.from(input), privateKey).toString('base64url');
}

test('PostGen Firebase mode: auth stays optional, tools remain public, origin/logout/private-file guards hold', async () => {
  const savedEnv = { ...process.env };
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (input, init = {}) => {
    const urlStr = typeof input === 'string' ? input : input.url;
    if (urlStr.startsWith('http://127.0.0.1')) return originalFetch(input, init);
    if (urlStr === CERTS_URL) {
      return new Response(JSON.stringify({ 'pg-test-kid': certPem }), {
        status: 200,
        headers: { 'content-type': 'application/json', 'cache-control': 'max-age=300' },
      });
    }
    throw new Error('Unexpected outbound fetch: ' + urlStr);
  };

  let server;
  try {
    process.env.APP_AUTH_MODE = 'firebase';
    process.env.APP_AUTH_ORIGIN = ORIGIN;
    process.env.FIREBASE_WEB_API_KEY = 'synthetic-public-firebase-key';
    process.env.FIREBASE_WEB_APP_ID = '1:123456:web:abcdef';
    delete process.env.GEMINI_API_KEY;

    for (const mod of ['../firebase-token', '../firebase-auth', '../server']) {
      delete require.cache[require.resolve(mod)];
    }
    const app = require('../server');
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;

    // Signed-out public pages and tool API remain accessible (optional auth)
    for (const pub of ['/', '/app.js', '/styles.css', '/api/health', '/auth/account.js', '/auth/login']) {
      assert.equal((await fetch(base + pub)).status, 200, `expected 200 for ${pub}`);
    }
    const genRes = await fetch(base + '/api/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Origin: base },
      body: JSON.stringify({ prompt: 'Optional auth smoke test', platforms: ['x'], tones: ['professional'] }),
    });
    assert.equal(genRes.status, 200);
    const genBody = await genRes.json();
    assert.equal(genBody.ai, false);
    assert.ok(genBody.copies && genBody.copies.x);

    // /auth/session reports signedIn:false signed out, signedIn:true with verified RS256 token
    assert.deepEqual(await (await fetch(base + '/auth/session')).json(), { mode: 'firebase', signedIn: false });
    const token = mintToken('uid-postgen-alice');
    assert.deepEqual(
      await (await fetch(base + '/auth/session', { headers: { Cookie: '__Host-vr-session=' + encodeURIComponent(token) } })).json(),
      { mode: 'firebase', signedIn: true }
    );

    // Cross-origin writes to /auth/* rejected with 403; exact origin accepted
    assert.equal((await fetch(base + '/auth/logout', { method: 'POST', headers: { Origin: 'https://evil.example' } })).status, 403);
    assert.equal((await fetch(base + '/auth/firebase/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ token }),
    })).status, 403);
    const logoutRes = await fetch(base + '/auth/logout', { method: 'POST', headers: { Origin: ORIGIN } });
    assert.equal(logoutRes.status, 200);
    const setCookie = logoutRes.headers.get('set-cookie') || '';
    assert.match(setCookie, /__Host-vr-session=/);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /Secure/i);
    assert.match(setCookie, /SameSite=Lax/i);

    // Unknown /auth route and private/firebase files return 404
    for (const priv of ['/auth/unknown', '/firebase-auth.js', '/firebase-token.js', '/FIREBASE-AUTH-ROLLOUT.md', '/%66irebase-auth.js', '/%2566irebase-token.js', '/server.js', '/package.json', '/.env', '/AGENTS.md']) {
      assert.equal((await fetch(base + priv)).status, 404, `expected 404 for ${priv}`);
    }

    // Draft preview cleanup from feature/firebase-auth-wave-2 preserved
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    assert.ok(!html.includes('Void Reformer OS'), 'Void Reformer OS placeholder should be removed');
    assert.ok(!html.includes('@voidreformer'), '@voidreformer placeholder should be removed');
    assert.ok(!html.includes('4.2K'), 'simulated TikTok count 4.2K should be removed');
    assert.ok(html.includes('src="/auth/account.js"'), 'account.js hook should be present');
  } finally {
    globalThis.fetch = originalFetch;
    if (server) {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
    for (const k of Object.keys(process.env)) {
      if (!(k in savedEnv)) delete process.env[k];
    }
    Object.assign(process.env, savedEnv);
    for (const mod of ['../firebase-token', '../firebase-auth', '../server']) {
      delete require.cache[require.resolve(mod)];
    }
  }
});
