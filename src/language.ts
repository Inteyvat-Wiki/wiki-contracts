import { includesValue } from './guards.js';

export type LanguageCode = typeof LANGUAGE_CODES[number];

export type LocaleCode = typeof PUBLISHED_LANGUAGE_CODES[number];

export const LANGUAGE_CODES = Object.freeze(["zh_hans","zh_hant","de","en","es","fr","id","it","ja","ko","pt","ru","th","tr","vi"] as const);

/** Languages required by the current export and API data format. */
export const PUBLISHED_LANGUAGE_CODES = Object.freeze(['zh_hans', 'en'] as const satisfies readonly LanguageCode[]);

export function isLanguageCode(value: unknown): value is LanguageCode { return includesValue(LANGUAGE_CODES, value); }

export function isLocaleCode(value: unknown): value is LocaleCode { return includesValue(PUBLISHED_LANGUAGE_CODES, value); }
