import React from 'react';
import { useLibrary } from '../context/LibraryContext';
import type { Wallpaper } from '../types/wallpaper';
import { WallpaperCard } from './WallpaperCard';

interface MasonryGridProps {
  wallpapers: Wallpaper[];
  loading?: boolean;
  onSelect: (wallpaper: Wallpaper) => void;
  onAddToCollection: (wallpaper: Wallpaper) => void;
  emptyTitle?: string;
  emptyMessage?: string;
  onResetFilters?: () => void;
}

export const MasonryGrid: React.FC<MasonryGridProps> = ({
  wallpapers,
  loading,
  onSelect,
  onAddToCollection,
  emptyTitle = 'No matching wallpapers found',
  emptyMessage = 'Try broadening your aspect ratio, resolution threshold, or search keywords.',
  onResetFilters,
}) => {
  const { reportedIds } = useLibrary();
  const visible = wallpapers.filter((w) => !reportedIds.includes(w.id));

  if (loading && visible.length === 0) {
    return (
      <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4">
        {[1.5, 0.75, 1.77, 1.33, 0.66, 1.6, 1.25, 0.8].map((ratio, idx) => (
          <div
            key={idx}
            className="mb-4 break-inside-avoid rounded-xl bg-zinc-200 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 animate-pulse"
            style={{ aspectRatio: String(ratio) }}
          />
        ))}
      </div>
    );
  }

  if (visible.length === 0) {
    return (
      <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 rounded-2xl p-12 text-center space-y-3">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{emptyTitle}</h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">{emptyMessage}</p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-2 px-4 py-2 text-sm font-medium rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            Clear All Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4">
      {visible.map((w) => (
        <WallpaperCard
          key={w.id}
          wallpaper={w}
          onSelect={onSelect}
          onAddToCollection={onAddToCollection}
        />
      ))}
    </div>
  );
};
