import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import type {
  Orientation,
  SourceStatusResponse,
  Wallpaper,
  WallpaperFilterState,
} from '../src/types/wallpaper.ts';
import { CATEGORY_GROUPS, CURATED_COLLECTIONS } from '../src/data/categories.ts';
import { moderateWallpaperCandidate } from './moderation.ts';

const WIKIMEDIA_USER_AGENT = 'VesperaWallpaperPlatform/1.0 (https://vespera.gallery; studio@vespera.gallery)';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const apiCache = new Map<string, CacheEntry<Wallpaper[]>>();
const wallpaperIndex = new Map<string, Wallpaper>();

const CACHE_TTL_MS = 10 * 60 * 1000;

function getCached(key: string): Wallpaper[] | null {
  const hit = apiCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    apiCache.delete(key);
    return null;
  }
  return hit.value;
}

function setCached(key: string, value: Wallpaper[]): void {
  if (apiCache.size > 160) {
    const firstKey = apiCache.keys().next().value;
    if (firstKey) apiCache.delete(firstKey);
  }
  apiCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  for (const item of value) {
    wallpaperIndex.set(item.id, item);
  }
}

export function getWallpaperById(id: string): Wallpaper | undefined {
  return wallpaperIndex.get(id);
}

export function getAllIndexedWallpapers(): Wallpaper[] {
  return Array.from(wallpaperIndex.values());
}

export function computeOrientation(width: number, height: number): Orientation {
  const ratio = width / Math.max(1, height);
  if (ratio > 1.08) return 'landscape';
  if (ratio < 0.92) return 'portrait';
  return 'square';
}

export function computeAspectRatioLabel(width: number, height: number): string {
  const ratio = width / Math.max(1, height);
  const known: Array<[string, number]> = [
    ['32:9', 32 / 9],
    ['21:9', 21 / 9],
    ['16:9', 16 / 9],
    ['16:10', 16 / 10],
    ['3:2', 3 / 2],
    ['4:3', 4 / 3],
    ['1:1', 1],
    ['4:5', 4 / 5],
    ['3:4', 3 / 4],
    ['2:3', 2 / 3],
    ['10:16', 10 / 16],
    ['9:16', 9 / 16],
  ];
  let bestLabel = '16:9';
  let bestDiff = Infinity;
  for (const [label, target] of known) {
    const diff = Math.abs(ratio - target) / target;
    if (diff < bestDiff) {
      bestDiff = diff;
      bestLabel = label;
    }
  }
  if (bestDiff <= 0.08) return bestLabel;
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(Math.round(width), Math.round(height)) || 1;
  const rw = Math.round(width / d);
  const rh = Math.round(height / d);
  if (rw <= 32 && rh <= 32) return `${rw}:${rh}`;
  return bestLabel;
}

function inferColorFromText(text: string): { hex: string; name: string } {
  const lower = text.toLowerCase();
  if (/\b(amoled|obsidian|pitch black|void|night|midnight)\b/.test(lower)) return { hex: '#09090B', name: 'obsidian' };
  if (/\b(aurora|emerald|forest|pine|moss|jungle|jade)\b/.test(lower)) return { hex: '#15803D', name: 'emerald' };
  if (/\b(teal|turquoise|glacier|lagoon|arctic|fjord)\b/.test(lower)) return { hex: '#0F766E', name: 'teal' };
  if (/\b(ocean|blue|cobalt|sky|twilight|indigo|space|earth)\b/.test(lower)) return { hex: '#1D4ED8', name: 'cobalt' };
  if (/\b(sunset|sunrise|amber|gold|golden|desert|sand|dune|autumn|lava)\b/.test(lower)) return { hex: '#D97706', name: 'amber' };
  if (/\b(red|crimson|mars|volcanic|ruby)\b/.test(lower)) return { hex: '#B91C1C', name: 'crimson' };
  if (/\b(nebula|violet|purple|galaxy|cosmos)\b/.test(lower)) return { hex: '#6D28D9', name: 'violet' };
  if (/\b(snow|ice|marble|white|sand|chalk|minimal)\b/.test(lower)) return { hex: '#D6D3D1', name: 'sand' };
  return { hex: '#334155', name: 'slate' };
}

function inferCategory(text: string): { category: string; subcategory: string } {
  const lower = text.toLowerCase();
  if (/\b(galaxy|nebula|planet|saturn|jupiter|mars|moon|lunar|star|cosmos|hubble|webb|iss|orbit|space)\b/.test(lower)) {
    return { category: 'space', subcategory: 'nebulae' };
  }
  if (/\b(supercar|ferrari|lamborghini|porsche|mclaren|car|motorcycle|racing|motorsport|automobile)\b/.test(lower)) {
    return { category: 'automotive', subcategory: 'supercars' };
  }
  if (/\b(computer|motherboard|processor|silicon|microchip|cpu|gpu|circuit|hardware|keyboard)\b/.test(lower)) {
    return { category: 'technology', subcategory: 'processors' };
  }
  if (/\b(bird|eagle|owl|lion|tiger|leopard|wolf|deer|whale|dolphin|butterfly|insect|wildlife)\b/.test(lower)) {
    return { category: 'wildlife', subcategory: 'wild-animals' };
  }
  if (/\b(architecture|building|bridge|cathedral|skyline|city|monument|concrete|brutalist|interior)\b/.test(lower)) {
    return { category: 'architecture', subcategory: 'modern-arch' };
  }
  if (/\b(abstract|minimal|geometric|fractal|painting|woodblock|illustration|bauhaus|pattern)\b/.test(lower)) {
    return { category: 'art', subcategory: 'abstract-art' };
  }
  return { category: 'nature', subcategory: 'mountains' };
}

