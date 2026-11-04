import type { MaterialType, ItemCommon, PageDataTrait } from "./common.js";

export type Material = ItemCommon<MaterialType>;

export interface MaterialPage extends PageDataTrait {
    icon: string;
    type: MaterialType;
}

export type MaterialPages = MaterialPage[];
