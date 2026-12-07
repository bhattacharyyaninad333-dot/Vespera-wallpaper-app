/**
 * Conservative Content Moderation Engine
 * Strictly excludes sexually explicit content, nudity, suggestive imagery,
 * violence/gore, hate symbols, and photographs featuring girls or women.
 */

const BLOCKED_EXPLICIT_TERMS = [
  'nsfw', 'nude', 'nudity', 'naked', 'topless', 'lingerie', 'bikini', 'swimsuit',
  'underwear', 'bra', 'panties', 'erotic', 'sensual', 'seductive', 'boudoir',
  'porn', 'xxx', 'sex', 'sexual', 'fetish', 'stripper', 'pinup', 'pin-up',
  'playboy', 'provocative', 'cleavage', 'glamour model', 'intimate', 'adult only',
  'explicit', 'burlesque', 'corset', 'stockings',
];

const BLOCKED_VIOLENCE_HATE_TERMS = [
  'gore', 'bloodshed', 'corpse', 'cadaver', 'execution', 'torture', 'massacre',
  'swastika', 'nazi', 'kkk', 'hate symbol', 'extremist', 'terrorist', 'self-harm',
  'suicide', 'murder', 'beheading', 'graphic violence', 'war crime', 'mutilation',
];

const BLOCKED_FEMALE_AND_HUMAN_PORTRAIT_TERMS = [
  'woman', 'women', 'girl', 'girls', 'female', 'lady', 'ladies', 'feminine',
  'actress', 'bride', 'brides', 'princess', 'queen', 'goddess', 'ballerina',
  'mother', 'daughter', 'sister', 'aunt', 'wife', 'girlfriend', 'maid',
  'waitress', 'hostess', 'cheerleader', 'schoolgirl', 'beauty queen', 'pageant',
  'fashion model', 'runway model', 'portrait of a', 'young woman', 'young girl',
  'blonde', 'brunette', 'redhead', 'bikini', 'selfie', 'boudoir', 'maternity',
  'pregnant', 'geisha', 'dancer', 'actresses', 'housewife', 'widow', 'nun',
  'venus', 'nymph', 'mermaid', 'madonna',
];

// Non-human exceptions where words like "queen" or "lady" appear harmlessly
const SAFE_NON_HUMAN_PHRASES = [
  'queen bee',
  'queen anne',
  'ladybug',
  'ladybird',
  'aurora borealis',
  'milky way',
];

const NON_IMAGE_EXTENSIONS = ['.svg', '.pdf', '.djvu', '.ogv', '.webm', '.mp4', '.ogg', '.tif', '.tiff'];

// In-memory store for reported wallpaper IDs so reported items vanish immediately
const suppressedWallpaperIds = new Set<string>();

export function suppressWallpaperId(id: string): void {
  if (id && typeof id === 'string') {
    suppressedWallpaperIds.add(id.trim());
  }
}

export function isWallpaperSuppressed(id: string): boolean {
  return suppressedWallpaperIds.has(id);
}

export function sanitizeSearchQuery(rawQuery: string): { safe: boolean; sanitized: string; blockedReason?: string } {
  const lower = (rawQuery || '').toLowerCase().trim();
  if (!lower) {
    return { safe: true, sanitized: '' };
  }

  for (const term of [...BLOCKED_EXPLICIT_TERMS, ...BLOCKED_VIOLENCE_HATE_TERMS, ...BLOCKED_FEMALE_AND_HUMAN_PORTRAIT_TERMS]) {
    const regex = new RegExp(`\\b${escapeRegex(term)}\\b`, 'i');
    if (regex.test(lower)) {
      return {
        safe: false,
        sanitized: '',
        blockedReason: 'Search query contains restricted terms under Vespera content safety guidelines.',
      };
    }
  }

  return { safe: true, sanitized: rawQuery.trim() };
}

export interface ModerationCandidate {
  id: string;
  title?: string;
  description?: string;
  tags?: string[];
  url?: string;
  mime?: string;
  width?: number;
  height?: number;
}

export function moderateWallpaperCandidate(candidate: ModerationCandidate): { allowed: boolean; reason?: string } {
  if (!candidate.id || isWallpaperSuppressed(candidate.id)) {
    return { allowed: false, reason: 'suppressed' };
  }

  if (candidate.width && candidate.height) {
    if (candidate.width < 720 || candidate.height < 540) {
      return { allowed: false, reason: 'resolution_too_low' };
    }
  }

  const lowerUrl = (candidate.url || '').toLowerCase();
  if (NON_IMAGE_EXTENSIONS.some((ext) => lowerUrl.endsWith(ext) || lowerUrl.includes(`${ext}?`))) {
    return { allowed: false, reason: 'unsupported_format' };
  }

  if (candidate.mime) {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(candidate.mime.toLowerCase())) {
      return { allowed: false, reason: 'unsupported_mime' };
    }
  }

  let combinedText = [
    candidate.title || '',
    candidate.description || '',
    ...(candidate.tags || []),
  ]
    .join(' ')
    .toLowerCase()
    .replace(/<[^>]*>/g, ' ');

  // Remove known safe biological/astronomical compound phrases before checking
  for (const safePhrase of SAFE_NON_HUMAN_PHRASES) {
    combinedText = combinedText.replace(new RegExp(escapeRegex(safePhrase), 'gi'), ' ');
  }

  for (const term of BLOCKED_EXPLICIT_TERMS) {
    if (new RegExp(`\\b${escapeRegex(term)}\\b`, 'i').test(combinedText)) {
      return { allowed: false, reason: `explicit_filter:${term}` };
    }
  }

  for (const term of BLOCKED_VIOLENCE_HATE_TERMS) {
    if (new RegExp(`\\b${escapeRegex(term)}\\b`, 'i').test(combinedText)) {
      return { allowed: false, reason: `safety_filter:${term}` };
    }
  }

  for (const term of BLOCKED_FEMALE_AND_HUMAN_PORTRAIT_TERMS) {
    if (new RegExp(`\\b${escapeRegex(term)}\\b`, 'i').test(combinedText)) {
      return { allowed: false, reason: `subject_filter:${term}` };
    }
  }

  return { allowed: true };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