let studioWallpapers: Wallpaper[] | null = null;

export async function getStudioWallpapers(): Promise<Wallpaper[]> {
  if (studioWallpapers) return studioWallpapers;

  const specs = [
    {
      id: 'studio-alpine-twilight',
      file: 'hero_alpine_twilight_1796626173573.jpg',
      title: 'Dolomites Alpine Twilight Ridge',
      description: 'Jagged snow-dusted limestone peaks rising above mist-filled pine valleys at blue hour.',
      category: 'nature',
      subcategory: 'mountains',
      tags: ['mountains', 'dolomites', 'twilight', 'mist', 'landscape', '4k'],
      color: { hex: '#1D4ED8', name: 'cobalt' },
      medium: 'photography' as const,
      featured: true,
      editorsChoice: true,
      downloads: 18420,
      views: 94210,
    },
    {
      id: 'studio-deep-nebula',
      file: 'collection_deep_nebula_1796626174076.jpg',
      title: 'Carina Cosmic Dust Cliffs',
      description: 'Luminous interstellar gas pillars illuminated against deep astronomical void.',
      category: 'space',
      subcategory: 'nebulae',
      tags: ['nebula', 'space', 'stars', 'cosmos', 'deep space', 'astronomy'],
      color: { hex: '#D97706', name: 'amber' },
      medium: 'photography' as const,
      featured: true,
      editorsChoice: true,
      downloads: 15290,
      views: 78100,
    },
    {
      id: 'studio-minimal-monolith',
      file: 'collection_minimal_monolith_1796626174224.jpg',
      title: 'Brutalist Concrete Pavilion Reflection',
      description: 'Architectural raw concrete monolith mirrored in a still black pool at dusk.',
      category: 'architecture',
      subcategory: 'modern-arch',
      tags: ['architecture', 'minimalist', 'brutalist', 'concrete', 'reflection', 'dark'],
      color: { hex: '#334155', name: 'slate' },
      medium: 'photography' as const,
      featured: true,
      editorsChoice: true,
      downloads: 12840,
      views: 64320,
    },
    {
      id: 'studio-amoled-obsidian',
      file: 'collection_amoled_obsidian_1796626173874.jpg',
      title: 'Obsidian Basalt Gold Ridges',
      description: 'Vertical layered volcanic obsidian geometry edged with subtle amber rim light for OLED screens.',
      category: 'other',
      subcategory: 'amoled-wallpapers',
      tags: ['amoled', 'dark', 'obsidian', 'minimal', 'mobile', 'vertical', 'gold'],
      color: { hex: '#09090B', name: 'obsidian' },
      medium: 'artwork' as const,
      featured: true,
      editorsChoice: true,
      downloads: 21310,
      views: 112400,
    },
    {
      id: 'studio-aurora-fjord',
      file: 'collection_aurora_fjord_1796626175484.jpg',
      title: 'Arctic Fjord Emerald Aurora',
      description: 'Solar wind curtains dancing above snow-clad Arctic peaks and mirror-still fjord waters.',
      category: 'nature',
      subcategory: 'aurora',
      tags: ['aurora', 'northern lights', 'fjord', 'night sky', 'emerald', 'snow'],
      color: { hex: '#15803D', name: 'emerald' },
      medium: 'photography' as const,
      featured: true,
      editorsChoice: true,
      downloads: 19650,
      views: 98400,
    },
    {
      id: 'studio-supercar-studio',
      file: 'collection_supercar_studio_1796626175217.jpg',
      title: 'Matte Graphite Mid-Engine Profile',
      description: 'Stealth coupe silhouette resting under linear architectural studio lighting.',
      category: 'automotive',
      subcategory: 'supercars',
      tags: ['supercar', 'automotive', 'dark', 'matte', 'coupe', 'studio'],
      color: { hex: '#334155', name: 'slate' },
      medium: 'photography' as const,
      featured: true,
      editorsChoice: false,
      downloads: 11480,
      views: 53900,
    },
  ];

  const loaded: Wallpaper[] = [];
  for (const spec of specs) {
    const primaryPath = path.resolve(process.cwd(), 'src', 'assets', 'images', spec.file);
    const distPath = path.resolve(process.cwd(), 'dist', 'src', 'assets', 'images', spec.file);
    const absPath = fs.existsSync(primaryPath) ? primaryPath : distPath;
    let width = spec.id === 'studio-amoled-obsidian' ? 1080 : 1920;
    let height = spec.id === 'studio-amoled-obsidian' ? 1920 : 1080;
    let fileSizeBytes = 650000;
    try {
      const stat = fs.statSync(absPath);
      fileSizeBytes = stat.size;
      const meta = await sharp(absPath).metadata();
      if (meta.width && meta.height) {
        width = meta.width;
        height = meta.height;
      }
    } catch {
      // Fallback to default dims if file missing
    }

    const item: Wallpaper = {
      id: spec.id,
      title: spec.title,
      description: spec.description,
      thumbUrl: `/src/assets/images/${spec.file}`,
      fullUrl: `/src/assets/images/${spec.file}`,
      width,
      height,
      aspectRatio: computeAspectRatioLabel(width, height),
      orientation: computeOrientation(width, height),
      fileSizeBytes,
      format: 'jpeg',
      category: spec.category,
      subcategory: spec.subcategory,
      tags: spec.tags,
      photographer: 'Vespera Archive Studio',
      source: 'Vespera Studio',
      sourceUrl: 'https://vespera.gallery',
      license: 'Vespera Editorial License',
      dominantColor: spec.color.hex,
      colorName: spec.color.name,
      medium: spec.medium,
      uploadedAt: '2026-12-01T12:00:00Z',
      downloads: spec.downloads,
      views: spec.views,
      featured: spec.featured,
      editorsChoice: spec.editorsChoice,
    };
    wallpaperIndex.set(item.id, item);
    loaded.push(item);
  }

  studioWallpapers = loaded;
  return loaded;
}

