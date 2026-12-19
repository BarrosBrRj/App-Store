import React from 'react';
import {
  Sparkles,
  Gamepad2,
  CheckCircle2,
  Wrench,
  Cpu,
  Palette,
  Layers,
  GraduationCap,
  TrendingUp,
} from 'lucide-react';
import { Category } from '../../types';

interface CategoryPillsProps {
  categories: Category[];
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  Sparkles: <Sparkles className="w-3.5 h-3.5" />,
  Gamepad2: <Gamepad2 className="w-3.5 h-3.5" />,
  GraduationCap: <GraduationCap className="w-3.5 h-3.5" />,
  CheckCircle2: <CheckCircle2 className="w-3.5 h-3.5" />,
  TrendingUp: <TrendingUp className="w-3.5 h-3.5" />,
  Wrench: <Wrench className="w-3.5 h-3.5" />,
  Cpu: <Cpu className="w-3.5 h-3.5" />,
  Palette: <Palette className="w-3.5 h-3.5" />,
};

export const CategoryPills: React.FC<CategoryPillsProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
}) => {
  return (
    <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none snap-x -mx-4 px-4 sm:mx-0 sm:px-0">
      {categories.filter((cat) => cat.id === 'cat-all' || cat.appCount > 0).map((cat) => {
        const isSelected = selectedCategoryId === cat.id;
        const icon = ICON_MAP[cat.icon] || <Layers className="w-3.5 h-3.5" />;

        return (
          <button
            key={cat.id}
            onClick={() => onSelectCategory(cat.id)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer snap-start shrink-0 ${
              isSelected
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 ring-1 ring-indigo-500 dark:ring-indigo-400'
                : 'bg-white dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 border border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 hover:text-slate-900 dark:hover:text-white shadow-xs dark:shadow-none'
            }`}
          >
            <span className={isSelected ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'}>{icon}</span>
            <span>{cat.name}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                isSelected ? 'bg-indigo-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {cat.appCount}
            </span>
          </button>
        );
      })}
    </div>
  );
};
