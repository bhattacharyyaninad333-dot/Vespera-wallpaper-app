import fs from 'fs';
import path from 'path';
import net from 'net';
import sharp from 'sharp';
import { DOWNLOAD_DEVICE_PRESETS } from '../src/data/categories.ts';
import type { DownloadEstimateResponse } from '../src/types/wallpaper.ts';

const ALLOWED_IMAGE_HOSTS = new Set([
  'upload.wikimedia.org',
  'commons.wikimedia.org',
  'images-assets.nasa.gov',
  'images-api.nasa.gov',
  'www.artic.edu',
  'images.unsplash.com',
  'images.pexels.com',
  'pixabay.com',
  'cdn.pixabay.com',
]);

const bufferCache = new Map<string, { buffer: Buffer; expiresAt: number }>();

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower === 'localhost' || lower.endsWith('.local') || lower === '169.254.169.254') return true;
  if (net.isIP(lower)) {
    if (lower === '127.0.0.1' || lower === '::1') return true;
    if (lower.startsWith('10.') || lower.startsWith('192.168.') || lower.startsWith('169.254.')) return true;
    const match172 = lower.match(/^172\.(\d+)\./);
    if (match172) {
      const oct = Number(match172[1]);
      if (oct >= 16 && oct <= 31) return true;
    }
  }
  return false;
}

export function validateSourceUrl(urlStr: string): { valid: boolean; isLocal: boolean; resolvedPath?: string } {
  if (!urlStr || typeof urlStr !== 'string') {
    return { valid: false, isLocal: false };
  }

  if (urlStr.startsWith('/src/assets/images/')) {
    const rel = urlStr.replace(/^\/src\/assets\/images\//, '');
    const candidateDirs = [
      path.resolve(process.cwd(), 'src', 'assets', 'images'),
      path.resolve(process.cwd(), 'dist', 'src', 'assets', 'images'),
    ];
    for (const baseDir of candidateDirs) {
      const resolved = path.resolve(baseDir, rel);
      if (resolved.startsWith(baseDir + path.sep) && fs.existsSync(resolved)) {
        return { valid: true, isLocal: true, resolvedPath: resolved };
      }
    }
    return { valid: false, isLocal: true };
  }

  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:') return { valid: false, isLocal: false };
    if (isPrivateOrLoopbackHost(parsed.hostname)) return { valid: false, isLocal: false };
    if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname)) return { valid: false, isLocal: false };
    return { valid: true, isLocal: false };
  } catch {
    return { valid: false, isLocal: false };
  }
}

