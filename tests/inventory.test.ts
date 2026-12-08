import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Product } from '../src/types.ts';
import {
  parseProducts,
  nextProductId,
  getCategories,
  resolveCategory,
  filterProducts,
  sortProducts,
  isLowStock,
  normalizeProductInput,
  hasDuplicateBarcode,
  formatBRL,
} from '../src/inventory.ts';

const SAMPLE: Product[] = [
  { id: 1, name: 'Camiseta Básica', barcode: '7891234567890', quantity: 50, price: 49.99, category: 'Camisetas', minStock: 10 },
  { id: 2, name: 'Vestido Casual', barcode: '7891234567892', quantity: 4, price: 129.99, category: 'Vestidos', minStock: 5 },
  { id: 3, name: 'Óculos de Sol', barcode: '7891234567899', quantity: 0, price: 199.9, category: 'Óculos', minStock: 0 },
];

describe('parseProducts', () => {
  it('returns fallback when storage is empty (null)', () => {
    assert.deepEqual(parseProducts(null, SAMPLE), SAMPLE);
  });

  it('returns fallback on malformed JSON or non-array valid JSON', () => {
    assert.deepEqual(parseProducts('{bad json', SAMPLE), SAMPLE);
    assert.deepEqual(parseProducts('null', SAMPLE), SAMPLE);
    assert.deepEqual(parseProducts('{}', SAMPLE), SAMPLE);
    assert.deepEqual(parseProducts('42', SAMPLE), SAMPLE);
  });

  it('preserves an explicit empty array when user deleted all products', () => {
    assert.deepEqual(parseProducts('[]', SAMPLE), []);
  });

  it('filters out corrupted product entries while keeping valid ones', () => {
    const raw = JSON.stringify([
      SAMPLE[0],
      { id: 'bad', name: 'Broken' },
      null,
      { id: 9, name: 'Sem preço', barcode: '123', quantity: 2, price: -1, category: 'Outros' },
      { id: 10, name: 'Fracionado', barcode: '124', quantity: 1.5, price: 10, category: 'Outros' },
    ]);
    assert.deepEqual(parseProducts(raw, SAMPLE), [SAMPLE[0]]);
  });
});

describe('nextProductId', () => {
  it('returns 1 for an empty list', () => {
    assert.equal(nextProductId([]), 1);
  });

  it('returns max existing id + 1 regardless of order', () => {
    assert.equal(nextProductId([SAMPLE[2], SAMPLE[0]]), 4);
  });
});

describe('getCategories & resolveCategory', () => {
  it('returns unique categories sorted in pt-BR alphabetical order', () => {
    const cats = getCategories([
      ...SAMPLE,
      { ...SAMPLE[0], id: 4, category: 'Camisetas' },
    ]);
    assert.deepEqual(cats, ['Camisetas', 'Óculos', 'Vestidos']);
  });

  it('resets selected category to null when it no longer exists', () => {
    assert.equal(resolveCategory('Vestidos', ['Camisetas']), null);
    assert.equal(resolveCategory('Camisetas', ['Camisetas']), 'Camisetas');
    assert.equal(resolveCategory(null, ['Camisetas']), null);
  });
});

describe('filterProducts', () => {
  it('trims search term and matches name, category, or barcode', () => {
    assert.deepEqual(
      filterProducts(SAMPLE, '  7891234567892 ', null).map(p => p.id),
      [2],
    );
    assert.deepEqual(
      filterProducts(SAMPLE, ' camiseta ', null).map(p => p.id),
      [1],
    );
    assert.deepEqual(
      filterProducts(SAMPLE, 'óculos', null).map(p => p.id),
      [3],
    );
  });

  it('combines search term and category filter', () => {
    assert.deepEqual(
      filterProducts(SAMPLE, '789', 'Vestidos').map(p => p.id),
      [2],
    );
  });
});

