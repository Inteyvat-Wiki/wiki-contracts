import { isLocaleCode, isWikiId } from '@inteyvat-wiki/wiki-contracts';
import { is_misc_type } from '@inteyvat-wiki/wiki-contracts/misc';
import { isUploadManifest, DATA_UPLOAD_TRAILER_BYTES, type UploadManifest } from '@inteyvat-wiki/wiki-contracts/upload';
declare const candidate: unknown;
import { message, isExportMessage, mapExportMessages, type ExportMessage, type ExportText } from '@inteyvat-wiki/wiki-contracts/export_message';
import type { ExportText as RootText } from '@inteyvat-wiki/wiki-contracts';
const exported: ExportMessage = message('living-being.type', { count: 1, label: 'example' });
const text: RootText = isExportMessage(candidate) ? candidate : 'literal';
const sample: ExportText = exported;
const shadow: unknown = mapExportMessages(candidate, ref => ref.$t);
// @ts-expect-error The callback replaces a reference with text, never another object.
mapExportMessages(candidate, ref => ref);
void shadow;
const tag: `exported.${string}` = exported.$t;
// @ts-expect-error Plain strings are not reference objects.
const notAReference: ExportMessage = 'exported.key';
// @ts-expect-error Message keys on the wire need the exported namespace.
const missingPrefix: ExportMessage = { $t: 'living-being.type' };
// @ts-expect-error Params on the wire are finite numbers or strings, never arrays.
message('key', { items: ['x'] });
void [text, sample, tag, notAReference, missingPrefix];
if (isUploadManifest(candidate)) { const value: UploadManifest = candidate; void value; }
void DATA_UPLOAD_TRAILER_BYTES;
import type { CharacterDisplayResponse } from '@inteyvat-wiki/wiki-contracts/character';
const result: boolean = isLocaleCode('en') && isWikiId('a') && is_misc_type('tutorial');
declare const character: CharacterDisplayResponse;
const subtitle: string | null = character.skills[0]!.sub_title;
void [result, subtitle];
