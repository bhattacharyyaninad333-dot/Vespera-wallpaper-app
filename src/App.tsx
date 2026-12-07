import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { CategoriesView } from './components/CategoriesView';
import { CollectionPickerModal } from './components/CollectionPickerModal';
import { CollectionsView } from './components/CollectionsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FilterPanel } from './components/FilterPanel';
import { Header, type AppView } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { HomeDiscoverySections } from './components/HomeDiscoverySections';
import { LibraryView } from './components/LibraryView';
import { MasonryGrid } from './components/MasonryGrid';
import { SourcesView } from './components/SourcesView';
import { WallpaperDetailModal } from './components/WallpaperDetailModal';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import { COLOR_SWATCHES, DEVICE_PROFILES } from './data/categories';
import type {
  CuratedCollection,
  DeviceType,
  Wallpaper,
  WallpaperFilterState,
} from './types/wallpaper';

const DEFAULT_FILTERS: WallpaperFilterState = {
  query: '',
  category: 'all',
  subcategory: '',
  orientation: 'all',
  aspectRatio: 'all',
  customRatioW: '',
  customRatioH: '',
  resolutionPreset: 'all',
  minWidth: 0,
  minHeight: 0,
  color: 'all',
  medium: 'all',
  format: 'all',
  dateRange: 'all',
  sort: 'featured',
  collectionSlug: undefined,
};

interface HomeFeedResponse {
  wallpaperOfTheDay: Wallpaper | null;
  featured: Wallpaper[];
  trending: Wallpaper[];
  recentlyAdded: Wallpaper[];
  mostDownloaded: Wallpaper[];
  editorsChoice: Wallpaper[];
  popularThisWeek: Wallpaper[];
  recommended: Wallpaper[];
}

