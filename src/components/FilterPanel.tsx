import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ASPECT_RATIO_PRESETS,
  CATEGORY_GROUPS,
  COLOR_SWATCHES,
  ORIENTATION_OPTIONS,
  RESOLUTION_FILTER_PRESETS,
} from '../data/categories';
import type { SortOption, WallpaperFilterState, WallpaperMedium } from '../types/wallpaper';

interface FilterPanelProps {
  open: boolean;
  filters: WallpaperFilterState;
  totalMatching: number;
  onApply: (next: WallpaperFilterState) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  open,
  filters,
  totalMatching,
  onApply,
  onClearAll,
  onClose,
}) => {
  const [draft, setDraft] = useState<WallpaperFilterState>(filters);

  useEffect(() => {
    setDraft(filters);
  }, [filters]);

  if (!open) return null;

  const selectedGroup = CATEGORY_GROUPS.find((g) => g.id === draft.category);

  const handleResolutionPreset = (presetId: string) => {
    const found = RESOLUTION_FILTER_PRESETS.find((r) => r.id === presetId);
    setDraft((prev) => ({
      ...prev,
      resolutionPreset: presetId,
      minWidth: found ? found.width : prev.minWidth,
      minHeight: found ? found.height : prev.minHeight,
    }));
  };

  return (
    <section
      aria-label="Advanced Wallpaper Filters"
      className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/95 p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Advanced Search & Display Filters
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
            Showing {totalMatching} matching wallpapers with active criteria
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close filter panel"
          className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Column 1: Orientation & Aspect Ratio */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Orientation
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ORIENTATION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, orientation: opt.id }))}
                  className={`px-2.5 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer truncate ${
                    draft.orientation === opt.id
                      ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-400'
                      : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Aspect Ratio
            </label>
            <select
              value={draft.aspectRatio}
              onChange={(e) => setDraft((p) => ({ ...p, aspectRatio: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
            >
              <option value="all">All Aspect Ratios</option>
              <optgroup label="Landscape">
                {ASPECT_RATIO_PRESETS.landscape.map((r) => (
                  <option key={r} value={r}>
                    {r} Landscape
                  </option>
                ))}
              </optgroup>
              <optgroup label="Portrait">
                {ASPECT_RATIO_PRESETS.portrait.map((r) => (
                  <option key={r} value={r}>
                    {r} Portrait
                  </option>
                ))}
              </optgroup>
              <optgroup label="Square">
                {ASPECT_RATIO_PRESETS.square.map((r) => (
                  <option key={r} value={r}>
                    {r} Square
                  </option>
                ))}
              </optgroup>
              <option value="custom">Custom Aspect Ratio</option>
            </select>

            {draft.aspectRatio === 'custom' && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min={1}
                  max={64}
                  placeholder="W (e.g. 21)"
                  value={draft.customRatioW}
                  onChange={(e) => setDraft((p) => ({ ...p, customRatioW: e.target.value }))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
                />
                <span className="text-xs text-zinc-400">:</span>
                <input
                  type="number"
                  min={1}
                  max={64}
                  placeholder="H (e.g. 9)"
                  value={draft.customRatioH}
                  onChange={(e) => setDraft((p) => ({ ...p, customRatioH: e.target.value }))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
                />
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Resolution & Minimum Dimensions */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Minimum Resolution
            </label>
            <select
              value={draft.resolutionPreset}
              onChange={(e) => handleResolutionPreset(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
            >
              {RESOLUTION_FILTER_PRESETS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
              <option value="custom">Custom Resolution</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Exact Minimum Pixels (W × H)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={16000}
                placeholder="Min Width"
                value={draft.minWidth || ''}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    resolutionPreset: 'custom',
                    minWidth: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
              />
              <span className="text-xs text-zinc-400">×</span>
              <input
                type="number"
                min={0}
                max={16000}
                placeholder="Min Height"
                value={draft.minHeight || ''}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    resolutionPreset: 'custom',
                    minHeight: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              File Format & Medium
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={draft.format}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, format: e.target.value as WallpaperFilterState['format'] }))
                }
                aria-label="Filter by file format"
                className="px-2.5 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
              >
                <option value="all">Any Format</option>
                <option value="jpeg">JPEG</option>
                <option value="png">PNG</option>
                <option value="webp">WebP</option>
              </select>

              <select
                value={draft.medium}
                onChange={(e) => setDraft((p) => ({ ...p, medium: e.target.value as WallpaperMedium }))}
                aria-label="Filter by photography or artwork"
                className="px-2.5 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
              >
                <option value="all">Photo & Art</option>
                <option value="photography">Photography</option>
                <option value="artwork">Digital / Art</option>
              </select>
            </div>
          </div>
        </div>

        {/* Column 3: Category, Date & Sort */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Category & Subcategory
            </label>
            <select
              value={draft.category}
              onChange={(e) =>
                setDraft((p) => ({ ...p, category: e.target.value, subcategory: '' }))
              }
              className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
            >
              <option value="all">All Categories</option>
              {CATEGORY_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>

            {selectedGroup && (
              <select
                value={draft.subcategory}
                onChange={(e) => setDraft((p) => ({ ...p, subcategory: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
              >
                <option value="">All {selectedGroup.name}</option>
                {selectedGroup.subcategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Sort By
              </label>
              <select
                value={draft.sort}
                onChange={(e) => setDraft((p) => ({ ...p, sort: e.target.value as SortOption }))}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
              >
                <option value="featured">Featured</option>
                <option value="trending">Trending</option>
                <option value="popular">Most Popular</option>
                <option value="downloaded">Most Downloaded</option>
                <option value="editors_choice">Editor&apos;s Choice</option>
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Date Uploaded
              </label>
              <select
                value={draft.dateRange}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    dateRange: e.target.value as WallpaperFilterState['dateRange'],
                  }))
                }
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
              >
                <option value="all">Any Time</option>
                <option value="week">Past Week</option>
                <option value="month">Past Month</option>
                <option value="year">Past Year</option>
              </select>
            </div>
          </div>
        </div>

        {/* Column 4: Dominant Color Palette */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Dominant Color & Palette
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {COLOR_SWATCHES.map((swatch) => {
              const active = draft.color === swatch.id;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, color: swatch.id }))}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer truncate ${
                    active
                      ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-400'
                      : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-zinc-400/40 shrink-0"
                    style={{
                      background:
                        swatch.id === 'all'
                          ? 'conic-gradient(#1D4ED8, #15803D, #D97706, #B91C1C, #6D28D9, #1D4ED8)'
                          : swatch.hex,
                    }}
                  />
                  <span className="truncate">{swatch.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
        <button
          type="button"
          onClick={onClearAll}
          className="px-4 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          Clear All
        </button>
        <button
          type="button"
          onClick={() => onApply(draft)}
          className="px-5 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
        >
          Apply Filters
        </button>
      </div>
    </section>
  );
};
