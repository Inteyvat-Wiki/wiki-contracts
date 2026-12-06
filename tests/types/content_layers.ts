import { message, type ExportDocument, type ExportPage, type ExportMapScene, type LocalizedDocument } from '@inteyvat-wiki/wiki-contracts/export';
import type { DisplayResponse, ContentPage, Menu, SearchResponse } from '@inteyvat-wiki/wiki-contracts/api';
const label = message('test.heading');
const wireHeading: ExportDocument<'character'>['info'][number]['title'] = label;
const groupTitle: ExportPage<'chapter_group'>['name'] = label;
const speaker: ExportDocument<'npc'>['talks'][string]['dialogs'][string]['speaker'] = label;
const mapLabel: ExportMapScene['label'] = label;
// @ts-expect-error Publication cannot defer a category id or an arbitrary original-text field.
const wrong: ExportDocument<'character'>['info'][number]['description'] = label;
// @ts-expect-error Not all directory names admit deferred labels.
const wrongPage: ExportPage<'weapon'>['name'] = label;
// @ts-expect-error No deferred labels survive localization or the public list endpoint.
const displayTitle: ContentPage<'chapter_group'>['name'] = label;
// @ts-expect-error A localized input is not a raw file with pending messages.
const localized: LocalizedDocument<'character'>['info'][number]['title'] = label;
declare const weapon: DisplayResponse<'weapon'>;
// @ts-expect-error The public effect does not expose raw refinement data.
weapon.effect?.values;
declare const character: DisplayResponse<'character'>;
// @ts-expect-error The public presentation excludes raw skill parameters.
character.skills[0].params;
character.matches?.[0]?.path;
// @ts-expect-error Lists are not detail-search results.
declare const invalidListHit: ContentPage<'task'>['matches'];
declare const index: SearchResponse;
index.results[0]?.fields[0]?.ranges[0]?.end;
declare const publishedMenu: import('@inteyvat-wiki/wiki-contracts/export').Menu;
const menu: Menu = publishedMenu;
void [wireHeading, groupTitle, speaker, mapLabel, menu];
