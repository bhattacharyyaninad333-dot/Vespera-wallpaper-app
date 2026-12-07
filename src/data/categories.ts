import type { CategoryGroup, CuratedCollection, DeviceType, ResolutionPreset } from '../types/wallpaper.ts';

export const CATEGORY_GROUPS: CategoryGroup[] = [
  {
    id: 'nature',
    name: 'Nature & Landscapes',
    description: 'Alpine peaks, coastal cliffs, mist-covered forests, and atmospheric weather.',
    subcategories: [
      { id: 'mountains', name: 'Mountains', query: 'mountain peak alpine landscape', recommendedSource: 'wikimedia' },
      { id: 'forests', name: 'Forests', query: 'forest pine mist trees landscape', recommendedSource: 'wikimedia' },
      { id: 'rivers', name: 'Rivers', query: 'river valley canyon water landscape', recommendedSource: 'wikimedia' },
      { id: 'waterfalls', name: 'Waterfalls', query: 'waterfall cascade nature landscape', recommendedSource: 'wikimedia' },
      { id: 'oceans', name: 'Oceans and Beaches', query: 'ocean waves coastline cliffs beach', recommendedSource: 'wikimedia' },
      { id: 'lakes', name: 'Lakes', query: 'alpine lake reflection mountains', recommendedSource: 'wikimedia' },
      { id: 'deserts', name: 'Deserts', query: 'sand dunes desert canyon landscape', recommendedSource: 'wikimedia' },
      { id: 'snow', name: 'Snow Landscapes', query: 'snow winter glacier peak landscape', recommendedSource: 'wikimedia' },
      { id: 'sunsets', name: 'Sunsets and Sunrises', query: 'golden hour sunrise sunset horizon landscape', recommendedSource: 'wikimedia' },
      { id: 'rainy', name: 'Rainy Landscapes', query: 'storm clouds rain mist mountain valley', recommendedSource: 'wikimedia' },
      { id: 'night-skies', name: 'Night Skies', query: 'milky way stars night sky landscape', recommendedSource: 'nasa' },
      { id: 'aurora', name: 'Aurora Borealis', query: 'aurora borealis northern lights sky', recommendedSource: 'nasa' },
    ],
  },
  {
    id: 'space',
    name: 'Space & Astronomy',
    description: 'Deep-field observatory captures, planetary surfaces, and orbital vistas.',
    subcategories: [
      { id: 'galaxies', name: 'Galaxies', query: 'spiral galaxy hubble james webb', recommendedSource: 'nasa' },
      { id: 'nebulae', name: 'Nebulae', query: 'nebula pillars carina orion space', recommendedSource: 'nasa' },
      { id: 'planets', name: 'Planets', query: 'saturn jupiter mars planet space', recommendedSource: 'nasa' },
      { id: 'earth-space', name: 'Earth from Space', query: 'earth from orbit iss horizon', recommendedSource: 'nasa' },
      { id: 'moon', name: 'Moon', query: 'lunar surface moon craters telescope', recommendedSource: 'nasa' },
      { id: 'stars', name: 'Stars', query: 'star cluster supernova deep space', recommendedSource: 'nasa' },
      { id: 'deep-space', name: 'Deep Space', query: 'deep field cosmic dust observatory', recommendedSource: 'nasa' },
      { id: 'astro-photo', name: 'Astronomical Photography', query: 'observatory astrophotography cosmos', recommendedSource: 'nasa' },
    ],
  },
  {
    id: 'architecture',
    name: 'Architecture & Places',
    description: 'Contemporary brutalism, historic monuments, skylines, and interior geometry.',
    subcategories: [
      { id: 'modern-arch', name: 'Modern Architecture', query: 'modern concrete glass architecture facade', recommendedSource: 'wikimedia' },
      { id: 'historic-arch', name: 'Historical Architecture', query: 'cathedral historic stone architecture', recommendedSource: 'wikimedia' },
      { id: 'cities', name: 'Cities', query: 'city skyline urban aerial architecture', recommendedSource: 'wikimedia' },
      { id: 'night-cities', name: 'Night Cities', query: 'city skyline night lights reflection', recommendedSource: 'wikimedia' },
      { id: 'streets', name: 'Streets', query: 'empty architectural street alley night', recommendedSource: 'wikimedia' },
      { id: 'bridges', name: 'Bridges', query: 'suspension bridge fog architecture', recommendedSource: 'wikimedia' },
      { id: 'landmarks', name: 'Famous Landmarks', query: 'famous monument landmark landscape', recommendedSource: 'wikimedia' },
      { id: 'interiors', name: 'Interior Design', query: 'minimalist architectural interior museum hall', recommendedSource: 'wikimedia' },
    ],
  },
  {
    id: 'technology',
    name: 'Technology',
    description: 'Silicon architecture, circuit boards, workstations, and precision hardware.',
    subcategories: [
      { id: 'computers', name: 'Computers', query: 'workstation computer hardware minimal', recommendedSource: 'wikimedia' },
      { id: 'gaming-setups', name: 'Gaming Setups', query: 'desk monitor keyboard hardware dark', recommendedSource: 'wikimedia' },
      { id: 'pc-builds', name: 'PC Builds', query: 'computer hardware case cooling system', recommendedSource: 'wikimedia' },
      { id: 'motherboards', name: 'Motherboards', query: 'printed circuit board motherboard macro', recommendedSource: 'wikimedia' },
      { id: 'processors', name: 'Processors', query: 'microchip silicon wafer processor macro', recommendedSource: 'wikimedia' },
      { id: 'gpus', name: 'Graphics Cards', query: 'graphics card heatsink hardware technology', recommendedSource: 'wikimedia' },
      { id: 'tech-abstract', name: 'Technology Abstracts', query: 'geometric fiber optic light waves dark', recommendedSource: 'wikimedia' },
      { id: 'digital-art', name: 'Digital Art', query: 'abstract geometric digital composition', recommendedSource: 'artic' },
    ],
  },
  {
    id: 'automotive',
    name: 'Automotive',
    description: 'Track machinery, classic coachwork, motorcycles, and studio profiles.',
    subcategories: [
      { id: 'supercars', name: 'Supercars', query: 'supercar sports car coupe', recommendedSource: 'wikimedia' },
      { id: 'sports-cars', name: 'Sports Cars', query: 'sports car gt raceway automotive', recommendedSource: 'wikimedia' },
      { id: 'luxury-cars', name: 'Luxury Cars', query: 'luxury grand tourer automobile', recommendedSource: 'wikimedia' },
      { id: 'classic-cars', name: 'Classic Cars', query: 'vintage classic automobile car museum', recommendedSource: 'wikimedia' },
      { id: 'motorcycles', name: 'Motorcycles', query: 'motorcycle sportbike cafe racer', recommendedSource: 'wikimedia' },
      { id: 'racing', name: 'Racing', query: 'formula motorsport race car track', recommendedSource: 'wikimedia' },
      { id: 'auto-photo', name: 'Automotive Photography', query: 'car studio automotive detail headlight', recommendedSource: 'wikimedia' },
    ],
  },
  {
    id: 'wildlife',
    name: 'Animals & Wildlife',
    description: 'Avian flight, apex predators, oceanic creatures, and macro entomology.',
    subcategories: [
      { id: 'birds', name: 'Birds', query: 'eagle owl hawk bird wildlife', recommendedSource: 'wikimedia' },
      { id: 'wild-animals', name: 'Wild Animals', query: 'deer elk wolf fox wildlife nature', recommendedSource: 'wikimedia' },
      { id: 'big-cats', name: 'Big Cats', query: 'lion tiger leopard snow leopard wildlife', recommendedSource: 'wikimedia' },
      { id: 'marine-life', name: 'Marine Life', query: 'whale dolphin coral reef sea turtle', recommendedSource: 'wikimedia' },
      { id: 'insects', name: 'Insects', query: 'butterfly dragonfly beetle macro', recommendedSource: 'wikimedia' },
      { id: 'macro-wildlife', name: 'Macro Wildlife Photography', query: 'macro wildlife feather scales insect', recommendedSource: 'wikimedia' },
    ],
  },
  {
    id: 'art',
    name: 'Art & Design',
    description: 'Museum masterworks, geometric studies, fractals, and chromatic minimalism.',
    subcategories: [
      { id: 'minimalism', name: 'Minimalism', query: 'minimalist monochrome architecture composition', recommendedSource: 'artic' },
      { id: 'abstract-art', name: 'Abstract Art', query: 'abstract painting geometric color field', recommendedSource: 'artic' },
      { id: 'geometric', name: 'Geometric Designs', query: 'geometric bauhaus pattern architecture', recommendedSource: 'artic' },
      { id: 'illustrations', name: 'Digital Illustrations', query: 'landscape woodblock print illustration art', recommendedSource: 'artic' },
      { id: '3d-art', name: '3D Art', query: 'sculptural geometry light shadow architecture', recommendedSource: 'wikimedia' },
      { id: 'fractal-art', name: 'Fractal Art', query: 'mandelbrot fractal mathematical pattern', recommendedSource: 'wikimedia' },
      { id: 'gradients', name: 'Color Gradients', query: 'twilight sky gradient minimalist horizon', recommendedSource: 'wikimedia' },
      { id: 'patterns', name: 'Minimalist Patterns', query: 'minimalist architectural tile texture pattern', recommendedSource: 'wikimedia' },
    ],
  },
  {
    id: 'other',
    name: 'Curated Aesthetics',
    description: 'OLED blacks, cinematic film frames, monochrome studies, and scenic worlds.',
    subcategories: [
      { id: 'minimalist-wallpapers', name: 'Minimalist Wallpapers', query: 'minimalist solitary landscape horizon', recommendedSource: 'wikimedia' },
      { id: 'dark-wallpapers', name: 'Dark Wallpapers', query: 'dark moody mountain night silhouette', recommendedSource: 'wikimedia' },
      { id: 'amoled-wallpapers', name: 'AMOLED Wallpapers', query: 'deep space black nebula starfield', recommendedSource: 'nasa' },
      { id: 'cinematic', name: 'Cinematic Photography', query: 'dramatic fog valley cinema landscape', recommendedSource: 'wikimedia' },
      { id: 'vintage', name: 'Vintage Photography', query: 'historic monochrome landscape film photography', recommendedSource: 'wikimedia' },
      { id: 'black-and-white', name: 'Black and White', query: 'black and white monochrome mountain architecture', recommendedSource: 'wikimedia' },
      { id: 'textures', name: 'Textures', query: 'basalt rock ice water surface texture', recommendedSource: 'wikimedia' },
      { id: 'fantasy-env', name: 'Fantasy Environments', query: 'misty mountain castle dramatic sky landscape', recommendedSource: 'artic' },
      { id: 'anime-env', name: 'Anime Environments', query: 'japanese mountain temple autumn scenery landscape', recommendedSource: 'artic' },
      { id: 'arch-photo', name: 'Architecture Photography', query: 'brutalist concrete facade museum architecture', recommendedSource: 'wikimedia' },
    ],
  },
];

