import type { ItemCommon, PageDataTrait } from "./common.js";
import { itemCommonGuard, isPageDataTrait } from './common.js';

export type Book = ItemCommon<null>;

export interface BookPage extends PageDataTrait {
    icon: string;
    set: string;
}

export type BookPages = BookPage[];

export const isBook = itemCommonGuard((value): value is null => value === null);
export function isBookPage(value: unknown): value is BookPage {
    return isPageDataTrait(value) && typeof value.icon === 'string' && 'set' in value && typeof value.set === 'string';
}
