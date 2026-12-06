import type { WeaponType, PageDataTrait } from "./common.js";
import { isWeaponType, isPageDataTrait } from './common.js';
import { shape, arrayOf, recordOf, nullable, oneOf, stringValue } from './guards.js';

export type WeaponExportDocument = {
    name: string,
    icon: string,
    awaken_icon: string,
    type: WeaponType,
    star: 1 | 2 | 3 | 4 | 5,
    stats: {
        base: Record<number, string>[],
        substats_name: string | null,
        substats: Record<number, string>[] | null,
    },
    effect: {
        name: string,
        description: string,
        values: string[][],
    } | null,
    description: string,
    story: string[],
    refine_material: {
        name: string,
        icon: string,
        description: string,
    } | null,
};

export interface WeaponPage extends PageDataTrait {
    icon: string;
    star: 1 | 2 | 3 | 4 | 5;
    type: WeaponType;
}

export type WeaponPages = WeaponPage[];

const statRows = arrayOf(recordOf(stringValue, key => /^(?:0|[1-9]\d*)$/.test(key)));
export const isWeaponExportDocument = shape<WeaponExportDocument>({
    name: stringValue, icon: stringValue, awaken_icon: stringValue, type: isWeaponType, star: oneOf([1, 2, 3, 4, 5]),
    stats: shape({base: statRows, substats_name: nullable(stringValue), substats: nullable(statRows)}),
    effect: nullable(shape({name: stringValue, description: stringValue, values: arrayOf(arrayOf(stringValue))})),
    description: stringValue, story: arrayOf(stringValue),
    refine_material: nullable(shape({name: stringValue, icon: stringValue, description: stringValue})),
});

export function isWeaponPage(value: unknown): value is WeaponPage {
    return isPageDataTrait(value) && typeof value.icon === 'string' && value.star !== null
        && 'type' in value && isWeaponType(value.type);
}

/** Server-rendered response: refinement values are already interpolated. */
export type WeaponDisplayResponse = Pick<WeaponExportDocument,
    'name' | 'icon' | 'awaken_icon' | 'type' | 'star' | 'stats' | 'description' | 'story' | 'refine_material'> & {
    effect: Pick<NonNullable<WeaponExportDocument['effect']>, 'name' | 'description'> | null;
};
