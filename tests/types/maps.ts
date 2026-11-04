import { MAP_CATALOGUE_KINDS, isMapCatalogue } from '@inteyvat-wiki/wiki-contracts/map';
import type { MapCatalogue, MapCatalogueItem, MapCatalogueKind, MapCataloguePage } from '@inteyvat-wiki/wiki-contracts/map';

const item: MapCatalogueItem = { id: 'scene-3', kind: 'scene', label: 'A scene', description: '',
    texts: [], details: [], relations: [], issues: [] };
const catalogue: MapCatalogue = { schema: 1, items: [item] };
const page: MapCataloguePage = { schema: 1, total: 1, offset: 0, items: [item] };
const kinds: readonly MapCatalogueKind[] = MAP_CATALOGUE_KINDS;
// @ts-expect-error Raw game enum names are not display categories.
const rawKind: MapCatalogueKind = 'QUEST_EXEC_CHANGE_MAP_AREA';
// @ts-expect-error Source dictionaries must not cross the display contract.
const rawItem: MapCatalogueItem = { ...item, source: {} };
// @ts-expect-error Links use supported display categories.
const rawLink: MapCatalogueItem['relations'][number] = { label: '', target: { category: 'maps', id: 'scene-3' } };
declare const unknownValue: unknown;
if (isMapCatalogue(unknownValue)) unknownValue.items.map(value => value.label);
void [catalogue, page, kinds, rawKind, rawItem, rawLink];
