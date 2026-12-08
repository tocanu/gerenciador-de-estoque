import { Moon, Sun } from 'lucide-react';

interface Props {
  darkMode: boolean;
  onToggleDark: () => void;
}

export function Header({ darkMode, onToggleDark }: Props) {
  return (
    <header className="bg-hering-700 dark:bg-hering-950">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex flex-col leading-tight">
          <span className="text-white font-extrabold text-xl tracking-[0.18em] uppercase select-none">
            Hering
          </span>
          <span className="text-hering-200 text-[10px] font-medium tracking-[0.22em] uppercase">
            Gerenciador de Estoque
          </span>
        </div>

        <button
          type="button"
          aria-pressed={darkMode}
          onClick={onToggleDark}
          className="text-hering-100 hover:text-white hover:bg-hering-600 dark:hover:bg-hering-900 p-2 rounded-lg transition-all duration-150"
          aria-label={darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}
        >
          {darkMode ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </div>

      {/* linha de acento */}
      <div className="h-[3px] bg-gradient-to-r from-hering-900 via-hering-300 to-hering-900" />
    </header>
  );
}
