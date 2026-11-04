'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { OUTFIT_TYPES, isOutfitType, isOutfitItem, isOutfitPage } = require('@inteyvat-wiki/wiki-contracts/outfit');
const { isContentCategory } = require('@inteyvat-wiki/wiki-contracts/registry');
const { isWikiCategory, isDirectoryCategory } = require('@inteyvat-wiki/wiki-contracts/category');
const { inline_link_text, parse_inline_links } = require('@inteyvat-wiki/wiki-contracts/inline_link');

const item = { name: 'Outfit', type: 'character', description: '', story: null, sources: [],
    character: { id: 'amber', name: 'Amber' }, weapon_type: null, is_default: false, icon: null, images: [] };
const page = { id: 'character-outfit', name: item.name, type: item.type, description: '', character: item.character,
    weapon_type: null, is_default: false, icon: null, star: null, show: true, items: ['character-outfit'], related_items: [] };

test('outfit is a closed independent category with normal inline links', () => {
    assert.deepEqual(OUTFIT_TYPES, ['character', 'weapon', 'glider']);
    assert(Object.isFrozen(OUTFIT_TYPES));
    for (const guard of [isContentCategory, isWikiCategory, isDirectoryCategory]) assert(guard('outfit'));
    assert.equal(inline_link_text('outfit', page.id), '[[iw:outfit/character-outfit?style=text]]');
    assert.deepEqual(parse_inline_links(inline_link_text('outfit', page.id)), [{ category: 'outfit', id: page.id, style: 'text' }]);
    for (const value of ['all', 'costume', 'COSTUME', 'future', {}, null]) assert(!isOutfitType(value));
});

test('outfit item/page guards accept complete published shapes and nullable references', () => {
    for (const type of OUTFIT_TYPES) {
        assert(isOutfitItem({ ...item, type }));
        assert(isOutfitPage({ ...page, type }));
    }
    assert(isOutfitItem({ ...item, character: { id: null, name: 'Unpublished character' } }));
    assert(isOutfitItem({ ...item, character: null, type: 'glider', is_default: true }));
    for (const weapon_type of ['sword', 'claymore', 'polearm', 'bow', 'catalyst']) {
        assert(isOutfitItem({ ...item, type: 'weapon', character: null, weapon_type }));
    }
    for (const kind of ['icon', 'card', 'splash']) assert(isOutfitItem({ ...item, images: [{ kind, url: '/image.png' }] }));
    assert(isOutfitPage({ ...page, group: { id: 'group-a', mode: 'variants' } }));
});

test('outfit boundaries reject omitted fields, raw keys and malformed nested values', () => {
    for (const key of Object.keys(item)) {
        const missing = { ...item }; delete missing[key];
        assert(!isOutfitItem(missing), key);
    }
    for (const key of Object.keys(page)) {
        const missing = { ...page }; delete missing[key];
        assert(!isOutfitPage(missing), key);
    }
    const mutations = [{ type: 'all' }, { weapon_type: 'WEAPON_BOW' }, { source_id: 123 }, { icon: '' },
        { character: { id: '../a', name: 'Bad' } }, { character: { id: null, name: 'A', avatarId: 1 } },
        { character: { name: 'A' } }, { is_default: 1 }, { description: null }];
    for (const mutation of mutations) {
        assert(!isOutfitItem({ ...item, ...mutation }), JSON.stringify(mutation));
        assert(!isOutfitPage({ ...page, ...mutation }), JSON.stringify(mutation));
    }
    for (const mutation of [{ story: [] }, { sources: [null] }, { sources: '' }, { images: {} },
        ...[null, {}, { kind: 'icon', url: null }, { kind: 'icon', url: ' ' }, { kind: 'future', url: '/x' },
            { kind: 'icon', url: '/x', texture: 'raw' }].map(image => ({ images: [image] }))]) {
        assert(!isOutfitItem({ ...item, ...mutation }), JSON.stringify(mutation));
    }
    assert(!isOutfitPage({ ...page, group: { id: 'a', mode: 'variants', raw_id: 1 } }));
    assert(!isOutfitPage({ ...page, items: ['../file'] }));
});
