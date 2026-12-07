import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  Flag,
  Heart,
  Maximize2,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import type { Wallpaper } from '../types/wallpaper';
import { DownloadManager } from './DownloadManager';
import { WallpaperCard } from './WallpaperCard';

interface WallpaperDetailModalProps {
  wallpaper: Wallpaper | null;
  onClose: () => void;
  onSelectWallpaper: (w: Wallpaper) => void;
  onAddToCollection: (w: Wallpaper) => void;
  onFindSimilarFilter: (w: Wallpaper) => void;
}

export const WallpaperDetailModal: React.FC<WallpaperDetailModalProps> = ({
  wallpaper,
  onClose,
  onSelectWallpaper,
  onAddToCollection,
  onFindSimilarFilter,
}) => {
  const { isFavorite, toggleFavorite, recordHistory, submitReport } = useLibrary();
  const [similar, setSimilar] = useState<Wallpaper[]>([]);
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('person_female');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);

  useEffect(() => {
    if (!wallpaper) return;
    setFullscreen(false);
    setReportOpen(false);
    setReportSubmitted(false);
    void recordHistory('view', wallpaper);

    fetch(`/api/wallpapers/${encodeURIComponent(wallpaper.id)}/similar`)
      .then((r) => r.json())
      .then((data: { items?: Wallpaper[] }) => {
        setSimilar(data.items || []);
      })
      .catch(() => setSimilar([]));
  }, [wallpaper, recordHistory]);

  useEffect(() => {
    if (!wallpaper) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (fullscreen) setFullscreen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wallpaper, fullscreen, onClose]);

  if (!wallpaper) return null;

  const faved = isFavorite(wallpaper.id);

  const handleCopyLink = async () => {
    try {
      const shareUrl = wallpaper.fullUrl.startsWith('/')
        ? `${window.location.origin}${wallpaper.fullUrl}`
        : wallpaper.fullUrl;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleShare = async () => {
    const url = wallpaper.sourceUrl || window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: wallpaper.title, url });
        return;
      } catch {
        // fallback to copy
      }
    }
    await handleCopyLink();
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitReport(wallpaper, reportReason, reportDetails);
    setReportSubmitted(true);
    setTimeout(() => {
      onClose();
    }, 900);
  };

  const fileSizeMb =
    wallpaper.fileSizeBytes > 0
      ? `${(wallpaper.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB`
      : 'Verified Archive';

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={wallpaper.title}
    >
      <div className="max-w-[1320px] mx-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 overflow-hidden shadow-2xl">
        {/* Top Detail Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold truncate">{wallpaper.title}</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {wallpaper.photographer} · {wallpaper.source} · {wallpaper.license}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail view"
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Preview + Metadata & Download Manager */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-6">
          {/* Left: Aspect-ratio preserved stage */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 flex items-center justify-center p-2 sm:p-4 min-h-[320px] sm:min-h-[500px]">
              <img
                src={wallpaper.fullUrl}
                alt={wallpaper.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto max-w-full object-contain rounded-lg"
              />
              <button
                type="button"
                onClick={() => setFullscreen(true)}
                className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-black/75 text-white hover:bg-black backdrop-blur-md cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>View Full Resolution</span>
              </button>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void toggleFavorite(wallpaper)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    faved
                      ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-400'
                      : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${faved ? 'fill-current' : ''}`} />
                  <span>{faved ? 'Saved to Favorites' : 'Add to Favorites'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAddToCollection(wallpaper)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  <span>Save to Collection</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied Link' : 'Copy Image Link'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onFindSimilarFilter(wallpaper);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Find Similar</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReportOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-red-500 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report</span>
                </button>
              </div>
            </div>

            {/* Report Moderation Drawer */}
            {reportOpen && (
              <form
                onSubmit={(e) => void handleReportSubmit(e)}
                className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-red-600 dark:text-red-400">
                    Report Inappropriate or Off-Policy Content
                  </h4>
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="text-xs text-zinc-500 hover:underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                {reportSubmitted ? (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400">
                    Report recorded. This wallpaper has been removed from your gallery.
                  </p>
                ) : (
                  <>
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    >
                      <option value="person_female">Contains restricted human/female subject</option>
                      <option value="explicit">Sexually explicit or suggestive content</option>
                      <option value="nudity">Nudity</option>
                      <option value="violence">Graphic violence or disturbing imagery</option>
                      <option value="hate">Hate symbols or extremist imagery</option>
                      <option value="offensive">Offensive or vulgar material</option>
                      <option value="other">Other safety concern</option>
                    </select>
                    <input
                      type="text"
                      maxLength={300}
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      placeholder="Optional details..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-500 cursor-pointer"
                    >
                      Submit Report & Hide Wallpaper
                    </button>
                  </>
                )}
              </form>
            )}
          </div>

          {/* Right: Technical Specs & Download Manager */}
          <div className="lg:col-span-4 space-y-5">
            <DownloadManager wallpaper={wallpaper} />

            {/* Specifications Table (Zero-Pill clean tabular layout) */}
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-3">
              <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                File Specifications & Attribution
              </h3>
              <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                <dt className="text-zinc-500 dark:text-zinc-400">Dimensions</dt>
                <dd className="font-mono tabular-nums text-right">
                  {wallpaper.width} × {wallpaper.height}
                </dd>

                <dt className="text-zinc-500 dark:text-zinc-400">Aspect Ratio</dt>
                <dd className="font-mono tabular-nums text-right">{wallpaper.aspectRatio}</dd>

                <dt className="text-zinc-500 dark:text-zinc-400">Orientation</dt>
                <dd className="capitalize text-right">{wallpaper.orientation}</dd>

                <dt className="text-zinc-500 dark:text-zinc-400">Original Size</dt>
                <dd className="font-mono tabular-nums text-right">{fileSizeMb}</dd>

                <dt className="text-zinc-500 dark:text-zinc-400">Format</dt>
                <dd className="uppercase font-mono text-right">{wallpaper.format}</dd>

                <dt className="text-zinc-500 dark:text-zinc-400">Category</dt>
                <dd className="capitalize text-right">{wallpaper.category}</dd>

                <dt className="text-zinc-500 dark:text-zinc-400">Creator</dt>
                <dd className="text-right truncate">{wallpaper.photographer}</dd>

                <dt className="text-zinc-500 dark:text-zinc-400">Dominant Tone</dt>
                <dd className="flex items-center justify-end gap-1.5">
                  <span
                    className="w-3 h-3 rounded-sm border border-zinc-400/40"
                    style={{ backgroundColor: wallpaper.dominantColor }}
                  />
                  <span className="capitalize">{wallpaper.colorName}</span>
                </dd>
              </dl>

              {wallpaper.tags.length > 0 && (
                <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="text-zinc-700 dark:text-zinc-300 font-medium">Tags: </span>
                  {wallpaper.tags.join(' · ')}
                </div>
              )}

              {wallpaper.sourceUrl && (
                <a
                  href={wallpaper.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline pt-1"
                >
                  <span>Original source on {wallpaper.source}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Related / Similar Wallpapers */}
        {similar.length > 0 && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold">Visually Similar Wallpapers</h3>
            <div className="columns-1 sm:columns-2 lg:columns-4 gap-4">
              {similar.slice(0, 8).map((item) => (
                <WallpaperCard
                  key={item.id}
                  wallpaper={item}
                  onSelect={onSelectWallpaper}
                  onAddToCollection={onAddToCollection}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {fullscreen && (
        <div
          className="fixed inset-0 z-[60] bg-black flex items-center justify-center p-4"
          onClick={() => setFullscreen(false)}
        >
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            aria-label="Exit fullscreen preview"
            className="absolute top-4 right-4 p-2.5 rounded-lg bg-zinc-900/80 text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={wallpaper.fullUrl}
            alt={wallpaper.title}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-full object-contain"
          />
        </div>
      )}
    </div>
  );
};
