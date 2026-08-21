import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { spawn } from 'node:child_process';

const port = 3987;
const baseUrl = `http://127.0.0.1:${port}`;
let server;
let adminCookie;

async function request(path, options = {}) {
  return fetch(`${baseUrl}${path}`, options);
}

async function waitForHealth() {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const response = await request('/api/health');
      if (response.ok) return;
    } catch {
      // Server is still starting.
    }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('Backend tidak siap dalam 15 detik');
}

before(async () => {
  server = spawn(process.execPath, ['server/index.js'], {
    cwd: process.cwd(),
    env: { ...process.env, NODE_ENV: 'test-server', PORT: String(port) },
    stdio: 'ignore',
  });
  await waitForHealth();
});

after(() => {
  server?.kill();
});

test('health endpoint responds', async () => {
  const response = await request('/api/health');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(await response.json(), {
    status: 'ok',
    message: 'Adinda Seafood API running',
  });
});

test('unknown API endpoints return JSON errors', async () => {
  const response = await request('/api/does-not-exist');
  assert.equal(response.status, 404);
  assert.match(response.headers.get('content-type') || '', /json/);
  assert.deepEqual(await response.json(), { error: 'Endpoint tidak ditemukan' });
});

test('public catalog endpoints respond with JSON', async () => {
  for (const path of ['/api/settings', '/api/settings/status', '/api/products', '/api/cod-zones', '/api/testimonials']) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type') || '', /json/);
    await response.json();
  }
});

test('admin orders are protected without a session', async () => {
  const response = await request('/api/orders');
  assert.equal(response.status, 401);
});

test('admin login creates a usable session', async () => {
  const response = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ password: process.env.ADMIN_PASSWORD || 'adinda2025' }),
  });
  assert.equal(response.status, 200);
  const setCookie = response.headers.get('set-cookie');
  assert.ok(setCookie, 'Login harus mengembalikan session cookie');
  adminCookie = setCookie.split(';', 1)[0];

  const check = await request('/api/auth/check', {
    headers: { cookie: adminCookie },
  });
  assert.equal(check.status, 200);
  assert.deepEqual(await check.json(), { isAdmin: true });

  const orders = await request('/api/orders', {
    headers: { cookie: adminCookie },
  });
  assert.equal(orders.status, 200);
  assert.ok(Array.isArray(await orders.json()));
});

test('invalid admin login is rejected', async () => {
  const response = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ password: 'definitely-wrong-password' }),
  });
  assert.equal(response.status, 401);
});
