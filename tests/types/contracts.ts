import {
    isWikiId, isDirectoryId, isLanguageCode, isLocaleCode, isWikiCategory,
    isTaskCondition, isPageDataTrait, isWikiImage, is_misc_type,
    type WikiId, type DirectoryId, type LanguageCode, type LocaleCode,
    type WikiCategory, type PageDataTrait, type TaskCondition, type WikiImage,
    type Task, type TaskBubble, type TaskTalk, type MiscItem, type MiscType,
    type ArchiveItem, type MapSceneIndex,
    type CharacterExportDocument, type CharacterDisplayResponse,
    type WeaponExportDocument, type WeaponDisplayResponse,
    isUploadPath, isUploadManifest, isUploadStatus, isUploadResult, getUploadManifestError,
    DATA_UPLOAD_MAGIC, DATA_UPLOAD_CONTENT_TYPE, DATA_UPLOAD_TRAILER_BYTES, DEFAULT_UPLOAD_LIMITS,
    type UploadFile, type UploadManifest, type UploadLimits, type UploadStatus, type UploadResult,
} from '@inteyvat-wiki/wiki-contracts';

declare const unknown: unknown;
if (isUploadPath(unknown)) { const value: string = unknown; void value; }
if (isUploadManifest(unknown)) { const value: UploadManifest = unknown; void value; }
if (isUploadStatus(unknown)) { const value: UploadStatus = unknown; void value; }
if (isUploadResult(unknown)) { const value: UploadResult = unknown; void value; }
const uploadFile: UploadFile = { path: 'images/synthetic.png', size: 1, sha256: 'a'.repeat(64) };
const uploadLimits: UploadLimits = DEFAULT_UPLOAD_LIMITS;
const uploadError: string | undefined = getUploadManifestError(unknown, uploadLimits);
const uploadMagic: 'INTEYVAT-WIKI-DATA/1\n' = DATA_UPLOAD_MAGIC;
const uploadContentType: 'application/vnd.inteyvat-wiki.data-bundle' = DATA_UPLOAD_CONTENT_TYPE;
const uploadTrailerBytes: 32 = DATA_UPLOAD_TRAILER_BYTES;
// @ts-expect-error No partial/incomplete manifest mode in the public protocol.
getUploadManifestError(unknown, uploadLimits, { requireComplete: false });
// @ts-expect-error Protocol schemas are literal version 1.
const uploadV2: UploadManifest = { schema: 2, files: [], totalBytes: 0 };
// @ts-expect-error A successful upload always has a concrete release hash.
const noRelease: UploadResult = { schema: 1, releaseId: null, fileCount: 1, totalBytes: 1 };
// @ts-expect-error Defaults are immutable.
DEFAULT_UPLOAD_LIMITS.maxFiles = 1;
void [uploadFile, uploadError, uploadMagic, uploadContentType, uploadTrailerBytes];
if (isWikiId(unknown)) { const value: WikiId = unknown; void value; }
if (isDirectoryId(unknown)) { const value: DirectoryId = unknown; void value; }
if (isLanguageCode(unknown)) { const value: LanguageCode = unknown; void value; }
if (isLocaleCode(unknown)) { const value: LocaleCode = unknown; void value; }
if (isWikiCategory(unknown)) { const value: WikiCategory = unknown; void value; }
if (isTaskCondition(unknown)) { const value: TaskCondition = unknown; void value; }
if (isPageDataTrait(unknown)) { const value: PageDataTrait = unknown; void value; }
if (isWikiImage(unknown)) { const value: WikiImage = unknown; void value; }
if (is_misc_type(unknown)) { const value: MiscType = unknown; void value; }

type Assert<T extends true> = T;
export type NoRawMisc = Assert<Extract<'id' | 'order' | 'show' | 'version' | 'layout' | 'source', keyof MiscItem> extends never ? true : false>;
export type NoArchiveSource = Assert<Extract<'source' | 'source_id', keyof ArchiveItem | keyof ArchiveItem['talks'][string]> extends never ? true : false>;
export type NoRawRelation = Assert<'source_id' extends keyof MiscItem['relations'][number] ? false : true>;
export type NoRawSkillParams = Assert<'params' extends keyof CharacterDisplayResponse['skills'][number] ? false : true>;
export type NoRawRefinement = Assert<'values' extends keyof NonNullable<WeaponDisplayResponse['effect']> ? false : true>;
export type SharedTalk = Assert<ArchiveItem['talks'][string] extends TaskTalk ? true : false>;
export type TaskReference = Assert<Task['talks'][string] extends TaskTalk ? true : false>;

declare const exportedCharacter: CharacterExportDocument;
declare const displayedCharacter: CharacterDisplayResponse;
// @ts-expect-error Export skill details/IDs are not the server-rendered presentation shape.
const wrongDisplay: CharacterDisplayResponse = exportedCharacter;
// @ts-expect-error Display responses lack exporter skill parameters.
const wrongExport: CharacterExportDocument = displayedCharacter;
declare const displayedWeapon: WeaponDisplayResponse;
// @ts-expect-error Display refinement data cannot be used as export source data.
const wrongWeapon: WeaponExportDocument = displayedWeapon;
// @ts-expect-error Raw upstream enum identifiers are not Wiki semantic values.
const rawLanguage: LanguageCode = 'ChineseSimplified';
// @ts-expect-error Recognized data languages are not automatically active Wiki locales.
const inactiveLocale: LocaleCode = 'xx';
// @ts-expect-error Unhandled upstream categories must not silently become public.
const unknownCategory: WikiCategory = 'mail_template';
// @ts-expect-error Runtime and types intentionally exclude raw genshin-db intermediate types.
import type { SourceTaskCondition } from '@inteyvat-wiki/wiki-contracts/task';

const sceneIndex: MapSceneIndex = { schema: 1, scenes: [] };
const clear: TaskBubble = { type: 'speech_bubble', step: 1, event: 'finish', scope: 'quest', conditions: [], action: 'clear_task' };
// @ts-expect-error Cleanup lifecycle records never carry display text.
const invalidClear: TaskBubble = { ...clear, dialog: { content: '', role: 'text', next_dialogs: [] } };
// @ts-expect-error Native call names are not part of published subtitle events.
const invalidApi: TaskBubble = { ...clear, api: 'ClearSpeechBubbleTask' };
void [sceneIndex, clear, invalidApi];
