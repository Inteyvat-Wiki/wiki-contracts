import contracts = require('@inteyvat-wiki/wiki-contracts');
import ids = require('@inteyvat-wiki/wiki-contracts/ids');
import upload = require('@inteyvat-wiki/wiki-contracts/upload');
declare const candidate: unknown;
if (upload.isUploadManifest(candidate)) { const value: upload.UploadManifest = candidate; void value; }
import type { CharacterExportDocument } from '@inteyvat-wiki/wiki-contracts/character';
const result: boolean = contracts.isLanguageCode('en') && ids.isWikiId('a');
declare const character: CharacterExportDocument;
const params: Record<string, number[]> | null = character.skills[0]!.params;
void [result, params];
