/** Public JSON consumed by the Wiki frontend and by external HTTP clients alike. */
import type { ContentCategory, ContentContractMap } from './registry.js';
import type { WithSearchHits } from './search.js';
import type { MapScene, MapSceneIndex, MapCataloguePage, MapCatalogueItem } from './map.js';
import type { ArchiveCategory } from './category.js';

export type { ContentCategory } from './registry.js';
export { CONTENT_CATEGORIES, isContentCategory } from './registry.js';
export * from './search.js';
export type { Menu } from './menu.js';
export type { MapScene, MapSceneIndex, MapCatalogueItem, MapCataloguePage, MapTaskDependencies } from './map.js';
export type { OutfitItem, OutfitPage } from './outfit.js';
export type { CharacterDisplayResponse } from './character.js';
export type { WeaponDisplayResponse } from './weapon.js';
export type DisplayResponse<C extends ContentCategory> = WithSearchHits<ContentContractMap[C]['response']>;
// The archive directories can be filtered by source ID. The server attaches
// this lookup value from the common index, rather than storing it in each language.
export type ContentPage<C extends ContentCategory> = ContentContractMap[C]['page'] &
    (C extends ArchiveCategory | 'misc' ? { source_id?: string } : unknown);
export type ContentPages<C extends ContentCategory> = ContentPage<C>[];

// A scene is searchable as one object, catalogue records independently. The scene picker is not searched.
export type MapSceneDisplayResponse = WithSearchHits<MapScene>;
export type MapSceneIndexDisplayResponse = MapSceneIndex;
export type MapCatalogueItemDisplayResponse = WithSearchHits<MapCatalogueItem>;
export type MapCataloguePageDisplayResponse = Omit<MapCataloguePage, 'items'> & { items: MapCatalogueItemDisplayResponse[] };
