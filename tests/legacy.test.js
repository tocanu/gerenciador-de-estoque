import { it } from 'node:test';
import assert from 'node:assert/strict';
import { legacyProducts, markLegacyDone } from '../src/lib/legacy.js';

const store = (products) => {
  const m = new Map(products === undefined ? [] : [['products', products]]);
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};
const sample = { name: 'Camiseta Básica', barcode: '7891234567890' };

it('acha os produtos antigos, ignora só os exemplos e não oferece duas vezes', () => {
  const s = store(JSON.stringify([sample, { name: 'Polo', barcode: '1' }, { name: ' ' }, null]));
  assert.equal(legacyProducts(s).length, 2);
  markLegacyDone(s);
  assert.deepEqual(legacyProducts(s), []);
  for (const raw of [undefined, 'x', '{}', '[]', JSON.stringify([sample])]) assert.deepEqual(legacyProducts(store(raw)), []);
});
