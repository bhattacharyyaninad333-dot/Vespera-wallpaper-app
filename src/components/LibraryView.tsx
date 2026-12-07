import React, { useEffect, useState } from 'react';
import { FolderPlus, Trash2, UserCheck } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { CATEGORY_GROUPS } from '../data/categories';
import type { Wallpaper } from '../types/wallpaper';
import { MasonryGrid } from './MasonryGrid';

interface LibraryViewProps {
  onSelectWallpaper: (w: Wallpaper) => void;
  onAddToCollection: (w: Wallpaper) => void;
  onOpenAuth: () => void;
}

type LibraryTab = 'favorites' | 'collections' | 'viewed' | 'downloads';

export const LibraryView: React.FC<LibraryViewProps> = ({
  onSelectWallpaper,
  onAddToCollection,
  onOpenAuth,
}) => {
  const {
    user,
    isVerified,
    favorites,
    collections,
    history,
    createCollection,
    deleteCollection,
    getCollectionItems,
    removeFromCollection,
    clearLocalHistory,
  } = useLibrary();

  const [tab, setTab] = useState<LibraryTab>('favorites');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [collectionItems, setCollectionItems] = useState<Wallpaper[]>([]);
  const [loadingColItems, setLoadingColItems] = useState(false);

  const filteredFavorites =
    categoryFilter === 'all'
      ? favorites
      : favorites.filter((f) => f.category === categoryFilter);

  const viewedHistory = history.filter((h) => h.entryType === 'view');
  const downloadHistory = history.filter((h) => h.entryType === 'download');

  useEffect(() => {
    if (!activeCollectionId) {
      setCollectionItems([]);
      return;
    }
    setLoadingColItems(true);
    getCollectionItems(activeCollectionId)
      .then((items) => setCollectionItems(items))
      .finally(() => setLoadingColItems(false));
  }, [activeCollectionId, getCollectionItems, collections]);

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    await createCollection(newColName, newColDesc);
    setNewColName('');
    setNewColDesc('');
  };

  const activeCollection = collections.find((c) => c.id === activeCollectionId);

  return (
    <div className="space-y-6">
      {/* Header & Sync Notice */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Personal Library
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1.5">
            {isVerified
              ? `Cloud-synced across devices for ${user?.displayName || user?.email}`
              : 'Saved locally in this browser. Sign in with Google or a verified email to sync across devices.'}
          </p>
        </div>

        {!isVerified && (
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            <span>Sign In to Sync</span>
          </button>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900">
          {(
            [
              { id: 'favorites', label: `Favorites (${favorites.length})` },
              { id: 'collections', label: `Collections (${collections.length})` },
              { id: 'viewed', label: `Recently Viewed (${viewedHistory.length})` },
              { id: 'downloads', label: `Downloads (${downloadHistory.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setActiveCollectionId(null);
              }}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'favorites' && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Organize favorites by category"
            className="px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
          >
            <option value="all">All Categories</option>
            {CATEGORY_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        )}

        {(tab === 'viewed' || tab === 'downloads') && history.length > 0 && !isVerified && (
          <button
            type="button"
            onClick={clearLocalHistory}
            className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
          >
            Clear Local History
          </button>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'favorites' && (
        <MasonryGrid
          wallpapers={filteredFavorites}
          onSelect={onSelectWallpaper}
          onAddToCollection={onAddToCollection}
          emptyTitle="No saved favorites yet"
          emptyMessage="Click the heart icon on any wallpaper while browsing to build your personal favorites archive."
        />
      )}

      {tab === 'collections' && (
        <div className="space-y-6">
          {!activeCollection ? (
            <>
              <form
                onSubmit={(e) => void handleCreateCollection(e)}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 flex flex-col sm:flex-row gap-3"
              >
                <input
                  type="text"
                  maxLength={80}
                  required
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="New collection name (e.g. Studio Setup)..."
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
                />
                <input
                  type="text"
                  maxLength={200}
                  value={newColDesc}
                  onChange={(e) => setNewColDesc(e.target.value)}
                  placeholder="Short description (optional)"
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>Create Collection</span>
                </button>
              </form>

              {collections.length === 0 ? (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-10 text-center text-sm text-zinc-500">
                  Create your first custom collection above to organize wallpapers by device or mood.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {collections.map((col) => (
                    <div
                      key={col.id}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 overflow-hidden flex flex-col justify-between"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveCollectionId(col.id)}
                        className="text-left cursor-pointer group"
                      >
                        <div className="aspect-[16/9] bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                          {col.coverUrl ? (
                            <img
                              src={col.coverUrl}
                              alt={col.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500">
                              Empty Collection
                            </div>
                          )}
                        </div>
                        <div className="p-4 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-semibold text-sm group-hover:text-amber-500 transition-colors truncate">
                              {col.name}
                            </h3>
                            <span className="text-xs font-mono tabular-nums text-zinc-500">
                              {col.itemCount}
                            </span>
                          </div>
                          {col.description && (
                            <p className="text-xs text-zinc-500 line-clamp-2">{col.description}</p>
                          )}
                        </div>
                      </button>
                      <div className="px-4 py-2.5 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
                        <button
                          type="button"
                          onClick={() => void deleteCollection(col.id)}
                          className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <button
                    type="button"
                    onClick={() => setActiveCollectionId(null)}
                    className="text-xs text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    Back to All Collections
                  </button>
                  <h2 className="font-display text-2xl font-bold mt-1">{activeCollection.name}</h2>
                </div>
              </div>

              <MasonryGrid
                wallpapers={collectionItems}
                loading={loadingColItems}
                onSelect={onSelectWallpaper}
                onAddToCollection={onAddToCollection}
                emptyTitle="Collection is empty"
                emptyMessage="Add wallpapers to this collection from the gallery or detail view."
              />

              {collectionItems.length > 0 && (
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <p className="text-xs text-zinc-500 mb-2">Quick Remove Items</p>
                  <div className="flex flex-wrap gap-2">
                    {collectionItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void removeFromCollection(activeCollection.id, item.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-red-500/60 hover:text-red-500 cursor-pointer"
                      >
                        <span className="truncate max-w-[140px]">{item.title}</span>
                        <Trash2 className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {(tab === 'viewed' || tab === 'downloads') && (
        <div className="space-y-3">
          {(tab === 'viewed' ? viewedHistory : downloadHistory).length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-10 text-center text-sm text-zinc-500">
              {tab === 'viewed'
                ? 'Wallpapers you inspect will appear here.'
                : 'Downloaded wallpapers and selected output dimensions will appear here.'}
            </div>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 overflow-hidden">
              {(tab === 'viewed' ? viewedHistory : downloadHistory).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-4 p-3.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={entry.thumbUrl}
                      alt={entry.title}
                      className="w-16 h-11 rounded-lg object-cover bg-zinc-200 dark:bg-zinc-800 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{entry.title}</p>
                      <p className="text-xs text-zinc-500 font-mono tabular-nums">
                        {entry.requestedResolution} · {entry.format.toUpperCase()} · {entry.category}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
