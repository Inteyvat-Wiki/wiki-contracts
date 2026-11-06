import { isLocaleCode, isWikiId } from '@inteyvat-wiki/wiki-contracts';
import { is_misc_type } from '@inteyvat-wiki/wiki-contracts/misc';
import { isUploadManifest, DATA_UPLOAD_TRAILER_BYTES, type UploadManifest } from '@inteyvat-wiki/wiki-contracts/upload';
declare const candidate: unknown;
if (isUploadManifest(candidate)) { const value: UploadManifest = candidate; void value; }
void DATA_UPLOAD_TRAILER_BYTES;
import type { CharacterDisplayResponse } from '@inteyvat-wiki/wiki-contracts/character';
const result: boolean = isLocaleCode('en') && isWikiId('a') && is_misc_type('tutorial');
declare const character: CharacterDisplayResponse;
const subtitle: string | null = character.skills[0]!.sub_title;
void [result, subtitle];
