'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {CONTENT_CATEGORIES,isContentCategory} = require('@inteyvat-wiki/wiki-contracts/registry');
const {ARCHIVE_TYPES,CARD_TYPES} = require('@inteyvat-wiki/wiki-contracts/archive');
const {LOADING_ACTIONS,isLoadingSituation,isMessageKind} = require('@inteyvat-wiki/wiki-contracts/misc');
test('category registry and semantic enums are explicit, frozen and reject raw keys',()=>{
    assert.equal(CONTENT_CATEGORIES.length,17); assert.equal(new Set(CONTENT_CATEGORIES).size,17);
    for(const category of CONTENT_CATEGORIES)assert(isContentCategory(category));
    for(const value of ['map','menu','constructor','weapons',{},null])assert(!isContentCategory(value));
    assert(Object.isFrozen(CONTENT_CATEGORIES)); assert(Object.isFrozen(ARCHIVE_TYPES.tcg));
    assert(!ARCHIVE_TYPES.tcg.includes('furniture')); assert(!CARD_TYPES.includes('GCG_CARD_CHARACTER'));
    assert(isMessageKind('option')); assert(!isMessageKind('OPTION'));
});
test('loading situations enforce the action-specific field groups',()=>{
    for(const action of LOADING_ACTIONS)assert(isLoadingSituation({id:'1',action}));
    assert(isLoadingSituation({id:'1',action:'transport',areas:[{id:'1',name:'A'}],terrain:'city'}));
    assert(isLoadingSituation({id:'1',action:'certain_dungeon',dungeon_type:'character_master',dungeons:[{id:'1',name:''}]}));
    assert(isLoadingSituation({id:'1',action:'specified_room',scene_ids:['1']}));
    const cases=[null,{}, {id:'1',action:'future'}, {id:'1',action:'transport',scene_ids:['1']},
        {id:'1',action:'login',terrain:'city'}, {id:'1',action:'transport',terrain:'LOADING_AREA_CITY'},
        {id:'1',action:'transport',areas:[{id:1,name:'A'}]}, {id:'1',action:'certain_dungeon',dungeon_type:'future'},
        {id:'1',action:'specified_room',scene_ids:[1]}, {id:'1',action:'transport',image:{name:'a'}},
        {id:'1',action:'login',source_id:1}];
    for(const value of cases)assert(!isLoadingSituation(value),JSON.stringify(value));
});
