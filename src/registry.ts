/** Category-bound contracts. A caller chooses a category, never an arbitrary result type. */
import type { CharacterExportDocument, CharacterDisplayResponse, CharacterPage } from './character.js';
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
import type { ArchiveItem, ArchivePage } from './archive.js';
import type { MiscItem, MiscPage } from './misc.js';
import type { OutfitItem, OutfitPage } from './outfit.js';
import { includesValue, type Guard } from './guards.js';
import { isCharacterExportDocument, isCharacterPage } from './character.js';
import { isWeaponExportDocument, isWeaponPage } from './weapon.js';
import { isBook, isBookPage } from './book.js';
import { isMaterial, isMaterialPage } from './material.js';
import { isLivingBeing, isLivingBeingPage } from './living_being.js';
import { isQuestItem, isQuestItemPage } from './quest_item.js';
import { isOutfitItem, isOutfitPage } from './outfit.js';

type Contract<Document, Page, Response = Document> = { document: Document; page: Page; response: Response };

/** Only categories using items/:id + pages belong here. Maps and menus have separate protocols. */
// Deliberately closed: consumers cannot add a dataset through declaration merging.
export type ContentContractMap = {
    character: Contract<CharacterExportDocument, CharacterPage, CharacterDisplayResponse>;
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
    serenitea: Contract<ArchiveItem<'serenitea'>, ArchivePage<'serenitea'>>;
    tcg: Contract<ArchiveItem<'tcg'>, ArchivePage<'tcg'>>;
    miliastra: Contract<ArchiveItem<'miliastra'>, ArchivePage<'miliastra'>>;
    misc: Contract<MiscItem, MiscPage>;
    outfit: Contract<OutfitItem, OutfitPage>;
};

export type ContentCategory = keyof ContentContractMap;
export const CONTENT_CATEGORIES = Object.freeze(['character', 'weapon', 'artifact', 'book', 'material', 'readable',
    'living_being', 'geography', 'chapter_group', 'task', 'npc', 'quest_item', 'serenitea', 'tcg', 'miliastra', 'misc', 'outfit'] as const satisfies readonly ContentCategory[]);
export function isContentCategory(value: unknown): value is ContentCategory { return includesValue(CONTENT_CATEGORIES, value); }
export type ExportDocument<C extends ContentCategory> = ContentContractMap[C]['document'];
export type DisplayResponse<C extends ContentCategory> = ContentContractMap[C]['response'];
export type ContentPage<C extends ContentCategory> = ContentContractMap[C]['page'];
export type ContentPages<C extends ContentCategory> = ContentPage<C>[];
export type ContentExport<C extends ContentCategory> = { files: { id: string; data: ExportDocument<C> }[]; list: ContentPages<C> };

/** Shared publication/read coverage. Missing categories are NOT deeply validated. */
export const DEEP_CONTENT_GUARDS: Partial<{[C in ContentCategory]: {
    document: Guard<ExportDocument<C>>; page: Guard<ContentPage<C>>;
}}> = Object.freeze({
    character: { document: isCharacterExportDocument, page: isCharacterPage },
    weapon: { document: isWeaponExportDocument, page: isWeaponPage },
    book: { document: isBook, page: isBookPage },
    material: { document: isMaterial, page: isMaterialPage },
    living_being: { document: isLivingBeing, page: isLivingBeingPage },
    geography: { document: isGeography, page: isGeographyPage },
    quest_item: { document: isQuestItem, page: isQuestItemPage },
    outfit: { document: isOutfitItem, page: isOutfitPage },
});
