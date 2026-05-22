import { Package, Layers, TrendingUp } from 'lucide-react';
import type { Product } from '../types';

interface Props {
  products: Product[];
}

const fmt = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function StatsBar({ products }: Props) {
  const cards = [
    {
      icon: Package,
      label: 'Produtos Cadastrados',
      value: String(products.length),
    },
    {
      icon: Layers,
      label: 'Itens em Estoque',
      value: String(products.reduce((a, p) => a + p.quantity, 0)),
    },
    {
      icon: TrendingUp,
      label: 'Valor do Estoque',
      value: fmt(products.reduce((a, p) => a + p.quantity * p.price, 0)),
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
      {cards.map(({ icon: Icon, label, value }) => (
        <div
          key={label}
          className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm flex items-center gap-4 px-5 py-4"
        >
          <div className="bg-hering-50 dark:bg-slate-700 p-3 rounded-lg flex-shrink-0">
            <Icon size={20} className="text-hering-700 dark:text-hering-300" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-400 dark:text-slate-400 uppercase tracking-widest">
              {label}
            </p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5 leading-none">
              {value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
