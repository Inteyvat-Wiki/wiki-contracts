/** Publication format: the JSON written by wiki-data, before Wiki localization. */
import type { ContentCategory, ContentContractMap } from './registry.js';
import type { ExportMessage, ExportText } from './export_message.js';
import type { TaskCondition, TaskDialog, TaskTalk } from './task.js';
import type { ArchiveCategory, ArchiveItem } from './archive.js';
import type { CharacterExportDocument } from './character.js';

export type { ContentCategory } from './registry.js';
export { CONTENT_CATEGORIES, isContentCategory, DEEP_CONTENT_GUARDS } from './registry.js';
export * from './export_message.js';
export * from './map_export.js';
export type { Menu } from './menu.js';

/** Intermediate input to server formatting: labels are strings but raw parameters remain. */
export type LocalizedDocument<C extends ContentCategory> = ContentContractMap[C]['document'];
export type LocalizedPage<C extends ContentCategory> = ContentContractMap[C]['page'];
export type LocalizedPages<C extends ContentCategory> = LocalizedPage<C>[];

type WithTitle<T> = { [K in keyof T]: K extends 'title' ? T[K] | ExportMessage : T[K] };
export type WithInfoMessages<T extends { info: { title: string | null }[] }> =
    Omit<T, 'info'> & { info: WithTitle<T['info'][number]>[] };

export type TaskWire<T> = T extends object ? {
    [K in keyof T]: T extends TaskCondition
        ? K extends 'title' | 'subtitle' ? ExportText : T[K]
        : T extends TaskDialog
            ? K extends 'speaker' ? T[K] | ExportMessage : TaskWire<T[K]>
            : TaskWire<T[K]>
} : T;

export type WithWireTalks<T extends { talks: Record<string, TaskTalk> }> =
    Omit<T, 'talks'> & { talks: TaskWire<T['talks']> };
type Named<T> = Omit<T, 'name'> & { name: ExportText };
type InfoCategory = 'book' | 'material' | 'living_being' | 'quest_item';
type WireDocuments = {
    [C in ContentCategory]: C extends 'character' ? CharacterExportDocument :
        C extends InfoCategory ? WithInfoMessages<LocalizedDocument<C>> :
        C extends 'chapter_group' ? Named<LocalizedDocument<C>> :
        C extends 'task' ? TaskWire<LocalizedDocument<C>> :
        C extends 'npc' ? WithWireTalks<LocalizedDocument<'npc'>> :
        C extends ArchiveCategory ? WithWireTalks<ArchiveItem<C>> :
        LocalizedDocument<C>
};
export type ExportDocument<C extends ContentCategory> = WireDocuments[C];
export type ExportPage<C extends ContentCategory> = C extends 'chapter_group' ? Named<LocalizedPage<C>> : LocalizedPage<C>;
export type ExportPages<C extends ContentCategory> = ExportPage<C>[];
export type ContentExport<C extends ContentCategory> = { files: { id: string; data: ExportDocument<C> }[]; list: ExportPages<C> };
export type { CharacterExportDocument } from './character.js';
export { isCharacterExportDocument } from './character.js';
export type WeaponExportDocument = ExportDocument<'weapon'>;
