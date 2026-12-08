import { useState, useEffect, useCallback, useRef } from 'react';
import type { Product } from './types';
import {
  filterProducts,
  getCategories,
  hasDuplicateBarcode,
  nextProductId,
  parseProducts,
  resolveCategory,
} from './inventory';
import { Header } from './components/Header';
import { StatsBar } from './components/StatsBar';
import { SearchBar } from './components/SearchBar';
import { CategoryFilter } from './components/CategoryFilter';
import { ProductTable } from './components/ProductTable';
import { ProductModal } from './components/ProductModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastContainer, type ToastData } from './components/Toast';

const INITIAL_PRODUCTS: Product[] = [
  { id: 1, name: 'Camiseta Básica',  barcode: '7891234567890', quantity: 50, price: 49.99,  category: 'Camisetas', minStock: 10 },
  { id: 2, name: 'Calça Jeans',      barcode: '7891234567891', quantity: 30, price: 159.99, category: 'Calças',    minStock: 8  },
  { id: 3, name: 'Vestido Casual',   barcode: '7891234567892', quantity: 4,  price: 129.99, category: 'Vestidos',  minStock: 5  },
  { id: 4, name: 'Polo Masculina',   barcode: '7891234567893', quantity: 40, price: 79.99,  category: 'Camisetas', minStock: 10 },
  { id: 5, name: 'Shorts Jeans',     barcode: '7891234567894', quantity: 3,  price: 99.99,  category: 'Shorts',    minStock: 5  },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('darkMode') === 'true';
    } catch {
      return false;
    }
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  // shortcut: single-browser localStorage (~5MB), move to API/DB when multi-device sync is needed
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      return parseProducts(localStorage.getItem('products'), INITIAL_PRODUCTS);
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  // undefined = fechado | null = novo | Product = edição
  const [modalTarget, setModalTarget] = useState<Product | null | undefined>(undefined);
  // undefined = fechado | number = id do produto a excluir
  const [deleteTarget, setDeleteTarget] = useState<number | undefined>(undefined);

  const [toasts, setToasts] = useState<ToastData[]>([]);
  const nextToastId = useRef(0);

  const toast = useCallback((message: string, type: ToastData['type'] = 'success') => {
    const id = ++nextToastId.current;
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('darkMode', String(darkMode));
    } catch {
      // preferência visual não-crítica
    }
  }, [darkMode]);

  const commitProducts = (next: Product[]): boolean => {
    setProducts(next);
    try {
      localStorage.setItem('products', JSON.stringify(next));
      return true;
    } catch {
      toast('Alterado na tela, mas não foi possível salvar no navegador.', 'error');
      return false;
    }
  };

  const categories = getCategories(products);
  const activeCategory = resolveCategory(selectedCategory, categories);
  const filtered = filterProducts(products, searchTerm, activeCategory);

  const handleSave = (data: Omit<Product, 'id'>, existingId?: number) => {
    const next =
      existingId !== undefined
        ? products.map(p => (p.id === existingId ? { ...data, id: existingId } : p))
        : [...products, { ...data, id: nextProductId(products) }];

    if (commitProducts(next)) {
      toast(
        existingId !== undefined
          ? `"${data.name}" atualizado.`
          : `"${data.name}" adicionado ao estoque.`,
      );
    }
    setModalTarget(undefined);
  };

  const handleDeleteConfirm = () => {
    const p = products.find(item => item.id === deleteTarget);
    const next = products.filter(item => item.id !== deleteTarget);
    setDeleteTarget(undefined);
    if (commitProducts(next) && p) {
      toast(`"${p.name}" removido do estoque.`, 'error');
    }
  };

  const deleteProduct = products.find(p => p.id === deleteTarget);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 transition-colors duration-200">
      <Header darkMode={darkMode} onToggleDark={() => setDarkMode(d => !d)} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <StatsBar products={products} />
        <SearchBar
          value={searchTerm}
          onChange={setSearchTerm}
          onAdd={() => setModalTarget(null)}
        />
        <CategoryFilter
          categories={categories}
          selected={activeCategory}
          onChange={setSelectedCategory}
        />
        <ProductTable
          products={filtered}
          onEdit={p => setModalTarget(p)}
          onDelete={id => setDeleteTarget(id)}
        />
      </main>

      {modalTarget !== undefined && (
        <ProductModal
          product={modalTarget}
          isDuplicateBarcode={code => hasDuplicateBarcode(products, code, modalTarget?.id)}
          onSave={handleSave}
          onClose={() => setModalTarget(undefined)}
        />
      )}

      {deleteTarget !== undefined && deleteProduct && (
        <ConfirmModal
          productName={deleteProduct.name}
          onConfirm={handleDeleteConfirm}
          onClose={() => setDeleteTarget(undefined)}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
