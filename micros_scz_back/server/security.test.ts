import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { createApiApp } from './app.ts';
import { databaseConnectionOptions } from './db/index.ts';
import { chatSchema, createFavoriteSchema, updatePlaceSchema, createTransportComplaintSchema } from './db/validation.ts';
import { getSessionSecret, roleForGoogleEmail, signSessionToken, verifySessionToken } from './middleware/auth.ts';
import { parseAllowedOrigins, isOriginAllowed } from './middleware/cors.ts';
import { sessionCookieOptions } from './routes/auth.ts';
import { groupByBusiness } from './db/business-details.ts';
import { hasMore, PAGE_SIZE } from './middleware/pagination.ts';
import { emailPreferenceSchema } from './db/validation.ts';
import { geminiEnabled } from './routes/agent.ts';

// node:test isolates this test file. No external provider is contacted.
process.env.NODE_ENV = 'production';
process.env.ALLOWED_ORIGINS = 'https://simu.example';
for (const key of ['DATABASE_URL', 'GEMINI_API_KEY', 'GEMINI_ENABLED', 'APP_URL', 'TRUST_PROXY_HOPS',
  'SESSION_CROSS_SITE', 'DATABASE_SSL', 'DATABASE_CA_CERT', 'SESSION_SECRET']) delete process.env[key];

test('email updates require a current explicit opt-in and never accept a recipient address', () => {
  const accountId = 'aa623925-6e72-4261-b50a-4e2c63dbe210';
  const optIn = { accountId, enabled: true, noticeVersion: '2026-12-27' };
  assert.ok(emailPreferenceSchema.safeParse(optIn).success);
  assert.ok(emailPreferenceSchema.safeParse({ accountId, enabled: false }).success);
  for (const data of [{ accountId, enabled: true }, { ...optIn, enabled: 'false' },
    { ...optIn, noticeVersion: '2025-01-01' }, { ...optIn, email: 'somebody@example.org' }]) {
    assert.equal(emailPreferenceSchema.safeParse(data).success, false);
  }
});

test('an API key alone cannot enable Gemini for the public app', t => {
  t.after(() => { delete process.env.GEMINI_API_KEY; delete process.env.GEMINI_ENABLED; });
  process.env.GEMINI_API_KEY = 'placeholder-for-local-test';
  assert.equal(geminiEnabled(), false);
  process.env.GEMINI_ENABLED = 'true';
  assert.equal(geminiEnabled(), true);
});

test('a public URL cannot supply the session key and rotation invalidates existing sessions', () => {
  process.env.APP_URL = 'https://simu.example';
  assert.throws(getSessionSecret, /SESSION_SECRET/);
  process.env.SESSION_SECRET = 'short';
  assert.throws(createApiApp, /SESSION_SECRET/);
  process.env.SESSION_SECRET = randomBytes(32).toString('hex');
  const token = signSessionToken({ id: 'user', googleSub: 'abc', email: 'test@example.org',
    displayName: 'Test', role: 'user', avatarUrl: null });
  const session = verifySessionToken(token);
  assert.equal(session?.sub, 'abc');
  assert.deepEqual(Object.keys(session ?? {}).sort(), ['exp', 'sub', 'uid']);
  process.env.SESSION_SECRET = randomBytes(32).toString('hex');
  assert.equal(verifySessionToken(token), null);
});

test('only the currently configured admin email receives admin access', () => {
  const previousAdminEmail = process.env.ADMIN_EMAIL;
  const previousAdminSubs = process.env.ADMIN_GOOGLE_SUBS;
  try {
    process.env.ADMIN_EMAIL = ' Admin@Example.org ';
    process.env.ADMIN_GOOGLE_SUBS = 'some-other-google-sub';
    assert.equal(roleForGoogleEmail('admin@example.org'), 'admin');
    assert.equal(roleForGoogleEmail('another@example.org'), 'user');

    process.env.ADMIN_EMAIL = 'new-admin@example.org';
    assert.equal(roleForGoogleEmail('admin@example.org'), 'user');
    assert.equal(roleForGoogleEmail('new-admin@example.org'), 'admin');

    delete process.env.ADMIN_EMAIL;
    assert.equal(roleForGoogleEmail('new-admin@example.org'), 'user');
  } finally {
    if (previousAdminEmail === undefined) delete process.env.ADMIN_EMAIL;
    else process.env.ADMIN_EMAIL = previousAdminEmail;
    if (previousAdminSubs === undefined) delete process.env.ADMIN_GOOGLE_SUBS;
    else process.env.ADMIN_GOOGLE_SUBS = previousAdminSubs;
  }
});

