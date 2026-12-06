import type { GeographyType, GeographyArea, PageDataTrait } from "./common.js";
import { GEOGRAPHY_AREAS, isPageDataTrait } from './common.js';
import { arrayOf, isRecord, oneOf, shape, stringValue } from './guards.js';

export type GeographyPlaceType = Exclude<GeographyType, 'region_intro'>;
type GeographyTab = { name: string; description: string };
export type GeographyPlace = {
    name: string,
    description: string,
    image: string,
    type: GeographyPlaceType,
    area: GeographyArea,
    /** A published map place, or an exact coordinate in an exported scene. */
    map_link?: string,
    tabs: GeographyTab[],
};

export type GeographyRegionIntro = {
    name: string;
    description: string;
    type: 'region_intro';
    version: string;
    backgrounds: string[];
};

export type Geography = GeographyPlace | GeographyRegionIntro;
export type GeographyPage = (PageDataTrait & { icon: string }) & (
    | Pick<GeographyPlace, 'type' | 'area'>
    | Pick<GeographyRegionIntro, 'type' | 'version'>);

export type GeographyPages = GeographyPage[];

export const isGeographyVersion = (value: unknown): value is string =>
    typeof value === 'string' && /^(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value);
const placeType = oneOf(['viewpoint', 'dungeon']);
const area = oneOf(GEOGRAPHY_AREAS);
const place = shape<GeographyPlace>({
    name: stringValue, description: stringValue, type: placeType, area, image: stringValue,
    map_link: (value): value is string | undefined => value === undefined || stringValue(value),
    tabs: arrayOf(shape<GeographyTab>({ name: stringValue, description: stringValue })),
});
const intro = shape<GeographyRegionIntro>({
    name: stringValue, description: stringValue, type: oneOf(['region_intro']), version: isGeographyVersion,
    backgrounds: arrayOf((value): value is string => typeof value === 'string'
        && /^\/images\/geography\/region-intros\/(?:UI_Activity_[A-Za-z0-9_-]+|[a-f0-9]{64})\.png$/.test(value)),
});
export function isGeography(value: unknown): value is Geography {
    return place(value) || intro(value);
}
export function isGeographyPage(value: unknown): value is GeographyPage {
    if (!isRecord(value)) return false;
    const { type, version, area: region } = value;
    if (!isPageDataTrait(value) || !stringValue(value.icon)) return false;
    return type === 'region_intro' ? isGeographyVersion(version) && region === undefined
        : placeType(type) && area(region) && version === undefined;
}