export const ALL_SUBCATEGORIES = CATEGORY_GROUPS.flatMap((group) =>
  group.subcategories.map((sub) => ({
    ...sub,
    groupId: group.id,
    groupName: group.name,
  }))
);

export const ORIENTATION_OPTIONS = [
  { id: 'all', label: 'All Orientations' },
  { id: 'landscape', label: 'Horizontal / Landscape' },
  { id: 'portrait', label: 'Vertical / Portrait' },
  { id: 'square', label: 'Square' },
] as const;

export const ASPECT_RATIO_PRESETS = {
  portrait: ['9:16', '10:16', '2:3', '3:4', '4:5'],
  landscape: ['16:9', '16:10', '21:9', '32:9', '3:2', '4:3'],
  square: ['1:1'],
};

export const RESOLUTION_FILTER_PRESETS = [
  { id: 'all', label: 'Any Resolution', width: 0, height: 0 },
  { id: 'hd', label: 'HD (1280 × 720+)', width: 1280, height: 720 },
  { id: 'fhd', label: 'Full HD (1920 × 1080+)', width: 1920, height: 1080 },
  { id: 'qhd', label: 'QHD (2560 × 1440+)', width: 2560, height: 1440 },
  { id: '4k', label: '4K UHD (3840 × 2160+)', width: 3840, height: 2160 },
  { id: '5k', label: '5K (5120 × 2880+)', width: 5120, height: 2880 },
  { id: '8k', label: '8K (7680 × 4320+)', width: 7680, height: 4320 },
];

