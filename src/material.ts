import type { MaterialType, ItemCommon, PageDataTrait } from "./common.js";
import { itemCommonGuard, isMaterialType, isPageDataTrait } from './common.js';

export type Material = ItemCommon<MaterialType>;

export interface MaterialPage extends PageDataTrait {
    icon: string;
    type: MaterialType;
}

export type MaterialPages = MaterialPage[];

export const isMaterial = itemCommonGuard(isMaterialType);
export function isMaterialPage(value: unknown): value is MaterialPage {
    return isPageDataTrait(value) && typeof value.icon === 'string' && 'type' in value && isMaterialType(value.type);
}
