import { includesValue } from './guards.js';

export type InlineLinkCategory = keyof typeof INLINE_LINK_CATEGORIES;

export type WikiCategory = typeof INLINE_LINK_CATEGORIES[InlineLinkCategory]['folder'] | 'map';

export type ArchiveCategory = typeof ARCHIVE_CATEGORIES[number];

export type MiscType = typeof MISC_TYPES[number];

export type TutorialCategory = typeof TUTORIAL_CATEGORIES[number];

export type DirectoryCategory = typeof DIRECTORY_CATEGORIES[number];

export const INLINE_LINK_CATEGORIES = {
    character: { folder: 'character', path: '/character' },
    weapon: { folder: 'weapon', path: '/weapon' },
    artifact: { folder: 'artifact', path: '/artifact' },
    material: { folder: 'material', path: '/material' },
    book: { folder: 'book', path: '/book' },
    readable: { folder: 'readable', path: '/readable' },
    'living-being': { folder: 'living_being', path: '/living-being' },
    geography: { folder: 'geography', path: '/geography' },
    'chapter-group': { folder: 'chapter_group', path: '/travel-log/chapter' },
    task: { folder: 'task', path: '/travel-log/task' },
    npc: { folder: 'npc', path: '/travel-log/npc' },
    'quest-item': { folder: 'quest_item', path: '/travel-log/quest-item' },
    serenitea: { folder: 'serenitea', path: '/serenitea' },
    tcg: { folder: 'tcg', path: '/tcg' },
    miliastra: { folder: 'miliastra', path: '/miliastra' },
    misc: { folder: 'misc', path: '/misc' },
    outfit: { folder: 'outfit', path: '/outfit' },
} as const;

for (const value of Object.values(INLINE_LINK_CATEGORIES)) Object.freeze(value);

Object.freeze(INLINE_LINK_CATEGORIES);

export const ARCHIVE_CATEGORIES = Object.freeze(["serenitea","tcg","miliastra"] as const);

export const MISC_TYPES = Object.freeze(["achievement","achievement_group","namecard","profile_picture","profile_frame","expedition","gallant_path","loading_tip","tutorial","graeae_message"] as const);

export const TUTORIAL_CATEGORIES = Object.freeze(["element","enemy","system","adventure","activity","other"] as const);

export const WIKI_CATEGORIES: readonly WikiCategory[] = Object.freeze([...Object.values(INLINE_LINK_CATEGORIES).map(value => value.folder), 'map']);

export const DIRECTORY_CATEGORIES = Object.freeze([...ARCHIVE_CATEGORIES, 'misc', 'outfit'] as const);

export function is_archive_category(value: unknown): value is ArchiveCategory { return includesValue(ARCHIVE_CATEGORIES, value); }

export function is_misc_type(value: unknown): value is MiscType { return includesValue(MISC_TYPES, value); }

export function isWikiCategory(value: unknown): value is WikiCategory { return includesValue(WIKI_CATEGORIES, value); }

export function isDirectoryCategory(value: unknown): value is DirectoryCategory { return includesValue(DIRECTORY_CATEGORIES, value); }

export function is_inline_link_category(value: unknown): value is InlineLinkCategory { return typeof value === 'string' && Object.prototype.hasOwnProperty.call(INLINE_LINK_CATEGORIES, value); }
