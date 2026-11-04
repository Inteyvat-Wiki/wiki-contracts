import type { ItemCommon, PageDataTrait } from "./common.js";

export type Book = ItemCommon<null>;

export interface BookPage extends PageDataTrait {
    icon: string;
    set: string;
}

export type BookPages = BookPage[];
