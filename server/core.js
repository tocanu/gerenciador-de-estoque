const dbm = require('./db');
const { AppError } = require('./api/util');

const handlers = new Map();
for (const mod of ['auth', 'products', 'sales', 'customers', 'purchases', 'finance', 'reports', 'backup']) {
  for (const [name, fn] of Object.entries(require(`./api/${mod}`))) if (name.includes('.')) handlers.set(name, fn);
}

async function call(method, args, ctx) {
  const fn = handlers.get(method);
  if (!fn) return { ok: false, error: `Método desconhecido: ${method}` };
  try {
    // Relê o usuário a cada pedido: quem foi desativado ou perdeu o acesso para na hora.
    if (ctx.user) ctx.user = dbm.get().prepare('SELECT * FROM users WHERE id = ? AND active = 1').get(ctx.user.id) ?? null;
    return { ok: true, data: await fn(args || {}, ctx) };
  } catch (err) {
    const msg = err?.message || String(err);
    if (msg.startsWith('AUTH_REQUIRED:')) return { ok: false, error: msg.slice(14), authRequired: true };
    if (err instanceof AppError) return { ok: false, error: msg };
    if (/UNIQUE constraint failed/.test(msg)) return { ok: false, error: 'Registro duplicado: já existe um cadastro com esses dados.' };
    if (/FOREIGN KEY constraint failed/.test(msg)) return { ok: false, error: 'Este registro está vinculado a outros dados e não pode ser alterado/excluído.' };
    console.error(`[api] ${method}:`, err);
    return { ok: false, error: `Erro inesperado: ${msg}` };
  }
}

module.exports = { call };
