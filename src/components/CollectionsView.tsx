import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CURATED_COLLECTIONS } from '../data/categories';
import type { CuratedCollection } from '../types/wallpaper';

interface CollectionsViewProps {
  onSelectCollection: (collection: CuratedCollection) => void;
}

export const CollectionsView: React.FC<CollectionsViewProps> = ({ onSelectCollection }) => {
  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Curated Collections
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 max-w-2xl">
          Hand-assembled thematic archives optimized for 4K/8K panels, OLED mobile screens, dual-monitor battlestations, and ultrawide workspaces.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {CURATED_COLLECTIONS.map((col) => (
          <article
            key={col.slug}
            onClick={() => onSelectCollection(col)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectCollection(col);
              }
            }}
            role="button"
            tabIndex={0}
            className="group relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 aspect-[16/10] cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
          >
            <img
              src={col.coverUrl}
              alt={col.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/20" />
            <div className="relative z-10 h-full p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-zinc-300">
                <span>{col.subtitle}</span>
                <span className="font-mono tabular-nums text-zinc-200">{col.estimatedCount}</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-white group-hover:text-amber-400 transition-colors">
                    {col.title}
                  </h2>
                  <ArrowUpRight className="w-4 h-4 text-zinc-300 group-hover:text-amber-400 shrink-0" />
                </div>
                <p className="text-xs text-zinc-300 line-clamp-2 leading-relaxed">
                  {col.description}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
