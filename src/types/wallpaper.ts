export type Orientation = 'landscape' | 'portrait' | 'square';

export type WallpaperMedium = 'photography' | 'artwork' | 'all';

export type SortOption =
  | 'popular'
  | 'downloaded'
  | 'newest'
  | 'oldest'
  | 'featured'
  | 'trending'
  | 'editors_choice';

export type DeviceType =
  | 'desktop'
  | 'laptop'
  | 'smartphone'
  | 'tablet'
  | 'ultrawide'
  | 'dual';

export interface Wallpaper {
  id: string;
  title: string;
  description: string;
  thumbUrl: string;
  fullUrl: string;
  width: number;
  height: number;
  aspectRatio: string;
  orientation: Orientation;
  fileSizeBytes: number;
  format: string;
  category: string;
  subcategory: string;
  tags: string[];
  photographer: string;
  source: 'Vespera Studio' | 'NASA Archive' | 'Wikimedia Commons' | 'Art Institute of Chicago' | 'Unsplash' | 'Pexels' | 'Pixabay';
  sourceUrl: string;
  license: string;
  dominantColor: string;
  colorName: string;
  medium: 'photography' | 'artwork';
  uploadedAt: string;
  downloads: number;
  views: number;
  featured?: boolean;
  editorsChoice?: boolean;
}

export interface WallpaperFilterState {
  query: string;
  category: string;
  subcategory: string;
  orientation: 'all' | Orientation;
  aspectRatio: string; // 'all', '16:9', '9:16', '21:9', etc., or 'custom'
  customRatioW: string;
  customRatioH: string;
  resolutionPreset: string; // 'all', 'hd', 'fhd', 'qhd', '4k', '5k', '8k', 'custom'
  minWidth: number;
  minHeight: number;
  color: string; // hex or color key or 'all'
  medium: WallpaperMedium;
  format: 'all' | 'jpeg' | 'png' | 'webp';
  dateRange: 'all' | 'week' | 'month' | 'year';
  sort: SortOption;
  collectionSlug?: string;
}

export interface CategorySubItem {
  id: string;
  name: string;
  query: string;
  recommendedSource?: 'nasa' | 'wikimedia' | 'artic' | 'all';
}

export interface CategoryGroup {
  id: string;
  name: string;
  description: string;
  subcategories: CategorySubItem[];
}

export interface CuratedCollection {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  coverUrl: string;
  query: string;
  filters: Partial<WallpaperFilterState>;
  estimatedCount: string;
}

export interface ResolutionPreset {
  id: string;
  label: string;
  deviceGroup: 'PC & Laptop' | 'Smartphones' | 'Tablets';
  width: number;
  height: number;
  aspectLabel: string;
}

export interface DownloadEstimateResponse {
  canSupportExact: boolean;
  isNativeMatch: boolean;
  wouldUpscale: boolean;
  outputWidth: number;
  outputHeight: number;
  originalWidth: number;
  originalHeight: number;
  estimatedBytes: number;
  format: string;
  fitMode: 'original' | 'contain' | 'cover';
  reason?: string;
  closestSuggestions: Array<{ label: string; width: number; height: number }>;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  preferredDevice: DeviceType;
  preferredResolution: string;
  theme: 'dark' | 'light';
}

export interface UserCollection {
  id: string;
  userId: string;
  name: string;
  description: string;
  coverUrl: string;
  itemCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HistoryEntry {
  id: string;
  userId: string;
  entryType: 'view' | 'download';
  wallpaperId: string;
  title: string;
  thumbUrl: string;
  width: number;
  height: number;
  requestedResolution: string;
  format: string;
  category: string;
  createdAt?: unknown;
}

export interface SourceStatusResponse {
  builtIn: Array<{ id: string; name: string; active: boolean; description: string }>;
  optional: Array<{ id: string; name: string; configured: boolean; envVar: string; docsUrl: string }>;
  smartSearchAiEnabled: boolean;
}