export const COLOR_SWATCHES = [
  { id: 'all', name: 'All Palettes', hex: 'transparent' },
  { id: 'obsidian', name: 'Obsidian Black', hex: '#09090B' },
  { id: 'slate', name: 'Slate Charcoal', hex: '#334155' },
  { id: 'cobalt', name: 'Deep Cobalt', hex: '#1D4ED8' },
  { id: 'teal', name: 'Arctic Teal', hex: '#0F766E' },
  { id: 'emerald', name: 'Forest Emerald', hex: '#15803D' },
  { id: 'amber', name: 'Solar Amber', hex: '#D97706' },
  { id: 'crimson', name: 'Volcanic Crimson', hex: '#B91C1C' },
  { id: 'violet', name: 'Nebula Violet', hex: '#6D28D9' },
  { id: 'sand', name: 'Warm Sand', hex: '#D6D3D1' },
];

export const DOWNLOAD_DEVICE_PRESETS: ResolutionPreset[] = [
  // PC and Laptop
  { id: 'pc-1366', label: '1366 × 768', deviceGroup: 'PC & Laptop', width: 1366, height: 768, aspectLabel: '16:9 Laptop' },
  { id: 'pc-1600', label: '1600 × 900', deviceGroup: 'PC & Laptop', width: 1600, height: 900, aspectLabel: '16:9 HD+' },
  { id: 'pc-1920', label: '1920 × 1080', deviceGroup: 'PC & Laptop', width: 1920, height: 1080, aspectLabel: 'Full HD' },
  { id: 'pc-2560', label: '2560 × 1440', deviceGroup: 'PC & Laptop', width: 2560, height: 1440, aspectLabel: 'QHD / 2K' },
  { id: 'pc-3440', label: '3440 × 1440', deviceGroup: 'PC & Laptop', width: 3440, height: 1440, aspectLabel: '21:9 Ultrawide' },
  { id: 'pc-3840', label: '3840 × 2160', deviceGroup: 'PC & Laptop', width: 3840, height: 2160, aspectLabel: '4K UHD' },
  { id: 'pc-5120', label: '5120 × 2880', deviceGroup: 'PC & Laptop', width: 5120, height: 2880, aspectLabel: '5K Retina' },
  { id: 'pc-7680', label: '7680 × 4320', deviceGroup: 'PC & Laptop', width: 7680, height: 4320, aspectLabel: '8K UHD' },
  // Smartphones
  { id: 'mob-720', label: '720 × 1280', deviceGroup: 'Smartphones', width: 720, height: 1280, aspectLabel: '9:16 HD' },
  { id: 'mob-1080', label: '1080 × 1920', deviceGroup: 'Smartphones', width: 1080, height: 1920, aspectLabel: '9:16 FHD' },
  { id: 'mob-2340', label: '1080 × 2340', deviceGroup: 'Smartphones', width: 1080, height: 2340, aspectLabel: '19.5:9 OLED' },
  { id: 'mob-2532', label: '1170 × 2532', deviceGroup: 'Smartphones', width: 1170, height: 2532, aspectLabel: 'iPhone Pro' },
  { id: 'mob-2560', label: '1440 × 2560', deviceGroup: 'Smartphones', width: 1440, height: 2560, aspectLabel: '9:16 QHD' },
  { id: 'mob-3200', label: '1440 × 3200', deviceGroup: 'Smartphones', width: 1440, height: 3200, aspectLabel: '20:9 WQHD+' },
  // Tablets
  { id: 'tab-1200', label: '1200 × 1600', deviceGroup: 'Tablets', width: 1200, height: 1600, aspectLabel: '3:4 Tablet' },
  { id: 'tab-1536', label: '1536 × 2048', deviceGroup: 'Tablets', width: 1536, height: 2048, aspectLabel: '3:4 Retina' },
  { id: 'tab-2048', label: '2048 × 2732', deviceGroup: 'Tablets', width: 2048, height: 2732, aspectLabel: 'iPad Pro 12.9"' },
  { id: 'tab-2560', label: '2560 × 1600', deviceGroup: 'Tablets', width: 2560, height: 1600, aspectLabel: '16:10 Landscape' },
];

