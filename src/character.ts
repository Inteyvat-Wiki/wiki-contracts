import type { ElementType, WeaponType, PageDataTrait } from "./common.js";
import { isElementType, isWeaponType, isPageDataTrait } from './common.js';
import { shape, arrayOf, recordOf, nullable, oneOf, stringValue, finiteNumber, type Guard } from './guards.js';
import { isExportMessage, type ExportText } from './export_message.js';

type CharacterDocument<Heading> = {
    name: string,
    icon: string,
    splash: string,
    element: ElementType,
    weapon: WeaponType,
    star: 4 | 5,
    info: {
        title: Heading,
        description: string,
    }[],
    stats: {
        hp: Record<number, string>[],
        atk: Record<number, string>[],
        def: Record<number, string>[],
        substats: {
            name: string,
            value: string[],
        }[],
    },
    skills: {
        id: number,
        sub_ids: number[] | null,
        title: string,
        icon: string,
        description: string,
        details: string[] | null,
        params: Record<string, number[]> | null,
    }[],
    talents: {
        id: number,
        title: string,
        icon: string | null,
        description: string,
        unlock_ascension: number,
        params: Record<string, number> | null,
    }[],
    constellations: {
        id: number,
        title: string,
        icon: string,
        description: string,
    }[],
    link_description: {
        id: number,
        title: string,
        description: string,
    }[],
    stories: {
        title: string,
        content: string,
        tips: string[],
    }[],
    voiceovers: {
        title: string,
        type: string,
        content: string,
        tips: string[],
    }[],
    images: {
        title: string,
        image: string,
        description: string | null,
    }[],
};

export interface CharacterPage extends PageDataTrait {
    icon: string;
    star: 4 | 5;
    element: ElementType;
    weapon: WeaponType;
}

export type CharacterPages = CharacterPage[];

const statRows = arrayOf(recordOf(stringValue, key => /^(?:0|[1-9]\d*)$/.test(key)));
export type CharacterExportDocument = CharacterDocument<ExportText>;
export type LocalizedCharacterDocument = CharacterDocument<string>;
const textSection = shape<LocalizedCharacterDocument['stories'][number]>({title: stringValue, content: stringValue, tips: arrayOf(stringValue)});
const characterGuard = <Heading>(heading: Guard<Heading>) => shape<CharacterDocument<Heading>>({
    name: stringValue, icon: stringValue, splash: stringValue, element: isElementType, weapon: isWeaponType, star: oneOf([4, 5]),
    info: arrayOf(shape({title: heading, description: stringValue})),
    stats: shape({hp: statRows, atk: statRows, def: statRows, substats: arrayOf(shape({name: stringValue, value: arrayOf(stringValue)}))}),
    skills: arrayOf(shape({id: finiteNumber, sub_ids: nullable(arrayOf(finiteNumber)), title: stringValue, icon: stringValue,
        description: stringValue, details: nullable(arrayOf(stringValue)), params: nullable(recordOf(arrayOf(finiteNumber)))})),
    talents: arrayOf(shape({id: finiteNumber, title: stringValue, icon: nullable(stringValue), description: stringValue,
        unlock_ascension: finiteNumber, params: nullable(recordOf(finiteNumber))})),
    constellations: arrayOf(shape({id: finiteNumber, title: stringValue, icon: stringValue, description: stringValue})),
    link_description: arrayOf(shape({id: finiteNumber, title: stringValue, description: stringValue})),
    stories: arrayOf(textSection),
    voiceovers: arrayOf(shape({title: stringValue, type: stringValue, content: stringValue, tips: arrayOf(stringValue)})),
    images: arrayOf(shape({title: stringValue, image: stringValue, description: nullable(stringValue)})),
});

export const isLocalizedCharacterDocument = characterGuard(stringValue);
export const isCharacterExportDocument = characterGuard((v): v is ExportText => stringValue(v) || isExportMessage(v));

export function isCharacterPage(value: unknown): value is CharacterPage {
    return isPageDataTrait(value) && typeof value.icon === 'string' && (value.star === 4 || value.star === 5)
        && 'element' in value && isElementType(value.element) && 'weapon' in value && isWeaponType(value.weapon);
}

/** Server-rendered response: presentation IDs, subtitles and resolved skill details. */
export type CharacterDisplayResponse = Pick<LocalizedCharacterDocument,
    'name' | 'icon' | 'splash' | 'element' | 'weapon' | 'star' | 'info' | 'stats' |
    'link_description' | 'stories' | 'voiceovers' | 'images'> & {
    skills: {
        id: number | null,
        title: string,
        sub_title: string | null,
        icon: string,
        description: string,
        details: {
            title: string,
            value: string[],
        }[] | null,
    }[],
    talents: {
        id: number | null,
        title: string,
        sub_title: string | null,
        icon: string | null,
        description: string,
    }[],
    constellations: {
        id: number | null,
        title: string,
        sub_title: string | null,
        icon: string,
        description: string,
    }[],
};
