const test = require('node:test');
const assert = require('node:assert/strict');
const { inline_map_place_link_text, map_place_path } = require('@inteyvat-wiki/wiki-contracts/inline_link');
const { isMapSceneIndex } = require('@inteyvat-wiki/wiki-contracts/map');
const { inline_map_link_text, parse_inline_links, parse_map_location, map_location_path } = require('@inteyvat-wiki/wiki-contracts/inline_link');

test('map links use scene keys and horizontal game coordinates without a page lookup', () => {
    const text = inline_map_link_text('teyvat', 0, -456.25);
    assert.equal(text, '[[iw:map/teyvat?x=0&z=-456.25]]');
    const token = { category: 'map', scene: 'teyvat', x: 0, z: -456.25 };
    assert.deepEqual(parse_inline_links(`before ${text} after`), ['before ', token, ' after']);
    assert.equal(map_location_path(token), '/map?scene=teyvat&x=0&z=-456.25');
    assert.deepEqual(parse_inline_links('[[iw:map/scene-102?z=-.5&x=1e2]]'), [{ category:'map', scene:'scene-102', x:100, z:-0.5 }]);
    assert.deepEqual(parse_inline_links('\\'+text), [text]);
});

test('invalid or ambiguous map locations remain literal and never default to zero', () => {
    for(const query of [ {}, {scene:'teyvat',x:'',z:'1'}, {scene:'teyvat',x:['1','2'],z:'1'},
        {scene:'../escape',x:'1',z:'2'}, {scene:['teyvat'],x:'1',z:'2'}, {scene:'teyvat',x:'NaN',z:'2'},
        {scene:'teyvat',x:'0x10',z:'2'}, {scene:'teyvat',x:'1e999',z:'2'}, {scene:'teyvat',x:null,z:'2'},
        {scene:'teyvat',x:' 1',z:'2'}, {scene:'teyvat',x:'1',z:undefined}]) assert.equal(parse_map_location(query), null);
    for(const text of ['[[iw:map/teyvat]]','[[iw:map/teyvat?x=1]]','[[iw:map/teyvat?x=1&z=2&x=3]]',
        '[[iw:map/teyvat?x=1&z=2&style=icon]]','[[iw:map/teyvat?x=1&z=2&url=https://evil.example]]',
        '[[iw:map/teyvat?x=Infinity&z=2]]','[[iw:map/../escape?x=1&z=2]]']) assert.deepEqual(parse_inline_links(text), [text]);
    assert.equal(inline_map_link_text('teyvat', Infinity, 1),null);
    assert.equal(map_location_path({scene:'../escape',x:1,z:2}),null);
});

test('directory place links are distinct from coordinate and entry links', () => {
    const id = 'point-3-1', token = inline_map_place_link_text(id);
    assert.equal(token, '[[iw:map-place/point-3-1]]');
    assert.deepEqual(parse_inline_links(token), [{category:'map-place', id}]);
    assert.equal(map_place_path(id), '/map?place=point-3-1');
    assert.deepEqual(parse_inline_links('\\' + token), [token]);
    for (const id of ['', '../escape', 'x?z=1', 'A', '地名']) {
        assert.equal(inline_map_place_link_text(id), null);
        assert.equal(map_place_path(id), null);
    }
    const styled = '[[iw:map-place/point-3-1?style=text]]';
    assert.deepEqual(parse_inline_links(styled), [styled]);
});

test('one directory place belongs to exactly one indexed scene', () => {
    const scene = {id:'one', label:'One', counts:{overlays:0, markers:1, regions:0, layers:0}};
    const valid = scenes => isMapSceneIndex({schema:1,scenes});
    assert(valid([scene])); // Existing coordinate-only exports.
    const indexed = {...scene, placeIds:['point-3-1']};
    assert(valid([indexed]));
    assert(!valid([indexed, {...indexed,id:'two'}]));
    assert(!valid([{...scene,placeIds:['a','a']}]));
    assert(!valid([{...scene,placeIds:['../escape']}]));
});
