import type { PageDataTrait } from "./common.js";

import type { TaskType } from './task.js';

export type ChapterGroupType = Exclude<TaskType, 'commission_quests'>;

export type Chapter = {
    id: string,
    name: string,
    icon: string,
    tasks: string[],
};

export type ChapterGroup = {
    id: string,
    type: ChapterGroupType,
    name: string,
    chapters: Chapter[],
};

export interface ChapterGroupPage extends PageDataTrait {
    type: ChapterGroup['type'];
    chapter_count: number;
    task_count: number;
}

export type ChapterGroupPages = ChapterGroupPage[];
