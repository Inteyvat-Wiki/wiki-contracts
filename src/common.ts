export type ElementType = 'pyro' | 'hydro' | 'anemo' | 'electro' | 'dendro' | 'cryo' | 'geo';

export type WeaponType = 'sword' | 'claymore' | 'polearm' | 'bow' | 'catalyst';

export type MaterialType = 'forge' | 'material'
    | 'develop'
    | 'character_develop' | 'character_ascension' | 'character_talent'
    | 'talent_develop'
    | 'weapon_ascension'
    | 'precious' | 'chest' | 'gadget'
    | 'wood' | 'fish' | 'food';

export type LivingBeingType =
    'enemy_elemental' | 'enemy_hilichurl' | 'enemy_abyss' | 'enemy_fatui' | 'enemy_automaton' | 'enemy_human' | 'enemy_others' | 'enemy_boss'
    | 'animal_bird' | 'animal_beast' | 'animal_fish' | 'animal_others';

export type GeographyType = 'viewpoint' | 'dungeon';

export type GeographyArea = 'mondstadt' | 'liyue' | 'inazuma' | 'sumeru' | 'fontaine' | 'natlan' | 'nod-krai';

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

export type DocumentSection = { title?: string; kind?: string; text: string };

export type DocumentSource = { table: string; id: string; hashes: string[]; references?: string[] };

export type DocumentRelation = { category: string; id: string; name: string; role: string; count?: number };

import { isWikiId } from './ids.js';

import { isRecord as record, includesValue } from './guards.js';

export function isWikiImage(value: unknown): value is WikiImage {
    return record(value) && typeof value.name === 'string' && (value.url === null || typeof value.url === 'string')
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
