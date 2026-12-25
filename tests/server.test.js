import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHandler } from '../server.mjs';
import dbm from '../server/db.js';

const dir = mkdtempSync(join(tmpdir(), 'servidor-'));
let server;

const http = (method, path, body, headers = {}) => new Promise((ok, fail) => {
  const req = request({ host: '127.0.0.1', port: server.address().port, method, path, headers: { host: 'localhost:5173', 'content-type': 'application/json', ...headers } }, (res) => {
    let text = '';
    res.on('data', (c) => { text += c; });
    res.on('end', () => ok({ status: res.statusCode, text, cookie: res.headers['set-cookie']?.[0] }));
  });
  req.on('error', fail);
  req.end(typeof body === 'string' ? body : JSON.stringify(body));
});
const api = async (method, args, cookie) => {
  const r = await http('POST', '/api', { method, args }, cookie ? { cookie } : {});
  return { ...JSON.parse(r.text), cookie: r.cookie?.split(';')[0], raw: r.cookie };
};

before(async () => {
  mkdirSync(join(dir, 'dist'));
  writeFileSync(join(dir, 'dist', 'index.html'), '<h1>app</h1>');
  writeFileSync(join(dir, 'segredo.txt'), 'segredo');
  dbm.open(join(dir, 'dados'));
  server = createServer(createHandler({ distDir: join(dir, 'dist') }));
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
});
after(() => { server.close(); dbm.close(); rmSync(dir, { recursive: true, force: true }); });

describe('servidor local', () => {
  it('cada navegador tem a sua própria entrada', async () => {
    const a = await api('auth.setup', { storeName: 'Loja', name: 'Dono', username: 'dono', password: 'senha-dono' });
    assert.equal(a.ok, true);
    assert.match(a.raw, /HttpOnly/i);
    assert.match(a.raw, /SameSite=Strict/i);
    assert.equal((await api('users.list', {}, a.cookie)).ok, true);
    assert.equal((await api('users.list', {})).ok, false);
    await api('auth.logout', {}, a.cookie);
    assert.equal((await api('users.list', {}, a.cookie)).ok, false);
  });
  it('recusa outro site, outro formato e método desconhecido', async () => {
    const body = { method: 'auth.status', args: {} };
    assert.equal((await http('POST', '/api', body, { host: 'malicioso.com' })).status, 403);
    assert.equal((await http('POST', '/api', body, { 'content-type': 'text/plain' })).status, 415);
    assert.equal((await http('POST', '/api', '{oi')).status, 400);
    assert.equal((await http('GET', '/api')).status, 405);
    for (const m of ['nada.disso', 'constructor', '__proto__']) assert.equal((await api(m)).ok, false);
  });
  it('entrega o app e não deixa sair da pasta', async () => {
    assert.equal((await http('GET', '/')).text, '<h1>app</h1>');
    for (const p of ['/../segredo.txt', '/..%2fsegredo.txt', '/..%5csegredo.txt', '/%', '/nao-existe.js'])
      assert.equal((await http('GET', p)).status, 404, p);
  });
});
