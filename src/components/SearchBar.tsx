import { Search, Plus, X } from 'lucide-react';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onAdd: () => void;
}

export function SearchBar({ value, onChange, onAdd }: Props) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 mb-6">
      <div className="relative flex-1">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
        />
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          aria-label="Buscar produtos"
          placeholder="Buscar por nome, categoria ou código de barras…"
          className="w-full pl-10 pr-9 py-2.5 text-sm rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-slate-500 shadow-sm focus:outline-none focus:ring-2 focus:ring-hering-500 focus:border-transparent transition"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Limpar busca"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold bg-hering-700 hover:bg-hering-800 active:bg-hering-900 text-white rounded-lg shadow-sm transition-colors"
      >
        <Plus size={16} />
        Novo Produto
      </button>
    </div>
  );
}
