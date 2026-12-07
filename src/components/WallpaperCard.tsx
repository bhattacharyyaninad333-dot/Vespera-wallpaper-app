import React, { useState } from 'react';
import { BookmarkPlus, Download, Heart, Image as ImageIcon } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import type { Wallpaper } from '../types/wallpaper';

interface WallpaperCardProps {
  wallpaper: Wallpaper;
  onSelect: (wallpaper: Wallpaper) => void;
  onAddToCollection: (wallpaper: Wallpaper) => void;
}

export const WallpaperCard: React.FC<WallpaperCardProps> = ({
  wallpaper,
  onSelect,
  onAddToCollection,
}) => {
  const { isFavorite, toggleFavorite } = useLibrary();
  const [imgError, setImgError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const faved = isFavorite(wallpaper.id);
  const aspectStyle = {
    aspectRatio: `${Math.max(1, wallpaper.width)} / ${Math.max(1, wallpaper.height)}`,
  };

  const handleQuickDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `/api/download?url=${encodeURIComponent(wallpaper.fullUrl)}&title=${encodeURIComponent(wallpaper.title)}&fit=original&format=original`;
    const a = document.createElement('a');
    a.href = url;
    a.download = '';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <article
      onClick={() => onSelect(wallpaper)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(wallpaper);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View ${wallpaper.title}`}
      className="group relative mb-4 break-inside-avoid rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800/90 bg-zinc-100 dark:bg-zinc-900 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 transition-transform duration-200"
    >
      <div className="relative w-full overflow-hidden" style={aspectStyle}>
        {!imgError ? (
          <>
            {!loaded && (
              <div
                className="absolute inset-0 animate-pulse bg-zinc-200 dark:bg-zinc-800"
                style={{ backgroundColor: wallpaper.dominantColor + '22' }}
              />
            )}
            <img
              src={wallpaper.thumbUrl}
              alt={wallpaper.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onLoad={() => setLoaded(true)}
              onError={() => setImgError(true)}
              className={`w-full h-full object-cover transition-all duration-300 group-hover:scale-[1.03] ${
                loaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </>
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
            style={{
              background: `linear-gradient(135deg, ${wallpaper.dominantColor}33 0%, #18181B 100%)`,
            }}
          >
            <ImageIcon className="w-8 h-8 text-zinc-400 mb-2" />
            <p className="text-xs font-medium text-zinc-200 line-clamp-2">{wallpaper.title}</p>
            <p className="text-[11px] font-mono text-zinc-400 mt-1">
              {wallpaper.width} × {wallpaper.height}
            </p>
          </div>
        )}

        {/* Measured scrim & hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-3.5">
          {/* Top-right quick actions */}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void toggleFavorite(wallpaper);
              }}
              aria-label={faved ? 'Remove from favorites' : 'Add to favorites'}
              className={`p-2 rounded-lg backdrop-blur-md transition-colors cursor-pointer ${
                faved
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-black/60 text-zinc-100 hover:bg-black/80'
              }`}
            >
              <Heart className={`w-4 h-4 ${faved ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddToCollection(wallpaper);
              }}
              aria-label="Add to collection"
              className="p-2 rounded-lg bg-black/60 text-zinc-100 hover:bg-black/80 backdrop-blur-md transition-colors cursor-pointer"
            >
              <BookmarkPlus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleQuickDownload}
              aria-label="Download original wallpaper"
              className="p-2 rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom unboxed metadata */}
          <div className="space-y-1 text-left">
            <h3 className="text-sm font-semibold text-white line-clamp-1 leading-snug">
              {wallpaper.title}
            </h3>
            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-zinc-300 font-mono tabular-nums">
              <span>
                {wallpaper.width} × {wallpaper.height}
              </span>
              <span aria-hidden="true">·</span>
              <span>{wallpaper.aspectRatio}</span>
              <span aria-hidden="true">·</span>
              <span className="font-sans truncate max-w-[140px]">{wallpaper.photographer}</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
