import { isLocaleCode, isWikiId } from '@inteyvat-wiki/wiki-contracts';
import { is_misc_type } from '@inteyvat-wiki/wiki-contracts/misc';
import type { CharacterDisplayResponse } from '@inteyvat-wiki/wiki-contracts/character';
const result: boolean = isLocaleCode('en') && isWikiId('a') && is_misc_type('tutorial');
declare const character: CharacterDisplayResponse;
const subtitle: string | null = character.skills[0]!.sub_title;
void [result, subtitle];