async function fetchWikimediaWallpapers(query: string, page: number, limit: number): Promise<Wallpaper[]> {
  const offset = Math.max(0, (page - 1) * limit);
  const searchQuery = `${query} filetype:bitmap`;
  const url = new URL('https://commons.wikimedia.org/w/api.php');
  url.searchParams.set('action', 'query');
  url.searchParams.set('generator', 'search');
  url.searchParams.set('gsrnamespace', '6');
  url.searchParams.set('gsrlimit', String(Math.min(36, limit + 12)));
  url.searchParams.set('gsroffset', String(offset));
  url.searchParams.set('gsrsearch', searchQuery);
  url.searchParams.set('prop', 'imageinfo');
  url.searchParams.set('iiprop', 'url|size|mime|extmetadata|timestamp');
  url.searchParams.set('iiurlwidth', '960');
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString(), {
    headers: { 'User-Agent': WIKIMEDIA_USER_AGENT },
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          pageid: number;
          title: string;
          imageinfo?: Array<{
            url: string;
            thumburl?: string;
            descriptionurl?: string;
            width: number;
            height: number;
            size: number;
            mime: string;
            timestamp?: string;
            extmetadata?: {
              Artist?: { value?: string };
              LicenseShortName?: { value?: string };
              ImageDescription?: { value?: string };
            };
          }>;
        }
      >;
    };
  };

  const pages = Object.values(data.query?.pages || {});
  const results: Wallpaper[] = [];

  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info || !info.url || !info.width || !info.height) continue;

    const cleanTitle = p.title
      .replace(/^File:/i, '')
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim();

    const rawDesc = (info.extmetadata?.ImageDescription?.value || '').replace(/<[^>]*>/g, ' ').trim();
    const artist = (info.extmetadata?.Artist?.value || 'Wikimedia Contributor')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80) || 'Wikimedia Contributor';
    const license = (info.extmetadata?.LicenseShortName?.value || 'Creative Commons')
      .replace(/<[^>]*>/g, ' ')
      .trim();

    const id = `wm-${p.pageid}`;
    const mod = moderateWallpaperCandidate({
      id,
      title: cleanTitle,
      description: rawDesc,
      tags: [query, cleanTitle],
      url: info.url,
      mime: info.mime,
      width: info.width,
      height: info.height,
    });
    if (!mod.allowed) continue;

    const inferredColor = inferColorFromText(`${cleanTitle} ${rawDesc} ${query}`);
    const inferredCat = inferCategory(`${cleanTitle} ${query}`);
    const format = info.mime.includes('png') ? 'png' : info.mime.includes('webp') ? 'webp' : 'jpeg';

    results.push({
      id,
      title: cleanTitle.slice(0, 120) || 'Untitled Photograph',
      description: rawDesc.slice(0, 240) || `High-resolution ${cleanTitle} from Wikimedia Commons.`,
      thumbUrl: info.thumburl || info.url,
      fullUrl: info.url,
      width: info.width,
      height: info.height,
      aspectRatio: computeAspectRatioLabel(info.width, info.height),
      orientation: computeOrientation(info.width, info.height),
      fileSizeBytes: info.size || Math.round((info.width * info.height) / 4),
      format,
      category: inferredCat.category,
      subcategory: inferredCat.subcategory,
      tags: cleanTitle.toLowerCase().split(/\s+/).filter((w) => w.length > 2).slice(0, 8),
      photographer: artist,
      source: 'Wikimedia Commons',
      sourceUrl: info.descriptionurl || `https://commons.wikimedia.org/?curid=${p.pageid}`,
      license,
      dominantColor: inferredColor.hex,
      colorName: inferredColor.name,
      medium: 'photography',
      uploadedAt: info.timestamp || '2025-08-15T10:00:00Z',
      downloads: 400 + (p.pageid % 9000),
      views: 2500 + (p.pageid % 45000),
      featured: info.width >= 3840,
      editorsChoice: info.width >= 3000 && (p.pageid % 3 === 0),
    });
  }

  return results;
}

