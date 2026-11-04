import type { PageDataTrait, WeaponType } from './common.js';
import { isPageDataTrait } from './common.js';
import { isRecord, includesValue } from './guards.js';
import { isWikiId } from './ids.js';

export const OUTFIT_TYPES = Object.freeze(['character', 'weapon', 'glider'] as const);
export type OutfitType = typeof OUTFIT_TYPES[number];
export type OutfitCharacter = { id: string | null; name: string };
export type OutfitImage = { kind: 'icon' | 'card' | 'splash'; url: string };

export interface OutfitItem {
    name: string;
    type: OutfitType;
    description: string;
    story: string | null;
    sources: string[];
    character: OutfitCharacter | null;
    weapon_type: WeaponType | null;
    is_default: boolean;
    icon: string | null;
    images: OutfitImage[];
}

export interface OutfitPage extends PageDataTrait {
    type: OutfitType;
    description: string;
    character: OutfitCharacter | null;
    weapon_type: WeaponType | null;
    is_default: boolean;
}
export type OutfitPages = OutfitPage[];

export function isOutfitType(value: unknown): value is OutfitType { return includesValue(OUTFIT_TYPES, value); }

function only_keys(value: Record<string, unknown>, keys: readonly string[]): boolean {
    return Object.keys(value).every(key => keys.includes(key));
}
const nonempty_string = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
function is_character(value: unknown): value is OutfitCharacter | null {
    return value === null || isRecord(value) && only_keys(value, ['id', 'name'])
        && (value.id === null || isWikiId(value.id)) && typeof value.name === 'string';
}
function metadata(value: Record<string, unknown>): boolean {
    return isOutfitType(value.type) && typeof value.description === 'string' && is_character(value.character)
        && (value.weapon_type === null || includesValue(['sword', 'claymore', 'polearm', 'bow', 'catalyst'], value.weapon_type))
        && typeof value.is_default === 'boolean';
}

/** Complete published-shape check, including rejection of unknown source fields. URLs must be resolved by the exporter. */
export function isOutfitItem(value: unknown): value is OutfitItem {
    return isRecord(value) && only_keys(value, ['name', 'type', 'description', 'story', 'sources', 'character', 'weapon_type', 'is_default', 'icon', 'images'])
        && metadata(value) && typeof value.name === 'string' && (value.story === null || typeof value.story === 'string')
        && Array.isArray(value.sources) && value.sources.every(source => typeof source === 'string')
        && (value.icon === null || nonempty_string(value.icon))
        && Array.isArray(value.images) && value.images.every(image => isRecord(image) && only_keys(image, ['kind', 'url'])
            && includesValue(['icon', 'card', 'splash'], image.kind) && nonempty_string(image.url));
}

export function isOutfitPage(value: unknown): value is OutfitPage {
    return isRecord(value) && isPageDataTrait(value)
        && only_keys(value, ['id', 'name', 'icon', 'star', 'show', 'items', 'related_items', 'group', 'type', 'description', 'character', 'weapon_type', 'is_default'])
        && metadata(value) && (value.icon === null || nonempty_string(value.icon))
        && (value.group === undefined || isRecord(value.group) && only_keys(value.group, ['id', 'mode']));
}