export const DEVICE_PROFILES: Array<{
  id: DeviceType;
  label: string;
  defaultResolution: string;
  orientation: 'landscape' | 'portrait';
  aspectRatio: string;
  minWidth: number;
  minHeight: number;
}> = [
  { id: 'desktop', label: '4K Desktop Monitor', defaultResolution: '3840x2160', orientation: 'landscape', aspectRatio: '16:9', minWidth: 2560, minHeight: 1440 },
  { id: 'laptop', label: 'Laptop Display', defaultResolution: '1920x1080', orientation: 'landscape', aspectRatio: '16:9', minWidth: 1600, minHeight: 900 },
  { id: 'ultrawide', label: 'Ultrawide (21:9)', defaultResolution: '3440x1440', orientation: 'landscape', aspectRatio: '21:9', minWidth: 2560, minHeight: 1080 },
  { id: 'dual', label: 'Dual Monitor (32:9)', defaultResolution: '5120x1440', orientation: 'landscape', aspectRatio: '32:9', minWidth: 3440, minHeight: 1080 },
  { id: 'smartphone', label: 'Smartphone (OLED)', defaultResolution: '1170x2532', orientation: 'portrait', aspectRatio: '9:16', minWidth: 720, minHeight: 1280 },
  { id: 'tablet', label: 'Pro Tablet', defaultResolution: '2048x2732', orientation: 'portrait', aspectRatio: '3:4', minWidth: 1200, minHeight: 1600 },
];

