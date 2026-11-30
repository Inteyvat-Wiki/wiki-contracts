import type { ItemCommon, PageDataTrait } from "./common.js";
import { itemCommonGuard, isPageDataTrait } from './common.js';

export type QuestItem = ItemCommon<null>;

export interface QuestItemPage extends PageDataTrait {
    icon: string;
}

export type QuestItemPages = QuestItemPage[];

export const isQuestItem = itemCommonGuard((value): value is null => value === null);
export function isQuestItemPage(value: unknown): value is QuestItemPage {
    return isPageDataTrait(value) && typeof value.icon === 'string';
}
