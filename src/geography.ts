import type { GeographyType, GeographyArea, PageDataTrait } from "./common.js";

export type Geography = {
    name: string,
    description: string,
    image: string,
    type: GeographyType,
    area: GeographyArea,
    /** A published map place, or an exact coordinate in an exported scene. */
    map_link?: string,
    tabs: {
        name: string,
        description: string,
    }[],
};

export interface GeographyPage extends PageDataTrait {
    icon: string;
    type: GeographyType;
    area: GeographyArea;
}

export type GeographyPages = GeographyPage[];