export const CURATED_COLLECTIONS: CuratedCollection[] = [
  {
    slug: 'best-4k-wallpapers',
    title: 'Best 4K Wallpapers',
    subtitle: 'Ultra-High Definition',
    description: 'Native 3840×2160+ frames selected for crisp clarity on modern 4K displays.',
    coverUrl: '/src/assets/images/hero_alpine_twilight_1796626173573.jpg',
    query: 'mountain alpine panorama landscape',
    filters: { minWidth: 3840, minHeight: 2160, orientation: 'landscape' },
    estimatedCount: '2,400+',
  },
  {
    slug: 'best-8k-wallpapers',
    title: 'Best 8K Wallpapers',
    subtitle: 'Archival Master Frames',
    description: 'Massive medium-format and observatory captures exceeding 7000px width.',
    coverUrl: '/src/assets/images/collection_deep_nebula_1796626174076.jpg',
    query: 'nebula galaxy space panorama observatory',
    filters: { minWidth: 6000, orientation: 'landscape' },
    estimatedCount: '480+',
  },
  {
    slug: 'minimalist-desktop',
    title: 'Minimalist Desktop Wallpapers',
    subtitle: 'Clean Negative Space',
    description: 'Architectural lines, serene horizons, and distraction-free tonal compositions.',
    coverUrl: '/src/assets/images/collection_minimal_monolith_1796626174224.jpg',
    query: 'minimalist concrete architecture horizon',
    filters: { orientation: 'landscape', category: 'art' },
    estimatedCount: '1,150+',
  },
  {
    slug: 'dark-amoled',
    title: 'Dark AMOLED Collection',
    subtitle: 'True Black Contrast',
    description: 'Deep shadow fields and obsidian forms crafted for OLED contrast.',
    coverUrl: '/src/assets/images/collection_amoled_obsidian_1796626173874.jpg',
    query: 'dark obsidian night sky black',
    filters: { color: 'obsidian' },
    estimatedCount: '920+',
  },
  {
    slug: 'cinematic-landscapes',
    title: 'Cinematic Landscapes',
    subtitle: 'Atmospheric Scale',
    description: 'Dramatic weather, blue-hour peaks, and sweeping glacial valleys.',
    coverUrl: '/src/assets/images/collection_aurora_fjord_1796626175484.jpg',
    query: 'dramatic fog fjord mountain twilight',
    filters: { orientation: 'landscape', category: 'nature' },
    estimatedCount: '3,100+',
  },
  {
    slug: 'beautiful-nature',
    title: 'Beautiful Nature',
    subtitle: 'Earth & Wilderness',
    description: 'Untamed forests, roaring cascades, sunlit dunes, and wild habitats.',
    coverUrl: '/src/assets/images/hero_alpine_twilight_1796626173573.jpg',
    query: 'forest waterfall lake wilderness',
    filters: { category: 'nature' },
    estimatedCount: '4,800+',
  },
  {
    slug: 'space-exploration',
    title: 'Space Exploration',
    subtitle: 'NASA & Deep Field',
    description: 'Authentic telescopic photography of galaxies, planets, and orbital sunrises.',
    coverUrl: '/src/assets/images/collection_deep_nebula_1796626174076.jpg',
    query: 'galaxy nebula planet spacecraft nasa',
    filters: { category: 'space' },
    estimatedCount: '2,900+',
  },
  {
    slug: 'supercar-collection',
    title: 'Supercar Collection',
    subtitle: 'Precision Automotive',
    description: 'Exotic mid-engine silhouettes, motorsport paddocks, and carbon studio shots.',
    coverUrl: '/src/assets/images/collection_supercar_studio_1796626175217.jpg',
    query: 'supercar sports car racing coupe',
    filters: { category: 'automotive' },
    estimatedCount: '870+',
  },
  {
    slug: 'gaming-desktop',
    title: 'Gaming Desktop Collection',
    subtitle: 'Battlestation Ready',
    description: 'High-contrast sci-fi vistas, hardware macro studies, and moody environments.',
    coverUrl: '/src/assets/images/collection_minimal_monolith_1796626174224.jpg',
    query: 'hardware processor circuit dark abstract',
    filters: { category: 'technology', orientation: 'landscape' },
    estimatedCount: '1,340+',
  },
  {
    slug: 'dual-monitor',
    title: 'Dual Monitor Wallpapers',
    subtitle: 'Spanning 32:9 Canvases',
    description: 'Extra-wide panoramic horizons tailored for multi-screen workstations.',
    coverUrl: '/src/assets/images/collection_aurora_fjord_1796626175484.jpg',
    query: 'panorama wide mountain horizon lake',
    filters: { orientation: 'landscape', aspectRatio: '32:9' },
    estimatedCount: '410+',
  },
  {
    slug: 'ultrawide',
    title: 'Ultrawide Wallpapers',
    subtitle: '21:9 CinemaScope',
    description: 'Wide-aspect compositions built for 3440×1440 and 3840×1600 panels.',
    coverUrl: '/src/assets/images/hero_alpine_twilight_1796626173573.jpg',
    query: 'panoramic valley mountains skyline',
    filters: { orientation: 'landscape', aspectRatio: '21:9' },
    estimatedCount: '760+',
  },
  {
    slug: 'mobile-collection',
    title: 'Mobile Wallpaper Collection',
    subtitle: 'Vertical 9:16 Lockscreens',
    description: 'Portrait-oriented photography and obsidian textures framed for smartphones.',
    coverUrl: '/src/assets/images/collection_amoled_obsidian_1796626173874.jpg',
    query: 'vertical tower canyon waterfall night',
    filters: { orientation: 'portrait' },
    estimatedCount: '2,100+',
  },
  {
    slug: 'photography-collection',
    title: 'Photography Collection',
    subtitle: 'Documentary & Fine Print',
    description: 'Pure unmanipulated camera frames from archival and editorial photographers.',
    coverUrl: '/src/assets/images/collection_supercar_studio_1796626175217.jpg',
    query: 'landscape architecture wildlife documentary',
    filters: { medium: 'photography' },
    estimatedCount: '5,400+',
  },
];
