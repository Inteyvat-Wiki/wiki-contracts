import type { PageDataTrait } from './common.js';

import type { TaskTalk } from './task.js';

export interface NpcPage extends PageDataTrait {
    talk_count: number;
}

export type NpcPages = NpcPage[];

export type NpcTalk = TaskTalk & {
    title: string,
    task: string | null,
};

export type NpcBirthPoint = {
    /** Only instances with a Wiki map location are exported. */
    map_link: string,
};

export type Npc = {
    name: string,
    title?: string | null,
    birth_points: NpcBirthPoint[],
    entry_talks: number[],
    talks: Record<string, NpcTalk>,
};
