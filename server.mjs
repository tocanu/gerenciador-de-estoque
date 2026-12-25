// Servidor local: entrega o app e responde às telas. Só aceita este computador.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import dbm from './server/db.js';
import core from './server/core.js';
import backup from './server/api/backup.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const MAX_BODY = 10 * 1024 * 1024;
const LOCAL_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.png': 'image/png',
};

function readBody(req) {
  return new Promise((ok, fail) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        fail(new Error('Dados grandes demais.'));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on('end', () => ok(Buffer.concat(chunks).toString('utf8')));
    req.on('error', fail);
  });
}

export function createHandler({ distDir }) {
  // shortcut: entradas ficam na memória, gravar no banco se pedir senha a cada reinício incomodar
  const sessions = new Map();

  const api = async (req, res) => {
    const send = (status, body, headers) =>
      res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers }).end(JSON.stringify(body));
    if (req.method !== 'POST') return send(405, { ok: false, error: 'Método não permitido.' });
    // Exigir JSON obriga o navegador a barrar pedidos vindos de outros sites.
    if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { ok: false, error: 'Envie JSON.' });
    let body;
    try {
      body = JSON.parse(await readBody(req));
    } catch {
      return send(400, { ok: false, error: 'Dados inválidos.' });
    }
    const sid = /(?:^|;\s*)sid=([0-9a-f]{48})/.exec(req.headers.cookie ?? '')?.[1];
    const ctx = { user: sessions.get(sid) ?? null };
    const result = await core.call(body?.method, body?.args, ctx);
    if (result.ok && body.method === 'backup.restore') sessions.clear();
    if (['auth.login', 'auth.setup'].includes(body?.method) && ctx.user) {
      sessions.delete(sid);
      const fresh = randomBytes(24).toString('hex');
      sessions.set(fresh, ctx.user);
      return send(200, result, { 'set-cookie': `sid=${fresh}; HttpOnly; SameSite=Strict; Path=/` });
    }
    if (!ctx.user) sessions.delete(sid);
    if (!result.ok && !ctx.user && !String(body?.method).startsWith('auth.')) result.loginRequired = true;
    return send(200, result);
  };

  const asset = (res, pathname) => {
    let content;
    let path;
    try {
      path = resolve(distDir, `.${decodeURIComponent(pathname === '/' ? '/index.html' : pathname)}`);
      if (!path.startsWith(resolve(distDir) + sep)) throw new Error('fora da pasta');
      content = readFileSync(path);
    } catch {
      res.writeHead(404).end('Não encontrado');
      return;
    }
    res.writeHead(200, {
      'content-type': TYPES[extname(path)] ?? 'application/octet-stream',
      'cache-control': pathname.startsWith('/assets/') ? 'max-age=31536000, immutable' : 'no-cache',
    }).end(content);
  };

  return async (req, res, next) => {
    if (!LOCAL_HOST.test(req.headers.host ?? '')) {
      res.writeHead(403).end('Acesso negado');
      return;
    }
    const { pathname } = new URL(`http://local${req.url.startsWith('/') ? req.url : '/'}`);
    if (pathname === '/api') await api(req, res);
    else if (next) next();
    else asset(res, pathname);
  };
}

export function start(dataDir) {
  dbm.open(dataDir);
  const tick = () => {
    if (backup.needsScheduledBackup()) backup.runAll().catch((e) => console.error('Falha no backup:', e));
  };
  setTimeout(tick, 60_000).unref();
  setInterval(tick, 30 * 60_000).unref();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // A porta é a mesma da versão antiga para o navegador ainda enxergar os produtos salvos nele.
  const port = Number(process.env.PORT) || 5173;
  const distDir = join(ROOT, 'dist');
  if (!existsSync(join(distDir, 'index.html'))) {
    console.error('O app ainda não foi compilado. Rode: npm run build');
    process.exit(1);
  }
  createServer(createHandler({ distDir }))
    .on('error', (error) => {
      console.error(error.code === 'EADDRINUSE' ? `A porta ${port} já está em uso. O sistema já deve estar aberto.` : error);
      process.exit(1);
    })
    // Só abre o banco depois de garantir a porta: dois servidores nunca mexem nos mesmos dados.
    .listen(port, '127.0.0.1', () => {
      start(process.env.DATA_DIR || join(ROOT, 'dados'));
      console.log(`Estoque aberto em http://localhost:${port}`);
    });
}
