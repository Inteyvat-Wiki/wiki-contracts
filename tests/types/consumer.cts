import contracts = require('@inteyvat-wiki/wiki-contracts');
import ids = require('@inteyvat-wiki/wiki-contracts/ids');
import type { CharacterExportDocument } from '@inteyvat-wiki/wiki-contracts/character';
const result: boolean = contracts.isLanguageCode('en') && ids.isWikiId('a');
declare const character: CharacterExportDocument;
const params: Record<string, number[]> | null = character.skills[0]!.params;
void [result, params];
