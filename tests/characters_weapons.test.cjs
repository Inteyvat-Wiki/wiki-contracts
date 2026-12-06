'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {isCharacterExportDocument, isCharacterPage} = require('../dist/cjs/character.js');
const {isWeaponExportDocument, isWeaponPage} = require('../dist/cjs/weapon.js');
const character = () => ({name: 'Fixture', icon: '', splash: '', element: 'pyro', weapon: 'bow', star: 4,
    info: [{title: '', description: ''}], stats: {hp: [{1: '1'}], atk: [], def: [], substats: [{name: '', value: ['1%']}]},
    skills: [{id: 1, sub_ids: [1], title: '', icon: '', description: '', details: ['Scale|{param1:P}'], params: {param1: [1, 2]}}],
    talents: [{id: 2, title: '', icon: null, description: '', unlock_ascension: 1, params: {param1: 0.3}}],
    constellations: [{id: 3, title: '', icon: '', description: ''}], link_description: [{id: 4, title: '', description: ''}],
    stories: [{title: '', content: '', tips: []}], voiceovers: [{title: '', type: 'story', content: '', tips: []}],
    images: [{title: '', image: '', description: null}]});
const weapon = () => ({name: 'Fixture', icon: '', awaken_icon: '', type: 'sword', star: 5,
    stats: {base: [{1: '1'}], substats_name: null, substats: null}, effect: {name: '', description: '', values: [['1']]},
    description: '', story: ['Story'], refine_material: {name: '', icon: '', description: ''}});

test('only raw info headings admit export references; localized headings and gameplay fields do not', () => {
    const raw = character();
    raw.info[0].title = { $t: 'exported.character.constellation' };
    assert(isCharacterExportDocument(raw));
    assert(!require('../dist/cjs/registry.js').DEEP_CONTENT_GUARDS.character.document(raw));
    raw.info[0].description = raw.info[0].title;
    assert(!isCharacterExportDocument(raw));
});

test('complete character/weapon schemas reject missing, extra and malformed nested fields', () => {
    for (const [make, guard] of [[character, isCharacterExportDocument], [weapon, isWeaponExportDocument]]) {
        const original = make(); assert(guard(original)); assert(!guard({name: 'Broken'}));
        for (const key of Object.keys(original)) { const value = make(); delete value[key]; assert(!guard(value), key); }
        assert(!guard({...original, rawSource: {unexpected: true}}));
    }
    const malformed = [
        value => value.element = 'amber', value => value.weapon = 'future',
        value => value.skills[0].params.param1 = 1, value => value.talents[0].params.param1 = [0.3],
        value => value.voiceovers[0].tips = [null], value => value.stats.hp[0][1] = 1,
        value => value.skills[0].id = NaN, value => value.images[0].image = null,
        value => value.constellations[0].raw = true,
    ];
    for (const mutate of malformed) { const value = character(); mutate(value); assert(!isCharacterExportDocument(value)); }
    const value = weapon(); value.effect.values[0][0] = 1; assert(!isWeaponExportDocument(value));
    const accessor = character(); Object.defineProperty(accessor, 'name', {enumerable: true, get() {throw Error('must not evaluate');}});
    assert.equal(isCharacterExportDocument(accessor), false);
    const sparse = character(); sparse.voiceovers[0].tips = Array(1);
    assert.equal(isCharacterExportDocument(sparse), false);
    const hidden = character(); hidden.skills.extra = 'not JSON';
    assert.equal(isCharacterExportDocument(hidden), false);
});

test('character/weapon page metadata accepts only published enum values', () => {
    const page = {id: 'fixture', name: '', icon: '', star: 4, show: true, items: ['fixture'], related_items: []};
    assert(isCharacterPage({...page, element: 'geo', weapon: 'catalyst'}));
    assert(!isCharacterPage({...page, element: 'future', weapon: 'catalyst'}));
    assert(isWeaponPage({...page, type: 'polearm'}));
    assert(!isWeaponPage({...page, type: 'future'}));
    assert(!isWeaponPage({...page, type: 'sword', star: null}));
});
