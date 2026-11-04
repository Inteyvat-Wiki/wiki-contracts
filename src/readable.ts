import type { PageDataTrait } from "./common.js";

export type Readable = {
    name: string;
    content: string[];
};

export interface ReadablePage extends PageDataTrait {}

export type ReadablePages = ReadablePage[];