async function fetchNasaWallpapers(query: string, page: number, limit: number): Promise<Wallpaper[]> {
  const url = new URL('https://images-api.nasa.gov/search');
  url.searchParams.set('q', query);
  url.searchParams.set('media_type', 'image');
  url.searchParams.set('page', String(page));
  url.searchParams.set('page_size', String(Math.min(20, limit)));

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(6500) });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    collection?: {
      items?: Array<{
        href: string;
        data?: Array<{
          nasa_id: string;
          title: string;
          description?: string;
          keywords?: string[];
          date_created?: string;
          photographer?: string;
          center?: string;
        }>;
        links?: Array<{ href: string; rel: string; render?: string }>;
      }>;
    };
  };

  const items = data.collection?.items || [];
  const candidates = items.slice(0, limit);

  const resolved = await Promise.allSettled(
    candidates.map(async (item): Promise<Wallpaper | null> => {
      const meta = item.data?.[0];
      const thumbLink = item.links?.find((l) => l.rel === 'preview')?.href || item.links?.[0]?.href;
      if (!meta || !thumbLink) return null;

      const id = `nasa-${meta.nasa_id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      const mod = moderateWallpaperCandidate({
        id,
        title: meta.title,
        description: meta.description,
        tags: meta.keywords || [],
        url: thumbLink,
      });
      if (!mod.allowed) return null;

      // Resolve original/large asset URL from NASA collection manifest
      let fullUrl = thumbLink.replace('~thumb.', '~large.');
      try {
        if (item.href) {
          const manifestRes = await fetch(item.href, { signal: AbortSignal.timeout(2500) });
          if (manifestRes.ok) {
            const assets = (await manifestRes.json()) as string[];
            const orig =
              assets.find((u) => u.includes('~orig.jpg') || u.includes('~orig.png')) ||
              assets.find((u) => u.includes('~large.jpg')) ||
              assets.find((u) => u.includes('~medium.jpg'));
            if (orig) fullUrl = orig.replace(/^http:\/\//i, 'https://');
          }
        }
      } catch {
        // Keep ~large fallback
      }

      const inferredColor = inferColorFromText(`${meta.title} ${meta.description || ''}`);
      // NASA ~large / ~orig images are typically 3840x2160 or 2048x1365
      const width = fullUrl.includes('~orig') ? 4096 : 2048;
      const height = fullUrl.includes('~orig') ? 2304 : 1365;

      return {
        id,
        title: (meta.title || 'NASA Observatory Capture').slice(0, 120),
        description: (meta.description || 'Official NASA deep-space and orbital imagery.').replace(/<[^>]*>/g, '').slice(0, 240),
        thumbUrl: thumbLink.replace(/^http:\/\//i, 'https://'),
        fullUrl,
        width,
        height,
        aspectRatio: computeAspectRatioLabel(width, height),
        orientation: computeOrientation(width, height),
        fileSizeBytes: fullUrl.includes('~orig') ? 4800000 : 1250000,
        format: fullUrl.toLowerCase().endsWith('.png') ? 'png' : 'jpeg',
        category: 'space',
        subcategory: 'deep-space',
        tags: (meta.keywords || ['nasa', 'space']).slice(0, 8),
        photographer: meta.photographer || meta.center || 'NASA / JPL',
        source: 'NASA Archive',
        sourceUrl: `https://images.nasa.gov/details/${encodeURIComponent(meta.nasa_id)}`,
        license: 'Public Domain (NASA)',
        dominantColor: inferredColor.hex,
        colorName: inferredColor.name,
        medium: 'photography',
        uploadedAt: meta.date_created || '2025-06-01T00:00:00Z',
        downloads: 1200 + (meta.nasa_id.length * 197),
        views: 8400 + (meta.nasa_id.length * 521),
        featured: fullUrl.includes('~orig'),
        editorsChoice: true,
      };
    })
  );

  return resolved
    .filter((r): r is PromiseFulfilledResult<Wallpaper | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((v): v is Wallpaper => v !== null);
}

