const test = require('node:test');
const assert = require('node:assert/strict');
const common = require('../dist/cjs/common');
const {isBook, isBookPage} = require('../dist/cjs/book');
const {isGeographyPage} = require('../dist/cjs/geography');
const {isMaterial, isMaterialPage} = require('../dist/cjs/material');
const {isLivingBeing, isLivingBeingPage} = require('../dist/cjs/living_being');
const {isQuestItem, isQuestItemPage} = require('../dist/cjs/quest_item');

const item = type => ({name: 'Item', icon: '', star: null, type, info: [
    {type: 'description', title: 'Description', description: 'Text'},
    {type: 'normal', title: null, description: 'Text'},
    {type: 'text', title: 'Story', description: 'Text'},
    {type: 'text-list', title: null, description: ['First', 'Second']},
]});
const page = {id: 'item', name: 'Item', icon: '', star: null, show: true, items: ['item'], related_items: []};

test('geography directory metadata belongs to its corresponding variant', () => {
    for (const type of ['viewpoint', 'dungeon']) {
        assert(isGeographyPage({...page, type, area:'liyue'}));
        assert(!isGeographyPage({...page, type, area:'liyue', version:'5.1'}));
    }
    assert(isGeographyPage({...page, type:'region_intro', version:'5.1'}));
    assert(!isGeographyPage({...page, type:'region_intro', version:'5.1', area:'liyue'}));
});

test('common item categories validate all sections and their own closed type vocabulary', () => {
    for (const [guard, type] of [[isBook, null], [isQuestItem, null],
        ...common.MATERIAL_TYPES.map(type => [isMaterial, type]), ...common.LIVING_BEING_TYPES.map(type => [isLivingBeing, type])]) {
        assert.equal(guard(item(type)), true);
        for (const broken of [{...item(type), name: undefined}, {...item(type), extra: 1}, {...item(type), type: 'NEW_RAW_TYPE'},
            {...item(type), info: [{type: 'description', title: 'Type'}]}, {...item(type), info: [{type: 'description', title: null, description: 'Missing title'}]},
            {...item(type), info: [{type: 'text-list', title: null, description: ['Text', undefined]}]},
            {...item(type), info: [{type: 'text', title: null, description: ['Not a string']}]}]) assert.equal(guard(broken), false);
    }
    assert.equal(isMaterial(item(null)), false);
    assert.equal(isBook(item('material')), false);
    assert.equal(isLivingBeing(item('material')), false);
});

test('item pages require category metadata instead of accepting the base trait alone', () => {
    assert.equal(isBookPage({...page, set: ''}), true);
    assert.equal(isBookPage(page), false);
    assert.equal(isMaterialPage({...page, type: 'wood'}), true);
    assert.equal(isMaterialPage({...page, type: 'enemy_boss'}), false);
    assert.equal(isLivingBeingPage({...page, type: 'animal_bird'}), true);
    assert.equal(isLivingBeingPage({...page, type: 'food'}), false);
    assert.equal(isQuestItemPage(page), true);
    for (const guard of [isBookPage, isMaterialPage, isLivingBeingPage, isQuestItemPage]) {
        assert.equal(guard({...page, set: '', type: 'wood', icon: null}), false);
    }
});
