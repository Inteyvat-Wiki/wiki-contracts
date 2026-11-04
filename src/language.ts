import { includesValue } from './guards.js';

export type LanguageCode = typeof LANGUAGE_CODES[number];

export type LocaleCode = typeof LOCALES[number]['code'];

export const LANGUAGE_CODES = Object.freeze(["zh_hans","zh_hant","de","en","es","fr","id","it","ja","ko","pt","ru","th","tr","vi"] as const);

export const DEFAULT_LOCALE = 'zh_hans';

export const LOCALES = Object.freeze([Object.freeze({code: DEFAULT_LOCALE, name: '简体中文', file: 'zh_hans.json'}), Object.freeze({code: 'en', name: 'English', file: 'en.json'})] as const);

export function isLanguageCode(value: unknown): value is LanguageCode { return includesValue(LANGUAGE_CODES, value); }

export function isLocaleCode(value: unknown): value is LocaleCode { return LOCALES.some(({code}) => code === value); }
