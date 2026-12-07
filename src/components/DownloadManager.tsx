import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Download, Loader2 } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { DOWNLOAD_DEVICE_PRESETS } from '../data/categories';
import type { DownloadEstimateResponse, Wallpaper } from '../types/wallpaper';

interface DownloadManagerProps {
  wallpaper: Wallpaper;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return 'Calculating...';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const DownloadManager: React.FC<DownloadManagerProps> = ({ wallpaper }) => {
  const { recordHistory } = useLibrary();

  const [selectedPresetId, setSelectedPresetId] = useState<string>('original');
  const [customW, setCustomW] = useState<string>(String(wallpaper.width));
  const [customH, setCustomH] = useState<string>(String(wallpaper.height));
  const [fitMode, setFitMode] = useState<'original' | 'contain' | 'cover'>('original');
  const [format, setFormat] = useState<'original' | 'jpeg' | 'png' | 'webp'>('original');
  const [estimate, setEstimate] = useState<DownloadEstimateResponse | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const selectedPreset = DOWNLOAD_DEVICE_PRESETS.find((p) => p.id === selectedPresetId);
  const targetWidth =
    selectedPresetId === 'original'
      ? wallpaper.width
      : selectedPresetId === 'custom'
      ? Math.max(100, Number(customW) || wallpaper.width)
      : selectedPreset?.width || wallpaper.width;

  const targetHeight =
    selectedPresetId === 'original'
      ? wallpaper.height
      : selectedPresetId === 'custom'
      ? Math.max(100, Number(customH) || wallpaper.height)
      : selectedPreset?.height || wallpaper.height;

  const effectiveFit = selectedPresetId === 'original' ? 'original' : fitMode === 'original' ? 'contain' : fitMode;

  useEffect(() => {
    setSelectedPresetId('original');
    setCustomW(String(wallpaper.width));
    setCustomH(String(wallpaper.height));
    setFitMode('original');
    setFormat('original');
  }, [wallpaper.id, wallpaper.width, wallpaper.height]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setEstimating(true);
      try {
        const res = await fetch('/api/download/estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sourceUrl: wallpaper.fullUrl,
            width: targetWidth,
            height: targetHeight,
            fitMode: effectiveFit,
            format,
          }),
        });
        if (res.ok && active) {
          const data = (await res.json()) as DownloadEstimateResponse;
          setEstimate(data);
        }
      } catch {
        // ignore transient network errors
      } finally {
        if (active) setEstimating(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [wallpaper.fullUrl, targetWidth, targetHeight, effectiveFit, format]);

  const handlePresetChange = (id: string) => {
    setSelectedPresetId(id);
    if (id === 'original') {
      setFitMode('original');
    } else if (fitMode === 'original') {
      setFitMode('contain');
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const params = new URLSearchParams({
        url: wallpaper.fullUrl,
        title: wallpaper.title,
        fit: effectiveFit,
        format,
      });
      if (selectedPresetId !== 'original') {
        params.set('width', String(targetWidth));
        params.set('height', String(targetHeight));
      }
      const downloadUrl = `/api/download?${params.toString()}`;
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = '';
      document.body.appendChild(a);
      a.click();
      a.remove();

      const resLabel = estimate
        ? `${estimate.outputWidth}x${estimate.outputHeight}`
        : `${targetWidth}x${targetHeight}`;
      await recordHistory('download', wallpaper, resLabel, estimate?.format || format);
    } finally {
      setTimeout(() => setDownloading(false), 600);
    }
  };

  const groupedPresets = {
    'PC & Laptop': DOWNLOAD_DEVICE_PRESETS.filter((p) => p.deviceGroup === 'PC & Laptop'),
    Smartphones: DOWNLOAD_DEVICE_PRESETS.filter((p) => p.deviceGroup === 'Smartphones'),
    Tablets: DOWNLOAD_DEVICE_PRESETS.filter((p) => p.deviceGroup === 'Tablets'),
  };

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Advanced Download Manager
        </h3>
        <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
          Native: {wallpaper.width} × {wallpaper.height}
        </span>
      </div>

      {/* Target Resolution Dropdown */}
      <div className="space-y-2">
        <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
          Target Device & Resolution
        </label>
        <select
          value={selectedPresetId}
          onChange={(e) => handlePresetChange(e.target.value)}
          className="w-full px-3 py-2.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
        >
          <option value="original">
            Original Source ({wallpaper.width} × {wallpaper.height} · Native)
          </option>
          {Object.entries(groupedPresets).map(([groupName, presets]) => (
            <optgroup key={groupName} label={groupName}>
              {presets.map((p) => {
                const supported = p.width <= wallpaper.width && p.height <= wallpaper.height;
                return (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.aspectLabel} {!supported ? '(Exceeds Native)' : ''}
                  </option>
                );
              })}
            </optgroup>
          ))}
          <option value="custom">Custom Width × Height</option>
        </select>

        {selectedPresetId === 'custom' && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">Width (px)</label>
              <input
                type="number"
                min={100}
                max={wallpaper.width}
                value={customW}
                onChange={(e) => setCustomW(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">Height (px)</label>
              <input
                type="number"
                min={100}
                max={wallpaper.height}
                value={customH}
                onChange={(e) => setCustomH(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
              />
            </div>
          </div>
        )}
      </div>

      {/* Scaling / Fit Mode & Format Conversion */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Aspect & Fit Behavior
          </label>
          <select
            value={effectiveFit}
            disabled={selectedPresetId === 'original'}
            onChange={(e) => setFitMode(e.target.value as 'contain' | 'cover')}
            className="w-full px-2.5 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 disabled:opacity-50"
          >
            <option value="original">Original Uncropped</option>
            <option value="contain">Preserve Aspect Ratio</option>
            <option value="cover">Crop-to-Fit Display</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Output Format
          </label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as 'original' | 'jpeg' | 'png' | 'webp')}
            className="w-full px-2.5 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
          >
            <option value="original">Original ({wallpaper.format.toUpperCase()})</option>
            <option value="jpeg">JPEG (High Quality 92%)</option>
            <option value="png">PNG (Lossless)</option>
            <option value="webp">WebP (Modern 92%)</option>
          </select>
        </div>
      </div>

      {/* Non-upscaling warning & closest supported suggestions */}
      {estimate?.wouldUpscale && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-2 text-xs">
          <div className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>{estimate.reason}</p>
          </div>
          {estimate.closestSuggestions.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {estimate.closestSuggestions.map((sug) => {
                const matchPreset = DOWNLOAD_DEVICE_PRESETS.find(
                  (p) => p.width === sug.width && p.height === sug.height
                );
                return (
                  <button
                    key={sug.label}
                    type="button"
                    onClick={() => {
                      if (matchPreset) {
                        handlePresetChange(matchPreset.id);
                      } else {
                        setSelectedPresetId('custom');
                        setCustomW(String(sug.width));
                        setCustomH(String(sug.height));
                        setFitMode('contain');
                      }
                    }}
                    className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-amber-500/40 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 cursor-pointer"
                  >
                    Use {sug.width} × {sug.height}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!estimate?.wouldUpscale && estimate?.reason && (
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
          {estimate.reason}
        </p>
      )}

      {/* Output Summary & File Size Estimate */}
      <div className="flex items-center justify-between text-xs pt-2 border-t border-zinc-200 dark:border-zinc-800">
        <div className="space-y-0.5">
          <div className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
            {estimate
              ? `${estimate.outputWidth} × ${estimate.outputHeight} · ${estimate.format.toUpperCase()}`
              : `${targetWidth} × ${targetHeight}`}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
            {estimate?.isNativeMatch ? (
              <>
                <Check className="w-3 h-3 text-emerald-500" />
                <span>Native Resolution</span>
              </>
            ) : (
              <span>Resized from {wallpaper.width} × {wallpaper.height}</span>
            )}
          </div>
        </div>

        <div className="text-right">
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Estimated Size</div>
          <div className="font-mono tabular-nums font-medium text-zinc-900 dark:text-zinc-100">
            {estimating ? 'Calculating...' : formatBytes(estimate?.estimatedBytes || wallpaper.fileSizeBytes)}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void handleDownload()}
        disabled={downloading}
        className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
      >
        {downloading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Preparing File...</span>
          </>
        ) : (
          <>
            <Download className="w-4 h-4" />
            <span>
              Download{' '}
              {estimate
                ? `${estimate.outputWidth} × ${estimate.outputHeight} ${estimate.format.toUpperCase()}`
                : 'Wallpaper'}
            </span>
          </>
        )}
      </button>
    </div>
  );
};
