import { useState, useEffect, useCallback } from 'react';
import type { Product } from './types';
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
  const [darkMode, setDarkMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('products');
      return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  // undefined = fechado | null = novo | Product = edição
  const [modalTarget, setModalTarget] = useState<Product | null | undefined>(undefined);
  // undefined = fechado | number = id do produto a excluir
  const [deleteTarget, setDeleteTarget] = useState<number | undefined>(undefined);

  const [toasts, setToasts] = useState<ToastData[]>([]);

  const toast = useCallback((message: string, type: ToastData['type'] = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    try { localStorage.setItem('products', JSON.stringify(products)); } catch { /* storage cheio */ }
  }, [products]);

  const categories = [...new Set(products.map(p => p.category))].sort();

  const filtered = products.filter(p => {
    const matchSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.barcode.includes(searchTerm);
    const matchCat = selectedCategory === null || p.category === selectedCategory;
    return matchSearch && matchCat;
  });

  const handleSave = (product: Product) => {
    const isEdit = products.some(p => p.id === product.id);
    setProducts(prev =>
      isEdit
        ? prev.map(p => p.id === product.id ? product : p)
        : [...prev, product]
    );
    setModalTarget(undefined);
    toast(isEdit ? `"${product.name}" atualizado.` : `"${product.name}" adicionado ao estoque.`);
  };

  const handleDeleteConfirm = () => {
    const p = products.find(p => p.id === deleteTarget);
    setProducts(prev => prev.filter(p => p.id !== deleteTarget));
    setDeleteTarget(undefined);
    if (p) toast(`"${p.name}" removido do estoque.`, 'error');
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
          selected={selectedCategory}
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
