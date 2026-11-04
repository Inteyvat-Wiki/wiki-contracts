'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { MAP_CATALOGUE_KINDS, isMapCatalogueItem, isMapCatalogue } = require('@inteyvat-wiki/wiki-contracts/map');

function item() {
    return { id: 'point-3-1304', kind: 'point', label: 'A place', description: '',
        details: [{ label: 'Availability', value: 'Requires an unlock' }],
        texts: [{ label: 'Description', text: 'Original text' }],
        relations: [{ label: 'Scene', target: { category: 'map', id: 'scene-3' } }],
        position: { x: 1, y: -2, z: 3 }, issues: [] };
}

test('map catalogue accepts explicitly converted entries with namespace-qualified links', () => {
    for (const kind of MAP_CATALOGUE_KINDS) assert(isMapCatalogueItem({ ...item(), kind }));
    assert(isMapCatalogue({ schema: 1, items: [item()] }));
    assert(isMapCatalogue({ schema: 1, items: [] }));
    const unnamed = item();
    unnamed.label = '';
    delete unnamed.position;
    assert(isMapCatalogueItem(unnamed));
});

test('map catalogue rejects source leakage, invalid display fields and duplicate identities', () => {
    const base = item();
    const invalid = [null, [], {}, { ...base, source: {} }, { ...base, data: {} },
        { ...base, kind: 'QUEST_EXEC_CHANGE_MAP_AREA' }, { ...base, id: '../escape' },
        { ...base, details: [{ label: 'A', value: 1 }] },
        { ...base, details: [{ label: 'A', value: 'B', raw: 1 }] },
        { ...base, texts: [{ label: 'A', text: 'B', hash: '123' }] },
        { ...base, relations: [{ label: 'A', target: { category: 'maps', id: 'scene-3' } }] },
        { ...base, relations: [{ label: 'A', target: { category: 'map', id: 'scene-3', raw_id: 3 } }] },
        { ...base, position: { x: Infinity, y: 1, z: 2 } },
        { ...base, position: { x: 1, y: 2 } }, { ...base, position: undefined },
        { ...base, issues: [1] }];
    for (const value of invalid) assert(!isMapCatalogueItem(value), JSON.stringify(value));
    assert(!isMapCatalogue({ schema: 1, items: [base, base] }));
    assert(!isMapCatalogue({ schema: 2, items: [base] }));
    assert(!isMapCatalogue({ schema: 1, items: [base], raw: {} }));
    assert(!isMapCatalogue(Object.assign(Object.create({ schema: 1 }), { items: [] })));
});

test('catalogue icons reject upstream keys and paths',()=>{
    assert(isMapCatalogueItem({...item(),icon:'/images/map/icons/example.png'}));
    for (const icon of ['UI_Alchemy','D:/source.png','/images/../escape.png',null])
        assert(!isMapCatalogueItem({...item(),icon}));
});
