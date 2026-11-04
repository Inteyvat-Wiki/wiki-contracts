import type { PageDataTrait, WikiImage, DocumentSection, DocumentRelation, DocumentSource } from './common.js';

import type { MiscType, TutorialCategory } from './category.js';
import { isRecord, includesValue } from './guards.js';
import { isWikiImage } from './common.js';

export { MISC_TYPES, TUTORIAL_CATEGORIES, is_misc_type } from './category.js';

export type { MiscType, TutorialCategory } from './category.js';

export { is_misc_id } from './ids.js';

export type MiscSection = DocumentSection;

export type MiscImageSource = Omit<WikiImage, 'url'>;

export type MiscImage = WikiImage;

export type MiscRelation = Omit<DocumentRelation, 'count'>;

export type MiscSource = DocumentSource;

export const MESSAGE_KINDS = Object.freeze(['text', 'control', 'option', 'image', 'location', 'map'] as const);
export type MessageKind = typeof MESSAGE_KINDS[number];
export const LOADING_ACTIONS = Object.freeze(['transport', 'quest_dungeon', 'daily_dungeon', 'tower', 'room', 'login', 'logout',
    'revive', 'homeworld', 'island', 'gcg_normal', 'gcg_catpub', 'gcg_pve', 'gcg_ai', 'gcg_pvp', 'gcg_festival',
    'certain_dungeon', 'gcg_abc', 'miliastra_hall', 'specified_room'] as const);
export type LoadingAction = typeof LOADING_ACTIONS[number];
export type LoadingTerrain = 'city' | 'outdoor';
export type LoadingDungeonType = 'character_master' | 'ley_line_challenge' | 'tps_mercenaries' | 'tps_shooting_range';
export function isMessageKind(value: unknown): value is MessageKind { return includesValue(MESSAGE_KINDS, value); }
export function isLoadingAction(value: unknown): value is LoadingAction { return includesValue(LOADING_ACTIONS, value); }

export type MiscMessageNode = { id: string; kind: MessageKind; text: string; preview?: string; speaker?: string;
    next: string[]; requires?: string; location?: string; image?: MiscImageSource & { url: string | null } };

export type MiscMessageThread = { initial: string[]; nodes: MiscMessageNode[] };

type LoadingSituationBase = { id: string; image?: MiscImage };
/** Fields belong to the action that gives them meaning, not to every possible situation. */
export type LoadingSituation = LoadingSituationBase & (
    { action: 'transport'; areas?: { id: string; name: string }[]; terrain?: LoadingTerrain;
        scene_ids?: never; dungeon_type?: never; dungeons?: never }
    | { action: 'certain_dungeon'; dungeon_type?: LoadingDungeonType; dungeons?: { id: string; name: string }[];
        areas?: never; terrain?: never; scene_ids?: never }
    | { action: 'specified_room'; scene_ids?: string[]; areas?: never; terrain?: never; dungeon_type?: never; dungeons?: never }
    | { action: Exclude<LoadingAction, 'transport' | 'certain_dungeon' | 'specified_room'>;
        areas?: never; terrain?: never; scene_ids?: never; dungeon_type?: never; dungeons?: never }
);

/** Complete shape check for this small discriminated union; no referential or URL validation. */
export function isLoadingSituation(value: unknown): value is LoadingSituation {
    if (!isRecord(value) || typeof value.id !== 'string' || !isLoadingAction(value.action)) return false;
    if (value.image !== undefined && !isWikiImage(value.image)) return false;
    const namedList = (value: unknown): boolean => Array.isArray(value) && value.every(item =>
        isRecord(item) && typeof item.id === 'string' && typeof item.name === 'string');
    const fields = value.action === 'transport' ? ['areas', 'terrain']
        : value.action === 'certain_dungeon' ? ['dungeon_type', 'dungeons']
            : value.action === 'specified_room' ? ['scene_ids'] : [];
    if (Object.keys(value).some(key => !['id', 'action', 'image', ...fields].includes(key))) return false;
    switch (value.action) {
        case 'transport': return (value.areas === undefined || namedList(value.areas))
            && (value.terrain === undefined || includesValue(['city', 'outdoor'], value.terrain));
        case 'certain_dungeon': return (value.dungeons === undefined || namedList(value.dungeons))
            && (value.dungeon_type === undefined || includesValue(['character_master', 'ley_line_challenge', 'tps_mercenaries', 'tps_shooting_range'], value.dungeon_type));
        case 'specified_room': return value.scene_ids === undefined || Array.isArray(value.scene_ids) && value.scene_ids.every(id => typeof id === 'string');
        default: return true;
    }
}

/** Published Wiki document, without upstream record/order/version metadata. */
export interface MiscItem {
    name: string;
    type: MiscType;
    description: string;
    sections: MiscSection[];
    tutorial_category?: TutorialCategory;
    message_thread?: MiscMessageThread;
    loading_situations?: LoadingSituation[];
    images: MiscImage[];
    relations: MiscRelation[];
    source: MiscSource;
    diagnostics?: string[];
}

export interface MiscPage extends PageDataTrait { type: MiscType; description: string; source_id?: string; tutorial_category?: TutorialCategory }

export type MiscExport = { files: { id: string; data: MiscItem }[]; list: MiscPage[] };

import { MISC_TYPES, TUTORIAL_CATEGORIES, is_misc_type } from './category.js';
