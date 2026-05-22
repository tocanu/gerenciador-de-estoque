import { useState } from 'react';
import { Pencil, Trash2, Barcode, PackageOpen, ArrowUpDown, ArrowUp, ArrowDown, AlertTriangle } from 'lucide-react';
import type { Product } from '../types';

interface Props {
  products: Product[];
  onEdit: (product: Product) => void;
  onDelete: (id: number) => void;
}

type SortKey = 'id' | 'name' | 'category' | 'quantity' | 'price';

const COLUMNS: { label: string; sortKey?: SortKey; align?: string }[] = [
  { label: 'ID',               sortKey: 'id' },
  { label: 'Código de Barras' },
  { label: 'Nome',             sortKey: 'name' },
  { label: 'Categoria',        sortKey: 'category' },
  { label: 'Qtd.',             sortKey: 'quantity', align: 'text-right' },
  { label: 'Preço Unit.',      sortKey: 'price',    align: 'text-right' },
  { label: 'Valor Total',                           align: 'text-right' },
  { label: '' },
];

const CATEGORY_BADGE: Record<string, string> = {
  Camisetas: 'bg-sky-100    text-sky-700    dark:bg-sky-900/40    dark:text-sky-300',
  Calças:    'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  Vestidos:  'bg-rose-100   text-rose-700   dark:bg-rose-900/40   dark:text-rose-300',
  Shorts:    'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
};
const defaultBadge = 'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300';

const fmt = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function SortIcon({ col, sort }: { col: SortKey; sort: { key: SortKey; dir: 'asc' | 'desc' } | null }) {
  if (!sort || sort.key !== col)
    return <ArrowUpDown size={12} className="opacity-30 ml-1 inline" />;
  return sort.dir === 'asc'
    ? <ArrowUp   size={12} className="text-hering-600 dark:text-hering-300 ml-1 inline" />
    : <ArrowDown size={12} className="text-hering-600 dark:text-hering-300 ml-1 inline" />;
}

export function ProductTable({ products, onEdit, onDelete }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' } | null>(null);

  const toggleSort = (key: SortKey) =>
    setSort(prev =>
      prev?.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );

  const sorted = sort
    ? [...products].sort((a, b) => {
        const av = a[sort.key] ?? '';
        const bv = b[sort.key] ?? '';
        const cmp = typeof av === 'number'
          ? (av as number) - (bv as number)
          : String(av).localeCompare(String(bv), 'pt-BR');
        return sort.dir === 'asc' ? cmp : -cmp;
      })
    : products;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 dark:border-slate-700">
              {COLUMNS.map(({ label, sortKey, align }) => (
                <th
                  key={label}
                  onClick={sortKey ? () => toggleSort(sortKey) : undefined}
                  className={`px-5 py-3.5 text-[11px] font-semibold text-hering-700 dark:text-hering-300 uppercase tracking-widest bg-hering-50 dark:bg-slate-700/50 whitespace-nowrap select-none
                    ${align ?? 'text-left'}
                    ${sortKey ? 'cursor-pointer hover:bg-hering-100 dark:hover:bg-slate-600/60 transition-colors' : ''}`}
                >
                  {label}
                  {sortKey && <SortIcon col={sortKey} sort={sort} />}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-16 text-center">
                  <PackageOpen size={36} className="mx-auto text-gray-300 dark:text-slate-600 mb-3" />
                  <p className="text-gray-400 dark:text-slate-500 text-sm">Nenhum produto encontrado.</p>
                </td>
              </tr>
            ) : (
              sorted.map((p, i) => {
                const isLowStock = p.minStock !== undefined && p.quantity <= p.minStock;
                return (
                  <tr
                    key={p.id}
                    className={`group border-b border-gray-50 dark:border-slate-700/50 last:border-0 transition-colors hover:bg-hering-50/60 dark:hover:bg-slate-700/40
                      ${i % 2 !== 0 ? 'bg-gray-50/40 dark:bg-slate-800/60' : ''}`}
                  >
                    <td className="px-5 py-3.5 text-gray-400 dark:text-slate-500 tabular-nums">{p.id}</td>

                    <td className="px-5 py-3.5 text-gray-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Barcode size={13} className="flex-shrink-0 opacity-50" />
                        <span className="font-mono text-xs">{p.barcode || '—'}</span>
                      </span>
                    </td>

                    <td className="px-5 py-3.5 font-semibold text-gray-900 dark:text-white">{p.name}</td>

                    <td className="px-5 py-3.5">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${CATEGORY_BADGE[p.category] ?? defaultBadge}`}>
                        {p.category}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 tabular-nums text-right">
                      <span className={`font-medium ${isLowStock ? 'text-amber-600 dark:text-amber-400' : 'text-gray-700 dark:text-slate-300'}`}>
                        {p.quantity}
                      </span>
                      {isLowStock && (
                        <span className="ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                          <AlertTriangle size={10} />
                          Baixo
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 tabular-nums text-right text-gray-600 dark:text-slate-400">{fmt(p.price)}</td>
                    <td className="px-5 py-3.5 tabular-nums text-right font-semibold text-gray-900 dark:text-white">{fmt(p.quantity * p.price)}</td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => onEdit(p)}
                          className="p-1.5 rounded-lg text-hering-600 hover:bg-hering-100 dark:hover:bg-slate-600 transition-colors"
                          aria-label="Editar produto"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => onDelete(p.id)}
                          className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                          aria-label="Excluir produto"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {sorted.length > 0 && (
        <div className="px-5 py-3 bg-gray-50/80 dark:bg-slate-700/30 border-t border-gray-100 dark:border-slate-700 flex flex-wrap justify-end gap-x-6 gap-y-1 text-xs text-gray-500 dark:text-slate-400">
          <span>
            Itens:{' '}
            <strong className="text-gray-800 dark:text-slate-200 font-semibold">
              {sorted.reduce((a, p) => a + p.quantity, 0)}
            </strong>
          </span>
          <span>
            Valor total:{' '}
            <strong className="text-hering-700 dark:text-hering-300 font-semibold">
              {fmt(sorted.reduce((a, p) => a + p.quantity * p.price, 0))}
            </strong>
          </span>
        </div>
      )}
    </div>
  );
}
