// A versão antiga guardava os produtos no navegador, na chave "products".
const DONE = 'produtosAntigosTrazidos';
const SAMPLES = new Set(['7891234567890', '7891234567891', '7891234567892', '7891234567893', '7891234567894']);

export function legacyProducts(storage) {
  try {
    if (storage.getItem(DONE)) return [];
    const list = JSON.parse(storage.getItem('products'));
    if (!Array.isArray(list)) return [];
    const valid = list.filter((p) => p && typeof p.name === 'string' && p.name.trim());
    // Só os 5 exemplos que vinham no app: não há nada da loja para trazer.
    return valid.every((p) => SAMPLES.has(p.barcode)) ? [] : valid;
  } catch {
    return [];
  }
}
export const markLegacyDone = (storage) => storage.setItem(DONE, '1');
