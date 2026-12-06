/** Category-bound contracts. A caller chooses a category, never an arbitrary result type. */
import type { LocalizedCharacterDocument, CharacterDisplayResponse, CharacterPage } from './character.js';
import type { WeaponExportDocument, WeaponDisplayResponse, WeaponPage } from './weapon.js';
import type { Artifact, ArtifactPage } from './artifact.js';
import type { Book, BookPage } from './book.js';
import type { Material, MaterialPage } from './material.js';
import type { Readable, ReadablePage } from './readable.js';
import type { LivingBeing, LivingBeingPage } from './living_being.js';
import type { Geography, GeographyPage } from './geography.js';
import { isGeography, isGeographyPage } from './geography.js';
import type { ChapterGroup, ChapterGroupPage } from './chapter_group.js';
import type { Task, TaskPage } from './task.js';
import type { Npc, NpcPage } from './npc.js';
import type { QuestItem, QuestItemPage } from './quest_item.js';
import type { ArchiveCategory, ArchiveItem, ArchivePage } from './archive.js';
import type { MiscItem, MiscPage } from './misc.js';
import type { OutfitItem, OutfitPage } from './outfit.js';
import { includesValue, type Guard } from './guards.js';
import { isLocalizedCharacterDocument, isCharacterPage } from './character.js';
import { isWeaponExportDocument, isWeaponPage } from './weapon.js';
import { isBook, isBookPage } from './book.js';
import { isMaterial, isMaterialPage } from './material.js';
import { isLivingBeing, isLivingBeingPage } from './living_being.js';
import { isQuestItem, isQuestItemPage } from './quest_item.js';
import { isOutfitItem, isOutfitPage } from './outfit.js';

type Contract<Document, Page, Response = Document> = { document: Document; page: Page; response: Response };
// Canonical Wiki item ID for details that also accept source IDs and old links.
type ArchiveContract<C extends ArchiveCategory> = Contract<ArchiveItem<C>, ArchivePage<C>, ArchiveItem<C> & { id: string }>;

/** Shapes AFTER localization. 'document' retains numeric parameters for the server;
 * 'response' is the rendered detail before optional HTTP search metadata.
 * Maps and menus have separate protocols. */
// Deliberately closed: consumers cannot add a dataset through declaration merging.
export type ContentContractMap = {
    character: Contract<LocalizedCharacterDocument, CharacterPage, CharacterDisplayResponse>;
    weapon: Contract<WeaponExportDocument, WeaponPage, WeaponDisplayResponse>;
    artifact: Contract<Artifact, ArtifactPage>;
    book: Contract<Book, BookPage>;
    material: Contract<Material, MaterialPage>;
    readable: Contract<Readable, ReadablePage>;
    living_being: Contract<LivingBeing, LivingBeingPage>;
    geography: Contract<Geography, GeographyPage>;
    chapter_group: Contract<ChapterGroup, ChapterGroupPage>;
    task: Contract<Task, TaskPage>;
    npc: Contract<Npc, NpcPage>;
    quest_item: Contract<QuestItem, QuestItemPage>;
    serenitea: ArchiveContract<'serenitea'>;
    tcg: ArchiveContract<'tcg'>;
    miliastra: ArchiveContract<'miliastra'>;
    misc: Contract<MiscItem, MiscPage, MiscItem & { id: string }>;
    outfit: Contract<OutfitItem, OutfitPage>;
};

export type ContentCategory = keyof ContentContractMap;
export const CONTENT_CATEGORIES = Object.freeze(['character', 'weapon', 'artifact', 'book', 'material', 'readable',
    'living_being', 'geography', 'chapter_group', 'task', 'npc', 'quest_item', 'serenitea', 'tcg', 'miliastra', 'misc', 'outfit'] as const satisfies readonly ContentCategory[]);
export function isContentCategory(value: unknown): value is ContentCategory { return includesValue(CONTENT_CATEGORIES, value); }
// Category registry consumers use the same boundary types as the dedicated entrypoints.
export type { ExportDocument, ContentExport } from './export.js';
export type { DisplayResponse, ContentPage, ContentPages } from './api.js';

/** Applied to localized input, not raw files with deferred labels or formatted API responses. */
export const DEEP_CONTENT_GUARDS: Partial<{[C in ContentCategory]: {
    document: Guard<ContentContractMap[C]['document']>; page: Guard<ContentContractMap[C]['page']>;
}}> = Object.freeze({
    character: { document: isLocalizedCharacterDocument, page: isCharacterPage },
    weapon: { document: isWeaponExportDocument, page: isWeaponPage },
    book: { document: isBook, page: isBookPage },
    material: { document: isMaterial, page: isMaterialPage },
    living_being: { document: isLivingBeing, page: isLivingBeingPage },
    geography: { document: isGeography, page: isGeographyPage },
    quest_item: { document: isQuestItem, page: isQuestItemPage },
    outfit: { document: isOutfitItem, page: isOutfitPage },
});
