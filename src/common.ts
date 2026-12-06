export type ElementType = 'pyro' | 'hydro' | 'anemo' | 'electro' | 'dendro' | 'cryo' | 'geo';

export type WeaponType = 'sword' | 'claymore' | 'polearm' | 'bow' | 'catalyst';

export type MaterialType = typeof MATERIAL_TYPES[number];
export type LivingBeingType = typeof LIVING_BEING_TYPES[number];

export const GEOGRAPHY_TYPES = Object.freeze(['viewpoint', 'dungeon', 'region_intro'] as const);
export type GeographyType = typeof GEOGRAPHY_TYPES[number];

export const GEOGRAPHY_AREAS = Object.freeze(['mondstadt', 'liyue', 'inazuma', 'sumeru', 'fontaine', 'natlan', 'nod-krai', 'snezhnaya', 'temple_of_space'] as const);
export type GeographyArea = typeof GEOGRAPHY_AREAS[number];

export type PageDataTrait = {
    id: string,
    name: string,
    icon: string | null,
    star: 1 | 2 | 3 | 4 | 5 | null,
    show: boolean,
    items: string[],
    related_items: string[],
    group?: { id: string; mode: 'stages' | 'variants' },
};

export type ItemCommon<ItemTypes extends string | null = string> = {
    name: string,
    icon: string,
    star: 1 | 2 | 3 | 4 | 5 | null,
    type: ItemTypes,
    info: ({
        title: string,
        description: string,
        type: 'description',
    } | {
        title: string | null,
        description: string,
        type: 'normal' | 'text',
    } | {
        title: string | null,
        description: string[],
        type: 'text-list',
    })[],
};

/** Resolved Wiki image reference, not an upstream asset/prefab record. */
export type WikiImage = { name: string; url: string | null; kind?: string };

/** Image used on an archive/misc page; resource identity stays in the exporter. */
export type EntryImage = { url: string | null; kind?: string };

export type DocumentSection = { title?: string; kind?: string; text: string };

export type DocumentRelation = { category: string; id: string; name: string; role: string; count?: number };

import { isWikiId } from './ids.js';

import { isRecord as record, includesValue, type Guard, shape, stringValue, oneOf, nullable, arrayOf } from './guards.js';

export const ELEMENT_TYPES = Object.freeze(['pyro', 'hydro', 'anemo', 'electro', 'dendro', 'cryo', 'geo'] as const satisfies readonly ElementType[]);
export const WEAPON_TYPES = Object.freeze(['sword', 'claymore', 'polearm', 'bow', 'catalyst'] as const satisfies readonly WeaponType[]);
export function isElementType(value: unknown): value is ElementType { return includesValue(ELEMENT_TYPES, value); }
export function isWeaponType(value: unknown): value is WeaponType { return includesValue(WEAPON_TYPES, value); }

export const MATERIAL_TYPES = Object.freeze(['forge', 'material', 'develop', 'character_develop', 'character_ascension',
    'character_talent', 'talent_develop', 'weapon_ascension', 'precious', 'chest', 'gadget', 'wood', 'fish', 'food'] as const);
export const LIVING_BEING_TYPES = Object.freeze(['enemy_elemental', 'enemy_hilichurl', 'enemy_abyss', 'enemy_fatui',
    'enemy_automaton', 'enemy_human', 'enemy_others', 'enemy_boss', 'animal_bird', 'animal_beast', 'animal_fish', 'animal_others'] as const);
export function isMaterialType(value: unknown): value is MaterialType { return includesValue(MATERIAL_TYPES, value); }
export function isLivingBeingType(value: unknown): value is LivingBeingType { return includesValue(LIVING_BEING_TYPES, value); }

type ItemInfo = ItemCommon<string | null>['info'][number];
const descriptionInfo = shape<Extract<ItemInfo, {type: 'description'}>>({title: stringValue, description: stringValue, type: oneOf(['description'])});
const textInfo = shape<Extract<ItemInfo, {type: 'normal' | 'text'}>>({title: nullable(stringValue), description: stringValue, type: oneOf(['normal', 'text'])});
const textListInfo = shape<Extract<ItemInfo, {type: 'text-list'}>>({title: nullable(stringValue), description: arrayOf(stringValue), type: oneOf(['text-list'])});
export function isItemInfo(value: unknown): value is ItemInfo {
    return descriptionInfo(value) || textInfo(value) || textListInfo(value);
}

/** A common closed shape, specialized with each category's own type guard. */
export function itemCommonGuard<T extends string | null>(type: Guard<T>): Guard<ItemCommon<T>> {
    return shape<ItemCommon<T>>({name: stringValue, icon: stringValue, star: nullable(oneOf([1, 2, 3, 4, 5])), type, info: arrayOf(isItemInfo)});
}

export function isWikiImage(value: unknown): value is WikiImage {
    return record(value) && typeof value.name === 'string' && (value.url === null || typeof value.url === 'string')
        && (value.kind === undefined || typeof value.kind === 'string');
}

export function isEntryImage(value: unknown): value is EntryImage {
    return record(value) && (value.url === null || typeof value.url === 'string')
        && (value.kind === undefined || typeof value.kind === 'string');
}

export function isPageDataTrait(value: unknown): value is PageDataTrait {
    return record(value) && isWikiId(value.id) && typeof value.name === 'string'
        && (value.icon === null || typeof value.icon === 'string')
        && (value.star === null || includesValue([1, 2, 3, 4, 5], value.star))
        && typeof value.show === 'boolean'
        && Array.isArray(value.items) && value.items.every(isWikiId)
        && Array.isArray(value.related_items) && value.related_items.every(isWikiId)
        && (value.group === undefined || (record(value.group) && isWikiId(value.group.id)
            && includesValue(['stages', 'variants'], value.group.mode)));
}
