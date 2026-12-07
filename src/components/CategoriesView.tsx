import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CATEGORY_GROUPS } from '../data/categories';

interface CategoriesViewProps {
  onSelectCategory: (groupId: string, subcategoryId?: string) => void;
}

export const CategoriesView: React.FC<CategoriesViewProps> = ({ onSelectCategory }) => {
  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Wallpaper Categories
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 max-w-2xl">
          Browse eight curated subject disciplines spanning over sixty specialized galleries, filtered strictly for non-human scenery, architecture, vehicles, astronomy, and design.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CATEGORY_GROUPS.map((group, idx) => (
          <section
            key={group.id}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-6 flex flex-col justify-between space-y-5"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                  {String(idx + 1).padStart(2, '0')}. {group.name}
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectCategory(group.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Explore All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {group.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
              {group.subcategories.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectCategory(group.id, sub.id)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/60 hover:text-amber-700 dark:hover:text-amber-400 transition-colors cursor-pointer"
                >
                  {sub.name}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
