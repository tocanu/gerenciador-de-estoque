import { after, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, statSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import core from '../server/core.js';
import dbm from '../server/db.js';
import util from '../server/api/util.js';

const root = mkdtempSync(join(tmpdir(), 'loja-'));
let n = 0;
let dir;
let admin;
let seller;

const call = async (method, args = {}, ctx = admin) => {
  const r = await core.call(method, args, ctx);
  if (!r.ok) throw Object.assign(new Error(r.error), r);
  return r.data;
};
const sql = (q, ...a) => dbm.get().prepare(q).get(...a);
const stockOf = (id) => sql('SELECT stock FROM product_variants WHERE id = ?', id).stock;
const today = util.localDate();

const product = async (over = {}) => {
  const id = await call('products.save', {
    name: 'Camiseta', category: 'Camisetas', brand: 'Hering', cost_price: 20, sale_price: 50, min_stock: 1,
    variants: [{ color: 'Azul', size: 'M', stock: 10 }, { color: 'Azul', size: 'G', stock: 5 }], ...over,
  });
  return (await call('products.get', { id })).variants;
};
const sale = (variant_id, quantity, payments, over = {}, ctx = admin) =>
  call('sales.create', { items: [{ variant_id, quantity }], payments, ...over }, ctx);
const cash = (amount) => [{ method: 'dinheiro', amount }];
const customer = (over = {}) => call('customers.save', { name: 'Maria', credit_limit: 500, ...over });

beforeEach(async () => {
  dbm.close();
  dir = join(root, String(++n));
  dbm.open(dir);
  admin = { user: null };
  seller = { user: null };
  await call('auth.setup', { storeName: 'Hering Teste', name: 'Dono', username: 'dono', password: 'senha-dono' });
  await call('users.save', { name: 'Vendedora', username: 'venda', password: 'senha-venda', role: 'vendedor' });
  await call('auth.login', { username: 'venda', password: 'senha-venda' }, seller);
  await call('cash.open', { amount: 100 });
});
after(() => { dbm.close(); rmSync(root, { recursive: true, force: true }); });

describe('usuários', () => {
  it('recusa senha errada, segundo cadastro inicial e quem não entrou', async () => {
    await assert.rejects(call('auth.login', { username: 'dono', password: 'x' }, { user: null }), /inválidos/);
    await assert.rejects(call('auth.setup', { name: 'a', username: 'b', password: 'cccc' }, { user: null }), /já foi configurado/);
    await assert.rejects(call('products.list', {}, { user: null }), /login/);
  });
  it('vendedor vende, mas não vê relatórios nem muda produto', async () => {
    const [m] = await product();
    await sale(m.id, 1, cash(50), {}, seller);
    for (const method of ['reports.stockValue', 'finance.summary', 'products.save', 'stock.adjust', 'backup.run'])
      await assert.rejects(call(method, {}, seller), /administradores/, method);
  });
  it('desativar um usuário derruba o acesso dele na hora', async () => {
    const u = (await call('users.list')).find((x) => x.username === 'venda');
    await call('users.save', { ...u, active: false });
    await assert.rejects(call('products.list', {}, seller), /login/);
  });
});

describe('produtos', () => {
  it('cria a grade com EAN-13 válido e registra o estoque inicial', async () => {
    const vs = await product();
    assert.equal(vs.length, 2);
    for (const v of vs) {
      assert.match(v.barcode, /^2\d{12}$/);
      const s = [...v.barcode].reduce((a, d, i) => a + Number(d) * (i % 2 ? 3 : 1), 0);
      assert.equal(s % 10, 0);
    }
    const moves = await call('stock.movements', { variantId: vs[0].id });
    assert.deepEqual([moves[0].type, moves[0].quantity, moves[0].balance_after], ['entrada', 10, 10]);
  });
  it('recusa variação e código de barras repetidos', async () => {
    await assert.rejects(product({ variants: [{ color: 'Azul', size: 'M' }, { color: 'azul', size: 'm' }] }), /repetida/);
    await product({ variants: [{ color: 'A', size: 'P', barcode: '789' }] });
    await assert.rejects(product({ variants: [{ color: 'A', size: 'P', barcode: '789' }] }), /já está em uso/);
  });
  it('recusa estoque inicial quebrado ou negativo sem gravar o produto', async () => {
    for (const stock of [-1, 1.5, 'abc']) await assert.rejects(product({ variants: [{ color: 'A', stock }] }), /inteiro/);
    assert.equal((await call('products.list')).length, 0);
  });
  it('traz os produtos da versão antiga uma única vez', async () => {
    const list = [
      { id: 1, name: 'Polo', barcode: '111', quantity: 4, price: 79.9, category: 'Camisetas', minStock: 3 },
      { id: 2, name: 'Meia', barcode: '', quantity: 0, price: 0, category: 'Meias' },
    ];
    assert.equal(await call('products.importLegacy', { list }), 2);
    const [p] = await call('products.list', { search: 'Polo' });
    assert.deepEqual([p.total_stock, p.sale_price, p.min_stock], [4, 79.9, 3]);
    await assert.rejects(call('products.importLegacy', { list }), /já tem produtos/);
  });
  it('a importação é tudo ou nada', async () => {
    const ok = { name: 'Polo', barcode: '111', quantity: 4, price: 79.9, category: 'C' };
    await assert.rejects(call('products.importLegacy', { list: [ok, { ...ok, name: 'Outra' }] }), /já está em uso/);
    assert.equal((await call('products.list')).length, 0);
  });
});

describe('vendas', () => {
  it('baixa o estoque, divide o pagamento e dá troco só do dinheiro', async () => {
    const [m] = await product();
    const id = await sale(m.id, 2, [{ method: 'pix', amount: 60 }, { method: 'dinheiro', amount: 50 }]);
    const s = await call('sales.get', { id });
    assert.deepEqual([s.total, s.change_amount], [100, 10]);
    assert.deepEqual(s.payments.map((p) => [p.method, p.amount]), [['pix', 60], ['dinheiro', 40]]);
    assert.equal(stockOf(m.id), 8);
    assert.equal((await call('cash.current')).expectedCash, 140);
    await assert.rejects(sale(m.id, 1, [{ method: 'pix', amount: 60 }]), /Troco/);
    await assert.rejects(sale(m.id, 1, cash(49.99)), /insuficiente/);
  });
  it('não vende sem estoque, mesmo com o item repetido no carrinho', async () => {
    const [, g] = await product();
    await assert.rejects(sale(g.id, 6, cash(300)), /Estoque insuficiente/);
    await assert.rejects(call('sales.create', {
      items: [{ variant_id: g.id, quantity: 3 }, { variant_id: g.id, quantity: 3 }], payments: cash(300),
    }), /Estoque insuficiente/);
    assert.equal(stockOf(g.id), 5);
    assert.equal((await call('sales.list')).length, 0);
  });
  it('só o administrador libera venda acima do saldo', async () => {
    const [, g] = await product();
    await assert.rejects(sale(g.id, 6, cash(300), { allow_negative: true }, seller), (e) => e.authRequired === true);
    await sale(g.id, 6, cash(300), { allow_negative: true, authorization: { username: 'dono', password: 'senha-dono' } }, seller);
    assert.equal(stockOf(g.id), -1);
    await sale(g.id, 1, cash(50), { allow_negative: true });
    assert.equal(stockOf(g.id), -2);
  });
  it('exige caixa aberto', async () => {
    const [m] = await product();
    await call('cash.close', { counted: 100 });
    await assert.rejects(sale(m.id, 1, cash(50)), /Abra o caixa/);
  });
  it('desconto do vendedor acima do limite pede a senha do administrador', async () => {
    const [m] = await product();
    await sale(m.id, 1, cash(45), { discount: 5 }, seller);
    await assert.rejects(sale(m.id, 1, cash(40), { discount: 10 }, seller), (e) => e.authRequired === true);
    await assert.rejects(call('sales.create', { items: [{ variant_id: m.id, quantity: 1, unit_price: 30 }], payments: cash(30) }, seller), (e) => e.authRequired === true);
    await sale(m.id, 1, cash(40), { discount: 10, authorization: { username: 'dono', password: 'senha-dono' } }, seller);
  });
  it('aplica a melhor promoção do dia e ignora a vencida', async () => {
    const [m] = await product();
    await call('promotions.save', { name: 'Verão', discount_type: 'percent', value: 10, scope: 'category', scope_value: 'camisetas' });
    await call('promotions.save', { name: 'Tudo', discount_type: 'fixed', value: 15, scope: 'all' });
    await call('promotions.save', { name: 'Velha', discount_type: 'percent', value: 90, scope: 'all', end_date: '2020-01-01' });
    assert.equal((await call('products.findBarcode', { code: m.barcode })).promo_price, 35);
    const s = await call('sales.get', { id: await sale(m.id, 1, cash(35), {}, seller) });
    assert.equal(s.total, 35);
  });
});

describe('cancelamento', () => {
  it('devolve estoque, cancela parcelas e devolve o vale usado', async () => {
    const [m] = await product();
    const c = await customer();
    const first = await call('sales.get', { id: await sale(m.id, 1, cash(50)) });
    const { voucher } = await call('returns.create', { saleId: first.id, refund_method: 'vale', items: [{ sale_item_id: first.items[0].id, quantity: 1 }] });
    const id = await sale(m.id, 2, [{ method: 'vale', amount: 50, voucher_code: voucher.code }, { method: 'crediario', amount: 50 }], { customer_id: c, crediario: { installments: 2 } });
    assert.equal(stockOf(m.id), 8);
    await call('sales.cancel', { id, reason: 'teste' });
    assert.equal(stockOf(m.id), 10);
    assert.equal((await call('vouchers.get', { code: voucher.code })).balance, 50);
    assert.equal((await call('customers.credit', { id: c })).balance, 0);
    await assert.rejects(call('sales.cancel', { id, reason: 'de novo' }), /já está cancelada/);
  });
  it('dinheiro de caixa já fechado sai do caixa de hoje e não muda o fechamento antigo', async () => {
    const [m] = await product();
    const id = await sale(m.id, 1, cash(50));
    const closed = await call('cash.close', { counted: 150 });
    await assert.rejects(call('sales.cancel', { id, reason: 'x' }), /Abra o caixa/);
    assert.equal(stockOf(m.id), 9);
    dbm.get().prepare("UPDATE cash_sessions SET closed_at = datetime('now','localtime','-1 minute')").run();
    await call('cash.open', { amount: 200 });
    await call('sales.cancel', { id, reason: 'x' });
    assert.equal((await call('cash.current')).expectedCash, 150);
    assert.equal((await call('cash.get', { id: closed })).expectedCash, 150);
    const flow = await call('finance.cashflow', { from: today, to: today });
    assert.deepEqual([flow.totals.in, flow.totals.out], [50, 50]);
  });
});

describe('trocas e devoluções', () => {
  it('devolver peça por peça soma exatamente o valor pago', async () => {
    const [m] = await product();
    const s = await call('sales.get', { id: await sale(m.id, 3, cash(100), { discount: 50 }) });
    let total = 0;
    for (let i = 0; i < 3; i++) total += (await call('returns.create', { saleId: s.id, type: 'devolucao', refund_method: 'dinheiro', items: [{ sale_item_id: s.items[0].id, quantity: 1 }] })).total;
    assert.equal(util.r2(total), 100);
    assert.equal(stockOf(m.id), 10);
    assert.equal((await call('cash.current')).expectedCash, 100);
    await assert.rejects(call('returns.create', { saleId: s.id, refund_method: 'vale', items: [{ sale_item_id: s.items[0].id, quantity: 1 }] }), /maior que a disponível/);
  });
  it('peça com defeito não volta ao estoque', async () => {
    const [m] = await product();
    const s = await call('sales.get', { id: await sale(m.id, 1, cash(50)) });
    await call('returns.create', { saleId: s.id, refund_method: 'vale', items: [{ sale_item_id: s.items[0].id, quantity: 1, back_to_stock: false }] });
    assert.equal(stockOf(m.id), 9);
  });
  it('não devolve dinheiro nem vale do que o cliente ainda não pagou', async () => {
    const [m] = await product();
    const c = await customer();
    const s = await call('sales.get', { id: await sale(m.id, 2, [{ method: 'crediario', amount: 100 }], { customer_id: c }) });
    const items = [{ sale_item_id: s.items[0].id, quantity: 1 }];
    for (const refund_method of ['dinheiro', 'vale', 'estorno'])
      await assert.rejects(call('returns.create', { saleId: s.id, refund_method, items }), /[Aa]bater/, refund_method);
    const r = await call('returns.create', { saleId: s.id, refund_method: 'abater_crediario', items });
    assert.equal(r.voucher, null);
    assert.equal((await call('customers.credit', { id: c })).balance, 50);
  });
  it('o que passar da dívida vira vale', async () => {
    const [m] = await product();
    const c = await customer();
    const s = await call('sales.get', { id: await sale(m.id, 1, [{ method: 'pix', amount: 30 }, { method: 'crediario', amount: 20 }], { customer_id: c }) });
    const r = await call('returns.create', { saleId: s.id, refund_method: 'abater_crediario', items: [{ sale_item_id: s.items[0].id, quantity: 1 }] });
    assert.equal(r.voucher.amount, 30);
    assert.equal((await call('customers.credit', { id: c })).balance, 0);
  });
});

describe('crediário', () => {
  it('parcelas somam o total e o limite é respeitado', async () => {
    const [m] = await product();
    const c = await customer({ credit_limit: 100 });
    const s = await call('sales.get', { id: await sale(m.id, 2, [{ method: 'crediario', amount: 100 }], { customer_id: c, crediario: { installments: 3, first_due: '2027-01-31' } }) });
    assert.deepEqual(s.installments.map((i) => i.amount), [33.34, 33.33, 33.33]);
    assert.deepEqual(s.installments.map((i) => i.due_date), ['2027-01-31', '2027-02-28', '2027-03-31']);
    await assert.rejects(sale(m.id, 1, [{ method: 'crediario', amount: 50 }], { customer_id: c }, seller), (e) => e.authRequired === true);
    await assert.rejects(sale(m.id, 1, [{ method: 'crediario', amount: 50 }]), /Selecione o cliente/);
  });
  it('cobra multa e juros do atraso e aceita pagamento parcial', async () => {
    const [m] = await product();
    const c = await customer();
    await sale(m.id, 2, [{ method: 'crediario', amount: 100 }], { customer_id: c, crediario: { installments: 1, first_due: util.addDays(today, -30) } });
    let [i] = await call('installments.list', { status: 'vencida' });
    assert.deepEqual([i.charges.fee, i.charges.interest, i.charges.total], [2, 3, 105]);
    const group = await call('installments.pay', { customerId: c, method: 'dinheiro', items: [{ installment_id: i.id, amount: 40, interest: 5 }] });
    assert.equal((await call('installments.receipt', { group })).total, 45);
    [i] = await call('installments.list', { status: 'vencida' });
    assert.equal(i.charges.remaining, 60);
    assert.equal((await call('cash.current')).expectedCash, 145);
    await assert.rejects(call('customers.delete', { id: c }), /em aberto/);
  });
});

describe('estoque', () => {
  it('saída não deixa saldo negativo e ajuste grava a diferença', async () => {
    const [m] = await product();
    await assert.rejects(call('stock.adjust', { variantId: m.id, mode: 'saida', quantity: 11, reason: 'x' }), /Estoque insuficiente/);
    await assert.rejects(call('stock.adjust', { variantId: m.id, mode: 'entrada', quantity: 1.5, reason: 'x' }), /inválida/);
    assert.equal(await call('stock.adjust', { variantId: m.id, mode: 'ajuste', quantity: 7, reason: 'contagem' }), 7);
    const row = (await call('stock.audit')).find((r) => r.id === m.id);
    assert.deepEqual([row.ajustes, row.divergence], [-3, 0]);
  });
  it('venda feita depois da contagem não é apagada ao finalizar o inventário', async () => {
    const [m, g] = await product();
    const id = await call('inventory.create', {});
    await call('inventory.count', { inventoryId: id, variantId: m.id, quantity: 9, mode: 'set' });
    await sale(m.id, 1, cash(50));
    await sale(g.id, 1, cash(50));
    const { adjusted } = await call('inventory.finish', { id });
    assert.equal(adjusted, 1);
    assert.equal(stockOf(m.id), 8);
    assert.equal(stockOf(g.id), 4);
  });
  it('a contagem mostrada é a mesma que será ajustada', async () => {
    const [m] = await product();
    const id = await call('inventory.create', {});
    await call('inventory.count', { inventoryId: id, barcode: m.barcode });
    const r = await call('inventory.count', { inventoryId: id, barcode: m.barcode });
    assert.equal(r.counted_qty, 2);
    const item = (await call('inventory.get', { id })).items.find((i) => i.variant_id === m.id);
    assert.equal(item.system_qty, 10);
  });
});

describe('compras', () => {
  it('rateia o frete, calcula custo médio e gera parcelas', async () => {
    const [m] = await product({ variants: [{ color: 'A', size: 'M', stock: 10 }] });
    const supplier_id = await call('suppliers.save', { name: 'Fábrica' });
    const id = await call('purchases.create', { supplier_id, items: [{ variant_id: m.id, quantity: 10, unit_cost: 30 }], freight: 100, payment: { installments: 3 } });
    assert.equal(stockOf(m.id), 20);
    assert.equal((await call('products.findBarcode', { code: m.barcode })).cost, 30);
    const p = await call('purchases.get', { id });
    assert.equal(util.r2(p.payables.reduce((a, x) => a + x.amount, 0)), 400);
    assert.equal((await call('suppliers.priceComparison'))[0].best_cost, 40);
    await call('purchases.cancel', { id });
    assert.equal(stockOf(m.id), 10);
  });
  it('produto sem custo (veio da versão antiga) assume o custo da compra', async () => {
    const [m] = await product({ cost_price: 0, variants: [{ color: 'A', size: 'M', stock: 57 }] });
    await call('purchases.create', { items: [{ variant_id: m.id, quantity: 1, unit_cost: 70 }], freight: 10, payment: { mode: 'avista' } });
    assert.equal((await call('products.findBarcode', { code: m.barcode })).cost, 80);
  });
  it('não cancela compra cujas peças já foram vendidas', async () => {
    const [m] = await product({ variants: [{ color: 'A', size: 'M' }] });
    const id = await call('purchases.create', { items: [{ variant_id: m.id, quantity: 2, unit_cost: 10 }], payment: { mode: 'avista' } });
    await sale(m.id, 1, cash(50));
    await assert.rejects(call('purchases.cancel', { id }), /Estoque insuficiente/);
    assert.equal((await call('purchases.get', { id })).status, 'recebida');
  });
});

describe('financeiro e relatórios', () => {
  it('DRE desconta custo, devolução e despesas', async () => {
    const [m] = await product();
    const s = await call('sales.get', { id: await sale(m.id, 3, cash(150)) });
    await call('returns.create', { saleId: s.id, refund_method: 'vale', items: [{ sale_item_id: s.items[0].id, quantity: 1 }] });
    const pid = await call('payables.save', { description: 'Aluguel', expense_type: 'fixa', amount: 25, due_date: today });
    const d = await call('finance.dre', { from: today, to: today });
    assert.deepEqual([d.net_revenue, d.cmv, d.gross_profit, d.net_profit], [100, 40, 60, 35]);
    await call('payables.pay', { id: pid });
    const flow = await call('finance.cashflow', { from: today, to: today });
    assert.deepEqual([flow.totals.in, flow.totals.out], [150, 25]);
  });
  it('todas as consultas de leitura funcionam com dados reais', async () => {
    const [m] = await product();
    const c = await customer({ birth_date: today });
    await sale(m.id, 9, [{ method: 'crediario', amount: 450 }], { customer_id: c, crediario: { installments: 2, first_due: util.addDays(today, -5) } });
    await sale(m.id, 1, cash(50));
    const range = { from: util.addDays(today, -40), to: today };
    for (const groupBy of ['day', 'week', 'month']) assert.equal((await call('reports.revenue', { ...range, groupBy })).at(-1).net, 500);
    for (const by of ['category', 'brand', 'size', 'color', 'seller', 'payment', 'weekday', 'hour']) assert.ok((await call('reports.breakdown', { ...range, by })).length, by);
    assert.equal((await call('reports.products', range))[0].qty, 10);
    assert.equal((await call('reports.sizeGrid', { ...range, category: 'Camisetas' })).length, 2);
    assert.equal((await call('reports.purchaseSuggestions'))[0].stock, 0);
    assert.equal((await call('reports.stockValue'))[0].pieces, 5);
    assert.deepEqual(await call('reports.stale', { days: 30 }), []);
    const d = await call('insights.dashboard');
    assert.equal(d.today.revenue, 500);
    assert.ok(d.alerts.some((a) => /parcelas atrasadas/.test(a.title)) && d.birthdays.length === 1);
    assert.equal((await call('credit.analysis')).overdue, 225);
    assert.equal((await call('customers.get', { id: c })).sales.length, 1);
    for (const filter of ['', 'devedores', 'atrasados', 'aniversariantes']) assert.equal((await call('customers.list', { filter, search: 'mar' })).length, 1);
    for (const status of ['', 'aberta', 'vencida', 'paga']) {
      await call('payables.list', { status, search: 'x' });
      await call('receivables.list', { status });
      await call('installments.list', { status, search: 'mar', ...range });
    }
    for (const x of ['suppliers.list', 'purchases.list', 'returns.list', 'vouchers.list', 'cash.history', 'finance.summary', 'payables.categories', 'stock.low', 'inventory.list', 'products.options', 'promotions.list', 'settings.get', 'stock.defaultMin'])
      await call(x);
    assert.equal((await call('products.searchVariants', { q: 'camiseta azul' })).length, 2);
    assert.equal((await call('sales.list', { ...range, search: 'maria', status: 'concluida' })).length, 1);
  });
});

describe('backup', () => {
  it('copia, restaura e guarda o estado de antes', async () => {
    const [m] = await product();
    const results = await call('backup.run');
    assert.ok(results.every((r) => r.ok), JSON.stringify(results));
    await sale(m.id, 4, cash(200));
    await call('backup.restore', { file: results[0].file });
    await assert.rejects(call('products.list'), /login/);
    await call('auth.login', { username: 'dono', password: 'senha-dono' });
    assert.equal(stockOf(m.id), 10);
    assert.ok(readdirSync(join(dir, 'backups')).some((f) => f.includes('antes-restauracao')));
  });
  it('lista as cópias com a hora local', async () => {
    const [{ file }] = await call('backup.run');
    const d = statSync(file).mtime, p = (n) => String(n).padStart(2, '0');
    const listed = (await call('backup.list')).find((b) => b.file === file);
    assert.equal(listed.date.slice(0, 16), `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`);
  });
  it('recusa um arquivo que não é backup e mantém os dados', async () => {
    const bad = join(dir, 'ruim.db');
    writeFileSync(bad, 'nada');
    await assert.rejects(call('backup.restore', { file: bad }), /não é um backup/);
    assert.equal((await call('users.list')).length, 2);
  });
  it('avisa quando um destino falha sem perder a cópia local', async () => {
    writeFileSync(join(dir, 'arquivo'), '');
    await call('settings.save', { backup_folders: [{ type: 'folder', path: join(dir, 'arquivo', 'x'), label: 'Ruim' }] });
    const r = await call('backup.run');
    assert.deepEqual(r.map((x) => x.ok), [true, false]);
  });
  it('faz cópia automática uma vez por dia mesmo sem destino externo', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 7 * 3600 * 1000 });
    const { default: backup } = await import('../server/api/backup.js');
    assert.equal(backup.needsScheduledBackup(), true);
    await call('backup.run');
    assert.equal(backup.needsScheduledBackup(), false);
  });
});
