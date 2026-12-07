import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import type { WallpaperFilterState } from './src/types/wallpaper.ts';
import { processWallpaperDownload, validateSourceUrl } from './server/download.ts';
import { sanitizeSearchQuery, suppressWallpaperId } from './server/moderation.ts';
import { parseSmartQuery } from './server/smartSearch.ts';
import {
  getAllIndexedWallpapers,
  getSourceStatus,
  getStudioWallpapers,
  getWallpaperById,
  searchWallpapers,
} from './server/sources.ts';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/sources', (_req, res) => {
    res.json(getSourceStatus());
  });

  app.get('/api/home', async (_req, res) => {
    try {
      const [studio, natureRes, spaceRes, archRes, autoRes] = await Promise.all([
        getStudioWallpapers(),
        searchWallpapers({ category: 'nature', sort: 'popular' }, 1, 12),
        searchWallpapers({ category: 'space', sort: 'editors_choice' }, 1, 10),
        searchWallpapers({ category: 'architecture', sort: 'newest' }, 1, 10),
        searchWallpapers({ category: 'automotive', sort: 'downloaded' }, 1, 8),
      ]);

      // Deterministic daily rotation based on UTC day
      const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 24)) % studio.length;
      const wallpaperOfTheDay = studio[dayIndex] || studio[0];

      const pool = [
        ...studio,
        ...natureRes.items,
        ...spaceRes.items,
        ...archRes.items,
        ...autoRes.items,
      ];

      const uniqueMap = new Map<string, (typeof pool)[number]>();
      for (const item of pool) {
        if (!uniqueMap.has(item.id)) uniqueMap.set(item.id, item);
      }
      const unique = Array.from(uniqueMap.values());

      res.json({
        wallpaperOfTheDay,
        featured: studio,
        trending: [...unique].sort((a, b) => b.views - a.views).slice(0, 10),
        recentlyAdded: [...unique].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()).slice(0, 10),
        mostDownloaded: [...unique].sort((a, b) => b.downloads - a.downloads).slice(0, 10),
        editorsChoice: unique.filter((w) => w.editorsChoice).slice(0, 10),
        popularThisWeek: [...unique].sort((a, b) => (b.views + b.downloads * 2) - (a.views + a.downloads * 2)).slice(0, 10),
        recommended: unique.slice(0, 12),
      });
    } catch (err) {
      console.error('Failed to build home feed:', err);
      const studio = await getStudioWallpapers();
      res.json({
        wallpaperOfTheDay: studio[0],
        featured: studio,
        trending: studio,
        recentlyAdded: studio,
        mostDownloaded: studio,
        editorsChoice: studio,
        popularThisWeek: studio,
        recommended: studio,
      });
    }
  });

  app.get('/api/wallpapers', async (req, res) => {
    try {
      const rawQuery = typeof req.query.q === 'string' ? req.query.q : '';
      const querySafety = sanitizeSearchQuery(rawQuery);
      if (!querySafety.safe) {
        return res.json({
          items: [],
          totalMatching: 0,
          page: 1,
          hasMore: false,
          parsedHints: [],
          blockedReason: querySafety.blockedReason,
        });
      }

      const useSmart = req.query.smart === 'true' && querySafety.sanitized.length > 0;
      const smartParsed = useSmart ? await parseSmartQuery(querySafety.sanitized) : null;

      const filters: Partial<WallpaperFilterState> = {
        query: smartParsed ? smartParsed.cleanQuery : querySafety.sanitized,
        category: typeof req.query.category === 'string' ? req.query.category : 'all',
        subcategory: typeof req.query.subcategory === 'string' ? req.query.subcategory : '',
        orientation:
          typeof req.query.orientation === 'string' && req.query.orientation !== 'all'
            ? (req.query.orientation as WallpaperFilterState['orientation'])
            : smartParsed?.orientation || 'all',
        aspectRatio:
          typeof req.query.aspectRatio === 'string' && req.query.aspectRatio !== 'all'
            ? req.query.aspectRatio
            : smartParsed?.aspectRatio || 'all',
        customRatioW: typeof req.query.customRatioW === 'string' ? req.query.customRatioW : '',
        customRatioH: typeof req.query.customRatioH === 'string' ? req.query.customRatioH : '',
        minWidth:
          Number(req.query.minWidth) > 0
            ? Number(req.query.minWidth)
            : smartParsed?.minWidth || 0,
        minHeight:
          Number(req.query.minHeight) > 0
            ? Number(req.query.minHeight)
            : smartParsed?.minHeight || 0,
        color:
          typeof req.query.color === 'string' && req.query.color !== 'all'
            ? req.query.color
            : smartParsed?.color || 'all',
        medium:
          typeof req.query.medium === 'string' && req.query.medium !== 'all'
            ? (req.query.medium as WallpaperFilterState['medium'])
            : smartParsed?.medium || 'all',
        format:
          typeof req.query.format === 'string' && req.query.format !== 'all'
            ? (req.query.format as WallpaperFilterState['format'])
            : 'all',
        dateRange:
          typeof req.query.dateRange === 'string'
            ? (req.query.dateRange as WallpaperFilterState['dateRange'])
            : 'all',
        sort:
          typeof req.query.sort === 'string'
            ? (req.query.sort as WallpaperFilterState['sort'])
            : 'featured',
        collectionSlug: typeof req.query.collectionSlug === 'string' ? req.query.collectionSlug : undefined,
      };

      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(40, Math.max(6, Number(req.query.limit) || 24));

      const result = await searchWallpapers(filters, page, limit);
      res.json({
        ...result,
        parsedHints: smartParsed?.detectedHints || [],
      });
    } catch (err) {
      console.error('Wallpaper search error:', err);
      res.status(500).json({ error: 'Unable to query wallpaper repositories right now.' });
    }
  });

  app.get('/api/wallpapers/random', async (req, res) => {
    try {
      const filters: Partial<WallpaperFilterState> = {
        category: typeof req.query.category === 'string' ? req.query.category : 'all',
        orientation:
          typeof req.query.orientation === 'string'
            ? (req.query.orientation as WallpaperFilterState['orientation'])
            : 'all',
        color: typeof req.query.color === 'string' ? req.query.color : 'all',
        minWidth: Number(req.query.minWidth) || 0,
        minHeight: Number(req.query.minHeight) || 0,
      };

      const result = await searchWallpapers(filters, Math.floor(Math.random() * 3) + 1, 24);
      const pool = result.items.length > 0 ? result.items : await getStudioWallpapers();
      const picked = pool[Math.floor(Math.random() * pool.length)];
      res.json({ wallpaper: picked });
    } catch (err) {
      console.error('Random wallpaper error:', err);
      const studio = await getStudioWallpapers();
      res.json({ wallpaper: studio[0] });
    }
  });

  app.get('/api/wallpapers/:id/similar', async (req, res) => {
    try {
      const id = req.params.id;
      const target = getWallpaperById(id);
      const all = getAllIndexedWallpapers();
      if (!target) {
        const fallback = await searchWallpapers({ sort: 'featured' }, 1, 8);
        return res.json({ items: fallback.items.slice(0, 8) });
      }

      const scored = all
        .filter((w) => w.id !== target.id)
        .map((w) => {
          let score = 0;
          if (w.category === target.category) score += 5;
          if (w.subcategory === target.subcategory) score += 3;
          if (w.colorName === target.colorName) score += 3;
          if (w.orientation === target.orientation) score += 2;
          const tagOverlap = w.tags.filter((t) => target.tags.includes(t)).length;
          score += tagOverlap * 2;
          return { w, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
        .map((s) => s.w);

      res.json({ items: scored });
    } catch (err) {
      console.error('Similar wallpaper error:', err);
      res.json({ items: [] });
    }
  });

  app.post('/api/download/estimate', async (req, res) => {
    try {
      const { sourceUrl, width, height, fitMode, format } = req.body || {};
      const urlCheck = validateSourceUrl(sourceUrl);
      if (!urlCheck.valid) {
        return res.status(400).json({ error: 'Invalid or unverified image source URL.' });
      }

      const result = await processWallpaperDownload({
        sourceUrl,
        targetWidth: Number(width) || undefined,
        targetHeight: Number(height) || undefined,
        fitMode: fitMode === 'cover' || fitMode === 'contain' ? fitMode : 'original',
        format: format === 'jpeg' || format === 'png' || format === 'webp' ? format : 'original',
      });

      res.json(result.estimate);
    } catch (err) {
      console.error('Estimate error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to estimate file size.' });
    }
  });

  app.get('/api/download', async (req, res) => {
    try {
      const sourceUrl = typeof req.query.url === 'string' ? req.query.url : '';
      const title = typeof req.query.title === 'string' ? req.query.title : 'vespera-wallpaper';
      const width = Number(req.query.width) || undefined;
      const height = Number(req.query.height) || undefined;
      const fitMode =
        req.query.fit === 'cover' || req.query.fit === 'contain' ? req.query.fit : 'original';
      const format =
        req.query.format === 'jpeg' || req.query.format === 'png' || req.query.format === 'webp'
          ? req.query.format
          : 'original';

      const urlCheck = validateSourceUrl(sourceUrl);
      if (!urlCheck.valid) {
        return res.status(400).json({ error: 'Invalid or unverified image source URL.' });
      }

      const processed = await processWallpaperDownload({
        sourceUrl,
        targetWidth: width,
        targetHeight: height,
        fitMode,
        format,
      });

      const safeSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 50) || 'vespera-wallpaper';
      const filename = `${safeSlug}-${processed.estimate.outputWidth}x${processed.estimate.outputHeight}.${processed.ext}`;

      res.setHeader('Content-Type', processed.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(processed.buffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.send(processed.buffer);
    } catch (err) {
      console.error('Download error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Download failed.' });
    }
  });

  app.post('/api/reports', (req, res) => {
    const { wallpaperId } = req.body || {};
    if (typeof wallpaperId === 'string' && wallpaperId.trim()) {
      suppressWallpaperId(wallpaperId);
    }
    res.json({ ok: true });
  });

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vespera server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server boot failed:', err);
  process.exit(1);
});
