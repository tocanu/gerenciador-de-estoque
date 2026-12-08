import { useState, useEffect, useId } from 'react';
import { X } from 'lucide-react';
import type { Product } from '../types';
import { normalizeProductInput, type ProductFormInput } from '../inventory';

const CATEGORIES = ['Camisetas', 'Calças', 'Vestidos', 'Shorts', 'Outros'];

const inputClass =
  'w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-hering-500 focus:border-transparent transition';

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <label
          htmlFor={id}
          className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider"
        >
          {label}
        </label>
        {hint && <span className="text-[11px] text-gray-400 dark:text-slate-500">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

interface Props {
  product: Product | null;
  isDuplicateBarcode: (barcode: string) => boolean;
  onSave: (data: Omit<Product, 'id'>, existingId?: number) => void;
  onClose: () => void;
}

export function ProductModal({ product, isDuplicateBarcode, onSave, onClose }: Props) {
  const isEditing = product !== null;
  const baseId = useId();
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<ProductFormInput>(() =>
    product
      ? {
          name: product.name,
          barcode: product.barcode,
          category: product.category,
          quantity: String(product.quantity),
          price: String(product.price),
          minStock: product.minStock !== undefined ? String(product.minStock) : '',
        }
      : {
          name: '',
          barcode: '',
          category: 'Outros',
          quantity: '',
          price: '',
          minStock: '',
        },
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const set = (field: keyof ProductFormInput, value: string) => {
    setError(null);
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const categoryOptions = CATEGORIES.includes(form.category)
    ? CATEGORIES
    : [form.category, ...CATEGORIES];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeProductInput(form);
    if (!normalized) {
      setError('Preencha um nome válido, estoque inteiro e valores maiores ou iguais a zero.');
      return;
    }
    if (isDuplicateBarcode(normalized.barcode)) {
      setError('Já existe um produto cadastrado com este código de barras.');
      return;
    }
    onSave(normalized, product?.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${baseId}-title`}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md border border-gray-100 dark:border-slate-700 overflow-hidden"
      >
        <div className="bg-hering-700 dark:bg-hering-900 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 id={`${baseId}-title`} className="text-white font-bold text-base tracking-wide">
              {isEditing ? 'Editar Produto' : 'Novo Produto'}
            </h2>
            <p className="text-hering-200 text-[11px] tracking-widest uppercase mt-0.5">
              {isEditing ? 'Altere os dados abaixo' : 'Preencha os dados do produto'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="text-hering-200 hover:text-white hover:bg-hering-600 p-1.5 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <Field id={`${baseId}-name`} label="Nome do Produto">
            <input
              id={`${baseId}-name`}
              autoFocus
              required
              value={form.name}
              onChange={e => set('name', e.target.value)}
              className={inputClass}
              placeholder="Ex: Camiseta Básica"
            />
          </Field>

          <Field id={`${baseId}-barcode`} label="Código de Barras">
            <input
              id={`${baseId}-barcode`}
              value={form.barcode}
              onChange={e => set('barcode', e.target.value)}
              className={inputClass}
              placeholder="Ex: 7891234567890"
            />
          </Field>

          <Field id={`${baseId}-category`} label="Categoria">
            <select
              id={`${baseId}-category`}
              value={form.category}
              onChange={e => set('category', e.target.value)}
              className={inputClass}
            >
              {categoryOptions.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field id={`${baseId}-quantity`} label="Quantidade">
              <input
                id={`${baseId}-quantity`}
                type="number" min={0} required
                value={form.quantity}
                onChange={e => set('quantity', e.target.value)}
                className={inputClass}
                placeholder="0"
              />
            </Field>
            <Field id={`${baseId}-price`} label="Preço (R$)">
              <input
                id={`${baseId}-price`}
                type="number" min={0} step={0.01} required
                value={form.price}
                onChange={e => set('price', e.target.value)}
                className={inputClass}
                placeholder="0,00"
              />
            </Field>
          </div>

          <Field
            id={`${baseId}-minStock`}
            label="Estoque Mínimo"
            hint="opcional — ativa alerta de baixo estoque"
          >
            <input
              id={`${baseId}-minStock`}
              type="number" min={0}
              value={form.minStock}
              onChange={e => set('minStock', e.target.value)}
              className={inputClass}
              placeholder="Ex: 10"
            />
          </Field>

          <div className="flex gap-3 pt-2">
            <button
              type="button" onClick={onClose}
              className="flex-1 py-2.5 text-sm font-semibold rounded-lg border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 text-sm font-semibold rounded-lg bg-hering-700 hover:bg-hering-800 active:bg-hering-900 text-white transition-colors"
            >
              {isEditing ? 'Salvar Alterações' : 'Adicionar Produto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