function VesperaShell() {
  const { updatePreferences } = useLibrary();

  const [activeView, setActiveView] = useState<AppView>('discover');
  const [filters, setFilters] = useState<WallpaperFilterState>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [smartMode, setSmartMode] = useState(false);
  const [parsedHints, setParsedHints] = useState<string[]>([]);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);

  const [filterOpen, setFilterOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [selectedWallpaper, setSelectedWallpaper] = useState<Wallpaper | null>(null);
  const [collectionTarget, setCollectionTarget] = useState<Wallpaper | null>(null);
  const [randomLoading, setRandomLoading] = useState(false);

  const [homeData, setHomeData] = useState<HomeFeedResponse | null>(null);
  const [galleryItems, setGalleryItems] = useState<Wallpaper[]>([]);
  const [totalMatching, setTotalMatching] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingGallery, setLoadingGallery] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Load homepage curated sections on initial boot
  useEffect(() => {
    fetch('/api/home')
      .then((r) => r.json())
      .then((data: HomeFeedResponse) => setHomeData(data))
      .catch(() => {});
  }, []);

  const fetchGallery = useCallback(
    async (nextFilters: WallpaperFilterState, targetPage: number, append: boolean, useSmart: boolean) => {
      if (append) setLoadingMore(true);
      else setLoadingGallery(true);

      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: '24',
          sort: nextFilters.sort,
        });
        if (nextFilters.query) params.set('q', nextFilters.query);
        if (useSmart && nextFilters.query) params.set('smart', 'true');
        if (nextFilters.category !== 'all') params.set('category', nextFilters.category);
        if (nextFilters.subcategory) params.set('subcategory', nextFilters.subcategory);
        if (nextFilters.orientation !== 'all') params.set('orientation', nextFilters.orientation);
        if (nextFilters.aspectRatio !== 'all') params.set('aspectRatio', nextFilters.aspectRatio);
        if (nextFilters.customRatioW) params.set('customRatioW', nextFilters.customRatioW);
        if (nextFilters.customRatioH) params.set('customRatioH', nextFilters.customRatioH);
        if (nextFilters.minWidth > 0) params.set('minWidth', String(nextFilters.minWidth));
        if (nextFilters.minHeight > 0) params.set('minHeight', String(nextFilters.minHeight));
        if (nextFilters.color !== 'all') params.set('color', nextFilters.color);
        if (nextFilters.medium !== 'all') params.set('medium', nextFilters.medium);
        if (nextFilters.format !== 'all') params.set('format', nextFilters.format);
        if (nextFilters.dateRange !== 'all') params.set('dateRange', nextFilters.dateRange);
        if (nextFilters.collectionSlug) params.set('collectionSlug', nextFilters.collectionSlug);

        const res = await fetch(`/api/wallpapers?${params.toString()}`);
        const data = (await res.json()) as {
          items?: Wallpaper[];
          totalMatching?: number;
          hasMore?: boolean;
          parsedHints?: string[];
          blockedReason?: string;
        };

        setBlockedReason(data.blockedReason || null);
        setParsedHints(data.parsedHints || []);
        const incoming = data.items || [];

        if (append) {
          setGalleryItems((prev) => {
            const seen = new Set(prev.map((w) => w.id));
            const merged = [...prev];
            for (const item of incoming) {
              if (!seen.has(item.id)) merged.push(item);
            }
            return merged;
          });
        } else {
          setGalleryItems(incoming);
        }
        setTotalMatching(data.totalMatching ?? incoming.length);
        setHasMore(Boolean(data.hasMore));
        setPage(targetPage);
      } catch {
        if (!append) setGalleryItems([]);
        setHasMore(false);
      } finally {
        setLoadingGallery(false);
        setLoadingMore(false);
      }
    },
    []
  );

  // Trigger search whenever active filters change
  useEffect(() => {
    void fetchGallery(filters, 1, false, smartMode);
  }, [filters, smartMode, fetchGallery]);

  // Debounced live search when typing in search bar
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.query) {
        setSmartMode(searchInput.trim().split(/\s+/).length >= 3);
        setFilters((prev) => ({ ...prev, query: searchInput, collectionSlug: undefined }));
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [searchInput, filters.query]);

  // Infinite Scroll Observer
  useEffect(() => {
    if (activeView !== 'discover' || !hasMore || loadingGallery || loadingMore) return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchGallery(filters, page + 1, true, smartMode);
        }
      },
      { rootMargin: '400px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [activeView, hasMore, loadingGallery, loadingMore, filters, page, smartMode, fetchGallery]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.category !== 'all') count++;
    if (filters.subcategory) count++;
    if (filters.orientation !== 'all') count++;
    if (filters.aspectRatio !== 'all') count++;
    if (filters.minWidth > 0 || filters.minHeight > 0) count++;
    if (filters.color !== 'all') count++;
    if (filters.medium !== 'all') count++;
    if (filters.format !== 'all') count++;
    if (filters.dateRange !== 'all') count++;
    if (filters.collectionSlug) count++;
    return count;
  }, [filters]);

  const isDefaultHome =
    activeView === 'discover' &&
    !filters.query &&
    activeFilterCount === 0 &&
    filters.sort === 'featured';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveView('discover');
    setSmartMode(true);
    setFilters((prev) => ({ ...prev, query: searchInput, collectionSlug: undefined }));
  };

  const handleQuickSmartQuery = (q: string) => {
    setActiveView('discover');
    setSearchInput(q);
    setSmartMode(true);
    setFilters((prev) => ({ ...prev, query: q, collectionSlug: undefined }));
  };

  const handleRandomWallpaper = async () => {
    setRandomLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.category !== 'all') params.set('category', filters.category);
      if (filters.orientation !== 'all') params.set('orientation', filters.orientation);
      if (filters.color !== 'all') params.set('color', filters.color);
      if (filters.minWidth > 0) params.set('minWidth', String(filters.minWidth));
      const res = await fetch(`/api/wallpapers/random?${params.toString()}`);
      const data = (await res.json()) as { wallpaper?: Wallpaper };
      if (data.wallpaper) setSelectedWallpaper(data.wallpaper);
    } finally {
      setRandomLoading(false);
    }
  };

  const handleSelectDeviceCompatibility = (device: DeviceType) => {
    const profile = DEVICE_PROFILES.find((d) => d.id === device);
    if (!profile) return;
    void updatePreferences({
      preferredDevice: device,
      preferredResolution: profile.defaultResolution,
    });
    setActiveView('discover');
    setFilters((prev) => ({
      ...prev,
      orientation: profile.orientation,
      aspectRatio: profile.aspectRatio,
      minWidth: profile.minWidth,
      minHeight: profile.minHeight,
      resolutionPreset: 'custom',
    }));
  };

  const handleSelectCategory = (groupId: string, subcategoryId?: string) => {
    setActiveView('discover');
    setFilters((prev) => ({
      ...prev,
      category: groupId,
      subcategory: subcategoryId || '',
      collectionSlug: undefined,
      query: '',
    }));
    setSearchInput('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCollection = (col: CuratedCollection) => {
    setActiveView('discover');
    setSearchInput('');
    setFilters({
      ...DEFAULT_FILTERS,
      ...col.filters,
      collectionSlug: col.slug,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFindSimilarFilter = (w: Wallpaper) => {
    setActiveView('discover');
    setSearchInput('');
    setFilters({
      ...DEFAULT_FILTERS,
      category: w.category,
      color: w.colorName,
      orientation: w.orientation,
    });
  };

  const handleClearAll = () => {
    setSearchInput('');
    setSmartMode(false);
    setParsedHints([]);
    setBlockedReason(null);
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {activeView === 'discover' && (
          <>
            <HeroSection
              featuredWallpaper={homeData?.wallpaperOfTheDay || galleryItems[0] || null}
              searchInput={searchInput}
              onSearchInputChange={setSearchInput}
              onSearchSubmit={handleSearchSubmit}
              onQuickSmartQuery={handleQuickSmartQuery}
              onRandomWallpaper={() => void handleRandomWallpaper()}
              randomLoading={randomLoading}
              filterOpen={filterOpen}
              onToggleFilterPanel={() => setFilterOpen((v) => !v)}
              activeFilterCount={activeFilterCount}
              onSelectFeatured={setSelectedWallpaper}
              onSelectDeviceCompatibility={handleSelectDeviceCompatibility}
            />

            <FilterPanel
              open={filterOpen}
              filters={filters}
              totalMatching={galleryItems.length}
              onApply={(next) => {
                setFilters(next);
                setFilterOpen(false);
              }}
              onClearAll={() => {
                handleClearAll();
                setFilterOpen(false);
              }}
              onClose={() => setFilterOpen(false)}
            />

            {/* Color-Based Quick Discovery Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-y border-zinc-200 dark:border-zinc-800/80 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mr-1">
                  Color Discovery:
                </span>
                {COLOR_SWATCHES.map((swatch) => {
                  const active = filters.color === swatch.id;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      title={swatch.name}
                      aria-label={`Filter by ${swatch.name}`}
                      onClick={() => setFilters((p) => ({ ...p, color: swatch.id }))}
                      className={`w-6 h-6 rounded-md border transition-transform cursor-pointer ${
                        active
                          ? 'scale-110 ring-2 ring-amber-500 border-white dark:border-zinc-900'
                          : 'border-zinc-300 dark:border-zinc-700 hover:scale-105'
                      }`}
                      style={{
                        background:
                          swatch.id === 'all'
                            ? 'conic-gradient(#1D4ED8, #15803D, #D97706, #B91C1C, #6D28D9, #1D4ED8)'
                            : swatch.hex,
                      }}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                {parsedHints.length > 0 && (
                  <span>Smart query: {parsedHints.join(' · ')}</span>
                )}
                <span className="font-mono tabular-nums">
                  {galleryItems.length} loaded{totalMatching > galleryItems.length ? ` of ${totalMatching}` : ''}
                </span>
                {(activeFilterCount > 0 || filters.query) && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            {blockedReason && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-700 dark:text-amber-300">
                {blockedReason}
              </div>
            )}

            {/* Editorial Spotlights, New Collections & Popular Categories on Default Home */}
            {isDefaultHome && (
              <HomeDiscoverySections
                homeData={homeData}
                onSelectWallpaper={setSelectedWallpaper}
                onAddToCollection={setCollectionTarget}
                onSelectCollection={handleSelectCollection}
                onSelectCategory={(catId) => handleSelectCategory(catId)}
                onOpenAllCollections={() => setActiveView('collections')}
                onOpenAllCategories={() => setActiveView('categories')}
              />
            )}

            {/* Infinite-Scrolling Wallpaper Gallery */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                  {filters.collectionSlug
                    ? 'Collection Gallery'
                    : filters.query
                    ? `Results for "${filters.query}"`
                    : filters.category !== 'all'
                    ? 'Filtered Gallery'
                    : 'Infinite Discovery Archive'}
                </h2>
              </div>

              <MasonryGrid
                wallpapers={galleryItems}
                loading={loadingGallery}
                onSelect={setSelectedWallpaper}
                onAddToCollection={setCollectionTarget}
                onResetFilters={handleClearAll}
              />

              <div ref={sentinelRef} className="py-6 flex flex-col items-center justify-center gap-3">
                {loadingMore && (
                  <div className="inline-flex items-center gap-2 text-xs text-zinc-500">
                    <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                    <span>Loading more high-resolution wallpapers...</span>
                  </div>
                )}
                {!loadingGallery && !loadingMore && hasMore && (
                  <button
                    type="button"
                    onClick={() => void fetchGallery(filters, page + 1, true, smartMode)}
                    className="px-5 py-2.5 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                  >
                    Load More Wallpapers
                  </button>
                )}
              </div>
            </section>
          </>
        )}

        {activeView === 'categories' && (
          <CategoriesView onSelectCategory={handleSelectCategory} />
        )}

        {activeView === 'collections' && (
          <CollectionsView onSelectCollection={handleSelectCollection} />
        )}

        {activeView === 'library' && (
          <LibraryView
            onSelectWallpaper={setSelectedWallpaper}
            onAddToCollection={setCollectionTarget}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}

        {activeView === 'sources' && <SourcesView />}
      </main>

      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-8 px-4 sm:px-6 lg:px-8 mt-12">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-zinc-900 dark:text-zinc-100">Vespera</span>
            <span aria-hidden="true">·</span>
            <span>Curated Wallpaper Discovery & Device Download Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setActiveView('categories')} className="hover:underline cursor-pointer">
              Categories
            </button>
            <button type="button" onClick={() => setActiveView('collections')} className="hover:underline cursor-pointer">
              Collections
            </button>
            <button type="button" onClick={() => setActiveView('sources')} className="hover:underline cursor-pointer">
              Repositories & Moderation
            </button>
          </div>
        </div>
      </footer>

      <WallpaperDetailModal
        wallpaper={selectedWallpaper}
        onClose={() => setSelectedWallpaper(null)}
        onSelectWallpaper={setSelectedWallpaper}
        onAddToCollection={setCollectionTarget}
        onFindSimilarFilter={handleFindSimilarFilter}
      />

      <CollectionPickerModal
        wallpaper={collectionTarget}
        onClose={() => setCollectionTarget(null)}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LibraryProvider>
        <VesperaShell />
      </LibraryProvider>
    </ErrorBoundary>
  );
}
