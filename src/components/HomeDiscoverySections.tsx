import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CATEGORY_GROUPS, CURATED_COLLECTIONS } from '../data/categories';
import type { CuratedCollection, Wallpaper } from '../types/wallpaper';
import { WallpaperCard } from './WallpaperCard';

interface HomeFeedData {
  featured: Wallpaper[];
  trending: Wallpaper[];
  recentlyAdded: Wallpaper[];
  mostDownloaded: Wallpaper[];
  editorsChoice: Wallpaper[];
  popularThisWeek: Wallpaper[];
  recommended: Wallpaper[];
}

interface HomeDiscoverySectionsProps {
  homeData: HomeFeedData | null;
  onSelectWallpaper: (w: Wallpaper) => void;
  onAddToCollection: (w: Wallpaper) => void;
  onSelectCollection: (col: CuratedCollection) => void;
  onSelectCategory: (catId: string) => void;
  onOpenAllCollections: () => void;
  onOpenAllCategories: () => void;
}

type SpotlightTab =
  | 'featured'
  | 'trending'
  | 'recentlyAdded'
  | 'mostDownloaded'
  | 'editorsChoice'
  | 'popularThisWeek'
  | 'recommended';

const SPOTLIGHT_TABS: Array<{ id: SpotlightTab; label: string }> = [
  { id: 'featured', label: 'Featured' },
  { id: 'trending', label: 'Trending' },
  { id: 'editorsChoice', label: "Editor's Choice" },
  { id: 'mostDownloaded', label: 'Most Downloaded' },
  { id: 'popularThisWeek', label: 'Popular This Week' },
  { id: 'recentlyAdded', label: 'Recently Added' },
  { id: 'recommended', label: 'Recommended' },
];

export const HomeDiscoverySections: React.FC<HomeDiscoverySectionsProps> = ({
  homeData,
  onSelectWallpaper,
  onAddToCollection,
  onSelectCollection,
  onSelectCategory,
  onOpenAllCollections,
  onOpenAllCategories,
}) => {
  const [activeTab, setActiveTab] = useState<SpotlightTab>('featured');

  if (!homeData) return null;

  const activeItems = homeData[activeTab] || [];

  return (
    <div className="space-y-10">
      {/* Curated Showcase Tabs (Featured, Trending, Editor's Choice, Most Downloaded, etc.) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
            Editorial Spotlights
          </h2>
          <div className="flex items-center gap-1 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 overflow-x-auto max-w-full">
            {SPOTLIGHT_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="columns-1 sm:columns-2 lg:columns-4 gap-4">
          {activeItems.slice(0, 8).map((w) => (
            <WallpaperCard
              key={`${activeTab}-${w.id}`}
              wallpaper={w}
              onSelect={onSelectWallpaper}
              onAddToCollection={onAddToCollection}
            />
          ))}
        </div>
      </section>

      {/* New Collections Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              New Collections
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
              4K, 8K, AMOLED, ultrawide, and dual-monitor bundles
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAllCollections}
            className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>All 13 Collections</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CURATED_COLLECTIONS.slice(0, 4).map((col) => (
            <button
              key={col.slug}
              type="button"
              onClick={() => onSelectCollection(col)}
              className="group relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 aspect-[16/9] text-left cursor-pointer"
            >
              <img
                src={col.coverUrl}
                alt={col.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
              <div className="relative z-10 h-full p-4 flex flex-col justify-end">
                <span className="text-[11px] text-zinc-300">{col.subtitle}</span>
                <span className="font-display text-sm font-bold text-white group-hover:text-amber-400 transition-colors">
                  {col.title}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Popular Categories Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
            Popular Categories
          </h2>
          <button
            type="button"
            onClick={onOpenAllCategories}
            className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Browse All 60+ Topics</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {CATEGORY_GROUPS.map((grp) => (
            <button
              key={grp.id}
              type="button"
              onClick={() => onSelectCategory(grp.id)}
              className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 hover:border-amber-500/60 text-left transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {grp.name}
              </div>
              <div className="text-[11px] text-zinc-500 font-mono tabular-nums mt-0.5">
                {grp.subcategories.length} galleries
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
