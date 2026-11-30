import type { PageDataTrait, WikiImage, DocumentSection, DocumentSource, DocumentRelation } from './common.js';

import type { TaskTalk } from './task.js';
import type { ArchiveCategory } from './category.js';

export const ARCHIVE_TYPES = Object.freeze({
    serenitea: Object.freeze(['realm', 'furniture', 'suite', 'companion'] as const),
    tcg: Object.freeze(['card', 'card_back', 'card_table', 'player', 'stage'] as const),
    miliastra: Object.freeze(['costume', 'suit', 'catalog', 'hall'] as const),
});
export type ArchiveType<C extends ArchiveCategory = ArchiveCategory> = typeof ARCHIVE_TYPES[C][number];
export const CARD_TYPES = Object.freeze(['character', 'equipment', 'event', 'support'] as const);
export type CardType = typeof CARD_TYPES[number];

export { ARCHIVE_CATEGORIES, is_archive_category } from './category.js';

export type { ArchiveCategory } from './category.js';

export type ArchiveClassification = {
    id: string; group_id: string; group_name: string; name: string;
    /** Optional display position among the children of this classification group. */
    order?: number;
};

export type ArchiveImage = WikiImage;

export type ArchiveRelation = DocumentRelation;

export type ArchiveTalk = TaskTalk & { source_id: number; title: string };

export type ArchiveItem<C extends ArchiveCategory = ArchiveCategory> = {
    name: string;
    type: ArchiveType<C>;
    description: string;
    sections: DocumentSection[];
    classifications?: ArchiveClassification[];
    card_type?: { id: CardType; name: string };
    tags?: { id: string; name: string; order?: number; hidden?: boolean }[];
    images: ArchiveImage[];
    relations: ArchiveRelation[];
    talks: Record<string, ArchiveTalk>;
    entry_talks: number[];
    source: DocumentSource;
    diagnostics?: string[];
};

export interface ArchivePage<C extends ArchiveCategory = ArchiveCategory> extends PageDataTrait {
    source_id?: string;
    type: ArchiveType<C>; description: string; classifications?: ArchiveClassification[];
    card_type?: ArchiveItem['card_type']; tags?: ArchiveItem['tags'];
}

export type ArchiveExport<C extends ArchiveCategory = ArchiveCategory> = { files: { id: string; data: ArchiveItem<C> }[]; list: ArchivePage<C>[] };

import { ARCHIVE_CATEGORIES, is_archive_category } from './category.js';