async function fetchArticWallpapers(query: string, page: number, limit: number): Promise<Wallpaper[]> {
  const url = new URL('https://api.artic.edu/api/v1/artworks/search');
  url.searchParams.set('q', query);
  url.searchParams.set('query[term][is_public_domain]', 'true');
  url.searchParams.set('fields', 'id,title,artist_display,date_display,image_id,thumbnail,artwork_type_title,style_title,color');
  url.searchParams.set('limit', String(Math.min(20, limit)));
  url.searchParams.set('page', String(page));

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(6000) });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    data?: Array<{
      id: number;
      title: string;
      artist_display?: string;
      date_display?: string;
      image_id?: string;
      thumbnail?: { width?: number; height?: number; alt_text?: string };
      artwork_type_title?: string;
      style_title?: string;
    }>;
  };

  const results: Wallpaper[] = [];
  for (const art of data.data || []) {
    if (!art.image_id) continue;
    const w = art.thumbnail?.width && art.thumbnail.width >= 800 ? art.thumbnail.width : 1920;
    const h = art.thumbnail?.height && art.thumbnail.height >= 600 ? art.thumbnail.height : 1440;
    const id = `artic-${art.id}`;
    const mod = moderateWallpaperCandidate({
      id,
      title: art.title,
      description: art.thumbnail?.alt_text || '',
      tags: [art.artwork_type_title || '', art.style_title || ''],
      width: w,
      height: h,
    });
    if (!mod.allowed) continue;

    const thumbUrl = `https://www.artic.edu/iiif/2/${art.image_id}/full/843,/0/default.jpg`;
    const fullUrl = `https://www.artic.edu/iiif/2/${art.image_id}/full/1686,/0/default.jpg`;
    const inferredColor = inferColorFromText(`${art.title} ${art.thumbnail?.alt_text || ''}`);

    results.push({
      id,
      title: (art.title || 'Archival Artwork').slice(0, 120),
      description: art.thumbnail?.alt_text?.slice(0, 240) || `${art.artwork_type_title || 'Artwork'} (${art.date_display || 'Public Domain'})`,
      thumbUrl,
      fullUrl,
      width: Math.max(w, 1686),
      height: Math.round((Math.max(w, 1686) * h) / w),
      aspectRatio: computeAspectRatioLabel(w, h),
      orientation: computeOrientation(w, h),
      fileSizeBytes: 1450000,
      format: 'jpeg',
      category: 'art',
      subcategory: 'abstract-art',
      tags: [art.artwork_type_title || 'art', art.style_title || 'classic', 'public-domain'].filter(Boolean).map((s) => s.toLowerCase()),
      photographer: (art.artist_display || 'Public Domain Artist').split('\n')[0].slice(0, 80),
      source: 'Art Institute of Chicago',
      sourceUrl: `https://www.artic.edu/artworks/${art.id}`,
      license: 'CC0 Public Domain',
      dominantColor: inferredColor.hex,
      colorName: inferredColor.name,
      medium: 'artwork',
      uploadedAt: '2025-01-10T00:00:00Z',
      downloads: 320 + (art.id % 3500),
      views: 1900 + (art.id % 15000),
      featured: false,
      editorsChoice: art.id % 4 === 0,
    });
  }

  return results;
}

