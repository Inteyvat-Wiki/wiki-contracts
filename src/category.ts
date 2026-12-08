import { includesValue } from './guards.js';

export type InlineLinkCategory = keyof typeof INLINE_LINK_FOLDERS;

export type WikiCategory = typeof INLINE_LINK_FOLDERS[InlineLinkCategory] | 'map';

export type ArchiveCategory = typeof ARCHIVE_CATEGORIES[number];

export type MiscType = typeof MISC_TYPES[number];

export type TutorialCategory = typeof TUTORIAL_CATEGORIES[number];

/** Inline document token namespaces and the corresponding exported folders. */
export const INLINE_LINK_FOLDERS = Object.freeze({
    character: 'character',
    weapon: 'weapon',
    artifact: 'artifact',
    material: 'material',
    book: 'book',
    readable: 'readable',
    'living-being': 'living_being',
    geography: 'geography',
    'chapter-group': 'chapter_group',
    task: 'task',
    npc: 'npc',
    'quest-item': 'quest_item',
    serenitea: 'serenitea',
    tcg: 'tcg',
    miliastra: 'miliastra',
    misc: 'misc',
    outfit: 'outfit',
} as const);

export const ARCHIVE_CATEGORIES = Object.freeze(["serenitea","tcg","miliastra"] as const);

export const MISC_TYPES = Object.freeze(["achievement","achievement_group","namecard","profile_picture","profile_frame","expedition","gallant_path","loading_tip","tutorial","graeae_message","lunar_arcana"] as const);

export const TUTORIAL_CATEGORIES = Object.freeze(["element","enemy","system","adventure","activity","other"] as const);

export const WIKI_CATEGORIES: readonly WikiCategory[] = Object.freeze([...Object.values(INLINE_LINK_FOLDERS), 'map']);

export function is_archive_category(value: unknown): value is ArchiveCategory { return includesValue(ARCHIVE_CATEGORIES, value); }

export function is_misc_type(value: unknown): value is MiscType { return includesValue(MISC_TYPES, value); }

export function isWikiCategory(value: unknown): value is WikiCategory { return includesValue(WIKI_CATEGORIES, value); }

export function is_inline_link_category(value: unknown): value is InlineLinkCategory { return typeof value === 'string' && Object.hasOwn(INLINE_LINK_FOLDERS, value); }
