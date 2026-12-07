import React from 'react';
import { Monitor, Moon, Search, Shuffle, SlidersHorizontal, Sun } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { DEVICE_PROFILES } from '../data/categories';
import type { DeviceType, Wallpaper } from '../types/wallpaper';

interface HeroSectionProps {
  featuredWallpaper: Wallpaper | null;
  searchInput: string;
  onSearchInputChange: (val: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  onQuickSmartQuery: (query: string) => void;
  onRandomWallpaper: () => void;
  randomLoading?: boolean;
  filterOpen: boolean;
  onToggleFilterPanel: () => void;
  activeFilterCount: number;
  onSelectFeatured: (w: Wallpaper) => void;
  onSelectDeviceCompatibility: (device: DeviceType) => void;
}

const SMART_EXAMPLES = [
  'Dark cinematic mountain wallpaper',
  '4K forest wallpaper with morning fog',
  'Blue abstract wallpaper for desktop',
  'Night sky with stars in 8K',
  'Minimalist black AMOLED wallpaper',
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  featuredWallpaper,
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  onQuickSmartQuery,
  onRandomWallpaper,
  randomLoading,
  filterOpen,
  onToggleFilterPanel,
  activeFilterCount,
  onSelectFeatured,
  onSelectDeviceCompatibility,
}) => {
  const { theme, toggleTheme, profile } = useLibrary();

  return (
    <section className="space-y-4">
      {/* Cinematic Hero Stage */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 min-h-[380px] sm:min-h-[430px] flex flex-col justify-between p-6 sm:p-10">
        {featuredWallpaper && (
          <img
            src={featuredWallpaper.thumbUrl}
            alt={featuredWallpaper.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-80"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/35" />

        {/* Top Row: Wallpaper of the Day attribution */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs font-medium text-zinc-200 flex items-center gap-2">
            <span>Wallpaper of the Day</span>
            {featuredWallpaper && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-zinc-300">
                  {featuredWallpaper.width} × {featuredWallpaper.height}
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onSelectFeatured(featuredWallpaper)}
                  className="text-amber-400 hover:text-amber-300 underline underline-offset-4 cursor-pointer"
                >
                  {featuredWallpaper.title}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Center Headline & Search Input */}
        <div className="relative z-10 max-w-3xl space-y-5 my-6">
          <h1
            className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]"
            style={{ textWrap: 'balance' }}
          >
            Curated high-resolution imagery for every screen.
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 max-w-2xl leading-relaxed">
            Discover verified photography, astronomical plates, and architectural studies with native
            aspect-ratio preservation and device-calibrated downloads.
          </p>

          <form onSubmit={onSearchSubmit} className="relative flex items-center">
            <Search className="w-5 h-5 text-zinc-400 absolute left-4 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => onSearchInputChange(e.target.value)}
              placeholder="Search or try natural language: '4K forest wallpaper with morning fog'..."
              aria-label="Search wallpapers"
              className="w-full h-13 pl-12 pr-28 rounded-xl bg-zinc-950/85 backdrop-blur-md border border-zinc-700/80 text-white placeholder:text-zinc-400 text-sm focus:outline-none focus:border-amber-400 transition-colors"
            />
            <button
              type="submit"
              className="absolute right-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Search
            </button>
          </form>

          {/* Natural language quick prompts */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-zinc-300">
            <span className="text-zinc-400">Try:</span>
            {SMART_EXAMPLES.map((example, idx) => (
              <React.Fragment key={example}>
                <button
                  type="button"
                  onClick={() => onQuickSmartQuery(example)}
                  className="hover:text-amber-400 underline decoration-zinc-600 underline-offset-4 transition-colors cursor-pointer text-left"
                >
                  {example}
                </button>
                {idx < SMART_EXAMPLES.length - 1 && (
                  <span aria-hidden="true" className="text-zinc-600">
                    ·
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Workspace Control Strip (Theme, Display Compatibility, Random, Filters) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <Monitor className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="whitespace-nowrap">My Display:</span>
            <select
              value={profile.preferredDevice}
              onChange={(e) => onSelectDeviceCompatibility(e.target.value as DeviceType)}
              aria-label="Select display compatibility profile"
              className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 text-xs font-medium focus:outline-none focus:border-amber-500"
            >
              {DEVICE_PROFILES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label} ({d.defaultResolution})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRandomWallpaper}
            disabled={randomLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>{randomLoading ? 'Picking...' : 'Random Wallpaper'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleFilterPanel}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              filterOpen || activeFilterCount > 0
                ? 'border-amber-500/60 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
