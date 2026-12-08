interface Props {
  categories: string[];
  selected: string | null;
  onChange: (cat: string | null) => void;
}

export function CategoryFilter({ categories, selected, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2 mb-4">
      <Chip active={selected === null} onClick={() => onChange(null)}>
        Todos
      </Chip>
      {categories.map(cat => (
        <Chip
          key={cat}
          active={selected === cat}
          onClick={() => onChange(selected === cat ? null : cat)}
        >
          {cat}
        </Chip>
      ))}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors ${
        active
          ? 'bg-hering-700 text-white shadow-sm'
          : 'bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-slate-300 hover:border-hering-400 hover:text-hering-700 dark:hover:text-hering-300'
      }`}
    >
      {children}
    </button>
  );
}