test('production requires explicit HTTPS origins and opt-in cross-site cookies', () => {
  for (const origin of ['', '*', 'null', 'http://localhost:3000', 'https://example.org/path']) {
    assert.throws(() => parseAllowedOrigins(origin));
  }
  assert.equal(isOriginAllowed('https://other.example', []), false);
  assert.equal(isOriginAllowed('http://localhost:3000', []), false);
  assert.equal(sessionCookieOptions().secure, true);
  assert.equal(sessionCookieOptions().sameSite, 'lax');
  process.env.SESSION_CROSS_SITE = 'true';
  assert.equal(sessionCookieOptions().sameSite, 'none');
  delete process.env.SESSION_CROSS_SITE;
});

test('PostgreSQL enforces certificate checks independently of provider URL parameters', () => {
  const options = databaseConnectionOptions('postgresql://example.org/db?sslmode=require&application_name=simu');
  assert.deepEqual(options.ssl, { rejectUnauthorized: true });
  assert.equal(options.connectionString, 'postgresql://example.org/db?application_name=simu');
  process.env.DATABASE_SSL = 'false';
  assert.throws(() => databaseConnectionOptions('postgresql://example.org/db'));
  delete process.env.DATABASE_SSL;
});

test('bounded payloads reject invalid histories, empty changes, invalid points and fractional cents', () => {
  const item = { role: 'user', content: 'Hola' };
  assert.ok(chatSchema.safeParse({ message: 'Hola', history: [item] }).success);
  for (const data of [{ message: '  ' }, { message: 'a', history: [null] },
    { message: 'a', history: [{ ...item, role: 'system' }] },
    { message: 'a', history: Array(7).fill(item) }]) assert.ok(!chatSchema.safeParse(data).success);
  for (const change of [{}, { unexpected: true }]) assert.ok(!updatePlaceSchema.safeParse(change).success);
  assert.ok(updatePlaceSchema.safeParse({ description: null }).success);
  assert.ok(!createFavoriteSchema.safeParse({ kind: 'trip_ab', title: 'Viaje', originLat: 0,
    originLon: -63.18, destLat: -17.78, destLon: -63.18 }).success);
  const report = { lineLabel: 'Línea 72', category: 'cobro_excesivo', occurredAt: new Date().toISOString(),
    occurredTimezone: 'America/La_Paz', description: 'Se cobró una tarifa incorrecta.' };
  assert.ok(createTransportComplaintSchema.safeParse({ ...report, fareAmount: 2.55 }).success);
  assert.ok(!createTransportComplaintSchema.safeParse({ ...report, fareAmount: 2.555 }).success);
});

test('batched results keep locations separate and signal additional pages', () => {
  const groups = groupByBusiness([{ businessId: 'a', name: 'A' }, { businessId: 'b', name: 'B' },
    { businessId: 'a', name: 'C' }]);
  assert.deepEqual(groups.get('a')?.map(row => row.name), ['A', 'C']);
  assert.ok(hasMore([], Array(PAGE_SIZE)));
  assert.ok(!hasMore([], []));
});

test('API enforces shared quotas, private error messages, safe origin checks and body limits', async t => {
  process.env.SESSION_SECRET = randomBytes(32).toString('hex');
  const server = createApiApp().listen(0, '127.0.0.1');
  t.after(() => { server.close(); });
  await once(server, 'listening');
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  const base = 'http://127.0.0.1:' + addr.port + '/api';
  assert.equal((await fetch(base + '/auth/email-updates')).status, 401);
  assert.equal((await fetch(base + '/auth/email-updates', { method: 'PATCH' })).status, 401);
  const post = (path: string, body: string, headers = {}) => fetch(base + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body,
  });
  const health = await fetch(base + '/health', { headers: { Origin: 'https://simu.example' } });
  assert.equal(health.headers.get('access-control-allow-origin'), 'https://simu.example');
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(health.headers.has('x-powered-by'), false);
  assert.equal((await post('/auth/logout', '{}', { Cookie: 'scz_session=test' })).status, 403);
  assert.equal((await post('/auth/logout', '{}', { Origin: 'http://localhost:3000' })).status, 403);
  const logout = await post('/auth/logout', '{}', { Origin: 'https://simu.example' });
  assert.match(logout.headers.get('set-cookie') ?? '', /HttpOnly; Secure; SameSite=Lax/i);
  const malformed = await post('/feedback', '{broken');
  assert.equal(malformed.status, 400);
  assert.doesNotMatch(await malformed.text(), /broken|stack|SyntaxError/);
  assert.equal((await post('/feedback', JSON.stringify('a'.repeat(1024 * 1024)))).status, 413);
  assert.equal((await fetch(base + '/community/bootstrap?page=-1')).status, 400);
  assert.equal((await fetch(base + '/places/bad-id', { method: 'DELETE' })).status, 400);
  for (let i = 0; i < 10; i++) {
    assert.equal((await post(i % 2 ? '/auth/google' : '/auth/session', '{}')).status, 400);
  }
  assert.equal((await post('/auth/google', '{}')).status, 429);
  for (let i = 0; i < 12; i++) assert.equal((await post('/agent/chat', '{}')).status, 400);
  assert.equal((await post('/agent/chat', '{}')).status, 429);
});