describe('sortProducts', () => {
  it('sorts by total value (quantity * price) without mutating input', () => {
    const snapshot = SAMPLE.map(p => p.id);
    const asc = sortProducts(SAMPLE, { key: 'total', dir: 'asc' });
    const desc = sortProducts(SAMPLE, { key: 'total', dir: 'desc' });

    assert.deepEqual(SAMPLE.map(p => p.id), snapshot);
    assert.deepEqual(asc.map(p => p.id), [3, 2, 1]);
    assert.deepEqual(desc.map(p => p.id), [1, 2, 3]);
  });

  it('sorts by barcode and by pt-BR name', () => {
    assert.deepEqual(
      sortProducts(SAMPLE, { key: 'barcode', dir: 'desc' }).map(p => p.id),
      [3, 2, 1],
    );
    assert.deepEqual(
      sortProducts(SAMPLE, { key: 'name', dir: 'asc' }).map(p => p.id),
      [1, 3, 2],
    );
  });
});

describe('isLowStock', () => {
  it('flags quantity <= minStock including minStock === 0, and ignores undefined', () => {
    assert.equal(isLowStock(SAMPLE[0]), false);
    assert.equal(isLowStock(SAMPLE[1]), true);
    assert.equal(isLowStock(SAMPLE[2]), true);
    assert.equal(isLowStock({ ...SAMPLE[1], minStock: undefined }), false);
  });
});

describe('normalizeProductInput', () => {
  it('rejects whitespace-only names, negative/NaN, blank, and fractional stock numbers', () => {
    assert.equal(
      normalizeProductInput({ name: '   ', barcode: '', category: 'Outros', quantity: '1', price: '10', minStock: '' }),
      null,
    );
    assert.equal(
      normalizeProductInput({ name: 'Boné', barcode: '', category: 'Outros', quantity: '-1', price: '10', minStock: '' }),
      null,
    );
    assert.equal(
      normalizeProductInput({ name: 'Boné', barcode: '', category: 'Outros', quantity: '1', price: 'abc', minStock: '' }),
      null,
    );
    assert.equal(
      normalizeProductInput({ name: 'Boné', barcode: '', category: 'Outros', quantity: '', price: '10', minStock: '' }),
      null,
    );
    assert.equal(
      normalizeProductInput({ name: 'Boné', barcode: '', category: 'Outros', quantity: '1', price: '   ', minStock: '' }),
      null,
    );
    assert.equal(
      normalizeProductInput({ name: 'Boné', barcode: '', category: 'Outros', quantity: '2.5', price: '10', minStock: '' }),
      null,
    );
    assert.equal(
      normalizeProductInput({ name: 'Boné', barcode: '', category: 'Outros', quantity: '2', price: '10', minStock: '1.5' }),
      null,
    );
  });

  it('trims text fields and omits undefined minStock when blank', () => {
    assert.deepEqual(
      normalizeProductInput({
        name: '  Jaqueta  ',
        barcode: ' 7890001 ',
        category: 'Outros',
        quantity: '12',
        price: '199.90',
        minStock: '  ',
      }),
      {
        name: 'Jaqueta',
        barcode: '7890001',
        category: 'Outros',
        quantity: 12,
        price: 199.9,
      },
    );
  });

  it('preserves minStock === 0 when explicitly provided', () => {
    const normalized = normalizeProductInput({
      name: 'Meia',
      barcode: '',
      category: 'Outros',
      quantity: '5',
      price: '15',
      minStock: '0',
    });
    assert.equal(normalized?.minStock, 0);
  });
});

describe('hasDuplicateBarcode', () => {
  it('allows blank barcodes', () => {
    assert.equal(hasDuplicateBarcode(SAMPLE, ''), false);
    assert.equal(hasDuplicateBarcode(SAMPLE, '   '), false);
  });

  it('detects existing barcodes on other products and ignores self on edit', () => {
    assert.equal(hasDuplicateBarcode(SAMPLE, ' 7891234567890 '), true);
    assert.equal(hasDuplicateBarcode(SAMPLE, '7891234567890', 1), false);
    assert.equal(hasDuplicateBarcode(SAMPLE, '7891234567890', 2), true);
    assert.equal(hasDuplicateBarcode(SAMPLE, '7899999999999'), false);
  });
});

describe('formatBRL', () => {
  it('formats numbers as Brazilian Real currency', () => {
    assert.match(formatBRL(129.99), /^R\$\s129,99$/);
  });
});