export async function loadImageBuffer(urlStr: string): Promise<{ buffer: Buffer; mime: string }> {
  const check = validateSourceUrl(urlStr);
  if (!check.valid) {
    throw new Error('Image source URL is not on the verified allowlist.');
  }

  if (check.isLocal && check.resolvedPath) {
    const buffer = await fs.promises.readFile(check.resolvedPath);
    return { buffer, mime: 'image/jpeg' };
  }

  const cached = bufferCache.get(urlStr);
  if (cached && Date.now() < cached.expiresAt) {
    return { buffer: cached.buffer, mime: 'image/jpeg' };
  }

  const res = await fetch(urlStr, {
    headers: {
      'User-Agent': 'VesperaWallpaperPlatform/1.0 (https://vespera.gallery)',
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`Upstream image server returned HTTP ${res.status}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.length > 40 * 1024 * 1024) {
    throw new Error('Image exceeds 40MB processing limit.');
  }

  if (bufferCache.size > 16) {
    const first = bufferCache.keys().next().value;
    if (first) bufferCache.delete(first);
  }
  bufferCache.set(urlStr, { buffer, expiresAt: Date.now() + 5 * 60 * 1000 });

  return {
    buffer,
    mime: res.headers.get('content-type') || 'image/jpeg',
  };
}

export async function processWallpaperDownload(params: {
  sourceUrl: string;
  targetWidth?: number;
  targetHeight?: number;
  fitMode: 'original' | 'contain' | 'cover';
  format: 'original' | 'jpeg' | 'png' | 'webp';
}): Promise<{
  buffer: Buffer;
  contentType: string;
  ext: string;
  estimate: DownloadEstimateResponse;
}> {
  const { buffer } = await loadImageBuffer(params.sourceUrl);
  const meta = await sharp(buffer).metadata();
  const origW = meta.width || 1920;
  const origH = meta.height || 1080;
  const origFormat = (meta.format === 'png' || meta.format === 'webp' ? meta.format : 'jpeg') as 'jpeg' | 'png' | 'webp';

  const targetFormat = params.format === 'original' ? origFormat : params.format;
  const reqW = params.targetWidth && params.targetWidth > 0 ? Math.round(params.targetWidth) : origW;
  const reqH = params.targetHeight && params.targetHeight > 0 ? Math.round(params.targetHeight) : origH;

  const wouldUpscale = params.fitMode !== 'original' && (reqW > origW || reqH > origH);

  // Never upscale: clamp to original resolution
  const safeW = Math.min(reqW, origW);
  const safeH = Math.min(reqH, origH);

  const closestSuggestions = DOWNLOAD_DEVICE_PRESETS.filter(
    (p) => p.width <= origW && p.height <= origH
  )
    .sort((a, b) => b.width * b.height - a.width * a.height)
    .slice(0, 4)
    .map((p) => ({ label: `${p.label} (${p.aspectLabel})`, width: p.width, height: p.height }));

  // Untouched original streaming if original mode and format matches
  if (params.fitMode === 'original' && targetFormat === origFormat) {
    return {
      buffer,
      contentType: `image/${origFormat}`,
      ext: origFormat === 'jpeg' ? 'jpg' : origFormat,
      estimate: {
        canSupportExact: true,
        isNativeMatch: true,
        wouldUpscale: false,
        outputWidth: origW,
        outputHeight: origH,
        originalWidth: origW,
        originalHeight: origH,
        estimatedBytes: buffer.length,
        format: origFormat,
        fitMode: 'original',
        closestSuggestions,
      },
    };
  }

  let pipeline = sharp(buffer);
  if (params.fitMode === 'cover') {
    pipeline = pipeline.resize(safeW, safeH, {
      fit: 'cover',
      position: 'attention',
      withoutEnlargement: true,
    });
  } else if (params.fitMode === 'contain') {
    pipeline = pipeline.resize(safeW, safeH, {
      fit: 'inside',
      withoutEnlargement: true,
    });
  }

  if (targetFormat === 'jpeg') {
    pipeline = pipeline.jpeg({ quality: 92, mozjpeg: true });
  } else if (targetFormat === 'png') {
    pipeline = pipeline.png({ compressionLevel: 8 });
  } else {
    pipeline = pipeline.webp({ quality: 92 });
  }

  const { data: outBuffer, info } = await pipeline.toBuffer({ resolveWithObject: true });

  const isNativeMatch = info.width === origW && info.height === origH;
  const canSupportExact = !wouldUpscale && info.width === reqW && info.height === reqH;

  let reason: string | undefined;
  if (wouldUpscale) {
    reason = `Original image is ${origW} × ${origH}. Vespera never upscales or falsely labels lower-resolution images as ${reqW} × ${reqH}.`;
  } else if (params.fitMode === 'contain' && (info.width !== reqW || info.height !== reqH)) {
    reason = `Preserved original aspect ratio within ${reqW} × ${reqH} bounds (output: ${info.width} × ${info.height}). Enable Crop-to-Fit for exact pixel dimensions.`;
  }

  return {
    buffer: outBuffer,
    contentType: `image/${targetFormat}`,
    ext: targetFormat === 'jpeg' ? 'jpg' : targetFormat,
    estimate: {
      canSupportExact,
      isNativeMatch,
      wouldUpscale,
      outputWidth: info.width,
      outputHeight: info.height,
      originalWidth: origW,
      originalHeight: origH,
      estimatedBytes: outBuffer.length,
      format: targetFormat,
      fitMode: params.fitMode,
      reason,
      closestSuggestions,
    },
  };
}
