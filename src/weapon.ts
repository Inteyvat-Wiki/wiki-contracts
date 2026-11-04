import type { WeaponType, PageDataTrait } from "./common.js";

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

/** Server-rendered response: refinement values are already interpolated. */
export type WeaponDisplayResponse = Omit<WeaponExportDocument, 'effect'> & {
    effect: Omit<NonNullable<WeaponExportDocument['effect']>, 'values'> | null;
};
