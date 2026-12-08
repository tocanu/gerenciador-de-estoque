import type { Product } from './types.ts';

export type SortKey = 'id' | 'barcode' | 'name' | 'category' | 'quantity' | 'price' | 'total';
export interface SortState {
  key: SortKey;
  dir: 'asc' | 'desc';
}

export interface ProductFormInput {
  name: string;
  barcode: string;
  category: string;
  quantity: string;
  price: string;
  minStock: string;
}

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatBRL(value: number): string {
  return brlFormatter.format(value);
}

function isValidProduct(value: unknown): value is Product {
  if (typeof value !== 'object' || value === null) return false;
  const p = value as Record<string, unknown>;
  const validMinStock =
    p.minStock === undefined ||
    (typeof p.minStock === 'number' && Number.isInteger(p.minStock) && p.minStock >= 0);

  return (
    typeof p.id === 'number' &&
    Number.isFinite(p.id) &&
    typeof p.name === 'string' &&
    p.name.trim().length > 0 &&
    typeof p.barcode === 'string' &&
    typeof p.category === 'string' &&
    p.category.trim().length > 0 &&
    typeof p.quantity === 'number' &&
    Number.isInteger(p.quantity) &&
    p.quantity >= 0 &&
    typeof p.price === 'number' &&
    Number.isFinite(p.price) &&
    p.price >= 0 &&
    validMinStock
  );
}

export function parseProducts(raw: string | null, fallback: Product[]): Product[] {
  if (raw === null) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    return parsed.filter(isValidProduct);
  } catch {
    return fallback;
  }
}

export function nextProductId(products: Product[]): number {
  return products.reduce((max, p) => Math.max(max, p.id), 0) + 1;
}

export function getCategories(products: Product[]): string[] {
  return [...new Set(products.map(p => p.category))].sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  );
}

export function resolveCategory(selected: string | null, categories: string[]): string | null {
  return selected !== null && categories.includes(selected) ? selected : null;
}

export function filterProducts(
  products: Product[],
  searchTerm: string,
  category: string | null,
): Product[] {
  const term = searchTerm.trim().toLowerCase();
  return products.filter(p => {
    const matchSearch =
      term === '' ||
      p.name.toLowerCase().includes(term) ||
      p.category.toLowerCase().includes(term) ||
      p.barcode.toLowerCase().includes(term);
    const matchCategory = category === null || p.category === category;
    return matchSearch && matchCategory;
  });
}

function getSortValue(product: Product, key: SortKey): string | number {
  return key === 'total' ? product.quantity * product.price : product[key];
}

export function sortProducts(products: Product[], sort: SortState | null): Product[] {
  if (!sort) return products;
  return [...products].sort((a, b) => {
    const av = getSortValue(a, sort.key);
    const bv = getSortValue(b, sort.key);
    const cmp =
      typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av).localeCompare(String(bv), 'pt-BR');
    return sort.dir === 'asc' ? cmp : -cmp;
  });
}

export function isLowStock(product: Product): boolean {
  return product.minStock !== undefined && product.quantity <= product.minStock;
}

export function normalizeProductInput(input: ProductFormInput): Omit<Product, 'id'> | null {
  const name = input.name.trim();
  const category = input.category.trim();
  if (!name || !category) return null;

  const rawQty = input.quantity.trim();
  const rawPrice = input.price.trim();
  if (rawQty === '' || rawPrice === '') return null;

  const quantity = Number(rawQty);
  const price = Number(rawPrice);
  if (!Number.isInteger(quantity) || quantity < 0 || !Number.isFinite(price) || price < 0) {
    return null;
  }

  const trimmedMinStock = input.minStock.trim();
  let minStock: number | undefined;
  if (trimmedMinStock !== '') {
    minStock = Number(trimmedMinStock);
    if (!Number.isInteger(minStock) || minStock < 0) return null;
  }

  return {
    name,
    barcode: input.barcode.trim(),
    category,
    quantity,
    price,
    ...(minStock !== undefined && { minStock }),
  };
}

export function hasDuplicateBarcode(
  products: Product[],
  barcode: string,
  ignoreId?: number,
): boolean {
  const normalized = barcode.trim().toLowerCase();
  if (!normalized) return false;
  return products.some(
    p => p.id !== ignoreId && p.barcode.trim().toLowerCase() === normalized,
  );
}
