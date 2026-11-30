import type { LivingBeingType, ItemCommon, PageDataTrait } from "./common.js";
import { itemCommonGuard, isLivingBeingType, isPageDataTrait } from './common.js';

export type LivingBeing = ItemCommon<LivingBeingType>;

export interface LivingBeingPage extends PageDataTrait {
    icon: string;
    type: LivingBeingType;
}

export type LivingBeingPages = LivingBeingPage[];

export const isLivingBeing = itemCommonGuard(isLivingBeingType);
export function isLivingBeingPage(value: unknown): value is LivingBeingPage {
    return isPageDataTrait(value) && typeof value.icon === 'string' && 'type' in value && isLivingBeingType(value.type);
}
