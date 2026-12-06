import type { ContentCategory, ExportDocument, DisplayResponse, ContentPage, ContentExport, ContentContractMap } from '@inteyvat-wiki/wiki-contracts/registry';
import { CONTENT_CATEGORIES } from '@inteyvat-wiki/wiki-contracts/registry';
import type { ArchiveItem, ArchiveType, CardType } from '@inteyvat-wiki/wiki-contracts/archive';
import type { LoadingSituation, MessageKind, MiscItem } from '@inteyvat-wiki/wiki-contracts/misc';
import type { OutfitItem, OutfitPage, OutfitImage, OutfitType } from '@inteyvat-wiki/wiki-contracts/outfit';
type Assert<T extends true> = T;
type Equal<A,B> = (<T>()=>T extends A?1:2) extends (<T>()=>T extends B?1:2) ? true : false;
type CompleteRegistry = Assert<Equal<typeof CONTENT_CATEGORIES[number], keyof ContentContractMap>>;
type ExportBinding = Assert<Equal<ExportDocument<'tcg'>['type'], ArchiveItem<'tcg'>['type']>>;
type OutfitBinding = Assert<Equal<ExportDocument<'outfit'>, OutfitItem>>;
type OutfitPageBinding = Assert<Equal<ContentPage<'outfit'>, OutfitPage>>;
type OutfitResponseBinding = Assert<Equal<DisplayResponse<'outfit'>, import('@inteyvat-wiki/wiki-contracts/api').WithSearchHits<OutfitItem>>>;
// @ts-expect-error Raw source types must be manually mapped before publication.
const outfitType: OutfitType = 'COSTUME';
// @ts-expect-error Missing images are omitted, never published with null URLs.
const outfitImage: OutfitImage = { kind: 'icon', url: null };
// @ts-expect-error Unknown image variants cannot silently cross the export boundary.
const outfitImageKind: OutfitImage['kind'] = 'upstream_texture';
type TcgTypes = Assert<Equal<ArchiveType<'tcg'>, 'card'|'card_back'|'card_table'|'player'|'stage'>>;
declare const input: ExportDocument<'character'>;
// @ts-expect-error The exporter shape is not a rendered API response.
const response: DisplayResponse<'character'> = input;
// @ts-expect-error Only item/page datasets are accepted; maps use independent protocols.
const mapCategory: ContentCategory = 'map';
// @ts-expect-error No arbitrary caller-selected output type.
type InvalidCategory = ExportDocument<{name:string}>;
// @ts-expect-error Serenitea data cannot be used as a TCG item.
const tcgType: ExportDocument<'tcg'>['type'] = 'furniture';
// @ts-expect-error Page types follow the same category binding.
const tcgPageType: ContentPage<'tcg'>['type'] = 'costume';
// @ts-expect-error Export batches retain category binding through nested items.
const batchType: ContentExport<'serenitea'>['files'][number]['data']['type'] = 'stage';
// @ts-expect-error A raw source enum is not a public card type.
const cardType: CardType = 'GCG_CARD_CHARACTER';
// @ts-expect-error Tutorial category is a closed Wiki enum.
const tutorial: MiscItem['tutorial_category'] = 'CODEX_ENEMY';
// @ts-expect-error Message kinds cannot silently widen to source/unknown strings.
const message: MessageKind = 'FUTURE';
const transport: LoadingSituation = {id:'a',action:'transport',terrain:'city',areas:[{id:'1',name:'A'}]};
const room: LoadingSituation = {id:'b',action:'specified_room',scene_ids:['1']};
// @ts-expect-error Scenes cannot be attached to transport situations.
const mixed: LoadingSituation = {id:'a',action:'transport',scene_ids:['1']};
// @ts-expect-error Dungeon metadata belongs to certain_dungeon.
const login: LoadingSituation = {id:'a',action:'login',dungeon_type:'character_master'};
// @ts-expect-error Unknown action must be explicitly handled in wiki-data before publishing.
const unknownAction: LoadingSituation = {id:'a',action:'SITUATION_TYPE_FUTURE'};
void [transport,room];
