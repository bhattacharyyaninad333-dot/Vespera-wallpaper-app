import { GoogleGenAI } from '@google/genai';
import type { Orientation, WallpaperMedium } from '../src/types/wallpaper.ts';

export interface ParsedSmartQuery {
  cleanQuery: string;
  orientation?: Orientation;
  aspectRatio?: string;
  minWidth?: number;
  minHeight?: number;
  color?: string;
  medium?: WallpaperMedium;
  detectedHints: string[];
}

const COLOR_KEYWORDS: Record<string, string> = {
  black: 'obsidian',
  amoled: 'obsidian',
  oled: 'obsidian',
  dark: 'obsidian',
  obsidian: 'obsidian',
  charcoal: 'slate',
  grey: 'slate',
  gray: 'slate',
  blue: 'cobalt',
  cobalt: 'cobalt',
  azure: 'cobalt',
  indigo: 'cobalt',
  teal: 'teal',
  cyan: 'teal',
  emerald: 'emerald',
  green: 'emerald',
  forest: 'emerald',
  amber: 'amber',
  gold: 'amber',
  golden: 'amber',
  orange: 'amber',
  sunset: 'amber',
  red: 'crimson',
  crimson: 'crimson',
  scarlet: 'crimson',
  purple: 'violet',
  violet: 'violet',
  lavender: 'violet',
  white: 'sand',
  sand: 'sand',
  beige: 'sand',
};

const STOP_WORDS = new Set([
  'wallpaper', 'wallpapers', 'background', 'backgrounds', 'image', 'images',
  'photo', 'photos', 'picture', 'pictures', 'for', 'with', 'in', 'on', 'the',
  'a', 'an', 'of', 'and', 'to', 'my', 'setup', 'screen', 'display',
  'desktop', 'laptop', 'monitor', 'pc', 'phone', 'mobile', 'smartphone',
  'tablet', 'ipad', 'iphone', '4k', '8k', '5k', 'hd', 'fhd', 'qhd', 'uhd',
  'ultrawide', 'dual', 'vertical', 'horizontal', 'portrait', 'landscape', 'square',
]);

export function parseSmartQueryDeterministic(raw: string): ParsedSmartQuery {
  const text = (raw || '').trim();
  const lower = text.toLowerCase();
  const detectedHints: string[] = [];

  let orientation: Orientation | undefined;
  let aspectRatio: string | undefined;
  let minWidth: number | undefined;
  let minHeight: number | undefined;
  let color: string | undefined;
  let medium: WallpaperMedium | undefined;

  if (/\b8k\b/.test(lower)) {
    minWidth = 7680;
    minHeight = 4320;
    detectedHints.push('8K UHD');
  } else if (/\b5k\b/.test(lower)) {
    minWidth = 5120;
    minHeight = 2880;
    detectedHints.push('5K');
  } else if (/\b4k\b|\buhd\b/.test(lower)) {
    minWidth = 3840;
    minHeight = 2160;
    detectedHints.push('4K UHD');
  } else if (/\bqhd\b|\b2k\b|\b1440p\b/.test(lower)) {
    minWidth = 2560;
    minHeight = 1440;
    detectedHints.push('QHD 1440p');
  }

  if (/\b(dual monitor|32:9)\b/.test(lower)) {
    orientation = 'landscape';
    aspectRatio = '32:9';
    detectedHints.push('32:9 Dual Monitor');
  } else if (/\b(ultrawide|21:9)\b/.test(lower)) {
    orientation = 'landscape';
    aspectRatio = '21:9';
    detectedHints.push('21:9 Ultrawide');
  } else if (/\b(phone|mobile|smartphone|iphone|vertical|portrait|lockscreen)\b/.test(lower)) {
    orientation = 'portrait';
    detectedHints.push('Portrait / Mobile');
  } else if (/\b(desktop|laptop|monitor|pc|widescreen|landscape|horizontal)\b/.test(lower)) {
    orientation = 'landscape';
    detectedHints.push('Landscape / Desktop');
  } else if (/\bsquare\b/.test(lower)) {
    orientation = 'square';
    aspectRatio = '1:1';
    detectedHints.push('Square 1:1');
  }

  const tokens = lower.split(/[^a-z0-9:]+/).filter(Boolean);
  for (const tok of tokens) {
    if (!color && COLOR_KEYWORDS[tok]) {
      color = COLOR_KEYWORDS[tok];
      detectedHints.push(`Color: ${color}`);
    }
  }

  if (/\b(abstract|illustration|digital art|3d|fractal|geometric|gradient)\b/.test(lower)) {
    medium = 'artwork';
    detectedHints.push('Artwork / Digital');
  } else if (/\b(photography|photograph|photo|camera|documentary|cinematic)\b/.test(lower)) {
    medium = 'photography';
    detectedHints.push('Photography');
  }

  const cleanTokens = tokens.filter((t) => !STOP_WORDS.has(t));
  const cleanQuery = cleanTokens.join(' ') || text;

  return {
    cleanQuery,
    orientation,
    aspectRatio,
    minWidth,
    minHeight,
    color,
    medium,
    detectedHints,
  };
}

export async function parseSmartQuery(raw: string): Promise<ParsedSmartQuery> {
  const base = parseSmartQueryDeterministic(raw);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || raw.trim().split(/\s+/).length < 4) {
    return base;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);

    const response = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Extract concise visual search keywords (max 4 non-human landscape/art/nature/space/tech/vehicle keywords, never include people/women/girls) from this wallpaper request: "${raw}". Return ONLY the space-separated keywords.`,
      }),
      new Promise<null>((_, reject) => {
        controller.signal.addEventListener('abort', () => reject(new Error('timeout')));
      }),
    ]);

    clearTimeout(timeout);
    if (response && 'text' in response && typeof response.text === 'string') {
      const refined = response.text.replace(/[^a-zA-Z0-9\s-]/g, ' ').trim();
      if (refined && refined.length >= 2 && refined.length <= 80) {
        return {
          ...base,
          cleanQuery: refined,
        };
      }
    }
  } catch {
    // Graceful fallback to deterministic parser
  }

  return base;
}