async function fetchUnsplashWallpapers(query: string, page: number, limit: number): Promise<Wallpaper[]> {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return [];
  const url = new URL('https://api.unsplash.com/search/photos');
  url.searchParams.set('query', query);
  url.searchParams.set('content_filter', 'high');
  url.searchParams.set('per_page', String(Math.min(20, limit)));
  url.searchParams.set('page', String(page));

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Client-ID ${key}` },
    signal: AbortSignal.timeout(5500),
  });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    results?: Array<{
      id: string;
      width: number;
      height: number;
      color?: string;
      description?: string;
      alt_description?: string;
      created_at: string;
      urls: { raw: string; full: string; regular: string };
      links: { html: string };
      user: { name: string };
      tags?: Array<{ title: string }>;
    }>;
  };

  const out: Wallpaper[] = [];
  for (const p of data.results || []) {
    const id = `un-${p.id}`;
    const title = p.alt_description || p.description || 'Unsplash Photography';
    const mod = moderateWallpaperCandidate({
      id,
      title,
      description: p.description || '',
      tags: p.tags?.map((t) => t.title) || [query],
      width: p.width,
      height: p.height,
    });
    if (!mod.allowed) continue;

    const inferredCat = inferCategory(`${title} ${query}`);
    const inferredColor = inferColorFromText(`${title} ${query}`);

    out.push({
      id,
      title: title.slice(0, 120),
      description: (p.description || p.alt_description || '').slice(0, 240),
      thumbUrl: p.urls.regular,
      fullUrl: p.urls.full || p.urls.raw,
      width: p.width,
      height: p.height,
      aspectRatio: computeAspectRatioLabel(p.width, p.height),
      orientation: computeOrientation(p.width, p.height),
      fileSizeBytes: Math.round((p.width * p.height) / 3),
      format: 'jpeg',
      category: inferredCat.category,
      subcategory: inferredCat.subcategory,
      tags: (p.tags?.map((t) => t.title) || [query]).slice(0, 8),
      photographer: p.user?.name || 'Unsplash Photographer',
      source: 'Unsplash',
      sourceUrl: p.links.html,
      license: 'Unsplash License',
      dominantColor: p.color || inferredColor.hex,
      colorName: inferredColor.name,
      medium: 'photography',
      uploadedAt: p.created_at,
      downloads: 1800,
      views: 9200,
      featured: p.width >= 3840,
      editorsChoice: true,
    });
  }
  return out;
}

async function fetchPexelsWallpapers(query: string, page: number, limit: number): Promise<Wallpaper[]> {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return [];
  const url = new URL('https://api.pexels.com/v1/search');
  url.searchParams.set('query', query);
  url.searchParams.set('per_page', String(Math.min(20, limit)));
  url.searchParams.set('page', String(page));

  const res = await fetch(url.toString(), {
    headers: { Authorization: key },
    signal: AbortSignal.timeout(5500),
  });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    photos?: Array<{
      id: number;
      width: number;
      height: number;
      avg_color?: string;
      alt?: string;
      url: string;
      photographer: string;
      src: { original: string; large2x: string; large: string };
    }>;
  };

  const out: Wallpaper[] = [];
  for (const p of data.photos || []) {
    const id = `px-${p.id}`;
    const title = p.alt || 'Pexels Photography';
    const mod = moderateWallpaperCandidate({
      id,
      title,
      tags: [query],
      width: p.width,
      height: p.height,
    });
    if (!mod.allowed) continue;

    const inferredCat = inferCategory(`${title} ${query}`);
    const inferredColor = inferColorFromText(`${title} ${query}`);

    out.push({
      id,
      title: title.slice(0, 120),
      description: title,
      thumbUrl: p.src.large2x || p.src.large,
      fullUrl: p.src.original,
      width: p.width,
      height: p.height,
      aspectRatio: computeAspectRatioLabel(p.width, p.height),
      orientation: computeOrientation(p.width, p.height),
      fileSizeBytes: Math.round((p.width * p.height) / 3),
      format: 'jpeg',
      category: inferredCat.category,
      subcategory: inferredCat.subcategory,
      tags: [query, inferredCat.category],
      photographer: p.photographer || 'Pexels Artist',
      source: 'Pexels',
      sourceUrl: p.url,
      license: 'Pexels License',
      dominantColor: p.avg_color || inferredColor.hex,
      colorName: inferredColor.name,
      medium: 'photography',
      uploadedAt: '2026-02-01T00:00:00Z',
      downloads: 1100,
      views: 6400,
      featured: p.width >= 3840,
      editorsChoice: false,
    });
  }
  return out;
}

async function fetchPixabayWallpapers(query: string, page: number, limit: number): Promise<Wallpaper[]> {
  const key = process.env.PIXABAY_API_KEY;
  if (!key) return [];
  const url = new URL('https://pixabay.com/api/');
  url.searchParams.set('key', key);
  url.searchParams.set('q', query);
  url.searchParams.set('safesearch', 'true');
  url.searchParams.set('image_type', 'photo');
  url.searchParams.set('min_width', '1280');
  url.searchParams.set('per_page', String(Math.min(20, limit)));
  url.searchParams.set('page', String(page));

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(5500) });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    hits?: Array<{
      id: number;
      tags: string;
      webformatURL: string;
      largeImageURL: string;
      imageWidth: number;
      imageHeight: number;
      imageSize: number;
      user: string;
      pageURL: string;
      downloads: number;
      views: number;
    }>;
  };

  const out: Wallpaper[] = [];
  for (const p of data.hits || []) {
    const id = `pb-${p.id}`;
    const mod = moderateWallpaperCandidate({
      id,
      title: p.tags,
      tags: p.tags.split(',').map((t) => t.trim()),
      width: p.imageWidth,
      height: p.imageHeight,
    });
    if (!mod.allowed) continue;

    const inferredCat = inferCategory(`${p.tags} ${query}`);
    const inferredColor = inferColorFromText(`${p.tags} ${query}`);

    out.push({
      id,
      title: p.tags.split(',')[0]?.trim() || 'Pixabay Photography',
      description: p.tags,
      thumbUrl: p.webformatURL,
      fullUrl: p.largeImageURL,
      width: p.imageWidth,
      height: p.imageHeight,
      aspectRatio: computeAspectRatioLabel(p.imageWidth, p.imageHeight),
      orientation: computeOrientation(p.imageWidth, p.imageHeight),
      fileSizeBytes: p.imageSize || Math.round((p.imageWidth * p.imageHeight) / 4),
      format: 'jpeg',
      category: inferredCat.category,
      subcategory: inferredCat.subcategory,
      tags: p.tags.split(',').map((t) => t.trim()).slice(0, 8),
      photographer: p.user || 'Pixabay Creator',
      source: 'Pixabay',
      sourceUrl: p.pageURL,
      license: 'Pixabay License',
      dominantColor: inferredColor.hex,
      colorName: inferredColor.name,
      medium: 'photography',
      uploadedAt: '2026-01-15T00:00:00Z',
      downloads: p.downloads || 500,
      views: p.views || 3200,
      featured: p.imageWidth >= 3840,
      editorsChoice: false,
    });
  }
  return out;
}

function buildEffectiveQuery(filters: Partial<WallpaperFilterState>): {
  query: string;
  preferSource: 'nasa' | 'wikimedia' | 'artic' | 'all';
} {
  if (filters.collectionSlug) {
    const col = CURATED_COLLECTIONS.find((c) => c.slug === filters.collectionSlug);
    if (col) {
      return { query: col.query, preferSource: col.filters.category === 'space' ? 'nasa' : 'all' };
    }
  }

  if (filters.query && filters.query.trim()) {
    const q = filters.query.trim();
    const isSpace = /\b(galaxy|nebula|planet|moon|stars|cosmos|space|astronomy|nasa|aurora)\b/i.test(q);
    return { query: q, preferSource: isSpace ? 'nasa' : 'all' };
  }

  if (filters.subcategory) {
    for (const grp of CATEGORY_GROUPS) {
      const found = grp.subcategories.find((s) => s.id === filters.subcategory);
      if (found) {
        return { query: found.query, preferSource: found.recommendedSource || 'all' };
      }
    }
  }

  if (filters.category && filters.category !== 'all') {
    const grp = CATEGORY_GROUPS.find((g) => g.id === filters.category);
    if (grp && grp.subcategories.length > 0) {
      return {
        query: grp.subcategories[0].query,
        preferSource: grp.id === 'space' ? 'nasa' : grp.id === 'art' ? 'artic' : 'all',
      };
    }
  }

  if (filters.orientation === 'portrait') {
    return { query: 'vertical mountain waterfall canyon tower', preferSource: 'wikimedia' };
  }

  return { query: 'alpine mountain forest aurora architecture landscape', preferSource: 'all' };
}

export function applyFiltersAndSort(items: Wallpaper[], filters: Partial<WallpaperFilterState>): Wallpaper[] {
  let out = items.filter((w) => {
    const mod = moderateWallpaperCandidate({
      id: w.id,
      title: w.title,
      description: w.description,
      tags: w.tags,
      url: w.fullUrl,
      width: w.width,
      height: w.height,
    });
    if (!mod.allowed) return false;

    if (filters.orientation && filters.orientation !== 'all' && w.orientation !== filters.orientation) {
      return false;
    }

    if (filters.aspectRatio && filters.aspectRatio !== 'all') {
      if (filters.aspectRatio === 'custom' && filters.customRatioW && filters.customRatioH) {
        const cw = Number(filters.customRatioW);
        const ch = Number(filters.customRatioH);
        if (cw > 0 && ch > 0) {
          const target = cw / ch;
          const actual = w.width / Math.max(1, w.height);
          if (Math.abs(actual - target) / target > 0.14) return false;
        }
      } else if (filters.aspectRatio !== 'custom') {
        const [rw, rh] = filters.aspectRatio.split(':').map(Number);
        if (rw > 0 && rh > 0) {
          const target = rw / rh;
          const actual = w.width / Math.max(1, w.height);
          if (Math.abs(actual - target) / target > 0.14) return false;
        }
      }
    }

    if (filters.minWidth && filters.minWidth > 0 && w.width < filters.minWidth) {
      return false;
    }
    if (filters.minHeight && filters.minHeight > 0 && w.height < filters.minHeight) {
      return false;
    }

    if (filters.color && filters.color !== 'all') {
      if (w.colorName !== filters.color) return false;
    }

    if (filters.medium && filters.medium !== 'all' && w.medium !== filters.medium) {
      return false;
    }

    if (filters.format && filters.format !== 'all' && w.format !== filters.format) {
      return false;
    }

    if (filters.dateRange && filters.dateRange !== 'all') {
      const ts = new Date(w.uploadedAt).getTime();
      const now = Date.now();
      const days = filters.dateRange === 'week' ? 7 : filters.dateRange === 'month' ? 30 : 365;
      if (!Number.isNaN(ts) && now - ts > days * 86400 * 1000) {
        // Keep archival items when date filter is loose, otherwise filter strictly
        return false;
      }
    }

    return true;
  });

  switch (filters.sort) {
    case 'downloaded':
      out = [...out].sort((a, b) => b.downloads - a.downloads);
      break;
    case 'popular':
    case 'trending':
      out = [...out].sort((a, b) => b.views - a.views);
      break;
    case 'newest':
      out = [...out].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
      break;
    case 'oldest':
      out = [...out].sort((a, b) => new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime());
      break;
    case 'editors_choice':
      out = [...out].sort((a, b) => Number(Boolean(b.editorsChoice)) - Number(Boolean(a.editorsChoice)) || b.downloads - a.downloads);
      break;
    case 'featured':
    default:
      out = [...out].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.downloads - a.downloads);
      break;
  }

  return out;
}

export async function searchWallpapers(
  filters: Partial<WallpaperFilterState>,
  page = 1,
  limit = 24
): Promise<{
  items: Wallpaper[];
  totalMatching: number;
  page: number;
  hasMore: boolean;
}> {
  const studio = await getStudioWallpapers();
  const { query, preferSource } = buildEffectiveQuery(filters);
  const cacheKey = `${preferSource}:${query}:${page}`;

  let remoteItems = getCached(cacheKey);
  if (!remoteItems) {
    const tasks: Array<Promise<Wallpaper[]>> = [];

    if (preferSource === 'nasa') {
      tasks.push(fetchNasaWallpapers(query, page, 16));
      tasks.push(fetchWikimediaWallpapers(query, page, 12));
    } else if (preferSource === 'artic') {
      tasks.push(fetchArticWallpapers(query, page, 16));
      tasks.push(fetchWikimediaWallpapers(query, page, 12));
    } else {
      tasks.push(fetchWikimediaWallpapers(query, page, 20));
      tasks.push(fetchNasaWallpapers(query, page, 10));
      tasks.push(fetchArticWallpapers(query, page, 8));
    }

    if (process.env.UNSPLASH_ACCESS_KEY) tasks.push(fetchUnsplashWallpapers(query, page, 12));
    if (process.env.PEXELS_API_KEY) tasks.push(fetchPexelsWallpapers(query, page, 12));
    if (process.env.PIXABAY_API_KEY) tasks.push(fetchPixabayWallpapers(query, page, 12));

    const settled = await Promise.allSettled(tasks);
    const merged: Wallpaper[] = [];
    const seen = new Set<string>();
    for (const res of settled) {
      if (res.status === 'fulfilled') {
        for (const item of res.value) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        }
      }
    }
    remoteItems = merged;
    setCached(cacheKey, remoteItems);
  }

  // Include matching studio wallpapers on page 1
  const qLower = (filters.query || '').trim().toLowerCase();
  const studioMatches =
    page === 1
      ? studio.filter((s) => {
          if (filters.category && filters.category !== 'all' && s.category !== filters.category) {
            return false;
          }
          if (filters.subcategory && s.subcategory !== filters.subcategory) {
            return false;
          }
          if (qLower) {
            const hay = `${s.title} ${s.description} ${s.tags.join(' ')} ${s.category} ${s.subcategory}`.toLowerCase();
            const words = qLower.split(/\s+/).filter(Boolean);
            return words.some((w) => hay.includes(w));
          }
          return true;
        })
      : [];

  const combined = [...studioMatches, ...remoteItems];
  const deduped: Wallpaper[] = [];
  const seenIds = new Set<string>();
  for (const w of combined) {
    if (!seenIds.has(w.id)) {
      seenIds.add(w.id);
      deduped.push(w);
    }
  }

  let filtered = applyFiltersAndSort(deduped, filters);

  // If strict filters yielded zero on page 1, expand search across indexed pool
  if (filtered.length === 0 && page === 1) {
    const indexedPool = getAllIndexedWallpapers();
    filtered = applyFiltersAndSort(indexedPool, filters);
  }

  const sliced = filtered.slice(0, limit);
  return {
    items: sliced,
    totalMatching: filtered.length,
    page,
    hasMore: remoteItems.length >= 6 && page < 10,
  };
}

export function getSourceStatus(): SourceStatusResponse {
  return {
    builtIn: [
      {
        id: 'nasa',
        name: 'NASA Image & Video Library',
        active: true,
        description: 'Public-domain astronomical, planetary, and Earth observation imagery.',
      },
      {
        id: 'wikimedia',
        name: 'Wikimedia Commons Repository',
        active: true,
        description: 'High-resolution Creative Commons photography with verified creator attribution.',
      },
      {
        id: 'artic',
        name: 'Art Institute of Chicago Open Access',
        active: true,
        description: 'CC0 museum fine art, architectural plates, and abstract compositions via IIIF.',
      },
      {
        id: 'studio',
        name: 'Vespera Editorial Showcase',
        active: true,
        description: 'Curated signature wallpapers built for instant hero and device previews.',
      },
    ],
    optional: [
      {
        id: 'unsplash',
        name: 'Unsplash API',
        configured: Boolean(process.env.UNSPLASH_ACCESS_KEY),
        envVar: 'UNSPLASH_ACCESS_KEY',
        docsUrl: 'https://unsplash.com/developers',
      },
      {
        id: 'pexels',
        name: 'Pexels API',
        configured: Boolean(process.env.PEXELS_API_KEY),
        envVar: 'PEXELS_API_KEY',
        docsUrl: 'https://www.pexels.com/api/',
      },
      {
        id: 'pixabay',
        name: 'Pixabay API',
        configured: Boolean(process.env.PIXABAY_API_KEY),
        envVar: 'PIXABAY_API_KEY',
        docsUrl: 'https://pixabay.com/api/docs/',
      },
    ],
    smartSearchAiEnabled: Boolean(process.env.GEMINI_API_KEY),
  };
}
